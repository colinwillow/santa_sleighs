// The street as one mesh is drawn whole, whichever way you look. Cut into blocks along the street (same vertices, only new lists of triangles) it leaves room for the sign: only what is in view is drawn.
import * as T from 'three';
// LINE: from here on the thick outline shells of round things are left out (thinner than a pixel, 7,000 triangles)
const MIN = 900, LINE = 20;
function cut(m, zs, side) {
  const g = m.geometry, P = g.attributes.position, A = g.attributes.aA, B = g.attributes.aB, ink = !!g.isInstancedBufferGeometry, n = ink ? A.count : P.count / 3, bin = new Map(), v = new T.Vector3(); if (g.index || n < MIN) return null;
  const at = (z, x) => zs.filter(q => z > q).length * 2 + (side && x > -.5 ? 1 : 0);
  for (let i = 0; i < n; i++) { const k = ink ? at((A.getZ(i) + B.getZ(i)) / 2, A.getX(i)) : at((P.getZ(i * 3) + P.getZ(i * 3 + 1) + P.getZ(i * 3 + 2)) / 3, P.getX(i * 3)); if (!bin.has(k)) bin.set(k, []); bin.get(k).push(i); }
  return [...bin.values()].map(l => {
    const box = new T.Box3(); let h;
    if (ink) { h = new T.InstancedBufferGeometry(); h.setAttribute('position', P); h.setIndex(g.index0); for (const k of ['aA', 'aB', 'aC', 'aS']) { const a = g.attributes[k], s = a.itemSize, q = new a.array.constructor(l.length * s); l.forEach((i, j) => { for (let c = 0; c < s; c++) q[j * s + c] = a.array[i * s + c]; }); h.setAttribute(k, new T.InstancedBufferAttribute(q, s, a.normalized)); } h.instanceCount = l.length; for (const i of l) { box.expandByPoint(v.set(A.getX(i), A.getY(i), A.getZ(i))); box.expandByPoint(v.set(B.getX(i), B.getY(i), B.getZ(i))); } box.expandByScalar(.1); }
    else { h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); const ix = new Uint32Array(l.length * 3); l.forEach((i, j) => { for (let c = 0; c < 3; c++) { ix[j * 3 + c] = i * 3 + c; box.expandByPoint(v.fromBufferAttribute(P, i * 3 + c)); } }); h.setIndex(new T.BufferAttribute(ix, 1)); box.expandByScalar(.06); }
    h.boundingSphere = box.getBoundingSphere(new T.Sphere()); const o = new T.Mesh(h, m.material); o.userData = { ...m.userData, box }; o.renderOrder = m.renderOrder; o.frustumCulled = false; return o; });
}
const q = new T.Vector4();
// out of sight: all eight corners beyond one edge of the view
export function seen(b, M) { const n = [0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { const { x, y, w } = q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z, 1).applyMatrix4(M); if (x < -w) n[0]++; if (x > w) n[1]++; if (y < -w) n[2]++; if (y > w) n[3]++; if (w < .05) n[4]++; } return !n.includes(8); }
export function blocks(S) {
  const all = [], swap = (p, zs, side, more) => { for (const m of [...p.children]) { if (!m.isMesh || m === S.road || m.isSkinnedMesh) continue; if (m.geometry.isInstancedBufferGeometry) { if (!m.geometry.attributes.aA) continue; m.geometry.index0 = m.geometry.index; m.geometry.index = null; } const g = m.geometry, line = !g.attributes.aA && !g.attributes.aK, l = cut(m, line && more ? [...zs, ...more].sort((a, b) => a - b) : zs, side); if (l && line) for (const o of l) o.userData.line = true; if (!l) { if (m.geometry.index0) m.geometry.index = m.geometry.index0; continue; } p.remove(m); p.add(...l); all.push(...l); } };
  swap(S.scene, [-44, -17, -6], false, [-30, -23]); swap(S.far, [-60], false); swap(S.rear, [3, 7, 11, 16], true);
  return { all, show(M, eye) { for (const o of all) o.visible = !M || ((!o.userData.line || !eye || o.userData.box.distanceToPoint(eye) < LINE) && seen(o.userData.box, M)); } };
}
