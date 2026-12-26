// What's kept between visits: the run you're on (exactly as it is, mid-fight and all), and a few odds and ends.
import { type Career, fromBefore, newCareer } from './game/career';
import { type Carried, pack, unpack } from './game/carry';
import { type Run, upToDate } from './game/run';
import { type Collection, readCards } from './flipside/players';

const RUN = 'ultraguy-cards.run', KEPT = 'ultraguy-cards.kept', CAREER = 'ultraguy-cards.career', FLIP = 'ultraguy-cards.flipside';
export interface Kept { runs: number; wins: number; best: number; tips: number; music: boolean; sfx: boolean; /** Fights acted out in half the time. */ quick: boolean; /** Has had a hint about these. */ met: { sticker?: true; dare?: true } }

const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const write = (key: string, v: unknown): void => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* no room, or not allowed: play on without */ } };

export function loadRun(): Run | null {
  const r = read(RUN) as Run | null;
  return r && r.stage.k !== 'won' && r.stage.k !== 'lost' ? upToDate(r) : null;
}
export const saveRun = (r: Run): void => write(RUN, r.fight ? { ...r, fight: { ...r.fight, events: [] } } : r);
export const dropRun = (): void => { try { localStorage.removeItem(RUN); } catch { /* as above */ } };

export const kept: Kept = { runs: 0, wins: 0, best: 0, tips: 0, music: true, sfx: true, quick: false, met: {}, ...(read(KEPT) as Partial<Kept> | null) };
export const keep = (): void => write(KEPT, kept);

const had = read(CAREER) as Partial<Career> | null;
/** Everything that lasts. (Filled in from a new one, so anything added since is there) */
export const career: Career = had ? { ...newCareer(), ...had, board: { ...newCareer().board, ...had.board } } : fromBefore(kept.runs, kept.wins, kept.best);
export const saveCareer = (): void => write(CAREER, career);

/** FLIPSIDE's cards, and who you've beaten. */
export const flip: Collection = readCards(read(FLIP));
export const saveFlip = (): void => write(FLIP, flip);

/** All of it, to take somewhere else. */
export const carryOut = (): string => pack({ career, run: read(RUN), kept, ...(flip.begun ? { flip } : {}) } as unknown as Carried);
/** Puts somebody else's in place of this one, once the page loads again. False: it isn't one. */
export function carryIn(line: string): boolean {
  const c = unpack(line);
  if (!c) return false;
  let run = null;
  try { run = c.run && upToDate(c.run as unknown as Run); } catch { /* (then there's no run on the go) */ }
  write(CAREER, c.career);
  if (run) write(RUN, run); else dropRun();
  if (c.kept) write(KEPT, c.kept);
  if (c.flip) write(FLIP, readCards(c.flip));
  return true;
}
