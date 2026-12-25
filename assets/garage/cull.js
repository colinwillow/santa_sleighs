// Only what the camera can see is sent. pack.js wraps a lot of parts in one ball, and in a room those balls are so big that everything is always "in view"; here every lot knows its real boxes.
//   const C = cull();  C.add(packed, meshes, still)  the meshes as they were given to pack(): still = they never move, one tight box; else a box per part;  C.see(camera)  just before a picture is taken, whichever camera takes it
import * as T from 'three';
// from further off, what would be a speck of a point or two stays away: SPECK = radius of a triangle by distance, for the paint and for the outline behind it
const SPECK = { fill: .0042, hull: .0052 }, STEP = .5, c = new T.Vector3(), u = new T.Vector3(), eye = new T.Vector3();
// the triangles of one mesh, the big ones first, and how big each is
function order(M) { const g = M.geometry, p = g.attributes.position, n = p.count / 3, r = new Float32Array(n); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i * 3); e.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2); u.copy(v).add(e).add(c).divideScalar(3); r[i] = Math.max(u.distanceTo(v), u.distanceTo(e), u.distanceTo(c)); } const o = [...r.keys()].sort((x, y) => r[y] - r[x]), I = new Uint32Array(n * 3); o.forEach((t, i) => { I[i * 3] = t * 3; I[i * 3 + 1] = t * 3 + 1; I[i * 3 + 2] = t * 3 + 2; }); g.setIndex(new T.BufferAttribute(I, 1)); return g.userData.big = Float32Array.from(o, t => r[t]); }
const v = new T.Vector3(), e = new T.Vector3();
export function cull() {
  const lots = [], fr = new T.Frustum(), m4 = new T.Matrix4(), box = new T.Box3(), wide = .06;
  return { lots,
    add(p, meshes, still) { if (!p) return; for (const M of p.meshes) if (!M.geometry.attributes.aA) order(M); const L = { p, box: null, parts: [], on: true };
      if (still) { const b = L.box = new T.Box3(); for (const m of meshes) { const g = m.geometry, A = g.attributes.aA, E = g.attributes.aB, q = g.attributes.position, n = A ? Math.min(A.count, g.instanceCount) : q.count; for (let i = 0; i < n; i++) { b.expandByPoint(v.fromBufferAttribute(A || q, i).applyMatrix4(m.matrixWorld)); if (A) b.expandByPoint(e.fromBufferAttribute(E, i).applyMatrix4(m.matrixWorld)); } } b.expandByScalar(wide); }
      else { const by = new Map(); for (const m of meshes) { const b = by.get(m.parent) || by.set(m.parent, new T.Box3()).get(m.parent), g = m.geometry; if (g.attributes.aA) b.union(g.boundingBox); else b.union(new T.Box3().setFromBufferAttribute(g.attributes.position)); } L.parts = [...by]; }
      lots.push(L); },
    // boxes are taken before the room is put in its place in the world: move them along
    shift(x, y, z) { for (const L of lots) if (L.box) L.box.translate(v.set(x, y, z)); },
    see(cam) { fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); eye.setFromMatrixPosition(cam.matrixWorld); for (const L of lots) { let far = L.box ? L.box.distanceToPoint(eye) : 1e9; if (!L.box) for (const [g, s] of L.parts) far = Math.min(far, box.copy(s).applyMatrix4(g.matrixWorld).distanceToPoint(eye)); const on = this.whole || (L.box ? fr.intersectsBox(L.box) : L.parts.some(([g, s]) => { return fr.intersectsBox(box.copy(s).applyMatrix4(g.matrixWorld).expandByScalar(wide)); })); for (const M of L.p.meshes) { M.visible = on || !L.box && !M.frustumCulled; const g = M.geometry; if (!M.visible || g.attributes.aA) continue; const big = g.userData.big || order(M), least = this.whole ? 0 : Math.floor(far / STEP) * STEP * (g.attributes.aK ? SPECK.fill : SPECK.hull); let q = 0, w = big.length; while (q < w) { const h = (q + w) >> 1; if (big[h] >= least) q = h + 1; else w = h; } g.setDrawRange(0, q * 3); } L.on = on; } } };
}
