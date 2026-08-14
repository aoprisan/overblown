import type { Rng } from './rng.js';

export interface Bubble {
  x: number;
  y: number;
  r: number;
  color: number;
  vy: number;
  sway: number;
  /** sway phase */
  ph: number;
  /** sway speed */
  sp: number;
  dead: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  t: number;
  color: number;
}

export interface Player {
  active: boolean;
  x: number;
  y: number;
  /** pointer target the bubble eases toward */
  tx: number;
  ty: number;
  r: number;
  color: number;
  combo: number;
  pending: number;
  /** seconds held, drives the growth ramp */
  hold: number;
  /** remaining wrong-colour immunity */
  grace: number;
  /** countdown to the next danger haptic */
  pulseT: number;
}

/** The playfield the sim runs in. Passed in rather than read from the window so
 *  the sim never touches the DOM — and so moving to a fixed virtual space later
 *  is a change at the bootstrap, not in every sim signature. */
export interface View {
  w: number;
  h: number;
}

/** One tick of input. A replay is just an array of these. */
export interface Frame {
  down: boolean;
  x: number;
  y: number;
}

/** Things the sim decided happened. Audio and haptics read these; the sim never
 *  calls them, which is what keeps it pure. Cleared at the start of each step. */
export type SimEvent =
  | { type: 'press' }
  | { type: 'absorb'; combo: number }
  | { type: 'pop'; frac: number }
  | { type: 'bank'; banked: number; closeness: number }
  | { type: 'danger'; danger: number }
  | { type: 'end' };

export type Phase = 'play' | 'over';

export interface State {
  phase: Phase;
  view: View;
  /** board layout: spawns only, so the daily board is identical for everyone */
  board: Rng;
  /** cosmetic effects: particles. Kept off the board stream deliberately. */
  fx: Rng;
  bubbles: Bubble[];
  particles: Particle[];
  player: Player;
  score: number;
  timeLeft: number;
  elapsed: number;
  spawnT: number;
  shake: number;
  flash: number;
  events: SimEvent[];
}
