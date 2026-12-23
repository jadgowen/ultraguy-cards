import { expect, test } from 'vitest';
import { type CardId, aimed, facing } from '../src/game/cards';
import { type Fight, alive, canPlay, play, startFight } from '../src/game/fight';
import { forecast } from '../src/game/forecast';
import { coming } from '../src/game/words';
import type { EnemyId } from '../src/game/enemies';
import type { ToolId } from '../src/game/tools';

const fight = (ids: CardId[], foes: EnemyId[], tools: ToolId[] = []): Fight => startFight(ids.map((id, i) => ({ uid: i + 1, id, back: null })), 70, 70, foes, { seed: 3 }, tools);
test('it says what happens, and nothing happens', () => {
  const f = fight(['shot', 'shot', 'guard', 'spread', 'charge'], ['heavy', 'heavy']), was = JSON.stringify(f);
  for (const c of f.hand) {
    const at = aimed(facing(c)) ? 1 : undefined, said = forecast(f, (g) => play(g, c.uid, at))!, g = JSON.parse(was) as Fight;
    play(g, c.uid, at);
    expect(said).toEqual({ foes: g.foes.map((e) => e.hp), coming: coming(g) });
  }
  expect(JSON.stringify(f)).toBe(was);
});
test('what’s down to luck isn’t counted', () => {
  const f = fight(['sketch', 'shot', 'shot', 'shot', 'shot'], ['heavy', 'heavy']), hp = f.foes.map((e) => e.hp), c = f.hand.find((h) => h.id === 'shot')!;
  f.perks.sketch = 4;
  c.over = true;
  // (Somebody gets 4. It can't say who)
  expect(forecast(f, (g) => play(g, c.uid))!.foes).toEqual(hp);
});
test('nothing, if it can’t be played; and nothing’s coming if that’s the last of them', () => {
  const f = fight(['shot', 'shot', 'shot', 'shot', 'shot'], ['heavy']), c = f.hand[0];
  f.foes[0].hp = 5;
  expect(forecast(f, (g) => play(g, c.uid, 0))).toEqual({ foes: [0], coming: 0 });
  f.energy = 0;
  expect([canPlay(f, c.uid), forecast(f, (g) => play(g, c.uid, 0)), alive(f)]).toEqual([false, null, [0]]);
});
