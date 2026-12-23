// Who you are. Each has a life, a deck to set out with, something only they do, and cards nobody else is offered (`hero`,
// in cards.ts). Which of them you can be is up to what's in the book (career.ts). Pure data.
import type { CardId } from './cards';

export const HERO_IDS = ['ultraguy', 'rivet', 'pip'] as const;
export type HeroId = (typeof HERO_IDS)[number];
export interface Hero {
  name: string;
  life: number;
  /** Cards to a hand. */
  hand: number;
  /** TURRETS up at the start of a fight. */
  turrets: number;
  deck: readonly CardId[];
  /** What's different about them. */
  gift: string;
  /** How you get to be them. */
  how: string;
}
const times = (n: number, id: CardId): CardId[] => Array.from({ length: n }, () => id);
export const HEROES: Record<HeroId, Hero> = {
  ultraguy: { name: 'ULTRAGUY', life: 70, hand: 5, turrets: 0, deck: [...times(4, 'shot'), ...times(4, 'guard'), 'charge', 'turn'], gift: 'Hits things. Hits most things.', how: '' },
  rivet: { name: 'RIVET', life: 62, hand: 5, turrets: 1, deck: [...times(4, 'spanner'), ...times(4, 'guard'), 'turret', 'turn'], gift: 'Starts every fight with a TURRET up, and builds more.', how: 'Beat VERTEX, and RIVET shuts the shop and comes too.' },
  pip: { name: 'PIP', life: 54, hand: 6, turrets: 0, deck: [...times(4, 'zap'), ...times(3, 'guard'), 'buzz', 'buzz', 'turn'], gift: 'Draws 6 cards a turn. Saves up SPARK for one big hit.', how: 'Beat EDGE, FACE or RAY, and PIP won’t be left behind.' },
};
