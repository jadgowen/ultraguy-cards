// Matches: a front and a back that go together. Draw that back on that card, and both sides are better than they were, for
// as long as it's there. What it does for a side is the same sort of thing a helping back does (`Lends`, in cards.ts). Pure data.
import type { CardId, DrawnId, Lends } from './cards';

export interface Match { on: CardId; back: DrawnId; name: string; /** What each side gets out of it. */ front: Lends; rear: Lends }
const both = (on: CardId, back: DrawnId, name: string, l: Lends): Match => ({ on, back, name, front: l, rear: l });
const each = (on: CardId, back: DrawnId, name: string, front: Lends, rear: Lends): Match => ({ on, back, name, front, rear });
const dazes: Lends = { also: [{ k: 'dazed', n: 1, all: true }] };

const M = {
  // --- Anybody's ---
  sandwich: both('guard', 'plate', 'SANDWICHED', { block: 3 }),
  peekaboo: each('guard', 'jab', 'DUCK AND JAB', { block: 2, draw: 1 }, { dmg: 4 }),
  duckcover: each('guard', 'duck', 'DUCK AND COVER', { block: 3 }, { block: 3 }),
  over: both('turn', 'overleaf', 'OVER AND OVER', { draw: 1 }),
  title: both('turn', 'flyleaf', 'TITLE PAGE', { block: 3 }),
  stings: both('papercut', 'bleed', 'THAT STINGS', { dmg: 3 }),
  hooks: both('blade', 'haymaker', 'LEFT AND RIGHT', { dmg: 6 }),
  dugin: each('cover', 'bunker', 'DUG IN', { block: 4 }, { cost: 1 }),
  look: both('flash', 'glare', 'DON’T LOOK', dazes),
  line: each('rayline', 'hook', 'HOOK AND LINE', { dmg: 4 }, { block: 4 }),
  offhand: both('backhand', 'jab', 'THE OTHER HAND', { dmg: 4 }),
  another: each('combo', 'double', 'AND ANOTHER', { dmg: 4 }, { dmg: 2 }),
  ahead: both('page', 'peek', 'SKIPPED AHEAD', { draw: 1 }),
  parts: each('rivet', 'spare', 'SPARE PARTS', { block: 5 }, { draw: 1 }),
  bound: both('bookmark', 'spine', 'WELL BOUND', { block: 4 }),
  paper: both('popbook', 'flyleaf', 'PAPER ENGINEERING', { block: 4 }),
  crease: both('origami', 'pressed', 'A SHARP CREASE', { dmg: 3 }),
  ambushed: each('ambush', 'tripwire', 'WORTH THE WAIT', { dmg: 6 }, { dmg: 3, keep: true }),
  soaked: both('blot', 'bleed', 'SOAKED THROUGH', { dmg: 3 }),
  ending: both('table', 'twist', 'DIDN’T SEE THAT COMING', { dmg: 5 }),
  thing: each('lastword', 'postscript', 'AND ANOTHER THING', { cost: 1 }, { dmg: 7 }),
  // --- ULTRAGUY'S ---
  onetwo: both('shot', 'second', 'ONE, TWO', { dmg: 3 }),
  scoot: each('shot', 'duck', 'SHOOT AND SCOOT', { block: 3 }, { draw: 1 }),
  windup: each('charge', 'haymaker', 'WOUND UP', { dmg: 5 }, { cost: 1 }),
  wide: both('charge', 'tripwire', 'WIDE OPEN', { dmg: 4 }),
  rattle: each('rapid', 'double', 'RAT-A-TAT', { dmg: 1 }, { dmg: 2 }),
  tumble: both('slide', 'backflip', 'HEAD OVER HEELS', { block: 4 }),
  walls: both('spread', 'sweep', 'WALL TO WALL', { dmg: 3 }),
  knees: both('stomp', 'jab', 'KNEES AND TOES', { dmg: 3 }),
  twice: both('doubletake', 'peek', 'LOOKED TWICE', { draw: 1 }),
  immovable: both('standfast', 'bunker', 'NOT MOVING', { block: 5 }),
  bounce: both('walljump', 'backflip', 'OFF THE WALLS', { block: 4 }),
  fumes: both('fullcharge', 'reserves', 'RUNNING ON FUMES', { dmg: 5 }),
  // --- RIVET'S ---
  nuts: each('spanner', 'underside', 'NUTS AND BOLTS', { dmg: 2, block: 2 }, { block: 3 }),
  percussive: each('spanner', 'misfire', 'PERCUSSIVE MAINTENANCE', { dmg: 4 }, { block: 5 }),
  two: both('turret', 'popup', 'TWO BY TWO', { block: 4 }),
  riveting: both('rivetgun', 'double', 'RIVETING', { dmg: 2 }),
  flat: each('hammer', 'plate', 'HAMMERED FLAT', { dmg: 4 }, { block: 5 }),
  assembly: both('flatpack', 'popup', 'SOME ASSEMBLY REQUIRED', { block: 4 }),
  // --- PIP'S ---
  thunder: each('zap', 'aftershock', 'THUNDER AND LIGHTNING', { dmg: 3 }, { also: [{ k: 'spark', n: 3 }] }),
  hair: both('zap', 'static', 'HAIR ON END', { also: [{ k: 'spark', n: 2 }] }),
  needles: both('buzz', 'prickle', 'PINS AND NEEDLES', { also: [{ k: 'spark', n: 2 }] }),
  snapcrackle: both('crackle', 'earthed', 'SNAP AND CRACKLE', { block: 3 }),
  catmouse: each('pounce', 'duck', 'CAT AND MOUSE', { dmg: 4 }, { draw: 1 }),
  // --- CULL'S ---
  developed: both('snap', 'negative', 'DEVELOPED', { dmg: 3 }),
  snip: each('snap', 'jumpcut', 'SNIP, SNAP', { dmg: 3 }, { block: 3 }),
  floor: both('trim', 'outtake', 'THE CUTTING ROOM FLOOR', { draw: 1 }),
  cheese: both('shutter', 'glare', 'SAY CHEESE', dazes),
  worst: both('closeup', 'second', 'A SECOND TAKE', { dmg: 3 }),
  // --- And the neighbours' ---
  hangs: both('percy', 'portrait', 'HUNG IN THE HALL', { block: 5 }),
  tide: both('coral', 'tidepool', 'HIGH TIDE', { block: 4 }),
  ontime: both('miles', 'timetable', 'ON TIME, FOR ONCE', { draw: 1 }),
  whistle: both('reed', 'reedbed', 'WHISTLING', { block: 4 }),
  sealed: both('mayor', 'decree', 'SIGNED AND SEALED', { block: 5 }),
  clipped: both('rayline', 'belay', 'CLIPPED ON', { block: 3 }),
} satisfies Record<string, Match>;
export type MatchId = keyof typeof M;
export const MATCHES: Record<MatchId, Match> = M;
export const MATCH_IDS = Object.keys(M) as MatchId[];
const found = new Map(MATCH_IDS.map((m) => [`${M[m].on} ${M[m].back}`, m]));
/** Whether that back goes with that card; and if so, what they are together. */
export const matchOf = (id: CardId, back: string | null): MatchId | undefined => (back ? found.get(`${id} ${back}`) : undefined);
