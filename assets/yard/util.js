// Small helpers the yard things share: smooth skins, tapered limbs, bulbs that can go out one by one.
import * as T from 'three';
import { INK, rnd } from '../../pieces/corner/build.js';
export { INK, rnd };
export const SNOW = 0xd2c8aa, TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// triangles from points (and an index); flat = every face its own tone
export function geo(p, idx, uv, flat) {
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p.flat()), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv ? uv.flat() : p.length * 2), 2));
  if (idx) g.setIndex(idx); if (flat && idx) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
export function egg(B, x, y, z, rx, ry, rz, o = {}, seg = 12, rings = 8) { const g = new T.SphereGeometry(1, seg, rings); g.scale(rx, ry, rz); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, keepUV: [TAU * rx, Math.PI * ry], ...o }); }
// turned shape: [[radius, height] ..] from the bottom up
export function lathe(B, pts, o = {}, seg = 12) { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg); const h = Math.abs(pts.at(-1)[1] - pts[0][1]); return B.add(g, { hull: 1, ink: 0, keepUV: [TAU * Math.max(...pts.map(p => p[0])), h], ...o }); }
// a limb: one closed skin along points with a radius at each (or [across, up] for a flat one); shape(angle, i) can dent it
export function limb(B, pts, rad, o = {}, seg = 8, shape) {
  const V = pts.map(p => new T.Vector3(...p)), n = V.length, p = [], id = [], uv = []; let N = new T.Vector3(...(o.up || [0, 0, 1])), l = 0;
  for (let i = 0; i < n; i++) {
    const d = V[Math.min(n - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(); N.addScaledVector(d, -N.dot(d)); if (N.lengthSq() < 1e-6) N.set(1, 0, 0).addScaledVector(d, -d.x); N.normalize(); const Q = new T.Vector3().crossVectors(d, N), r = rad[i], a = r[0] ?? r, b = r[1] ?? r; if (i) l += V[i].distanceTo(V[i - 1]);
    for (let j = 0; j <= seg; j++) { const u = j / seg * TAU, k = shape ? shape(j === seg ? 0 : u, i) : 1; p.push([V[i].x + (Q.x * Math.cos(u) * a + N.x * Math.sin(u) * b) * k, V[i].y + (Q.y * Math.cos(u) * a + N.y * Math.sin(u) * b) * k, V[i].z + (Q.z * Math.cos(u) * a + N.z * Math.sin(u) * b) * k]); uv.push([j / seg, l]); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
  if (o.ends !== 0) for (const [i, f] of [[0, 1], [n - 1, 0]]) { const r = rad[i]; if ((r[0] ?? r) < .004) continue; const c = p.length; p.push([...V[i].toArray()]); uv.push([.5, i ? l : 0]); for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j; f ? id.push(c, a + 1, a) : id.push(c, a, a + 1); } }
  const m = Math.max(...rad.map(r => r[0] ?? r)); return B.add(geo(p, id, uv), { hull: 1, ink: 0, keepUV: [TAU * m, 1], ...o });
}
// bulbs in one part: every bulb can be on or out without costing a draw. add() while building, set(parts, i, on) afterwards
export class Bulbs {
  constructor(P, name, o = {}) { this.name = name; this.B = P.part(name, { mat: 'glass', hp: 2, ...o }); this.at = []; }
  add(x, y, z, i, s = 1, on = 1, seg = 6, tilt = 0) {
    const B = this.B, S = B.solid, a = S.p.length / 3, c = i % 2 ? 0xc8432f : 0xf5b335;
    B.push(x, y, z, i * 1.7, 0, tilt, s); B.push(0, -.17, 0); const g = new T.LatheGeometry([[0, -.215], [.055, -.165], [.092, -.04], [.085, .05], [.042, .115]].map(p => new T.Vector2(...p)), seg); B.add(g, { c, e: 2, hull: 1, ink: 0 });
    if (seg > 5) B.add(new T.PlaneGeometry(.018, .08).rotateZ(.14).translate(.015, .01, .09), { c: i % 2 ? 0xf3a184 : 0xfff2b8, e: 1, ink: 0 }); const b = S.p.length / 3;
    B.add(new T.CylinderGeometry(.036, .045, .085, seg, 1).translate(0, .14, 0), { c: 0x2c3a33, hull: seg > 5 ? 1 : 0, ink: 0 }); B.pop(); B.pop(); this.at.push({ a, b, on: 1, first: on }); return this;
  }
  set(parts, i, on) { const q = this.at[i]; if (!q || q.on === +on) return; q.on = +on; const g = parts[this.name].children[0].geometry, K = g.attributes.aK, C = g.attributes.color; q.c ||= C.array.slice(q.a * 4, q.b * 4); q.k ||= K.array.slice(q.a * 4, q.b * 4);
    for (let j = q.a; j < q.b; j++) { const o = (j - q.a) * 4; for (let n = 0; n < 3; n++) C.array[j * 4 + n] = on ? q.c[o + n] : q.c[o + n] * .42 + 14; K.array[j * 4 + 1] = on ? q.k[o + 1] : 0; } K.needsUpdate = C.needsUpdate = true; }
  start(parts) { this.at.forEach((q, i) => q.first || this.set(parts, i, 0)); }
}
// a skirt of snow on the ground round a foot
export function foot(B, rx, rz, h, seed = 1, seg = 12) { const R = rnd(seed), a = R() * 6, p = [[0, h, 0]], id = [], n = 3; for (let j = 1; j <= n; j++) for (let i = 0; i < seg; i++) { const u = i / seg * TAU, k = j / n, w = 1 + (j === n ? .17 : .06) * Math.sin(u * 3 + a) + (j === n ? .1 : .04) * Math.sin(u * 7 + a * 2); p.push([Math.cos(u) * rx * k * w, h * (1 - k ** 2.2) * (1 + .18 * Math.sin(u * 4 + a + j)) - (j === n ? .012 : 0), Math.sin(u) * rz * k * w]); }
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const q = (i + 1) % seg, a = j ? 1 + (j - 1) * seg + i : 0, b = j ? 1 + (j - 1) * seg + q : 0, c = 1 + j * seg + i, d = 1 + j * seg + q; if (j) id.push(a, b, c); id.push(b, d, c); }
  return B.add(geo(p, id), { c: SNOW, snow: 1, ink: 0, gloss: .7 }); }
