// Seeded randomness. The generator state lives in GameState so a run replays exactly.

export interface HasRng {
  rng: number;
}

/** mulberry32: returns a float in [0, 1) and advances the state. */
export function rand(s: HasRng): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(s: HasRng, a: number, b: number): number {
  return a + (b - a) * rand(s);
}

export function randInt(s: HasRng, a: number, b: number): number {
  return Math.floor(randRange(s, a, b + 1));
}

export function pick<T>(s: HasRng, arr: readonly T[]): T {
  return arr[Math.floor(rand(s) * arr.length)]!;
}

/**
 * Stateless noise in [0, 1) from a seed and a key (FNV-1a).
 * Decisions use this instead of the stream, so resending an email cannot re-roll an outcome.
 */
export function hashNoise(seed: number, key: string): number {
  let h = 0x811c9dc5 ^ (seed >>> 0);
  const s = `${seed}:${key}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

export function roundTo(x: number, step: number): number {
  return Math.round(x / step) * step;
}
