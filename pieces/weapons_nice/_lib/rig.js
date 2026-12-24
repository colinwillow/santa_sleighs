// THE WEAPON RIG (weapons_nice): many moving parts, very few draws. Every part is a bone; all geometry goes into ONE skinned mesh per layer
// (body = painted toon, lit = bulbs and glows, ink = the outline). Vertices are stored in their bone's own frame, so a part is built around its own hinge.
import { THREE, C, mat, clamp, rng } from '../../_kit/kit.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';
export const CELL = { red: 0, green: 1, cream: 2, candy: 3, brass: 4, iron: 5, wood: 6, bronze: 7, leather: 8, rope: 9, snow: 10, holly: 11, flake: 12, trees: 13, rivets: 14, wrap: 15 };
const ALT = { holly: 'red', flake: 'iron', trees: 'green', rivets: 'brass' };
let sheetP = null;
export const sheet = () => sheetP || (sheetP = new THREE.TextureLoader().loadAsync(new URL('./sheet.webp', import.meta.url).href).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
const rand = rng(41), AX = ['x', 'y', 'z'];

/* one painter per bone and layer. o: at, rot, scale, tint (number multiplies, array = rgb), fit ('x'|'y'|'z': that pair of faces shows the whole picture), d = cells per metre */
class Part {
  constructor(rig, bone, layer, fat) { this.fat = fat ? new THREE.Matrix4().makeScale(...(Array.isArray(fat) ? fat : [fat, fat, fat])) : null; this.rig = rig; this.bone = bone; this.layer = layer; }
  add(geo, cell, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), lit = this.layer === 'lit';
    if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox(); const mn = g.boundingBox.min.toArray(), ex = g.boundingBox.max.toArray().map((v, i) => Math.max(v - mn[i], 1e-5)), D = o.d ?? 3.4, off = [rand(), rand(), rand()], src = g.attributes.uv;
    const base = lit ? new THREE.Color(cell).multiplyScalar(o.k ?? 1.5) : null, tint = o.tint === undefined ? [1, 1, 1] : Array.isArray(o.tint) ? o.tint : [o.tint, o.tint, o.tint];
    const s = o.scale === undefined ? [1, 1, 1] : Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale];
    _m.compose(_a.set(...(o.at || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0]))), _b.set(...s)); const M = _m.clone(), Q = _q.clone(), flip = s[0] * s[1] * s[2] < 0;
    for (let i = 0; i < n; i += 3) {
      _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2); _n.crossVectors(_b.clone().sub(_a), _c.clone().sub(_a)).normalize();
      const N = _n.toArray(), A = N.map(Math.abs), k = A[0] > A[1] && A[0] > A[2] ? 0 : A[1] > A[2] ? 1 : 2, edge = o.edges && Math.max(...A) < .97;
      _n.applyQuaternion(Q); const sh = o.flat ? 1 : (edge ? 1.45 : 1) * (_n.y < -.45 ? .7 : _n.y > .6 ? 1.1 : 1);
      let name = cell, fit = false; if (!lit && o.fit) { if (o.fit === AX[k]) fit = true; else name = o.alt || ALT[cell] || cell; }
      const c = CELL[name] || 0, cx = c % 4, cy = 3 - (c >> 2); let [u, v] = k === 0 ? [2, 1] : k === 1 ? [0, 2] : [0, 1]; if (!fit && ex[v] > ex[u] * 1.05) [u, v] = [v, u];
      for (let j = i; j < i + 3; j++) { let U, V;
        if (o.uv === 'geo' && src) { const r = o.rep || 1, w = src.getX(j) * r, f = w % 2; U = f > 1 ? 2 - f : f; V = o.band ? o.band[0] + (o.band[1] - o.band[0]) * src.getY(j) : src.getY(j); }
        else { const P = [p.getX(j), p.getY(j), p.getZ(j)], q = a => { const e = ex[a], S = fit ? 1 / e : Math.min(D, 1 / e); return (P[a] - mn[a]) * S + (1 - e * S) * off[a]; }; U = q(u); V = q(v); }
        uv[j * 2] = (cx + .03 + .94 * clamp(U)) / 4; uv[j * 2 + 1] = (cy + .03 + .94 * clamp(V)) / 4;
        if (lit) { const w = o.flat ? 1 : .78 + .3 * clamp(_n.y * .5 + .5); col[j * 3] = base.r * w; col[j * 3 + 1] = base.g * w; col[j * 3 + 2] = base.b * w; } else for (let z = 0; z < 3; z++) col[j * 3 + z] = tint[z] * sh; } }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', p.clone()); r.setAttribute('normal', g.attributes.normal.clone()); r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.setAttribute('color', new THREE.BufferAttribute(col, 3));
    r.applyMatrix4(M); if (flip) for (const a of Object.values(r.attributes)) for (let i = 0; i < n; i += 3) for (let z = 0; z < a.itemSize; z++) { const t = a.array[(i + 1) * a.itemSize + z]; a.array[(i + 1) * a.itemSize + z] = a.array[(i + 2) * a.itemSize + z]; a.array[(i + 2) * a.itemSize + z] = t; }
    if (this.fat) r.applyMatrix4(this.fat);
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = this.bone; sw[i * 4] = 1; } r.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); r.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.rig.L[this.layer].push({ g: r, ink: o.ink !== false, group: o.group }); return this; }
  box(w, h, d, cell, o = {}) { const b = Math.min(o.bevel ?? Math.min(w, h, d) * .16, Math.min(w, h, d) * .45), hw = w / 2, hh = h / 2, hd = d / 2, v = [], t = (...q) => { for (const k of [0, 1, 2, 0, 2, 3]) if (q[k]) v.push(...q[k]); };
    if (b < .0015) return this.add(new THREE.BoxGeometry(w, h, d), cell, { edges: false, ...o });
    /* a chamfered box: 6 faces, 12 edges, 8 corners = 44 triangles */
    const S = [-1, 1], H = [hw, hh, hd], pt = (a, s, u, su, w2, sw, ca, cu, cw) => { const r = [0, 0, 0]; r[a] = s * (H[a] - (ca ? b : 0)); r[u] = su * (H[u] - (cu ? b : 0)); r[w2] = sw * (H[w2] - (cw ? b : 0)); return r; };
    const quad = (A, B, Cc, D2, nn) => { const e1 = B.map((x, i) => x - A[i]), e2 = Cc.map((x, i) => x - A[i]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] > 0) D2 ? t(A, B, Cc, D2) : v.push(...A, ...B, ...Cc); else D2 ? t(A, D2, Cc, B) : v.push(...A, ...Cc, ...B); };
    for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, w2 = (a + 2) % 3; for (const s of S) { const nn = [0, 0, 0]; nn[a] = s; quad(pt(a, s, u, -1, w2, -1, 0, 1, 1), pt(a, s, u, 1, w2, -1, 0, 1, 1), pt(a, s, u, 1, w2, 1, 0, 1, 1), pt(a, s, u, -1, w2, 1, 0, 1, 1), nn);
      for (const s2 of S) { const m = [0, 0, 0]; m[a] = s; m[u] = s2; quad(pt(a, s, u, s2, w2, -1, 0, 1, 1), pt(a, s, u, s2, w2, 1, 0, 1, 1), pt(a, s, u, s2, w2, 1, 1, 0, 1), pt(a, s, u, s2, w2, -1, 1, 0, 1), m); } } }
    for (const x of S) for (const y of S) for (const z of S) quad(pt(0, x, 1, y, 2, z, 0, 1, 1), pt(0, x, 1, y, 2, z, 1, 0, 1), pt(0, x, 1, y, 2, z, 1, 1, 0), null, [x, y, z]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return this.add(g, cell, { edges: true, ...o }); }
  /* round things: axis along y, or along z with o.z */
  cyl(r0, r1, h, cell, o = {}) { const g = new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 10, 1, !!o.open); if (o.z) g.rotateX(Math.PI / 2); return this.add(g, cell, o); }
  lathe(pts, cell, o = {}) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg ?? 12); if (o.z) g.rotateX(Math.PI / 2); return this.add(g, cell, o); }
  ball(r, cell, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 10, o.rows ?? 7), cell, o); }
  ring(r, t, cell, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.rows ?? 5, o.seg ?? 14, o.arc ?? Math.PI * 2), cell, o); }
  tube(pts, r, cell, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), !!o.closed), o.seg ?? 10, r, o.sides ?? 6, !!o.closed), cell, o); }
  rope(pts, r, o = {}) { return this.tube(pts, r, 'rope', { uv: 'geo', rep: o.rep ?? 3, band: [.41, .585], ...o }); }
  /* a flat shape with thickness: points in x,y, thickness along z, chamfered */
  slab(pts, d, cell, o = {}) { const b = o.bevel ?? Math.min(.006, d * .3), s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2 + b); return this.add(g, cell, { edges: true, ...o }); }
  gear(r, teeth, d, cell, o = {}) { const p = [], th = o.tooth ?? r * .2; for (let i = 0; i < teeth; i++) for (const [f, k] of [[0, 0], [.22, 1], [.5, 1], [.72, 0]]) { const a = (i + f) / teeth * Math.PI * 2, R = r + k * th; p.push([Math.cos(a) * R, Math.sin(a) * R]); } return this.slab(p, d, cell, { bevel: d * .18, ...o }); }
  star(r, d, cell, o = {}) { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? r * (o.in ?? .45) : r; p.push([Math.cos(a) * R, Math.sin(a) * R]); }
    /* a puffed star: ridges to a high middle, front and back */
    const v = []; for (let i = 0; i < 10; i++) { const a = p[i], b = p[(i + 1) % 10]; v.push(0, 0, d / 2, ...a, 0, ...b, 0, 0, 0, -d / 2, ...b, 0, ...a, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return this.add(g, cell, o); }
  /* candy: real twisted stripes, n of them around, `twist` turns over the length, along z from 0 to len (or along pts = a bent cane) */
  candy(r0, r1, len, o = {}) { const n = (o.n ?? 8) & ~1, rows = o.rows ?? 5, tw = (o.twist ?? .5) * Math.PI * 2, cv = o.pts ? new THREE.CatmullRomCurve3(o.pts.map(p => new THREE.Vector3(...p))) : null, fr = cv && cv.computeFrenetFrames(rows, false), V = [[], []], at = (i, j) => { const f = j / rows, a = i / n * Math.PI * 2 + tw * f, r = r0 + (r1 - r0) * f; if (!cv) return [Math.cos(a) * r, Math.sin(a) * r, len * f];
      const c = cv.getPointAt(f), N = fr.normals[j], B = fr.binormals[j]; return [0, 1, 2].map(k => c.getComponent(k) + r * (Math.cos(a) * N.getComponent(k) + Math.sin(a) * B.getComponent(k))); };
    const ctr = j => cv ? cv.getPointAt(j / rows).toArray() : [0, 0, len * j / rows], nrm = [[], []];
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const k = o.wide ? (i >> 1) & 1 : i & 1; for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const q = at(a, b), c = ctr(b); V[k].push(...q); const w = new THREE.Vector3(q[0] - c[0], q[1] - c[1], q[2] - c[2]).normalize(); nrm[k].push(w.x, w.y, w.z); } }
    [0, 1].forEach(k => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V[k], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm[k], 3)); this.add(g, (o.cells || ['candy', 'cream'])[k], { d: 2.2, ...o, pts: 0 }); }); return this; }
  /* a peppermint wheel: axis z, swirled faces */
  mint(r, th, o = {}) { const n = o.n ?? 8, V = [[], []], rad = [0, .5, 1], P = (i, j, z) => { const a = i / n * Math.PI * 2 + rad[j] * .75 * (z > 0 ? 1 : -1); return [Math.cos(a) * r * rad[j], Math.sin(a) * r * rad[j], z * (rad[j] === 1 ? .72 : 1)]; };
    for (let i = 0; i < n; i++) { const v = V[i & 1]; for (const z of o.back ? [-th / 2] : [th / 2, -th / 2]) { const t = (a, b, c) => z > 0 ? v.push(...a, ...b, ...c) : v.push(...a, ...c, ...b); t([0, 0, z], P(i, 1, z), P(i + 1, 1, z)); t(P(i, 1, z), P(i, 2, z), P(i + 1, 2, z)); t(P(i, 1, z), P(i + 1, 2, z), P(i + 1, 1, z)); }
      const q = (k, z) => { const a = k / n * Math.PI * 2 - .75; return [Math.cos(a) * r, Math.sin(a) * r, z * .72]; }, h = th / 2; v.push(...q(i, -h), ...q(i + 1, -h), ...q(i + 1, h), ...q(i, -h), ...q(i + 1, h), ...q(i, h)); }
    V.forEach((v, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); this.add(g, k ? 'cream' : 'candy', { d: 6, ...o }); }); return this; }
  /* a cap of snow w wide (x), d deep (z), h high, lying at `at`, with a lumpy edge and a few drips */
  snow(w, d, h, o = {}) { const n = o.seg ?? 11, P = [], I = [], r = rng(o.seed ?? Math.floor(rand() * 9999)), pw = 2 / 3.4;
    const out = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = .88 + r() * .2; return [Math.sign(c) * Math.pow(Math.abs(c), pw) * w / 2 * k, Math.sign(s) * Math.pow(Math.abs(s), pw) * d / 2 * k, r() < .3 ? -h * (.7 + r() * .7) : -h * .15]; });
    for (const [x, z, y] of out) P.push(x, y, z); for (const [x, z] of out) P.push(x * .97, h * .55, z * .97); for (const [x, z] of out) P.push(x * .66, h * (.85 + r() * .3), z * .66); P.push(0, h * 1.12, 0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const k of [0, n]) I.push(k + i, k + n + i, k + j, k + j, k + n + i, k + n + j); I.push(2 * n + i, 3 * n, 2 * n + j); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.add(g, 'snow', { d: 2.4, tint: 1.12, flat: true, ...o }); }
  /* a sleigh bell: a ball with a slot, a band and a loop, hanging from its own origin */
  bell(r, o = {}) { const [x, y, z] = o.at || [0, 0, 0], t = o.tint; return this.lathe([[.001, -2.15 * r], [.62 * r, -1.95 * r], [r, -1.45 * r], [1.02 * r, -1.2 * r], [.8 * r, -.62 * r], [.3 * r, -.3 * r], [.001, -.28 * r]], 'brass', { at: [x, y, z], seg: o.seg ?? 8, tint: t }).ring(.26 * r, .09 * r, 'bronze', { at: [x, y - .12 * r, z], rows: 4, seg: 6 }).cyl(1.1 * r, 1.1 * r, .22 * r, 'bronze', { at: [x, y - 1.32 * r, z], seg: 8, open: true }).box(1.5 * r, .5 * r, .3 * r, 'iron', { at: [x, y - 1.98 * r, z], bevel: 0, tint: .35 }); }
  /* an open bell, the hand-bell shape */
  cup(r, o = {}) { const [x, y, z] = o.at || [0, 0, 0]; return this.lathe([[.55 * r, -1.75 * r], [1.05 * r, -1.98 * r], [.98 * r, -1.72 * r], [.68 * r, -1.2 * r], [.55 * r, -.6 * r], [.001, -.26 * r]], 'brass', { ...o, at: [x, y, z], seg: o.seg ?? 8 }).cyl(.55 * r, .55 * r, .05 * r, 'iron', { at: [x, y - 1.72 * r, z], seg: 6, tint: .3, ink: false, open: false }).ball(.27 * r, 'bronze', { at: [x, y - 1.98 * r, z], seg: 5, rows: 3 }).box(.2 * r, .4 * r, .5 * r, 'bronze', { at: [x, y - .1 * r, z], bevel: 0 }); }
  bulb(hex, r, o = {}) { const g = new THREE.LatheGeometry([[.001, -2.3 * r], [.55 * r, -1.75 * r], [r, -1 * r], [.86 * r, -.45 * r], [.5 * r, 0]].map(p => new THREE.Vector2(...p)), o.seg ?? 6); return this.add(g, hex, { ink: false, ...o }); }
}

export class Rig {
  constructor({ quality = 'HIGH', ink = .0055 } = {}) { this.q = quality; this.inkW = ink; this.L = { body: [], lit: [] }; this.bones = []; this.by = {}; this.root = new THREE.Group(); this.groups = {}; }
  bone(name, parent, at = [0, 0, 0], rot = [0, 0, 0]) { const b = new THREE.Bone(); b.name = name; b.position.set(...at); b.rotation.set(...rot); b.home = b.position.clone(); b.homeR = b.rotation.clone(); b.i = this.bones.length; this.bones.push(b); (parent ? this.by[parent] : this.root).add(b); this.by[name] = b; return b; }
  /* fat: everything this painter adds is stretched about the bone's origin, a number or [x, y, z] */
  on(name, fat) { return new Part(this, this.by[name].i, 'body', fat); }
  lit(name, fat) { return new Part(this, this.by[name].i, 'lit', fat); }
  async done() { const map = await sheet(), id = new THREE.Matrix4(), sk = new THREE.Skeleton(this.bones, this.bones.map(() => id.clone())), mesh = (g, m, name) => { const o = new THREE.SkinnedMesh(g, m); o.name = name; o.bind(sk, id); o.frustumCulled = false; o.raycast = () => {}; this.root.add(o); return o; };
    const B = this.L.body, body = mergeGeometries(B.map(x => x.g)); this.body = mesh(body, mat({ map, self: .24 }), 'body'); this.body.castShadow = this.body.receiveShadow = true;
    if (this.q !== 'LOW') mesh(inkOf(mergeGeometries(B.filter(x => x.ink).map(x => x.g)), this.inkW), INK, 'ink');
    if (this.L.lit.length) { let at = 0; for (const x of this.L.lit) { const n = x.g.attributes.position.count; if (x.group) (this.groups[x.group] || (this.groups[x.group] = [])).push([at, n]); at += n; } const g = mergeGeometries(this.L.lit.map(x => x.g)); this.litMesh = mesh(g, LIT, 'lit'); this.litBase = g.attributes.color.array.slice(); }
    this.tris = { body: body.attributes.position.count / 3, lit: this.litMesh ? this.litMesh.geometry.attributes.position.count / 3 : 0 }; this.L = null; return this; }
  /* how bright a named group of bulbs is: 0 off .. 1 as built .. more. Pass a colour to change it */
  bright(group, k, hex) { const a = this.litMesh.geometry.attributes.color, b = this.litBase, c = hex !== undefined ? _col.set(hex) : null; for (const [s, n] of this.groups[group] || []) for (let i = s * 3; i < (s + n) * 3; i += 3) if (c) { a.array[i] = c.r * k; a.array[i + 1] = c.g * k; a.array[i + 2] = c.b * k; } else { a.array[i] = b[i] * k; a.array[i + 1] = b[i + 1] * k; a.array[i + 2] = b[i + 2] * k; } a.needsUpdate = true; }
  /* the weapon as it stands now, frozen into plain meshes: { still, turn }. turn = the parts hanging from the bone `spin`, in that bone's own frame.
     For somebody else's screen: a frozen copy can be cloned, a skinned one cannot (clones share the bones) */
  freeze(spin) { this.root.updateWorldMatrix(true, true); const inv = this.root.matrixWorld.clone().invert(), under = b => { for (let p = b; p; p = p.parent) if (p === this.by[spin]) return true; return false; }, T = this.bones.map(b => !!spin && under(b)), M = this.bones.map((b, i) => (T[i] ? this.by[spin].matrixWorld.clone().invert() : inv.clone()).multiply(b.matrixWorld)), out = { still: [], turn: [] };
    for (const o of this.root.children) { if (!o.isSkinnedMesh || o.name === 'fx') continue; const g = o.geometry, n = g.attributes.position.count, idx = g.attributes.skinIndex; for (const k of ['still', 'turn']) { const keep = []; for (let i = 0; i < n; i++) if (T[idx.getX(i)] === (k === 'turn')) keep.push(i); if (!keep.length) continue; const q = new THREE.BufferGeometry(), v = new THREE.Vector3();
        for (const name of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[name]; if (!a) continue; const s = a.itemSize, arr = new Float32Array(keep.length * s); keep.forEach((i, j) => { if (s === 3 && name !== 'color') { v.fromBufferAttribute(a, i); if (name === 'position') v.applyMatrix4(M[idx.getX(i)]); else v.transformDirection(M[idx.getX(i)]); v.toArray(arr, j * 3); } else for (let c = 0; c < s; c++) arr[j * s + c] = a.array[i * s + c]; }); q.setAttribute(name, new THREE.BufferAttribute(arr, s)); }
        const m = new THREE.Mesh(q, o.material); m.name = o.name; m.castShadow = o.castShadow; m.frustumCulled = false; out[k].push(m); } } return out; }
  home() { for (const b of this.bones) { b.position.copy(b.home); b.rotation.copy(b.homeR); } }
  dispose() { this.root.traverse(o => o.isMesh && o.geometry.dispose()); } }
const _col = new THREE.Color(), INK = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide }), LIT = new THREE.MeshBasicMaterial({ vertexColors: true });
function inkOf(g, w) { const p = g.attributes.position, n = g.attributes.normal, b = g.attributes.skinIndex, sum = new Map(), key = i => `${b.getX(i)},${Math.round(p.getX(i) * 4000)},${Math.round(p.getY(i) * 4000)},${Math.round(p.getZ(i) * 4000)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); sum.set(k, v); }
  const a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = sum.get(key(i)), l = Math.hypot(...v) || 1; a[i * 3] = p.getX(i) + v[0] / l * w; a[i * 3 + 1] = p.getY(i) + v[1] / l * w; a[i * 3 + 2] = p.getZ(i) + v[2] / l * w; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(a, 3)); r.setAttribute('skinIndex', b); r.setAttribute('skinWeight', g.attributes.skinWeight); return r; }

/* ---- FX: chunky unlit shapes, one draw. kinds = { puff: 10, ... }. They shrink away, they never fade: that is the look */
const shade = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const SHAPES = {
  puff: () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .16 * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 - y * 2.1); p.setXYZ(i, x * k, y * k, z * k); } return [g, 0xd9dcff, 0x7f86c4]; },
  soot: () => { const [g] = SHAPES.puff(); return [g, 0x9a86a8, 0x4a3b62]; },
  spark: () => [new THREE.OctahedronGeometry(1).scale(.22, .22, 1), 0xffd98a, 0xff8a2a, 1.6],
  mint: () => [new THREE.OctahedronGeometry(1).scale(.22, .22, 1), 0xfff2e2, 0xe0384a, 1.2],
  flash: () => burst(9, .42, 0xffd873, 0xff7418, 1.25),
  pepper: () => burst(8, .46, 0xffc9c4, 0xd8142c, 1.1),
  frost: () => burst(6, .26, 0xf2f7ff, 0x86a4ff, 1.4),
  /* the smear a swing leaves: a fat crescent in the y,z plane, thick where the head is now, gone at the tail. 1 = the head's distance from the hand */
  smear: () => { const v = [], n = 12, P = (i, k) => { const u = i / n, a = -u * 1.9, r = k ? 1.12 - .02 * u : 1.12 - .42 * (1 - u) * (1 - u) - .02 * u; return [0, Math.cos(a) * r, Math.sin(a) * r]; }; for (let i = 0; i < n; i++) for (const q of [[P(i, 0), P(i, 1), P(i + 1, 1), P(i + 1, 0)], [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)]]) v.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return [g, 0xfff1dc, 0xffd9b0, 1]; },
  /* a tiny present, 1 m wide, bow to the front, with its own black outline baked in (the hull is inside out) */
  gift: (a = 0xe8322c, b = 0xffe2a0) => { const v = [], cl = [], add = (w, h, d, hex, flip) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position.array, n = g.attributes.normal.array, c = new THREE.Color(hex); for (let i = 0; i < p.length; i += 9) { const o = flip ? [0, 6, 3] : [0, 3, 6], q = flip ? 1 : n[i + 1] > .5 ? 1.15 : n[i + 1] < -.5 ? .6 : Math.abs(n[i]) > .5 ? .85 : 1; for (const k of o) { v.push(p[i + k], p[i + k + 1], p[i + k + 2]); cl.push(c.r * q, c.g * q, c.b * q); } } }; add(1.26, 1.26, 1.5, 0x1a1024, 1); add(1, 1, 1.25, a); add(.26, 1.05, 1.3, b); add(1.05, .26, 1.3, b); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.userData.col = cl; return [g]; },
  gift2: () => SHAPES.gift(0x2f9e4c, 0xffffff),
  gold: () => { const v = [], P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, 0]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, L = i % 2 ? .45 : 1; for (const z of [.1, -.1]) for (const m of [1, -1]) { const q = [[0, 0, z], P(a + m * Math.PI / 8, .16), P(a, L)]; if (m * z < 0) q.reverse(); v.push(...q[0], ...q[2], ...q[1]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return [g, 0xffe08a, 0xffb02e, 1.5]; },
  ice: () => { const g = new THREE.ConeGeometry(.5, 1, 5, 1); g.rotateX(Math.PI / 2).translate(0, 0, .5); return [g, 0xeaf3ff, 0x7f9cf0, 1.1]; },
  leaf: () => burst(7, .4, 0xe9ffd2, 0x3f9a55, 1.3),
  flake: () => { const v = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), q = (r, t) => [c * r - s * t, s * r + c * t, 0]; const T = (...x) => x.forEach(y => v.push(...y)); T(q(0, -.08), q(0, .08), q(1, .05), q(0, -.08), q(1, .05), q(1, -.05)); for (const m of [1, -1]) T(q(.5, 0), q(.62, 0), q(.82, .3 * m), q(.5, 0), q(.82, .3 * m), q(.74, .34 * m)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.concat(v.reduce((o, _, i) => (i % 9 === 0 && o.push(v[i], v[i + 1], v[i + 2] - .02, v[i + 6], v[i + 7], v[i + 8] - .02, v[i + 3], v[i + 4], v[i + 5] - .02), o), [])), 3)); return [g, 0xf4f7ff, 0xb9c8ff]; },
  paper: () => [paper(), 0xd8323f, 0x8c1a2c], paper2: () => [paper(), 0xf6e6c8, 0xc79a5a], paper3: () => [paper(), 0x3f9a5e, 0x1f5a40], glass: () => [new THREE.TetrahedronGeometry(1).scale(1, .3, .8), 0xffffff, 0x9fb4ff, 1.1] };
function paper() { const g = new THREE.PlaneGeometry(2, 1.3, 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .5); const b = g.toNonIndexed(), v = [...b.attributes.position.array], w = []; for (let i = 0; i < v.length; i += 9) w.push(v[i], v[i + 1], v[i + 2] - .02, v[i + 6], v[i + 7], v[i + 8] - .02, v[i + 3], v[i + 4], v[i + 5] - .02); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v.concat(w), 3)); return o; }
/* a muzzle flash that reads from every side: solid spikes thrown forward (+z) and out, light heart, dark tips */
function burst(n, w, a, b, k) { const v = [], c = [], A = shade(a, k), B = shade(b, k); const spike = (d, L, r) => { const f = new THREE.Vector3(...d).normalize(), u = new THREE.Vector3(0, 1, .01).cross(f).normalize(), t = f.clone().cross(u); for (let i = 0; i < 4; i++) { const q = j => f.clone().multiplyScalar(L * .22).addScaledVector(u, Math.cos(j * Math.PI / 2) * r).addScaledVector(t, Math.sin(j * Math.PI / 2) * r), x = q(i), y = q(i + 1), e = f.clone().multiplyScalar(L); v.push(...x, ...y, ...e, 0, 0, 0, ...y, ...x); for (const z of [A, A, B, A, A, A]) c.push(z.r, z.g, z.b); } };
  spike([0, 0, 1], 1.5, w * .62); for (let i = 0; i < n; i++) { const a2 = i / n * Math.PI * 2; spike([Math.cos(a2), Math.sin(a2), .75], i % 2 ? .62 : 1, w * .45); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.userData.col = c; return [g]; }
/* one effect shape as a plain mesh geometry with its colours in it, for things the game itself moves (rounds). Material: LIT */
export function shapeOf(kind) { const [g0, hi] = SHAPES[kind](), g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, H = hi ? shade(hi) : null; g.setAttribute('color', new THREE.Float32BufferAttribute(g.userData.col || Array.from({ length: n * 3 }, (_, i) => [H.r, H.g, H.b][i % 3]), 3)); return g; }
export { LIT };
export class Fx {
  constructor(parent, kinds) { this.s = []; this.k = {}; const gs = [], bones = [], id = new THREE.Matrix4();
    for (const [kind, n] of Object.entries(kinds)) { const [g0, hi, lo, k = 1] = SHAPES[kind](), g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const N = g.attributes.position.count, col = new Float32Array(N * 3), H = hi && shade(hi, k), Lw = lo && shade(lo, k); this.k[kind] = [];
      for (let i = 0; i < N; i++) { if (g.userData.col) { col.set(g.userData.col.slice(i * 3, i * 3 + 3), i * 3); continue; } const f = Math.floor(i / 3) * 3, A = kind === 'puff' || kind === 'soot' ? g.attributes.position : g.attributes.normal, ny = (A.getY(f) + A.getY(f + 1) + A.getY(f + 2)) / 3 + (A === g.attributes.position ? A.getX(f) * .35 : 0), c = ny > -.05 ? H : Lw; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      for (let j = 0; j < n; j++) { const b = new THREE.Bone(); b.scale.setScalar(1e-5); parent.add(b); const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position.clone()); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4); for (let i = 0; i < N; i++) { si[i * 4] = bones.length; sw[i * 4] = 1; } q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); gs.push(q); bones.push(b); const s = { b, life: 0, t: 1, v: new THREE.Vector3(), w: new THREE.Vector3() }; this.s.push(s); this.k[kind].push(s); } this.k[kind].n = 0; }
    const g = mergeGeometries(gs); this.mesh = new THREE.SkinnedMesh(g, LIT); this.mesh.name = 'fx'; this.mesh.bind(new THREE.Skeleton(bones, bones.map(() => id.clone())), id); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.raycast = () => {}; parent.add(this.mesh); this.tris = g.attributes.position.count / 3; }
  /* o: v velocity, life, size, grow (0 = shrink from full, 1 = swell first), g gravity, drag, spin, rot, look (turn the nose along v), floor y */
  emit(kind, at, o = {}) { const K = this.k[kind]; if (!K) return null; const s = K[K.n++ % K.length]; Object.assign(s, { life: o.life ?? .5, t: 0, size: Array.isArray(o.size) ? o.size : [o.size ?? .05, o.size ?? .05, o.size ?? .05], grow: o.grow ?? 0, g: o.g ?? 0, drag: o.drag ?? 0, look: !!o.look, floor: o.floor }); s.v.set(...(o.v || [0, 0, 0])); s.w.set(...(o.spin || [0, 0, 0])); s.b.position.set(at.x ?? at[0], at.y ?? at[1], at.z ?? at[2]); s.b.rotation.set(...(o.rot || [0, 0, 0])); this.size(s); this.mesh.visible = true; return s; }
  size(s) { const f = clamp(s.t / s.life), k = s.grow ? (f < .25 ? .35 + .65 * (f / .25) : 1 - Math.pow((f - .25) / .75, 2)) : 1 - f * f; s.b.scale.set(Math.max(s.size[0] * k, 1e-5), Math.max(s.size[1] * k, 1e-5), Math.max(s.size[2] * k, 1e-5)); if (s.look && s.v.lengthSq() > 1e-6) s.b.quaternion.setFromUnitVectors(_n.set(0, 0, 1), _a.copy(s.v).normalize()); }
  tick(dt) { let any = false; for (const s of this.s) { if (s.t >= s.life) continue; s.t += dt; if (s.t >= s.life) { s.b.scale.setScalar(1e-5); continue; } any = true; s.v.y -= s.g * dt; s.v.multiplyScalar(Math.exp(-s.drag * dt)); s.b.position.addScaledVector(s.v, dt); if (s.floor !== undefined && s.b.position.y < s.floor) { s.b.position.y = s.floor; s.v.y = Math.abs(s.v.y) * .35; s.v.x *= .6; s.v.z *= .6; s.w.multiplyScalar(.5); } if (!s.look) { s.b.rotation.x += s.w.x * dt; s.b.rotation.y += s.w.y * dt; s.b.rotation.z += s.w.z * dt; } this.size(s); } this.mesh.visible = any; }
  dispose() { this.mesh.geometry.dispose(); } }

/* ---- a hanging thing: a damped pendulum about x and z, pushed by accelerations */
export class Swing { constructor(bone, { k = 90, d = 2.4 } = {}) { Object.assign(this, { bone, k, d, x: 0, z: 0, vx: 0, vz: 0 }); } push(x, z) { this.vx += x; this.vz += z; }
  tick(dt) { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.vx += (-this.k * this.x - this.d * this.vx) * h; this.vz += (-this.k * this.z - this.d * this.vz) * h; this.x = clamp(this.x + this.vx * h, -1.3, 1.3); this.z = clamp(this.z + this.vz * h, -1.3, 1.3); } this.bone.rotation.x = this.bone.homeR.x + this.x; this.bone.rotation.z = this.bone.homeR.z + this.z; } }

/* ---- falls to bits and jumps back together: names = bones that come off. Offsets are laid over whatever pose the weapon is in */
export class Bits { constructor(rig, names, floor = 0) { this.r = rng(9); this.floor = floor; this.t = -1; this.p = names.map(n => ({ b: rig.by[n], o: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Vector3(), w: new THREE.Vector3() })); }
  get off() { return this.t >= 0; }
  go(power = 1) { const r = this.r; this.t = 0; for (const p of this.p) { p.o.set(0, 0, 0); p.q.set(0, 0, 0); p.v.set((r() - .5) * 2.4, 1.2 + r() * 1.8, (r() - .5) * 2.4).multiplyScalar(power); p.w.set((r() - .5) * 14, (r() - .5) * 14, (r() - .5) * 14); } }
  /* call after the pose. Lies about for 1.5 s, then every part flies home, one after the other */
  tick(dt) { if (this.t < 0) return false; this.t += dt; let busy = this.t < 1.7; this.p.forEach((p, i) => { if (this.t < 1.5) { p.v.y -= 9.8 * dt; p.o.addScaledVector(p.v, dt); p.q.addScaledVector(p.w, dt); if (p.b.position.y + p.o.y < this.floor + .04 && p.v.y < 0) { p.o.y = this.floor + .04 - p.b.position.y; p.v.y *= -.32; p.v.x *= .6; p.v.z *= .6; p.w.multiplyScalar(.4); } p.k = 1; }
      else { p.k = 1 - clamp((this.t - 1.5 - i * .05) / .32); p.k *= p.k; if (p.k > 0) busy = true; } p.b.position.addScaledVector(p.o, p.k); p.b.rotation.x += p.q.x * p.k; p.b.rotation.y += p.q.y * p.k; p.b.rotation.z += p.q.z * p.k; }); if (!busy) this.t = -1; return true; } }

/* ---- what every weapon does the same way: moves, breath, recoil spring, a knock, bells, coming apart. pose(dt, s) is the weapon's own; s = { move, t, life, kick, wob, r } */
export function weapon(ctx, R, { floor, lift = -floor, moves, grip, fx, bells = [], bits = [], size = 1, play, pose, health = 5, snowAt = [0, .1, .2], sway = 1 }) {
  const root = new THREE.Group(), r = rng(3), F = new Fx(R.root, { flake: 8, spark: 12, puff: 6, ...fx }), B = new Bits(R, bits, -lift), ctl = {}, me = { cue: null }, s = { move: 'IDLE', t: 0, life: 0, kick: 0, kv: 0, wob: 0, r, fx: F, hp: health, me }; root.add(R.root); R.root.position.y = ctx.showroom ? lift : 0; floor = -lift;
  s.cue = n => me.cue && me.cue(n); s.ring = k => { for (const b of bells) b.push((r() - .5) * k, (r() - .5) * k); }; s.set = m => { s.move = m; s.t = 0; s.next = null; if (play) play.call(ctl, m, s); }; s.go = m => { s.next = m; }; s.at = x => s.t >= x && s.t - s.dt < x;
  Object.assign(me, { root, moves, play(m) { if (B.off) B.t = -1; s.hp = health; s.set(m); }, grip: { ...grip, mount: R.root }, tris: { ...R.tris, fx: F.tris },
    hit(p, d, power = 1) { s.wob = Math.min(1.6, s.wob + power); s.hp -= power; s.cue('ring'); s.ring(24); for (let i = 0; i < 5; i++) { F.emit('flake', [snowAt[0] + (r() - .5) * .15, snowAt[1], snowAt[2] + (r() - .5) * .3 * size], { v: [(r() - .5) * 1.4, .6 + r(), (r() - .5) * 1.4], g: 4, life: .9, size: .028, spin: [r() * 6, r() * 6, r() * 6], floor: floor + .01 }); F.emit('spark', snowAt, { v: [(r() - .5) * 4, r() * 2.4, (r() - .5) * 3], life: .25, size: .05, look: 1, g: 6 }); }
      if (s.hp <= 0 && !B.off) { B.go(.85); s.hp = health; s.cue('break'); for (let i = 0; i < 6; i++) F.emit('puff', [0, 0, i * .12 * size], { v: [(r() - .5) * 1.5, r(), (r() - .5) * 1.5], size: .1 * size, life: .6, grow: 1, drag: 3 }); } },
    tick(dt) { if (!(dt > 0)) return; s.dt = dt; if (s.next) s.set(s.next); s.t += dt; s.life += dt; R.home(); s.wob *= Math.exp(-4.5 * dt);
      /* recoil is a spring: shots add speed (s.kv), it comes back by itself */
      const n = Math.ceil(dt / .008), h = dt / n; for (let i = 0; i < n; i++) { s.kv += (-420 * s.kick - 26 * s.kv) * h; s.kick += s.kv * h; }
      const G = R.by.gun; s.held = !!me.held; G.position.y += Math.sin(s.life * 1.9) * .003 * sway; G.rotation.x += Math.sin(s.life * 1.9) * .007 * sway; G.rotation.z += Math.sin(s.life * 32) * .1 * s.wob; pose.call(ctl, dt, s); for (const b of bells) b.tick(dt); B.tick(dt); F.tick(dt); },
    dispose() { R.dispose(); F.dispose(); } }); me.s = ctl.s = s; return me; }
