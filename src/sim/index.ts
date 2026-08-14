// The simulation. Pure: no DOM, no wall clock, no ambient randomness, no audio,
// no haptics. Everything it wants the outside world to do it reports in
// state.events; everything random comes from the two injected RNG streams.
// (The purity gate in `npm run check` greps this directory, comments included.)
//
// step() is a faithful port of update() in docs/prototype/overblown.html,
// including its early returns — when the bubble bursts mid-tick the prototype
// skips the rest of that tick's work, and so do we, because that difference is
// observable in the particle field.

import * as C from '../config.js';
import { rng, next, range, int, type Rng } from './rng.js';
import type { Bubble, Frame, Particle, Player, State, View } from './types.js';

export * from './types.js';
export { rng, next } from './rng.js';

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The burst radius. Derived from the view, so it moves with the playfield. */
export const maxR = (view: View): number => Math.min(view.w, view.h) * C.MAX_R_FACTOR;

/** How close to bursting, 0..1, where 1 is the pressure ring itself. */
export const dangerOf = (s: State): number =>
  clamp((s.player.r / maxR(s.view) - C.DANGER_THRESHOLD) / (1 - C.DANGER_THRESHOLD), 0, 1);

/** The bank multiplier the player would get if they released right now. */
export const closenessOf = (s: State): number =>
  clamp((s.player.r / maxR(s.view) - C.BANK_FLOOR) / C.BANK_SPAN, 0, 1);

function newPlayer(): Player {
  return {
    active: false, x: 0, y: 0, tx: 0, ty: 0, r: 0, color: 0,
    combo: 0, pending: 0, hold: 0, grace: 0, pulseT: 0,
  };
}

function spawnBubble(s: State, initial: boolean): void {
  const r = range(s.board, C.BUBBLE_R_MIN, C.BUBBLE_R_MAX);
  s.bubbles.push({
    x: next(s.board) * s.view.w,
    y: initial ? next(s.board) * s.view.h : s.view.h + r + C.SPAWN_MARGIN,
    r,
    color: int(s.board, C.COLOR_COUNT),
    vy: -range(s.board, C.BUBBLE_RISE_MIN, C.BUBBLE_RISE_MAX),
    sway: range(s.board, C.BUBBLE_SWAY_MIN, C.BUBBLE_SWAY_MAX),
    ph: next(s.board) * Math.PI * 2,
    sp: range(s.board, C.BUBBLE_SWAY_SPEED_MIN, C.BUBBLE_SWAY_SPEED_MAX),
    dead: false,
  });
}

function burst(s: State, x: number, y: number, r: number, color: number, big: boolean): void {
  const n = big ? C.BURST_N_BIG : C.BURST_N_SMALL;
  const top = big ? C.BURST_SPEED_BIG : C.BURST_SPEED_SMALL;
  for (let i = 0; i < n; i++) {
    const a = next(s.fx) * Math.PI * 2;
    const sp = range(s.fx, C.BURST_SPEED_MIN, top);
    s.particles.push({
      x: x + Math.cos(a) * r * C.BURST_SPREAD,
      y: y + Math.sin(a) * r * C.BURST_SPREAD,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: range(s.fx, C.BURST_LIFE_MIN, C.BURST_LIFE_MAX),
      t: 0,
      color,
    });
  }
}

/**
 * A fresh run. `seed` picks the board — same seed, same bubbles, for everyone.
 * The effects stream is offset so cosmetic randomness never disturbs it.
 */
export function createState(seed: number, view: View): State {
  const s: State = {
    phase: 'play',
    view,
    board: rng(seed),
    fx: rng((seed ^ 0x9e3779b9) | 0),
    bubbles: [],
    particles: [],
    player: newPlayer(),
    score: 0,
    timeLeft: C.RUN_TIME,
    elapsed: 0,
    spawnT: 0,
    shake: 0,
    flash: 0,
    events: [],
  };
  for (let i = 0; i < C.INITIAL_BUBBLES; i++) spawnBubble(s, true);
  return s;
}

function press(s: State, x: number, y: number): void {
  const p = s.player;
  if (s.phase !== 'play' || p.active) return;

  // take the colour of the nearest ambient bubble
  let best = -1;
  let bd = Infinity;
  for (let i = 0; i < s.bubbles.length; i++) {
    const b = s.bubbles[i];
    if (!b) continue;
    const d = (b.x - x) ** 2 + (b.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  const near = best >= 0 ? s.bubbles[best] : undefined;

  p.active = true;
  p.x = p.tx = x;
  p.y = p.ty = y;
  p.r = C.PLAYER_START_R;
  // the empty-field fallback draws from fx, never the board
  p.color = near ? near.color : int(s.fx, C.COLOR_COUNT);
  p.combo = 0;
  p.pending = 0;
  p.hold = 0;
  p.grace = C.GRACE;
  p.pulseT = 0;
  s.events.push({ type: 'press' });
}

function endHold(s: State, popped: boolean): void {
  const p = s.player;
  p.active = false;
  if (popped) {
    burst(s, p.x, p.y, p.r, p.color, true);
    s.shake = Math.min(1, p.r / maxR(s.view));
    s.flash = C.FLASH_ON_POP;
    s.events.push({ type: 'pop', frac: p.r / maxR(s.view) });
  }
}

function release(s: State): void {
  const p = s.player;
  if (!p.active) return;
  if (p.pending > 0) {
    const closeness = closenessOf(s);
    const banked = Math.round(p.pending * (1 + C.BANK_BONUS * closeness));
    s.score += banked;
    s.events.push({ type: 'bank', banked, closeness });
  }
  endHold(s, false);
}

function loseIt(s: State): void {
  s.player.pending = 0;
  s.player.combo = 0;
  endHold(s, true);
}

function endRun(s: State): void {
  release(s);
  s.phase = 'over';
  s.events.push({ type: 'end' });
}

/**
 * Advance one fixed tick. `frame` is the pointer state for this tick; press and
 * release are derived from it changing, so an input log replays exactly.
 */
export function step(s: State, frame: Frame, dt: number): State {
  s.events.length = 0;
  const p = s.player;

  // input edges first — in the prototype these arrive as events between frames
  if (frame.down && !p.active) press(s, frame.x, frame.y);
  else if (frame.down && p.active) { p.tx = frame.x; p.ty = frame.y; }
  else if (!frame.down && p.active) release(s);

  s.elapsed += dt;

  if (s.phase === 'play') {
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      endRun(s);
      return s;
    }
    s.spawnT -= dt;
    if (s.spawnT <= 0) {
      spawnBubble(s, false);
      s.spawnT = lerp(
        C.SPAWN_INTERVAL_START,
        C.SPAWN_INTERVAL_END,
        clamp(s.elapsed / C.RUN_TIME, 0, 1)
      );
    }
  }

  for (const b of s.bubbles) {
    b.ph += dt * b.sp;
    b.y += b.vy * dt;
    b.x += Math.sin(b.ph) * b.sway * dt;
    if (b.y < -b.r - C.CULL_MARGIN) b.dead = true;
  }

  if (p.active) {
    p.hold += dt;
    p.grace = Math.max(0, p.grace - dt);
    const k = 1 - Math.pow(C.FOLLOW, dt);
    p.x = lerp(p.x, p.tx, k);
    p.y = lerp(p.y, p.ty, k);

    const mR = maxR(s.view);
    p.r += lerp(C.GROW_MIN, C.GROW_MAX, clamp(p.hold / C.GROW_RAMP, 0, 1)) * dt;

    const danger = dangerOf(s);
    if (danger > 0) {
      p.pulseT -= dt;
      if (p.pulseT <= 0) {
        s.events.push({ type: 'danger', danger });
        p.pulseT = lerp(C.PULSE_SLOW, C.PULSE_FAST, danger);
      }
    }

    if (p.r >= mR) {
      loseIt(s);
      return s;
    }

    for (const b of s.bubbles) {
      if (b.dead) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const rr = b.r + p.r;
      if (dx * dx + dy * dy < rr * rr) {
        if (b.color === p.color) {
          b.dead = true;
          p.combo++;
          p.pending += C.POINTS_PER_ABSORB * p.combo;
          p.r += b.r * C.ABSORB_GROWTH;
          burst(s, b.x, b.y, b.r, b.color, false);
          s.events.push({ type: 'absorb', combo: p.combo });
        } else if (p.grace <= 0) {
          loseIt(s);
          return s;
        }
      }
    }
  }

  s.bubbles = s.bubbles.filter((b) => !b.dead);

  for (const q of s.particles) {
    q.t += dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vx *= C.PARTICLE_DRAG;
    q.vy *= C.PARTICLE_DRAG;
  }
  s.particles = s.particles.filter((q) => q.t < q.life);

  s.shake = Math.max(0, s.shake - dt * C.SHAKE_DECAY);
  s.flash = Math.max(0, s.flash - dt * C.FLASH_DECAY);
  return s;
}

/** Resize the playfield mid-run (rotation). Kept explicit so it is obvious this
 *  perturbs a run in progress — see the coordinate-space note in PLAN.md. */
export function setView(s: State, view: View): void {
  s.view = view;
}

export type { Bubble, Particle, Player, Rng };
