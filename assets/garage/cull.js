// Only what the camera can see is sent. pack.js wraps a lot of parts in one ball, and in a room those balls are so big that everything is always "in view"; here every lot knows its real boxes.
//   const C = cull();  C.add(packed, meshes, still)  the meshes as they were given to pack(): still = they never move, one tight box; else a box per part;  C.see(camera)  just before a picture is taken, whichever camera takes it
import * as T from 'three';
const v = new T.Vector3(), e = new T.Vector3();
export function cull() {
  const lots = [], fr = new T.Frustum(), m4 = new T.Matrix4(), box = new T.Box3(), wide = .06;
  return { lots,
    add(p, meshes, still) { if (!p) return; const L = { p, box: null, parts: [], on: true };
      if (still) { const b = L.box = new T.Box3(); for (const m of meshes) { const g = m.geometry, A = g.attributes.aA, E = g.attributes.aB, q = g.attributes.position, n = A ? Math.min(A.count, g.instanceCount) : q.count; for (let i = 0; i < n; i++) { b.expandByPoint(v.fromBufferAttribute(A || q, i).applyMatrix4(m.matrixWorld)); if (A) b.expandByPoint(e.fromBufferAttribute(E, i).applyMatrix4(m.matrixWorld)); } } b.expandByScalar(wide); }
      else { const by = new Map(); for (const m of meshes) { const b = by.get(m.parent) || by.set(m.parent, new T.Box3()).get(m.parent), g = m.geometry; if (g.attributes.aA) b.union(g.boundingBox); else b.union(new T.Box3().setFromBufferAttribute(g.attributes.position)); } L.parts = [...by]; }
      lots.push(L); },
    // boxes are taken before the room is put in its place in the world: move them along
    shift(x, y, z) { for (const L of lots) if (L.box) L.box.translate(v.set(x, y, z)); },
    see(cam) { fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const L of lots) { const on = this.whole || (L.box ? fr.intersectsBox(L.box) : L.parts.some(([g, s]) => { return fr.intersectsBox(box.copy(s).applyMatrix4(g.matrixWorld).expandByScalar(wide)); })); for (const M of L.p.meshes) M.visible = on || !L.box && !M.frustumCulled; L.on = on; } } };
}
