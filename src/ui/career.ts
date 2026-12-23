// Between runs: the Drawing Board (what ink buys), the Book (what you've done, and what there is to do), and how a run ended.
import { BACKS, BACK_IDS, CARDS, CARD_IDS, type CardId, backFrom, frontOf } from '../game/cards';
import { type Career, NOTES, NOTE_IDS, type NewStar, type Receipt, STARS, affordable, bringHome, canBe, drawUp, heroOf, swapDeck, finished, folkCost, known, rankCost, starsOf, upgrade } from '../game/career';
import { EVENTS, EVENT_IDS } from '../game/events';
import { HEROES, HERO_IDS, type HeroId, SECOND_COST } from '../game/heroes';
import { ENEMIES } from '../game/enemies';
import { BOARD, BOARD_IDS, FOLK, FOLK_IDS, type FolkId, LAYERS } from '../game/kit';
import { PLACES } from '../game/places';
import { type Run, nodeAt, rowOf } from '../game/run';
import { TOOLS, TOOL_IDS } from '../game/tools';
import { icon, portrait } from './art';
import { marked, meanings, sideEl } from './cardView';
import { button, el } from './dom';
import { overlay, showCards, standing, stopName, toolEl } from './screens';
import { sfx } from './sound';

export const inkOf = (n: number): string => `<span class="bolts ink">${icon('ink')}${n}</span>`;
export const starry = (n: number): string => `<span class="stars" aria-label="${n} of ${STARS.length} stars">${'★'.repeat(n)}<i>${'★'.repeat(STARS.length - n)}</i></span>`;
const cardOf = (id: CardId, fine: boolean): HTMLElement => sideEl(frontOf({ uid: 0, id, back: null, ...(fine && { fine: true as const }) }), `front r-${CARDS[id].rarity}${fine ? ' fine' : ''}`);

export function board(c: Career, changed: () => void, leave: () => void): HTMLElement {
  const s = el('div', 'screen board');
  s.append(el('div', 'head', `<h2>THE DRAWING BOARD</h2><p>What you draw here stays drawn. It counts from your next run.</p><p class="have">You’ve ${inkOf(c.ink)}</p>`));
  const ranks = el('div', 'shelf');
  for (const b of BOARD_IDS) {
    const u = BOARD[b], has = c.board[b], cost = rankCost(c, b);
    const w = button(`<span class="disc">${portrait(u.who)}</span><div><h4>${u.name}</h4><span class="pips" aria-label="${has} of ${u.costs.length}">${u.costs.map((_, i) => `<i class="${i < has ? 'on' : ''}"></i>`).join('')}</span>`
      + `${has ? `<p class="now">Now: ${u.says(has)}</p>` : ''}${cost === null ? '<p class="full">All drawn in.</p>' : `<p>${has ? 'Next: ' : ''}${u.says(has + 1)}</p>`}</div>${cost === null ? '' : `<span class="price">${inkOf(cost)}</span>`}`,
    `ware rank${cost === null ? ' whole' : ''}`, () => { if (upgrade(c, b)) { sfx('checkpoint'); changed(); } });
    w.disabled = cost === null || cost > c.ink;
    ranks.append(w);
  }
  const cost = folkCost(c), folk = el('div', 'shelf');
  for (const f of FOLK_IDS) {
    const here = c.folk.includes(f);
    folk.append(button(`${portrait(f)}<h4>${FOLK[f].name}</h4>${here ? '<p class="full">Home</p>' : `<span class="price">${inkOf(cost!)}</span>`}`, `ware folk${here ? ' whole' : ''}`, () => visit(c, f, changed)));
  }
  const decks = el('div', 'shelf');
  for (const h of HERO_IDS) { const got = c.seconds.includes(h); decks.append(button(`${portrait(h)}<h4>${HEROES[h].second.name}</h4>${got ? '<p class="full">Drawn up</p>' : `<span class="price">${inkOf(SECOND_COST)}</span>`}`, `ware folk${got ? ' whole' : ''}`, () => lookOver(c, h, changed))); }
  const section = (name: string, note: string, inside: HTMLElement) => { const x = el('section', '', `<h3>${name}</h3><p>${note}</p>`); x.append(inside); return x; };
  s.append(section('UPGRADES', 'Yours for good.', ranks), section('NEIGHBOURS', cost === null ? 'Everybody’s home.' : 'Bring somebody home, and what they’ve got starts turning up in your runs. Tap one to see what that is.', folk), section('SECOND DECKS', 'Another ten or so cards to set out with. Swap between them on the title.', decks), button('DONE', 'main', leave));
  return s;
}
/** What's in it, and what it costs. */
function lookOver(c: Career, h: HeroId, changed: () => void): void {
  const d = HEROES[h].second;
  overlay(d.name, (box, shut) => {
    const g = el('div', 'grid');
    for (const id of d.deck) g.append(cardOf(id, starsOf(c, id) === STARS.length));
    box.append(el('p', 'note', `${HEROES[h].name}’S other deck. ${d.says}`), g);
    if (c.seconds.includes(h)) return;
    const b = button(`DRAW IT UP ${inkOf(SECOND_COST)}`, 'main', () => { if (drawUp(c, h)) { sfx('ready'); shut(); changed(); } });
    b.disabled = SECOND_COST > c.ink || !canBe(c, h);
    box.append(b);
    if (!canBe(c, h)) box.append(el('p', 'note', HEROES[h].how));
  });
}
/** Who they are, and what they bring. */
function visit(c: Career, f: FolkId, changed: () => void): void {
  const here = c.folk.includes(f), cost = folkCost(c);
  overlay(FOLK[f].name, (box, shut) => {
    const cards = CARD_IDS.filter((x) => CARDS[x].from === f), backs = BACK_IDS.filter((x) => backFrom(x) === f), tools = TOOL_IDS.filter((x) => TOOLS[x].by === f), row = el('div', 'both');
    const sides = [...cards.map((x) => CARDS[x].front), ...backs.flatMap((x) => (x === 'trace' ? [] : [BACKS[x].side]))];
    for (const x of cards) { const d = el('div', 'one', '<h3>A CARD</h3>'); d.append(cardOf(x, starsOf(c, x) === STARS.length)); row.append(d); }
    for (const x of backs) if (x !== 'trace') { const d = el('div', 'one', '<h3>A BACK</h3>'); d.append(sideEl(BACKS[x].side, 'rear')); row.append(d); }
    box.append(el('p', '', `“${FOLK[f].says}”`), row, ...tools.map(toolEl), el('div', 'meanings', meanings(...sides)));
    if (here || cost === null) return;
    const b = button(`BRING ${FOLK[f].name} HOME ${inkOf(cost)}`, 'main', () => { if (bringHome(c, f)) { sfx('ready'); shut(); changed(); } });
    b.disabled = cost > c.ink;
    box.append(b);
  });
}

export function book(c: Career, leave: () => void): HTMLElement {
  const s = el('div', 'screen board'), done = finished(c);
  s.append(el('div', 'head', `<h2>THE BOOK</h2><p>${done >= 1 ? 'Finished. Every page, front and back.' : `${Math.floor(done * 100)}% finished.`}</p><div class="progress"><i style="width:${done * 100}%"></i></div><p class="note">${c.runs} ${c.runs === 1 ? 'run' : 'runs'}, ${c.wins} won. Furthest: stop ${c.best}.${c.deepest > 0 ? ` Deepest win: layer ${c.deepest}.` : ''}</p>`));
  const notes = el('div', 'notes');
  for (const n of NOTE_IDS) { const got = c.notes.includes(n); notes.append(el('div', `note-page${got ? ' got' : ''}`, `<b>${got ? '✓ ' : ''}${NOTES[n].name}</b><span>${NOTES[n].text}</span>${got ? '' : inkOf(NOTES[n].ink)}`)); }
  const sights = el('div', 'notes');
  for (const e of EVENT_IDS) { const got = c.seen.includes(e); sights.append(el('div', `note-page${got ? ' got' : ' shut'}`, `<b>${got ? EVENTS[e].name : '?'}</b>`)); }
  const layers = el('div', 'notes');
  LAYERS.forEach((l, i) => layers.append(el('div', `note-page${c.deepest > i ? ' got' : c.open > i ? '' : ' shut'}`, `<b>${c.deepest > i ? '✓ ' : ''}LAYER ${i + 1}</b><span>${l}</span>`)));
  const cards = el('div', 'grid');
  for (const id of CARD_IDS) {
    const stars = starsOf(c, id), plays = c.plays[id] ?? 0, next = STARS[stars], d = el('div', `known${known(c, id) ? '' : ' away'}`);
    d.append(cardOf(id, stars === STARS.length), el('p', '', known(c, id) ? `${starry(stars)}<br>${next ? `${plays} of ${next.plays} plays` : 'By heart'}` : CARDS[id].from ? `${FOLK[CARDS[id].from!].name} isn’t home yet` : `Only for ${HEROES[CARDS[id].hero!].name}`));
    cards.append(d);
  }
  const section = (name: string, note: string, inside: HTMLElement) => { const x = el('section', '', `<h3>${name}</h3><p>${note}</p>`); x.append(inside); return x; };
  s.append(section(`NOTES: ${c.notes.length} OF ${NOTE_IDS.length}`, 'Things to try. Each pays once.', notes),
    section('LAYERS', 'Win on the deepest you’ve got, and the next one opens. Each adds to all the ones above it, and pays 15% more ink.', layers),
    section(`THINGS THAT HAVE HAPPENED: ${c.seen.length} OF ${EVENT_IDS.length}`, 'It’s marked with a ? on the way.', sights),
    section('CARDS', 'Play a card, either side up, and you get to know it. Three stars, and its front’s a little better for good.', cards), button('DONE', 'main', leave));
  return s;
}

/** Who to be. Tap somebody who's not coming yet, and it says what'd change their mind. */
export function heroPicker(c: Career, changed: () => void): HTMLElement {
  const p = el('div', 'layer heroes'), row = el('div', 'faces'), said = el('p', 'note', `<b>${HEROES[c.hero].name}</b> ${HEROES[c.hero].life} life. ${marked(HEROES[c.hero].gift)}`);
  for (const h of HERO_IDS) {
    const can = canBe(c, h), b = button(`<span class="disc">${portrait(h)}</span>`, `face-of${h === c.hero ? ' on' : ''}${can ? '' : ' away'}`, () => {
      if (can) { c.hero = h; sfx(h === 'pip' ? 'pip_chirp' : 'select', 0.5); changed(); } else said.innerHTML = HEROES[h].how;
    });
    b.setAttribute('aria-label', can ? HEROES[h].name : `${HEROES[h].name}: not yet`);
    b.setAttribute('aria-pressed', String(h === c.hero));
    row.append(b);
  }
  p.append(row, said);
  const h = heroOf(c);
  if (c.seconds.includes(h)) p.append(button(`${c.second.includes(h) ? HEROES[h].second.name : 'THE FIRST DECK'} <small>tap for ${c.second.includes(h) ? 'the first deck' : HEROES[h].second.name}</small>`, 'plain', () => { swapDeck(c, h); sfx('whoosh', 0.5); changed(); }));
  return p;
}
/** How deep to go. */
export function layerPicker(c: Career, changed: () => void): HTMLElement {
  const p = el('div', 'layer'), set = (n: number) => () => { c.layer = n; sfx('select', 0.5); changed(); };
  const up = button('−', 'plain', set(c.layer - 1)), down = button('+', 'plain', set(c.layer + 1));
  up.disabled = c.layer <= 0; down.disabled = c.layer >= c.open;
  up.setAttribute('aria-label', 'Shallower'); down.setAttribute('aria-label', 'Deeper');
  const row = el('div', 'stepper');
  row.append(up, el('b', '', c.layer ? `LAYER ${c.layer}` : 'THE TOP LAYER'), down);
  p.append(row, el('p', 'note', c.layer ? `${LAYERS[c.layer - 1]}${c.layer > 1 ? ' And everything above.' : ''} <b>+${c.layer * 15}% ink</b>` : 'Go deeper for a harder run, and more ink.'));
  return p;
}

export const starLines = (stars: readonly NewStar[]): string => stars.map((x) => `<p class="learnt">${CARDS[x.id].front.name} ${starry(x.stars)} ${inkOf(x.ink)}${x.stars === STARS.length ? ' You know it by heart: it’s better from your next run.' : ''}</p>`).join('');

export function ending(r: Run, c: Career, got: Receipt, stars: readonly NewStar[], again: () => void, toBoard: () => void, home: () => void): HTMLElement {
  const st = r.stage, won = st.k === 'won', quit = st.k === 'lost' && st.quit, s = el('div', `screen ending ${won ? 'won' : 'lost'}`), at = nodeAt(r), can = affordable(c);
  const drawn = r.deck.filter((x) => x.back !== null).length, list = el('div', 'list');
  if (can) list.append(button(`THE DRAWING BOARD <small>${can} ${can === 1 ? 'thing' : 'things'} you could draw</small>`, 'main', toBoard));
  list.append(button('GO AGAIN', can ? 'plain' : 'main', again), button('SEE YOUR DECK', 'plain', () => showCards('YOUR DECK', r.deck)), button('TITLE', 'plain', home));
  const paid = el('div', 'receipt', `${got.lines.map((l, i) => `<div style="--i:${i}"><span>${l.label}</span>${inkOf(l.ink)}</div>`).join('')}`
    + `${got.notes.map((n, i) => `<div class="noted" style="--i:${got.lines.length + i}"><span>✓ ${NOTES[n].name}</span>${inkOf(NOTES[n].ink)}</div>`).join('')}<div class="sum"><span>INK</span>${inkOf(got.total)}</div>`);
  s.append(el('div', 'city'), standing(!won && !quit && at?.foes[0] ? ENEMIES[at.foes[0]].art : r.kit.hero), el('div', 'head', `<h2>${won ? PLACES[r.place].down : quit ? 'ANOTHER TIME' : 'TURNED OVER'}</h2><p>${won ? 'It was a camera, all along. Nobody had ever looked back at it before. Then everybody went home, and finished the backs of things.' : quit ? 'You put it down for now. What you did still counts.' : `${stopName(at!)} got you, at stop ${rowOf(r) + 1} of ${r.map.length}, ${PLACES[r.place].name}.`}</p>`
    + `<p class="note">${r.kit.layer ? `Layer ${r.kit.layer}. ` : ''}${r.deck.length} cards, ${drawn} backs drawn, ${r.tools.length} ${r.tools.length === 1 ? 'tool' : 'tools'}.</p>${got.opened ? `<p class="opened">LAYER ${got.opened} IS OPEN: ${LAYERS[got.opened - 1]}</p>` : ''}${got.heroes.map((h) => `<p class="opened">${HEROES[h].name} CAN GO INSTEAD NOW: pick who on the title. ${HEROES[h].gift}</p>`).join('')}${starLines(stars)}`), paid, list);
  return s;
}
