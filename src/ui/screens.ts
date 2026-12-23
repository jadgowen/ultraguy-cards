// Everything that isn't a fight: the title, the way there, what you've won, DOT'S, and how it ended.
import { BACKS, type BackId, CARDS, type Card, type Held, type Side, backOf } from '../game/cards';
import { ENEMIES } from '../game/enemies';
import { type Node, type Run, canDraw, drawBack, eat, go, moveOn, nodeAt, orange, rowOf, rubOut, takeCard, ways } from '../game/run';
import { kept } from '../save';
import { portrait } from './art';
import { cardEl, meanings, sideEl } from './cardView';
import { button, el } from './dom';
import { sfx, toggle } from './sound';

const standing = (who: string): HTMLElement => { const d = el('div'); d.innerHTML = portrait(who, 'hero'); return d.firstElementChild as HTMLElement; };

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
function bothSides(c: Card): void {
  const f = CARDS[c.id].front, b = backOf(c);
  overlay('BOTH SIDES', (box) => {
    const row = el('div', 'both');
    for (const [label, s, cls] of [['FRONT', f, `front r-${CARDS[c.id].rarity}`], ['BACK', b, 'rear']] as const) { const d = el('div', 'one', `<h3>${label}</h3>`); d.append(sideEl(s, cls)); row.append(d); }
    box.append(row, el('div', 'meanings', meanings(f, b)));
  });
}
function grid(cards: readonly (Card | Held)[], tap: (c: Card) => void, can: (c: Card) => boolean = () => true): HTMLElement {
  const g = el('div', 'grid');
  for (const c of cards) {
    const b = el('button', 'pickable');
    b.type = 'button';
    b.disabled = !can(c);
    b.setAttribute('aria-label', `${CARDS[c.id].front.name}, back: ${backOf(c).name}`);
    b.append(cardEl(c, 'over' in c && c.over));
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
      <p>You've 3 energy a turn. A card's cost is in its corner. What they're about to do is over their heads: tap one to read it.</p>
      <p>Tap a card, then who it's for; or tap it again; or drag it there. The strip along the bottom of a card says what's on its other side.</p>
      <p>Eight stops, with VERTEX at the last. Lose, and it's back to the start with a clean deck.</p>
      <p class="keys">On a keyboard: 1 to 0 pick a card, Enter plays it, left and right choose who at, E ends your turn.</p>`), el('div', 'meanings', meanings(...Object.values(CARDS).map((c) => c.front), backOf({ uid: 0, id: 'shot', back: null }))));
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
    list.append(button('HOW TO PLAY', 'plain', () => { shut(); help(); }), button('SAVE AND LEAVE', 'plain', () => { shut(); leave(); }));
    if (abandon) {
      const b = button('GIVE UP THIS RUN', 'plain bad', () => { if (b.dataset.sure) { shut(); abandon(); } else { b.dataset.sure = '1'; b.textContent = 'SURE? TAP AGAIN'; } });
      list.append(b);
    }
    box.append(list);
  }, 'BACK TO IT');
}

export function title(saved: Run | null, start: () => void, resume: () => void): HTMLElement {
  const s = el('div', 'screen title');
  s.append(el('div', 'city'));
  const logo = el('div', 'logo', '<div class="flipper"><h1><span>ULTRAGUY</span></h1></div><h2>DOUBLE SIDED</h2><p>Everything’s got a back now.<br>Most of them are blank.</p>');
  const list = el('div', 'list');
  if (saved) list.append(button(`CONTINUE <small>stop ${Math.max(1, saved.path.length)} of 8, ${saved.fight?.you.hp ?? saved.hp} life</small>`, 'main', resume));
  const begin = button(saved ? 'NEW RUN' : 'START', saved ? 'plain' : 'main', () => {
    if (saved && !begin.dataset.sure) { begin.dataset.sure = '1'; begin.textContent = 'LOSE THAT RUN? TAP AGAIN'; return; }
    start();
  });
  list.append(begin, button('HOW TO PLAY', 'plain', help));
  const pair = el('div', 'pair');
  sounds(pair);
  list.append(pair);
  s.append(standing('ultraguy'), logo, list);
  if (kept.runs) s.append(el('p', 'record', `${kept.runs} ${kept.runs === 1 ? 'run' : 'runs'}, ${kept.wins} won. Furthest: stop ${kept.best} of 8.`));
  return s;
}

const stopName = (n: Node): string => (n.stop === 'rest' ? 'DOT’S' : n.stop === 'fight' ? n.foes.map((f) => ENEMIES[f].name).join(' + ') : ENEMIES[n.foes[0]].name);
export function map(r: Run, went: () => void): HTMLElement {
  const s = el('div', 'screen map'), box = el('div', 'way'), open = ways(r), next = r.path.length;
  const place = (row: number, lane: number) => ({ along: (row + 0.5) / r.map.length, across: r.map[row].length === 1 ? 0.5 : (lane + 0.5) / 3 });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  box.append(svg);
  r.map.forEach((nodes, row) => nodes.forEach((n, i) => {
    const can = row === next && open.includes(i), been = r.path[row] === i;
    const b = button(`<span class="disc">${portrait(n.stop === 'rest' ? 'dot' : ENEMIES[n.foes[0]].art)}${n.foes.length > 1 ? `<span class="others">${n.foes.slice(1).map((f) => `<span>${portrait(ENEMIES[f].art)}</span>`).join('')}</span>` : ''}</span><span class="label">${stopName(n)}</span>`,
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
  s.append(el('div', 'head', `<h2>${next ? 'WHERE TO NEXT?' : 'DOWNTOWN'}</h2><p>${next ? `${r.map.length - next} to go.` : 'VERTEX is on the water tower. Pick a way up.'}</p>`), box);
  return s;
}

const backSide = (b: BackId, on?: Card): Side => (b === 'trace' ? (on ? CARDS[on.id].front : { name: 'TRACING', cost: 0, kind: 'skill', art: 'turn', fx: [] }) : BACKS[b].side);
/** One of the backs on offer. (TRACING has nothing of its own to say) */
function backEl(b: BackId): HTMLElement {
  const e = sideEl(backSide(b), 'rear');
  if (b === 'trace') { e.querySelector('.cost')!.textContent = '='; e.querySelector('.text')!.textContent = 'The same as the front, whatever that is.'; }
  return e;
}
/** Which card it goes on. */
function drawOn(r: Run, b: BackId, done: () => void): void {
  overlay(`DRAW ${b === 'trace' ? 'A TRACING' : BACKS[b].side.name} ON WHICH?`, (box, shut) => {
    box.append(el('p', 'note', 'These are the fronts. The strip along the bottom says what’s on the back now.'), grid(r.deck, (c) => {
      const was = c.back, sure = () => { drawBack(r, b, c.uid); sfx('checkpoint'); shut(); done(); };
      if (was === null) { sure(); return; }
      overlay('DRAW OVER IT?', (inner, no) => {
        const row = el('div', 'both');
        for (const [label, s] of [['NOW', backOf(c)], ['INSTEAD', backSide(b, c)]] as const) { const d = el('div', 'one', `<h3>${label}</h3>`); d.append(sideEl(s, 'rear')); row.append(d); }
        inner.append(row, button('DRAW IT', 'main', () => { no(); sure(); }));
      }, 'NOT THAT ONE');
    }, (c) => canDraw(c, b)));
  }, 'BACK');
}
const offer = (cards: HTMLElement[], tap: (i: number) => void): HTMLElement => {
  const row = el('div', 'offer');
  cards.forEach((c, i) => { const b = el('button', 'pickable'); b.type = 'button'; b.append(c); b.addEventListener('click', () => tap(i)); row.append(b); });
  return row;
};

export function reward(r: Run, changed: () => void): HTMLElement {
  const s = el('div', 'screen reward'), st = r.stage;
  if (st.k !== 'reward') return s;
  s.append(el('div', 'head', `<h2>${nodeAt(r)!.stop === 'miniboss' ? 'THE WRECKER’S WRECKED' : 'THAT’S THEM'}</h2><p>${st.cards || st.backs ? 'Take a card, and draw a back.' : 'On you go.'}</p>`));
  const two = el('div', 'halves');
  const half = (name: string, note: string, inside: HTMLElement | null, meaning: string) => {
    const h = el('section', inside ? '' : 'had', `<h3>${name}</h3><p>${note}</p>`);
    if (inside) h.append(inside, el('div', 'meanings', meaning));
    two.append(h);
  };
  const { cards, backs } = st;
  half('A NEW CARD', cards ? 'One of these goes in your deck.' : 'Done.', cards && offer(cards.map((c) => sideEl(CARDS[c].front, `front r-${CARDS[c].rarity}`)), (i) => { takeCard(r, cards[i]); sfx('pickup'); changed(); }), cards ? meanings(...cards.map((c) => CARDS[c].front)) : '');
  half('A NEW BACK', backs ? 'One of these goes on the back of a card you’ve got.' : 'Done.', backs && offer(backs.map(backEl), (i) => drawOn(r, backs[i], changed)), backs ? meanings(...backs.map((b) => backSide(b))) : '');
  s.append(two, button(cards || backs ? 'LEAVE THE REST' : 'ON', cards || backs ? 'plain' : 'main', () => { moveOn(r); changed(); }));
  return s;
}

export function rest(r: Run, changed: () => void): HTMLElement {
  const s = el('div', 'screen rest'), st = r.stage;
  if (st.k !== 'rest') return s;
  const list = el('div', 'list'), n = orange(r);
  list.append(
    button(n ? `HAVE AN ORANGE <small>heal ${n}</small>` : 'HAVE AN ORANGE <small>you’re fine, but it’s a nice orange</small>', 'main', () => { eat(r); sfx('pickup'); changed(); }),
    button('DRAW A BACK <small>one of three, on a card of yours</small>', 'main', () => {
      const shut = overlay('DRAW WHICH?', (box) => box.append(offer(st.backs.map(backEl), (i) => drawOn(r, st.backs[i], () => { shut(); changed(); })), el('div', 'meanings', meanings(...st.backs.map((b) => backSide(b))))), 'BACK');
    }),
    button('RUB ONE OUT <small>a card’s gone from your deck for good</small>', 'main', () => {
      overlay('RUB OUT WHICH?', (box, shut) => box.append(grid(r.deck, (c) => {
        overlay(`RUB OUT ${CARDS[c.id].front.name}?`, (inner, no) => inner.append(button('RUB IT OUT', 'main', () => { no(); shut(); rubOut(r, c.uid); sfx('glitch', 0.6); changed(); })), 'KEEP IT');
      })), 'BACK');
    }),
  );
  s.append(el('div', 'city'), standing('dot'), el('div', 'head', `<h2>DOT’S</h2><p>“${rowOf(r) === r.map.length - 2 ? 'That’s VERTEX up there. Sit down a minute first.' : 'You look like you could do with an orange.'}”</p><p class="note">One thing, then on.</p>`), list);
  return s;
}

export function ending(r: Run, again: () => void, home: () => void): HTMLElement {
  const won = r.stage.k === 'won', s = el('div', `screen ending ${won ? 'won' : 'lost'}`), at = nodeAt(r)!;
  const list = el('div', 'list');
  list.append(button('GO AGAIN', 'main', again), button('SEE YOUR DECK', 'plain', () => showCards('YOUR DECK', r.deck)), button('TITLE', 'plain', home));
  const drawn = r.deck.filter((c) => c.back !== null).length;
  s.append(el('div', 'city'), standing(won ? 'ultraguy' : ENEMIES[at.foes[0]].art), el('div', 'head', won
    ? `<h2>VERTEX CAME DOWN</h2><p>Went up. Came down. Took it badly.</p><p class="note">${r.hp} life left, ${r.deck.length} cards, ${drawn} backs drawn.</p>`
    : `<h2>TURNED OVER</h2><p>${stopName(at)} got you, at stop ${rowOf(r) + 1} of ${r.map.length}.</p><p class="note">${r.deck.length} cards, ${drawn} backs drawn. The next page is clean.</p>`), list);
  return s;
}
