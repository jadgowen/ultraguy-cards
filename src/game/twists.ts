// Odd rules, for the run of the day, or for whenever you like. What they do is in run.ts (setting out, DOT'S) and fight.ts. Pure data.
const T = {
  soft: { name: 'BLANK CHEQUES', text: 'BLANKS give 3 more SHIELD.' },
  tools: { name: 'BOTH HANDS FULL', text: 'Set out with three tools.' },
  mist: { name: 'LOW CLOUD', text: 'Everybody else starts with MIST 1.' },
  strong: { name: 'BIG DAY OUT', text: 'You’ve 4 energy a turn. Everybody else has a third more life.' },
  backs: { name: 'ALREADY DRAWN', text: 'Every card you set out with has a back.' },
  mixed: { name: 'SOMEBODY ELSE’S DECK', text: 'Set out with a dozen cards nobody chose.' },
  rich: { name: 'NO ORANGES', text: 'Set out with 150 bolts. DOT’S oranges heal half what they did.' },
  glass: { name: 'THIN PAPER', text: 'Everybody else has a quarter less life, and 2 POWER.' },
  slow: { name: 'SLOW NEWS', text: 'You’ve 2 energy a turn. Everybody else has a third less life.' },
  hands: { name: 'ALL THUMBS', text: 'Draw 2 more cards a turn. Set out with a third less life.' },
  echo: { name: 'SAY IT TWICE', text: 'The first card you play each turn happens twice. Everybody else has half as much life again.' },
  tall: { name: 'TALL STORIES', text: 'Anybody big has half as much life again. Set out with 2 more tools.' },
  flicker: { name: 'BAD RECEPTION', text: 'Set out with three GLITCHES, and three rare cards.' },
  stuck: { name: 'STICKER BOOK', text: 'Set out with three stickers. Every fight leaves another.' },
  seen: { name: 'SEE-THROUGH', text: 'Every card you set out with is the same on the back as it is on the front.' },
} as const;
export type TwistId = keyof typeof T;
export const TWISTS: Record<TwistId, { name: string; text: string }> = T;
export const TWIST_IDS = Object.keys(T) as TwistId[];
