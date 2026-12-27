// EMPTYING IT: he holds its mouth down into an opening with his left hand, heaves its belly up with the right and shakes it until nothing comes any more (garage/chute.js). Used by index.js only (K.tip).
//   T_: seconds: turned to it and the mouth in it, the belly is up, it runs out, over.  beat: shakes per second, hop: how far each one throws the belly up, long: from his fist to the middle of the belly (full, empty)
import * as T from 'three';
export const TIP = { set: .46, up: .86, out: 3.05, end: 3.45, beat: 3.4, hop: .10, long: [.62, .56], hold: 12, grav: .30 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function tipper(H, A, C) {
  const { P, B } = H, a = V(), b = V(), c = V(), pm = V(), fi = V(), R = { on: false, t: 0, u: 0, goal: V(), was: V(), fist: V(), down: V() }; let J = null, free = false;
  const own = (x, y, z, o) => { const s = Math.sin(P.yaw), k = Math.cos(P.yaw); return o.set(x * k + z * s, y, -x * s + z * k); };
  // j = what K.tip got, fist: where his fist is, dir: which way the mouth looks, belly: where its middle is, fill: how full
  R.go = j => { J = { ...j, y0: P.yaw, p0: P.pos.clone() }; J.fist = j.fist.clone(); J.dir = j.dir.clone(); J.belly = j.belly.clone(); J.down = j.down.clone().normalize(); R.on = true; R.t = R.u = 0; R.fill0 = j.full; R.empty = j.empty ?? .04; R.goal.copy(J.belly); R.was.copy(J.belly); free = false; J.poured = false; };
  const pouring = () => R.on && R.t > TIP.up && R.t < TIP.out; Object.defineProperty(R, 'pouring', { get: pouring });
  // he comes to it, before his pose. push = his thumb is off the middle: the first new push ends it
  R.before = dt => { R.t += dt; const e = sm(R.t, 0, TIP.set), t = Math.atan2(Math.sin(J.yaw - J.y0), Math.cos(J.yaw - J.y0)); P.yaw = J.y0 + t * e; P.pos.x = J.p0.x + (J.stand.x - J.p0.x) * e; P.pos.z = J.p0.z + (J.stand.z - J.p0.z) * e; P.vel.x = P.vel.z = 0; if (pouring() && !J.poured) { J.poured = true; J.pour?.(); } R.u = Math.min(1, Math.max(0, (R.t - TIP.up) / (TIP.out - TIP.up))); return R.u; };
  R.pushed = push => { if (!push) free = true; return push && free; };
  R.end = () => { R.on = false; return J; };
  // fist, the way the mouth looks, the middle of the belly; both hands
  R.pose = dt => { const X = TIP, e = sm(R.t, .05, X.set), l = sm(R.t, .16, X.up), beat = pouring() ? Math.max(0, Math.sin(R.t * X.beat * 6.283)) ** 2 : 0; R.fist.lerpVectors(J.fist, J.at, e); own(.22 * Math.sin(e * Math.PI), 0, .10 * Math.sin(e * Math.PI), a); R.fist.add(a); R.fist.y += .018 * beat; R.down.copy(J.dir).lerp(J.down, e); if (R.down.lengthSq() < .01) own(.5, -.5, .5, R.down); R.down.normalize();
    // the belly goes round his left side, never through him
    R.was.copy(R.goal); a.copy(R.fist).addScaledVector(J.down, -((J.long || X.long)[0] + ((J.long || X.long)[1] - (J.long || X.long)[0]) * R.u)); own(-.05, 0, -.06, b); a.add(b); a.y += X.hop * beat; R.goal.lerpVectors(J.belly, a, l); own(.55 * Math.sin(l * Math.PI), .05 * Math.sin(l * Math.PI), 0, b); R.goal.add(b);
    const back = 1 - sm(R.t, X.out + .15, X.end); own(.12, 1, .10, a); own(.55, -.1, .8, fi); own(1, -.5, -.2, c); A.reach('Left', R.fist, a, fi, c, 1); A.grab('Left', 1);
    // the right one under the belly, on his side of it
    const k = sm(R.t, .30, X.up) * back; if (k > .004) { C.ring(9, a); own(-.17, -.16, -.13, b); a.add(b); a.y = Math.min(a.y, P.y + 1.58); own(.45, .75, .55, pm).normalize(); own(.35, .75, .35, fi); A.rig.hand('Right', a, { at: 'palm', palm: pm, fingers: fi, k, lean: .12 }); } B.root.updateMatrixWorld(true); };
  return R;
}
