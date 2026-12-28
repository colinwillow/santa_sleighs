// EMPTYING IT: he holds its mouth down into an opening with his left hand, heaves its belly up with the right and shakes it until nothing comes any more (garage/chute.js). Used by index.js only (K.tip).
//   T_: seconds: turned to it and the mouth in it, the belly is up, it runs out, over.  beat: shakes per second, hop: how far each one throws the belly up, long: from his fist to the middle of the belly (full, empty)
import * as T from 'three'; import { act } from '../../pieces/corner/santa/act/act.js';
export const TIP = { set: .46, up: .86, out: 3.05, end: 3.45, beat: 3.4, hop: .10, long: [.62, .56], hold: 12, grav: .30 };
// at: see tipper(); in: how far his palm lies from the middle of the belly, in his axes (left, up, ahead)
export const MOVE = { at: [[0, .12], [.34, .20], [.86, .45], [2.98, .45], [3.34, .16], [9, .16]], shake: .06, in: [.20, .02, .02] };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function tipper(H, A, C) {
  const { P, B } = H, a = V(), b = V(), c = V(), pm = V(), R = { on: false, t: 0, u: 0, goal: V(), was: V(), fist: V(), down: V() }; let J = null, free = false;
  const own = (x, y, z, o) => { const s = Math.sin(P.yaw), k = Math.cos(P.yaw); return o.set(x * k + z * s, y, -x * s + z * k); };
  // j = what K.tip got, fist: where his fist is, dir: which way the mouth looks, belly: where its middle is, fill: how full
  R.go = j => { J = { ...j, y0: P.yaw, p0: P.pos.clone() }; J.fist = j.fist.clone(); J.dir = j.dir.clone(); J.belly = j.belly.clone(); J.down = j.down.clone().normalize(); R.on = true; R.t = R.u = 0; LEFT.forEach((o, i) => from[i].copy(o.quaternion)); R.fill0 = j.full; R.empty = j.empty ?? .04; R.goal.copy(J.belly); R.was.copy(J.belly); free = false; J.poured = false; };
  const pouring = () => R.on && R.t > TIP.up && R.t < TIP.out; Object.defineProperty(R, 'pouring', { get: pouring });
  // he comes to it, before his pose. push = his thumb is off the middle: the first new push ends it
  R.before = dt => { R.t += dt; const e = sm(R.t, 0, TIP.set), t = Math.atan2(Math.sin(J.yaw - J.y0), Math.cos(J.yaw - J.y0)); P.yaw = J.y0 + t * e; P.pos.x = J.p0.x + (J.stand.x - J.p0.x) * e; P.pos.z = J.p0.z + (J.stand.z - J.p0.z) * e; P.vel.x = P.vel.z = 0; if (pouring() && !J.poured) { J.poured = true; J.pour?.(); } R.u = Math.min(1, Math.max(0, (R.t - TIP.up) / (TIP.out - TIP.up))); return R.u; };
  R.pushed = push => { if (!push) free = true; return push && free; };
  R.end = () => { R.on = false; return J; };
  // his arms: a recorded move (the library's Throw_In on his body, act/three/pour.json, left and right swapped): both hands take a load from the hip up in front of him. MOVE: [second here, second of the take]; pouring he goes the last bit up and down again. The bag hangs on his hands, not his hands on the bag (Colin, Dec 27: "his right arm, because it's being procedurally oriented, goes all the way through his body")
  let clip = null; act(H.M, 'pour', true).then(a => clip = a, () => {}); const take = () => { const L = MOVE.at; let i = 1; while (i < L.length - 1 && R.t > L[i][0]) i++; const [t0, x0] = L[i - 1], [t1, x1] = L[i]; return x0 + (x1 - x0) * sm(R.t, t0, t1) + (pouring() ? MOVE.shake * Math.max(0, Math.sin(R.t * TIP.beat * 6.283)) ** 2 : 0); };
  // over: his left arm eases from the opening into the drag, from where it was. Every frame after his pose
  const LEFT = ['Arm', 'ForeArm', 'Hand'].map(n => B.bones['mixamorig_Left' + n]), last = LEFT.map(() => new T.Quaternion()), from = LEFT.map(() => new T.Quaternion()); let left = 0; R.after = dt => { if (left <= 0) return; left -= dt; const u = sm(left / .32); LEFT.forEach((o, i) => o.quaternion.slerp(last[i], u)); LEFT[0].updateMatrixWorld(true); };
  // every frame, before his pose
  R.run = dt => { if (!clip) return; if (R.on) { if (!clip.on) clip.go(); if (R.t > TIP.out + .27) clip.stop(); else clip.t = take() - dt; } else if (clip.on) clip.stop(); clip.run(dt); };
  // fist, the way the mouth looks, the middle of the belly. Only the left hand is led, the last few inches to the opening
  R.pose = dt => { const X = TIP, e = sm(R.t, .30, X.up - .08), back = 1 - sm(R.t, X.out + .15, X.end); A.fist('Left', R.fist); a.copy(J.at); a.y += .02 * (pouring() ? Math.max(0, Math.sin(R.t * X.beat * 6.283)) ** 2 : 0); R.off = R.t > X.up ? a.distanceTo(R.fist) : 0; R.fist.lerp(a, e); A.thumb('Left', pm); own(0, 1, .35, a); pm.lerp(a, e).normalize(); A.reach('Left', R.fist, pm, null, null, sm(R.t, .28, .48)); A.grab('Left', 1); { const u = 1 - sm(R.t, 0, .32); LEFT.forEach((o, i) => { if (u > 0) o.quaternion.slerp(from[i], u); last[i].copy(o.quaternion); }); LEFT[0].updateMatrixWorld(true); left = .32; A.fist('Left', R.fist); }
    // from his fist to his right palm lies the bag
    const l = sm(R.t, .10, .50) * back, long = J.long || X.long; A.rig.at('Right', 'palm', a); own(...MOVE.in, b); a.add(b).sub(R.fist).normalize(); R.down.copy(J.dir).lerp(b.copy(a).negate(), l); if (R.down.lengthSq() < .01) own(.5, -.5, .5, R.down); R.down.normalize();
    R.was.copy(R.goal); a.multiplyScalar(long[0] + (long[1] - long[0]) * R.u).add(R.fist); R.goal.lerpVectors(J.belly, a, l); own(.35 * Math.sin(l * Math.PI), 0, .10 * Math.sin(l * Math.PI), b); R.goal.add(b); B.root.updateMatrixWorld(true); };
  return R;
}
