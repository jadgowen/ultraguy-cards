import { describe, expect, test } from 'vitest';
import { startFight, peel, endTurn } from '../src/game/fight';
import { bareKit } from '../src/game/kit';
import { type Run, buySticker, gainSticker, go, moveOn, newRun, settle, stickerPrice, swapSticker } from '../src/game/run';
import { STICKER_IDS, STICKERS, type StickerId } from '../src/game/stickers';
import { aimed } from '../src/game/cards';
import { coming, describe as say } from '../src/game/words';

const deck = () => newRun(1).deck;
const fight = (...stickers: StickerId[]) => { const f = startFight(deck(), 50, 70, ['drone', 'jack'], { seed: 4 }); f.stickers = stickers; f.events = []; return f; };
describe('stickers', () => {
  for (const id of STICKER_IDS) test(`${STICKERS[id].name} works, once, and costs no energy`, () => {
    const f = fight(id), was = JSON.stringify([f.you, f.foes, f.hand, f.energy]), e = f.energy;
    if (aimed(STICKERS[id])) expect(peel(f, 0)).toBe(false); // (who?)
    expect(peel(f, 0, 0)).toBe(true);
    expect(JSON.stringify([f.you, f.foes, f.hand, f.energy])).not.toBe(was);
    expect(f.energy).toBeGreaterThanOrEqual(e);
    expect([f.stickers.length, f.peeled, peel(f, 0, 0)]).toEqual([0, 1, false]);
    expect(say(STICKERS[id])).not.toMatch(/undefined|NaN/);
  });
  test('does what it says, whatever you’ve got on you', () => {
    const f = fight('cross');
    f.spark = 5; f.you.power = 3;
    f.foes[1].hp = 20; f.foes[1].block = 0;
    peel(f, 0, 1);
    expect([f.foes[1].hp, f.spark]).toEqual([4, 5]);
  });
  test('can win it', () => {
    const f = fight('bolt');
    for (const e of f.foes) { e.hp = 3; e.block = 0; }
    peel(f, 0);
    expect(f.over).toBe('won');
  });
});
describe('three pockets', () => {
  const over = (r: Run) => { r.fight!.foes.forEach((e) => { e.hp = 1; e.block = 0; }); r.fight!.stickers.unshift('bolt'); peel(r.fight!, 0); settle(r); };
  test('what you’ve used is gone after the fight; what you find goes in, if there’s room', () => {
    for (let s = 0; s < 40; s++) for (const had of [0, 3]) {
      const r = newRun(s, { ...bareKit(), twists: ['stuck'] });
      expect(r.stickers.length).toBe(3);
      r.stickers = r.stickers.slice(0, had);
      go(r, 0);
      over(r);
      const st = r.stage;
      if (st.k !== 'reward') throw new Error(st.k);
      expect([!!st.sticker, !!st.spare, r.stickers.length]).toEqual([true, had === 3, had === 3 ? 3 : 1]);
      if (had) { expect(swapSticker(r, 7)).toBe(false); expect(swapSticker(r, 1)).toBe(true); expect(r.stickers[1]).toBe(st.sticker); expect(swapSticker(r, 0)).toBe(false); }
      moveOn(r);
      expect(r.stage.k).toBe('map');
    }
  });
  test('RIVET sells one: not to full pockets, unless you say which goes', () => {
    const r = newRun(2);
    for (const s of ['star', 'foil', 'cross'] as const) gainSticker(r, s);
    r.bolts = 100;
    r.stage = { k: 'shop', tools: [], cards: [], backs: [], rub: true, sticker: 'smiley' };
    expect([buySticker(r), r.bolts]).toEqual([false, 100]);
    expect(buySticker(r, 0)).toBe(true);
    expect([r.stickers, r.bolts, buySticker(r, 0)]).toEqual([['smiley', 'foil', 'cross'], 100 - stickerPrice(r), false]);
  });
});
test('A DEEP BREATH’s in the red number', () => {
  for (let s = 0; s < 60; s++) {
    const f = startFight(deck(), 60, 70, ['drone', 'drone', 'collector'], { seed: s }, ['puff']);
    for (let t = 0; t < 4 && !f.over; t++) { const n = coming(f), hp = f.you.hp; endTurn(f); expect(hp - f.you.hp).toBe(Math.min(hp, n)); }
  }
});
