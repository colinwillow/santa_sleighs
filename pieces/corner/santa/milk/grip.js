// A BOTTLE IN HIS HAND, once for everybody (opening, swigs, snow-sitting, the thrown one).
//   const G = gripper(B, 'Right');
//   G.wrap(top, foot, radius, k)       only the fingers: every joint is laid on the glass where it is. top, foot = two points in the world on the bottle's middle line, radius(m) = its half thickness m metres above the foot
//   const H = bottleGrip(B, bottle, { profile, neck, belly, top, base });  H.step(e, k, f)   after the pose of the frame, every frame: e 0 = hanging by the neck, 1 = round the belly at his lips. k: how much his arm gives way so that it hangs, f: how much his fingers close (0 while a clip leads the arm)
import * as T from 'three';
import { holder } from '../../../../assets/sack/hold.js';
import { rig } from '../rig.js';
import { fist as closed } from '../fist.js';
const V = (x, y, z) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x));
// how thick finger and thumb are on the side of the bone that touches, and how far the skin of the palm lies in front of the knuckles, BULGE: the ball of the thumb gives thick things a bit more room; all as a part of the length of his palm (wrist to middle knuckle)
const FLESH = [.205, .19, .17], THUMB = [.23, .21, .20], PALM = .40, AHEAD = .06, CLOSE = .13, BULGE = .16;
// hanging: SLANT = the neck runs across the palm this steeply; the elbow gives so much at most until the bottle hangs, the wrist stays in the line of the forearm (Colin: never kinked); TWIST = the forearm turns so far at most, IN = the thumb looks that much towards him; OUT = its bottom that much outwards and back
const SLANT = 1.0, ELBOW = .85, TWIST = 1.2, IN = .1, OUT = .20, REAR = .10;
// the glove's hold from above, in lengths of the first finger's first bone: how far down the fingers, out of the palm and to the thumb the neck lies, and how much it leans (radians, a quarter turn = along the fingers)
const HANG = { down: 1.05, out: .55, side: .30, tilt: 1.42 };
export function radius(P) { return m => { if (m <= P[0][1]) return P[0][0]; for (let i = 1; i < P.length; i++) if (m <= P[i][1]) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; return y1 > y0 ? r0 + (r1 - r0) * (m - y0) / (y1 - y0) : Math.max(r0, r1); } return P[P.length - 1][0]; }; }
export function gripper(B, side = 'Right', A = holder(B)) {
  const F = A.arms[side], a = V(), b = V(), u = V(), w = V(), n = V(), m = V(), q = new T.Quaternion(), qp = new T.Quaternion(), r = new T.Quaternion(), at = (o, x) => o.setFromMatrixPosition(x.matrixWorld);
  const turn = (o, x, k) => { if (k < 1) x.slerp(q.identity(), 1 - k); o.parent.getWorldQuaternion(qp); o.quaternion.premultiply(q.copy(qp).invert().multiply(x).multiply(qp)); o.updateMatrixWorld(true); };
  // u thumb side, w along the fingers, n out of the palm, m between the middle knuckles, size = length of the palm
  const G = { A, F, u, w, n, m, size: 0, glove: null, read() { at(a, F.hand); at(u, F.f.Index[0]).sub(at(b, F.f.Pinky[0])).normalize(); at(w, F.f.Middle[0]).sub(a); G.size = w.length() * (B.W?.palm || 1); w.addScaledVector(u, -w.dot(u)).normalize(); n.crossVectors(u, w).multiplyScalar(F.side).normalize(); at(m, F.f.Middle[0]).add(at(b, F.f.Ring[0])).multiplyScalar(.5); return G; }, turn, at };
  // one finger round the bottle: way 1 = over the top like the fingers, -1 = the other way round like the thumb
  function chain(L, way, flesh, S, foot, d, len, rad, k, mid) { const e1 = V(), e2 = V(), p = V(), to = V(), dir = V(), J = L.filter(Boolean); e1.copy(n).multiplyScalar(-1).addScaledVector(d, n.dot(d)).normalize(); e2.copy(w).addScaledVector(d, -w.dot(d)).normalize(); let last = 0;
    J.forEach((o, i) => { const next = J[i + 1]; at(p, o); if (next) { at(to, next); last = to.distanceTo(p); dir.subVectors(to, p); } else { at(a, J[i - 1]); dir.subVectors(p, a); last *= .8; } dir.normalize(); const Lg = last; a.subVectors(p, foot); let h = a.dot(d); const x = a.dot(e1), y = a.dot(e2), R1 = Math.hypot(x, y) + 1e-6;
      // the next joint: so far round that the bone lies on the glass with its flesh, and a little closer to its neighbours
      const h1 = h + (mid - h) * CLOSE, up = Math.max(-Lg * .5, Math.min(Lg * .5, h1 - h)), flat = Math.sqrt(Lg * Lg - up * up), touch = rad(Math.max(0, Math.min(len, h1))) + flesh[Math.min(i, 2)] * S, R2 = next ? Math.hypot(touch, flat * .5) : touch * 1.04, c = Math.max(-1, Math.min(1, (R1 * R1 + R2 * R2 - flat * flat) / (2 * R1 * R2))), turnBy = Math.acos(c) * way, f = Math.atan2(y, x) + turnBy, X = Math.cos(f) * R2 - x, Y = Math.sin(f) * R2 - y, l = Math.hypot(X, Y) || 1;
      b.copy(e1).multiplyScalar(X / l * flat).addScaledVector(e2, Y / l * flat).addScaledVector(d, up).normalize(); r.setFromUnitVectors(dir, b); turn(o, r, k); }); }
  // no finger ever jumps: QUICK radians a second at most from one frame to the next. G.dt = length of the frame (whoever knows it sets it)
  const QUICK = 7, joints = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].flatMap(x => F.f[x]).filter(Boolean), had = joints.map(() => null); G.dt = 1 / 60;
  const calm = () => joints.forEach((o, i) => { const p = had[i]; if (p) { const w = p.angleTo(o.quaternion), m = QUICK * G.dt; if (w > m) o.quaternion.copy(q.copy(p).slerp(o.quaternion, m / w)); } (had[i] ||= new T.Quaternion()).copy(o.quaternion); });
  // Santa's gloves: fist.js closes them, worked out in the hand's own space and kept
  const FI = B.W?.palm ? closed(B, side) : null, inv = new T.Matrix4(); G.glove = FI;
  G.wrap = (top, foot, rad, k = 1) => { if (k <= 0) return; G.read(); if (FI) { F.hand.updateWorldMatrix(true, false); inv.copy(F.hand.matrixWorld).invert(); const p = foot.clone().applyMatrix4(inv), d = top.clone().applyMatrix4(inv).sub(p), l = d.length(); d.divideScalar(l); const m = FI.bar(0).sub(p).dot(d), h = Math.max(0, Math.min(l, m)); p.addScaledVector(d, h); FI.lay(FI.round({ p, d, r: x => rad(Math.max(0, Math.min(l, x + h))), from: -h, to: l - h }), k); calm(); F.hand.updateMatrixWorld(true); return; } const d = V().subVectors(top, foot), len = d.length(); d.divideScalar(len); const mid = a.subVectors(m, foot).dot(d); for (const x of ['Index', 'Middle', 'Ring', 'Pinky']) chain(F.f[x], 1, FLESH, G.size, foot, d, len, rad, k, mid); chain(F.f.Thumb.slice(1), -1, THUMB, G.size, foot, d, len, rad, k, mid); calm(); F.hand.updateMatrixWorld(true); };
  return G;
}
// profile: [[half thickness, height], ...] in metres; neck, belly: how high up the bottle the middle of the fist is; base: { p, q } = where the clips think the bottle is in the hand (its foot, y runs to the opening). bottle: its foot is its origin, scale 1; it is hung on the hand here
export function bottleGrip(B, bottle, o) {
  const RI = rig(B), G = gripper(B, o.side || 'Right'), F = G.F, s = F.side, rad0 = radius(o.profile.filter(p => p[0] > .02)), rad = h => Math.max(rad0(h - .012), rad0(h), rad0(h + .012)), top = o.top ?? o.profile[o.profile.length - 1][1], J = [F.up, F.low, F.hand], thick = h => { let m = 0; for (let i = -2; i <= 2; i++) m = Math.max(m, rad(Math.max(0, h + i * .25 * G.size))); return m * (1 + BULGE); }, q0 = J.map(() => new T.Quaternion()), qc = J.map(() => new T.Quaternion()), d = V(), to = V(), a = V(), b = V(), c = V(), foot = V(), tip = V(), r = new T.Quaternion(), qh = new T.Quaternion(), inv = new T.Matrix4(), y = V(0, 1, 0); F.hand.add(bottle);
  // where a bottle runs that lies in the hand as it is now
  // Santa's gloves (fist.js): hanging, the neck lies between his thumb and the first two fingers, which point down (Colin's drawing); drinking, the belly lies in his palm
  const lie = (slant, h, e = 0) => { G.read(); if (G.glove) { const L = G.glove.L, t = HANG.tilt * (1 - e), i = 1 - e; d.copy(G.u).multiplyScalar(Math.cos(t)).addScaledVector(G.w, -Math.sin(t)).normalize(); foot.copy(G.m).addScaledVector(G.n, (HANG.out * L + rad(h)) * i + (G.glove.PALM + thick(h)) * e).addScaledVector(G.w, (HANG.down * i - .02 * e) * L).addScaledVector(G.u, HANG.side * L * i).addScaledVector(d, -h); return; } d.copy(G.u).multiplyScalar(Math.cos(slant)).addScaledVector(G.w, -Math.sin(slant)).normalize(); foot.copy(G.m).addScaledVector(G.n, PALM * G.size + thick(h)).addScaledVector(G.w, AHEAD * G.size).addScaledVector(d, -h); };
  const straight = k => { G.read(); r.setFromUnitVectors(G.w, at0(F.hand, a).sub(at0(F.low, b)).normalize()); G.turn(F.hand, r, k); };
  return { G, bottle, step(e = 0, k = 1, f = k) { J.forEach((x, i) => q0[i].copy(x.quaternion)); const drink = V(), up = V(); if (e > 0 && o.base) { F.hand.updateWorldMatrix(true, false); drink.copy(o.base.p).applyMatrix4(F.hand.matrixWorld); up.set(0, 1, 0).applyQuaternion(o.base.q).transformDirection(F.hand.matrixWorld); }
      // hanging: elbow first, then the wrist
      if (e < 1) { straight(k);
        // his thumb looks ahead, so that the bottle hangs beside his leg and does not stick out to the side: the forearm turns round its own line
        G.read(); const ln = at0(F.hand, a).sub(at0(F.low, b)).normalize().clone(), fw = V().setFromMatrixColumn(B.root.matrixWorld, 2).normalize().addScaledVector(b.setFromMatrixColumn(B.root.matrixWorld, 0).normalize(), -s * -IN); fw.addScaledVector(ln, -fw.dot(ln)).normalize(); const th = G.u.clone().addScaledVector(ln, -G.u.dot(ln)).normalize(), tw = Math.atan2(a.crossVectors(th, fw).dot(ln), th.dot(fw)); r.setFromAxisAngle(ln, Math.max(-TWIST, Math.min(TWIST, tw))); G.turn(F.low, r, k);
        lie(SLANT, o.neck, 0); const R = a.setFromMatrixColumn(B.root.matrixWorld, 0).normalize().clone().multiplyScalar(-s), Z = b.setFromMatrixColumn(B.root.matrixWorld, 2).normalize().clone(); to.set(0, -1, 0).addScaledVector(R, OUT).addScaledVector(Z, -REAR).normalize();
        const hinge = R.clone().multiplyScalar(s), f = c.copy(d).multiplyScalar(-1).clone(), f1 = f.clone().addScaledVector(hinge, -f.dot(hinge)), t1 = to.clone().addScaledVector(hinge, -to.dot(hinge)); let g = Math.atan2(a.crossVectors(f1, t1).dot(hinge), f1.dot(t1)); r.setFromAxisAngle(hinge, Math.max(-ELBOW, Math.min(ELBOW, g * .6))); G.turn(F.low, r, k);
        straight(k); }
      if (e > 0 && o.base) { J.forEach((x, i) => { qc[i].copy(x.quaternion); x.quaternion.copy(q0[i]); }); F.up.updateMatrixWorld(true);
        // at his lips the bottle stays where the clip wants it, the hand goes down to its belly
        G.read(); const h = o.belly, fist = V(), wd = G.w.clone(); at0(F.low, a); at0(F.up, b); const pole = a.sub(b).clone(); G.A.fist(o.side || 'Right', c); const off = c.clone().sub(G.m); fist.copy(drink).addScaledVector(up, h); wd.addScaledVector(up, -wd.dot(up)).normalize(); const nn = V().crossVectors(up, wd).multiplyScalar(s); fist.addScaledVector(nn, -(PALM * G.size + thick(h)) + off.dot(G.n)).addScaledVector(wd, -AHEAD * G.size + off.dot(G.w)); RI.hand(o.side || 'Right', fist, { along: up, fingers: wd, pole });
        J.forEach((x, i) => x.quaternion.slerpQuaternions(qc[i], x.quaternion.clone(), e)); F.up.updateMatrixWorld(true); }
      lie(SLANT * (1 - e), o.neck + (o.belly - o.neck) * e, e); inv.copy(F.hand.matrixWorld).invert(); bottle.position.copy(foot).applyMatrix4(inv); F.hand.getWorldQuaternion(qh); bottle.quaternion.setFromUnitVectors(y, a.copy(d).applyQuaternion(qh.invert())); bottle.updateMatrixWorld(true); tip.copy(foot).addScaledVector(d, top); G.wrap(tip, foot, rad, f); } };
  function at0(x, v) { return v.setFromMatrixPosition(x.matrixWorld); }
}
