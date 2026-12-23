// Plays at random, with anybody, on any layer, by any of the odd rules, and checks nothing impossible ever happens. (Three runs in four it can't lose, so
// it gets a long way.) For a long go at it: FUZZ=60 PART=3 npx vitest run tests/fuzz.test.ts
import { expect, test } from 'vitest';
import { BOARD, BOARD_IDS, FOLK_IDS, LAYERS, bareKit, type Kit } from '../src/game/kit';
import { facing, backOf } from '../src/game/cards';
import { TWIST_IDS } from '../src/game/twists';
import { HERO_IDS } from '../src/game/heroes';
import { EVENTS, canChoose, cardsFor, decide } from '../src/game/events';
import { alive, canPlay, choose, endTurn, peel, play } from '../src/game/fight';
import { describe as say } from '../src/game/words';
import * as R from '../src/game/run';
import { newCareer, endRun } from '../src/game/career';
const part = Number(process.env.PART ?? 0), secs = Number(process.env.FUZZ ?? 0), errs = new Map<string, [number, string]>();
const note = (m: string, w: string) => { const e = errs.get(m); errs.set(m, [(e?.[0] ?? 0) + 1, e?.[1] ?? w]); };
test('nothing impossible happens', () => {
  const until = Date.now() + secs * 1000, from = part * 1000000;
  for (let s = from; secs ? Date.now() < until : s < from + 150; s++) {
    let x = s * 2654435761 >>> 0; const rnd = (k: number) => { x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return ((x ^ (x >>> 13)) >>> 0) % Math.max(1, k); };
    const some = <T,>(l: readonly T[]) => l[rnd(l.length)];
    const all = rnd(2) === 0, kit: Kit = { ...bareKit(), hero: some(HERO_IDS), layer: rnd(LAYERS.length + 1), ...(rnd(2) && { second: true as const }), ...(rnd(2) && { roam: true as const }), ...(rnd(2) && { desk: true as const }), folk: FOLK_IDS.filter(() => all || rnd(2) === 0), board: Object.fromEntries(BOARD_IDS.map((b) => [b, all ? BOARD[b].costs.length : rnd(BOARD[b].costs.length + 1)])) as Kit['board'], twists: TWIST_IDS.filter(() => rnd(6) === 0) };
    const god = rnd(4) > 0; let r = R.newRun(s, kit), last = 'new', steps = 0;
    const where = () => `seed ${s} ${kit.hero} L${kit.layer} [${kit.twists}] ${last}`;
    try {
      while (r.stage.k !== 'won' && r.stage.k !== 'lost' && steps++ < 6000) {
        const st = r.stage;
        if (rnd(12) === 0) { const c = JSON.parse(JSON.stringify(r)); if (JSON.stringify(R.upToDate(c)) !== JSON.stringify(r)) note('save changes on load', where()); r = c; }
        if (st.k === 'fight') {
          const f = r.fight!;
          if (god) f.you.hp = f.you.maxHp;
          if (f.over) { last = 'settle'; R.settle(r); }
          else if (f.choosing) { if (!f.hand.length) { note('choosing from nothing', where()); break; } last = 'choose'; if (!choose(f, some(f.hand).uid)) note('refused choice', where()); }
          else {
            const can = f.hand.filter((c) => canPlay(f, c.uid)), z = rnd(9);
            if (f.stickers.length && z === 0) { const i = rnd(f.stickers.length); last = `peel ${f.stickers[i]}`; peel(f, i, some(alive(f))); }
            else if (can.length && z < 8) { const c = some(can); last = `play ${c.id}/${c.back}/${c.over}`; if (!play(f, c.uid, some(alive(f)))) note('refused play', where()); }
            else { last = `end turn vs ${f.foes.map((e) => e.id + ':' + e.move)}`; endTurn(f); }
            if (f.turn > 200) { note('fight past 200 turns', where()); break; }
            if (god && f.turn > 12) for (const e of f.foes) { e.hp = Math.min(e.hp, 5); }
          }
          f.events.length = 0;
          for (const who of [f.you, ...f.foes]) for (const k of ['hp', 'maxHp', 'block', 'open', 'dazed', 'power'] as const) if (!Number.isInteger(who[k]) || (k !== 'power' && who[k] < 0) || who.hp > who.maxHp) note(`bad ${k}`, `${where()} ${JSON.stringify(who)}`);
          if (!Number.isInteger(f.energy) || f.energy < 0) note('bad energy', `${where()} ${f.energy}`);
          const u = [...f.hand, ...f.draw, ...f.discard].map((c) => c.uid); if (new Set(u).size !== u.length) note('same card twice', where());
          if (f.hand.length > 10) note('hand over 10', where());
          for (const c of f.hand) { const t = say(facing(c)); if (/undefined|NaN|null/.test(t)) note('bad words', `${where()} ${t}`); }
        } else if (st.k === 'start') { last = 'start'; R.takeTool(r, some(st.tools)); }
        else if (st.k === 'where') { last = 'travel'; const p = some(st.places); if (rnd(8) === 0 && R.goHome(r)) continue; if (!R.travel(r, p)) { note('cannot travel', where()); break; } }
        else if (st.k === 'map') { const w = R.ways(r); last = 'go'; if (!w.length || !R.go(r, some(w))) { note('no way on', where()); break; } }
        else if (st.k === 'event') {
          if (!st.said) { const c = EVENTS[st.id].choices, ok = c.map((_, i) => i).filter((i) => canChoose(r, c[i])); last = `event ${st.id}`; if (!ok.length) { note('event with no choice', where()); break; } const i = some(ok), cs = cardsFor(r, c[i]); last += ` ${c[i].label}`; if (!decide(r, i, cs.length ? some(cs).uid : undefined)) { note('refused decision', where()); break; } const sd = (r.stage as { said?: string }).said; if (sd && /undefined|NaN|null/.test(sd)) note('bad event words', `${where()} ${sd}`); }
          else { last = 'on'; R.moveOn(r); }
        } else {
          const z = rnd(9), q = st as any; last = `${st.k} ${z}`;
          if (z === 0 && q.cards?.length) st.k === 'shop' ? R.buyCard(r, some(q.cards)) : R.takeCard(r, some(q.cards));
          else if (z === 1 && q.tools?.length) st.k === 'shop' ? R.buyTool(r, some(q.tools)) : R.takeTool(r, some(q.tools));
          else if (z < 5 && q.backs?.length) { const b = some(q.backs as any[]), on = r.deck.filter((c) => R.canDraw(c, b)); if (on.length) R.drawBack(r, b, some(on).uid); }
          else if (z === 5) R.lookAgain(r);
          else if (z === 6) { st.k === 'shop' ? R.buySticker(r, rnd(3)) : R.swapSticker(r, rnd(3)); }
          else if (z === 7) { st.k === 'shop' ? R.rubOut(r, some(r.deck).uid) : R.eat(r); }
          else R.moveOn(r);
        }
        if (!Number.isInteger(r.hp) || r.hp < 0 || r.hp > r.maxHp || !Number.isInteger(r.bolts) || r.bolts < 0) note('bad run numbers', `${where()} hp ${r.hp}/${r.maxHp} bolts ${r.bolts}`);
        if (r.stickers.length > 3) note('4 stickers', where());
        if (new Set(r.tools).size !== r.tools.length) note('tool twice', `${where()} ${r.tools}`);
        for (const c of r.deck) if (!backOf(c)) note('bad back', where());
      }
      if (steps >= 6000) note('never ends', where());
      if (r.stage.k === 'won' || r.stage.k === 'lost') { const rc = endRun(newCareer(), r); if (rc.lines.some((l) => !Number.isFinite(l.ink) || l.ink < 0)) note('bad ink', `${where()} ${JSON.stringify(rc.lines)}`); }
    } catch (e) { note(String((e as Error).stack).split('\n').slice(0, 3).join(' | '), where()); }
  }
  expect([...errs].map(([m, [k, w]]) => `${k}x ${m}: ${w}`)).toEqual([]);
}, 120000);
