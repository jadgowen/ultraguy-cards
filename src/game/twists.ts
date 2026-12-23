// Odd rules, for the run of the day. What they do is in run.ts (setting out, DOT'S) and fight.ts. Pure data.
const T = {
  soft: { name: 'BLANK CHEQUES', text: 'BLANKS give 3 more SHIELD.' },
  tools: { name: 'BOTH HANDS FULL', text: 'Set out with three tools.' },
  mist: { name: 'LOW CLOUD', text: 'Everybody else starts with MIST 1.' },
  strong: { name: 'BIG DAY OUT', text: 'You’ve 4 energy a turn. Everybody else has a third more life.' },
  backs: { name: 'ALREADY DRAWN', text: 'Every card you set out with has a back.' },
  mixed: { name: 'SOMEBODY ELSE’S DECK', text: 'Set out with a dozen cards nobody chose.' },
  rich: { name: 'NO ORANGES', text: 'Set out with 150 bolts. DOT’S oranges heal half what they did.' },
  glass: { name: 'THIN PAPER', text: 'Everybody else has a quarter less life, and 2 POWER.' },
} as const;
export type TwistId = keyof typeof T;
export const TWISTS: Record<TwistId, { name: string; text: string }> = T;
export const TWIST_IDS = Object.keys(T) as TwistId[];
