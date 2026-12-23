// What's printed on a card, and what a foe's about to do, written from what they really do. `**` round a number that isn't
// what's on the card any more (`up` or `down`). Pure.
import { type Fx, type Lends, type Per, type Side } from './cards';
import { MATCHES, type MatchId } from './matches';
import { ENEMIES, type EnemyId, type Move } from './enemies';
import { type Fight, type Foe, baseDamage, baseShield, cardDamage, damage, moveOf, alive } from './fight';

const times = (n?: number) => (n && n > 1 ? ` ${n} times` : '');
const cards = (n: number) => (n === 1 ? 'a card' : `${n} cards`);

/** How many of what. */
const EACH: Record<Per, string> = { backs: 'card in hand showing its back', flips: 'card turned over this turn', turrets: 'TURRET', hand: 'other card in your hand', cut: 'card DELETED this fight', energy: 'energy you’ve left' };
const each = (fx: { per?: Per; more?: number }) => (fx.per ? ` ${fx.more} more for each ${EACH[fx.per]}.` : '');
export interface Words { fight?: Fight; uid?: number; at?: number; /** It's the back that's being read. */ rear?: boolean }
function number(fx: Extract<Fx, { k: 'dmg' }>, w: Words, cost: number): string {
  if (!w.fight) return String(fx.n);
  const now = cardDamage(baseDamage(w.fight, fx, cost, w.uid, w.rear), w.fight.you, w.at === undefined ? undefined : w.fight.foes[w.at], !!w.rear);
  return now === fx.n ? String(now) : `{${now > fx.n ? '+' : '-'}${now}}`;
}
function line(fx: Fx, w: Words, cost: number): string {
  switch (fx.k) {
    case 'dmg': return `Deal ${number(fx, w, cost)} damage${times(fx.times)}${fx.all ? ' to everyone' : ''}.${each(fx)}`;
    case 'block': {
      const n = w.fight ? baseShield(w.fight, fx, w.uid, cost) : fx.n;
      return `Gain ${n === fx.n ? n : `{+${n}}`} SHIELD.${each(fx)}`;
    }
    case 'draw': return `Draw ${cards(fx.n)}.`;
    case 'energy': return `Gain ${fx.n} energy.`;
    case 'heal': return `Heal ${fx.n}.`;
    case 'open': return fx.all ? `Everyone's OPEN for ${fx.n}.` : `Leaves it OPEN for ${fx.n}.`;
    case 'dazed': return fx.all ? `Everyone's DAZED for ${fx.n}.` : `Leaves it DAZED for ${fx.n}.`;
    case 'power': return `Gain ${fx.n} POWER.`;
    case 'build': return `Put up ${fx.n === 1 ? 'a TURRET' : `${fx.n} TURRETS`}.`;
    case 'fire': return 'Every TURRET shoots now.';
    case 'spark': return `Gain ${fx.n} SPARK.`;
    case 'perk': return { turret: '', scrap: `Whenever a card’s DELETED, gain ${fx.n} SHIELD.`, lens: `Whenever a card’s DELETED, deal ${fx.n} damage to everyone.`, encore: 'The first card you play each turn happens twice.', form: `Every turn starts with ${fx.n} more POWER.`, oil: `TURRETS do ${fx.n} more damage.`, line: `Every turn starts with ${fx.n === 1 ? 'another TURRET' : `${fx.n} more TURRETS`}.`, plate: `Every turn starts with ${fx.n} SHIELD for each TURRET.`, dynamo: `Every turn starts with ${fx.n} SPARK.`, cling: `Whenever you turn a card over, gain ${fx.n} SPARK.`, hum: 'Attacks only use up half your SPARK.',
      aegis: `Every turn starts with ${fx.n} SHIELD.`, spring: `Whenever you turn a card over, gain ${fx.n} SHIELD.`, sketch: `BLANKS also deal ${fx.n} damage to somebody.`, rope: `Draw ${fx.n === 1 ? 'a card' : `${fx.n} cards`} more every turn.` }[fx.what];
    case 'spend': return 'Uses it all up.';
    case 'cutHand': return 'DELETE the rest of your hand.';
    case 'cut': return `DELETE ${fx.n === 1 ? 'a card' : `${fx.n} cards`} in your hand.`;
    case 'flipHand': return 'Turn your whole hand over.';
    case 'flip': return `Turn over ${fx.n === 1 ? 'a card' : `${fx.n} cards`} in your hand.`;
  }
}
export function describe(s: Side, w: Words = {}): string {
  const out = s.fx.map((fx) => line(fx, w, s.cost));
  const sketch = w.fight?.perks.sketch;
  if (s.kind === 'blank' && sketch) out.push(`Deal {+${sketch}} damage to somebody.`);
  if (s.turned) out.push(...s.turned.map((fx) => line(fx, {}, 0)).map((t) => `Whenever it’s turned over, ${t[0].toLowerCase()}${t.slice(1)}`));
  if (s.gone) { const t = s.gone.map((fx) => line(fx, {}, 0)).join(' '); out.push(`When it’s DELETED: ${t[0].toLowerCase()}${t.slice(1)}`); }
  if (s.lends) {
    const l = s.lends;
    if (l.dmg) out.push(`Its FRONT deals ${l.dmg} more damage, every hit.`);
    if (l.block) out.push(`Its FRONT gives ${l.block} SHIELD as well.`);
    if (l.draw) out.push(`Its FRONT draws ${cards(l.draw)} as well.`);
    if (l.cost) out.push(`Its FRONT costs ${l.cost} less.`);
    if (l.keep) out.push('Its FRONT is KEPT.');
    const small = (fx: readonly Fx[]) => fx.map((x) => line(x, {}, 0)).map((t) => `${t[0].toLowerCase()}${t.slice(1)}`).join(' ');
    if (l.also) out.push(`Its FRONT as well: ${small(l.also)}`);
    if (l.gone) out.push(`If its FRONT’s DELETED: ${small(l.gone)}`);
  }
  if (s.keep) out.push('KEPT.');
  if (s.erase) out.push('ERASED once played.');
  return out.join(' ');
}

/** What being half of a match does for a side. */
function gets(l: Lends): string {
  const out = [...(l.dmg ? [`${l.dmg} more damage, every hit`] : []), ...(l.block ? [`${l.block} SHIELD as well`] : []), ...(l.draw ? [`draws ${cards(l.draw)} as well`] : []), ...(l.cost ? [`costs ${l.cost} less`] : []), ...(l.keep ? ['KEPT'] : []),
    ...(l.also ?? []).map((x) => { const t = line(x, {}, 0).replace(/\.$/, ''); return `${t.replace(/^(Gain|Everyone's) /, (w) => (w === 'Gain ' ? '' : 'everyone’s '))} as well`; })];
  return `${out.join(', ')}.`;
}
export function matchWords(m: MatchId): string {
  const { front, rear } = MATCHES[m], f = gets(front), b = gets(rear);
  return f === b ? `BOTH SIDES: ${f}` : `FRONT: ${f} BACK: ${b}`;
}

export const GLOSSARY: Record<string, string> = {
  SHIELD: 'Soaks up damage until your next turn.',
  OPEN: 'Takes half as much damage again.',
  DAZED: 'Deals a quarter less damage.',
  POWER: 'That much more damage, every hit.',
  SPARK: 'That much more on your next attack, every hit. Then it’s used up, if it lands.',
  TURRET: 'Shoots somebody for 2 at the end of your turn.',
  TURRETS: 'Each shoots somebody for 2 at the end of your turn.',
  KEPT: 'Stays in your hand when your turn ends.',
  DELETE: 'It’s gone till the fight’s over.',
  DELETED: 'Gone till the fight’s over, however it went. ERASED counts.',
  ERASED: 'Out of your deck until the fight’s over.',
  SPIKES: 'Every attack on it does that much back to you.',
  MIST: 'Each one’s a hit that does nothing to it.',
  PINNED: 'Won’t turn over, next time it’s played.',
  FRONTS: 'Fronts do half damage to it.',
  BACKS: 'Backs do half damage to it.',
  GLITCH: 'Costs 1, does nothing, and it’s gone. Or turn it over: it’s only a BLANK.',
  GLITCHES: 'Cost 1, do nothing, and they’re gone. Or turn one over: it’s only a BLANK.',
  BLANK: 'A back nobody has drawn on yet.',
  BLANKS: 'Backs nobody has drawn on yet.',
};

export interface Intent { icon: 'hit' | 'block' | 'power' | 'bad' | 'stuck' | 'cut' | 'spikes' | 'cull' | 'face' | 'mist' | 'mend'; label: string }
/** The badge over its head. */
export function intents(f: Fight, e: Foe): Intent[] {
  return moveOf(e).acts.flatMap((a): Intent[] => {
    switch (a.k) {
      case 'hit': return [{ icon: a.through ? 'cut' : 'hit', label: `${damage(a.n, e, f.you)}${a.times ? `×${a.times}` : ''}` }];
      case 'block': return [{ icon: 'block', label: String(a.n) }];
      case 'power': return [{ icon: 'power', label: a.n < 0 ? `−${-a.n}` : `+${a.n}` }];
      case 'mist': return [{ icon: 'mist', label: String(a.n) }];
      case 'mend': return [{ icon: 'mend', label: String(a.n) }];
      case 'rally': return [{ icon: 'power', label: `+${a.n}` }];
      case 'spikes': return [{ icon: 'spikes', label: String(a.n) }];
      case 'cull': return [{ icon: 'cull', label: String(a.n) }];
      case 'face': return [{ icon: 'face', label: '' }];
      case 'open': case 'dazed': case 'scramble': case 'pin': case 'smudge': case 'junk': case 'drain': case 'call': return [{ icon: 'bad', label: '' }];
      case 'stuck': return [{ icon: 'stuck', label: '' }];
      case 'gone': return [];
    }
  });
}
/** What all that'd cost you, if you ended your turn now: SHIELD, POWER and the rest of it counted. (TURRETS might get somebody first) */
export function coming(f: Fight): number {
  let shield = f.you.block, cost = 0, dodge = f.tools.includes('clip') && !f.tally.dashed, breath = f.tools.includes('puff') && !f.lost;
  const you = { ...f.you }, foes = alive(f).map((i) => ({ ...f.foes[i] }));
  for (const e of foes) {
    for (const a of moveOf(e).acts) {
      if (a.k === 'power') e.power += a.n;
      else if (a.k === 'rally') for (const x of foes) x.power += a.n;
      else if (a.k === 'open') you.open += a.n;
      else if (a.k === 'hit') for (let k = 0; k < (a.times ?? 1); k++) {
        const n = damage(a.n, e, you);
        if (dodge && n > (a.through ? 0 : shield)) { dodge = false; continue; }
        const off = a.through ? 0 : Math.min(shield, n);
        shield -= off;
        cost += n - off;
        if (breath && n > off) { breath = false; shield += 10; }
      }
    }
  }
  return cost;
}
export const intentWords = (f: Fight, e: Foe): string => moveWords(moveOf(e), (n) => damage(n, e, f.you));
/** What it comes to, whoever's doing it. */
export function moveWords(m: Move, hits: (n: number) => number = (n) => n): string {
  const said = m.acts.map((a) => {
    switch (a.k) {
      case 'hit': return `hit you for ${hits(a.n)}${times(a.times)}${a.through ? ', straight through your SHIELD' : ''}`;
      case 'block': return `gain ${a.n} SHIELD`;
      case 'power': return a.n < 0 ? `lose ${-a.n} POWER` : `gain ${a.n} POWER`;
      case 'mist': return `gain ${a.n} MIST`;
      case 'mend': return `mend ${a.n}`;
      case 'open': return `leave you OPEN for ${a.n}`;
      case 'dazed': return `leave you DAZED for ${a.n}`;
      case 'scramble': return `turn over ${a.n} cards in your next hand`;
      case 'stuck': return `get stuck: OPEN for ${a.n}`;
      case 'pin': return `leave ${a.n} cards in your next hand PINNED`;
      case 'smudge': return `rub out the backs of ${a.n === 1 ? 'a card' : `${a.n} cards`} in your next hand`;
      case 'cull': return `delete ${a.n === 1 ? 'a card' : `${a.n} cards`} you leave in your hand`;
      case 'junk': return `put ${a.n === 1 ? 'a GLITCH' : `${a.n} GLITCHES`} in your discards`;
      case 'drain': return `leave you with ${a.n} less energy next turn`;
      case 'spikes': return `have SPIKES ${a.n}`;
      case 'face': return `turn round, so ${a.to === 'front' ? 'FRONTS' : 'BACKS'} glance off it`;
      case 'rally': return `give them all ${a.n} POWER`;
      case 'call': return `call for ${ENEMIES[a.id as EnemyId].name}`;
      case 'gone': return 'be gone';
    }
  });
  return `${m.name}: it'll ${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0]}.`;
}
