import { expect, test } from 'vitest';
import { bareKit } from '../src/game/kit';
import { EVENTS, EVENT_IDS, canChoose, cardsFor, decide } from '../src/game/events';
import { BACKS, BACK_IDS, CARDS, CARD_IDS, type Side, facing, frontOf, suits } from '../src/game/cards';
import { canDraw, newRun } from '../src/game/run';
import { choose, endTurn, play, startFight } from '../src/game/fight';
import { describe as say } from '../src/game/words';

const at = (id: keyof typeof CARDS, back: Parameters<typeof suits>[1] | null) => ({ uid: 1, id, back });
test('a back that helps its front does, and only while it’s there', () => {
  const plain = CARDS.charge.front;
  expect(frontOf(at('charge', 'bleed')).fx[0]).toEqual({ k: 'dmg', n: 12 });
  expect(frontOf(at('charge', 'cutout')).cost).toBe(1);
  expect(frontOf(at('charge', 'clip')).keep).toBe(true);
  expect(frontOf(at('charge', 'lining')).fx[1]).toEqual({ k: 'block', n: 3 });
  expect(frontOf(at('turn', 'lining')).fx.map((f) => f.k)).toEqual(['block', 'flip']);
  expect(frontOf(at('charge', null))).toBe(plain);
  expect(frontOf(at('charge', 'jab'))).toBe(plain);
  expect(plain.fx[0]).toEqual({ k: 'dmg', n: 9 });
});
test('it can’t go where it’d do nothing', () => {
  expect([suits('guard', 'bleed'), suits('turn', 'cutout'), suits('guard', 'clip'), suits('turn', 'jab')]).toEqual([false, false, true, true]);
  for (const id of CARD_IDS) for (const b of BACK_IDS) if (b !== 'trace' && (BACKS[b].side as Side).lends && canDraw(at(id, null), b)) {
    expect(say(frontOf(at(id, b))), `${id} ${b}`).not.toBe('');
    expect(JSON.stringify(frontOf(at(id, b)))).not.toBe(JSON.stringify(CARDS[id].front));
    const last = frontOf(at(id, b)).fx.findIndex((f) => f.k === 'flip' || f.k === 'cut');
    expect(last === -1 || last === frontOf(at(id, b)).fx.length - 1).toBe(true);
  }
});
test('in a fight: cheaper to play, stays when it’s KEPT, and stops if it’s rubbed out', () => {
  const deck = newRun(1).deck.slice(0, 5).map((c) => ({ ...c, id: 'charge' as const, back: 'clip' as const }));
  const f = startFight(deck, 70, 70, ['heavy'], { seed: 2 });
  const u = f.hand[0].uid;
  play(f, u, 0);
  const left = f.hand.map((c) => c.uid);
  endTurn(f);
  for (const x of left) expect(f.hand.some((c) => c.uid === x)).toBe(true);
  const c = f.hand.find((h) => !h.over)!;
  c.back = null;
  expect(facing(c).keep).toBeUndefined();
});
test('nobody hands you one on a card it’d do nothing for', () => {
  for (let s = 0; s < 60; s++) {
    const r = newRun(s, { ...bareKit(), twists: ['backs'], hero: (['ultraguy', 'rivet', 'pip', 'cull'] as const)[s % 4] });
    for (const c of r.deck) if (c.back) expect(suits(c.id, c.back), `${c.id} ${c.back}`).toBe(true);
    for (const id of EVENT_IDS) EVENTS[id].choices.forEach((c, i) => {
      const x = newRun(s);
      x.hp = 60; x.bolts = 90; x.deck[5].back = 'jab'; x.stickers = ['star'];
      const had = new Map(x.deck.map((d) => [d.uid, d.back]));
      x.stage = { k: 'event', id };
      if (!canChoose(x, c) || c.label === 'EXCHANGE ONE') return;
      const ok = cardsFor(x, c);
      decide(x, i, ok[s % Math.max(1, ok.length)]?.uid);
      for (const d of x.deck) if (d.back && d.back !== had.get(d.uid)) expect(suits(d.id, d.back), `${c.label}: ${d.id} ${d.back}`).toBe(true);
    });
  }
});
test('LOOSE END goes off when its front’s DELETED, and WIRED IN puts one up', () => {
  const deck = newRun(1).deck.slice(0, 5).map((c) => ({ ...c, id: 'crop' as const, back: 'loose' as const }));
  const f = startFight(deck, 70, 70, ['heavy'], { seed: 2 });
  play(f, f.hand[0].uid, 0);
  const hp = f.foes[0].hp + f.foes[0].block;
  choose(f, f.hand[0].uid);
  expect(hp - f.foes[0].hp - f.foes[0].block).toBe(6);
  const g = startFight(deck.map((c) => ({ ...c, id: 'spanner' as const, back: 'wired' as const })), 70, 70, ['heavy'], { seed: 2 }, [], undefined, 'rivet'), had = g.perks.turret;
  play(g, g.hand[0].uid, 0);
  expect(g.perks.turret).toBe(had + 1);
});
