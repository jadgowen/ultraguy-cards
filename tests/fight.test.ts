import { describe, expect, test } from 'vitest';
import { type BackId, type Card, type CardId, CARDS, BACKS, facing } from '../src/game/cards';
import type { ToolId } from '../src/game/tools';
import { ENEMIES, type EnemyId } from '../src/game/enemies';
import { type Fight, alive, canPlay, choose, endTurn, play, startFight } from '../src/game/fight';
import { describe as print } from '../src/game/words';

/** A fight with exactly this in hand (five or fewer cards: they're all drawn). */
function fight(ids: (CardId | [CardId, BackId])[], foes: EnemyId[] = ['jack'], hp = 70, tools: ToolId[] = []): Fight {
  const deck: Card[] = ids.map((x, i) => (typeof x === 'string' ? { uid: i + 1, id: x, back: null } : { uid: i + 1, id: x[0], back: x[1] }));
  return startFight(deck, hp, 70, foes, { seed: 5 }, tools);
}
const held = (f: Fight, uid: number) => [...f.hand, ...f.draw, ...f.discard, ...f.erased].find((c) => c.uid === uid)!;

describe('two sides', () => {
  test('playing a card turns it over, and its back is blank', () => {
    const f = fight(['shot']), hp = f.foes[0].hp;
    expect(play(f, 1, 0)).toBe(true);
    expect(f.foes[0].hp).toBe(hp - 6);
    expect(held(f, 1).over).toBe(true);
    endTurn(f);
    expect(facing(f.hand[0]).name).toBe('BLANK');
    expect(play(f, 1)).toBe(true); // (no aiming)
    expect(f.you.block).toBe(2);
    expect(held(f, 1).over).toBe(false);
  });
  test('a card not played stays the way it was', () => {
    const f = fight(['shot']);
    endTurn(f);
    expect(f.hand[0].over).toBe(false);
  });
  test('a back you have drawn does what it says; a tracing is the front again', () => {
    const f = fight([['shot', 'plate'], ['guard', 'trace']]);
    play(f, 1, 0); play(f, 2);
    endTurn(f);
    expect(facing(held(f, 1))).toBe(BACKS.plate.side);
    expect(facing(held(f, 2))).toBe(CARDS.guard.front);
  });
  test('TURN IT OVER waits for you to choose, and nothing else goes on till you do', () => {
    const f = fight(['turn', 'shot']);
    play(f, 1);
    expect(f.choosing).toBe(1);
    expect(canPlay(f, 2)).toBe(false);
    expect(endTurn(f)).toBe(false);
    expect(choose(f, 2)).toBe(true);
    expect(held(f, 2).over).toBe(true);
    expect(f.choosing).toBe(0);
  });
  test('with nothing left to turn over, it does not wait', () => {
    const f = fight(['turn']);
    play(f, 1);
    expect(f.choosing).toBe(0);
  });
  test('BACKHAND counts backs in hand; COMBO counts what has been turned over', () => {
    const f = fight(['backhand', 'shot', 'guard', 'combo']), hp = f.foes[0].hp;
    held(f, 2).over = true; held(f, 3).over = true;
    play(f, 1, 0);
    expect(f.foes[0].hp).toBe(hp - 11);
    play(f, 4, 0); // one turned over so far: BACKHAND
    expect(f.foes[0].hp).toBe(hp - 20);
  });
  test('VERTEX BOOTS and ROUGH SKETCH', () => {
    const f = fight(['spring', 'sketch', 'shot']), hp = f.foes[0].hp;
    held(f, 3).over = true;
    play(f, 1);
    expect(f.you.block).toBe(1); // (itself)
    play(f, 2);
    play(f, 3);
    expect(f.foes[0].hp).toBe(hp - 4);
    expect(f.you.block).toBe(1 + 1 + 2 + 1);
  });
});

describe('the rest of it', () => {
  test('energy runs out', () => {
    const f = fight(['shot', 'shot', 'shot', 'shot'], ['wrecker']);
    for (const u of [1, 2, 3]) expect(play(f, u, 0)).toBe(true);
    expect(play(f, 4, 0)).toBe(false);
  });
  test('an aimed card needs somebody to aim at', () => {
    const f = fight(['shot']);
    expect(play(f, 1)).toBe(false);
    expect(play(f, 1, 3)).toBe(false);
    expect(f.hand.length).toBe(1);
  });
  test('OPEN takes half as much again, and wears off', () => {
    const f = fight(['stomp', 'shot'], ['wrecker']), hp = f.foes[0].hp;
    play(f, 1, 0); play(f, 2, 0);
    expect(f.foes[0].hp).toBe(hp - 7 - 9);
    endTurn(f);
    expect(f.foes[0].open).toBe(0);
  });
  test('THE WRECKER gets stuck for two of your turns', () => {
    const f = fight(['cover', 'cover', 'cover'], ['wrecker']);
    endTurn(f); endTurn(f); endTurn(f);
    expect(f.foes[0].open).toBe(2);
    endTurn(f);
    expect(f.foes[0].open).toBe(1);
  });
  test('SHIELD soaks it up, and is gone next turn', () => {
    const f = fight(['guard'], ['wrecker']);
    play(f, 1);
    endTurn(f);
    expect(f.you.hp).toBe(70 - 6);
    expect(f.you.block).toBe(0);
  });
  test('a MINE goes off by itself, and that wins it', () => {
    const f = fight(['guard'], ['mine']);
    endTurn(f); endTurn(f); endTurn(f);
    expect(f.you.hp).toBe(70 - 18);
    expect(f.over).toBe('won');
  });
  test('a MINE that gets you, gets you', () => {
    const f = fight(['guard'], ['mine'], 10);
    endTurn(f); endTurn(f); endTurn(f);
    expect(f.over).toBe('lost');
  });
  test('the COLLECTOR turns over your next hand, which is not you doing it', () => {
    const f = fight(['shot', 'shot', 'shot'], ['collector']);
    endTurn(f);
    expect(f.hand.filter((c) => c.over).length).toBe(2);
    expect(f.flips).toBe(0);
  });
  test('VERTEX flares once at half, and then keeps going round', () => {
    const f = fight(['guard'], ['vertex']);
    f.you.hp = f.you.maxHp = 9999;
    endTurn(f);
    f.foes[0].hp = 60;
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) { endTurn(f); seen.push(f.foes[0].move); }
    expect(seen).toEqual(['flare', 'pinball', 'slam', 'spring', 'pinball', 'slam', 'spring']);
  });
  test('erased cards stay out', () => {
    const f = fight(['dot', 'guard'], ['jack'], 50);
    play(f, 1);
    expect(f.you.hp).toBe(56);
    endTurn(f);
    expect(f.hand.map((c) => c.uid)).toEqual([2]);
  });
});

test('what is printed is what it does', () => {
  expect(print(CARDS.stomp.front)).toBe('Deal 7 damage. Leaves it OPEN for 1.');
  const f = fight(['stomp', 'shot'], ['wrecker']);
  play(f, 1, 0);
  expect(print(CARDS.shot.front, { fight: f, uid: 2, at: 0 })).toBe('Deal {+9} damage.');
  for (const c of Object.values(CARDS)) expect(print(c.front)).not.toMatch(/undefined|NaN/);
});

describe('tools', () => {
  const W: EnemyId[] = ['wrecker'];
  test('VERTEX BOOTS: the first card each turn comes back, other side up', () => {
    const f = fight(['shot', 'guard'], W, 70, ['boots']);
    play(f, 1, 0);
    expect(f.hand.map((c) => [c.uid, c.over]).sort()).toEqual([[1, true], [2, false]]);
    play(f, 1);
    expect(f.hand.map((c) => c.uid)).toEqual([2]);
    expect(held(f, 1).over).toBe(false);
  });
  test('VERTEX BOOTS leave what is erased, erased', () => {
    const f = fight(['dot'], W, 50, ['boots']);
    play(f, 1);
    expect(f.erased.length).toBe(1);
    expect(f.hand.length).toBe(0);
  });
  test('EDGE BLADE: every third attack', () => {
    const f = fight(['papercut', 'papercut', 'papercut'], ['wrecker', 'wrecker'], 70, ['blade']);
    for (const u of [1, 2, 3]) play(f, u, 0);
    expect(f.foes.map((e) => e.hp)).toEqual([78 - 12 - 6, 78 - 6]);
  });
  test('AEGIS SHELL comes back once you have gone a turn without a scratch', () => {
    const f = fight(['guard'], W, 70, ['aegis']);
    expect(f.you.block).toBe(3);
    endTurn(f); // SWING gets through
    expect(f.you.block).toBe(0);
    endTurn(f); // WAY BACK does not
    expect(f.you.block).toBe(3);
  });
  test('THE OTHER HALF: an energy and a card for each one down', () => {
    const f = fight(['shot', 'shot', 'shot', 'shot', 'shot', 'shot', 'shot'], ['drone', 'drone'], 70, ['half']);
    f.foes[0].hp = 1;
    f.foes[0].block = 0;
    const had = f.hand.length, e = f.energy;
    play(f, f.hand[0].uid, 0);
    expect([f.hand.length, f.energy]).toEqual([had, e]); // (one played, one drawn; one spent, one back)
  });
  test('CLIP DASH: the first that would hurt, and only that', () => {
    const f = fight(['guard'], W, 70, ['clip']);
    endTurn(f);
    expect(f.you.hp).toBe(70);
    endTurn(f); endTurn(f);
    expect(f.you.hp).toBe(70 - 21);
  });
  test('SCALE\'S HANDLES, and what is printed agrees', () => {
    const f = fight(['blade', 'shot'], W, 70, ['handles']);
    expect(print(CARDS.blade.front, { fight: f, at: 0 })).toBe('Deal {+22} damage.');
    expect(print(CARDS.shot.front, { fight: f, at: 0 })).toBe('Deal 6 damage.');
    play(f, 1, 0);
    expect(f.foes[0].hp).toBe(78 - 22);
  });
  test('SPLINE\'S RAIL keeps energy; GRAVITY BOOTS find some', () => {
    const f = fight(['shot'], W, 70, ['rail']);
    endTurn(f);
    expect(f.energy).toBe(6);
    const g = fight(['shot'], W, 70, ['gravity']);
    expect(g.energy).toBe(3);
    endTurn(g);
    expect(g.energy).toBe(4);
  });
  test('VIEWPORT GUN: the fourth card turned over', () => {
    const f = fight(['page', 'guard', 'guard', 'guard', 'guard', 'shot', 'shot', 'shot', 'shot'], W, 70, ['viewport']);
    f.hand.push(...f.draw.splice(0)); f.draw = f.hand.splice(5);
    f.hand[0] = { uid: 1, id: 'page', back: null, over: false };
    f.draw = f.draw.filter((c) => c.uid !== 1);
    const drawn = f.draw.length;
    play(f, 1);
    expect(f.draw.length).toBe(drawn - 4);
  });
  test('and the ones a fight starts with', () => {
    const f = fight(['shot', 'shot', 'shot', 'shot', 'shot', 'shot', 'shot', 'shot'], W, 70, ['lantern', 'vantage', 'rayline']);
    expect([f.foes[0].dazed, f.foes[0].open, f.hand.length]).toEqual([1, 2, 8]);
  });
});
test('they lose patience in the end', () => {
  const f = fight(['guard'], ['wrecker']);
  f.you.hp = f.you.maxHp = 99999;
  for (let i = 0; i < 14; i++) endTurn(f);
  const was = f.foes[0].power;
  for (let i = 0; i < 6; i++) endTurn(f);
  expect(f.foes[0].power).toBe(was + 6 + 2); // (and its own two)
});
test('POWERS are used up', () => {
  const f = fight(['overdrive', 'shot'], ['wrecker']);
  play(f, 1);
  expect(f.erased.map((c) => c.uid)).toEqual([1]);
  expect(f.you.power).toBe(3);
});
describe('tricks on the two sides of a card', () => {
  const on = (f: ReturnType<typeof fight>, id: keyof typeof ENEMIES, move: string) => { f.foes[0].id = id; f.foes[0].move = move; return f; };
  test('something facing you takes half from fronts, and all of it from backs', () => {
    const f = fight(['shot', 'shot'], ['wrecker']), hp = f.foes[0].hp;
    f.foes[0].guard = 'front';
    f.hand[1].back = 'postscript'; f.hand[1].over = true;
    play(f, f.hand[0].uid, 0);
    expect(hp - f.foes[0].hp).toBe(3);
    play(f, f.hand[0].uid, 0);
    expect(hp - f.foes[0].hp).toBe(12);
  });
  test('SPIKES hit back, once for each attack', () => {
    const f = fight(['rapid'], ['wrecker']);
    f.foes[0].spikes = 4;
    play(f, 1, 0);
    expect(f.you.maxHp - f.you.hp).toBe(4);
  });
  test('PINNED cards stay the way up they are, once', () => {
    const f = fight(['shot'], ['wrecker']);
    on(f, 'ray', 'stare');
    endTurn(f);
    expect(f.hand[0].pin).toBe(true);
    play(f, 1, 0);
    expect([f.discard[0].over, f.discard[0].pin]).toEqual([false, undefined]);
  });
  test('a back that is rubbed out is only rubbed out for the fight', () => {
    const f = fight(['shot'], ['wrecker']);
    f.hand[0].back = 'second';
    on(f, 'ray', 'dark');
    endTurn(f);
    expect(f.hand[0].back).toBe(null);
  });
  test('GLITCHES go in, and are gone once played', () => {
    const f = fight(['guard'], ['wrecker']);
    on(f, 'index', 'file');
    endTurn(f);
    expect([...f.hand, ...f.draw, ...f.discard].filter((c) => c.id === 'glitch').length).toBe(2);
    const g = f.hand.find((c) => c.id === 'glitch')!;
    play(f, g.uid);
    expect(f.erased.map((c) => c.id)).toEqual(['glitch']);
    expect(f.plays.glitch).toBe(undefined);
  });
  test('straight through a SHIELD', () => {
    const f = fight(['guard'], ['wrecker']);
    play(f, 1);
    on(f, 'hollow', 'through');
    const hp = f.you.hp;
    endTurn(f);
    expect(hp - f.you.hp).toBe(7);
  });
  test('a splitter comes apart, and it is not over till the halves are', () => {
    const f = fight(['shot', 'shot', 'shot'], ['splitter']);
    f.foes[0].hp = 1;
    play(f, 1, 0);
    expect(f.over).toBe(null);
    expect(alive(f).length).toBe(2);
    for (const i of alive(f)) f.foes[i].hp = 1;
    play(f, 2, 1);
    play(f, 3, 2);
    expect(f.over).toBe('won');
  });
});

describe('what a page can do', () => {
  const held = (f: Fight, id: string) => f.hand.find((h) => h.id === id)!;
  const now = (f: Fight, id: string) => { f.energy = 9; expect(play(f, held(f, id).uid, 0)).toBe(true); };
  const with_ = (ids: Card['id'][], tools: ToolId[] = []) => { const f = startFight(ids.map((id, i): Card => ({ uid: i + 1, id, back: null })), 70, 70, ['heavy'], { seed: 2 }, tools); f.foes[0].hp = f.foes[0].maxHp = 300; return f; };
  test('KEPT stays where it is, this side up', () => {
    const f = with_(['bookmark', 'shot', 'shot', 'shot', 'shot', 'guard', 'guard', 'guard', 'guard', 'guard']);
    if (!held(f, 'bookmark')) { const i = f.draw.findIndex((c) => c.id === 'bookmark'); f.hand.push(...f.draw.splice(i, 1)); }
    const n = f.hand.length;
    endTurn(f);
    expect([!!held(f, 'bookmark'), f.hand.length, n]).toEqual([true, 6, n]);
  });
  test('whenever it’s turned over, played or not', () => {
    const f = with_(['popbook', 'turn', 'origami', 'flick', 'shot', 'shot']);
    f.hand.push(...f.draw.splice(0));
    now(f, 'turn'); choose(f, held(f, 'popbook').uid);
    expect(f.you.block).toBe(3);
    now(f, 'origami');
    expect(f.foes[0].hp).toBe(292);
    f.draw.push(...f.discard.splice(0, 1));
    const n = f.hand.length;
    now(f, 'flick');
    expect(f.hand.length).toBe(n);
    expect(print(CARDS.flick.front)).toBe('Gain 6 SHIELD. Whenever it’s turned over, draw a card.');
  });
  test('ENCORE: the first card, twice', () => {
    const f = with_(['encore', 'shot', 'shot']);
    now(f, 'encore'); now(f, 'shot');
    expect(f.foes[0].hp).toBe(294);
    f.tally.played = 0;
    now(f, 'shot');
    expect(f.foes[0].hp).toBe(282);
  });
  test('the new tools', () => {
    const f = with_(['shot', 'shot', 'guard', 'guard', 'guard'], ['badge', 'bell', 'stamp', 'snips', 'windup']);
    expect(f.you.block).toBe(8);
    now(f, 'shot');
    expect(f.foes[0].hp).toBe(288);
    now(f, 'shot');
    expect(f.foes[0].hp).toBe(282);
    f.hand[0].over = true;
    const b = f.you.block;
    play(f, f.hand[0].uid);
    expect([f.you.block - b, f.hand.length]).toEqual([4, 4]);
    endTurn(f); endTurn(f);
    expect(f.energy).toBe(4);
    const g = with_(['shot'], ['dish']);
    g.pin = 1;
    endTurn(g);
    expect(g.hand[0].pin).toBe(undefined);
  });
});
