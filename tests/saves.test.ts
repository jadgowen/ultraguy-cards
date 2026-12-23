import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { type Run, VERSION, upToDate } from '../src/game/run';
import { playOn } from './bot';

// Two runs saved by every version there's been, one in the middle of a fight. (Add two more whenever VERSION goes up)
const saves = JSON.parse(readFileSync(new URL('saves.json', import.meta.url), 'utf8')) as Run[];
/** Anything that isn't there, or isn't a number any more. */
const holes = (x: unknown, at = ''): string[] => (x === undefined || (typeof x === 'number' && !Number.isFinite(x)) ? [at] : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => holes(v, `${at}.${k}`)) : []);
saves.forEach((old, i) => test(`a run saved by version ${old.version}${old.fight ? ', mid-fight' : ''}, still goes`, () => {
  const r = upToDate(old)!;
  expect([r.version, holes(r)]).toEqual([VERSION, []]);
  const { run } = playOn(r, i);
  expect(['won', 'lost']).toContain(run.stage.k);
  expect(holes(run)).toEqual([]);
}));
