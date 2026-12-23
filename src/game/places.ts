// Where a run goes: an act at a time, each somewhere with its own machines, somebody big part of the way, and a lieutenant at
// the end. Pure data.
import { ENEMIES, type EnemyId } from './enemies';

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
  marsh: {
    name: 'THE MARSH', line: 'There’s a FOG on it. The fog’s got a name.', act: 0, rows: 9, mini: 4, shop: 5, rest: 2,
    easy: [['ringer'], ['moth'], ['mine', 'drone'], ['wisp'], ['collector']],
    hard: [['ringer', 'drone'], ['moth', 'mine'], ['wisp', 'drone'], ['collector', 'ringer'], ['moth', 'drone'], ['wisp', 'mine']],
    minis: ['bog'], boss: 'fog', tune: 'canopy', bossTune: 'boss_fog', dot: 'When it goes misty, hit it with something small. Then something big.', down: 'FOG LIFTED', after: 'It’s quite a nice marsh, once you can see it.',
  },
  toytown: {
    name: 'TOY TOWN', line: 'SCALE’S shrunk the lot. Mind your feet.', act: 0, rows: 9, mini: 4, shop: 5, rest: 2,
    easy: [['windup'], ['bobbin'], ['jack'], ['drone', 'drone'], ['mine', 'drone']],
    hard: [['windup', 'bobbin'], ['jack', 'drone'], ['bobbin', 'mine'], ['windup', 'drone'], ['sentry', 'windup'], ['bobbin', 'jack']],
    minis: ['stamp'], boss: 'scale', tune: 'walker', bossTune: 'boss_scale', dot: 'Everybody’s that size to somebody, dear.', down: 'SCALE WAS CUT DOWN TO SIZE', after: 'It turned out to be about as big as a loaf.',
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
  fortress: {
    name: 'THE TURNING FORTRESS', line: 'NORMAL’S sat across the road. The road’s on the ceiling.', act: 1, rows: 8, mini: 4, shop: 3, rest: 2,
    easy: [['tank'], ['hollow'], ['burrower'], ['stutter', 'drone']],
    hard: [['tank', 'windup'], ['warden', 'stutter'], ['burrower', 'sentry'], ['hollow', 'stutter'], ['warden', 'bobbin'], ['tank', 'moth']],
    minis: ['clip'], boss: 'normal', tune: 'fortress', bossTune: 'boss_normal', dot: 'Down’s wherever you’re standing. Everything else is an opinion.', down: 'NORMAL FELL OVER', after: 'Down, as it turns out, was that way.',
  },
  line: {
    name: 'CONTINUITY', line: 'SPLINE’S line runs right round the city, and never stops.', act: 1, rows: 8, mini: 4, shop: 3, rest: 2,
    easy: [['bomber'], ['ripsaw'], ['needle', 'drone'], ['windup', 'windup']],
    hard: [['bomber', 'needle'], ['ripsaw', 'windup'], ['stutter', 'needle'], ['bomber', 'moth'], ['ripsaw', 'needle'], ['sentry', 'bomber']],
    minis: ['depth'], boss: 'spline', tune: 'sortie', bossTune: 'boss_spline', dot: 'It goes round and round. So get off, that’s what I say.', down: 'SPLINE CAME TO AN END', after: 'Both ends, in fact. It hadn’t had any before.',
  },
  behind: {
    name: 'BEHIND THE WORLD', line: 'It’s all sticks and backs of things. CULL’s in the middle of it.', act: 2, rows: 7, mini: 3, shop: 2, rest: 1,
    easy: [['strider'], ['heavy'], ['rammer'], ['hatch'], ['thumper']],
    hard: [['heavy', 'moon'], ['bulwark', 'thumper'], ['strider', 'moon'], ['rammer', 'hollow'], ['hatch', 'eye'], ['bulwark', 'strider']],
    minis: ['cursor', 'zfight', 'tessellate', 'mesh', 'skybox', 'vantage'], boss: 'cull', tune: 'mission9', bossTune: 'finalboss', dot: 'It deletes whatever nobody’s looking at. So don’t leave anything lying about in your hand.', down: 'CULL WAS SEEN', after: 'Nobody had ever looked back at it before.',
  },
  // Only with every page of the notebook (pages.ts), and only if you want to
  desk: {
    name: 'THE DESK', line: 'There’s a lamp on. There’s nobody in.', act: 3, rows: 3, mini: -1, shop: 0, rest: 1,
    easy: [], hard: [], minis: [], boss: 'page', tune: 'memories', bossTune: 'boss_page', dot: 'It’ll copy whatever you did last. So mind what you do last.', down: 'THE LAST PAGE WAS FINISHED', after: 'Both sides.',
  },
} satisfies Record<string, Place>;
export type PlaceId = keyof typeof P;
export const PLACES: Record<PlaceId, Place> = P;
export const PLACE_IDS = Object.keys(P) as PlaceId[];
/** (Not counting THE DESK: you've won by then) */
export const ACTS = PLACES.desk.act;
export const placesIn = (act: number): PlaceId[] => PLACE_IDS.filter((p) => PLACES[p].act === act);

/** Everybody you could run into, in about the order you'd do it: and whoever they call for, or come apart into. */
export const EVERYBODY: readonly EnemyId[] = (() => {
  const all = new Set<EnemyId>(), meet = (id: EnemyId): void => {
    if (all.has(id)) return;
    all.add(id);
    for (const x of ENEMIES[id].leaves ?? []) meet(x as EnemyId);
    for (const m of Object.values(ENEMIES[id].moves)) for (const a of m.acts) if (a.k === 'call') meet(a.id as EnemyId);
  };
  for (const p of Object.values(PLACES).sort((a, b) => a.act - b.act)) for (const id of [...p.easy.flat(), ...p.hard.flat(), ...p.minis, p.boss]) meet(id);
  return [...all];
})();
