// Chance, from a seed kept in the run: the same run always deals the same way, saved or not. Pure.
export interface Dice { seed: number }

/** 0 up to (not including) 1, and moves the seed on. (mulberry32) */
export function roll(d: Dice): number {
  d.seed = (d.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(d.seed ^ (d.seed >>> 15), 1 | d.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const below = (d: Dice, n: number): number => Math.floor(roll(d) * n);
export const pick = <T>(d: Dice, from: readonly T[]): T => from[below(d, from.length)];
export function shuffled<T>(d: Dice, from: readonly T[]): T[] {
  const a = [...from];
  for (let i = a.length - 1; i > 0; i--) { const j = below(d, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
