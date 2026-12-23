// What a card'd do, before you play it: how much life each of them would lose, and what'd still be coming at you after. It's only
// ever what's certain: it's tried with the dice thrown a few ways, and whatever depends on them isn't counted. Pure.
import type { Fight } from './fight';
import { coming } from './words';

export interface Forecast { /** Life left, for each of them. */ foes: number[]; /** What ending your turn would cost you after it. */ coming: number }
const THROWS = [1, 77, 4242, 90210];
/** `go`: does it, to a copy. Null: it can't be done. */
export function forecast(f: Fight, go: (g: Fight) => boolean): Forecast | null {
  let out: Forecast | null = null;
  const plain = JSON.stringify({ ...f, events: [] });
  for (const seed of THROWS) {
    const g = JSON.parse(plain) as Fight;
    g.dice.seed = seed;
    if (!go(g)) return null;
    const foes = f.foes.map((_, i) => g.foes[i].hp), cost = g.over === 'won' ? 0 : coming(g);
    out = out ? { foes: foes.map((n, i) => Math.max(n, out!.foes[i])), coming: Math.max(cost, out.coming) } : { foes, coming: cost };
  }
  return out;
}
