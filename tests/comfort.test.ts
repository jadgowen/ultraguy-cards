import { expect, test } from 'vitest';
import { pack, unpack } from '../src/game/carry';
import { endRun, newCareer } from '../src/game/career';
import { type Fight, endTurn } from '../src/game/fight';
import { FOLK_IDS, bareKit } from '../src/game/kit';
import { newRun } from '../src/game/run';
import { coming } from '../src/game/words';
import { botRun, botTurn, playOn } from './bot';

test('the red number’s right', () => {
  let n = 0;
  // (Every turn of a couple of dozen runs, looked at just before it's ended)
  (globalThis as { LOOK?: (f: Fight) => void }).LOOK = (f) => {
    if (f.perks.turret || f.foes.some((e) => e.hp > 0 && e.id === 'cull')) return;
    const g = JSON.parse(JSON.stringify(f)) as Fight, says = coming(g), had = g.you.hp;
    g.wind = 0;
    endTurn(g);
    expect(had - g.you.hp).toBe(Math.min(had, says));
    n++;
  };
  for (let i = 0; i < 24; i++) botRun(i * 101 + 3, { ...bareKit(), roam: true, desk: true, folk: [...FOLK_IDS], hero: i % 2 ? 'ultraguy' : 'pip' });
  delete (globalThis as { LOOK?: unknown }).LOOK;
  expect(n).toBeGreaterThan(400);
  expect(botTurn).toBeDefined();
});
test('a game can be moved, and comes out the same', () => {
  const c = newCareer(), o = botRun(77);
  endRun(c, o.run);
  const r = newRun(9), all = JSON.parse(JSON.stringify({ career: c, run: r, kept: { music: true } }));
  expect(unpack(pack(all))).toEqual(all);
  expect(unpack(`  ${pack(all).replace(/(.{60})/g, '$1\n')} `)).toEqual(all);
  playOn(unpack(pack(all))!.run as never, 9);
  const flip = { have: { drone: 2 }, begun: true };
  expect(unpack(pack({ ...all, flip }))!.flip).toEqual(flip);
});
test('but nothing else can', () => {
  const c = newCareer() as unknown as Record<string, unknown>;
  for (const bad of ['', 'hello', 'DOUBLESIDED1:', 'DOUBLESIDED1:e30=', pack({ career: c, run: null, kept: null }).slice(0, -20), pack({ career: { ...c, ink: '<b>' }, run: null, kept: null }), pack({ career: { ...c, hero: '<img src=x>' }, run: null, kept: null })]) expect(unpack(bad)).toBe(null);
  expect(unpack(pack({ career: c, run: null, kept: null }))).not.toBe(null);
});
test('the last dozen runs are kept', () => {
  const c = newCareer();
  for (let i = 0; i < 15; i++) endRun(c, botRun(i).run);
  expect(c.log.length).toBe(12);
  expect(c.log.every((p) => p.end === 'won' || p.foe)).toBe(true);
});
