// Render-side juice. Deliberately NOT part of the sim: these effects are fed by
// sim events and advanced with real frame time, so adding or retuning them can
// never change a run's outcome or break a recorded replay.
//
// Design pillar 2 — the tension is physical. Every effect here is feedback on
// something the player did, never a warning banner.

import * as C from './config.js';
import type { Player, SimEvent } from './sim/index.js';

/** decay rates, in units per second */
const SQUASH_DECAY = 7.5;
const GLOW_DECAY = 1.6;
const BANK_DECAY = 1.7;
/** combo at which the screen-edge glow is fully lit */
const GLOW_FULL_COMBO = 10;
/** how hard an absorb squashes the bubble */
const SQUASH_IMPULSE = 0.22;
/** squash oscillation, so it springs back rather than easing flat */
const SQUASH_FREQ = 22;

export interface BankBurst {
  x: number;
  y: number;
  r: number;
  /** 0..1 — how close to the limit the bank was, drives size and brightness */
  strength: number;
  t: number;
}

export class Fx {
  /** signed squash amount; positive is wide-and-flat */
  squash = 0;
  private squashT = 0;
  /** 0..1 screen-edge glow, rises with the combo */
  glow = 0;
  /** expanding rings from banked runs */
  banks: BankBurst[] = [];
  reduced = false;

  reset(): void {
    this.squash = 0;
    this.squashT = 0;
    this.glow = 0;
    this.banks.length = 0;
  }

  handle(events: readonly SimEvent[], player: Player): void {
    for (const e of events) {
      switch (e.type) {
        case 'absorb':
          // each absorb thumps the bubble; later combo steps hit slightly softer
          this.squashT = 1;
          this.squash = SQUASH_IMPULSE * (1 - Math.min(e.combo, 8) / 20);
          this.glow = Math.max(this.glow, Math.min(1, e.combo / GLOW_FULL_COMBO));
          break;
        case 'bank':
          this.banks.push({
            x: player.x, y: player.y, r: player.r, strength: e.closeness, t: 0,
          });
          this.glow = 0;
          break;
        case 'pop':
          this.glow = 0;
          this.squashT = 0;
          this.squash = 0;
          break;
        default:
          break;
      }
    }
  }

  /** advanced with real frame time — this is decoration, not simulation */
  update(dt: number): void {
    if (this.squashT > 0) {
      this.squashT = Math.max(0, this.squashT - dt * SQUASH_DECAY);
    }
    this.glow = Math.max(0, this.glow - dt * GLOW_DECAY);
    for (const b of this.banks) b.t += dt * BANK_DECAY;
    this.banks = this.banks.filter((b) => b.t < 1);
  }

  /** current squash factor: [rx, ry] multipliers for the player bubble */
  scale(): [number, number] {
    if (this.reduced || this.squashT <= 0) return [1, 1];
    const s = this.squash * this.squashT * Math.cos((1 - this.squashT) * SQUASH_FREQ);
    return [1 + s, 1 - s];
  }

  /** how lit the screen edges are right now */
  edgeGlow(): number {
    return this.reduced ? this.glow * 0.5 : this.glow;
  }
}

/** Per-particle radius, derived from the particle's own life so the burst has a
 *  range of sizes without the sim needing to store one. */
export function particleRadius(lifeFrac: number, age: number): number {
  return C.PARTICLE_R * (0.55 + 0.75 * lifeFrac) * (1 - age * 0.35);
}
