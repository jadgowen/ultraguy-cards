// What's in the way: the machines, and who they answer to. (Which turn up where: places.ts) Each always shows what it's about to do. Pure data, and a
// choice of what's next.
import { type Dice, roll } from './rng';

export type Act =
  /** `through`: straight through a SHIELD. */
  | { k: 'hit'; n: number; times?: number; through?: true }
  | { k: 'block'; n: number }
  | { k: 'power'; n: number }
  | { k: 'open'; n: number }
  | { k: 'dazed'; n: number }
  /** Leaves itself OPEN. */
  | { k: 'stuck'; n: number }
  /** Turns over this many of your next hand. */
  | { k: 'scramble'; n: number }
  /** This many of your next hand won't turn over when you play them. */
  | { k: 'pin'; n: number }
  /** Rubs out the backs of this many of your next hand, till the fight's over. */
  | { k: 'smudge'; n: number }
  /** Deletes this many of the cards you leave in your hand. */
  | { k: 'cull'; n: number }
  /** GLITCHES in your discards. */
  | { k: 'junk'; n: number }
  /** That much less energy next turn. */
  | { k: 'drain'; n: number }
  /** Till its next turn, every attack on it hits you back. */
  | { k: 'spikes'; n: number }
  /** Turns round: what's glancing off it now. */
  | { k: 'face'; to: 'front' | 'back' }
  /** POWER for all of them. */
  | { k: 'rally'; n: number }
  /** Somebody else turns up. */
  | { k: 'call'; id: string }
  /** The next so many hits on it do nothing. */
  | { k: 'mist'; n: number }
  /** Gets some of its life back. */
  | { k: 'mend'; n: number }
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
  /** Half of what a card's front (or back) deals glances off it. */
  guard?: 'front' | 'back';
  /** Always spiky. */
  spikes?: number;
  /** What's left when it goes. */
  leaves?: readonly string[];
  moves: Record<string, Move>;
  /** Does whatever this comes to, every time you play a card. */
  traces?(side: { kind: string; cost: number }, hurt: number, bored: boolean): string;
  /** What it does on its `turn`th turn (from 0). `hurt`: how much of its life's left, 0..1. */
  next(turn: number, hurt: number, d: Dice, last: string | null): string;
}

/** THE LAST PAGE: what it makes of what you last played. It's bolder about it as it goes (1 to 3). */
const traced = (b: 1 | 2 | 3): Record<string, Move> => {
  const rub: Act[] = b > 1 ? [{ k: 'smudge', n: b - 1 }] : [];
  return {
    [`wait${b}`]: { name: 'WAITS FOR YOU', acts: [{ k: 'hit', n: 16 + b * 6 }] },
    [`blank${b}`]: { name: 'CAN’T THINK OF ANYTHING', acts: [{ k: 'stuck', n: 1 }, { k: 'power', n: b + 1 }] },
    [`shade${b}`]: { name: 'SHADES IT IN', acts: [{ k: 'block', n: 10 + b * 8 }, { k: 'hit', n: 10 + b * 5 }] },
    [`under${b}`]: { name: 'UNDERLINES IT', acts: [{ k: 'power', n: 2 + b }, { k: 'hit', n: 10 + b * 4 }] },
    [`doodle${b}`]: { name: 'DOODLES IT', acts: [{ k: 'hit', n: 4 + b * 2, times: 3 }, ...rub] },
    [`pencil${b}`]: { name: 'DOES IT IN PENCIL', acts: [{ k: 'hit', n: 7 + b * 4, times: 2 }, ...rub] },
    [`ink${b}`]: { name: 'DOES IT IN INK', acts: [{ k: 'hit', n: 11 + b * 4, times: 2 }, ...rub] },
    [`margins${b}`]: { name: 'GOES OVER THE EDGES', acts: [{ k: 'hit', n: 10 + b * 4, times: 3 }, ...rub] },
  };
};
const bold = (hurt: number): 1 | 2 | 3 => (hurt > 2 / 3 ? 1 : hurt > 1 / 3 ? 2 : 3);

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
  // ---- ACT 1: THE MARSH ----
  ringer: {
    name: 'RINGER', hp: [26, 30], art: 'ringer', colour: '#e8c860',
    moves: {
      swing: { name: 'SWINGS', acts: [{ k: 'hit', n: 9 }] },
      toll: { name: 'TOLLS', acts: [{ k: 'block', n: 6 }, { k: 'dazed', n: 1 }] },
      peal: { name: 'PEALS', acts: [{ k: 'hit', n: 3, times: 2 }, { k: 'rally', n: 1 }] },
    },
    next: (t) => (['swing', 'toll', 'peal'] as const)[t % 3],
  },
  bog: {
    name: 'THE BOG LIGHT', hp: [70, 70], art: 'wisp', colour: '#50f0a0', big: true,
    moves: {
      hide: { name: 'GOES OUT', acts: [{ k: 'mist', n: 2 }, { k: 'power', n: 1 }] },
      this: { name: 'THIS WAY', acts: [{ k: 'hit', n: 6 }, { k: 'scramble', n: 2 }] },
      deep: { name: 'IN YOU GO', acts: [{ k: 'hit', n: 15 }] },
    },
    next: (t) => (['this', 'hide', 'deep'] as const)[t % 3],
  },
  fog: {
    name: 'FOG', hp: [132, 132], art: 'fog', colour: '#b8d8d0', big: true,
    moves: {
      roll: { name: 'ROLLS IN', acts: [{ k: 'mist', n: 2 }, { k: 'hit', n: 6 }] },
      lunge: { name: 'SOMETHING IN IT', acts: [{ k: 'hit', n: 14 }] },
      thick: { name: 'THICKENS', acts: [{ k: 'block', n: 9 }, { k: 'power', n: 1 }, { k: 'dazed', n: 1 }] },
      lost: { name: 'WHERE WAS I?', acts: [{ k: 'scramble', n: 3 }, { k: 'hit', n: 7 }] },
      breathe: { name: 'BREATHES IT ALL IN', acts: [{ k: 'mist', n: 2 }, { k: 'power', n: 1 }] },
      out: { name: 'AND OUT', acts: [{ k: 'hit', n: 4, times: 3 }] },
      teeth: { name: 'TEETH', acts: [{ k: 'hit', n: 13 }, { k: 'stuck', n: 1 }, { k: 'power', n: 1 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'breathe' || last === 'teeth' ? 'out' : last === 'out' ? 'teeth' : 'breathe';
      return (['roll', 'lunge', 'thick', 'lost'] as const)[t % 4];
    },
  },
  // ---- ACT 1: TOY TOWN ----
  windup: {
    name: 'WINDUP', hp: [24, 28], art: 'windup', colour: '#ff9ab0',
    moves: {
      wind: { name: 'WINDS ITSELF UP', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 4 }] },
      march: { name: 'MARCHES', acts: [{ k: 'hit', n: 3, times: 2 }] },
      run: { name: 'RUNS DOWN', acts: [{ k: 'hit', n: 7 }, { k: 'stuck', n: 1 }] },
    },
    next: (t) => (['march', 'wind', 'march', 'run'] as const)[t % 4],
  },
  bobbin: {
    name: 'BOBBIN', hp: [25, 29], art: 'bobbin', colour: '#6aa8ff',
    moves: {
      thread: { name: 'TIES YOU UP', acts: [{ k: 'pin', n: 2 }, { k: 'hit', n: 4 }] },
      pull: { name: 'PULLS', acts: [{ k: 'hit', n: 9 }] },
    },
    next: (t) => (t % 2 ? 'pull' : 'thread'),
  },
  stamp: {
    name: 'THE STAMP', hp: [80, 80], art: 'stamp', colour: '#d88a5a', big: true,
    moves: {
      ink: { name: 'INKS UP', acts: [{ k: 'block', n: 8 }, { k: 'power', n: 1 }] },
      no: { name: 'REJECTED', acts: [{ k: 'hit', n: 15 }, { k: 'smudge', n: 1 }] },
      forms: { name: 'IN TRIPLICATE', acts: [{ k: 'hit', n: 4, times: 3 }] },
    },
    next: (t) => (['forms', 'ink', 'no'] as const)[t % 3],
  },
  scale: {
    name: 'SCALE', hp: [134, 134], art: 'scale', colour: '#ff6a6a', big: true,
    moves: {
      step: { name: 'STEPS ON YOU', acts: [{ k: 'hit', n: 9 }] },
      bigger: { name: 'BIGGER', acts: [{ k: 'power', n: 4 }, { k: 'block', n: 8 }] },
      stomp: { name: 'STOMP', acts: [{ k: 'hit', n: 12 }, { k: 'stuck', n: 1 }] },
      smaller: { name: 'SMALLER', acts: [{ k: 'power', n: -3 }, { k: 'mist', n: 2 }, { k: 'hit', n: 3, times: 2 }] },
      out: { name: 'OUT OF PROPORTION', acts: [{ k: 'power', n: 3 }, { k: 'block', n: 12 }] },
      squash: { name: 'SQUASH AND STRETCH', acts: [{ k: 'hit', n: 2, times: 4 }, { k: 'power', n: 1 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'out' || last === 'stomp' ? 'squash' : last === 'squash' ? 'stomp' : 'out';
      return (['step', 'bigger', 'stomp', 'smaller'] as const)[t % 4];
    },
  },
  // ---- ACT 2: THE FORTRESS ----
  clip: {
    name: 'CLIP', hp: [108, 108], art: 'clip', colour: '#40ffb0', big: true,
    moves: {
      half: { name: 'HALFWAY THROUGH YOU', acts: [{ k: 'hit', n: 9, through: true }] },
      slip: { name: 'SLIPS OUTSIDE', acts: [{ k: 'mist', n: 3 }, { k: 'power', n: 1 }] },
      flick: { name: 'FLICKERS', acts: [{ k: 'hit', n: 6, times: 2 }, { k: 'scramble', n: 2 }] },
    },
    next: (t) => (['flick', 'slip', 'half'] as const)[t % 3],
  },
  normal: {
    name: 'NORMAL', hp: [230, 230], art: 'normal', colour: '#b088ff', big: true,
    moves: {
      up: { name: 'WHICH WAY IS UP', acts: [{ k: 'scramble', n: 5 }, { k: 'hit', n: 9 }] },
      weight: { name: 'DROPS A WEIGHT', acts: [{ k: 'hit', n: 20 }, { k: 'stuck', n: 1 }] },
      plumb: { name: 'PLUMB', acts: [{ k: 'block', n: 15 }, { k: 'power', n: 1 }] },
      three: { name: 'THREE OF THEM', acts: [{ k: 'hit', n: 6, times: 3 }] },
      go: { name: 'LETS GO', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 14 }, { k: 'scramble', n: 5 }] },
      down: { name: 'DOWN', acts: [{ k: 'hit', n: 17 }, { k: 'open', n: 1 }] },
      all: { name: 'ALL THE WAY DOWN', acts: [{ k: 'hit', n: 5, times: 3 }, { k: 'scramble', n: 3 }, { k: 'power', n: 1 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'go' || last === 'down' ? 'all' : last === 'all' ? 'down' : 'go';
      return (['up', 'three', 'plumb', 'weight'] as const)[t % 4];
    },
  },
  // ---- ACT 2: THE LINE ----
  depth: {
    name: 'DEPTH', hp: [126, 126], art: 'depth', colour: '#8ab0e8', big: true, guard: 'back',
    moves: {
      near: { name: 'NEAR', acts: [{ k: 'face', to: 'front' }, { k: 'hit', n: 12 }] },
      far: { name: 'FAR', acts: [{ k: 'face', to: 'back' }, { k: 'block', n: 10 }, { k: 'power', n: 1 }] },
      sort: { name: 'SORTS YOU', acts: [{ k: 'hit', n: 7, times: 2 }, { k: 'smudge', n: 1 }] },
    },
    next: (t) => (['sort', 'near', 'far'] as const)[t % 3],
  },
  spline: {
    name: 'SPLINE', hp: [205, 205], art: 'spline', colour: '#4ac8ff', big: true,
    moves: {
      ride: { name: 'RIDES THROUGH', acts: [{ k: 'hit', n: 8, times: 2 }] },
      loop: { name: 'LOOPS BACK', acts: [{ k: 'mend', n: 12 }, { k: 'block', n: 10 }, { k: 'power', n: 1 }] },
      handle: { name: 'PULLS A HANDLE', acts: [{ k: 'pin', n: 2 }, { k: 'hit', n: 12 }] },
      crack: { name: 'CRACKS LIKE A WHIP', acts: [{ k: 'hit', n: 19 }, { k: 'stuck', n: 1 }] },
      inf: { name: 'INFINITY', acts: [{ k: 'mend', n: 15 }, { k: 'power', n: 2 }] },
      eight: { name: 'ROUND', acts: [{ k: 'hit', n: 4, times: 4 }] },
      again: { name: 'AND ROUND', acts: [{ k: 'hit', n: 13 }, { k: 'mend', n: 6 }, { k: 'power', n: 1 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5 || last === 'inf' || last === 'eight' || last === 'again') return last === 'inf' || last === 'again' ? 'eight' : last === 'eight' ? 'again' : 'inf';
      return (['ride', 'handle', 'loop', 'crack'] as const)[t % 4];
    },
  },
  // ---- ACT 2: MERIDIAN CITY ----
  tank: {
    name: 'TANK', hp: [46, 50], art: 'tank', colour: '#a5b86a',
    moves: {
      load: { name: 'LOADING', acts: [{ k: 'block', n: 10 }] },
      shell: { name: 'SHELL', acts: [{ k: 'hit', n: 17 }] },
      roll: { name: 'ROLLS OVER IT', acts: [{ k: 'hit', n: 8 }, { k: 'open', n: 1 }] },
    },
    next: (t) => (['load', 'shell', 'roll'] as const)[t % 3],
  },
  stutter: {
    name: 'STUTTER', hp: [34, 38], art: 'stutter', colour: '#5ff0c8',
    moves: {
      step: { name: 'ST-STEP', acts: [{ k: 'hit', n: 5, times: 2 }] },
      skip: { name: 'SKIPS', acts: [{ k: 'scramble', n: 2 }, { k: 'hit', n: 7 }] },
    },
    next: (t) => (t % 2 ? 'skip' : 'step'),
  },
  ripsaw: {
    name: 'RIPSAW', hp: [30, 34], art: 'ripsaw', colour: '#ff5a5a', spikes: 2,
    moves: {
      rev: { name: 'REVS UP', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 6 }] },
      rip: { name: 'RIP', acts: [{ k: 'hit', n: 6, through: true }] },
      saw: { name: 'SAW', acts: [{ k: 'hit', n: 10 }] },
    },
    next: (t) => (['rev', 'rip', 'saw'] as const)[t % 3],
  },
  bomber: {
    name: 'BOMBER', hp: [30, 34], art: 'bomber', colour: '#8cc4ff',
    moves: {
      line: { name: 'LINES UP', acts: [{ k: 'block', n: 7 }, { k: 'power', n: 1 }] },
      bombs: { name: 'BOMBS AWAY', acts: [{ k: 'hit', n: 5, times: 3 }] },
    },
    next: (t) => (t % 2 ? 'bombs' : 'line'),
  },
  crane: {
    name: 'PAPER CRANE', hp: [23, 26], art: 'crane', colour: '#ffb8cc',
    moves: {
      cut: { name: 'PAPER CUT', acts: [{ k: 'hit', n: 3, times: 2, through: true }] },
      fold: { name: 'FOLDS', acts: [{ k: 'block', n: 8 }, { k: 'dazed', n: 1 }] },
    },
    next: (_t, _h, d, last) => (last !== 'cut' || roll(d) < 0.4 ? 'cut' : 'fold'),
  },
  snips: {
    name: 'SNIPS', hp: [125, 125], art: 'snips', colour: '#ff6a6a', big: true,
    moves: {
      snip: { name: 'SNIP SNIP', acts: [{ k: 'hit', n: 7, times: 2 }] },
      whet: { name: 'SHARPENS UP', acts: [{ k: 'block', n: 12 }, { k: 'power', n: 2 }] },
      out: { name: 'CUTS YOU OUT', acts: [{ k: 'hit', n: 8, through: true }, { k: 'smudge', n: 2 }] },
    },
    next: (t) => (['snip', 'whet', 'out'] as const)[t % 3],
  },
  edge: {
    name: 'EDGE', hp: [220, 220], art: 'edge', colour: '#ff3a4a', big: true,
    moves: {
      guard: { name: 'ON GUARD', acts: [{ k: 'spikes', n: 4 }, { k: 'block', n: 14 }] },
      lunge: { name: 'LUNGE', acts: [{ k: 'hit', n: 22 }, { k: 'stuck', n: 2 }] },
      measure: { name: 'MEASURES TWICE', acts: [{ k: 'power', n: 1 }, { k: 'hit', n: 5, times: 2 }] },
      once: { name: 'CUTS ONCE', acts: [{ k: 'hit', n: 9, through: true }] },
      limits: { name: 'LIMITS REMOVED', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 16 }] },
      slash: { name: 'LUNGE', acts: [{ k: 'hit', n: 20 }, { k: 'stuck', n: 2 }] },
      fins: { name: 'FINS', acts: [{ k: 'hit', n: 4, times: 4 }] },
      cross: { name: 'CROSSCUT', acts: [{ k: 'hit', n: 7, through: true }, { k: 'smudge', n: 1 }, { k: 'power', n: 1 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'limits' ? 'fins' : last === 'fins' ? 'cross' : last === 'cross' ? 'slash' : last === 'slash' ? 'fins' : 'limits';
      return (['measure', 'guard', 'lunge', 'once'] as const)[t % 4];
    },
  },
  // ---- ACT 2: THE REEF ----
  puffer: {
    name: 'PUFFER', hp: [38, 42], art: 'puffer', colour: '#ffb04a',
    moves: {
      puff: { name: 'PUFFS UP', acts: [{ k: 'spikes', n: 4 }, { k: 'block', n: 9 }] },
      jet: { name: 'JET', acts: [{ k: 'hit', n: 13 }] },
      out: { name: 'BREATHES OUT', acts: [{ k: 'hit', n: 7 }, { k: 'dazed', n: 1 }] },
    },
    next: (t) => (['jet', 'puff', 'out'] as const)[t % 3],
  },
  needle: {
    name: 'NEEDLE', hp: [21, 24], art: 'needle', colour: '#d0d8ff',
    moves: {
      dart: { name: 'DART', acts: [{ k: 'hit', n: 8 }] },
      thread: { name: 'THREADS IT', acts: [{ k: 'hit', n: 4, through: true }, { k: 'power', n: 1 }] },
    },
    next: (_t, _h, d, last) => (last !== 'dart' || roll(d) < 0.4 ? 'dart' : 'thread'),
  },
  splitter: {
    name: 'SPLITTER', hp: [36, 40], art: 'splitter', colour: '#b070ff', leaves: ['splinter', 'splinter'],
    moves: {
      roll: { name: 'ROLL', acts: [{ k: 'hit', n: 11 }] },
      shut: { name: 'CLOSES UP', acts: [{ k: 'block', n: 9 }] },
    },
    next: (t) => (t % 2 ? 'shut' : 'roll'),
  },
  splinter: {
    name: 'HALF OF IT', hp: [12, 14], art: 'splitter', colour: '#b070ff',
    moves: { roll: { name: 'ROLL', acts: [{ k: 'hit', n: 6 }] }, spin: { name: 'SPIN', acts: [{ k: 'hit', n: 3 }, { k: 'dazed', n: 1 }] } },
    next: (_t, _h, d) => (roll(d) < 0.65 ? 'roll' : 'spin'),
  },
  wisp: {
    name: 'WISP', hp: [27, 30], art: 'wisp', colour: '#50f0a0',
    moves: {
      drip: { name: 'DRIP', acts: [{ k: 'hit', n: 6 }, { k: 'dazed', n: 1 }] },
      glow: { name: 'GLOWS', acts: [{ k: 'rally', n: 1 }, { k: 'block', n: 6 }] },
    },
    next: (t) => (t % 3 === 1 ? 'glow' : 'drip'),
  },
  warden: {
    name: 'WARDEN', hp: [44, 48], art: 'warden', colour: '#4ad8ff', guard: 'front',
    moves: {
      shove: { name: 'SHOVE', acts: [{ k: 'hit', n: 12 }] },
      about: { name: 'ABOUT TURN', acts: [{ k: 'face', to: 'back' }, { k: 'hit', n: 7 }] },
      again: { name: 'ABOUT TURN', acts: [{ k: 'face', to: 'front' }, { k: 'block', n: 9 }] },
    },
    next: (t) => (['shove', 'about', 'shove', 'again'] as const)[t % 4],
  },
  lure: {
    name: 'LURE', hp: [130, 130], art: 'lure', colour: '#ff9a4a', big: true,
    moves: {
      closer: { name: 'COME CLOSER', acts: [{ k: 'pin', n: 2 }, { k: 'open', n: 1 }, { k: 'block', n: 10 }] },
      bite: { name: 'BITE', acts: [{ k: 'hit', n: 17 }, { k: 'stuck', n: 1 }] },
      out: { name: 'LIGHT OUT', acts: [{ k: 'smudge', n: 2 }, { k: 'hit', n: 9 }, { k: 'power', n: 1 }] },
    },
    next: (t) => (['closer', 'bite', 'out'] as const)[t % 3],
  },
  face: {
    name: 'FACE', hp: [225, 225], art: 'face', colour: '#4ac8e8', big: true, guard: 'front',
    moves: {
      beam: { name: 'BEAM', acts: [{ k: 'hit', n: 16 }] },
      away: { name: 'TURNS AWAY', acts: [{ k: 'face', to: 'back' }, { k: 'block', n: 12 }, { k: 'power', n: 1 }] },
      ball: { name: 'ROLLS UP', acts: [{ k: 'hit', n: 6, times: 3 }] },
      back: { name: 'TURNS BACK', acts: [{ k: 'face', to: 'front' }, { k: 'hit', n: 9 }] },
      mask: { name: 'THE MASK', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 18 }] },
      wall: { name: 'PRESSES A WALL', acts: [{ k: 'face', to: 'back' }, { k: 'hit', n: 13 }] },
      shout: { name: 'SHOUTS', acts: [{ k: 'face', to: 'front' }, { k: 'hit', n: 5, times: 3 }, { k: 'power', n: 1 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'mask' || last === 'shout' ? 'wall' : last === 'wall' ? 'shout' : 'mask';
      return (['beam', 'away', 'ball', 'back'] as const)[t % 4];
    },
  },
  // ---- ACT 2: THE LIGHTHOUSE ----
  eye: {
    name: 'WATCHER', hp: [34, 38], art: 'eye', colour: '#ff9a3a', guard: 'front',
    moves: {
      stare: { name: 'STARES', acts: [{ k: 'pin', n: 2 }, { k: 'block', n: 5 }] },
      seen: { name: 'SEEN YOU', acts: [{ k: 'hit', n: 14 }] },
    },
    next: (t) => (t % 2 ? 'seen' : 'stare'),
  },
  moth: {
    name: 'MOTH', hp: [24, 27], art: 'moth', colour: '#ffe69a',
    moves: {
      flutter: { name: 'FLUTTERS', acts: [{ k: 'scramble', n: 2 }, { k: 'hit', n: 4 }] },
      dust: { name: 'DUST', acts: [{ k: 'hit', n: 7 }, { k: 'dazed', n: 1 }] },
    },
    next: (_t, _h, d, last) => (last === 'dust' || roll(d) < 0.45 ? 'flutter' : 'dust'),
  },
  hollow: {
    name: 'HOLLOW', hp: [32, 36], art: 'hollow', colour: '#9a5aff',
    moves: {
      through: { name: 'THROUGH YOU', acts: [{ k: 'hit', n: 7, through: true }] },
      fade: { name: 'FADES', acts: [{ k: 'block', n: 12 }] },
      take: { name: 'EMPTIES', acts: [{ k: 'hit', n: 9 }, { k: 'smudge', n: 1 }] },
    },
    next: (t) => (['through', 'fade', 'take'] as const)[t % 3],
  },
  burrower: {
    name: 'BURROWER', hp: [40, 44], art: 'burrower', colour: '#d8904a',
    moves: {
      dig: { name: 'DIGS IN', acts: [{ k: 'block', n: 15 }, { k: 'power', n: 1 }] },
      up: { name: 'COMES UP', acts: [{ k: 'hit', n: 16 }, { k: 'stuck', n: 1 }] },
    },
    next: (t) => (t % 2 ? 'up' : 'dig'),
  },
  index: {
    name: 'INDEX', hp: [130, 130], art: 'index', colour: '#d8a060', big: true,
    moves: {
      look: { name: 'LOOKS YOU UP', acts: [{ k: 'pin', n: 2 }, { k: 'power', n: 1 }, { k: 'block', n: 8 }] },
      file: { name: 'FILED UNDER U', acts: [{ k: 'hit', n: 10 }, { k: 'junk', n: 2 }] },
      shut: { name: 'SLAMS SHUT', acts: [{ k: 'hit', n: 18 }, { k: 'stuck', n: 1 }] },
    },
    next: (t) => (['file', 'look', 'shut'] as const)[t % 3],
  },
  ray: {
    name: 'RAY', hp: [245, 245], art: 'ray', colour: '#ffd23f', big: true,
    moves: {
      lid: { name: 'LID SHUT', acts: [{ k: 'block', n: 16 }, { k: 'power', n: 1 }] },
      stare: { name: 'STARES', acts: [{ k: 'pin', n: 3 }, { k: 'hit', n: 9 }] },
      sweep: { name: 'SWEEP', acts: [{ k: 'hit', n: 9, times: 2 }] },
      flash: { name: 'FLASH', acts: [{ k: 'hit', n: 12 }, { k: 'drain', n: 1 }] },
      dark: { name: 'LIGHTS OUT', acts: [{ k: 'smudge', n: 2 }, { k: 'block', n: 14 }, { k: 'power', n: 1 }] },
      all: { name: 'EVERYTHING ON', acts: [{ k: 'hit', n: 5, times: 4 }, { k: 'power', n: 1 }] },
      last: { name: 'ONE LAST LOOK', acts: [{ k: 'pin', n: 3 }, { k: 'hit', n: 14 }] },
    },
    next: (t, h, _d, last) => {
      if (h <= 0.5) return last === 'dark' || last === 'last' ? 'all' : last === 'all' ? 'last' : 'dark';
      return (['stare', 'sweep', 'lid', 'flash'] as const)[t % 4];
    },
  },
  // ---- ACT 3: BEHIND THE WORLD ----
  heavy: {
    name: 'HEAVY', hp: [62, 68], art: 'heavy', colour: '#ffb84a',
    moves: {
      wind: { name: 'WINDS UP', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 10 }] },
      swing: { name: 'HEAVY', acts: [{ k: 'hit', n: 19 }] },
      back: { name: 'BACKHAND', acts: [{ k: 'hit', n: 7, times: 2 }] },
    },
    next: (t) => (['back', 'wind', 'swing'] as const)[t % 3],
  },
  strider: {
    name: 'STRIDER', hp: [48, 52], art: 'strider', colour: '#ff5a4a',
    moves: {
      stride: { name: 'STRIDES OVER', acts: [{ k: 'hit', n: 10 }, { k: 'open', n: 1 }] },
      lance: { name: 'RED LINE', acts: [{ k: 'hit', n: 7, through: true }] },
      stand: { name: 'STANDS BY', acts: [{ k: 'block', n: 14 }, { k: 'power', n: 1 }] },
    },
    next: (t) => (['stride', 'lance', 'stand'] as const)[t % 3],
  },
  bulwark: {
    name: 'BULWARK', hp: [50, 54], art: 'bulwark', colour: '#ff9a3a', guard: 'back',
    moves: {
      hold: { name: 'HOLDS THE LINE', acts: [{ k: 'block', n: 14 }, { k: 'rally', n: 1 }] },
      eyes: { name: 'THREE EYES', acts: [{ k: 'hit', n: 4, times: 3 }] },
      about: { name: 'ABOUT TURN', acts: [{ k: 'face', to: 'front' }, { k: 'hit', n: 9 }] },
      again: { name: 'ABOUT TURN', acts: [{ k: 'face', to: 'back' }, { k: 'hit', n: 9 }] },
    },
    next: (t) => (['eyes', 'about', 'hold', 'eyes', 'again', 'hold'] as const)[t % 6],
  },
  thumper: {
    name: 'THUMPER', hp: [46, 50], art: 'thumper', colour: '#a07aff',
    moves: {
      thump: { name: 'THUMP', acts: [{ k: 'hit', n: 11 }, { k: 'drain', n: 1 }] },
      drop: { name: 'DROPS', acts: [{ k: 'hit', n: 18 }, { k: 'stuck', n: 1 }] },
      rise: { name: 'GOES UP', acts: [{ k: 'block', n: 12 }] },
    },
    next: (t) => (['thump', 'rise', 'drop'] as const)[t % 3],
  },
  rammer: {
    name: 'RAMMER', hp: [48, 52], art: 'rammer', colour: '#ff8a4a',
    moves: {
      paw: { name: 'PAWS THE GROUND', acts: [{ k: 'spikes', n: 5 }, { k: 'block', n: 8 }] },
      ram: { name: 'RAM', acts: [{ k: 'hit', n: 20 }] },
      toss: { name: 'TOSSES YOU', acts: [{ k: 'hit', n: 9 }, { k: 'scramble', n: 2 }] },
    },
    next: (t) => (['toss', 'paw', 'ram'] as const)[t % 3],
  },
  moon: {
    name: 'LISTENER', hp: [42, 46], art: 'moon', colour: '#9ab8ff',
    moves: {
      hear: { name: 'HEARS YOU', acts: [{ k: 'pin', n: 2 }, { k: 'block', n: 10 }] },
      tell: { name: 'TELLS', acts: [{ k: 'hit', n: 9 }, { k: 'smudge', n: 1 }, { k: 'rally', n: 1 }] },
      hum: { name: 'HUMS', acts: [{ k: 'hit', n: 12 }] },
    },
    next: (t) => (['hum', 'hear', 'tell'] as const)[t % 3],
  },
  hatch: {
    name: 'HATCH', hp: [46, 50], art: 'hatch', colour: '#e8ecff',
    moves: {
      open: { name: 'SOMETHING COMES OUT', acts: [{ k: 'call', id: 'needle' }, { k: 'block', n: 8 }] },
      suck: { name: 'SOMETHING GOES IN', acts: [{ k: 'cull', n: 1 }, { k: 'hit', n: 12 }] },
    },
    next: (t) => (t % 4 === 1 ? 'open' : 'suck'),
  },
  cursor: {
    name: 'CURSOR', hp: [180, 180], art: 'cursor', colour: '#ffffff', big: true,
    moves: {
      select: { name: 'SELECTS', acts: [{ k: 'pin', n: 3 }, { k: 'power', n: 1 }, { k: 'block', n: 10 }] },
      click: { name: 'DOUBLE CLICK', acts: [{ k: 'hit', n: 10, times: 2 }] },
      drag: { name: 'DRAGS', acts: [{ k: 'scramble', n: 3 }, { k: 'hit', n: 12 }] },
      del: { name: 'DELETE', acts: [{ k: 'cull', n: 2 }, { k: 'hit', n: 14 }] },
    },
    next: (t) => (['click', 'select', 'del', 'drag'] as const)[t % 4],
  },
  zfight: {
    name: 'Z-FIGHT', hp: [170, 170], art: 'zfight', colour: '#ff4ad0', big: true, guard: 'front',
    moves: {
      one: { name: 'THE PINK ONE’S IN FRONT', acts: [{ k: 'face', to: 'back' }, { k: 'hit', n: 8, times: 2 }] },
      two: { name: 'THE BLUE ONE’S IN FRONT', acts: [{ k: 'face', to: 'front' }, { k: 'hit', n: 9, through: true }] },
      both: { name: 'THEY BOTH ARE', acts: [{ k: 'power', n: 1 }, { k: 'block', n: 12 }, { k: 'smudge', n: 1 }] },
    },
    next: (t) => (['one', 'two', 'both'] as const)[t % 3],
  },
  tessellate: {
    name: 'TESSELLATE', hp: [165, 165], art: 'tessellate', colour: '#ffe040', big: true,
    moves: {
      more: { name: 'REPEATS', acts: [{ k: 'call', id: 'tile' }, { k: 'block', n: 10 }] },
      spin: { name: 'SPINS', acts: [{ k: 'hit', n: 5, times: 4 }] },
      fit: { name: 'FITS TOGETHER', acts: [{ k: 'rally', n: 1 }, { k: 'hit', n: 12 }] },
    },
    next: (t) => (['more', 'spin', 'fit'] as const)[t % 3],
  },
  mesh: {
    name: 'MESH', hp: [165, 165], art: 'mesh', colour: '#7affc0', big: true,
    moves: {
      wire: { name: 'WIRE', acts: [{ k: 'hit', n: 8, times: 2 }] },
      weave: { name: 'WEAVES ITSELF', acts: [{ k: 'mend', n: 12 }, { k: 'block', n: 10 }, { k: 'power', n: 1 }] },
      tangle: { name: 'TRIES TO REMEMBER', acts: [{ k: 'pin', n: 2 }, { k: 'junk', n: 1 }, { k: 'hit', n: 13 }] },
    },
    next: (t) => (['wire', 'tangle', 'weave'] as const)[t % 3],
  },
  skybox: {
    name: 'SKYBOX', hp: [170, 170], art: 'skybox', colour: '#6ac0ff', big: true, guard: 'front',
    moves: {
      day: { name: 'DAY', acts: [{ k: 'face', to: 'front' }, { k: 'hit', n: 8, times: 2 }] },
      night: { name: 'NIGHT', acts: [{ k: 'face', to: 'back' }, { k: 'smudge', n: 1 }, { k: 'power', n: 1 }, { k: 'block', n: 12 }] },
      fall: { name: 'THE SKY FALLS IN', acts: [{ k: 'hit', n: 20 }, { k: 'stuck', n: 1 }] },
    },
    next: (t) => (['day', 'night', 'fall'] as const)[t % 3],
  },
  vantage: {
    name: 'VANTAGE', hp: [160, 160], art: 'vantage', colour: '#ffb060', big: true,
    moves: {
      here: { name: 'FROM HERE', acts: [{ k: 'mist', n: 2 }, { k: 'hit', n: 11 }] },
      there: { name: 'FROM THERE', acts: [{ k: 'hit', n: 19 }] },
      line: { name: 'IT ALL LINES UP', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 12 }, { k: 'open', n: 1 }] },
    },
    next: (t) => (['here', 'line', 'there'] as const)[t % 3],
  },
  tile: {
    name: 'ANOTHER ONE', hp: [20, 23], art: 'tessellate', colour: '#ffe040',
    moves: { nip: { name: 'NIP', acts: [{ k: 'hit', n: 6 }] }, fit: { name: 'SLOTS IN', acts: [{ k: 'block', n: 6 }, { k: 'hit', n: 3 }] } },
    next: (t) => (t % 2 ? 'fit' : 'nip'),
  },
  // It was a camera, all along. What you leave unseen in your hand, it deletes
  cull: {
    name: 'CULL', hp: [420, 420], art: 'cull', colour: '#ff2a6a', big: true,
    moves: {
      frame: { name: 'FRAMES YOU', acts: [{ k: 'pin', n: 2 }, { k: 'hit', n: 15 }] },
      cull: { name: 'CULLS', acts: [{ k: 'cull', n: 2 }, { k: 'hit', n: 7 }, { k: 'block', n: 14 }] },
      take: { name: 'TAKE ONE', acts: [{ k: 'hit', n: 9, times: 2 }] },
      strike: { name: 'STRIKES THE SET', acts: [{ k: 'smudge', n: 2 }, { k: 'power', n: 2 }, { k: 'block', n: 18 }] },
      track: { name: 'TRACKING SHOT', acts: [{ k: 'hit', n: 5, times: 4 }] },
      zoom: { name: 'ZOOMS IN', acts: [{ k: 'cull', n: 2 }, { k: 'hit', n: 13, through: true }] },
      reverse: { name: 'REVERSE ANGLE', acts: [{ k: 'scramble', n: 3 }, { k: 'hit', n: 14 }] },
      final: { name: 'FINAL CUT', acts: [{ k: 'power', n: 2 }, { k: 'block', n: 20 }, { k: 'junk', n: 2 }] },
      all: { name: 'CULLS EVERYTHING', acts: [{ k: 'cull', n: 5 }, { k: 'hit', n: 12 }] },
      close: { name: 'CLOSE-UP', acts: [{ k: 'hit', n: 20 }, { k: 'stuck', n: 2 }] },
      wide: { name: 'WIDE SHOT', acts: [{ k: 'hit', n: 7, times: 3 }] },
    },
    // Three takes: what it does in each goes round
    next: (t, h, _d, last) => {
      const round = (...m: string[]) => m[(m.indexOf(last ?? '') + 1) % m.length];
      if (h <= 1 / 3) return ['all', 'close', 'wide', 'final'].includes(last ?? '') ? round('all', 'close', 'wide') : 'final';
      if (h <= 2 / 3) return ['strike', 'track', 'zoom', 'reverse'].includes(last ?? '') ? round('track', 'zoom', 'reverse') : 'strike';
      return (['take', 'frame', 'cull'] as const)[t % 3];
    },
  },
  // On the desk. It draws what you do: the last thing you play's what it'll do back
  page: {
    name: 'THE LAST PAGE', hp: [560, 560], art: 'lastpage', colour: '#fff3c4', big: true,
    moves: { ...traced(1), ...traced(2), ...traced(3) },
    // (Nobody gets to hand it BLANKS for ever)
    traces: (s, h, bored) => `${s.kind === 'attack' ? ['doodle', 'pencil', 'ink', 'margins'][Math.min(3, s.cost)] : { skill: 'shade', power: 'under' }[s.kind] ?? (bored ? 'wait' : 'blank')}${bold(h)}`,
    next: (_t, h) => `wait${bold(h)}`,
  },
} satisfies Record<string, EnemyDef>;
export type EnemyId = keyof typeof DEFS;
export const ENEMIES: Record<EnemyId, EnemyDef> = DEFS;
