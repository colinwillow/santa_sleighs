// Clothes on Santa. Each piece hangs on one bone; what it replaces (his own hat) is folded away and comes back when he takes it off.
//   const W = await wear(H, 'hat');  every frame after H.step: W.step(dt, t);  W.drop();
import * as T from 'three';
import { make } from '../kit.js';
// at = where the piece stands, in metres from between his feet when he stands straight. s = size. rot = pitch, yaw, roll. hides = bones that shrink away
export const WEAR = {
  hat: { bone: 'Head', at: [0, 1.25, -.06], s: 2.02, rot: [-.28, 0, 0], hides: ['hat_01'] },
  scarf: { bone: 'Neck', at: [0, 1.0, .01], s: 2.12, rot: [.05, 0, 0] },
  // over his own hat: both sit on the white brim
  antlers: { bone: 'Head', at: [0, 1.5, -.02], s: 1.85, rot: [-.12, 0, 0] },
  crown: { bone: 'Head', at: [0, 1.65, .015], s: 2.2, rot: [-.1, 0, .1], hides: ['hat_01'] },
};
WEAR.scarf_green = WEAR.scarf;
export async function wear(H, id, o = {}) {
  const K = { ...WEAR[id], ...o }, A = await make('finds/' + id, null, o.opt || {}), B = H.B, bone = B.bones['mixamorig_' + K.bone], g = new T.Group(), gone = (K.hides || []).map(n => B.bones[n]).filter(Boolean), was = gone.map(b => b.scale.clone());
  // measured once against the pose his bones were bound in, so it sits the same however he stands when he puts it on
  const sk = B.skin.skeleton, i = sk.bones.indexOf(bone); g.position.set(...K.at); g.rotation.set(...K.rot, 'YXZ'); g.scale.setScalar(K.s); { const h = new T.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(B.bones.mixamorig_Hips)].clone().invert()); g.position.add(h).sub(new T.Vector3(0, .767, -.027)); } g.updateMatrix(); g.matrix.premultiply(sk.boneInverses[i]); g.matrix.decompose(g.position, g.quaternion, g.scale); g.add(A.root); bone.add(g);
  for (const b of gone) b.scale.setScalar(.001);
  return { A, g, K, step(dt, t) { A.step(dt, t); for (const b of gone) b.scale.setScalar(.001); }, drop() { bone.remove(g); gone.forEach((b, j) => b.scale.copy(was[j])); } };
}
