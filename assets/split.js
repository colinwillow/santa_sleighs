// The street is one block of 66,000 triangles and was always drawn whole, also the half behind Santa. split(scene) cuts every big still block into strips along the street, so that what the camera does not see costs nothing. The paint, the material and the look stay as they are.
// The old block stays where it is, for whoever reads its triangles (assets/weapons/shots.js) or switches it on and off; only its strips are drawn.
import * as T from 'three';
export function split(scene, long = 12, least = 5000) {
  const big = []; scene.children.forEach(top => top.traverse(m => { const g = m.geometry; if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.frustumCulled || g.isInstancedBufferGeometry || m.layers.mask === 0 || m.children.length || (top !== m && top.children.length > 12)) return; if ((g.index ? g.index.count : g.attributes.position.count) / 3 >= least) big.push(m); }));
  let made = 0; const v = new T.Vector3();
  for (const m of big) { const g = m.geometry, P = g.attributes.position, n = (g.index ? g.index.count : P.count) / 3, at = i => g.index ? g.index.getX(i) : i, bins = new Map(); for (let i = 0; i < n; i++) { const z = (P.getZ(at(i * 3)) + P.getZ(at(i * 3 + 1)) + P.getZ(at(i * 3 + 2))) / 3, k = Math.max(-5, Math.min(0, Math.floor(z / long))); let b = bins.get(k); if (!b) bins.set(k, b = []); b.push(at(i * 3), at(i * 3 + 1), at(i * 3 + 2)); }
    if (bins.size < 2) continue;
    for (const ix of bins.values()) { const c = new T.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(new T.BufferAttribute(P.count > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); const box = new T.Box3(); for (const i of ix) box.expandByPoint(v.fromBufferAttribute(P, i)); c.boundingBox = box; c.boundingSphere = box.getBoundingSphere(new T.Sphere()); c.boundingSphere.radius += .3; const s = new T.Mesh(c, m.material); s.renderOrder = m.renderOrder; Object.assign(s.userData, m.userData); s.onBeforeRender = m.onBeforeRender; s.onAfterRender = m.onAfterRender; m.add(s); made++; }
    m.layers.mask = 0; }
  return made;
}
