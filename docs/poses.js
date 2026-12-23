// What poses you for public/poses.webp (docs/plan.md). It runs beside Ultraguy 3D, not here.
import * as THREE from 'three';
import * as A from '/src/render/cardArt.ts';
import * as H from '/src/render/hero.ts';
import * as M from '/src/render/models.ts';
import * as C from '/src/render/modelContract.ts';
import * as K from '/src/render/characters.ts';
import { CullMesh } from '/src/render/cull.ts';
import { bossRoot } from '/src/render/portraits.ts';
const base = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0.03, speed: 0, grounded: true, vy: 0, sliding: false, chargeLevel: 0, charge: 0, downFor: 0, shown: true };
const guy = (o = {}, act, n = 3, tilt = [0, 0, 0], turnY = 0, y = 0) => async (scene) => {
  const h = new H.HeroModel(scene); h.useModel(await M.loadModel(C.HERO_FILE));
  let i = 0; const go = (k, q) => { for (let j = 0; j < k; j++, i++) h.update(1 / 30, { ...base, ...q, time: i / 30 }, true); };
  go(40, {}); act?.(h); go(n, o);
  const g = new THREE.Group(); for (const x of [...scene.children]) g.add(x);
  g.rotation.set(tilt[0], turnY, tilt[2]); g.position.y = y; if (y) g.scale.setScalar(0.94); scene.add(g); return g;
};
const riv = (f) => () => { const r = K.rivet(); K.animateRivet(r, 1, 1, { talking: false, fitting: false }); r.s.tinker = 0; f?.(r); r.root.updateMatrixWorld(true); return r.root; };
const arm = (a, sx, sz, ex, curl = 1.2) => { a.shoulder.rotation.x = sx; a.shoulder.rotation.z = sz; a.elbow.rotation.x = ex; for (const f of a.fingers) f.rotation.x = curl; };
const pp = (f) => () => { const p = K.pip(); K.animatePip(p, 1, 0.1, { talking: false }); f?.(p); return p.root; };
const cu = (f) => (s) => { const m = new CullMesh(s), root = bossRoot(m); f?.(m, root); return root; };
const shut = (r) => { for (const l of r.lids) { l.visible = true; l.scale.y = 1; } };
export const SETS = {
  ultraguy: [{ build: guy({}, null, 1), turn: -0.7 },
    { build: guy({ charge: 0.16 }, null, 60), turn: -0.95 },
    { build: guy({}, (h) => h.hurt(1.6), 4, [0.2, 0, 0]), turn: -0.7 },
    { build: guy({ grind: { yaw: -Math.PI / 2, crouch: 1 } }, null, 50), turn: -0.7 },
    { build: guy({ grounded: false, vy: 5 }, null, 8, [0, 0, 0], 0, -0.12), turn: -0.55 }],
  rivet: [{ build: () => K.rivet().root, turn: -0.6 },
    { build: riv((r) => { arm(r.arms[1], 1.5, -0.1, 0.1); arm(r.arms[0], -0.5, 0.3, 0.9); r.torso.rotation.x = -0.12; r.brows.forEach((b) => { b.position.y = 0.14; }); }), turn: -0.85 },
    { build: riv((r) => { arm(r.arms[1], 0.7, -1.1, 0.5, 0.1); arm(r.arms[0], 0.7, 1.1, 0.5, 0.1); r.root.rotation.x = 0.22; r.head.rotation.x = 0.2; shut(r); }), turn: -0.6 },
    { build: riv((r) => { arm(r.arms[1], 1.15, 0.5, 1.5); arm(r.arms[0], 1.15, -0.5, 1.5); r.head.rotation.x = -0.15; r.root.scale.y = 0.95; }), turn: -0.6 },
    { build: riv((r) => { arm(r.arms[1], 2.9, -0.35, 0.2); arm(r.arms[0], 2.9, 0.35, 0.2); r.brows.forEach((b) => { b.position.y = 0.2; }); }), turn: -0.5 }],
  pip: [{ build: () => K.pip().root, turn: -0.7 },
    { build: pp((p) => { p.body.rotation.x = -0.35; p.spark.scale.multiplyScalar(2.2); p.antennae.forEach((a) => { a.rotation.x = -0.7; }); p.eyes.forEach((e) => { e.scale.y = 0.8; }); }), turn: -0.85 },
    { build: pp((p) => { p.body.rotation.x = 0.45; p.body.rotation.z = 0.25; p.eyes.forEach((e) => { e.scale.y = 0.12; }); p.mouth.scale.set(0.9, -1.4, 1); p.antennae.forEach((a, i) => { a.rotation.x = 0.9; a.rotation.z += i ? 0.4 : -0.4; }); }), turn: -0.7 },
    { build: pp((p) => { p.fins.forEach((f, i) => { f.rotation.y += i ? 0.9 : -0.9; }); p.eyes.forEach((e) => { e.scale.y = 0.45; }); p.body.rotation.x = -0.12; p.antennae.forEach((a) => { a.rotation.x = 0.5; }); }), turn: -0.7 },
    { build: pp((p) => { p.eyes.forEach((e) => { e.scale.y = 0.55; }); p.mouth.scale.set(1.5, 2.2, 1); p.body.rotation.x = 0.2; p.body.rotation.z = -0.25; }), turn: -0.5 }],
  cull: [{ build: cu(), turn: -0.6, near: 0.95 },
    { build: cu((m, r) => { r.rotation.x = -0.18; m.doors.forEach((d) => { d.rotation.x = -1.5; }); m.lensMat.color.set('#ff5a4a'); }), turn: -0.75 },
    { build: cu((m, r) => { r.rotation.x = 0.35; r.rotation.z = 0.15; m.doors.forEach((d, i) => { d.rotation.x = i % 2 ? 0.2 : -1.2; }); m.lensMat.color.set('#556'); }), turn: -0.6 },
    { build: cu((m, r) => { m.doors.forEach((d) => { d.rotation.x = -2.35; }); m.lensMat.color.set('#445'); r.rotation.x = -0.1; }), turn: -0.6 },
    { build: cu((m, r) => { r.rotation.x = 0.2; m.doors.forEach((d) => { d.rotation.x = -1.2; }); m.lensMat.color.set('#ffe9a0'); }), turn: -0.5 }],
};
const ids = ['collector', 'hopper', 'drone', 'mine', 'jack'];
export async function sheet(size = 256) {
  const c = document.createElement('canvas'), errs = []; c.width = size * 5; c.height = size * 4; c.style.width = '100%'; const g = c.getContext('2d');
  A.unlock(); let y = 0;
  for (const [who, set] of Object.entries(SETS)) {
    set.forEach((p, i) => { A.POSES[ids[i]] = { ...p, lock: who }; });
    // (their own colour behind)
    const row = await A.cardSheet(window.r, ids, 5, size, (id, e) => errs.push(who + ids.indexOf(id) + ': ' + e)); g.drawImage(row, 0, y++ * size);
  }
  document.body.replaceChildren(c);
  await fetch('/save', { method: 'POST', body: await new Promise((k) => c.toBlob(k, 'image/png')) }); return errs;
}
