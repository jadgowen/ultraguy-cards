// Music and effects (public/audio): some of it our own (scripts/music.mjs), the rest borrowed from Ultraguy 3D. Browsers only allow sound after a click: start().
import { keep, kept } from '../save';

const SFX = ['shoot', 'chargeShot', 'hit', 'deflect', 'enemyDie', 'hurt', 'die', 'pickup', 'zap', 'checkpoint', 'ready', 'explode', 'select', 'whoosh', 'punch', 'punchBlock', 'pip_chirp', 'glitch', 'land', 'splash', 'crumble', 'door'] as const;
export type Sfx = (typeof SFX)[number];
/** A file in public/audio, without its `music_`. The bosses' own have two halves: the fight, and the last stand. */
export type Tune = string;
const HALVES = { fight: 64, last: [72, 128] } as const;

/** Our own, and how long they are. (They go on a bit past the end, so that where a decoder puts the start doesn't matter) */
const OURS: Record<string, number> = { flip: 2565818 / 44100, cover: 2442462 / 44100, way: 60, turned: 2228211 / 44100 };
const EDGE = 1.2;
/** One with two sides, in step: `music_flip_front` and `music_flip_back`. */
const sided = (t: Tune) => t === 'flip';

let ctx: AudioContext | null = null, music: GainNode, effects: GainNode;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let recent: Tune[] = [], wanted: Tune | null = null, on: { tune: Tune; src: AudioBufferSourceNode; gain: GainNode; stop(at: number): void } | null = null;
let turned = 0, sides: [GainNode, GainNode] | null = null;

function load(file: string): Promise<AudioBuffer | null> {
  let b = buffers.get(file);
  if (!b) {
    b = fetch(`${import.meta.env.BASE_URL}audio/${file}.mp3`).then(async (r) => (r.ok ? ctx!.decodeAudioData(await r.arrayBuffer()) : null)).catch(() => null);
    buffers.set(file, b);
  }
  return b;
}

export function start(): void {
  if (ctx) { void ctx.resume(); return; }
  ctx = new AudioContext();
  music = ctx.createGain(); effects = ctx.createGain();
  music.connect(ctx.destination); effects.connect(ctx.destination);
  levels();
  for (const s of SFX) void load(`sfx_${s}`);
  const t = wanted; wanted = null;
  if (t) tune(t);
}
function levels(): void {
  if (!ctx) return;
  music.gain.setTargetAtTime(kept.music ? 0.28 : 0, ctx.currentTime, 0.05);
  effects.gain.setTargetAtTime(kept.sfx ? 0.6 : 0, ctx.currentTime, 0.05);
}
export function toggle(what: 'music' | 'sfx'): void { kept[what] = !kept[what]; keep(); levels(); }

export function sfx(name: Sfx, volume = 1, rate = 1): void {
  if (!ctx || !kept.sfx) return;
  void load(`sfx_${name}`).then((b) => {
    if (!b || !ctx) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = volume;
    s.connect(g).connect(effects); s.start();
  });
}

export function tune(t: Tune): void {
  if (t === wanted) return;
  wanted = t;
  // (Decoded, a track's tens of megabytes: only the last few are kept)
  recent = [t, ...recent.filter((x) => x !== t)];
  for (const old of recent.splice(4)) for (const end of ['', '_front', '_back']) buffers.delete(`music_${old}${end}`);
  if (!ctx) return;
  void Promise.all(sided(t) ? [load(`music_${t}_front`), load(`music_${t}_back`)] : [load(`music_${t}`)]).then(([b, back]) => {
    if (wanted !== t || !ctx) return;
    if (on) { const old = on; old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25); old.stop(ctx.currentTime + 1.5); on = null; sides = null; }
    if (!b) return;
    const gain = ctx.createGain(), when = ctx.currentTime + 0.05;
    const srcs = [b, back].flatMap((x) => {
      if (!x) return [];
      const src = ctx!.createBufferSource();
      src.buffer = x;
      src.loop = t !== 'jingle_victory';
      if (t.startsWith('boss_')) src.loopEnd = HALVES.fight;
      if (OURS[t]) { src.loopStart = EDGE; src.loopEnd = EDGE + OURS[t]; }
      return [src];
    });
    if (srcs.length > 1) { sides = [ctx.createGain(), ctx.createGain()]; srcs.forEach((s, i) => s.connect(sides![i]).connect(gain)); turnTo(turned, 0.01); } else srcs[0].connect(gain);
    gain.connect(music);
    for (const s of srcs) s.start(when);
    on = { tune: t, src: srcs[0], gain, stop: (at) => srcs.forEach((s) => s.stop(at)) };
  });
}
/** How far over the music is, if it's got two sides: 0's all front, and 1's all back. */
export function turnTo(n: number, over = 0.35): void {
  turned = Math.min(1, Math.max(0, n));
  if (!ctx || !sides) return;
  sides[0].gain.setTargetAtTime(Math.cos(turned * Math.PI / 2), ctx.currentTime, over);
  sides[1].gain.setTargetAtTime(Math.sin(turned * Math.PI / 2), ctx.currentTime, over);
}
/** A boss's track goes on into its second half, and stays there. */
export function lastStand(): void {
  if (!on?.tune.startsWith('boss_') || on.src.loopStart) return;
  on.src.loopEnd = HALVES.last[1];
  on.src.loopStart = HALVES.last[0];
}
// Nobody wants it playing on in a tab they've left
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()); });
