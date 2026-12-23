// Between runs: the Drawing Board (what ink buys), the Book (what you've done, and what there is to do), and how a run ended.
import { BACKS, BACK_IDS, CARDS, CARD_IDS, type CardId, backFrom, frontOf } from '../game/cards';
import { type Career, MATCH_INK, NOTES, NOTE_IDS, type NewStar, type Receipt, STARS, affordable, bringHome, canBe, drawUp, heroOf, swapDeck, finished, folkCost, known, met, rankCost, secret, starsOf, upgrade } from '../game/career';
import { EVENTS, EVENT_IDS } from '../game/events';
import { deckOf, score } from '../game/daily';
import type { Kit } from '../game/kit';
import { TWISTS, TWIST_IDS, type TwistId } from '../game/twists';
import { HEROES, type HeroId, SECOND_COST } from '../game/heroes';
import { ENEMIES, type EnemyId } from '../game/enemies';
import { BOARD, BOARD_IDS, FOLK, FOLK_IDS, type FolkId, LAYERS } from '../game/kit';
import { MATCHES, MATCH_IDS, matchOf } from '../game/matches';
import { PAGES } from '../game/pages';
import { EVERYBODY, PLACES } from '../game/places';
import { matchWords, moveWords } from '../game/words';
import { type Run, best, nodeAt, rowOf, seenOff } from '../game/run';
import { TOOLS, TOOL_IDS } from '../game/tools';
import { figure, icon, portrait } from './art';
import { marked, meanings, sideEl } from './cardView';
import { button, el } from './dom';
import { bothSides, overlay, showCards, standing, stopName, toolEl } from './screens';
import { sfx } from './sound';
import { carryIn, carryOut } from '../save';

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
  for (const h of met(c)) { const got = c.seconds.includes(h); decks.append(button(`${portrait(h)}<h4>${HEROES[h].second.name}</h4>${got ? '<p class="full">Drawn up</p>' : `<span class="price">${inkOf(SECOND_COST)}</span>`}`, `ware folk${got ? ' whole' : ''}`, () => lookOver(c, h, changed))); }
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

/** Pages of the notebook, from one to another. (And how many there are still to find) */
function pageList(from: number, to: number, rest = false): HTMLElement {
  const d = el('div', 'notebook');
  PAGES.forEach((p, i) => { if (i >= from && i < to) d.append(el('div', 'leaf', `<b>${i + 1}. ${p.name}</b><p>${p.text}</p>`)); else if (rest && i >= to) d.append(el('div', 'leaf torn', `<b>${i + 1}.</b>`)); });
  return d;
}
/** Out of this browser, or into it. */
function move(): void {
  overlay('MOVE YOUR GAME', (box) => {
    const out = button('COPY THIS GAME', 'main', () => { void navigator.clipboard.writeText(carryOut()).then(() => { out.textContent = 'COPIED'; sfx('checkpoint', 0.5); }, () => { line.value = carryOut(); line.select(); out.textContent = 'COULDN’T: COPY IT FROM THE BOX'; }); });
    const line = el('textarea'), said = el('p', 'note', 'That’d go in place of the game that’s here now, for good.');
    line.rows = 3; line.placeholder = 'Paste it here'; line.spellcheck = false; line.setAttribute('aria-label', 'A game copied from somewhere else');
    const into = button('BRING THIS ONE IN', 'plain', () => {
      if (!into.dataset.sure) { into.dataset.sure = '1'; into.textContent = 'IN PLACE OF THIS ONE? TAP AGAIN'; return; }
      if (carryIn(line.value)) location.reload(); else { delete into.dataset.sure; into.textContent = 'BRING THIS ONE IN'; said.textContent = 'That’s not a game, or it’s not all of one.'; }
    });
    box.append(el('p', '', 'Your game’s kept in this browser and nowhere else. To carry on somewhere else (a phone, say): copy it here, send it to yourself, and paste it there.'), out, line, said, into);
  });
}
/** Somebody you've beaten, and everything they do. */
function about(id: EnemyId, times: number): void {
  const e = ENEMIES[id], says = Object.values(e.moves).map((m) => moveWords(m));
  overlay(e.name, (box) => {
    const always = [e.guard ? `${e.guard === 'front' ? 'FRONTS' : 'BACKS'} glance off it, to begin with.` : '', e.spikes ? `Always has SPIKES ${e.spikes}.` : '', e.leaves ? `Comes apart into ${e.leaves.map((l) => ENEMIES[l as EnemyId].name).join(' and ')}.` : ''].filter(Boolean);
    box.append(standing(e.art), el('p', 'note', `${e.hp[0] === e.hp[1] ? e.hp[0] : `${e.hp[0]} to ${e.hp[1]}`} life, or a bit more. Beaten ${times === 1 ? 'once' : `${times} times`}.`), el('div', 'help', [...always, ...says].map((t) => `<p>${marked(t)}</p>`).join('')));
  });
}
/** Where the book was left open. */
let page = 'NOTES';
export function book(c: Career, leave: () => void): HTMLElement {
  const s = el('div', 'screen board'), done = finished(c);
  s.append(el('div', 'head', `<h2>THE BOOK</h2><p>${done >= 1 ? 'Finished. Every page, front and back.' : `${Math.floor(done * 100)}% finished.`}</p><div class="progress"><i style="width:${done * 100}%"></i></div><p class="note">${c.runs} ${c.runs === 1 ? 'run' : 'runs'}, ${c.wins} won.${Object.keys(c.days).length ? ` Runs of the day: ${Object.keys(c.days).length}.` : ''} Furthest: stop ${c.best}.${c.deepest > 0 ? ` Deepest win: layer ${c.deepest}.` : ''}</p>`));
  const notes = el('div', 'notes');
  for (const n of NOTE_IDS) { if (secret(c, n)) { notes.append(el('div', 'note-page shut', '<b>?</b>')); continue; } const got = c.notes.includes(n); notes.append(el('div', `note-page${got ? ' got' : ''}`, `<b>${got ? '✓ ' : ''}${NOTES[n].name}</b><span>${NOTES[n].text}</span>${got ? '' : inkOf(NOTES[n].ink)}`)); }
  const sights = el('div', 'notes');
  for (const e of EVENT_IDS) { const got = c.seen.includes(e); sights.append(el('div', `note-page${got ? ' got' : ' shut'}`, `<b>${got ? EVENTS[e].name : '?'}</b>`)); }
  const folk = el('div', 'shelf'), beaten = EVERYBODY.filter((e) => c.foes[e]);
  for (const id of EVERYBODY) {
    const n = c.foes[id], hidden = !n && (id === 'cull' || id === 'page'), b = button(`${hidden ? '<div class="what">?</div>' : portrait(ENEMIES[id].art)}<h4>${n ? ENEMIES[id].name : '?'}</h4>`, `folk met${n ? '' : ' unmet'}`, () => about(id, n!));
    b.disabled = !n;
    if (!n) b.setAttribute('aria-label', 'Somebody you haven’t beaten yet');
    folk.append(b);
  }
  const layers = el('div', 'notes');
  LAYERS.forEach((l, i) => layers.append(el('div', `note-page${c.deepest > i ? ' got' : c.open > i ? '' : ' shut'}`, `<b>${c.deepest > i ? '✓ ' : ''}LAYER ${i + 1}</b><span>${l}</span>`)));
  // (Half of one's enough to go looking for the other)
  const pairs = el('div', 'notes'), all = MATCH_IDS.filter((m) => { const h = CARDS[MATCHES[m].on].hero ?? BACKS[MATCHES[m].back].hero; return !h || met(c).includes(h); });
  for (const m of all) {
    const { on, back, name } = MATCHES[m], front = CARDS[on].front.name;
    if (!c.matches.includes(m)) { pairs.append(el('div', 'note-page shut', `<b>${front} + ?</b>`)); continue; }
    pairs.append(button(`<b>${name}</b><span>${front} + ${BACKS[back].side.name}. ${matchWords(m)}</span>`, 'note-page got', () => bothSides({ uid: 0, id: on, back })));
  }
  const cards = el('div', 'grid');
  for (const id of CARD_IDS) {
    const h = CARDS[id].hero;
    if (h && !met(c).includes(h)) continue;
    const stars = starsOf(c, id), plays = c.plays[id] ?? 0, next = STARS[stars], d = el('div', `known${known(c, id) ? '' : ' away'}`);
    d.append(cardOf(id, stars === STARS.length), el('p', '', known(c, id) ? `${starry(stars)}<br>${next ? `${plays} of ${next.plays} plays` : 'By heart'}` : CARDS[id].from ? `${FOLK[CARDS[id].from!].name} isn’t home yet` : `Only for ${HEROES[CARDS[id].hero!].name}`));
    cards.append(d);
  }
  // One page of it at a time
  const tabs = el('div', 'tabs'), pages: HTMLElement[] = [];
  const turnTo = (name: string) => { page = name; for (const [i, x] of pages.entries()) { x.hidden = x.dataset.name !== name; tabs.children[i].setAttribute('aria-pressed', String(!x.hidden)); if (!x.hidden) requestAnimationFrame(() => tabs.children[i]?.scrollIntoView({ block: 'nearest', inline: 'center' })); } };
  const section = (tab: string, name: string, note: string, inside: HTMLElement) => {
    const x = el('section', '', `<h3>${name}</h3><p>${note}</p>`);
    x.append(inside);
    x.dataset.name = tab;
    pages.push(x);
    tabs.append(button(tab, 'plain', () => { turnTo(tab); s.scrollTop = 0; sfx('select', 0.4); }));
    return x;
  };
  s.append(tabs);
  s.append(section('NOTES', `NOTES: ${c.notes.length} OF ${NOTE_IDS.length}`, 'Things to try. Each pays once.', notes),
    section('NOTEBOOK', `THE NOTEBOOK: ${c.pages} OF ${PAGES.length}`, `Somebody drew all this. You find a page of theirs with every lieutenant you beat.${c.pages >= PAGES.length ? ' That’s all of them: next time you beat CULL, look behind it.' : ''}`, pageList(0, c.pages, true)),
    section('LAYERS', 'LAYERS', 'Win on the deepest you’ve got, and the next one opens. Each adds to all the ones above it, and pays 15% more ink.', layers),
    section('MATCHES', `MATCHES: ${all.filter((m) => c.matches.includes(m)).length} OF ${all.length}`, `Fronts and backs that go together. The first time you make one, there’s ${MATCH_INK} ink in it. Tap one to see both sides.`, pairs),
    section('EVENTS', `THINGS THAT HAVE HAPPENED: ${c.seen.length} OF ${EVENT_IDS.length}`, 'It’s marked with a ? on the way.', sights),
    section('EVERYBODY', `EVERYBODY: ${beaten.length} OF ${EVERYBODY.length}`, 'Beat them once, and you can tap one to see all they do.', folk),
    section('CARDS', 'CARDS', 'Play a card, either side up, and you get to know it. Three stars, and its front’s a little better for good.', cards));
  if (c.log.length) {
    const past = el('div', 'log');
    for (const p of c.log) past.append(el('div', `past ${p.end}`, `<span class="disc">${portrait(p.hero)}</span><span><b>${p.end === 'desk' ? 'Finished the last page' : p.end === 'won' ? 'Beat CULL' : p.end === 'quit' ? 'Put it down' : p.foe ? `${ENEMIES[p.foe].name} got you` : 'Lost'}</b><br>${PLACES[p.place].name}, stop ${p.stop} of ${p.of}. ${p.day ? 'A run of the day.' : p.own ? 'Odd rules.' : p.layer ? `Layer ${p.layer}.` : 'The top layer.'}</span>`));
    s.append(section('RUNS', 'THE LAST FEW RUNS', 'Newest first.', past));
  }
  turnTo(pages.some((x) => x.dataset.name === page) ? page : 'NOTES');
  s.append(button('MOVE YOUR GAME', 'plain', move), button('DONE', 'main', leave));
  return s;
}

/** Who to be. Tap somebody who's not coming yet, and it says what'd change their mind. */
export function heroPicker(c: Career, changed: () => void): HTMLElement {
  const p = el('div', 'layer heroes'), row = el('div', 'faces'), said = el('p', 'note', `<b>${HEROES[c.hero].name}</b> ${HEROES[c.hero].life} life. ${marked(HEROES[c.hero].gift)}`);
  for (const h of met(c)) {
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
/** `2026-12-23`, as anybody'd say it. */
export const said = (day: string): string => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
/** What today's is, before you set out on it. */
export function today(c: Career, k: Kit, saved: boolean, begin: () => void): void {
  overlay('THE RUN OF THE DAY', (box, shut) => {
    const best = c.days[k.day!];
    box.append(el('p', 'note', `${said(k.day!)}. The same for everybody, whatever they’ve got. It doesn’t count for layers, but it pays.`), standing(k.hero), el('p', '', `<b>${HEROES[k.hero].name}</b>, with ${deckOf(k)}`),
      ...k.twists!.map((t) => el('div', 'tool', `<div><h4>${TWISTS[t].name}</h4><p>${marked(TWISTS[t].text)}</p></div>`)), el('p', 'note', best ? `Your best today: <b>${best}</b>` : 'You’ve not had a go at it yet.'));
    if (saved) box.append(el('p', 'note', 'You’re in the middle of a run. This’d be instead of it.'));
    box.append(button(saved ? 'LOSE THAT ONE, AND START' : 'START', 'main', () => { shut(); begin(); }));
  }, 'BACK');
}
/** Any of the odd rules, as many as you like. */
export function ownRules(c: Career, saved: boolean, begin: (picked: TwistId[]) => void): void {
  overlay('ODD RULES', (box, shut) => {
    const picked = new Set(c.odd), go = button('', 'main', () => { shut(); begin(TWIST_IDS.filter((t) => picked.has(t))); });
    const say = () => { go.textContent = `${saved ? 'LOSE THAT RUN, AND START' : 'START'}${picked.size ? ` WITH ${picked.size}` : ''}`; go.disabled = !picked.size; };
    const list = el('div', 'rules');
    for (const t of TWIST_IDS) {
      const b = button(`<h4>${TWISTS[t].name}</h4><p>${marked(TWISTS[t].text)}</p>`, 'rule', () => {
        if (!picked.delete(t)) picked.add(t);
        c.odd = [...picked];
        b.setAttribute('aria-pressed', String(picked.has(t)));
        sfx('select', 0.5, picked.has(t) ? 1.2 : 0.8);
        say();
      });
      b.setAttribute('aria-pressed', String(picked.has(t)));
      list.append(b);
    }
    say();
    box.append(el('p', 'note', `Turn on as many as you like, and set out as ${HEROES[heroOf(c)].name}. It pays the same, but it doesn’t open any layers.`), list, go);
  }, 'BACK');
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
  const st = r.stage, won = st.k === 'won', desk = r.place === 'desk', quit = st.k === 'lost' && st.quit, s = el('div', `screen ending ${seenOff(r) ? 'won' : 'lost'}`), at = nodeAt(r), can = affordable(c);
  const drawn = r.deck.filter((x) => x.back !== null).length, pairs = r.deck.filter((x) => matchOf(x.id, x.back)).length, list = el('div', 'list');
  if (can) list.append(button(`THE DRAWING BOARD <small>${can} ${can === 1 ? 'thing' : 'things'} you could draw</small>`, 'main', toBoard));
  const two = el('div', 'pair');
  two.append(button('YOUR DECK', 'plain', () => showCards('YOUR DECK', r.deck)), button('TITLE', 'plain', home));
  list.append(button('GO AGAIN', can ? 'plain' : 'main', again), two);
  const { day } = r.kit;
  if (day) {
    const b = button('COPY YOUR SCORE', 'plain', () => {
      void navigator.clipboard.writeText(`ULTRAGUY: DOUBLE SIDED, ${said(day)}. ${HEROES[r.kit.hero].name}: ${score(r)}${won ? ', all the way' : `, as far as ${PLACES[r.place].name}`}. ${location.origin}${location.pathname}`).then(() => { b.textContent = 'COPIED'; }, () => { b.textContent = 'COULDN’T COPY IT'; });
    });
    list.append(b);
  }
  const top = best(r), left = r.tally.left, them = !won && !quit && at?.foes[0], who = them ? standing(ENEMIES[them].art) : (el('div', '', figure(r.kit.hero, 'hero', won ? 'win' : 'stand')).firstElementChild as HTMLElement), last = el('div', 'last');
  last.append(who);
  if (top) {
    const b = button('', 'hardest', () => bothSides(top.card));
    b.setAttribute('aria-label', `${frontOf(top.card).name} did the most: ${top.n} damage. See both sides`);
    b.append(sideEl(frontOf(top.card), `front r-${CARDS[top.card.id].rarity}${top.card.fine ? ' fine' : ''}`), el('p', '', `DID THE MOST<b>${top.n} damage</b>`));
    last.append(b);
  }
  const paid = el('div', 'receipt', `${got.lines.map((l, i) => `<div style="--i:${i}"><span>${l.label}</span>${inkOf(l.ink)}</div>`).join('')}`
    + `${got.notes.map((n, i) => `<div class="noted" style="--i:${got.lines.length + i}"><span>✓ ${NOTES[n].name}</span>${inkOf(NOTES[n].ink)}</div>`).join('')}<div class="sum"><span>INK</span>${inkOf(got.total)}</div>`);
  s.append(el('div', 'city'), last, el('div', 'head', `<h2>${won ? PLACES[r.place].down : desk ? PLACES.behind.down : quit ? 'ANOTHER TIME' : 'TURNED OVER'}</h2><p>${won && desk ? 'You turned it over, and there was a back on it, and it was yours. So that’s all of it, front and back. The lamp’s still on. You’ve left it on, in case.' : desk ? 'That was a win before you went through the door, and it still is. The page isn’t finished yet, that’s all.' : won && r.kit.hero === 'cull' ? 'It looked at you. You looked at it. Neither of you had ever been seen by somebody who knew what it was like. Then you both went and finished the backs of things.' : won ? 'It was a camera, all along. Nobody had ever looked back at it before. Then everybody went home, and finished the backs of things.' : quit ? 'You put it down for now. What you did still counts.' : `${stopName(at!)} got you, at stop ${rowOf(r) + 1} of ${r.map.length}, ${PLACES[r.place].name}.${left ? ` ${left[1] > 1 ? 'They' : 'It'} had ${left[0]} life left${left[1] > 1 ? ' between them' : ''}.` : ''}`}</p>`
    + `${day ? `<p class="opened">SCORE ${score(r)}${score(r) >= (c.days[day] ?? 0) ? ': YOUR BEST TODAY' : `. Your best today’s ${c.days[day]}`}</p>` : ''}<p class="note">${r.kit.layer ? `Layer ${r.kit.layer}. ` : ''}${r.deck.length} cards, ${drawn} ${drawn === 1 ? 'back' : 'backs'} drawn, ${pairs ? `${pairs} ${pairs === 1 ? 'match' : 'matches'}, ` : ''}${r.tools.length} ${r.tools.length === 1 ? 'tool' : 'tools'}.</p>${c.pages >= PAGES.length && got.pages[1] ? '<p class="opened">THAT’S EVERY PAGE. Next time you beat CULL, look behind it.</p>' : ''}${got.opened ? `<p class="opened">LAYER ${got.opened} IS OPEN: ${LAYERS[got.opened - 1]}</p>` : ''}${got.heroes.map((h) => `<p class="opened">${HEROES[h].name} CAN GO INSTEAD NOW: pick who on the title. ${HEROES[h].gift}</p>`).join('')}${starLines(stars)}`), ...(got.pages[1] ? [el('p', 'note found', got.pages[1] === 1 ? 'You found a page of somebody’s notebook:' : 'You found some pages of somebody’s notebook:'), pageList(got.pages[0], got.pages[0] + got.pages[1])] : []), paid, list);
  return s;
}
