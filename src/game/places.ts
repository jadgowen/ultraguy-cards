// Where a run goes: an act at a time, each somewhere with its own machines, somebody big part of the way, and a lieutenant at
// the end. Pure data.
import type { EnemyId } from './enemies';

export interface Place {
  name: string;
  /** Said on the way in. */
  line: string;
  act: number;
  /** How many stops, and which rows have what (from 0). The last's the boss; the one before it, always DOT'S. */
  rows: number;
  mini: number;
  shop: number;
  rest: number;
  easy: readonly (readonly EnemyId[])[];
  hard: readonly (readonly EnemyId[])[];
  minis: readonly EnemyId[];
  boss: EnemyId;
  /** Music: on the way, and at the end. */
  tune: string;
  bossTune: string;
  /** What DOT says, right before the end. */
  dot: string;
  /** How it ends for them. */
  down: string;
  after: string;
}
const P = {
  downtown: {
    name: 'DOWNTOWN', line: 'VERTEX is on the water tower. Pick a way up.', act: 0, rows: 9, mini: 4, shop: 5, rest: 2,
    easy: [['drone', 'drone'], ['hopper'], ['jack'], ['mine', 'drone'], ['collector']],
    hard: [['sentry', 'drone'], ['hopper', 'drone'], ['jack', 'mine'], ['drone', 'drone', 'mine'], ['collector', 'sentry'], ['hopper', 'collector']],
    minis: ['wrecker'], boss: 'vertex', tune: 'chase', bossTune: 'boss_vertex', dot: 'That’s VERTEX up there. Sit down a minute first.', down: 'VERTEX CAME DOWN', after: 'Went up. Came down. Took it badly.',
  },
  meridian: {
    name: 'MERIDIAN CITY', line: 'EDGE isn’t deleting it. He’s cutting it.', act: 1, rows: 8, mini: 4, shop: 3, rest: 2,
    easy: [['tank'], ['crane', 'crane'], ['stutter', 'drone'], ['ripsaw']],
    hard: [['bomber', 'ripsaw'], ['tank', 'crane'], ['stutter', 'bomber'], ['ripsaw', 'crane'], ['tank', 'drone', 'drone'], ['stutter', 'ripsaw']],
    minis: ['snips'], boss: 'edge', tune: 'railyard', bossTune: 'boss_edge', dot: 'He’s only a sharp bit of the world, dear. So’s a corner.', down: 'EDGE CAME APART', after: 'Measured twice. Cut once. Missed.',
  },
  reef: {
    name: 'THE REEF', line: 'FACE is down there, and it’s only got the one expression.', act: 1, rows: 8, mini: 4, shop: 3, rest: 2,
    easy: [['puffer'], ['needle', 'needle'], ['splitter'], ['wisp', 'needle']],
    hard: [['warden', 'needle'], ['puffer', 'wisp'], ['splitter', 'needle'], ['needle', 'needle', 'wisp'], ['warden', 'wisp'], ['puffer', 'needle']],
    minis: ['lure'], boss: 'face', tune: 'reef', bossTune: 'boss_face', dot: 'It’ll turn its back on you. Let it.', down: 'FACE FELL OFF', after: 'Good from the front. Less so from the back.',
  },
  lighthouse: {
    name: 'THE LIGHTHOUSE', line: 'Whatever RAY’s light touches, CULL knows about.', act: 1, rows: 8, mini: 4, shop: 3, rest: 2,
    easy: [['eye'], ['moth', 'moth'], ['burrower'], ['hollow']],
    hard: [['eye', 'moth'], ['hollow', 'moth'], ['burrower', 'moth'], ['sentry', 'hollow'], ['eye', 'sentry'], ['burrower', 'hollow']],
    minis: ['index'], boss: 'ray', tune: 'climb', bossTune: 'boss_ray', dot: 'If it stares, stare back. That’s what I’d do.', down: 'RAY WENT OUT', after: 'It’s dark. It’s a lot better.',
  },
  behind: {
    name: 'BEHIND THE WORLD', line: 'It’s all sticks and backs of things. CULL’s in the middle of it.', act: 2, rows: 7, mini: 3, shop: 2, rest: 1,
    easy: [['strider'], ['heavy'], ['rammer'], ['hatch'], ['thumper']],
    hard: [['heavy', 'moon'], ['bulwark', 'thumper'], ['strider', 'moon'], ['rammer', 'hollow'], ['hatch', 'eye'], ['bulwark', 'strider']],
    minis: ['cursor', 'zfight', 'tessellate'], boss: 'cull', tune: 'mission9', bossTune: 'finalboss', dot: 'It deletes whatever nobody’s looking at. So don’t leave anything lying about in your hand.', down: 'CULL WAS SEEN', after: 'Nobody had ever looked back at it before.',
  },
} satisfies Record<string, Place>;
export type PlaceId = keyof typeof P;
export const PLACES: Record<PlaceId, Place> = P;
export const PLACE_IDS = Object.keys(P) as PlaceId[];
export const ACTS = Math.max(...PLACE_IDS.map((p) => PLACES[p].act)) + 1;
export const placesIn = (act: number): PlaceId[] => PLACE_IDS.filter((p) => PLACES[p].act === act);
