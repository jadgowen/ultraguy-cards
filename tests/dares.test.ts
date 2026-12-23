import { expect, test } from 'vitest';
import { DARES, DARE_IDS } from '../src/game/dares';
import { startFight, endTurn, play, choose } from '../src/game/fight';
import { facing } from '../src/game/cards';
import { go, newRun, settle, ways } from '../src/game/run';
import { FOLK_IDS, bareKit } from '../src/game/kit';
import { botRun } from './bot';

const deck = () => newRun(1).deck;
test('failed, done or neither, and it can’t be done after it’s failed', () => {
  const f = startFight(deck(), 70, 70, ['heavy'], { seed: 3 });
  for (const d of DARE_IDS) expect(DARES[d].how(f, false)).toBe('open');
  f.blanks = 1; f.lost = 2; f.turn = 5; f.most = 6; f.many = 5; f.blow = 20;
  expect(DARE_IDS.map((d) => DARES[d].how(f, true))).toEqual(['failed', 'failed', 'failed', 'done', 'done', 'done']);
});
test('BLANKS and cards played are counted', () => {
  const f = startFight(deck(), 70, 70, ['heavy'], { seed: 3 });
  const c = f.hand.find((h) => facing(h).cost === 1)!;
  c.over = true; // (nothing on it)
  play(f, c.uid, 0);
  while (f.choosing) choose(f, f.hand[0].uid);
  expect([f.blanks, f.many]).toEqual([1, 1]);
  endTurn(f);
  expect(f.many).toBe(1);
});
test('it pays if you do it and win, and not otherwise', () => {
  for (const lost of [0, 3]) {
    const r = newRun(5);
    go(r, ways(r)[0]);
    const f = r.fight!;
    f.dare = 'clean'; f.lost = lost; f.over = 'won';
    const had = r.bolts;
    settle(r);
    if (r.stage.k !== 'reward') throw new Error();
    expect([r.stage.dared, r.tally.dares, r.bolts - had - r.stage.bolts]).toEqual(lost ? [undefined, undefined, 0] : [25, 1, 25]);
  }
});
test('all of them come up, and all of them can be done', () => {
  const seen: Record<string, [number, number]> = {};
  for (const board of [bareKit(), { ...bareKit(), folk: [...FOLK_IDS], roam: true as const }]) for (let i = 0; i < 40; i++) botRun(i * 77 + 5, board, (f) => { if (!f.dare) return; const s = (seen[f.dare] ??= [0, 0]); s[0]++; if (f.over === 'won' && DARES[f.dare].how(f, true) === 'done') s[1]++; });
  if (process.env.SAY) console.log(Object.entries(seen).map(([d, [n, k]]) => `DARE ${d}: ${k} of ${n}`).join('\n'));
  for (const d of DARE_IDS) expect(seen[d]?.[1] ?? 0, d).toBeGreaterThan(0);
});
