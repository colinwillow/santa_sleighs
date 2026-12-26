// THE HAND: where it has to be for a grip (data.js), and how its fingers lie. The arm itself is not solved here: arm() hands it on to the one place that does.
import * as T from 'three';
import { holder } from '../sack/hold.js';
import { gripper, radius } from '../../pieces/corner/santa/milk/grip.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { FINGERS } from './data.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PALM = .40, AHEAD = .06, BEND = .60, TILT = .55;
const at = (o, b) => o.setFromMatrixPosition(b.matrixWorld);
export function hands(B) {
  const A = holder(B), R = rig(B), G = { Right: gripper(B, 'Right', A), Left: gripper(B, 'Left', A) }, q = new T.Quaternion(), qp = new T.Quaternion(), r = new T.Quaternion(), a = V(), b = V(), c = V(), d = V();
  const len = s => { const F = A.arms[s]; return at(a, F.up).distanceTo(at(b, F.low)) + b.distanceTo(at(c, F.hand)); };
  // how the fingers lie: every joint measured from the palm, so it is the same whatever the clip did
  function lay(s, kind, k, only) {
    if (k <= 0) return; const g = G[s].read(), F = A.arms[s], S = FINGERS[kind], turn = (o, x) => { if (k < 1) x.slerp(q.identity(), 1 - k); o.parent.getWorldQuaternion(qp); o.quaternion.premultiply(q.copy(qp).invert().multiply(x).multiply(qp)); o.updateMatrixWorld(true); }, u = g.u.clone(), w = g.w.clone(), n = g.n.clone();
    if (!only) ['Index', 'Middle', 'Ring', 'Pinky'].forEach((f, i) => { let bend = 0; F.f[f].forEach((o, j) => { const next = F.f[f][j + 1]; bend += S.bend[j] * (1 + S.fan * i * 2); if (!o || !next) return; at(a, o); at(b, next).sub(a).normalize(); c.copy(w).multiplyScalar(Math.cos(bend)).addScaledVector(n, Math.sin(bend)).addScaledVector(u, (1.5 - i) * S.fan); r.setFromUnitVectors(b, c.normalize()); turn(o, r); }); });
    const t = F.f.Thumb; S.thumb.forEach((v, i) => { const o = t[i], x = t[i + 1]; if (!o || !x) return; at(a, o); at(b, x).sub(a).normalize(); c.copy(u).multiplyScalar(v[0]).addScaledVector(w, v[1]).addScaledVector(n, v[2]).normalize(); r.setFromUnitVectors(b, c); turn(o, r); });
  }
  // where the tips of thumb and first finger meet, seen from the knuckles: thumb side, along the fingers, out of the palm
  const tip = (s, f, o) => { const J = A.arms[s].f[f], x = at(a, J[2] || J[1]); at(b, J[2] ? J[1] : J[0]); return o.copy(x).addScaledVector(d.subVectors(x, b), .75); }, meet = {}, t1 = V(), t2 = V();
  function tips(s) { if (meet[s]) return meet[s]; lay(s, 'pinch', 1); const g = G[s].read(); tip(s, 'Index', t1).add(tip(s, 'Thumb', t2)).multiplyScalar(.5).sub(g.m); return meet[s] = [t1.dot(g.u), t1.dot(g.w), t1.dot(g.n)]; }
  // m = where the thing is (Matrix4). Puts hand s to its grip, off = metres still to go. Returns how far it stays short
  // the rig counts from the middle finger's knuckle, a grip from between it and the ring finger
  const mids = {}, mid = s => { if (mids[s]) return mids[s]; const g = G[s].read(); at(a, A.arms[s].f.Middle[0]).sub(g.m); return mids[s] = [a.dot(g.u), a.dot(g.w), a.dot(g.n)]; };
  const P = V(), X = V(), N = V(), W = V(), U = V(), f = V(), to = V(), gap = V(), knuckle = V(), m3 = new T.Matrix3();
  // stick: once it has hold of a thing the palm stays where it lies on it, and turns against it only when the wrist has no room left
  const lock = {}, K = V(), inv = new T.Matrix4(), loose = s => { lock[s] = null; };
  // what has to arrive is the spot that touches, not the knuckle: between the finger tips for a pinch, the skin of the palm for the rest
  let spot = null, dev = 0; const miss = s => { const g = G[s].read(); return gap.copy(g.m).addScaledVector(g.u, spot[0]).addScaledVector(g.w, spot[1]).addScaledVector(g.n, spot[2]).sub(P); };
  function arm(s, grip, m, pole, off = null, stick = false) {
    const off3 = mid(s), F = A.arms[s], g = G[s].read(), size = g.size, rad = Array.isArray(grip.r) ? radius(grip.r)(grip.at[1]) : grip.r || 0; P.set(...grip.at).applyMatrix4(m); if (off) P.add(off); m3.setFromMatrix4(m);
    // first guess: the forearm points at it
    f.copy(P).sub(at(a, F.up)).normalize();
    for (let i = 0; i < 3; i++) {
      if (i) f.copy(at(c, F.hand)).sub(at(b, F.low)).normalize();
      // the hand may turn round what it takes hold of until it goes on where the forearm points; a wrist bends BEND at most, then the hand tilts against the thing, TILT at most
      X.set(...(grip.axis || grip.n)).applyMatrix3(m3).normalize(); W.copy(f).addScaledVector(X, -f.dot(X)); if (W.lengthSq() < 1e-4) W.copy(pole).negate(); W.normalize(); if (stick) { const L = lock[s]; if (L) { K.copy(L).transformDirection(m); for (let j = 0; j < 12 && K.angleTo(f) > BEND * .9 && K.angleTo(W) > .02; j++) K.lerp(W, .15).normalize(); W.copy(K).addScaledVector(X, -K.dot(X)).normalize(); } if (i === 2) (lock[s] ||= V()).copy(W).transformDirection(inv.copy(m).invert()); } const e = W.angleTo(f); if (e > BEND) W.lerp(f, Math.min(1, Math.min(e - BEND, TILT) / e)).normalize();
      if (grip.axis) { U.copy(X).addScaledVector(W, -X.dot(W)).normalize(); N.crossVectors(U, W).multiplyScalar(F.side); } else { N.copy(X).addScaledVector(W, -X.dot(W)).normalize(); U.crossVectors(W, N).multiplyScalar(F.side); }
      // palm on it, the thing a little in front of the knuckles; what is pinched lies between the finger tips
      const p = grip.kind === 'pinch' ? tips(s) : [0, AHEAD * size, PALM * size + rad]; spot = p; to.copy(P).addScaledVector(U, -p[0]).addScaledVector(W, .012 - p[1]).addScaledVector(N, .045 - p[2]); R.hand(s, knuckle.copy(to).addScaledVector(U, off3[0]).addScaledVector(W, off3[1] - .012).addScaledVector(N, off3[2] - .045), { at: 'mid', along: U, fingers: W, pole }); }
    // a wrist only goes so far: what the hand really lies like decides, it still comes to the grip
    for (let i = 0; i < 3; i++) { if (miss(s).length() < .002) break; R.hand(s, knuckle.sub(gap), { at: 'mid', along: U, fingers: W, pole }); }
    const far = miss(s).length(); dev = Math.max(G[s].n.angleTo(N), G[s].w.angleTo(W)); return far; }
  // k: how far they are closed round it
  const top = V(), foot = V();
  function close(s, grip, m, k, dt) { if (!grip.axis) { lay(s, grip.kind, k); return; } m3.setFromMatrix4(m); X.set(...grip.axis).applyMatrix3(m3).normalize(); P.set(...grip.at).applyMatrix4(m); foot.copy(P).addScaledVector(X, -.12); top.copy(P).addScaledVector(X, .12); G[s].dt = dt; const rr = Array.isArray(grip.r) ? radius(grip.r) : null; const th = A.arms[s].f.Thumb, was = th.map(o => o && o.quaternion.clone()); G[s].wrap(top, foot, rr ? h => rr(h - .12 + grip.at[1]) : () => grip.r, k); th.forEach((o, i) => o?.quaternion.copy(was[i])); A.arms[s].hand.updateMatrixWorld(true); lay(s, FINGERS[grip.kind] ? grip.kind : 'round', k, true); }
  return { A, G, R, gap, get dev() { return dev; }, loose, len, lay, arm, close, arms: A.arms, shoulder: (s, o) => at(o, A.arms[s].up) };
}
