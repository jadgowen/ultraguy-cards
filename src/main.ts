import './style.css';
import { type Run, newRun, nodeAt, settle } from './game/run';
import { dropRun, keep, kept, loadRun, saveRun } from './save';
import { Battle } from './ui/battle';
import { button, el } from './ui/dom';
import { ending, map, menu, rest, reward, shop, showCards, title, toolBar, bolts } from './ui/screens';
import { start, tune } from './ui/sound';

const app = document.getElementById('app')!;
app.style.setProperty('--portraits', `url("${new URL(`${import.meta.env.BASE_URL}cards.webp`, location.href).href}")`);
let run: Run | null = null, battle: Battle | null = null;

function clear(): void {
  battle?.destroy();
  battle = null;
  app.replaceChildren();
}
function home(): void {
  clear();
  run = null;
  tune('title');
  app.append(title(loadRun(), begin, () => { start(); run = loadRun(); show(); }));
}
function begin(): void {
  start();
  run = newRun((Math.random() * 2 ** 31) | 0);
  kept.runs++;
  keep();
  show();
}
function finished(r: Run): void {
  kept.best = Math.max(kept.best, r.path.length);
  if (r.stage.k === 'won') kept.wins++;
  keep();
  dropRun();
}

/** Puts up whatever the run's in the middle of. */
function show(): void {
  const r = run;
  if (!r) { home(); return; }
  if (r.stage.k === 'fight' && r.fight?.over) settle(r); // (left just as it ended)
  const st = r.stage, at = app.querySelector(`.screen.${st.k}`)?.scrollTop ?? 0; // (still there: still where you'd got to)
  clear();
  if (st.k === 'won' || st.k === 'lost') {
    finished(r);
    tune(st.k === 'won' ? 'jingle_victory' : 'title');
    app.append(ending(r, begin, home));
    return;
  }
  saveRun(r);
  const bar = el('header', 'top');
  bar.append(
    el('div', 'hp', st.k === 'fight' ? `STOP ${r.path.length} OF ${r.map.length}` : `LIFE <b>${r.hp}</b>/${r.maxHp} ${bolts(r.bolts)}`),
    ...(r.tools.length ? [toolBar(r)] : []),
    button(`DECK <b>${r.deck.length}</b>`, 'plain', () => showCards('YOUR DECK', r.deck)),
    button('MENU', 'plain', () => menu(home, () => { dropRun(); home(); })),
  );
  app.append(bar);
  if (st.k === 'fight') {
    const stop = nodeAt(r)!.stop;
    tune(stop === 'boss' ? 'boss_vertex' : stop === 'miniboss' ? 'boss' : 'chase');
    battle = new Battle(r.fight!, { changed: () => saveRun(r), done: () => show(), pile: showCards });
    app.append(battle.root);
    return;
  }
  tune('shop');
  app.append(st.k === 'map' ? map(r, show) : st.k === 'reward' ? reward(r, show) : st.k === 'shop' ? shop(r, show) : rest(r, show));
  app.querySelector('.screen')!.scrollTop = at;
}

addEventListener('pointerdown', start, { once: true });
addEventListener('keydown', start, { once: true });
home();
if (import.meta.env.DEV) Object.assign(window, { game: { get run() { return run; }, show } });
