// The cards. Every one has two sides: the FRONT it came with, and a BACK, blank until you draw something on it. Playing a
// card turns it over, so the next time you see it, it's the other side. Pure data: what a side does is a list of effects
// (fight.ts plays them), and what's printed on it is written from the same list (words.ts), so the two can't disagree.

import type { FolkId } from './kit';

export type Fx =
  /** Damage. `per`: that much more for each card showing its back in your hand / each card turned over this turn. */
  | { k: 'dmg'; n: number; times?: number; all?: true; per?: 'backs' | 'flips'; more?: number }
  | { k: 'block'; n: number; per?: 'backs'; more?: number }
  | { k: 'draw'; n: number }
  | { k: 'energy'; n: number }
  | { k: 'heal'; n: number }
  /** OPEN: takes half as much again. */
  | { k: 'open'; n: number; all?: true }
  /** DAZED: deals a quarter less. */
  | { k: 'dazed'; n: number; all?: true }
  | { k: 'power'; n: number }
  /** Lasts all fight (Perks in fight.ts). */
  | { k: 'perk'; what: Perk; n: number }
  | { k: 'flipHand' }
  /** Turn over cards you choose. Always a side's last effect: the fight waits for you to choose. */
  | { k: 'flip'; n: number };

export type Perk = 'aegis' | 'spring' | 'sketch' | 'rope';
export type Kind = 'attack' | 'skill' | 'power' | 'blank';
export type Rarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'junk';

export interface Side {
  name: string;
  cost: number;
  kind: Kind;
  fx: readonly Fx[];
  /** Gone for the rest of the fight once it's played. */
  erase?: true;
  /** What's drawn on it: a drawing (src/ui/art.ts), or somebody's portrait. */
  art: string;
}
/** `from`: somebody who has to come home first. */
export interface CardDef { front: Side; rarity: Rarity; from?: FolkId }
export interface BackDef { side: Side; rarity: Exclude<Rarity, 'starter' | 'junk'>; from?: FolkId }

const card = (rarity: Rarity, name: string, cost: number, kind: Kind, art: string, fx: Fx[], erase?: true): CardDef => ({ rarity, front: { name, cost, kind, fx, art, ...(erase && { erase }) } });
const back = (rarity: BackDef['rarity'], name: string, cost: number, kind: Kind, art: string, fx: Fx[], erase?: true): BackDef => ({ rarity, side: { name, cost, kind, fx, art, ...(erase && { erase }) } });

const FRONTS = {
  // --- What you start with ---
  shot: card('starter', 'ULTRA SHOT', 1, 'attack', 'shot', [{ k: 'dmg', n: 6 }]),
  guard: card('starter', 'GUARD', 1, 'skill', 'guard', [{ k: 'block', n: 5 }]),
  charge: card('starter', 'CHARGE SHOT', 2, 'attack', 'charge', [{ k: 'dmg', n: 9 }, { k: 'open', n: 2 }]),
  turn: card('starter', 'TURN IT OVER', 0, 'skill', 'turn', [{ k: 'flip', n: 1 }]),
  // --- Common ---
  rapid: card('common', 'RAPID FIRE', 1, 'attack', 'rapid', [{ k: 'dmg', n: 3, times: 3 }]),
  slide: card('common', 'SLIDE KICK', 1, 'attack', 'slide', [{ k: 'dmg', n: 5 }, { k: 'block', n: 4 }]),
  spread: card('common', 'SPREAD SHOT', 1, 'attack', 'spread', [{ k: 'dmg', n: 6, all: true }]),
  blade: card('common', 'BIG SWING', 2, 'attack', 'blade', [{ k: 'dmg', n: 15 }]),
  stomp: card('common', 'BOOT STOMP', 1, 'attack', 'boot', [{ k: 'dmg', n: 7 }, { k: 'open', n: 1 }]),
  papercut: card('common', 'PAPER CUT', 0, 'attack', 'paper', [{ k: 'dmg', n: 4 }]),
  cover: card('common', 'TAKE COVER', 1, 'skill', 'cover', [{ k: 'block', n: 8 }]),
  flash: card('common', 'FLASHBANG', 1, 'skill', 'flash', [{ k: 'block', n: 5 }, { k: 'dazed', n: 1, all: true }]),
  rayline: card('common', 'GRAPPLE', 1, 'attack', 'rayline', [{ k: 'dmg', n: 6 }, { k: 'draw', n: 1 }]),
  // --- Uncommon ---
  blast: card('uncommon', 'ULTRA BLAST', 2, 'attack', 'blast', [{ k: 'dmg', n: 12, all: true }]),
  backhand: card('uncommon', 'BACKHAND', 1, 'attack', 'hand', [{ k: 'dmg', n: 5, per: 'backs', more: 3 }]),
  combo: card('uncommon', 'COMBO', 1, 'attack', 'combo', [{ k: 'dmg', n: 5, per: 'flips', more: 2 }]),
  page: card('uncommon', 'TURN THE PAGE', 1, 'skill', 'page', [{ k: 'draw', n: 2 }, { k: 'flipHand' }]),
  aegis: card('uncommon', 'FORCE FIELD', 1, 'power', 'aegis', [{ k: 'perk', what: 'aegis', n: 4 }], true),
  pip: card('uncommon', 'PIP', 1, 'skill', '@pip', [{ k: 'draw', n: 3 }]),
  rivet: card('uncommon', 'RIVET', 1, 'skill', '@rivet', [{ k: 'block', n: 7 }, { k: 'flip', n: 1 }]),
  dot: card('uncommon', 'DOT', 1, 'skill', '@dot', [{ k: 'heal', n: 6 }], true),
  wick: card('uncommon', 'WICK', 1, 'skill', '@wick', [{ k: 'open', n: 2, all: true }, { k: 'draw', n: 1 }]),
  // --- Rare ---
  overdrive: card('rare', 'OVERDRIVE', 2, 'power', 'overdrive', [{ k: 'power', n: 3 }], true),
  walker: card('rare', 'THE WALKER', 3, 'attack', '@walker', [{ k: 'dmg', n: 10, times: 3 }], true),
  crystal: card('rare', 'FOCUS CRYSTAL', 0, 'skill', 'crystal', [{ k: 'energy', n: 2 }, { k: 'draw', n: 1 }], true),
  spring: card('rare', 'SPRING HEELS', 1, 'power', 'spring', [{ k: 'perk', what: 'spring', n: 1 }], true),
  sketch: card('rare', 'ROUGH SKETCH', 1, 'power', 'pencil', [{ k: 'perk', what: 'sketch', n: 4 }], true),
  // --- Nobody's idea of a card. (Turn it over, and it's only a BLANK) ---
  glitch: card('junk', 'GLITCH', 1, 'skill', 'glitch', [], true),
  // --- And whoever's come home ---
  percy: { ...card('uncommon', 'PERCY', 0, 'skill', '@percy', [{ k: 'draw', n: 1 }, { k: 'flip', n: 2 }]), from: 'percy' },
  coral: { ...card('uncommon', 'CORAL', 1, 'skill', '@coral', [{ k: 'block', n: 5, per: 'backs', more: 3 }]), from: 'coral' },
  miles: { ...card('rare', 'MILES', 1, 'skill', '@miles', [{ k: 'draw', n: 2 }, { k: 'energy', n: 1 }]), from: 'miles' },
  reed: { ...card('uncommon', 'REED', 1, 'skill', '@reed', [{ k: 'block', n: 6 }, { k: 'dazed', n: 2 }]), from: 'reed' },
  mayor: { ...card('uncommon', 'THE MAYOR', 1, 'skill', '@mayor', [{ k: 'open', n: 1, all: true }, { k: 'dazed', n: 1, all: true }, { k: 'block', n: 3 }]), from: 'mayor' },
  plum: { ...card('rare', 'PLUM', 2, 'power', '@plum', [{ k: 'perk', what: 'rope', n: 1 }], true), from: 'plum' },
} satisfies Record<string, CardDef>;
export type CardId = keyof typeof FRONTS;
export const CARDS: Record<CardId, CardDef> = FRONTS;
export const CARD_IDS = (Object.keys(FRONTS) as CardId[]).filter((c) => FRONTS[c].rarity !== 'junk');

/** Nobody's finished it yet. */
export const BLANK: Side = { name: 'BLANK', cost: 0, kind: 'blank', fx: [{ k: 'block', n: 2 }], art: 'blank' };

/** What you can draw on a back. TRACING isn't a side of its own: it's whatever's on the front. */
const BACKS_DRAWN = {
  second: back('common', 'SECOND SHOT', 1, 'attack', 'shot', [{ k: 'dmg', n: 9 }]),
  plate: back('common', 'BACK PLATE', 1, 'skill', 'guard', [{ k: 'block', n: 8 }]),
  jab: back('common', 'JAB', 0, 'attack', 'hand', [{ k: 'dmg', n: 5 }]),
  duck: back('common', 'DUCK', 0, 'skill', 'cover', [{ k: 'block', n: 5 }]),
  tripwire: back('common', 'TRIPWIRE', 1, 'attack', 'rayline', [{ k: 'dmg', n: 7 }, { k: 'open', n: 1 }]),
  glare: back('common', 'GLARE', 1, 'skill', 'flash', [{ k: 'block', n: 6 }, { k: 'dazed', n: 1, all: true }]),
  sweep: back('common', 'SWEEP', 1, 'attack', 'spread', [{ k: 'dmg', n: 8, all: true }]),
  peek: back('common', 'PEEK', 0, 'skill', 'eye', [{ k: 'block', n: 2 }, { k: 'draw', n: 1 }]),
  double: back('uncommon', 'DOUBLE TAP', 1, 'attack', 'rapid', [{ k: 'dmg', n: 5, times: 2 }]),
  haymaker: back('uncommon', 'HAYMAKER', 2, 'attack', 'combo', [{ k: 'dmg', n: 20 }]),
  bunker: back('uncommon', 'BUNKER', 2, 'skill', 'aegis', [{ k: 'block', n: 17 }]),
  overleaf: back('uncommon', 'OVERLEAF', 0, 'skill', 'page', [{ k: 'draw', n: 1 }, { k: 'flip', n: 1 }]),
  hook: back('uncommon', 'HOOK', 1, 'skill', 'rayline', [{ k: 'block', n: 4 }, { k: 'draw', n: 2 }]),
  spare: back('rare', 'SPARE CELL', 0, 'skill', 'crystal', [{ k: 'energy', n: 1 }]),
  rush: back('rare', 'RUSH', 1, 'power', 'overdrive', [{ k: 'power', n: 1 }, { k: 'block', n: 5 }]),
  patch: back('rare', 'PATCH UP', 0, 'skill', 'heart', [{ k: 'heal', n: 5 }], true),
  portrait: { ...back('uncommon', 'SELF PORTRAIT', 1, 'skill', 'pencil', [{ k: 'block', n: 7 }, { k: 'flip', n: 2 }]), from: 'percy' },
  tidepool: { ...back('uncommon', 'TIDE POOL', 1, 'skill', 'aegis', [{ k: 'block', n: 7 }, { k: 'draw', n: 1 }]), from: 'coral' },
  timetable: { ...back('uncommon', 'TIMETABLE', 0, 'skill', 'page', [{ k: 'draw', n: 3 }], true), from: 'miles' },
  reedbed: { ...back('common', 'REEDBED', 1, 'attack', 'slide', [{ k: 'dmg', n: 6 }, { k: 'dazed', n: 1 }, { k: 'block', n: 3 }]), from: 'reed' },
  decree: { ...back('uncommon', 'DECREE', 2, 'attack', 'blast', [{ k: 'dmg', n: 13, all: true }, { k: 'dazed', n: 1, all: true }]), from: 'mayor' },
  belay: { ...back('rare', 'BELAY', 1, 'skill', 'rayline', [{ k: 'block', n: 8 }, { k: 'energy', n: 1 }]), from: 'plum' },
} satisfies Record<string, BackDef>;
export type DrawnId = keyof typeof BACKS_DRAWN;
export type BackId = DrawnId | 'trace';
export const BACKS: Record<DrawnId, BackDef> = BACKS_DRAWN;
export const BACK_IDS: readonly BackId[] = [...(Object.keys(BACKS_DRAWN) as DrawnId[]), 'trace'];
export const backFrom = (b: BackId): FolkId | undefined => (b === 'trace' ? undefined : BACKS[b].from);
export const backRarity = (b: BackId): BackDef['rarity'] => (b === 'trace' ? 'uncommon' : BACKS[b].rarity);

/** One card in your deck. */
export interface Card {
  uid: number;
  id: CardId;
  back: BackId | null;
  /** You know it by heart: its front's a bit better than it was. */
  fine?: true;
  /** That much more SHIELD while its back's BLANK. */
  pad?: number;
}
const finer = new Map<CardId, Side>(), softer = new Map<number, Side>([[0, BLANK]]);
/** One more on the first number it's got to count with; or if there isn't one, a little SHIELD. */
function finest(s: Side): Side {
  const i = s.fx.findIndex((f) => f.k === 'dmg' || f.k === 'block' || f.k === 'heal' || f.k === 'power' || f.k === 'perk');
  return { ...s, fx: i < 0 ? [{ k: 'block', n: 2 }, ...s.fx] : s.fx.map((f, k) => (k === i ? { ...f, n: (f as { n: number }).n + 1 } as Fx : f)) };
}
export function frontOf(c: Card): Side {
  if (!c.fine) return CARDS[c.id].front;
  if (!finer.has(c.id)) finer.set(c.id, finest(CARDS[c.id].front));
  return finer.get(c.id)!;
}
function blankOf(pad: number): Side {
  if (!softer.has(pad)) softer.set(pad, { ...BLANK, fx: [{ k: 'block', n: 2 + pad }] });
  return softer.get(pad)!;
}
/** The same, in a fight: which way up it is. */
export interface Held extends Card {
  over: boolean;
  /** Won't turn over, the next time it's played. */
  pin?: true;
}

export const backOf = (c: Card): Side => (c.back === null ? blankOf(c.pad ?? 0) : c.back === 'trace' ? frontOf(c) : BACKS[c.back].side);
export const facing = (c: Held): Side => (c.over ? backOf(c) : frontOf(c));
export const otherSide = (c: Held): Side => (c.over ? frontOf(c) : backOf(c));
/** Has to be aimed at somebody. */
export const aimed = (s: Side): boolean => s.fx.some((f) => (f.k === 'dmg' || f.k === 'open' || f.k === 'dazed') && !f.all);

export const STARTING_DECK: readonly CardId[] = ['shot', 'shot', 'shot', 'shot', 'guard', 'guard', 'guard', 'guard', 'charge', 'turn'];
