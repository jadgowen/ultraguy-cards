// The drawings on the cards. On a front they're inked and coloured; on a back it's the same drawing in pencil (style.css
// does that: `a`, `b`, `c` are its colours, `l` a line with nothing in it). Everybody's portraits are public/cards.webp, from Ultraguy 3D.

/** In the order they are in the picture: eleven across, six down. */
const WHO = ('collector hopper drone mine jack tank sentry moth wisp hollow eye puffer splitter burrower bomber crane stutter ripsaw needle rammer warden hatch thumper heavy moon strider bulwark wrecker snips index windup stamp hauler '
  + 'ringer zfight tessellate bobbin cursor lure walker vertex edge face normal fog whale depth ray spline scale clip vantage mesh skybox dot coral wick miles reed plum mayor percy pip rivet cull ultraguy').split(' ');
export function portrait(who: string, cls = ''): string {
  const i = WHO.indexOf(who);
  return `<div class="portrait ${cls}" role="img" aria-label="${who}" style="background-position:${(i % 11) * 10}% ${Math.floor(i / 11) * 20}%"></div>`;
}

const star = (x: number, y: number, r: number, n = 8, inner = 0.5): string =>
  Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * inner : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z';
const p = (cls: string, d: string): string => `<path class="${cls}" d="${d}"/>`;
const o = (cls: string, x: number, y: number, r: number): string => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const CANNON = p('a', 'M4 26 H30 L38 22 V50 L30 46 H4 Z') + p('b', 'M36 20 H44 V52 H36 Z');

const DRAWN: Record<string, string> = {
  shot: CANNON + p('c', 'M52 30 H76 Q88 36 76 42 H52 Q58 36 52 30 Z') + p('l', 'M50 24 H62 M50 48 H62'),
  charge: CANNON + p('b', star(68, 36, 27)) + o('c', 68, 36, 13),
  rapid: CANNON + [18, 36, 54].map((y, i) => p('c', `M${54 + (i % 2) * 8} ${y - 4} H${76 + (i % 2) * 8} l7 4 l-7 4 H${54 + (i % 2) * 8} Z`)).join(''),
  spread: CANNON + p('c', 'M50 32 L88 8 L92 16 L52 38 Z') + p('c', 'M52 33 H94 V40 H52 Z') + p('c', 'M50 40 L92 56 L88 64 L50 44 Z'),
  blast: p('b', star(50, 36, 34, 11, 0.62)) + p('c', star(50, 36, 21, 9, 0.6)) + o('w', 50, 36, 8),
  guard: p('a', 'M50 6 L78 14 V36 Q76 56 50 66 Q24 56 22 36 V14 Z') + p('c', 'M50 16 L68 21 V36 Q66 49 50 56 Z'),
  cover: p('a', 'M8 34 H60 V64 H8 Z') + p('l', 'M8 49 H60 M26 34 V49 M44 49 V64') + p('b', 'M62 40 Q62 26 74 26 Q88 26 88 40 V64 H62 Z') + p('c', 'M68 36 H84 V43 H68 Z') + p('l', 'M10 12 H40 M16 20 H54'),
  aegis: p('c', 'M50 5 L78 20 V51 L50 66 L22 51 V20 Z') + p('a', 'M50 18 L66 27 V44 L50 53 L34 44 V27 Z') + p('l', 'M50 5 V18 M78 20 L66 27 M78 51 L66 44 M50 66 V53 M22 51 L34 44 M22 20 L34 27'),
  turn: p('a', 'M22 14 H48 V58 H22 Z') + p('w', 'M54 14 H80 V58 H54 Z') + p('l', 'M34 8 Q52 -2 68 8 M68 8 L60 8 M68 8 L66 1 M60 24 H74 M60 32 H70'),
  page: p('w', 'M50 16 Q32 6 10 12 V60 Q32 54 50 64 Z') + p('a', 'M50 16 Q68 6 90 12 V60 Q68 54 50 64 Z') + p('b', 'M50 16 Q58 2 76 4 Q66 26 70 48 Q58 50 50 64 Z') + p('l', 'M18 24 H40 M18 34 H40 M18 44 H34'),
  slide: p('a', 'M10 52 L40 34 L62 42 L90 40 V52 L60 56 L40 50 L22 60 Z') + o('b', 28, 26, 11) + p('c', 'M24 22 H40 V29 H24 Z') + p('l', 'M2 64 H94 M4 14 H16 M0 38 H10'),
  boot: p('a', 'M34 4 H62 V34 L82 42 V52 H34 Z') + p('b', 'M32 50 H84 V58 H32 Z') + p('l', 'M20 66 L28 60 M50 68 V62 M92 66 L86 60') + p('c', 'M34 12 H62 V20 H34 Z'),
  spring: p('a', 'M36 2 H60 V22 L76 28 V36 H36 Z') + p('l', 'M38 40 H74 L40 47 H74 L40 54 H74 L40 61 H74') + p('b', 'M32 62 H80 V68 H32 Z'),
  blade: p('c', 'M22 56 L78 4 L88 4 L88 14 L34 66 Z') + p('b', 'M18 44 L44 68 L38 72 L12 50 Z') + p('a', 'M18 56 L28 64 L14 72 L8 66 Z') + p('l', 'M34 54 L80 12'),
  paper: p('w', 'M18 10 L82 22 L58 62 L12 50 Z') + p('l', 'M26 20 L70 28 M24 30 L62 38 M22 40 L50 46') + p('c', 'M82 22 L94 14 L88 30 Z'),
  flash: p('b', star(50, 36, 33, 12, 0.45)) + p('w', 'M42 22 H58 V52 H42 Z') + p('a', 'M42 30 H58 V36 H42 Z') + p('l', 'M46 22 V16 H60'),
  rayline: p('c', 'M4 60 L78 12 L82 18 L8 66 Z') + p('b', 'M74 4 L94 8 L88 28 L80 20 Z') + o('a', 10, 60, 8),
  hand: p('b', 'M22 34 Q22 20 34 20 H70 Q84 20 84 34 V46 Q84 60 68 60 H40 Q22 60 22 44 Z') + p('l', 'M38 20 V36 M52 20 V36 M66 20 V36 M22 38 H84') + p('l', 'M4 24 H14 M2 38 H12 M4 52 H14'),
  combo: p('c', star(32, 40, 24, 7)) + p('b', star(66, 26, 22, 7)) + p('a', star(70, 54, 13, 6)),
  overdrive: p('a', 'M50 2 C60 18 78 24 78 44 C78 60 66 68 50 68 C34 68 22 60 22 44 C22 34 30 30 34 20 C40 26 46 18 50 2 Z') + p('b', 'M50 26 C56 36 66 40 66 50 C66 60 60 64 50 64 C40 64 34 60 34 50 C34 42 46 40 50 26 Z'),
  crystal: p('c', 'M50 2 L70 24 L62 66 H38 L30 24 Z') + p('a', 'M22 34 L32 44 L30 66 H18 L12 46 Z') + p('b', 'M78 34 L88 46 L82 66 H70 L68 44 Z') + p('l', 'M30 24 H70 M50 2 V66'),
  pencil: p('b', 'M16 52 L66 2 L82 18 L32 68 Z') + p('w', 'M16 52 L32 68 L8 72 Z') + p('a', 'M66 2 L72 -2 L88 12 L82 18 Z') + p('l', 'M46 64 Q60 54 70 62 T94 56'),
  eye: p('w', 'M6 36 Q50 -6 94 36 Q50 78 6 36 Z') + o('c', 50, 36, 17) + o('k', 50, 36, 8),
  heart: p('a', 'M50 64 C10 40 14 8 34 8 C44 8 50 18 50 22 C50 18 56 8 66 8 C86 8 90 40 50 64 Z') + p('w', 'M44 24 H56 V34 H66 V44 H56 V54 H44 V44 H34 V34 H44 Z'),
  glitch: p('c', 'M10 14 H52 V26 H84 V38 H60 V50 H92 V60 H34 V48 H14 V34 H30 V26 H10 Z') + p('a', 'M20 8 H44 V14 H20 Z M58 30 H90 V34 H58 Z M6 40 H28 V44 H6 Z') + p('b', 'M66 14 H90 V20 H66 Z M10 60 H26 V66 H10 Z M44 40 H54 V56 H44 Z'),
  blank: p('l', 'M24 12 H76 V58 H24 Z M24 12 L76 58 M76 12 L24 58') + o('l', 50, 35, 16),
};
export function art(what: string): string {
  if (what.startsWith('@')) return portrait(what.slice(1), 'on-card');
  const d = DRAWN[what] ?? DRAWN.blank;
  return `<svg class="drawing" viewBox="0 -4 100 80" aria-hidden="true"><g class="again">${d}</g><g>${d}</g></svg>`;
}

const ICON: Record<string, string> = {
  hit: 'M3 21 L6 14 L17 3 H21 V7 L10 18 Z M3 13 L11 21',
  block: 'M12 2 L21 5 V12 Q20 19 12 22 Q4 19 3 12 V5 Z',
  power: 'M12 2 L21 12 H16 V22 H8 V12 H3 Z',
  bad: 'M12 2 L22 21 H2 Z M12 9 V14 M12 17 V18',
  stuck: 'M12 2 A10 10 0 1 0 12.1 2 M7 8 L10 11 M10 8 L7 11 M14 8 L17 11 M17 8 L14 11 M8 17 Q12 13 16 17',
  cut: 'M2 12 H15 V6 L22 12 L15 18 V12 M8 3 V9 M8 15 V21',
  spikes: 'M12 1 L15 8 L22 5 L18 12 L22 19 L15 16 L12 23 L9 16 L2 19 L6 12 L2 5 L9 8 Z',
  cull: 'M4 6 H20 M9 6 V3 H15 V6 M6 6 L7 21 H17 L18 6 M10 10 V17 M14 10 V17',
  face: 'M4 12 A8 8 0 0 1 19 8 M19 3 V8 H14 M20 12 A8 8 0 0 1 5 16 M5 21 V16 H10',
  bolt: 'M7 2 H17 L22 11 L17 20 H7 L2 11 Z M12 7 A4 4 0 1 0 12.1 7',
  ink: 'M12 2 C15 8 20 11 20 16 A8 7 0 0 1 4 16 C4 11 9 8 12 2 Z',
  open: 'M12 2 A10 10 0 1 0 12.1 2 M12 7 A5 5 0 1 0 12.1 7',
  dazed: 'M12 12 Q14 9 16 12 Q16 17 11 17 Q6 16 6 11 Q7 5 13 5 Q20 6 20 13',
};
export const icon = (what: string): string => `<svg class="icon i-${what}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[what]}"/></svg>`;
