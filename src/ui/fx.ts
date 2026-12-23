// Things that fly about: scraps, shots, rings. All for show: nothing waits for any of it, and none of it's there for anybody who's asked their
// machine for less movement.
import type { PlaceId } from '../game/places';
import { el } from './dom';

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const spread = (n: number) => (Math.random() - 0.5) * 2 * n;

/** A layer over the top of a fight, for them to fly about in. */
export class Fx {
  readonly layer = el('div', 'fx');
  private middle(of: HTMLElement): { x: number; y: number; r: number } {
    const a = this.layer.getBoundingClientRect(), b = of.getBoundingClientRect();
    return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, r: b.width / 2 };
  }
  /** One of them, from start to finish. */
  private bit(cls: string, x: number, y: number, frames: Keyframe[], ms: number, css: Partial<CSSStyleDeclaration> = {}, easing = 'ease-out', delay = 0): void {
    if (calm() || this.layer.childElementCount > 90) return;
    const e = el('i', cls);
    Object.assign(e.style, { left: `${x}px`, top: `${y}px`, ...css });
    this.layer.append(e);
    const gone = () => e.remove();
    e.animate(frames, { duration: ms, easing, delay, fill: 'both' }).finished.then(gone, gone);
  }
  /** Bits of paper off whoever's been hit: their colour on the front, and nothing on the back. */
  scraps(of: HTMLElement, n: number, colour: string, far = 1): void {
    const { x, y, r } = this.middle(of);
    for (let i = 0; i < n; i++) {
      const dx = spread(r * 1.5 * far), up = -r * (0.3 + Math.random() * 0.9) * far, s = 5 + Math.random() * 9, turn = spread(700);
      this.bit('scrap', x + spread(r * 0.4), y + spread(r * 0.4), [
        { transform: 'translate(0, 0) rotate3d(1, 1, 0, 0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.6}px, ${up}px) rotate3d(1, 1, 0, ${turn * 0.5}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px, ${r * 1.1}px) rotate3d(1, 1, 0, ${turn}deg)`, opacity: 0 },
      ], 520 + Math.random() * 380, { width: `${s}px`, height: `${s * 1.3}px`, background: i % 3 ? colour : 'var(--paper)' });
    }
  }
  /** A front fires a bolt. A back's a paper dart. */
  shoot(from: HTMLElement, to: HTMLElement[], back: boolean, big: boolean, /** Out of a cannon, up at his shoulder. */ cannon = false): void {
    const a = this.middle(from);
    if (cannon) { a.x += a.r * 0.3; a.y -= a.r * 0.6; }
    for (const t of to) {
      const b = this.middle(t), x = a.x + a.r * 0.6, dx = b.x - x, dy = b.y - a.y, tilt = Math.atan2(dy, dx) * 180 / Math.PI, up = back ? -46 : 0;
      this.bit(`${back ? 'dart' : 'bolt'}${big ? ' big' : ''}`, x, a.y, [
        { transform: `translate(0, 0) rotate(${tilt - (back ? 18 : 0)}deg) scale(0.4)` },
        { transform: `translate(${dx / 2}px, ${dy / 2 + up}px) rotate(${tilt}deg) scale(1)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${tilt + (back ? 18 : 0)}deg) scale(1)` },
      ], 190, {}, 'linear');
    }
  }
  ring(of: HTMLElement, colour: string, n = 1): void {
    const { x, y, r } = this.middle(of);
    for (let i = 0; i < n; i++) this.bit('ring', x, y, [{ transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0.9 }, { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 0 }], 460, { width: `${r * 2}px`, height: `${r * 2}px`, borderColor: colour }, 'ease-out', i * 110);
  }
  rise(of: HTMLElement, colour: string, n: number): void {
    const { x, y, r } = this.middle(of);
    for (let i = 0; i < n; i++) this.bit('mote', x + spread(r * 0.8), y + r * 0.6, [{ transform: 'translateY(0) scale(0.4)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translateY(${-r * (1 + Math.random())}px) scale(1)`, opacity: 0 }], 620 + Math.random() * 300, { background: colour }, 'ease-out', i * 45);
  }
  /** Turned over, for good. */
  keel(who: HTMLElement, you: boolean): void {
    if (calm()) return;
    who.animate([{ transform: 'perspective(500px) rotateY(0) translateY(0)', opacity: 1, scale: '1' }, { transform: 'perspective(500px) rotateY(180deg) translateY(-12%)', opacity: 1, scale: '1', offset: 0.5 }, { transform: 'perspective(500px) rotateY(180deg) rotateX(80deg) translateY(50%)', opacity: 0, scale: '0.9' }], { duration: you ? 950 : 560, easing: 'ease-in' });
  }
  /** Who it is, right across the fight. */
  banner(name: string, colour: string, ms: number): void {
    if (calm()) return;
    const e = el('div', 'banner', `<b>${name}</b>`);
    e.style.setProperty('--glow', colour);
    this.layer.append(e);
    const gone = () => e.remove();
    e.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', offset: 0.16 }, { clipPath: 'inset(0 0 0 0)', offset: 0.82 }, { clipPath: 'inset(0 0 0 100%)' }], { duration: ms, easing: 'ease-in-out', fill: 'both' }).finished.then(gone, gone);
    e.firstElementChild!.animate([{ translate: '-60px 0' }, { translate: '60px 0' }], { duration: ms, fill: 'both' });
  }
  /** Down it comes, and lands. */
  drop(who: HTMLElement, ms: number): void {
    who.animate([{ translate: '0 -130%', scale: '1.1' }, { translate: '0', scale: '1', offset: 0.7, easing: 'ease-out' }, { translate: '0 5%', scale: '1.14 0.84', offset: 0.82 }, { translate: '0', scale: '1' }], { duration: ms / 0.7, easing: 'ease-in' });
  }
  confetti(): void {
    const w = this.layer.clientWidth, h = this.layer.clientHeight;
    for (let i = 0; i < 34; i++) {
      const s = 7 + Math.random() * 8, dx = spread(70);
      this.bit('scrap', Math.random() * w, -20, [{ transform: 'translate(0, 0) rotate3d(1, 0.4, 0, 0deg)', opacity: 1 }, { transform: `translate(${dx}px, ${h * (0.5 + Math.random() * 0.4)}px) rotate3d(1, 0.4, 0, ${500 + Math.random() * 700}deg)`, opacity: 0 }], 900 + Math.random() * 700, { width: `${s}px`, height: `${s * 1.4}px`, background: ['#ffd23f', '#ff8a2a', '#59c9ee', 'var(--paper)'][i % 4] }, 'ease-in', Math.random() * 180);
    }
  }
}

/** A new screen comes in like a page being turned, and what's on it one after another. */
export function arrive(s: HTMLElement): void {
  if (calm()) return;
  s.animate([{ opacity: 0, transform: 'perspective(1200px) rotateY(-16deg) translateX(5%)', transformOrigin: 'left' }, { opacity: 1, transform: 'none', transformOrigin: 'left' }], { duration: 260, easing: 'ease-out' });
  [...s.querySelectorAll<HTMLElement>('.offer .pickable, .shelf > .ware, .event .list button, .rest .list button')].slice(0, 14).forEach((e, i) => e.animate([{ opacity: 0, transform: 'perspective(600px) rotateY(-80deg)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 90 + i * 55, easing: 'ease-out', fill: 'backwards' }));
}
/** Cards, coming down behind the title, turning over as they go. */
export function drift(): HTMLElement {
  const d = el('div', 'drift');
  for (let i = 0; i < 11; i++) {
    const e = el('i'), s = 0.5 + Math.random() * 0.9;
    e.style.cssText = `left:${Math.round((i + Math.random()) * 9)}%;--s:${s.toFixed(2)};animation-duration:${(17 - s * 6).toFixed(1)}s,${(3 + Math.random() * 4).toFixed(1)}s;animation-delay:${(-Math.random() * 17).toFixed(1)}s,0s;--c:${['#e8452f', '#2f7fe0', '#ffb020'][i % 3]}`;
    d.append(e);
  }
  return d;
}

/** What's in the air, somewhere: what sort, how many, how big (at most), and how long one takes to go by. */
const AIR: Record<PlaceId, [string, number, number, number]> = {
  downtown: ['page', 7, 20, 15], marsh: ['fly', 16, 7, 7], toytown: ['balloon', 7, 34, 20], meridian: ['ember', 18, 6, 8], reef: ['bubble', 16, 18, 10],
  lighthouse: ['rain', 26, 2, 1.3], fortress: ['block', 10, 26, 18], line: ['streak', 12, 130, 2.4], behind: ['gone', 16, 26, 6], desk: ['dust', 20, 5, 16],
};
export function weather(place: PlaceId): HTMLElement {
  const [cls, n, big, secs] = AIR[place], d = el('div', `air a-${cls}`);
  for (let i = 0; i < n; i++) {
    const e = el('i'), k = 0.5 + Math.random() * 0.5, t = secs * (1.5 - k * 0.6);
    e.style.cssText = `--x:${((i + Math.random()) * 100 / n).toFixed(1)};--y:${(Math.random() * 100).toFixed(1)};--w:${(big * k).toFixed(1)}px;animation-duration:${t.toFixed(2)}s;animation-delay:${(-Math.random() * t).toFixed(2)}s;--c:${['#ff6a55', '#59a6ff', '#ffd23f', '#7df0a0'][i % 4]}`;
    if (i % 2) e.className = 'odd';
    d.append(e);
  }
  return d;
}
