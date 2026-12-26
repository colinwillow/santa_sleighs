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
  // m = where the thing is (Matrix4). Puts hand s to its grip, off = metres still to go. Returns how far it stays short, gap = by which way
  const P = V(), X = V(), N = V(), W = V(), U = V(), f = V(), to = V(), gap = V(), knuckle = V(), m3 = new T.Matrix3();
  // stick: once it has hold of a thing the palm stays where it lies on it, and turns against it only when the wrist has no room left
  const lock = {}, K = V(), inv = new T.Matrix4(), loose = s => { lock[s] = null; };
  // ONE call of the rig in a frame, no second try: its elbow is only slow on the first one (that was the twitch, Dec 26). What has to arrive is the spot that touches
  // (between the finger tips for a pinch, the skin of the palm for the rest); the rig is told where on the hand that is and finds the way itself
  const P0 = V(), SP = V(), qi = new T.Quaternion(), way = {}; let MOST = .97, dev = 0, dt = 1 / 60, soft = 0, want = 0; const lie = {}, tq = new T.Quaternion(), m4 = new T.Matrix4();
  const spotOf = (s, p) => { const L = R.arms[s], g = G[s].read(), h = L.r[2].b, sc = at(a, L.r[1].b).distanceTo(at(b, h)) / L.r[1].p.distanceTo(L.r[2].p); SP.copy(g.m).addScaledVector(g.u, p[0]).addScaledVector(g.w, p[1]).addScaledVector(g.n, p[2]); h.getWorldQuaternion(qi).multiply(L.r[2].inv).invert(); (L.spots.touch ||= V()).copy(SP).sub(b).applyQuaternion(qi).divideScalar(sc); };
  function arm(s, grip, m, pole, off = null, stick = false) {
    const F = A.arms[s], size = G[s].read().size, rad = Array.isArray(grip.r) ? radius(grip.r)(grip.at[1]) : grip.r || 0, p = grip.kind === 'pinch' ? tips(s) : [0, AHEAD * size, PALM * size + rad]; P.set(...grip.at).applyMatrix4(m); if (off) P.add(off); P0.copy(P); m3.setFromMatrix4(m); spotOf(s, p);
    // where the forearm points: as it did, slowly on
    const w = way[s] ||= { f: V(), n: -9 }, ch = R.arms[s].frame.b; ch.getWorldQuaternion(qi); at(a, F.up); if (R.frame - w.n > 2) f.copy(P).sub(a).addScaledVector(pole, -.18).normalize(); else f.copy(w.f).applyQuaternion(qi);
    // the hand may turn round what it takes hold of until it goes on where the forearm points; a wrist bends BEND at most, then the hand tilts against the thing, TILT at most
    X.set(...(grip.axis || grip.n)).applyMatrix3(m3).normalize(); W.copy(f).addScaledVector(X, -f.dot(X)); const flat = W.length(); if (flat < .5) { K.copy(pole).negate(); K.addScaledVector(X, -K.dot(X)); W.addScaledVector(K, .5 - flat); } W.normalize();
    if (stick) { const L = lock[s]; if (L) { K.copy(L).transformDirection(m); K.addScaledVector(X, -K.dot(X)).normalize(); const e = K.angleTo(f), lim = BEND * .9; if (e > lim) K.lerp(W, Math.min(1, (e - lim) / e)).normalize(); W.copy(K); } (lock[s] ||= V()).copy(W).transformDirection(inv.copy(m).invert()); }
    const e = W.angleTo(f); if (e > BEND) W.lerp(f, Math.min(1, Math.min(e - BEND, TILT) / e)).normalize();
    if (grip.axis) { U.copy(X).addScaledVector(W, -X.dot(W)).normalize(); N.crossVectors(U, W).multiplyScalar(F.side); } else { N.copy(X).addScaledVector(W, -X.dot(W)).normalize(); U.crossVectors(W, N).multiplyScalar(F.side); }
    // the hand turns there without a snap: a little behind what is asked, until it touches
    { const L = lie[s] ||= { q: new T.Quaternion(), n: -9 }; ch.getWorldQuaternion(qi); tq.setFromRotationMatrix(m4.makeBasis(U, W, K.crossVectors(U, W))).premultiply(qi.invert()); if (stick || R.frame - L.n > 2) L.q.copy(tq); else L.q.slerp(tq, 1 - Math.exp(-16 * dt)); L.n = R.frame; if (!stick) { m4.makeRotationFromQuaternion(tq.copy(qi.invert()).multiply(L.q)); U.setFromMatrixColumn(m4, 0); W.setFromMatrixColumn(m4, 1); N.crossVectors(U, W).multiplyScalar(F.side); } }
    // never quite straight: near the end a finger's breadth of way swings the elbow by twenty degrees. soft (0..1) = it comes to its length gently and stays a little short, as long as nothing is touched
    G[s].read(); const back = SP.copy(G[s].m).sub(at(b, F.hand)); knuckle.copy(P).addScaledVector(U, -p[0] - back.dot(G[s].u)).addScaledVector(W, -p[1] - back.dot(G[s].w)).addScaledVector(N, -p[2] - back.dot(G[s].n)); at(a, F.up); knuckle.sub(a); const far = knuckle.length(), l = len(s), hard = Math.min(far, l * MOST), from = l * .78, room = l * (MOST - .78), easy = far > from ? from + room * (1 - Math.exp((from - far) / room)) : far, to1 = hard + (easy - hard) * soft; P.addScaledVector(knuckle, (to1 - far) / far); want = far - l * .93;
    R.hand(s, P, { at: 'touch', along: U, fingers: W, pole });
    const fresh = R.frame - w.n > 2; f.copy(at(c, F.hand)).sub(at(b, F.low)).normalize().applyQuaternion(ch.getWorldQuaternion(qi).invert()); if (fresh) w.f.copy(f); else w.f.lerp(f, 1 - Math.exp(-14 * dt)).normalize(); w.n = R.frame;
    const g = G[s].read(); dev = Math.max(g.n.angleTo(N), g.w.angleTo(W)); return gap.copy(g.m).addScaledVector(g.u, p[0]).addScaledVector(g.w, p[1]).addScaledVector(g.n, p[2]).sub(P0).length(); }
  // k: how far they are closed round it
  const top = V(), foot = V();
  function close(s, grip, m, k, dt) { if (!grip.axis) { lay(s, grip.kind, k); return; } m3.setFromMatrix4(m); X.set(...grip.axis).applyMatrix3(m3).normalize(); P.set(...grip.at).applyMatrix4(m); foot.copy(P).addScaledVector(X, -.12); top.copy(P).addScaledVector(X, .12); G[s].dt = dt; const rr = Array.isArray(grip.r) ? radius(grip.r) : null; const th = A.arms[s].f.Thumb, was = th.map(o => o && o.quaternion.clone()); G[s].wrap(top, foot, rr ? h => rr(h - .12 + grip.at[1]) : () => grip.r, k); th.forEach((o, i) => o?.quaternion.copy(was[i])); A.arms[s].hand.updateMatrixWorld(true); lay(s, FINGERS[grip.kind] ? grip.kind : 'round', k, true); }
  return { A, G, R, gap, get dev() { return dev; }, set dt(x) { dt = x; }, set most(x) { MOST = x; }, set soft(x) { soft = x; }, get want() { return want; }, loose, len, lay, arm, close, arms: A.arms, shoulder: (s, o) => at(o, A.arms[s].up) };
}
