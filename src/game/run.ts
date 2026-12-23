// A run: your deck, your life, the way there, and what you're in the middle of. All of it plain data (src/save.ts keeps
// it as it is). Pure.
import { BACK_IDS, type BackId, CARDS, CARD_IDS, type Card, type CardId, type Rarity, STARTING_DECK, backRarity } from './cards';
import { BOSS, EASY, type EnemyId, HARD, MINIBOSS } from './enemies';
import { type Fight, startFight } from './fight';
import { type Dice, below, pick, roll, shuffled } from './rng';
import { TOOLS, TOOL_IDS, type ToolId } from './tools';

export const LIFE = 70;
/** An orange at DOT'S mends this much of you. */
export const REST = 0.35;
export const LANES = 3;

export type Stop = 'fight' | 'miniboss' | 'rest' | 'shop' | 'boss';
export interface Node { stop: Stop; lane: number; to: number[]; foes: EnemyId[] }
export type Stage =
  | { k: 'map' }
  | { k: 'fight' }
  /** Null: had it, or left it. */
  | { k: 'reward'; bolts: number; cards: CardId[] | null; backs: BackId[] | null; tools: ToolId[] | null }
  | { k: 'rest'; backs: BackId[] }
  /** What's still on the shelf, and whether he'll still rub one out for you. */
  | { k: 'shop'; tools: ToolId[]; cards: CardId[]; backs: BackId[]; rub: boolean }
  | { k: 'won' }
  | { k: 'lost' };
export interface Run {
  version: number;
  dice: Dice;
  hp: number;
  maxHp: number;
  deck: Card[];
  bolts: number;
  tools: ToolId[];
  uid: number;
  map: Node[][];
  /** The lanes you've taken, a row at a time. */
  path: number[];
  stage: Stage;
  fight: Fight | null;
}
export const VERSION = 2;

/** Nine stops. The fifth has THE WRECKER in one lane; the sixth's always RIVET'S; the last before VERTEX is always DOT'S. */
const ROWS = 9, SHOP_ROW = 5;
function buildMap(d: Dice): Node[][] {
  const map: Node[][] = [];
  const easy = shuffled(d, EASY), hard = shuffled(d, HARD);
  const wreckerLane = below(d, LANES), restLane = (wreckerLane + 1 + below(d, LANES - 1)) % LANES;
  let e = 0, h = 0;
  for (let row = 0; row < ROWS; row++) {
    if (row === ROWS - 1) { map.push([{ stop: 'boss', lane: 1, to: [], foes: [...BOSS] }]); break; }
    const early = row < 2;
    map.push(Array.from({ length: LANES }, (_, lane): Node => {
      const stop: Stop = row === ROWS - 2 || (row === 2 && lane === restLane) ? 'rest' : row === SHOP_ROW ? 'shop' : row === 4 && lane === wreckerLane ? 'miniboss' : 'fight';
      const foes = stop === 'rest' || stop === 'shop' ? [] : stop === 'miniboss' ? MINIBOSS : early ? easy[e++ % easy.length] : hard[h++ % hard.length];
      // Straight on, and maybe across. (From the row before DOT'S last stand, it all comes together)
      const to = row === ROWS - 2 ? [0] : [lane];
      if (row < ROWS - 2) for (const n of [lane - 1, lane + 1]) if (n >= 0 && n < LANES && roll(d) < 0.4) to.push(n);
      return { stop, lane, to: to.sort(), foes: [...foes] };
    }));
  }
  // However you've come, THE WRECKER can be got to, and got round
  const before = map[3];
  for (const n of before) for (const lane of [n.lane - 1, n.lane + 1]) if ((n.lane === wreckerLane || lane === wreckerLane) && lane >= 0 && lane < LANES && !n.to.includes(lane)) n.to = [...n.to, lane].sort();
  return map;
}

export function newRun(seed: number): Run {
  const dice: Dice = { seed: seed | 0 };
  return {
    version: VERSION, dice, hp: LIFE, maxHp: LIFE, deck: STARTING_DECK.map((id, i) => ({ uid: i + 1, id, back: null })), uid: STARTING_DECK.length + 1, bolts: 0, tools: [],
    map: buildMap(dice), path: [], stage: { k: 'map' }, fight: null,
  };
}

export const rowOf = (r: Run): number => r.path.length - 1;
export const nodeAt = (r: Run): Node | null => (r.path.length ? r.map[rowOf(r)][r.path[rowOf(r)]] : null);
/** Where you can go next: places in the next row. */
export function ways(r: Run): number[] {
  const at = nodeAt(r);
  return at ? at.to : r.map[0].map((_, i) => i);
}

/** Off you go. */
export function go(r: Run, i: number): boolean {
  if (r.stage.k !== 'map' || !ways(r).includes(i)) return false;
  r.path.push(i);
  const n = nodeAt(r)!;
  if (n.stop === 'rest') r.stage = { k: 'rest', backs: offerBacks(r.dice) };
  else if (n.stop === 'shop') r.stage = stock(r);
  else {
    r.stage = { k: 'fight' };
    r.fight = startFight(r.deck, r.hp, r.maxHp, n.foes, r.dice, r.tools);
    r.dice = r.fight.dice;
  }
  return true;
}

const ODDS: Record<'fight' | 'miniboss', Record<'uncommon' | 'rare', number>> = { fight: { rare: 0.06, uncommon: 0.36 }, miniboss: { rare: 1, uncommon: 0 } };
function rarity(d: Dice, from: 'fight' | 'miniboss'): Rarity {
  const x = roll(d), o = ODDS[from];
  return x < o.rare ? 'rare' : x < o.rare + o.uncommon ? 'uncommon' : 'common';
}
function three<T>(d: Dice, all: readonly T[], of: (t: T) => Rarity, from: 'fight' | 'miniboss'): T[] {
  const out: T[] = [];
  while (out.length < 3) {
    const want = rarity(d, from);
    out.push(pick(d, all.filter((t) => of(t) === want && !out.includes(t))));
  }
  return out;
}
export const offerCards = (d: Dice, from: 'fight' | 'miniboss' = 'fight'): CardId[] => three(d, CARD_IDS, (c) => CARDS[c].rarity, from);
export const offerBacks = (d: Dice, from: 'fight' | 'miniboss' = 'fight'): BackId[] => three(d, BACK_IDS, backRarity, from);

/** Tools you haven't got, no two the same: fewer than you asked for, if that's all there are. */
export const offerTools = (r: Run, n: number): ToolId[] => shuffled(r.dice, TOOL_IDS.filter((t) => !r.tools.includes(t))).slice(0, n);

// --- RIVET'S ---
export const PRICE = {
  tool: { common: 55, uncommon: 75, rare: 95 },
  card: { starter: 0, common: 20, uncommon: 32, rare: 50 },
  back: { common: 18, uncommon: 28, rare: 42 },
  rub: 35,
};
/** What a fight pays (about: a few bolts either way). */
const PAY = { early: 14, fight: 20, miniboss: 35 };
export const toolPrice = (t: ToolId): number => PRICE.tool[TOOLS[t].tier];
export const cardPrice = (c: CardId): number => PRICE.card[CARDS[c].rarity];
export const backPrice = (b: BackId): number => PRICE.back[backRarity(b)];
const stock = (r: Run): Stage => ({ k: 'shop', tools: offerTools(r, 3), cards: offerCards(r.dice), backs: offerBacks(r.dice), rub: true });

export function gainTool(r: Run, t: ToolId): void {
  r.tools.push(t);
  if (t === 'heart') { r.maxHp += 10; r.hp += 10; }
}
function pay(r: Run, price: number): boolean {
  if (r.bolts < price) return false;
  r.bolts -= price;
  return true;
}
const without = <T>(from: T[], one: T): T[] => from.filter((x) => x !== one);
export function buyTool(r: Run, t: ToolId): boolean {
  const s = r.stage;
  if (s.k !== 'shop' || !s.tools.includes(t) || !pay(r, toolPrice(t))) return false;
  s.tools = without(s.tools, t);
  gainTool(r, t);
  return true;
}
export function buyCard(r: Run, c: CardId): boolean {
  const s = r.stage;
  if (s.k !== 'shop' || !s.cards.includes(c) || !pay(r, cardPrice(c))) return false;
  s.cards = without(s.cards, c);
  r.deck.push({ uid: r.uid++, id: c, back: null });
  return true;
}
/** One of the tools THE WRECKER had on it (null: leaves them). */
export function takeTool(r: Run, t: ToolId | null): boolean {
  if (r.stage.k !== 'reward' || !r.stage.tools || (t && !r.stage.tools.includes(t))) return false;
  if (t) gainTool(r, t);
  r.stage.tools = null;
  return true;
}

/** The fight's done, one way or the other: what's next. */
export function settle(r: Run): void {
  const f = r.fight;
  if (!f?.over || r.stage.k !== 'fight') return;
  r.hp = f.you.hp;
  r.dice = f.dice; // (loaded from a save, they're two)
  r.fight = null;
  const stop = nodeAt(r)!.stop;
  if (f.over === 'lost') r.stage = { k: 'lost' };
  else if (stop === 'boss') r.stage = { k: 'won' };
  else {
    const from = stop === 'miniboss' ? 'miniboss' : 'fight';
    if (r.tools.includes('sky')) r.hp = Math.min(r.maxHp, r.hp + 4);
    const bolts = PAY[from === 'miniboss' ? from : rowOf(r) < 2 ? 'early' : 'fight'] - 2 + below(r.dice, 5);
    r.bolts += bolts;
    r.stage = { bolts, tools: from === 'miniboss' ? offerTools(r, 2) : null, k: 'reward', cards: offerCards(r.dice, from), backs: offerBacks(r.dice, from) };
  }
}

/** Takes one of the cards on offer (null: leaves them). */
export function takeCard(r: Run, id: CardId | null): boolean {
  if (r.stage.k !== 'reward' || !r.stage.cards || (id && !r.stage.cards.includes(id))) return false;
  if (id) r.deck.push({ uid: r.uid++, id, back: null });
  r.stage.cards = null;
  return true;
}
/** A tracing of something that's erased when it's played would never be seen. */
export const canDraw = (c: Card, b: BackId): boolean => c.back !== b && !CARDS[c.id].front.erase && (b !== 'trace' || c.id !== 'turn');
/** Draws one of the backs on offer on a card of yours. At DOT'S, that's what you stopped for. */
export function drawBack(r: Run, b: BackId | null, uid?: number): boolean {
  const s = r.stage;
  if (s.k === 'reward' && s.backs && b === null) { s.backs = null; return true; }
  const on = r.deck.find((c) => c.uid === uid);
  if ((s.k !== 'reward' && s.k !== 'rest' && s.k !== 'shop') || !b || !s.backs?.includes(b) || !on || !canDraw(on, b)) return false;
  if (s.k === 'shop' && !pay(r, backPrice(b))) return false;
  on.back = b;
  if (s.k === 'shop') s.backs = without(s.backs, b);
  else if (s.k === 'rest') r.stage = { k: 'map' };
  else s.backs = null;
  return true;
}
/** On from the reward, or RIVET'S, whatever's left on the table. */
export function moveOn(r: Run): void {
  if (r.stage.k === 'reward' || r.stage.k === 'shop') r.stage = { k: 'map' };
}
export const orange = (r: Run): number => Math.min(r.maxHp - r.hp, Math.round(r.maxHp * REST));
export function eat(r: Run): boolean {
  if (r.stage.k !== 'rest') return false;
  r.hp += orange(r);
  r.stage = { k: 'map' };
  return true;
}
/** Rubs a card out of your deck for good. (DOT does it for nothing, but then you've had your one thing) */
export function rubOut(r: Run, uid: number): boolean {
  const s = r.stage;
  if ((s.k !== 'rest' && s.k !== 'shop') || !r.deck.some((c) => c.uid === uid) || r.deck.length <= 5) return false;
  if (s.k === 'shop') { if (!s.rub || !pay(r, PRICE.rub)) return false; s.rub = false; } else r.stage = { k: 'map' };
  r.deck = r.deck.filter((c) => c.uid !== uid);
  return true;
}

/** A run saved by an older version, brought up to date; null if it can't be. (1: before there were tools, or RIVET'S) */
export function upToDate(r: Run): Run | null {
  if (r.version === 1) {
    Object.assign(r, { version: 2, bolts: 0, tools: [] });
    if (r.stage.k === 'reward') Object.assign(r.stage, { bolts: 0, tools: null });
    if (r.fight) Object.assign(r.fight, { tools: [], tally: { attacks: 0, played: 0, hurt: false, dashed: false } });
  }
  return r.version === VERSION ? r : null;
}
