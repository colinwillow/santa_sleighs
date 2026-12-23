// NAUGHTY WEAPONS, shared: a weapon = named parts with real joints, all in ONE skinned mesh (1 draw) + one ink hull (1 draw), painted from one sheet.
// const R = new Rig(sheet); const p = R.part('door', 'body', [x, y, z]); p.box(...).turn(...); const W = R.finish({ ink }); W.b.door.rotation.y = 1
import { THREE, inkHull, rng, tex } from '../../_kit/kit.js';
const CELL = { iron: 0, rust: 1, red: 2, green: 3, brass: 4, copper: 5, wood: 6, leather: 7, dots: 8, stripe: 9, brick: 10, coal: 11, snow: 12, tinsel: 13, tin: 14, rope: 15 };
const GAIN = { iron: [1.15, 1.2, 1.55], rust: [1.7, 1.6, 1.6], red: [1.25, 1.1, 1.1], green: [1.35, 1.35, 1.35], brass: [1.5, 1.4, 1.2], copper: [1.7, 1.55, 1.5], wood: [2, 1.8, 1.7], leather: [1.7, 1.6, 1.5], dots: [1.15, 1.1, 1.1], stripe: [1.2, 1.2, 1.2],
  brick: [1.6, 1.4, 1.4], coal: [1.3, 1.25, 1.4], snow: [1.15, 1.15, 1.12], tinsel: [1.5, 1.4, 1.2], tin: [1.35, 1.35, 1.4], rope: [1.4, 1.3, 1.2] };
const GRAIN = new Set(['wood', 'rope']), SPAN = .3, V = () => new THREE.Vector3(), fold = x => { x = ((x % 2) + 2) % 2; return x > 1 ? 2 - x : x; };
const cellUV = (surf, u, v) => { const c = CELL[surf] ?? 0; return [((c % 4) + .06 + .88 * u) / 4, 1 - (Math.floor(c / 4) + .06 + .88 * (1 - v)) / 4]; };

class Part {
  constructor(rig, name, parent, at, rot) { Object.assign(this, { rig, name, parent, at, rot, pos: [], nor: [], uv: [], col: [], glow: [], w2: [] }); }
  /* tris: [[a, b, c, edge?, normals?, uvs?]...] in shape space; everything ends up here */
  push(tris, surf, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, tint = 1, glow = 0, edge = 1.75, skin = null, fit = SPAN } = {}) {
    const r = this.rig.r, m = new THREE.Matrix4().compose(V().fromArray(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), Array.isArray(scale) ? V().fromArray(scale) : V().setScalar(scale)), nm = new THREE.Matrix3().getNormalMatrix(m), g = GAIN[surf] || [1, 1, 1], vary = .92 + r() * .16, T = Array.isArray(tint) ? tint : [tint, tint, tint];
    const bb = new THREE.Box3(); for (const t of tris) for (let k = 0; k < 3; k++) bb.expandByPoint(t[k]); const sz = bb.getSize(V()), S = Math.max(fit, sz.x, sz.y, sz.z) * 1.001, off = [r(), r(), r()], n = V(), e1 = V(), e2 = V(), q = V();
    const axis = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z', o3 = { x: off[0] * (1 - sz.x / S) - bb.min.x / S, y: off[1] * (1 - sz.y / S) - bb.min.y / S, z: off[2] * (1 - sz.z / S) - bb.min.z / S };
    for (const t of tris) { n.crossVectors(e1.subVectors(t[1], t[0]), e2.subVectors(t[2], t[0])).normalize(); if (n.lengthSq() < .5) continue;
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); let u = 'x', v = 'y'; if (ax >= ay && ax >= az) { u = 'z'; } else if (ay >= az) { v = 'z'; } if (GRAIN.has(surf) && v === axis) [u, v] = [v, u];
      for (let k = 0; k < 3; k++) { const p = t[k], N = t[4] ? t[4][k] : n; q.copy(p).applyMatrix4(m); this.pos.push(q.x, q.y, q.z); if (skin) this.w2.push(skin(q, p)); else this.w2.push(0); q.copy(N).applyMatrix3(nm).normalize(); this.nor.push(q.x, q.y, q.z);
        const w = t[5] ? cellUV(surf, fold(t[5][k][0]), fold(t[5][k][1] + off[1])) : cellUV(surf, p[u] / S + o3[u], p[v] / S + o3[v]); this.uv.push(w[0], w[1]);
        const f = vary * (t[3] ? edge : 1); this.col.push(g[0] * f * T[0], g[1] * f * T[1], g[2] * f * T[2]); this.glow.push(glow); } }
    return this; }
  add(geo, surf, o = {}) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, nn = g.attributes.normal, t = []; for (let i = 0; i < p.count; i += 3) { const a = [0, 1, 2].map(k => V().fromBufferAttribute(p, i + k)); t.push([...a, 0, o.flat ? null : [0, 1, 2].map(k => V().fromBufferAttribute(nn, i + k))]); } return this.push(t, surf, o); }
  /* a chamfered box with chipped (uneven) bevels; taper = [x, z] size of the top against the bottom; lean = [x, z] shift of the top */
  box(w, h, d, surf, o = {}) { const r = this.rig.r, b = Math.min(o.bevel ?? .008, Math.min(w, h, d) * .42), [tx, tz] = o.taper || [1, 1], [lx, lz] = o.lean || [0, 0], P = [], H = [w / 2, h / 2, d / 2];
    const warp = v => { const k = v.y / h + .5; v.x = v.x * (1 + (tx - 1) * k) + lx * k; v.z = v.z * (1 + (tz - 1) * k) + lz * k; return v; };
    for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1], q = b * (.65 + r() * .7); P.push([0, 1, 2].map(a => warp(new THREE.Vector3(...[0, 1, 2].map(i => s[i] * (H[i] - (i === a ? 0 : q))))))); }
    const T = [], mid = warp(V()), quad = (a, b2, c, d2, e) => { tri(a, b2, c, e); tri(a, c, d2, e); }, n = V(), e1 = V(), e2 = V(), tri = (a, b2, c, e) => { n.crossVectors(e1.subVectors(b2, a), e2.subVectors(c, a)); const out = n.dot(e1.copy(a).add(b2).add(c).divideScalar(3).sub(mid)) > 0; T.push(out ? [a, b2, c, e] : [a, c, b2, e]); };
    for (let a = 0; a < 3; a++) { const A = 1 << (a + 1) % 3, B = 1 << (a + 2) % 3, X = 1 << a; for (const s of [0, X]) quad(P[s][a], P[s | A][a], P[s | A | B][a], P[s | B][a], 0);
      const u = (a + 1) % 3, v = (a + 2) % 3; for (const i of [0, A]) for (const j of [0, B]) { const c = i | j; quad(P[c][u], P[c | X][u], P[c | X][v], P[c][v], 1); } }
    for (let c = 0; c < 8; c++) tri(P[c][0], P[c][1], P[c][2], 1); return this.push(T, surf, o); }
  /* turned on an axis: pts = [[radius, along], ...] going +axis; short steps are bevels and catch the light. axis 'y' (default) | 'z' | 'x' */
  turn(pts, surf, o = {}) { const n = o.seg ?? 10, T = [], ax = o.axis || 'y', arc = o.arc ?? Math.PI * 2, a0 = o.from ?? 0, put = (r, y, a) => { const c = Math.cos(a) * r, s = Math.sin(a) * r; return ax === 'y' ? new THREE.Vector3(s, y, c) : ax === 'z' ? new THREE.Vector3(c, s, y) : new THREE.Vector3(y, c, s); };
    let L = 0; const rmax = Math.max(...pts.map(p => p[0])), turns = Math.max(2, 2 * Math.round(rmax * 6.283 / SPAN / 2)), K = Math.floor(this.rig.r() * n);
    for (let i = 0; i + 1 < pts.length; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], len = Math.hypot(r1 - r0, y1 - y0), e = o.smooth ? 0 : len < (o.chamfer ?? .012) && len > 0 ? 1 : 0, nr = (y1 - y0) / len, ny = -(r1 - r0) / len;
      for (let k = 0; k < n; k++) { const a = a0 + arc * k / n, b = a0 + arc * (k + 1) / n, A = put(r0, y0, a), B = put(r0, y0, b), Cc = put(r1, y1, b), D = put(r1, y1, a), Na = put(nr, ny, a), Nb = put(nr, ny, b), ua = (k + K) / n * turns, ub = (k + K + 1) / n * turns, v0 = L / SPAN, v1 = (L + len) / SPAN;
        if (o.facet) { const nm = put(nr, ny, (a + b) / 2); if (r0 > 1e-6) T.push([A, B, Cc, e, [nm, nm, nm], [[ua, v0], [ub, v0], [ub, v1]]]); if (r1 > 1e-6) T.push([A, Cc, D, e, [nm, nm, nm], [[ua, v0], [ub, v1], [ua, v1]]]); }
        else { if (r0 > 1e-6) T.push([A, B, Cc, e, [Na, Nb, Nb], [[ua, v0], [ub, v0], [ub, v1]]]); if (r1 > 1e-6) T.push([A, Cc, D, e, [Na, Nb, Na], [[ua, v0], [ub, v1], [ua, v1]]]); } } L += len; }
    return this.push(T, surf, o); }
  /* a bent pipe through points, with a radius per point; flat = [w, h] makes a strap */
  pipe(pts, rad, surf, o = {}) { const cv = new THREE.CatmullRomCurve3(pts.map(p => V().fromArray(p)), false, 'catmullrom', o.tension ?? .5), n = o.seg ?? 8, sd = o.sides ?? 7, T = [], rings = [], up = V().fromArray(o.up || [1, 0, 0]), N = V(), B = V(), tl = V(), flat = o.flat; let L = 0, last = null;
    for (let i = 0; i <= n; i++) { const t = i / n, c = cv.getPoint(t); cv.getTangent(t, tl); N.copy(up).addScaledVector(tl, -up.dot(tl)).normalize(); B.crossVectors(tl, N); up.copy(N); if (last) L += c.distanceTo(last); last = c; const f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), R0 = Array.isArray(rad) ? rad[k] + (rad[k + 1] - rad[k]) * (f - k) : rad, ring = [];
      const N2 = flat ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : null; for (let j = 0; j < (flat ? 4 : sd); j++) { let a, b; if (flat) { a = N2[j][0] * flat[0] / 2; b = N2[j][1] * flat[1] / 2; } else { a = Math.cos(j / sd * 6.2832) * R0; b = Math.sin(j / sd * 6.2832) * R0; } const d = V().addScaledVector(N, a).addScaledVector(B, b); ring.push([c.clone().add(d), d.clone().normalize()]); } rings.push([ring, L / SPAN]); }
    const m = flat ? 4 : sd; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, [a, la] = rings[i], [b, lb] = rings[i + 1], u0 = j / m * 2 * (flat ? .3 : 1), u1 = (j + 1) / m * 2 * (flat ? .3 : 1), sm = !flat; T.push([a[j][0], a[k][0], b[k][0], 0, sm && [a[j][1], a[k][1], b[k][1]], [[u0, la], [u1, la], [u1, lb]]], [a[j][0], b[k][0], b[j][0], 0, sm && [a[j][1], b[k][1], b[j][1]], [[u0, la], [u1, lb], [u0, lb]]]); }
    for (const [i, s] of [[0, -1], [n, 1]]) { const R0 = rings[i][0]; for (let j = 1; j + 1 < m; j++) T.push(s > 0 ? [R0[0][0], R0[j][0], R0[j + 1][0], 1] : [R0[0][0], R0[j + 1][0], R0[j][0], 1]); } return this.push(T, surf, o); }
  /* a flat shape (list of [x, y]) with thickness t along z, chamfer free */
  plate(pts, t, surf, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return this.add(g, surf, { flat: true, ...o }); }
  /* a lump: coal, rock, snow. flat-shaded */
  lump(r, surf, o = {}) { const g = new THREE.IcosahedronGeometry(r, o.detail ?? 0), p = g.attributes.position, m = new Map(), R = this.rig.r; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 5000)).join(); if (!m.has(k)) m.set(k, 1 - (o.rough ?? .35) / 2 + R() * (o.rough ?? .35)); const f = m.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } if (!o.flat && o.detail) g.computeVertexNormals(); return this.add(g, surf, { flat: true, fit: r * 3, ...o }); }
  /* snow lying on something: a soft irregular slab w x d, thickness h, that hangs over its edge a little */
  snow(w, d, h, o = {}) { const R = this.rig.r, n = o.seg ?? 9, T = [], c = V().set(0, h, 0), A = [], B = [], D = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, f = .82 + R() * .3, q = Math.pow(Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4, -.25), x = Math.cos(a) * w / 2 * q * f, z = Math.sin(a) * d / 2 * q * f; A.push(new THREE.Vector3(x * .7, h * (.8 + R() * .3), z * .7)); B.push(new THREE.Vector3(x, h * .35, z)); D.push(new THREE.Vector3(x * .97, -h * (.25 + R() * (o.drip ?? 1.1)), z * .97)); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push([c, A[j], A[i], 0], [A[i], A[j], B[j], 0], [A[i], B[j], B[i], 0], [B[i], B[j], D[j], 0], [B[i], D[j], D[i], 0]); } return this.push(T, 'snow', o); }
  rivet(at, dir = [0, 0, 1], r = .009, surf = 'brass', o = {}) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V().fromArray(dir).normalize())); return this.turn([[r, 0], [r * .72, r * .6], [0, r * .75]], surf, { seg: 5, facet: true, chamfer: 0, at, rot: [q.x, q.y, q.z], ...o }); }
}

const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const SHEET = () => tex(new URL('./sheet.webp', import.meta.url).href);
/* the kit's toon look + four glow channels per weapon (vertex attribute aGlow 1..4 picks one): W.glow[0].setRGB(...) */
function skinMat(glow, self) { const m = new THREE.MeshToonMaterial({ map: SHEET(), gradientMap: RAMP, vertexColors: true });
  m.onBeforeCompile = s => { glow.forEach((c, i) => { s.uniforms['uG' + i] = { value: c }; }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; uniform vec3 uG0, uG1, uG2, uG3; varying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aGlow < .5 ? vec3(0.) : aGlow < 1.5 ? uG0 : aGlow < 2.5 ? uG1 : aGlow < 3.5 ? uG2 : uG3;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${self.toFixed(3)} + vG;`); };
  m.customProgramCacheKey = () => 'nwpn' + self; return m; }

export class Rig {
  constructor(seed = 1) { this.r = rng(seed); this.parts = []; this.by = {}; }
  part(name, parent = null, at = [0, 0, 0], rot = [0, 0, 0]) { const p = new Part(this, name, parent, at, rot); this.parts.push(p); this.by[name] = p; return p; }
  /* parts' rest pose = the open, ready weapon. Returns { mesh, b: bones by name, set(name, {x, y, z, rx, ry, rz}) offsets from rest, glow: [4 colours], tris } */
  finish({ ink = .005, self = .2, ao = .55, quality = 'HIGH' } = {}) {
    const bones = [], b = {}, rest = {}; this.parts.forEach((p, i) => { const o = new THREE.Bone(); o.name = p.name; o.position.fromArray(p.at); o.rotation.set(...p.rot, p.order || 'XYZ'); bones.push(o); b[p.name] = o; rest[p.name] = [...p.at, ...p.rot]; if (p.parent) b[p.parent].add(o); p.i = i; });
    const tops = this.parts.filter(p => !p.parent).map(p => b[p.name]), G = { position: [], normal: [], uv: [], color: [], aGlow: [], si: [], sw: [] }, v = V(), nm = new THREE.Matrix3(); for (const t of tops) t.updateMatrixWorld(true);
    for (const p of this.parts) { const m = b[p.name].matrixWorld; nm.getNormalMatrix(m); const par = p.parent ? this.by[p.parent].i : p.i, two = p.skinTo ? this.by[p.skinTo].i : par; for (let i = 0; i < p.w2.length; i++) { v.fromArray(p.pos, i * 3).applyMatrix4(m); G.position.push(v.x, v.y, v.z); v.fromArray(p.nor, i * 3).applyMatrix3(nm).normalize(); G.normal.push(v.x, v.y, v.z); G.si.push(p.i, two, 0, 0); G.sw.push(1 - p.w2[i], p.w2[i], 0, 0); } for (const x of p.uv) G.uv.push(x); for (const x of p.col) G.color.push(x); for (const x of p.glow) G.aGlow.push(x); }
    if (ao) shade(G, ao);
    const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aGlow', 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(G[k], n));
    const si = new THREE.Uint16BufferAttribute(G.si, 4), sw = new THREE.Float32BufferAttribute(G.sw, 4); g.setAttribute('skinIndex', si); g.setAttribute('skinWeight', sw); g.computeBoundingSphere();
    const glow = [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)), mesh = new THREE.SkinnedMesh(g, skinMat(glow, self)), sk = new THREE.Skeleton(bones); for (const t of tops) mesh.add(t); mesh.bind(sk, new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    if (ink && quality !== 'LOW') { const h = inkHull(g, ink); h.geometry.setAttribute('skinIndex', si); h.geometry.setAttribute('skinWeight', sw); const im = new THREE.SkinnedMesh(h.geometry, h.material); im.bind(sk, new THREE.Matrix4()); im.frustumCulled = false; im.raycast = () => {}; im.name = 'ink'; mesh.add(im); }
    const K = ['x', 'y', 'z'], set = (n, o) => { const q = rest[n], t = b[n]; for (let i = 0; i < 3; i++) t.position[K[i]] = q[i] + (o[K[i]] || 0); t.rotation.set(q[3] + (o.rx || 0), q[4] + (o.ry || 0), q[5] + (o.rz || 0), t.rotation.order); };
    return { mesh, b, set, glow, tris: g.attributes.position.count / 3, at(n, p, out = V()) { b[n].updateWorldMatrix(true, false); return out.fromArray(p).applyMatrix4(b[n].matrixWorld); }, dir(n, p, out = V()) { b[n].updateWorldMatrix(true, false); return out.fromArray(p).transformDirection(b[n].matrixWorld); },
      dispose() { g.dispose(); mesh.material.dispose(); mesh.traverse(o => o.name === 'ink' && o.geometry.dispose()); sk.dispose(); } }; }
}
/* baked contact shade: a coarse grid of where stuff is, each vertex looks out along its normal */
function shade(G, k) { const P = G.position, N = G.normal, h = .018, S = new Set(), key = (x, y, z) => (Math.floor(x / h) + 512) * 1048576 + (Math.floor(y / h) + 512) * 1024 + Math.floor(z / h) + 512;
  for (let i = 0; i < P.length; i += 9) { const a = P.slice(i, i + 9), l = Math.max(Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]), Math.hypot(a[6] - a[0], a[7] - a[1], a[8] - a[2]), Math.hypot(a[6] - a[3], a[7] - a[4], a[8] - a[5])), n = Math.min(30, Math.ceil(l / h * 1.2)); for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const s = u / n, t = v / n, w = 1 - s - t; S.add(key(a[0] * w + a[3] * s + a[6] * t, a[1] * w + a[4] * s + a[7] * t, a[2] * w + a[5] * s + a[8] * t)); } }
  const D = []; const r = rng(5); for (let i = 0; i < 12; i++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); D.push([q * Math.cos(a), q * Math.sin(a), z]); }
  for (let i = 0; i < P.length; i += 3) { if (G.aGlow[i / 3]) continue; let hit = 0; for (const d of D) { let x = d[0] + N[i] * 1.1, y = d[1] + N[i + 1] * 1.1, z = d[2] + N[i + 2] * 1.1; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; for (let s = 2; s <= 5; s++) if (S.has(key(P[i] + x * h * s, P[i + 1] + y * h * s, P[i + 2] + z * h * s))) { hit += 1.2 - s * .16; break; } } const f = 1 - k * Math.min(1, hit / 12 * 1.25); G.color[i] *= f; G.color[i + 1] *= f * .98; G.color[i + 2] *= Math.min(1, f * 1.06); } }
