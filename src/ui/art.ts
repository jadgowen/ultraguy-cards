// The drawings on the cards. On a front they're inked and coloured; on a back it's the same drawing in pencil (style.css
// does that: `a`, `b`, `c` are its colours, `l` a line with nothing in it). Everybody's portraits are public/cards.webp, from Ultraguy 3D.

/** In the order they are in the picture: eleven across, six down. */
const WHO = ('collector hopper drone mine jack tank sentry moth wisp hollow eye puffer splitter burrower bomber crane stutter ripsaw needle rammer warden hatch thumper heavy moon strider bulwark wrecker snips index windup stamp hauler '
  + 'ringer zfight tessellate bobbin cursor lure walker vertex edge face normal fog whale depth ray spline scale clip vantage mesh skybox dot coral wick miles reed plum mayor percy pip rivet cull ultraguy').split(' ');
/** THE LAST PAGE isn't out of Ultraguy 3D. `.traced`: where it draws what it's copied. */
const LAST_PAGE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 8 L76 5 L88 18 L85 95 L17 92 Z" fill="#f6efdc" stroke="#10132a" stroke-width="3" stroke-linejoin="round"/><path d="M76 5 L75 19 L88 18 Z" fill="#d9ceb0" stroke="#10132a" stroke-width="2.5" stroke-linejoin="round"/><path d="M25 74 L80 76 M25 81 L79 83 M25 88 L60 89" stroke="#b9c4dc" stroke-width="1.6" fill="none"/><circle cx="41" cy="24" r="3.4" fill="#4a4858"/><circle cx="61" cy="24" r="3.4" fill="#4a4858"/><path d="M45 32 Q51 35 58 31" stroke="#4a4858" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg><div class="traced rear"></div>';
export function portrait(who: string, cls = ''): string {
  if (who === 'lastpage') return `<div class="portrait drawn ${cls}" role="img" aria-label="${who}">${LAST_PAGE}</div>`;
  const i = WHO.indexOf(who);
  return `<div class="portrait ${cls}" role="img" aria-label="${who}" style="background-position:${(i % 11) * 10}% ${Math.floor(i / 11) * 20}%"></div>`;
}

/** You, all of you, and facing them. (public/poses.webp: one of you to a row, in this order, and a pose to a column) */
const FIGURES = ['ultraguy', 'rivet', 'pip', 'cull'], POSES = ['stand', 'attack', 'hurt', 'guard', 'win'] as const;
export type Pose = typeof POSES[number];
export const strike = (e: HTMLElement, pose: Pose): void => e.style.setProperty('--pose', `${POSES.indexOf(pose) * 25}%`);
export const figure = (who: string, cls = '', pose: Pose = 'stand'): string => `<div class="portrait figure ${cls}" role="img" aria-label="${who}" style="--who:${(FIGURES.indexOf(who) * 100 / 3).toFixed(3)}%;--pose:${POSES.indexOf(pose) * 25}%"></div>`;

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
  bookmark: p('w', 'M14 10 H86 V64 H14 Z') + p('a', 'M56 4 H74 V48 L65 40 L56 48 Z') + p('l', 'M22 24 H46 M22 34 H46 M22 44 H46'),
  popbook: p('w', 'M4 50 L50 42 L96 50 V66 L50 58 L4 66 Z') + p('a', 'M26 46 V22 L38 10 L50 22 V42 Z') + p('b', 'M50 42 V16 H72 V46 Z') + p('c', 'M56 22 H66 V32 H56 Z') + p('l', 'M50 42 V58'),
  origami: p('c', 'M50 42 L10 14 L40 52 Z') + p('b', 'M50 42 L88 6 L64 54 Z') + p('a', 'M40 52 L50 42 L64 54 L52 68 Z') + p('w', 'M64 54 L94 40 L88 48 L70 60 Z'),
  dogear: p('w', 'M24 4 H60 L80 24 V68 H24 Z') + p('a', 'M60 4 V24 H80 Z') + p('l', 'M34 34 H70 M34 44 H70 M34 54 H58'),
  ambush: p('c', 'M4 66 Q14 34 28 48 Q36 22 50 44 Q64 20 74 46 Q88 34 96 66 Z') + o('w', 40, 52, 6) + o('w', 60, 52, 6) + o('k', 41, 53, 2.5) + o('k', 61, 53, 2.5) + p('b', 'M66 34 L90 8 L96 14 L74 38 Z'),
  flick: [0, 1, 2, 3].map((i) => p(i === 3 ? 'a' : i % 2 ? 'c' : 'w', `M18 60 L${30 + i * 14} ${6 + i * 6} L${52 + i * 14} ${12 + i * 7} L40 66 Z`)).join(''),
  blot: p('a', 'M50 8 Q62 4 62 18 Q80 8 80 26 Q96 32 82 42 Q88 60 70 54 Q62 72 50 58 Q38 72 30 54 Q12 60 18 42 Q4 32 20 26 Q20 8 38 18 Q38 4 50 8 Z') + o('b', 50, 34, 9) + o('a', 90, 60, 5) + o('a', 10, 12, 4),
  table: p('b', 'M14 40 L74 10 L82 22 L22 54 Z') + p('a', 'M26 50 L40 70 L34 74 L18 54 Z M72 22 L92 36 L88 42 L70 30 Z') + p('w', 'M50 0 L62 -2 L64 8 L52 10 Z M22 16 L32 12 L36 22 L26 26 Z') + p('l', 'M88 60 Q74 72 58 66 M58 66 L66 60 M58 66 L64 74'),
  lastword: p('w', 'M6 6 H94 V50 H54 L38 70 L40 50 H6 Z') + p('a', 'M44 12 H56 L53 32 H47 Z') + o('a', 50, 41, 5),
  encore: p('a', 'M2 4 H98 V14 Q80 20 78 56 H94 V68 H72 Q70 26 50 16 Q30 26 28 68 H6 V56 H22 Q20 20 2 14 Z') + p('b', star(50, 46, 16, 5, 0.45)),
  turret: p('a', 'M30 44 H70 L80 68 H20 Z') + p('c', 'M34 20 H62 V44 H34 Z') + p('b', 'M58 24 H92 V31 H58 Z M58 34 H92 V41 H58 Z') + o('w', 46, 32, 6) + p('l', 'M50 44 V68'),
  pair: p('a', 'M12 46 H40 L46 68 H6 Z M56 46 H84 L90 68 H50 Z') + p('c', 'M16 26 H34 V46 H16 Z M60 26 H78 V46 H60 Z') + p('b', 'M32 30 H52 V38 H32 Z M76 30 H96 V38 H76 Z') + p('l', 'M8 10 H92'),
  spanner: p('c', 'M12 58 L58 18 L68 28 L22 68 Z') + p('a', 'M56 22 Q52 4 72 2 L68 14 L78 22 L90 18 Q88 38 68 34 Z') + o('w', 21, 60, 4),
  rivetgun: p('a', 'M10 22 H56 V42 H36 L30 66 H14 L18 42 H10 Z') + p('b', 'M56 26 H70 V38 H56 Z') + [18, 32, 46].map((y, i) => p('c', `M${78 - (i % 2) * 4} ${y - 4} h12 v8 h-12 Z`)).join(''),
  hammer: p('b', 'M44 30 H54 V70 H44 Z') + p('a', 'M22 8 H70 V32 H22 Z') + p('c', 'M70 12 L88 6 V18 L70 28 Z') + p('l', 'M10 40 L20 44 M8 24 H16'),
  weld: p('a', 'M6 48 H46 V62 H6 Z M54 48 H94 V62 H54 Z') + p('b', star(50, 42, 22, 9, 0.45)) + o('w', 50, 42, 6) + p('l', 'M66 10 L54 32'),
  flatpack: p('w', 'M10 26 L50 12 L90 26 L50 42 Z') + p('b', 'M10 26 L50 42 V68 L10 50 Z') + p('a', 'M90 26 L50 42 V68 L90 50 Z') + p('l', 'M30 19 L70 34 M50 2 V8 M36 4 L40 10 M64 4 L60 10'),
  crossfire: p('c', 'M6 12 L44 32 L40 40 L2 20 Z M94 12 L56 32 L60 40 L98 20 Z M46 70 V48 H54 V70 Z') + p('b', star(50, 36, 18, 8, 0.5)) + o('a', 50, 36, 6),
  oil: p('a', 'M20 34 H60 V66 H20 Z') + p('b', 'M30 22 H50 V34 H30 Z') + p('c', 'M60 42 L88 16 L92 22 L60 54 Z') + p('b', 'M90 32 Q98 44 90 48 Q82 44 90 32 Z') + p('l', 'M26 46 H54'),
  factory: p('a', 'M6 64 V34 L28 20 V34 L50 20 V34 L72 20 V34 H94 V64 Z') + p('b', 'M78 34 V8 H88 V34 Z') + p('w', 'M16 44 H28 V54 H16 Z M42 44 H54 V54 H42 Z M68 44 H80 V54 H68 Z') + p('l', 'M2 68 H98 M80 2 Q74 -4 66 0'),
  bolted: p('c', 'M18 8 H82 V64 H18 Z') + [[28, 18], [72, 18], [28, 54], [72, 54]].map(([x, y]) => o('b', x, y, 6)).join('') + p('a', 'M42 24 H58 V48 H42 Z'),
  zap: p('b', 'M58 0 L24 40 H46 L36 72 L78 28 H54 Z') + p('l', 'M10 20 L18 26 M8 44 H16 M84 10 L78 16 M92 42 H84'),
  spark: p('b', star(50, 36, 30, 4, 0.28)) + p('c', star(80, 14, 11, 4, 0.3)) + p('c', star(20, 58, 12, 4, 0.3)) + o('w', 50, 36, 5),
  bzzt: [10, 38, 66].map((x, i) => p(i === 1 ? 'c' : 'b', `M${x + 18} ${4 + i * 4} l-16 26 h11 l-7 24 l20 -30 h-11 Z`)).join(''),
  crackle: p('a', 'M50 6 L78 14 V36 Q76 56 50 66 Q24 56 22 36 V14 Z') + p('b', 'M56 12 L36 38 H48 L42 58 L64 32 H52 Z') + p('l', 'M8 20 L16 26 M92 20 L84 26'),
  bwee: p('w', 'M10 10 H70 Q80 10 80 22 V38 Q80 50 70 50 H40 L22 66 L26 50 H10 Q2 50 2 38 V22 Q2 10 10 10 Z') + p('b', 'M34 18 H44 L42 34 H36 Z') + o('b', 39, 41, 3.5) + p('l', 'M88 14 Q96 30 88 46 M52 20 V40 M62 20 V40'),
  dart: p('b', 'M92 36 L60 24 V30 H28 V42 H60 V48 Z') + p('a', 'M28 36 L10 20 H4 L12 36 L4 52 H10 Z') + p('l', 'M30 14 H50 M26 58 H46'),
  paw: o('b', 50, 48, 18) + o('b', 24, 28, 9) + o('b', 42, 14, 9) + o('b', 62, 15, 9) + o('b', 78, 30, 9) + o('a', 50, 50, 9),
  battery: p('c', 'M10 16 H82 V58 H10 Z') + p('a', 'M82 28 H92 V46 H82 Z') + p('b', 'M52 10 L30 40 H44 L38 64 L62 34 H48 Z'),
  juggle: p('a', 'M8 34 L24 28 L32 52 L16 58 Z') + p('b', 'M40 6 H58 V30 H40 Z') + p('c', 'M68 52 L76 28 L92 34 L84 58 Z') + p('l', 'M20 20 Q26 10 34 10 M64 12 Q74 14 78 22 M40 60 Q50 66 60 60'),
  pile: p('a', 'M14 50 L78 42 L82 60 L18 68 Z') + p('c', 'M20 34 L84 40 L82 52 L18 46 Z') + p('b', 'M16 22 L76 14 L80 28 L20 36 Z') + o('w', 40, 25, 4) + o('w', 56, 23, 4),
  dynamo: o('a', 50, 36, 30) + o('c', 50, 36, 18) + p('b', 'M54 18 L40 38 H50 L46 56 L62 32 H52 Z') + p('l', 'M50 2 V10 M50 62 V70 M16 36 H24 M76 36 H84'),
  cling: p('a', 'M18 12 H46 V54 H18 Z') + p('w', 'M56 18 H84 V60 H56 Z') + p('b', 'M52 14 L42 34 H52 L46 58 L62 32 H52 Z') + p('l', 'M8 20 H14 M8 34 H14 M88 26 H94 M88 42 H94'),
  storm: p('a', 'M30 38 H74 V70 H30 Z') + p('w', 'M20 32 Q10 16 28 14 Q34 0 50 6 Q66 -2 74 12 Q92 12 84 30 Z') + p('b', 'M56 30 L42 50 H52 L46 68 L64 46 H54 Z') + p('l', 'M30 46 H40 M66 58 H74'),
  hum: o('c', 50, 36, 14) + p('b', 'M53 26 L44 38 H50 L47 47 L57 34 H51 Z') + p('l', 'M28 18 Q16 36 28 54 M72 18 Q84 36 72 54 M16 8 Q-2 36 16 64 M84 8 Q102 36 84 64'),
  glitch: p('c', 'M10 14 H52 V26 H84 V38 H60 V50 H92 V60 H34 V48 H14 V34 H30 V26 H10 Z') + p('a', 'M20 8 H44 V14 H20 Z M58 30 H90 V34 H58 Z M6 40 H28 V44 H6 Z') + p('b', 'M66 14 H90 V20 H66 Z M10 60 H26 V66 H10 Z M44 40 H54 V56 H44 Z'),
  camera: p('a', 'M10 20 H32 L38 10 H62 L68 20 H90 V62 H10 Z') + o('w', 50, 41, 18) + o('c', 50, 41, 12) + o('k', 50, 41, 4) + p('b', 'M16 26 H28 V33 H16 Z'),
  scissors: p('c', 'M34 44 L82 6 L86 12 L42 50 Z') + p('c', 'M34 30 L82 68 L86 62 L42 24 Z') + o('a', 24, 20, 12) + o('a', 24, 54, 12) + o('w', 24, 20, 5) + o('w', 24, 54, 5) + o('b', 48, 37, 4),
  crop: p('w', 'M28 18 H74 V56 H28 Z') + p('a', 'M20 2 H28 V56 H92 V64 H20 Z') + p('b', 'M8 10 H82 V72 H74 V18 H8 Z') + p('l', 'M38 46 L48 32 L56 42 L62 36 L68 46'),
  film: p('a', 'M8 12 H92 V60 H8 Z') + p('w', 'M22 20 H46 V52 H22 Z') + p('c', 'M54 20 H78 V52 H54 Z') + p('l', 'M12 18 V22 M12 30 V34 M12 42 V46 M12 54 V56 M87 18 V22 M87 30 V34 M87 42 V46 M87 54 V56') + p('b', 'M28 46 L34 34 L40 46 Z'),
  shutter: o('a', 50, 36, 32) + p('c', 'M50 4 L62 36 L36 18 Z M78 20 L56 48 L58 16 Z M80 50 L44 50 L70 28 Z M50 68 L38 36 L64 54 Z M22 52 L44 24 L42 56 Z M20 22 L56 22 L30 44 Z') + o('w', 50, 36, 9),
  clapper: p('w', 'M12 28 H86 V66 H12 Z') + p('a', 'M12 28 L10 18 L82 2 L85 12 Z') + p('b', 'M22 15 L32 13 L38 22 L28 25 Z M46 10 L56 8 L62 17 L52 20 Z M70 5 L79 3 L84 12 L76 14 Z') + p('l', 'M12 40 H86 M36 40 V66 M60 40 V66'),
  bin: p('a', 'M26 20 H74 L69 68 H31 Z') + p('b', 'M20 12 H80 V20 H20 Z M42 4 H58 V12 H42 Z') + p('l', 'M40 28 L42 60 M50 28 V60 M60 28 L58 60'),
  redlight: p('l', 'M50 2 V-4 M14 34 H4 M96 34 H86 M22 8 L14 0 M78 8 L86 0') + o('a', 50, 34, 28) + o('b', 50, 34, 18) + o('w', 43, 27, 5) + p('k', 'M34 62 H66 V70 H34 Z'),
  plate: p('w', 'M14 6 H70 V56 H14 Z') + p('a', 'M30 18 H86 V68 H30 Z') + p('l', 'M38 28 H78 M38 38 H78 M38 48 H78 M38 58 H78'),
  clip: p('w', 'M22 14 H84 V68 H22 Z') + p('l', 'M40 40 V8 Q40 0 48 0 Q56 0 56 8 V46 Q56 52 50 52 Q45 52 45 46 V14 M66 30 H76 M64 40 H76 M34 60 H76'),
  cutout: p('w', 'M8 8 H64 V66 H8 Z') + p('a', 'M36 18 L44 34 L58 36 L46 46 L50 62 L36 52 L22 62 L26 46 L14 36 L28 34 Z') + p('c', 'M64 30 L94 12 L96 18 L68 36 Z M64 40 L94 58 L96 52 L68 36 Z') + p('l', 'M58 14 V20 M58 24 V28'),
  pressed: p('w', 'M16 34 H84 V68 H16 Z') + p('b', 'M36 -2 H64 V20 H36 Z') + p('a', 'M26 20 H74 V32 H26 Z') + p('l', 'M6 26 L14 32 M94 26 L86 32 M28 46 H72 M28 56 H72'),
  cross: p('a', 'M14 10 L26 -2 L50 22 L74 -2 L86 10 L62 36 L86 62 L74 74 L50 48 L26 74 L14 62 L38 36 Z') + p('l', 'M26 8 L38 20'),
  bullseye: o('a', 50, 36, 33) + o('w', 50, 36, 24) + o('a', 50, 36, 15) + o('w', 50, 36, 5),
  smiley: o('b', 50, 36, 33) + o('k', 39, 27, 4.5) + o('k', 61, 27, 4.5) + p('l', 'M32 42 Q50 62 68 42'),
  wayup: p('a', 'M28 4 L46 26 H36 V54 H20 V26 H10 Z M72 4 L90 26 H80 V54 H64 V26 H54 Z') + p('l', 'M10 66 H90'),
  blank: p('l', 'M24 12 H76 V58 H24 Z M24 12 L76 58 M76 12 L24 58') + o('l', 50, 35, 16),
};
export function art(what: string): string {
  if (what.startsWith('@')) return portrait(what.slice(1), 'on-card');
  const d = DRAWN[what] ?? DRAWN.blank;
  return `<svg class="drawing" viewBox="0 -4 100 80" aria-hidden="true"><g class="again">${d}</g><g>${d}</g></svg>`;
}

const ICON: Record<string, string> = {
  pair: 'M10 7 H7 A5 5 0 0 0 7 17 H10 M14 7 H17 A5 5 0 0 1 17 17 H14 M8 12 H16',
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
  mist: 'M3 8 Q7 4 11 8 T19 8 M3 13 Q7 9 11 13 T21 13 M5 18 Q9 14 13 18 T21 18',
  mend: 'M9 3 H15 V9 H21 V15 H15 V21 H9 V15 H3 V9 H9 Z',
  spark: 'M14 1 L4 14 H11 L9 23 L20 9 H13 Z',
  turret: 'M7 13 H17 L20 22 H4 Z M8 4 H15 V13 H8 Z M15 6 H22 V10 H15 Z',
  ink: 'M12 2 C15 8 20 11 20 16 A8 7 0 0 1 4 16 C4 11 9 8 12 2 Z',
  open: 'M12 2 A10 10 0 1 0 12.1 2 M12 7 A5 5 0 1 0 12.1 7',
  dazed: 'M12 12 Q14 9 16 12 Q16 17 11 17 Q6 16 6 11 Q7 5 13 5 Q20 6 20 13',
};
export const icon = (what: string): string => `<svg class="icon i-${what}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[what]}"/></svg>`;
