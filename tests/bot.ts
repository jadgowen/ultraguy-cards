// Plays whole runs by itself: a careful beginner. It looks one card ahead, and picks what it's offered by a rough idea of
// what's good. For finding out how hard it is (tests/balance.test.ts), and that nothing gets stuck.
import { BACKS, CARDS, type BackId, type CardId, aimed, backRarity, facing } from '../src/game/cards';
import { STICKERS } from '../src/game/stickers';
import { type Fight, alive, canPlay, choose, damage, endTurn, moveOf, peel, play } from '../src/game/fight';
import { ENEMIES } from '../src/game/enemies';
import { EVENTS, canChoose, cardsFor, decide } from '../src/game/events';
import type { Kit } from '../src/game/kit';
import { matchOf } from '../src/game/matches';
import { PLACES } from '../src/game/places';
import { below, roll } from '../src/game/rng';
import { type Run, canDraw, drawBack, buyCard, buySticker, buyTool, cardPrice, eat, go, moveOn, newRun, nodeAt, settle, takeCard, takeTool, toolPrice, travel, ways } from '../src/game/run';

const copy = (f: Fight): Fight => JSON.parse(JSON.stringify({ ...f, events: [] })) as Fight;

function worth(f: Fight): number {
  if (f.over === 'won') return 1000 + f.you.hp;
  if (f.over === 'lost') return -1000;
  let coming = 0, foes = 0;
  for (const i of alive(f)) {
    const e = f.foes[i];
    for (const a of moveOf(e).acts) if (a.k === 'hit') coming += damage(a.n, e, f.you) * (a.times ?? 1);
    foes += e.hp + e.block * 0.5 + 9 + (e.mist ?? 0) * 5 - e.open * 4 + (ENEMIES[e.id].leaves?.length ?? 0) * (f.turn < 12 ? 24 : f.turn < 25 ? 70 : 200); // (or it'd put off splitting one in two for ever)
  }
  const through = Math.max(0, coming - f.you.block);
  const left = f.hand.filter((c) => facing(c).kind !== 'blank').length, cull = alive(f).reduce((n, i) => n + moveOf(f.foes[i]).acts.reduce((k, a) => k + (a.k === 'cull' ? a.n : 0), 0), 0);
  return f.you.hp * 1.3 - Math.min(left, cull) * 3 - through * 1.3 - foes + (through >= f.you.hp && f.turn < 25 ? -500 : 0) + f.you.power * 8 + f.perks.aegis * 5 + f.perks.spring * 9 + f.perks.sketch * 3 + f.perks.rope * 14 + (f.perks.turret * (3 + f.perks.oil) + f.perks.line * 8 + f.perks.plate * f.perks.turret * 1.3 + f.perks.dynamo * 3 + f.perks.cling * 7 + f.perks.hum * 7 + f.perks.encore * 11 + f.perks.form * 20 + f.spark) * 1.1 + f.perks.oil * 3 + f.perks.scrap * 3 + f.perks.lens * 3.5 + (f.hero === 'cull' ? f.erased.length * 1.2 : 0) + f.hand.length * 0.6
    + f.energy * 0.5 + [...f.hand, ...f.discard].filter((c) => facing(c).kind !== 'blank').length * 0.7;
}

export function botTurn(f: Fight): void {
  for (let n = 0; n < 40 && !f.over; n++) {
    if (f.choosing && f.cutting) {
      const dear = (c: Fight['hand'][number]) => { const s = facing(c); return s.gone ? -5 : c.id === 'glitch' ? -9 : s.kind === 'blank' ? (c.back === null && CARDS[c.id].rarity === 'starter' ? -3 : 0) : (GOOD[c.id] ?? rank(CARDS[c.id].rarity)) + (c.back ? 2 : 0); };
      choose(f, [...f.hand].sort((a, b) => dear(a) - dear(b))[0].uid);
      continue;
    }
    if (f.choosing) {
      const blank = f.hand.find((c) => c.over && c.back === null) ?? f.hand.find((c) => c.back !== null) ?? f.hand[0];
      choose(f, blank.uid);
      continue;
    }
    let best = worth(f) + 0.01, move: [number, number | undefined] | null = null;
    for (const c of f.hand) {
      if (!canPlay(f, c.uid)) continue;
      for (const at of aimed(facing(c)) ? alive(f) : [undefined]) {
        const g = copy(f);
        play(g, c.uid, at);
        const w = worth(g);
        if (w > best) { best = w; move = [c.uid, at]; }
      }
    }
    // A sticker, if it's worth a good deal more than anything else there is to do (less will do, for somebody big)
    const big = alive(f).some((i) => ENEMIES[f.foes[i].id].big), stuck = f.hand.some((c) => facing(c).kind !== 'blank' && facing(c).cost > f.energy);
    let much = best + (big ? 6 : 15), on: [number, number | undefined] | null = null;
    f.stickers.forEach((id, i) => {
      const s = STICKERS[id];
      for (const at of aimed(s) ? alive(f) : [undefined]) {
        const g = copy(f);
        peel(g, i, at);
        const w = worth(g) + (id === 'star' && stuck ? 14 : id === 'sheet' && f.energy > 1 ? 14 : 0);
        if (w > much) { much = w; on = [i, at]; }
      }
    });
    if (on) { peel(f, ...(on as [number, number | undefined])); continue; }
    if (!move) break;
    play(f, ...move);
  }
  if (!f.over) { (globalThis as { LOOK?: (f: Fight) => void }).LOOK?.(f); endTurn(f); }
}

const GOOD: Partial<Record<CardId, number>> = { overdrive: 9, crystal: 7, spring: 6, blade: 5, walker: 6, aegis: 5, rayline: 5, stomp: 5, blast: 5, pip: 4, assembly: 9, riveted: 6, bigone: 6, turret: 5, flatpack: 6, pair: 6, cling: 8, storm: 7, dynamo: 6, charged: 5, pounce: 4, encore: 7, form: 9, table: 6, lastword: 6, flick: 5, ambush: 5, popbook: 3, redlight: 8, closeup: 6, onetake: 7, wrap: 5, waste: 6, blooper: 5, splice: 6, fullcharge: 6, everything: 7, brace: 4 };
const rank = (r: string) => ({ common: 1, uncommon: 2, rare: 3 })[r] ?? 0;

export interface Bout { act: number; stop: string; foes: string; turns: number; cost: number; won: boolean }
export interface Outcome { run: Run; row: number; won: boolean; turns: number[]; left: number[]; fights: Bout[] }
export const botRun = (seed: number, kit?: Kit, after?: (f: Fight) => void): Outcome => playOn(newRun(seed, kit), seed, after);
/** From wherever it's got to. */
export function playOn(r: Run, seed: number, after?: (f: Fight) => void): Outcome {
  const mind = { seed: seed ^ 0x5bd1 }, turns: number[] = [], left: number[] = [], fights: Bout[] = [];
  for (let n = 0; n < 200 && r.stage.k !== 'won' && r.stage.k !== 'lost'; n++) {
    const s = r.stage;
    if (s.k === 'start') takeTool(r, s.tools[0]);
    else if (s.k === 'event') {
      if (!s.said) { const c = EVENTS[s.id].choices, n = c.map((_, i) => i).filter((i) => canChoose(r, c[i])), i = n[below(mind, n.length)], ok = cardsFor(r, c[i]); decide(r, i, ok[below(mind, ok.length)]?.uid); }
      moveOn(r);
    } else if (s.k === 'where') travel(r, s.places[below(mind, s.places.length)]);
    else if (s.k === 'map') {
      const w = ways(r), row = r.map[r.path.length];
      const strong = r.hp > r.maxHp * 0.7;
      go(r, w.find((i) => row[i].stop === (strong ? 'miniboss' : 'rest')) ?? w.find((i) => row[i].stop !== 'miniboss' && roll(mind) < 0.6) ?? w.find((i) => row[i].stop !== 'miniboss') ?? w[0]);
    } else if (s.k === 'fight') {
      const f = r.fight!, had = f.you.hp, n = nodeAt(r)!, foes = n.foes.join('+');
      while (!f.over && f.turn < 60) botTurn(f);
      if (!f.over) throw new Error(`Never ends: ${nodeAt(r)!.foes.join()}, seed ${seed}. ${JSON.stringify({ you: f.you, foes: f.foes, tools: f.tools, perks: f.perks, deck: r.deck.map((c) => `${c.id}/${c.back}`) })}`);
      turns.push(f.turn);
      left.push(f.you.hp);
      fights.push({ act: PLACES[r.place].act, stop: n.stop, foes, turns: f.turn, cost: had - f.you.hp, won: f.over === 'won' });
      after?.(f);
      settle(r);
    } else if (s.k === 'shop') {
      // A tool if it can, and then whatever's left goes on a card
      const t = [...s.tools].sort((a, b) => toolPrice(r, b) - toolPrice(r, a)).find((x) => toolPrice(r, x) <= r.bolts);
      if (t) buyTool(r, t);
      const c = s.cards.find((x) => cardPrice(r, x) <= r.bolts && CARDS[x].rarity !== 'common');
      if (c) buyCard(r, c);
      if (r.stickers.length < 3) buySticker(r);
      moveOn(r);
    } else if (s.k === 'reward' || s.k === 'rest') {
      if (s.k === 'reward' && s.tools) takeTool(r, s.tools[0]);
      if (s.k === 'reward') takeCard(r, [...s.cards!].sort((a, b) => (GOOD[b] ?? rank(CARDS[b].rarity)) - (GOOD[a] ?? rank(CARDS[a].rarity)))[0]);
      if (s.k === 'rest' && r.hp < r.maxHp * 0.75) { eat(r); continue; }
      const b = [...s.backs!].filter((x) => x !== 'trace').sort((x, y) => rank(backRarity(y)) - rank(backRarity(x)))[0] as BackId;
      const kind = b === 'trace' ? '' : BACKS[b].side.kind;
      const on = r.deck.filter((c) => c.back === null && canDraw(c, b));
      const like = on.filter((c) => CARDS[c.id].front.kind !== kind);
      const goes = on.filter((c) => matchOf(c.id, b)); // (anybody'd put it there)
      const to = goes[0] ?? (like.length ? like : on)[below(mind, (like.length ? like : on).length)];
      if (to) drawBack(r, b, to.uid); else if (s.k === 'rest') eat(r);
      moveOn(r);
    }
  }
  return { run: r, row: r.path.length - 1, won: r.stage.k === 'won', turns, left, fights };
}
