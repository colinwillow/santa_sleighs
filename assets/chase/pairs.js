// THE GROUND IN FEWER PIECES, for this page alone: he looks far down the road, so nearly a hundred ground tiles stand in the picture, each one a draw. Every tile is joined with its nearest free neighbour, the picture stays the same.
//   pairs(L.tiles)   once, when the land stands and before the first picture
import * as T from 'three';
export function pairs(tiles) {
  const free = tiles.filter(m => m.geometry.index && m.geometry.boundingSphere), c = m => m.geometry.boundingSphere.center, left = new Set(free); let made = 0;
  for (const a of free) { if (!left.has(a)) continue; left.delete(a); let b = null, best = 100; for (const o of left) { if (o.material !== a.material) continue; const d = Math.hypot(c(o).x - c(a).x, c(o).z - c(a).z); if (d < best) { best = d; b = o; } } if (!b) continue; left.delete(b);
    const G = new T.BufferGeometry(), A = a.geometry, B = b.geometry, n = A.attributes.position.count; for (const k in A.attributes) { const p = A.attributes[k], q = B.attributes[k], o = new p.array.constructor(p.array.length + q.array.length); o.set(p.array); o.set(q.array, p.array.length); G.setAttribute(k, new T.BufferAttribute(o, p.itemSize, p.normalized)); }
    const I = new Uint32Array(A.index.count + B.index.count); I.set(A.index.array); for (let i = 0; i < B.index.count; i++) I[A.index.count + i] = B.index.array[i] + n; G.setIndex(new T.BufferAttribute(I, 1)); G.computeBoundingSphere(); a.geometry = G; A.dispose(); B.dispose(); b.removeFromParent(); tiles.splice(tiles.indexOf(b), 1); made++; }
  return made;
}
