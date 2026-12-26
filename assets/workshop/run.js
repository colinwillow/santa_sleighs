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
const CELL = { tower: /^(tower|clock|hour|minute|pendulum|gear\d|climb\d+)$/, load: /^(beam|load|jaw)$/, south: /^(side_s|lift|drumwheel)$/, west: /^(side_w|turnL)$/, east: /^(side_e|turnR)$/ }, HOOKS = 6;
export function cells(A) { for (const n in A.parts) { let c = Object.keys(CELL).find(k => CELL[k].test(n)); if (/^hook/.test(n)) c = 'chain' + (n.slice(4) / HOOKS | 0); if (/^(side_|store_)/.test(n)) c ||= n; if (c) A.parts[n].userData.cell = c; } }
function culler(A) {
  const L = {}, F = new T.Frustum(), M = new T.Matrix4(), b = new T.Box3(), inv = new T.Matrix4(); for (const n in A.parts) { const c = A.parts[n].userData.cell; if (c) (L[c] ||= { parts: [], box: new T.Box3(), on: true }).parts.push(A.parts[n]); }
  A.root.updateWorldMatrix(true, true); inv.copy(A.root.matrixWorld).invert(); for (const c in L) for (const p of L[c].parts) { L[c].box.union(b.setFromObject(p).applyMatrix4(inv)); } for (const c in L) L[c].box.expandByScalar(c === 'load' ? 1.6 : .5);
  return (cam, all) => { cam.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(A.root.matrixWorld)); for (const c in L) { const l = L[c]; if (c.startsWith('chain')) { l.box.makeEmpty(); for (const p of l.parts) l.box.expandByPoint(p.position); l.box.min.y -= 1.6; l.box.expandByScalar(1.1); } const on = all || F.intersectsBox(l.box); if (on !== l.on) { l.on = on; for (const p of l.parts) p.visible = on; } } };
}
export function run(L) {
  let A = null, E = null, B = null, cull = null, first = 0, t0 = 0, wait = null; const W = { beat: 0, all: {}, sets: [], on: false }, v = new T.Vector3();
  // the street outside is not there while he is down here
  const out = S => { const L = S.scene.children, i = L.indexOf(S.road), j = L.indexOf(S.rim); return i < 0 ? [] : L.slice(i, j + 1); };
  async function fill() {
    const C = window.CORNER, S = C.S, { x: ox, y, z: oz } = A.root.position, o = { y, room: { ...ROOM, o: [ox, oz] }, beat: () => W.beat };
    for (const m of out(S)) m.visible = false; window.SHOP = W; W.C = await corner(S, ox + CORNER[0], oz + CORNER[1], CORNER[2], o); W.sets.push(W.C); Object.assign(W.all, W.C.all);
    for (const id in HANDS) { const [x, z, r] = HANDS[id], K = await corner(S, ox + x, oz + z, r, { ...o, at: { [id]: [0, 0, 0] } }); W.sets.push(K); Object.assign(W.all, K.all); } W.on = true;
  }
  // THE FIRST LOOK: he comes in, and the lens stands low behind him and looks up at all of it. It lasts until a thumb moves; then it is the ordinary camera again. W.first() = once more (for the ride down)
  W.first = () => { first = 0; }; const from = new T.Vector3();
  function look(dt) { const P = E.P; if (!first) { v.copy(P.pos).sub(A.root.position); if (Math.hypot(v.x - LIFT.x, v.z - LIFT.z) > 1.9 || Math.abs(v.y - LIFT.y) > .4) { first = -1; return; } from.copy(P.pos); } first += dt; if (P.pos.distanceTo(from) > .25) { first = -1; return; } const y = LIFT.y, tall = innerHeight > innerWidth; peek(E, tall ? [.45, y + 2.0, HZ - .2] : [1.15, y + 1.15, HZ - .2], tall ? [.30, y + 2.85, 8.3] : [.75, y + 2.05, 8.3], .06); }
  return { W, ready(a) { A = a; cull = culler(A); A.W = W; A.see = (eye, who) => { v.copy(who || eye).sub(A.root.position); return Math.abs(v.x) < HX && Math.abs(v.z) < HZ && v.y < TOP; }; B = beams(); A.root.add(B); meet(A, e => { E = e; }); wait = setInterval(() => { if (!window.CORNER?.H || !A.root.parent) return; clearInterval(wait); fill(); }, 60); },
    step(dt, t, p) { t0 += dt; const was = Math.floor(W.beat); W.beat = t0 * RATE; /* what one hears: a far works, the chain, the clock, every fourth beat the climbers' step */ if (dt) { A.hum('wk_hall', 1.1, .9); A.hum('wk_chain', .35, .45); if (Math.floor(W.beat) > was) { say(p.pendulum, 'wk_tick', .8, was % 2 ? .82 : .74, { reach: 7 }); if (was % 4 === 0) say(p.tower, 'wk_step', .22, .55, { reach: 6 }); } } hanging(p, L, W.beat, t0); if (window.CORNER?.H) cull(window.CORNER.H.cam, W.whole); if (E && first >= 0) look(dt); p.pendulum.rotation.z = .24 * Math.cos(W.beat * Math.PI); const s = Math.floor(W.beat) / RATE; p.minute.rotation.z = -(s / 60) * .6 - 2.1; p.hour.rotation.z = -(s / 720) - .9; for (const K of W.sets) K.step(dt, t); } };
}
