// THE BIG ENEMIES' RIG: many moving parts, ONE draw. Every part is a bone; every vertex hangs on exactly one bone; paint comes from one sheet of 16 swatches (sheet.webp),
// tiled in the shader; lamps are bones too (their matrix carries a colour), so an eye or a bulb can be lit alone without a second material. Ink = a second skinned hull on the same bones.
import { THREE, C, tex, rng, clamp, puffs } from '../../_kit/kit.js';
export { THREE, C, rng, clamp };
/* the 16 painted swatches, by name (order of the sheet) */
export const M = Object.fromEntries(['stars', 'red', 'green', 'brass', 'iron', 'plate', 'tin', 'wood', 'ginger', 'icing', 'candy', 'snow', 'shingle', 'knit', 'coal', 'glass'].map((n, i) => [n, i]));
const V = (x, y, z) => new THREE.Vector3(x, y, z), W = 0xffffff;

/* ---- material */
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
/* how bright the snow swatch is painted: 1 in the showroom; a game whose own light would burn it to flat white turns it down (the wood, tin and wool stay) */
export const SNOWK = { value: 1 };
let MAT = null; const INK = new Map();
export function rigMat() { if (MAT) return MAT;
  const sheet = tex(new URL('./sheet.webp', import.meta.url).href), m = new THREE.MeshToonMaterial({ gradientMap: RAMP, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.tSheet = { value: sheet }; s.uniforms.uSnowK = SNOWK;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTex; attribute float aLamp; varying vec3 vTex; varying vec3 vLamp;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n vTex = aTex; \n#ifdef USE_SKINNING\n vLamp = aLamp < 0. ? vec3(0.) : getBoneMatrix(aLamp)[0].xyz;\n#else\n vLamp = vec3(0.);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tSheet; uniform float uSnowK; varying vec3 vTex; varying vec3 vLamp;')
      .replace('#include <map_fragment>', `vec3 paint; { vec2 g = vTex.xy, f = abs(fract(g * .5) * 2. - 1.); float c = floor(vTex.z + .5); vec3 k = vec3(1.); if (c == 10.) { bool r = fract(vTex.x + vTex.y) < .5; c = r ? 1. : 9.; k = r ? vec3(1.) : vec3(1.12, .98, .78); } if (c == 11.) k *= uSnowK;
        vec2 u = (vec2(mod(c, 4.), 3. - floor(c / 4.)) + (8. + f * 240.) / 256.) * .25;
        paint = k * textureGrad(tSheet, u, dFdx(g) * .234, dFdy(g) * .234).rgb; diffuseColor.rgb *= paint; if (!gl_FrontFacing) diffuseColor.rgb *= .3; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .2 + (paint * .8 + .1) * vLamp;'); };
  m.customProgramCacheKey = () => 'bigrig'; return MAT = m; }
function inkMat(hex) { if (!INK.has(hex)) INK.set(hex, new THREE.MeshBasicMaterial({ color: hex, side: THREE.BackSide })); return INK.get(hex); }

/* ---- one part: shapes are added in the part's own space (its pivot is the origin). Options everywhere:
   m swatch, tint, at, rot, scale, tile (metres per swatch), uv [across, along] repeats for round shapes, lamp (a lamp of the rig), gain (brighter than the swatch), edge (tint of the chipped bevels), warp(v) bends the shape before it is placed */
const tiny = (pos, s = 1) => { const k = Array.isArray(s) ? Math.max(...s) : s; let m = 0; for (let a = 0; a < 3; a++) { let lo = 1e9, hi = -1e9; for (const p of pos) { if (p[a] < lo) lo = p[a]; if (p[a] > hi) hi = p[a]; } m = Math.max(m, hi - lo); } return m * k; };
export class Part {
  constructor(rig, bone) { this.rig = rig; this.bone = bone; this.name = bone.name; }
  sg(n, min) { return this.rig.far ? Math.max(Math.min(n, min), Math.round(n * .5)) : n; }
  put(pos, idx, uv, o = {}, cols = null) { const R = this.rig; if (R.far && (o.near || !o.keep && tiny(pos, o.scale) < R.far)) return this; const { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, m = M.iron, tint = W, lamp = -1, gain = 1, warp = null, flat = false } = o, s = Array.isArray(scale) ? scale : [scale, scale, scale];
    const X = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...s)), g = new THREE.BufferGeometry(), p = new Float32Array(pos.length * 3), v = V(), flip = s[0] * s[1] * s[2] < 0;
    pos.forEach((q, i) => { v.set(q[0], q[1], q[2]); if (warp) warp(v); v.applyMatrix4(X); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(flip ? idx.flatMap((_, i) => i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]]) : idx); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv.flat()), 2));
    if (cols) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 1)); let G = flat ? g.toNonIndexed() : g; G.computeVertexNormals(); const n = G.attributes.position.count, b = R.nv, c = new THREE.Color(tint), P = G.attributes.position.array, N = G.attributes.normal.array, U = G.attributes.uv.array, K = G.attributes.color;
    for (let i = 0; i < n; i++) { const k = gain * (K ? K.getX(i) : 1); R.p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); R.n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); R.c.push(c.r * k, c.g * k, c.b * k); R.t.push(U[i * 2], U[i * 2 + 1], m); R.l.push(lamp); R.b.push(this.bone.idx, 0, 0, 0); R.w.push(1, 0, 0, 0); R.k.push(o.ink === false ? 0 : (o.ink ?? 1)); }
    if (G.index) for (const i of G.index.array) R.i.push(b + i); else for (let i = 0; i < n; i++) R.i.push(b + i); R.nv += n; return this; }
  geo(g, o = {}) { const p = g.attributes.position, u = g.attributes.uv, [a, b] = o.uv ?? [1, 1], pos = [], uv = []; for (let i = 0; i < p.count; i++) { pos.push([p.getX(i), p.getY(i), p.getZ(i)]); uv.push(u ? [u.getX(i) * a + (o.off ?? 0), u.getY(i) * b] : [0, 0]); }
    return this.put(pos, g.index ? [...g.index.array] : pos.map((_, i) => i), uv, o); }
  /* chamfered box; taper [x, z] = size of the top against the bottom; bevels are lighter (worn) */
  box(w, h, d, o = {}) { const b = this.rig.far ? 0 : Math.min(o.bevel ?? Math.min(w, h, d) * .16, Math.min(w, h, d) * .45), T = o.taper ?? [1, 1], tl = o.tile ?? .6, r = this.rig.rnd, ox = r() * 2, oy = r() * 2, e = o.edge ?? 1.45, pos = [], uv = [], idx = [], cols = [], H = [w / 2, h / 2, d / 2];
    const pt = (a, s) => { const q = [0, 1, 2].map(k => s[k] * (H[k] - (k === a ? 0 : b))), f = q[1] / h + .5; return [q[0] * (1 + (T[0] - 1) * f), q[1], q[2] * (1 + (T[1] - 1) * f)]; };
    const face = (P, k) => { const i = pos.length, A = V(...P[1]).sub(V(...P[0])), B = V(...P[2]).sub(V(...P[0])), n = A.cross(B), ax = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], a = ax.indexOf(Math.max(...ax)); for (const q of P) { pos.push(q); cols.push(k); const t = a === 0 ? [q[2], q[1]] : a === 1 ? [q[0], q[2]] : [q[0], q[1]]; uv.push(o.fit ? [t[0] / (a === 0 ? d : w) + .5, t[1] / (a === 1 ? d : h) + .5] : o.turn ? [t[1] / tl + ox, t[0] / tl + oy] : [t[0] / tl + ox, t[1] / tl + oy]); } for (let j = 2; j < P.length; j++) idx.push(i, i + j - 1, i + j); };
    const out = P => { const c = V(), n = V(...P[1]).sub(V(...P[0])).cross(V(...P[2]).sub(V(...P[0]))); P.forEach(q => c.add(V(...q))); return n.dot(c) < 0 ? P.slice().reverse() : P; };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const S = [0, 0, 0]; S[a] = s; S[u] = x; S[v] = y; return pt(a, S); }); face(out(P), a === 1 && s < 0 ? .72 : 1); }
    if (b > 1e-4) { for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, S = [0, 0, 0]; S[u] = s; S[v] = t; const A = S.slice(), B = S.slice(); A[a] = -1; B[a] = 1; face(out([pt(u, A), pt(u, B), pt(v, B), pt(v, A)]), e); }
      if (!o.lean) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) face(out([pt(0, [x, y, z]), pt(1, [x, y, z]), pt(2, [x, y, z])]), e); }
    return this.put(pos, idx, uv, { ...o, flat: false }, cols); }
  cyl(r0, r1, h, o = {}) { return this.geo(new THREE.CylinderGeometry(r1, r0, h, this.sg(o.seg ?? 12, 5), o.rows ?? 1, !!o.open), { uv: [Math.max(1, Math.round(Math.max(r0, r1) * 6.28 / (o.tile ?? .6))), Math.max(.3, h / (o.tile ?? .6))], ...o }); }
  ball(r, o = {}) { return this.geo(new THREE.SphereGeometry(r, this.sg(o.seg ?? 12, 6), this.sg(o.rows ?? 8, 4)), { uv: [2, 1], ...o }); }
  ring(r, t, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, this.sg(o.rows ?? 6, 3), this.sg(o.seg ?? 18, 6), o.arc ?? Math.PI * 2), { uv: [Math.max(1, Math.round(r * 10)), 1], ...o }); }
  /* profile points [r, y] bottom to top; a doubled point makes a hard edge */
  lathe(pts, o = {}) { return this.geo(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), this.sg(o.seg ?? 16, 8), 0, o.arc ?? Math.PI * 2), { uv: [3, 1], ...o }); }
  tube(pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), l = c.getLength(); return this.geo(new THREE.TubeGeometry(c, this.sg(o.seg ?? 12, 3), r, this.sg(o.sides ?? 6, 3)), { uv: [Math.max(1, Math.round(l / (o.tile ?? .5))), 1], ...o }); }
  /* flat outline [x, y] pulled to depth d (centred), with a small bevel */
  plate(pts, d, o = {}) { const b = o.bevel ?? d * .25, g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: Math.max(1e-4, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -d / 2 + b); const t = 1 / (o.tile ?? .6); return this.geo(g, { uv: [t, t], ...o }); }
  /* any surface: f(u, v) -> [x, y, z], tex(u, v) -> [s, t] in swatches */
  patch(nu, nv, f, o = {}) { if (this.rig.far && this.rig.thin) { nu = Math.max(1, Math.round(nu / 2)); nv = Math.max(1, Math.round(nv / 2)); } const pos = [], uv = [], idx = [], T = o.tex ?? ((u, v) => [u, v]); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(f(i / nu, j / nv)); uv.push(T(i / nu, j / nv)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (o.skip && o.skip((i + .5) / nu, (j + .5) / nv)) continue; idx.push(a, b, d, a, d, c); } return this.put(pos, idx, uv, o); }
  /* a cushion of snow lying on a w x d top (y 0 = that top), hanging over the edge in uneven tongues */
  snow(w, d, h = .06, o = {}) { const r = this.rig.rnd, n = o.n ?? 14, over = o.over ?? h * .35, drip = o.drip ?? h * 1.1, A = [], pos = [], uv = [], idx = [], tl = o.tile ?? .7; for (let i = 0; i < n; i++) A.push([.5 + r() * .5, r(), .82 + r() * .2]);
    const rim = (i, k, y) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -.2), g = typeof k === 'number' ? k : 1, x = c * q * (w / 2 * g + (g === 1 ? over : 0)), z = s * q * (d / 2 * g + (g === 1 ? over : 0)); pos.push([x, y, z]); uv.push([x / tl + .3, z / tl + y / tl]); };
    pos.push([0, h, 0]); uv.push([.3, 0]); for (let i = 0; i < n; i++) rim(i, .62 * A[i][2], h * (.85 + A[i][1] * .3)); for (let i = 0; i < n; i++) rim(i, 1, h * .42); for (let i = 0; i < n; i++) rim(i, 1, -drip * A[i][1] * A[i][1]); for (let i = 0; i < n; i++) rim(i, .97, -drip * A[i][1] * A[i][1] * .8);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + j, 1 + i); for (let k = 0; k < 3; k++) { const a = 1 + k * n; idx.push(a + i, a + j, a + n + j, a + i, a + n + j, a + n + i); } } return this.put(pos, idx, uv, { m: M.snow, ...o }); }
  rivets(list, r = .015, o = {}) { for (const [x, y, z, rx = 0, ry = 0] of list) this.geo(new THREE.ConeGeometry(r, r * 1.1, 5, 1, false).rotateX(Math.PI / 2), { m: M.brass, at: [x, y, z], rot: [rx, ry, 0], ink: false, ...o }); return this; }
}

const SHARED = new Map();
export class Rig {
  /* far: things smaller than this many metres are left out (0 = the near version) */
  constructor(seed = 5, far = 0) { this.far = far === true ? .1 : far; this.rnd = rng(seed); this.p = []; this.n = []; this.c = []; this.t = []; this.l = []; this.b = []; this.w = []; this.k = []; this.i = []; this.nv = 0; this.list = []; this.bones = {}; this.parts = {}; this.lamps = {}; this.root = new THREE.Group(); }
  /* a part that can move: name, parent name (null = the root), pivot in the parent's space */
  part(name, parent = null, at = [0, 0, 0], rot = [0, 0, 0]) { const b = new THREE.Bone(); b.name = name; b.idx = this.list.length; b.position.set(...at); b.rotation.set(...rot); b.rest = { p: b.position.clone(), q: b.quaternion.clone(), parent }; this.list.push(b); this.bones[name] = b; (parent ? this.bones[parent] : this.root).add(b); return this.parts[name] = new Part(this, b); }
  /* a lamp: colour in sRGB hex, set(k) = how bright (0 off, 1 lit, 2.5 = blooms) */
  lamp(name, hex) { const b = new THREE.Object3D(), c = new THREE.Color(hex); b.name = 'lamp_' + name; b.idx = this.list.length; b.matrixWorldAutoUpdate = false; b.updateMatrixWorld = () => {}; this.list.push(b); const L = { idx: b.idx, k: 0, color: c, set(k) { L.k = k; const e = b.matrixWorld.elements; e[0] = L.color.r * k; e[1] = L.color.g * k; e[2] = L.color.b * k; } }; L.set(0); this.lamps[name] = L; return L; }
  finish({ ink = .014, quality = 'HIGH', radius = 2, center = [0, 1, 0], share = null } = {}) { const key = share && `${share}|${this.far}|${quality === 'LOW'}`, had = key && SHARED.get(key); if (had) { had.n++; this.key = key; this.boxes = had.boxes; this.tris = had.tris; const sk = this.skeleton = new THREE.Skeleton(this.list, this.list.map(() => new THREE.Matrix4())), mk = (geo, mat, n) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(sk, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V(...center), radius); m.raycast = () => {}; m.name = n; this.root.add(m); return m; }; this.mesh = mk(had.g, rigMat(), 'body'); this.mesh.castShadow = this.mesh.receiveShadow = true; if (had.h) this.ink = mk(had.h, inkMat(C.ink), 'ink'); for (const k of ['p', 'n', 'c', 't', 'l', 'b', 'w', 'k', 'i']) this[k] = null; return this; }
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aTex', F(this.t, 3)); g.setAttribute('aLamp', F(this.l, 1)); const si = new THREE.BufferAttribute(new Uint16Array(this.b), 4), sw = F(this.w, 4); g.setAttribute('skinIndex', si); g.setAttribute('skinWeight', sw); g.setIndex(this.i);
    this.boxes = this.list.map(() => new THREE.Box3()); { const v = V(); for (let i = 0; i < this.nv; i++) this.boxes[this.b[i * 4]].expandByPoint(v.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2])); }
    const sk = this.skeleton = new THREE.Skeleton(this.list, this.list.map(() => new THREE.Matrix4())), mk = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(sk, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V(...center), radius); m.raycast = () => {}; this.root.add(m); return m; };
    this.mesh = mk(g, rigMat()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.name = 'body'; this.tris = this.i.length / 3;
    if (ink && quality !== 'LOW' && !this.far) { const sum = new Map(), key = i => `${this.b[i * 4]},${Math.round(this.p[i * 3] * 1000)},${Math.round(this.p[i * 3 + 1] * 1000)},${Math.round(this.p[i * 3 + 2] * 1000)}`, ks = []; for (let i = 0; i < this.nv; i++) { const k = ks[i] = key(i); let v = sum.get(k); if (!v) sum.set(k, v = [0, 0, 0]); for (let j = 0; j < 3; j++) v[j] += this.n[i * 3 + j]; }
      const a = new Float32Array(this.nv * 3); for (let i = 0; i < this.nv; i++) { const v = sum.get(ks[i]), l = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) a[i * 3 + j] = this.p[i * 3 + j] + v[j] / l * ink * this.k[i]; }
      const id = []; for (let i = 0; i < this.i.length; i += 3) if (this.k[this.i[i]]) id.push(this.i[i], this.i[i + 1], this.i[i + 2]); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(a, 3)); h.setAttribute('skinIndex', si); h.setAttribute('skinWeight', sw); h.setIndex(id); this.ink = mk(h, inkMat(C.ink)); this.ink.name = 'ink'; }
    if (key) { this.key = key; SHARED.set(key, { n: 1, g, h: this.ink ? this.ink.geometry : null, boxes: this.boxes, tris: this.tris }); }
    for (const k of ['p', 'n', 'c', 't', 'l', 'b', 'w', 'k', 'i']) this[k] = null; return this; }
  /* the far version on the same bones: same moves, half the sides, no ink. build() = this enemy's own builder, called with 'FAR' the first time only */
  setFar(on, build) { this.nearGeo ??= this.mesh.geometry; if (on && !this.farRig) this.farRig = build(); this.mesh.geometry = on ? this.farRig.mesh.geometry : this.nearGeo; if (this.ink) this.ink.visible = !on; }
  rest() { for (const b of this.list) if (b.rest) { const P = b.rest.parent ? this.bones[b.rest.parent] : this.root; if (b.parent !== P) P.add(b); b.position.copy(b.rest.p); b.quaternion.copy(b.rest.q); b.scale.setScalar(1); } }
  dispose() { if (this.junk) for (const g of this.junk) g.dispose(); const near = this.nearGeo ?? this.mesh.geometry, s = this.key && SHARED.get(this.key); if (s && --s.n > 0) { /* others still use it */ } else { near.dispose(); if (this.ink) this.ink.geometry.dispose(); if (s) SHARED.delete(this.key); } if (this.farRig) this.farRig.dispose(); this.skeleton.dispose(); } }

/* ---- loose parts: real tumbling pieces. A piece = one bone (its children stay on it) taken out of the rig, with the box of everything on it for its corners */
const G9 = 13, tq = new THREE.Quaternion(), tv = V(), tw = V(), tm = new THREE.Matrix4();
export class Bits { constructor(rig) { this.rig = rig; this.l = []; }
  /* throw a bone off: v velocity, w spin (both in the root's space) */
  loose(b, v = [0, 0, 0], w = [0, 0, 0], bounce = .32) { const R = this.rig.root; R.updateMatrixWorld(true); R.attach(b); const bx = new THREE.Box3(), inv = b.matrixWorld.clone().invert(), t = new THREE.Box3(); b.traverse(o => { if (o.idx === undefined) return; t.copy(this.rig.boxes[o.idx]); if (!t.isEmpty()) bx.union(t.applyMatrix4(tm.multiplyMatrices(inv, o.matrixWorld))); }); if (bx.isEmpty()) bx.set(V(-.05, -.05, -.05), V(.05, .05, .05));
    const c = bx.getCenter(V()), h = bx.getSize(V()).multiplyScalar(.5), K = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) K.push(V(h.x * x * .9, h.y * y, h.z * z * .9)); const B = { b, c, K, I: Math.max(.002, (h.x * h.x + h.y * h.y + h.z * h.z) * .3), p: c.clone().applyQuaternion(b.quaternion).add(b.position), v: V(...v), w: V(...w), bounce, still: 0, max: Math.hypot(h.x, h.y, h.z) }; this.l.push(B); return B; }
  tick(dt) { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (const B of this.l) { if (B.still > .5) continue;
      for (let s = 0; s < n; s++) { B.v.y -= G9 * h; B.p.addScaledVector(B.v, h); const a = B.w.length(); if (a > 1e-5) B.b.quaternion.premultiply(tq.setFromAxisAngle(tv.copy(B.w).divideScalar(a), a * h)).normalize();
        if (B.p.y < B.max) { let low = 0, hits = 0; for (const k of B.K) { tv.copy(k).applyQuaternion(B.b.quaternion); const d = B.p.y + tv.y; if (d >= 0) continue; low = Math.min(low, d); hits++;
            const vx = B.v.x + B.w.y * tv.z - B.w.z * tv.y, vy = B.v.y + B.w.z * tv.x - B.w.x * tv.z, vz = B.v.z + B.w.x * tv.y - B.w.y * tv.x; if (vy >= 0) continue; const lx = tv.x * tv.x + tv.z * tv.z, jn = -(1 + (vy < -1 ? B.bounce : 0)) * vy / (1 + lx / B.I), vt = Math.hypot(vx, vz), jt = vt > 1e-4 ? Math.min(.55 * jn, vt / (1 + (tv.y * tv.y) / B.I)) / vt : 0;
            tw.set(-vx * jt, jn, -vz * jt); B.v.add(tw); B.w.addScaledVector(tw.crossVectors(tv, tw), 1 / B.I); }
          if (hits) { B.p.y -= low; const f = Math.exp(-2.2 * h); B.w.multiplyScalar(f); B.v.x *= f; B.v.z *= f; B.still = B.v.lengthSq() < .02 && B.w.lengthSq() < .12 ? B.still + h : 0; } } }
      B.b.position.copy(B.p).sub(tv.copy(B.c).applyQuaternion(B.b.quaternion)); } }
  clear() { this.l.length = 0; } }

/* ---- a pool of small lumps (puffs, coal, splinters) that live in the same draw: rig.part() each, hidden at size 0 */
const PA = new THREE.Vector3(), PB = new THREE.Vector3();
export class Lumps { constructor(rig, name, n, build, { powder = 0, floor = 0, fx = null } = {}) { this.l = []; this.root = rig.root; this.pw = powder; this.own = !fx; this.pn = 0; if (powder) { this.fx = fx ?? puffs({ max: 40, floor }); if (!fx) { rig.root.add(this.fx.root); (rig.junk ??= []).push(this.fx.root.geometry); } } for (let i = 0; i < n; i++) { const P = rig.part(name + i); build(P, i); this.l.push({ b: P.bone, t: 9, life: 1, v: V(), s: 1, spin: V(), g: 0, drag: 0, grow: 0 }); } this.at = 0; }
  /* p, v in the root's space; g gravity, drag, s size, grow per second, bounce */
  add(p, v, { life = .8, s = 1, g = 9, drag = 1, grow = 0, bounce = .3, spin = 6, fast = .08 } = {}) { const L = this.l[this.at = (this.at + 1) % this.l.length]; if (this.pw && this.pn++ % 3 === 0) { let q = p, u = [v[0], .12, v[2]]; if (!this.own) { /* a cloud shared by a crowd lives in its owner's space */ this.root.updateWorldMatrix(true, false); PA.set(...p).applyMatrix4(this.root.matrixWorld); PB.set(...u).transformDirection(this.root.matrixWorld); const par = this.fx.root.parent; if (par) par.worldToLocal(PA); q = PA.toArray(); u = PB.toArray(); }
      this.fx.smoke(q, 1, { dir: u, hex: this.pn % 2 ? 0xdcdcff : 0xb4b6ff, size: this.pw * (.6 + s * .4), speed: Math.min(1.1, Math.hypot(...v) * .3) }); } L.t = 0; L.life = life; L.s = s; L.g = g; L.drag = drag; L.grow = grow; L.bounce = bounce; L.fast = fast; L.b.position.set(...p); L.v.set(...v); L.spin.set(Math.sin(this.at * 7) * spin, Math.sin(this.at * 3) * spin, Math.cos(this.at * 5) * spin); return L; }
  tick(dt) { if (this.pw && this.own) this.fx.tick(dt); for (const L of this.l) { if (L.t >= L.life) { L.b.scale.setScalar(1e-4); continue; } L.t += dt; L.v.y -= L.g * dt; L.v.multiplyScalar(Math.exp(-L.drag * dt)); L.b.position.addScaledVector(L.v, dt); L.b.rotation.x += L.spin.x * dt; L.b.rotation.y += L.spin.y * dt; L.b.rotation.z += L.spin.z * dt; const q = L.t / L.life, k = Math.min(1, L.t / L.fast + .3) * Math.min(1, (1 - q) * 3) * (L.s + L.grow * L.t); if (L.b.position.y < .5 * k * .1 && L.v.y < 0 && L.g > 0) { L.b.position.y = .05 * k; L.v.y *= -L.bounce; L.v.x *= .6; L.v.z *= .6; } L.b.scale.setScalar(Math.max(1e-4, k)); } }
  clear() { for (const L of this.l) { L.t = 9; L.life = 1; } } }

/* one inked splinter of packed snow: a flat, uneven wedge */
export const shard = (p, i, k = 1, o = {}) => { const a = .1 + (i % 3) * .035, t = i % 4 ? 1 : 1.7; return p.geo(new THREE.TetrahedronGeometry(a * k, 0), { m: M.snow, flat: true, scale: [1.5 * t, .55 * t, .95 * t], rot: [i, i * 2, 0], uv: [.5, .5], gain: 1.1, ink: .7, ...o }); };

/* ---- motion */
export class Spring { constructor(k = 120, d = 12, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; this.to = x; } tick(dt) { const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.to - this.x) * this.k * h; this.v *= Math.exp(-this.d * h); this.x += this.v * h; } return this.x; } set(x) { this.x = this.to = x; this.v = 0; } }
export const approach = (x, to, k, dt) => to + (x - to) * Math.exp(-k * dt);
/* two links in a plane: hip at the origin, foot at (r out, y up) -> [upper pitch, lower pitch] as angles above the horizon; the knee goes up / out */
export function link2(r, y, a, b) { const d = clamp(Math.hypot(r, y), Math.abs(a - b) + .001, a + b - .001), e = Math.atan2(y, r), A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), kx = Math.cos(e + A) * a, ky = Math.sin(e + A) * a; return [e + A, Math.atan2(Math.sin(e) * d - ky, Math.cos(e) * d - kx)]; }
/* planted feet. Each foot: home [x, z] in the root's space. The body moves at vx, vz, turn; a planted foot stays where it is on the GROUND (so it slides back under the body here and stands still in the game) */
export class Gait { constructor(homes, { dur = .2, lift = .25, reach = .3, groups = null, lead = .5 } = {}) { this.f = homes.map((h, i) => ({ h, x: h[0], z: h[1], y: 0, t: 1, x0: h[0], z0: h[1], g: groups ? groups[i] : i % 2, n: 0 })); this.o = { dur, lift, reach, lead }; this.vx = this.vz = this.turn = 0; this.turnG = 0; this.landed = []; }
  tick(dt) { const { dur, lift, reach, lead } = this.o, c = Math.cos(-this.turn * dt), s = Math.sin(-this.turn * dt); this.landed.length = 0; let busy = -1; for (const f of this.f) if (f.t < 1) busy = f.g; const want = [];
    for (const f of this.f) { const mv = o => { const x = o.x - this.vx * dt, z = o.z - this.vz * dt; o.x = x * c + z * s; o.z = z * c - x * s; }; const gx = f.h[0] + (this.vx + this.turn * f.h[1]) * lead * dur * 2.2, gz = f.h[1] + (this.vz - this.turn * f.h[0]) * lead * dur * 2.2;
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / dur); const e = f.t * f.t * (3 - 2 * f.t); f.x = f.x0 + (gx - f.x0) * e; f.z = f.z0 + (gz - f.z0) * e; f.y = Math.sin(Math.PI * Math.pow(f.t, .8)) * lift; if (f.t === 1) { f.y = 0; this.landed.push(f); } }
      else { mv(f); const e = Math.hypot(f.x - gx, f.z - gz) / reach; f.e = e; want.push(f); } }
    if (busy < 0) { let g = -1, m = 1; const move = Math.abs(this.vx) + Math.abs(this.vz) + Math.abs(this.turn) > .01, lim = move ? .75 : .2; const E = {}; for (const f of want) E[f.g] = Math.max(E[f.g] || 0, f.e); m = lim; for (const k in E) if (E[k] > m) { m = E[k]; g = +k; } if (g >= 0) for (const f of want) if (f.g === g) { f.t = 0; f.x0 = f.x; f.z0 = f.z; f.n++; } } }
  home() { for (const f of this.f) { f.x = f.h[0]; f.z = f.h[1]; f.y = 0; f.t = 1; } } }
/* a hanging line of n links: pinned top, gravity, drag. Give the links' bones; each bone's -y runs down its link */
export class Cable { constructor(n, len, { drag = 1.2, g = 12 } = {}) { this.n = n; this.len = len; this.p = Array.from({ length: n + 1 }, (_, i) => V(0, -i * len, 0)); this.q = this.p.map(p => p.clone()); this.drag = drag; this.g = g; }
  tick(dt, top, end = null) { const h = Math.min(dt, .034), k = Math.exp(-this.drag * h); this.p.forEach((p, i) => { if (!i) return; tv.copy(p).sub(this.q[i]).multiplyScalar(k); this.q[i].copy(p); p.add(tv); p.y -= this.g * h * h; }); for (let r = 0; r < 8; r++) { this.p[0].copy(top); if (end) this.p[this.n].copy(end); for (let i = 0; i < this.n; i++) { const a = this.p[i], b = this.p[i + 1]; tv.copy(b).sub(a); const d = tv.length() || 1, e = (d - this.len) / d; if (i && !(end && i + 1 === this.n)) { a.addScaledVector(tv, e * .5); b.addScaledVector(tv, -e * .5); } else if (i) a.addScaledVector(tv, e); else if (!(end && i + 1 === this.n)) b.addScaledVector(tv, -e); } } this.p[0].copy(top); if (end) this.p[this.n].copy(end); }
  pose(bones) { for (let i = 0; i < bones.length; i++) { bones[i].position.copy(this.p[i]); bones[i].quaternion.setFromUnitVectors(tw.set(0, -1, 0), tv.copy(this.p[i + 1]).sub(this.p[i]).normalize()); } } }

/* the contact-sheet tool steps the piece without drawing every step */
export const expose = api => { if (typeof window !== 'undefined') { window.BIGTICK = dt => api.tick(dt); window.BIGFAR = on => api.far && api.far(on); } return api; };
