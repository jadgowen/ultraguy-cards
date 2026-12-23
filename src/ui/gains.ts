// What's just changed, acted out: a back being drawn, a card on its way into your deck, bolts going. It only compares how the run was with how
// it is, so nothing that changes a run has to know about it; and nobody has to wait for it.
import type { Card } from '../game/cards';
import { MATCH_INK } from '../game/career';
import { MATCHES, type MatchId, matchOf } from '../game/matches';
import type { Run } from '../game/run';
import { STICKERS, type StickerId } from '../game/stickers';
import { TOOLS, type ToolId } from '../game/tools';
import { kept } from '../save';
import { art, icon, portrait } from './art';
import { cardEl, paint } from './cardView';
import { el } from './dom';
import { calm } from './fx';
import { sfx } from './sound';

interface Was { run: Run; fighting: boolean; deck: Map<number, Card>; bolts: number; hp: number; tools: ToolId[]; stickers: StickerId[] }
let was: Was | null = null, layer: HTMLElement | null = null;
/** Where they last tapped: it's what new things come out of. */
let tapped: DOMRect | null = null;
addEventListener('click', (e) => { const b = e.target instanceof Element ? e.target.closest('.pickable, .ware, button') : null; if (b) tapped = b.getBoundingClientRect(); }, true);

const MOST = 3;
/** What's in `now` and wasn't before. (There can be two of a sticker) */
const extra = <T>(now: readonly T[], before: readonly T[]): T[] => { const left = [...before]; return now.filter((x) => { const i = left.indexOf(x); if (i < 0) return true; left.splice(i, 1); return false; }); };
const same = (a: Card, b: Card) => a.id === b.id && a.back === b.back && !!a.fine === !!b.fine;
const middle = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function clearGains(): void { layer?.remove(); layer = null; }
/** Nothing to compare the next one with: it's another run, or none. */
export function forget(): void { was = null; clearGains(); }

/** Call it once the run's screen is up. */
export function gains(r: Run, /** Matches nobody'd made before. */ fresh: readonly MatchId[] = []): void {
  const old = was, fighting = r.stage.k === 'fight';
  was = { run: r, fighting, deck: new Map(r.deck.map((c) => [c.uid, { ...c }])), bolts: r.bolts, hp: r.hp, tools: [...r.tools], stickers: [...r.stickers] };
  if (fighting) { clearGains(); return; }
  if (!old || old.run !== r || calm()) return;
  const pairs = r.deck.filter((c) => matchOf(c.id, c.back) && old.deck.has(c.uid) && !same(old.deck.get(c.uid)!, c)), stay = pairs.length ? 1100 : 0; // (long enough to read it)
  const now = was.deck;
  const drawn = r.deck.filter((c) => old.deck.has(c.uid) && !same(old.deck.get(c.uid)!, c)), added = r.deck.filter((c) => !old.deck.has(c.uid)), lost = [...old.deck.values()].filter((c) => !now.has(c.uid));
  const things = [...extra(r.tools, old.tools).map((t) => `<div class="disc">${portrait(TOOLS[t].from)}</div>`), ...extra(r.stickers, old.stickers).map((s) => `<div class="sticker">${art(STICKERS[s].art)}</div>`)];
  const dBolts = r.bolts - old.bolts, dLife = old.fighting ? 0 : r.hp - old.hp;
  if (!drawn.length && !added.length && !lost.length && !things.length && !dBolts && !dLife) return;
  clearGains();
  const all = layer = el('div', `gains${drawn.length || lost.length ? ' dim' : ''}${stay ? ' longer' : ''}`), row = el('div', 'gained'), k = kept.quick ? 0.55 : 1;
  all.append(row);
  document.body.append(all);
  const later = (ms: number, f: () => void) => setTimeout(() => { if (all.isConnected) f(); }, ms * k);
  /** Off it goes, into one of the buttons along the top; which gives a bit of a jump. */
  const away = (e: HTMLElement, into: string, ms: number, from?: DOMRect | null) => {
    const to = document.querySelector(into);
    if (!to) { e.remove(); return; }
    const a = middle(e.getBoundingClientRect()), b = middle(to.getBoundingClientRect()), s = from ? middle(from) : a, dx = b.x - a.x, dy = b.y - a.y;
    const steps: Keyframe[] = [{ transform: `translate(${s.x - a.x}px, ${s.y - a.y}px) scale(1)`, opacity: 1 }];
    if (from) steps.push({ transform: `translate(${s.x - a.x}px, ${s.y - a.y - 22}px) scale(1.08)`, opacity: 1, offset: 0.3 });
    e.animate([...steps, { transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(14deg)`, opacity: 0.7 }], { duration: ms * k, easing: 'cubic-bezier(0.5, 0, 0.7, 0.6)', fill: 'both' }).finished.then(() => {
      e.style.visibility = 'hidden';
      if (to.isConnected) to.animate([{ scale: '1' }, { scale: '1.16' }, { scale: '1' }], { duration: 240 });
    }, () => {});
  };
  // Backs: there's the old one, it's rubbed off, there's the new one, and over it turns
  drawn.slice(0, MOST).forEach((c, i) => {
    const e = cardEl(old.deck.get(c.uid)!, true), at = i * 140;
    row.append(e);
    e.animate([{ opacity: 0, scale: '0.7' }, { opacity: 1, scale: '1' }], { duration: 200 * k, delay: at * k, fill: 'backwards', easing: 'ease-out' });
    later(at + 300, () => {
      paint(e, c);
      const rear = e.rear, w = rear.querySelectorAll<HTMLElement>('.name, .art, .text, .cost');
      w.forEach((x, n) => x.animate([{ clipPath: 'inset(-4px 100% -4px -4px)' }, { clipPath: 'inset(-4px -4px -4px -4px)' }], { duration: 260 * k, delay: n * 90 * k, fill: 'backwards', easing: 'steps(9)' }));
    });
    later(at + 1250, () => { e.classList.remove('over'); if (!i) sfx('whoosh', 0.3, 1.2); });
    if (pairs[0] === c) later(at + 1000, () => {
      const m = matchOf(c.id, c.back)!, b = el('div', 'match-made', `${icon('pair')}<small>${fresh.includes(m) ? `A NEW MATCH <span>+${MATCH_INK} ink</span>` : 'A MATCH'}</small><b>${MATCHES[m].name}</b>`);
      all.append(b);
      sfx('ready', 0.6);
      b.animate([{ opacity: 0, transform: 'translate(-50%, 14px) scale(0.6)' }, { opacity: 1, transform: 'translate(-50%, 0) scale(1.08)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)', offset: 0.22 }, { opacity: 1, transform: 'translate(-50%, 0) scale(1)', offset: 0.86 }, { opacity: 0, transform: 'translate(-50%, -8px) scale(1)' }], { duration: 1950 * k, fill: 'both' });
    });
    later(at + 1750 + stay, () => away(e, '.top [data-deck]', 420));
  });
  lost.slice(0, MOST).forEach((c, i) => {
    const e = cardEl(c);
    row.append(e);
    e.animate([{ opacity: 0, scale: '0.8' }, { opacity: 1, scale: '1', offset: 0.2 }, { opacity: 1, scale: '1', filter: 'blur(0)', offset: 0.5 }, { opacity: 0, scale: '1.06', filter: 'blur(9px)' }], { duration: 1000 * k, delay: i * 120 * k, fill: 'both' });
  });
  added.slice(0, MOST).forEach((c, i) => { const e = cardEl(c); row.append(e); later(i * 130, () => away(e, '.top [data-deck]', 720, tapped)); if (i) e.animate([{ opacity: 0 }, { opacity: 0 }], { duration: i * 130 * k }); });
  things.slice(0, MOST).forEach((h, i) => { const e = el('div', 'thing', h); row.append(e); later(i * 130, () => away(e, '.top .tools', 720, tapped)); });
  for (const [n, on] of [[dBolts, '.top .hp .bolts'], [dLife, '.top .hp > b']] as const) {
    const to = document.querySelector(on);
    if (!n || !to) continue;
    const a = to.getBoundingClientRect(), e = el('b', `delta ${n > 0 ? 'more' : 'less'}`, `${n > 0 ? '+' : '−'}${Math.abs(n)}`);
    e.style.left = `${a.left + a.width / 2}px`;
    e.style.top = `${a.bottom + 4}px`;
    all.append(e);
    to.animate([{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], { duration: 320 });
  }
  setTimeout(() => { all.remove(); if (layer === all) layer = null; }, (2700 + stay) * k + 200);
}
