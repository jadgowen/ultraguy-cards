// Tools: what the lieutenants leave behind (and a few the neighbours bring). One of each at most, and each is a rule that lasts all run. What they do is in
// fight.ts (and, for the two that aren't about fighting, run.ts); this is what they're called, and who they came off. Pure.
import type { FolkId } from './kit';

export type Tier = 'common' | 'uncommon' | 'rare';
export interface ToolDef {
  name: string;
  /** Whose it was: their portrait's on it. */
  from: string;
  tier: Tier;
  text: string;
  /** Somebody who has to come home first. */
  by?: FolkId;
}
const T = {
  // --- Common ---
  lantern: { name: 'FOG LANTERN', from: 'fog', tier: 'common', text: 'Every fight starts with everyone else DAZED for 1.' },
  vantage: { name: 'VANTAGE POINT', from: 'vantage', tier: 'common', text: 'Every fight starts with everyone else OPEN for 2.' },
  rayline: { name: 'RAY LINE', from: 'ray', tier: 'common', text: 'Draw 3 more cards on the first turn of a fight.' },
  sky: { name: 'SQUARE OF SKY', from: 'skybox', tier: 'common', text: 'Heal 4 after every fight you win.' },
  heart: { name: 'GOLD HEART', from: 'mesh', tier: 'common', text: '10 more life, there and then.' },
  // --- Uncommon ---
  blade: { name: 'EDGE BLADE', from: 'edge', tier: 'uncommon', text: 'Every third attack you play deals 6 damage to everyone as well.' },
  viewport: { name: 'VIEWPORT GUN', from: 'depth', tier: 'uncommon', text: 'The fourth time you turn a card over in a turn, draw 2 cards.' },
  clip: { name: 'CLIP DASH', from: 'clip', tier: 'rare', text: 'The first hit that would hurt you in a fight goes straight through you.' },
  handles: { name: 'SCALE’S HANDLES', from: 'scale', tier: 'uncommon', text: 'Attacks that cost 2 or more deal 4 more damage, every hit.' },
  rail: { name: 'SPLINE’S RAIL', from: 'spline', tier: 'uncommon', text: 'Energy you don’t use is still there next turn.' },
  // --- Rare ---
  boots: { name: 'VERTEX BOOTS', from: 'vertex', tier: 'rare', text: 'The first card you play each turn comes back to your hand, other side up.' },
  gravity: { name: 'GRAVITY BOOTS', from: 'normal', tier: 'rare', text: 'Whenever your discards are shuffled back in, gain 1 energy.' },
  aegis: { name: 'AEGIS SHELL', from: 'face', tier: 'rare', text: 'Start a turn with 3 SHIELD, if you haven’t lost life since your last one.' },
  // --- And off the rest of them ---
  badge: { name: 'WARDEN’S BADGE', from: 'warden', tier: 'common', text: 'Start every fight with 8 SHIELD.' },
  stamp: { name: 'RUBBER STAMP', from: 'stamp', tier: 'common', text: 'BLANKS give 2 more SHIELD.' },
  bell: { name: 'RINGER’S BELL', from: 'ringer', tier: 'common', text: 'Your first attack of a fight deals 6 more damage, every hit.' },
  snips: { name: 'SNIPS’ SNIPS', from: 'snips', tier: 'uncommon', text: 'The first BLANK you play each turn also draws 2 cards.' },
  bobbin: { name: 'BOBBIN’S THREAD', from: 'bobbin', tier: 'uncommon', text: 'End a turn with one card or none in your hand, and draw 3 more next turn.' },
  windup: { name: 'WINDUP’S KEY', from: 'windup', tier: 'uncommon', text: '1 more energy every third turn.' },
  tile: { name: 'A SPARE TILE', from: 'tessellate', tier: 'uncommon', text: 'Every third skill you play deals 10 damage to somebody.' },
  dish: { name: 'LISTENING DISH', from: 'moon', tier: 'uncommon', text: 'Nobody else can turn over, rub out or leave PINNED what’s in your hand. Start with 5 SHIELD.' },
  both: { name: 'BOTH AT ONCE', from: 'zfight', tier: 'rare', text: 'Backs deal 5 more damage, every hit.' },
  // --- And some more ---
  thump: { name: 'A GOOD THUMP', from: 'thumper', tier: 'common', text: 'Start every fight with 1 POWER.' },
  puff: { name: 'A DEEP BREATH', from: 'puffer', tier: 'common', text: 'The first time you lose life in a fight, gain 10 SHIELD.' },
  half: { name: 'THE OTHER HALF', from: 'splitter', tier: 'uncommon', text: 'Whenever somebody goes down, gain 1 energy and draw a card.' },
  arrow: { name: 'CURSOR’S ARROW', from: 'cursor', tier: 'uncommon', text: 'The fifth card you play in a turn also deals 10 damage to everyone.' },
  index: { name: 'AN INDEX CARD', from: 'index', tier: 'uncommon', text: 'The first card left in your hand is KEPT, every turn.' },
  eye: { name: 'A SPARE EYE', from: 'eye', tier: 'rare', text: 'Draw 1 more card, every turn.' },
  // --- And what the neighbours bring with them ---
  key: { name: 'HAULER’S KEY', from: 'hauler', tier: 'common', text: 'Fights pay 12 more bolts.', by: 'miles' },
  song: { name: 'WHALE SONG', from: 'whale', tier: 'uncommon', text: 'Start with 2 POWER against anybody big.', by: 'coral' },
  battery: { name: 'PIP’S BATTERY', from: 'pip', tier: 'uncommon', text: '1 more energy on the first turn of a fight.', by: 'plum' },
} satisfies Record<string, ToolDef>;
export type ToolId = keyof typeof T;
export const TOOLS: Record<ToolId, ToolDef> = T;
export const TOOL_IDS = Object.keys(T) as ToolId[];
