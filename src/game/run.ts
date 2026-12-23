// A run: your deck, your life, the way there, and what you're in the middle of. All of it plain data (src/save.ts keeps
// it as it is). Pure.
import { BACK_IDS, type BackId, CARDS, CARD_IDS, type Card, type CardId, type Rarity, PERKS, suits, backFrom, backHero, backRarity } from './cards';
import { DARES, DARE_IDS } from './dares';
import { type EventId, happen } from './events';
import { HEROES } from './heroes';
import { type Kit, bareKit, hard } from './kit';
import type { EnemyId } from './enemies';
import { ACTS, PLACES, type PlaceId, placesIn } from './places';
import { type Fight, type Harder, startFight } from './fight';
import type { TwistId } from './twists';
import { type Dice, below, pick, roll, shuffled } from './rng';
import { POCKETS, STICKER_IDS, type StickerId } from './stickers';
import { TOOLS, TOOL_IDS, type ToolId } from './tools';

/** An orange at DOT'S mends this much of you. */
export const REST = 0.35;
export const LANES = 3;

export type Stop = 'fight' | 'miniboss' | 'rest' | 'shop' | 'event' | 'boss';
export interface Node { stop: Stop; lane: number; to: number[]; foes: EnemyId[] }
export type Stage =
  /** The toolbox, before you've set out. */
  | { k: 'start'; tools: ToolId[] }
  | { k: 'map' }
  /** The act's over: where to next? */
  | { k: 'where'; places: PlaceId[] }
  | { k: 'fight' }
  /** Null: had it, or left it. */
  | { k: 'reward'; bolts: number; cards: CardId[] | null; backs: BackId[] | null; tools: ToolId[] | null; /** One you found: in your pocket already, unless it's `spare` (no room). */ sticker?: StickerId; spare?: true; /** What a dare paid. */ dared?: number }
  | { k: 'rest'; backs: BackId[] }
  /** What's still on the shelf, and whether he'll still rub one out for you. */
  | { k: 'shop'; tools: ToolId[]; cards: CardId[]; backs: BackId[]; rub: boolean; sticker?: StickerId | null }
  /** `said`: what came of it, once you've chosen. */
  | { k: 'event'; id: EventId; said?: string }
  | { k: 'won' }
  /** `quit`: gave it up. */
  | { k: 'lost'; quit?: true };
export interface Beaten { boss: EnemyId; hp: number; deck: number; tools: number; drawn: number; bought: number }
export interface Run {
  version: number;
  dice: Dice;
  hp: number;
  maxHp: number;
  deck: Card[];
  bolts: number;
  tools: ToolId[];
  stickers: StickerId[];
  /** What you set out with. */
  kit: Kit;
  /** Times left to look again. */
  looks: number;
  /** Second winds left. */
  wind: number;
  /** For the book. */
  tally: { fights: number; minis: number; backs: number; bought: number; clean: number; blow: number; flips: number; /** The most stickers in one fight. */ stuck: number; /** Dares done. */ dares?: number; /** What each card's had off them, by uid. */ did?: Record<number, number>; /** What they'd left between them, if they got you, and how many of them. */ left?: [number, number]; /** Who's been beaten, and how you were when it happened. */ bosses: Beaten[] };
  uid: number;
  /** What's happened to you. */
  seen: EventId[];
  place: PlaceId;
  /** Stops behind you, in the places before this one. */
  before: number;
  map: Node[][];
  /** The lanes you've taken, a row at a time. */
  path: number[];
  stage: Stage;
  fight: Fight | null;
}
export const VERSION = 11;

/** Somebody big in one lane; RIVET'S, whichever way you go; DOT'S in one lane early, and in all of them before the end. */
function buildMap(d: Dice, at: PlaceId): Node[][] {
  if (at === 'desk') return [{ stop: 'shop', foes: [] }, { stop: 'rest', foes: [] }, { stop: 'boss', foes: [PLACES.desk.boss] }].map((n, i): Node[] => [{ ...n, stop: n.stop as Stop, lane: 1, to: i < 2 ? [0] : [] }]);
  const p = PLACES[at], map: Node[][] = [], easy = shuffled(d, p.easy), hard = shuffled(d, p.hard);
  const miniLane = below(d, LANES), restLane = (miniLane + 1 + below(d, LANES - 1)) % LANES, mini = pick(d, p.minis);
  let e = 0, h = 0;
  for (let row = 0; row < p.rows; row++) {
    if (row === p.rows - 1) { map.push([{ stop: 'boss', lane: 1, to: [], foes: [p.boss] }]); break; }
    map.push(Array.from({ length: LANES }, (_, lane): Node => {
      const stop: Stop = row === p.rows - 2 || (row === p.rest && lane === restLane) ? 'rest' : row === p.shop ? 'shop' : row === p.mini && lane === miniLane ? 'miniboss' : 'fight';
      const foes = stop === 'rest' || stop === 'shop' ? [] : stop === 'miniboss' ? [mini] : row < 2 ? easy[e++ % easy.length] : hard[h++ % hard.length];
      // Straight on, and maybe across. (From the row before the last stand, it all comes together)
      const to = row === p.rows - 2 ? [0] : [lane];
      if (row < p.rows - 2) for (const n of [lane - 1, lane + 1]) if (n >= 0 && n < LANES && roll(d) < 0.4) to.push(n);
      return { stop, lane, to: to.sort(), foes: [...foes] };
    }));
  }
  // Something else happens, in one lane of most rows (but never where the big one is, or on the first)
  for (const row of map.slice(1, -2)) {
    const fights = row.filter((n) => n.stop === 'fight');
    if (row.some((n) => n.stop === 'miniboss') || fights.length < 2 || roll(d) > 0.8) continue;
    Object.assign(pick(d, fights), { stop: 'event', foes: [] });
  }
  // However you've come, the big one can be got to, and got round
  for (const n of map[p.mini - 1]) for (const lane of [n.lane - 1, n.lane + 1]) if ((n.lane === miniLane || lane === miniLane) && lane >= 0 && lane < LANES && !n.to.includes(lane)) n.to = [...n.to, lane].sort();
  return map;
}
/** Off somewhere new. RIVET patches you up on the way (most of it). */
export const PATCHED = 0.7;
export function travel(r: Run, to: PlaceId): boolean {
  if (r.stage.k !== 'where' || !r.stage.places.includes(to)) return false;
  const first = !r.map.length;
  r.before += r.map.length;
  r.place = to;
  r.map = buildMap(r.dice, to);
  r.path = [];
  if (!first) r.hp += Math.round((r.maxHp - r.hp) * (PATCHED + r.kit.board.blanket * 0.1));
  r.stage = { k: 'map' };
  return true;
}
/** How many stops you've got to, all told. */
export const stops = (r: Run): number => r.before + r.path.length;

const odd = (k: Kit, t: TwistId): boolean => !!k.twists?.includes(t);
export function makeCard(r: Pick<Run, 'kit'>, uid: number, id: CardId): Card {
  const pad = r.kit.board.pencil + (odd(r.kit, 'soft') ? 3 : 0);
  return { uid, id, back: null, ...(r.kit.fine.includes(id) && { fine: true as const }), ...(pad && { pad }) };
}
/** How hard everybody is, odd rules and all. */
function against(k: Kit): Harder {
  const h = hard(k.layer);
  // (A bit more than it says in enemies.ts: you've got stickers, backs that help, and matches)
  return { life: h.life * 1.2 * (odd(k, 'strong') ? 1.33 : 1) * (odd(k, 'glass') ? 0.75 : 1) * (odd(k, 'slow') ? 0.67 : 1) * (odd(k, 'echo') ? 1.5 : 1), power: h.power + (odd(k, 'glass') ? 2 : 0), bigPower: h.bigPower, bigLife: h.bigLife + (odd(k, 'tall') ? 0.5 : 0), mist: odd(k, 'mist') ? 1 : 0, energy: (odd(k, 'strong') ? 1 : 0) - (odd(k, 'slow') ? 1 : 0), hand: odd(k, 'hands') ? 2 : 0, encore: odd(k, 'echo') ? 1 : 0 };
}
const noTally = (): Run['tally'] => ({ fights: 0, minis: 0, backs: 0, bought: 0, clean: 0, blow: 0, flips: 0, stuck: 0, bosses: [] });
/** Not everybody starts DOWNTOWN: two to choose from. */
const whereFirst = (r: Run): Stage => ({ k: 'where', places: shuffled(r.dice, placesIn(0)).slice(0, 2) });
export function newRun(seed: number, kit: Kit = bareKit()): Run {
  const dice: Dice = { seed: seed | 0 }, map = kit.roam ? [] : buildMap(dice, 'downtown'), b = kit.board, who = HEROES[kit.hero], deck = kit.second ? who.second.deck : who.deck, life = who.life + b.life * 4;
  const r: Run = {
    version: VERSION, dice, hp: life - hard(kit.layer).down, maxHp: life, deck: deck.map((id, i) => makeCard({ kit }, i + 1, id)), uid: deck.length + 1, bolts: b.pocket * 15, tools: [], stickers: [],
    kit, looks: b.look, wind: b.wind, tally: noTally(), place: 'downtown', before: 0, seen: [], map, path: [], stage: { k: 'map' }, fight: null,
  };
  if (odd(kit, 'rich')) r.bolts = 150;
  if (odd(kit, 'hands')) { r.maxHp = Math.round(life * 0.67); r.hp = Math.min(r.hp, r.maxHp); }
  if (odd(kit, 'mixed')) { const some = shuffled(dice, cardPool(r).filter((c) => CARDS[c].rarity === 'common' || CARDS[c].rarity === 'uncommon')); r.deck = [...some.slice(0, 11), 'turn' as const].map((id) => makeCard(r, r.uid++, id)); }
  if (odd(kit, 'flicker')) { for (const id of shuffled(dice, cardPool(r).filter((c) => CARDS[c].rarity === 'rare')).slice(0, 3)) r.deck.push(makeCard(r, r.uid++, id)); for (let i = 0; i < 3; i++) r.deck.push({ uid: r.uid++, id: 'glitch', back: null }); }
  if (odd(kit, 'seen')) for (const c of r.deck) if (canDraw(c, 'trace')) c.back = 'trace';
  const some = (odd(kit, 'tools') ? 3 : 0) + (odd(kit, 'tall') ? 2 : 0);
  if (some) for (const t of offerTools(r, some)) gainTool(r, t);
  for (let i = odd(kit, 'stuck') ? POCKETS : b.album; i > 0; i--) gainSticker(r, aSticker(r));
  // The head start: an ordinary back each, on different sorts of card if it can
  const plain = BACK_IDS.filter((x) => backRarity(x) === 'common' && !backFrom(x) && !backHero(x));
  for (const c of shuffled(dice, r.deck.filter((x) => x.id !== 'turn')).slice(0, odd(kit, 'backs') ? 99 : b.head)) if (canDraw(c, 'jab')) c.back = pick(dice, plain.filter((x) => canDraw(c, x)));
  for (let i = 0; i < hard(kit.layer).glitch; i++) r.deck.push({ uid: r.uid++, id: 'glitch', back: null });
  if (kit.roam) r.stage = whereFirst(r);
  if (b.toolbox) r.stage = { k: 'start', tools: offerTools(r, b.toolbox + 1) };
  return r;
}

export const rowOf = (r: Run): number => r.path.length - 1;
export const nodeAt = (r: Run): Node | null => (r.path.length ? r.map[rowOf(r)][r.path[rowOf(r)]] : null);
/** Where you can go next: places in the next row. */
export function ways(r: Run): number[] {
  const at = nodeAt(r);
  return at ? at.to : r.map[0].map((_, i) => i);
}

/** How many fights come with a dare. */
const DARED = 0.35;
/** Off you go. */
export function go(r: Run, i: number): boolean {
  if (r.stage.k !== 'map' || !ways(r).includes(i)) return false;
  r.path.push(i);
  const n = nodeAt(r)!;
  if (n.stop === 'rest') r.stage = { k: 'rest', backs: offerBacks(r) };
  else if (n.stop === 'event') r.stage = { k: 'event', id: happen(r) };
  else if (n.stop === 'shop') r.stage = stock(r);
  else {
    r.stage = { k: 'fight' };
    r.fight = startFight(r.deck, r.hp, r.maxHp, n.foes, r.dice, r.tools, against(r.kit), r.kit.hero);
    r.fight.wind = r.wind;
    r.fight.stickers = [...r.stickers];
    // (Not on the way out of the door)
    if (n.stop === 'fight' && (r.before || rowOf(r) > 0) && roll(r.dice) < DARED) r.fight.dare = pick(r.dice, DARE_IDS);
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
const home = (r: Run, who?: Kit['folk'][number]): boolean => !who || r.kit.folk.includes(who);
/** Everything you could be offered: whoever you are, and whoever's home. (Nobody's a card in their own deck) */
export const cardPool = (r: Run): CardId[] => CARD_IDS.filter((c) => home(r, CARDS[c].from) && (CARDS[c].hero ?? r.kit.hero) === r.kit.hero && c !== r.kit.hero);
export const backPool = (r: Run): BackId[] => BACK_IDS.filter((b) => home(r, backFrom(b)) && (backHero(b) ?? r.kit.hero) === r.kit.hero);
export const offerCards = (r: Run, from: 'fight' | 'miniboss' = 'fight'): CardId[] => three(r.dice, cardPool(r), (c) => CARDS[c].rarity, from);
export const offerBacks = (r: Run, from: 'fight' | 'miniboss' = 'fight'): BackId[] => three(r.dice, backPool(r), backRarity, from);
/** Tools you haven't got, no two the same: fewer than you asked for, if that's all there are. */
export const offerTools = (r: Run, n: number): ToolId[] => shuffled(r.dice, TOOL_IDS.filter((t) => !r.tools.includes(t) && home(r, TOOLS[t].by))).slice(0, n);

// --- RIVET'S ---
export const PRICE = {
  tool: { common: 55, uncommon: 75, rare: 95 },
  card: { starter: 0, junk: 0, common: 20, uncommon: 32, rare: 50 },
  back: { common: 18, uncommon: 28, rare: 42 },
  rub: 35,
  sticker: 24,
};
/** What a fight pays (about: a few bolts either way). */
const PAY = { early: 14, fight: 20, miniboss: 35, boss: 45 };
const asked = (r: Run, n: number): number => Math.round(n * hard(r.kit.layer).price * (1 - r.kit.board.regular * 0.1));
export const toolPrice = (r: Run, t: ToolId): number => asked(r, PRICE.tool[TOOLS[t].tier]);
export const cardPrice = (r: Run, c: CardId): number => asked(r, PRICE.card[CARDS[c].rarity]);
export const backPrice = (r: Run, b: BackId): number => asked(r, PRICE.back[backRarity(b)]);
export const rubPrice = (r: Run): number => asked(r, PRICE.rub);
const stock = (r: Run): Stage => ({ k: 'shop', tools: offerTools(r, 3 + r.kit.board.shelf), cards: offerCards(r), backs: offerBacks(r), rub: true, sticker: aSticker(r) });

// --- Stickers ---
/** One you haven't got already. */
export const aSticker = (r: Run): StickerId => pick(r.dice, STICKER_IDS.filter((s) => !r.stickers.includes(s)));
/** Into a pocket: or in place of the one at `drop`, if they're full. */
export function gainSticker(r: Run, s: StickerId, drop?: number): boolean {
  if (r.stickers.length < POCKETS) r.stickers.push(s);
  else if (drop !== undefined && r.stickers[drop]) r.stickers[drop] = s;
  else return false;
  return true;
}
/** The one there wasn't room for. */
export function swapSticker(r: Run, drop: number): boolean {
  const s = r.stage;
  if (s.k !== 'reward' || !s.sticker || !s.spare || !gainSticker(r, s.sticker, drop)) return false;
  delete s.spare;
  return true;
}
export const stickerPrice = (r: Run): number => asked(r, PRICE.sticker);
export function buySticker(r: Run, drop?: number): boolean {
  const s = r.stage;
  if (s.k !== 'shop' || !s.sticker || (r.stickers.length >= POCKETS && !r.stickers[drop ?? -1]) || !pay(r, stickerPrice(r))) return false;
  gainSticker(r, s.sticker, drop);
  s.sticker = null;
  return true;
}
/** How often a fight leaves one behind. (Somebody big always does) */
const LEFT = 0.25;

export function gainTool(r: Run, t: ToolId): void {
  r.tools.push(t);
  if (t === 'heart') { r.maxHp += 10; r.hp += 10; }
}
function pay(r: Run, price: number): boolean {
  if (r.bolts < price) return false;
  r.bolts -= price;
  r.tally.bought++;
  return true;
}
const without = <T>(from: T[], one: T): T[] => from.filter((x) => x !== one);
export function buyTool(r: Run, t: ToolId): boolean {
  const s = r.stage;
  if (s.k !== 'shop' || !s.tools.includes(t) || !pay(r, toolPrice(r, t))) return false;
  s.tools = without(s.tools, t);
  gainTool(r, t);
  return true;
}
export function buyCard(r: Run, c: CardId): boolean {
  const s = r.stage;
  if (s.k !== 'shop' || !s.cards.includes(c) || !pay(r, cardPrice(r, c))) return false;
  s.cards = without(s.cards, c);
  r.deck.push(makeCard(r, r.uid++, c));
  return true;
}
/** One of the tools THE WRECKER had on it (null: leaves them). */
export function takeTool(r: Run, t: ToolId | null): boolean {
  if ((r.stage.k !== 'reward' && r.stage.k !== 'start') || !r.stage.tools || (t && !r.stage.tools.includes(t))) return false;
  if (t) gainTool(r, t);
  if (r.stage.k === 'start') r.stage = r.map.length ? { k: 'map' } : whereFirst(r); else r.stage.tools = null;
  return true;
}
/** Everything that's still on offer, swapped for something else. */
export function lookAgain(r: Run): boolean {
  const s = r.stage;
  if (!r.looks || (s.k !== 'reward' && s.k !== 'shop' && s.k !== 'start')) return false;
  if (s.k === 'start') s.tools = offerTools(r, s.tools.length);
  else if (s.k === 'shop') { s.tools = offerTools(r, s.tools.length); s.cards = offerCards(r).slice(0, s.cards.length); s.backs = offerBacks(r).slice(0, s.backs.length); if (s.sticker) s.sticker = aSticker(r); }
  else {
    if (!s.cards && !s.backs && !s.tools) return false;
    const from = nodeAt(r)!.stop === 'fight' ? 'fight' : 'miniboss';
    if (s.tools) s.tools = offerTools(r, s.tools.length);
    if (s.cards) s.cards = offerCards(r, from);
    if (s.backs) s.backs = offerBacks(r, from);
  }
  r.looks--;
  return true;
}

/** The fight's done, one way or the other: what's next. */
export function settle(r: Run): void {
  const f = r.fight;
  if (!f?.over || r.stage.k !== 'fight') return;
  r.hp = f.you.hp;
  r.wind = f.wind;
  r.stickers = f.stickers;
  r.dice = f.dice; // (loaded from a save, they're two)
  r.fight = null;
  const stop = nodeAt(r)!.stop, t = r.tally;
  t.blow = Math.max(t.blow, f.blow);
  t.flips = Math.max(t.flips, f.most);
  t.stuck = Math.max(t.stuck, f.peeled);
  for (const [uid, n] of Object.entries(f.did ?? {})) (t.did ??= {})[+uid] = (t.did[+uid] ?? 0) + n;
  if (f.over === 'won') { if (stop === 'miniboss') t.minis++; else if (stop === 'fight') t.fights++; else t.bosses.push({ boss: PLACES[r.place].boss, hp: r.hp, deck: r.deck.length, tools: r.tools.length, drawn: r.deck.filter((c) => c.back !== null).length, bought: t.bought }); if (!f.lost) t.clean++; }
  if (f.over === 'lost') { r.stage = { k: 'lost' }; const up = f.foes.filter((e) => e.hp > 0); t.left = [up.reduce((n, e) => n + e.hp, 0), up.length]; }
  else if (stop === 'boss' && PLACES[r.place].act >= ACTS - (r.kit.desk ? 0 : 1)) r.stage = { k: 'won' };
  else {
    const from = stop === 'fight' ? 'fight' : 'miniboss';
    if (r.tools.includes('sky')) r.hp = Math.min(r.maxHp, r.hp + 4);
    const bolts = Math.round((1 - hard(r.kit.layer).pay) * PAY[stop === 'miniboss' || stop === 'boss' ? stop : rowOf(r) < 2 && !r.before ? 'early' : 'fight']) - 2 + below(r.dice, 5) + (r.tools.includes('key') ? 12 : 0);
    r.bolts += bolts;
    r.stage = { bolts, tools: stop === 'boss' ? offerTools(r, 3 + r.kit.board.shelf) : stop === 'miniboss' ? offerTools(r, 2) : null, k: 'reward', cards: offerCards(r, from), backs: offerBacks(r, from) };
    const dare = f.dare && DARES[f.dare];
    if (dare && dare.how(f, true) === 'done') { r.bolts += dare.bolts; t.dares = (t.dares ?? 0) + 1; Object.assign(r.stage, { dared: dare.bolts }); }
    if (stop === 'miniboss' || (stop === 'fight' && (odd(r.kit, 'stuck') || roll(r.dice) < LEFT))) { const s = aSticker(r); Object.assign(r.stage, { sticker: s, ...(!gainSticker(r, s) && { spare: true }) }); }
  }
}

/** The card that did the most (of those you've still got), and how much. */
export function best(r: Run): { card: Card; n: number } | null {
  const did = r.tally.did ?? {}, [card] = [...r.deck].sort((a, b) => (did[b.uid] ?? 0) - (did[a.uid] ?? 0));
  return card && did[card.uid] ? { card, n: did[card.uid] } : null;
}

/** Takes one of the cards on offer (null: leaves them). */
export function takeCard(r: Run, id: CardId | null): boolean {
  if (r.stage.k !== 'reward' || !r.stage.cards || (id && !r.stage.cards.includes(id))) return false;
  if (id) r.deck.push(makeCard(r, r.uid++, id));
  r.stage.cards = null;
  return true;
}
/** A tracing of something that's erased when it's played would never be seen. */
export const canDraw = (c: Card, b: BackId): boolean => c.back !== b && !CARDS[c.id].front.erase && (b !== 'trace' || c.id !== 'turn') && suits(c.id, b);
/** Draws one of the backs on offer on a card of yours. At DOT'S, that's what you stopped for. */
export function drawBack(r: Run, b: BackId | null, uid?: number): boolean {
  const s = r.stage;
  if (s.k === 'reward' && s.backs && b === null) { s.backs = null; return true; }
  const on = r.deck.find((c) => c.uid === uid);
  if ((s.k !== 'reward' && s.k !== 'rest' && s.k !== 'shop') || !b || !s.backs?.includes(b) || !on || !canDraw(on, b)) return false;
  if (s.k === 'shop' && !pay(r, backPrice(r, b))) return false;
  on.back = b;
  r.tally.backs++;
  if (s.k === 'shop') s.backs = without(s.backs, b);
  else if (s.k === 'rest') { picnic(r); r.stage = { k: 'map' }; }
  else s.backs = null;
  return true;
}
/** On from the reward, or RIVET'S, whatever's left on the table. */
export function moveOn(r: Run): void {
  if (r.stage.k !== 'reward' && r.stage.k !== 'shop' && !(r.stage.k === 'event' && r.stage.said)) return;
  if (nodeAt(r)?.stop !== 'boss') { r.stage = { k: 'map' }; return; }
  const there = shuffled(r.dice, placesIn(PLACES[r.place].act + 1)).slice(0, 2);
  r.stage = { k: 'where', places: there };
  if (there.length === 1 && there[0] !== 'desk') travel(r, there[0]);
}
/** You've beaten CULL, however it goes from here. */
export const seenOff = (r: Run): boolean => r.stage.k === 'won' || r.tally.bosses.some((b) => b.boss === 'cull');
/** Leaves the door behind CULL shut. */
export function goHome(r: Run): boolean {
  if (r.stage.k !== 'where' || !r.stage.places.includes('desk')) return false;
  r.stage = { k: 'won' };
  return true;
}
export const orange = (r: Run): number => Math.min(r.maxHp - r.hp, Math.round(r.maxHp * (REST + r.kit.board.orchard * 0.08 - hard(r.kit.layer).orange) * (odd(r.kit, 'rich') ? 0.5 : 1) + 1e-9));
/** STAY A WHILE: a third of one, on the way out. */
function picnic(r: Run): void { if (r.kit.board.picnic) r.hp += Math.round(orange(r) / 3); }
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
  if (s.k === 'shop') { if (!s.rub || !pay(r, rubPrice(r))) return false; s.rub = false; } else { picnic(r); r.stage = { k: 'map' }; }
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
  // (2: before there was a book)
  if (r.version === 2) {
    Object.assign(r, { version: 3, kit: bareKit(), looks: 0, tally: { ...noTally(), fights: r.path.length - (r.fight ? 1 : 0) } });
    if (r.fight) { Object.assign(r.fight, { plays: {}, most: 0, blow: 0, lost: 0 }); r.fight.perks.rope = 0; }
  }
  // (3: when it was only DOWNTOWN)
  if (r.version === 3) {
    Object.assign(r, { version: 4, place: 'downtown', before: 0 });
    r.tally.bosses = [];
    if (r.fight) { Object.assign(r.fight, { pin: 0, smudge: 0, drain: 0, junk: 0, harder: { life: 1, power: 0, bigPower: 0 } }); for (const e of r.fight.foes) Object.assign(e, { guard: null, spikes: 0 }); }
  }
  // (4: before anything happened)
  if (r.version === 4) Object.assign(r, { version: 5, seen: [] });
  // (5: when it was only ULTRAGUY)
  if (r.version === 5) {
    Object.assign(r, { version: 6 });
    r.kit.hero = 'ultraguy';
    if (r.fight) Object.assign(r.fight, { hero: 'ultraguy', spark: 0, perks: { ...Object.fromEntries(PERKS.map((p) => [p, 0])), ...r.fight.perks } });
  }
  // (6: before cards were KEPT)
  if (r.version === 6) {
    r.version = 7;
    if (r.fight) { r.fight.perks = { ...Object.fromEntries(PERKS.map((p) => [p, 0])) as typeof r.fight.perks, ...r.fight.perks }; r.fight.tally = { ...r.fight.tally, skills: 0, blanks: 0, empty: false }; }
  }
  // (7: before there was more on the board)
  if (r.version === 7) {
    Object.assign(r, { version: 8, wind: 0 });
    r.kit.board = { ...bareKit().board, ...r.kit.board };
    if (r.fight) r.fight.wind = 0;
  }
  // (8: before there was MIST)
  if (r.version === 8) { r.version = 9; for (const e of r.fight?.foes ?? []) e.mist = 0; }
  // (9: when CULL wasn't somebody you could be)
  if (r.version === 9) { r.version = 10; if (r.fight) Object.assign(r.fight.perks, { scrap: 0, lens: 0 }); }
  // (10: before there were stickers)
  if (r.version === 10) {
    Object.assign(r, { version: 11, stickers: [] });
    r.tally.stuck = 0;
    r.kit.board.album = 0;
    if (r.fight) Object.assign(r.fight, { stickers: [], peeled: 0 });
  }
  return r.version === VERSION ? r : null;
}
