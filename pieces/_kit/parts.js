// KIT PARTS: snow, icicles, bulbs, rope, chain, belt, rivets, bolts. Everything here is exported by kit.js too: import from there. Doc: docs/areas/kit.md
// Shapes return plain geometry with vertex colours; the Build methods of the same name add them to your one draw.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { C, Build, rng, clamp } from './kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), vec = p => p.isVector3 ? p.clone() : V(...p), UP = V(0, 1, 0);
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/* smooth 2D noise, 0..1 */
export function noise2(x, y, seed = 1) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j, seed) * (1 - u) + hash(i + 1, j, seed) * u) * (1 - v) + (hash(i, j + 1, seed) * (1 - u) + hash(i + 1, j + 1, seed) * u) * v; }
/* one geometry from lists: positions, colours (0..1 linear), triangles; smooth normals */
function solid(pos, col, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function paint(g, hex) { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

/* ---- lines of points: feed these to rope, chain, belt, bulbs, rivets */
/* a hanging line from a to b that sinks `drop` metres in the middle */
export function sag(a, b, drop = .2, n = 9) { const A = vec(a), B = vec(b); return Array.from({ length: n }, (_, i) => { const t = i / (n - 1), p = A.clone().lerp(B, t); p.y -= drop * 4 * t * (1 - t); return p.toArray(); }); }
/* n points in a straight row, ends included */
export function row(a, b, n) { const A = vec(a), B = vec(b); return Array.from({ length: n }, (_, i) => A.clone().lerp(B, n > 1 ? i / (n - 1) : .5).toArray()); }
/* n points round a circle. axis = where the circle looks */
export function circle(r, n, at = [0, 0, 0], axis = [0, 1, 0]) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), vec(axis).normalize()), o = vec(at); return Array.from({ length: n }, (_, i) => V(Math.cos(i / n * 6.28318) * r, Math.sin(i / n * 6.28318) * r, 0).applyQuaternion(q).add(o).toArray()); }

/* ---- SNOW, the clever one: looks down on any geometry and lays a blanket on what faces up. It drapes over small steps, stops at steep faces, leaves sheltered parts bare, and droops over every edge.
   thick, lip (how far it sticks out), droop (longest drip) in metres; cover 0..1 (below 1 = patches); min = how flat a face must be (1 = level); from = nothing below this height; cell = grid size: smaller for thin parts, larger = cheaper */
export function snowOn(geo, { thick, lip, droop, cover = 1, min = .5, from = -1e9, cell, seed = 3, hex = C.snow, shade = C.snowShade } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, T = [], a = V(), b = V(), c = V(), n = V(), e = V(); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.subVectors(b, a).cross(e.subVectors(c, a)); const l = n.length(); if (l < 1e-12) continue; const ny = n.y / l; if (ny < .02) continue;
    T.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, ny]); if (ny >= min && Math.max(a.y, b.y, c.y) >= from) { x0 = Math.min(x0, a.x, b.x, c.x); x1 = Math.max(x1, a.x, b.x, c.x); z0 = Math.min(z0, a.z, b.z, c.z); z1 = Math.max(z1, a.z, b.z, c.z); } }
  if (x1 <= x0 || z1 <= z0) return solid([], [], []);
  const L = Math.max(x1 - x0, z1 - z0), s = Math.max(cell ?? L / 16, L / 160); thick ??= Math.min(.09, L * .06); lip ??= thick * .45; droop ??= thick * 1.1;
  const W = Math.max(3, Math.ceil((x1 - x0) / s) + 1), D = Math.max(3, Math.ceil((z1 - z0) / s) + 1), IN = L * 1e-4, sx = (x1 - x0 - 2 * IN) / (W - 1), sz = (z1 - z0 - 2 * IN) / (D - 1), N = W * D, H = new Float32Array(N).fill(-1e9), F = new Float32Array(N);
  const X = i => x0 + IN + (i % W) * sx, Z = i => z0 + IN + Math.floor(i / W) * sz;
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz, ny] of T) { const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(det) < 1e-12) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0 - IN) / sx - .001)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, cx) - x0 - IN) / sx + .001)), j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0 - IN) / sz - .001)), j1 = Math.min(D - 1, Math.floor((Math.max(az, bz, cz) - z0 - IN) / sz + .001));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i, x = X(k), z = Z(k), u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const y = u * ay + v * by + w * cy; if (y > H[k] + 1e-5) { H[k] = y; F[k] = ny; } } }
  const ok = i => F[i] >= min && H[i] >= from && (cover >= 1 || noise2(X(i) / (s * 3.2), Z(i) / (s * 3.2), seed + 5) < .18 + cover * .72), step = Math.max(sx, sz) * 1.9, Q = new Uint8Array(N);
  for (let j = 0; j < D - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i, q = [k, k + 1, k + W, k + W + 1], h = q.map(m => H[m]); Q[k] = q.every(ok) && Math.max(...h) - Math.min(...h) < step ? 1 : 0; }
  /* crumbs of a few cells look like dirt: drop them */
  const isle = new Uint8Array(N); for (let k = 0; k < N; k++) if (Q[k] && !isle[k]) { const l = [k]; isle[k] = 1; for (let q = 0; q < l.length; q++) for (const o of [l[q] - 1, l[q] + 1, l[q] - W, l[q] + W]) if (o >= 0 && o < N && Q[o] && !isle[o]) { isle[o] = 1; l.push(o); } if (l.length < (cover < 1 ? 6 : 4)) for (const q of l) Q[q] = 0; }
  /* no two patches touching at one corner only: the outline must be a clean loop */
  for (let again = 1; again;) { again = 0; for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i, A = Q[k - W - 1], B = Q[k - W], E = Q[k - 1], G = Q[k]; if (A && G && !B && !E) { Q[k] = 0; again = 1; } else if (B && E && !A && !G) { Q[k - 1] = 0; again = 1; } } }
  const id = new Int32Array(N).fill(-1), used = [], pos = [], col = [], idx = [], edge = new Map(), put = i => { if (id[i] < 0) { id[i] = used.length; used.push(i); } return id[i]; };
  for (let k = 0; k < N; k++) if (Q[k]) { const A = put(k), B = put(k + 1), E = put(k + W), G = put(k + W + 1); idx.push(A, E, B, B, E, G); for (const [m, o] of [[A, E], [E, G], [G, B], [B, A]]) { const r = o + '_' + m; if (edge.has(r)) edge.delete(r); else edge.set(m + '_' + o, [m, o]); } }
  if (!used.length) return solid([], [], []);
  const next = new Map(edge.values()), rim = new Set(next.keys()), dist = new Float32Array(used.length).fill(1e9), nb = used.map(() => []); for (let t = 0; t < idx.length; t += 3) for (const [m, o] of [[0, 1], [1, 2], [2, 0]]) { nb[idx[t + m]].push(idx[t + o]); nb[idx[t + o]].push(idx[t + m]); }
  let front = [...rim]; front.forEach(i => dist[i] = 0); while (front.length) { const f = []; for (const i of front) for (const o of nb[i]) if (dist[o] > dist[i] + 1) { dist[o] = dist[i] + 1; f.push(o); } front = f; }
  const px = used.map(X), pz = used.map(Z), top = new THREE.Color(hex), low = new THREE.Color(shade), lump = (x, z) => noise2(x / (s * 2.6), z / (s * 2.6), seed), loops = [], seen = new Set();
  for (const q of next.keys()) { if (seen.has(q)) continue; const l = []; let i = q; while (i !== undefined && !seen.has(i)) { seen.add(i); l.push(i); i = next.get(i); } if (l.length > 3) loops.push(l); }
  for (let r = 0; r < 2; r++) for (const l of loops) { const nx = l.map((i, m) => (px[l[(m + 1) % l.length]] + px[l[(m + l.length - 1) % l.length]] + 2 * px[i]) / 4), nz = l.map((i, m) => (pz[l[(m + 1) % l.length]] + pz[l[(m + l.length - 1) % l.length]] + 2 * pz[i]) / 4); l.forEach((i, m) => { px[i] = nx[m]; pz[i] = nz[m]; }); }
  const fall = Math.max(1, thick * 1.3 / s);
  used.forEach((k, i) => { const t = thick * (.45 + .55 * (1 - Math.exp(-dist[i] / fall))) * (.72 + .56 * lump(px[i], pz[i])); pos.push(px[i], H[k] + t, pz[i]); col.push(top.r, top.g, top.b); });
  for (const l of loops) { const m = l.length, rows = []; let run = 0; const O = l.map((i, q) => { const o = l[(q + 1) % m], r = l[(q + m - 1) % m], dx = px[o] - px[r], dz = pz[o] - pz[r], h = Math.hypot(dx, dz) || 1; return [-dz / h, dx / h]; }), at = l.map((i, q) => { const r = l[(q + m - 1) % m]; return run += Math.hypot(px[i] - px[r], pz[i] - pz[r]); });
    const drip = l.map((i, q) => droop * (.25 + 1.5 * Math.pow(noise2(at[q] / (s * 1.5), 7.3, seed + 9), 2.2)));
    [[.75, .5, 0, .12], [1, 0, .4, .6], [.6, 0, 1, 1], [-.35, 0, .7, 1]].forEach(([out, up, dn, dark]) => { rows.push(pos.length / 3); l.forEach((i, q) => { const y = H[used[i]]; pos.push(px[i] + O[q][0] * lip * out, y + (pos[i * 3 + 1] - y) * up - drip[q] * dn, pz[i] + O[q][1] * lip * out); col.push(top.r + (low.r - top.r) * dark, top.g + (low.g - top.g) * dark, top.b + (low.b - top.b) * dark); }); });
    for (let r = 0; r < 4; r++) for (let q = 0; q < m; q++) { const o = (q + 1) % m, A = r ? rows[r - 1] + q : l[q], B = r ? rows[r - 1] + o : l[o], E = rows[r] + q, G = rows[r] + o; idx.push(A, E, B, B, E, G); } }
  return solid(pos, col, idx); }

/* ---- a cheap cushion of snow for a post, a lamp, a chimney: w x d metres, sits on y 0. round 0 = square, 1 = round. About 200 triangles */
export function snowPad(w, d, { thick = Math.min(w, d) * .28, lip = thick * .35, droop = thick * .8, round = .5, seg = 20, seed = 1, hex = C.snow, shade = C.snowShade } = {}) {
  const pos = [0, thick, 0], col = [], idx = [], a = new THREE.Color(hex), b = new THREE.Color(shade), e = 2 / (2 + (1 - round) * 5); a.toArray(col, 0);
  const R = [[.55, 0, .96, 0, 0], [.9, 0, .68, 0, 0], [1, .8, .3, .1, .1], [1, 1, 0, .5, .4], [1, .5, 0, 1, .8], [.9, 0, 0, .5, 1]];
  R.forEach(([k, out, up, dn, dark], r) => { for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2, x = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), e), z = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), e), l = noise2(Math.cos(t) * 1.7 + 5, Math.sin(t) * 1.7 + 5, seed), dr = droop * (.2 + 1.5 * Math.pow(noise2(Math.cos(t) * 2.6 + 9, Math.sin(t) * 2.6 + 9, seed + 4), 2));
    pos.push(x * (w / 2 * k + lip * out), thick * up * (.75 + .5 * l) - dr * dn, z * (d / 2 * k + lip * out)); col.push(a.r + (b.r - a.r) * dark, a.g + (b.g - a.g) * dark, a.b + (b.b - a.b) * dark); const o = (i + 1) % seg, q = 1 + r * seg; if (!r) idx.push(0, 1 + o, 1 + i); else idx.push(q - seg + i, q - seg + o, q + i, q - seg + o, q + o, q + i); } });
  return solid(pos, col, idx); }

/* ---- a strip of section (list of [side, up] points, closed) swept along points. frame keeps `up` upwards: straps lie flat, snow lies on top */
function sweep(pts, section, { n = 24, up = null, closed = false, tint = null, size = null } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(vec), closed), len = cv.getLength(), m = section(0, 0).length, pos = [], col = [], idx = [], fr = up ? null : cv.computeFrenetFrames(n, closed);
  for (let i = 0; i <= n; i++) { const t = i / n, o = cv.getPointAt(t), tan = cv.getTangentAt(t); let s, u; if (up) { s = tan.clone().cross(vec(typeof up === 'function' ? up(o, t) : up)); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize(); u = s.clone().cross(tan).normalize(); } else { s = fr.normals[i]; u = fr.binormals[i]; }
    const k = size ? size(t) : 1; section(t, t * len).forEach(([a, b], j) => { pos.push(o.x + (s.x * a + u.x * b) * k, o.y + (s.y * a + u.y * b) * k, o.z + (s.z * a + u.z * b) * k); const c = tint(t, j); col.push(c.r, c.g, c.b); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, b, a + m, b, b + m, a + m); }
  if (!closed) for (const e of [0, n]) { const q = pos.length / 3, o = cv.getPointAt(e / n), c = tint(e / n, 0); pos.push(o.x, o.y, o.z); col.push(c.r, c.g, c.b); for (let j = 0; j < m; j++) { const a = e * m + j, b = e * m + (j + 1) % m; e ? idx.push(q, a, b) : idx.push(q, b, a); } }
  const g = solid(pos, col, idx), P = g.attributes.position, v = V(), w = V(), nn = V(); let vol = 0; for (let i = 0; i < idx.length; i += 3) { v.fromBufferAttribute(P, idx[i]); w.fromBufferAttribute(P, idx[i + 1]); nn.fromBufferAttribute(P, idx[i + 2]); vol += v.dot(w.cross(nn)); }
  if (vol < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } return g; }
const lenOf = pts => { let l = 0; for (let i = 1; i < pts.length; i++) l += vec(pts[i]).distanceTo(vec(pts[i - 1])); return l; };

/* ---- twisted rope: three strands, dark in the grooves */
export function rope(pts, r = .02, hex = 0x9a6a3e, { turns, n, closed = false } = {}) { const L = lenOf(pts); turns ??= L / (r * 9); n ??= Math.min(160, Math.max(8, Math.round(turns * 5))); const a = new THREE.Color(hex), b = a.clone().multiplyScalar(.42), S = 9;
  return sweep(pts, t => Array.from({ length: S }, (_, j) => { const w = j / S * Math.PI * 2 + t * turns * Math.PI * 2 / 3, k = r * (j % 3 ? 1.06 : .72); return [Math.cos(w) * k, Math.sin(w) * k]; }), { n, closed, tint: (t, j) => j % 3 ? a : b }); }
/* ---- a line of snow on a rail, a wire, a runner: w wide, h high */
export function snowLine(pts, w = .06, h = w * .8, { n, seed = 2, hex = C.snow, shade = C.snowShade } = {}) { n ??= Math.min(80, Math.max(6, Math.round(lenOf(pts) / (w * .9)))); const a = new THREE.Color(hex), b = new THREE.Color(shade);
  return sweep(pts, (t, l) => { const k = .6 + .8 * noise2(l / (w * 1.7), 3.1, seed), d = .15 + .9 * Math.pow(noise2(l / (w * 1.2), 8.4, seed), 2); return [[-.5, -.3 * d], [-.58, .12], [-.36, .62 * k], [0, .92 * k], [.36, .62 * k], [.58, .12], [.5, -.3 * d]].map(([x, y]) => [x * w, y * h]); }, { n, up: [0, 1, 0], tint: (t, j) => j === 0 || j === 6 ? b : a, size: t => Math.min(1, .35 + 9 * Math.min(t, 1 - t)) }); }
/* ---- a strap: w wide, t thick, darker edges, stitches along both sides; buckle: 0..1 along the line puts a brass buckle there. up = where its flat face looks: one direction, or a function (point) => direction; for a strap round a post at x, z: up: p => [p.x - x, 0, p.z - z] */
export function belt(pts, { w = .06, t = .012, hex = 0x6a3d26, n, up = [0, 1, 0], stitch = C.cream, buckle = null, closed = false } = {}) { const L = lenOf(pts); n ??= Math.min(80, Math.max(6, Math.round(L / (w * .6)))); const a = new THREE.Color(hex), b = a.clone().multiplyScalar(.5), out = [sweep(pts, () => [[-.5, -.5], [-.5, .3], [-.42, .5], [.42, .5], [.5, .3], [.5, -.5]].map(([x, y]) => [x * w, y * t]), { n, up, closed, tint: (q, j) => j === 2 || j === 3 ? a : b })];
  const cv = new THREE.CatmullRomCurve3(pts.map(vec), closed), M = new THREE.Matrix4(), put = (g, q, side, lift) => { const o = cv.getPointAt(clamp(q)), z = cv.getTangentAt(clamp(q)), x = z.clone().cross(vec(typeof up === 'function' ? up(o, q) : up)).normalize(), y = x.clone().cross(z).normalize(); M.makeBasis(x.clone().negate(), y, z).setPosition(o.addScaledVector(x, side).addScaledVector(y, lift)); return g.applyMatrix4(M); };
  if (stitch !== null) { const k = Math.min(60, Math.floor(L / (w * .55))); for (let i = 0; i < k; i++) for (const s of [-1, 1]) out.push(paint(put(new THREE.PlaneGeometry(w * .05, w * .26).rotateX(-Math.PI / 2), (i + .5) / k, s * w * .36, t * .56), stitch)); }
  if (buckle !== null) { const f = w * .16; for (const [x, z, l, d] of [[0, .62, 1.5, 0], [0, -.62, 1.5, 0], [.68, 0, 0, 1.24], [-.68, 0, 0, 1.24]]) out.push(paint(put(new THREE.BoxGeometry(l ? l * w : f, t * 1.8, d ? d * w : f).translate(x * w, 0, z * w), buckle, 0, t * .9), C.brass)); out.push(paint(put(new THREE.BoxGeometry(f * .7, t, w * 1.3), buckle, 0, t * 1.7), C.brass)); }
  return join(out); }
/* ---- a chain: links of `size` metres, each turned a quarter against the last */
export function chain(pts, size = .06, hex = C.tin, { thick = size * .13 } = {}) { const cv = new THREE.CatmullRomCurve3(pts.map(vec)), n = Math.min(120, Math.max(1, Math.round(cv.getLength() / (size * .68)))), out = [], q = new THREE.Quaternion(), z = V(0, 0, 1);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, g = new THREE.TorusGeometry(size * .32, thick, 5, 9).scale(.82, 1.32, 1).rotateX(Math.PI / 2); g.rotateZ(i % 2 ? Math.PI / 2 : 0); q.setFromUnitVectors(z, cv.getTangentAt(t)); out.push(paint(g.applyQuaternion(q).translate(...cv.getPointAt(t)), hex)); } return join(out); }
/* many small geometries into one, all with position, normal, uv, colour, no index */
function join(list) { return mergeGeometries(list.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) q.deleteAttribute(n); return q; })); }

/* ---- icicles hanging from the line a to b: some long, most short, grouped as real ones are */
export function icicles(a, b, { n, len = .16, r = len * .13, seed = 5, hex = 0x8fb0f0 } = {}) { const A = vec(a), B = vec(b), R = rng(seed), L = A.distanceTo(B), out = [], tip = new THREE.Color(hex), root = new THREE.Color(C.snow); n ??= Math.max(2, Math.round(L / (r * 3.4)));
  for (let i = 0; i < n; i++) { const t = (i + .2 + R() * .6) / n, k = .25 + .75 * Math.pow(noise2(t * L / (len * 1.1), 2.2, seed), 1.4) * (.6 + .6 * R()), h = len * k * 1.25, w = r * (.55 + .6 * k), g = new THREE.ConeGeometry(w, h, 5, 2).toNonIndexed(), p = g.attributes.position, col = [];
    for (let j = 0; j < p.count; j++) { const d = .5 - p.getY(j) / h; p.setY(j, -(p.getY(j) + h / 2)); p.setX(j, p.getX(j) * (d > .4 && d < .6 ? .72 : 1)); const c = root.clone().lerp(tip, clamp(1 - d)); col.push(c.r, c.g, c.b); }
    /* flipped upside down: turn the triangles round again */
    for (let j = 0; j < p.count; j += 3) for (const at of ['position', 'uv']) { const u = g.attributes[at]; for (let m = 0; m < u.itemSize; m++) { const o = j * u.itemSize + m, e = (j + 1) * u.itemSize + m, s = u.array[o]; u.array[o] = u.array[e]; u.array[e] = s; } if (at === 'position') for (let m = 0; m < 3; m++) { const s = col[j * 3 + m]; col[j * 3 + m] = col[(j + 1) * 3 + m]; col[(j + 1) * 3 + m] = s; } }
    g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const o = A.clone().lerp(B, t); g.rotateY(R() * 6).translate(o.x, o.y + h * .06, o.z); out.push(g); } return join(out); }

/* ---- rivets (domes) and bolts (six-sided heads with a slot). pts: one point or many; dir: where the heads look, one for all or a function (point, i) => dir */
function heads(pts, dir, make) { const P = Array.isArray(pts[0]) || pts[0].isVector3 ? pts : [pts], q = new THREE.Quaternion(); return join(P.map((p, i) => { const d = vec(typeof dir === 'function' ? dir(p, i) : dir).normalize(), g = make(i); q.setFromUnitVectors(UP, d); return g.applyQuaternion(q).translate(...vec(p)); })); }
export const rivets = (pts, { r = .014, dir = [0, 0, 1], hex = C.brass } = {}) => heads(pts, dir, () => paint(new THREE.SphereGeometry(r, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .65, 1), hex));
export const bolts = (pts, { r = .022, dir = [0, 0, 1], hex = C.tin } = {}) => heads(pts, dir, i => { const h = paint(new THREE.CylinderGeometry(r * .86, r, r * .7, 6).translate(0, r * .35, 0), hex), s = paint(new THREE.BoxGeometry(r * 1.25, r * .06, r * .22).translate(0, r * .71, 0), C.soot); return join([h, s]).rotateY(i * 1.3); });

/* ---- a string of fat bulbs: 2 draws however many bulbs. pts: any line, sag() for a hanging one
   const s = bulbs(sag([-2, 3, 0], [2, 3, 0], .4)); root.add(s.root); tick: s.tick(dt). s.mode = 'STEADY' | 'TWINKLE' | 'CHASE' | 'OFF'; s.out(i) kills one; s.near(point) finds the closest */
let bulbGeo = null; const bulbMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const BULBS = [0xe8201c, 0xff9a16, 0x1fb84c, 0xffdf9a];
export function bulbs(pts, { size = .075, gap = size * 4, colors = BULBS, wire = 0x1d2a24, r = size * .1, k = 1.25, mode = 'TWINKLE', seed = 4 } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(vec)), len = cv.getLength(), n = Math.max(1, Math.floor(len / gap)), R = rng(seed), b = new Build(), root = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), at = [], col = [], dead = new Uint8Array(n), c = new THREE.Color();
  if (!bulbGeo) { bulbGeo = new THREE.LatheGeometry([[0, -1], [.13, -.93], [.3, -.7], [.42, -.42], [.44, -.22], [.34, -.04], [.2, .02]].map(p => new THREE.Vector2(...p)).reverse(), 9); const p = bulbGeo.attributes.position, a = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i), s = y > -.12 ? .45 : y > -.3 ? .85 : y > -.6 ? 1.35 : y > -.8 ? .95 : .7; a.push(s, s, s); } bulbGeo.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); }
  b.tube(cv.getPoints(Math.max(4, n)).map(p => p.toArray()), r, wire, { seg: Math.max(6, n * 2), sides: 5 });
  const m = new THREE.InstancedMesh(bulbGeo.clone(), bulbMat, n); m.name = 'bulbs'; for (let i = 0; i < n; i++) { const p = cv.getPointAt((i + .5) / n), e = new THREE.Euler((R() - .5) * .5, R() * 6, (R() - .5) * .5); at.push(p); b.cyl(size * .24, size * .19, size * .34, wire, { at: [p.x, p.y - size * .1, p.z], rot: [e.x, e.y, e.z], seg: 6 }); m.setMatrixAt(i, M.compose(p.clone().add(V(0, -size * .2, 0).applyEuler(e)), q.setFromEuler(e), V(size, size, size))); col.push(new THREE.Color(colors[i % colors.length])); m.setColorAt(i, col[i]); }
  root.add(b.mesh({ ink: 0 }), m); let t = 0, done = '';
  const s = { root, n, at, mode, colors: col, out(i) { if (i >= 0 && i < n) { dead[i] = 1; done = ''; } }, mend() { dead.fill(0); done = ''; }, near(p) { let j = 0, d = 1e9; at.forEach((o, i) => { const e = o.distanceToSquared(p); if (e < d) { d = e; j = i; } }); return j; },
    tick(dt) { t += dt; const step = s.mode + Math.floor(t * 8); if (step === done) return; done = step; for (let i = 0; i < n; i++) { const w = dead[i] ? 0 : s.mode === 'OFF' ? 0 : s.mode === 'STEADY' ? 1 : s.mode === 'CHASE' ? ((i + Math.floor(t * 4)) % 3 ? .3 : 1) : hash(i, Math.floor(t * 1.6 + hash(i, 3, seed)), seed) > .14 ? 1 : .35; m.setColorAt(i, c.copy(col[i]).multiplyScalar(w ? w * k : .09)); } m.instanceColor.needsUpdate = true; } };
  s.tick(0); return s; }
