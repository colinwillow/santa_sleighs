// A room looked into through its gate, dozing: only the triangles that can be seen from the street through the opening, that face it and are more than a few pixels there, poured into a few meshes that stand still. The same materials, so the same light and colours.
//   const g = await peek(roots, gate, ring, rest)   a group in the world's axes, not in the scene yet;   drop(g) = its memory back
// gate = { x0, x1, y1, z }: the opening, the street lies at smaller z. ring = { eyes: [[x, y, z] ...], near: z of the nearest eye, px: what is smaller than that seen from there is left out }. rest() = a pause between two pieces, so that no frame waits for it.
import * as T from 'three';
// what is a lot of triangles is poured into blocks of the room, so many across and so many deep, and see(g, camera) sends only those in the picture and in the slice behind the open gate: from beside it that is a part of them. most = below that many triangles one block does
const BLOCK = { across: 4, deep: 2, most: 2500, room: .12 }, sight = new T.Frustum(), look4 = new T.Matrix4(), from = new T.Vector3();
// what of the gate is in the picture, as a polygon; a block has to lie behind that. Nothing of the gate in the picture: nothing of the room either
const poly = Array.from({ length: 12 }, () => new T.Vector3()), poly2 = Array.from({ length: 12 }, () => new T.Vector3()), side = Array.from({ length: 12 }, () => new T.Plane()), heart = new T.Vector3(), corner = new T.Vector3();
export const see = (g, cam, gate) => {
  const m = BLOCK.room; sight.setFromProjectionMatrix(look4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); from.setFromMatrixPosition(cam.matrixWorld); const out = from.z < gate.z - .02; let a = poly, b = poly2, n = 4;
  if (out) { a[0].set(gate.x0 - m, -.3, gate.z); a[1].set(gate.x1 + m, -.3, gate.z); a[2].set(gate.x1 + m, gate.y1 + m, gate.z); a[3].set(gate.x0 - m, gate.y1 + m, gate.z);
    for (const q of sight.planes) { let k = 0; for (let i = 0; i < n; i++) { const u = a[i], w = a[(i + 1) % n], du = q.distanceToPoint(u) + .1, dw = q.distanceToPoint(w) + .1; if (du >= 0 && k < 12) b[k++].copy(u); if (du * dw < 0 && k < 12) b[k++].lerpVectors(u, w, du / (du - dw)); } n = k; [a, b] = [b, a]; if (n < 3) break; }
    if (n >= 3) { heart.set(0, 0, 0); for (let i = 0; i < n; i++) heart.addScaledVector(a[i], 1 / n); for (let i = 0; i < n; i++) { side[i].setFromCoplanarPoints(from, a[i], a[(i + 1) % n]); if (side[i].distanceToPoint(heart) < 0) side[i].negate(); } } }
  for (const o of g.children) { const B = o.userData.block; if (!B) continue; let on = sight.intersectsBox(B); if (on && out) { on = n >= 3; for (let i = 0; i < n && on; i++) { const q = side[i].normal; if (q.lengthSq() < .5) continue; corner.set(q.x > 0 ? B.max.x : B.min.x, q.y > 0 ? B.max.y : B.min.y, q.z > 0 ? B.max.z : B.min.z); if (side[i].distanceToPoint(corner) < 0) on = false; } } o.visible = on; }
};
const KEYS = ['position', 'normal', 'color', 'uv', 'aK'], INK = ['aA', 'aB', 'aC', 'aS'];
export const drop = g => { g?.traverse(m => m.geometry?.dispose()); g?.removeFromParent(); };
//   prep(): called just before everything is read, gives back what undoes it (parts that only step aside for the camera are put back that long)
export async function peek(roots, gate, ring, rest, prep) {
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), n3 = new T.Matrix3(), bag = new Map(), out = new T.Group(), { eyes, px, near } = ring;
  const through = (e, x, y, z, r) => { if (z < gate.z - .25) return true; const t = (gate.z - e[2]) / (z - e[2] || 1e-6), X = e[0] + (x - e[0]) * t, Y = e[1] + (y - e[1]) * t, q = r * t + .06; return X > gate.x0 - q && X < gate.x1 + q && Y < gate.y1 + q; };
  // the kit's packed meshes (assets/pack.js) only draw what these hold
  const all = [], undo = prep?.(); for (const o of roots) { o.updateMatrixWorld(true); o.traverseVisible(m => { if (m.isMesh && !m.isSkinnedMesh && !m.userData.packed && m.geometry.attributes.position) all.push({ m, W: m.matrixWorld.clone() }); }); }
  undo?.();
  for (const { m, W } of all) {
    const g = m.geometry, A = g.attributes.aA, p = g.attributes.position, e = W.elements; if (Math.hypot(e[0], e[1], e[2]) < .01 || e[13] < -1) continue;
    const key = m.material.uuid + (A ? 'i' : g.attributes.aK ? 'f' : 'h') + m.renderOrder, B = bag.get(key) || bag.set(key, { m, ink: !!A, cells: [], n: 0, k: (A ? INK : KEYS).filter(k => g.attributes[k]) }).get(key), keep = []; /* what lies on the sill or before it is seen past the gate as well: always sent */ const put = (x, z, ...l) => { const c = z < gate.z + .05 ? BLOCK.across * BLOCK.deep : Math.min(BLOCK.across - 1, Math.max(0, Math.floor((x - gate.x0 + 1.2) / (gate.x1 - gate.x0 + 2.4) * BLOCK.across))) + BLOCK.across * Math.min(BLOCK.deep - 1, Math.max(0, Math.floor((z - gate.z) / 6.5 * BLOCK.deep))); (keep[c] ||= []).push(...l); B.n += A ? 2 : 1; };
    if (A) { const E = g.attributes.aB, count = Math.min(A.count, g.instanceCount); for (let i = 0; i < count; i++) { a.fromBufferAttribute(A, i).applyMatrix4(W); b.fromBufferAttribute(E, i).applyMatrix4(W); const l = a.distanceTo(b) / 2; a.lerp(b, .5); if (l / Math.max(1, a.z - near) > px * 1.5 && eyes.some(e => through(e, a.x, a.y, a.z, l))) put(a.x, a.z, i); } }
    else { const I = g.index, count = I ? I.count : p.count, back = m.material.side === T.BackSide ? -1 : 1, two = m.material.side === T.DoubleSide, id = i => I ? I.getX(i) : i;
      for (let i = 0; i < count; i += 3) { const l = [id(i), id(i + 1), id(i + 2)]; a.fromBufferAttribute(p, l[0]).applyMatrix4(W); b.fromBufferAttribute(p, l[1]).applyMatrix4(W); c.fromBufferAttribute(p, l[2]).applyMatrix4(W); const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3, r = Math.max(Math.hypot(a.x - x, a.y - y, a.z - z), Math.hypot(b.x - x, b.y - y, b.z - z), Math.hypot(c.x - x, c.y - y, c.z - z)); if (r / Math.max(1, z - near) < px) continue; n.crossVectors(b.sub(a), c.sub(a)).normalize().multiplyScalar(back);
        if (eyes.some(e => { if (!two) { const dx = e[0] - x, dy = e[1] - y, dz = e[2] - z; if (n.x * dx + n.y * dy + n.z * dz < -.03 * Math.hypot(dx, dy, dz)) return false; } return through(e, x, y, z, r); })) put(x, z, ...l); } }
    keep.forEach((l, i) => { (B.cells[i] ||= []).push([m, l, W]); }); await rest?.();
  }
  const pour = []; for (const B of bag.values()) { const l = B.cells.filter(Boolean), sill = B.cells[BLOCK.across * BLOCK.deep]; if (B.n < BLOCK.most) { if (l.length) pour.push({ ...B, list: l.flat(), block: !sill }); } else for (const list of l) pour.push({ ...B, list, block: list !== sill }); }
  for (const { m, ink, list, k, block } of pour) { const count = list.reduce((s, l) => s + l[1].length, 0); if (!count) continue; const g = ink ? new T.InstancedBufferGeometry() : new T.BufferGeometry(), box = new T.Box3();
    for (const name of k) { const like = list[0][0].geometry.attributes[name], size = like.itemSize, norm = like.normalized, arr = new like.array.constructor(count * size); let o = 0; for (const [q, keep, W] of list) { const at = q.geometry.attributes[name], z = at.itemSize, s = W.getMaxScaleOnAxis(); n3.getNormalMatrix(W);
        for (const i of keep) { if (name === 'position' || name === 'aA' || name === 'aB') { a.fromBufferAttribute(at, i).applyMatrix4(W); box.expandByPoint(a); arr[o] = a.x; arr[o + 1] = a.y; arr[o + 2] = a.z; if (size > 3) arr[o + 3] = at.getW(i) * s; } else if (name === 'normal') { a.fromBufferAttribute(at, i).applyMatrix3(n3).normalize(); arr[o] = Math.round(a.x * 127); arr[o + 1] = Math.round(a.y * 127); arr[o + 2] = Math.round(a.z * 127); } else for (let e = 0; e < size; e++) arr[o + e] = at.array[i * z + e]; o += size; } }
      g.setAttribute(name, ink ? new T.InstancedBufferAttribute(arr, size, norm) : new T.BufferAttribute(arr, size, norm)); }
    if (ink) { g.setAttribute('position', list[0][0].geometry.attributes.position.clone()); g.setIndex(list[0][0].geometry.index.clone()); g.instanceCount = count; } g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += .1;
    const o = new T.Mesh(g, m.material); o.renderOrder = m.renderOrder; o.userData.noShadow = true; o.userData.town = true; if (block) o.userData.block = box.expandByScalar(BLOCK.room); out.add(o); await rest?.(); }
  return out;
}
