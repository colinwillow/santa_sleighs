// THE MIDDLE FORM of a hand thing, for when he is far from it: the same colours, the same light, the same outline in the large, a third of the triangles. Nobody models it: it is taken from the thing itself while that is built.
//   mid(build, ['stand', 'east']) = these parts get a twin 'stand~'. Which of the two is to be seen is decided by the hall (run.js, sifter); without the hall the twin is never seen.
// What the twin leaves out: short ink strokes, everything smaller than a thumb, the sides of boxes nobody can see (towards the wall, from below), the outline of small things, and round things have fewer corners.
import * as T from 'three';
// The FAR FORM 'stand^' is the same once more and coarser, for across the hall: a hand's breadth is two or three points on the screen there.
const FORMS = { '~': { thumb: .045, outline: .26, small: .7, stroke: .065, least: .016, part: 9 }, '^': { thumb: .10, outline: .60, small: 1.6, stroke: .17, least: .035, part: 6 } }, KEYS = ['solid', 'free', 'cut'];
//   mid(build, names, { stand: [-3, -1] }) = this part is cut there (x) into pieces, each with a twin of its own, so that only the piece he stands at is drawn in full
export const mid = (build, names, cuts = {}) => (P, o) => {
  const seen = new Map(), part = P.part;
  P.part = function (n, q) { const B = part.call(P, n, q); if (names.includes(n) && !seen.has(n)) { const R = [], add = B.add; seen.set(n, { B, R, q: q || {} }); B.add = function (...a) { const at = () => [B.solid.p.length, B.free.p.length, B.cut.p.length, B.hull.p.length, B.L.a.length], from = at(), r = add.apply(B, a); R.push([from, at()]); return r; }; } return B; };
  const got = build(P, o) || {}; P.part = part;
  for (const n in cuts) { const s = seen.get(n); if (s) cut(P, part, seen, n, s, cuts[n]); }
  for (const [n, { B, R, q }] of seen) { delete B.add; for (const f in FORMS) { const K = FORMS[f], F = P.part(n + f, { mat: q.mat, parent: n, hp: 9999 }) /* it hangs in the part itself, so it moves with it */; const L = B.L.a.length; let z = 0; for (const [a, b] of R) { if (a[4] > z) lines(B, F, z, a[4], K); shrink(B, F, a, b, K); z = b[4]; } lines(B, F, z, L, K); } }
  return { ...got, ready(A) { got.ready?.(A); A.twins = []; for (const n of seen.keys()) { const g0 = A.parts[n], b = A.parts[n + '~'], d = A.parts[n + '^']; let a = g0, c = ''; for (let g = a; g && g !== A.root && !c; g = g.parent) c = g.userData.cell || ''; if (g0.children.some(k => !k.isMesh)) { /* it carries other parts, they stay: only its own shapes go into a group that can be hidden */ a = new T.Group(); a.name = n + '='; a.add(...g0.children.filter(k => k.isMesh)); g0.add(a); } g0.userData.mid = 1; a.userData.cell = c + '='; b.userData.cell = c + '~'; d.userData.cell = c + '^'; b.visible = d.visible = false; A.twins.push([a, b, c, d]); } } };
};
// one shape (box, bottle, picture) from builder B into F, numbers a to b
function shrink(B, F, a, b, K) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let n = 0;
  KEYS.forEach((k, j) => { const p = B[k].p; for (let i = a[j]; i < b[j]; i++) { const x = p[i], m = i % 3; if (x < lo[m]) lo[m] = x; if (x > hi[m]) hi[m] = x; n++; } }); if (!n) return;
  const e = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); if (e < K.thumb) return;
  // round and small: corners that lie close together become one
  const pic = KEYS.some((k, j) => b[j] > a[j] && B[k].k[a[j] / 3 * 4] === 100), g = n / 9 > 30 && e < K.small && !pic ? Math.max(K.least, e / K.part) : 0, melt = (p, from, to) => { if (!g) return null; const G = [0, 1, 2].map(k => Math.max(1e-4, Math.min(g, hi[k] - lo[k]))) /* a flat thing keeps its two sides */, C = new Map(), key = i => Math.round((p[i] - lo[0]) / G[0]) + ',' + Math.round((p[i + 1] - lo[1]) / G[1]) + ',' + Math.round((p[i + 2] - lo[2]) / G[2]); for (let i = from; i < to; i += 3) { const c = C.get(key(i)) || [0, 0, 0, 0]; c[0] += p[i]; c[1] += p[i + 1]; c[2] += p[i + 2]; c[3]++; C.set(key(i), c); } return i => { const c = C.get(key(i)); return [c[0] / c[3], c[1] / c[3], c[2] / c[3]]; }; };
  const each = (p, from, to, f) => { const M = melt(p, from, to); for (let i = from; i < to; i += 9) { const v = M ? [M(i), M(i + 3), M(i + 6)] : [p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9)], u = v[1].map((x, k) => x - v[0][k]), w = v[2].map((x, k) => x - v[0][k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c); if (l < 1e-6) continue; f(v, i, c.map(x => x / l)); } };
  KEYS.forEach((k, j) => { const S = B[k], D = F[k]; each(S.p, a[j], b[j], (v, i) => { const h = i / 3 * 4, N = S.n; if (n === 324 && (N[h + 2] + N[h + 6] + N[h + 10] < -1.5 || N[h + 1] + N[h + 5] + N[h + 9] < -2.1)) return; for (const x of v) D.p.push(...x); const q = i / 3; for (const [t, s] of [['n', 4], ['c', 4], ['u', 2], ['k', 4]]) for (let z = q * s; z < (q + 3) * s; z++) D[t].push(S[t][z]); }); });
  if (e > K.outline) each(B.hull.p, a[3], b[3], (v, i) => { for (const x of v) F.hull.p.push(...x); const q = i / 3 * 4; for (let z = q; z < q + 12; z++) F.hull.n.push(B.hull.n[z]); });
  lines(B, F, a[4], b[4], K);
}
function lines(B, F, from, to, K) {
  const L = B.L, D = F.L; for (let i = from; i < to; i += 4) if (Math.hypot(L.a[i] - L.b[i], L.a[i + 1] - L.b[i + 1], L.a[i + 2] - L.b[i + 2]) > K.stroke) { for (const k of ['a', 'b', 'c']) D[k].push(...L[k].slice(i, i + 4)); D.s.push(...L.s.slice(i / 2, i / 2 + 2)); }
}
// one long part becomes several beside each other; the first keeps the name
function cut(P, part, seen, n, s, at) {
  const { B, R, q } = s, K = ['solid', 'free', 'cut'], W = { p: 3, n: 4, c: 4, u: 2, k: 4 }, runs = [], end = [B.solid.p.length, B.free.p.length, B.cut.p.length, B.hull.p.length, B.L.a.length]; let z = 0; delete B.add;
  for (const [a, b] of R) { if (a[4] > z) runs.push([[...a.slice(0, 4), z], a]); runs.push([a, b]); z = b[4]; } if (end[4] > z) runs.push([[...end.slice(0, 4), z], end]);
  const old = { hull: B.hull, L: B.L }; for (const k of K) old[k] = B[k]; const out = at.concat(1e9).map((_, i) => { const D = i ? part.call(P, n + i, { ...q }) : B; for (const k of K) D[k] = Object.assign(Object.create(Object.getPrototypeOf(old[k])), { p: [], n: [], c: [], u: [], k: [] }); D.hull = { p: [], n: [] }; D.L = { a: [], b: [], c: [], s: [] }; const e = { B: D, R: [], q }; seen.set(i ? n + i : n, e); return e; });
  const put = (D, S, f, t) => { for (let i = f; i < t; i++) D.push(S[i]); };
  for (const [a, b] of runs) {
    const mean = (p, f, t, w) => { let x = 0; for (let i = f; i < t; i += w) x += p[i]; return x / ((t - f) / w); }; let x = null; K.forEach((k, j) => { if (x === null && b[j] > a[j]) x = mean(old[k].p, a[j], b[j], 3); }); 
    const to = x => out[at.concat(1e9).findIndex(c => x < c)], one = x === null ? null : to(x), now = o => [o.B.solid.p.length, o.B.free.p.length, o.B.cut.p.length, o.B.hull.p.length, o.B.L.a.length], line = (o, i) => { put(o.B.L.a, old.L.a, i, i + 4); put(o.B.L.b, old.L.b, i, i + 4); put(o.B.L.c, old.L.c, i, i + 4); put(o.B.L.s, old.L.s, i / 2, i / 2 + 2); };
    if (!one) { for (let i = a[4]; i < b[4]; i += 4) line(to(old.L.a[i]), i); continue; }
    const from = now(one); K.forEach((k, j) => { for (const w in W) put(one.B[k][w], old[k][w], a[j] / 3 * W[w], b[j] / 3 * W[w]); }); put(one.B.hull.p, old.hull.p, a[3], b[3]); put(one.B.hull.n, old.hull.n, a[3] / 3 * 4, b[3] / 3 * 4); for (let i = a[4]; i < b[4]; i += 4) line(one, i); one.R.push([from, now(one)]);
  }
}
