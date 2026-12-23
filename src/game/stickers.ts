// Stickers: for once, and for when you need one. You find them after fights, carry three at most, and peeling one off
// costs nothing but the sticker. What one does is a list of effects, like a card's (fight.ts does them). Pure data.
import type { Fx, Side } from './cards';

export const POCKETS = 3;
const T = {
  star: { name: 'GOLD STAR', art: 'spark', fx: [{ k: 'energy', n: 2 }] },
  bandage: { name: 'BANDAGE', art: 'heart', fx: [{ k: 'heal', n: 10 }] },
  foil: { name: 'FOIL SHIELD', art: 'guard', fx: [{ k: 'block', n: 12 }] },
  cross: { name: 'BIG RED X', art: 'cross', fx: [{ k: 'dmg', n: 16 }] },
  bolt: { name: 'LIGHTNING BOLT', art: 'zap', fx: [{ k: 'dmg', n: 8, all: true }] },
  target: { name: 'BULLSEYE', art: 'bullseye', fx: [{ k: 'dmg', n: 6 }, { k: 'open', n: 3 }] },
  smiley: { name: 'SMILEY', art: 'smiley', fx: [{ k: 'dazed', n: 1, all: true }] },
  flames: { name: 'FLAMES', art: 'overdrive', fx: [{ k: 'power', n: 3 }] },
  wayup: { name: 'THIS WAY UP', art: 'wayup', fx: [{ k: 'flipHand' }, { k: 'draw', n: 2 }, { k: 'energy', n: 1 }] },
  sheet: { name: 'A FRESH SHEET', art: 'page', fx: [{ k: 'draw', n: 3 }, { k: 'energy', n: 1 }] },
} satisfies Record<string, { name: string; art: string; fx: Fx[] }>;
export type StickerId = keyof typeof T;
export const STICKERS: Record<StickerId, Side> = Object.fromEntries(Object.entries(T).map(([id, s]) => [id, { ...s, cost: 0, kind: 'skill' }])) as unknown as Record<StickerId, Side>;
export const STICKER_IDS = Object.keys(T) as StickerId[];
