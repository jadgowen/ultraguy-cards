import { expect, test } from 'vitest';
import { endRun, newCareer } from '../src/game/career';
import { dayOf, kitFor, score, seedOf } from '../src/game/daily';
import { newRun } from '../src/game/run';
import { HERO_IDS } from '../src/game/heroes';
import { bareKit } from '../src/game/kit';
import { TWIST_IDS, type TwistId } from '../src/game/twists';
import { botRun } from './bot';

const DAYS = Array.from({ length: process.env.BALANCE ? 400 : 60 }, (_, i) => dayOf(new Date(2026, 11, 23 + i, 9)));
test('the same day’s the same run', () => {
  expect(DAYS[0]).toBe('2026-12-23');
  expect(newRun(seedOf(DAYS[0]), kitFor(DAYS[0]))).toEqual(newRun(seedOf(DAYS[0]), kitFor(DAYS[0])));
  expect(new Set(DAYS.map((d) => JSON.stringify([kitFor(d).hero, kitFor(d).twists]))).size).toBeGreaterThan(30);
  expect(new Set(DAYS.flatMap((d) => kitFor(d).twists!)).size).toBe(TWIST_IDS.length);
});
test('they can all be played, and scored', () => {
  const c = newCareer(), by: Record<string, number[]> = {};
  let won = 0;
  for (const d of DAYS) {
    const o = botRun(seedOf(d), kitFor(d));
    endRun(c, o.run);
    expect(c.days[d] ?? 0).toBe(o.run.tally.fights ? score(o.run) : 0);
    if (o.won) won++;
    for (const t of kitFor(d).twists!) (by[t] ??= []).push(o.won ? 1 : 0);
  }
  if (process.env.BALANCE) console.log('days won', won / DAYS.length, Object.entries(by).map(([t, w]) => `${t} ${((100 * w.reduce((a, b) => a + b, 0)) / w.length).toFixed(0)}%`).join(', '));
  expect(won).toBeGreaterThan(0);
  expect(c.open).toBe(0);
}, 60000);
test('every odd rule, by itself and in heaps', () => {
  const n = process.env.BALANCE ? 150 : 6, wins = (twists: TwistId[]) => { let w = 0; for (let i = 0; i < n; i++) { const o = botRun(900 + i, { ...kitFor('2026-12-23'), hero: HERO_IDS[i % 4], day: undefined, own: true, twists }); expect(o.run.stage.k).toMatch(/won|lost/); if (o.won) w++; } return `${Math.round((100 * w) / n)}%`; };
  const out = [`none ${wins([])}`, ...TWIST_IDS.map((t) => `${t} ${wins([t])}`)];
  if (process.env.BALANCE) console.log('odd rules:', out.join(', '));
  wins([...TWIST_IDS]);
}, 120000);
test('what they do to you when you set out', () => {
  const out = (...twists: TwistId[]) => newRun(4, { ...bareKit(), twists, own: true });
  expect([out('hands').hp, out('hands').maxHp]).toEqual([47, 47]);
  expect(out('tall', 'tools').tools.length).toBe(5);
  expect(out('flicker').deck.filter((c) => c.id === 'glitch').length).toBe(3);
  expect(out('seen').deck.filter((c) => c.back === 'trace').length).toBe(9);
});
test('a win by your own rules opens nothing', () => {
  const c = newCareer(), o = Array.from({ length: 60 }, (_, i) => botRun(i, { ...kitFor('2026-12-23'), day: undefined, own: true, twists: ['strong', 'backs', 'tools'] })).find((x) => x.won)!;
  const got = endRun(c, o.run);
  expect([c.wins, c.open, c.deepest, got.opened, got.notes.includes('own'), c.log[0].own]).toEqual([1, 0, -1, null, true, true]);
});
