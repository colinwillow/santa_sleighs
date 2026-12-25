// A hand that really holds a sheet: the fingers flat behind it, the thumb over the edge on the front. On top of limbs.js, measured on the hand that is there.
//   const g = grip(B, L);  g(side, m, x, y, k)   m = the matrix of the sheet (its front looks along +z), x, y = the point on its edge, k = how much of it, more = this much further behind
import * as T from 'three';
// way: where the fingers point at the knuckles (inwards, up, away from him), flat: further on; knuckle: how far outside the edge and behind the sheet it is; thumb: where its last joint lies on the front; elbow: outwards, down, back
export const GRIP = { way: [.62, .2, -.76], flat: [.95, .22, -.16], knuckle: [.035, -.098], thumb: [-.004, .05, .036], elbow: [.35, -1, .1] };
export function grip(B, L) {
  const bone = n => B.bones['mixamorig_' + n], V = () => new T.Vector3(), Q = () => new T.Quaternion(), at = (b, v) => v.setFromMatrixPosition(b.matrixWorld), a = V(), b = V(), c = V(), f = V(), u = V(), n = V(), F = V(), U = V(), N = V(), to = V(), tip = V(), qa = Q(), qb = Q(), qp = Q(), m1 = new T.Matrix4(), m2 = new T.Matrix4();
  // turns a bone in the world
  const turn = (x, q) => { x.parent.getWorldQuaternion(qp); x.quaternion.premultiply(qb.copy(qp).invert().multiply(q).multiply(qp)); x.updateMatrixWorld(true); };
  const aim = (x, y, dir) => { at(y, a).sub(at(x, b)).normalize(); turn(x, qa.setFromUnitVectors(a, dir)); };
  const bones = s => [bone(s + 'Hand'), ...['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].flatMap(k => [1, 2, 3].map(i => bone(s + 'Hand' + k + i)))];
  const has = ['Left', 'Right'].every(s => bones(s).every(Boolean)), was = new Map();
  const hold = (side, m, x, y, k, more = 0) => { if (k <= 0) return; const s = side === 'Left' ? 1 : -1, H = bones(side), hand = H[0], knuckle = H[7];
    if (!has) { L.arm(side, to.set(x, y - .02, -.07).applyMatrix4(m), k); return; }
    const all = [bone(side + 'Arm'), bone(side + 'ForeArm'), ...H]; was.set(side, all.map(q => q.quaternion.clone())); const old = was.get(side);
    const dir = (v, w) => v.set(s * w[0], w[1], w[2]).normalize().transformDirection(m); dir(F, GRIP.way); U.set(0, 1, 0).transformDirection(m); U.addScaledVector(F, -U.dot(F)).normalize();
    // where the wrist has to be, and the elbow below the line from the shoulder to it
    const [up, low] = all; at(up, a); const l1 = at(low, b).distanceTo(a), l2 = at(hand, c).distanceTo(b), l3 = at(knuckle, f).distanceTo(c); const big = m.getMaxScaleOnAxis(); to.set(x - s * GRIP.knuckle[0] / big, y, (GRIP.knuckle[1] - more) / big).applyMatrix4(m).addScaledVector(F, -l3);
    N.copy(to).sub(a); const far = Math.min(l1 + l2 - .004, N.length()); N.normalize(); to.copy(a).addScaledVector(N, far); const e = (l1 * l1 - l2 * l2 + far * far) / (2 * far), hgt = Math.sqrt(Math.max(0, l1 * l1 - e * e)); dir(u, [-GRIP.elbow[0], GRIP.elbow[1], GRIP.elbow[2]]); u.addScaledVector(N, -u.dot(N)).normalize(); const elbow = tip.copy(a).addScaledVector(N, e).addScaledVector(u, hgt).clone();
    aim(up, low, elbow.clone().sub(a.setFromMatrixPosition(up.matrixWorld)).normalize()); aim(low, hand, to.clone().sub(a.setFromMatrixPosition(low.matrixWorld)).normalize());
    // the palm looks at him, the fingers go round the edge and lie flat behind it
    at(knuckle, f).sub(at(hand, c)).normalize(); at(H[4], u).sub(at(H[13], c)); u.addScaledVector(f, -u.dot(f)).normalize(); n.crossVectors(f, u); m1.makeBasis(f, u, n); n.crossVectors(F, U); m2.makeBasis(F, U, n); turn(hand, qa.setFromRotationMatrix(m2.multiply(m1.transpose())));
    for (const j of [4, 7, 10, 13]) { aim(H[j], H[j + 1], dir(V(), GRIP.flat)); aim(H[j + 1], H[j + 2], dir(V(), GRIP.flat)); }
    // the thumb: over the edge, its tip on the front
    tip.set(x + s * GRIP.thumb[0] / big, y + GRIP.thumb[1] / big, GRIP.thumb[2] / big).applyMatrix4(m); for (let i = 0; i < 6; i++) for (const j of [2, 1]) { c.copy(tip).sub(at(H[j], b)).normalize(); at(H[3], a).sub(b).normalize(); turn(H[j], qa.setFromUnitVectors(a, c)); }
    if (k < 1) { all.forEach((q, i) => { qa.copy(q.quaternion); q.quaternion.copy(old[i]).slerp(qa, k); }); all[0].updateMatrixWorld(true); } };
  hold.bones = has ? ['Left', 'Right'].flatMap(bones) : []; return hold;
}
