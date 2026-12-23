// Who you are. Each has a life, a deck to set out with, something only they do, and cards nobody else is offered (`hero`,
// in cards.ts). Which of them you can be is up to what's in the book (career.ts). Pure data.
import type { CardId } from './cards';

/** Ink, for somebody's second deck. */
export const SECOND_COST = 120;
export const HERO_IDS = ['ultraguy', 'rivet', 'pip', 'cull'] as const;
export type HeroId = (typeof HERO_IDS)[number];
export interface Hero {
  name: string;
  life: number;
  /** Cards to a hand. */
  hand: number;
  /** TURRETS up at the start of a fight. */
  turrets: number;
  deck: readonly CardId[];
  /** Another way of going about it: drawn up at the Drawing Board. */
  second: { name: string; says: string; deck: readonly CardId[] };
  /** What's different about them. */
  gift: string;
  /** How you get to be them. */
  how: string;
}
const times = (n: number, id: CardId): CardId[] => Array.from({ length: n }, () => id);
export const HEROES: Record<HeroId, Hero> = {
  ultraguy: { name: 'ULTRAGUY', life: 70, hand: 5, turrets: 0, deck: [...times(4, 'shot'), ...times(4, 'guard'), 'charge', 'turn'], second: { name: 'THE QUICK DRAW', says: 'Lots of little hits, and more turning over.', deck: [...times(3, 'papercut'), ...times(2, 'shot'), ...times(3, 'guard'), 'backhand', 'turn', 'turn'] }, gift: 'Hits things. Hits most things.', how: '' },
  rivet: { name: 'RIVET', life: 62, hand: 5, turrets: 1, deck: [...times(4, 'spanner'), ...times(4, 'guard'), 'turret', 'turn'], second: { name: 'FLAT-PACKED', says: 'Fewer SPANNERS, more to put up.', deck: [...times(2, 'spanner'), ...times(4, 'guard'), 'flatpack', 'turret', 'volley', 'turn'] }, gift: 'Starts every fight with a TURRET up, and builds more.', how: 'Beat VERTEX, and RIVET shuts the shop and comes too.' },
  pip: { name: 'PIP', life: 52, hand: 6, turrets: 0, deck: [...times(4, 'zap'), ...times(3, 'guard'), 'buzz', 'buzz', 'turn'], second: { name: 'ALL OVER THE PLACE', says: 'Small, quick, and never the same way up for long.', deck: [...times(4, 'zap'), 'dart', ...times(3, 'guard'), 'juggle', 'turn'] }, gift: 'Draws 6 cards a turn. Saves up SPARK for one big hit.', how: 'Beat any lieutenant in ACT 2, and PIP won’t be left behind.' },
  cull: { name: 'CULL', life: 66, hand: 5, turrets: 0, deck: [...times(3, 'snap'), 'offcut', ...times(4, 'guard'), 'trim', 'turn'], second: { name: 'THE ROUGH CUT', says: 'Two TRIMS, and no turning back.', deck: [...times(4, 'snap'), ...times(4, 'guard'), 'trim', 'trim'] }, gift: 'DELETES its own cards, and what’s left hits harder.', how: 'Finish THE LAST PAGE, and somebody turns up who’s got nowhere else to go.' },
};
