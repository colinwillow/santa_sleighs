// A real blow on a door with a room behind it: it flies open with a bang, off its upper hinge, and stays hanging crooked, the lower corner on the floor. From inside it flies outwards.
//   burst(A, { part: 'door', act: 'open' })   once, in ready(A), after touch(A, ...).   A.burst is true from then on; the hand button on it goes away (can: () => !A.burst)
//   hard   = how hard the blow has to be (2 = his fist); a softer one makes it jump in its frame
//   wide   = how far it opens, tilt = how crooked it hangs (radians)
// What the asset had as A.strike before still gets every blow that is not on the door.
import * as T from 'three';
import { addSounds, say } from './sound.js';
import { bounds } from './houses/touch.js';
addSounds('burst', { one: { bu_break: ['ms_woodbreak'], bu_wood: ['br_wood_1', 'br_wood_2', 'br_wood_3'], bu_fall: ['br_woodfall_1', 'br_woodfall_2'] } });
const inv = new T.Matrix4(), v = new T.Vector3(), d1 = new T.Vector3(), WOOD = [0x8a5a34, 0xb98552, 0x5b3a24].map(c => new T.Color(c)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function burst(A, { part = 'door', act = 'open', hard = 2, wide = 1.75, tilt = .13 } = {}) {
  const D = A.parts[part]; if (!D || !A.state[act]) return; A.root.updateMatrixWorld(true);
  const shut = D.rotation.y, home = D.position.clone(), box = bounds(A, D).expandByVector(new T.Vector3(.3, .3, .5)), b = new T.Box3(), k = new T.Box3();
  inv.copy(D.matrixWorld).invert(); D.traverse(m => { if (m.isMesh && !m.userData.packed && !m.geometry.isInstancedBufferGeometry && m.geometry.attributes.position?.count) { m.geometry.computeBoundingBox(); b.union(k.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(inv)); } });
  const right = b.max.x > -b.min.x, W = right ? b.max.x : -b.min.x, out = new T.Vector3(0, 0, 1).applyQuaternion(D.getWorldQuaternion(new T.Quaternion())), own = A.strike, step = A.step, st = A.state[act];
  // ang: how far it is open, w: how fast; lean: how far it has come off the upper hinge
  let on = false, ang = 0, w = 0, goal = 0, lean = 0, lw = 0, jump = 0, fell = false;
  A.strike = function (force, side, o) {
    if (o?.p && D.visible !== false && !A.burst && st.k < .5) { v.copy(o.p).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); if (box.containsPoint(v)) {
      const F = window.ARM?.F, n = d1.copy(o.d).negate().setY(.25).normalize().clone();
      if (force < hard) { jump = 1; say(A.root, 'bu_wood', .5, 1.2); return false; }
      A.burst = on = true; ang = 0; st.to = st.k = 1; out.set(0, 0, 1).transformDirection(D.matrixWorld);
      const s = (o.d.dot(out) < 0 ? 1 : -1) * (right ? 1 : -1); goal = s * wide; w = s * (13 + 2 * Math.min(4, force)); lw = 1.5;
      say(A.root, 'bu_break', 1, .9); say(A.root, 'bu_wood', 1, .7); F?.spray?.(o.p.clone(), 16, WOOD, .06, 4.2, n, 2.2); return true; } }
    if (own) return own.call(A, force, side, o);
    // nothing of its own: the way every house answers
    const F = window.ARM?.F, mine = A.strike; if (F?.shake && o) { A.strike = null; try { F.shake(A, null, force, o.p, o.d, o.kind); } finally { A.strike = mine; } } return false; };
  A.step = function (dt, t) { step.call(A, dt, t);
    if (!on) { if (jump > 0) { jump = Math.max(0, jump - dt * 3.2); D.rotation.y = shut + (right ? 1 : -1) * .05 * jump * Math.abs(Math.sin(jump * 22)); if (!jump) D.rotation.y = shut; } return; }
    const n = Math.max(1, Math.ceil(dt / .008)), e = dt / n;
    for (let i = 0; i < n; i++) { ang += w * e; if ((ang - goal) * Math.sign(goal) > 0) { if (!fell) { fell = true; say(A.root, 'bu_fall', .9, .95); } ang = goal; w *= -.34; } w += (goal - ang) * 26 * e; w *= Math.exp(-2.6 * e); lw += ((tilt - lean) * 150 - lw * 7) * e; lean += lw * e; }
    // turned round the corner that stands on the floor, so it never goes into it
    const c = clamp(lean, 0, .3); D.rotation.set(0, shut + ang, right ? -c : c); D.position.set(home.x, home.y + Math.sin(c) * W * .92, home.z); };
}
