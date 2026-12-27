// Home-made contraptions in the main street (street.html, ?machines=0 without them; docs/VISION.md, THE MACHINES). Another one: a line in LIST: set, thing, x, z, degrees, { size, and what the thing itself wants }.
// What needs Santa himself has A.hear(H, dt, busy): busy = a monster is about, then nothing plays.
import * as T from 'three';
import { make, place } from '../kit.js'; import { U } from '../../pieces/corner/look.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const LIST = [['street', 'lamp_listens', 2.2, -3.05, 0], ['street', 'shoveler', 3.85, -15, -90, { size: 1.5 }], ['street', 'crossing', -1.15, -24.4, 24, { size: 1.7, stripes: { yaw: 24 * Math.PI / 180, k: 1.7, x: -.55 } }], ['street', 'letterbox', 2.9, -28, -60, { size: 1.15 }]];
// the walk of the start (?start=1) comes past the crossing's machine: there it stands further down the street, or its box hangs before the camera right after the tap
const AWAY = { crossing: [-1.15, -9.5] };
export async function machines(S, H, cam) { const walk = new URLSearchParams(location.search).has('start');
  const all = []; for (const [set, id, x0, z0, a, opt = {}] of LIST) { const [x, z] = walk && AWAY[id] || [x0, z0]; const A = await make(set, id, opt).catch(e => console.warn(id, e)); if (!A) continue; A.root.scale.setScalar(opt.size || 1); place(S, A, x, z, a * Math.PI / 180); A.settle?.(S); A.step(0, 0); all.push(A); }
  const C = H.C, turn = C.turn, w = new T.Vector3(); let t = 0, his = 0, who = null, sp = 0; C.turn = I => { if (Math.abs(I.yaw) > .002) his = 2.5; turn(I); };
  // while one of them is busy the camera goes a little to the side, so that his back is not in front of it: A.show() = { x, z: what to look at (its own axes), by: how far, radians }. Whoever turns the camera himself is left alone
  function aside(dt) { his -= dt; const P = H.P.pos; let A = null, s = null; for (const a of all) { const q = a.show?.(); if (q && Math.hypot(P.x - a.root.position.x, P.z - a.root.position.z) < 9) { A = a; s = q; } } let want = 0; if (A) { w.set(s.x, 0, s.z); A.root.localToWorld(w); const off = wrap(Math.atan2(P.x - w.x, P.z - w.z) - C.yaw), g = A === who?.A ? who.g : off < 0 ? -1 : 1; if (his <= 0 && Math.abs(off) < 1.1) { who = { A, g }; const miss = s.by - off * g; if (miss > .02) want = -g * Math.min(.55, miss * 2.2); } } else who = null; sp += (want - sp) * (1 - Math.exp(-4 * dt)); if (Math.abs(sp) > .004 && his <= 0) turn({ yaw: sp * dt, pitch: 0 }); }
  return { all, step(dt) { t += dt; const P = H.P.pos, busy = (S.foes || []).some(f => f.alive !== false && f.pos && Math.hypot(f.pos.x - P.x, f.pos.z - P.z) < 20);
    for (const A of all) { const d = Math.hypot(P.x - A.root.position.x, P.z - A.root.position.z); if (d > 16 && !A.moving) continue; A.hear?.(H, dt, busy); A.step(dt, t); A.lit?.(); A.stops?.(); A.bumps?.(H.P, dt); } aside(dt); } };
}
// the listening lamp alone, for the opening. It loads after the start and is put there while the title stands (there it is a thin line between the pole and the wires) or, if he was quicker, in a moment when the camera does not see the place: never before his eyes.
// step(dt, title, may) every frame: may = it is allowed to listen. dark() gives its light back to the street, the lamp stays
export async function lone(S, H, cam, x, z, yaw = 0) {
  const A = await make('street', 'lamp_listens'), ball = new T.Sphere(new T.Vector3(x, 2.4, z), 2.6), F = new T.Frustum(), m = new T.Matrix4(); let out = false, t = 0, mine = [];
  const seen = () => F.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(ball);
  return { A, get out() { return out; }, dark() { for (const i of mine) U.uP.value[i].set(-99, 0, 0, 1); mine = []; A.lit = null; },
    step(dt, title, may) { if (!out) { if (!title && seen()) return; const free = U.uP.value.map((p, i) => p.x < -90 ? i : -1); place(S, A, x, z, yaw); mine = free.filter(i => i >= 0 && U.uP.value[i].x > -90); out = true; } t += dt; A.hear(H, dt, !may); A.step(dt, t); A.lit?.(); A.bumps?.(H.P, dt); } };
}
