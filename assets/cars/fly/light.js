// Above the roofs nobody sees an icicle or a bolt. Once, at the start, the pieces of the street's big meshes are put in order, large ones first; high up only the front part of that list is drawn.
// Nothing is copied and nothing changes on the ground: there the whole list is drawn.
export function sorted(m, least) {
  const g = m.geometry;
  if (g.isInstancedBufferGeometry) { // ink lines: by length
    const n = g.instanceCount, A = g.attributes.aA, B = g.attributes.aB, len = i => Math.hypot(A.getX(i) - B.getX(i), A.getY(i) - B.getY(i), A.getZ(i) - B.getZ(i)), l = Float32Array.from({ length: n }, (_, i) => len(i)), o = order(n, i => l[i] >= least); if (!o) return null;
    for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute) shuffle(a, o.list, 1); }
    return on => { g.instanceCount = on ? o.big : n; }; }
  if (g.index) return null;
  // triangles that share a corner are one piece
  const P = g.attributes.position, n = P.count / 3 | 0, up = new Int32Array(n).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), box = new Float32Array(n * 6);
  for (let i = 0; i < P.count; i++) { const t = i / 3 | 0, k = `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`, q = at.get(k); if (q === undefined) at.set(k, t); else up[root(t)] = root(q); }
  for (let t = 0; t < n; t++) box.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], t * 6);
  for (let i = 0; i < P.count; i++) { const r = root(i / 3 | 0) * 6; for (const [j, v] of [P.getX(i), P.getY(i), P.getZ(i)].entries()) { box[r + j] = Math.min(box[r + j], v); box[r + 3 + j] = Math.max(box[r + 3 + j], v); } }
  // rows of icicles and the snow along the eaves: long, but thin
  const C = g.attributes.color, snow = t => C && C.getX(t * 3) > .75 && C.getY(t * 3) > .7 && C.getZ(t * 3) > .6;
  const o = order(n, t => { const r = root(t) * 6; const d = [box[r + 3] - box[r], box[r + 4] - box[r + 1], box[r + 5] - box[r + 2]]; return Math.hypot(...d) >= least && !(box[r + 1] > 2.4 && Math.min(...d) < .36 && snow(r / 6)); }); if (!o) return null;
  for (const k in g.attributes) shuffle(g.attributes[k], o.list, 3);
  return on => { g.setDrawRange(0, on ? o.big * 3 : Infinity); };
}
function order(n, big) { const a = [], b = []; for (let i = 0; i < n; i++) (big(i) ? a : b).push(i); return b.length ? { list: a.concat(b), big: a.length } : null; }
function shuffle(a, list, per) { const w = a.itemSize * per, s = a.array.slice(); list.forEach((from, to) => { for (let j = 0; j < w; j++) a.array[to * w + j] = s[from * w + j]; }); a.needsUpdate = true; }
// all of the street but the sky, him and the sleigh; returns high(on)
export function lighter(S, skip, street = S.scene.children) {
  const f = []; for (const c of street) if (!skip.includes(c)) c.traverse(m => { const g = m.geometry; if (!g || m.isSkinnedMesh || m.isPoints || !(g.isInstancedBufferGeometry ? g.attributes.aA && g.attributes.aB : g.attributes.position.count > 1500)) return; const q = sorted(m, g.isInstancedBufferGeometry ? .3 : .55); if (q) f.push(q); });
  let was = false; return on => { if (on === was) return; was = on; for (const q of f) q(on); };
}
