// INTERIORS CORE: one room = ONE geometry, many PARTS. Every board, cushion, wheel and present is a part with its own matrix (a row in a small
// float texture), so everything can move, hinge and break into its real pieces in one draw (+ one for the ink). Used by rooms and by the single props.
// Author in PROP SPACE (metres, feet at y 0, front +z); finish() moves each part's vertices to its own pivot.
import { THREE, C, tex, rng, clamp } from '../../_kit/kit.js';
export { THREE, C, rng, clamp };
const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q4 = THREE.Quaternion, EU = THREE.Euler;

/* ---- the painted sheet: 1536 x 2048. Top half: six 512 px surfaces, nearly colourless (tint them). Bottom half: 6 x 4 patterns of 256 px */
const cellA = (c, r) => [(c * 512 + 8) / 1536, 1 - (r * 512 + 504) / 2048, 496 / 1536, 496 / 2048];
const cellB = (c, r) => [(c * 256 + 7) / 1536, 1 - (1024 + r * 256 + 249) / 2048, 242 / 1536, 242 / 2048];
export const S = { wood: cellA(0, 0), stone: cellA(1, 0), plaster: cellA(2, 0), velvet: cellA(0, 1), knit: cellA(1, 1), fir: cellA(2, 1),
  moon: cellB(0, 0), rug: cellB(1, 0), plaid: cellB(2, 0), wrapRed: cellB(3, 0), wrapGreen: cellB(4, 0), wrapStripe: cellB(5, 0),
  wrapStar: cellB(0, 1), wrapDot: cellB(1, 1), books: cellB(2, 1), picHouse: cellB(3, 1), picDeer: cellB(4, 1), picSea: cellB(5, 1),
  wicker: cellB(0, 2), brass: cellB(1, 2), iron: cellB(2, 2), knitRed: cellB(3, 2), knitGreen: cellB(4, 2), knitPlum: cellB(5, 2),
  quilt: cellB(0, 3), tile: cellB(1, 3), check: cellB(2, 3), brick: cellB(3, 3), paper: cellB(4, 3), cookie: cellB(5, 3) };
/* a clean patch of the plaster: for things with hardly any texture (wax, glass, enamel) */
S.plain = [(1024 + 150) / 1536, 1 - 150 / 2048, 90 / 1536, 90 / 2048];
/* LOW gets it at half the size: 4 MB of graphics memory instead of 16 */
export const sheet = (low = false) => tex(new URL(low ? './sheet_low.webp' : './sheet.webp', import.meta.url).href);

/* ---- shapes the kit doesn't have */
/* a box with cut corners; jit = how crooked (metres), seg = cuts along its longest side (so it can bend), bend(p) moves points */
export function chunk(w, h, d, { bevel = Math.min(w, h, d) * .16, jit = 0, r = null, seg = 1, bend = null, back = true } = {}) {
  const X = w / 2, Y = h / 2, Z = d / 2; /* a phone gets it without the cut corners: 12 triangles instead of 60, just as crooked */
  if (chunk.lite) { const L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, H = [X, Y, Z], A = (L + 1) % 3, B = (L + 2) % 3, P = [], T = [], n = seg + 1, j = r ? jit : 0, q = r || (() => .5); for (let i = 0; i < n; i++) { const a = (q() - .5) * j, b = (q() - .5) * j; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[L] = -H[L] + 2 * H[L] * i / seg; p[A] = u * H[A] + a; p[B] = v * H[B] + b; P.push(p); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, c = i * 4 + (k + 1) % 4; T.push([a, c, c + 4], [a, c + 4, a + 4]); } const e = seg * 4; T.push([0, 2, 1], [0, 3, 2], [e, e + 1, e + 2], [e, e + 2, e + 3]); if (bend) for (const p of P) bend(p); return tris(P, back === true ? T : T.filter(t => t.some(i => P[i][2] > -Z * .7))); }
  const b = Math.min(bevel, X * .95, Y * .95, Z * .95), P = [], T = [];
  const L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, H = [X, Y, Z], A = (L + 1) % 3, B = (L + 2) % 3, ring = [[-1, -1, 0], [1, -1, 0], [1, -1, 1], [1, 1, 1], [1, 1, 0], [-1, 1, 0], [-1, 1, 1], [-1, -1, 1]];
  const rows = [[-H[L], b], ...Array.from({ length: seg + 1 }, (_, i) => [-H[L] + b + (2 * H[L] - 2 * b) * i / seg, 0]), [H[L], b]];
  for (const [l, inn] of rows) { const j = r ? [(r() - .5) * jit, (r() - .5) * jit] : [0, 0]; for (const [sa, sb, k] of ring) { const p = [0, 0, 0]; p[L] = l + (r ? (r() - .5) * jit * .6 : 0); p[A] = sa * (H[A] - inn - (k ? 0 : b * (inn ? .4 : 1))) + j[0]; p[B] = sb * (H[B] - inn - (k ? b * (inn ? .4 : 1) : 0)) + j[1]; P.push(p); } }
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, c = i * 8 + (k + 1) % 8; T.push([a, c, c + 8], [a, c + 8, a + 8]); }
  for (const [o, f] of [[0, 1], [(rows.length - 1) * 8, 0]]) for (let k = 1; k < 7; k++) T.push(f ? [o, o + k + 1, o + k] : [o, o + k, o + k + 1]);
  if (bend) for (const p of P) bend(p);
  if (back === 'cut') return tris(P, T.filter(t => t.some(i => P[i][2] > -Z + b * 1.7)));
  if (!back) return tris(P, T.filter(t => t.some(i => P[i][2] > -Z * .7)));
  return tris(P, T); }
export function tris(P, T) { const a = new Float32Array(T.length * 9); let n = 0; for (const t of T) for (const i of t) { a[n++] = P[i][0]; a[n++] = P[i][1]; a[n++] = P[i][2]; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; }
/* rings along a path: socks, arms, trunks, cushions. rad[i] = r or [across, thick]; up = which way "thick" points at the start */
export function sweep(pts, rad, { seg = 8, up = [0, 0, 1], cap = true, close = false } = {}) {
  const p = pts.map(a => new V3(...a)), n = p.length, P = [], I = [], uv = [], U = new V3(...up), t = new V3(), s = new V3(), u = new V3();
  let len = 0; for (let i = 0; i < n; i++) { if (i) len += p[i].distanceTo(p[i - 1]); t.copy(p[close ? (i + 1) % n : Math.min(n - 1, i + 1)]).sub(p[close ? (i - 1 + n) % n : Math.max(0, i - 1)]).normalize(); s.crossVectors(t, U).normalize(); u.crossVectors(s, t).normalize(); const q = rad[Math.min(i, rad.length - 1)], ra = q.length ? q[0] : q, rb = q.length ? q[1] : q;
    for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a) * ra, d = Math.sin(a) * rb; P.push(p[i].x + s.x * c + u.x * d, p[i].y + s.y * c + u.y * d, p[i].z + s.z * c + u.z * d); uv.push(k / seg, len); } }
  for (let i = 0; i < uv.length; i += 2) uv[i + 1] /= len || 1;
  for (let i = 0; i < (close ? n : n - 1); i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = ((i + 1) % n) * (seg + 1) + k; I.push(a, b + 1, a + 1, a, b, b + 1); }
  if (cap && !close) for (const [i, f] of [[0, 1], [n - 1, 0]]) { const c = P.length / 3; P.push(p[i].x, p[i].y, p[i].z); uv.push(.5, i ? 1 : 0); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; f ? I.push(c, a, a + 1) : I.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
export const tube = (pts, r, seg = 5, o = {}) => sweep(pts, [r], { seg, up: [.13, .97, .2], ...o });
export const ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
export const cyl = (r0, r1, h, seg = 10) => new THREE.CylinderGeometry(r1, r0, h, seg, 1);
/* a turned shape; the profile may be written from either end */
export const lathe = (pts, seg = 14) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return latheRaw(a < 0 ? [...pts].reverse() : pts, seg); };
const latheRaw = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg);
/* a fir bough: a drooping, toothed, ridged leaf along +z from the origin */
export function bough(L, W, r, { seg = 4, droop = .35, thick = .05 } = {}) { const P = [], T = [];
  for (let i = 0; i <= seg; i++) { const f = i / seg, z = L * f, y = -droop * L * f * f + (r() - .5) * .03, w = i === seg ? .01 : W * (1 - f * .62) * (i ? 1 : .55); P.push([(r() - .5) * W * .1, y + thick * (1 - f * .6), z], [-w * .5, y - w * .14, z + W * .32 * (i < seg)], [w * .5, y - w * .14, z + W * .32 * (i < seg)], [-w * .27, y, z + .001], [w * .27, y, z + .001], [0, y - thick, z]); }
  for (let i = 0; i < seg; i++) { const a = i * 6, b = a + 6; T.push([a, a + 3, b], [a + 3, b + 3, b], [a, b, a + 4], [a + 4, b, b + 4], [a + 3, a + 1, b + 3], [a + 4, b + 4, a + 2], [a + 5, b + 5, a + 1], [a + 1, b + 5, b + 3], [a + 5, a + 2, b + 5], [a + 2, b + 4, b + 5]); }
  return tris(P, T); }

/* ---- the builder */
const _m = new M4(), _n = new THREE.Matrix3(), _v = new V3(), _w = new V3(), _q = new Q4(), _e = new EU(), _s = new V3(), _c = new THREE.Color();
/* long builds in small slices: `await lap()` between two steps lets a frame through once `ms` (a number or a function) of work is done. No rest = no pause */
export const pace = (rest, ms = 5) => { let t = performance.now(); return async () => { if (!rest || performance.now() - t < (typeof ms === 'function' ? ms() : ms)) return; await rest(); t = performance.now(); }; };
export class Parts {
  constructor({ low = false } = {}) { this.low = low; chunk.lite = low; this.shapes = []; this.parts = []; this.props = []; this.side = 0; this.R = rng(11); this.prop('shell', { hp: Infinity }); }
  /* a prop: a thing you can hit. Everything added until the next prop() belongs to it. solid: [w, h, d] around its feet, or a list of {min, max} in prop space */
  prop(name, { at = [0, 0, 0], ry = 0, rx = 0, rz = 0, hp = 2, stuff = 'wood', solid = null, side = 0, scale = 1 } = {}) {
    const p = { name, at, ry, hp, hp0: hp, stuff, solid, side, M: new M4().compose(new V3(...at), new Q4().setFromEuler(new EU(rx, ry, rz, 'YXZ')), new V3(scale, scale, scale)), scale, parts: [], wob: 0, wt: 0, wx: 0, wz: 0, broken: false, live: false };
    this.props.push(p); this.cp = p; this.side = side; this.part(); return p; }
  /* a part of the current prop. pivot null = its middle. cast: throws a shadow from the fire. ink: outlined. loose: comes off when the prop breaks */
  part(pivot = null, { cast = true, ink = true, name = null, sway = 0, loose = true } = {}) { chunk.lite = this.low; const p = { i: this.parts.length, prop: this.cp, pivot, cast, ink, name, sway, loose, side: this.side, n: 0 }; this.parts.push(p); this.cp.parts.push(p); this.cur = p; return p; }
  /* one shape. cell = S.x; tint = hex; uv: 'box' (by metres), 'face' (whole picture on every side), 'own' (the geometry's uv), 'flat' (seen from above) */
  add(geo, cell, tint = 0xffffff, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, uv = 'box', du = .45, dv = .8, rep = [1, 1], lit = 0, spec = 0, tw = 0, sway = this.cur.sway, r = this.R, flat = false, turn = false, fine = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo; const own = g.attributes.uv, n = g.attributes.position.count, sc = scale.length ? scale : [scale, scale, scale];
    _m.compose(_v.set(...at), _q.setFromEuler(_e.set(...rot)), _s.set(...sc)); _n.getNormalMatrix(_m); if (flat) g.computeVertexNormals();
    const P0 = g.attributes.position, N0 = g.attributes.normal, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), flip = sc[0] * sc[1] * sc[2] < 0;
    g.computeBoundingBox(); const bb = g.boundingBox, E = [(bb.max.x - bb.min.x) * Math.abs(sc[0]), (bb.max.y - bb.min.y) * Math.abs(sc[1]), (bb.max.z - bb.min.z) * Math.abs(sc[2])], mn = [bb.min.x, bb.min.y, bb.min.z];
    const ox = r(), oy = r();
    for (let t = 0; t < n; t += 3) { let ax = 0;
      if (uv !== 'own') { _v.fromBufferAttribute(P0, t); _w.fromBufferAttribute(P0, t + 1).sub(_v); _s.fromBufferAttribute(P0, t + 2).sub(_v); _w.cross(_s); const a = Math.abs(_w.x), b = Math.abs(_w.y), c = Math.abs(_w.z); ax = uv === 'flat' ? 1 : a > Math.max(b, c) ? 0 : b > c ? 1 : 2; }
      for (let k = 0; k < 3; k++) { const i = t + k, o = t + (flip ? 2 - k : k); const raw = [P0.getX(i), P0.getY(i), P0.getZ(i)];
        _v.fromBufferAttribute(P0, i).applyMatrix4(_m).toArray(P, o * 3); _v.fromBufferAttribute(N0, i).applyMatrix3(_n).normalize().toArray(N, o * 3); let a, b;
        if (uv === 'own') { a = own.getX(i) * rep[0]; b = own.getY(i) * rep[1]; a = a > 1 ? 1 - Math.abs((a % 2) - 1) : a; b = b > 1 ? 1 - Math.abs((b % 2) - 1) : b; }
        else { let i0 = ax === 0 ? 2 : 0, i1 = ax === 1 ? 2 : 1; const f = q => (raw[q] - mn[q]) * Math.abs(sc[q]); if (uv === 'box') { if (E[i1] > E[i0] !== !!turn) [i0, i1] = [i1, i0]; const su = Math.min(du, .98 / (E[i0] || 1)), sv = Math.min(dv, .98 / (E[i1] || 1)); a = f(i0) * su + ox * (1 - E[i0] * su); b = f(i1) * sv + oy * (1 - E[i1] * sv); } else { a = f(i0) / (E[i0] || 1); b = f(i1) / (E[i1] || 1); if (ax === 1) b = 1 - b; if ((ax === 0 && raw[0] > mn[0] + E[0] / 2)) a = 1 - a; if (turn) [a, b] = [b, 1 - a]; } }
        U[o * 2] = cell[0] + clamp(a) * cell[2]; U[o * 2 + 1] = cell[1] + clamp(b) * cell[3]; } }
    _c.set(tint); const srgb = _c.getHex(THREE.SRGBColorSpace);
    this.shapes.push({ part: this.cur, P, N, U, n, col: [srgb >> 16 & 255, srgb >> 8 & 255, srgb & 255, Math.round(clamp(lit) * 255)], fine: !!fine, f: [Math.round(clamp(spec) * 255), Math.round(tw * 255) & 255, Math.round(clamp(sway) * 255), this.side] }); this.cur.n += n; return this; }
  box(w, h, d, cell, tint, o = {}) { return this.add(o.plain ? new THREE.BoxGeometry(w, h, d) : chunk(w, h, d, o), cell, tint, o); }

  finish() { for (const _ of this.finishing()); return this; }
  async finishLater(lap) { for (const _ of this.finishing()) await lap(); return this; }
  /* shapes added with `fine` are left out of geoFar: the same vertices, a shorter index */
  *finishing() { let n = 0; const far = this.shapes.some(s => s.fine) ? [] : null; for (const s of this.shapes) n += s.n; this.shapes.sort((a, b) => a.part.i - b.part.i);
    const P = new Float32Array(n * 3), N = new Int8Array(n * 4), I = new Int8Array(n * 4), U = new Uint16Array(n * 2), K = new Uint8Array(n * 4), F = new Uint8Array(n * 4), A = new Uint16Array(n * 2); let o = 0;
    const by = new Map(); for (const s of this.shapes) { if (!by.has(s.part)) by.set(s.part, []); by.get(s.part).push(s); }
    const order = [...this.parts.filter(p => p.ink), ...this.parts.filter(p => !p.ink)];
    for (const p of order) { if (!p.ink && this.inkEnd === undefined) this.inkEnd = o; const L = by.get(p) || []; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of L) for (let i = 0; i < s.n * 3; i++) { const k = i % 3, v = s.P[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } if (!L.length) lo = hi = [0, 0, 0];
      const c = p.pivot || (p.prop.name === 'shell' ? [0, 0, 0] : lo.map((a, k) => (a + hi[k]) / 2)); p.pivot = c; p.lo = lo; p.hi = hi; p.start = o; const ext = lo.map((a, k) => hi[k] - a).sort((a, b) => a - b); p.r = Math.max(.02, ext[0] / 2); p.R = Math.max(.03, ext[2] / 2);
      const weld = new Map(), key = (s, i) => `${Math.round(s.P[i * 3] * 1000)},${Math.round(s.P[i * 3 + 1] * 1000)},${Math.round(s.P[i * 3 + 2] * 1000)}`;
      if (p.ink) for (const s of L) for (let i = 0; i < s.n; i++) { const k = key(s, i), v = weld.get(k) || [0, 0, 0]; for (let j = 0; j < 3; j++) v[j] += s.N[i * 3 + j]; weld.set(k, v); }
      for (const s of L) { if (far && !s.fine) for (let i = 0; i < s.n; i++) far.push(o + i); for (let i = 0; i < s.n; i++, o++) { for (let j = 0; j < 3; j++) { P[o * 3 + j] = s.P[i * 3 + j] - c[j]; N[o * 4 + j] = Math.round(s.N[i * 3 + j] * 127); }
        if (p.ink) { const v = weld.get(key(s, i)), l = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) I[o * 4 + j] = Math.round(v[j] / l * 127); }
        U[o * 2] = Math.round(s.U[i * 2] * 65535); U[o * 2 + 1] = Math.round(s.U[i * 2 + 1] * 65535); K.set(s.col, o * 4); F.set(s.f, o * 4); A[o * 2] = p.i; } }
      p.count = o - p.start; yield; }
    if (this.inkEnd === undefined) this.inkEnd = n; this.shapes = null; const g = this.geo = new THREE.BufferGeometry(), at = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z)); at('position', P, 3); at('normal', N, 4, true); at('aInk', I, 4, true); at('uv', U, 2, true); at('color', K, 4, true); at('aF', F, 4, true); at('aP', A, 2);
    this.rows = Math.ceil(this.parts.length / 64); this.mats = new Float32Array(192 * this.rows * 4); this.tex = new THREE.DataTexture(this.mats, 192, this.rows, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    for (const p of this.parts) { p.W = new M4(); this.pose(p); } this.tex.needsUpdate = true; g.boundingSphere = new THREE.Sphere(new V3(0, 3, 0), 40); if (far) { const f = this.geoFar = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(far) : new Uint16Array(far), 1)); f.boundingSphere = g.boundingSphere; }
    /* the ink only draws the outlined parts: they come first in the buffers, which both share */
    const k = this.inkGeo = new THREE.BufferGeometry(); for (const a of ['position', 'aInk', 'aP', 'aF']) k.setAttribute(a, g.attributes[a]); k.setDrawRange(0, this.inkEnd); k.boundingSphere = g.boundingSphere; return this; }
  /* put a part somewhere: a shift and a turn about its pivot, in prop space */
  pose(p, d = null, rot = null, s = 1) { if (rot && rot.isQuaternion) _q.copy(rot); else _q.setFromEuler(_e.set(...(rot || [0, 0, 0]))); _v.set(p.pivot[0] + (d ? d[0] : 0), p.pivot[1] + (d ? d[1] : 0), p.pivot[2] + (d ? d[2] : 0)); _m.compose(_v, _q, s.length ? _s.set(...s) : _s.set(s, s, s)); p.W.multiplyMatrices(p.prop.M, _m); this.put(p, p.prop.T ? _m.multiplyMatrices(p.prop.T, p.W) : p.W); }
  put(p, W) { const e = W.elements, o = p.i * 12, a = this.mats; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) a[o + r * 4 + c] = e[c * 4 + r]; this.tex.needsUpdate = true; }
  find(n) { return this.props.find(p => p.name === n); }
  named(n) { return this.parts.filter(p => p.name === n); }

  /* ---- hits. A wobble about the feet; enough of them and it comes apart into its parts, which fall, bounce and stay */
  nearest(pt, reach = .6) { let best = null, bd = reach; for (const p of this.props) { if (p.broken || p.gone || p.name === 'shell') continue; for (const q of p.parts) { if (!q.count) continue; const e = this.mats, o = q.i * 12, inv = _m.copy(p.M).invert(), v = _v.copy(pt).applyMatrix4(inv); let d = 0; for (let k = 0; k < 3; k++) { const x = v.getComponent(k), a = Math.max(q.lo[k] - x, 0, x - q.hi[k]); d += a * a; } d = Math.sqrt(d) * p.scale; if (d < bd) { bd = d; best = p; } } } return best; }
  shove(p, dir, k = 1) { p.wob = Math.min(1, p.wob + k * .6); p.wt = 0; p.wx = dir.z; p.wz = -dir.x; }
  smash(p, dir = new V3(0, 0, -1), power = 1, r = this.R) { if (p.broken) return; p.broken = true; p.T = null; p.wob = 0; const c = new V3().setFromMatrixPosition(p.M);
    for (const q of p.parts) { if (q.vanish) { this.put(q, _m.makeScale(0, 0, 0)); continue; } if (!q.count || !q.loose) continue; const w = q.W; q.dyn = { p: new V3(), q: new Q4(), v: new V3(), w: new V3(), rest: 0, s: p.scale }; w.decompose(q.dyn.p, q.dyn.q, _s); const up = 1.4 + r() * 2.2; q.dyn.v.set(q.dyn.p.x - c.x, 0, q.dyn.p.z - c.z).multiplyScalar(1.2 + r()).addScaledVector(dir, (1 + r() * 1.8) * power); q.dyn.v.y = up * Math.min(1.3, .5 + power * .5); q.dyn.w.set(r() - .5, r() - .5, r() - .5).multiplyScalar(9 / (1 + q.R * 3)); } this.moving = true; }
  fix() { for (const p of this.props) { p.hp = p.hp0; p.wob = 0; p.T = null; if (p.broken) { p.broken = false; for (const q of p.parts) { q.dyn = null; this.pose(q); } } } this.moving = false; }
  tick(dt, ground = () => 0, box = null) {
    for (const p of this.props) if (p.wob > .004) { p.wt += dt; p.wob *= Math.exp(-3.2 * dt); const a = Math.sin(p.wt * 17) * .11 * p.wob / (1 + p.scale * .2); p.T = p.T || new M4(); const o = p.at; p.T.makeTranslation(o[0], o[1], o[2]).multiply(_m.makeRotationFromEuler(_e.set(p.wx * a, 0, p.wz * a))).multiply(_m.makeTranslation(-o[0], -o[1], -o[2])); if (p.wob <= .004) p.T = null; for (const q of p.parts) if (!q.dyn) this.put(q, p.T ? _m.multiplyMatrices(p.T, q.W) : q.W); }
    if (!this.moving) return; let any = false; const h = Math.min(dt, 1 / 30);
    for (const q of this.parts) { const d = q.dyn; if (!d || d.rest > .5) continue; any = true; d.v.y -= 13 * h; d.p.addScaledVector(d.v, h); const l = d.w.length(); if (l > 1e-3) { _q.setFromAxisAngle(_v.copy(d.w).multiplyScalar(1 / l), l * h); d.q.premultiply(_q); }
      if (box) for (const [k, i] of [['x', 0], ['z', 2]]) { if (d.p[k] < box.min[i] + q.r) { d.p[k] = box.min[i] + q.r; d.v[k] = Math.abs(d.v[k]) * .4; } if (d.p[k] > box.max[i] - q.r) { d.p[k] = box.max[i] - q.r; d.v[k] = -Math.abs(d.v[k]) * .4; } }
      /* the lowest point of its box, turned: a plank lands on its edge, tips over and lies flat */
      let low = 1e9, lx = 0, lz = 0; for (let k = 0; k < 8; k++) { _v.set((k & 1 ? q.hi[0] : q.lo[0]) - q.pivot[0], (k & 2 ? q.hi[1] : q.lo[1]) - q.pivot[1], (k & 4 ? q.hi[2] : q.lo[2]) - q.pivot[2]).multiplyScalar(d.s).applyQuaternion(d.q); if (_v.y < low) { low = _v.y; lx = _v.x; lz = _v.z; } }
      const g = ground(d.p.x, d.p.z), pen = g - (d.p.y + low); if (pen > 0) { d.p.y += pen; const hit = -d.v.y; if (d.v.y < 0) d.v.y = hit > 1.2 ? hit * .32 : 0; const f = Math.exp(-7 * h); d.v.x *= f; d.v.z *= f; d.w.multiplyScalar(Math.exp(-5 * h)); d.ct = (d.ct || 0) + h; const R2 = Math.max(.01, q.R * q.R * .5) * (1 + d.ct * 1.5); d.w.x += -lz * 13 * h / R2 * .35; d.w.z += lx * 13 * h / R2 * .35;
        if (d.v.lengthSq() < .05 && d.w.lengthSq() < .5) d.rest += h; else d.rest = 0; if (d.ct > 2.2) d.rest = 1; }
      _m.compose(d.p, d.q, _s.set(d.s, d.s, d.s)); this.put(q, _m); }
    this.moving = any; }
}
/* the three lines every material needs: fetch a part's matrix, use it on the point and the normal */
export const PART_GLSL = `attribute vec2 aP; attribute vec4 aF; attribute vec4 aInk; uniform sampler2D uParts;
  void partRows(out vec4 a, out vec4 b, out vec4 c){ int i = int(aP.x + .5); int x = (i % 64) * 3, y = i / 64; a = texelFetch(uParts, ivec2(x, y), 0); b = texelFetch(uParts, ivec2(x + 1, y), 0); c = texelFetch(uParts, ivec2(x + 2, y), 0); }`;

/* ---- a single prop on its own (street, showroom): lit by the scene's own lights, three flat steps, like the kit's mat() */
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export function sceneMeshes(P, { self = .16, ink = !P.low } = {}) {
  const u = { uParts: { value: P.tex }, uT: { value: 0 } }, G = new THREE.Group();
  const vs = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec4 vF; varying float vL;\n' + PART_GLSL)
    .replace('#include <beginnormal_vertex>', 'vec4 pa, pb, pc; partRows(pa, pb, pc); vF = aF; vL = color.a; vec3 objectNormal = normalize(vec3(dot(pa.xyz, normal), dot(pb.xyz, normal), dot(pc.xyz, normal)));')
    .replace('#include <begin_vertex>', 'vec4 pq = vec4(position, 1.0); vec3 transformed = vec3(dot(pa, pq), dot(pb, pq), dot(pc, pq));').replace('#include <color_vertex>', 'vColor.rgb = pow(color.rgb, vec3(2.2)); vColor.a = 1.0;'); };
  const m = new THREE.MeshToonMaterial({ map: sheet(P.low), gradientMap: RAMP, vertexColors: true });
  m.onBeforeCompile = s => { vs(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec4 vF; varying float vL;').replace('#include <emissivemap_fragment>', `float tw = vF.y > 0.0 ? .55 + .45 * step(.0, sin(uT * 2.2 + vF.y * 40.0)) : 1.0; totalEmissiveRadiance += diffuseColor.rgb * (${self.toFixed(3)} + vL * 1.7 * tw);`); };
  m.customProgramCacheKey = () => 'intprop' + self; const a = new THREE.Mesh(P.geo, m); a.castShadow = a.receiveShadow = true; a.frustumCulled = false;
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { s.uniforms.uParts = u.uParts; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PART_GLSL).replace('#include <begin_vertex>', 'vec4 pa, pb, pc; partRows(pa, pb, pc); vec4 pq = vec4(position, 1.0); vec3 transformed = vec3(dot(pa, pq), dot(pb, pq), dot(pc, pq));'); }; a.customDepthMaterial = dm; G.add(a);
  const own = [m, dm]; if (ink) { const i = inkMat(u); own.push(i); const b = new THREE.Mesh(P.inkGeo, i); b.frustumCulled = false; b.name = 'ink'; b.raycast = () => {}; G.add(b); }
  return { group: G, uniforms: u, dispose() { P.geo.dispose(); P.tex.dispose(); for (const x of own) x.dispose(); } }; }
export function inkMat(u, extra = '') { return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: PART_GLSL + `uniform vec4 uHide; uniform float uHideTop; void main(){ vec4 a, b, c; partRows(a, b, c); vec3 n = vec3(dot(a.xyz, aInk.xyz), dot(b.xyz, aInk.xyz), dot(c.xyz, aInk.xyz)); vec4 q = vec4(position, 1.0); vec3 r = vec3(dot(a, q), dot(b, q), dot(c, q));
    vec4 v = modelViewMatrix * vec4(r, 1.0); float w = clamp(-v.z * .0017, .003, .02); v = modelViewMatrix * vec4(r + n * w, 1.0); gl_Position = projectionMatrix * v; ${extra} }`, fragmentShader: 'void main(){ gl_FragColor = vec4(.0036, .0027, .008, 1.0); }' }); }
