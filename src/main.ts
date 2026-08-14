// Bootstrap and the fixed-timestep loop. This is the only file that knows about
// wall-clock time, the daily seed, and the browser at large; everything it
// hands the sim is a seed, a view, and one Frame per tick.

import * as C from './config.js';
import { Audio } from './audio.js';
import { Haptics } from './haptics.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { createState, maxR, setView, step, type State } from './sim/index.js';

/** Today's board. Impure by nature, which is exactly why it lives out here. */
function daySeed(): number {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

const canvas = document.getElementById('stage');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('missing #stage canvas');

const renderer = new Renderer(canvas);
const audio = new Audio();
const haptics = new Haptics();
const input = new Input();
const hud = new Hud();

const motion = matchMedia('(prefers-reduced-motion: reduce)');
renderer.reduced = motion.matches;
motion.addEventListener('change', () => { renderer.reduced = motion.matches; });

let state: State | null = null;
let running = false;

function view(): { w: number; h: number } {
  return { w: innerWidth, h: innerHeight };
}

function resize(): void {
  renderer.resize(innerWidth, innerHeight, devicePixelRatio);
  if (state) setView(state, view());
}
addEventListener('resize', resize);
resize();

input.attach(canvas);
input.onGesture = () => { audio.init(); audio.resume(); };

function startRun(): void {
  audio.init();
  audio.resume();
  input.release();
  state = createState(daySeed(), view());
  running = true;
  hud.startRun();
  hud.update(0, C.RUN_TIME);
}
hud.onStart = startRun;

// Let go of the bubble when the tab goes away, rather than growing it unseen.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) input.release();
});

let last = performance.now();
let acc = 0;

function frame(now: number): void {
  requestAnimationFrame(frame);
  acc += Math.min((now - last) / 1000, C.MAX_FRAME);
  last = now;

  const s = state;
  if (!s) return;

  while (acc >= C.DT) {
    acc -= C.DT;
    if (!running) break;

    step(s, input.sample(), C.DT);
    audio.handle(s.events);
    haptics.handle(s.events);

    if (s.phase === 'over') {
      running = false;
      input.release();
      audio.setInflate(false, 0);
      hud.endRun(s.score);
      break;
    }
  }

  if (running) {
    audio.setInflate(s.player.active, s.player.active ? s.player.r / maxR(s.view) : 0);
    hud.update(s.score, s.timeLeft);
  }
  renderer.draw(s);
}

hud.showTitle();
requestAnimationFrame(frame);
