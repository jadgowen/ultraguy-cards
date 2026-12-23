// The cards. Every one has two sides: the FRONT it came with, and a BACK, blank until you draw something on it. Playing a
// card turns it over, so the next time you see it, it's the other side. Pure data: what a side does is a list of effects
// (fight.ts plays them), and what's printed on it is written from the same list (words.ts), so the two can't disagree.

import type { HeroId } from './heroes';
import type { FolkId } from './kit';
import { MATCHES, matchOf } from './matches';

export type Fx =
  /** Damage. `per`: that much `more` for each of something (`Per`). */
  | { k: 'dmg'; n: number; times?: number; all?: true; per?: Per; more?: number }
  | { k: 'block'; n: number; per?: Per; more?: number }
  | { k: 'draw'; n: number }
  | { k: 'energy'; n: number }
  | { k: 'heal'; n: number }
  /** OPEN: takes half as much again. */
  | { k: 'open'; n: number; all?: true }
  /** DAZED: deals a quarter less. */
  | { k: 'dazed'; n: number; all?: true }
  | { k: 'power'; n: number }
  /** Puts up TURRETS / has them all shoot, there and then. */
  | { k: 'build'; n: number }
  | { k: 'fire' }
  /** SPARK: on the next attack, every hit, and then it's gone. */
  | { k: 'spark'; n: number }
  /** Lasts all fight (Perks in fight.ts). */
  | { k: 'perk'; what: Perk; n: number }
  | { k: 'flipHand' }
  /** All the energy you've left goes into it. (After whatever counted it) */
  | { k: 'spend' }
  /** DELETES all of it, for the fight. */
  | { k: 'cutHand' }
  /** DELETES cards you choose. Always last, like `flip`. */
  | { k: 'cut'; n: number }
  /** Turn over cards you choose. Always a side's last effect: the fight waits for you to choose. */
  | { k: 'flip'; n: number };

/** Cards in your hand showing their backs / turned over this turn / TURRETS up / other cards in your hand / DELETED this fight / energy left once it's paid for. */
export type Per = 'backs' | 'flips' | 'turrets' | 'hand' | 'cut' | 'energy';
export const PERKS = ['aegis', 'spring', 'sketch', 'rope', 'turret', 'oil', 'line', 'plate', 'dynamo', 'cling', 'hum', 'encore', 'form', 'scrap', 'lens'] as const;
export type Perk = (typeof PERKS)[number];
export type Kind = 'attack' | 'skill' | 'power' | 'blank';
export type Rarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'junk';

/** `dmg`: on every hit. `cost`: that much less. The rest, as well as whatever else it does. */
export interface Lends { dmg?: number; cost?: number; block?: number; draw?: number; keep?: true; /** Anything else (that doesn't need aiming). */ also?: readonly Fx[]; /** When it's DELETED, front showing. */ gone?: readonly Fx[] }
export interface Side {
  name: string;
  cost: number;
  kind: Kind;
  fx: readonly Fx[];
  /** Gone for the rest of the fight once it's played. */
  erase?: true;
  /** Stays in your hand when your turn ends. */
  keep?: true;
  /** What happens whenever it's turned over from this side, played or not. (Only what doesn't need aiming) */
  turned?: readonly Fx[];
  /** What happens when it's DELETED with this side showing. (The same) */
  gone?: readonly Fx[];
  /** (A back) What it does for the front of the card it's on, for as long as it's there. */
  lends?: Lends;
  /** What's drawn on it: a drawing (src/ui/art.ts), or somebody's portrait. */
  art: string;
}
/** `from`: somebody who has to come home first. `hero`: only they're offered it. */
export interface CardDef { front: Side; rarity: Rarity; from?: FolkId; hero?: HeroId }
export interface BackDef { side: Side; rarity: Exclude<Rarity, 'starter' | 'junk'>; from?: FolkId; hero?: HeroId }

const card = (rarity: Rarity, name: string, cost: number, kind: Kind, art: string, fx: Fx[], erase?: true): CardDef => ({ rarity, front: { name, cost, kind, fx, art, ...(erase && { erase }) } });
const back = (rarity: BackDef['rarity'], name: string, cost: number, kind: Kind, art: string, fx: Fx[], erase?: true): BackDef => ({ rarity, side: { name, cost, kind, fx, art, ...(erase && { erase }) } });

/** With something more to it. */
const plus = (d: CardDef, more: Pick<Side, 'keep' | 'turned' | 'gone'>): CardDef => ({ ...d, front: { ...d.front, ...more } });
const plusBack = (d: BackDef, more: Pick<Side, 'keep' | 'turned' | 'gone' | 'lends'>): BackDef => ({ ...d, side: { ...d.side, ...more } });
const only = <T extends object>(hero: HeroId, d: T) => ({ ...d, hero });

const FRONTS = {
  // --- What you start with ---
  shot: only('ultraguy', card('starter', 'ULTRA SHOT', 1, 'attack', 'shot', [{ k: 'dmg', n: 6 }])),
  guard: card('starter', 'GUARD', 1, 'skill', 'guard', [{ k: 'block', n: 5 }]),
  charge: only('ultraguy', card('starter', 'CHARGE SHOT', 2, 'attack', 'charge', [{ k: 'dmg', n: 9 }, { k: 'open', n: 2 }])),
  turn: card('starter', 'TURN IT OVER', 0, 'skill', 'turn', [{ k: 'flip', n: 1 }]),
  // --- Common ---
  rapid: only('ultraguy', card('common', 'RAPID FIRE', 1, 'attack', 'rapid', [{ k: 'dmg', n: 3, times: 3 }])),
  slide: only('ultraguy', card('common', 'SLIDE KICK', 1, 'attack', 'slide', [{ k: 'dmg', n: 5 }, { k: 'block', n: 4 }])),
  spread: only('ultraguy', card('common', 'SPREAD SHOT', 1, 'attack', 'spread', [{ k: 'dmg', n: 6, all: true }])),
  blade: card('common', 'BIG SWING', 2, 'attack', 'blade', [{ k: 'dmg', n: 18 }]),
  stomp: only('ultraguy', card('common', 'BOOT STOMP', 1, 'attack', 'boot', [{ k: 'dmg', n: 7 }, { k: 'open', n: 1 }])),
  papercut: card('common', 'PAPER CUT', 0, 'attack', 'paper', [{ k: 'dmg', n: 4 }]),
  cover: card('common', 'TAKE COVER', 1, 'skill', 'cover', [{ k: 'block', n: 8 }]),
  flash: card('common', 'FLASHBANG', 1, 'skill', 'flash', [{ k: 'block', n: 5 }, { k: 'dazed', n: 1, all: true }]),
  rayline: card('common', 'GRAPPLE', 1, 'attack', 'rayline', [{ k: 'dmg', n: 6 }, { k: 'draw', n: 1 }]),
  // --- Uncommon ---
  blast: only('ultraguy', card('uncommon', 'ULTRA BLAST', 2, 'attack', 'blast', [{ k: 'dmg', n: 12, all: true }])),
  backhand: card('uncommon', 'BACKHAND', 1, 'attack', 'hand', [{ k: 'dmg', n: 5, per: 'backs', more: 3 }]),
  combo: card('uncommon', 'COMBO', 1, 'attack', 'combo', [{ k: 'dmg', n: 6, per: 'flips', more: 3 }]),
  page: card('uncommon', 'TURN THE PAGE', 1, 'skill', 'page', [{ k: 'draw', n: 2 }, { k: 'flipHand' }]),
  aegis: card('uncommon', 'FORCE FIELD', 1, 'power', 'aegis', [{ k: 'perk', what: 'aegis', n: 4 }], true),
  pip: card('uncommon', 'PIP', 1, 'skill', '@pip', [{ k: 'draw', n: 3 }]),
  rivet: card('uncommon', 'RIVET', 1, 'skill', '@rivet', [{ k: 'block', n: 7 }, { k: 'flip', n: 1 }]),
  dot: card('uncommon', 'DOT', 1, 'skill', '@dot', [{ k: 'heal', n: 6 }], true),
  wick: card('uncommon', 'WICK', 1, 'skill', '@wick', [{ k: 'open', n: 2, all: true }, { k: 'draw', n: 1 }]),
  // --- Rare ---
  overdrive: only('ultraguy', card('rare', 'OVERDRIVE', 1, 'power', 'overdrive', [{ k: 'power', n: 3 }], true)),
  walker: card('rare', 'THE WALKER', 3, 'attack', '@walker', [{ k: 'dmg', n: 14, times: 3 }], true),
  crystal: card('rare', 'FOCUS CRYSTAL', 0, 'skill', 'crystal', [{ k: 'energy', n: 2 }, { k: 'draw', n: 1 }], true),
  spring: only('ultraguy', card('rare', 'SPRING HEELS', 1, 'power', 'spring', [{ k: 'perk', what: 'spring', n: 1 }], true)),
  sketch: card('rare', 'ROUGH SKETCH', 1, 'power', 'pencil', [{ k: 'perk', what: 'sketch', n: 4 }], true),
  // --- What a page can do ---
  bookmark: plus(card('common', 'BOOKMARK', 1, 'skill', 'bookmark', [{ k: 'block', n: 7 }]), { keep: true }),
  popbook: plus(card('common', 'POP-UP BOOK', 1, 'skill', 'popbook', [{ k: 'block', n: 5 }]), { turned: [{ k: 'block', n: 3 }] }),
  origami: plus(card('common', 'ORIGAMI', 1, 'attack', 'origami', [{ k: 'dmg', n: 6 }]), { turned: [{ k: 'dmg', n: 2, all: true }] }),
  dogear: plus(card('uncommon', 'DOG-EAR', 0, 'skill', 'dogear', [{ k: 'block', n: 3 }, { k: 'flip', n: 1 }]), { keep: true }),
  ambush: plus(card('uncommon', 'LIE IN WAIT', 2, 'attack', 'ambush', [{ k: 'dmg', n: 18 }]), { keep: true }),
  flick: plus(card('uncommon', 'FLICK BOOK', 1, 'skill', 'flick', [{ k: 'block', n: 6 }]), { turned: [{ k: 'draw', n: 1 }] }),
  blot: card('uncommon', 'INK BLOT', 2, 'attack', 'blot', [{ k: 'dmg', n: 11, all: true }, { k: 'dazed', n: 1, all: true }]),
  table: card('rare', 'FLIP THE TABLE', 2, 'attack', 'table', [{ k: 'flipHand' }, { k: 'dmg', n: 15, all: true }]),
  lastword: plus(card('rare', 'THE LAST WORD', 3, 'attack', 'lastword', [{ k: 'dmg', n: 32 }]), { keep: true }),
  encore: card('rare', 'ENCORE', 2, 'power', 'encore', [{ k: 'block', n: 3 }, { k: 'perk', what: 'encore', n: 1 }], true),
  // --- And some more of ULTRAGUY'S ---
  doubletake: only('ultraguy', card('uncommon', 'DOUBLE TAKE', 1, 'attack', 'combo', [{ k: 'dmg', n: 8 }, { k: 'flip', n: 1 }])),
  standfast: only('ultraguy', card('uncommon', 'STAND FAST', 2, 'skill', 'cover', [{ k: 'block', n: 14 }, { k: 'draw', n: 1 }])),
  form: only('ultraguy', card('rare', 'ULTRA FORM', 2, 'power', 'overdrive', [{ k: 'power', n: 2 }, { k: 'perk', what: 'form', n: 1 }], true)),
  // (He pours it all into one)
  walljump: only('ultraguy', card('common', 'WALL JUMP', 1, 'skill', 'boot', [{ k: 'block', n: 6, per: 'flips', more: 2 }])),
  fullcharge: only('ultraguy', card('uncommon', 'FULL CHARGE', 1, 'attack', 'charge', [{ k: 'dmg', n: 8, per: 'energy', more: 8 }, { k: 'spend' }])),
  brace: only('ultraguy', card('uncommon', 'BRACE', 0, 'skill', 'guard', [{ k: 'block', n: 4, per: 'energy', more: 7 }, { k: 'spend' }])),
  everything: only('ultraguy', card('rare', 'THE LOT', 0, 'attack', 'blast', [{ k: 'dmg', n: 5, all: true, per: 'energy', more: 9 }, { k: 'spend' }])),
  // --- RIVET'S: put things up, and let them get on with it ---
  spanner: only('rivet', card('starter', 'SPANNER', 1, 'attack', 'spanner', [{ k: 'dmg', n: 6 }])),
  turret: only('rivet', card('starter', 'TURRET', 1, 'skill', 'turret', [{ k: 'build', n: 1 }])),
  rivetgun: only('rivet', card('common', 'RIVET GUN', 1, 'attack', 'rivetgun', [{ k: 'dmg', n: 4, times: 2 }])),
  weld: only('rivet', card('common', 'SPOT WELD', 1, 'skill', 'weld', [{ k: 'block', n: 5, per: 'turrets', more: 1 }])),
  hammer: only('rivet', card('common', 'HAMMER', 2, 'attack', 'hammer', [{ k: 'dmg', n: 12 }, { k: 'block', n: 5 }])),
  flatpack: only('rivet', card('common', 'FLAT PACK', 1, 'skill', 'flatpack', [{ k: 'block', n: 3 }, { k: 'build', n: 1 }])),
  crossfire: only('rivet', card('uncommon', 'CROSSFIRE', 1, 'attack', 'crossfire', [{ k: 'dmg', n: 5, per: 'turrets', more: 2 }])),
  volley: only('rivet', card('uncommon', 'ALL AT ONCE', 1, 'skill', 'spread', [{ k: 'fire' }, { k: 'draw', n: 1 }])),
  pair: only('rivet', card('uncommon', 'A PAIR OF THEM', 2, 'skill', 'pair', [{ k: 'build', n: 2 }, { k: 'block', n: 4 }])),
  oilcan: only('rivet', card('uncommon', 'OIL CAN', 1, 'power', 'oil', [{ k: 'perk', what: 'oil', n: 1 }], true)),
  assembly: only('rivet', card('rare', 'PRODUCTION LINE', 1, 'power', 'factory', [{ k: 'build', n: 1 }, { k: 'perk', what: 'line', n: 1 }], true)),
  riveted: only('rivet', card('rare', 'RIVETED ON', 1, 'power', 'bolted', [{ k: 'perk', what: 'plate', n: 1 }], true)),
  bigone: only('rivet', card('rare', 'THE BIG ONE', 2, 'attack', 'blast', [{ k: 'dmg', n: 8, all: true, per: 'turrets', more: 3 }])),
  // --- PIP'S: turn things over, and save it up ---
  zap: only('pip', card('starter', 'ZAP', 1, 'attack', 'zap', [{ k: 'dmg', n: 5 }])),
  buzz: only('pip', card('starter', 'BUZZ', 0, 'skill', 'spark', [{ k: 'spark', n: 3 }])),
  bzzt: only('pip', card('common', 'BZZT', 1, 'attack', 'bzzt', [{ k: 'dmg', n: 2, times: 3 }])),
  crackle: only('pip', card('common', 'CRACKLE', 1, 'skill', 'crackle', [{ k: 'block', n: 6 }, { k: 'spark', n: 2 }])),
  bwee: only('pip', card('common', 'BWEE!', 0, 'skill', 'bwee', [{ k: 'spark', n: 1 }, { k: 'draw', n: 1 }])),
  dart: only('pip', card('common', 'DART', 0, 'attack', 'dart', [{ k: 'dmg', n: 3 }, { k: 'block', n: 2 }])),
  pounce: only('pip', card('uncommon', 'POUNCE', 1, 'attack', 'paw', [{ k: 'dmg', n: 4, per: 'hand', more: 2 }])),
  charged: only('pip', card('uncommon', 'FULLY CHARGED', 1, 'skill', 'battery', [{ k: 'spark', n: 9 }])),
  juggle: only('pip', card('uncommon', 'JUGGLE', 0, 'skill', 'juggle', [{ k: 'spark', n: 3 }, { k: 'flip', n: 2 }])),
  burrow: only('pip', card('uncommon', 'UNDER THE PILE', 1, 'skill', 'pile', [{ k: 'block', n: 4, per: 'hand', more: 1 }])),
  dynamo: only('pip', card('uncommon', 'DYNAMO', 1, 'power', 'dynamo', [{ k: 'perk', what: 'dynamo', n: 3 }], true)),
  cling: only('pip', card('rare', 'STATIC CLING', 2, 'power', 'cling', [{ k: 'perk', what: 'cling', n: 1 }], true)),
  storm: only('pip', card('rare', 'STORM IN A TIN', 2, 'attack', 'storm', [{ k: 'dmg', n: 4, times: 3, all: true }])),
  hum: only('pip', card('rare', 'STILL HUMMING', 1, 'power', 'hum', [{ k: 'spark', n: 4 }, { k: 'perk', what: 'hum', n: 1 }], true)),
  // --- CULL'S: less and less of it, and more and more of what's left ---
  snap: only('cull', card('starter', 'SNAP', 1, 'attack', 'camera', [{ k: 'dmg', n: 6 }])),
  trim: only('cull', card('starter', 'TRIM', 0, 'skill', 'scissors', [{ k: 'block', n: 3 }, { k: 'cut', n: 1 }])),
  crop: only('cull', card('common', 'CROP', 1, 'attack', 'crop', [{ k: 'dmg', n: 9 }, { k: 'cut', n: 1 }])),
  offcut: only('cull', plus(card('common', 'OFFCUT', 1, 'attack', 'paper', [{ k: 'dmg', n: 7 }]), { gone: [{ k: 'dmg', n: 7, all: true }] })),
  frame: only('cull', plus(card('common', 'SPARE FRAME', 1, 'skill', 'film', [{ k: 'block', n: 7 }]), { gone: [{ k: 'draw', n: 2 }] })),
  wide: only('cull', card('common', 'WIDE ANGLE', 1, 'attack', 'spread', [{ k: 'dmg', n: 5, all: true, per: 'cut', more: 1 }])),
  shutter: only('cull', card('common', 'SHUTTER', 1, 'skill', 'shutter', [{ k: 'block', n: 6, per: 'cut', more: 1 }])),
  splice: only('cull', card('uncommon', 'SPLICE', 0, 'skill', 'film', [{ k: 'draw', n: 2 }, { k: 'cut', n: 1 }])),
  closeup: only('cull', card('uncommon', 'CLOSE-UP', 1, 'attack', 'camera', [{ k: 'dmg', n: 6, per: 'cut', more: 2 }])),
  blooper: only('cull', plus(card('uncommon', 'BLOOPER', 0, 'skill', 'clapper', [{ k: 'block', n: 4 }]), { gone: [{ k: 'energy', n: 2 }] })),
  strikeset: only('cull', card('uncommon', 'STRIKE THE SET', 2, 'skill', 'cover', [{ k: 'block', n: 15 }, { k: 'cut', n: 2 }])),
  waste: only('cull', card('uncommon', 'NO WASTE', 1, 'power', 'bin', [{ k: 'perk', what: 'scrap', n: 3 }], true)),
  redlight: only('cull', card('rare', 'THE RED LIGHT', 1, 'power', 'redlight', [{ k: 'perk', what: 'lens', n: 4 }], true)),
  wrap: only('cull', card('rare', 'THAT’S A WRAP', 2, 'attack', 'clapper', [{ k: 'cutHand' }, { k: 'dmg', n: 8, all: true, per: 'cut', more: 2 }])),
  onetake: only('cull', card('rare', 'ONE TAKE', 2, 'attack', 'redlight', [{ k: 'dmg', n: 10, per: 'cut', more: 4 }])),
  // --- Nobody's idea of a card. (Turn it over, and it's only a BLANK) ---
  glitch: card('junk', 'GLITCH', 1, 'skill', 'glitch', [], true),
  // --- And whoever's come home ---
  percy: { ...card('uncommon', 'PERCY', 0, 'skill', '@percy', [{ k: 'draw', n: 1 }, { k: 'flip', n: 2 }]), from: 'percy' },
  coral: { ...card('uncommon', 'CORAL', 1, 'skill', '@coral', [{ k: 'block', n: 5, per: 'backs', more: 3 }]), from: 'coral' },
  miles: { ...card('rare', 'MILES', 1, 'skill', '@miles', [{ k: 'draw', n: 2 }, { k: 'energy', n: 1 }]), from: 'miles' },
  reed: { ...card('uncommon', 'REED', 1, 'skill', '@reed', [{ k: 'block', n: 6 }, { k: 'dazed', n: 2 }]), from: 'reed' },
  mayor: { ...card('uncommon', 'THE MAYOR', 1, 'skill', '@mayor', [{ k: 'open', n: 1, all: true }, { k: 'dazed', n: 1, all: true }, { k: 'block', n: 3 }]), from: 'mayor' },
  plum: { ...card('rare', 'PLUM', 1, 'power', '@plum', [{ k: 'perk', what: 'rope', n: 1 }], true), from: 'plum' },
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
  bunker: back('uncommon', 'BUNKER', 2, 'skill', 'aegis', [{ k: 'block', n: 19 }]),
  overleaf: back('uncommon', 'OVERLEAF', 0, 'skill', 'page', [{ k: 'block', n: 3 }, { k: 'draw', n: 1 }, { k: 'flip', n: 1 }]),
  hook: back('uncommon', 'HOOK', 1, 'skill', 'rayline', [{ k: 'block', n: 7 }, { k: 'draw', n: 2 }]),
  spare: back('rare', 'SPARE CELL', 0, 'skill', 'crystal', [{ k: 'energy', n: 1 }, { k: 'draw', n: 1 }]),
  rush: back('rare', 'RUSH', 1, 'power', 'overdrive', [{ k: 'power', n: 1 }, { k: 'block', n: 9 }]),
  patch: back('rare', 'PATCH UP', 0, 'skill', 'heart', [{ k: 'heal', n: 5 }], true),
  portrait: { ...back('uncommon', 'SELF PORTRAIT', 1, 'skill', 'pencil', [{ k: 'block', n: 10 }, { k: 'flip', n: 2 }]), from: 'percy' },
  tidepool: { ...back('uncommon', 'TIDE POOL', 1, 'skill', 'aegis', [{ k: 'block', n: 9 }, { k: 'draw', n: 1 }]), from: 'coral' },
  timetable: { ...back('uncommon', 'TIMETABLE', 0, 'skill', 'page', [{ k: 'draw', n: 3 }], true), from: 'miles' },
  reedbed: { ...back('common', 'REEDBED', 1, 'attack', 'slide', [{ k: 'dmg', n: 6 }, { k: 'dazed', n: 1 }, { k: 'block', n: 3 }]), from: 'reed' },
  decree: { ...back('uncommon', 'DECREE', 2, 'attack', 'blast', [{ k: 'dmg', n: 13, all: true }, { k: 'dazed', n: 1, all: true }]), from: 'mayor' },
  belay: { ...back('rare', 'BELAY', 1, 'skill', 'rayline', [{ k: 'block', n: 8 }, { k: 'energy', n: 1 }]), from: 'plum' },
  flyleaf: plusBack(back('common', 'FLYLEAF', 0, 'skill', 'page', [{ k: 'block', n: 3 }]), { turned: [{ k: 'block', n: 2 }] }),
  postscript: plusBack(back('common', 'POSTSCRIPT', 1, 'attack', 'pencil', [{ k: 'dmg', n: 9 }]), { keep: true }),
  blurb: back('uncommon', 'BLURB', 0, 'skill', 'bwee', [{ k: 'open', n: 1 }, { k: 'dazed', n: 1 }]),
  spine: plusBack(back('uncommon', 'SPINE', 1, 'skill', 'bookmark', [{ k: 'block', n: 10 }]), { turned: [{ k: 'draw', n: 1 }] }),
  twist: plusBack(back('rare', 'THE TWIST', 1, 'attack', 'blot', [{ k: 'dmg', n: 9, all: true }]), { turned: [{ k: 'dmg', n: 4, all: true }] }),
  // (These do something for the front)
  bleed: plusBack(back('common', 'BLEED', 1, 'attack', 'blot', [{ k: 'dmg', n: 6 }]), { lends: { dmg: 3 } }),
  lining: plusBack(back('common', 'LINING', 1, 'skill', 'plate', [{ k: 'block', n: 6 }]), { lends: { block: 3 } }),
  clip: plusBack(back('common', 'PAPERCLIP', 0, 'skill', 'clip', [{ k: 'block', n: 4 }]), { lends: { keep: true } }),
  margin: plusBack(back('uncommon', 'MARGIN NOTES', 1, 'skill', 'pencil', [{ k: 'block', n: 7 }]), { lends: { draw: 1 } }),
  cutout: plusBack(back('rare', 'CUT-OUT', 2, 'attack', 'cutout', [{ k: 'dmg', n: 10 }]), { lends: { cost: 1 } }),
  pressed: plusBack(back('rare', 'PRESSED HARD', 1, 'attack', 'pressed', [{ k: 'dmg', n: 9 }]), { lends: { dmg: 5 } }),
  followup: only('ultraguy', back('common', 'FOLLOW-UP', 1, 'attack', 'rapid', [{ k: 'dmg', n: 8 }, { k: 'draw', n: 1 }])),
  nature: only('ultraguy', plusBack(back('rare', 'SECOND NATURE', 1, 'skill', 'overdrive', [{ k: 'block', n: 8 }]), { lends: { also: [{ k: 'power', n: 1 }] } })),
  wired: only('rivet', plusBack(back('uncommon', 'WIRED IN', 1, 'skill', 'bolted', [{ k: 'block', n: 4 }]), { lends: { also: [{ k: 'build', n: 1 }] } })),
  static: only('pip', plusBack(back('common', 'STATIC', 0, 'skill', 'cling', [{ k: 'spark', n: 4 }]), { lends: { also: [{ k: 'spark', n: 2 }] } })),
  loose: only('cull', plusBack(back('uncommon', 'LOOSE END', 1, 'attack', 'film', [{ k: 'dmg', n: 8 }]), { lends: { gone: [{ k: 'dmg', n: 6, all: true }] } })),
  reserves: only('ultraguy', back('uncommon', 'RESERVES', 0, 'attack', 'charge', [{ k: 'dmg', n: 5, per: 'energy', more: 6 }, { k: 'spend' }])),
  backflip: only('ultraguy', back('uncommon', 'BACKFLIP', 0, 'skill', 'spring', [{ k: 'block', n: 5 }, { k: 'flip', n: 1 }])),
  underside: only('rivet', back('common', 'UNDERSIDE', 1, 'skill', 'bolted', [{ k: 'block', n: 7, per: 'turrets', more: 1 }])),
  popup: only('rivet', back('uncommon', 'POP-UP', 1, 'skill', 'flatpack', [{ k: 'build', n: 1 }, { k: 'block', n: 6 }])),
  misfire: only('rivet', back('uncommon', 'MISFIRE', 0, 'skill', 'turret', [{ k: 'fire' }, { k: 'draw', n: 1 }])),
  prickle: only('pip', back('common', 'PRICKLE', 0, 'skill', 'spark', [{ k: 'spark', n: 5 }])),
  aftershock: only('pip', back('uncommon', 'AFTERSHOCK', 1, 'attack', 'zap', [{ k: 'dmg', n: 8 }, { k: 'spark', n: 3 }])),
  earthed: only('pip', back('uncommon', 'EARTHED', 1, 'skill', 'crackle', [{ k: 'block', n: 8 }, { k: 'spark', n: 3 }])),
  jumpcut: only('cull', back('common', 'JUMP CUT', 0, 'skill', 'scissors', [{ k: 'block', n: 5 }, { k: 'cut', n: 1 }])),
  negative: only('cull', back('uncommon', 'NEGATIVE', 1, 'attack', 'film', [{ k: 'dmg', n: 8, per: 'cut', more: 1 }])),
  outtake: only('cull', plusBack(back('uncommon', 'OUT-TAKE', 1, 'skill', 'clapper', [{ k: 'block', n: 8 }]), { gone: [{ k: 'energy', n: 1 }, { k: 'draw', n: 1 }] })),
} satisfies Record<string, BackDef>;
export type DrawnId = keyof typeof BACKS_DRAWN;
export type BackId = DrawnId | 'trace';
export const BACKS: Record<DrawnId, BackDef> = BACKS_DRAWN;
export const BACK_IDS: readonly BackId[] = [...(Object.keys(BACKS_DRAWN) as DrawnId[]), 'trace'];
export const backHero = (b: BackId): HeroId | undefined => (b === 'trace' ? undefined : BACKS[b].hero);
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
  const i = s.fx.findIndex((f) => f.k === 'dmg' || f.k === 'block' || f.k === 'heal' || f.k === 'power' || f.k === 'perk' || f.k === 'spark');
  return { ...s, fx: i < 0 ? [{ k: 'block', n: 2 }, ...s.fx] : s.fx.map((f, k) => (k === i ? { ...f, n: (f as { n: number }).n + 1 } as Fx : f)) };
}
/** With whatever its back (or being half of a match) does for it. */
function lent(s: Side, l: Lends): Side {
  const fx = s.fx.map((f) => (f.k === 'dmg' && l.dmg ? { ...f, n: f.n + l.dmg } : f));
  /** Onto what's there already, if it does that anyway; or else it's one more thing. */
  const more = (add: readonly Fx[]): Fx[] => add.filter((x) => {
    const i = fx.findIndex((f) => f.k === x.k && f.k !== 'dmg' && f.k !== 'perk' && 'n' in f && ('all' in f) === ('all' in x));
    if (i >= 0) fx[i] = { ...fx[i], n: (fx[i] as { n: number }).n + (x as { n: number }).n } as Fx;
    return i < 0;
  });
  const start = more(l.draw ? [{ k: 'draw', n: l.draw }] : []), after = more([...(l.block ? [{ k: 'block' as const, n: l.block }] : []), ...(l.also ?? [])]);
  const first = fx[0]?.k === 'flip' || fx[0]?.k === 'cut' ? 0 : 1; // (those have to come last)
  return { ...s, cost: Math.max(0, s.cost - (l.cost ?? 0)), ...(l.keep && { keep: true as const }), ...(l.gone && { gone: [...(s.gone ?? []), ...l.gone] }), fx: [...start, ...fx.slice(0, first), ...after, ...fx.slice(first)] };
}
const helped = new Map<string, Side>();
export function frontOf(c: Card): Side {
  let s = CARDS[c.id].front;
  if (c.fine) {
    if (!finer.has(c.id)) finer.set(c.id, finest(s));
    s = finer.get(c.id)!;
  }
  const l = c.back && c.back !== 'trace' ? (BACKS[c.back].side as Side).lends : undefined;
  const m = matchOf(c.id, c.back);
  if (!l && !m) return s;
  const key = `${c.id} ${c.back} ${c.fine ? 1 : 0}`;
  if (!helped.has(key)) helped.set(key, lent(l ? lent(s, l) : s, m ? MATCHES[m].front : {}));
  return helped.get(key)!;
}
/** Whether a back that does something for the front would do anything for this one. */
export function suits(id: CardId, b: BackId): boolean {
  const l = b === 'trace' ? undefined : BACKS[b].side.lends, f = CARDS[id].front;
  return !l || ((!l.dmg || f.fx.some((x) => x.k === 'dmg')) && (!l.cost || f.cost > 0) && (!l.keep || !f.keep));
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

const matched = new Map<string, Side>();
export function backOf(c: Card): Side {
  if (c.back === null) return blankOf(c.pad ?? 0);
  if (c.back === 'trace') return frontOf(c);
  const s = BACKS[c.back].side, m = matchOf(c.id, c.back);
  if (!m) return s;
  if (!matched.has(m)) matched.set(m, lent(s, MATCHES[m].rear));
  return matched.get(m)!;
}
export const facing = (c: Held): Side => (c.over ? backOf(c) : frontOf(c));
export const otherSide = (c: Held): Side => (c.over ? frontOf(c) : backOf(c));
/** Has to be aimed at somebody. */
export const aimed = (s: Side): boolean => s.fx.some((f) => (f.k === 'dmg' || f.k === 'open' || f.k === 'dazed') && !f.all);
