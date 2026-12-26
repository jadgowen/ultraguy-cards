// Who'll play you at FLIPSIDE (rules.ts), what they play by, how good they are, and which cards they've got: a pile
// of common ones, and the one-of-a-kinds that ended up with them. And your own cards: what you start with, what you win and
// lose. One of a kind is just that: if they take yours, they've got it, and you can win it back.
// It's a ladder: beat somebody new, and somebody else turns up. Pure; what's kept is a Collection (src/save.ts).
import { CARDS, CARD_IDS, type CardId, isCard, oneOnly } from './cards';
import type { Mind, Result, Rule, Trade } from './rules';

export const PLAYER_IDS = ['dot', 'pip', 'coral', 'wick', 'miles', 'reed', 'plum', 'percy', 'mayor', 'rivet', 'cull'] as const;
export type PlayerId = (typeof PLAYER_IDS)[number];

export interface Player {
  name: string;
  rules: readonly Rule[];
  trade: Trade;
  mind: Mind;
  /** Their pile: the levels of it, and how many one-of-a-kinds they'll risk at once. */
  pile: readonly [number, number];
  rares: number;
  /** One-of-a-kinds that are theirs to begin with, and how many people you'll have to have beaten before they risk each. */
  has: readonly (readonly [CardId, number])[];
  /** Their own card: they'll put it down once you've beaten them this often. */
  own: { id: CardId; after: number };
}

export const PLAYERS: Record<PlayerId, Player> = {
  // Teaches you: everything on show, and she isn't really trying
  dot: { name: 'DOT', rules: ['open'], trade: 'one', mind: { ahead: 0, slip: 0.5 }, pile: [1, 2], rares: 1, has: [['vertex', 2], ['edge', 4]], own: { id: 'dot', after: 3 } },
  pip: { name: 'PIP', rules: ['open', 'random'], trade: 'one', mind: { ahead: 0, slip: 0.4 }, pile: [1, 4], rares: 1, has: [['whale', 3], ['skybox', 6]], own: { id: 'pip', after: 5 } },
  coral: { name: 'CORAL', rules: ['open', 'elements'], trade: 'one', mind: { ahead: 0, slip: 0.1 }, pile: [1, 3], rares: 1, has: [['face', 0], ['depth', 6]], own: { id: 'coral', after: 3 } },
  wick: { name: 'WICK', rules: ['open', 'same'], trade: 'one', mind: { ahead: 1, slip: 0.32 }, pile: [2, 3], rares: 1, has: [['ray', 0]], own: { id: 'wick', after: 3 } },
  miles: { name: 'MILES', rules: ['open', 'plus'], trade: 'diff', mind: { ahead: 1, slip: 0.1 }, pile: [2, 4], rares: 1, has: [['spline', 0]], own: { id: 'miles', after: 3 } },
  reed: { name: 'REED', rules: ['elements'], trade: 'one', mind: { ahead: 1, slip: 0.06 }, pile: [3, 4], rares: 1, has: [['fog', 0]], own: { id: 'reed', after: 3 } },
  plum: { name: 'PLUM', rules: ['open', 'same', 'sudden'], trade: 'one', mind: { ahead: 2, slip: 0.22 }, pile: [3, 5], rares: 1, has: [['normal', 0]], own: { id: 'plum', after: 3 } },
  mayor: { name: 'THE MAYOR', rules: ['open'], trade: 'all', mind: { ahead: 1, slip: 0.12 }, pile: [4, 5], rares: 2, has: [['scale', 0]], own: { id: 'mayor', after: 2 } },
  percy: { name: 'PERCY', rules: ['same', 'edges'], trade: 'direct', mind: { ahead: 1, slip: 0.04 }, pile: [4, 6], rares: 1, has: [['vantage', 0]], own: { id: 'percy', after: 3 } },
  rivet: { name: 'RIVET', rules: ['open', 'same', 'plus'], trade: 'diff', mind: { ahead: 2, slip: 0.32 }, pile: [4, 6], rares: 2, has: [['clip', 0], ['mesh', 0]], own: { id: 'rivet', after: 5 } },
  cull: { name: 'CULL', rules: ['same', 'edges', 'plus', 'elements', 'sudden'], trade: 'diff', mind: { ahead: 2, slip: 0.12 }, pile: [5, 6], rares: 3, has: [['cull', 0]], own: { id: 'ultraguy', after: 3 } },
};

export interface Collection {
  /** Sat down at it once: you've cards. */
  begun: boolean;
  /** How many of each. */
  have: Partial<Record<CardId, number>>;
  /** Every one that's ever been yours (the album keeps its page). */
  seen: CardId[];
  /** The five you played last. */
  hand: CardId[];
  /** One-of-a-kinds somebody took off you: who. */
  took: Partial<Record<CardId, PlayerId>>;
  tally: Partial<Record<PlayerId, { won: number; lost: number; drew: number }>>;
  /** Tuesday Cups won (cup.ts). */
  cups: number;
}
export const NO_CARDS = (): Collection => ({ begun: false, have: {}, seen: [], hand: [], took: {}, tally: {}, cups: 0 });

/** What Dot gives you to start with. */
export const STARTERS: readonly CardId[] = ['collector', 'hopper', 'drone', 'mine', 'jack', 'tank', 'sentry'];
export const HAND = 5;
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
/** From a save, whatever's in it. */
export function readCards(raw: unknown): Collection {
  const out = NO_CARDS(), r = (raw && typeof raw === 'object' ? raw : {}) as { [K in keyof Collection]?: unknown };
  const obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(isCard) : []);
  out.begun = r.begun === true;
  out.cups = Math.min(999, count(r.cups));
  for (const [id, n] of Object.entries(obj(r.have))) if (isCard(id) && count(n)) out.have[id] = oneOnly(id) ? 1 : Math.min(99, count(n));
  out.seen = [...new Set([...list(r.seen), ...(Object.keys(out.have) as CardId[])])];
  out.hand = list(r.hand).slice(0, HAND);
  for (const [id, who] of Object.entries(obj(r.took))) if (isCard(id) && oneOnly(id) && !out.have[id] && (PLAYER_IDS as readonly unknown[]).includes(who)) out.took[id] = who as PlayerId;
  for (const who of PLAYER_IDS) {
    const t = obj(obj(r.tally)[who]);
    if (count(t.won) || count(t.lost) || count(t.drew)) out.tally[who] = { won: count(t.won), lost: count(t.lost), drew: count(t.drew) };
  }
  return out;
}

export const tallyOf = (c: Collection, who: PlayerId) => c.tally[who] ?? { won: 0, lost: 0, drew: 0 };
/** Every card you've got, one entry for each copy, best first. */
export const allYours = (c: Collection): CardId[] => CARD_IDS.filter((id) => c.have[id]).sort(better).flatMap((id) => Array<CardId>(c.have[id]!).fill(id));
const total = (id: CardId) => CARDS[id].sides.reduce((a, b) => a + b, 0);
const better = (a: CardId, b: CardId) => CARDS[b].level - CARDS[a].level || total(b) - total(a) || CARD_IDS.indexOf(a) - CARD_IDS.indexOf(b);
/** Your five best. */
export const bestFive = (c: Collection): CardId[] => allYours(c).slice(0, HAND);
/** The last five you played, as far as you've still got them; the gaps filled from the top. */
export function lastFive(c: Collection): CardId[] {
  const left = { ...c.have }, out: CardId[] = [];
  for (const id of [...c.hand, ...allYours(c)]) if (out.length < HAND && left[id]) { left[id]!--; out.push(id); }
  return out;
}

/** Yours now. (A one-of-a-kind you've already got: nothing.) */
export function gain(c: Collection, id: CardId): boolean {
  if (oneOnly(id) && c.have[id]) return false;
  c.have[id] = Math.min(99, (c.have[id] ?? 0) + 1);
  delete c.took[id];
  if (c.seen.includes(id)) return true;
  c.seen.push(id);
  return true;
}
/** ...and gone, to `to`. */
export function lose(c: Collection, id: CardId, to: PlayerId): void {
  if (!c.have[id]) return;
  if (--c.have[id]! <= 0) delete c.have[id];
  if (oneOnly(id)) c.took[id] = to;
}
/** Sitting down for the first time; or cleaned out, and Dot sees you right. What she gave you. */
export function topUp(c: Collection): CardId[] {
  const gave: CardId[] = [];
  const give = (id: CardId) => { gain(c, id); gave.push(id); };
  if (!c.begun) for (const id of STARTERS) give(id);
  c.begun = true;
  for (let i = 0; allYours(c).length < HAND; i++) give(STARTERS[i % STARTERS.length]);
  return gave;
}

/** How many of them you've beaten, ever. */
export const beaten = (c: Collection): number => PLAYER_IDS.filter((id) => tallyOf(c, id).won > 0).length;
/** Who'll play you: the first two, and one more for everybody you've beaten. */
export const about = (c: Collection): PlayerId[] => PLAYER_IDS.slice(0, 2 + beaten(c));

/** The one-of-a-kinds they could put down today: theirs, still, or yours that was. */
export function holds(c: Collection, who: PlayerId): CardId[] {
  const p = PLAYERS[who], n = beaten(c), theirs = (id: CardId) => !c.have[id] && (c.took[id] ?? who) === who;
  return [
    ...(Object.keys(c.took) as CardId[]).filter((id) => c.took[id] === who),
    ...p.has.filter(([id, by]) => !c.took[id] && theirs(id) && n >= by).map(([id]) => id),
    ...(!c.took[p.own.id] && theirs(p.own.id) && tallyOf(c, who).won >= p.own.after ? [p.own.id] : []),
  ];
}
/** Who's got it (null: nobody you know of, yet; or it's common). */
export function whoHas(c: Collection, id: CardId): PlayerId | null {
  if (!oneOnly(id) || c.have[id]) return null;
  return c.took[id] ?? PLAYER_IDS.find((w) => PLAYERS[w].own.id === id || PLAYERS[w].has.some(([h]) => h === id)) ?? null;
}

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Their five, this time. */
export function handOf(c: Collection, who: PlayerId, rng: () => number): CardId[] {
  const p = PLAYERS[who], rare = shuffled(holds(c, who), rng).slice(0, p.rares);
  const pile = shuffled(CARD_IDS.filter((id) => !oneOnly(id) && CARDS[id].level >= p.pile[0] && CARDS[id].level <= p.pile[1]), rng);
  return shuffled([...rare, ...pile.slice(0, HAND - rare.length)], rng);
}
/** RANDOM: any five of yours. */
export const anyFive = (c: Collection, rng: () => number): CardId[] => shuffled(allYours(c), rng).slice(0, HAND);

/** Played: written down. The first time you beat them there's a card in it, out of the likes of theirs: one you've never had, if there is one. */
export function played(c: Collection, who: PlayerId, r: Result, rng: () => number): CardId | null {
  const t = (c.tally[who] ??= { won: 0, lost: 0, drew: 0 });
  t[r]++;
  if (r !== 'won' || t.won > 1) return null;
  const [lo, hi] = PLAYERS[who].pile, like = CARD_IDS.filter((id) => !oneOnly(id) && CARDS[id].level >= lo && CARDS[id].level <= hi), fresh = like.filter((id) => !c.seen.includes(id));
  const id = shuffled(fresh.length ? fresh : like, rng)[0];
  gain(c, id);
  return id;
}
/** Win or lose, every third game you finish Dot's got a card for you: one you've never had, if there is one, and better ones the further up you are. */
export function fromDot(c: Collection, rng: () => number): CardId | null {
  const games = PLAYER_IDS.reduce((n, w) => { const t = tallyOf(c, w); return n + t.won + t.lost + t.drew; }, 0);
  if (!games || games % 3) return null;
  const best = Math.min(6, 2 + Math.ceil(beaten(c) / 2)), like = CARD_IDS.filter((id) => !oneOnly(id) && CARDS[id].level <= best), fresh = like.filter((id) => !c.seen.includes(id));
  const id = shuffled(fresh.length ? fresh : like.filter((x) => CARDS[x].level >= best - 1), rng)[0];
  gain(c, id);
  return id;
}
/** Every page of the album's been filled, at one time or another. */
export const albumFull = (c: Collection): boolean => c.seen.length >= CARD_IDS.length;
