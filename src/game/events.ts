// Things that happen on the way. Each says what every choice costs and gets you before you make it (what it can't say
// is which card, or which tool). Pure: a choice changes the run, and says what came of it.
import { BACKS, CARDS, type BackId, type Card, type Rarity, backOf, backRarity, suits } from './cards';
import { MATCHES, MATCH_IDS } from './matches';
import { below, pick, roll } from './rng';
import { POCKETS, STICKERS } from './stickers';
import { type Run, aSticker, backPool, canDraw, cardPool, gainSticker, gainTool, makeCard, offerTools } from './run';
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
const aCard = (r: Run, rarity: Rarity, not?: string) => pick(r.dice, cardPool(r).filter((c) => CARDS[c].rarity === rarity && c !== not));
/** One that'd do something on that card. */
const aBack = (r: Run, rarity: Rarity, on: Card['id']) => pick(r.dice, backPool(r).filter((b) => b !== 'trace' && backRarity(b) === rarity && suits(on, b))) as Exclude<BackId, 'trace'>;
const add = (r: Run, id: Card['id'], back: BackId | null = null) => { r.deck.push({ ...makeCard(r, r.uid++, id), back }); return CARDS[id].front.name; };
const remove = (r: Run, c: Card) => { r.deck = r.deck.filter((x) => x !== c); };
const draw = (r: Run, c: Card, b: BackId) => { c.back = b; r.tally.backs++; };
const aTool = (r: Run) => { const [t] = offerTools(r, 1); if (!t) { r.bolts += 60; return '60 bolts'; } gainTool(r, t); return TOOLS[t].name; };
/** The ones that do something for the front. */
const helpful = (r: Run, on: Card) => backPool(r).filter((b): b is Exclude<BackId, 'trace'> => b !== 'trace' && !!BACKS[b].side.lends && BACKS[b].rarity !== 'rare' && canDraw(on, b));
/** The ones it'd be a match with. */
const fits = (r: Run, on: Card) => MATCH_IDS.filter((m) => MATCHES[m].on === on.id && backPool(r).includes(MATCHES[m].back) && canDraw(on, MATCHES[m].back));
const blanks = (r: Run) => r.deck.filter((c) => c.back === null && real(c));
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
      { label: 'DO THAT BIT', note: 'An uncommon back, on a BLANK of yours.', card: (c) => c.back === null && canDraw(c, 'jab'), go: (r, c) => { const b = aBack(r, 'uncommon', c.id); draw(r, c, b); return `${named(c)} has ${BACKS[b].side.name} on the back of it now.`; } },
      { label: 'KEEP THE NOTE', note: 'Look again at what’s on offer, twice more.', go: (r) => { r.looks += 2; return 'It might come in useful. Notes do.'; } },
    ],
  },
  album: {
    name: 'SOMEBODY’S ALBUM', art: 'collector', text: 'A sticker album, face down in the road. Whoever it was only ever did the first page. The rest are still on their backing.',
    choices: [
      { label: 'FILL YOUR POCKETS', note: 'Stickers, till you’ve got three.', can: (r) => r.stickers.length < POCKETS, go: (r) => { const got: string[] = []; while (r.stickers.length < POCKETS) { const s = aSticker(r); gainSticker(r, s); got.push(STICKERS[s].name); } return `${got.join(', ')}. Finders keepers.`; } },
      { label: 'FINISH A PAGE', note: 'Use up a sticker of yours. 8 more life, for good.', can: (r) => r.stickers.length > 0, go: (r) => { const s = r.stickers.pop()!; r.maxHp += 8; r.hp += 8; return `${STICKERS[s].name} goes in the gap. It looks right.`; } },
      { label: 'PUT IT ON A WALL', note: 'Find 20 bolts.', go: (r) => { r.bolts += 20; return 'Where they’ll see it, if they come back. There were bolts under it.'; } },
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
      { label: 'HAND YOURSELF OVER', note: 'Lose 7 life. Get an uncommon card, with a back on it.', can: hardy(7), go: (r) => { lose(r, 7); const c = aCard(r, 'uncommon'), b = aBack(r, 'uncommon', c); r.tally.backs++; add(r, c, CARDS[c].front.erase ? null : b); return `It says APPROVED, backwards, on your forehead. And it’s dropped ${CARDS[c].front.name}.`; } },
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
      { label: 'JUMP', note: 'Lose 12 life. A rare back, on a card of yours.', can: hardy(12), card: (c) => canDraw(c, 'jab'), go: (r, c) => { lose(r, 12); const b = aBack(r, 'rare', c.id); draw(r, c, b); return `${BACKS[b].side.name}, on the back of ${named(c)}. It was a lamp. Somebody had been drawing by it.`; } },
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
      { label: 'TAKE HIS CARDS', note: 'Two common cards, with backs on them.', go: (r) => { const got = [0, 1].map(() => { const c = aCard(r, 'common'); r.tally.backs++; return add(r, c, aBack(r, 'common', c)); }); return `${got.join(' and ')}. He gives you a thumbs-up. It’s only got the one side.`; } },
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
  bridge: {
    name: 'A PAPER BRIDGE', art: 'crane', text: 'Folded, by somebody who was good at it. It goes all the way over. It moves when you breathe.',
    choices: [
      { label: 'GO OVER', note: 'Lose 6 life. An uncommon back, on a card of yours.', can: hardy(6), card: (c) => canDraw(c, 'jab'), go: (r, c) => { lose(r, 6); const b = aBack(r, 'uncommon', c.id); draw(r, c, b); return `It holds, until it doesn’t. You land with ${BACKS[b].side.name}, on the back of ${named(c)}.`; } },
      { label: 'UNFOLD IT', note: '30 bolts.', go: (r) => { r.bolts += 30; return 'It’s somebody’s homework. It was pinned at both ends.'; } },
    ],
  },
  queue: {
    name: 'A QUEUE', art: 'warden', text: 'Nobody in it knows what it’s for. They’re all sure it’ll be worth it.',
    choices: [
      { label: 'JOIN IT', note: 'Heal 16.', go: (r) => `Heals ${heal(r, 16)}. It wasn’t for anything. It was a nice sit down.` },
      { label: 'PUSH IN', note: 'Lose 6 life. An uncommon card.', can: hardy(6), go: (r) => { lose(r, 6); return `They let you know what they think. At the front, there’s ${add(r, aCard(r, 'uncommon'))}.`; } },
    ],
  },
  copier: {
    name: 'THE COPIER', art: 'mesh', text: 'It’s warm. It says it’s got paper. It’s never had paper.',
    choices: [
      { label: 'COPY ONE', note: 'Two more of a card, with nothing on their backs.', card: real, go: (r, c) => { add(r, c.id); add(r, c.id); return `${named(c)}, ${named(c)}, ${named(c)}. It only does the one side.`; } },
      { label: 'CLEAR THE JAM', note: 'Lose 4 life. A card’s gone from your deck.', can: (r) => hardy(4)(r) && spare(r), card: () => true, go: (r, c) => { lose(r, 4); remove(r, c); return `It was ${named(c)}, all along. It was all through the rollers.`; } },
      { label: 'LEAVE IT', note: 'Nothing happens.', go: () => 'It says it’s got paper.' },
    ],
  },
  lost: {
    name: 'LOST PROPERTY', art: 'hauler', text: 'Shelves and shelves of it. One glove. A door. Somebody’s left a whole weather.',
    choices: [
      { label: 'HAND ONE IN', note: 'A card’s gone from your deck. 35 bolts.', can: spare, card: () => true, go: (r, c) => { remove(r, c); r.bolts += 35; return `They write ${named(c)} on a label, and give you a reward for being honest.`; } },
      { label: 'SAY IT’S YOURS', note: 'A tool. 7 less life, for good.', can: (r) => r.maxHp > 20, go: (r) => { r.maxHp -= 7; r.hp = Math.min(r.hp, r.maxHp); return `They make you sign for it, at some length. ${aTool(r)}.`; } },
      { label: 'JUST LOOKING', note: 'Nothing happens.', go: () => 'You think you see your own shadow in there. Best not to ask.' },
    ],
  },
  eraser: {
    name: 'AN ERASER', art: 'snips', text: 'Pink one end, blue the other, and tied to some scissors so that nobody walks off with it. Everybody’s been told that the blue end does ink. It doesn’t. It does something else.',
    choices: [
      { label: 'THE PINK END', note: 'Rub out the back of a card. A rare one goes there instead.', card: (c) => c.back !== null && canDraw({ ...c, back: null }, 'jab'), go: (r, c) => { const was = backOf(c).name, b = aBack(r, 'rare', c.id); draw(r, c, b); return `${was} comes off. There was ${BACKS[b].side.name} under it.`; } },
      { label: 'THE BLUE END', note: 'Lose 8 life. Every BLANK back you’ve got now gives 2 more SHIELD.', can: hardy(8), go: (r) => { lose(r, 8); for (const c of r.deck) if (c.back === null) c.pad = (c.pad ?? 0) + 2; return 'It doesn’t rub out. It rubs in.'; } },
      { label: 'PUT IT DOWN', note: 'Nothing happens.', go: () => 'It bounces, once, the wrong way.' },
    ],
  },
  bench: {
    name: 'A BENCH', art: 'dot', text: 'It’s got a little brass plate on it. IN MEMORY OF SOMEBODY WHO WASN’T FINISHED. It’s a good view, from the front.',
    choices: [
      { label: 'SIT DOWN', note: 'Heal 9. And look again at what’s on offer, once more.', go: (r) => { heal(r, 9); r.looks++; return 'You think about what you’d have done differently.'; } },
      { label: 'LOOK UNDER IT', note: 'Half the time, a rare card. Half the time, a GLITCH.', go: (r) => (roll(r.dice) < 0.5 ? `${add(r, aCard(r, 'rare'))}. Stuck there, with gum.` : `Gum. No: ${add(r, 'glitch')}.`) },
    ],
  },
  cups: {
    name: 'THREE CUPS', art: 'jack', text: 'He moves them about so fast that there might only be the one. “Round and round! Which one’s it under? Which one’s it on the BACK of?”',
    choices: [
      { label: 'PICK ONE', note: '30 bolts. One time in three, a tool. If it isn’t, a common card.', can: (r) => r.bolts >= 30, go: (r) => { r.bolts -= 30; return roll(r.dice) < 1 / 3 ? `There it is: ${aTool(r)}. He’s as surprised as you are.` : `Not that one. That one’s got ${add(r, aCard(r, 'common'))} under it.`; } },
      { label: 'WATCH HIS HANDS', note: '15 bolts.', go: (r) => { r.bolts += 15; return 'He’s got three. He pays you not to say so.'; } },
    ],
  },
  jar: {
    name: 'LIGHTS IN A JAR', art: 'lure', text: 'Every one of them’s a bit of something that got DELETED. They’re quite cheerful about it.',
    choices: [
      { label: 'LET THEM OUT', note: 'Any GLITCHES in your deck go. Heal 10.', go: (r) => { const n = r.deck.filter((c) => !real(c)).length; r.deck = r.deck.filter(real); heal(r, 10); return n ? 'Off they go, and yours goes with them.' : 'Off they go. One of them sits on your shoulder for a bit.'; } },
      { label: 'KEEP THE JAR', note: '5 more life, for good. 10 bolts.', go: (r) => { r.maxHp += 5; r.hp += 5; r.bolts += 10; return 'It’s a good jar.'; } },
    ],
  },
  swaps: {
    name: 'SWAPS', art: 'splitter', text: 'Two of them, back to back on the curb, with a tin of stickers between them. “Got. Got. Need. Got.” They’ve both stopped, and they’re both looking at your pockets.',
    choices: [
      { label: 'SWAP ONE', note: 'Use up a sticker. A back that helps its front, on a card of yours.', can: (r) => r.stickers.length > 0, card: (c, r) => helpful(r, c).length > 0, go: (r, c) => { const s = r.stickers.pop()!, b = pick(r.dice, helpful(r, c)); draw(r, c, b); return `“NEED!” Off goes ${STICKERS[s].name}. ${named(c)} has ${BACKS[b].side.name} on the back of it.`; } },
      { label: 'BUY ONE', note: '15 bolts. A sticker.', can: (r) => r.bolts >= 15 && r.stickers.length < POCKETS, go: (r) => { const s = aSticker(r); r.bolts -= 15; gainSticker(r, s); return `${STICKERS[s].name}. They’ve got four of those.`; } },
      { label: 'LEAVE THEM TO IT', note: 'Nothing happens.', go: () => '“Got. Got. Got.”' },
    ],
  },
  well: {
    name: 'A WISHING WELL', art: 'hollow', text: 'It’s only the front half of one. You can see round the side to where the bolts land.',
    choices: [
      { label: 'THROW THEM ALL IN', note: 'All your bolts. 1 more life for good for every 8, up to 15.', can: (r) => r.bolts >= 8, go: (r) => { const n = Math.min(15, Math.floor(r.bolts / 8)); r.bolts = 0; r.maxHp += n; r.hp += n; return `${n} more life. You can’t say what you wished for, but it was that.`; } },
      { label: 'GO ROUND THE SIDE', note: '35 bolts. And there’s a GLITCH in your deck.', go: (r) => { r.bolts += 35; add(r, 'glitch'); return 'They’re other people’s wishes. One of them’s come with you.'; } },
      { label: 'WALK ON', note: 'Heal 5.', go: (r) => { heal(r, 5); return 'It’s nice to have the choice.'; } },
    ],
  },
  picnic: {
    name: 'A PICNIC', art: 'reed', text: 'A cloth, a cake, two cups. Nobody about. The cake’s been iced on the top, and underneath it says THIS WAY DOWN.',
    choices: [
      { label: 'EAT THE LOT', note: 'Heal all of your life. 5 less of it, for good.', can: (r) => r.maxHp > 20 && r.hp < r.maxHp - 5, go: (r) => { r.maxHp -= 5; r.hp = r.maxHp; return 'You’ve had too much cake. You’d do it again.'; } },
      { label: 'HAVE A SLICE', note: 'Heal 12.', go: (r) => `Heals ${heal(r, 12)}. You leave the piece with the writing on.` },
      { label: 'TAKE THE CLOTH', note: 'Your BLANKS give 1 more SHIELD, for the rest of the run.', go: (r) => { for (const c of r.deck) c.pad = (c.pad ?? 0) + 1; return 'You do the trick with it. One of the cups makes it.'; } },
    ],
  },
  socks: {
    name: 'ODD SOCKS', art: 'bobbin', text: 'A washing line, all the way across. Every sock on it’s the left one. Somewhere there’s another line, and it’s having the same trouble.',
    choices: [
      { label: 'FIND ITS PAIR', note: 'Pick a card. It gets a back that goes with it: a match.', card: (c, r) => fits(r, c).length > 0, go: (r, c) => { const m = pick(r.dice, fits(r, c)), b = MATCHES[m].back; draw(r, c, b); return `${named(c)}, and ${BACKS[b].side.name}. ${MATCHES[m].name}. You can’t think how they were ever apart.`; } },
      { label: 'TAKE THE PEGS', note: 'Find 25 bolts.', go: (r) => { r.bolts += 25; return 'They’re bolts. That’s why it’s all been staying up.'; } },
      { label: 'PUT A PAIR ON', note: 'Heal 10.', go: (r) => { heal(r, 10); return 'Two left ones. They’re very warm.'; } },
    ],
  },
  recycling: {
    name: 'RECYCLING', art: 'thumper', text: 'It thumps whatever’s put in it until it’s something else. There’s a sign: BLANK ON ONE SIDE ONLY, PLEASE.',
    choices: [
      { label: 'TWO IN, ONE OUT', note: 'Two cards with BLANK backs are gone: it picks. Get a rare card.', can: (r) => blanks(r).length > 1 && r.deck.length > 6, go: (r) => { const got = [0, 1].map(() => { const c = pick(r.dice, blanks(r)); remove(r, c); return named(c); }); return `In go ${got.join(' and ')}. Out comes ${add(r, aCard(r, 'rare'))}, still warm.`; } },
      { label: 'PUT YOUR HAND IN', note: 'Lose 7 life. 45 bolts.', can: hardy(7), go: (r) => { lose(r, 7); r.bolts += 45; return 'You get your hand back. It’s much the same. It’s holding 45 bolts.'; } },
      { label: 'LEAVE IT', note: 'Nothing happens.', go: () => 'Thump, it says, at nothing.' },
    ],
  },
} satisfies Record<string, Happening>;
export type EventId = keyof typeof E;
export const EVENTS: Record<EventId, Happening> = E;
export const EVENT_IDS = Object.keys(E) as EventId[];

/** One that hasn't happened this run. */
export function happen(r: Run): EventId {
  const left = EVENT_IDS.filter((e) => !r.seen.includes(e) && e !== r.kit.hero), id = (left.length ? left : EVENT_IDS)[below(r.dice, (left.length || EVENT_IDS.length))];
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
