// A weapon in Santa's hands. How he holds each one is a fixed pose, worked out once when he takes it: arms, hands and weapon all hang on his chest, so nothing slides, shakes or is solved again per frame.
// Legs and hips keep playing his clips; the chest takes over only a little of their sway (`calm`), so the muzzle stays on the street.
//   const G = await hold(H, 'weapons/gatling');  every frame after H.step: G.step(dt, t);  G.A.act('fire');  G.drop();
import * as T from 'three';
import { make } from '../kit.js';
// s = size in his hands. at = where the grip is, in metres from between his feet (x to his left, y up, z ahead). rot = pitch, yaw, roll of the weapon. twist = left shoulder forward. right / left = [spot, bar, fingers]: along which way the bar runs (from little finger to thumb) and where the fingers point, in the weapon's axes.
// elbow = where the elbows are pushed. no left = that arm keeps swinging with his walk
export const HOLD = {
  gatling: { s: .8, at: [-.53, .99, .04], rot: [0, 0, 0], twist: .15, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [0, -.62, -.32], elbowL: [.39, 1.4, .95] },
  snowblower: { s: .85, at: [-.52, .99, .07], rot: [0, 0, 0], twist: .46, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [.05, -.92, -.64], elbowL: [.4, 1.4, .73] },
  wreath: { s: .85, at: [-.53, 1.01, .12], rot: [0, 0, 0], twist: .37, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [-1.02, -1.08, .24], elbowL: [-.08, .57, .45] },
  bauble: { s: .85, at: [-.52, 1.03, .11], rot: [0, 0, 0], twist: .17, right: ['grip', [0, 1, 0], [0, 0, 1]], left: ['second', [1, 0, 0], [0, 0, 1]], elbowR: [.94, -.81, -.9], elbowL: [.27, 1.4, .36] },
  grapple: { s: .85, at: [-.61, .9, .19], rot: [0, 0, 0], twist: .15, right: ['grip', [1, 0, 0], [0, 0, 1]], elbowR: [-.48, -1.4, -.73] },
  hook: { s: 1, at: [-.19, 1.08, .49], rot: [-.3, -.35, 1.11], twist: .1, right: ['second', [0, 1, 0], [.5, 0, .8]], left: ['grip', [0, 1, 0], [-.7, 0, .7]], elbowR: [.06, -.31, .36], elbowL: [-.37, -1.05, 1.09] },
  star: { s: 1.15, first: 'rim', at: [-.64, 1.1, .22], rot: [-.1, 0, 0], twist: .1, right: ['rim', [1, 0, 0], [0, 1, 0]], elbowR: [-.6, -1, -.2] },
};
HOLD.icicle = { ...HOLD.hook, s: .95, rot: [-.3, -.35, .95] };
HOLD.bell = { ...HOLD.hook, s: .85, rot: [-.35, -.35, .9] };
HOLD.milk = HOLD.milk_sour = { s: .72, at: [-.53, .98, .22], rot: [-.15, 0, .1], twist: .1, right: ['grip', [0, 1, 0], [.4, 0, 1]], elbowR: [-.5, -1, -.1] };
HOLD.hook_green = HOLD.hook;
const V = (...a) => new T.Vector3(...a), REST = { arm: [.16, 0], curl: [.95, 1.15, .7] };
export async function hold(H, what, o = {}) {
  const id = what.split('/').pop(), K = { ...HOLD[id], ...o }, A = await make(what.includes('/') ? what : 'weapons/' + what, null, o.opt || {}), b = n => H.B.bones['mixamorig_' + n], root = H.B.root, chest = b('Spine2'), set = [], q = new T.Quaternion(), q2 = new T.Quaternion(), rq = new T.Quaternion(), v = V(), w = V();
  const world = o => { o.updateWorldMatrix(true, false); return o.getWorldQuaternion(new T.Quaternion()); }, pos = o => V().setFromMatrixPosition(o.matrixWorld);
  // his chest as he stands with it, seen from between his feet
  const want = new T.Quaternion().setFromEuler(new T.Euler(K.lean ?? -.03, -(K.twist || 0), 0, 'YXZ')), aim = (k, f = 1) => { rq.copy(H.B.model.getWorldQuaternion(new T.Quaternion())); const p = world(chest); q.copy(rq).multiply(want).slerp(p, k); const s = b('Spine'), sw = world(s); q2.copy(p).invert().premultiply(q); if (f < 1) q2.slerp(new T.Quaternion(), 1 - f); sw.premultiply(q2); s.quaternion.copy(world(s.parent).invert().multiply(sw)); s.updateWorldMatrix(false, true); };
  const free = new Map(); for (const n in H.B.bones) free.set(H.B.bones[n], H.B.bones[n].quaternion.clone());
  aim(0); root.updateMatrixWorld(true); const M = H.B.model.matrixWorld.clone(), hip = pos(b('Hips')).applyMatrix4(M.clone().invert()), stand = V(0, .767, -.027);
  // the weapon, put where the table says, with the hips at rest
  const g = new T.Group(); g.rotation.set(...K.rot, 'YXZ'); g.scale.setScalar(K.s); const spot = n => V(...A.spots[n].at); g.position.set(...K.at).sub(stand).add(hip).sub(spot(K.first || 'grip').multiplyScalar(K.s).applyEuler(g.rotation)); g.add(A.root); g.updateMatrix(); const W = M.clone().multiply(g.matrix); g.matrix.copy(chest.matrixWorld.clone().invert().multiply(W)); g.matrix.decompose(g.position, g.quaternion, g.scale); chest.add(g); g.updateWorldMatrix(true, true);
  // one arm: shoulder, elbow, wrist, fist
  const gap = {};
  const arm = (side, [name, bar, fing], elbow) => { const s = side === 'Right' ? -1 : 1, S = b(side + 'Shoulder'), U = b(side + 'Arm'), F = b(side + 'ForeArm'), N = b(side + 'Hand'), dir = a => V(...a).applyQuaternion(world(g)).normalize(), mq = H.B.model.getWorldQuaternion(new T.Quaternion()), to = spot(name).applyMatrix4(g.matrixWorld);
    // hand: bar across the palm, thumb end up the bar
    const X = dir(bar).multiplyScalar(s), Y = dir(fing); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = V().crossVectors(X, Y), hq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)), wrist = to.clone().sub(V(0, .082, -.05).applyQuaternion(hq));
    const turn = (o, from, dest) => { const wq = world(o); q.setFromUnitVectors(from.clone().normalize(), dest.clone().normalize()); o.quaternion.copy(world(o.parent).invert().multiply(q.multiply(wq))); o.updateWorldMatrix(false, true); };
    // which way his elbow is made to bend, from how he stands
    const hinge = V().crossVectors(pos(F).sub(pos(U)), pos(N).sub(pos(F))).normalize().applyQuaternion(world(U).invert());
    // the shoulder itself comes along a little when the reach is long
    let P = pos(U); const l1 = F.position.length(), l2 = N.position.length(); for (let i = 0; i < 3; i++) { const d = wrist.distanceTo(P), over = d - (l1 + l2) * .96; if (over <= 0) break; const c = pos(S), r = U.position.length(), n = P.clone().sub(c); turn(S, n, n.clone().add(wrist.clone().sub(P).normalize().multiplyScalar(Math.min(over * 1.3, .07)))); P = pos(U); }
    const D = wrist.clone().sub(P), full = D.length(), d = Math.min(full, (l1 + l2) * .995); D.normalize(); const e = V(...elbow).applyQuaternion(mq); e.addScaledVector(D, -e.dot(D)).normalize(); const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), E = P.clone().addScaledVector(D, a).addScaledVector(e, h);
    turn(U, pos(F).sub(P), E.clone().sub(P));
    { const u = world(U), ax = E.clone().sub(P).normalize(), h0 = hinge.clone().applyQuaternion(u), h1 = V().crossVectors(ax, wrist.clone().sub(E)); for (const x of [h0, h1]) x.addScaledVector(ax, -x.dot(ax)).normalize(); u.premultiply(q.setFromAxisAngle(ax, Math.atan2(V().crossVectors(h0, h1).dot(ax), h0.dot(h1)))); U.quaternion.copy(world(U.parent).invert().multiply(u)); U.updateWorldMatrix(false, true); }
    turn(F, pos(N).sub(pos(F)), P.clone().addScaledVector(D, d).sub(pos(F)));
    // half of the hand's roll is done by the forearm, so the wrist does not wring
    { const f = world(F), ax = V(0, 1, 0).applyQuaternion(f), x0 = V(1, 0, 0).applyQuaternion(world(N)), x1 = X.clone(); for (const x of [x0, x1]) x.addScaledVector(ax, -x.dot(ax)).normalize(); let r = Math.atan2(V().crossVectors(x0, x1).dot(ax), x0.dot(x1)); f.premultiply(q.setFromAxisAngle(ax, r * .55)); F.quaternion.copy(world(F.parent).invert().multiply(f)); F.updateWorldMatrix(false, true); gap[side + 'Roll'] = +r.toFixed(2); }
    N.quaternion.copy(world(F).invert().multiply(hq)); N.updateWorldMatrix(false, true); gap[side] = +(full - d).toFixed(3); gap[side + 'Bend'] = +V(0, 1, 0).applyQuaternion(world(F)).angleTo(V(0, 1, 0).applyQuaternion(hq)).toFixed(2);
    // fist
    for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) { const B = b(side + 'Hand' + f + i); if (B) B.quaternion.setFromAxisAngle(V(1, 0, 0), -(K.curl || REST.curl)[i - 1]); }
    for (const n in H.B.bones) if (n.startsWith('mixamorig_' + side)  && /Shoulder|Arm|Hand/.test(n)) set.push([H.B.bones[n], H.B.bones[n].quaternion.clone()]); };
  arm('Right', K.right, K.elbowR || [0, -1, -.15]); if (K.left) arm('Left', K.left, K.elbowL || [.8, -.5, .1]);
  const headQ = K.twist || 0; let k = 0, on = true, kick = 0;
  for (const [B, q0] of free) B.quaternion.copy(q0);
  const G = { A, g, K, gap, on: v => { on = v; }, drop() { chest.remove(g); G.step = () => {}; }, kick(x = 1) { kick = x; },
    // rolling, sliding and somersaults keep their own arms: he hugs it then
    step(dt, t) { const busy = H.P.over && !/land|jump|float/.test(H.P.over); k += ((on ? 1 : 0) - k) * (1 - Math.exp(-14 * dt)); if (dt > 1) k = 1; kick *= Math.exp(-11 * dt); A.step(dt, t); if (k < .01) { g.visible = false; return; } g.visible = true;
      if (!busy) { aim(K.calm ?? .12, k); const N = b('Neck'); q.setFromAxisAngle(V(0, 1, 0), headQ * .85 * k); const nw = world(N); rq.copy(H.B.model.getWorldQuaternion(new T.Quaternion())); q2.copy(rq).multiply(q).multiply(rq.clone().invert()); nw.premultiply(q2); N.quaternion.copy(world(N.parent).invert().multiply(nw)); if (kick > .01) { q.setFromAxisAngle(V(1, 0, 0), -.07 * kick); chest.quaternion.multiply(q); } }
      for (const [B, q0] of set) B.quaternion.slerp(q0, k); root.updateMatrixWorld(true); } };
  return G;
}
