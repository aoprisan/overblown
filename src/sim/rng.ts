// mulberry32, with the generator's state held in a plain object instead of a
// closure so it can be snapshotted, seeded, and replayed. Same arithmetic as
// the prototype — the number sequence is identical for a given seed.

export interface Rng {
  s: number;
}

export function rng(seed: number): Rng {
  return { s: seed | 0 };
}

export function next(r: Rng): number {
  r.s = (r.s + 0x6d2b79f5) | 0;
  let t = Math.imul(r.s ^ (r.s >>> 15), 1 | r.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** uniform in [a, b) */
export function range(r: Rng, a: number, b: number): number {
  return a + (b - a) * next(r);
}

/** integer in [0, n) */
export function int(r: Rng, n: number): number {
  return (next(r) * n) | 0;
}
