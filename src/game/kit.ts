// What you set out with, from what you've done before: the Drawing Board's upgrades, who's come home, and how deep you've
// chosen to go. A run takes a copy as it starts (`Kit`), so nothing changes under it. Pure data.
import type { CardId } from './cards';
import type { HeroId } from './heroes';
import type { TwistId } from './twists';

export interface Upgrade { name: string; who: string; /** What each rank costs, in ink. */ costs: readonly number[]; /** What it comes to, with `n` of them. */ says(n: number): string }
const B = {
  life: { name: 'THICKER LINES', who: 'ultraguy', costs: [20, 35, 60, 90, 130], says: (n) => `${n * 4} more life.` },
  look: { name: 'LOOK AGAIN', who: 'pip', costs: [20, 45, 80], says: (n) => `${n === 1 ? 'Once' : n === 2 ? 'Twice' : 'Three times'} a run, swap everything on offer for something else.` },
  pocket: { name: 'POCKET MONEY', who: 'hauler', costs: [20, 45, 80], says: (n) => `Set out with ${n * 15} bolts.` },
  orchard: { name: 'DOT’S ORCHARD', who: 'dot', costs: [30, 70], says: (n) => `DOT’S oranges heal ${n * 8}% more of your life.` },
  head: { name: 'HEAD START', who: 'index', costs: [35, 75, 120], says: (n) => `${n === 1 ? 'One' : n === 2 ? 'Two' : 'Three'} of your starting cards already ${n === 1 ? 'has its back' : 'have their backs'} drawn.` },
  regular: { name: 'RIVET’S REGULAR', who: 'rivet', costs: [35, 80], says: (n) => `${n * 10}% off everything at RIVET’S.` },
  pencil: { name: 'SOFTER PENCIL', who: 'crane', costs: [60, 140], says: (n) => `BLANKS give ${n} more SHIELD.` },
  toolbox: { name: 'TOOLBOX', who: 'walker', costs: [100, 200], says: (n) => `Set out with a tool: pick one of ${n + 1}.` },
  album: { name: 'STICKER ALBUM', who: 'stamp', costs: [40, 90], says: (n) => `Set out with ${n === 1 ? 'a sticker' : `${n} stickers`}.` },
  shelf: { name: 'A LONGER SHELF', who: 'bobbin', costs: [80], says: () => 'One more tool to choose from, at RIVET’S and off every lieutenant.' },
  blanket: { name: 'A BLANKET IN THE CAB', who: 'reed', costs: [50, 100], says: (n) => `RIVET patches up ${70 + n * 10}% of what you’ve lost between acts.` },
  picnic: { name: 'STAY A WHILE', who: 'mayor', costs: [180], says: () => 'Have a third of an orange at DOT’S, whatever else you stop for.' },
  wind: { name: 'SECOND WIND', who: 'whale', costs: [240], says: () => 'Once a run, when that would have been that, get up again with a fifth of your life.' },
} satisfies Record<string, Upgrade>;
export type BoardId = keyof typeof B;
export const BOARD: Record<BoardId, Upgrade> = B;
export const BOARD_IDS = Object.keys(B) as BoardId[];

export interface Neighbour { name: string; says: string }
const F = {
  percy: { name: 'PERCY', says: 'I have painted the sea nine times. It keeps moving.' },
  coral: { name: 'CORAL', says: 'A harbour’s only a wall that’s pleased to see you.' },
  miles: { name: 'MILES', says: 'You’re four minutes early. I’ll allow it.' },
  reed: { name: 'REED', says: 'Mm. This way.' },
  mayor: { name: 'THE MAYOR', says: 'I hereby declare this beach open. It was open already? Splendid.' },
  plum: { name: 'PLUM', says: 'Clip on. I’ve got you.' },
} satisfies Record<string, Neighbour>;
export type FolkId = keyof typeof F;
export const FOLK: Record<FolkId, Neighbour> = F;
export const FOLK_IDS = Object.keys(F) as FolkId[];
/** Ink, for the next one home, whoever it is. */
export const FOLK_COSTS = [40, 60, 80, 100, 130, 160] as const;

export interface Hard { life: number; power: number; bigPower: number; orange: number; price: number; down: number; /** GLITCHES you set out with. */ glitch: number; /** Less of what fights pay. */ pay: number; bigLife: number }
/** Each is on top of all the ones above it. */
const DEEPER: readonly { says: string; add: Partial<Hard> }[] = [
  { says: 'Everyone in your way has 8% more life.', add: { life: 0.08 } },
  { says: 'Anybody big starts with 1 POWER.', add: { bigPower: 1 } },
  { says: 'DOT’S oranges heal 10% less of your life.', add: { orange: 0.1 } },
  { says: 'Everyone starts with 1 POWER.', add: { power: 1 } },
  { says: 'RIVET charges a fifth more.', add: { price: 0.2 } },
  { says: 'Everyone has another 12% more life.', add: { life: 0.12 } },
  { says: 'You set out 10 life down.', add: { down: 10 } },
  { says: 'Anybody big starts with another POWER.', add: { bigPower: 1 } },
  { says: 'Everyone has another 12% more life.', add: { life: 0.12 } },
  { says: 'Everyone starts with another POWER.', add: { power: 1 } },
  { says: 'There’s a GLITCH in your deck when you set out.', add: { glitch: 1 } },
  { says: 'Fights pay a third fewer bolts.', add: { pay: 0.33 } },
  { says: 'Anybody big has 15% more life.', add: { bigLife: 0.15 } },
  { says: 'Another GLITCH, and everybody has another 10% more life.', add: { glitch: 1, life: 0.1 } },
];
export const LAYERS: readonly string[] = DEEPER.map((l) => l.says);
export function hard(layer: number): Hard {
  const h: Hard = { life: 1, power: 0, bigPower: 0, orange: 0, price: 1, down: 0, glitch: 0, pay: 0, bigLife: 0 };
  for (const l of DEEPER.slice(0, layer)) for (const k of Object.keys(l.add) as (keyof Hard)[]) h[k] += l.add[k]!;
  return h;
}

export interface Kit { hero: HeroId; /** Set out with their other deck. */ second?: true; /** Choose where to start. */ roam?: true; /** Every page of the notebook: there's a door behind CULL. */ desk?: true; /** The run of the day, and its odd rules. */ day?: string; twists?: TwistId[]; /** Odd rules, but you picked them. */ own?: true; layer: number; board: Record<BoardId, number>; folk: FolkId[]; /** Cards you know inside out: three stars. */ fine: CardId[] }
export const bareKit = (): Kit => ({ hero: 'ultraguy', layer: 0, board: Object.fromEntries(BOARD_IDS.map((b) => [b, 0])) as Record<BoardId, number>, folk: [], fine: [] });
