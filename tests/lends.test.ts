import { expect, test } from 'vitest';
import { BACKS, BACK_IDS, CARDS, CARD_IDS, type Side, facing, frontOf, suits } from '../src/game/cards';
import { canDraw, newRun } from '../src/game/run';
import { endTurn, play, startFight } from '../src/game/fight';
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
