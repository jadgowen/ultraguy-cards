// FLIPSIDE, played: who against, which five, the table, and what changes hands after. The rules are src/flipside/rules.ts,
// everybody's cards players.ts, what they say words.ts. (How it looks: src/flipside.css)
import '../flipside.css';
import { CARDS, CARD_IDS, type CardId, ELEMENT_LOOK, type Element, oneOnly, pip } from '../flipside/cards';
import { CUP_NEEDS, type Cup, type Entrant, ROUNDS, cupPrize, cupRules, cupWon, nextRound, roundOf, startCup, yourMatch } from '../flipside/cup';
import { HAND, PLAYERS, PLAYER_IDS, type PlayerId, about, albumFull, allYours, anyFive, bestFive, fromDot, gain, handOf, holds, lastFive, lose, played, tallyOf, topUp, whoHas } from '../flipside/players';
import { type Result, type Rule, type Side, type Table, type Trade, type Turned, again, beside, deal, direct, lift, over, picks, put, result, score, think, turns, worth } from '../flipside/rules';
import { FIRST_CARDS, HOW_TO, PATTER, RULE_WORDS, TOPPED_UP, TRADE_WORDS } from '../flipside/words';
import { flip as cards, saveFlip } from '../save';
import { figure, portrait, strike } from './art';
import { button, el } from './dom';
import { Fx, calm } from './fx';
import { overlay } from './screens';
import { sfx } from './sound';

/** Where it's put up, and the way out. */
export interface Host { put(screen: string, e: HTMLElement): void; leave(): void }
let host: Host, cup: Cup | null = null, last: PlayerId | null = null, game: Game | null = null;
const rng = Math.random;
const any = <T>(a: readonly T[]): T => a[Math.floor(rng() * a.length)];
/** The sky over each of them, top and bottom. */
const SKY: Record<PlayerId, [string, string]> = {
  dot: ['#2f62b4', '#6b4a5e'], pip: ['#1a6a88', '#1c5a58'], coral: ['#0a5a9a', '#0f5f6a'], wick: ['#141f55', '#5c4030'], miles: ['#2a3a88', '#5e4a5a'], reed: ['#2a5a50', '#33503a'],
  plum: ['#4a2a88', '#6a3a62'], mayor: ['#5a2a30', '#5e4522'], percy: ['#8a4aa0', '#74484e'], rivet: ['#3a2a50', '#6a3a2a'], cull: ['#05060c', '#2a3354'],
};
const MARK: Record<Element, string> = {
  spark: 'M8 -48 L-30 8 L-4 8 L-12 48 L30 -12 L4 -12 Z', fire: 'M2 -50 C10 -26 34 -14 34 14 C34 36 18 48 0 48 C-18 48 -34 36 -34 14 C-34 0 -24 -8 -18 -20 C-14 -10 -8 -8 -4 -12 C2 -20 -4 -34 2 -50 Z',
  water: 'M0 -50 C14 -24 34 -4 34 16 A34 34 0 0 1 -34 16 C-34 -4 -14 -24 0 -50 Z', wind: 'M-44 -10 H14 C32 -10 32 -36 14 -36 C4 -36 0 -28 2 -22 M-44 10 H28 C48 10 48 38 28 38 C16 38 12 30 14 22 M-34 30 H-2',
  stone: 'M-20 -40 L22 -42 L46 -4 L26 40 L-24 42 L-46 2 Z', ink: 'M0 -46 C14 -46 14 -28 26 -28 C44 -30 48 -8 34 0 C50 12 34 34 20 26 C16 46 -10 50 -12 28 C-30 40 -48 22 -32 6 C-50 -6 -38 -30 -20 -24 C-14 -30 -12 -46 0 -46 Z',
};
const mark = (e: Element): string => `<svg class="elem${e === 'wind' ? ' strokes' : ''}" viewBox="-56 -56 112 112" role="img" aria-label="${ELEMENT_LOOK[e].name}" style="--e:${ELEMENT_LOOK[e].colour}"><path d="${MARK[e]}"/></svg>`;

/** Whose it is: 0 you, 1 them, 2 nobody's. */
type Whose = Side | 2;
const said = (id: CardId): string => `${CARDS[id].name}, level ${CARDS[id].level}. Top ${pip(CARDS[id].sides[0])}, right ${pip(CARDS[id].sides[1])}, bottom ${pip(CARDS[id].sides[2])}, left ${pip(CARDS[id].sides[3])}`;
function face(id: CardId, whose: Whose, unknown = false): string {
  const c = CARDS[id];
  if (unknown) return `<div class="fc o2 unknown">${portrait(id)}<b class="q">?</b></div>`;
  return `<div class="fc o${whose}">${portrait(id)}<div class="nums">${c.sides.map((n) => `<b class="${n > 9 ? 'ace' : ''}">${pip(n)}</b>`).join('')}</div>${c.element ? mark(c.element) : ''}<div class="plate"><span class="${c.name.length > 10 ? 'long' : ''}">${c.name}</span><i class="lv${oneOnly(id) ? ' one' : ''}" style="--n:${c.level}"></i></div></div>`;
}
const BACK = '<div class="fc back"><span>UG</span></div>';
const cardEl = (id: CardId, whose: Whose): HTMLElement => { const e = el('div', 'fcard', face(id, whose)); e.setAttribute('role', 'img'); e.setAttribute('aria-label', said(id)); return e; };
/** A card that's a button. */
function cardButton(id: CardId, whose: Whose, go: () => void, cls = ''): HTMLButtonElement {
  const b = button(face(id, whose), `fcard ${cls}`, go);
  b.setAttribute('aria-label', said(id));
  return b;
}
const chips = (rules: readonly Rule[], trade: Trade | null): string => `<div class="chips">${rules.map((r) => `<i>${RULE_WORDS[r][0]}</i>`).join('')}${trade ? `<i class="trade">${TRADE_WORDS[trade][0]}</i>` : ''}</div>`;
/** What they're playing by, in full. */
const chipWords = (rules: readonly Rule[], trade: Trade | null): string => `<ul class="house">${[...rules.map((r) => RULE_WORDS[r]), ...(trade ? [TRADE_WORDS[trade]] : [])].map(([n, w]) => `<li><b>${n}</b> ${w}</li>`).join('')}</ul>`;
const page = (cls: string, title: string, sub = ''): HTMLElement => { const s = el('div', `screen fs ${cls}`); s.append(el('div', 'head', `<h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}`)); return s; };
const buttons = (...b: HTMLElement[]): HTMLElement => { const r = el('div', 'buttons'); r.append(...b); return r; };
const focus = (e: HTMLElement | null): void => e?.focus({ preventScroll: true });

// --- The pages ---

export function openFlipside(h: Host): void {
  host = h;
  cup = null;
  const first = !cards.begun;
  topUp(cards);
  saveFlip();
  players();
  if (first) overlay('DOT’S TABLE', (box) => box.append(el('div', 'f-saying', portrait('dot') + `<div>${FIRST_CARDS.map((p) => `<p>${p}</p>`).join('')}</div>`), row(cards.seen)), 'SIT DOWN');
}
const row = (ids: readonly CardId[], whose: Whose = 0): HTMLElement => { const r = el('div', 'spoils'); r.append(...ids.map((id) => cardEl(id, whose))); return r; };
const leave = (): void => { game = null; cup = null; host.leave(); };

function players(): void {
  game = null;
  if (cup) { bracket(); return; }
  const s = page('players', 'FLIPSIDE', `Who’s playing? You’ve found ${cards.seen.length} of ${CARD_IDS.length} cards.`), grid = el('div', 'rivals'), here = about(cards);
  for (const id of here) {
    const w = PLAYERS[id], t = tallyOf(cards, id), n = holds(cards, id).length;
    const b = button(`${portrait(id)}<div><h4>${w.name}${t.won || t.lost || t.drew ? '' : ' <small class="new">NEW</small>'}</h4><p>${PATTER[id].blurb}</p>${chips(w.rules, w.trade)}<p class="tally">${t.won || t.lost || t.drew ? `Won ${t.won}, lost ${t.lost}${t.drew ? `, drew ${t.drew}` : ''}` : 'Not played yet'}${n ? ` <b>★ Has ${n} rare one${n > 1 ? 's' : ''}</b>` : ''}</p></div>`, `rival${id === last ? ' latest' : ''}`, () => { last = id; sfx('select', 0.4); sit(id); });
    b.style.setProperty('--c', CARDS[id].colour);
    grid.append(b);
  }
  if (here.length < PLAYER_IDS.length) grid.append(el('div', 'rival more', `<b class="q">?</b><div><h4>SOMEBODY ELSE</h4><p>Beat somebody you haven’t beaten yet, and another turns up. ${PLAYER_IDS.length - here.length} to come.</p></div>`));
  const c = button(`THE TUESDAY CUP${cards.cups ? ` ★ ${cards.cups}` : ''}<small>${here.length >= CUP_NEEDS ? 'Eight of you, knocked out' : `When there’s ${CUP_NEEDS} of them to play`}</small>`, 'plain', () => { cup = startCup(about(cards), rng); sfx('ready', 0.6); bracket(); });
  c.disabled = here.length < CUP_NEEDS;
  s.append(grid, buttons(c, button('THE ALBUM', 'plain', album), button('HOW IT GOES', 'plain', rules)), button('BACK', 'plain', leave));
  host.put('flip-players', s);
}
/** On to a game with them: by way of picking five, unless it's RANDOM. */
function sit(who: PlayerId): void {
  if ((cup ? cupRules(who) : PLAYERS[who].rules).includes('random')) begin(who, anyFive(cards, rng)); else hand(who);
}

function hand(who: PlayerId): void {
  const w = PLAYERS[who], chosen = lastFive(cards), trade = cup ? null : w.trade, by = cup ? cupRules(who) : w.rules;
  const s = page('pick', `AGAINST ${w.name}`, cup ? `${ROUNDS[roundOf(cup)]}. Pick five.` : 'Pick five.'), five = el('div', 'five'), grid = el('div', 'f-mine');
  const go = button('DEAL', 'main', () => { if (chosen.length === HAND) begin(who, chosen); });
  const tiles = new Map<CardId, HTMLButtonElement>();
  const show = (): void => {
    five.replaceChildren(...Array.from({ length: HAND }, (_, i) => (chosen[i] ? cardButton(chosen[i], 0, () => { chosen.splice(i, 1); sfx('whoosh', 0.3, 1.2); show(); }) : el('div', 'fcard empty'))));
    for (const [id, b] of tiles) {
      const n = chosen.filter((c) => c === id).length, have = cards.have[id] ?? 0;
      b.classList.toggle('in', n > 0);
      b.classList.toggle('used', n >= have);
      b.querySelector('.f-left')!.textContent = have > 1 ? `×${have - n}` : '';
      b.setAttribute('aria-pressed', String(n > 0));
    }
    go.disabled = chosen.length < HAND;
  };
  for (const id of new Set(allYours(cards))) {
    const b = cardButton(id, 0, () => {
      const at = chosen.lastIndexOf(id), n = chosen.filter((c) => c === id).length;
      // In, if there's room and there's another of it; or out
      if (chosen.length < HAND && n < (cards.have[id] ?? 0)) { chosen.push(id); sfx('whoosh', 0.35, 1.7); } else if (at >= 0) { chosen.splice(at, 1); sfx('whoosh', 0.3, 1.2); } else { sfx('deflect', 0.3); five.animate([{ translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 160); }
      show();
    }, 'pickable-card');
    b.append(el('b', 'f-left'));
    tiles.set(id, b);
    grid.append(b);
  }
  show();
  s.append(five, buttons(go, button('BEST FIVE', 'plain', () => { chosen.splice(0, HAND, ...bestFive(cards)); sfx('whoosh', 0.35, 1.7); show(); }), button('BACK', 'plain', players)), el('div', 'f-by', chipWords(by, trade)), grid);
  host.put('flip-hand', s);
  if (!go.disabled) focus(go);
}

function album(): void {
  const s = page('album', 'THE ALBUM', `${cards.seen.length} of ${CARD_IDS.length} found.${cards.cups ? ` ${cards.cups} Tuesday Cup${cards.cups > 1 ? 's' : ''} won.` : ''}`), grid = el('div', 'f-mine');
  for (const id of CARD_IDS) {
    const seen = cards.seen.includes(id), b = button(face(id, cards.have[id] ? 0 : 2, !seen), `fcard${cards.have[id] ? '' : ' none'}`, () => tell(id));
    b.setAttribute('aria-label', seen ? said(id) : `Not found yet, level ${CARDS[id].level}`);
    grid.append(b);
  }
  s.append(grid, button('BACK', 'plain', players));
  host.put('flip-album', s);
}
function tell(id: CardId): void {
  const c = CARDS[id], seen = cards.seen.includes(id), who = whoHas(cards, id), n = cards.have[id] ?? 0, met = (w: PlayerId) => about(cards).includes(w);
  const likes = PLAYER_IDS.filter((w) => met(w) && c.level >= PLAYERS[w].pile[0] && c.level <= PLAYERS[w].pile[1]).map((w) => PLAYERS[w].name);
  const where = oneOnly(id) ? (who && met(who) ? `One of a kind. ${PLAYERS[who].name} has it.` : 'One of a kind. Somebody you haven’t met has it.') : likes.length ? `${likes.join(', ')} might play it.` : 'Nobody you’ve met plays ones this good.';
  overlay(seen ? c.name : 'NOT FOUND YET', (box) => {
    const e = el('div', 'fcard shown', face(id, n ? 0 : 2, !seen));
    box.append(e, el('div', 'f-told', `${seen ? `<p>${c.about}</p>` : ''}<p class="note">Level ${c.level}${seen && c.element ? `, ${ELEMENT_LOOK[c.element].name}` : ''}. ${n ? (oneOnly(id) ? 'The only one, and it’s yours.' : `You’ve got ${n}.`) : where}</p>`));
  });
}
function rules(): void {
  overlay('HOW IT GOES', (box) => box.append(el('div', 'help f-how', `<ol>${HOW_TO.map((h) => `<li>${h}</li>`).join('')}</ol><h3>HOUSE RULES</h3><p>Everybody has their own.</p>${chipWords(Object.keys(RULE_WORDS) as Rule[], null)}<h3>WHAT THE WINNER GETS</h3>${`<ul class="house">${Object.values(TRADE_WORDS).map(([n, w]) => `<li><b>${n}</b> ${w}</li>`).join('')}</ul>`}`)));
}

/** The Cup's page: who's playing who, who's gone through, and you next. */
function bracket(): void {
  game = null;
  const c = cup!, who = yourMatch(c), name = (e?: Entrant) => (!e ? '' : e === 'you' ? 'YOU' : PLAYERS[e].name), top = c.rounds[3]?.[0];
  const s = page('cup', 'THE TUESDAY CUP', cupWon(c) ? 'It’s yours!' : top ? `${name(top)} wins it${top === 'mayor' ? ', and won’t stop saying so' : ''}.` : 'Eight of you. Nobody keeps anybody’s cards, and no draws.'), draw = el('div', 'f-draw');
  for (let r = 0; r < 4; r++) {
    const col = el('div', 'col', `<h4>${ROUNDS[r] ?? 'THE CUP'}</h4>`);
    for (let i = 0; i < 8 >> r; i++) {
      const e = c.rounds[r]?.[i], on = c.rounds[r + 1];
      col.append(el('div', `slot${!e ? ' none' : ''}${e === 'you' ? ' me' : ''}${e && on && !on.includes(e) ? ' out' : ''}${r === 3 && e ? ' top' : ''}`, `${e ? portrait(e === 'you' ? 'ultraguy' : e) : ''}<span>${name(e)}</span>`));
    }
    draw.append(col);
  }
  const shut = () => { cup = null; players(); };
  s.append(draw);
  const go = who ? button(`PLAY ${name(who)}`, 'main', () => sit(who)) : button('BACK TO THE TABLE', 'main', shut);
  s.append(buttons(go, ...(who ? [button('PULL OUT', 'plain', shut)] : [])));
  if (who) s.append(el('div', 'f-by', chipWords(cupRules(who), null)));
  host.put('flip-cup', s);
  focus(go);
}

// --- The game ---

class Game {
  readonly root = el('div', 'flipside');
  private table!: Table;
  private readonly fx = new Fx();
  private readonly cells: HTMLButtonElement[] = [];
  private readonly hands = [el('div', 'hand-of you-hand'), el('div', 'hand-of their-hand')] as const;
  private readonly marks: [HTMLElement, HTMLElement];
  private readonly bubble = el('div', 'f-says');
  private readonly shouted = el('div', 'shout');
  private readonly line = el('p', 'line');
  private readonly you = el('div', 'body-of me', figure('ultraguy'));
  private readonly them: HTMLElement;
  private step: 'busy' | 'you' | 'over' = 'busy';
  /** The one of yours that's picked up (-1: none). */
  private up = -1;
  private redone = 0;
  private hush = 0;
  private drag: { card: number; x: number; y: number; id: number; ghost: HTMLElement | null } | null = null;
  private dragged = false;

  constructor(readonly who: PlayerId, private readonly dealt: [CardId[], CardId[]]) {
    const w = PLAYERS[who], [top, low] = SKY[who];
    this.root.style.setProperty('--top', top);
    this.root.style.setProperty('--low', low);
    this.root.style.setProperty('--c', CARDS[who].colour);
    this.them = el('div', 'body-of it', portrait(who));
    const tag = (cls: string, face: string, name: string) => { const t = el('div', `tag ${cls}`, `${portrait(face)}<b>${name}</b>`), n = el('i', '', '5'); t.append(n); return [t, n] as const; };
    const [mine, a] = tag('mine-tag', 'ultraguy', 'YOU'), [theirs, b] = tag('their-tag', who, w.name);
    this.marks = [a, b];
    theirs.append(this.bubble);
    this.bubble.setAttribute('role', 'status');
    const grid = el('div', 'table'), by = cup ? cupRules(who) : w.rules, top_ = el('div', 'rail');
    for (let i = 0; i < 9; i++) {
      const c = button('', 'cell', () => this.cell(i));
      c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.aim(i); });
      c.addEventListener('pointerleave', () => this.aim(-1));
      c.addEventListener('focus', () => { if (c.matches(':focus-visible')) this.aim(i); });
      c.addEventListener('blur', () => this.aim(-1));
      this.cells.push(c);
      grid.append(c);
    }
    top_.append(button(chips(by, cup ? null : w.trade), 'by-rules', () => overlay(cup ? 'IN THE CUP' : `${w.name}’S RULES`, (box) => box.append(el('div', 'help', chipWords(by, cup ? null : w.trade))))), button('LEAVE', 'plain', () => this.quit()));
    this.root.append(top_, this.them, theirs, this.hands[1], grid, mine, this.hands[0], this.you, this.line, this.shouted, this.fx.layer);
    this.root.addEventListener('pointermove', this.move);
    this.root.addEventListener('pointerup', this.drop);
    this.root.addEventListener('pointercancel', () => this.letGo());
    addEventListener('keydown', this.key);
    this.table = deal(dealt[0], dealt[1], by, rng);
  }
  /** Still the one that's on, and still up? */
  private get on(): boolean { return game === this && this.root.isConnected; }
  private after(ms: number, run: () => void): void { setTimeout(() => { if (this.on) run(); }, ms); }

  start(): void { this.say(any(PATTER[this.who].hello)); this.lay(); }
  private lay(): void {
    const t = this.table;
    this.step = 'busy';
    this.up = -1;
    t.squares.forEach((e, i) => {
      const c = this.cells[i];
      c.className = 'cell';
      c.innerHTML = e ? mark(e) : '';
      this.name(i);
    });
    this.fan();
    this.score();
    this.hands.forEach((h, s) => [...h.children].forEach((c, i) => {
      if (!calm()) c.animate([{ translate: `0 ${s ? -60 : 60}vh`, rotate: '30deg' }, { translate: '0', rotate: '0deg' }], { duration: 380, delay: i * 90 + s * 45, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' });
      this.after(i * 90 + s * 45, () => sfx('whoosh', 0.2, 1.9));
    }));
    this.after(950, () => {
      this.shout(t.turn ? `${PLAYERS[this.who].name} FIRST` : 'YOU GO FIRST', t.turn ? 'red' : 'blue');
      sfx('ready', 0.45);
      this.after(1000, () => this.next());
    });
  }
  /** Everybody's cards, as they're held. */
  private fan(): void {
    const [mine, theirs] = this.table.hands, open = this.table.rules.includes('open');
    this.hands[0].replaceChildren(...mine.map((id, i) => {
      const b = cardButton(id, 0, () => { if (this.dragged) this.dragged = false; else this.pick(i); });
      b.style.setProperty('--i', String(i));
      b.addEventListener('pointerdown', (e) => { this.dragged = false; if (this.step === 'you' && e.button === 0) this.drag = { card: i, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null }; });
      return b;
    }));
    this.hands[1].replaceChildren(...theirs.map((id, i) => {
      const e = open ? cardEl(id, 1) : el('div', 'fcard', BACK);
      e.style.setProperty('--i', String(i));
      return e;
    }));
  }
  private name(i: number): void {
    const p = this.table.cells[i], e = this.table.squares[i], at = `${['Top', 'Middle', 'Bottom'][Math.floor(i / 3)]} ${['left', 'middle', 'right'][i % 3]}`;
    this.cells[i].setAttribute('aria-label', `${at}: ${p ? `${p.owner ? PLAYERS[this.who].name + '’s' : 'your'} ${said(p.id)}` : `empty${e ? `, ${ELEMENT_LOOK[e].name}` : ''}`}`);
  }
  private score(): void {
    score(this.table).forEach((n, i) => {
      const e = this.marks[i];
      if (e.textContent === String(n)) return;
      e.textContent = String(n);
      e.animate([{ scale: '1.7' }, { scale: '1' }], 260);
    });
  }
  private say(text: string): void {
    clearTimeout(this.hush);
    this.bubble.textContent = text;
    this.bubble.classList.add('on');
    if (!calm()) this.them.animate([{ translate: '0' }, { translate: '0 -10px' }, { translate: '0' }, { translate: '0 -5px' }, { translate: '0' }], 520);
    this.hush = window.setTimeout(() => this.bubble.classList.remove('on'), 1700 + text.length * 45);
  }
  private shout(text: string, cls = ''): void {
    const s = this.shouted;
    s.textContent = text;
    s.className = `shout ${cls}`;
    s.getAnimations().forEach((a) => a.cancel());
    s.animate([{ opacity: 0, scale: '0.5' }, { opacity: 1, scale: '1.12', offset: 0.15 }, { opacity: 1, scale: '1', offset: 0.25 }, { opacity: 1, scale: '1', offset: 0.8 }, { opacity: 0, scale: '1.05' }], { duration: 1250, fill: 'both' });
  }

  private next(): void {
    const t = this.table;
    if (over(t)) { this.finish(); return; }
    this.root.dataset.turn = String(t.turn);
    if (t.turn === 0) {
      this.step = 'you';
      this.hint();
      if (this.root.contains(document.activeElement) || document.activeElement === document.body) focus(this.hands[0].firstElementChild as HTMLElement);
      return;
    }
    this.line.textContent = `${PLAYERS[this.who].name} is thinking.`;
    this.after(550 + rng() * 600, () => { const m = think(t, PLAYERS[this.who].mind, rng); this.go(m.card, m.cell); });
  }
  private hint(): void {
    const id = this.table.hands[0][this.up];
    this.root.classList.toggle('holding', !!id);
    this.line.textContent = this.step !== 'you' ? '' : id ? 'Now tap a square.' : 'Your go. Pick a card.';
  }
  private pick(i: number): void {
    if (this.step !== 'you') return;
    this.up = this.up === i ? -1 : i;
    sfx('select', 0.4, 1.2);
    this.lit();
  }
  private lit(): void {
    [...this.hands[0].children].forEach((c, k) => { c.classList.toggle('held', k === this.up); c.setAttribute('aria-pressed', String(k === this.up)); });
    this.hint();
  }
  private cell(i: number): void {
    if (this.step !== 'you') return;
    if (this.up < 0 || this.table.cells[i]) { sfx('deflect', 0.25); return; }
    this.go(this.up, i);
  }
  /** What it'd do there: a look at the card on the square, and a ring round the ones it'd turn over. */
  private aim(i: number): void {
    for (const c of this.cells) { c.classList.remove('f-would', 'here'); c.querySelector('.f-ghost')?.remove(); }
    const id = this.table.hands[0][this.up];
    if (i < 0 || this.step !== 'you' || !id || this.table.cells[i]) { if (this.step === 'you') this.hint(); return; }
    const c = this.cells[i], would = turns(this.table, i, id, 0), g = el('div', 'fcard f-ghost', face(id, 0)), by = lift(this.table, i, id);
    c.classList.add('here');
    c.append(g);
    for (const q of would) this.cells[q.cell].classList.add('f-would');
    this.line.textContent = `${would.length ? `Turns over ${would.length}.` : 'Turns nothing over.'}${by ? ` ${by > 0 ? '1 up' : '1 down'} on every side here.` : ''}`;
  }

  private readonly move = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
      d.ghost = el('div', 'fcard f-dragging', face(this.table.hands[0][d.card], 0));
      this.root.append(d.ghost);
      this.up = d.card;
      this.lit();
      this.root.setPointerCapture(d.id);
    }
    const r = this.root.getBoundingClientRect();
    d.ghost.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px) translate(-50%, -62%) rotate(-3deg)`;
    const at = this.under(e);
    if (at < 0 || !this.cells[at].classList.contains('here')) this.aim(at);
  };
  private under(e: PointerEvent): number {
    return this.cells.findIndex((c) => { const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
  }
  private letGo(): void { this.drag?.ghost?.remove(); this.drag = null; this.aim(-1); }
  private readonly drop = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.ghost) { this.drag = null; return; }
    const at = this.under(e), from = d.ghost.getBoundingClientRect();
    this.dragged = true;
    setTimeout(() => { this.dragged = false; }, 50);
    this.letGo();
    if (this.step === 'you' && at >= 0 && !this.table.cells[at]) this.go(d.card, at, from); else { this.up = -1; this.lit(); }
  };

  private readonly key = (e: KeyboardEvent): void => {
    if (!this.on) { removeEventListener('keydown', this.key); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.overlay:not(.going)')) return;
    const side = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key), n = this.table.hands[0].length;
    if (e.key === 'Escape') { e.preventDefault(); if (this.up >= 0) { const was = this.up; this.pick(was); focus(this.hands[0].children[was] as HTMLElement); } else this.quit(); return; }
    if (this.step !== 'you') return;
    if (/^[1-5]$/.test(e.key) && Number(e.key) <= n) { this.pick(Number(e.key) - 1); focus(this.up >= 0 ? this.cells[this.free(4)] : null); this.aim(this.up >= 0 ? this.free(4) : -1); return; }
    if (side < 0) return;
    e.preventDefault();
    const now = document.activeElement as HTMLElement, at = this.cells.indexOf(now as HTMLButtonElement);
    if (this.up < 0) {
      const i = [...this.hands[0].children].indexOf(now);
      focus(this.hands[0].children[i < 0 ? 0 : (i + (side === 1 || side === 2 ? 1 : n - 1)) % n] as HTMLElement);
      sfx('select', 0.18, 1.7);
      return;
    }
    // Any empty one that's that way, the nearest first
    const from = at < 0 ? 4 : at, [x, y] = [from % 3, Math.floor(from / 3)], away = (i: number) => Math.abs((i % 3) - x) + Math.abs(Math.floor(i / 3) - y);
    const to = at < 0 ? this.free(4) : this.table.cells.flatMap((c, i) => (c || i === at ? [] : [i])).filter((i) => [Math.floor(i / 3) < y, i % 3 > x, Math.floor(i / 3) > y, i % 3 < x][side]).sort((i, j) => away(i) - away(j) || (beside(from, side) === i ? -1 : 1))[0];
    if (to === undefined) return;
    focus(this.cells[to]);
    this.aim(to);
    sfx('select', 0.18, 1.7);
  };
  private free(first: number): number { return this.table.cells[first] ? this.table.cells.findIndex((c) => !c) : first; }

  /** A card goes down, whoever's it is. */
  private go(card: number, cell: number, from?: DOMRect): void {
    const side = this.table.turn, id = this.table.hands[side][card], start = from ?? this.hands[side].children[card].getBoundingClientRect(), by = lift(this.table, cell, id), done = put(this.table, card, cell);
    this.aim(-1);
    this.step = 'busy';
    this.up = -1;
    this.table = done.table;
    this.root.classList.remove('holding');
    this.line.textContent = '';
    delete this.root.dataset.turn;
    this.fan();
    const c = this.cells[cell], e = el('div', 'fcard', face(id, side));
    if (by) e.append(el('b', `lift ${by > 0 ? 'more' : 'less'}`, by > 0 ? '+1' : '−1'));
    c.classList.add('full');
    c.append(e);
    this.name(cell);
    const to = c.getBoundingClientRect(), dx = start.left + start.width / 2 - to.left - to.width / 2, dy = start.top + start.height / 2 - to.top - to.height / 2, k = start.width / to.width;
    sfx('whoosh', 0.4, 1.3);
    if (!calm()) e.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k})`, zIndex: 9 }, { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 30}px) scale(1.18) rotate(${side ? 5 : -5}deg)`, offset: 0.6 }, { transform: 'none' }], { duration: from ? 190 : 380, easing: 'ease-in' });
    this.after(calm() ? 60 : from ? 190 : 380, () => {
      sfx('land', 0.55, 1.2 + CARDS[id].level * 0.02);
      if (!calm()) c.animate([{ scale: '0.95' }, { scale: '1' }], 120);
      if (CARDS[id].level >= 7) this.fx.ring(c, CARDS[id].colour, 2);
      this.turned(done.turned, side);
    });
  }
  private turned(list: readonly Turned[], side: Side): void {
    const waves = list.length ? Math.max(...list.map((q) => q.wave)) + 1 : 0, each = 430, special = list.find((q) => q.why === 'same' || q.why === 'plus');
    if (list.length && !side) strike(this.you.firstElementChild as HTMLElement, 'attack');
    if (list.length && side) strike(this.you.firstElementChild as HTMLElement, list.length > 1 ? 'hurt' : 'guard');
    for (let w = 0; w < waves; w++) this.after(80 + w * each, () => {
      if (!w && special) { this.shout(special.why === 'same' ? 'SAME!' : 'PLUS!', side ? 'red' : 'blue'); sfx('chargeShot', 0.4, 1.2); }
      if (w) { this.shout(w > 1 ? `COMBO ×${w}!` : 'COMBO!', side ? 'red' : 'blue'); sfx('zap', 0.5, 1 + w * 0.2); }
      sfx('punch', 0.4, 1.4 + w * 0.15);
      for (const q of list.filter((x) => x.wave === w)) this.over(q, side);
    });
    if (list.length > 1 || (list.length && rng() < 0.3)) this.say(any(PATTER[this.who][side ? 'good' : 'ouch']));
    this.after(waves * each + 120, () => this.score());
    this.after(waves * each + 380, () => { strike(this.you.firstElementChild as HTMLElement, 'stand'); this.next(); });
  }
  /** One of them turning over, away from whoever turned it. */
  private over(q: Turned, side: Side): void {
    const c = this.cells[q.cell], e = c.querySelector<HTMLElement>('.fcard')!, down = Math.abs(q.cell - q.from) === 3, r = down ? 'rotateX' : 'rotateY', way = (q.cell > q.from ? 1 : -1) * (down ? -1 : 1);
    const swap = () => { e.querySelector('.fc')!.className = `fc o${side}`; this.name(q.cell); };
    if (calm()) { swap(); return; }
    e.animate([{ transform: `perspective(600px) ${r}(0) scale(1)` }, { transform: `perspective(600px) ${r}(${way * 90}deg) scale(1.18)` }], { duration: 150, easing: 'ease-in' }).finished.then(() => {
      swap();
      e.animate([{ transform: `perspective(600px) ${r}(${-way * 90}deg) scale(1.18)` }, { transform: `perspective(600px) ${r}(0) scale(1)` }], { duration: 190, easing: 'ease-out' });
    }, swap);
    this.fx.scraps(c, 7, side ? '#ff8a78' : '#5fb4ff');
  }

  private finish(): void {
    let r = result(this.table);
    this.step = 'over';
    delete this.root.dataset.turn;
    if (r === 'drew' && this.table.rules.includes('sudden') && this.redone < 4) {
      this.redone++;
      this.shout('SUDDEN DEATH', 'gold');
      sfx('glitch', 0.5);
      this.after(1400, () => { this.table = again(this.table, rng); this.lay(); });
      return;
    }
    // (Nothing's a draw in the Cup: still level after all that, it's a coin)
    if (r === 'drew' && cup) { r = rng() < 0.5 ? 'won' : 'lost'; this.say(r === 'won' ? 'Heads! That’s you, love.' : 'Tails! Oh, hard luck.'); }
    this.shout(r === 'won' ? 'YOU WIN!' : r === 'lost' ? 'YOU LOSE' : 'A DRAW', r === 'won' ? 'gold' : r === 'lost' ? 'red' : '');
    sfx(r === 'won' ? 'checkpoint' : r === 'lost' ? 'die' : 'door', r === 'lost' ? 0.3 : 0.7);
    if (r === 'won') { strike(this.you.firstElementChild as HTMLElement, 'win'); this.fx.confetti(); } else if (r === 'lost') strike(this.you.firstElementChild as HTMLElement, 'hurt');
    this.after(1700, () => settle(this.who, this.dealt, this.table, r, false));
  }
  private quit(): void {
    if (this.step === 'over') return;
    const name = PLAYERS[this.who].name;
    overlay('LEAVE THE TABLE?', (box, shut) => box.append(el('p', 'note', cup ? `${name} goes through, and you’re out of the Cup.` : `That’s a win for ${name}, and they’ll take a card.`), button('GIVE UP', 'plain bad', () => { shut(); if (this.on && this.step !== 'over') { this.step = 'over'; settle(this.who, this.dealt, this.table, 'lost', true); } })), 'KEEP PLAYING');
  }
}

function begin(who: PlayerId, five: readonly CardId[]): void {
  cards.hand = [...five];
  saveFlip();
  game = new Game(who, [[...five], handOf(cards, who, rng)]);
  host.put('flip-game', game.root);
  game.start();
}

// --- After ---

interface End { title: string; sub: string; who: PlayerId; says: string; got: CardId[]; gone: CardId[]; extra: string[]; pick?: { from: CardId[]; n: number; done(got: CardId[]): void } }
function end(p: End): void {
  const s = page('settled', p.title, p.sub);
  s.append(el('div', 'f-saying', `${portrait(p.who)}<div><b>${PLAYERS[p.who].name}</b><p>${p.says}</p></div>`));
  let first: HTMLElement | null = null;
  if (p.pick) {
    const { from, n, done } = p.pick, took = new Set<number>(), row = el('div', 'spoils'), note = el('p', 'take', n > 1 ? `Take ${n}.` : 'Take one.');
    // (One tap picks; it's yours when you say so)
    const ok = button('TAKE IT', 'main', () => done([...took].map((k) => from[k])));
    ok.disabled = true;
    const tiles = from.map((id, i) => cardButton(id, 1, () => {
      if (took.has(i)) took.delete(i); else { if (took.size === n) took.delete([...took][0]); took.add(i); }
      tiles.forEach((b, k) => { b.classList.toggle('in', took.has(k)); b.setAttribute('aria-pressed', String(took.has(k))); });
      sfx('select', 0.4, 1.2);
      ok.disabled = took.size < n;
      note.textContent = took.size < n ? `Take ${n - took.size}${took.size ? ' more' : ''}.` : [...took].map((k) => CARDS[from[k]].name).join(', ');
    }, 'pickable-card'));
    tiles.forEach((b, k) => { if (!cards.seen.includes(from[k])) b.append(el('b', 'f-left fresh', 'NEW')); });
    row.append(...tiles);
    if (n > 1) ok.textContent = 'TAKE THEM';
    s.append(note, row, buttons(ok));
    first = tiles[0];
  }
  if (p.got.length) s.append(el('p', 'take', 'Yours now'), row(p.got));
  if (p.gone.length) s.append(el('p', 'take', `Gone to ${PLAYERS[p.who].name}`), row(p.gone, 1));
  s.append(...p.extra.map((x) => el('p', 'f-extra', x)));
  if (!p.pick) {
    first = cup ? button('THE DRAW', 'main', bracket) : button('AGAIN', 'main', () => sit(p.who));
    s.append(buttons(first, ...(cup ? [] : [button('SOMEBODY ELSE', 'plain', players)])));
  }
  host.put('flip-end', s);
  focus(first);
}

/** What it was worth, and to whom. */
function settle(who: PlayerId, dealt: readonly [CardId[], CardId[]], table: Table, r: Result, gaveUp: boolean): void {
  game = null;
  const p = PLAYERS[who], [a, b] = score(table), sub = gaveUp ? '' : `${a} to ${b}`, says = gaveUp ? any(PATTER[who].good) : any(PATTER[who][r]);
  if (cup) { cupSettle(who, r === 'won', sub); return; }
  const knew = holds(cards, who), here = about(cards), full = albumFull(cards), got: CardId[] = [], gone: CardId[] = [], extra: string[] = [];
  const present = played(cards, who, r, rng), third = gaveUp ? null : fromDot(cards, rng);
  const take = (id: CardId) => { if (gain(cards, id)) got.push(id); }, give = (id: CardId) => { lose(cards, id, who); gone.push(id); };
  const best = (ids: readonly CardId[]) => [...ids].sort((x, y) => worth(y) - worth(x));
  const title = gaveUp ? 'YOU GAVE UP' : r === 'won' ? 'YOU WIN' : r === 'lost' ? 'YOU LOSE' : 'A DRAW';
  const done = (): void => {
    if (present) { got.push(present); extra.push(`Your first win over ${p.name}, so Dot’s given you <b>${CARDS[present].name}</b>.`); }
    if (third) { got.push(third); extra.push(`Dot’s got something for you every third game: <b>${CARDS[third].name}</b>.`); }
    for (const w of about(cards)) if (!here.includes(w)) extra.push(`<b>${PLAYERS[w].name}</b> wants a game.`);
    // Their own card comes out, once you've beaten them often enough
    if (r === 'won' && !knew.includes(p.own.id) && holds(cards, who).includes(p.own.id)) extra.push(`${p.name} will play <b>${CARDS[p.own.id].name}</b> from now on.`);
    if (!full && albumFull(cards)) extra.push('<b>The album’s full!</b> All 66 of them.');
    if (topUp(cards).length) extra.push(`${TOPPED_UP}.`);
    saveFlip();
    if (got.length) sfx('pickup', 0.7);
    end({ title, sub, who, says, got, gone, extra });
  };
  if (p.trade === 'direct' && !gaveUp) {
    const d = direct(table, dealt);
    d.yours.forEach(take);
    d.theirs.forEach(give);
    done();
    return;
  }
  const n = gaveUp ? 1 : r === 'drew' ? 0 : picks(p.trade, table);
  if (r === 'won' && n < HAND) {
    saveFlip(); // (before you've picked: shut the window now, and you've still won)
    end({ title, sub, who, says, got: [], gone: [], extra: [], pick: { from: best(dealt[1]), n, done: (ids) => { ids.forEach(take); done(); } } });
    return;
  }
  if (r === 'won') dealt[1].forEach(take);
  else if (r === 'lost') best(dealt[0]).slice(0, n).forEach(give);
  done();
}
/** A game of the Cup's done: nobody's cards change hands. On, or out; or that's it, you've won it. */
function cupSettle(who: PlayerId, won: boolean, sub: string): void {
  const c = cup!, round = roundOf(c), got: CardId[] = [], extra: string[] = [], full = albumFull(cards);
  nextRound(c, won, cards, rng);
  const all = cupWon(c);
  if (all) {
    const card = cupPrize(cards, rng);
    cards.cups++;
    gain(cards, card);
    got.push(card);
    if (cards.cups > 1) extra.push(`That’s ${cards.cups} Cups now.`);
    if (!full && albumFull(cards)) extra.push('<b>The album’s full!</b> All 66 of them.');
    sfx('checkpoint', 0.9);
  }
  saveFlip();
  end({ title: all ? 'THE TUESDAY CUP IS YOURS' : won ? 'YOU’RE THROUGH' : 'OUT OF THE CUP', sub: `${ROUNDS[round]}${sub ? `, ${sub}` : ''}`, who, says: any(PATTER[who][won ? 'ouch' : 'good']), got, gone: [], extra });
}
