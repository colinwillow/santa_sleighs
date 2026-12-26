// One arm that goes where it should: the shoulder and elbow are solved, the elbow keeps to the side it is told, the hand turns so that what it holds runs through the fist. Call after the pose of the frame.
import * as T from 'three';
import { rig } from '../../pieces/corner/santa/rig.js';
import { fist as closed } from '../../pieces/corner/santa/fist.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
export function holder(B) {
  const bone = n => B.bones['mixamorig_' + n], a = V(), b = V(), c = V(), d = V(), e = V(), u = V(), w = V(), n = V(), q = new T.Quaternion(), qp = new T.Quaternion(), qr = new T.Quaternion(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), at = (o, p) => o.setFromMatrixPosition(p.matrixWorld), arms = {};
  const turn = (o, r) => { o.parent.getWorldQuaternion(qp); o.quaternion.premultiply(q.copy(qp).invert().multiply(r).multiply(qp)); o.updateMatrixWorld(true); };
  for (const s of ['Left', 'Right']) { const f = {}; for (const k of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) f[k] = [1, 2, 3].map(i => bone(s + 'Hand' + k + i)); arms[s] = { up: bone(s + 'Arm'), low: bone(s + 'ForeArm'), hand: bone(s + 'Hand'), f, side: s === 'Right' ? 1 : -1 }; }
  // the hand's own axes: thumb side, fingers, out of the palm
  const axes = A => { at(a, A.hand); at(u, A.f.Index[0]).sub(at(b, A.f.Pinky[0])).normalize(); at(w, A.f.Middle[0]).sub(a); w.addScaledVector(u, -w.dot(u)).normalize(); n.crossVectors(u, w).multiplyScalar(A.side).normalize(); };
  // which way the forearm runs. lay: the hand's axes from what is wanted; line = the hand goes on exactly where the forearm points, and only its turn round that line is free (no bent wrist)
  const fore = V(), run = A => fore.copy(at(c, A.hand)).sub(at(b, A.low)).normalize(), lay = (u, w, f, line) => { w.copy(f); if (line) { w.normalize(); u.addScaledVector(w, -u.dot(w)).normalize(); } else w.addScaledVector(u, -w.dot(u)).normalize(); };
  // Santa's gloves are thick: a rope or the bag's neck (ROPE half thick) lies before the skin of his palm, and fist.js closes the fingers on it
  const ROPE = .026, G = {}; if (B.W?.palm) for (const s of ['Left', 'Right']) G[s] = closed(B, s);
  const palm = V(), save = {};
  // the point that lies in his closed fist
  const fist = (s, o) => { const A = arms[s]; axes(A); at(o, A.f.Middle[0]).add(at(b, A.f.Ring[0])).multiplyScalar(.5); return G[s] ? o.addScaledVector(n, G[s].PALM + ROPE).addScaledVector(w, -.008) : o.addScaledVector(n, .045).addScaledVector(w, .012); };
  return { bone, arms, fist, thumb(s, o) { axes(arms[s]); return o.copy(u); },
    // to: where the fist goes, along: which way the thumb side points, fingers: which way the back of the hand runs (null: on in the line of the forearm, a straight wrist), pole: where the elbow goes, k: 0..1
    reach(s, to, along, fingers, pole, k = 1) { const line = !fingers; if (k <= 0) return; const A = arms[s], was = [A.up, A.low, A.hand].map(o => o.quaternion.clone());
      for (let round = 0; round < (line ? 5 : 2); round++) { if (line) run(A);
        // the hand first, then the wrist goes to where that puts the fist
        axes(A); m1.makeBasis(u.clone(), w.clone(), new T.Vector3().crossVectors(u, w)); u.copy(along).normalize(); lay(u, w, line ? fore : fingers, line); m2.makeBasis(u, w, new T.Vector3().crossVectors(u, w)); m2.multiply(m1.transpose()); qr.setFromRotationMatrix(m2); turn(A.hand, qr);
        fist(s, palm).sub(at(a, A.hand)); d.copy(to).sub(palm); at(a, A.up); at(b, A.low); at(c, A.hand); const l1 = a.distanceTo(b), l2 = b.distanceTo(c); e.subVectors(d, a); const L = Math.min(Math.max(e.length(), Math.abs(l1 - l2) + .02), (l1 + l2) * (A.most || .995)); e.normalize(); n.copy(pole).addScaledVector(e, -e.dot(pole)).normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
        const elbow = a.clone().addScaledVector(e, x).addScaledVector(n, y), wrist = a.clone().addScaledVector(e, L); u.subVectors(b, a).normalize(); w.subVectors(elbow, a).normalize(); qr.setFromUnitVectors(u, w); turn(A.up, qr); at(b, A.low); at(c, A.hand); u.subVectors(c, b).normalize(); w.subVectors(wrist, b).normalize(); qr.setFromUnitVectors(u, w); turn(A.low, qr); }
      if (line) run(A); axes(A); m1.makeBasis(u.clone(), w.clone(), new T.Vector3().crossVectors(u, w)); u.copy(along).normalize(); lay(u, w, line ? fore : fingers, line); m2.makeBasis(u, w, new T.Vector3().crossVectors(u, w)); m2.multiply(m1.transpose()); qr.setFromRotationMatrix(m2); turn(A.hand, qr);
      if (k < 1) { [A.up, A.low, A.hand].forEach((o, i) => { q.copy(o.quaternion); o.quaternion.copy(was[i]).slerp(q, k); }); A.up.updateMatrixWorld(true); } },
    // fingers round a rope: how far each joint is bent is measured, so it is the same fist whatever the clip did with them
    grab(s, k = 1) { if (k <= 0) return; const A = arms[s]; if (G[s]) { G[s].lay(G[s].round({ p: G[s].bar(ROPE), d: V(s === 'Right' ? -1 : 1, 0, 0), r: ROPE }), k); A.hand.updateMatrixWorld(true); return; } axes(A); const N = n.clone(), U0 = u.clone(), W0 = w.clone(); for (const key of ['Index', 'Middle', 'Ring', 'Pinky']) { let bend = 0; A.f[key].forEach((o, i) => { if (!o) return; bend += [1.15, 1.35, .9][i]; const next = A.f[key][i + 1]; at(a, o); if (next) at(b, next); else { at(c, A.f[key][i - 1]); b.copy(a).add(d.copy(a).sub(c).applyAxisAngle(U0, .9 * -A.side)); } b.sub(a).normalize(); c.copy(W0).multiplyScalar(Math.cos(bend)).addScaledVector(N, Math.sin(bend)); qr.setFromUnitVectors(b, c); if (k < 1) qr.slerp(q.identity(), 1 - k); if (next) turn(o, qr); }); }
      const t = A.f.Thumb; if (t[1] && t[2]) [[.35, .55, .75], [-.35, .75, .55]].forEach((v, i) => { const o = t[i]; at(a, o); at(b, t[i + 1]).sub(a).normalize(); c.copy(U0).multiplyScalar(v[0]).addScaledVector(W0, v[1]).addScaledVector(N, v[2]).normalize(); qr.setFromUnitVectors(b, c); if (k < 1) qr.slerp(q.identity(), 1 - k); turn(o, qr); }); } };
}
// the same fist and the same calls, but the arm is solved by the one rig for everybody (pieces/corner/santa/rig.js: elbow out and back, limits, straight wrist). A.arms[side].most = how far the arm may stretch (1 = quite straight); lean = how far his back may bend after it (radians)
export function rigged(B) {
  const A = { ...holder(B) }, R = rig(B), a = V(), b = V(), c = V(), d = V(), o = {}, at = (v, p) => v.setFromMatrixPosition(p.matrixWorld);
  A.reach = (s, to, along, fingers, pole, k = 1, lean = 0) => { if (k <= 0) return 0; const m = A.arms[s]; d.copy(to); if (m.most) { at(a, m.up); at(b, m.low); at(c, m.hand); const l = (a.distanceTo(b) + b.distanceTo(c)) * m.most + A.fist(s, d).distanceTo(c); d.copy(to).sub(a); if (d.length() > l) d.setLength(l); d.add(a); } o.k = k; o.along = along; o.fingers = fingers || undefined; o.pole = pole || undefined; o.lean = lean; return R.hand(s, d, o); };
  A.rig = R; return A;
}
