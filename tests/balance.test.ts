import { expect, test } from 'vitest';
import { nodeAt } from '../src/game/run';
import { TOOL_IDS } from '../src/game/tools';
import { botRun } from './bot';

// How hard it is, for a careful beginner. `npm run balance` prints where they got to, over many more runs.
const full = !!process.env.BALANCE, RUNS = full ? 3000 : 200;
test('a careful beginner wins some, and loses most', () => {
  const all = Array.from({ length: RUNS }, (_, i) => botRun(i * 7919 + 1));
  const won = all.filter((o) => o.won).length / RUNS;
  if (full) {
    console.log(`won ${(won * 100).toFixed(1)}%`);
    for (let row = 0; row < 9; row++) {
      const lost = all.filter((o) => !o.won && o.row === row);
      console.log(`lost at stop ${row + 1}: ${lost.length}`, JSON.stringify(lost.reduce<Record<string, number>>((m, o) => { const k = nodeAt(o.run)!.foes.join('+'); m[k] = (m[k] ?? 0) + 1; return m; }, {})));
    }
    const by: Record<string, { n: number; cost: number; turns: number }> = {};
    for (const o of all) {
      let hp = 70, k = 0;
      o.run.path.forEach((lane, row) => {
        const n = o.run.map[row][lane];
        if (n.stop === 'rest' || n.stop === 'shop') { hp = NaN; return; }
        const m = (by[n.foes.join('+')] ??= { n: 0, cost: 0, turns: 0 }), left = o.left[k];
        if (!Number.isNaN(hp)) { m.n++; m.cost += hp - left; m.turns += o.turns[k]; }
        hp = left; k++;
      });
    }
    for (const [k, m] of Object.entries(by)) console.log(k.padEnd(24), `costs ${(m.cost / m.n).toFixed(1)} life, ${(m.turns / m.n).toFixed(1)} turns (${m.n})`);
    for (const t of TOOL_IDS) { const had = all.filter((o) => o.row === 8 && o.run.tools.includes(t)); console.log(t.padEnd(10), `beat VERTEX ${((100 * had.filter((o) => o.won).length) / had.length).toFixed(0)}% (${had.length})`); }
    const none = all.filter((o) => o.row === 8 && !o.run.tools.length); console.log('no tool   ', `beat VERTEX ${((100 * none.filter((o) => o.won).length) / none.length).toFixed(0)}% (${none.length})`);
    const shop = all.filter((o) => o.row >= 5);
    console.log(`tools by the end: ${(shop.reduce((n, o) => n + o.run.tools.length, 0) / shop.length).toFixed(2)}`);
    console.log('boss turns', (all.filter((o) => o.row === 8).reduce((a, o) => a + o.turns.at(-1)!, 0) / all.filter((o) => o.row === 8).length).toFixed(1));
  }
  expect(won).toBeGreaterThan(0.2);
  expect(won).toBeLessThan(0.65);
});
