// Music and effects, borrowed from Ultraguy 3D (public/audio). Browsers only allow sound after a click: start().
import { keep, kept } from '../save';

const SFX = ['shoot', 'chargeShot', 'hit', 'deflect', 'enemyDie', 'hurt', 'die', 'pickup', 'zap', 'checkpoint', 'ready', 'explode', 'select', 'whoosh', 'punch', 'punchBlock', 'pip_chirp', 'glitch', 'land'] as const;
export type Sfx = (typeof SFX)[number];
export type Tune = 'title' | 'shop' | 'chase' | 'boss' | 'boss_vertex' | 'jingle_victory';

let ctx: AudioContext | null = null, music: GainNode, effects: GainNode;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let wanted: Tune | null = null, on: { tune: Tune; src: AudioBufferSourceNode; gain: GainNode } | null = null;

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
  if (!ctx) return;
  void load(`music_${t}`).then((b) => {
    if (wanted !== t || !ctx) return;
    if (on) { const old = on; old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25); old.src.stop(ctx.currentTime + 1.5); on = null; }
    if (!b) return;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = b;
    src.loop = t !== 'jingle_victory';
    if (t === 'boss_vertex') src.loopEnd = 64; // (its fight; the rest's for lastStand)
    src.connect(gain).connect(music); src.start();
    on = { tune: t, src, gain };
  });
}
/** VERTEX's track goes on into its second half, and stays there. */
export function lastStand(): void {
  if (on?.tune !== 'boss_vertex') return;
  on.src.loopEnd = 128;
  on.src.loopStart = 72;
}
// Nobody wants it playing on in a tab they've left
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()); });
