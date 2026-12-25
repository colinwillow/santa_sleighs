// Small helpers the yard things share: smooth skins, tapered limbs, bulbs that can go out one by one.
import * as T from 'three';
import { U } from '../../pieces/corner/look.js';
import { Build, INK, rnd } from '../../pieces/corner/build.js';
export { INK, rnd };
export const SNOW = 0xd2c8aa, TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// the painted mesh of a part (none yet while the plan is made; child parts stand beside it)
export const skinOf = g => g.children.find(c => c.isMesh && c.geometry.attributes.aK);
// triangles from points (and an index); flat = every face its own tone
export function geo(p, idx, uv, flat) {
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p.flat()), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv ? uv.flat() : p.length * 2), 2));
  if (idx) g.setIndex(idx); if (flat && idx) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
// while a far version is made, everything round gets few sides
let low = false;
export function egg(B, x, y, z, rx, ry, rz, o = {}, seg = 12, rings = 8) { if (low) { if (Math.max(rx, ry, rz) < .036) return B; seg = rx > .1 ? 6 : 4; rings = rx > .1 ? 4 : 3; } const g = new T.SphereGeometry(1, seg, rings); if (o.snow) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .4 + (u.getX(i) - .5) * .22, u.getY(i) * .5); } g.scale(rx, ry, rz); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, keepUV: [TAU * rx, Math.PI * ry], ...o }); }
// turned shape: [[radius, height] ..] from the bottom up
export function lathe(B, pts, o = {}, seg = 12) { if (low) seg = 6; const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg); const h = Math.abs(pts.at(-1)[1] - pts[0][1]); return B.add(g, { hull: 1, ink: 0, keepUV: [TAU * Math.max(...pts.map(p => p[0])), h], ...o }); }
// a softer line through the same points
export const curve = (pts, n) => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))).getPoints(n).map(p => p.toArray());
// a limb: one closed skin along points with a radius at each (or [across, up] for a flat one); shape(angle, i) can dent it
export function limb(B, pts, rad, o = {}, seg = 8, shape) {
  if (low) seg = seg > 8 ? 6 : seg > 6 ? 4 : 3;
  const V = pts.map(p => new T.Vector3(...p)), n = V.length, p = [], id = [], uv = []; let N = new T.Vector3(...(o.up || [0, 0, 1])), l = 0;
  for (let i = 0; i < n; i++) {
    const d = V[Math.min(n - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(); N.addScaledVector(d, -N.dot(d)); if (N.lengthSq() < 1e-6) N.set(1, 0, 0).addScaledVector(d, -d.x); N.normalize(); const Q = new T.Vector3().crossVectors(d, N), r = rad[i], a = r[0] ?? r, b = r[1] ?? r; if (i) l += V[i].distanceTo(V[i - 1]);
    for (let j = 0; j <= seg; j++) { const u = j / seg * TAU, k = shape ? shape(j === seg ? 0 : u, i) : 1; p.push([V[i].x + (Q.x * Math.cos(u) * a + N.x * Math.sin(u) * b) * k, V[i].y + (Q.y * Math.cos(u) * a + N.y * Math.sin(u) * b) * k, V[i].z + (Q.z * Math.cos(u) * a + N.z * Math.sin(u) * b) * k]); uv.push([j / seg, l]); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; id.push(a, b, a + 1, a + 1, b, b + 1); }
  if (o.ends !== 0) for (const [i, f] of [[0, 1], [n - 1, 0]]) { const r = rad[i]; if ((r[0] ?? r) < .004) continue; const c = p.length; p.push([...V[i].toArray()]); uv.push([.5, i ? l : 0]); for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j; f ? id.push(c, a, a + 1) : id.push(c, a + 1, a); } }
  const m = Math.max(...rad.map(r => r[0] ?? r)); return B.add(geo(p, id, uv), { hull: 1, ink: 0, keepUV: [TAU * m, 1], ...o });
}
// a limb with its joints rounded off: the same points, m steps along a soft line
export function soft(B, pts, rad, m, o, seg, shape) { if (low) m = Math.ceil(m * .4); const n = pts.length - 1, R = k => { const r = rad[k]; return r.length ? r : [r, r]; }; return limb(B, curve(pts, m), Array.from({ length: m + 1 }, (_, i) => { const f = i / m * n, a = Math.min(n - 1, f | 0), t = f - a, w = t * t * (3 - 2 * t), A = R(a), Z = R(a + 1); return [lerp(A[0], Z[0], w), lerp(A[1], Z[1], w)]; }), o, seg, shape); }
// where a part rests, seen from the thing itself
function rest(P, name) { const q = P.list.get(name), m = new T.Matrix4().compose(new T.Vector3(...q.at), new T.Quaternion().setFromEuler(new T.Euler(...q.rot, 'YXZ')), new T.Vector3(1, 1, 1)); return q.parent ? rest(P, q.parent).multiply(m) : m; }
// a copy of all parts as they rest, in one builder D, without ink
function gather(P, D) {
  const v = new T.Vector3(), all = (a, b) => { for (let i = 0; i < b.length; i++) a.push(b[i]); }, pos = (a, b, m, s) => { for (let i = 0; i < b.length; i += s) { v.fromArray(b, i).applyMatrix4(m); a.push(v.x, v.y, v.z); if (s > 3) a.push(b[i + 3]); } }, nor = (a, b, m, k) => { for (let i = 0; i < b.length; i += 4) { v.fromArray(b, i).transformDirection(m); a.push(...(k ? [Math.round(v.x * 127), Math.round(v.y * 127), Math.round(v.z * 127)] : [v.x, v.y, v.z]), 0); } };
  for (const q of [...P.list.values()]) { if (q.B === D || q.name === 'clods') continue; const m = rest(P, q.name), S = q.B; pos(D.solid.p, S.solid.p, m, 3); nor(D.solid.n, S.solid.n, m); for (const k of ['c', 'u', 'k']) all(D.solid[k], S.solid[k]); }
}
// opt.far: the same thing for the far end of a street: few sides, no ink, one draw, nothing moves
export const withFar = build => (P, o = {}) => { if (!o.far) return build(P, o); low = true; const part = P.part; P.part = function (n, q) { const B = part.call(P, n, q), { cap, lump } = Object.getPrototypeOf(B); B.cap = (a, b, w, h, c) => cap.call(B, a, b, w, h, { ...c, step: .4 }); B.lump = (x, y, z, a, b, c, s) => lump.call(B, x, y, z, a, b, c, s, 5); return B; }; try { build(P, o); } finally { low = false; delete P.part; } const D = new Build(); gather(P, D); P.list.clear(); P.lights.length = 0; P.part('all').solid = D.solid; for (const k in P.spots) delete P.spots[k].part; for (const s of P.solids) delete s.part; return {}; };
// bulbs in one part: every bulb can be on or out without costing a draw. add() while building, set(parts, i, on) afterwards
export class Bulbs {
  constructor(P, name, o = {}) { this.name = name; this.B = P.part(name, { mat: 'glass', hp: 2, ...o }); this.at = []; }
  add(x, y, z, i, s = 1, on = 1, seg = 6, tilt = 0) {
    const B = this.B, S = B.solid, a = S.p.length / 3, c = i % 2 ? 0xc8432f : 0xf5b335;
    B.push(x, y, z, i * 1.7, 0, tilt, s); B.push(0, -.17, 0); const g = new T.LatheGeometry([[0, -.215], [.055, -.165], [.092, -.04], [.085, .05], [.042, .115]].map(p => new T.Vector2(...p)), seg); B.add(g, { c, e: 2, hull: 1, ink: 0 });
    if (seg > 5) B.add(new T.PlaneGeometry(.018, .08).rotateZ(.14).translate(.015, .01, .09), { c: i % 2 ? 0xf3a184 : 0xfff2b8, e: 1, ink: 0 }); const b = S.p.length / 3;
    B.add(new T.CylinderGeometry(.036, .045, .085, seg, 1).translate(0, .14, 0), { c: 0x2c3a33, hull: seg > 5 ? 1 : 0, ink: 0 }); B.pop(); B.pop(); const q = { a, b, on: 1, first: on }; this.at.push(q); if (!on) { q.c = S.c.slice(a * 4, b * 4); q.k = S.k.slice(a * 4, b * 4); this.paint(q, S.c, S.k, 0); } return this;
  }
  paint(q, C, K, on) { q.on = on; for (let j = q.a; j < q.b; j++) { const o = (j - q.a) * 4; for (let n = 0; n < 3; n++) C[j * 4 + n] = on ? q.c[o + n] : q.c[o + n] * .42 + 14 | 0; K[j * 4 + 1] = on ? q.k[o + 1] : 0; } }
  set(parts, i, on) { const q = this.at[i], g = skinOf(parts[this.name])?.geometry; if (!q || !g || q.on === +on) return; const K = g.attributes.aK, C = g.attributes.color; q.c ||= C.array.slice(q.a * 4, q.b * 4); q.k ||= K.array.slice(q.a * 4, q.b * 4); this.paint(q, C.array, K.array, +on); K.needsUpdate = C.needsUpdate = true; }
  // from outside: thing.parts.<name>.userData.set(i, on), .n = how many
  start(parts) { Object.assign(parts[this.name].userData, { set: (i, on) => this.set(parts, i, on), n: this.at.length }); }
}
// everything added to B since n (= B.solid.n.length then) catches the light from above
export function litUp(B, n, k = .8) { const a = B.solid.n; for (let i = n; i < a.length; i += 4) { const y = a[i + 1] + k, l = Math.hypot(a[i], y, a[i + 2]) || 1; a[i] /= l; a[i + 1] = y / l; a[i + 2] /= l; } }
// a ball rolled by hand: lumps, flat places, a soft uneven shadow edge. Returns at(ax, ay, up): a point on its skin
export function ball(B, x, y, z, r, seed, seg = 14, dent = 1, hull = 1) {
  const R = rnd(seed), rings = Math.round(seg * .62), a1 = R() * 6, a2 = R() * 6, D = Array.from({ length: 5 }, () => { const u = R() * TAU, v = R() * 1.6 - .6, c = Math.sqrt(Math.max(0, 1 - v * v)); return [Math.cos(u) * c, v, Math.sin(u) * c, .07 + R() * .07]; });
  const rad = (a, f) => { const s = Math.sin(f), n = [Math.sin(a) * s, Math.cos(f), Math.cos(a) * s]; let k = 1 + dent * (.045 * Math.sin(a * 2 + a1) * s + .022 * Math.sin(a * 5 + f * 3 + a2) * s + .02 * Math.sin(f * 4 + a1)); for (const d of D) k -= dent * d[3] * smooth((n[0] * d[0] + n[1] * d[1] + n[2] * d[2] - .72) / .2); return [n, k]; };
  const at = (a, f, up = 0) => { const [n, k] = rad(a, f); return [x + n[0] * (r * k + up), y + n[1] * (r * .94 * k + up), z + n[2] * (r * k + up)]; }, p = [], id = [], uv = [], o = R() * 9, w = 1.1 + R() * .5;
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { p.push(at((j % seg) / seg * TAU, i / rings * Math.PI)); uv.push([o + j / seg * w * 2, o + i / rings * w]); } for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; if (i) id.push(a, b, a + 1); if (i < rings - 1) id.push(a + 1, b, b + 1); }
  const g = geo(p, id, uv), N = g.attributes.normal; for (let i = 0; i <= rings; i++) { const a = i * (seg + 1), b = a + seg, v = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...v) || 1; N.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); }
  const n0 = B.solid.n.length; B.add(g, { c: SNOW, snow: 1, ink: 0, hull, gloss: .9, keepUV: [1, 1] }); litUp(B, n0, .42); return at;
}
// what the ball picked up on its way: twigs, a leaf, grit
export function picked(B, at, r, seed, n = 5) { const R = rnd(seed + 40); for (let i = 0; i < n; i++) { const a = (R() - .5) * 3.6, f = 1.0 + R() * 1.1, p = at(a, f, .004), q = at(a + (R() - .5) * .5, f + (R() - .5) * .4, .012 + R() * .03 * (i % 2)); if (i === 3) { const m = at(a + .12, f + .1, .012), m2 = at(a - .02, f + .16, .012), e = at(a + .14, f + .22, .016); B.poly([p, m2, e, m], { c: 0x8a5f2f, ink: 0 }); B.seg(p, e, .007, 0x4a3626, 0); } else B.seg(p, q, .011, 0x4a3626, 0); } for (let i = 0; i < n * 2; i++) { const p = at((R() - .5) * 4, 1.3 + R() * 1.2, .003), s = .008 + R() * .008; B.seg(p, [p[0] + s, p[1] - s * .4, p[2]], .009, 0x5d5138, 0); } }
// trodden snow round a foot: a low heap with a torn edge, and lumps of different size pushed up along it
export function foot(B, rx, rz, h, seed = 1, seg = 12) {
  const R = rnd(seed), a = R() * 6, m = seg + 4, p = [[0, h, 0]], uv = [[R() * 9, R() * 9]], id = [], K = [.5, .82, 1], o = uv[0];
  for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const u = i / m * TAU, k = K[j], w = 1 + (.1 * Math.sin(u * 2 + a) + .07 * Math.sin(u * 5 + a * 2)) * k + (j === 2 ? (i % 2 ? -.13 : .1) * (.4 + R() * .9) : 0), x = Math.cos(u) * rx * k * w, z = Math.sin(u) * rz * k * w; p.push([x, j === 2 ? -.012 : h * (1 - k ** 3 * .62) * (1 + .2 * Math.sin(u * 4 + a + j)), z]); uv.push([o[0] + x * 1.3, o[1] + z * 1.3]); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < m; i++) { const q = (i + 1) % m, A = j ? 1 + (j - 1) * m + i : 0, b = j ? 1 + (j - 1) * m + q : 0, c = 1 + j * m + i, e = 1 + j * m + q; if (j) id.push(A, b, c); id.push(b, e, c); }
  B.add(geo(p, id, uv), { c: SNOW, snow: 1, ink: 0, gloss: .4, keepUV: [1, 1] });
  const n = Math.max(3, Math.round((rx + rz) * 3.2 + 1)), s = Math.min(.34, .16 + (rx + rz) * .06); for (let i = 0; i < n; i++) { const u = a + (i + R() * .7) / n * TAU, r = (rx + rz) * .5 * s * (.55 + R() * .9), k = .84 + R() * .1; B.lump(Math.cos(u) * rx * k, -.015, Math.sin(u) * rz * k, r * (1 + R() * .5), Math.max(h * 1.1, r * .42) * (.8 + R() * .5), r, seed * 11 + i, r > .13 ? 9 : 7); } return B;
}

// snow lying along the top of a limb (same points and radii)
export function onLimb(S, pts, rad, k = .85, h = .5) { const p = [], id = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, r = rad[i], e = i === 0 || i === n - 1 ? .25 : 1, w = r * k * (i % 2 ? 1 : .72) * e, sx = -dz / q * w, sz = dx / q * w, [x, y, z] = pts[i]; p.push([x + sx, y + r * .55, z + sz], [x, y + r * (1 + h * e), z], [x - sx, y + r * .55, z - sz]); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; id.push(a, b, a + 1, a + 1, b, b + 1); } return S.add(geo(p, id), { c: SNOW, snow: 1, ink: 0, gloss: 1 }); }

// clods that come down when something is shaken: hidden until fall(k, parts) runs, k 0..1
export function clods(P, list, R, y0 = 0) { const C = P.part('clods', { mat: 'snow' }), a = []; list.forEach(([x, y, z, r], i) => { const n = C.solid.p.length / 3; C.lump(x, y, z, r * 1.2, r * .8, r, 70 + i, 6); a.push([n, C.solid.p.length / 3, y, R() * .3]); });
  let own; return (k, p) => { const g = p.clods; if (!skinOf(g)) { g.visible = false; return; } const m = skinOf(g).geometry.attributes.position; own ||= m.array.slice(); g.visible = k > .01 && k < 1; for (const [i, j, y, d] of a) { const q = clamp((k - d) / .6), h = q * q * (y - y0), s = q >= 1 ? .001 : 1; for (let n = i; n < j; n++) { m.array[n * 3] = own[n * 3]; m.array[n * 3 + 1] = s === 1 ? own[n * 3 + 1] - h : y0 - .3; } } m.needsUpdate = true; }; }
// one soft thing in several poses: draw(B, pose) must make the same pieces every time. Returns blend(parts, k), k = 0 .. poses - 1; flat = lowest y anything may have
export function posed(P, name, draw, poses, o = {}) {
  const main = P.part(name, o), all = poses.map((q, i) => { const B = i ? new main.constructor() : main; draw(B, q); const low = (a, s) => { for (let j = 1; j < a.length; j += s) { const l = .02 + (Math.sin(a[j - 1] * 9) + 1) * .008; if (a[j] < l) a[j] = l - (l - a[j]) * .02; } }; low(B.solid.p, 3); low(B.hull.p, 3); low(B.L.a, 4); low(B.L.b, 4);
    return { p: new Float32Array(B.solid.p), n: new Int8Array(B.solid.n.map(x => Math.round(x * 127))), h: new Float32Array(B.hull.p), m: new Int8Array(B.hull.n), a: new Float32Array(B.L.a), b: new Float32Array(B.L.b) }; });
  for (const q of all) for (const k in q) if (q[k].length !== all[0][k].length) throw new Error(`${name}: poses differ in ${k}`);
  let was = -1; return (parts, k) => { if (k === was || !skinOf(parts[name])) return; was = k; const i = Math.min(all.length - 2, k | 0), f = k - i, A = all[i], Z = all[i + 1], ms = parts[name].children; const mix = (at, u, v) => { const d = at.array; for (let j = 0; j < d.length; j++) d[j] = u[j] + (v[j] - u[j]) * f; at.needsUpdate = true; };
    for (const m of ms) { if (!m.isMesh) continue; const g = m.geometry.attributes; m.frustumCulled = false; if (g.aA) { mix(g.aA, A.a, Z.a); mix(g.aB, A.b, Z.b); } else if (g.aK) { mix(g.position, A.p, Z.p); mix(g.normal, A.n, Z.n); } else { mix(g.position, A.h, Z.h); mix(g.normal, A.m, Z.m); } } };
}
// light inside a part: k 0..1 of what it was built with (part = the group of that part)
// how much of its own paint a part shows, 1 = as it was built
export function dim(g, k) { const c = skinOf(g)?.geometry.attributes.color; if (!c || g.userData.dim === k) return; g.userData.dim = k; const q = g.userData.d0 ||= c.array.slice(); for (let i = 0; i < q.length; i++) c.array[i] = q[i] * k; c.needsUpdate = true; }
export function glow(g, k) { const at = skinOf(g)?.geometry.attributes, a = at?.aK, c = at?.color; if (!a || g.userData.glow === k) return; g.userData.glow = k; const o = g.userData.k0 ||= a.array.slice(), q = g.userData.c0 ||= c.array.slice(); for (let i = 1; i < o.length; i += 4) { a.array[i] = o[i] * k; if (o[i] > 90) for (let j = 0; j < 3; j++) c.array[i - 1 + j] = q[i - 1 + j] * (.32 + .68 * k); } a.needsUpdate = c.needsUpdate = true; }
// a painted eye on the front of something, looking along +z: white, heavy lid, pupil
export function eye(B, x, y, z, r, o = {}) { const n = 8, L = o.lid ?? .35, P = (f, a0, a1, up) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * r * f, y + Math.sin(a) * r * f, z + up]; }), a = Math.asin(1 - 2 * L); B.poly(P(1, a, -Math.PI - a, 0), { c: o.white || 0xe9dfc4, ink: 0, e: o.e || 0 }); const w = Math.cos(a) * r, yl = y + Math.sin(a) * r; B.path(P(1.0, a, -Math.PI - a, .002), o.w || r * .16, INK, 0); B.seg([x - w * 1.2, yl, z + .004], [x + w * 1.2, yl, z + .004], (o.w || r * .16) * 1.7, INK, 0); const px = x + (o.dx || 0) * r, py = y + (o.dy ?? -.1) * r, q = r * (o.pupil || .4); B.poly([...Array(9)].map((_, i) => { const b = i / 8 * TAU; return [px + Math.cos(b) * q, Math.min(yl, py + Math.sin(b) * q * 1.15), z + .003]; }), { c: 0x15180f, ink: 0 }); }
// a piece of cloth with two sides: f(u, v) -> point, u and v 0..1; the edge is drawn
export function cloth(B, f, nu, nv, o = {}, th = .012) {
  const p = [], id = [], w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = geo(p, id), N = g.attributes.normal, back = id.slice(); for (let i = 0; i < back.length; i += 3) [back[i], back[i + 1]] = [back[i + 1], back[i]]; const q = p.map((v, i) => [v[0] - N.getX(i) * th, v[1] - N.getY(i) * th, v[2] - N.getZ(i) * th]), O = { t: 'cloth', ink: 0, ...o };
  B.add(g, O); B.add(geo(q, back), O); if (low) return B; const e = []; for (let i = 0; i <= nu; i++) e.push(p[i * w]); for (let j = 1; j <= nv; j++) e.push(p[nu * w + j]); for (let i = nu - 1; i >= 0; i--) e.push(p[i * w + nv]); for (let j = nv - 1; j >= 0; j--) e.push(p[j]); return B.path(e, o.w || .012, INK, 0);
}
// light from a lamp inside: what is near it is pale and bright, the far ends are deep and dim. Works on everything in B that was built with glow e
export function inner(B, at, r, e, hot = [255, 230, 150], cold = [196, 116, 44]) {
  const S = B.solid; for (let j = 0; j < S.p.length / 3; j++) { if (S.k[j * 4 + 1] !== Math.round(e * 100)) continue; const g = 1 - smooth(Math.hypot(S.p[j * 3] - at[0], S.p[j * 3 + 1] - at[1], S.p[j * 3 + 2] - at[2]) / r); for (let i = 0; i < 3; i++) { const c = S.c[j * 4 + i]; S.c[j * 4 + i] = Math.round(g > .5 ? lerp(c, hot[i], (g - .5) * 2) : lerp(cold[i], c, g * 2)); } S.k[j * 4 + 1] = Math.round(34 + 52 * g); }
}
// Where Santa is, seen from the thing itself (or null: nobody there, as in the inventory). Read from the matrix of his own shadow map, which body.js centres .8 m above his feet. When kit.js one day hands his position to step(), only this function changes.
const W = new T.Vector3(), IM = new T.Matrix4();
export function santa(parts) { const m = U.uSsM.value; if (!m.elements[15]) return null; let g = parts[Object.keys(parts)[0]]; while (g.parent && !g.parent.isScene && Object.values(parts).includes(g)) g = g.parent; W.set(0, 0, 11.8 / 13.9 - 1).applyMatrix4(IM.copy(m).invert()); W.y -= .8; return g.worldToLocal(W); }
// which way a thing is turned in the street, however many turned groups it stands in
export const yawOf = g => { const e = g.matrixWorld.elements; return Math.atan2(e[8], e[0]); };
// state s of an act: on while `yes`, off again after
export const during = (s, yes) => { if (yes !== null) s.to = +yes; };
// state s of an act that runs once (a shake): starts when he comes, is ready again when he has gone
export const once = (s, yes) => { if (yes && !s.k) s.to = 1; else if (!yes && s.k === 1 && s.to === 1) s.k = s.to = 0; };
// his hands belong to a crank: bottle and gun are put away, he does not drink meanwhile. busy(H, true) every frame as long as he holds on, busy(H, false) lets go
const held = { on: false, D: null, was: null, no: () => { } };
export function busy(H, on) { const S = globalThis.CORNER?.S, D = H.M.D; if (on) { if (!held.on && S && !S.calm) { held.on = true; S.calm = true; } const m = globalThis.MILK?.bottle || H.drink?.bottle; if (m && m.visible) { m.visible = false; held.m = m; } if (D && D.swig !== held.no) { held.D = D; held.was = D.swig; D.swig = held.no; } } else { if (held.m) { held.m.visible = true; held.m = null; } if (held.on) { held.on = false; S.calm = false; } if (held.D) { if (held.D.swig === held.no) held.D.swig = held.was; held.D = null; } } }
