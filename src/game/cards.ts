// The cards. Every one has two sides: the FRONT it came with, and a BACK, blank until you draw something on it. Playing a
// card turns it over, so the next time you see it, it's the other side. Pure data: what a side does is a list of effects
// (fight.ts plays them), and what's printed on it is written from the same list (words.ts), so the two can't disagree.

export type Fx =
  /** Damage. `per`: that much more for each card showing its back in your hand / each card turned over this turn. */
  | { k: 'dmg'; n: number; times?: number; all?: true; per?: 'backs' | 'flips'; more?: number }
  | { k: 'block'; n: number }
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

export type Perk = 'aegis' | 'spring' | 'sketch';
export type Kind = 'attack' | 'skill' | 'power' | 'blank';
export type Rarity = 'starter' | 'common' | 'uncommon' | 'rare';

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
export interface CardDef { front: Side; rarity: Rarity }
export interface BackDef { side: Side; rarity: Exclude<Rarity, 'starter'> }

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
  blade: card('common', 'EDGE BLADE', 2, 'attack', 'blade', [{ k: 'dmg', n: 15 }]),
  stomp: card('common', 'BOOT STOMP', 1, 'attack', 'boot', [{ k: 'dmg', n: 7 }, { k: 'open', n: 1 }]),
  papercut: card('common', 'PAPER CUT', 0, 'attack', 'paper', [{ k: 'dmg', n: 4 }]),
  cover: card('common', 'TAKE COVER', 1, 'skill', 'cover', [{ k: 'block', n: 8 }]),
  flash: card('common', 'FLASHBANG', 1, 'skill', 'flash', [{ k: 'block', n: 5 }, { k: 'dazed', n: 1, all: true }]),
  rayline: card('common', 'RAY LINE', 1, 'attack', 'rayline', [{ k: 'dmg', n: 6 }, { k: 'draw', n: 1 }]),
  // --- Uncommon ---
  blast: card('uncommon', 'ULTRA BLAST', 2, 'attack', 'blast', [{ k: 'dmg', n: 12, all: true }]),
  backhand: card('uncommon', 'BACKHAND', 1, 'attack', 'hand', [{ k: 'dmg', n: 5, per: 'backs', more: 3 }]),
  combo: card('uncommon', 'COMBO', 1, 'attack', 'combo', [{ k: 'dmg', n: 5, per: 'flips', more: 2 }]),
  page: card('uncommon', 'TURN THE PAGE', 1, 'skill', 'page', [{ k: 'draw', n: 2 }, { k: 'flipHand' }]),
  aegis: card('uncommon', 'AEGIS SHELL', 1, 'power', 'aegis', [{ k: 'perk', what: 'aegis', n: 3 }]),
  pip: card('uncommon', 'PIP', 1, 'skill', '@pip', [{ k: 'draw', n: 3 }]),
  rivet: card('uncommon', 'RIVET', 1, 'skill', '@rivet', [{ k: 'block', n: 7 }, { k: 'flip', n: 1 }]),
  dot: card('uncommon', 'DOT', 1, 'skill', '@dot', [{ k: 'heal', n: 6 }], true),
  wick: card('uncommon', 'WICK', 1, 'skill', '@wick', [{ k: 'open', n: 2, all: true }, { k: 'draw', n: 1 }]),
  // --- Rare ---
  overdrive: card('rare', 'OVERDRIVE', 2, 'power', 'overdrive', [{ k: 'power', n: 3 }]),
  walker: card('rare', 'THE WALKER', 3, 'attack', '@walker', [{ k: 'dmg', n: 10, times: 3 }], true),
  crystal: card('rare', 'FOCUS CRYSTAL', 0, 'skill', 'crystal', [{ k: 'energy', n: 2 }, { k: 'draw', n: 1 }], true),
  spring: card('rare', 'VERTEX BOOTS', 1, 'power', 'spring', [{ k: 'perk', what: 'spring', n: 1 }]),
  sketch: card('rare', 'ROUGH SKETCH', 1, 'power', 'pencil', [{ k: 'perk', what: 'sketch', n: 4 }]),
} satisfies Record<string, CardDef>;
export type CardId = keyof typeof FRONTS;
export const CARDS: Record<CardId, CardDef> = FRONTS;
export const CARD_IDS = Object.keys(FRONTS) as CardId[];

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
} satisfies Record<string, BackDef>;
export type DrawnId = keyof typeof BACKS_DRAWN;
export type BackId = DrawnId | 'trace';
export const BACKS: Record<DrawnId, BackDef> = BACKS_DRAWN;
export const BACK_IDS: readonly BackId[] = [...(Object.keys(BACKS_DRAWN) as DrawnId[]), 'trace'];
export const backRarity = (b: BackId): BackDef['rarity'] => (b === 'trace' ? 'uncommon' : BACKS[b].rarity);

/** One card in your deck. */
export interface Card { uid: number; id: CardId; back: BackId | null }
/** The same, in a fight: which way up it is. */
export interface Held extends Card { over: boolean }

export const backOf = (c: Card): Side => (c.back === null ? BLANK : c.back === 'trace' ? CARDS[c.id].front : BACKS[c.back].side);
export const facing = (c: Held): Side => (c.over ? backOf(c) : CARDS[c.id].front);
export const otherSide = (c: Held): Side => (c.over ? CARDS[c.id].front : backOf(c));
/** Has to be aimed at somebody. */
export const aimed = (s: Side): boolean => s.fx.some((f) => (f.k === 'dmg' || f.k === 'open' || f.k === 'dazed') && !f.all);

export const STARTING_DECK: readonly CardId[] = ['shot', 'shot', 'shot', 'shot', 'guard', 'guard', 'guard', 'guard', 'charge', 'turn'];
