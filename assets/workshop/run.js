// What the hall does by itself, and the things that stand in it. W.beat = beats since the hall woke: the pendulum gives it, whatever works in here follows it (W = window.SHOP).
import * as T from 'three';
import { hanging } from './hang.js';
import { beams } from './beams.js';
import { meet, peek } from './hands/lib.js';
import { say } from '../sound.js';
import { corner } from './hands/corner.js';
import { HX, HZ, TOP, CORNER, HANDS, ROOM, LIFT } from './plan.js';
export const RATE = 1.5;
// what is drawn together, and left out together when none of it is in the picture
const CELL = { tower: /^(tower|clock|hour|minute|pendulum|gear\d|climb\d+)$/, load: /^(beam|load|jaw)$/, back: /^back$/, south: /^(side_s|lift|drumwheel)$/, west: /^(side_w|turnL)$/, east: /^(side_e|turnR)$/ }, HOOKS = 6;
export function cells(A) { for (const n in A.parts) { let c = Object.keys(CELL).find(k => CELL[k].test(n)); if (/^hook/.test(n)) c = 'chain' + (n.slice(4) / HOOKS | 0); if (/^(side_|store_)/.test(n)) c ||= n; if (c) A.parts[n].userData.cell = c; } }
// the same for what his hands use: a thing out of the picture is not drawn. Its box is measured once, with room for what moves on it; while his hands are at work everything stays
const ROOMY = { crane: [.5, .5, .5], post: [.6, .5, 1.2], still: [.5, .5, .5], tube: [.6, .4, .8], nook: [.1, .1, .1] };
function sifter(W, busy) {
  const L = [], F = new T.Frustum(), M = new T.Matrix4(), v = new T.Vector3(), u = new T.Vector3(); let n = 0;
  const add = K => { for (const id in K.all) { const A = K.all[id], C = {}; A.root.updateWorldMatrix(true, true); for (const q in A.parts) { const c = id === 'nook' ? A.parts[q].userData.cell : '', l = C[c] ||= { boxes: {}, parts: [] }; l.parts.push(A.parts[q]); A.parts[q].traverse(m => { if (!m.geometry || m.scale.x < .01 || !m.geometry.attributes.position) return; if (m.geometry.attributes.aA || m.userData.packed) return; /* not one big box but many small ones, a metre wide and split at knee height: a corner ten metres long is always half beside the lens */ const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const k = (q === 'frame' ? 'f' : '') + Math.floor(v.x) + ',' + Math.floor(v.z) + ',' + (v.y - A.root.position.y > .6); (l.boxes[k] ||= new T.Box3()).expandByPoint(v); } }); } for (const c in C) { const boxes = Object.values(C[c].boxes); for (const k in C[c].boxes) C[c].boxes[k].expandByVector(k[0] === 'f' ? u.set(.05, .05, .05) : u.set(...(ROOMY[id] || [.4, .4, .4]))); L.push({ boxes, parts: C[c].parts, on: true, id: id + c }); } } };
  return (cam, all) => { while (n < W.sets.length) add(W.sets[n++]); if (!L.length) return; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const every = all || busy(); for (const l of L) { const on = every || l.boxes.some(x => F.intersectsBox(x)); if (on !== l.on) { l.on = on; if (l.id.startsWith('nook')) for (const p of l.parts) p.visible = on; else l.parts[0] && (rootOf(l.parts[0]).visible = on); } } };
}
const rootOf = p => { while (p.parent && !p.parent.isScene) p = p.parent; return p; };
function culler(A) {
  const L = {}, F = new T.Frustum(), M = new T.Matrix4(), b = new T.Box3(), inv = new T.Matrix4(); for (const n in A.parts) { const c = A.parts[n].userData.cell; if (c) (L[c] ||= { parts: [], box: new T.Box3(), on: true }).parts.push(A.parts[n]); }
  A.root.updateWorldMatrix(true, true); inv.copy(A.root.matrixWorld).invert(); for (const c in L) for (const p of L[c].parts) { L[c].box.union(b.setFromObject(p).applyMatrix4(inv)); } for (const c in L) L[c].box.expandByScalar(c === 'load' ? 1.6 : .5);
  const eye = new T.Vector3(); return (cam, all) => { cam.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(A.root.matrixWorld)); for (const c in L) { const l = L[c]; if (c.startsWith('chain')) { l.box.makeEmpty(); for (const p of l.parts) l.box.expandByPoint(p.position); l.box.min.y -= 1.6; l.box.expandByScalar(1.1); } const on = c === 'back' ? !(A.root.worldToLocal(eye.copy(cam.position)).z > HZ - .02) : all || F.intersectsBox(l.box); if (on !== l.on) { l.on = on; for (const p of l.parts) p.visible = on; } } };
}
// opt.stage() = where it is put together when the street is still there (assets/lift/ride.js)
export function run(L, opt = {}) {
  let A = null, E = null, B = null, cull = null, sift = null, first = 0, t0 = 0, wait = null; const W = { beat: 0, all: {}, sets: [], on: false }, v = new T.Vector3();
  // the street outside is not there while he is down here
  const out = S => { const L = S.scene.children, i = L.indexOf(S.road), j = L.indexOf(S.rim); return i < 0 ? [] : L.slice(i, j + 1); };
  async function fill() {
    const C = window.CORNER, S = opt.stage?.() || C.S, { x: ox, y, z: oz } = A.root.position, o = { y, room: { ...ROOM, o: [ox, oz] }, beat: () => W.beat };
    if (!opt.stage) for (const m of out(S)) m.visible = false; window.SHOP = W; W.C = await corner(S, ox + CORNER[0], oz + CORNER[1], CORNER[2], o); W.sets.push(W.C); Object.assign(W.all, W.C.all);
    for (const id in HANDS) { const [x, z, r] = HANDS[id], K = await corner(S, ox + x, oz + z, r, { ...o, at: { [id]: [0, 0, 0] } }); W.sets.push(K); Object.assign(W.all, K.all); } W.on = true;
  }
  // THE FIRST LOOK: it begins up at the clock under the skylight, comes down backwards over his head and stands low behind him; everything of the tower is still to be seen. A thumb that moves takes the picture at any moment, then it is the ordinary camera. W.first() = once more; W.hold = 1: not now (the ride down has the picture)
  W.first = () => { first = 0; W.hold = 0; }; const from = new T.Vector3(), SHOT = [2.9, .5], ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function look(dt) { if (W.hold) return; const P = E.P, y = LIFT.y; if (!first) { v.copy(P.pos).sub(A.root.position); if (Math.hypot(v.x - LIFT.x, v.z - LIFT.z) > 1.9 || Math.abs(v.y - y) > .4) { first = -1; return; } from.copy(P.pos); } const now = !first; first += dt; if (P.pos.distanceTo(from) > .25) { first = -1; return; }
    const tall = innerHeight > innerWidth, k = ease((first - SHOT[1]) / SHOT[0]), z1 = HZ + (tall ? 1.15 : .55), eye = mix([.5, 8.3, 7.0], tall ? [.45, y + 1.35, z1] : [1.15, y + 1.0, z1], k), at = mix([0, 10.7, -1], tall ? [.30, y + 2.75, z1 - 4.7] : [.75, y + 1.95, z1 - 4.7], k); peek(E, eye, at, .06, { now, through: 1 }); }
  return { W, ready(a) { A = a; cull = culler(A); A.W = W; A.see = (eye, who) => { v.copy(who || eye).sub(A.root.position); return Math.abs(v.x) < HX && Math.abs(v.z) < HZ && v.y < TOP; }; B = beams(); A.root.add(B); meet(A, e => { E = e; }); wait = setInterval(() => { if (!window.CORNER?.H || !A.root.parent) return; clearInterval(wait); fill(); }, 60); },
    step(dt, t, p) { t0 += dt; const was = Math.floor(W.beat); W.beat = t0 * RATE; /* what one hears: a far works, the chain, the clock, every fourth beat the climbers' step */ if (dt) { A.hum('wk_hall', 1.1, .9); A.hum('wk_chain', .35, .45); if (Math.floor(W.beat) > was) { say(p.pendulum, 'wk_tick', .8, was % 2 ? .82 : .74, { reach: 7 }); if (was % 4 === 0) say(p.tower, 'wk_step', .22, .55, { reach: 6 }); } } hanging(p, L, W.beat, t0); if (window.CORNER?.H) { const c = window.CORNER.H.cam; cull(c, W.whole); sift ||= sifter(W, () => { const H = window.CORNER.H; /* at the lamp on the lift, not at anything of the hall (assets/lift) */ if (W.lamp) return false; return !!(H.TH?.busy || H.TH?.held || H.TH?.has || H.TH?.now); }); sift(c, W.whole); } B.material.uniforms.t.value = t0; if (E && first >= 0) look(dt); p.pendulum.rotation.z = .24 * Math.cos(W.beat * Math.PI); const s = Math.floor(W.beat) / RATE; p.minute.rotation.z = -(s / 60) * .6 - 2.1; p.hour.rotation.z = -(s / 720) - .9; for (const K of W.sets) K.step(dt, t); } };
}
