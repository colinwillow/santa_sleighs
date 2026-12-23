// WIND-UP TOYS, the shared bones (pieces/enemies_toys/*): one painted sheet, one rigid-skinned mesh per toy (body + ink + lights = 3 draws however many parts move),
// planted feet, lagging springs, and parts that really come off. docs/areas/enemies_toys.md explains it.
import { THREE, C, mat, tex, inkHull, mergeGeometries, clamp, span, ease, settle, rng } from '../../_kit/kit.js';
export { THREE, C, clamp, span, ease, settle, rng };
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
/* ---- the sheet: 4 x 4 painted materials */
export const M = { red: 0, brass: 1, iron: 2, cream: 3, green: 4, wood: 5, snow: 6, steel: 7, wrap: 8, candy: 9, harl: 10, burnt: 11, cloth: 12, coal: 13, blue: 14, leather: 15 };
export const sheet = () => tex(new URL('./toys.webp', import.meta.url).href);
const PAD = 10 / 1024, CELL = .25 - 2 * PAD;
const cellUV = (m, u, v) => [(m % 4) * .25 + PAD + clamp(u) * CELL, 1 - ((m >> 2) * .25 + PAD + (1 - clamp(v)) * CELL)];

/* ---- THE BLUEPRINT: bones + shapes -> three geometries. A shape belongs to one bone (or, for coils, to two) */
export class Blueprint {
  constructor({ low = false, seed = 5 } = {}) { this.low = low; this.r = rng(seed); this.bones = []; this.by = {}; this.sets = { body: [], ink: [], glow: [] }; this.cur = 0; this.bone('rig', null, [0, 0, 0]); }
  /* at: in the parent's space. chunk: comes off on its own when the toy breaks; false = stays with its parent */
  bone(name, parent, at, { rot = [0, 0, 0], chunk = true, hidden = false } = {}) { const p = parent === null ? -1 : this.by[parent].i, b = { name, i: this.bones.length, p, at, rot, chunk, hidden };
    b.w = new M4().compose(new V3(...at), new Q4().setFromEuler(new THREE.Euler(...rot)), new V3(1, 1, 1)); if (p >= 0) b.w.premultiply(this.bones[p].w); this.bones.push(b); this.by[name] = b; this.cur = b.i; return this; }
  on(name) { this.cur = this.by[name].i; return this; }
  /* o: at, rot, scale, tint, uv 'box' | 'own', warp(v), small (left out on LOW), ink (false: no line), glow hex */
  put(geo, m, o = {}) {
    if (o.small && this.low) return this;
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); const p = g.attributes.position, n = p.count, v = new V3();
    if (o.warp) { for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); o.warp(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    const N = g.attributes.normal; g.computeBoundingBox(); const bb = g.boundingBox, sz = bb.getSize(new V3()), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), own = g.attributes.uv, tint = new THREE.Color(o.tint ?? 0xffffff), k = o.k ?? 1;
    const ou = this.r(), ov = this.r(), flip = this.r() < .5;
    for (let i = 0; i < n; i += 3) { let nx = 0, ny = 0, nz = 0; for (let j = 0; j < 3; j++) { nx += N.getX(i + j); ny += N.getY(i + j); nz += N.getZ(i + j); } const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), a = ax > ay && ax > az ? 0 : ay > az ? 1 : 2, l = Math.hypot(nx, ny, nz) || 1, edge = o.uv !== 'own' && Math.max(ax, ay, az) / l < .93;
      for (let j = 0; j < 3; j++) { const q = i + j; let u, w; v.fromBufferAttribute(p, q);
        if (o.uv === 'own') { u = own.getX(q) * (o.ru ?? 1) + (o.ou ?? 0); w = own.getY(q) * (o.rv ?? 1) + (o.ov ?? 0); }
        else { const X = a === 0 ? v.z - bb.min.z : v.x - bb.min.x, Y = a === 1 ? v.z - bb.min.z : v.y - bb.min.y, W = a === 0 ? sz.z : sz.x, H = a === 1 ? sz.z : sz.y, S = Math.max(W, H, o.fit ?? .3); u = X / S + (1 - W / S) * ou; w = Y / S + (1 - H / S) * ov; if (flip) u = 1 - u; if (o.turn) [u, w] = [w, u]; }
        const [cu, cv] = cellUV(m, u, w); uv[q * 2] = cu; uv[q * 2 + 1] = cv; col[q * 3] = edge ? 1.32 : 1; } }
    v.set(1, 1, 1); const s = o.scale === undefined ? [1, 1, 1] : Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale];
    g.applyMatrix4(new M4().compose(new V3(...(o.at || [0, 0, 0])), new Q4().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))), new V3(...s))); g.applyMatrix4(this.bones[this.cur].w);
    const N2 = g.attributes.normal; for (let i = 0; i < n; i++) { const up = N2.getY(i), e = col[i * 3], f = e * k * (up > 0 ? 1 + .1 * up : 1 + .34 * up); col[i * 3] = tint.r * f; col[i * 3 + 1] = tint.g * f; col[i * 3 + 2] = tint.b * f; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', g.attributes.position); out.setAttribute('normal', N2); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); if (o.skin) o.skin(si, sw, n); else for (let i = 0; i < n; i++) { si[i * 4] = this.cur; sw[i * 4] = 1; }
    out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    if (o.glow !== undefined) { const c = new THREE.Color(o.glow); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } this.sets.glow.push(out); }
    else { this.sets.body.push(out); if (o.ink !== false && !o.small) this.sets.ink.push(out); } return this; }
  /* a box with fat bevels; taper [x, z] = the top's size against the bottom's */
  box(w, h, d, m, o = {}) { const b = Math.min(o.bevel ?? Math.min(w, h, d) * .16, Math.min(w, h, d) * .45), x = w / 2, y = h / 2, z = d / 2, P = [], T = o.taper || [1, 1];
    const c = (sx, sy, sz, a) => { const q = [sx * (x - (a === 0 ? 0 : b)), sy * (y - (a === 1 ? 0 : b)), sz * (z - (a === 2 ? 0 : b))], t = q[1] / h + .5; q[0] *= 1 + (T[0] - 1) * t; q[2] *= 1 + (T[1] - 1) * t; return q; };
    const tri = (A, B, D) => { const e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0], mx = A[0] + B[0] + D[0], my = A[1] + B[1] + D[1], mz = A[2] + B[2] + D[2]; if (nx * mx + ny * my + nz * mz < 0) P.push(...A, ...D, ...B); else P.push(...A, ...B, ...D); }, quad = (A, B, D, E) => { tri(A, B, D); tri(A, D, E); };
    for (const s of [1, -1]) { quad(c(s, -1, -1, 0), c(s, 1, -1, 0), c(s, 1, 1, 0), c(s, -1, 1, 0)); quad(c(-1, s, -1, 1), c(1, s, -1, 1), c(1, s, 1, 1), c(-1, s, 1, 1)); quad(c(-1, -1, s, 2), c(1, -1, s, 2), c(1, 1, s, 2), c(-1, 1, s, 2)); }
    for (const s of [1, -1]) for (const t of [1, -1]) { quad(c(s, t, -1, 0), c(s, t, 1, 0), c(s, t, 1, 1), c(s, t, -1, 1)); quad(c(s, -1, t, 0), c(s, 1, t, 0), c(s, 1, t, 2), c(s, -1, t, 2)); quad(c(-1, s, t, 1), c(1, s, t, 1), c(1, s, t, 2), c(-1, s, t, 2)); for (const u of [1, -1]) tri(c(s, t, u, 0), c(s, t, u, 1), c(s, t, u, 2)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return this.put(g, m, o); }
  cyl(r0, r1, h, m, o = {}) { return this.put(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? (this.low ? 7 : 10), 1, !!o.open), m, { uv: 'own', ...o }); }
  ball(r, m, o = {}) { return this.put(new THREE.SphereGeometry(r, o.seg ?? (this.low ? 7 : 10), o.rows ?? (this.low ? 5 : 7)), m, { uv: 'own', ...o }); }
  ring(r, t, m, o = {}) { return this.put(new THREE.TorusGeometry(r, t, o.rows ?? 5, o.seg ?? (this.low ? 9 : 14), o.arc ?? Math.PI * 2), m, { uv: 'own', ...o }); }
  lathe(pts, m, o = {}) { return this.put(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg ?? (this.low ? 7 : 10)), m, { uv: 'own', ...o }); }
  tube(pts, r, m, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))); const g = new THREE.TubeGeometry(c, o.seg ?? 8, r, o.sides ?? 5); if (o.thin) { const p = g.attributes.position, S = (o.sides ?? 5) + 1, a = new V3(), q = new V3(); for (let i = 0; i < p.count; i++) { const t = Math.floor(i / S) / (o.seg ?? 8); c.getPointAt(t, a); q.fromBufferAttribute(p, i).sub(a).multiplyScalar(1 + (o.thin - 1) * t).add(a); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); } return this.put(g, m, { uv: 'own', ...o }); }
  rivet(at, r = .018, rot = [Math.PI / 2, 0, 0], m = M.brass) { return this.put(new THREE.ConeGeometry(r, r * .8, 5, 1, true), m, { at, rot, small: true, uv: 'own', k: 1.15 }); }
  star(r, d, m, o = {}) { const n = o.pts ?? 5, s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * (o.inner ?? .45) : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return this.put(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m, o); }
  /* a gear: square teeth, a hole you can see through. Lies in the xy plane */
  gear(r, d, n, m, o = {}) { const s = new THREE.Shape(), t = Math.PI * 2 / n; for (let i = 0; i < n; i++) for (const [a, q] of [[0, .8], [.2, 1], [.5, 1], [.7, .8]]) { const x = Math.cos((i + a) * t) * r * q, y = Math.sin((i + a) * t) * r * q; s[i || a ? 'lineTo' : 'moveTo'](x, y); } const h = new THREE.Path(); h.absarc(0, 0, r * (o.hole ?? .3), 0, Math.PI * 2, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -d / 2); return this.put(g, m, o); }
  /* the big key: a shaft along +z from the origin, two round ears with holes across x */
  key(len, r, t, m = M.brass, o = {}) { const at = o.at || [0, 0, 0]; this.cyl(t * .75, t * .75, len, m, { at: [at[0], at[1], at[2] + len / 2], rot: [Math.PI / 2, 0, 0], seg: 7 }); this.cyl(t * 1.3, t * 1.3, t * 1.5, m, { at: [at[0], at[1], at[2] + len * .22], rot: [Math.PI / 2, 0, 0], seg: 8 });
    for (const s of [1, -1]) { const S = new THREE.Shape(); S.absarc(0, 0, r, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(s * r * .08, 0, r * .45, 0, Math.PI * 2, true); S.holes.push(h); const g = new THREE.ExtrudeGeometry(S, { depth: t * 1.1, bevelEnabled: true, bevelSize: t * .22, bevelThickness: t * .22, bevelSegments: 1, curveSegments: this.low ? 5 : 7 }); g.translate(0, 0, -t * .55); this.put(g, m, { at: [at[0] + s * r * .96, at[1], at[2] + len + r * .35], k: 1.1 }); }
    return this.box(r * .8, t * 2.4, t * 1.7, m, { at: [at[0], at[1], at[2] + len + r * .1] }); }
  /* snow that has fallen on a w x d top: a lumpy cushion with a dripping rim */
  snow(w, d, h, o = {}) { const n = this.low ? 7 : 10, P = [], rim = [], mid = [], r = this.r, sq = o.round ? 1 : .72; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = q => Math.sign(q) * Math.pow(Math.abs(q), sq), j = .92 + r() * .16; rim.push([e(c) * w / 2 * j, -h * (.15 + r() * (o.drip ?? .9)), e(s) * d / 2 * j]); mid.push([e(c) * w * .4, h * (.62 + r() * .25), e(s) * d * .4]); }
    const top = [0, h, 0]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; P.push(...rim[i], ...mid[i], ...rim[j], ...rim[j], ...mid[i], ...mid[j], ...mid[i], ...top, ...mid[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return this.put(g, M.snow, { k: 1.12, ...o }); }
  /* a REAL coil over a chain of bones (each `pitch` above the last in the rest pose): the wire follows the bones, its thickness never changes */
  coil(names, pitch, r, wire, m, o = {}) { const per = o.turns ?? 1, S = (o.seg ?? (this.low ? 7 : 10)) * per, sd = o.sides ?? (this.low ? 4 : 5), n = (names.length - 1) * S, idx = names.map(x => this.by[x].i), P = [], N = [], U = [], ring = []; const r0 = Array.isArray(r) ? r[0] : r, r1 = Array.isArray(r) ? r[1] : r;
    for (let i = 0; i <= n; i++) { const t = i / S, a = t * per * Math.PI * 2, R = r0 + (r1 - r0) * i / n, c = Math.cos(a), s = Math.sin(a), q = []; for (let j = 0; j < sd; j++) { const b = j / sd * Math.PI * 2, x = Math.cos(b), y = Math.sin(b); q.push({ p: [c * (R + x * wire), t * pitch + y * wire, s * (R + x * wire)], n: [c * x, y, s * x], t, u: i / S * 1 % 1, v: j / sd }); } ring.push(q); }
    const T = []; for (let i = 0; i < n; i++) for (let j = 0; j < sd; j++) { const k = (j + 1) % sd, A = ring[i][j], B = ring[i + 1][j], D = ring[i + 1][k], E = ring[i][k]; for (const q of [A, D, B, A, E, D]) { P.push(...q.p); N.push(...q.n); U.push(q.u, q.v); T.push(q.t); } }
    if (o.flip) { for (let i = 0; i < T.length; i += 3) { for (const [A, w] of [[P, 3], [N, 3], [U, 2]]) for (let c = 0; c < w; c++) { const x = A[(i + 1) * w + c]; A[(i + 1) * w + c] = A[(i + 2) * w + c]; A[(i + 2) * w + c] = x; } const x = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = x; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); this.on(names[0]);
    return this.put(g, m, { uv: 'own', ...o, skin: (si, sw, c) => { for (let i = 0; i < c; i++) { const b = Math.min(Math.floor(T[i] + 1e-6), names.length - 1), f = T[i] - b; si[i * 4] = idx[b]; sw[i * 4] = 1 - f; if (b + 1 < names.length) { si[i * 4 + 1] = idx[b + 1]; sw[i * 4 + 1] = f; } } } }); }
  /* a soft tube (cloth horn, tail, hose) over a chain of bones, `len` apart along +y; radii: one per bone and one for the tip */
  hose(names, len, radii, m, o = {}) { const sd = o.sides ?? (this.low ? 5 : 7), per = this.low ? 1 : 2, N = names.length * per, idx = names.map(x => this.by[x].i), P = [], U = [], T = [], ring = []; for (let i = 0; i <= N; i++) { const t = i / per, k = Math.min(Math.floor(t), radii.length - 2), R = radii[k] + (radii[k + 1] - radii[k]) * (t - k), q = []; for (let j = 0; j < sd; j++) { const a = j / sd * Math.PI * 2; q.push([Math.cos(a) * R, t * len, -Math.sin(a) * R, j / sd]); } ring.push({ q, t }); }
    for (let i = 0; i < N; i++) for (let j = 0; j < sd; j++) { const k = (j + 1) % sd, A = ring[i], B = ring[i + 1]; for (const [Q, e, u] of [[A, j, 0], [A, k, 1], [B, k, 1], [A, j, 0], [B, k, 1], [B, j, 0]]) { P.push(Q.q[e][0], Q.q[e][1], Q.q[e][2]); U.push((j + u) / sd, Q.t / names.length); T.push(Q.t); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); this.on(names[0]);
    return this.put(g, m, { uv: 'own', ...o, skin: (si, sw, c) => { for (let i = 0; i < c; i++) { const t = Math.max(0, T[i] - .5), b = Math.min(Math.floor(t), names.length - 1), f = Math.min(1, t - b); si[i * 4] = idx[b]; sw[i * 4] = b + 1 < names.length ? 1 - f : 1; if (b + 1 < names.length) { si[i * 4 + 1] = idx[b + 1]; sw[i * 4 + 1] = f; } } } }); }
  done() { const B = this, one = a => { if (!a.length) return null; const g = mergeGeometries(a); return g; }; B.geo = one(B.sets.body); B.glow = one(B.sets.glow); B.inkG = null;
    if (!B.low && B.sets.ink.length) { const g = one(B.sets.ink), h = inkHull(g, .011).geometry; h.setAttribute('skinIndex', g.attributes.skinIndex); h.setAttribute('skinWeight', g.attributes.skinWeight); B.inkG = h; }
    /* every chunk's box, in its own bone's space: what tumbles when the toy breaks */
    for (const b of B.bones) { b.c = b.i; while (!B.bones[b.c].chunk && B.bones[b.c].p >= 0) b.c = B.bones[b.c].p; b.box = new THREE.Box3(); b.inv = b.w.clone().invert(); }
    const p = B.geo.attributes.position, s = B.geo.attributes.skinIndex, v = new V3(); for (let i = 0; i < p.count; i++) { const c = B.bones[B.bones[s.getX(i)].c]; c.box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(c.inv)); }
    B.sets = null; B.users = 0; return B; }
  dispose() { for (const g of [this.geo, this.inkG, this.glow]) if (g) g.dispose(); } }

/* ---- blueprints are shared by every toy of a kind; the last one out frees them */
const PRINTS = new Map();
export function blueprint(id, low, make) { const k = id + (low ? '-low' : ''); if (!PRINTS.has(k)) { const B = make(new Blueprint({ low })).done(); B.key = k; PRINTS.set(k, B); } return PRINTS.get(k); }

/* ---- A TOY: bones you turn, parts that come off */
const _v = new V3(), _w = new V3(), _r = new V3(), _q = new Q4(), _q2 = new Q4(), _m = new M4(), _n = new V3();
export class Toy {
  constructor(B, { reach = 6 } = {}) { B.users++; this.B = B; this.root = new THREE.Group(); this.root.name = B.key; this.list = B.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; o.position.fromArray(b.at); o.rotation.set(...b.rot); return o; }); this.b = {}; B.bones.forEach((b, i) => { this.b[b.name] = this.list[i]; (b.p < 0 ? this.root : this.list[b.p]).add(this.list[i]); });
    this.sk = new THREE.Skeleton(this.list, B.bones.map(b => b.inv.clone())); this.light = new THREE.MeshBasicMaterial({ vertexColors: true });
    const add = (g, m, sh) => { if (!g) return null; const s = new THREE.SkinnedMesh(g, m); s.bind(this.sk, new M4()); s.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), reach); s.castShadow = s.receiveShadow = sh; s.raycast = () => {}; this.root.add(s); return s; };
    this.body = add(B.geo, mat({ map: sheet() }), true); this.ink = add(B.inkG, inkHull(new THREE.BoxGeometry(1, 1, 1)).material, false); this.lamp = add(B.glow, this.light, false);
    this.off = new Map(); this.ground = () => 0; this.acc = 0; this.glow(1); }
  glow(k) { this.light.color.setScalar(k); }
  /* the parts, for the game: name -> bone */
  get parts() { const o = {}; this.B.bones.forEach((b, i) => { if (b.chunk && b.i) o[b.name] = this.list[i]; }); return o; }
  has(n) { return !this.off.has(n); }
  /* let go of a part (and all that hangs on it): it flies, tumbles, lands on its corners, lies still. vel, spin in root space */
  detach(name, vel = [0, 2, 0], spin = [0, 0, 0]) { if (this.off.has(name)) return null; const s = this.B.by[name], o = this.b[name]; if (s.box.isEmpty()) return null; this.root.updateWorldMatrix(true, false); o.updateWorldMatrix(true, false); this.root.attach(o); o.scale.setScalar(1);
    const h = s.box.getSize(new V3()).multiplyScalar(.5).max(_v.setScalar(.012)), com = s.box.getCenter(new V3()), I = new V3((h.y * h.y + h.z * h.z) / 3, (h.x * h.x + h.z * h.z) / 3, (h.x * h.x + h.y * h.y) / 3).addScalar(4e-4), p = com.clone().applyQuaternion(o.quaternion).add(o.position);
    const b = { name, o, h: h.multiplyScalar(.94), com, inv: new V3(1 / I.x, 1 / I.y, 1 / I.z), p, q: o.quaternion.clone(), v: new V3(...vel), w: new V3(...spin), still: 0, sleep: false, e: .28, mu: .55 }; this.off.set(name, b); return b; }
  /* everything off at once. push: direction of the blow; keep: names that stay */
  shatter(push = [0, 0, -1], k = 2.6, keep = [], rnd = Math.random) { this.root.updateWorldMatrix(true, true); const c = this.list[0].position, L = this.B.bones.filter(b => b.chunk && b.i && !b.box.isEmpty() && !keep.includes(b.name) && !this.off.has(b.name)).reverse(); const inv = new M4().copy(this.root.matrixWorld).invert();
    const at = L.map(b => _v.setFromMatrixPosition(this.b[b.name].matrixWorld).applyMatrix4(inv).clone()); L.forEach((b, i) => { const d = at[i].sub(c); this.detach(b.name, [d.x * k + push[0] * k * (.5 + rnd() * .5) + (rnd() - .5) * 1.2, 1.4 + rnd() * k * .9 + push[1], d.z * k + push[2] * k * (.5 + rnd() * .5) + (rnd() - .5) * 1.2], [(rnd() - .5) * 14, (rnd() - .5) * 14, (rnd() - .5) * 14]); }); }
  mend() { for (const b of this.off.values()) { const s = this.B.by[b.name]; this.list[s.p].add(b.o); } this.off.clear(); this.rest(); }
  rest() { this.B.bones.forEach((b, i) => { const o = this.list[i]; if (this.off.has(b.name)) return; o.position.fromArray(b.at); o.rotation.set(...b.rot); o.scale.setScalar(1); }); }
  tick(dt) { if (this.off.size) { this.acc = Math.min(this.acc + dt, .1); while (this.acc >= 1 / 120) { this.acc -= 1 / 120; for (const b of this.off.values()) if (!b.sleep) this.solve(b, 1 / 120); } for (const b of this.off.values()) if (!b.sleep || b.fresh) { b.o.quaternion.copy(b.q); b.o.position.copy(b.p).sub(_v.copy(b.com).applyQuaternion(b.q)); b.fresh = false; } } }
  solve(b, dt) { b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); const w = b.w, l = w.length(); if (l > 24) w.multiplyScalar(24 / l); if (l > 1e-4) b.q.premultiply(_q.setFromAxisAngle(_v.copy(w).normalize(), Math.min(l, 24) * dt)).normalize(); let deep = 0, touch = 0; _q2.copy(b.q).invert();
    const iw = v => v.applyQuaternion(_q2).multiply(b.inv).applyQuaternion(b.q);
    for (let c = 0; c < 8; c++) { _r.set(c & 1 ? b.h.x : -b.h.x, c & 2 ? b.h.y : -b.h.y, c & 4 ? b.h.z : -b.h.z).applyQuaternion(b.q); const g = this.ground(b.p.x + _r.x, b.p.z + _r.z), pen = g - (b.p.y + _r.y); if (pen <= 0) continue; touch++; deep = Math.max(deep, pen); const u = _w.copy(b.w).cross(_r).add(b.v); if (u.y >= 0) continue;
      const vy = u.y, tx = u.x, tz = u.z, tl = Math.hypot(tx, tz); _v.set(-_r.z, 0, _r.x); const kn = 1 + iw(_n.copy(_v)).cross(_r).y, j = -(1 + (vy < -1 ? b.e : 0)) * vy / kn; b.v.y += j; b.w.add(iw(_n.copy(_v).multiplyScalar(j)));
      if (tl > 1e-4) { const ex = -tx / tl, ez = -tz / tl; _v.set(_r.y * ez, _r.z * ex - _r.x * ez, -_r.y * ex); const kt = 1 + Math.max(0, _n.copy(iw(_n.copy(_v))).cross(_r).dot(_w.set(ex, 0, ez))), jt = Math.min(b.mu * j, tl / kt); b.v.x += ex * jt; b.v.z += ez * jt; b.w.add(iw(_n.copy(_v).multiplyScalar(jt))); } }
    if (touch) { b.p.y += deep * .5; b.w.multiplyScalar(1 - 2.2 * dt); if (b.onland && b.v.y < 5 && !b.landed) { b.landed = true; b.onland(b); } } if (touch && b.v.lengthSq() < .02 && b.w.lengthSq() < .12) { if ((b.still += dt) > .25) { b.sleep = b.fresh = true; } } else b.still = 0; }
  dispose() { this.sk.dispose(); this.light.dispose(); if (--this.B.users <= 0) { this.B.dispose(); PRINTS.delete(this.B.key); } } }

/* ---- weight: a value that follows its target like a mass on a spring. f = how quick (per second), z < 1 overshoots */
export class Lag { constructor(x = 0, f = 3, z = .5) { this.x = x; this.v = 0; this.f = f; this.z = z; }
  to(t, dt, f = this.f, z = this.z) { const w = f * Math.PI * 2, n = Math.max(1, Math.ceil(dt * w / .35)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * w * w - 2 * z * w * this.v) * h; this.x += this.v * h; } return this.x; }
  set(x) { this.x = x; this.v = 0; return this; } }
/* a whole pose of them: const P = new Pose({ lean: 0, ... }); P.to({ lean: .3 }, dt, f, z); P.x.lean */
export class Pose { constructor(o, f = 3, z = .5) { this.l = {}; this.x = {}; this.o = o; for (const k in o) { this.l[k] = new Lag(o[k], f, z); this.x[k] = o[k]; } } to(t, dt, f, z) { for (const k in this.l) this.x[k] = this.l[k].to(t[k] ?? this.o[k], dt, f, z); return this.x; } snap(t) { for (const k in this.l) this.x[k] = this.l[k].set(t[k] ?? this.o[k]).x; } }

/* ---- feet that plant. A foot stays where it stands (root space) until it is told to step, then swings there in an arc */
export class Feet { constructor(toy, legs, { l1, l2, time = .3, lift = .16, stride = .2 }) { Object.assign(this, { toy, l1, l2, time, lift, stride }); this.f = legs.map(l => ({ ...l, p: new V3(), a: new V3(), b: new V3(), yaw: 0, ya: 0, yb: 0, t: 1, pitch: 0 })); this.last = 0; this.onplant = null; }
  home(f, L, lx = 0, lz = 0) { const s = Math.sin(L.yaw), c = Math.cos(L.yaw); return _w.set(L.x + f.x * c + f.z * s + lx, 0, L.z - f.x * s + f.z * c + lz); }
  place(L) { this.ox = L.x; this.oz = L.z; this.vx = this.vz = 0; for (const f of this.f) { f.p.copy(this.home(f, L)); f.p.y = 0; f.yaw = f.yb = L.yaw; f.t = 1; f.pitch = 0; } }
  /* L: { x, z, yaw } where the body is (root space). Its speed is read off its path, so a foot always lands ahead of where the body is going */
  step(L, dt) { if (!(dt > 0)) return; const k = 1 - Math.exp(-14 * dt); this.vx += ((L.x - this.ox) / dt - this.vx) * k; this.vz += ((L.z - this.oz) / dt - this.vz) * k; this.ox = L.x; this.oz = L.z; const { vx, vz } = this, v = this.v = Math.hypot(vx, vz);
    const T = this.time / (1 + v * .22), busy = this.f.filter(f => f.t < 1).length >= (this.pairs || 1); let best = null, bd = v < .06 ? .06 : Math.min(this.stride, .04 + v * .2);
    if (!busy) for (const f of this.f) { if (f.t < 1) continue; const h = this.home(f, L, vx * T * .5, vz * T * .5), d = Math.hypot(h.x - f.p.x, h.z - f.p.z) + Math.abs(Math.atan2(Math.sin(L.yaw - f.yaw), Math.cos(L.yaw - f.yaw))) * .25 + (this.f.indexOf(f) !== this.last ? .04 : 0); if (d > bd) { bd = d; best = f; } }
    if (best) { const go = T + this.stride / Math.max(v, .5) * .5; best.a.copy(best.p); best.b.copy(this.home(best, L, vx * go, vz * go)); best.ya = best.yaw; best.yb = best.ya + Math.atan2(Math.sin(L.yaw - best.ya), Math.cos(L.yaw - best.ya)); best.t = 0; best.T = T; this.last = this.f.indexOf(best); }
    for (const f of this.f) if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.T); const e = ease(clamp(f.t * 1.12)), far = f.a.distanceTo(f.b); f.p.lerpVectors(f.a, f.b, e); f.p.y = Math.sin(Math.PI * Math.pow(f.t, .8)) * this.lift * Math.min(1, .3 + far * 1.6); f.yaw = f.ya + (f.yb - f.ya) * e; f.pitch = Math.sin(f.t * Math.PI * 2) * .5 * Math.min(1, v); if (f.t >= 1) { f.p.y = 0; f.pitch = 0; this.onplant && this.onplant(f, far); } } }
  /* the highest the hips may ride so every standing leg still reaches. off = hip joint height against the body bone */
  reach(L, off = 0) { let y = 9; for (const f of this.f) { const h = this.home(f, L), d = Math.hypot(h.x - f.p.x, h.z - f.p.z), l = (this.l1 + this.l2) * .985; y = Math.min(y, Math.sqrt(Math.max(l * l - d * d, .01)) + f.h + f.p.y - off); } return y; }
  /* bend the legs so each ankle sits over its foot. Call after the body is posed */
  solve() { const T = this.toy; T.root.updateWorldMatrix(true, false); for (const f of this.f) { if (!T.has(f.hip) || !T.has(f.shin) || !T.has(f.foot)) continue; const hip = T.b[f.hip], shin = T.b[f.shin], foot = T.b[f.foot], par = hip.parent; par.updateWorldMatrix(true, false); _m.copy(par.matrixWorld).invert().multiply(T.root.matrixWorld);
      const g = T.ground(f.p.x, f.p.z), d = _v.set(f.p.x, f.p.y + g + f.h, f.p.z).applyMatrix4(_m).sub(hip.position), D = clamp(d.length(), Math.abs(this.l1 - this.l2) + .02, (this.l1 + this.l2) * .999); const y = d.normalize().negate(), fwd = _w.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)).transformDirection(_m), x = _r.crossVectors(y, fwd).normalize(), z = _n.crossVectors(x, y); _q.setFromRotationMatrix(_m2.makeBasis(x, y, z));
      const a = Math.acos(clamp((this.l1 * this.l1 + D * D - this.l2 * this.l2) / (2 * this.l1 * D), -1, 1)), b = Math.PI - Math.acos(clamp((this.l1 * this.l1 + this.l2 * this.l2 - D * D) / (2 * this.l1 * this.l2), -1, 1)); hip.quaternion.copy(_q).multiply(_q2.setFromAxisAngle(X, -a)); shin.quaternion.setFromAxisAngle(X, b);
      shin.updateWorldMatrix(true, false); shin.getWorldQuaternion(_q).invert(); T.root.getWorldQuaternion(_q2); foot.quaternion.copy(_q).multiply(_q2).multiply(_q3.setFromEuler(_e.set(f.pitch, f.yaw, 0, 'YXZ'))); } } }
/* two bones reach for a point (root space). pole: which way the elbow goes (root space). k: how much of it, over the pose already there */
export function reachTo(T, upper, fore, l1, l2, at, pole, k = 1) { if (!T.has(upper) || !T.has(fore)) return; const U = T.b[upper], O = T.b[fore], par = U.parent; T.root.updateWorldMatrix(true, false); par.updateWorldMatrix(true, false); _m.copy(par.matrixWorld).invert().multiply(T.root.matrixWorld); const d = _v.set(...at).applyMatrix4(_m).sub(U.position), D = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .999), y = d.normalize().negate(), fwd = _w.set(...pole).transformDirection(_m), x = _r.crossVectors(y, fwd).normalize(), z = _n.crossVectors(x, y); _q.setFromRotationMatrix(_m2.makeBasis(x, y, z));
  const a = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), b = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - D * D) / (2 * l1 * l2), -1, 1)); U.quaternion.slerp(_q.multiply(_q2.setFromAxisAngle(X, -a)), k); O.quaternion.slerp(_q2.setFromAxisAngle(X, b), k); }
/* lay a coil's bones along a curve, in the frame of its first bone: from the origin (leaving along t0) to p1 (arriving along t1). The others must be children of the first */
const _t0 = new V3(), _t1 = new V3(), _p1 = new V3(), _a = new V3(), _b = new V3();
export function bendCoil(T, names, t0, p1, t1) { _p1.set(...p1); const l = _p1.length(); _t0.set(...t0).normalize().multiplyScalar(l); _t1.set(...t1).normalize().multiplyScalar(l); _a.set(0, 1, 0); _q.identity(); const n = names.length - 1; for (let i = 0; i <= n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; _b.copy(_t0).multiplyScalar(3 * t2 - 4 * t + 1).addScaledVector(_p1, 6 * t - 6 * t2).addScaledVector(_t1, 3 * t2 - 2 * t).normalize(); _q.premultiply(_q2.setFromUnitVectors(_a, _b)); _a.copy(_b); const o = T.b[names[i]]; if (!i) continue; o.quaternion.copy(_q); o.position.set(0, 0, 0).addScaledVector(_t0, h1).addScaledVector(_p1, h2).addScaledVector(_t1, h3); } return _q; }
const _m2 = new M4(), X = new V3(1, 0, 0), _q3 = new Q4(), _e = new THREE.Euler();

/* ---- small stuff in the air: sparks, paint chips, snow. One draw, none when nothing flies */
export class Bits { constructor(root, n = 70) { this.n = n; this.l = []; this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), n); this.m.setColorAt(0, new THREE.Color()); this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; this.m.raycast = () => {}; root.add(this.m); this.r = rng(11); }
  /* at, n, { col, up, out, dir, size, life, g, stretch } */
  burst(at, n, o = {}) { const r = this.r; for (let i = 0; i < n && this.l.length < this.n; i++) { const a = r() * 6.283, q = (o.out ?? 1.5) * (.4 + r() * .8), d = o.dir || [0, 0, 0]; this.l.push({ p: new V3(at[0] + (r() - .5) * (o.wide ?? .1), at[1], at[2] + (r() - .5) * (o.wide ?? .1)), v: new V3(Math.cos(a) * q + d[0], (o.up ?? 2) * (.4 + r() * .8) + d[1], Math.sin(a) * q + d[2]), s: (o.size ?? .03) * (.6 + r() * .8), t: 0, L: (o.life ?? .6) * (.6 + r() * .7), g: o.g ?? 9, st: o.stretch ?? 0, c: new THREE.Color(Array.isArray(o.col) ? o.col[Math.floor(r() * o.col.length)] : o.col ?? 0xffc860).multiplyScalar(o.k ?? 1), a: r() * 6 }); } }
  snow(at, n = 10, k = 1) { this.burst(at, n, { col: [0xdfe6ff, 0xb9c4f0, 0x9aa6dc], up: 1.3 * k, out: 1.1 * k, size: .055 * k, life: .55, g: 4, wide: .25 * k }); }
  sparks(at, n = 10, dir) { this.burst(at, n, { col: [0xffd070, 0xffa040, 0xfff0c0], k: 1.8, up: 2.4, out: 2, dir, size: .02, life: .35, g: 10, stretch: .05 }); }
  chips(at, n = 8, dir) { this.burst(at, n, { col: [0xb3202e, 0xffeed2, 0xc08a3a], up: 2.6, out: 1.4, dir, size: .035, life: .8, g: 9 }); }
  tick(dt) { let i = 0; for (const b of this.l) { b.t += dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .01 && b.v.y < 0) { b.p.y = .01; b.v.y *= -.3; b.v.x *= .5; b.v.z *= .5; } } this.l = this.l.filter(b => b.t < b.L); for (const b of this.l) { const k = b.s * (1 - Math.pow(b.t / b.L, 3)), sp = b.st * b.v.length(); _q.setFromUnitVectors(Y, _v.copy(b.v).normalize()); if (!b.st) _q.setFromAxisAngle(_v.set(Math.sin(b.a), Math.cos(b.a), .3).normalize(), b.t * 9 + b.a); this.m.setMatrixAt(i, _m.compose(b.p, _q, _w.set(k, k + sp * k * 8, k))); this.m.setColorAt(i, b.c); i++; }
    this.m.count = i; this.m.visible = i > 0; if (i) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; } }
  dispose() { this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); } }
const Y = new V3(0, 1, 0);
/* a world point of a bone, in root space */
export function where(toy, bone, at = [0, 0, 0]) { const o = toy.b[bone]; toy.root.updateWorldMatrix(true, false); o.updateWorldMatrix(true, false); const v = new V3(...at).applyMatrix4(o.matrixWorld); toy.root.worldToLocal(v); return [v.x, v.y, v.z]; }
/* the clock in every toy: rises in little jumps instead of gliding. x in ticks */
export const tock = (x, sharp = .25) => { const f = Math.floor(x); return f + settle(clamp((x - f) / sharp)); };
/* which part did a shot meet? nearest box centre along the ray (root space) */
export function partAt(toy, point, dir) { let best = null, bd = 1e9; toy.root.updateWorldMatrix(true, true); const inv = new M4().copy(toy.root.matrixWorld).invert(), p = new V3().copy(point).applyMatrix4(inv), d = new V3().copy(dir).transformDirection(inv); for (const s of toy.B.bones) { if (!s.chunk || s.box.isEmpty() || toy.off.has(s.name) || s.hidden) continue; const c = s.box.getCenter(new V3()).applyMatrix4(toy.b[s.name].matrixWorld).applyMatrix4(inv).sub(p), t = clamp(c.dot(d), 0, 6), k = c.addScaledVector(d, -t).length() - s.box.getSize(_v).length() * .22 + t * .12; if (k < bd) { bd = k; best = s.name; } } return best; }
