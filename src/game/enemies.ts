// What's in the way: ACT 1's machines, THE WRECKER, and VERTEX. Each always shows what it's about to do. Pure data, and a
// choice of what's next.
import { type Dice, roll } from './rng';

export type Act =
  | { k: 'hit'; n: number; times?: number }
  | { k: 'block'; n: number }
  | { k: 'power'; n: number }
  | { k: 'open'; n: number }
  | { k: 'dazed'; n: number }
  /** Leaves itself OPEN. */
  | { k: 'stuck'; n: number }
  /** Turns over this many of your next hand. */
  | { k: 'scramble'; n: number }
  /** And that's the end of it. */
  | { k: 'gone' };
export interface Move { name: string; acts: readonly Act[] }
export interface EnemyDef {
  name: string;
  hp: readonly [number, number];
  /** Portrait: its place in cards.webp (src/ui/portraits.ts). */
  art: string;
  colour: string;
  big?: true;
  moves: Record<string, Move>;
  /** What it does on its `turn`th turn (from 0). `hurt`: how much of its life's left, 0..1. */
  next(turn: number, hurt: number, d: Dice, last: string | null): string;
}

const DEFS = {
  drone: {
    name: 'DRONE', hp: [15, 18], art: 'drone', colour: '#8ad0ff',
    moves: {
      shoot: { name: 'PINK SHOT', acts: [{ k: 'hit', n: 6 }] },
      buzz: { name: 'BUZZ', acts: [{ k: 'hit', n: 3 }, { k: 'dazed', n: 1 }] },
    },
    next: (_t, _h, d, last) => (last === 'buzz' || roll(d) < 0.6 ? 'shoot' : 'buzz'),
  },
  hopper: {
    name: 'HOPPER', hp: [24, 28], art: 'hopper', colour: '#a8e05a',
    moves: {
      crouch: { name: 'CROUCH', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 4 }] },
      hop: { name: 'HOP', acts: [{ k: 'hit', n: 7 }] },
      stomp: { name: 'STOMP', acts: [{ k: 'hit', n: 9 }] },
    },
    next: (t) => (['crouch', 'hop', 'stomp'] as const)[t % 3],
  },
  mine: {
    name: 'MINE', hp: [16, 19], art: 'mine', colour: '#ff7a5a',
    moves: {
      three: { name: '3...', acts: [{ k: 'block', n: 3 }] },
      two: { name: '2...', acts: [{ k: 'block', n: 3 }] },
      boom: { name: 'BOOM', acts: [{ k: 'hit', n: 18 }, { k: 'gone' }] },
    },
    next: (t) => (['three', 'two', 'boom'] as const)[Math.min(t, 2)],
  },
  jack: {
    name: 'JACK', hp: [28, 32], art: 'jack', colour: '#ff8ac8',
    moves: {
      wind: { name: 'WINDING', acts: [{ k: 'block', n: 6 }] },
      pop: { name: 'POP!', acts: [{ k: 'hit', n: 13 }, { k: 'stuck', n: 1 }] },
      wobble: { name: 'WOBBLE', acts: [{ k: 'hit', n: 3, times: 2 }] },
    },
    next: (t) => (['wind', 'pop', 'wobble'] as const)[t % 3],
  },
  collector: {
    name: 'COLLECTOR', hp: [26, 30], art: 'collector', colour: '#ffd23f',
    moves: {
      rummage: { name: 'RUMMAGE', acts: [{ k: 'hit', n: 4 }, { k: 'scramble', n: 2 }] },
      swipe: { name: 'SWIPE', acts: [{ k: 'hit', n: 8 }] },
    },
    next: (t) => (t % 2 ? 'swipe' : 'rummage'),
  },
  sentry: {
    name: 'SENTRY', hp: [30, 34], art: 'sentry', colour: '#ffb84a',
    moves: {
      left: { name: 'LOOKS LEFT', acts: [{ k: 'block', n: 7 }, { k: 'open', n: 1 }] },
      right: { name: 'LOOKS RIGHT', acts: [{ k: 'hit', n: 3, times: 3 }] },
    },
    next: (t) => (t % 2 ? 'right' : 'left'),
  },
  wrecker: {
    name: 'THE WRECKER', hp: [78, 78], art: 'wrecker', colour: '#ffb020', big: true,
    moves: {
      swing: { name: 'SWING', acts: [{ k: 'hit', n: 11 }] },
      back: { name: 'WAY BACK', acts: [{ k: 'block', n: 9 }, { k: 'power', n: 1 }] },
      wreck: { name: 'WRECK', acts: [{ k: 'hit', n: 20 }, { k: 'stuck', n: 2 }] },
    },
    next: (t) => (['swing', 'back', 'wreck'] as const)[t % 3],
  },
  vertex: {
    name: 'VERTEX', hp: [152, 152], art: 'vertex', colour: '#c8f040', big: true,
    moves: {
      shell: { name: 'SHELL SHUT', acts: [{ k: 'block', n: 12 }, { k: 'power', n: 1 }] },
      bank: { name: 'BANK SHOT', acts: [{ k: 'hit', n: 4, times: 3 }] },
      slam: { name: 'SLAM', acts: [{ k: 'hit', n: 16 }, { k: 'stuck', n: 2 }] },
      spring: { name: 'SPRING LOADED', acts: [{ k: 'hit', n: 7 }, { k: 'scramble', n: 3 }] },
      flare: { name: 'FLARE', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 10 }] },
      // (Harder every time round: you can't just sit behind a SHIELD)
      pinball: { name: 'PINBALL', acts: [{ k: 'hit', n: 3, times: 5 }, { k: 'power', n: 1 }] },
    },
    // Under half, it flares, once, and then it's everywhere
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'pinball' ? 'slam' : last === 'slam' ? 'spring' : last === 'flare' || last === 'spring' ? 'pinball' : 'flare';
      return (['bank', 'shell', 'slam', 'spring'] as const)[t % 4];
    },
  },
} satisfies Record<string, EnemyDef>;
export type EnemyId = keyof typeof DEFS;
export const ENEMIES: Record<EnemyId, EnemyDef> = DEFS;

export const EASY: readonly EnemyId[][] = [['drone', 'drone'], ['hopper'], ['jack'], ['mine', 'drone'], ['collector']];
export const HARD: readonly EnemyId[][] = [['sentry', 'drone'], ['hopper', 'drone'], ['jack', 'mine'], ['drone', 'drone', 'mine'], ['collector', 'sentry'], ['hopper', 'collector']];
export const MINIBOSS: readonly EnemyId[] = ['wrecker'];
export const BOSS: readonly EnemyId[] = ['vertex'];
