// Somebody small held by the cloth between his shoulders (throw.js): the back of his own suit is drawn out to a tip that lies in the fist, so the fist is behind him and not in him.
//   const C = scruff(B, { bone, up, out, wide, pinch });   C.on(true / false)   C.at(v) = where the tip is now, in the world   C.worn(shape)
// up: how far below his neck, out: how far the fist stands off his back, wide: how much cloth comes along, pinch: how far it gathers. The points hang on one bone, so it is worked out once; held he wears that shape, let go his own one again
import * as T from 'three';
const V = () => new T.Vector3();
export function scruff(B, o = {}) {
  const { up, out, wide, pinch } = { up: .19, out: .085, wide: .22, pinch: .72, ...o }, sk = B.skin.skeleton, bone = B.bones['mixamorig_Spine2'], neck = B.bones['mixamorig_Neck'], bi = sk.bones.indexOf(bone), W = new T.Matrix4(), tip = V(), root = V(), p = V(), d = V(), own = new Map(); let ready = false, on = false;
  const frame = () => W.multiplyMatrices(bone.matrixWorld, sk.boneInverses[bi]);
  function learn() { ready = true; bone.updateWorldMatrix(true, false); const s = 1 / frame().getMaxScaleOnAxis(), n = V().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(neck)]).invert()), y = n.y - up * s, A = B.skin.geometry.attributes.position; let z = 0, near = 0;
    for (let i = 0; i < A.count; i++) { p.fromBufferAttribute(A, i).applyMatrix4(B.skin.bindMatrix); if (Math.abs(p.x - n.x) < .06 * s && Math.abs(p.y - y) < .06 * s && p.z < n.z) { if (!near || p.z < z) z = p.z; near = 1; } }
    if (!near) z = n.z - .15 * s; root.set(n.x, y, z); tip.set(n.x, y + .02 * s, z - out * s); const R = wide * s;
    B.root.traverse(m => { if (!m.isSkinnedMesh) return; const g0 = m.geometry, A0 = g0.attributes.position, I = g0.attributes.skinIndex, g = new T.BufferGeometry(), a = new Float32Array(A0.count * 3), back = new T.Matrix4().copy(m.bindMatrix).invert(), mine = m.skeleton.bones.indexOf(bone); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); for (const x of g0.groups) g.addGroup(x.start, x.count, x.materialIndex); g.boundingSphere = g0.boundingSphere; g.boundingBox = g0.boundingBox; g.setDrawRange(g0.drawRange.start, g0.drawRange.count);
      for (let i = 0; i < A0.count; i++) { p.fromBufferAttribute(A0, i); if (I.getX(i) === mine) { p.applyMatrix4(m.bindMatrix); const l = p.distanceTo(root) / R; if (l < 1 && p.z < n.z) { const w = (1 - l * l) ** 2; d.copy(root).lerp(tip, w); d.z -= .02 * s * w * w; p.x += (d.x - p.x) * w * pinch; p.y += (d.y - p.y) * w * pinch; p.z += (d.z - p.z) * Math.min(1, w * 1.15); } p.applyMatrix4(back); } p.toArray(a, i * 3); }
      g.setAttribute('position', new T.BufferAttribute(a, 3)); own.set(m, [g0, g]); }); }
  return { /* for whoever switches his shape near and far: the one to put on now */ worn(g1) { if (on) for (const [g0, g] of own.values()) if (g1 === g0) return g; return g1; }, on(x) { if (x === on) return; if (x && !ready) learn(); on = x; for (const [m, [g0, g]] of own) if (m.geometry === (x ? g0 : g)) m.geometry = x ? g : g0; },
    at(v) { if (!ready) learn(); bone.updateWorldMatrix(true, false); return v.copy(tip).applyMatrix4(frame()); } };
}
