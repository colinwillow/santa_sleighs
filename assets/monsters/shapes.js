// Shapes the monsters share: bent bars, ribbons, balls, keys, gears, bulbs. All take a Build (pieces/corner/build.js) first.
import * as T from 'three';
import { INK } from '../../pieces/corner/build.js';
const V = p => new T.Vector3(...p);
export const COL = { red: 0xa94331, cream: 0xcdbf9d, brass: 0xc08a32, iron: 0x4c5148, wire: 0x6f5a3a, dark: 0x12140f, card: 0x9a7a50, amber: 0xf3b13a };
export const mesh = (pos, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); if (idx) g.setIndex(idx); g.computeVertexNormals(); return g; };
// for crowds: the same monster without outlines, thin lines and fine roundness. Use: if (o.far) P = low(P)
export function low(P) { const Q = Object.create(P); Q.part = (...a) => { const B = P.part(...a); if (!B.low) { B.low = 1; const add = B.add.bind(B), seg = B.seg.bind(B); B.add = (g, q = {}) => add(g, { ...q, hull: 0, ink: q.ink === 0 || q.hull || (q.ink ?? .014) < .012 ? 0 : q.ink }); B.seg = (a1, b1, w = .014, ...r) => w < .012 ? B : seg(a1, b1, w, r[0], 0); } return B; }; for (const k of ['box', 'round', 'spot', 'light']) if (P[k]) Q[k] = (...a) => P[k](...a); return Q; }
export function ball(B, x, y, z, rx, ry, rz, o = {}, a = 12, b = 8) { if (B.low) { a = Math.max(5, a * .55 | 0); b = Math.max(3, b * .5 | 0); } const g = new T.SphereGeometry(1, a, b); g.scale(rx, ry, rz); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, keepUV: [6.28 * rx, 3.14 * ry], ...o }); }
export function cyl(B, x, y, z, r, r2, h, o = {}, n = 10, axis) { if (B.low) n = Math.max(4, n * .55 | 0); const g = new T.CylinderGeometry(r2, r, h, n); if (axis === 'x') g.rotateZ(-Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return B.add(g, { hull: 1, ink: .008, ang: 50, ...o }); }
// one smooth bar through points; r = number or (0..1) => radius
export function tube(B, pts, r, o = {}, n = 6) { if (B.low) { n = 3; if (typeof r !== 'function' && pts.length > 5) pts = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1); }
  const p = pts.map(V), pos = [], idx = [], N = p.length, t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), R = typeof r === 'function' ? r : () => r; let len = 0; const uv = [];
  for (let i = 0; i < N; i++) { t.copy(p[Math.min(N - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize(); if (!i) { a.set(0, 1, 0); if (Math.abs(t.y) > .8) a.set(1, 0, 0); } else len += p[i].distanceTo(p[i - 1]); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a); const q = R(i / (N - 1)); for (let j = 0; j <= n; j++) { const u = j / n * 6.2832, c = Math.cos(u) * q, s = Math.sin(u) * q; pos.push(p[i].x + a.x * c + b.x * s, p[i].y + a.y * c + b.y * s, p[i].z + a.z * c + b.z * s); uv.push(j / n, len); } }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j, w = q + n + 1; idx.push(q, q + 1, w, q + 1, w + 1, w); }
  for (const [i, f] of [[0, 1], [N - 1, 0]]) for (let j = 1; j < n - 1; j++) { const q = i * (n + 1); f ? idx.push(q, q + j + 1, q + j) : idx.push(q, q + j, q + j + 1); }
  const g = mesh(pos, idx); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); return B.add(g, { hull: 1, ink: 0, keepUV: [6.28 * R(.5), 1], ...o });
}
// a flat band through points, w wide along `side`, real thickness; inked along both edges. cut = swallowtail at the end
export function band(B, pts, w, side, o = {}) {
  const th = o.th ?? .008, p = pts.map(V), S = typeof side === 'function' ? side : () => side, W = typeof w === 'function' ? w : () => w, N = p.length, L = [], q = [], push = (a, b, c, d) => q.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < N; i++) { const t = p[Math.min(N - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), s = V(S(i / (N - 1))).normalize(), n = t.clone().cross(s).normalize().multiplyScalar(th / 2), h = s.clone().multiplyScalar(W(i / (N - 1)) / 2), at = (a, b) => p[i].clone().addScaledVector(h, a).addScaledVector(n, b).toArray(); L.push([at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)]); }
  for (let i = 0; i < N - 1; i++) { const a = L[i], b = L[i + 1]; for (let j = 0; j < 4; j++) push(a[j], b[j], b[(j + 1) % 4], a[(j + 1) % 4]); }
  if (o.cut) { const e = L[N - 1], d = p[N - 1].clone().sub(p[N - 2]).normalize().multiplyScalar(o.cut), k = (a, f) => a.map((x, i) => x + d.toArray()[i] * f), mid = (a, b) => a.map((x, i) => (x + b[i]) / 2); const m0 = mid(e[0], e[1]), m1 = mid(e[3], e[2]); for (const j of [0, 1]) { const t0 = k(e[j], 1), t1 = k(e[j ? 2 : 3], 1), b1 = e[j ? 2 : 3]; q.push(...e[j], ...m0, ...t0, ...b1, ...t1, ...m1); if (o.ink !== 0) { B.path([m0, t0, e[j]], o.lw ?? .012, INK, .001); } } }
  const g = mesh(q); B.add(g, { t: 'cloth', c: COL.red, ...o, ink: 0 }); if (o.ink !== 0) for (const j of [0, 1]) B.path(L.map(a => a[j].map((x, i) => (x + a[3 - j][i]) / 2)), o.lw ?? .012, INK, .001); if (o.ink !== 0 && !o.cut) B.seg(L[N - 1][0], L[N - 1][1], o.lw ?? .012, INK, .001); return B;
}
// wind-up key: shaft along +z from 0, the handle lies in the plane of shaft and x
export function key(B, s = 1, c = COL.brass) {
  const o = { c, t: 'metal', gloss: 1, hull: 1, ink: 0 }; cyl(B, 0, 0, .1 * s, .024 * s, .024 * s, .2 * s, { ...o, ink: 0 }, 8, 'z'); cyl(B, 0, 0, .19 * s, .038 * s, .038 * s, .035 * s, o, 8, 'z');
  for (const q of [-1, 1]) { const h = new T.Shape(); h.absarc(q * .085, 0, .082, 0, Math.PI * 2); const w = new T.Path(); w.absarc(q * .092, 0, .043, 0, Math.PI * 2); h.holes.push(w); const g = new T.ExtrudeGeometry(h, { depth: .03, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -.015); g.rotateX(Math.PI / 2); g.translate(0, 0, .255); g.scale(s, s, s); B.add(g, { ...o, ink: .009, ang: 50, hull: 0 }); }
  B.box(-.04 * s, .04 * s, -.022 * s, .022 * s, .2 * s, .3 * s, { ...o, hull: 0, ink: .007 });
}
export function gear(B, r, teeth, th, o = {}) {
  const s = new T.Shape(), N = teeth * 4; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, q = (i % 4) < 2 ? r : r * .84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath();
  const sp = o.spokes ?? 4; for (let i = 0; i < sp; i++) { const w = new T.Path(), a = i / sp * 6.2832 + .22, b = (i + 1) / sp * 6.2832 - .22, m = 3; for (let j = 0; j <= m; j++) { const u = a + (b - a) * j / m; w[j ? 'lineTo' : 'moveTo'](Math.cos(u) * r * .68, Math.sin(u) * r * .68); } for (const u of [b, a]) w.lineTo(Math.cos(u) * r * .3, Math.sin(u) * r * .3); w.closePath(); s.holes.push(w); }
  const g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); B.add(g, { c: COL.brass, t: 'metal', gloss: 1, ...o, ink: 0 }); const ln = p => B.path([...p, p[0]].map(q => [q.x, q.y, th / 2 + .003]), .012, INK, 0); ln(s.getPoints()); for (const h of s.holes) ln(h.getPoints()); return cyl(B, 0, 0, 0, r * .15, r * .15, th * 1.8, { c: COL.iron, hull: 0, ink: 0, ...o.hub }, 6, 'z');
}
// christmas bulb hanging down from its origin; lit = only the glowing skin, a hair bigger
const BP = [[0, -1], [.3, -.86], [.42, -.55], [.37, -.25], [.2, 0]];
export function bulb(B, x, y, z, s, c, up = 1, lit = 0, n = 6) { if (B.low) n = 4; const g = new T.LatheGeometry(BP.map(p => new T.Vector2(p[0] * s * (lit ? 1.1 : 1), p[1] * s * (lit ? 1.05 : 1))), n); B.push(x, y, z, 0, 0, up > 0 ? 0 : Math.PI); B.add(g, { c, e: lit ? 1 : 0, gloss: lit ? 0 : 1, hull: !lit, ink: 0 }); if (!lit && up > 0) cyl(B, 0, s * .12, 0, s * .23, s * .23, s * .3, { c: 0x3f5148, ink: 0, hull: 0 }, 5); B.pop(); }
// a pointed drop of glass, widest near the cap; the glowing skin is the same drop a hair bigger, with a pale streak on it
export const DROP = [[0, -1.12], [.075, -.98], [.2, -.74], [.31, -.47], [.315, -.27], [.19, 0]], drop = (B, y, s, o, up, k = 1, from = 0, to = 6, n = 6) => { const g = new T.LatheGeometry(DROP.slice(from, to).map(p => new T.Vector2(p[0] * s * k, p[1] * s * (k > 1 ? 1.02 : 1))), B.low ? 4 : n); B.push(0, y, 0, 0, 0, up > 0 ? 0 : Math.PI); B.add(g, { ink: 0, ...o }); B.pop(); };
// glass eye looking along +z; crack = seed of the hair cracks
export function eye(B, r, iris = COL.amber, seed = 1, o = {}) {
  ball(B, 0, 0, 0, r, r, r, { c: 0xd8cfae, gloss: 1, e: .25, ...o }, 12, 9); const ring = (q, c, e, up) => { const z = Math.sqrt(Math.max(0, 1 - q * q)) * r, g = new T.CircleGeometry(q * r, 14); g.translate(0, 0, z + up); B.add(g, { c, e, ink: 0 }); };
  ring(.56, INK, 1, .001); ring(.49, iris, 1, .0045); ring(.33, new T.Color(iris).multiplyScalar(1).lerp(new T.Color(0xffe9a8), .45).getHex(), 1, .0025); ring(.22, 0x0d0f0b, 1, .0065);
  { const g = new T.CircleGeometry(r * .085, 6); g.translate(-r * .2, r * .22, r * .99); B.add(g, { c: 0xfff6d8, e: 1, ink: 0 }); }
  let a = seed * 2.399; for (let i = 0; i < 6; i++) { a += 1.05; const P = f => { const u = a + Math.sin(f * 9 + seed + i) * .13; return [Math.cos(u) * Math.sin(f) * r * 1.006, Math.sin(u) * Math.sin(f) * r * 1.006, Math.cos(f) * r * 1.006]; }; B.path([P(.72), P(.95), P(1.2), P(1.3 + (i % 3) * .12)], .005, 0x6b4a34, 0); }
}
export const lineText = (B, s, x, y, h, z, w = .008) => { const F = { T: [[0, 1, 1, 1], [.5, 1, .5, 0]], O: [[0, 0, 0, 1], [0, 1, .9, 1], [.9, 1, .9, 0], [.9, 0, 0, 0]], Y: [[0, 1, .5, .5], [1, 1, .5, .5], [.5, .5, .5, 0]], U: [[0, 1, 0, .1], [0, .1, .9, 0], [.9, 0, .9, 1]], S: [[.9, 1, 0, .9], [0, .9, 0, .55], [0, .55, .9, .45], [.9, .45, .9, .05], [.9, .05, 0, 0]], A: [[0, 0, .5, 1], [.5, 1, 1, 0], [.2, .4, .8, .4]], N: [[0, 0, 0, 1], [0, 1, .9, 0], [.9, 0, .9, 1]], M: [[0, 0, 0, 1], [0, 1, .5, .4], [.5, .4, 1, 1], [1, 1, 1, 0]], E: [[.9, 1, 0, 1], [0, 1, 0, 0], [0, 0, .9, 0], [0, .5, .7, .5]] }; for (const c of s) { for (const [a, b, d, e] of F[c] || []) B.seg([x + a * h * .6, y + b * h, z], [x + d * h * .6, y + e * h, z], w, INK, .001); x += h * .82; } };
