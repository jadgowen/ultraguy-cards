import { describe, expect, test } from 'vitest';
import { CARDS, type Card, type CardId } from '../src/game/cards';
import { type Fight, choose, endTurn, play, startFight } from '../src/game/fight';
import { HEROES, HERO_IDS, type HeroId } from '../src/game/heroes';
import { bareKit } from '../src/game/kit';
import { cardPool, newRun, offerBacks, offerCards } from '../src/game/run';
import { describe as print } from '../src/game/words';
import type { ToolId } from '../src/game/tools';

const fight = (hero: HeroId, ...ids: CardId[]): Fight => {
  const f = startFight(ids.map((id, i): Card => ({ uid: i + 1, id, back: null })), 60, 60, ['heavy'], { seed: 3 }, [], undefined, hero);
  f.foes[0].hp = f.foes[0].maxHp = 500;
  return f;
};
const go = (f: Fight, id: CardId) => { const c = f.hand.find((h) => h.id === id && !h.over)!; f.energy = 9; expect(play(f, c.uid, 0)).toBe(true); };

describe('RIVET', () => {
  test('TURRETS shoot when your turn ends', () => {
    const f = fight('rivet', 'turret', 'oilcan', 'spanner', 'spanner', 'spanner');
    go(f, 'turret');
    expect(f.perks.turret).toBe(2);
    endTurn(f);
    expect(f.foes[0].hp).toBe(496);
  });
  test('or when they’re told to, harder with oil in', () => {
    const f = fight('rivet', 'volley', 'oilcan', 'crossfire', 'spanner', 'spanner');
    go(f, 'oilcan'); go(f, 'volley');
    expect(f.foes[0].hp).toBe(497);
    go(f, 'crossfire');
    expect(f.foes[0].hp).toBe(490);
  });
  test('a TURRET can win it', () => {
    const f = fight('rivet', 'spanner');
    f.foes[0].hp = 2; f.foes[0].block = 0;
    endTurn(f);
    expect([f.over, f.you.hp]).toEqual(['won', 60]);
  });
});
describe('PIP', () => {
  test('SPARK goes on every hit of the next attack, and then it’s gone', () => {
    const f = fight('pip', 'buzz', 'bzzt', 'zap', 'guard', 'guard', 'guard', 'guard');
    expect(f.hand.length).toBe(6);
    f.hand = [...f.hand, ...f.draw.splice(0)];
    go(f, 'buzz'); go(f, 'guard');
    expect(f.spark).toBe(3);
    expect(print(CARDS.bzzt.front, { fight: f })).toContain('{+5}');
    go(f, 'bzzt');
    expect([f.foes[0].hp, f.spark]).toEqual([485, 0]);
  });
  test('a miss doesn’t use it up', () => {
    const f = fight('pip', 'buzz', 'zap', 'zap', 'bzzt');
    f.foes[0].mist = 1;
    go(f, 'buzz'); go(f, 'zap');
    expect([f.foes[0].hp, f.foes[0].mist, f.spark]).toEqual([500, 0, 3]);
    go(f, 'zap');
    expect([f.foes[0].hp, f.spark]).toEqual([492, 0]);
  });
  test('or half of it is, humming', () => {
    const f = fight('pip', 'hum', 'zap', 'cling', 'guard');
    go(f, 'hum'); go(f, 'zap');
    expect([f.foes[0].hp, f.spark]).toEqual([491, 2]);
    go(f, 'cling'); // (turns over, itself)
    expect(f.spark).toBe(3);
  });
});
test('nobody’s offered anybody else’s, or themselves', () => {
  for (const hero of HERO_IDS) {
    const r = newRun(4, { ...bareKit(), hero });
    expect([r.hp, r.deck.length]).toEqual([HEROES[hero].life, 10]);
    for (const c of cardPool(r)) expect(CARDS[c].hero ?? hero).toBe(hero);
    expect((cardPool(r) as string[]).includes(hero)).toBe(false);
    for (let i = 0; i < 40; i++) { expect(offerCards(r, i % 2 ? 'fight' : 'miniboss').length).toBe(3); expect(offerBacks(r, i % 2 ? 'fight' : 'miniboss').length).toBe(3); }
  }
});

describe('CULL', () => {
  const held = (f: Fight, id: CardId) => f.hand.find((h) => h.id === id && !h.over)!.uid;
  test('DELETES a card you choose, and it’s gone', () => {
    const f = fight('cull', 'crop', 'closeup', 'snap', 'guard', 'guard');
    go(f, 'crop');
    expect([f.choosing, f.cutting]).toEqual([1, true]);
    choose(f, held(f, 'snap'));
    expect([f.choosing, f.cutting, f.hand.length, f.erased.length, f.foes[0].hp]).toEqual([0, undefined, 3, 1, 491]);
    go(f, 'closeup');
    expect(f.foes[0].hp).toBe(491 - 8);
  });
  test('some have something to say about it', () => {
    const f = fight('cull', 'waste', 'redlight', 'strikeset', 'offcut', 'blooper');
    go(f, 'waste'); go(f, 'redlight'); go(f, 'strikeset');
    const had = f.energy;
    choose(f, held(f, 'offcut')); choose(f, held(f, 'blooper'));
    expect([f.foes[0].hp, f.energy, f.you.block]).toEqual([500 - 4 - 7 - 4, had + 2, 15 + 3 + 3]);
  });
  test('THAT’S A WRAP: everything goes, and it all counts', () => {
    const f = fight('cull', 'wrap', 'guard', 'guard', 'guard', 'guard');
    go(f, 'wrap');
    expect([f.hand.length, f.erased.length, f.foes[0].hp]).toEqual([0, 4, 500 - 16]);
    expect(endTurn(f)).toBe(true);
  });
  test('a card that wins it on the way out', () => {
    const f = fight('cull', 'trim', 'offcut', 'guard');
    f.foes[0].hp = 3;
    go(f, 'trim'); choose(f, held(f, 'offcut'));
    expect([f.over, f.choosing]).toEqual(['won', 0]);
  });
});

describe('ULTRAGUY, all in', () => {
  test('FULL CHARGE takes whatever’s left, and says so beforehand', () => {
    const f = fight('ultraguy', 'fullcharge', 'guard');
    expect(print(CARDS.fullcharge.front, { fight: f, uid: f.hand.find((c) => c.id === 'fullcharge')!.uid })).toContain(String(8 + 8 * (f.energy - 1)));
    const left = f.energy - 1;
    play(f, f.hand.find((c) => c.id === 'fullcharge')!.uid, 0); // (`go` would fill the energy up)
    expect([500 - f.foes[0].hp, f.energy]).toEqual([8 + 8 * left, 0]);
  });
  test('BRACE, with nothing left, is still something', () => {
    const f = fight('ultraguy', 'brace', 'guard');
    f.energy = 0;
    expect(play(f, f.hand.find((c) => c.id === 'brace')!.uid)).toBe(true);
    expect(f.you.block).toBe(4);
  });
});
describe('six more tools', () => {
  const with_ = (tool: ToolId, ...ids: CardId[]) => { const f = fight('ultraguy', ...ids); f.tools.push(tool); return f; };
  test('AN INDEX CARD keeps the first', () => {
    const f = with_('index', 'guard', 'shot', 'charge'), first = f.hand[0].uid;
    endTurn(f);
    expect(f.hand[0].uid).toBe(first);
    expect(new Set(f.hand.map((c) => c.uid)).size).toBe(f.hand.length);
  });
  test('A DEEP BREATH, once', () => {
    const f = with_('puff', 'guard');
    f.you.hp = f.you.maxHp = 400; f.foes[0].power = 5;
    for (let n = 0; n < 6; n++) endTurn(f);
    expect(f.lost).toBeGreaterThan(0);
    expect(f.events.filter((e) => e.t === 'tool' && e.id === 'puff').length).toBe(1);
  });
  test('CURSOR’S ARROW, on the fifth', () => {
    const f = with_('arrow', 'brace', 'brace', 'brace', 'brace', 'brace');
    for (let n = 0; n < 4; n++) go(f, 'brace');
    expect(f.foes[0].hp).toBe(500);
    go(f, 'brace');
    expect(f.foes[0].hp).toBe(490);
  });
});
