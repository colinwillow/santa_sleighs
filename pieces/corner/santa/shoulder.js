// HE PUTS HIS HIP INTO IT (Colin, Dec 27, the doors: assets/swingdoor.js). Additive on whatever his legs and arms are doing: his right side goes ahead (the sack hangs on his left), hip first, the shoulder with it, his head keeps looking where he goes. The thumb stays in control all the time.
//   const Z = shoulder(B);  before the pose: Z.undo()   after it: Z.step(dt, P)    P.shove = { k: 0..1, yaw: which way he pushes }, asked for anew in every frame
// Never the Mixamo "Shoulder" joints.
import { Quaternion, Vector3 } from 'three';
// turn: his right side ahead, lean: into it, dip: down to the right; radians, spread over the bones. ahead: metres his hips go forward. quick: per second in, slow: per second out
export const HIP = { turn: { Hips: .34, Spine: .16, Spine1: .14, Neck: -.36, Head: -.22 }, lean: { Hips: .1, Spine: .07, Spine1: .07, Neck: -.12 }, dip: { Hips: -.05, Spine: .12, Spine1: .08, Neck: -.12 }, ahead: .07, quick: 26, slow: 7,
  // the arms while he does it: which way upper arm and forearm point [ahead, to his right, up]; the right fist is pulled in to the shoulder, the left stays behind. A hand that holds something (the sack, a gun) is set afterwards by whoever holds it
  arms: { Right: [[-.38, .3, -.88], [.16, -.1, .98]], Left: [[-.5, -.12, -.85], [.2, .25, -.8]] } };
const Y = new Vector3(0, 1, 0), f = new Vector3(), r = new Vector3(), q = new Quaternion(), p = new Quaternion(), i = new Quaternion(), o = new Vector3(), g = new Vector3(), a = new Vector3(), c = new Vector3(), o4 = new Quaternion();
export function shoulder(B) {
  const J = Object.entries(HIP.arms).flatMap(([s, w]) => [['Arm', 'ForeArm'], ['ForeArm', 'Hand']].map(([n, m], i) => ({ b: B.bones[`mixamorig_${s}${n}`], to: B.bones[`mixamorig_${s}${m}`], w: w[i], q: new Quaternion() }))).filter(e => e.b && e.to), L = [...new Set([...Object.keys(HIP.turn), ...Object.keys(HIP.lean), ...Object.keys(HIP.dip)])].map(n => ({ n, b: B.bones['mixamorig_' + n], q: new Quaternion() })).filter(e => e.b), hips = B.bones.mixamorig_Hips, was = new Vector3(); let k = 0, on = false;
  return { get k() { return k; }, undo() { if (!on) return; on = false; for (const e of L) e.b.quaternion.copy(e.q); for (const e of J) e.b.quaternion.copy(e.q); hips.position.copy(was); },
    step(dt, P) { const to = P.grounded ? P.shove?.k || 0 : 0; if (P.shove) P.shove.k = 0; if (dt > 0) k += (to - k) * (1 - Math.exp(-(to > k ? HIP.quick : HIP.slow) * dt)); if (k < .004) { k = 0; return; } on = true; was.copy(hips.position); for (const e of L) e.q.copy(e.b.quaternion); for (const e of J) e.q.copy(e.b.quaternion);
      f.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); r.set(-f.z, 0, f.x); B.root.updateMatrixWorld(true);
      hips.parent.getWorldQuaternion(p); const s = hips.parent.getWorldScale(o).x || 1; o.copy(f).multiplyScalar(HIP.ahead * k / s).applyQuaternion(p.invert()); hips.position.add(o);
      // about the world's axes, from the hips up: each bone is turned in front of what it has already
      for (const { n, b } of L) { b.parent.updateWorldMatrix(false, false); b.parent.getWorldQuaternion(p); i.copy(p).invert(); q.setFromAxisAngle(Y, (HIP.turn[n] || 0) * k); b.quaternion.premultiply(p).premultiply(q); q.setFromAxisAngle(r, -(HIP.lean[n] || 0) * k); b.quaternion.premultiply(q); q.setFromAxisAngle(f, (HIP.dip[n] || 0) * k); b.quaternion.premultiply(q).premultiply(i); b.updateWorldMatrix(false, false); }
      const u = Math.min(1, k * 1.15); for (const { b, to, w } of J) { b.updateWorldMatrix(true, false); to.updateWorldMatrix(false, false); a.setFromMatrixPosition(b.matrixWorld); c.setFromMatrixPosition(to.matrixWorld).sub(a).normalize(); g.copy(f).multiplyScalar(w[0]).addScaledVector(r, w[1]); g.y = w[2]; g.normalize(); b.parent.getWorldQuaternion(p); i.copy(p).invert(); q.setFromUnitVectors(c, g); o4.identity().slerp(q, u); b.quaternion.premultiply(p).premultiply(o4).premultiply(i); }
      B.root.updateMatrixWorld(true); } };
}
