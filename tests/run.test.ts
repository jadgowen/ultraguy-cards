import { describe, expect, test } from 'vitest';
import { drawBack, eat, go, moveOn, newRun, nodeAt, rubOut, settle, takeCard, ways } from '../src/game/run';
import { play, endTurn } from '../src/game/fight';
import { botRun, botTurn } from './bot';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 31 + 7);
describe('the map', () => {
  test('always ends at DOT\'S and then VERTEX, and every stop can be got to', () => {
    for (const s of SEEDS) {
      const { map } = newRun(s);
      expect(map.length).toBe(8);
      expect(map[6].every((n) => n.stop === 'rest')).toBe(true);
      expect(map[7].map((n) => n.stop)).toEqual(['boss']);
      for (let row = 1; row < 8; row++) map[row].forEach((_, i) => expect(map[row - 1].some((n) => n.to.includes(i))).toBe(true));
      for (const n of map.slice(0, 7).flat()) for (const t of n.to) expect(map[7][t] ?? map[1][t]).toBeDefined();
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
