// SUBURBS, the shared half: one painted array texture, ONE material, one builder. Every still thing of a place becomes one draw.
import { THREE, C, rng, clamp, inkHull } from '../../_kit/kit.js';
export { inkHull };
export { THREE, C, rng, clamp };
/* layers of _lib/sheet.webp */
export const L = { clap: 0, plank: 1, wood: 2, shingle: 3, brick: 4, cobble: 5, snow: 6, road: 7, iceblock: 8, metal: 9, paper: 10, ribbon: 11, needles: 12, bark: 13, brass: 14, stripe: 15 };
/* cards: [layer, x0, y0, x1, y1] in the 384 px tile, y down */
export const CARD = { tree: [16, 97, 78, 298, 308], lamp: [17, 91, 78, 300, 310], candles: [18, 89, 78, 302, 308], star: [19, 95, 80, 300, 310], watcher: [20, 97, 61, 298, 294], broken: [21, 35, 10, 345, 350], frost: [22, 36, 75, 350, 284], cat: [23, 48, 61, 333, 296],
  doorRed: [24, 92, 24, 302, 354], doorGreen: [25, 94, 16, 298, 354], doorBrown: [26, 84, 24, 300, 352], doorDark: [27, 86, 26, 316, 354], shutters: [29, 53, 13, 334, 353], shutter: [29, 53, 13, 194, 353], tag: [30, 0, 0, 384, 384], sign: [31, 10, 10, 374, 372] };
let sheet = null;
export function loadSheet(low) { if (sheet) return sheet; sheet = (async () => { const im = new Image(); im.src = new URL('./sheet.webp', import.meta.url).href; await im.decode();
  const S = low ? 256 : 384, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 8; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, cv.width, cv.height);
  const d = new Uint8Array(S * S * 4 * 32); for (let i = 0; i < 32; i++) d.set(x.getImageData(i % 4 * S, (i >> 2) * S, S, S).data, i * S * S * 4);
  const t = new THREE.DataArrayTexture(d, S, S, 32); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })(); return sheet; }

/* THE material. aU = u, v, layer, glow. aW = lamp light, gap light, mint light, shade (baked per vertex). glow above 3 = a bulb that breathes (its fraction is the phase), below 0 = lit by the mint dial. U: night 0..1, gap 0..1, mint 0..1 */
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export function material(tx, U, { side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: RAMP, vertexColors: true, side });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTx: { value: tx }, uNight: U.night, uGap: U.gap, uMint: U.mint, uTime: U.time, uSpill: U.spill || U.mint, uSpillC: U.spillC || { value: new THREE.Vector3(.35, 1.7, .85) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aU; attribute vec4 aW; varying vec4 vU2; varying vec4 vW2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU2 = aU; vW2 = aW;');
    /* a lamp whose decay is under .02 is for PEOPLE only (peopleLight in live.js): this place does not take it, it would wash the painted night out */
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color *= step( .02, pointLight.decay );')).replace('#include <common>', '#include <common>\nuniform highp sampler2DArray uTx; uniform float uNight, uGap, uMint, uTime, uSpill; uniform vec3 uSpillC; varying vec4 vU2; varying vec4 vW2;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= texture(uTx, vU2.xyz).rgb; if (vU2.w < -.75) diffuseColor.rgb *= mix(.34, 1., uMint); vec3 raw = diffuseColor.rgb; diffuseColor.rgb *= vW2.w * mix(1., .74, uNight); float wm = clamp(vW2.x + vW2.y * uGap, 0., 1.) * uNight; diffuseColor.rgb *= mix(vec3(1.), vec3(1.12, .74, .4), wm);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float gl = vU2.w; if (gl > 3.) gl = 1.45 * (.62 + .38 * sin(uTime * 2.1 + fract(gl) * 25.)); if (gl < 0.) gl = -gl * uMint;
        totalEmissiveRadiance += diffuseColor.rgb * .16 + raw * gl * mix(.35, 1., uNight);
        totalEmissiveRadiance += diffuseColor.rgb * uNight * (vec3(1.5, .8, .36) * vW2.x + vec3(2.3, 1.35, .5) * vW2.y * uGap + uSpillC * vW2.z * uSpill);`); };
  m.customProgramCacheKey = () => 'suburbs2' + side; m.userData.U = U; return m; }

/* smooth repeatable noise, -1..1 */
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1; };
export function noise(x, y = 0, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), u), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w); }

export const SNOW = 0xdcd4f0;
const V = (x, y, z) => new THREE.Vector3(x, y, z), tc = new THREE.Color();
/* THE BUILDER. push/pop place things inside things; warp(p) bends a whole house. All flat faces unless grid() */
export class Bld {
  constructor(seed = 1) { this.P = []; this.N = []; this.K = []; this.U = []; this.S = []; this.I = []; this.r = rng(seed); this.m = new THREE.Matrix4(); this.st = []; this.warp = null; this.ink = false; this.shade = 1; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.st.push([this.m.clone(), this.warp]); this.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s))); return this; }
  pop() { [this.m, this.warp] = this.st.pop(); return this; }
  /* bend everything added until the matching pop (points in the frame of this push) */
  bend(f) { const inv = this.m.clone(), back = inv.clone().invert(), old = this.warp; this.warp = p => { p.applyMatrix4(back); f(p); p.applyMatrix4(inv); if (old) old(p); }; return this; }
  xf(p) { const q = p.clone().applyMatrix4(this.m); if (this.warp) this.warp(q); return q; }
  world(x, y, z) { return this.xf(V(x, y, z)); }
  tri(a, b, c, ua, ub, uc, lay, hex, glow = 0, na, nb, nc) { const n = na ? null : V(0, 0, 0).crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); tc.set(hex); const i = this.P.length / 3;
    for (const [p, u, k] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) { const q = k || n; this.P.push(p.x, p.y, p.z); this.N.push(q.x, q.y, q.z); this.K.push(tc.r, tc.g, tc.b); this.U.push(u[0], u[1], lay, glow); this.S.push(typeof this.shade === 'function' ? this.shade(p) : this.shade); } if (this.ink) this.I.push(i); }
  /* a sheet with an outside and an inside, w x h, standing in x-y, outside to +z */
  panel(w, h, th, out, ins, hexO = 0xffffff, hexI = 0xffffff, { at = [0, 0, 0], ry = 0, rx = 0, tile = 2.2, nx = 3, ny = 3, off = null } = {}) { this.push(at[0], at[1], at[2], ry, rx); const o = off ?? this.r() * 3; for (const s of [1, -1]) this.grid(nx, ny, (u, v) => V((u - .5) * w, (v - .5) * h, s * th / 2), s > 0 ? out : ins, s > 0 ? hexO : hexI, { flip: s > 0, uv: (u, v) => [o + u * w / tile, o - v * h / tile] });
    for (const s of [1, -1]) { this.poly([V(s * w / 2, -h / 2, th / 2), V(s * w / 2, -h / 2, -th / 2), V(s * w / 2, h / 2, -th / 2), V(s * w / 2, h / 2, th / 2)], [[0, 0], [.05, 0], [.05, 1], [0, 1]], ins, hexI, { from: V(0, 0, 0) }); this.poly([V(-w / 2, s * h / 2, th / 2), V(w / 2, s * h / 2, th / 2), V(w / 2, s * h / 2, -th / 2), V(-w / 2, s * h / 2, -th / 2)], [[0, 0], [1, 0], [1, .05], [0, .05]], ins, hexI, { from: V(0, 0, 0) }); } return this.pop(); }
  /* a flat polygon given in local points, turned to face away from `from` */
  poly(pts, uvs, lay, hex, { from = null, glow = 0 } = {}) { let q = pts.map(p => this.xf(p)), u = uvs; if (from) { const n = V(0, 0, 0).crossVectors(q[1].clone().sub(q[0]), q[2].clone().sub(q[0])), c = q.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / q.length); if (n.dot(c.sub(this.xf(from))) < 0) { q = q.slice().reverse(); u = u.slice().reverse(); } }
    for (let i = 1; i < q.length - 1; i++) this.tri(q[0], q[i], q[i + 1], u[0], u[i], u[i + 1], lay, hex, glow); return this; }
  /* a chunky box: bevel cuts the edges, jit pushes the corners about. uv in metres / tile, long side along the grain */
  box(w, h, d, hex, { at = [0, 0, 0], rot = [0, 0, 0], lay = L.wood, tile = 1.6, bevel = 0, jit = 0, glow = 0, skip = '', crop = null } = {}) { const r = this.r, half = [w / 2, h / 2, d / 2], o = V(0, 0, 0), ou = r() * 7, ov = r() * 7, cj = {};
    const E = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1)); this.st.push([this.m.clone(), this.warp]); this.m.multiply(E);
    const pt = (s, a) => { const k = s.join(); cj[k] = cj[k] || [(r() - .5) * jit, (r() - .5) * jit, (r() - .5) * jit]; return V(...[0, 1, 2].map(i => s[i] * (half[i] - (i === a ? 0 : bevel)) + cj[k][i])); };
    const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, uv = (p, a) => { const q = [p.x, p.y, p.z], b = (a + 1) % 3, c = (a + 2) % 3, u = b === long || (c !== long && half[b] >= half[c]) ? b : c, v = u === b ? c : b; return [q[u] / tile + ou, q[v] / tile + ov]; };
    const cu = (p, a) => { const q = [p.x, p.y, p.z], b = (a + 1) % 3, c = (a + 2) % 3; return [crop[0] + (q[b] / half[b] * .5 + .5) * (crop[2] - crop[0]), crop[1] + (.5 - q[c] / half[c] * .5) * (crop[3] - crop[1])]; };
    const face = (ps, a) => this.poly(ps, ps.map(p => crop ? cu(p, a) : uv(p, a)), lay, hex, { from: o, glow });
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) { if (skip.includes('xyz'[a] + (s > 0 ? '+' : '-'))) continue; const b = (a + 1) % 3, c = (a + 2) % 3; face([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => { const q = [0, 0, 0]; q[a] = s; q[b] = i; q[c] = j; return pt(q, a); }), a); }
    if (bevel) { for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, c = (e + 2) % 3; for (const i of [1, -1]) for (const j of [1, -1]) { const q = k => { const t = [0, 0, 0]; t[a] = i; t[c] = j; t[e] = k; return t; }; face([pt(q(1), a), pt(q(-1), a), pt(q(-1), c), pt(q(1), c)], a); } }
      for (const i of [1, -1]) for (const j of [1, -1]) for (const k of [1, -1]) face([pt([i, j, k], 0), pt([i, j, k], 1), pt([i, j, k], 2)], 0); }
    [this.m, this.warp] = this.st.pop(); return this; }
  /* a picture from CARD on a w x h plane facing +z */
  card(name, w, h, { at = [0, 0, 0], rot = [0, 0, 0], glow = 0, hex = 0xffffff, shape = null, flip = false } = {}) { const [lay, x0, y0, x1, y1] = CARD[name], S = 384; this.push(at[0], at[1], at[2], rot[1], rot[0], rot[2]);
    const pts = shape || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.poly(pts.map(([u, v]) => V((u - .5) * w, (v - .5) * h, 0)), pts.map(([u, v]) => [(x0 + (flip ? 1 - u : u) * (x1 - x0)) / S, (y1 + v * (y0 - y1)) / S]), lay, hex, { glow }); return this.pop(); }
  /* a smooth surface: f(i / nu, j / nv) -> Vector3 local. uvf(u, v, p) optional */
  grid(nu, nv, f, lay, hex, { tile = 2.5, glow = 0, uv = null, flip = false, closeU = false } = {}) { const q = [], l = [], t = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); l.push(p); q.push(this.xf(p)); t.push(uv ? uv(i / nu, j / nv, p) : [p.x / tile, p.z / tile]); }
    const n = q.map(() => V(0, 0, 0)), W = nu + 1, F = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; for (const T of [[a, a + W, a + 1], [a + 1, a + W, a + W + 1]]) F.push(flip ? [T[0], T[2], T[1]] : T); }
    for (const [a, b, c] of F) { const k = V(0, 0, 0).crossVectors(q[b].clone().sub(q[a]), q[c].clone().sub(q[a])); n[a].add(k); n[b].add(k); n[c].add(k); } if (closeU) for (let j = 0; j <= nv; j++) { const a = n[j * W], b = n[j * W + nu]; a.add(b); b.copy(a); } n.forEach(k => k.normalize());
    for (const [a, b, c] of F) { if (q[a].distanceToSquared(q[b]) < 1e-9 || q[b].distanceToSquared(q[c]) < 1e-9 || q[a].distanceToSquared(q[c]) < 1e-9) continue; this.tri(q[a], q[b], q[c], t[a], t[b], t[c], lay, hex, glow, n[a], n[b], n[c]); } return this; }
  /* round things standing on y: pts [[r, y], ...] from the bottom up */
  lathe(pts, hex, { lay = L.wood, seg = 10, at = [0, 0, 0], rot = [0, 0, 0], tile = 1.2, glow = 0 } = {}) { this.push(at[0], at[1], at[2], rot[1], rot[0], rot[2]); const o = this.r() * 5; for (let k = 0; k < pts.length - 1; k++) { const [a, ya] = pts[k], [b, yb] = pts[k + 1]; this.grid(seg, 1, (u, v) => { const t = -u * Math.PI * 2, R = a + (b - a) * v; return V(Math.cos(t) * R, ya + (yb - ya) * v, Math.sin(t) * R); }, lay, hex, { glow, flip: true, closeU: true, uv: (u, v) => [o + u * Math.max(a, b) * 6.3 / tile, (k + v) * Math.hypot(b - a, yb - ya) / tile] }); } return this.pop(); }
  tube(pts, r, hex, { lay = L.wood, seg = 8, sides = 5, r1 = r, glow = 0, tile = 1 } = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), fr = c.computeFrenetFrames(seg), P = c.getPoints(seg), len = c.getLength(); return this.grid(sides, seg, (u, v) => { const i = Math.round(v * seg), a = u * Math.PI * 2, R = r + (r1 - r) * v; return P[i].clone().addScaledVector(fr.normals[i], Math.cos(a) * R).addScaledVector(fr.binormals[i], Math.sin(a) * R); }, lay, hex, { glow, flip: true, closeU: true, uv: (u, v) => lay === L.bark ? [u * Math.max(.3, r * 4), v * len / tile] : [v * len / tile, u * .4] }); }
  /* A SNOW BLANKET lying on w x d: thick, lumpy, its lip rolls over the edge and droops. map(p) lays it on a roof */
  snow(w, d, h, { at = [0, 0, 0], rot = [0, 0, 0], drip = .1, lump = .25, wob = .1, cell = .45, map = null, seed = 0, hex = SNOW, round = .3 } = {}) { const nu = Math.max(3, Math.min(30, Math.round(w / cell))) + 2, nv = Math.max(3, Math.min(30, Math.round(d / cell))) + 2; this.push(at[0], at[1], at[2], rot[1], rot[0], rot[2]); const X = seed * 13.7, soft = Math.min(round, w * .45, d * .45);
    const ax = (k, n, s) => k === 0 ? [-s / 2, 1] : k === n ? [s / 2, 1] : [-s / 2 + (k - 1) / (n - 2) * s, 0];
    this.grid(nu, nv, (u, v) => { const [x, ex] = ax(Math.round(u * nu), nu, w), [z, ez] = ax(Math.round(v * nv), nv, d), skirt = ex || ez, e = Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)), k = clamp(e / soft), n = noise(x * 1.1 + X, z * 1.1, X), edge = 1 - k;
      const bx = Math.sign(x) * (Math.abs(x) > w / 2 - .02 ? 1 : 0), bz = Math.sign(z) * (Math.abs(z) > d / 2 - .02 ? 1 : 0), o = wob * (noise(x * 1.7 + 3, z * 1.7 + X, 5) + .25);
      const y = skirt ? -drip * (.55 + .75 * Math.max(0, noise(x * 2.3 + X, z * 2.3, 9))) : h * (.42 + .58 * Math.sqrt(1 - edge * edge)) * (1 + lump * n), p = V(x + bx * (skirt ? o - .05 : o + .03), y, z + bz * (skirt ? o - .05 : o + .03)); if (map) map(p); return p; }, L.snow, hex, { tile: 2.6 }); return this.pop(); }
  /* a flat cut-out with thickness: outline [[x, y], ...] in the x-y plane, both faces painted */
  slab(pts, th, lay, hex, { glow = 0, tile = 1.6, at = [0, 0, 0], rot = [0, 0, 0] } = {}) { this.push(at[0], at[1], at[2], rot[1], rot[0], rot[2]); const v2 = pts.map(p => new THREE.Vector2(...p)); if (THREE.ShapeUtils.isClockWise(v2)) v2.reverse(); const T = THREE.ShapeUtils.triangulateShape(v2, []), uv = p => [p.x / tile + .5, -p.y / tile + .1], n = v2.length; for (const s of [1, -1]) for (const t of T) { const q = (s > 0 ? t : t.slice().reverse()).map(i => v2[i]); this.poly(q.map(p => V(p.x, p.y, s * th / 2)), q.map(uv), lay, hex, { glow }); }
    for (let i = 0; i < n; i++) { const a = v2[i], b = v2[(i + 1) % n]; this.poly([V(a.x, a.y, th / 2), V(a.x, a.y, -th / 2), V(b.x, b.y, -th / 2), V(b.x, b.y, th / 2)], [uv(a), uv(a), uv(b), uv(b)], lay, hex, { glow }); } return this.pop(); }
  /* small cap of snow on a post, a plank, a lamp */
  cap(w, d, h, at, rot = [0, 0, 0]) { return this.box(w, h, d, SNOW, { at, rot, lay: L.snow, bevel: Math.min(w, d, h) * .38, jit: .03, tile: 2.6, skip: 'y-' }); }
  /* lamps: [{ p: [x, y, z], r, k, ch: 0 lamp | 1 gap | 2 mint }] -> the baked light */
  geo(lamps = [], at = null) { const n = this.P.length / 3, g = new THREE.BufferGeometry(), W = new Uint8Array(n * 4); let P = this.P, N = this.N; if (at) { P = P.slice(); N = N.slice(); const v = V(0, 0, 0), R = new THREE.Matrix3().setFromMatrix4(at); for (let i = 0; i < n; i++) { v.fromArray(P, i * 3).applyMatrix4(at).toArray(P, i * 3); v.fromArray(N, i * 3).applyMatrix3(R).toArray(N, i * 3); } } for (let i = 0; i < n; i++) { const s = [0, 0, 0], a = i * 3; for (const q of lamps) { const x = q.p[0] - P[a], y = q.p[1] - P[a + 1], z = q.p[2] - P[a + 2], d2 = x * x + y * y + z * z; if (d2 > q.r * q.r) continue; if (q.block && q.block([P[a], P[a + 1], P[a + 2]])) continue; const d = Math.sqrt(d2) || 1e-3, f = 1 - d / q.r, face = (x * N[a] + y * N[a + 1] + z * N[a + 2]) / d; if (q.dir) { const c = -(x * q.dir[0] + y * q.dir[1] + z * q.dir[2]) / d; if (c < q.cone) continue; s[q.ch || 0] += q.k * f * f * clamp(face * .8 + .3) * clamp((c - q.cone) / .22); } else s[q.ch || 0] += q.k * f * f * clamp(face * .75 + .25); }
      W[i * 4] = clamp(s[0]) * 255; W[i * 4 + 1] = clamp(s[1]) * 255; W[i * 4 + 2] = clamp(s[2]) * 255; W[i * 4 + 3] = clamp(this.S[i]) * 255; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.K), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(this.U), 4)); g.setAttribute('aW', new THREE.BufferAttribute(W, 4, true)); g.computeBoundingSphere(); return g; }
  inkGeo() { const p = new Float32Array(this.I.length * 9), n = new Float32Array(this.I.length * 9); this.I.forEach((v, i) => { for (let k = 0; k < 9; k++) { p[i * 9 + k] = this.P[v * 3 + k]; n[i * 9 + k] = this.N[v * 3 + k]; } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; }
  mesh(M, lamps, ink = 0, at = null) { const m = new THREE.Mesh(this.geo(lamps, at), M); m.castShadow = m.receiveShadow = true; if (ink && this.I.length) m.add(inkHull(this.inkGeo(), ink)); return m; } }
