import { describe, expect, test } from 'vitest';
import { EVENTS, EVENT_IDS, canChoose, cardsFor, decide } from '../src/game/events';
import { moveOn, newRun } from '../src/game/run';

describe('things that happen', () => {
  for (const id of EVENT_IDS) test(EVENTS[id].name, () => {
    EVENTS[id].choices.forEach((c, i) => {
      const r = newRun(i + 5);
      r.bolts = 50;
      r.hp -= 20;
      r.deck[0].back = 'jab';
      r.stickers = ['star'];
      r.stage = { k: 'event', id };
      expect([c.label, canChoose(r, c)]).toEqual([c.label, true]);
      const was = JSON.stringify(r.deck), ok = cardsFor(r, c);
      if (c.card) expect(decide(r, i)).toBe(false); // (which?)
      expect(decide(r, i, ok[0]?.uid)).toBe(true);
      expect(decide(r, i, ok[0]?.uid)).toBe(false); // (once)
      expect(r.hp).toBeGreaterThan(0);
      expect(new Set(r.deck.map((x) => x.uid)).size).toBe(r.deck.length);
      if (c.card) expect(JSON.stringify(r.deck)).not.toBe(was);
      moveOn(r);
      expect(r.stage.k).toBe('map');
    });
    // There's always something you can do, whatever state you're in
    const r = newRun(1);
    r.hp = 1; r.bolts = 0; r.deck = r.deck.slice(0, 5);
    expect(EVENTS[id].choices.some((c) => canChoose(r, c))).toBe(true);
  });
});
