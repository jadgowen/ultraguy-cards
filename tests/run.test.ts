import { describe, expect, test } from 'vitest';
import { type Run, best, buyCard, buyTool, cardPrice, drawBack, eat, go, moveOn, newRun, nodeAt, rubOut, settle, takeCard, takeTool, toolPrice, travel, upToDate, VERSION, ways } from '../src/game/run';
import { bareKit } from '../src/game/kit';
import { play, endTurn } from '../src/game/fight';
import { botRun, botTurn } from './bot';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 31 + 7);
describe('the map', () => {
  test('always ends at DOT\'S and then VERTEX, and every stop can be got to', () => {
    for (const s of SEEDS) {
      const { map } = newRun(s);
      expect(map.length).toBe(9);
      expect(map[7].every((n) => n.stop === 'rest')).toBe(true);
      expect(map[5].every((n) => n.stop === 'shop')).toBe(true);
      expect(map[8].map((n) => n.stop)).toEqual(['boss']);
      for (let row = 1; row < 9; row++) map[row].forEach((_, i) => expect(map[row - 1].some((n) => n.to.includes(i))).toBe(true));
      map.slice(0, 8).forEach((nodes, row) => { for (const n of nodes) for (const t of n.to) expect(map[row + 1][t]).toBeDefined(); });
    }
  });
  test('THE WRECKER can always be got round, one stop before', () => {
    for (const s of SEEDS) {
      const { map } = newRun(s);
      expect(map[4].filter((n) => n.stop === 'miniboss').length).toBe(1);
      for (const n of map[3]) expect(n.to.some((t) => map[4][t].stop !== 'miniboss')).toBe(true);
    }
  });
});

function atReward(seed = 3) {
  const r = newRun(seed);
  go(r, 0);
  while (!r.fight!.over) botTurn(r.fight!);
  settle(r);
  return r;
}
test('a fight won: a card, and something for a back', () => {
  const r = atReward();
  if (r.stage.k !== 'reward') throw new Error(r.stage.k);
  const [card] = r.stage.cards!, back = r.stage.backs!.find((b) => b !== 'trace')!;
  expect(takeCard(r, card)).toBe(true);
  expect(takeCard(r, card)).toBe(false); // (only the one)
  expect(r.deck.length).toBe(11);
  expect(drawBack(r, back, 1)).toBe(true);
  expect(r.deck[0].back).toBe(back);
  moveOn(r);
  expect(r.stage.k).toBe('map');
  expect(ways(r)).toEqual(nodeAt(r)!.to);
});
test('only where the way goes', () => {
  const r = atReward();
  moveOn(r);
  for (const i of [0, 1, 2]) if (!ways(r).includes(i)) expect(go(r, i)).toBe(false);
});
test('DOT\'S: one thing, then on', () => {
  const r = newRun(1);
  r.stage = { k: 'rest', backs: ['jab', 'duck', 'trace'] };
  r.hp = 30;
  eat(r);
  expect(r.hp).toBe(55);
  expect(rubOut(r, 1)).toBe(false);
  r.stage = { k: 'rest', backs: [] };
  expect(rubOut(r, 1)).toBe(true);
  expect(r.deck.length).toBe(9);
});
test('the same seed is the same run, and a save in the middle of a fight changes nothing', () => {
  expect(botRun(42).run).toEqual(botRun(42).run);
  const a = newRun(9);
  go(a, 1);
  const b = JSON.parse(JSON.stringify(a)) as typeof a;
  for (const r of [a, b]) { while (!r.fight!.over) botTurn(r.fight!); settle(r); }
  expect(b).toEqual(a);
});
test('nothing gets played after it is over', () => {
  const r = newRun(5);
  go(r, 0);
  const f = r.fight!;
  while (!f.over) botTurn(f);
  expect(endTurn(f)).toBe(false);
  expect(f.hand.some((c) => play(f, c.uid, 0))).toBe(false);
});

describe('RIVET\'S', () => {
  const shop = (bolts: number): Run => { const r = newRun(4); r.bolts = bolts; r.stage = { k: 'shop', tools: ['heart', 'boots'], cards: ['rapid'], backs: ['jab'], rub: true }; return r; };
  test('pay for it and it is yours, and off the shelf', () => {
    const r = shop(200);
    expect(buyTool(r, 'heart')).toBe(true);
    expect([r.hp, r.maxHp, r.bolts]).toEqual([80, 80, 200 - toolPrice(r, 'heart')]);
    expect(buyTool(r, 'heart')).toBe(false);
    expect(buyCard(r, 'rapid')).toBe(true);
    expect(drawBack(r, 'jab', 1)).toBe(true);
    expect(r.deck[0].back).toBe('jab');
    expect(rubOut(r, 2)).toBe(true);
    expect(rubOut(r, 3)).toBe(false); // (just the one)
    expect(r.stage).toEqual({ k: 'shop', tools: ['boots'], cards: [], backs: [], rub: false });
    moveOn(r);
    expect(r.stage.k).toBe('map');
  });
  test('no bolts, no sale, and nothing changes', () => {
    const r = shop(5), was = JSON.stringify(r);
    expect([buyTool(r, 'boots'), buyCard(r, 'rapid'), drawBack(r, 'jab', 1), rubOut(r, 1)]).toEqual([false, false, false, false]);
    expect(JSON.stringify(r)).toBe(was);
    expect(cardPrice(r, 'rapid')).toBeGreaterThan(5);
  });
  test('fights pay, and THE WRECKER has two tools on it', () => {
    const r = newRun(2);
    r.path = [0, 0, 0, 0];
    r.map[3][0].to = [0]; r.map[4][0] = { ...r.map[4][0], stop: 'miniboss', foes: ['mine'] };
    go(r, 0);
    r.fight!.over = 'won';
    settle(r);
    const st = r.stage as Run['stage'];
    if (st.k !== 'reward') throw new Error(st.k);
    expect(r.bolts).toBe(st.bolts);
    expect(r.bolts).toBeGreaterThan(30);
    expect(st.tools!.length).toBe(2);
    const t = st.tools![0];
    expect(takeTool(r, t)).toBe(true);
    expect(takeTool(r, t)).toBe(false);
    expect(r.tools).toEqual([t]);
  });
  test('a run saved before there were tools carries on', () => {
    const r = newRun(8);
    go(r, 0);
    const old = JSON.parse(JSON.stringify(r)) as Record<string, any>;
    old.version = 1; delete old.tools; delete old.bolts; delete old.fight.tools; delete old.fight.tally; delete old.kit; delete old.looks; delete old.tally; delete old.fight.plays; delete old.fight.perks.rope;
    const now = upToDate(old as Run)!;
    while (!now.fight!.over) botTurn(now.fight!);
    settle(now);
    expect(now.bolts).toBeGreaterThan(0);
    expect(upToDate({ ...r, version: 99 })).toBe(null);
  });
});
test('a save from before there was a book carries on', () => {
  const r = newRun(11);
  go(r, 0);
  const old = JSON.parse(JSON.stringify(r));
  old.version = 2;
  for (const k of ['kit', 'looks', 'tally']) delete old[k];
  for (const k of ['plays', 'most', 'blow', 'lost']) delete old.fight[k];
  delete old.fight.perks.rope;
  const now = upToDate(old)!;
  expect(now.version).toBe(VERSION);
  expect(now.tally.fights).toBe(0);
  play(now.fight!, now.fight!.hand[0].uid, 0);
  expect(Object.values(now.fight!.plays)).toEqual([1]);
  now.fight!.over = 'won';
  settle(now);
  expect(now.stage.k).toBe('reward');
  expect(now.tally.fights).toBe(1);
});

test('starting somewhere else', () => {
  const r = newRun(3, { ...bareKit(), roam: true, layer: 7 });
  expect(r.stage.k).toBe('where');
  if (r.stage.k !== 'where') return;
  expect(r.stage.places.length).toBe(2);
  const [p] = r.stage.places, hp = r.hp;
  expect(travel(r, p)).toBe(true);
  expect([r.place, r.hp, r.before, r.stage.k as string]).toEqual([p, hp, 0, 'map']);
  expect(go(r, 0)).toBe(true);
});
test('a run remembers which card did the most, and how close it was', () => {
  const r = newRun(3);
  r.stage = { k: 'where', places: ['downtown'] };
  travel(r, 'downtown');
  go(r, ways(r)[0]);
  const f = r.fight!, hp = () => f.foes.reduce((n, e) => n + e.hp + e.block, 0), was = hp();
  const c = f.hand.find((h) => h.id === 'shot') ?? f.draw.find((h) => h.id === 'shot')!;
  if (!f.hand.includes(c)) { f.draw = f.draw.filter((x) => x !== c); f.hand.push(c); }
  play(f, c.uid, 0);
  expect(f.did).toEqual({ [c.uid]: was - hp() });
  expect(f.by).toBeUndefined();
  f.you.hp = 1;
  for (let n = 0; n < 30 && !f.over; n++) endTurn(f);
  const left = f.foes.reduce((n, e) => n + e.hp, 0);
  settle(r);
  expect(best(r)).toEqual({ card: r.deck.find((x) => x.uid === c.uid), n: 6 });
  expect(r.tally.left).toEqual([left, f.foes.length]);
  expect(best(newRun(4))).toBeNull();
});
