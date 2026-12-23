import { describe, expect, test } from 'vitest';
import { type CardId } from '../src/game/cards';
import { endRun, kitOf, newCareer } from '../src/game/career';
import { ENEMIES } from '../src/game/enemies';
import { endTurn, moveOf, play, startFight } from '../src/game/fight';
import { BOARD, BOARD_IDS, FOLK_IDS, type Kit, bareKit } from '../src/game/kit';
import { PAGES } from '../src/game/pages';
import { type Run, go, goHome, moveOn, newRun, seenOff, settle, travel } from '../src/game/run';
import { botRun } from './bot';

const full = !!process.env.BALANCE;
const fight = (...ids: CardId[]) => startFight(ids.map((id, i) => ({ uid: i + 1, id, back: null })), 200, 200, ['page'], { seed: 1 });
const sat = (r: Run) => { r.path = [0]; r.map = [[{ stop: 'boss', lane: 1, to: [], foes: ['cull'] }]]; r.place = 'behind'; r.stage = { k: 'fight' }; r.fight = startFight(r.deck, r.hp, r.maxHp, ['cull'], r.dice); r.fight.foes[0].hp = 0; r.fight.over = 'won'; settle(r); };

describe('THE LAST PAGE', () => {
  test('does what you did last', () => {
    const f = fight('guard', 'shot', 'charge', 'overdrive', 'turn'), e = f.foes[0], seen: string[] = [e.move];
    f.energy = 20;
    for (const [uid, at] of [[1], [2, 0], [3, 0], [4]] as [number, number?][]) { play(f, uid, at); seen.push(e.move); }
    expect(seen).toEqual(['wait1', 'shade1', 'pencil1', 'ink1', 'under1']);
    expect(e.drawn).toBe('overdrive');
  });
  test('can’t think of anything, given a BLANK', () => {
    const f = fight('guard');
    f.hand[0].over = true;
    play(f, 1);
    expect(moveOf(f.foes[0]).acts.some((a) => a.k === 'hit')).toBe(false);
    const { hp } = f.you;
    endTurn(f);
    expect(f.you.hp).toBe(hp);
    expect(f.foes[0].open).toBe(1);
    expect(f.foes[0].move).toBe('wait1');
  });
  test('gets bored of BLANKS', () => {
    const f = fight('guard');
    for (let n = 0; n < 60 && !f.over; n++) { const c = f.hand[0]; if (c) { c.over = true; play(f, c.uid); } endTurn(f); }
    expect(f.over).toBe('lost');
  });
  test('has something to say to everything', () => {
    const d = ENEMIES.page;
    for (const hurt of [1, 0.5, 0.1]) for (const kind of ['attack', 'skill', 'power', 'blank']) for (const cost of [0, 1, 2, 3, 4]) expect(d.moves[d.traces!({ kind, cost }, hurt, cost > 2)]).toBeDefined();
  });
});
describe('the notebook', () => {
  test('a page for every lieutenant, and then there’s a door', () => {
    const c = newCareer();
    let n = 0;
    while (c.pages < PAGES.length && n++ < 40) {
      expect(kitOf(c).desk).toBeUndefined();
      const r = newRun(n, kitOf(c));
      r.tally.bosses = [{ boss: 'vertex', hp: 1, deck: 1, tools: 0, drawn: 0, bought: 0 }];
      r.stage = { k: 'lost' };
      expect(endRun(c, r).pages).toEqual([n - 1, 1]);
    }
    expect(n).toBe(PAGES.length);
    expect(kitOf(c).desk).toBe(true);
  });
  test('without them, CULL’s the end of it', () => {
    const r = newRun(5);
    sat(r);
    expect(r.stage.k).toBe('won');
  });
  test('with them, you can go through, or go home', () => {
    for (const way of ['home', 'desk'] as const) {
      const r = newRun(5, { ...bareKit(), desk: true });
      sat(r);
      expect(r.stage.k).toBe('reward');
      moveOn(r);
      expect(r.stage).toEqual({ k: 'where', places: ['desk'] });
      if (way === 'home') { expect(goHome(r)).toBe(true); expect(r.stage.k).toBe('won'); } else { expect(travel(r, 'desk')).toBe(true); expect(go(r, 0)).toBe(true); expect(r.stage.k).toBe('shop'); }
    }
  });
  test('losing to the page is still a win', () => {
    const c = newCareer(), r = newRun(5, { ...bareKit(), desk: true });
    r.tally.fights = 1;
    sat(r); moveOn(r); travel(r, 'desk');
    r.stage = { k: 'lost' };
    expect(seenOff(r)).toBe(true);
    endRun(c, r);
    expect([c.wins, c.open, c.desk, c.notes.includes('cull'), c.notes.includes('desk')]).toEqual([1, 1, -1, true, false]);
  });
  test('and it can be finished', () => {
    const kit = (part: number, layer = 0): Kit => ({ ...bareKit(), roam: true, desk: true, layer, folk: [...FOLK_IDS], board: Object.fromEntries(BOARD_IDS.map((b) => [b, Math.round(BOARD[b].costs.length * part)])) as Kit['board'] });
    let done = 0;
    for (const [part, layer] of full ? [[0.5, 0], [1, 0], [1, 5]] : [[1, 0]]) for (const hero of full ? (['ultraguy', 'rivet', 'pip', 'cull'] as const) : (['ultraguy'] as const)) {
      const all = Array.from({ length: full ? 200 : 12 }, (_, i) => botRun(i * 7919 + 1, { ...kit(part, layer), hero })), there = all.filter((o) => o.run.place === 'desk'), last = there.map((o) => o.fights.at(-1)!).filter((b) => b.foes === 'page');
      done += all.filter((o) => o.won).length;
      if (full) console.log(`desk: ${hero}, ${part * 100}% bought, layer ${layer}: got there ${there.length} of ${all.length}, won ${last.filter((b) => b.won).length}, ${(last.reduce((n, b) => n + b.turns, 0) / last.length).toFixed(1)} turns, costs ${(last.reduce((n, b) => n + b.cost, 0) / last.length).toFixed(0)}`);
    }
    expect(done).toBeGreaterThan(0);
  }, 120000);
});
