import './style.css';
import { type NewStar, affordable, endRun, finished, kitOf, learn, pairUp } from './game/career';
import { dayOf, kitFor, seedOf } from './game/daily';
import type { EnemyId } from './game/enemies';
import { startFight } from './game/fight';
import { PLACES, type PlaceId } from './game/places';
import { arrive, weather } from './ui/fx';
import { type Run, newRun, nodeAt, seenOff, settle, travel } from './game/run';
import { career, dropRun, loadRun, saveCareer, saveRun } from './save';
import { Battle } from './ui/battle';
import { board, book, ending, heroPicker, inkOf, layerPicker, ownRules, starLines, today } from './ui/career';
import { button, el } from './ui/dom';
import { openFlipside } from './ui/flipside';
import { forget, gains } from './ui/gains';
import { bolts, event, map, menu, rest, reward, shop, showCards, title, toolBar, toolbox, where } from './ui/screens';
import { start, tune } from './ui/sound';

const app = document.getElementById('app')!;
app.style.setProperty('--portraits', `url("${new URL(`${import.meta.env.BASE_URL}cards.webp`, location.href).href}")`);
app.style.setProperty('--poses', `url("${new URL(`${import.meta.env.BASE_URL}poses.webp`, location.href).href}")`);
let run: Run | null = null, battle: Battle | null = null, learnt: NewStar[] = [];

/** Clears the way for the next screen. Gives back how far down the last one was, if this is the same one again. */
function clear(screen = ''): number {
  const at = screen ? app.querySelector(`.screen[data-is="${screen}"]`)?.scrollTop ?? 0 : 0;
  battle?.destroy();
  battle = null;
  app.replaceChildren();
  return at;
}
function put(screen: string, e: HTMLElement, at = 0): void {
  e.dataset.is = screen;
  app.append(e);
  e.scrollTop = at;
  if (screen !== last) arrive(e);
  last = screen;
}
let last = '';
function home(): void {
  const at = clear('title');
  app.dataset.place = '';
  forget();
  run = null;
  tune('cover');
  const again = () => { saveCareer(); home(); };
  put('title', title(loadRun(), { start: () => begin(), resume: () => { start(); run = loadRun(); show(); }, board: toBoard, book: toBook, flip: toFlip, today: career.runs ? () => { const k = kitFor(dayOf(new Date())); today(career, k, !!loadRun(), () => begin(k)); } : null, odd: career.runs >= 3 ? () => ownRules(career, !!loadRun(), (twists) => begin({ ...kitOf(career), twists, own: true })) : null }, inkOf(career.ink), affordable(career), finished(career),
    [...(career.runs ? [heroPicker(career, again)] : []), ...(career.open ? [layerPicker(career, again)] : [])], kitOf(career).hero), at);
}
function toBoard(): void {
  const at = clear('board');
  tune('shop');
  put('board', board(career, () => { saveCareer(); toBoard(); }, home), at);
}
function toBook(): void {
  clear();
  put('book', book(career, home));
}
/** The other game: FLIPSIDE. It minds its own business. */
function toFlip(): void {
  tune('memories');
  openFlipside({ put: (screen, e) => { const at = clear(screen); app.dataset.place = ''; put(screen, e, at); }, leave: home });
}
function begin(kit = kitOf(career)): void {
  start();
  learnt = [];
  run = newRun(kit.day ? seedOf(kit.day) : (Math.random() * 2 ** 31) | 0, kit);
  career.runs++;
  saveCareer();
  show();
}

function deckButton(r: Run): HTMLElement { const b = button(`DECK <b>${r.deck.length}</b>`, 'plain', () => showCards('YOUR DECK', r.deck)); b.dataset.deck = ''; return b; }
/** Puts up whatever the run's in the middle of. */
function show(): void {
  const r = run;
  if (!r) { home(); return; }
  if (r.stage.k === 'fight' && r.fight?.over) { // (or left just as it ended)
    learnt = learn(career, r.fight);
    settle(r);
  } else if (r.stage.k !== 'reward') learnt = [];
  const st = r.stage;
  if (st.k === 'won' || st.k === 'lost') {
    const got = endRun(career, r);
    dropRun();
    saveCareer();
    forget();
    clear();
    tune(st.k !== 'won' ? (seenOff(r) ? 'cover' : 'turned') : r.place === 'desk' ? 'ending' : 'jingle_victory');
    run = null;
    put('ending', ending(r, career, got, learnt, () => begin(r.kit.day ? r.kit : r.kit.own ? { ...kitOf(career), twists: r.kit.twists, own: true } : undefined), toBoard, home));
    return;
  }
  const fresh = pairUp(career, r);
  saveRun(r);
  saveCareer();
  const p = PLACES[r.place];
  app.dataset.place = r.place;
  const at = clear(st.k), bar = el('header', 'top');
  bar.append(
    el('div', 'hp', st.k === 'fight' ? `STOP ${r.path.length} OF ${r.map.length}` : `LIFE <b>${r.hp}</b>/${r.maxHp} ${bolts(r.bolts)}`),
    ...(r.tools.length || (r.stickers.length && st.k !== 'fight') ? [toolBar(r)] : []),
    deckButton(r),
    button('MENU', 'plain', () => menu(home, () => { r.stage = { k: 'lost', quit: true }; r.fight = null; learnt = []; show(); })),
  );
  app.append(bar);
  if (st.k === 'fight') {
    const stop = nodeAt(r)!.stop;
    tune(stop === 'boss' ? p.bossTune : stop === 'miniboss' ? 'boss' : p.tune);
    battle = new Battle(r.fight!, { changed: () => saveRun(r), done: () => show(), pile: showCards, place: r.place });
    app.append(battle.root);
    gains(r);
    return;
  }
  tune(st.k === 'shop' || st.k === 'rest' ? 'shop' : 'way');
  put(st.k, st.k === 'start' ? toolbox(r, show) : st.k === 'map' ? map(r, show) : st.k === 'where' ? where(r, show) : st.k === 'event' ? event(r, show) : st.k === 'reward' ? reward(r, show, starLines(learnt)) : st.k === 'shop' ? shop(r, show) : rest(r, show), at);
  if (st.k === 'map') app.querySelector('.map')?.prepend(weather(r.place));
  gains(r, fresh);
}

addEventListener('pointerdown', start, { once: true });
addEventListener('keydown', start, { once: true });
home();
if (import.meta.env.DEV) Object.assign(window, { game: { get run() { return run; }, career, show, home,
  /** Straight into somewhere, or a fight there with whoever you like. */
  at(place: PlaceId, ...foes: EnemyId[]) {
    if (!run) begin();
    const r = run!;
    r.stage = { k: 'where', places: [place] };
    travel(r, place);
    if (foes.length) { r.path = [0]; r.map[0][0].foes = foes; r.stage = { k: 'fight' }; r.fight = startFight(r.deck, r.hp, r.maxHp, foes, r.dice, r.tools, undefined, r.kit.hero); }
    show();
  } } });

// To play with no signal (public/sw.js). Not while it's being worked on: it'd keep handing back the old code
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
