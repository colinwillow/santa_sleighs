// What of the street is drawn: it is cut into pieces along its length, so what lies behind the camera is left out, and a piece far away goes without its outline shell and its hair-thin lines.
import * as T from 'three';
import { Build } from './build.js';
// camera further than this from a piece: without the fine parts. thin: lines up to this wide (metres) are fine parts
export const FAR = { from: 21, shell: 16, thin: .0125 };
const KIND = { solid: [['p', 3], ['n', 4], ['c', 4], ['u', 2], ['k', 4]] }; KIND.free = KIND.cut = KIND.solid;
// cuts builder B at these z (falling), and down the middle of the road if sides; gives { B, fine } for each piece
export function cut(B, at, sides) {
  const L = Array.from({ length: (at.length + 1) * 2 }, () => ({ B: new Build(), fine: new Build() })), zone = (x, z) => { let i = 0; while (i < at.length && z < at[i]) i++; return L[i * 2 + (sides && x > 0 ? 1 : 0)]; };
  const add = (to, from, n0, n) => { for (let i = n0; i < n0 + n; i++) to.push(from[i]); }, of = (p, t) => zone(p[t * 9] + p[t * 9 + 3] + p[t * 9 + 6], (p[t * 9 + 2] + p[t * 9 + 5] + p[t * 9 + 8]) / 3);
  for (const k in KIND) { const S = B[k]; for (let t = 0, n = S.p.length / 9; t < n; t++) { const D = of(S.p, t).B[k]; for (const [a, w] of KIND[k]) add(D[a], S[a], t * 3 * w, 3 * w); } }
  { const S = B.hull; for (let t = 0, n = S.p.length / 9; t < n; t++) { const D = of(S.p, t).fine.hull; add(D.p, S.p, t * 9, 9); add(D.n, S.n, t * 12, 12); } }
  { const S = B.L; for (let t = 0, n = S.a.length / 4; t < n; t++) { const l = zone(S.a[t * 4] + S.b[t * 4], (S.a[t * 4 + 2] + S.b[t * 4 + 2]) / 2), D = (S.a[t * 4 + 3] <= FAR.thin ? l.fine : l.B).L; add(D.a, S.a, t * 4, 4); add(D.b, S.b, t * 4, 4); add(D.c, S.c, t * 4, 4); add(D.s, S.s, t * 2, 2); } }
  return L;
}
const M4 = new T.Matrix4(), q = new T.Vector4(), at = new T.Vector3();
// is some of box b in the view of matrix M? (no: all eight corners beyond one edge)
function seen(b, M) { let l = 0, r = 0, d = 0, u = 0, n = 0; for (let i = 0; i < 8; i++) { const { x, y, w } = q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z, 1).applyMatrix4(M); if (x < -w) l++; if (x > w) r++; if (y < -w) d++; if (y > w) u++; if (w < .05) n++; } return l < 8 && r < 8 && d < 8 && u < 8 && n < 8; }
// the pieces as groups in G; look(PV, eye): right before the picture is drawn, for whatever camera draws it
const put = (g, l) => { for (const m of l) g.add(m); };
export function pieces(B, at0, sides, M, G) {
  const some = l => l.filter(m => m.geometry.attributes.aA ? m.geometry.instanceCount : m.geometry.attributes.position.count), L = [];
  for (const l of cut(B, at0, sides)) {
    const all = new T.Group(), fine = new T.Group(), box = new T.Box3();
    for (const b of [l.B, l.fine]) for (const [p, w] of [[b.solid.p, 3], [b.free.p, 3], [b.cut.p, 3], [b.hull.p, 3], [b.L.a, 4], [b.L.b, 4]]) for (let i = 0; i < p.length; i += w) box.expandByPoint(at.set(p[i], p[i + 1], p[i + 2]));
    put(all, some(l.B.meshes(M))); const F = some(l.fine.meshes(M)), shell = new T.Group(), ink = new T.Group(); for (const m of F) (m.geometry.attributes.aA ? ink : shell).add(m); put(fine, [shell, ink].filter(g => g.children.length)); if (!all.children.length && !fine.children.length) continue;
    for (const m of [...all.children, ...F]) m.frustumCulled = false; box.expandByScalar(.15); all.add(fine); G.add(all); L.push({ all, fine, shell, box });
  }
  return (PV, eye) => { for (const l of L) { const e = l.all.matrixWorld; if (!(l.all.visible = seen(l.box, M4.multiplyMatrices(PV, e)))) continue; l.fine.visible = l.fine.children.length > 0; if (!l.fine.visible) continue; const d = l.box.distanceToPoint(at.set(eye.x - e.elements[12], eye.y - e.elements[13], eye.z - e.elements[14])); for (const g of l.fine.children) g.visible = d < (g === l.shell ? FAR.shell : FAR.from); } };
}
// snow under snow: triangles of heaps (from corner number `from` of builder B on; ends = where each heap ends) that lie wholly inside other heaps or under the bank are taken out. Nobody can see them from anywhere
export function buried(B, from, ends, bank) {
  const S = B.solid, P = S.p, C = .16, grid = new Map(), n0 = from / 3, n1 = ends.at(-1) / 3, own = new Int32Array(n1 - n0), key = (i, j) => i * 100003 + j; for (let t = n0, h = 0; t < n1; t++) { while (t * 3 >= ends[h]) h++; own[t - n0] = h; }
  for (let t = n0; t < n1; t++) { const a = t * 9, x0 = Math.floor(Math.min(P[a], P[a + 3], P[a + 6]) / C), x1 = Math.floor(Math.max(P[a], P[a + 3], P[a + 6]) / C), z0 = Math.floor(Math.min(P[a + 2], P[a + 5], P[a + 8]) / C), z1 = Math.floor(Math.max(P[a + 2], P[a + 5], P[a + 8]) / C); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = key(i, j), l = grid.get(k); l ? l.push(t) : grid.set(k, [t]); } }
  // is there snow of another heap above this point?
  const under = (x, y, z, me) => { if (y < bank(x, -z) - .06) return true; const l = grid.get(key(Math.floor(x / C), Math.floor(z / C))); if (l) for (const t of l) { if (own[t - n0] === me) continue; const a = t * 9, ax = P[a], az = P[a + 2], ux = P[a + 3] - ax, uz = P[a + 5] - az, vx = P[a + 6] - ax, vz = P[a + 8] - az, d = ux * vz - uz * vx; if (Math.abs(d) < 1e-9) continue; const p = x - ax, q = z - az, s = (p * vz - q * vx) / d, r = (ux * q - uz * p) / d; if (s >= 0 && r >= 0 && s + r <= 1 && P[a + 1] + s * (P[a + 4] - P[a + 1]) + r * (P[a + 7] - P[a + 1]) > y + .012) return true; } return false; };
  const W = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.34, .33, .33], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]], gone = new Uint8Array(n1 - n0);
  for (let t = n0; t < n1; t++) { const a = t * 9; gone[t - n0] = W.every(([u, v, w]) => under(P[a] * u + P[a + 3] * v + P[a + 6] * w, P[a + 1] * u + P[a + 4] * v + P[a + 7] * w, P[a + 2] * u + P[a + 5] * v + P[a + 8] * w, own[t - n0])) ? 1 : 0; }
  for (const [k, w] of KIND.solid) { const A = S[k], z = w * 3; let to = n0 * z; for (let t = n0; t < n1; t++) if (!gone[t - n0]) { for (let i = 0; i < z; i++) A[to + i] = A[t * z + i]; to += z; } for (let i = n1 * z; i < A.length; i++) A[to++] = A[i]; A.length = to; }
  return gone.reduce((n, g) => n + g, 0);
}
