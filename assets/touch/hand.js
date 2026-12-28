// THE HAND: where it has to be for a grip (data.js), and how its fingers lie. The arm itself is not solved here: arm() hands it on to the one place that does.
import * as T from 'three';
import { holder } from '../sack/hold.js';
import { gripper, radius } from '../../pieces/corner/santa/milk/grip.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { fist } from '../../pieces/corner/santa/fist.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), BEND = .60, TILT = .55, LEAN = .12;
const at = (o, b) => o.setFromMatrixPosition(b.matrixWorld);
export function hands(B) {
  const A = holder(B), R = rig(B), G = { Right: gripper(B, 'Right', A), Left: gripper(B, 'Left', A) }, q = new T.Quaternion(), qp = new T.Quaternion(), r = new T.Quaternion(), a = V(), b = V(), c = V(), d = V();
  const len = s => { const F = A.arms[s]; return at(a, F.up).distanceTo(at(b, F.low)) + b.distanceTo(at(c, F.hand)); };
  // the shelf's holds and everything else about fingers: pieces/corner/santa/fist.js
  const FI = { Right: fist(B, 'Right'), Left: fist(B, 'Left') }, lay = (s, kind, k) => { FI[s].lay(FI[s].hold(kind), k); A.arms[s].hand.updateMatrixWorld(true); };
  // the first ones worked out are slow ones: done while the scene loads, not at his first grab
  for (const x of ['Right', 'Left']) for (const r of [.03, .05, .07]) FI[x].round({ p: FI[x].bar(r), d: V(1, 0, 0), r });
  // where in the hand the thing's point lies: { p in the hand bone's space, pitch }
  const seat = (s, g) => { const F = FI[s], r = Array.isArray(g.r) ? radius(g.r)(g.at[1]) : g.r || 0; return g.kind === 'round' ? { p: F.bar(r), pitch: 0 } : g.kind === 'ball' ? { p: F.palm(r), pitch: 0 } : F.spot(g.kind, r); };
  // m = where the thing is (Matrix4). Puts hand s to its grip, off = metres still to go. Returns how far it stays short, gap = by which way
  const P = V(), X = V(), N = V(), W = V(), U = V(), f = V(), to = V(), gap = V(), knuckle = V(), m3 = new T.Matrix3();
  // stick: once it has hold of a thing the palm stays where it lies on it, and turns against it only when the wrist has no room left
  const lock = {}, K = V(), inv = new T.Matrix4(), loose = s => { lock[s] = null; shut[s] = null; };
  // ONE call of the rig in a frame, no second try: its elbow is only slow on the first one (that was the twitch, Dec 26). What has to arrive is the spot that touches
  // (between the finger tips for a pinch, the skin of the palm for the rest); the rig is told where on the hand that is and finds the way itself
  const P0 = V(), SP = V(), qi = new T.Quaternion(), way = {}; let MOST = .97, dev = 0, dt = 1 / 60, soft = 0, want = 0; const lie = {}, tq = new T.Quaternion(), m4 = new T.Matrix4();
  const near = V(), spotOf = (s, p) => { const L = R.arms[s], g = G[s].read(), h = L.r[2].b, sc = at(a, L.r[1].b).distanceTo(at(b, h)) / L.r[1].p.distanceTo(L.r[2].p); SP.copy(g.m).addScaledVector(g.u, p[0]).addScaledVector(g.w, p[1]).addScaledVector(g.n, p[2]); h.getWorldQuaternion(qi).multiply(L.r[2].inv).invert(); (L.spots.touch ||= V()).copy(SP).sub(b).applyQuaternion(qi).divideScalar(sc); };
  function arm(s, grip, m, pole, off = null, stick = false) {
    const F = A.arms[s], g0 = G[s].read(), S0 = seat(s, grip), tilt = S0.pitch; F.hand.updateWorldMatrix(true, false); near.copy(S0.p).applyMatrix4(F.hand.matrixWorld).sub(g0.m); const p = [near.dot(g0.u), near.dot(g0.w), near.dot(g0.n)]; P.set(...grip.at).applyMatrix4(m); if (off) P.add(off); P0.copy(P); m3.setFromMatrix4(m); spotOf(s, p);
    // where the forearm points: as it did, slowly on
    const w = way[s] ||= { f: V(), n: -9 }, ch = R.arms[s].frame.b; ch.getWorldQuaternion(qi); at(a, F.up); if (R.frame - w.n > 2) f.copy(P).sub(a).addScaledVector(pole, -.18).normalize(); else f.copy(w.f).applyQuaternion(qi);
    // the hand may turn round what it takes hold of until it goes on where the forearm points; a wrist bends BEND at most, then the hand tilts against the thing, TILT at most
    X.set(...(grip.axis || grip.n)); if (grip.mirror && s === 'Left') X.x *= -1; X.applyMatrix3(m3).normalize(); if (tilt) f.multiplyScalar(Math.cos(tilt)).addScaledVector(X, Math.sin(tilt)).normalize(); W.copy(f).addScaledVector(X, -f.dot(X)); const flat = W.length(); /* the forearm looks along the axis (overhead): then the way from the shoulder counts, that one does not swing about with the elbow */ if (flat < .5) { K.copy(P).sub(at(a, F.up)); K.addScaledVector(X, -K.dot(X)); if (K.lengthSq() < 1e-4) K.copy(pole).negate(); W.addScaledVector(K.normalize(), .5 - flat); } W.normalize();
    if (stick) { const L = lock[s]; if (L) { K.copy(L).transformDirection(m); K.addScaledVector(X, -K.dot(X)).normalize(); const e = K.angleTo(f), lim = BEND * .9; if (e > lim) K.lerp(W, Math.min(1, (e - lim) / e)).normalize(); W.copy(K); } (lock[s] ||= V()).copy(W).transformDirection(inv.copy(m).invert()); }
    const e = W.angleTo(f); if (e > BEND) W.lerp(f, Math.min(1, Math.min(e - BEND, TILT) / e)).normalize();
    if (grip.axis) { U.copy(X).addScaledVector(W, -X.dot(W)).normalize(); N.crossVectors(U, W).multiplyScalar(F.side); } else { N.copy(X).addScaledVector(W, -X.dot(W)).normalize(); U.crossVectors(W, N).multiplyScalar(F.side); }
    if (tilt) { K.copy(W); W.multiplyScalar(Math.cos(tilt)).addScaledVector(N, -Math.sin(tilt)); N.multiplyScalar(Math.cos(tilt)).addScaledVector(K, Math.sin(tilt)); }
    // the hand turns there without a snap: a little behind what is asked, until it touches
    { const L = lie[s] ||= { q: new T.Quaternion(), n: -9 }; ch.getWorldQuaternion(qi); tq.setFromRotationMatrix(m4.makeBasis(U, W, K.crossVectors(U, W))).premultiply(qi.invert()); if (stick || R.frame - L.n > 2) L.q.copy(tq); else L.q.slerp(tq, 1 - Math.exp(-16 * dt)); L.n = R.frame; if (!stick) { m4.makeRotationFromQuaternion(tq.copy(qi.invert()).multiply(L.q)); U.setFromMatrixColumn(m4, 0); W.setFromMatrixColumn(m4, 1); N.crossVectors(U, W).multiplyScalar(F.side); } }
    // never quite straight: near the end a finger's breadth of way swings the elbow by twenty degrees. soft (0..1) = it comes to its length gently and stays a little short, as long as nothing is touched
    G[s].read(); const back = SP.copy(G[s].m).sub(at(b, F.hand)); knuckle.copy(P).addScaledVector(U, -p[0] - back.dot(G[s].u)).addScaledVector(W, -p[1] - back.dot(G[s].w)).addScaledVector(N, -p[2] - back.dot(G[s].n)); at(a, F.up); knuckle.sub(a); const far = knuckle.length(), l = len(s), hard = Math.min(far, l * MOST), from = l * .78, room = l * (MOST - .78), easy = far > from ? from + room * (1 - Math.exp((from - far) / room)) : far, to1 = hard + (easy - hard) * soft; P.addScaledVector(knuckle, (to1 - far) / far); want = far - l * .93;
    R.hand(s, P, { at: 'touch', along: U, fingers: W, pole });
    const fresh = R.frame - w.n > 2; f.copy(at(c, F.hand)).sub(at(b, F.low)).normalize().applyQuaternion(ch.getWorldQuaternion(qi).invert()); if (fresh) w.f.copy(f); else w.f.lerp(f, 1 - Math.exp(-14 * dt)).normalize(); w.n = R.frame;
    const g = G[s].read(); dev = Math.max(g.n.angleTo(N), g.w.angleTo(W)); return gap.copy(g.m).addScaledVector(g.u, p[0]).addScaledVector(g.w, p[1]).addScaledVector(g.n, p[2]).sub(P0).length(); }
  // k: how far they are closed round it. Worked out once, when they begin to close, from how the thing lies in the hand then; kept until the hand is loose again
  const shut = {}, hm = new T.Matrix4(), hi = new T.Matrix4(), sp = V(), hypot = Math.hypot, solid = S => S.can ? p => { const [r, lo, hi] = S.can, x = hypot(p.x, p.z) - r, y = Math.max(lo - p.y, p.y - hi); return Math.min(Math.max(x, y), 0) + hypot(Math.max(x, 0), Math.max(y, 0)); } : p => { const [hx, lo, hi, hz] = S.box, x = Math.abs(p.x - (S.x || 0)) - hx, z = Math.abs(p.z) - hz, y = Math.max(lo - p.y, p.y - hi); return Math.min(Math.max(x, y, z), 0) + hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)); };
  function fit(s, grip, m) { const F = FI[s], h = A.arms[s].hand; h.updateWorldMatrix(true, false); hm.copy(h.matrixWorld).invert().multiply(m); hi.copy(hm).invert(); const at = V(...grip.at).applyMatrix4(hm), r = grip.r || 0, key = [...hm.elements.slice(0, 11), ...hm.elements.slice(12, 15).map(v => v / F.L)].map(v => v.toFixed(1)).join();
    if (grip.kind === 'ball') return F.round({ p: at, r });
    if (grip.kind === 'round' || grip.kind === 'neck') { const R = Array.isArray(r) ? radius(r) : () => r, d = V(...grip.axis).transformDirection(hm); let y = grip.at[1]; if (grip.kind === 'round') { const e = F.bar(0).sub(at).dot(d); at.addScaledVector(d, e); y += e; } return F.round({ p: at, d, r: Array.isArray(r) ? x => R(x + y) : r, ...(grip.top ? { from: -y, to: grip.top - y } : {}) }); }
    const n = V(...grip.n || [0, 0, 0]); if (grip.mirror && s === 'Left') n.x *= -1; if (grip.n) n.transformDirection(hm); else n.set(0, 0, -1); const sd = solid(grip.shape), I = hi.clone(); return F.hold(grip.kind, { at, n, half: r, sd: p => sd(sp.copy(p).applyMatrix4(I)) }, key); }
  // the same grip written anew every picture is still the same grip: worked out again each time the fingers twitched
  function close(s, grip, m, k) { if (k <= 0) return; const had = shut[s]?.grip; if (had !== grip && !(had && JSON.stringify(had) === JSON.stringify(grip))) shut[s] = { grip, r: fit(s, grip, m) }; FI[s].lay(shut[s].r, k); A.arms[s].hand.updateMatrixWorld(true); }
  // HANGING: the same thing, let swing down in his hand until it hangs between thumb and fingers. { rel: how it lies in the hand then, r: his fingers }
  const sling = (s, g) => { const F = FI[s], R = radius(g.r), sd = s === 'Right' ? -1 : 1, d = V(sd * LEAN, -Math.sqrt(1 - LEAN * LEAN), 0), at = F.spot('neck', R(g.at[1])).p, rel = new T.Matrix4().compose(at.clone().addScaledVector(d, -g.at[1]), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1)); return { rel, r: F.round({ p: at, d, r: x => R(x + g.at[1]), from: -g.at[1], to: g.top - g.at[1] }, 'sling' + g.at[1]) }; };
  return { A, G, R, FI, sling, gap, get dev() { return dev; }, set dt(x) { dt = x; }, get most() { return MOST; }, set most(x) { MOST = x; }, get soft() { return soft; }, set soft(x) { soft = x; }, get want() { return want; }, loose, len, lay, arm, close, arms: A.arms, shoulder: (s, o) => at(o, A.arms[s].up) };
}
