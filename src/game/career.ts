// What's kept from run to run. Every run earns INK, however it ends, and ink finishes the book: upgrades, neighbours, stars,
// notes, layers. All of it can be seen, none of it's luck, and there's an end to it. Pure.
import type { TwistId } from './twists';
import { CARDS, CARD_IDS, type CardId } from './cards';
import type { Fight } from './fight';
import { score } from './daily';
import { HERO_IDS, SECOND_COST, type HeroId } from './heroes';
import { BOARD, BOARD_IDS, type BoardId, FOLK_COSTS, FOLK_IDS, type FolkId, type Kit, LAYERS, bareKit } from './kit';
import { MATCH_IDS, type MatchId, matchOf } from './matches';
import { PAGES } from './pages';
import { type Beaten, type Run, nodeAt, seenOff, stops } from './run';
import { EVENT_IDS, type EventId } from './events';
import { ENEMIES, type EnemyId } from './enemies';
import { EVERYBODY, type PlaceId } from './places';

export interface Past { hero: HeroId; layer: number; end: 'desk' | 'won' | 'lost' | 'quit'; place: PlaceId; stop: number; of: number; /** Who got you. */ foe?: EnemyId; day?: string; own?: true }
export interface Career {
  version: number;
  ink: number;
  /** All there's ever been. */
  inkEver: number;
  board: Record<BoardId, number>;
  folk: FolkId[];
  plays: Partial<Record<CardId, number>>;
  notes: NoteId[];
  /** Who you've beaten, and how often. */
  foes: Partial<Record<EnemyId, number>>;
  /** Everything that's ever happened to you. */
  seen: EventId[];
  /** Who you're set to be; whose second decks you've drawn up; and who's set to use theirs. */
  hero: HeroId;
  seconds: HeroId[];
  second: HeroId[];
  /** The deepest you can go, and the one you're set to. */
  open: number;
  layer: number;
  /** The deepest you've won at (-1: never). */
  deepest: number;
  /** Your best at each run of the day you've had a go at. */
  days: Record<string, number>;
  /** Pages of the notebook you've found; and the deepest layer you've finished the last one on (-1: never). */
  pages: number;
  desk: number;
  /** Matches you've made. */
  matches: MatchId[];
  /** The last few runs, newest first. */
  log: Past[];
  /** The odd rules you last turned on. */
  odd: TwistId[];
  runs: number;
  wins: number;
  /** The furthest stop you've got to. */
  best: number;
}
export function newCareer(): Career {
  return { version: 1, ink: 0, inkEver: 0, board: bareKit().board, folk: [], plays: {}, notes: [], foes: {}, seen: [], hero: 'ultraguy', seconds: [], second: [], open: 0, layer: 0, deepest: -1, days: {}, pages: 0, desk: -1, matches: [], log: [], odd: [], runs: 0, wins: 0, best: 0 };
}
/** Whoever was playing before there was a book hasn't been playing for nothing. */
export function fromBefore(runs: number, wins: number, best: number): Career {
  const c = newCareer();
  earn(c, Math.min(200, runs * 8 + wins * 40));
  return Object.assign(c, { runs, wins, best, open: wins ? 1 : 0, deepest: wins ? 0 : -1 });
}
function earn(c: Career, n: number): void { c.ink += n; c.inkEver += n; }
function spend(c: Career, n: number): boolean {
  if (c.ink < n) return false;
  c.ink -= n;
  return true;
}

// --- The Drawing Board ---
/** What the next rank costs (null: that's all of them). */
export const rankCost = (c: Career, b: BoardId): number | null => BOARD[b].costs[c.board[b]] ?? null;
export function upgrade(c: Career, b: BoardId): boolean {
  const n = rankCost(c, b);
  if (n === null || !spend(c, n)) return false;
  c.board[b]++;
  return true;
}
export const folkCost = (c: Career): number | null => FOLK_COSTS[c.folk.length] ?? null;
export function bringHome(c: Career, f: FolkId): boolean {
  const n = folkCost(c);
  if (n === null || c.folk.includes(f) || !spend(c, n)) return false;
  c.folk.push(f);
  return true;
}
export function drawUp(c: Career, h: HeroId): boolean {
  if (c.seconds.includes(h) || !canBe(c, h) || !spend(c, SECOND_COST)) return false;
  c.seconds.push(h);
  c.second.push(h);
  return true;
}
export function swapDeck(c: Career, h: HeroId): void {
  if (c.seconds.includes(h)) c.second = c.second.includes(h) ? c.second.filter((x) => x !== h) : [...c.second, h];
}
/** How many things you could buy this minute. */
export const affordable = (c: Career): number =>
  BOARD_IDS.filter((b) => (rankCost(c, b) ?? Infinity) <= c.ink).length + ((folkCost(c) ?? Infinity) <= c.ink ? FOLK_IDS.length - c.folk.length : 0)
  + (SECOND_COST <= c.ink ? HERO_IDS.filter((h) => canBe(c, h) && !c.seconds.includes(h)).length : 0);

// --- Who you can be ---
export const canBe = (c: Career, h: HeroId): boolean => h === 'ultraguy' || (h === 'cull' ? ['desk'] : h === 'rivet' ? ['vertex'] : ['edge', 'face', 'ray', 'normal', 'spline']).some((n) => c.notes.includes(n as NoteId));

// --- Knowing a card ---
export const STARS = [{ plays: 10, ink: 2 }, { plays: 30, ink: 4 }, { plays: 60, ink: 8 }] as const;
export const starsAt = (plays: number): number => STARS.filter((s) => plays >= s.plays).length;
export const starsOf = (c: Career, id: CardId): number => starsAt(c.plays[id] ?? 0);
/** Whether you could be offered it at all. */
/** Everybody it's all right to mention. (CULL'd give the ending away) */
export const met = (c: Career): HeroId[] => HERO_IDS.filter((h) => h !== 'cull' || canBe(c, h));
/** The same, for what there is to do. */
export const secret = (c: Career, n: NoteId): boolean => !c.notes.includes(n) && ((n === 'desk' && c.pages < PAGES.length) || (n === 'again' && !canBe(c, 'cull')));
export const known = (c: Career, id: CardId): boolean => (!CARDS[id].from || c.folk.includes(CARDS[id].from!)) && (!CARDS[id].hero || canBe(c, CARDS[id].hero!));
export interface NewStar { id: CardId; stars: number; ink: number }
/** A fight's over: everything played in it, you know a little better. */
export function learn(c: Career, f: Fight): NewStar[] {
  const out: NewStar[] = [];
  for (const e of f.foes) if (e.hp <= 0) c.foes[e.id] = (c.foes[e.id] ?? 0) + 1;
  for (const id of Object.keys(f.plays) as CardId[]) {
    const was = starsOf(c, id);
    c.plays[id] = (c.plays[id] ?? 0) + f.plays[id]!;
    const now = starsOf(c, id), ink = STARS.slice(was, now).reduce((n, s) => n + s.ink, 0);
    if (now > was) { earn(c, ink); out.push({ id, stars: now, ink }); }
  }
  return out;
}

// --- Fronts and backs that go together ---
export const MATCH_INK = 4;
/** Any in your deck that you've not made before. (There's ink in each, the once) */
export function pairUp(c: Career, r: Run): MatchId[] {
  const out = [...new Set(r.deck.flatMap((x) => matchOf(x.id, x.back) ?? []))].filter((m) => !c.matches.includes(m));
  c.matches.push(...out);
  earn(c, out.length * MATCH_INK);
  return out;
}

export const heroOf = (c: Career): HeroId => (canBe(c, c.hero) ? c.hero : 'ultraguy');
export const kitOf = (c: Career): Kit => ({ hero: heroOf(c), ...(c.second.includes(heroOf(c)) && { second: true as const }), ...(c.notes.includes('vertex') && { roam: true as const }), ...(c.pages >= PAGES.length && { desk: true as const }), layer: c.layer, board: { ...c.board }, folk: [...c.folk], fine: CARD_IDS.filter((id) => starsOf(c, id) === STARS.length) });

// --- Notes: things to try ---
export interface Note { name: string; text: string; ink: number; done(r: Run, c: Career): boolean }
const won = seenOff;
/** And what was behind it. */
const desk = (r: Run) => r.stage.k === 'won' && r.place === 'desk';
/** Beat one of the lieutenants, like so. */
const beat = (r: Run, how: (b: Beaten) => boolean = () => true) => r.tally.bosses.some(how);
const N = {
  first: { name: 'FIRST PAGE', text: 'Finish a run. Any way you like.', ink: 5, done: () => true },
  shop: { name: 'WINDOW SHOPPING', text: 'Get as far as RIVET’S.', ink: 5, done: (r) => stops(r) >= 6 },
  wrecker: { name: 'WRECKED', text: 'Beat somebody big on the way to a lieutenant.', ink: 10, done: (r) => r.tally.minis > 0 },
  vertex: { name: 'WHAT GOES UP', text: 'Beat VERTEX, DOWNTOWN.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'vertex') },
  fog: { name: 'CLEARED UP', text: 'Beat FOG, in THE MARSH.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'fog') },
  scale: { name: 'TO SIZE', text: 'Beat SCALE, in TOY TOWN.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'scale') },
  normal: { name: 'THE RIGHT WAY UP', text: 'Beat NORMAL, in THE TURNING FORTRESS.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'normal') },
  spline: { name: 'END OF THE LINE', text: 'Beat SPLINE, on CONTINUITY.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'spline') },
  edge: { name: 'BLUNTED', text: 'Beat EDGE, in MERIDIAN CITY.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'edge') },
  face: { name: 'FACED DOWN', text: 'Beat FACE, at THE REEF.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'face') },
  ray: { name: 'LIGHTS OUT', text: 'Beat RAY, at THE LIGHTHOUSE.', ink: 25, done: (r) => beat(r, (b) => b.boss === 'ray') },
  cull: { name: 'THE LIGHT WENT OUT', text: 'Beat CULL, BEHIND THE WORLD.', ink: 60, done: won },
  minis: { name: 'BIG GAME', text: 'Beat somebody big in every act of a run.', ink: 40, done: (r) => r.tally.minis >= 3 },
  rivet: { name: 'A PROPER JOB', text: 'Beat CULL as RIVET.', ink: 60, done: (r) => won(r) && r.kit.hero === 'rivet' },
  pip: { name: 'BWEE', text: 'Beat CULL as PIP.', ink: 60, done: (r) => won(r) && r.kit.hero === 'pip' },
  again: { name: 'TAKE TWO', text: 'Beat CULL as CULL.', ink: 60, done: (r) => won(r) && r.kit.hero === 'cull' },
  clean: { name: 'NOT A SCRATCH', text: 'Win three fights in a run without losing any life in them.', ink: 10, done: (r) => r.tally.clean >= 3 },
  blow: { name: 'THAT’LL DO IT', text: 'Hit something for 40 in one go.', ink: 15, done: (r) => r.tally.blow >= 40 },
  flips: { name: 'PAGE TURNER', text: 'Turn over 12 cards in a turn.', ink: 15, done: (r) => r.tally.flips >= 12 },
  stuck: { name: 'STUCK UP', text: 'Peel three stickers in one fight.', ink: 15, done: (r) => r.tally.stuck >= 3 },
  dares: { name: 'GO ON THEN', text: 'Do three dares in a run.', ink: 20, done: (r) => (r.tally.dares ?? 0) >= 3 },
  healthy: { name: 'HARDLY NOTICED', text: 'Beat a lieutenant with 40 life left.', ink: 15, done: (r) => beat(r, (b) => b.hp >= 40) },
  small: { name: 'SHORT STORY', text: 'Beat a lieutenant with 10 cards or fewer.', ink: 30, done: (r) => beat(r, (b) => b.deck <= 10) },
  big: { name: 'EPIC', text: 'Beat a lieutenant with 18 cards or more.', ink: 15, done: (r) => beat(r, (b) => b.deck >= 18) },
  tools: { name: 'HANDS FULL', text: 'Beat a lieutenant with three tools.', ink: 20, done: (r) => beat(r, (b) => b.tools >= 3) },
  thrift: { name: 'JUST LOOKING', text: 'Beat a lieutenant without buying anything at RIVET’S.', ink: 20, done: (r) => beat(r, (b) => !b.bought) },
  drawn: { name: 'NOTHING LEFT BLANK', text: 'Beat a lieutenant with at least 8 backs drawn.', ink: 25, done: (r) => beat(r, (b) => b.drawn >= 8) },
  pairs: { name: 'MADE FOR EACH OTHER', text: 'Finish a run with three matches in your deck.', ink: 20, done: (r) => r.deck.filter((x) => matchOf(x.id, x.back)).length >= 3 },
  matches: { name: 'EVERY ONE A PAIR', text: 'Make every match there is, at least once.', ink: 100, done: (_r, c) => MATCH_IDS.every((m) => c.matches.includes(m)) },
  folk: { name: 'FULL HOUSE', text: 'Bring everybody home.', ink: 30, done: (_r, c) => c.folk.length === FOLK_IDS.length },
  stars: { name: 'BY HEART', text: 'Ten cards with three stars.', ink: 30, done: (_r, c) => CARD_IDS.filter((id) => starsOf(c, id) === STARS.length).length >= 10 },
  events: { name: 'IT TAKES ALL SORTS', text: 'See everything that can happen on the way.', ink: 60, done: (_r, c) => c.seen.length === EVENT_IDS.length },
  foes: { name: 'BEEN INTRODUCED', text: 'Beat everybody there is, at least once.', ink: 80, done: (_r, c) => EVERYBODY.every((e) => c.foes[e]) },
  pages: { name: 'ALL TWELVE', text: 'Find every page of the notebook. There’s one for every lieutenant you beat.', ink: 40, done: (_r, c) => c.pages >= PAGES.length },
  desk: { name: 'FRONT AND BACK', text: 'Finish THE LAST PAGE, on THE DESK.', ink: 150, done: desk },
  day: { name: 'ONE OF THOSE DAYS', text: 'Beat a lieutenant in a run of the day.', ink: 20, done: (r) => !!r.kit.day && beat(r) },
  own: { name: 'MAKING IT UP', text: 'Beat CULL with three odd rules at once.', ink: 60, done: (r) => won(r) && !!r.kit.own && r.kit.twists!.length >= 3 },
  week: { name: 'REGULAR', text: 'Have a go at seven different runs of the day.', ink: 60, done: (_r, c) => Object.keys(c.days).length >= 7 },
  five: { name: 'HALFWAY DOWN', text: 'Win on layer 5.', ink: 40, done: (r) => won(r) && r.kit.layer >= 5 },
  ten: { name: 'A LONG WAY DOWN', text: 'Win on layer 10.', ink: 100, done: (r) => won(r) && r.kit.layer >= 10 },
  bottom: { name: 'THE BOTTOM', text: `Win on layer ${LAYERS.length}.`, ink: 200, done: (r) => won(r) && r.kit.layer >= LAYERS.length },
} satisfies Record<string, Note>;
export type NoteId = keyof typeof N;
export const NOTES: Record<NoteId, Note> = N;
export const NOTE_IDS = Object.keys(N) as NoteId[];

// --- The end of a run ---
export const INK = { fight: 5, mini: 12, boss: [30, 45, 80, 120] as readonly number[], back: 1, layer: 0.15 };
export interface Receipt { lines: { label: string; ink: number }[]; notes: NoteId[]; /** A layer that's just opened. */ opened: number | null; /** And anybody new you can be. */ heroes: HeroId[]; /** Pages you've found: from here, this many. */ pages: [number, number]; total: number }
export function endRun(c: Career, r: Run): Receipt {
  const lines: Receipt['lines'] = [], t = r.tally, line = (label: string, ink: number) => { if (ink) lines.push({ label, ink }); };
  line(`${t.fights} ${t.fights === 1 ? 'fight' : 'fights'} won`, t.fights * INK.fight);
  line(t.minis === 1 ? 'A big one' : `${t.minis} big ones`, t.minis * INK.mini);
  t.bosses.forEach((b, i) => line(ENEMIES[b.boss].name, INK.boss[i]));
  line(`${t.backs} ${t.backs === 1 ? 'back' : 'backs'} drawn`, t.backs * INK.back);
  line(`Layer ${r.kit.layer}`, Math.round(lines.reduce((n, l) => n + l.ink, 0) * INK.layer * r.kit.layer));
  for (const e of r.seen) if (!c.seen.includes(e)) c.seen.push(e);
  c.best = Math.max(c.best, stops(r));
  let opened: number | null = null;
  const { day } = r.kit, had = c.pages;
  c.pages = Math.min(PAGES.length, had + t.bosses.filter((b) => b.boss !== 'page').length);
  if (desk(r)) c.desk = Math.max(c.desk, r.kit.layer);
  if (day && t.fights) c.days[day] = Math.max(c.days[day] ?? 0, score(r));
  if (t.fights || won(r)) {
    const foe = nodeAt(r)?.foes[0], st = r.stage;
    c.log = [{ hero: r.kit.hero, layer: r.kit.layer, end: desk(r) ? 'desk' : won(r) ? 'won' : st.k === 'lost' && st.quit ? 'quit' : 'lost', place: r.place, stop: r.path.length, of: r.map.length, ...(st.k === 'lost' && !st.quit && foe && { foe }), ...(day && { day }), ...(r.kit.own && { own: true }) } as Past, ...c.log].slice(0, 12);
  }
  if (won(r)) c.wins++;
  if (won(r) && !day && !r.kit.own) {
    c.deepest = Math.max(c.deepest, r.kit.layer);
    if (r.kit.layer === c.open && c.open < LAYERS.length) opened = ++c.open;
  }
  // (Nothing done's nothing learned: giving up at the door doesn't finish a page)
  const notes = t.fights ? NOTE_IDS.filter((n) => !c.notes.includes(n) && NOTES[n].done(r, c)) : [];
  const was = HERO_IDS.filter((h) => canBe(c, h));
  c.notes.push(...notes);
  const heroes = HERO_IDS.filter((h) => canBe(c, h) && !was.includes(h));
  const total = [...lines, ...notes.map((n) => NOTES[n])].reduce((n, l) => n + l.ink, 0);
  earn(c, total);
  return { lines, notes, opened, heroes, pages: [had, c.pages - had], total };
}

/** How much of the book's finished, 0 to 1. It does get there. */
export function finished(c: Career): number {
  const ranks = BOARD_IDS.reduce((n, b) => n + BOARD[b].costs.length, 0), has = BOARD_IDS.reduce((n, b) => n + c.board[b], 0);
  const parts = [[has + c.seconds.length, ranks + HERO_IDS.length], [c.folk.length, FOLK_IDS.length], [c.notes.length, NOTE_IDS.length], [EVERYBODY.filter((e) => c.foes[e]).length, EVERYBODY.length], [c.pages, PAGES.length], [MATCH_IDS.filter((m) => c.matches.includes(m)).length, MATCH_IDS.length], [c.deepest + 1, LAYERS.length + 1], [CARD_IDS.reduce((n, id) => n + starsOf(c, id), 0), CARD_IDS.length * STARS.length]];
  return parts.reduce((n, [a, b]) => n + a / b, 0) / parts.length;
}
