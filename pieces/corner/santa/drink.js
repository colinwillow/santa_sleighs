// HOW HE DRINKS, once for everybody (Colin, Dec 28, on the milk: "His arm looks kind of stupid"). Elbow out to the side at the height of his shoulder, fist round the belly of the bottle beside his mouth, its opening at his lips, its bottom up; eyes, nose and hat stay free.
//   const D = drinker(B);   after the pose of the frame:   D.head(k)   his head a little back, straight ahead, whatever the clip does with it
//   grip.step(k, 1, 1, D.lips('Right'));   grip = bottleGrip() in milk/grip.js, or the left one
import * as T from 'three';
// all directions for the right hand as [to his left, up, ahead]; the left hand mirrors them. neck: which way the bottle runs from its bottom to its opening; elbow: where the elbow goes; fingers: which way his fingers run round it; back: radians he looks up; in: metres from the middle of his lips [to his left, up, ahead], away from the cigar, which sits in the other corner
export const DRINK = { neck: [.81, -.32, -.50], elbow: [-.93, -.12, .12], fingers: [.45, .85, .30], back: .20, in: [-.022, 0, .004] };
const all = new WeakMap(); export function drinker(B) { let d = all.get(B); if (!d) all.set(B, d = build(B)); return d; }
function build(B) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), heads = ['Neck', 'Head'].map(n => B.bones['mixamorig_' + n]).filter(Boolean), head = heads[heads.length - 1], J = B.mug?.jaw?.(), left = V(), ahead = V(), up = V(0, 1, 0), p = V(), n = V(), q = new T.Quaternion(), qp = new T.Quaternion(), r = new T.Quaternion(), o = { at: V(), up: V(), pole: V(), fingers: V() };
  // without a face of his own (the elf, the old one): where the cigar would sit, and which way the head looked when the body was made
  const mouth = B.bones.cigar ? B.bones.cigar.position.clone() : V(0, .05, .14), i = B.skin.skeleton.bones.indexOf(head), rest = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(B.skin.skeleton.boneInverses[i]));
  const axes = () => { B.root.updateWorldMatrix(true, false); ahead.setFromMatrixColumn(B.root.matrixWorld, 2).setY(0).normalize(); left.crossVectors(up, ahead); }, dir = (a, s, v) => v.set(0, 0, 0).addScaledVector(left, a[0] * s).addScaledVector(up, a[1]).addScaledVector(ahead, a[2]);
  const face = () => { if (J) return J.lips(p, n); head.updateWorldMatrix(true, false); head.getWorldQuaternion(q); n.set(0, 0, 1).applyQuaternion(rest).applyQuaternion(q); return p.copy(mouth).applyMatrix4(head.matrixWorld); };
  return { head(k) { if (!(k > 0)) return; axes(); face(); const pitch = Math.asin(Math.max(-1, Math.min(1, n.y))) - DRINK.back, a = Math.atan2(n.dot(left), n.dot(ahead)); for (const b of heads) { b.parent.getWorldQuaternion(qp); r.setFromAxisAngle(left, pitch / heads.length * k).multiply(q.setFromAxisAngle(up, -a / heads.length * k)); b.quaternion.premultiply(q.copy(qp).invert().multiply(r).multiply(qp)); b.updateMatrixWorld(true); } },
    lips(side = 'Right') { const s = side === 'Right' ? 1 : -1; axes(); o.at.copy(face()); o.at.add(dir(DRINK.in, s, n)); dir(DRINK.neck, s, o.up).normalize(); dir(DRINK.elbow, s, o.pole).normalize(); dir(DRINK.fingers, s, o.fingers).normalize(); return o; } };
}
