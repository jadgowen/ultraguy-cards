// A fight, a turn at a time. Everything here's plain data, so it can be saved in the middle and played by a bot. What
// happens is reported as `events`, in order, for the screen to act out (src/ui/battle.ts). Pure.
import { CARDS, type Card, type CardId, type Fx, type Held, PERKS, type Per, type Perk, aimed, facing } from './cards';
import { ENEMIES, type EnemyId, type Move } from './enemies';
import type { DareId } from './dares';
import { HEROES, type HeroId } from './heroes';
import { type Dice, below, pick, shuffled } from './rng';
import { STICKERS, type StickerId } from './stickers';
import type { ToolId } from './tools';

export const ENERGY = 3, HAND_MOST = 10, TURRET = 2;
/** From this turn on they've lost patience: 1 more POWER each, every turn. (Nobody gets to sit behind a SHIELD for ever) */
export const PATIENCE = 15;

export interface Fighter { hp: number; maxHp: number; block: number; open: number; dazed: number; power: number }
/** `guard`: which side of a card half glances off it. `spikes`: what it does back to every attack. */
export interface Foe extends Fighter { id: EnemyId; turn: number; move: string; guard: 'front' | 'back' | null; spikes: number; /** Hits that'll do nothing. */ mist: number; /** What it's copied off you. */ drawn?: string }
export type Who = 'you' | number;
/** `hp` and `block` are what's left after it, so the screen can count down as it goes. */
export type FightEvent =
  | { t: 'hit'; who: Who; n: number; blocked: number; hp: number; block: number }
  | { t: 'block'; who: Who; n: number; block: number }
  | { t: 'heal'; n: number; hp: number }
  | { t: 'status'; who: Who; what: 'open' | 'dazed' | 'power'; n: number }
  | { t: 'perk'; what: Perk }
  | { t: 'build' | 'spark'; n: number }
  /** A TURRET's gone off. */
  | { t: 'shot' }
  | { t: 'wind'; hp: number }
  | { t: 'energy'; n: number }
  | { t: 'die'; who: Who }
  | { t: 'act'; who: number; move: string }
  | { t: 'flip'; uid: number }
  | { t: 'draw'; uid: number }
  | { t: 'shuffle' }
  | { t: 'pin' | 'smudge' | 'cull' | 'cut'; uid: number }
  | { t: 'junk' | 'drain'; n: number }
  | { t: 'face'; who: number; to: 'front' | 'back' }
  | { t: 'spikes'; who: number; n: number }
  | { t: 'join'; who: number }
  | { t: 'mist' | 'miss' | 'mend'; who: number; n: number; hp: number }
  | { t: 'trace'; who: number; art: string }
  | { t: 'tool'; id: ToolId }
  | { t: 'peel'; id: StickerId }
  | { t: 'turn' };

export interface Fight {
  dice: Dice;
  hero: HeroId;
  you: Fighter;
  foes: Foe[];
  perks: Record<Perk, number>;
  /** Times you'll get up again. */
  wind: number;
  /** On your next attack. */
  spark: number;
  energy: number;
  turn: number;
  /** Cards turned over this turn. */
  flips: number;
  /** How many of your next hand come turned over. */
  scramble: number;
  /** The same: how many come PINNED, or with their backs rubbed out; and how much less energy there'll be. */
  pin: number;
  smudge: number;
  drain: number;
  /** How many GLITCHES there've been. */
  junk: number;
  harder: Harder;
  hand: Held[];
  draw: Held[];
  discard: Held[];
  erased: Held[];
  tools: ToolId[];
  /** What you've still got; and how many you've used. */
  stickers: StickerId[];
  peeled: number;
  /** What the tools need to remember. */
  tally: { attacks: number; played: number; hurt: boolean; dashed: boolean; skills: number; /** (This turn) */ blanks: number; /** Ended the last turn with one card or none in your hand. */ empty: boolean };
  /** For the book: how often you've played what, the most you've turned over in a turn, and your biggest single hit. */
  plays: Partial<Record<CardId, number>>;
  most: number;
  blow: number;
  /** Life (and SHIELD) each card's had off them, by uid; and the one that's at it now. */
  did?: Record<number, number>;
  by?: number;
  /** Life lost. */
  lost: number;
  /** What you've been dared to do; and what some of those go by: BLANKS played, and the most cards in a turn. */
  dare?: DareId;
  blanks?: number;
  many?: number;
  /** You've to turn over this many of your hand before anything else. */
  choosing: number;
  /** (Or to DELETE them) */
  cutting?: true;
  over: null | 'won' | 'lost';
  events: FightEvent[];
}

export interface Harder { life: number; power: number; bigPower: number; bigLife?: number; /** (Odd rules) */ mist?: number; energy?: number; hand?: number; encore?: number }
const fighter = (hp: number, maxHp: number): Fighter => ({ hp, maxHp, block: 0, open: 0, dazed: 0, power: 0 });

export function startFight(deck: readonly Card[], hp: number, maxHp: number, foes: readonly EnemyId[], dice: Dice, tools: readonly ToolId[] = [], harder: Harder = { life: 1, power: 0, bigPower: 0 }, hero: HeroId = 'ultraguy'): Fight {
  const f: Fight = {
    dice, hero, spark: 0, wind: 0, you: fighter(hp, maxHp), foes: [], perks: { ...Object.fromEntries(PERKS.map((p) => [p, 0])) as Record<Perk, number>, turret: HEROES[hero].turrets, encore: harder.encore ?? 0 }, energy: 0, turn: 0, flips: 0, scramble: 0, pin: 0, smudge: 0, drain: 0, junk: 0, harder: { life: harder.life, power: harder.power, bigPower: harder.bigPower, bigLife: harder.bigLife, mist: harder.mist, energy: harder.energy, hand: harder.hand },
    hand: [], draw: shuffled(dice, deck.map((c) => ({ ...c, over: false, ...(tools.includes('stamp') && { pad: (c.pad ?? 0) + 2 }) }))), discard: [], erased: [], choosing: 0, over: null, events: [],
    tools: [...tools], stickers: [], peeled: 0, tally: { attacks: 0, played: 0, hurt: false, dashed: false, skills: 0, blanks: 0, empty: false }, plays: {}, most: 0, blow: 0, lost: 0,
  };
  for (const id of foes) join(f, id);
  beginTurn(f);
  if (using(f, 'lantern')) for (const i of alive(f)) status(f, i, 'dazed', 1);
  if (using(f, 'vantage')) for (const i of alive(f)) status(f, i, 'open', 2);
  if (using(f, 'thump')) status(f, 'you', 'power', 1);
  if (foes.some((id) => ENEMIES[id].big) && using(f, 'song')) status(f, 'you', 'power', 2);
  return f;
}
function join(f: Fight, id: EnemyId): void {
  const d = ENEMIES[id], [lo, hi] = d.hp, life = Math.round((lo + below(f.dice, hi - lo + 1)) * (f.harder.life + (d.big ? f.harder.bigLife ?? 0 : 0)));
  f.foes.push({ ...fighter(life, life), power: f.harder.power + (d.big ? f.harder.bigPower : 0), id, turn: 0, move: d.next(0, 1, f.dice, null), guard: d.guard ?? null, spikes: d.spikes ?? 0, mist: f.harder.mist ?? 0 });
}
/** Whether you've got it; and if so, it's doing its thing. */
function using(f: Fight, id: ToolId): boolean {
  if (!f.tools.includes(id)) return false;
  f.events.push({ t: 'tool', id });
  return true;
}

export const moveOf = (e: Foe): Move => ENEMIES[e.id].moves[e.move];
export const alive = (f: Fight): number[] => f.foes.flatMap((e, i) => (e.hp > 0 ? [i] : []));

/** What `n` damage comes to, from one to the other, before anything's blocked. */
export function damage(n: number, from: Fighter, to?: Fighter): number {
  let d = n + from.power;
  if (from.dazed > 0) d *= 0.75;
  if (to && to.open > 0) d *= 1.5;
  return Math.max(0, Math.floor(d));
}
/** And from one side of a card, at something that might be facing it. */
export function cardDamage(n: number, from: Fighter, to: Foe | undefined, rear: boolean): number {
  const d = damage(n, from, to);
  return to?.guard === (rear ? 'back' : 'front') ? Math.floor(d / 2) : d;
}
/** How many of them there are, not counting the card itself. */
function count(f: Fight, per: Per | undefined, uid?: number, cost = 0): number {
  switch (per) {
    case 'backs': return f.hand.filter((c) => c.over && c.uid !== uid).length;
    case 'hand': return f.hand.filter((c) => c.uid !== uid).length;
    case 'flips': return f.flips;
    case 'turrets': return f.perks.turret;
    case 'cut': return f.erased.length;
    case 'energy': return Math.max(0, f.energy - (uid === undefined ? 0 : cost)); // (still in your hand, it's not paid for yet)
    case undefined: return 0;
  }
}
/** What's on a side's damage in this hand (not counting the card itself). `cost`: the side's. */
export function baseDamage(f: Fight, fx: Extract<Fx, { k: 'dmg' }>, cost: number, uid?: number, rear = false): number {
  return fx.n + f.spark + count(f, fx.per, uid, cost) * (fx.more ?? 0) + (cost >= 2 && f.tools.includes('handles') ? 4 : 0) + (rear && f.tools.includes('both') ? 5 : 0) + (!f.tally.attacks && f.tools.includes('bell') ? 6 : 0);
}

/** The same, for SHIELD. */
export const baseShield = (f: Fight, fx: Extract<Fx, { k: 'block' }>, uid?: number, cost = 0): number => fx.n + count(f, fx.per, uid, cost) * (fx.more ?? 0);

function hurt(f: Fight, who: Who, n: number, through = false): void {
  const to = who === 'you' ? f.you : f.foes[who];
  if (to.hp <= 0) return;
  if (who !== 'you' && n > 0 && f.foes[who].mist) { f.foes[who].mist--; f.events.push({ t: 'miss', who, n: f.foes[who].mist, hp: to.hp }); return; }
  if (who === 'you' && (through || n > to.block) && n > 0 && !f.tally.dashed && using(f, 'clip')) { f.tally.dashed = true; return; }
  const blocked = through ? 0 : Math.min(to.block, n), first = !f.lost, had = to.hp + to.block;
  to.block -= blocked;
  to.hp = Math.max(0, to.hp - (n - blocked));
  if (who === 'you' && n > blocked) { f.tally.hurt = true; f.lost += n - blocked; }
  if (who !== 'you') {
    f.blow = Math.max(f.blow, n);
    if (f.by !== undefined) (f.did ??= {})[f.by] = (f.did[f.by] ?? 0) + had - to.hp - to.block;
  }
  f.events.push({ t: 'hit', who, n: n - blocked, blocked, hp: to.hp, block: to.block });
  if (to.hp > 0) { if (who === 'you' && n > blocked && first && using(f, 'puff')) shield(f, 'you', 10); return; }
  if (who === 'you' && f.wind) { f.wind--; to.hp = Math.max(1, Math.round(to.maxHp / 5)); f.events.push({ t: 'wind', hp: to.hp }); return; }
  f.events.push({ t: 'die', who });
  if (who === 'you') { f.over = 'lost'; return; }
  for (const id of ENEMIES[f.foes[who].id].leaves ?? []) { join(f, id as EnemyId); f.events.push({ t: 'join', who: f.foes.length - 1 }); }
  if (!alive(f).length && !f.over) f.over = 'won';
  if (!f.over && using(f, 'half')) { f.energy++; f.events.push({ t: 'energy', n: 1 }); drawCards(f, 1); }
}
function shield(f: Fight, who: Who, n: number): void {
  const to = who === 'you' ? f.you : f.foes[who];
  to.block += n;
  f.events.push({ t: 'block', who, n, block: to.block });
}
function status(f: Fight, who: Who, what: 'open' | 'dazed' | 'power', n: number): void {
  const to = who === 'you' ? f.you : f.foes[who];
  if (to.hp <= 0) return;
  to[what] += n;
  f.events.push({ t: 'status', who, what, n });
}
function build(f: Fight, n: number): void { f.perks.turret += n; f.events.push({ t: 'build', n }); }
function spark(f: Fight, n: number): void { f.spark += n; f.events.push({ t: 'spark', n }); }
/** Every TURRET shoots somebody. */
function shoot(f: Fight): void {
  for (let k = f.perks.turret; k > 0 && !f.over; k--) { f.events.push({ t: 'shot' }); hurt(f, pick(f.dice, alive(f)), TURRET + f.perks.oil); }
}
/** Whatever `go` does to them is this card's doing. */
function doneBy(f: Fight, c: Held, go: () => void): void {
  const was = f.by;
  f.by = c.uid;
  go();
  if (was === undefined) delete f.by; else f.by = was;
}
function turnOver(f: Fight, c: Held): void {
  const was = facing(c), rear = c.over;
  c.over = !c.over;
  f.flips++;
  f.most = Math.max(f.most, f.flips);
  f.events.push({ t: 'flip', uid: c.uid });
  if (f.perks.spring) shield(f, 'you', f.perks.spring);
  if (f.perks.cling) spark(f, f.perks.cling);
  if (f.flips === 4 && !f.over && using(f, 'viewport')) drawCards(f, 2);
  if (was.turned) doneBy(f, c, () => {
    for (const fx of was.turned!) {
      if (f.over) return;
      if (fx.k === 'dmg') for (const t of alive(f)) hurt(f, t, cardDamage(fx.n, f.you, f.foes[t], rear)); else effect(f, fx, 0, rear);
    }
  });
}
/** It's DELETED, and whatever comes of that. */
function cut(f: Fight, c: Held, t: 'cut' | 'cull' = 'cut'): void {
  const side = facing(c);
  f.hand = f.hand.filter((h) => h !== c);
  f.erased.push(c);
  f.events.push({ t, uid: c.uid });
  if (f.perks.scrap) shield(f, 'you', f.perks.scrap);
  if (f.perks.lens) for (const i of alive(f)) hurt(f, i, f.perks.lens);
  if (side.gone) doneBy(f, c, () => {
    for (const fx of side.gone!) {
      if (f.over) break;
      if (fx.k === 'dmg') for (const i of alive(f)) hurt(f, i, cardDamage(fx.n, f.you, f.foes[i], c.over)); else effect(f, fx, 0, c.over);
    }
  });
}
function drawCards(f: Fight, n: number): void {
  for (let i = 0; i < n && f.hand.length < HAND_MOST; i++) {
    if (!f.draw.length) {
      if (!f.discard.length) return;
      f.draw = shuffled(f.dice, f.discard);
      f.discard = [];
      f.events.push({ t: 'shuffle' });
      if (using(f, 'gravity')) { f.energy++; f.events.push({ t: 'energy', n: 1 }); }
    }
    const c = f.draw.pop()!;
    f.hand.push(c);
    f.events.push({ t: 'draw', uid: c.uid });
  }
}

function beginTurn(f: Fight): void {
  f.turn++;
  f.flips = 0;
  f.tally.played = f.tally.blanks = 0;
  const left = f.energy;
  f.energy = ENERGY + (f.harder.energy ?? 0);
  f.you.block = 0;
  f.events.push({ t: 'turn' });
  if (f.drain) { f.energy = Math.max(1, f.energy - f.drain); f.events.push({ t: 'drain', n: f.drain }); f.drain = 0; }
  if (left && using(f, 'rail')) f.energy += left;
  if (f.turn === 1 && using(f, 'battery')) f.energy++;
  if (f.turn === 1 && using(f, 'badge')) shield(f, 'you', 8);
  if (f.turn === 1 && using(f, 'dish')) shield(f, 'you', 5);
  if (f.turn % 3 === 0 && using(f, 'windup')) { f.energy++; f.events.push({ t: 'energy', n: 1 }); }
  if (f.perks.form) status(f, 'you', 'power', f.perks.form);
  if (f.perks.line) build(f, f.perks.line);
  if (f.perks.dynamo) spark(f, f.perks.dynamo);
  const plate = f.perks.aegis + f.perks.plate * f.perks.turret;
  if (plate) shield(f, 'you', plate);
  if (!f.tally.hurt && using(f, 'aegis')) shield(f, 'you', 3);
  f.tally.hurt = false;
  drawCards(f, HEROES[f.hero].hand + (f.harder.hand ?? 0) + f.perks.rope + (f.tools.includes('eye') ? 1 : 0) + (f.turn === 1 && using(f, 'rayline') ? 3 : 0) + (f.tally.empty && using(f, 'bobbin') ? 3 : 0));
  if ((f.scramble || f.smudge || f.pin) && using(f, 'dish')) f.scramble = f.smudge = f.pin = 0;
  // (Somebody else's doing: it doesn't count as you turning them over)
  for (const c of shuffled(f.dice, f.hand).slice(0, f.scramble)) { c.over = !c.over; f.events.push({ t: 'flip', uid: c.uid }); }
  f.scramble = 0;
  for (const c of shuffled(f.dice, f.hand.filter((h) => h.back !== null)).slice(0, f.smudge)) { c.back = null; f.events.push({ t: 'smudge', uid: c.uid }); }
  f.smudge = 0;
  for (const c of shuffled(f.dice, f.hand).slice(0, f.pin)) { c.pin = true; f.events.push({ t: 'pin', uid: c.uid }); }
  f.pin = 0;
}

export function canPlay(f: Fight, uid: number): boolean {
  const c = f.hand.find((h) => h.uid === uid);
  return !!c && !f.over && !f.choosing && facing(c).cost <= f.energy;
}

/** Plays a card from your hand (at a foe, if it needs aiming). False if it can't be. */
export function play(f: Fight, uid: number, at?: number): boolean {
  if (!canPlay(f, uid)) return false;
  const i = f.hand.findIndex((h) => h.uid === uid), c = f.hand[i], side = facing(c);
  if (aimed(side) && (at === undefined || !(f.foes[at]?.hp > 0))) return false;
  f.energy -= side.cost;
  if (CARDS[c.id].rarity !== 'junk') f.plays[c.id] = (f.plays[c.id] ?? 0) + 1;
  const sparked = side.kind === 'attack' ? f.spark : 0, spiky = side.kind !== 'attack' ? 0 : (side.fx.some((x) => x.k === 'dmg' && x.all) ? alive(f) : [at!]).reduce((n, t) => n + (f.foes[t]?.spikes ?? 0), 0);
  f.hand.splice(i, 1);
  const from = f.events.length;
  doneBy(f, c, () => {
    for (let k = f.perks.encore && !f.tally.played ? 2 : 1; k > 0; k--) for (const fx of side.fx) {
      if (f.over) break;
      effect(f, fx, side.cost, c.over, at);
    }
  });
  // (If all it did was miss, the SPARK's still there)
  if (f.events.slice(from).some((e) => e.t === 'hit' && e.who !== 'you')) f.spark -= f.perks.hum ? Math.ceil(sparked / 2) : sparked;
  if (spiky && !f.over) hurt(f, 'you', spiky);
  if (side.kind === 'attack' && ++f.tally.attacks % 3 === 0 && !f.over && using(f, 'blade')) for (const t of alive(f)) hurt(f, t, 6);
  if (side.kind === 'skill' && ++f.tally.skills % 3 === 0 && !f.over && using(f, 'tile')) hurt(f, pick(f.dice, alive(f)), 10);
  if (side.kind === 'blank' && !f.tally.blanks++ && !f.over && using(f, 'snips')) drawCards(f, 2);
  if (side.kind === 'blank' && c.id !== 'glitch' && f.perks.sketch && !f.over) hurt(f, pick(f.dice, alive(f)), f.perks.sketch);
  if (side.kind === 'blank') f.blanks = (f.blanks ?? 0) + 1;
  f.many = Math.max(f.many ?? 0, f.tally.played + 1);
  if (c.pin) delete c.pin; else turnOver(f, c);
  // (The double jump)
  if (++f.tally.played === 1 && !side.erase && !f.over && f.hand.length < HAND_MOST && using(f, 'boots')) { f.hand.push(c); f.events.push({ t: 'draw', uid: c.uid }); }
  else (side.erase ? f.erased : f.discard).push(c);
  if (f.tally.played === 5 && !f.over && using(f, 'arrow')) for (const t of alive(f)) hurt(f, t, 10);
  if (!f.over) for (const i of alive(f)) {
    const e = f.foes[i], d = ENEMIES[e.id];
    if (d.traces) { e.move = d.traces(side, e.hp / e.maxHp, f.turn >= PATIENCE); e.drawn = side.art; f.events.push({ t: 'trace', who: i, art: side.art }); }
  }
  return true;
}

export const canPeel = (f: Fight, i: number): boolean => !!f.stickers[i] && !f.over && !f.choosing;
/** Peels off one of your stickers (at a foe, if it needs aiming). What it does is what it says: nothing you've got on you changes it. */
export function peel(f: Fight, i: number, at?: number): boolean {
  if (!canPeel(f, i)) return false;
  const id = f.stickers[i], s = STICKERS[id];
  if (aimed(s) && (at === undefined || !(f.foes[at]?.hp > 0))) return false;
  f.stickers.splice(i, 1);
  f.peeled++;
  f.events.push({ t: 'peel', id });
  for (const fx of s.fx) {
    if (f.over) break;
    if (fx.k === 'dmg') for (const t of fx.all ? alive(f) : [at!]) hurt(f, t, fx.n); else effect(f, fx, 0, false, at);
  }
  return true;
}

function effect(f: Fight, fx: Fx, cost: number, rear: boolean, at?: number): void {
  const targets = 'all' in fx && fx.all ? alive(f) : at !== undefined ? [at] : [];
  switch (fx.k) {
    case 'dmg': {
      const n = baseDamage(f, fx, cost, undefined, rear);
      for (let k = 0; k < (fx.times ?? 1); k++) for (const t of targets) hurt(f, t, cardDamage(n, f.you, f.foes[t], rear));
      break;
    }
    case 'block': shield(f, 'you', baseShield(f, fx)); break;
    case 'draw': drawCards(f, fx.n); break;
    case 'energy': f.energy += fx.n; f.events.push({ t: 'energy', n: fx.n }); break;
    case 'heal': {
      const n = Math.min(fx.n, f.you.maxHp - f.you.hp);
      f.you.hp += n;
      f.events.push({ t: 'heal', n, hp: f.you.hp });
      break;
    }
    case 'open': case 'dazed': for (const t of targets) status(f, t, fx.k, fx.n); break;
    case 'power': status(f, 'you', 'power', fx.n); break;
    case 'build': build(f, fx.n); break;
    case 'fire': shoot(f); break;
    case 'spark': spark(f, fx.n); break;
    case 'perk': f.perks[fx.what] += fx.n; f.events.push({ t: 'perk', what: fx.what }); break;
    case 'flipHand': for (const c of [...f.hand]) turnOver(f, c); break;
    case 'flip': f.choosing = Math.min(fx.n, f.hand.length); break;
    case 'spend': if (f.energy) { f.energy = 0; f.events.push({ t: 'energy', n: 0 }); } break;
    case 'cutHand': for (const c of [...f.hand]) if (!f.over) cut(f, c); break;
    case 'cut': f.choosing = Math.min(fx.n, f.hand.length); if (f.choosing) f.cutting = true; break;
  }
}

/** Turns over the one you chose (or DELETES it). */
export function choose(f: Fight, uid: number): boolean {
  const c = f.hand.find((h) => h.uid === uid);
  if (!f.choosing || !c) return false;
  f.choosing--;
  if (f.cutting) cut(f, c); else turnOver(f, c);
  if (f.over || !f.hand.length) f.choosing = 0;
  if (!f.choosing) delete f.cutting;
  return true;
}

/** Your turn's over: they all do what they said they would, and it's yours again. */
export function endTurn(f: Fight): boolean {
  if (f.over || f.choosing) return false;
  // (What's left showing in your hand, somebody might have been waiting for)
  const cull = alive(f).reduce((n, i) => n + moveOf(f.foes[i]).acts.reduce((k, a) => k + (a.k === 'cull' ? a.n : 0), 0), 0);
  for (const c of shuffled(f.dice, f.hand).slice(0, cull)) if (!f.over) cut(f, c, 'cull');
  if (f.over) return true;
  f.tally.empty = f.hand.length < 2;
  for (const c of f.hand) delete c.pin;
  const mark = f.hand.find((c) => !facing(c).keep && c.id !== 'glitch'), stays = (c: Held) => !!facing(c).keep || (c === mark && using(f, 'index'));
  const kept = f.hand.filter(stays);
  f.discard.push(...f.hand.filter((c) => !kept.includes(c)));
  f.hand = kept;
  shoot(f);
  if (f.over) return true;
  if (f.you.dazed) f.you.dazed--;
  // (What's put on you, or on themselves, this turn is still there for the next)
  const wasOpen = f.you.open > 0, before = f.foes.map((e) => ({ open: e.open > 0, dazed: e.dazed > 0 }));
  for (const e of f.foes) e.block = 0;
  for (const i of alive(f)) {
    const e = f.foes[i];
    e.spikes = ENEMIES[e.id].spikes ?? 0;
    f.events.push({ t: 'act', who: i, move: e.move });
    for (const a of moveOf(e).acts) {
      if (f.over) return true;
      switch (a.k) {
        case 'hit': for (let k = 0; k < (a.times ?? 1); k++) hurt(f, 'you', damage(a.n, e, f.you), a.through); break;
        case 'block': shield(f, i, a.n); break;
        case 'power': status(f, i, 'power', a.n); break;
        case 'stuck': status(f, i, 'open', a.n); break;
        case 'open': case 'dazed': status(f, 'you', a.k, a.n); break;
        case 'scramble': f.scramble += a.n; break;
        case 'pin': f.pin += a.n; break;
        case 'smudge': f.smudge += a.n; break;
        case 'drain': f.drain += a.n; break;
        case 'cull': break; // (done, before any of this)
        case 'junk': for (let k = 0; k < a.n; k++) f.discard.push({ uid: 9000 + f.junk++, id: 'glitch', back: null, over: false }); f.events.push({ t: 'junk', n: a.n }); break;
        case 'spikes': e.spikes += a.n; f.events.push({ t: 'spikes', who: i, n: a.n }); break;
        case 'face': e.guard = a.to; f.events.push({ t: 'face', who: i, to: a.to }); break;
        case 'rally': for (const t of alive(f)) status(f, t, 'power', a.n); break;
        case 'call': if (alive(f).length < 4) { join(f, a.id as EnemyId); f.events.push({ t: 'join', who: f.foes.length - 1 }); } break;
        case 'mist': e.mist += a.n; f.events.push({ t: 'mist', who: i, n: a.n, hp: e.hp }); break;
        case 'mend': { const n = Math.min(a.n, e.maxHp - e.hp); e.hp += n; f.events.push({ t: 'mend', who: i, n, hp: e.hp }); break; }
        case 'gone': e.hp = 0; f.events.push({ t: 'die', who: i }); break;
      }
    }
  }
  if (f.over) return true;
  if (!alive(f).length) { f.over = 'won'; return true; }
  if (f.turn >= PATIENCE) for (const i of alive(f)) status(f, i, 'power', 1);
  if (wasOpen) f.you.open--;
  f.foes.forEach((e, i) => {
    if (e.hp <= 0 || !before[i]) return; // (or only just turned up)
    if (before[i].open) e.open--;
    if (before[i].dazed) e.dazed--;
    e.turn++;
    e.move = ENEMIES[e.id].next(e.turn, e.hp / e.maxHp, f.dice, e.move);
  });
  beginTurn(f);
  return true;
}
