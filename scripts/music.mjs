// The game's own music, written as code: node scripts/music.mjs [name...]  (needs lame)
//
// One theme runs through all of it. The fight has two sides, to be played in step (src/ui/sound.ts): `flip_front`, and `flip_back`, which has
// the same chords and the front's tune upside down. A file's never changed once it's been out (public/sw.js keeps them): give it a new name.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const SR = 44100, OUT = new URL('../public/audio/', import.meta.url).pathname;
/** What's on the end again from the start, so that a loop needn't land on the very edge of the file. */
const OVER = 1.6;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 31 - 1);

// --- What it's all in: B minor, with an A sharp whenever there's an F sharp chord. 0 is the B above middle C
const MINOR = [0, 2, 3, 5, 7, 8, 10], CHORDS = { Bm: [11, 2, 6], G: [7, 11, 2], A: [9, 1, 4], D: [2, 6, 9], Em: [4, 7, 11], Fs: [6, 10, 1] };
const ROOT = { Bm: 35, G: 31, A: 33, D: 38, Em: 28, Fs: 30 };
const pitch = (deg, chord) => { const o = Math.floor(deg / 7), d = deg - o * 7; return 71 + o * 12 + MINOR[d] + (chord === 'Fs' && d === 6 ? 1 : 0); };
/** On the beat, or long, it has to be in the chord. */
const settle = (deg, chord, strong) => { if (!strong) return pitch(deg, chord); for (const by of [0, -1, 1, -2, 2]) { const p = pitch(deg + by, chord); if (CHORDS[chord].includes(p % 12)) return p; } return pitch(deg, chord); };

// --- The theme: two bars at a time, as [beat, how long, degree]
const P = {
  a: [[0, 0.75, 0], [0.75, 0.25, 0], [1, 0.5, 2], [1.5, 1, 4], [2.5, 0.5, 3], [3, 1, 2], [4, 1.5, 4], [5.5, 0.5, 5], [6, 1, 4], [7, 1, 2]],
  b: [[0, 1, 5], [1, 0.5, 4], [1.5, 1, 5], [2.5, 0.5, 4], [3, 1, 3], [4, 1.5, 6], [5.5, 0.5, 5], [6, 2, 4]],
  c: [[0, 0.75, 0], [0.75, 0.25, 0], [1, 0.5, 2], [1.5, 1, 4], [2.5, 0.5, 5], [3, 1, 4], [4, 1.5, 7], [5.5, 0.5, 6], [6, 1, 4], [7, 1, 7]],
  d: [[0, 1, 5], [1, 0.5, 4], [1.5, 1.5, 2], [3, 1, 1], [4, 1, 1], [5, 0.5, 2], [5.5, 0.5, 1], [6, 2, -1]],
  e: [[0, 1.5, 7], [1.5, 0.5, 6], [2, 2, 5], [4, 1.5, 6], [5.5, 0.5, 7], [6, 2, 8]],
  f: [[0, 1.5, 9], [1.5, 0.5, 8], [2, 1, 7], [3, 1, 4], [4, 1.5, 6], [5.5, 0.5, 5], [6, 2, 4]],
  g: [[0, 0.5, 3], [0.5, 0.5, 4], [1, 1, 5], [2, 2, 7], [4, 0.5, 5], [4.5, 0.5, 6], [5, 1, 7], [6, 2, 9]],
  h: [[0, 1.5, 8], [1.5, 0.5, 6], [2, 2, 4], [4, 1, 6], [5, 1, 4], [6, 2, 6]],
};
const VERSE = [['a', 'Bm', 'Bm'], ['b', 'G', 'A'], ['c', 'Bm', 'Bm'], ['d', 'G', 'Fs']], CHORUS = [['e', 'G', 'A'], ['f', 'Bm', 'D'], ['g', 'Em', 'G'], ['h', 'A', 'Fs']];
const over = (deg) => 5 - deg; // (turned over)

// --- A piece: left, right, and what goes to the echo and the room
class Piece {
  constructor(bpm, bars) { this.beat = 60 / bpm; this.len = Math.round(bars * 4 * this.beat * SR); this.l = new Float32Array(this.len); this.r = new Float32Array(this.len); this.wet = new Float32Array(this.len); }
  /** A sound that starts at `at` beats: `f(t, i)` for so many seconds. What runs off the end comes round to the beginning. */
  put(at, secs, vol, pan, wet, f) {
    const s = Math.round(at * this.beat * SR), n = Math.round(secs * SR), gl = vol * Math.cos((pan + 1) * Math.PI / 4), gr = vol * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < n; i++) { const v = f(i / SR, i) * Math.min(1, (n - i) / 200), k = (s + i) % this.len; this.l[k] += v * gl; this.r[k] += v * gr; this.wet[k] += v * vol * wet; }
  }
  // Instruments
  lead(at, beats, m, vol, pan = 0.1) { // a pulse, a bit out of tune with itself
    const d = beats * this.beat * 0.92, w = hz(m); let p = 0, q = 0, y = 0;
    this.put(at, d + 0.12, vol, pan, 0.35, (t) => { const v = 1 + (t > 0.18 ? 0.005 * Math.sin(t * 34) : 0); p += w * v / SR; q += w * 1.004 * v / SR; const x = (p % 1 < 0.32 ? 1 : -0.47) + (q % 1 < 0.5 ? 0.6 : -0.6); y += (x - y) * Math.min(0.5, (0.24 + 0.3 * Math.exp(-t * 9))); return y * 0.5 * Math.min(1, t / 0.006) * (t < d ? 0.65 + 0.35 * Math.exp(-t * 6) : 0.65 * Math.exp(-(t - d) * 40)); });
  }
  bell(at, beats, m, vol, pan = -0.2) { const w = 2 * Math.PI * hz(m); this.put(at, 1.9, vol, pan, 0.6, (t) => Math.sin(w * t + 1.6 * Math.exp(-t * 7) * Math.sin(w * 3.01 * t)) * Math.exp(-t * 2.6) * Math.min(1, t / 0.003)); }
  pluck(at, m, vol, pan, bright = 0.5, decay = 7) { const w = hz(m), n = Math.min(8, Math.floor(9000 / w)); this.put(at, 0.9, vol, pan, 0.3, (t) => { let v = 0; for (let k = 1; k <= n; k++) v += Math.sin(2 * Math.PI * w * k * t) * bright ** (k - 1) * Math.exp(-t * (decay + k * 2.5)); return v * Math.min(1, t / 0.002); }); }
  bass(at, beats, m, vol, drive = 1.6) { const d = beats * this.beat * 0.9, w = hz(m); let y = 0, z = 0; this.put(at, d + 0.05, vol, 0, 0, (t) => { const x = 2 * ((w * t) % 1) - 1, c = 0.03 + 0.09 * Math.exp(-t * 12); y += (x - y) * c; z += (y - z) * c; return Math.tanh((z * 1.6 + Math.sin(2 * Math.PI * w * t) * 0.6) * drive) * 0.55 * Math.min(1, t / 0.004) * (t < d ? 1 : Math.exp(-(t - d) * 90)); }); }
  pad(at, beats, chord, vol, bright = 0.05) {
    const d = beats * this.beat, notes = CHORDS[chord].map((c) => 48 + c + (c < 4 ? 12 : 0));
    notes.forEach((m, i) => [-1, 1].forEach((side) => { const w = hz(m) * (1 + side * 0.003); let y = 0, z = 0; this.put(at, d + 0.5, vol, side * 0.7, 0.5, (t) => { const x = 2 * ((w * t + i * 0.31) % 1) - 1; y += (x - y) * bright; z += (y - z) * bright; return z * Math.min(1, t / 0.35) * (t < d ? 1 : Math.max(0, 1 - (t - d) / 0.5)); }); }));
  }
  kick(at, vol) { this.put(at, 0.32, vol, 0, 0, (t) => Math.sin(2 * Math.PI * (48 * t + 9 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11) + (t < 0.004 ? 0.4 * rnd() : 0)); }
  snare(at, vol) { let y = 0; this.put(at, 0.26, vol, 0.05, 0.25, (t) => { const n = rnd(); y += (n - y) * 0.25; return (n - y) * 1.1 * Math.exp(-t * 19) + Math.sin(2 * Math.PI * 188 * t) * 0.5 * Math.exp(-t * 26); }); }
  hat(at, vol, open = false, pan = 0.35) { let y = 0; this.put(at, open ? 0.22 : 0.06, vol, pan, 0.05, (t) => { const n = rnd(); y += (n - y) * 0.7; return (n - y) * 2.2 * Math.exp(-t * (open ? 16 : 70)); }); }
  /** A page being turned. */
  paper(at, vol, pan = 0) { let y = 0, z = 0; this.put(at, 0.34, vol, pan, 0.2, (t) => { const c = 0.08 + 0.5 * (t / 0.34); y += (rnd() - y) * c; z += (y - z) * 0.06; return (y - z) * Math.sin(Math.PI * t / 0.34) ** 1.5 * (0.7 + 0.3 * Math.sin(t * 190)); }); }
  tune(from, parts, f) { parts.forEach(([name, c1, c2], i) => { for (const [b, d, deg] of P[name]) { const chord = b < 4 ? c1 : c2; f(from + i * 8 + b, d, deg, chord, b % 1 === 0 && (b % 2 === 0 || d >= 1)); } }); }
  chords(from, parts, f) { parts.forEach(([, c1, c2], i) => { f(from + i * 8, c1, i * 2); f(from + i * 8 + 4, c2, i * 2 + 1); }); }
  /** Echo and room, twice round, so that the end's still ringing at the start. */
  finish(echo, room) {
    const n = this.len, d = Math.round(this.beat * 0.75 * SR), lines = [1557, 1617, 1491, 1422, 1277, 1356].map((k) => ({ b: new Float32Array(k), i: 0, y: 0 })), e = new Float32Array(d);
    for (let pass = 0; pass < 2; pass++) for (let i = 0, k = 0; i < n; i++, k = (k + 1) % d) {
      const was = e[k]; e[k] = this.wet[i] + was * 0.38;
      let a = 0, b = 0;
      lines.forEach((l, j) => { const o = l.b[l.i]; l.y += (o - l.y) * 0.55; l.b[l.i] = (this.wet[i] + was * 0.3) * 0.25 + l.y * 0.82; l.i = (l.i + 1) % l.b.length; if (j % 2) a += o; else b += o; });
      if (pass) { this.l[i] += was * echo * 0.7 + a * room; this.r[i] += was * echo + b * room; }
    }
    return this;
  }
}

// --- The pieces
const FIGHT = [...VERSE, ...CHORUS, ...VERSE, ...CHORUS]; // 32 bars
function flipFront() {
  const p = new Piece(132, 32);
  p.chords(0, FIGHT.slice(0, 16), (at, c, bar) => {
    const r = ROOT[c], low = r < 33 ? r + 12 : r, big = bar % 16 >= 8;
    for (let k = 0; k < 8; k++) p.bass(at + k / 2, 0.5, low + (k === 3 || k === 6 ? 12 : k === 7 ? 7 : 0), 0.34);
    for (let k = 0; k < 4; k++) { p.kick(at + k, 0.62); p.hat(at + k + 0.5, 0.16, k === 3); p.hat(at + k + 0.25, 0.06); p.hat(at + k + 0.75, 0.07, false, -0.3); }
    p.snare(at + 1, 0.36); p.snare(at + 3, 0.36);
    if (bar % 8 === 7) for (const k of [3.25, 3.5, 3.75]) p.snare(at + k, 0.18 + (k - 3) * 0.16);
    const ns = CHORDS[c].map((n) => 60 + n);
    for (let k = 0; k < 16; k++) if (big || k % 4 !== 1) p.pluck(at + k / 4, ns[[0, 1, 2, 1, 0, 2, 1, 2][k % 8]] + (k % 8 > 4 ? 12 : 0), big ? 0.1 : 0.075, Math.sin(k) * 0.7, 0.45);
    if (big) p.pad(at, 4, c, 0.2, 0.09);
  });
  p.tune(0, FIGHT, (at, d, deg, c, strong) => p.lead(at, d, settle(deg, c, strong), 0.2));
  p.tune(64 + 32, CHORUS, (at, d, deg, c, strong) => { if (d >= 1) p.bell(at, d, settle(deg + 2, c, true) + 12, 0.09, 0.4); });
  return p.finish(0.2, 0.16);
}
function flipBack() {
  const p = new Piece(132, 32);
  p.chords(0, FIGHT, (at, c, bar) => {
    const r = ROOT[c], low = r < 33 ? r + 12 : r;
    p.pad(at, 4, c, 0.4, 0.045);
    p.bass(at, 2.5, low, 0.36, 1); p.bass(at + 3, 1, low + 7, 0.26, 1);
    p.kick(at, 0.6); if (bar % 2) p.kick(at + 2.5, 0.42);
    p.snare(at + 2, 0.24); p.paper(at + 1, 0.55, -0.5); p.paper(at + 3, 0.65, 0.5);
    const ns = CHORDS[c].map((n) => 48 + n + (n < 4 ? 12 : 0));
    [0, 1.5, 2, 3.5].forEach((k, i) => p.pluck(at + k, ns[[2, 1, 0, 1][i]], 0.13, i % 2 ? 0.6 : -0.6, 0.3, 4));
  });
  p.tune(0, FIGHT, (at, d, deg, c, strong) => p.bell(at, d, settle(over(deg), c, strong), 0.2));
  return p.finish(0.34, 0.3);
}
function cover() { // the title
  const p = new Piece(104, 24), parts = [...VERSE, ...CHORUS, ...VERSE];
  p.chords(0, parts, (at, c, bar) => {
    const r = ROOT[c], low = r < 33 ? r + 12 : r, big = bar >= 8 && bar < 16, late = bar >= 16;
    p.pad(at, 4, c, 0.36, big ? 0.08 : 0.05);
    p.bass(at, 1.5, low, 0.32, 1.1); p.bass(at + 2.5, 1.5, low + (bar % 2 ? 7 : 0), 0.26, 1.1);
    const ns = CHORDS[c].map((n) => 60 + n);
    for (let k = 0; k < 8; k++) p.pluck(at + k / 2, ns[[0, 1, 2, 1, 2, 1, 0, 1][k]] + (k === 4 ? 12 : 0), 0.12, k % 2 ? 0.55 : -0.55, 0.4, 5);
    if (bar >= 4) { p.kick(at, 0.5); p.kick(at + 2.5, 0.34); p.snare(at + 1, 0.2); p.snare(at + 3, 0.2); for (let k = 0; k < 8; k++) p.hat(at + k / 2, k % 2 ? 0.1 : 0.05); }
    if (bar % 4 === 3) p.paper(at + 3.5, 0.6, 0.3);
    if (late) p.pluck(at + 3, ns[2] + 12, 0.08, 0.2, 0.4, 3);
  });
  p.tune(0, parts.slice(0, 4), (at, d, deg, c, s) => p.bell(at, d, settle(deg, c, s), 0.2, 0));
  p.tune(32, CHORUS, (at, d, deg, c, s) => { p.lead(at, d, settle(deg, c, s), 0.15); if (d >= 1.5) p.bell(at, d, settle(deg - 2, c, true), 0.1, 0.4); });
  p.tune(64, VERSE, (at, d, deg, c, s) => { p.lead(at, d, settle(deg, c, s), 0.12); p.bell(at, d, settle(over(deg), c, s), 0.12, -0.4); }); // (both sides at once)
  return p.finish(0.28, 0.24);
}
function way() { // the map: walking
  const p = new Piece(96, 24), parts = [['e', 'G', 'A'], ['b', 'D', 'Bm'], ['g', 'Em', 'G'], ['b', 'A', 'D'], ['a', 'Bm', 'G'], ['f', 'D', 'A'], ['c', 'Bm', 'Em'], ['h', 'G', 'A'], ['e', 'G', 'A'], ['f', 'Bm', 'D'], ['g', 'Em', 'G'], ['b', 'A', 'D']], sw = (b) => Math.floor(b) + (b % 1 ? 0.62 : 0);
  p.chords(0, parts, (at, c, bar) => {
    const r = ROOT[c] < 33 ? ROOT[c] + 12 : ROOT[c], ns = CHORDS[c].map((n) => 60 + n);
    [0, 7, 12, 7].forEach((s, k) => p.pluck(at + k, r + s, 0.42, -0.1, 0.35, 6));
    for (const k of [0.5, 1.5, 2.5, 3.5]) for (const n of ns) p.pluck(at + sw(k), n, 0.05, 0.4, 0.3, 12);
    for (let k = 0; k < 4; k++) { p.hat(at + k, 0.05); p.hat(at + sw(k + 0.5), 0.09); }
    p.kick(at, 0.26); p.snare(at + 2, 0.07);
    if (bar % 4 === 3) p.paper(at + 3, 0.45, 0.5);
    p.pad(at, 4, c, 0.17, 0.04);
  });
  p.tune(0, parts, (at, d, deg, c, s) => { const b = Math.floor(at) + (at % 1 >= 0.5 ? 0.62 : at % 1), i = Math.floor(at / 32); if (i % 2) p.bell(b, d, settle(deg, c, s), 0.15, 0.1); else p.pluck(b, settle(deg, c, s), 0.24, 0.1, 0.5, 3); });
  return p.finish(0.2, 0.2);
}
function turned() { // when you've lost: a music box, with the theme upside down
  const p = new Piece(76, 16), parts = [...VERSE, ['e', 'G', 'A'], ['f', 'Bm', 'D'], ['g', 'Em', 'G'], ['d', 'G', 'Fs']];
  p.chords(0, parts, (at, c, bar) => { const r = ROOT[c] < 33 ? ROOT[c] + 12 : ROOT[c]; p.pad(at, 4, c, 0.42, 0.035); p.bass(at, 3.5, r, 0.22, 0.8); if (bar % 4 === 0) p.paper(at, 0.4, -0.3); CHORDS[c].forEach((n, k) => p.pluck(at + 1 + k, 60 + n, 0.12, (k - 1) * 0.5, 0.25, 3)); });
  p.tune(0, parts, (at, d, deg, c, s) => { if (d >= 0.5) p.bell(at, d, settle(over(deg), c, s) + (deg > 4 ? 12 : 0), 0.22, 0); });
  return p.finish(0.36, 0.34);
}

/** Loud as the rest of them, with the top brought up a bit and nothing over it, and off to an mp3. */
function save(name, p, rms) {
  for (const s of [p.l, p.r]) { let y = s[p.len - 1]; for (let i = 0; i < p.len; i++) { y += (s[i] - y) * 0.28; s[i] += (s[i] - y) * 1.1; } }
  let sum = 0;
  for (let i = 0; i < p.len; i++) sum += p.l[i] ** 2 + p.r[i] ** 2;
  const g = rms / Math.sqrt(sum / p.len / 2), n = p.len + Math.round(OVER * SR), wav = Buffer.alloc(44 + n * 4), squash = (x) => (Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.36 * Math.tanh((Math.abs(x) - 0.6) / 0.36)));
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { wav.writeInt16LE(Math.round(squash(p.l[i % p.len] * g) * 32767), 44 + i * 4); wav.writeInt16LE(Math.round(squash(p.r[i % p.len] * g) * 32767), 46 + i * 4); }
  const tmp = `${OUT}${name}.wav`;
  writeFileSync(tmp, wav);
  execFileSync('lame', ['--quiet', '-b', '128', tmp, `${OUT}music_${name}.mp3`]);
  rmSync(tmp);
  console.log(`${name}: loops at ${(p.len / SR).toFixed(6)}`);
}
const ALL = { flip_front: [flipFront, 0.2], flip_back: [flipBack, 0.19], cover: [cover, 0.18], way: [way, 0.135], turned: [turned, 0.125] };
for (const name of process.argv[2] ? process.argv.slice(2) : Object.keys(ALL)) save(name, ALL[name][0](), ALL[name][1]);
