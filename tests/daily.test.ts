import { expect, test } from 'vitest';
import { endRun, newCareer } from '../src/game/career';
import { dayOf, kitFor, score, seedOf } from '../src/game/daily';
import { newRun } from '../src/game/run';
import { TWIST_IDS } from '../src/game/twists';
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
