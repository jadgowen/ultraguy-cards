// Everything that isn't a fight: the title, the way there, what you've won, DOT'S, and how it ended.
import { BACKS, type BackId, CARDS, type Card, type Held, type CardId, type Side, backOf, frontOf } from '../game/cards';
import { type Choice, EVENTS, canChoose, cardsFor, decide } from '../game/events';
import type { HeroId } from '../game/heroes';
import { ENEMIES } from '../game/enemies';
import { type Node, type Run, canDraw, drawBack, eat, go, goHome, moveOn, nodeAt, orange, rowOf, rubOut, takeCard, takeTool, travel, ways, backPrice, lookAgain, rubPrice, buyCard, buyTool, cardPrice, toolPrice, buySticker, stickerPrice, swapSticker } from '../game/run';
import { ACTS, PLACES } from '../game/places';
import { GLOSSARY, describe } from '../game/words';
import { POCKETS, STICKERS, type StickerId } from '../game/stickers';
import { TOOLS, type ToolId } from '../game/tools';
import { keep, kept } from '../save';
import { art, icon, portrait } from './art';
import { drift } from './fx';
import { cardEl, faceHtml, marked, meanings, sideEl } from './cardView';
import { button, el } from './dom';
import { sfx, toggle } from './sound';

export const standing = (who: string): HTMLElement => { const d = el('div'); d.innerHTML = portrait(who, 'hero'); return d.firstElementChild as HTMLElement; };

/** Something over the top of everything. Shut by its button, Esc, or a tap outside it. */
export function overlay(title: string, fill: (box: HTMLElement, shut: () => void) => void, close = 'CLOSE'): () => void {
  const o = el('div', 'overlay'), box = el('div', 'box'), body = el('div', 'inside');
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); shut(); } };
  const shut = () => { o.remove(); removeEventListener('keydown', key, true); };
  addEventListener('keydown', key, true);
  o.addEventListener('click', (e) => { if (e.target === o) shut(); });
  box.append(el('h2', '', title), body, button(close, 'plain', shut));
  o.append(box);
  fill(body, shut);
  document.getElementById('app')!.append(o);
  return shut;
}

/** Both sides of a card, side by side. */
export function bothSides(c: Card): void {
  const f = frontOf(c), b = backOf(c);
  overlay('BOTH SIDES', (box) => {
    const row = el('div', 'both');
    for (const [label, s, cls] of [['FRONT', f, `front r-${CARDS[c.id].rarity}${c.fine ? ' fine' : ''}`], ['BACK', b, 'rear']] as const) { const d = el('div', 'one', `<h3>${label}</h3>`); d.append(sideEl(s, cls)); row.append(d); }
    box.append(row, el('div', 'meanings', meanings(f, b)));
  });
}
function grid(cards: readonly (Card | Held)[], tap: (c: Card) => void, can: (c: Card) => boolean = () => true, /** Fronts as they'd be with this on the back. */ with_?: BackId): HTMLElement {
  const g = el('div', 'grid');
  for (const c of cards) {
    const b = el('button', 'pickable');
    b.type = 'button';
    b.disabled = !can(c);
    b.setAttribute('aria-label', `${CARDS[c.id].front.name}, back: ${backOf(c).name}`);
    const e = cardEl(c, 'over' in c && c.over);
    if (with_ && can(c)) e.front.innerHTML = faceHtml(frontOf({ ...c, back: with_ }), {}, backOf(c));
    b.append(e);
    b.addEventListener('click', () => tap(c));
    g.append(b);
  }
  return g;
}
export function showCards(title: string, cards: readonly (Card | Held)[]): void {
  overlay(title, (box) => {
    box.append(el('p', 'note', cards.length ? 'Tap one to see both sides.' : 'Nothing here.'), grid(cards, bothSides));
  });
}

export function help(): void {
  overlay('HOW TO PLAY', (box) => {
    box.append(el('div', 'help', `
      <p><b>Every card has two sides.</b> Play it, and it turns over: next time you draw it, you get the other side.</p>
      <p><b>The backs start out BLANK</b>, and a blank hardly does anything. Win fights, and draw something better on them.</p>
      <p>You've 3 energy a turn. A card's cost is in its corner. What they're about to do is over their heads: tap one to read it. The red number by your life is what it'd cost you to end your turn as things stand.</p>
      <p>Tap a card, then who it's for; or tap it again; or drag it there. The strip along the bottom of a card says what's on its other side.</p>
      <p>Fights pay in bolts. RIVET takes bolts for cards, backs, and <b>tools</b>: rules that last the whole run. Your tools are along the top: tap them to see what they do.</p>
      <p><b>Stickers</b> work once. You find them after fights, and can carry three. In a fight, tap one to see what it does, and again to peel it off. It costs no energy.</p>
      <p>Some fights come with a <b>dare</b>. Do it, and win, and it pays. Nothing happens if you don't.</p>
      <p>One place after another, each with a lieutenant at the end of it. Lose, and it's back to the start with a clean deck.</p>
      <p><b>Some of them play tricks on your cards.</b> FRONTS GLANCE OFF means a card's front only does half; so turn it over. PINNED cards don't turn over when they're played. Tap anybody to see what they're up to.</p>
      <p><b>But not from nothing.</b> Every run earns INK, won or lost. Spend it at the DRAWING BOARD on things that last: upgrades, and neighbours who bring new cards with them. THE BOOK has everything there is to do.</p>
      <p>Two saves? THE BOOK, right at the bottom, can move your game from one browser to another.</p>
      <p class="keys">On a keyboard: 1 to 0 pick a card, Enter plays it, left and right choose who at, S picks a sticker, E ends your turn.</p>
      <p>It plays with no signal, once you've had it open. On a phone, add it to your home screen, and it gets the whole of the screen.</p>`), el('div', 'meanings', meanings(...Object.values(CARDS).map((c) => c.front), backOf({ uid: 0, id: 'shot', back: null }))));
  });
}
function sounds(box: HTMLElement): void {
  for (const k of ['music', 'sfx'] as const) {
    const say = () => `${k === 'music' ? 'MUSIC' : 'EFFECTS'}: ${kept[k] ? 'ON' : 'OFF'}`;
    const b = button(say(), 'plain', () => { toggle(k); b.textContent = say(); });
    box.append(b);
  }
}
export function menu(leave: () => void, abandon: (() => void) | null): void {
  overlay('PAUSED', (box, shut) => {
    const list = el('div', 'list');
    sounds(list);
    const quick = button(`FIGHTS: ${kept.quick ? 'QUICK' : 'NORMAL SPEED'}`, 'plain', () => { kept.quick = !kept.quick; keep(); quick.textContent = `FIGHTS: ${kept.quick ? 'QUICK' : 'NORMAL SPEED'}`; });
    list.append(quick, button('HOW TO PLAY', 'plain', () => { shut(); help(); }), button('SAVE AND LEAVE', 'plain', () => { shut(); leave(); }));
    if (abandon) {
      const b = button('GIVE UP THIS RUN', 'plain bad', () => { if (b.dataset.sure) { shut(); abandon(); } else { b.dataset.sure = '1'; b.textContent = 'SURE? TAP AGAIN'; } });
      list.append(b);
    }
    box.append(list);
  }, 'BACK TO IT');
}

export interface Doors { start(): void; resume(): void; today: (() => void) | null; odd: (() => void) | null; board(): void; book(): void }
/** `picker`: how deep to go, once there's a choice; `ink` and `can`: what you've got, and how much of the board it'd buy. */
export function title(saved: Run | null, go: Doors, ink: string, can: number, done: number, pickers: HTMLElement[], hero: HeroId): HTMLElement {
  const s = el('div', 'screen title');
  s.append(el('div', 'city'));
  const logo = el('div', 'logo', '<div class="flipper"><h1><span>ULTRAGUY</span></h1></div><h2>DOUBLE SIDED</h2><p>Everything’s got a back now. <br>Most of them are blank.</p>');
  const list = el('div', 'list');
  if (saved) list.append(button(`CONTINUE <small>${saved.map.length ? `${PLACES[saved.place].name}, stop ${Math.max(1, saved.path.length)} of ${saved.map.length}` : 'Just setting out'}, ${saved.fight?.you.hp ?? saved.hp} life</small>`, 'main', go.resume));
  const begin = button(saved ? 'NEW RUN' : 'START', saved ? 'plain' : 'main', () => {
    if (saved && !begin.dataset.sure) { begin.dataset.sure = '1'; begin.innerHTML = 'LOSE THAT RUN? TAP AGAIN'; return; }
    go.start();
  });
  list.append(begin);
  list.append(...pickers);
  if (go.today) {
    const other = el('div', 'pair');
    other.append(button('THE RUN OF THE DAY', 'plain', go.today), ...(go.odd ? [button('ODD RULES', 'plain', go.odd)] : []));
    list.append(other);
  }
  const two = el('div', 'pair'), pair = el('div', 'pair');
  two.append(button(`DRAWING BOARD <small>${ink}${can ? ` <b class="can-buy">${can} to draw</b>` : ''}</small>`, 'plain', go.board), button(`THE BOOK <small>${Math.floor(done * 100)}% finished</small>`, 'plain', go.book));
  list.append(two, button('HOW TO PLAY', 'plain', help));
  sounds(pair);
  list.append(pair);
  s.append(drift(), standing(hero), logo, list);
  return s;
}

/** So many bolts. */
export const bolts = (n: number): string => `<span class="bolts">${icon('bolt')}${n}</span>`;
export const toolEl = (t: ToolId): HTMLElement => el('div', `tool t-${TOOLS[t].tier}`, `<span class="disc">${portrait(TOOLS[t].from)}</span><div><h4>${TOOLS[t].name}</h4><p>${marked(TOOLS[t].text)}</p></div>`);
/** What you've got, up at the top; tap for what they do. */
/** A sticker, and what it does. */
export const stickerEl = (id: StickerId): HTMLElement => el('div', 'tool', `<span class="sticker">${art(STICKERS[id].art)}</span><div><h4>${STICKERS[id].name}</h4><p>${marked(describe(STICKERS[id]))}</p></div>`);
/** Your pockets are full: which one goes? */
function swapFor(r: Run, id: StickerId, done: (drop: number) => void): void {
  overlay(`${STICKERS[id].name}, INSTEAD OF WHICH?`, (box, shut) => box.append(el('p', 'note', 'You can only carry three.'), ...r.stickers.map((s, i) => { const b = button('', 'ware', () => { shut(); done(i); }); b.append(stickerEl(s)); return b; })), 'KEEP THESE');
}
export function toolBar(r: Run): HTMLElement {
  const b = button(!r.tools.length ? r.stickers.map((s) => `<span class="sticker">${art(STICKERS[s].art)}</span>`).join('') : r.tools.map((t) => `<span class="disc" data-tool="${t}" title="${TOOLS[t].name}: ${TOOLS[t].text}">${portrait(TOOLS[t].from)}</span>`).join(''), 'tools', () => overlay(!r.stickers.length ? 'YOUR TOOLS' : r.tools.length ? 'TOOLS AND STICKERS' : 'YOUR STICKERS', (box) => box.append(...r.tools.map(toolEl), ...r.stickers.map(stickerEl), ...(r.stickers.length ? [el('p', 'note', 'Peel a sticker off in a fight, whenever it’s your turn. Each only works once.')] : []))));
  b.setAttribute('aria-label', 'Your tools and stickers');
  return b;
}

/** Who's behind the counter. (RIVET can't be in two places) */
const keeper = (r: Run): string => (r.kit.hero === 'rivet' ? 'pip' : 'rivet');
export const stopName = (n: Node): string => (n.stop === 'rest' ? 'DOT’S' : n.stop === 'shop' ? 'RIVET’S' : n.stop === 'event' ? 'SOMETHING' : n.stop === 'fight' ? n.foes.map((f) => ENEMIES[f].name).join(' + ') : ENEMIES[n.foes[0]].name);
export function map(r: Run, went: () => void): HTMLElement {
  const s = el('div', 'screen map'), box = el('div', 'way'), open = ways(r), next = r.path.length, p = PLACES[r.place];
  const place = (row: number, lane: number) => ({ along: (row + 0.5) / r.map.length, across: r.map[row].length === 1 ? 0.5 : (lane + 0.5) / 3 });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  box.append(svg);
  r.map.forEach((nodes, row) => nodes.forEach((n, i) => {
    const can = row === next && open.includes(i), been = r.path[row] === i;
    const b = button(`<span class="disc">${n.stop === 'event' ? '<span class="what">?</span>' : portrait(n.stop === 'rest' ? 'dot' : n.stop === 'shop' ? keeper(r) : ENEMIES[n.foes[0]].art)}${n.foes.length > 1 ? `<span class="others">${n.foes.slice(1).map((f) => `<span>${portrait(ENEMIES[f].art)}</span>`).join('')}</span>` : ''}</span><span class="label">${stopName(n)}</span>`,
      `node s-${n.stop}${can ? ' can' : ''}${been ? ' been' : ''}${row < next && !been ? ' missed' : ''}`, () => { if (go(r, i)) { sfx('whoosh'); went(); } });
    b.disabled = !can;
    b.title = stopName(n);
    const p = place(row, i);
    b.style.setProperty('--along', String(p.along)); b.style.setProperty('--across', String(p.across));
    box.append(b);
  }));
  const lines = () => {
    const W = box.clientWidth, H = box.clientHeight, wide = W > H;
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const xy = (row: number, lane: number) => { const p = place(row, lane); return wide ? [p.along * W, p.across * H] : [p.across * W, (1 - p.along) * H]; };
    box.classList.toggle('wide', wide);
    svg.innerHTML = r.map.flatMap((nodes, row) => nodes.flatMap((n, i) => n.to.map((t) => {
      const [x1, y1] = xy(row, i), [x2, y2] = xy(row + 1, t), took = r.path[row] === i && r.path[row + 1] === t, can = row === next - 1 && r.path[row] === i;
      return `<path class="${took ? 'took' : can ? 'can' : ''}" d="M${x1} ${y1} L${x2} ${y2}"/>`;
    }))).join('');
  };
  new ResizeObserver(lines).observe(box);
  s.append(el('div', 'head', `<h2>${next ? 'WHERE TO NEXT?' : p.name}</h2><p>${next ? `${r.map.length - next} to go.` : p.line}</p>`), box);
  return s;
}

/** An act's over: which way now? */
export function where(r: Run, went: () => void): HTMLElement {
  const s = el('div', 'screen where'), st = r.stage;
  if (st.k !== 'where') return s;
  if (st.places.includes('desk')) {
    s.append(el('div', 'head', '<h2>THERE’S A DOOR</h2><p>CULL was stood in front of it, all this time.</p><p class="note">You’ve won, whatever’s through there. But you’ve got all twelve pages, and the last one says to mind the desk.</p>'), button(`${portrait(ENEMIES.page.art)}<h3>GO THROUGH IT</h3><p>${PLACES.desk.line}</p>`, 'ware place', () => { if (travel(r, 'desk')) { sfx('door'); went(); } }), button('SHUT IT, AND GO HOME', 'plain', () => { if (goHome(r)) went(); }));
    return s;
  }
  const row = el('div', 'shelf');
  for (const id of st.places) {
    const p = PLACES[id];
    row.append(button(`${portrait(ENEMIES[p.boss].art)}<h3>${p.name}</h3><p>${p.line}</p><span class="who-else">${[...new Set(p.hard.flat())].map((f) => `<span title="${ENEMIES[f].name}">${portrait(ENEMIES[f].art)}</span>`).join('')}</span>`, 'ware place', () => { if (travel(r, id)) { sfx('whoosh'); went(); } }));
  }
  s.append(standing('hauler'), el('div', 'head', `<h2>THE HAULER</h2><p>${r.map.length ? '“Get in. You look terrible. I’ll see to that on the way.”' : '“Where to first?”'}</p><p class="note">Act ${r.map.length ? PLACES[r.place].act + 2 : 1} of ${ACTS}.${r.map.length ? '' : ' VERTEX isn’t the only one about.'} ${r.map.length ? `${r.kit.hero === 'rivet' ? 'You patch' : 'RIVET patches'} up most of what you’ve lost.` : ''}</p>`), row);
  return s;
}

/** A card on offer, as you'd get it. */
function onOffer(r: Run, id: CardId): HTMLElement {
  const fine = r.kit.fine.includes(id);
  return sideEl(frontOf({ uid: 0, id, back: null, ...(fine && { fine: true as const }) }), `front r-${CARDS[id].rarity}${fine ? ' fine' : ''}`);
}
/** Swaps everything on offer, if you've any left. */
function lookButton(r: Run, changed: () => void): HTMLElement[] {
  return r.looks ? [button(`LOOK AGAIN <small>${r.looks} left this run</small>`, 'plain', () => { if (lookAgain(r)) { sfx('whoosh'); changed(); } })] : [];
}
export function toolbox(r: Run, changed: () => void): HTMLElement {
  const s = el('div', 'screen shop start'), st = r.stage;
  if (st.k !== 'start') return s;
  const row = el('div', 'shelf');
  for (const t of st.tools) { const b = button('', 'ware', () => { takeTool(r, t); sfx('ready'); changed(); }); b.append(toolEl(t)); row.append(b); }
  s.append(standing('walker'), el('div', 'head', '<h2>THE TOOLBOX</h2><p>Take one with you.</p>'), row, ...lookButton(r, changed));
  return s;
}

const backSide = (b: BackId, on?: Card): Side => (b === 'trace' ? (on ? frontOf(on) : { name: 'TRACING', cost: 0, kind: 'skill', art: 'turn', fx: [] }) : BACKS[b].side);
/** One of the backs on offer. (TRACING has nothing of its own to say) */
function backEl(b: BackId): HTMLElement {
  const e = sideEl(backSide(b), 'rear');
  if (b === 'trace') { e.querySelector('.cost')!.textContent = '='; e.querySelector('.text')!.textContent = 'The same as the front, whatever that is.'; }
  return e;
}
/** Which card it goes on. */
function drawOn(r: Run, b: BackId, done: () => void): void {
  overlay(`DRAW ${b === 'trace' ? 'A TRACING' : BACKS[b].side.name} ON WHICH?`, (box, shut) => {
    box.append(el('p', 'note', `These are the fronts${backSide(b).lends ? ', as they’d be with this on the back' : ''}. The strip along the bottom says what’s on the back now.`), grid(r.deck, (c) => {
      const was = c.back, sure = () => { drawBack(r, b, c.uid); sfx('checkpoint'); shut(); done(); };
      if (was === null) { sure(); return; }
      overlay('DRAW OVER IT?', (inner, no) => {
        const row = el('div', 'both');
        for (const [label, s] of [['NOW', backOf(c)], ['INSTEAD', backSide(b, c)]] as const) { const d = el('div', 'one', `<h3>${label}</h3>`); d.append(sideEl(s, 'rear')); row.append(d); }
        inner.append(row, button('DRAW IT', 'main', () => { no(); sure(); }));
      }, 'NOT THAT ONE');
    }, (c) => canDraw(c, b), b));
  }, 'BACK');
}
const offer = (cards: HTMLElement[], tap: (i: number) => void): HTMLElement => {
  const row = el('div', 'offer');
  cards.forEach((c, i) => { const b = el('button', 'pickable'); b.type = 'button'; b.append(c); b.addEventListener('click', () => tap(i)); row.append(b); });
  return row;
};

export function reward(r: Run, changed: () => void, learnt = ''): HTMLElement {
  const s = el('div', 'screen reward'), st = r.stage;
  if (st.k !== 'reward') return s;
  s.append(el('div', 'head', `<h2>${nodeAt(r)!.stop === 'boss' ? PLACES[r.place].down : nodeAt(r)!.stop === 'miniboss' ? `${ENEMIES[nodeAt(r)!.foes[0]].name}’S HAD IT` : 'THAT’S THEM'}</h2><p>${nodeAt(r)!.stop === 'boss' ? `${PLACES[r.place].after} ` : st.tools ? 'It had a couple of things on it. ' : ''}${st.cards || st.backs ? 'Take a card, and draw a back.' : 'On you go.'}</p><p class="paid">${bolts(st.bolts)} picked up${st.dared ? `, and ${bolts(st.dared)} for the dare` : ''}</p>${learnt}`));
  const two = el('div', 'halves');
  const half = (name: string, note: string, inside: HTMLElement | null, meaning: string) => {
    const h = el('section', inside ? '' : 'had', `<h3>${name}</h3><p>${note}</p>`);
    if (inside) h.append(inside, el('div', 'meanings', meaning));
    two.append(h);
  };
  const { cards, backs, tools } = st;
  if (tools) {
    const h = el('section', 'wide', '<h3>A TOOL</h3><p>One of these is yours for the rest of the run.</p>'), row = el('div', 'shelf');
    for (const t of tools) { const b = button('', 'ware', () => { takeTool(r, t); sfx('ready'); changed(); }); b.append(toolEl(t)); row.append(b); }
    h.append(row);
    two.append(h);
  }
  if (st.sticker) {
    const id = st.sticker, h = el('section', st.spare ? 'wide' : 'wide found', st.spare ? '<h3>A STICKER</h3><p>Your pockets are full. Tap it to swap one.</p>' : ''), e = stickerEl(id);
    if (!st.spare) e.querySelector('h4')!.prepend('A STICKER: ');
    if (st.spare) { const b = button('', 'ware', () => swapFor(r, id, (i) => { swapSticker(r, i); sfx('pickup'); changed(); })); b.append(e); h.append(b); } else h.append(e);
    two.append(h);
  }
  half('A NEW CARD', cards ? 'One goes in your deck.' : 'Done.', cards && offer(cards.map((c) => onOffer(r, c)), (i) => { takeCard(r, cards[i]); sfx('pickup'); changed(); }), cards ? meanings(...cards.map((c) => CARDS[c].front)) : '');
  half('A NEW BACK', backs ? 'One goes on the back of a card you’ve got.' : 'Done.', backs && offer(backs.map(backEl), (i) => drawOn(r, backs[i], changed)), backs ? meanings(...backs.map((b) => backSide(b))) : '');
  const row = el('div', 'leaving');
  if (cards || backs || tools) row.append(...lookButton(r, changed));
  row.append(button(cards || backs || tools ? 'LEAVE THE REST' : 'ON', cards || backs || tools ? 'plain' : 'main', () => { moveOn(r); changed(); }));
  s.append(two, row);
  return s;
}

function rubWhich(r: Run, changed: () => void): void {
  overlay('RUB OUT WHICH?', (box, shut) => box.append(grid(r.deck, (c) => {
    overlay(`RUB OUT ${CARDS[c.id].front.name}?`, (inner, no) => inner.append(button('RUB IT OUT', 'main', () => { no(); shut(); rubOut(r, c.uid); sfx('glitch', 0.6); changed(); })), 'KEEP IT');
  })), 'BACK');
}

export function rest(r: Run, changed: () => void): HTMLElement {
  const s = el('div', 'screen rest'), st = r.stage;
  if (st.k !== 'rest') return s;
  const list = el('div', 'list'), n = orange(r), more = r.kit.board.picnic && n ? `, and heal ${Math.round(n / 3)}` : '';
  list.append(
    button(n ? `HAVE AN ORANGE <small>heal ${n}</small>` : 'HAVE AN ORANGE <small>you’re fine, but it’s a nice orange</small>', 'main', () => { eat(r); sfx('pickup'); changed(); }),
    button(`DRAW A BACK <small>one of three, on a card of yours${more}</small>`, 'main', () => {
      const shut = overlay('DRAW WHICH?', (box) => box.append(offer(st.backs.map(backEl), (i) => drawOn(r, st.backs[i], () => { shut(); changed(); })), el('div', 'meanings', meanings(...st.backs.map((b) => backSide(b))))), 'BACK');
    }),
    button(`RUB ONE OUT <small>a card’s gone from your deck for good${more}</small>`, 'main', () => {
      rubWhich(r, changed);
    }),
  );
  s.append(el('div', 'city'), standing('dot'), el('div', 'head', `<h2>DOT’S</h2><p>“${rowOf(r) === r.map.length - 2 ? PLACES[r.place].dot : 'You look like you could do with an orange.'}”</p><p class="note">One thing, then on.</p>`), list);
  return s;
}

export function shop(r: Run, changed: () => void): HTMLElement {
  const s = el('div', 'screen shop'), st = r.stage;
  if (st.k !== 'shop') return s;
  const some = st.tools.some((t) => toolPrice(r, t) <= r.bolts) || st.cards.some((c) => cardPrice(r, c) <= r.bolts) || st.backs.some((b) => backPrice(r, b) <= r.bolts) || (!!st.sticker && stickerPrice(r) <= r.bolts);
  s.append(el('div', 'head', `<h2>RIVET’S</h2><p>“${keeper(r) === 'pip' ? (some ? 'BWEE.' : 'Bwee...') : some ? 'If it’s broken, good. If it’s bolts, better.' : 'Come back when you’re heavier.'}”${keeper(r) === 'pip' ? ' PIP’S minding it.' : ''}</p><p class="have">You’ve ${bolts(r.bolts)}</p>`));
  /** Something with a price on it. */
  const ware = (inside: HTMLElement, price: number, buy: () => void): HTMLElement => {
    const b = button('', 'ware', buy);
    b.disabled = price > r.bolts;
    b.append(inside, el('span', 'price', bolts(price)));
    return b;
  };
  const shelf = (cls: string, name: string, note: string, wares: HTMLElement[], meaning = '') => {
    const h = el('section', cls, `<h3>${name}</h3><p>${wares.length ? note : 'Sold out.'}</p>`), row = el('div', 'shelf');
    row.append(...wares);
    h.append(row, el('div', 'meanings', meaning));
    return h;
  };
  const halves = el('div', 'halves');
  halves.append(
    shelf('wide', 'TOOLS', 'Yours for the rest of the run.', st.tools.map((t) => ware(toolEl(t), toolPrice(r, t), () => { buyTool(r, t); sfx('ready'); changed(); }))),
    shelf('', 'CARDS', 'Straight into your deck.', st.cards.map((c) => ware(onOffer(r, c), cardPrice(r, c), () => { buyCard(r, c); sfx('pickup'); changed(); })), meanings(...st.cards.map((c) => CARDS[c].front))),
    shelf('', 'BACKS', 'You pay once you’ve picked what it goes on.', st.backs.map((b) => ware(backEl(b), backPrice(r, b), () => drawOn(r, b, changed))), meanings(...st.backs.map((b) => backSide(b)))),
  );
  if (st.sticker) {
    const id = st.sticker, buy = (drop?: number) => { if (buySticker(r, drop)) { sfx('pickup'); changed(); } };
    halves.append(shelf('wide', 'A STICKER', `Works once, in a fight. You’ve got ${r.stickers.length} of ${POCKETS}.`, [ware(stickerEl(id), stickerPrice(r), () => { if (r.stickers.length < POCKETS) buy(); else swapFor(r, id, buy); })]));
  }
  const rub = button(st.rub ? `RUB A CARD OUT ${bolts(rubPrice(r))}` : 'RUBBED OUT', 'plain', () => rubWhich(r, changed));
  rub.disabled = !st.rub || r.bolts < rubPrice(r) || r.deck.length <= 5;
  const row = el('div', 'leaving');
  row.append(rub, ...lookButton(r, changed), button('ON', 'main', () => { moveOn(r); changed(); }));
  s.append(halves, row);
  return s;
}

export function event(r: Run, changed: () => void): HTMLElement {
  const s = el('div', 'screen event'), st = r.stage;
  if (st.k !== 'event') return s;
  const e = EVENTS[st.id], list = el('div', 'list');
  s.append(el('div', 'city'), standing(e.art), el('div', 'head story', `<h2>${e.name}</h2><p>${st.said ?? e.text}</p>`), list);
  if (st.said) { list.append(button('ON', 'main', () => { moveOn(r); changed(); })); return s; }
  const done = (i: number, uid?: number) => { if (decide(r, i, uid)) { sfx('checkpoint'); changed(); } };
  e.choices.forEach((c: Choice, i) => {
    const b = button(`${c.label} <small>${marked(c.note)}</small>`, i ? 'plain' : 'main', () => {
      if (!c.card) { done(i); return; }
      const ok = cardsFor(r, c);
      overlay(`${c.label}: WHICH?`, (box, shut) => box.append(el('p', 'note', c.note), grid(r.deck, (x) => { shut(); done(i, x.uid); }, (x) => ok.includes(x))), 'BACK');
    });
    b.disabled = !canChoose(r, c);
    list.append(b);
  });
  if (/GLITCH/.test(e.choices.map((c) => c.note).join())) s.append(el('div', 'meanings', `<p><em>GLITCH</em> ${GLOSSARY.GLITCH}</p>`));
  return s;
}
