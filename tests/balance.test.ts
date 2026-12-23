import { expect, test } from 'vitest';
import { BOARD, BOARD_IDS, FOLK_IDS, type Kit, bareKit } from '../src/game/kit';
import { ACTS } from '../src/game/places';
import { TOOL_IDS } from '../src/game/tools';
import { type Outcome, botRun } from './bot';

// How hard it is, for a careful beginner. `npm run balance` prints where they got to, over many more runs: with nothing
// bought, half of everything, and all of it.
const full = !!process.env.BALANCE;
const kit = (part: number): Kit => ({ ...bareKit(), board: Object.fromEntries(BOARD_IDS.map((b) => [b, Math.round(BOARD[b].costs.length * part)])) as Kit['board'], folk: FOLK_IDS.slice(0, Math.round(FOLK_IDS.length * part)), ...(part && { roam: true as const }) });
const pc = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(0)}%`;
const mean = (l: number[]) => (l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)).toFixed(1);
/** How many got past act `a`. */
const past = (all: Outcome[], a: number) => all.filter((o) => o.run.tally.bosses.length > a).length;
const runs = (n: number, k: Kit) => Array.from({ length: n }, (_, i) => botRun(i * 7919 + 1, k));
function report(name: string, all: Outcome[]): void {
  console.log(`== ${name}: ${all.length} runs. Past each act: ${Array.from({ length: ACTS }, (_, a) => pc(past(all, a), all.length)).join(', ')}`);
  const bouts = all.flatMap((o) => o.fights), key = (b: Outcome['fights'][number]) => `${b.act + 1} ${b.stop.padEnd(8)} ${b.foes}`;
  for (const k of [...new Set(bouts.map(key))].sort()) {
    const these = bouts.filter((b) => key(b) === k);
    console.log(k.padEnd(38), `costs ${mean(these.map((b) => b.cost)).padStart(5)}, ${mean(these.map((b) => b.turns)).padStart(4)} turns, lost ${pc(these.filter((b) => !b.won).length, these.length).padStart(3)} of ${these.length}`);
  }
}
test('a careful beginner gets past VERTEX sometimes', () => {
  const all = runs(full ? 1500 : 150, kit(0));
  if (full) report('nothing bought', all);
  expect(past(all, 0) / all.length).toBeGreaterThan(0.2);
  expect(past(all, 0) / all.length).toBeLessThan(0.85);
}, 120000);
test.runIf(full)('and with more behind them', () => {
  report('nothing bought, starting anywhere', runs(900, { ...kit(0), roam: true }));
  report('half bought', runs(500, kit(0.5)));
  for (const hero of ['rivet', 'pip', 'cull'] as const) for (const part of [0, 0.5, 1]) { const all = runs(300, { ...kit(part), hero }); console.log(`${hero} with ${part * 100}% bought: past each act ${[0, 1, 2].map((a) => pc(past(all, a), all.length)).join(', ')}`); }
  const most = runs(500, kit(1));
  report('all bought', most);
  for (const hero of ['ultraguy', 'rivet', 'pip', 'cull'] as const) for (const part of [0, 1]) { const all = runs(300, { ...kit(part), hero, second: true }); console.log(`${hero}, second deck, with ${part * 100}% bought: past each act ${[0, 1, 2].map((a) => pc(past(all, a), all.length)).join(', ')}`); }
  for (const t of TOOL_IDS) { const had = most.filter((o) => o.run.tools.includes(t)); console.log(t.padEnd(10), `finished ${pc(had.filter((o) => o.won).length, had.length)} (${had.length})`); }
  const won = most.filter((o) => o.won).map((o) => o.run);
  console.log('at the end: deck', mean(won.map((r) => r.deck.length)), 'tools', mean(won.map((r) => r.tools.length)));
}, 120000);
