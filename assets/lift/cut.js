// CUTS A PIECE OUT OF A FLOOR, with everything that lies flat on it: what is inside the rectangle goes into a group of its own, exactly along the edge. For the meshes the kit makes, before they are poured together.
//   const G = cutout(meshes, { x0, x1, z0, z1 }, low);   low = up to which height things lie on the floor. Rectangle and heights in the axes of the root the meshes hang on (without turn or scale)
import * as T from 'three';
export function cutout(root, list, R, low = .14) {
  const G = new T.Group(), v = new T.Vector3(), inv = root.matrixWorld.clone().invert(), m4 = new T.Matrix4(); G.name = 'floorpiece';
  const planes = [[0, 1, R.x0], [0, -1, R.x1], [2, 1, R.z0], [2, -1, R.z1]], side = (p, [k, s, c]) => (p[k] - c) * s;
  for (const m of list) {
    const g = m.geometry, names = Object.keys(g.attributes), at = names.map(n => g.attributes[n]), M = m4.multiplyMatrices(inv, m.matrixWorld).clone(), inn = at.map(() => []), out = at.map(() => []); if (g.index) continue;
    const put = (box, i) => at.forEach((a, k) => { for (let j = 0; j < a.itemSize; j++) box[k].push(a.array[i * a.itemSize + j]); });
    if (g.attributes.aA) { // lines: each one goes where its middle is
      const A = g.attributes.aA, B = g.attributes.aB, inst = names.filter(n => g.attributes[n].isInstancedBufferAttribute); let hit = 0; const to = []; for (let i = 0; i < A.count; i++) { v.set((A.getX(i) + B.getX(i)) / 2, (A.getY(i) + B.getY(i)) / 2, (A.getZ(i) + B.getZ(i)) / 2).applyMatrix4(M); to.push(v.x > R.x0 && v.x < R.x1 && v.z > R.z0 && v.z < R.z1 && v.y < low); hit += to[i]; } if (!hit) continue;
      const make = on => { const q = new T.InstancedBufferGeometry(); if (g.index) q.setIndex(g.index); for (const n of names) { const a = g.attributes[n]; if (!inst.includes(n)) { q.setAttribute(n, a); continue; } const l = []; for (let i = 0; i < a.count; i++) if (to[i] === on) for (let j = 0; j < a.itemSize; j++) l.push(a.array[i * a.itemSize + j]); q.setAttribute(n, new T.InstancedBufferAttribute(new a.array.constructor(l), a.itemSize, a.normalized)); } q.instanceCount = on ? hit : A.count - hit; q.boundingSphere = g.boundingSphere?.clone() || null; return q; };
      add(m, make(true), M); m.geometry = make(false); continue; }
    const pi = names.indexOf('position'), nvert = at[pi].count, one = i => ({ a: at.map(a => Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize))), p: v.fromBufferAttribute(at[pi], i).applyMatrix4(M).toArray() }), mix = (p, q, t) => ({ a: p.a.map((x, k) => names[k] === 'aK' ? x : x.map((y, j) => y + (q.a[k][j] - y) * t)), p: p.p.map((y, j) => y + (q.p[j] - y) * t) }), fan = (box, P) => { for (let i = 1; i < P.length - 1; i++) for (const w of [P[0], P[i], P[i + 1]]) w.a.forEach((x, k) => box[k].push(...x)); }; let hit = 0;
    for (let i = 0; i < nvert; i += 3) { let P = [one(i), one(i + 1), one(i + 2)]; const ys = P.map(w => w.p[1]), cx = (P[0].p[0] + P[1].p[0] + P[2].p[0]) / 3, cz = (P[0].p[2] + P[1].p[2] + P[2].p[2]) / 3;
      if (Math.max(...ys) > low || planes.some(q => P.every(w => side(w.p, q) <= 0))) { fan(out, P); continue; }
      if (Math.max(...ys) - Math.min(...ys) > .05) { const on = cx > R.x0 && cx < R.x1 && cz > R.z0 && cz < R.z1; hit += on; fan(on ? inn : out, P); continue; }
      for (const q of planes) { const a = [], b = []; for (let k = 0; k < P.length; k++) { const s = P[k], e = P[(k + 1) % P.length], ds = side(s.p, q), de = side(e.p, q); (ds >= 0 ? a : b).push(s); if (ds * de < 0) { const x = mix(s, e, ds / (ds - de)); a.push(x); b.push(x); } } if (b.length > 2) fan(out, b); P = a; if (P.length < 3) break; } if (P.length > 2) { hit++; fan(inn, P); } }
    if (!hit) continue; const geo = box => { const q = new T.BufferGeometry(); at.forEach((a, k) => q.setAttribute(names[k], new T.BufferAttribute(new a.array.constructor(box[k]), a.itemSize, a.normalized))); q.computeBoundingSphere(); return q; }; add(m, geo(inn), M); m.geometry = geo(out);
  }
  function add(m, g, M) { const c = new T.Mesh(g, m.material); M.decompose(c.position, c.quaternion, c.scale); c.renderOrder = m.renderOrder; c.frustumCulled = !g.attributes.aA; c.userData.noShadow = true; c.layers.mask = m.layers.mask; if (m.onBeforeRender !== T.Object3D.prototype.onBeforeRender) c.onBeforeRender = m.onBeforeRender; G.add(c); }
  return G;
}
