// A card, as it's seen: two faces, back to back, that really do turn over.
import { type Card, CARDS, type Side, backOf, frontOf } from '../game/cards';
import { GLOSSARY, type Words, describe } from '../game/words';
import { MATCHES, matchOf } from '../game/matches';
import { art, icon } from './art';
import { el } from './dom';

const KIND = { attack: 'ATTACK', skill: 'SKILL', power: 'POWER', blank: '' } as const;
/** The words with a meaning, and the numbers that have changed, picked out. */
export const marked = (t: string): string => t
  .replace(/\{([+-])(\d+)\}/g, (_, s: string, n: string) => `<b class="${s === '+' ? 'up' : 'down'}">${n}</b>`)
  .replace(new RegExp(`\\b(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g'), '<em>$1</em>');

/** More words than this, and they're set smaller. */
const LONG = 66;
export function faceHtml(s: Side, w: Words = {}, other?: Side): string {
  const words = describe(s, w);
  return `<div class="cost">${s.cost}</div><div class="name">${s.name}</div><div class="art">${art(s.art)}</div>`
    + `<div class="text${words.replace(/[{}+]/g, '').length > LONG ? ' long' : ''}"><span>${marked(words)}</span></div><div class="foot"><span>${KIND[s.kind]}</span>${other ? `<span class="other">↻ ${other.name}</span>` : ''}</div>`;
}
/** What holds the two sides of a match together. (Nothing, if it isn't one) */
export function clasp(c: Card): string {
  const m = matchOf(c.id, c.back);
  return m ? `<div class="clasp" title="A match: ${MATCHES[m].name}">${icon('pair')}</div>` : '';
}
export interface CardEl extends HTMLDivElement { front: HTMLDivElement; rear: HTMLDivElement }
export function cardEl(c: Card, over = false): CardEl {
  const e = el('div', 'card') as unknown as CardEl;
  const inner = el('div', 'inner');
  e.front = el('div'); e.rear = el('div');
  inner.append(e.front, e.rear);
  e.append(inner);
  e.classList.toggle('over', over);
  paint(e, c);
  return e;
}
export function paint(e: CardEl, c: Card, w: Words = {}): void {
  const f = frontOf(c), b = backOf(c);
  const set = (d: HTMLElement, cls: string, html: string) => { if (d.className !== cls) d.className = cls; if (d.dataset.html !== html) { d.innerHTML = html; d.dataset.html = html; } };
  const m = clasp(c);
  set(e.front, `face front k-${f.kind} r-${CARDS[c.id].rarity}${c.fine ? ' fine' : ''}${m && ' matched'}`, faceHtml(f, w, b) + m);
  set(e.rear, `face rear k-${b.kind}${m && ' matched'}`, faceHtml(b, { ...w, rear: true }, f) + m);
}
/** One side of one, by itself: what's on offer. */
export function sideEl(s: Side, cls: string): HTMLDivElement {
  const e = el('div', 'card'), inner = el('div', 'inner');
  inner.append(el('div', `face ${cls} k-${s.kind}`, faceHtml(s)));
  e.append(inner);
  return e;
}
/** What the words on these mean. */
export function meanings(...sides: Side[]): string {
  const said = sides.map((s) => describe(s)).join(' ');
  return Object.entries(GLOSSARY).filter(([w]) => new RegExp(`\\b${w}\\b`).test(said)).map(([w, m]) => `<p><em>${w}</em> ${m}</p>`).join('');
}
