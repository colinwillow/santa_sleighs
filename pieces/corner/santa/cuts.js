// NO JOINT JUMPS (Dec 26). Many hands pose him: clips, cars, stools, the sack. Where one hands over to the next, or a clip runs at four times its speed, a knee or an arm could turn 90 degrees from one picture to the next. This sees such a cut and leads him over from where he was, in about a tenth of a second.
// Everything else stays exactly as it was made: a joint that moves smoothly, however fast, is not touched. Blows, being hit and aiming keep their snap (on = false).
//   const CU = cuts(B);   CU.undo() before the pose of the frame;   CU.step(dt, on) after it, before the arms are kept out of his belly (belly.js)
import * as T from 'three';
// jump: radians a joint is off from where it was heading, turn: radians it turns at all in one frame, before it counts as a cut; soft: per second, how fast the old pose lets go; hop, far: metres his hips are off: less is not a cut, more is another place
export const CUTS = { jump: .4, turn: .6, soft: 16, hop: .09, far: 1.1 };
const NAMES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['Left', 'Right'].flatMap(s => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(n => s + n))];
export function cuts(B) {
  const Q = () => new T.Quaternion(), V = () => new T.Vector3(), J = NAMES.map(n => B.bones['mixamorig_' + n]).filter(Boolean).map(b => ({ b, now: Q(), was: Q(), vel: Q(), off: Q(), raw: Q(), set: Q(), on: false, laid: false })), hips = J[0], ONE = Q(), q = Q(), p = Q(), h = V(), hw = V(), hv = V(), ho = V(), h0 = V(), h1 = V(), v = V(), m = new T.Matrix4(); let seen = 0, dt0 = 1 / 60, hopping = false, moved = false, leapt = false;
  // q to the power k, the short way round
  const part = (o, k) => { if (o.w < 0) o.set(-o.x, -o.y, -o.z, -o.w); const s = Math.hypot(o.x, o.y, o.z); if (s < 1e-6) return o.identity(); const a = Math.atan2(s, o.w) * k, c = Math.sin(a) / s; return o.set(o.x * c, o.y * c, o.z * c, Math.cos(a)); };
  const R = { count: 0, hops: 0, on: true, undo() { for (const j of J) if (j.laid) { j.laid = false; if (j.b.quaternion.equals(j.set)) j.b.quaternion.copy(j.raw); } if (moved) { moved = false; if (hips.b.position.equals(h1)) hips.b.position.copy(h0); } },
    step(dt, on = true) { if (!(dt > 0) && !seen) return; const go = on && R.on, k = Math.exp(-CUTS.soft * dt), r = dt > 0 ? Math.min(3, dt / dt0) : 0; hips.b.parent.updateWorldMatrix(true, false); hips.b.parent.matrixWorld.decompose(v, p, h); h.copy(hips.b.position).applyMatrix4(hips.b.parent.matrixWorld);
      v.copy(h).sub(hw); const away = v.length() > CUTS.far + 14 * dt; if (away) seen = 0; if (dt > 0) { if (seen > 1) { v.addScaledVector(hv, -dt); if (go && v.length() > CUTS.hop) { ho.sub(v); hopping = true; R.hops++; leapt = !leapt; } else leapt = false; } /* the leap itself is no speed */ if (seen > 0 && !leapt) hv.copy(h).sub(hw).divideScalar(dt); hw.copy(h); }
      if (!go || !seen) { ho.set(0, 0, 0); hopping = false; }
      if (hopping) { ho.multiplyScalar(k); if (ho.length() < .002) { hopping = false; ho.set(0, 0, 0); } else { h0.copy(hips.b.position); hips.b.position.copy(h).add(ho).applyMatrix4(m.copy(hips.b.parent.matrixWorld).invert()); h1.copy(hips.b.position); moved = true; } }
      for (const j of J) { /* the hips in the world, because what carries him changes too; all the others against their parent */ const root = j === hips; j.raw.copy(j.b.quaternion); j.now.copy(j.raw); if (root) j.now.premultiply(p);
        if (dt > 0) { if (seen > 1 && go) { /* off: from where it is now to where it was shown */ q.copy(j.vel); part(q, r).multiply(j.was); if (j.now.angleTo(q) > CUTS.jump && j.now.angleTo(j.was) > CUTS.turn) { j.off.multiply(j.was).multiply(q.copy(j.now).invert()).normalize(); j.on = true; R.count++; j.vel.identity(); } else j.vel.copy(j.was).invert().premultiply(j.now); } else if (seen) j.vel.copy(j.was).invert().premultiply(j.now); else j.vel.identity(); j.was.copy(j.now); }
        if (!go || !seen) { j.on = false; j.off.identity(); } if (!j.on) continue; part(j.off, k); if (j.off.angleTo(ONE) < .004) { j.on = false; j.off.identity(); continue; } j.b.quaternion.copy(j.off).multiply(j.now); if (root) j.b.quaternion.premultiply(q.copy(p).invert()); j.b.quaternion.normalize(); j.set.copy(j.b.quaternion); j.laid = true; }
      if (dt > 0) { seen = Math.min(9, seen + 1); dt0 = dt; } } };
  return R;
}
