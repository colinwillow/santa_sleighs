// THE FOLDING RIG: many hinges, slides and soft straps drawn as ONE skinned mesh (+ one for the ink, one for what glows). Shared by every piece in pieces/sack/.
// Build in the FOLDED pose: bones are placed where the parts sit inside the box, so a part that does not fit is seen at once.
import { THREE, Build, C, tex, mat, mergeGeometries, inkHull, rng, clamp, span } from '../../_kit/kit.js';
const SHEET = new URL('./sheet.webp', import.meta.url).href;
export const TILE = { paper: [0, 0], kraft: [1, 0], gold: [2, 0], green: [3, 0], brass: [0, 1], gun: [1, 1], tin: [2, 1], wood: [3, 1], velvet: [0, 2], plaid: [1, 2], burlap: [2, 2], mint: [3, 2], snow: [0, 3], iron: [1, 3], cream: [2, 3], stars: [3, 3] };
export const W = 0xffffff, TAU = Math.PI * 2, HID = 1e-4;
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const cell = (t, u, v) => { const [c, r] = TILE[t]; return [(c + .035 + .93 * clamp(u)) / 4, 1 - (r + 1 - (.035 + .93 * clamp(v))) / 4]; };

/* paint one part from the sheet: flat projection along each face, s = metres one swatch covers. The part never runs past its swatch */
function paintUV(g, t, { s = .3, uv = 'flat', turn = 0, off = null }, r) {
  const p = g.attributes.position, a = g.attributes.uv;
  if (uv === 'keep') { for (let i = 0; i < p.count; i++) a.setXY(i, ...cell(t, a.getX(i), a.getY(i))); return; }
  g.computeBoundingBox(); const b = g.boundingBox, big = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), k = Math.min(1 / s, 1 / Math.max(big, 1e-3)), room = 1 - big * k, ou = off ? off[0] : r() * room, ov = off ? off[1] : r() * room;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); D.fromBufferAttribute(p, i + 2).sub(A); B.cross(D); const x = Math.abs(B.x), y = Math.abs(B.y), z = Math.abs(B.z);
    for (let j = i; j < i + 3; j++) { let u, v; if (x > y && x > z) { u = p.getZ(j) - b.min.z; v = p.getY(j) - b.min.y; } else if (y > z) { u = p.getX(j) - b.min.x; v = p.getZ(j) - b.min.z; } else { u = p.getX(j) - b.min.x; v = p.getY(j) - b.min.y; }
      if (turn) [u, v] = [v, u]; a.setXY(j, ...cell(t, u * k + ou, v * k + ov)); } } }

/* a builder whose parts sit on one bone. As the kit's Build, plus { t: swatch, s: metres per swatch, k: brightness, uv: 'keep' } */
export class Paint extends Build {
  constructor(rig, bone, o) { super(); this.rig = rig; this.bone = bone; this.opt = o; }
  add(geo, hex = W, o = {}) { super.add(geo, hex, o); const g = this.g[this.g.length - 1], n = g.attributes.normal, c = g.attributes.color, k0 = o.k ?? 1;
    if (this.opt.glow || this.opt.glass) { for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k0, c.getY(i) * k0, c.getZ(i) * k0); return this; }
    paintUV(g, o.t || this.opt.t || 'tin', o, this.rig.r);
    for (let i = 0; i < c.count; i++) { const k = k0 * (n.getY(i) < -.4 ? .62 : 1); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return this; }
  /* DETAIL BY SIZE: nobody counts the corners of a 2 cm knob. The seg / rows a piece asks for are a wish; the size of the part and LOW set the limit */
  most(r, want, low, mid, high, top = 99) { const q = this.rig.q === 'LOW' ? .62 : 1, c = r < .022 ? low : r < .055 ? mid : r < .13 ? high : top; return Math.max(3, Math.min(want, Math.ceil(c * q))); }
  box(w, h, d, hex, o = {}) { return this.rig.q === 'LOW' || Math.min(w, h, d) < (o.bevel === undefined ? .12 : .028) ? this.add(new THREE.BoxGeometry(w, h, d), hex, o) : super.box(w, h, d, hex, o); }
  cyl(r0, r1, h, hex, o = {}) { return super.cyl(r0, r1, h, hex, { ...o, seg: this.most(Math.max(r0, r1), o.seg ?? 14, 5, 8, 12, 16) }); }
  ball(r, hex, o = {}) { return super.ball(r, hex, { ...o, seg: this.most(r, o.seg ?? 14, 6, 8, 12, 14), rows: this.most(r, o.rows ?? 10, 4, 5, 8, 9) }); }
  ring(r, t, hex, o = {}) { return super.ring(r, t, hex, { ...o, seg: this.most(r, o.seg ?? 20, 7, 9, 14, 18), rows: Math.min(o.rows ?? 8, this.rig.q === 'LOW' || t < .0095 ? 3 : 5) }); }
  tube(pts, r, hex, o = {}) { const low = this.rig.q === 'LOW'; return super.tube(pts, r, hex, { ...o, seg: Math.ceil((o.seg ?? 16) * (low ? .5 : 1)), sides: Math.min(o.sides ?? 8, low || r < .008 ? 3 : r < .015 ? 4 : 7) }); }
  /* bolts: small six-sided heads at each point, looking along axis 'x' | 'y' | 'z' */
  bolts(pts, r, axis, o = {}) { const rot = axis === 'x' ? [0, 0, -Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]; for (const at of pts) this.add(new THREE.ConeGeometry(r * 1.05, r * .9, 6, 1, true), W, { t: 'brass', s: .2, k: 1.35, ...o, at, rot: o.flip ? rot.map(a => -a) : rot }); return this; } }

/* a sheet with thickness: P(u, v) on its face, bent and torn as you like. front / back: { t, uv(u, v), k, hex }. w(u, v) -> [[bone, weight], ...] */
function slab({ nu = 1, nv = 1, P, th = .006, front, back = front, flip = false, single = false }, ink = 0) {
  const N = (u, v) => { const e = .004, a = P(Math.max(0, u - e), v), b = P(Math.min(1, u + e), v), c = P(u, Math.max(0, v - e)), d = P(u, Math.min(1, v + e)); V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); V2.set(d[0] - c[0], d[1] - c[1], d[2] - c[2]); V.cross(V2).normalize(); return flip ? V.negate() : V; };
  const thin = th < .007, F = [], K = [], M = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = P(u, v), n = N(u, v); F.push([...p, u, v]); K.push([p[0] - n.x * th, p[1] - n.y * th, p[2] - n.z * th, u, v]);
    if (thin && ink) { /* the outline of a thin sheet: the sheet itself, a little larger, lying inside it */ const m = [p[0] - n.x * th / 2, p[1] - n.y * th / 2, p[2] - n.z * th / 2], e = .01, push = (q, on) => { if (!on) return; V2.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); const l = V2.length() || 1; m[0] += V2.x / l * ink; m[1] += V2.y / l * ink; m[2] += V2.z / l * ink; }; push(P(e, v), i === 0); push(P(1 - e, v), i === nu); push(P(u, e), j === 0); push(P(u, 1 - e), j === nv); M.push([...m, u, v]); } }
  const id = (i, j) => j * (nu + 1) + i, make = (tris, m, dim = 1) => { const n = tris.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), par = [], c = new THREE.Color(m.hex ?? W); tris.forEach((q, i) => { pos.set(q.slice(0, 3), i * 3); uv.set(cell(m.t, ...(m.uv ? m.uv(q[3], q[4]) : [q[3], q[4]])), i * 2); const k = (m.k ?? 1) * dim * (m.shade ? m.shade(q[3], q[4]) : 1); col.set([c.r * k, c.g * k, c.b * k], i * 3); par.push([q[3], q[4]]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.par = par; return g; };
  const quad = (L, a, b, c, d) => flip ? L.push(a, c, b, b, c, d) : L.push(a, b, c, b, d, c), f = [], k = [], rim = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { quad(f, F[id(i, j)], F[id(i + 1, j)], F[id(i, j + 1)], F[id(i + 1, j + 1)]); quad(k, K[id(i + 1, j)], K[id(i, j)], K[id(i + 1, j + 1)], K[id(i, j + 1)]); }
  if (!thin) for (let i = 0; i < nu; i++) { quad(rim, K[id(i, 0)], K[id(i + 1, 0)], F[id(i, 0)], F[id(i + 1, 0)]); quad(rim, F[id(i, nv)], F[id(i + 1, nv)], K[id(i, nv)], K[id(i + 1, nv)]); }
  if (!thin) for (let j = 0; j < nv; j++) { quad(rim, K[id(0, j)], F[id(0, j)], K[id(0, j + 1)], F[id(0, j + 1)]); quad(rim, F[id(nu, j)], K[id(nu, j)], F[id(nu, j + 1)], K[id(nu, j + 1)]); }
  const L = [make(f, front)]; if (!single) L.push(make(k, back)); if (!thin) L.push(make(rim, back, 1.15)); const par = L.flatMap(q => q.par), g = mergeGeometries(L); g.par = par;
  if (M.length) { const q = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = M[id(i, j)], B = M[id(i + 1, j)], C1 = M[id(i, j + 1)], D = M[id(i + 1, j + 1)]; q.push(A, B, C1, B, D, C1); if (!single) q.push(A, C1, B, B, C1, D); } const pos = new Float32Array(q.length * 3), h = new THREE.BufferGeometry(); q.forEach((m, i) => pos.set(m.slice(0, 3), i * 3)); h.setAttribute('position', new THREE.BufferAttribute(pos, 3)); h.par = q.map(m => [m[3], m[4]]); g.hull = h; } return g; }

/* where along a chain of bones: starts = distance of each joint, d = distance of the point. Bends over 'soft' metres either side of a joint */
export const chainW = (bones, starts, d, soft = .03) => { let i = 0; while (i + 1 < bones.length && d > starts[i + 1]) i++; const a = i > 0 ? d - starts[i] : 9, b = i + 1 < bones.length ? starts[i + 1] - d : 9;
  if (a < soft && a <= b) { const w = .5 + .5 * a / soft; return [[bones[i], w], [bones[i - 1], 1 - w]]; } if (b < soft) { const w = .5 + .5 * b / soft; return [[bones[i], w], [bones[i + 1], 1 - w]]; } return [[bones[i], 1]]; };

export class Rig {
  constructor({ quality = 'HIGH', ink = .005, seed = 5, self = .26, demo = null, show = true } = {}) { this.root = new THREE.Group(); this.q = quality; this.ink = quality === 'LOW' ? 0 : ink; this.self = self; this.r = rng(seed); this.bones = []; this.b = {}; this.parts = []; this.pools = []; this.root.name = 'rig';
    /* demo: names of the bones that carry figures and scenery only the showroom needs; make({ demo: false }) leaves them out */ this.demo = demo; this.show = show; }
  bone(name, parent = null, at = [0, 0, 0], rot = [0, 0, 0]) { const o = new THREE.Bone(); o.name = name; o.position.set(...at); o.rotation.set(...rot); o.i = this.bones.length; this.bones.push(o); this.b[name] = o; (parent ? (parent.isObject3D ? parent : this.b[parent]) : this.root).add(o); return o; }
  on(bone, o = {}) { const p = new Paint(this, bone.isObject3D ? bone : this.b[bone], o); if (this.show || !this.demo?.test(p.bone.name)) this.parts.push(p); return p; }
  /* a soft or torn sheet, written in the space of bone `at` */
  sheet(at, d) { const bone = at.isObject3D ? at : this.b[at], g = slab(this.q === 'LOW' ? { ...d, nu: Math.ceil((d.nu || 1) / 2), nv: Math.ceil((d.nv || 1) / 2) } : d, d.ink === false ? 0 : this.ink); this.parts.push({ bone, sheet: g, w: d.w, opt: { ink: d.ink } }); return this; }
  /* a round or odd shape (tube, ring) in the root's space, bent by several bones: w(x, y, z) -> [[bone, weight], ...] */
  skin(geo, o, w, hex = W) { const p = new Paint(this, this.root, o).add(geo, hex, o), g = p.g[0], q = g.attributes.position; g.par = Array.from({ length: q.count }, (_, i) => [q.getX(i), q.getY(i), q.getZ(i)]); this.parts.push({ bone: this.root, sheet: g, w, opt: o }); return this; }
  /* a pool of small loose things: n copies, thrown with .put(position, velocity, { spin, life, grow }) */
  pool(name, n, fn, o = {}) { const L = []; if (this.q === 'LOW') n = Math.ceil(n / 3); if (!o.outline) o = { ...o, ink: false }; for (let i = 0; i < n; i++) { const b = this.bone(name + i); fn(this.on(b, o), i); L.push({ b, on: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s: new THREE.Vector3(), life: 0, k: 1 }); }
    const P = { L, at: 0, g: o.g ?? 9.8, drag: o.drag ?? .2, bounce: o.bounce ?? .35, r: o.r ?? .01, put: (p, v, q = {}) => { const e = L[P.at++ % L.length]; e.on = 1; e.p.set(...p); e.v.set(...v); e.s.set(...(q.spin || [0, 0, 0])); e.b.rotation.set(...(q.rot || [0, 0, 0])); e.life = e.full = q.life ?? 1; e.k = q.k ?? 1; e.grow = q.grow || 0; e.b.scale.setScalar(e.k); }, clear: () => { for (const e of L) { e.on = 0; e.b.scale.setScalar(HID); } } }; this.pools.push(P); return P; }
  bake() {
    this.root.updateMatrixWorld(true); const solid = [], ink = [], lit = [], pane = [], skin = (g, bone, w) => { const n = g.attributes.position.count, I = new Uint16Array(n * 4), S = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const L = w ? w(...g.par[i]) : [[bone, 1]]; for (let j = 0; j < Math.min(4, L.length); j++) { I[i * 4 + j] = L[j][0].i; S[i * 4 + j] = L[j][1]; } } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(S, 4)); return g; };
    for (const p of this.parts) for (const g of p.sheet ? [p.sheet] : p.g) { const par = g.par; g.applyMatrix4(p.bone.matrixWorld); g.par = par; skin(g, p.bone, p.w); (p.opt.glass ? pane : p.opt.glow ? lit : solid).push(g);
      g.computeBoundingBox(); g.big = g.boundingBox.getSize(V).length(); const inked = this.ink && !p.opt.glow && !p.opt.glass && p.opt.ink !== false && g.big > .06; g.inked = inked;
      if (inked && g.hull) { const h = g.hull; h.applyMatrix4(p.bone.matrixWorld); skin(h, p.bone, p.w); h.deleteAttribute('uv'); ink.push(h); } else if (inked) { const h = inkHull(g, p.opt.ink || this.ink).geometry; h.setAttribute('skinIndex', g.attributes.skinIndex.clone()); h.setAttribute('skinWeight', g.attributes.skinWeight.clone()); ink.push(h); } }
    this.stats = {}; this.stats2 = {}; this.fit = {}; for (const p of this.parts) for (const g of p.sheet ? [p.sheet] : p.g) { const n = p.bone.name.replace(/\d+$/, ''); { const f = g.attributes.position.count / 3 + (g.inked ? (g.hull || g).attributes.position.count / 3 : 0); this.stats2[n] = (this.stats2[n] || 0) + f; } this.stats[n] = (this.stats[n] || 0) + g.attributes.position.count / 3; g.computeBoundingBox(); (this.fit[p.bone.name] ||= new THREE.Box3()).union(g.boundingBox); }
    this.skeleton = new THREE.Skeleton(this.bones); const add = (list, m, sh) => { if (!list.length) return null; const s = new THREE.SkinnedMesh(mergeGeometries(list), m); s.castShadow = s.receiveShadow = sh; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 12); s.frustumCulled = false; this.root.add(s); s.bind(this.skeleton, new THREE.Matrix4()); return s; };
    this.solid = add(solid, mat({ map: tex(SHEET), self: this.self }), true); this.inkM = add(ink, new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide }), false); this.glowM = new THREE.MeshBasicMaterial({ vertexColors: true }); this.lit = add(lit, this.glowM, false);
    if (pane.length) { this.paneM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }); this.pane = add(pane, this.paneM, false); this.pane.renderOrder = 2; }
    this.rest = this.bones.map(b => ({ b, parent: b.parent, p: b.position.clone(), q: b.quaternion.clone() })); for (const P of this.pools) P.clear(); return this; }
  /* everything back where it was folded */
  home() { this.loose = null; for (const { b, parent, p, q } of this.rest) { if (b.parent !== parent) parent.add(b); b.position.copy(p); b.quaternion.copy(q); b.scale.setScalar(1); } for (const P of this.pools) P.clear(); }
  /* break: each named bone comes off as it stands and flies. list: { b, v, s, r: height when it lies, flat: its own axis that ends up or down } */
  scatter(list) { this.root.updateMatrixWorld(true); this.loose = list.map(o => { this.root.attach(o.b); return { ...o, v: new THREE.Vector3(...o.v), s: new THREE.Vector3(...o.s), flat: new THREE.Vector3(...(o.flat || [0, 1, 0])), hit: 0 }; }); }
  tick(dt) {
    for (const P of this.pools) for (const e of P.L) if (e.on) { e.life -= dt; if (e.life <= 0) { e.on = 0; e.b.scale.setScalar(HID); continue; } e.v.y -= P.g * dt; e.v.multiplyScalar(Math.exp(-P.drag * dt)); e.p.addScaledVector(e.v, dt);
      if (e.p.y < P.r) { e.p.y = P.r; e.v.y *= -P.bounce; e.v.x *= .6; e.v.z *= .6; e.s.multiplyScalar(.5); if (Math.abs(e.v.y) < .3) { e.v.set(0, 0, 0); e.s.set(0, 0, 0); } }
      e.b.position.copy(e.p); e.b.rotation.x += e.s.x * dt; e.b.rotation.y += e.s.y * dt; e.b.rotation.z += e.s.z * dt; e.b.scale.setScalar(Math.max(HID, e.k * (1 + e.grow * (1 - e.life / e.full)) * clamp(e.life / Math.min(.2, e.full * .5)))); }
    if (this.loose) for (const o of this.loose) { if (o.rest) continue; o.v.y -= 9.8 * dt; o.b.position.addScaledVector(o.v, dt); const l = o.s.length(); if (l > .01) o.b.quaternion.premultiply(Q0.setFromAxisAngle(V.copy(o.s).divideScalar(l), l * dt));
      if (o.hit) { V.copy(o.flat).applyQuaternion(o.b.quaternion); V2.copy(UP).multiplyScalar(V.y < 0 && !o.up ? -1 : 1); const q = new THREE.Quaternion().setFromUnitVectors(V, V2); o.b.quaternion.premultiply(new THREE.Quaternion().slerp(q, 1 - Math.exp(-9 * dt))); }
      if (o.b.position.y < o.r) { o.b.position.y = o.r; o.v.y *= -.32; o.v.x *= .55; o.v.z *= .55; o.s.multiplyScalar(.35); o.hit++; if (o.hit > 9 && Math.abs(o.v.y) < .5) o.rest = o.hit > 40; } } }
  dispose() { if (this.paneM) this.paneM.dispose(); for (const m of [this.solid, this.inkM, this.lit, this.pane]) if (m) m.geometry.dispose(); if (this.inkM) this.inkM.material.dispose(); this.glowM.dispose(); this.skeleton.dispose(); } }

/* ---- how things arrive */
export const clack = x => x < .7 ? 1.05 * (x / .7) ** 2 : 1 + .05 * Math.cos((x - .7) / .3 * Math.PI / 2) ** 2 * (1 - (x - .7) / .3);   // a slide that hits its stop
export const drop = x => x < .62 ? (x / .62) ** 2 : 1 - .09 * Math.sin((x - .62) / .38 * Math.PI) * (1 - (x - .62) / .38);              // a flap that falls and bounces once
export const swing = x => 1 - Math.exp(-5.5 * x) * Math.cos(8 * x) * (1 - x);                                                              // a hinge with a spring in it
export const soft = x => x * x * (3 - 2 * x);

/* named numbers, driven by a list of moves: { key: [from second, to second, value, ease] }. Every move starts where the last one left off, so it can be cut short */
export class Score { constructor(p) { this.p = { ...p }; this.zero = { ...p }; this.t = 0; this.cur = null; this.name = ''; }
  run(name, tracks, events = [], len = 0) { this.name = name; this.cur = tracks; this.from = { ...this.p }; this.t = 0; this.ev = events.map(e => [...e]); this.len = len || Math.max(...Object.values(tracks).map(k => k[1])); }
  set(p) { this.cur = null; this.name = ''; Object.assign(this.p, p); }
  tick(dt) { if (!this.cur) return; this.t += dt; for (const k in this.cur) { const [a, b, to, e = soft] = this.cur[k]; if (this.t > a) this.p[k] = this.from[k] + (to - this.from[k]) * (this.t >= b ? 1 : e(span(this.t, a, b))); }
    const due = this.ev.filter(e => e[0] <= this.t); this.ev = this.ev.filter(e => e[0] > this.t); const done = this.t >= this.len; if (done) { this.cur = null; this.name = ''; } for (const e of due) e[1](); } }
/* a spring for everything that wobbles after */
export class Spring { constructor(k = 160, c = 9) { this.k = k; this.c = c; this.x = 0; this.v = 0; } kick(v) { this.v += v; } tick(dt, to = 0) { const n = Math.ceil(dt / .009); dt /= n; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; } return this.x; } }

/* a patch of snow with a wobbly edge lying on a flat top: b.add(snowPatch(...)) */
export function snowPatch(rx, rz, h, seed = 1, n = 9) { const r = rng(seed), O = [], I = [], pos = []; n = Math.min(n, 9); for (let i = 0; i < n; i++) { const a = -i / n * TAU, k = .72 + r() * .42, x = Math.cos(a) * rx * k, z = Math.sin(a) * rz * k; O.push([x, 0, z]); I.push([x * .72, h, z * .72]); } const t = (...v) => v.forEach(q => pos.push(...q)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; t(O[i], O[j], I[i], O[j], I[j], I[i]); if (i > 0 && i < n - 1) t(I[0], I[i], I[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g; }
/* a lumpy little cloud: one big lump and two small ones, no two the same. For smoke, sugar, snow dust */
export function cloud(r, seed = 1) { const q = rng(seed * 31 + 7), L = [new THREE.IcosahedronGeometry(r, 0)]; for (let i = 0; i < 2; i++) { const a = i / 2 * TAU + q(), k = r * (.55 + q() * .25); L.push(new THREE.IcosahedronGeometry(k, 0).translate(Math.cos(a) * r * .85, (q() - .3) * r * .9, Math.sin(a) * r * .85)); } for (const g of L) { const p = g.attributes.position, n = g.attributes.normal; g.computeBoundingSphere(); const c = g.boundingSphere.center; for (let i = 0; i < p.count; i++) { V.set(p.getX(i) - c.x, p.getY(i) - c.y, p.getZ(i) - c.z).normalize(); n.setXYZ(i, V.x, V.y, V.z); } } return mergeGeometries(L); }
/* a powder cloud cut out of thick card: scalloped edge, flat faces, meant to carry an ink line */
export function powder(r, seed = 0) { const q = rng(seed * 7 + 3), n = 5, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = TAU / n, h = .85 + q() * .3; for (const [f, k] of [[0, .7], [.22, .97], [.5, 1.08], [.78, .97]]) pts.push(new THREE.Vector2(Math.cos(a + b * f) * r * k * (f ? h : 1), Math.sin(a + b * f) * r * k * (f ? h : 1) * .8)); } return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: r * .42, bevelEnabled: false }).translate(0, 0, -r * .21); }
