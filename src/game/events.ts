// Things that happen on the way. Each says what every choice costs and gets you before you make it (what it can't say
// is which card, or which tool). Pure: a choice changes the run, and says what came of it.
import { BACK_IDS, BACKS, CARDS, CARD_IDS, type BackId, type Card, type Rarity, backFrom, backOf, backRarity } from './cards';
import { below, pick, roll } from './rng';
import { type Run, canDraw, gainTool, makeCard, offerTools } from './run';
import { TOOLS } from './tools';

export interface Choice {
  label: string;
  /** What it costs, and what you get. */
  note: string;
  can?(r: Run): boolean;
  /** You've to choose a card for it: these ones will do. */
  card?(c: Card, r: Run): boolean;
  go(r: Run, c: Card): string;
}
export interface Happening { name: string; art: string; text: string; choices: readonly Choice[] }

const lose = (r: Run, n: number) => { r.hp = Math.max(1, r.hp - n); };
const heal = (r: Run, n: number) => { const by = Math.min(n, r.maxHp - r.hp); r.hp += by; return by; };
const hardy = (n: number) => (r: Run) => r.hp > n;
const named = (c: Card) => CARDS[c.id].front.name;
const home = (r: Run, who?: string) => !who || (r.kit.folk as string[]).includes(who);
const aCard = (r: Run, rarity: Rarity, not?: string) => pick(r.dice, CARD_IDS.filter((c) => CARDS[c].rarity === rarity && c !== not && home(r, CARDS[c].from)));
const aBack = (r: Run, rarity: Rarity) => pick(r.dice, BACK_IDS.filter((b) => b !== 'trace' && backRarity(b) === rarity && home(r, backFrom(b)))) as Exclude<BackId, 'trace'>;
const add = (r: Run, id: Card['id'], back: BackId | null = null) => { r.deck.push({ ...makeCard(r, r.uid++, id), back }); return CARDS[id].front.name; };
const remove = (r: Run, c: Card) => { r.deck = r.deck.filter((x) => x !== c); };
const draw = (r: Run, c: Card, b: BackId) => { c.back = b; r.tally.backs++; };
const aTool = (r: Run) => { const [t] = offerTools(r, 1); if (!t) { r.bolts += 60; return '60 bolts'; } gainTool(r, t); return TOOLS[t].name; };
const spare = (r: Run) => r.deck.length > 5;
const real = (c: Card) => CARDS[c.id].rarity !== 'junk';

const E = {
  street: {
    name: 'THE PAINTED STREET', art: 'percy', text: 'The way on’s a wall, with a street painted on it. It’s a good street. Round the back there’s nothing holding it up but a couple of sticks.',
    choices: [
      { label: 'SHOOT THE STICKS', note: 'Lose 8 life. There’s a tool behind it.', can: hardy(8), go: (r) => { lose(r, 8); return `Down it comes, mostly on you. Behind it: ${aTool(r)}.`; } },
      { label: 'GO ROUND', note: 'Find 25 bolts.', go: (r) => { r.bolts += 25; return 'Somebody’s left a tin of bolts by the paint.'; } },
    ],
  },
  note: {
    name: 'A NOTE', art: 'index', text: 'Pinned to the back of a house, in pencil: “COME BACK AND DO THIS BIT.” Nobody did.',
    choices: [
      { label: 'DO THAT BIT', note: 'An uncommon back, on a BLANK of yours.', card: (c) => c.back === null && canDraw(c, 'jab'), go: (r, c) => { const b = aBack(r, 'uncommon'); draw(r, c, b); return `${named(c)} has ${BACKS[b].side.name} on the back of it now.`; } },
      { label: 'KEEP THE NOTE', note: 'Look again at what’s on offer, twice more.', go: (r) => { r.looks += 2; return 'It might come in useful. Notes do.'; } },
    ],
  },
  vending: {
    name: 'THE VENDING MACHINE', art: 'hatch', text: 'FIZZ, it says. It’s still plugged into something. You’d rather not know what.',
    choices: [
      { label: 'BUY ONE', note: '20 bolts. Heal 20.', can: (r) => r.bolts >= 20, go: (r) => { r.bolts -= 20; return `Heals ${heal(r, 20)}. Tastes of orange, in that it’s orange.`; } },
      { label: 'KICK IT', note: 'Half the time, 40 bolts. Half the time, lose 6 life.', can: hardy(6), go: (r) => { if (roll(r.dice) < 0.5) { r.bolts += 40; return 'It coughs up 40 bolts, and an apology.'; } lose(r, 6); return 'It kicks back.'; } },
      { label: 'LEAVE IT', note: 'Nothing happens.', go: () => 'It hums at you as you go.' },
    ],
  },
  double: {
    name: 'DOUBLE EXPOSURE', art: 'zfight', text: 'Two of the same thing, in the same place, both sure that they’re the one in front.',
    choices: [
      { label: 'PUT A CARD IN', note: 'Get two of it out, back and all.', card: real, go: (r, c) => { r.deck.push({ ...c, uid: r.uid++ }); return `Two of ${named(c)}. They don’t get on.`; } },
      { label: 'PUT YOURSELF IN', note: '6 more life, for good.', go: (r) => { r.maxHp += 6; r.hp += 6; return 'There’s a bit more of you than there was.'; } },
    ],
  },
  tracing: {
    name: 'TRACING PAPER', art: 'crane', text: 'A whole roll of it, blowing down the road. You can see the front of everything through it.',
    choices: [
      { label: 'TRACE ONE', note: 'A card’s back is the same as its front.', card: (c) => canDraw(c, 'trace') && real(c), go: (r, c) => { draw(r, c, 'trace'); return `${named(c)}, whichever way up it is.`; } },
      { label: 'FOLD A CRANE', note: 'Heal 12.', go: (r) => { heal(r, 12); return 'It flies off. You feel better about things.'; } },
    ],
  },
  stamp: {
    name: 'REJECTED', art: 'stamp', text: 'A rubber stamp the size of a van. It doesn’t mind what it stamps. It only minds that it does.',
    choices: [
      { label: 'HAND ONE OVER', note: 'A card’s gone from your deck.', can: spare, card: () => true, go: (r, c) => { remove(r, c); return `${named(c)}: REJECTED.`; } },
      { label: 'HAND YOURSELF OVER', note: 'Lose 7 life. Get an uncommon card, with a back on it.', can: hardy(7), go: (r) => { lose(r, 7); const c = aCard(r, 'uncommon'), b = aBack(r, 'uncommon'); r.tally.backs++; add(r, c, CARDS[c].front.erase ? null : b); return `It says APPROVED, backwards, on your forehead. And it’s dropped ${CARDS[c].front.name}.`; } },
      { label: 'WALK ROUND IT', note: 'Nothing happens.', go: () => 'It stamps the road where you were.' },
    ],
  },
  pip: {
    name: 'PIP’S FOUND SOMETHING', art: 'pip', text: '“BWEE!” It wants you to look. It always wants you to look. It’s usually right.',
    choices: [
      { label: 'LOOK', note: 'An uncommon card.', go: (r) => `${add(r, aCard(r, 'uncommon'))}. “BWEE.”` },
      { label: 'LOOK PROPERLY', note: 'A rare card. It’s further than it looks: lose 9 life.', can: hardy(9), go: (r) => { lose(r, 9); return `${add(r, aCard(r, 'rare'))}. “BWEE!!”`; } },
    ],
  },
  radio: {
    name: 'A VOICE ON THE RADIO', art: 'moon', text: '“I SEE THE FRONTS OF YOUR CARDS. I SEE THE BACKS. SAY SOMETHING.” Every light on the set’s red.',
    choices: [
      { label: 'SAY SOMETHING', note: '60 bolts. And there’s a GLITCH in your deck.', go: (r) => { r.bolts += 60; add(r, 'glitch'); return '“SELECTED.” The set falls open, and it’s full of bolts. Something of yours is flickering.'; } },
      { label: 'TURN IT OFF', note: 'Heal 8.', go: (r) => { heal(r, 8); return 'Lovely and quiet.'; } },
    ],
  },
  mayor: {
    name: 'A RIBBON TO CUT', art: 'mayor', text: '“By the power vested in my hat, I declare this... what is it? Splendid. I declare it open. Have you anything you’d like to exchange?”',
    choices: [
      { label: 'EXCHANGE ONE', note: 'A card, for one that’s a step rarer. (It keeps its back)', card: (c) => ['starter', 'common', 'uncommon'].includes(CARDS[c.id].rarity), go: (r, c) => { const was = named(c), to = aCard(r, ({ starter: 'common', common: 'uncommon', uncommon: 'rare' } as Record<string, Rarity>)[CARDS[c.id].rarity]); c.id = to; delete c.fine; if (r.kit.fine.includes(to)) c.fine = true; if (CARDS[to].front.erase) c.back = null; return `${was} for ${named(c)}. “Splendid!”`; } },
      { label: 'APPLAUD', note: '20 bolts.', go: (r) => { r.bolts += 20; return 'There’s a collection for the applause.'; } },
    ],
  },
  hole: {
    name: 'A HOLE', art: 'burrower', text: 'It goes down a long way. There’s a light on at the bottom, which is either very good or very bad.',
    choices: [
      { label: 'JUMP', note: 'Lose 12 life. A rare back, on a card of yours.', can: hardy(12), card: (c) => canDraw(c, 'jab'), go: (r, c) => { lose(r, 12); const b = aBack(r, 'rare'); draw(r, c, b); return `${BACKS[b].side.name}, on the back of ${named(c)}. It was a lamp. Somebody had been drawing by it.`; } },
      { label: 'CLIMB ROUND', note: 'Nothing happens.', go: () => 'The light goes out. You’re almost sure it winked.' },
    ],
  },
  sky: {
    name: 'THE BACK OF THE SKY', art: 'skybox', text: 'Up close it’s canvas. Somebody’s left a brush, a bucket of blue, and the last corner.',
    choices: [
      { label: 'FINISH THE CORNER', note: 'Your BLANKS give 1 more SHIELD, for the rest of the run.', go: (r) => { for (const c of r.deck) c.pad = (c.pad ?? 0) + 1; return 'It’s only sky. But it’s all there now.'; } },
      { label: 'TAKE THE BUCKET', note: '6 more life, for good.', go: (r) => { r.maxHp += 6; r.hp += 6; return 'You never know when you’ll need some sky.'; } },
    ],
  },
  mirror: {
    name: 'A MIRROR', art: 'face', text: 'It shows you what you look like from the front. Everything looks a bit better in it.',
    choices: [
      { label: 'HOLD ONE UP', note: 'A card’s front gets a little better.', card: (c) => !c.fine && real(c), go: (_r, c) => { c.fine = true; return `${named(c)}. It’s caught the light.`; } },
      { label: 'LOOK BEHIND IT', note: '30 bolts.', go: (r) => { r.bolts += 30; return 'It’s held up with bolts. It was.'; } },
    ],
  },
  whale: {
    name: 'SOMETHING ENORMOUS', art: 'whale', text: 'It goes by overhead, slowly, singing. It isn’t one of CULL’s. It isn’t one of anybody’s.',
    choices: [
      { label: 'LISTEN', note: 'Heal a third of your life.', go: (r) => `Heals ${heal(r, Math.round(r.maxHp / 3))}. You couldn’t say how long you stood there.` },
      { label: 'SING BACK', note: '8 more life, for good.', go: (r) => { r.maxHp += 8; r.hp += 8; return 'You’re not very good at it. It doesn’t seem to mind.'; } },
    ],
  },
  tangle: {
    name: 'A TANGLE', art: 'bobbin', text: 'Miles of blue line, in a ball, and something inside it, rattling.',
    choices: [
      { label: 'UNTANGLE IT', note: 'Lose 5 life. 45 bolts.', can: hardy(5), go: (r) => { lose(r, 5); r.bolts += 45; return 'It takes ages. It’s all bolts in the middle.'; } },
      { label: 'CUT IT', note: 'Rub out the back of a card. Get a tool.', card: (c) => c.back !== null, go: (r, c) => { const was = backOf(c).name; c.back = null; return `There goes ${was}. But there’s ${aTool(r)} in there.`; } },
      { label: 'LEAVE IT', note: 'Nothing happens.', go: () => 'It rattles.' },
    ],
  },
  other: {
    name: 'ANOTHER ULTRAGUY', art: 'ultraguy', text: 'He’s only a sketch. No back to him at all. He’s holding out what he’s got.',
    choices: [
      { label: 'TAKE HIS CARDS', note: 'Two common cards, with backs on them.', go: (r) => { const got = [0, 1].map(() => { const c = aCard(r, 'common'); r.tally.backs++; return add(r, c, aBack(r, 'common')); }); return `${got.join(' and ')}. He gives you a thumbs-up. It’s only got the one side.`; } },
      { label: 'GIVE HIM ONE', note: 'A card’s gone from your deck. Heal 10.', can: spare, card: () => true, go: (r, c) => { remove(r, c); heal(r, 10); return `He holds ${named(c)} up to the light. He’s never seen the back of one.`; } },
    ],
  },
  windup: {
    name: 'WINDUP', art: 'windup', text: 'He’s run down, in the middle of the road, in the middle of a step. There’s a key in his back.',
    choices: [
      { label: 'WIND HIM UP', note: 'He walks ahead of you: 15 bolts, and heal 8.', go: (r) => { r.bolts += 15; heal(r, 8); return 'Off he goes. He picks things up for you as he does.'; } },
      { label: 'TAKE THE KEY', note: 'A tool. And a GLITCH in your deck.', go: (r) => { const t = aTool(r); add(r, 'glitch'); return `${t}. You don’t feel good about it.`; } },
    ],
  },
} satisfies Record<string, Happening>;
export type EventId = keyof typeof E;
export const EVENTS: Record<EventId, Happening> = E;
export const EVENT_IDS = Object.keys(E) as EventId[];

/** One that hasn't happened this run. */
export function happen(r: Run): EventId {
  const left = EVENT_IDS.filter((e) => !r.seen.includes(e)), id = (left.length ? left : EVENT_IDS)[below(r.dice, (left.length || EVENT_IDS.length))];
  if (!r.seen.includes(id)) r.seen.push(id);
  return id;
}
export const cardsFor = (r: Run, c: Choice): Card[] => (c.card ? r.deck.filter((x) => c.card!(x, r)) : []);
export const canChoose = (r: Run, c: Choice): boolean => (c.can?.(r) ?? true) && (!c.card || cardsFor(r, c).length > 0);
/** Does it, and that's that. */
export function decide(r: Run, i: number, uid?: number): boolean {
  const s = r.stage;
  if (s.k !== 'event' || s.said) return false;
  const c = EVENTS[s.id].choices[i], on = r.deck.find((x) => x.uid === uid);
  if (!c || !canChoose(r, c) || (c.card && (!on || !c.card(on, r)))) return false;
  s.said = c.go(r, on!);
  return true;
}
