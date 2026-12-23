import { PAGES } from '../src/game/pages';
import { EVERYBODY } from '../src/game/places';
import { ENEMIES } from '../src/game/enemies';
import { moveWords } from '../src/game/words';
import { describe, expect, test } from 'vitest';
import { CARDS, CARD_IDS, backOf, frontOf } from '../src/game/cards';
import { MATCHES, MATCH_IDS } from '../src/game/matches';
import { pairUp, met, secret, type Career, NOTE_IDS, affordable, bringHome, canBe, drawUp, endRun, finished, folkCost, fromBefore, kitOf, learn, newCareer, rankCost, swapDeck, upgrade } from '../src/game/career';
import { endTurn, startFight } from '../src/game/fight';
import { HERO_IDS, SECOND_COST } from '../src/game/heroes';
import { BOARD, BOARD_IDS, FOLK_IDS, LAYERS, type Kit, bareKit } from '../src/game/kit';
import { lookAgain, newRun, offerBacks, offerCards, offerTools, orange, settle, go, takeTool, toolPrice } from '../src/game/run';
import { describe as print } from '../src/game/words';
import { botRun } from './bot';

const full = (layer = 0): Kit => ({ hero: 'ultraguy', layer, board: { life: 5, look: 3, pocket: 3, orchard: 2, head: 3, regular: 2, pencil: 2, toolbox: 2, album: 2, shelf: 1, blanket: 2, picnic: 1, wind: 1 }, folk: [...FOLK_IDS], fine: ['shot', 'guard', 'charge', 'turn'] });

describe('the Drawing Board', () => {
  test('costs ink, goes up in rank, and stops', () => {
    const c = newCareer();
    expect(upgrade(c, 'pencil')).toBe(false);
    c.ink = 200;
    expect(affordable(c)).toBeGreaterThan(5);
    expect([upgrade(c, 'pencil'), upgrade(c, 'pencil'), upgrade(c, 'pencil')]).toEqual([true, true, false]);
    expect(c.ink).toBe(0);
    expect(rankCost(c, 'pencil')).toBe(null);
  });
  test('what you bought is there when you set out', () => {
    const r = newRun(7, full());
    expect([r.hp, r.maxHp, r.bolts, r.looks]).toEqual([90, 90, 45, 3]);
    expect(r.deck.filter((c) => c.back).length).toBe(3);
    expect(print(backOf(r.deck.find((c) => !c.back)!))).toBe('Gain 4 SHIELD.');
    if (r.stage.k !== 'start') throw new Error(r.stage.k);
    expect(r.stage.tools.length).toBe(3);
    expect(takeTool(r, r.stage.tools[0])).toBe(true);
    expect((r.stage as { k: string }).k).toBe('map');
    expect(toolPrice(r, 'boots')).toBe(76);
  });
  test('with nothing bought, a run is what it always was', () => {
    const r = newRun(7);
    expect([r.hp, r.bolts, r.stage.k, r.deck.some((c) => c.back || c.fine)]).toEqual([70, 0, 'map', false]);
  });
  test('looking again', () => {
    const r = newRun(3, { ...full(), board: { ...bareKit().board, look: 1 } });
    r.stage = { k: 'reward', bolts: 0, cards: ['shot'], backs: null, tools: null };
    r.path = [0];
    expect(lookAgain(r)).toBe(true);
    expect(r.stage.cards!.length).toBe(3);
    expect(r.stage.backs).toBe(null); // (had it: still had it)
    expect(lookAgain(r)).toBe(false);
  });
});

test('neighbours: nobody\'s things turn up until they are home', () => {
  const c = newCareer(), r = newRun(1), all = newRun(1, full());
  const seen = (x: typeof r) => { const s = new Set<string>(); for (let i = 0; i < 400; i++) { offerCards(x).forEach((k) => s.add(k)); offerBacks(x).forEach((k) => s.add(k)); offerTools(x, 5).forEach((k) => s.add(k)); } return s; };
  const a = seen(r), b = seen(all);
  for (const k of ['percy', 'coral', 'miles', 'reed', 'mayor', 'plum', 'portrait', 'belay', 'key', 'song', 'battery']) expect([k, a.has(k), b.has(k)]).toEqual([k, false, true]);
  c.ink = 1000;
  for (const f of FOLK_IDS) expect(bringHome(c, f)).toBe(true);
  expect(bringHome(c, 'percy')).toBe(false);
  expect(folkCost(c)).toBe(null);
});

test('stars: play it enough and you know it by heart', () => {
  const c = newCareer(), f = startFight([{ uid: 1, id: 'shot', back: null }], 70, 70, ['jack'], { seed: 1 });
  f.plays = { shot: 29 };
  expect(learn(c, f)).toEqual([{ id: 'shot', stars: 1, ink: 2 }]);
  f.plays = { shot: 40 };
  expect(learn(c, f)).toEqual([{ id: 'shot', stars: 3, ink: 12 }]);
  expect(c.ink).toBe(14);
  expect(kitOf(c).fine).toEqual(['shot']);
  const shot = newRun(1, kitOf(c)).deck[0];
  expect(print(frontOf(shot))).toBe('Deal 7 damage.');
  // Every one of them's better for it, one way or another
  for (const id of CARD_IDS) expect(print(frontOf({ uid: 0, id, back: null, fine: true }))).not.toBe(print(CARDS[id].front));
});

describe('the end of a run', () => {
  const over = (k: 'won' | 'lost', layer = 0) => { const r = newRun(2, { ...bareKit(), layer }); r.path = [0, 0, 0, 0, 0, 0, 0, 0, 0]; r.stage = { k }; r.tally = { ...r.tally, fights: 5, backs: 4, bosses: k === 'won' ? [{ boss: 'vertex', hp: 12, deck: 12, tools: 0, drawn: 4, bought: 1 }] : [] }; r.hp = 12; return r; };
  test('losing still pays; winning pays more, and opens a layer', () => {
    const c = newCareer(), lost = endRun(c, over('lost'));
    expect(lost.lines.map((l) => l.ink)).toEqual([25, 4]);
    expect(lost.opened).toBe(null);
    const won = endRun(c, over('won'));
    expect(won.opened).toBe(1);
    expect(won.notes).toContain('vertex');
    expect(c.ink).toBe(lost.total + won.total);
    expect(endRun(c, over('won')).opened).toBe(null); // (still on layer 0)
    expect(endRun(c, over('won')).notes).toEqual([]);
  });
  test('giving up at the door gets you nothing', () => {
    const c = newCareer(), r = newRun(1);
    r.stage = { k: 'lost', quit: true };
    expect(endRun(c, r)).toEqual({ lines: [], notes: [], heroes: [], pages: [0, 0], opened: null, total: 0 });
  });
  test('the bottom is the bottom', () => {
    const c = newCareer();
    c.open = c.layer = LAYERS.length;
    expect(endRun(c, over('won', LAYERS.length)).opened).toBe(null);
    expect(c.open).toBe(LAYERS.length);
  });
});
test('layers: harder, as it says', () => {
  const r = newRun(5, { ...bareKit(), layer: 10 });
  expect(r.hp).toBe(60);
  r.hp = 10;
  expect(orange(r)).toBe(18);
  go(r, 0);
  expect(r.fight!.foes[0].power).toBe(2);
  r.fight!.over = 'won';
  settle(r);
  expect(r.tally.fights).toBe(1);
});
test('a second deck, and a second wind', () => {
  const c = newCareer();
  c.ink = 500;
  expect([drawUp(c, 'rivet'), drawUp(c, 'ultraguy'), drawUp(c, 'ultraguy')]).toEqual([false, true, false]);
  expect(newRun(1, kitOf(c)).deck.filter((x) => x.id === 'papercut').length).toBe(3);
  swapDeck(c, 'ultraguy');
  expect(newRun(1, kitOf(c)).deck.some((x) => x.id === 'papercut')).toBe(false);
  const r = newRun(1, full());
  takeTool(r, null);
  go(r, 0);
  const f = r.fight!;
  f.you.hp = 1; f.tools = [];
  for (let i = 0; i < 20 && f.wind; i++) endTurn(f);
  expect([f.wind, f.over, f.you.hp > 0]).toEqual([0, null, true]);
  f.over = 'won';
  settle(r);
  expect(r.wind).toBe(0);
});
test('who you can be', () => {
  const c = newCareer();
  c.hero = 'rivet';
  expect(kitOf(c).hero).toBe('ultraguy');
  const r = newRun(1);
  r.tally.fights = 3;
  r.tally.bosses = [{ boss: 'vertex', hp: 9, deck: 12, tools: 1, drawn: 3, bought: 1 }];
  expect(endRun(c, r).heroes).toEqual(['rivet']);
  expect(kitOf(c).hero).toBe('rivet');
  r.tally.bosses.push({ ...r.tally.bosses[0], boss: 'face' });
  expect(endRun(c, r).heroes).toEqual(['pip']);
});
test('the book can be finished', () => {
  const c = newCareer();
  expect(finished(c)).toBe(0);
  for (const b of BOARD_IDS) while (rankCost(c, b) !== null) { c.ink = 999; upgrade(c, b); }
  c.folk = [...FOLK_IDS]; c.notes = [...NOTE_IDS]; c.deepest = LAYERS.length; c.seconds = [...HERO_IDS]; c.pages = PAGES.length;
  for (const id of CARD_IDS) c.plays[id] = 60;
  for (const e of EVERYBODY) c.foes[e] = 1;
  c.matches = [...MATCH_IDS];
  expect(finished(c)).toBe(1);
});
test('playing before there was a book counts for something', () => {
  const c = fromBefore(4, 2, 9);
  expect([c.ink, c.open, c.wins]).toEqual([112, 1, 2]);
});

/** Plays on and on, buying whatever's cheapest, always as deep as it can. */
function career(seed: number, runs: number, each: (c: Career, n: number, won: boolean) => void): Career {
  const c = newCareer();
  for (let n = 0; n < runs; n++) {
    c.layer = c.open;
    c.hero = HERO_IDS[n % HERO_IDS.length]; // (kitOf sees to it if they're not coming yet)
    const o = botRun(seed * 100003 + n * 7919, kitOf(c), (f) => learn(c, f));
    c.runs++;
    endRun(c, o.run);
    each(c, n, o.won);
    for (;;) {
      const next = [...BOARD_IDS.map((b) => ({ n: rankCost(c, b) ?? Infinity, go: () => upgrade(c, b) })), { n: folkCost(c) ?? Infinity, go: () => bringHome(c, FOLK_IDS.find((f) => !c.folk.includes(f))!) }, { n: HERO_IDS.some((h) => canBe(c, h) && !c.seconds.includes(h)) ? SECOND_COST : Infinity, go: () => drawUp(c, HERO_IDS.find((h) => canBe(c, h) && !c.seconds.includes(h))!) }].sort((a, b) => a.n - b.n)[0];
      if (next.n > c.ink) break;
      next.go();
    }
  }
  return c;
}
test('it gets somewhere', { timeout: 120000 }, () => {
  const report = !!process.env.BALANCE, LIVES = report ? 16 : 2, RUNS = report ? 60 : 12;
  const at = Array.from({ length: RUNS }, () => ({ ink: 0, open: 0, won: 0, done: 0, board: 0 }));
  for (let s = 0; s < LIVES; s++) career(s + 1, RUNS, (c, n, won) => { const a = at[n]; a.ink += c.inkEver; a.open += c.open; a.won += won ? 1 : 0; a.done += finished(c); a.board += BOARD_IDS.reduce((k, b) => k + c.board[b], 0) + c.folk.length + c.seconds.length; });
  if (report) {
    for (const n of [0, 1, 2, 4, 7, 11, 15, 19, 24, 29, 39, 49, 59]) { const a = at[n]; console.log(`after run ${String(n + 1).padStart(2)}: ink ${(a.ink / LIVES).toFixed(0).padStart(5)}, bought ${(a.board / LIVES).toFixed(1).padStart(4)} of ${BOARD_IDS.reduce((n, b) => n + BOARD[b].costs.length, 0) + FOLK_IDS.length + HERO_IDS.length}, layer ${(a.open / LIVES).toFixed(1)}, book ${((100 * a.done) / LIVES).toFixed(0)}%`); }
    const W = (k: Kit) => { let w = 0; for (let i = 0; i < 400; i++) if (botRun(i * 7919 + 1, k).won) w++; return `${(w / 4).toFixed(0)}%`; };
    console.log('nothing bought:', [0, 1, 2, 5].map((l) => `L${l} ${W({ ...bareKit(), layer: l })}`).join(', '));
    console.log('everything bought:', [0, 2, 4, 5, 6, 7, 8, 10, 12, 14].map((l) => `L${l} ${W(full(l))}`).join(', '));
  }
  expect(at[RUNS - 1].board / LIVES).toBeGreaterThan(6);
});
test('CULL isn’t mentioned till he’s turned up', () => {
  const c = newCareer();
  expect([met(c), secret(c, 'desk'), secret(c, 'again')]).toEqual([['ultraguy', 'rivet', 'pip'], true, true]);
  c.pages = PAGES.length;
  expect(secret(c, 'desk')).toBe(false);
  c.notes.push('desk');
  expect([met(c).length, secret(c, 'again')]).toEqual([4, false]);
});
test('everybody can be met, and has something to say for themselves', () => {
  const c = newCareer();
  for (let s = 0; s < 40; s++) botRun(s, { ...full(), roam: true, desk: true }, (f) => { learn(c, f); for (const e of f.foes) expect(EVERYBODY).toContain(e.id); });
  expect(Object.keys(c.foes).length).toBeGreaterThan(30);
  for (const id of EVERYBODY) for (const m of Object.values(ENEMIES[id].moves)) expect(moveWords(m)).not.toMatch(/undefined|NaN/);
  expect(new Set(EVERYBODY).size).toBe(EVERYBODY.length);
  expect(EVERYBODY.at(-1)).toBe('page');
});
test('a match pays the first time you make it, and never again', () => {
  const c = newCareer(), r = newRun(1);
  expect(pairUp(c, r)).toEqual([]);
  r.deck.find((x) => x.id === 'shot')!.back = MATCHES.onetwo.back;
  expect(pairUp(c, r)).toEqual(['onetwo']);
  expect([c.ink, pairUp(c, r), c.ink]).toEqual([4, [], 4]);
});
