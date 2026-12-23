// The run of the day: the date decides who you are, where it goes, and two odd rules. It's the same for everybody, whatever
// they've got at the Drawing Board. Pure: it's told what day it is.
import { HERO_IDS, HEROES } from './heroes';
import { BOARD, BOARD_IDS, FOLK_IDS, type Kit, bareKit } from './kit';
import { type Dice, below, pick, roll, shuffled } from './rng';
import { TWIST_IDS } from './twists';
import type { Run } from './run';

/** `2026-12-23`, wherever you are. */
export const dayOf = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function seedOf(day: string): number {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h | 0;
}
/** Half of everything on the board, and everybody home. */
export function kitFor(day: string): Kit {
  const d: Dice = { seed: seedOf(day) };
  below(d, 9);
  const hero = pick(d, HERO_IDS.filter((h) => h !== 'cull')); // (it'd give the ending away)
  return {
    ...bareKit(), hero, ...(roll(d) < 0.4 && { second: true as const }), roam: true, day, folk: [...FOLK_IDS], twists: shuffled(d, TWIST_IDS).slice(0, 2),
    board: Object.fromEntries(BOARD_IDS.map((b) => [b, b === 'toolbox' ? 0 : Math.floor(BOARD[b].costs.length / 2)])) as Kit['board'],
  };
}
export const deckOf = (k: Kit): string => (k.second ? HEROES[k.hero].second.name : 'THE FIRST DECK');
/** Ten a stop, fifty for everybody at the end of an act; and if you got to the end of it all, what life you'd left counts double. */
export const score = (r: Run): number => (r.before + r.path.length) * 10 + r.tally.minis * 20 + r.tally.bosses.length * 50 + (r.stage.k === 'won' ? r.hp * 2 : 0);
