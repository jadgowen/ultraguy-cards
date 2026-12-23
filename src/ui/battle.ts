// A fight, on screen. The rules (src/game/fight.ts) have already happened by the time anything moves here: this acts out the
// events they reported, then shows things as they are. A card's played by tapping it and then who it's for (or tapping it
// again), by dragging it there, or by its number.
import { type Held, PERKS, type Perk, aimed, facing, otherSide } from '../game/cards';
import { ENEMIES } from '../game/enemies';
import { type Fight, type FightEvent, type Who, alive, canPeel, canPlay, choose, endTurn, peel, play } from '../game/fight';
import { type Forecast, forecast } from '../game/forecast';
import { MATCHES, type MatchId, matchOf } from '../game/matches';
import { STICKERS } from '../game/stickers';
import { DARES } from '../game/dares';
import { TOOLS } from '../game/tools';
import { GLOSSARY, coming, describe, intentWords, intents } from '../game/words';
import { keep, kept } from '../save';
import { HEROES } from '../game/heroes';
import { type Pose, art, figure, icon, portrait, strike } from './art';
import { type CardEl, cardEl, marked, meanings, paint } from './cardView';
import { button, el, wait as pause } from './dom';
import type { PlaceId } from '../game/places';
import { Fx, calm, weather } from './fx';
import { lastStand, sfx, turnTo } from './sound';

const TIPS = [
  'Tap a card, then who it’s for. (Or drag it there.)',
  'It turned over! Its back’s BLANK: that’s the side you’ll draw next time.',
  'Play a BLANK and it turns over again, front up. END TURN when you’re out of energy.',
  'Win, and you get to draw something on one of those backs.',
];

/** The first time you've got one. */
const NEWS = { sticker: 'Stickers: they’re free, and work once. Tap one.', dare: 'A DARE: do it, and win, and it pays. Or don’t.' };

interface Body { root: HTMLElement; sprite: HTMLElement; bar: HTMLElement; life: HTMLElement; /** What'd come off, if you did what you're thinking of. */ ghost: HTMLElement; shield: HTMLElement; marks: HTMLElement; intent?: HTMLElement; coming: HTMLElement }
export interface Hooks { changed(): void; done(): void; pile(title: string, cards: readonly Held[]): void; place: PlaceId }

/** What lasts all fight: what it's called, what the badge says, and what that means. */
const LASTING: Record<Perk, { name: string; mark: string; title: string }> = {
  aegis: { name: 'FORCE FIELD', mark: 'FIELD', title: 'Every turn starts with SHIELD' },
  spring: { name: 'SPRING HEELS', mark: 'HEELS', title: 'SHIELD for every card you turn over' },
  sketch: { name: 'ROUGH SKETCH', mark: 'SKETCH', title: 'What BLANKS deal' },
  rope: { name: 'ROPED ON', mark: 'ROPE', title: 'More cards every turn' },
  turret: { name: '', mark: '', title: '' }, // (it's got its own)
  oil: { name: 'OILED', mark: 'OIL', title: 'More damage from every TURRET' },
  line: { name: 'PRODUCTION LINE', mark: 'LINE', title: 'More TURRETS every turn' },
  plate: { name: 'RIVETED ON', mark: 'PLATE', title: 'SHIELD for each TURRET, every turn' },
  dynamo: { name: 'DYNAMO', mark: 'DYNAMO', title: 'SPARK every turn' },
  cling: { name: 'STATIC CLING', mark: 'CLING', title: 'SPARK for every card you turn over' },
  encore: { name: 'ENCORE', mark: 'ENCORE', title: 'Your first card each turn happens twice' },
  form: { name: 'ULTRA FORM', mark: 'FORM', title: 'More POWER every turn' },
  scrap: { name: 'NO WASTE', mark: 'WASTE', title: 'SHIELD for every card DELETED' },
  lens: { name: 'THE RED LIGHT', mark: 'LIGHT', title: 'Damage to everyone for every card DELETED' },
  hum: { name: 'STILL HUMMING', mark: 'HUM', title: 'Attacks only use up half your SPARK' },
};

export class Battle {
  readonly root = el('div', 'battle');
  private readonly you: Body;
  private readonly foes: Body[];
  private readonly line = el('div', 'foes');
  private readonly hand = el('div', 'hand');
  private readonly bubble = el('div', 'bubble');
  private readonly tip = el('div', 'tip');
  private readonly fx = new Fx();
  private readonly energy = el('div', 'energy');
  private readonly stuck = el('div', 'stuck');
  private readonly dare = el('div', 'dare');
  /** The sticker you've got hold of. */
  private held: number | null = null;
  private readonly drawPile: HTMLButtonElement;
  private readonly discardPile: HTMLButtonElement;
  private readonly end: HTMLButtonElement;
  private readonly cards = new Map<number, CardEl>();
  private shown: number[];
  private picked: number | null = null;
  private over: number | null = null;
  private aim = 0;
  /** Nothing to be touched: it's acting something out (or it's not been drawn yet) */
  private busy = true;
  private gone = false;
  /** They've tapped while it's acting something out: get on with it. */
  private hurry = false;
  /** How you're standing, and when you'll stop. */
  private posed: Pose = 'stand';
  private relax = 0;
  /** Matches that have had their name up already, this fight. */
  private readonly named = new Set<MatchId>();
  private drag: { uid: number; id: number; x: number; y: number; moved: boolean; was: boolean } | null = null;
  private readonly listeners = new AbortController();

  constructor(private readonly f: Fight, private readonly hooks: Hooks) {
    this.you = this.body('you', HEROES[f.hero].name, f.hero, false);
    this.foes = f.foes.map((_, i) => this.foe(i));
    const arena = el('div', 'arena'), bar = el('div', 'controls');
    this.line.append(...this.foes.map((b) => b.root));
    arena.append(this.you.root, this.line);
    this.drawPile = button('', 'pile', () => hooks.pile('STILL TO DRAW', [...f.draw].sort((a, b) => a.uid - b.uid)));
    this.discardPile = button('', 'pile', () => hooks.pile('DISCARDED', f.discard));
    this.end = button('END TURN', 'end', () => void this.endTurn());
    bar.append(this.energy, this.drawPile, this.discardPile, this.stuck, this.end);
    if (f.dare) this.root.append(this.dare);
    const city = el('div', 'city');
    city.append(weather(hooks.place));
    this.root.append(city, arena, this.tip, bar, this.hand, this.bubble, this.fx.layer);
    this.root.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('.arena, .city') && !e.target.closest('.foe')) { this.held = null; this.pick(null); } });
    this.root.addEventListener('pointerdown', () => { if (this.busy) this.hurry = true; }, true);
    const on = { signal: this.listeners.signal };
    addEventListener('resize', () => this.layout(), on);
    addEventListener('keydown', (e) => this.key(e), on);
    addEventListener('pointermove', (e) => this.dragMove(e), on);
    addEventListener('pointerup', (e) => this.dragEnd(e), on);
    addEventListener('pointercancel', () => { this.drag = null; this.layout(); }, on);
    // Just begun: it's all dealt out. Come back to: it's as it was
    const fresh = f.events.length > 0;
    if (fresh && kept.tips === 3) { kept.tips = 4; keep(); } // (they've won one, so they know)
    this.shown = fresh ? [] : f.hand.map((c) => c.uid);
    requestAnimationFrame(() => { if (this.gone) return; this.busy = false; this.refresh(fresh); this.showTip(); if (fresh) void this.open(); });
    f.foes.forEach((x, i) => { if (this.halfway(i, x.hp)) this.foes[i].root.classList.add('cross'); });
  }
  /** Somebody big gets a proper entrance. */
  private async open(): Promise<void> {
    const i = this.f.foes.findIndex((x) => ENEMIES[x.id].big);
    if (i >= 0 && !calm()) {
      const d = ENEMIES[this.f.foes[i].id];
      this.busy = true;
      this.fx.banner(d.name, d.colour, kept.quick ? 700 : 1500);
      this.fx.drop(this.foes[i].sprite, kept.quick ? 260 : 480);
      await this.wait(480);
      if (this.gone) return;
      sfx('explode', 0.5, 0.7);
      this.shake();
      this.fx.ring(this.foes[i].sprite, d.colour, 2);
      await this.wait(700);
      if (this.gone) return;
    }
    await this.act();
  }
  private wait(ms: number): Promise<void> { return pause(ms * (this.hurry ? 0.2 : kept.quick ? 0.45 : 1)); }
  private halfway(i: number, hp: number): boolean { const x = this.f.foes[i]; return !!ENEMIES[x.id].big && hp > 0 && hp <= x.maxHp / 2; }
  private shake(): void { if (!calm()) this.root.animate([{ translate: '0' }, { translate: '-8px 4px' }, { translate: '7px -4px' }, { translate: '0' }], { duration: 260 }); }
  destroy(): void { this.gone = true; this.listeners.abort(); this.root.remove(); }

  private foe(i: number): Body {
    const d = ENEMIES[this.f.foes[i].id], b = this.body('foe', d.name, d.art, !!d.big);
    b.root.style.setProperty('--glow', d.colour);
    b.root.addEventListener('click', () => this.tapFoe(i));
    b.root.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && !this.drag && !this.busy) { this.aim = i; this.look(); if (this.picked === null && this.held === null) this.say(this.about(i)); } });
    b.root.addEventListener('pointerleave', () => { if (this.picked === null && this.held === null) this.say(''); });
    return b;
  }
  private body(cls: string, name: string, art: string, big: boolean): Body {
    const root = el('div', `body ${cls}${big ? ' big' : ''}`);
    const intent = cls === 'foe' ? el('div', 'intent') : undefined;
    const sprite = el('div', 'sprite', cls === 'you' ? figure(art) : portrait(art)), under = el('div', 'under'), bar = el('div', 'bar'), life = el('span', 'life'), ghost = el('div', 'ghost'), shield = el('div', 'shield'), marks = el('div', 'marks'), coming = el('div', 'coming');
    bar.append(el('i'), ghost, life);
    under.append(shield, bar, coming);
    if (intent) root.append(intent);
    root.append(sprite, el('div', 'who', name), under, marks);
    return { root, sprite, bar, life, ghost, shield, marks, intent, coming };
  }
  private at(who: Who): Body { return who === 'you' ? this.you : this.foes[who]; }
  private setLife(who: Who, hp: number, block: number): void {
    const b = this.at(who), most = who === 'you' ? this.f.you.maxHp : this.f.foes[who].maxHp;
    b.life.textContent = `${hp}/${most}`;
    b.bar.style.setProperty('--full', String(hp / most));
    b.shield.innerHTML = block ? `${icon('block')}<b>${block}</b>` : '';
    b.bar.classList.toggle('shielded', block > 0);
  }

  /** Everything as it really is. (But for the hand, if it's still to be dealt) */
  private refresh(undealt = false): void {
    const f = this.f;
    turnTo(f.hand.length ? (f.hand.filter((c) => c.over).length / f.hand.length) * 1.5 : 0);
    for (const who of ['you', ...f.foes.map((_, i) => i)] as Who[]) {
      const x = who === 'you' ? f.you : f.foes[who], b = this.at(who);
      this.setLife(who, x.hp, x.block);
      const m = (['power', 'open', 'dazed'] as const).filter((k) => x[k]).map((k) => `<span class="mark m-${k}" title="${k.toUpperCase()}: ${GLOSSARY[k.toUpperCase()]}">${icon(k)}${x[k]}</span>`);
      if (who !== 'you') {
        const e = f.foes[who];
        if (e.spikes) m.push(`<span class="mark" title="SPIKES: ${GLOSSARY.SPIKES}">${icon('spikes')}${e.spikes}</span>`);
        if (e.mist) m.push(`<span class="mark" title="MIST: ${GLOSSARY.MIST}">${icon('mist')}${e.mist}</span>`);
        if (e.guard) m.push(`<span class="mark m-guard" title="${GLOSSARY[e.guard === 'front' ? 'FRONTS' : 'BACKS']}">${icon('block')}${e.guard === 'front' ? 'FRONTS' : 'BACKS'}</span>`);
      }
      if (who === 'you') {
        if (f.spark) m.push(`<span class="mark m-spark" title="SPARK: ${GLOSSARY.SPARK}">${icon('spark')}${f.spark}</span>`);
        if (f.perks.turret) m.push(`<span class="mark m-turret" title="TURRETS: ${GLOSSARY.TURRETS}">${icon('turret')}${f.perks.turret}</span>`);
        if (f.flips > 2 || (f.flips && (f.tools.includes('viewport') || f.hand.some((c) => facing(c).fx.some((x) => 'per' in x && x.per === 'flips'))))) m.push(`<span class="mark" title="Cards turned over this turn">↻ ${f.flips}</span>`);
        if (f.hero === 'cull' && f.erased.length) m.push(`<span class="mark" title="DELETED this fight">${icon('cull')}${f.erased.length}</span>`);
        for (const k of PERKS) if (f.perks[k] && LASTING[k].mark) m.push(`<span class="mark" title="${LASTING[k].title}">${LASTING[k].mark} ${f.perks[k]}</span>`);
      }
      b.marks.innerHTML = m.join('');
      if (who !== 'you' && f.foes[who].drawn) this.trace(who, f.foes[who].drawn!);
      b.root.classList.toggle('dead', x.hp <= 0);
      if (b.intent && who !== 'you') b.intent.innerHTML = x.hp > 0 && !f.over ? intents(f, f.foes[who]).map((i) => `<span class="n-${i.icon}">${icon(i.icon)}${i.label}</span>`).join('') : '';
    }
    this.you.coming.title = 'What you’d lose if you ended your turn now';
    this.energy.innerHTML = `<b>${f.energy}</b>`;
    this.energy.classList.toggle('none', f.energy === 0);
    this.drawPile.innerHTML = `<b>${f.draw.length}</b> TO DRAW`;
    this.discardPile.innerHTML = `<b>${f.discard.length}</b> DISCARDED`;
    this.end.disabled = this.busy || !!f.over || f.choosing > 0;
    this.end.classList.toggle('ready', !f.hand.some((c) => canPlay(f, c.uid)));
    this.dared();
    this.stickers();
    this.root.classList.toggle('choosing', f.choosing > 0);
    this.shown = undealt ? [] : f.hand.map((c) => c.uid);
    this.syncHand();
  }
  private syncHand(turning?: Map<number, number>): void {
    for (const uid of this.shown) {
      if (this.cards.has(uid)) continue;
      const c = this.f.hand.find((h) => h.uid === uid);
      if (!c) continue;
      const e = cardEl(c, c.over !== ((turning?.get(uid) ?? 0) % 2 === 1));
      e.addEventListener('pointerdown', (ev) => this.dragStart(ev, uid));
      e.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && !this.drag && !this.busy) { this.over = uid; this.look(); } });
      e.addEventListener('pointerleave', () => { if (this.over === uid) { this.over = null; this.look(); } });
      // Off the draw pile
      e.style.transform = `translate(${-this.hand.clientWidth * 0.1}px, 60px) scale(0.3) rotate(-20deg)`;
      e.style.opacity = '0';
      this.hand.append(e);
      this.cards.set(uid, e);
      void e.offsetWidth;
      e.style.opacity = '';
    }
    for (const c of this.f.hand) this.cards.get(c.uid)?.classList.toggle('pinned', !!c.pin && !turning);
    for (const [uid, e] of this.cards) if (!this.shown.includes(uid)) { this.cards.delete(uid); this.toDiscard(e); }
    if (!turning) for (const c of this.f.hand) this.cards.get(c.uid)?.classList.toggle('over', c.over);
    this.look();
  }
  private toDiscard(e: CardEl): void {
    e.style.pointerEvents = 'none';
    e.style.transform = `translate(${this.hand.clientWidth * 0.9}px, 40px) scale(0.25) rotate(25deg)`;
    e.style.opacity = '0';
    setTimeout(() => e.remove(), 350);
  }

  private dared(): void {
    const f = this.f, d = f.dare && DARES[f.dare];
    if (!d) return;
    const how = d.how(f, f.over === 'won'), was = this.dare.dataset.how, at = how === 'open' && 'at' in d ? d.at?.(f) : '';
    this.dare.innerHTML = `<b>${how === 'done' ? '✓ DARE DONE' : how === 'failed' ? '✗ DARE' : 'DARE'}</b> <span>${marked(d.text)}</span> <small>${icon('bolt')}${d.bolts}${at ? `, ${at}` : ''}</small>`;
    this.dare.dataset.how = how;
    if (was === 'open' && how === 'done') { sfx('checkpoint', 0.7); this.dare.animate([{ scale: '1' }, { scale: '1.15' }, { scale: '1' }], { duration: 350 }); }
  }
  private stickers(): void {
    const f = this.f, s = this.held === null ? null : STICKERS[f.stickers[this.held]];
    this.stuck.replaceChildren(...f.stickers.map((id, i) => {
      const b = button(art(STICKERS[id].art), `sticker${i === this.held ? ' held' : ''}`, () => this.tapSticker(i));
      b.title = `${STICKERS[id].name}: ${describe(STICKERS[id])}`;
      b.setAttribute('aria-label', b.title);
      return b;
    }));
    if (!s) return;
    const at = f.foes[this.aim]?.hp > 0 ? this.aim : alive(f)[0];
    this.foes.forEach((b, i) => { b.root.classList.toggle('target', aimed(s) && f.foes[i].hp > 0); b.root.classList.toggle('aimed', aimed(s) && i === at); });
    this.say(`<h4>${s.name}</h4><p>${marked(describe(s))}</p>${meanings(s)}<p class="how">${aimed(s) && alive(f).length > 1 ? 'Now tap who it’s for.' : 'Tap it again to peel it off.'} You only get to once.</p>`);
  }
  private tapSticker(i: number): void {
    if (this.busy || !canPeel(this.f, i)) return;
    const s = STICKERS[this.f.stickers[i]], live = alive(this.f);
    if (this.held === i && (!aimed(s) || live.length === 1)) { void this.peel(i, aimed(s) ? live[0] : undefined); return; }
    this.held = this.held === i ? null : i;
    this.pick(null);
  }
  private async peel(i: number, at?: number): Promise<void> {
    if (!peel(this.f, i, at)) return;
    if (!kept.met.sticker) { kept.met.sticker = true; keep(); this.showTip(); }
    this.held = null;
    this.hooks.changed();
    this.stickers();
    await this.act();
  }

  /** Where the hand goes, what's lifted out of it, and what's said about it. */
  private look(): void {
    const f = this.f, up = this.drag?.moved ? this.drag.uid : (this.over ?? this.picked), c = f.hand.find((h) => h.uid === up);
    const at = f.foes[this.aim]?.hp > 0 ? this.aim : alive(f)[0];
    const aiming = this.picked ?? (this.drag?.moved ? this.drag.uid : null), ac = f.hand.find((h) => h.uid === aiming);
    for (const h of f.hand) {
      const e = this.cards.get(h.uid);
      if (!e) continue;
      paint(e, h, { fight: f, uid: h.uid, at: aimed(facing(h)) && h.uid === aiming ? at : undefined });
      e.classList.toggle('can', f.choosing > 0 || canPlay(f, h.uid));
      e.classList.toggle('picked', h.uid === this.picked);
    }
    this.foes.forEach((b, i) => { b.root.classList.toggle('target', !!ac && aimed(facing(ac)) && f.foes[i].hp > 0); b.root.classList.toggle('aimed', !!ac && aimed(facing(ac)) && i === at); });
    if (f.choosing) this.say(f.cutting ? '<h4>DELETE ONE</h4><p>Choose a card in your hand. It’s gone till the fight’s over.</p>' : '<h4>TURN ONE OVER</h4><p>Choose a card in your hand.</p>');
    else if (c && !this.drag?.moved) {
      const other = otherSide(c), here = facing(c);
      const how = c.uid !== this.picked ? '' : !canPlay(f, c.uid) ? 'Not enough energy.' : aimed(here) && alive(f).length > 1 ? 'Now tap who it’s for.' : 'Tap it again to play it.';
      this.say(`<h4>↻ OTHER SIDE: ${other.name} (${other.cost})</h4>${c.pin ? `<p class="how">PINNED: ${GLOSSARY.PINNED}</p>` : ''}<p>${marked(describe(other, { fight: f, uid: c.uid, rear: !c.over }))}</p>${meanings(here, other)}${how ? `<p class="how">${how}</p>` : ''}`);
    } else this.say('');
    if (c || f.choosing) this.held = null;
    this.stickers();
    this.foretell();
    this.layout();
  }
  /** What the card you've got hold of would do (or the sticker, or the one you're pointing at), on everybody's life; and what'd be coming after. */
  private foretell(): void {
    const f = this.f;
    this.untell();
    if (this.busy) return;
    const uid = this.picked ?? this.drag?.uid ?? this.over, c = f.hand.find((h) => h.uid === uid), live = alive(f), aim = f.foes[this.aim]?.hp > 0 ? this.aim : live[0];
    let told: Forecast | null = null;
    if (this.held !== null) { const s = STICKERS[f.stickers[this.held]], i = this.held; if (s) told = forecast(f, (g) => peel(g, i, aimed(s) ? aim : undefined)); }
    else if (c && !f.choosing && canPlay(f, c.uid)) {
      const at = aimed(facing(c));
      if (!at || live.length === 1 || c.uid !== this.over || this.picked !== null) told = forecast(f, (g) => play(g, c.uid, at ? aim : undefined));
    }
    const now = f.over ? 0 : coming(f), then = told ? told.coming : now;
    this.you.coming.innerHTML = then !== now ? `<s>−${now}</s> ${then ? `−${then}` : '0'}` : now ? `−${now}` : '';
    this.you.coming.classList.toggle('dire', then >= f.you.hp);
    this.you.coming.classList.toggle('better', then < now);
    // (On a phone, what's said about the card's over the top of that)
    if (then !== now && this.bubble.classList.contains('on')) this.bubble.append(el('p', `after${then < now ? '' : ' worse'}`, `COMING AT YOU: ${now} → <b>${then}</b>`));
    told?.foes.forEach((hp, i) => {
      const e = f.foes[i], b = this.foes[i];
      if (e.hp <= 0 || hp >= e.hp) return;
      b.life.textContent = `${e.hp} → ${hp}`;
      Object.assign(b.ghost.style, { left: `${(100 * hp) / e.maxHp}%`, width: `${(100 * (e.hp - hp)) / e.maxHp}%` });
      b.root.classList.toggle('doomed', !hp);
    });
  }
  private untell(): void {
    for (const b of this.foes) {
      if (b.life.textContent!.includes('→')) b.life.textContent = `${b.life.textContent!.split(' ')[0]}/${this.f.foes[this.foes.indexOf(b)].maxHp}`;
      b.ghost.style.width = '0';
      b.root.classList.remove('doomed');
    }
  }
  private say(html: string): void {
    this.bubble.innerHTML = html;
    this.bubble.classList.toggle('on', !!html);
    this.root.classList.toggle('saying', !!html);
  }
  private about(i: number): string {
    const e = this.f.foes[i];
    if (e.hp <= 0 || this.f.over) return '';
    const m = (['power', 'open', 'dazed'] as const).filter((k) => e[k] > 0).map((k) => `<p><em>${k.toUpperCase()} ${e[k]}</em> ${GLOSSARY[k.toUpperCase()]}</p>`).join('');
    const said = intentWords(this.f, e), means = ['PINNED', 'GLITCH', 'GLITCHES'].filter((w) => new RegExp(`\\b${w}\\b`).test(said)).map((w) => `<p><em>${w}</em> ${GLOSSARY[w]}</p>`).join('');
    const always = (e.guard ? `<p><em>${e.guard === 'front' ? 'FRONTS' : 'BACKS'} GLANCE OFF</em> ${GLOSSARY[e.guard === 'front' ? 'FRONTS' : 'BACKS']}</p>` : '') + (e.spikes ? `<p><em>SPIKES ${e.spikes}</em> ${GLOSSARY.SPIKES}</p>` : '');
    const copies = ENEMIES[e.id].traces ? '<p>It copies whatever you played last. An attack, it draws back at you; the dearer it was, the harder. Give it a BLANK, and nothing comes to it. (Till turn 15. Then it’s had enough of those.)</p>' : '';
    const left = ENEMIES[e.id].leaves ? `<p>Comes apart into ${ENEMIES[e.id].leaves!.length}.</p>` : '';
    return `<h4>${ENEMIES[e.id].name}</h4><p>${marked(said)}</p>${copies}${means}${always}${m}${left}`;
  }
  private layout(): void {
    const W = this.hand.clientWidth, H = this.root.clientHeight, n = this.shown.length;
    const cw = Math.round(Math.max(94, Math.min(164, W / 4.4, H * 0.21))), ch = cw * 1.42;
    this.root.style.setProperty('--cw', `${cw}px`);
    const step = n > 1 ? Math.min(cw * 1.04, (W - cw - 20) / (n - 1)) : 0, mid = (n - 1) / 2;
    const up = this.drag?.moved ? null : (this.over ?? this.picked), wide = this.root.clientWidth > 860, big = Math.max(1.18, Math.min(1.7, 176 / cw, wide ? (H * 0.36) / ch : 9));
    let lifted: number | null = null;
    this.shown.forEach((uid, i) => {
      const e = this.cards.get(uid);
      if (!e || (this.drag?.moved && this.drag.uid === uid)) return;
      let x = W / 2 + (i - mid) * step - cw / 2, y = (i - mid) ** 2 * Math.min(2.2, 14 / (mid * mid || 1)), r = (i - mid) * Math.min(2.4, 7 / (mid || 1)), s = 1;
      if (uid === up) { s = big; r = 0; y = -10; const over = (cw * (s - 1)) / 2; x = Math.max(over + 6, Math.min(W - cw - over - 6, x)); }
      if (uid === up) lifted = x + cw / 2;
      e.style.zIndex = uid === up ? '50' : String(i + 1);
      e.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
    });
    // What's said about it goes beside it, where there's room, and over it where there isn't
    const beside = lifted !== null && wide, off = (cw * big) / 2 + 200;
    this.bubble.style.left = beside ? `${this.hand.offsetLeft + lifted! + (lifted! < W / 2 ? off : -off)}px` : '50%';
    this.root.style.setProperty('--lift', `${lifted === null || beside ? ch : ch * big + 10}px`);
  }

  private pick(uid: number | null): void {
    if (this.busy) return;
    this.picked = uid;
    if (uid !== null) sfx('select', 0.4);
    this.look();
  }
  private tapCard(uid: number, was: boolean): void {
    if (this.busy) return;
    const f = this.f;
    if (f.choosing) { void this.chosen(uid); return; }
    if (!was) { this.pick(uid); return; }
    const c = f.hand.find((h) => h.uid === uid)!;
    if (!canPlay(f, uid)) { this.no(uid); return; }
    if (!aimed(facing(c))) void this.play(uid);
    else if (alive(f).length === 1) void this.play(uid, alive(f)[0]);
    else this.pick(null);
  }
  private tapFoe(i: number): void {
    if (this.busy) return;
    if (this.held !== null && this.f.foes[i].hp > 0 && aimed(STICKERS[this.f.stickers[this.held]])) void this.peel(this.held, i);
    else if (this.picked !== null && this.f.foes[i].hp > 0) {
      if (canPlay(this.f, this.picked)) void this.play(this.picked, i); else this.no(this.picked);
    } else this.say(this.about(i));
  }
  /** It can't be played: it shakes its head. */
  private no(uid: number): void {
    sfx('deflect', 0.5);
    this.cards.get(uid)?.querySelector('.inner')?.animate([{ translate: '0' }, { translate: '-7px' }, { translate: '7px' }, { translate: '0' }], { duration: 180 });
    this.energy.animate([{ scale: '1' }, { scale: '1.35' }, { scale: '1' }], { duration: 250 });
  }

  private dragStart(e: PointerEvent, uid: number): void {
    if (this.busy || e.button) return;
    e.preventDefault();
    this.drag = { uid, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, was: this.picked === uid };
  }
  private dragMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== e.pointerId || this.f.choosing) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) return;
    if (!d.moved) { d.moved = true; this.picked = null; this.over = null; this.look(); }
    const c = this.cards.get(d.uid)!, box = this.hand.getBoundingClientRect();
    c.style.zIndex = '60';
    c.style.transition = 'none';
    c.style.transform = `translate(${e.clientX - box.left - c.offsetWidth / 2}px, ${e.clientY - box.top - c.offsetHeight * 0.75}px) scale(0.92)`;
    const i = this.foeUnder(e);
    if (i >= 0 && i !== this.aim) { this.aim = i; this.look(); }
  }
  private foeUnder(e: PointerEvent): number {
    return this.foes.findIndex((b, i) => { const r = b.root.getBoundingClientRect(); return this.f.foes[i].hp > 0 && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
  }
  private dragEnd(e: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    const el = this.cards.get(d.uid);
    if (el) el.style.transition = '';
    if (!d.moved) { this.tapCard(d.uid, d.was); return; }
    const c = this.f.hand.find((h) => h.uid === d.uid), up = e.clientY < this.hand.getBoundingClientRect().top;
    if (c && up) {
      const live = alive(this.f), at = aimed(facing(c)) ? (live.length === 1 ? live[0] : this.foeUnder(e)) : undefined;
      if (!canPlay(this.f, d.uid)) this.no(d.uid);
      else if (at !== -1) { void this.play(d.uid, at); return; }
    }
    this.look();
  }
  private key(e: KeyboardEvent): void {
    if (this.busy && !e.repeat && (e.key === ' ' || e.key === 'Enter')) this.hurry = true;
    if (this.busy || e.repeat || e.metaKey || e.ctrlKey || document.querySelector('.overlay:not(.going)')) return;
    const n = '1234567890'.indexOf(e.key), f = this.f, live = alive(f);
    if (n >= 0 && this.shown[n] !== undefined) {
      const uid = this.shown[n];
      if (this.picked === uid && !f.choosing) this.playPicked(); else this.tapCard(uid, false);
    } else if (e.key === 'Enter' && this.held !== null) { e.preventDefault(); void this.peel(this.held, aimed(STICKERS[f.stickers[this.held]]) ? (f.foes[this.aim]?.hp > 0 ? this.aim : live[0]) : undefined);
    } else if (e.key === 'Enter' && this.picked !== null) { e.preventDefault(); this.playPicked(); } else if (e.key === 'e' || e.key === 'E') void this.endTurn();
    else if (e.key === 'Escape') { this.held = null; this.pick(null); }
    else if ((e.key === 's' || e.key === 'S') && f.stickers.length) { this.held = ((this.held ?? -1) + 1) % f.stickers.length; this.pick(null); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && live.length) {
      const i = Math.max(0, live.indexOf(this.aim));
      this.aim = live[(i + (e.key === 'ArrowRight' ? 1 : live.length - 1)) % live.length];
      this.look();
    }
  }
  private playPicked(): void {
    const c = this.f.hand.find((h) => h.uid === this.picked);
    if (!c) return;
    if (!canPlay(this.f, c.uid)) { this.no(c.uid); return; }
    void this.play(c.uid, aimed(facing(c)) ? (this.f.foes[this.aim]?.hp > 0 ? this.aim : alive(this.f)[0]) : undefined);
  }

  private async play(uid: number, at?: number): Promise<void> {
    const c = this.f.hand.find((h) => h.uid === uid);
    if (!c || this.busy) return;
    const side = facing(c), was = c.over, stays = !!c.pin;
    if (!play(this.f, uid, at)) return;
    this.hooks.changed();
    this.picked = this.over = null;
    // Up it goes, and over
    const e = this.cards.get(uid)!, W = this.hand.clientWidth;
    this.cards.delete(uid);
    this.shown = this.shown.filter((u) => u !== uid);
    e.style.pointerEvents = 'none';
    e.style.zIndex = '70';
    e.style.transition = '';
    e.classList.remove('can', 'picked');
    e.style.transform = `translate(${W / 2 - e.offsetWidth / 2}px, ${-e.offsetHeight * 0.75}px) scale(1.05)`;
    sfx('whoosh', 0.5);
    const m = matchOf(c.id, c.back);
    if (m && !this.named.has(m)) { this.named.add(m); this.pop(this.you, MATCHES[m].name, 'p-match'); }
    if (!stays) setTimeout(() => e.classList.toggle('over', !was), 170);
    setTimeout(() => (side.erase ? e.classList.add('erased') : this.toDiscard(e)), 620);
    if (side.erase) setTimeout(() => e.remove(), 1100);
    if (side.kind === 'attack') {
      this.pose('attack', 620);
      this.you.sprite.animate([{ translate: '0' }, { translate: '-8px 0', offset: 0.25 }, { translate: '20px -4px', offset: 0.55 }, { translate: '0' }], { duration: 300, easing: 'ease-out' });
      sfx(side.cost > 1 ? 'chargeShot' : 'shoot', 0.7);
      const hit = [...new Set(this.f.events.flatMap((x) => ((x.t === 'hit' || x.t === 'miss') && x.who !== 'you' && this.foes[x.who] ? [x.who] : [])))];
      if (hit.length) { this.fx.shoot(this.you.sprite, hit.map((i) => this.foes[i].sprite), was, side.cost > 1, this.f.hero === 'ultraguy'); await this.wait(170); if (this.gone) return; }
    } else if (side.kind === 'power') { sfx('ready', 0.6); this.fx.ring(this.you.sprite, '#ffd23f', 3); }
    else this.you.sprite.animate([{ scale: '1' }, { scale: '1.05 0.94' }, { scale: '0.97 1.05' }, { scale: '1' }], { duration: 320 });
    if (kept.tips === 0) this.nextTip(1);
    else if (kept.tips === 2 && side.kind === 'blank') this.nextTip(3);
    this.told();
    await this.act();
  }
  private async chosen(uid: number): Promise<void> {
    if (!choose(this.f, uid)) return;
    this.hooks.changed();
    await this.act();
  }
  private async endTurn(): Promise<void> {
    if (this.busy || this.f.over || this.f.choosing) return;
    this.picked = this.over = null;
    if (!endTurn(this.f)) return;
    this.hooks.changed();
    if (kept.tips === 1) this.nextTip(2);
    this.told();
    // (Whatever's been deleted goes first; then the rest)
    const culled = this.f.events.filter((e) => e.t === 'cull').map((e) => (e as { uid: number }).uid);
    const dealt = new Set(this.f.events.flatMap((e) => (e.t === 'draw' ? [e.uid] : [])));
    this.shown = this.shown.filter((u) => culled.includes(u) || (!dealt.has(u) && this.f.hand.some((c) => c.uid === u))); // (or KEPT)
    this.syncHand();
    await this.act();
  }

  /** What it's copied, on the page. */
  private trace(who: number, what: string): void {
    const t = this.foes[who].sprite.querySelector<HTMLElement>('.traced');
    if (!t || t.dataset.art === what) return;
    t.dataset.art = what;
    t.innerHTML = art(what);
    t.animate([{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'steps(7)' });
  }
  /** Acts out what's just happened. */
  private async act(): Promise<void> {
    const events = this.f.events.splice(0);
    this.busy = true;
    this.held = null;
    this.end.disabled = true;
    this.you.coming.textContent = '';
    this.untell();
    this.say('');
    const turning = new Map<number, number>();
    for (const e of events) if (e.t === 'flip') turning.set(e.uid, (turning.get(e.uid) ?? 0) + 1);
    // (Mostly the next thing waits; a hand's dealt, and turned over, in a ripple)
    for (const e of events) {
      const ms = this.show(e, turning);
      if (ms) await this.wait(ms);
      if (this.gone) return;
    }
    await this.wait(60);
    if (this.gone) return;
    this.busy = this.hurry = false;
    this.refresh();
    if (!this.f.over) return;
    this.busy = true;
    if (this.f.over === 'won') { this.pose('win', 0); this.fx.confetti(); this.you.sprite.animate([{ translate: '0' }, { translate: '0 -26px' }, { translate: '0' }, { translate: '0 -14px' }, { translate: '0' }], { duration: 640, easing: 'ease-in-out' }); }
    await this.wait(this.f.over === 'won' ? 700 : 1300);
    if (!this.gone) this.hooks.done();
  }
  private show(e: FightEvent, turning: Map<number, number>): number {
    switch (e.t) {
      case 'hit': {
        const b = this.at(e.who);
        this.setLife(e.who, e.hp, e.block);
        if (e.n) this.pop(b, String(e.n), 'p-hit'); else this.pop(b, 'BLOCKED', 'p-block');
        sfx(e.n ? (e.who === 'you' ? 'hurt' : 'hit') : 'punchBlock', 0.7);
        if (e.who === 'you') this.pose(e.n ? 'hurt' : 'guard', 420);
        if (e.n) {
          this.fx.scraps(b.sprite, Math.min(16, 4 + Math.round(e.n / 2)), e.who === 'you' ? '#ff8a2a' : ENEMIES[this.f.foes[e.who].id].colour);
          b.sprite.animate([{ translate: '0', filter: 'brightness(3)' }, { translate: `${e.who === 'you' ? -10 : 10}px 0` }, { translate: '0' }], { duration: 220 });
          if (e.who === 'you' && e.n >= 10) this.shake();
        }
        if (e.who !== 'you' && ENEMIES[this.f.foes[e.who].id].big && e.hp <= this.f.foes[e.who].maxHp / 2) lastStand();
        if (e.who !== 'you' && !b.root.classList.contains('cross') && this.halfway(e.who, e.hp)) {
          const { colour } = ENEMIES[this.f.foes[e.who].id];
          b.root.classList.add('cross');
          this.pop(b, 'HALFWAY', 'p-power p-half');
          this.fx.ring(b.sprite, colour, 3);
          this.fx.scraps(b.sprite, 14, colour, 1.5);
          this.shake();
          sfx('explode', 0.5, 1.2);
          return 420;
        }
        return 150;
      }
      case 'block': {
        const x = e.who === 'you' ? this.f.you : this.f.foes[e.who], life = this.at(e.who).life.textContent!.split('/')[0];
        this.setLife(e.who, Number(life) || x.hp, e.block);
        this.pop(this.at(e.who), `+${e.n}`, 'p-block');
        this.fx.ring(this.at(e.who).sprite, '#59a6ff');
        if (e.who === 'you') this.pose('guard', 520);
        sfx('land', 0.4);
        return 130;
      }
      case 'heal': this.fx.rise(this.you.sprite, '#7df0a0', 6); this.setLife('you', e.hp, this.f.you.block); this.pop(this.you, `+${e.n}`, 'p-heal'); sfx('pickup', 0.7); return 180;
      case 'status': this.pop(this.at(e.who), `${e.what.toUpperCase()} ${e.what === 'power' && e.n > 0 ? '+' : ''}${e.n}`, `p-${e.what}`); sfx(e.what === 'power' ? 'ready' : 'zap', 0.4); return 200;
      case 'perk': this.pop(this.you, LASTING[e.what].name, 'p-power'); return 200;
      case 'build': this.pop(this.you, e.n === 1 ? 'TURRET UP' : `${e.n} TURRETS UP`, 'p-tool'); sfx('land', 0.5, 1.2); return 170;
      case 'spark': this.fx.rise(this.you.sprite, '#ffe36e', Math.min(8, 2 + e.n)); this.pop(this.you, `SPARK +${e.n}`, 'p-power'); sfx('zap', 0.4, 1.4); return 90;
      case 'shot': this.you.marks.querySelector('.m-turret')?.animate([{ scale: '1' }, { scale: '1.4' }, { scale: '1' }], { duration: 140 }); sfx('shoot', 0.35, 1.3); return 30;
      case 'wind': this.setLife('you', e.hp, 0); this.pop(this.you, 'SECOND WIND', 'p-heal'); this.you.sprite.animate([{ filter: 'brightness(4)' }, { filter: 'none' }], { duration: 700 }); sfx('ready', 1); return 700;
      case 'trace': this.trace(e.who, e.art); return 40;
      case 'energy': this.energy.innerHTML = `<b>${this.f.energy}</b>`; this.energy.animate([{ scale: '1' }, { scale: '1.4' }, { scale: '1' }], { duration: 300 }); sfx(e.n ? 'checkpoint' : 'chargeShot', 0.4); return e.n ? 120 : 60;
      case 'die': {
        const b = this.at(e.who);
        this.fx.scraps(b.sprite, 22, e.who === 'you' ? '#ff8a2a' : ENEMIES[this.f.foes[e.who].id].colour, 1.6);
        if (e.who === 'you') this.pose('hurt', 0);
        this.fx.keel(b.sprite, e.who === 'you');
        b.root.classList.add('dead');
        if (e.who !== 'you' && ENEMIES[this.f.foes[e.who].id].big) { const { colour } = ENEMIES[this.f.foes[e.who].id]; this.fx.ring(b.sprite, colour, 4); this.fx.scraps(b.sprite, 24, 'var(--gold)', 2.4); this.shake(); }
        sfx(e.who === 'you' ? 'die' : this.f.over === 'won' ? 'explode' : 'enemyDie', 0.8);
        return 260;
      }
      case 'act': {
        const b = this.foes[e.who], hits = ENEMIES[this.f.foes[e.who].id].moves[e.move];
        this.pop(b, hits.name, 'p-name');
        const by = getComputedStyle(this.root).getPropertyValue('--lunge').trim() || '-34px 0';
        if (!hits.acts.some((a) => a.k === 'hit')) b.sprite.animate([{ translate: '0', scale: '1' }, { translate: '0 0', scale: '1.08 0.88' }, { translate: '0 -14px', scale: '0.95 1.08' }, { translate: '0', scale: '1' }], { duration: 380, easing: 'ease-in-out' });
        if (hits.acts.some((a) => a.k === 'hit')) b.sprite.animate([{ translate: '0' }, { translate: '10px 0', offset: 0.3 }, { translate: by, offset: 0.6 }, { translate: '0' }], { duration: 420, easing: 'ease-in-out' });
        return 330;
      }
      case 'flip': {
        const c = this.cards.get(e.uid);
        if (!c) return 0;
        c.classList.toggle('over');
        sfx('whoosh', 0.35, 1.3);
        return 90;
      }
      case 'draw': this.shown.push(e.uid); this.syncHand(turning); sfx('select', 0.2, 1.4); return 60;
      case 'tool': {
        this.pop(this.you, TOOLS[e.id].name, 'p-tool');
        document.querySelector(`.top [data-tool="${e.id}"]`)?.animate([{ scale: '1' }, { scale: '1.7' }, { scale: '1' }], { duration: 420 });
        sfx('ready', 0.3, 1.3);
        return 170;
      }
      case 'peel': this.pop(this.you, STICKERS[e.id].name, 'p-tool'); sfx('checkpoint', 0.6, 1.2); return 260;
      case 'join': {
        this.foes.push(this.foe(e.who));
        for (const b of this.foes) if (b.root.classList.contains('dead')) b.root.classList.add('gone');
        const b = this.foes[e.who], x = this.f.foes[e.who];
        this.line.append(b.root);
        this.setLife(e.who, x.maxHp, 0);
        b.sprite.animate([{ scale: '0.2' }, { scale: '1.15' }, { scale: '1' }], { duration: 300 });
        sfx('land', 0.6);
        return 160;
      }
      case 'pin': this.cards.get(e.uid)?.classList.add('pinned'); sfx('zap', 0.3); return 90;
      case 'smudge': {
        const c = this.cards.get(e.uid), h = this.f.hand.find((x) => x.uid === e.uid);
        if (c && h) { paint(c, h, { fight: this.f, uid: h.uid }); c.animate([{ filter: 'blur(5px) brightness(1.8)' }, { filter: 'none' }], { duration: 420 }); }
        sfx('glitch', 0.5);
        return 130;
      }
      case 'cut': case 'cull': {
        const c = this.cards.get(e.uid);
        if (c) { c.classList.add('erased'); this.cards.delete(e.uid); setTimeout(() => c.remove(), 500); }
        this.shown = this.shown.filter((u) => u !== e.uid);
        if (e.t === 'cull') this.pop(this.you, 'DELETED', 'p-cull');
        sfx('glitch', e.t === 'cull' ? 0.8 : 0.4, e.t === 'cull' ? 0.8 : 1.4);
        return e.t === 'cull' ? 240 : 150;
      }
      case 'junk': this.pop(this.you, e.n === 1 ? 'A GLITCH' : `${e.n} GLITCHES`, 'p-dazed'); sfx('glitch', 0.5); return 200;
      case 'drain': this.pop(this.you, `${e.n} LESS ENERGY`, 'p-dazed'); this.energy.innerHTML = `<b>${this.f.energy}</b>`; sfx('zap', 0.5); return 200;
      case 'spikes': this.pop(this.foes[e.who], `SPIKES ${e.n}`, 'p-dazed'); sfx('deflect', 0.4); return 180;
      case 'face': this.pop(this.foes[e.who], e.to === 'front' ? 'FRONTS GLANCE OFF' : 'BACKS GLANCE OFF', 'p-dazed'); this.foes[e.who].sprite.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(360deg)' }], { duration: 400 }); sfx('door', 0.5); return 260;
      case 'mist': this.pop(this.foes[e.who], `MIST ${e.n}`, 'p-dazed'); this.foes[e.who].sprite.animate([{ opacity: '1' }, { opacity: '0.25' }, { opacity: '1' }], { duration: 500 }); sfx('whoosh', 0.5, 0.6); return 200;
      case 'miss': this.pop(this.foes[e.who], 'MISSED', 'p-block'); this.foes[e.who].sprite.animate([{ opacity: '0.2' }, { opacity: '1' }], { duration: 260 }); sfx('whoosh', 0.5, 1.2); return 150;
      case 'mend': if (!e.n) return 0; this.setLife(e.who, e.hp, this.f.foes[e.who].block); this.pop(this.foes[e.who], `+${e.n}`, 'p-heal'); sfx('pickup', 0.6, 0.8); return 200;
      case 'shuffle': sfx('whoosh', 0.4, 0.8); return 60;
      case 'turn': {
        // (Your SHIELD's gone, and what they're doing next is up)
        this.setLife('you', this.f.you.hp, 0);
        this.energy.innerHTML = `<b>${this.f.energy}</b>`;
        this.energy.classList.remove('none');
        return this.f.turn > 1 ? 120 : 250;
      }
    }
  }
  /** (Putting a guard up doesn't stop you shooting) */
  private pose(p: Pose, ms: number): void {
    if (p === 'guard' && this.posed === 'attack') return;
    const now = (x: Pose) => { this.posed = x; strike(this.you.sprite.firstElementChild as HTMLElement, x); };
    clearTimeout(this.relax);
    now(p);
    if (ms) this.relax = window.setTimeout(() => now('stand'), ms);
  }
  private pop(b: Body, text: string, cls: string): void {
    const e = el('div', `pop ${cls}`, text);
    if (!/[A-Z]{4}/.test(text)) e.style.setProperty('--dx', `${Math.round(Math.random() * 36 - 18)}px`);
    b.root.append(e);
    setTimeout(() => e.remove(), 900);
  }

  private nextTip(n: number): void { kept.tips = n; keep(); this.showTip(); }
  /** (One at a time, and only once they've got the hang of the cards) */
  private news(): keyof typeof NEWS | null {
    if (kept.tips < TIPS.length) return null;
    return !kept.met.sticker && this.f.stickers.length ? 'sticker' : !kept.met.dare && this.f.dare ? 'dare' : null;
  }
  private told(): void {
    const n = this.news();
    if (!n) return;
    kept.met[n] = true;
    keep();
    this.showTip();
  }
  private showTip(): void {
    const n = this.news(), t = TIPS[kept.tips] ?? (n && NEWS[n]);
    this.tip.textContent = t ?? '';
    this.tip.classList.toggle('on', !!t);
  }
}
