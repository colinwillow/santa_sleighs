// Santa's body moved by hand on top of whatever clip plays: an arm that reaches for a point, a back that bends. Call after the pose of the frame. Everything is measured on the Santa who is there.
import * as T from 'three';
import { rig } from '../../pieces/corner/santa/rig.js';
const V = () => new T.Vector3();
export function limbs(B) {
  const bone = n => B.bones['mixamorig_' + n], h = V(), j = V(), w = V(), ax = V(), qw = new T.Quaternion(), qp = new T.Quaternion(), qr = new T.Quaternion(), sides = {};
  for (const s of ['Left', 'Right']) sides[s] = { arm: [bone(s + 'ForeArm'), bone(s + 'Arm')], hand: bone(s + 'HandMiddle1') || bone(s + 'Hand'), tip: bone(s + 'HandIndex3') || bone(s + 'HandIndex1') || bone(s + 'Hand') };
  B.root.updateMatrixWorld(true); const by = n => V().setFromMatrixPosition(bone(n).matrixWorld), feet = V().setFromMatrixPosition(B.root.matrixWorld).y, HIP = by('Hips').y - feet, HEAD = by('Head').y - feet, TALL = HEAD * 1.25, WIDE = by('LeftArm').distanceTo(by('RightArm')) * 1.92;
  // his nose: what sticks out furthest in the middle of the face, over the moustache and under the goggles (axes of the head)
  const nose = V().set(0, .015, .235).multiplyScalar(TALL / 1.73); { const k = B.skin, g = k.geometry, hi = k.skeleton.bones.indexOf(bone('Head')), m = new T.Matrix4().multiplyMatrices(k.skeleton.boneInverses[hi], k.bindMatrix), z = TALL / 1.73; let best = -1; for (let i = 0; i < g.attributes.position.count; i++) { h.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m); if (Math.abs(h.x) > .025 * z || h.y < -.01 * z || h.y > .06 * z || h.z < best) continue; best = h.z; nose.copy(h); } }
  const face = (p, dy = 0, dz = 0) => p.set(nose.x, nose.y + dy, nose.z + dz).applyQuaternion(bone('Head').getWorldQuaternion(qw)).add(h.setFromMatrixPosition(bone('Head').matrixWorld));
  // the hand (or its fingertip) comes to the point, the elbow bends like a real one: santa/rig.js. k = how much of it. more: { palm, fingers, along, pole, lean } as there. Gives back the metres it stays short
  const IK = rig(B); function arm(side, to, k, tip, more) { return k > 0 ? IK.hand(side, to, { ...more, k, at: tip ? 'tip' : 'mid' }) : 0; }
  // forward over his belly, radians in all; the head looks up a little against it
  function bend(a, yaw) { if (Math.abs(a) < .002) return; ax.set(Math.cos(yaw), 0, -Math.sin(yaw)); for (const [n, k] of [['Spine', .36], ['Spine1', .34], ['Spine2', .3], ['Neck', -.22]]) { const b = bone(n); if (!b) continue; b.parent.getWorldQuaternion(qp); qr.setFromAxisAngle(ax, a * k); b.quaternion.premultiply(qw.copy(qp).invert().multiply(qr).multiply(qp)); b.updateMatrixWorld(true); } }
  // all fingers but the first close to a fist, k = how far
  function point(side, k) { if (k <= 0) return; const f = (n, i) => bone(side + 'Hand' + n + i); if (!f('Pinky', 1) || !f('Index', 1)) return; const at = b => V().setFromMatrixPosition(b.matrixWorld), H0 = at(bone(side + 'Hand')), out = at(f('Index', 1)).sub(H0).cross(at(f('Pinky', 1)).sub(H0)).normalize().multiplyScalar(side === 'Right' ? 1 : -1); for (const n of ['Middle', 'Ring', 'Pinky']) { const d = at(f(n, 2)).sub(at(f(n, 1))).normalize(); ax.crossVectors(d, out).normalize(); for (const i of [1, 2, 3]) { const b = f(n, i); if (!b) continue; b.parent.getWorldQuaternion(qp); qr.setFromAxisAngle(ax, 1.25 * k); b.quaternion.premultiply(qw.copy(qp).invert().multiply(qr).multiply(qp)); b.updateMatrixWorld(true); } } }
  const hand = (side, p) => p.setFromMatrixPosition(sides[side].hand.matrixWorld);
  return { HIP, HEAD, TALL, WIDE, arm, point, bend, hand, nose: p => face(p, 0, .02), mouth: p => face(p, -.09 * TALL / 1.73, .03) };
}
