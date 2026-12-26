// Your whole game as a line of text, to take from one browser to another. Pure. (Read warily: it could've come from anywhere)
export interface Carried { career: Record<string, unknown>; run: Record<string, unknown> | null; kept: Record<string, unknown> | null; /** FLIPSIDE's. */ flip?: Record<string, unknown> }
const MARK = 'DOUBLESIDED1:';
const thing = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

export function pack(c: Carried): string {
  let s = '';
  for (const b of new TextEncoder().encode(JSON.stringify(c))) s += String.fromCharCode(b);
  return MARK + btoa(s);
}
/** Nothing in it that isn't plain words and numbers. */
const plain = (x: unknown): boolean => (typeof x === 'string' ? !/[<>&"]/.test(x) : x === null || typeof x === 'number' || typeof x === 'boolean' || (typeof x === 'object' && Object.entries(x as object).every(([k, v]) => /^[\w-]*$/.test(k) && plain(v))));
/** Null: that isn't one, or not all of it. */
export function unpack(line: string): Carried | null {
  const s = line.replace(/\s+/g, '');
  if (!s.startsWith(MARK)) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.slice(MARK.length)), (c) => c.charCodeAt(0)))) as unknown;
    if (!thing(o) || !thing(o.career) || !plain(o)) return null;
    const c = o.career;
    if (['ink', 'inkEver', 'runs', 'wins', 'best', 'open', 'layer', 'deepest'].some((k) => typeof c[k] !== 'number') || !thing(c.board) || Object.values(c.board).some((n) => typeof n !== 'number') || !thing(c.plays) || Object.values(c.plays).some((n) => typeof n !== 'number') || !Array.isArray(c.folk) || !Array.isArray(c.notes)) return null;
    return { career: c, run: thing(o.run) ? o.run : null, kept: thing(o.kept) ? o.kept : null, ...(thing(o.flip) ? { flip: o.flip } : {}) };
  } catch { return null; }
}
