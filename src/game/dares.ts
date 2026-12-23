// Dares: some fights come with one. Do it, and win, and there's a few more bolts in it. Nothing happens if you don't. Pure.
import type { Fight } from './fight';

export interface Dare { text: string; bolts: number; /** Done; or can't be, now; or neither yet. (`won`: it's over) */ how(f: Fight, won: boolean): 'done' | 'failed' | 'open'; /** How far along. */ at?(f: Fight): string }
const upTo = (n: number, most: number): 'done' | 'open' => (n >= most ? 'done' : 'open');
const T = {
  quick: { text: 'Win in 3 turns.', bolts: 20, how: (f, won) => (f.turn > 3 ? 'failed' : won ? 'done' : 'open'), at: (f) => `turn ${f.turn}` },
  clean: { text: 'Don’t lose any life.', bolts: 25, how: (f, won) => (f.lost ? 'failed' : won ? 'done' : 'open') },
  blanks: { text: 'Don’t play a BLANK.', bolts: 20, how: (f, won) => (f.blanks ? 'failed' : won ? 'done' : 'open') },
  flips: { text: 'Turn over 5 cards in a turn.', bolts: 15, how: (f) => upTo(f.most, 5), at: (f) => `${f.flips} so far` },
  many: { text: 'Play 5 cards in a turn.', bolts: 15, how: (f) => upTo(f.many ?? 0, 5), at: (f) => `${f.tally.played} so far` },
  blow: { text: 'Hit somebody for 20 in one go.', bolts: 15, how: (f) => upTo(f.blow, 20), at: (f) => `best ${f.blow}` },
} satisfies Record<string, Dare>;
export type DareId = keyof typeof T;
export const DARES: Record<DareId, Dare> = T;
export const DARE_IDS = Object.keys(T) as DareId[];
