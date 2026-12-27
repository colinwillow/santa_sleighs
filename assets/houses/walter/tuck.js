// His left arm hangs over the edge of the couch, right where Santa stands between couch and table: it went through Santa's leg. When Santa comes near, he draws it up onto his belly in his sleep; when Santa is gone it sinks down again.
//   const TU = tuck(Z, X);  TU.undo() before Walter's step;  TU.step(dt, me) after it
import * as T from 'three';
import { limbs } from '../../home/limbs.js';
// near, far: metres between Santa and the hand, there he draws it up, there he lets it sink; up, down, wake: seconds; belly: where the hand lies, seen from the couch's middle; pole: where the elbow points
export const TUCK = { near: 1.35, far: 1.7, hang: [.58, .66], up: .55, down: 1.4, wake: .35, belly: [.30, .845, .10], lift: .16 };
export function tuck(Z, X) {
  const L = limbs(Z.p.B), bones = ['LeftArm', 'LeftForeArm', 'LeftHand'].map(n => Z.p.B.bones['mixamorig_' + n]), was = bones.map(b => b.quaternion.clone()), held = bones.map(b => b.quaternion.clone()), K = TUCK, to = new T.Vector3(), pole = new T.Vector3(), DOWN = new T.Vector3(0, -1, 0), sm = x => x * x * (3 - 2 * x); let u = 0, on = false, dirty = false;
  return { get k() { return u; }, undo() { if (dirty) bones.forEach((b, i) => b.quaternion.copy(was[i])); dirty = false; },
    step(dt, me) { const p = Z.p, d = Math.hypot(me.x - p.pos.x - K.hang[0], me.z - p.pos.z - K.hang[1]); on = Z.asleep && !Z.side && d < (on ? K.far : K.near); u = Math.min(1, Math.max(0, u + (on ? dt / K.up : -dt / (Z.asleep ? K.down : K.wake)))); if (u <= 0) return; const k = sm(u); bones.forEach((b, i) => was[i].copy(b.quaternion)); dirty = true;
      // he wakes: the arm goes from where it lies into the clip, it no longer reaches for the couch
      if (!Z.asleep) { bones.forEach((b, i) => b.quaternion.slerp(held[i], k)); return; }
      to.set(p.pos.x + K.belly[0], K.belly[1] + K.lift * Math.sin(Math.PI * k), p.pos.z + K.belly[2]); L.arm('Left', X.home.localToWorld(to), k, false, { palm: DOWN, pole: pole.set(.1, .25, 1).normalize().transformDirection(X.home.matrixWorld), own: true }); bones.forEach((b, i) => held[i].copy(b.quaternion)); } };
}
