// The builder: everything that stands still goes into a few big meshes, every ink line into one.
import * as T from 'three';
export const PL = { sky: [0, 0, 1024, 684], door: [1024, 0, 340, 512], vending: [1364, 0, 340, 512], meter: [1704, 0, 170, 256], win: [1704, 256, 256, 256], garage: [1024, 512, 768, 512], tv: [1792, 512, 256, 256], fan: [1792, 768, 256, 256],
  room: [0, 684, 512, 340], factory: [0, 1024, 1024, 684], wheel: [1024, 1024, 256, 256], plant: [1280, 1024, 256, 256], wreath: [1536, 1024, 384, 384], grille: [1024, 1408, 768, 192], tail: [1024, 1600, 768, 192] };
// name of a surface -> layer in tiles.webp, metres per repeat
export const TX = { none: [-1, 1], paint: [0, 1.6], siding: [1, 1.9], metal: [2, 1.3], wood: [3, 1.1], brick: [4, 1.0], roof: [5, 3.2], planks: [6, 1.5], cloth: [7, 1.8], car: [8, 1.7] };
export const INK = 0x15180f, RIM = 0x46cdbb;
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], v = new T.Vector3(), n = new T.Vector3(), m3 = new T.Matrix3();
export const rnd = s => { let a = s * 7919 + 13 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

const near = x => Math.round(x * 127);
class Tris {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.k = []; }
  mesh(mat) {
    const g = new T.BufferGeometry(), A = (a, C, s, nm) => new T.BufferAttribute(new C(a), s, nm);
    g.setAttribute('position', A(this.p, Float32Array, 3)); g.setAttribute('normal', A(this.n.map(near), Int8Array, 4, true));
    g.setAttribute('color', A(this.c, Uint8Array, 4, true)); g.setAttribute('uv', A(this.u, Float32Array, 2)); g.setAttribute('aK', A(this.k, Uint8Array, 4));
    const m = new T.Mesh(g, mat); g.computeBoundingSphere(); return m;
  }
}
export class Build {
  constructor() { this.solid = new Tris(); this.free = new Tris(); this.cut = new Tris(); this.hull = { p: [], n: [] }; this.L = { a: [], b: [], c: [], s: [] }; this.m = new T.Matrix4(); this.st = []; this.tags = []; this.cables = []; }
  // everything f() builds belongs to one thing that may come loose later (zones.js loose(), assets/react.js)
  tag(name, o, f) { const at = () => ({ solid: this.solid.p.length / 9, free: this.free.p.length / 9, cut: this.cut.p.length / 9, hull: this.hull.p.length / 9, L: this.L.a.length / 4 }), t = { name, ...o, from: at(), runs: [] }; f(); t.to = at(); this.tags.push(t); return t; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  // snow: 2 = ground, with everything that lies in it (field.js), 1 = all other snow
  // o: c colour, t surface, e glow 0..1 (2 = flickers), rim 0..1, gloss 0..1, ink line width in metres (0 = none), hull = outline for round things, snow, cut, asleep = the window 'win' with nobody home
  add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, Q = g.attributes.normal, UV = g.attributes.uv, D = o.cut ? this.cut : o.free ? this.free : this.solid, c = rgb(o.c ?? 0xa09a80), [ly, sc] = TX[o.t || 'none'], pl = Array.isArray(o.pl) ? o.pl : o.pl && PL[o.pl];
    const K = [pl ? o.asleep ? 110 : 100 : o.snow ? 59 + +o.snow : ly < 0 ? 50 : ly, Math.round((o.e || 0) * 100), Math.round((o.rim || 0) * 100), Math.round((o.gloss || 0) * 100)], off = o.off ?? hash(this.st.length + D.p.length * .01, 1, 2); m3.getNormalMatrix(this.m);
    // plain numbers, not vectors: this runs for every corner of everything there is
    const X = P.array, N = Q.array, W = UV?.array, E = this.m.elements, F = m3.elements, flat = !(E[3] || E[7] || E[11]) && E[15] === 1, dp = D.p, dn = D.n, dc = D.c, du = D.u, dk = D.k, [k0, k1, k2, k3] = K, [c0, c1, c2] = c, r = o.uv || [0, 0, 1, 1], down = o.t === 'siding' ? 0 : off * 3.7, hp = o.hull ? this.hull.p : null, hn = this.hull.n;
    for (let i = 0, count = P.count; i < count; i++) {
      const j = i * 3, x = X[j], y = X[j + 1], z = X[j + 2], nx = N[j], ny = N[j + 1], nz = N[j + 2]; let a = 0, b = 0;
      if (pl) { a = (pl[0] + 1 + (pl[2] - 2) * (r[0] + (r[2] - r[0]) * W[i * 2])) / 2048; b = (pl[1] + 1 + (pl[3] - 2) * (1 - r[1] - (r[3] - r[1]) * W[i * 2 + 1])) / 2048; }
      else if (o.snow) { if (o.keepUV) { a = W[i * 2]; b = W[i * 2 + 1]; } else { a = x * .6 + z * .22; b = y * 1.2 + x * .1; } } else if (ly >= 0) { if (o.keepUV) { a = W[i * 2] * o.keepUV[0] / sc + off; b = -W[i * 2 + 1] * o.keepUV[1] / sc; } else { const f = (i - i % 3) * 3, u = Math.abs(N[f]), h = Math.abs(N[f + 1]), w = Math.abs(N[f + 2]);
        if (h > u && h > w) { a = z; b = x; } else if (u > w) { a = z; b = -y; } else { a = x; b = -y; } if (o.turn) { const q = a; a = b; b = q; } a = a / sc + off; b = b / sc + down; } }
      let px = E[0] * x + E[4] * y + E[8] * z + E[12], py = E[1] * x + E[5] * y + E[9] * z + E[13], pz = E[2] * x + E[6] * y + E[10] * z + E[14]; if (!flat) { const w = 1 / (E[3] * x + E[7] * y + E[11] * z + E[15]); px *= w; py *= w; pz *= w; }
      let qx = F[0] * nx + F[3] * ny + F[6] * nz, qy = F[1] * nx + F[4] * ny + F[7] * nz, qz = F[2] * nx + F[5] * ny + F[8] * nz; const l = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz) || 1); qx *= l; qy *= l; qz *= l;
      dp.push(px, py, pz); dn.push(qx, qy, qz, 0); dc.push(c0, c1, c2, 255); du.push(a, b); dk.push(k0, k1, k2, k3);
      if (hp) { hp.push(px, py, pz); hn.push(Math.round(qx * 127), Math.round(qy * 127), Math.round(qz * 127), 0); }
    }
    const w = o.ink ?? .014;
    if (w) { const E = new T.EdgesGeometry(geo, o.ang ?? 35).attributes.position; for (let i = 0; i < E.count; i += 2) this.seg([E.getX(i), E.getY(i), E.getZ(i)], [E.getX(i + 1), E.getY(i + 1), E.getZ(i + 1)], w, o.lc); }
    return this;
  }
  // one ink stroke, cut into pieces that wobble a little
  seg(a, b, w = .014, col = INK, wob = .006, sway) {
    const A = new T.Vector3(...a).applyMatrix4(this.m), B = new T.Vector3(...b).applyMatrix4(this.m), len = A.distanceTo(B); if (len < .004) return this;
    const k = wob ? Math.min(14, Math.max(1, Math.round(len / 1.7))) : 1, c = rgb(col); let q = null;
    for (let i = 0; i <= k; i++) { const p = A.clone().lerp(B, i / k), h = (s) => hash(p.x + s, p.y, p.z) - .5; if (i && i < k) p.add(v.set(h(1), h(2), h(3)).multiplyScalar(wob * 2)); const ww = w * (wob ? 1 + h(4) * 1.1 : 1), s = sway ? sway[0] + (sway[1] - sway[0]) * i / k : 0;
      if (q) { this.L.a.push(...q); this.L.b.push(p.x, p.y, p.z, ww); this.L.c.push(...c, 255); this.L.s.push(q.s, s); } q = [p.x, p.y, p.z, ww]; q.s = s; }
    return this;
  }
  path(pts, w, col, wob) { for (let i = 1; i < pts.length; i++) this.seg(pts[i - 1], pts[i], w, col, wob); return this; }
  // cable between two points, hanging by sag, swinging by sw
  cable(a, b, sag = 1, w = .03, sw = .05, k = 14, col = INK) { if (this.wires) this.cables.push({ a, b, sag, w, k, from: this.L.a.length / 4, runs: [] }); const P = i => { const t = i / k; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }, S = i => sw * 4 * (i / k) * (1 - i / k); for (let i = 0; i < k; i++) this.seg(P(i), P(i + 1), w, col, 0, [S(i), S(i + 1)]); return this; }
  // box from corner to corner in world axes
  box(x0, x1, y0, y1, z0, z1, o) { const g = new T.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.add(g, o); }
  // box with cut corners all round: soft shapes with one outline (hull) instead of twelve hard lines
  rbox(x0, x1, y0, y1, z0, z1, b, o) { const s = new T.Shape(), a = x0 + b, c = x1 - b, d = y0 + b, e = y1 - b, q = b; s.moveTo(a, d - 0); s.lineTo(c, d); s.lineTo(c, e); s.lineTo(a, e); const g = new T.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelSize: q, bevelThickness: b, bevelSegments: 1 }); g.translate(0, 0, z0 + b); return this.add(g, { hull: 1, ang: 60, ...o }); }
  // closed prism: outline [[x,y]..] in the xy plane, pulled along z
  prism(pts, z0, z1, o) { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, o.bev ? { depth: z1 - z0 - 2 * o.bev, bevelEnabled: true, bevelSize: o.bev, bevelThickness: o.bev, bevelOffset: -o.bev, bevelSegments: 1 } : { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0 + (o.bev || 0)); if (o.shape) o.shape(g); return this.add(g, o); }
  quad(a, b, c, d, o) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2)); g.computeVertexNormals(); return this.add(g, o); }
  poly(pts, o) { const p = []; for (let i = 1; i < pts.length - 1; i++) p.push(...pts[0], ...pts[i], ...pts[i + 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return this.add(g, o); }
  // round bar through points
  pipe(pts, r, o = {}, seg = 8) {
    for (let i = 1; i < pts.length; i++) { const a = new T.Vector3(...pts[i - 1]), b = new T.Vector3(...pts[i]), d = b.clone().sub(a), l = d.length(), g = new T.CylinderGeometry(o.r2 ?? r, r, l, seg, 1, i > 1 && i < pts.length - 1); g.translate(0, l / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); this.add(g, { hull: 1, ink: .01, ang: 50, keepUV: [Math.PI * 2 * r, l], ...o });
      if (i > 1) { const s = new T.SphereGeometry(r * 1.12, seg, 4); s.translate(a.x, a.y, a.z); this.add(s, { hull: 1, ...o, ink: 0 }); } }
    return this;
  }
  // a lumpy cap of snow along a line; side = which way it leans over (unit xz), w wide, h high
  cap(a, b, w, h, o = {}) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = Math.max(3, Math.round(len / (o.step || .17))), R = rnd(Math.round(a[0] * 91 + a[2] * 57 + a[1] * 31 + len * 100)), M = 6, dx = b[0] - a[0], dz = b[2] - a[2], q = Math.hypot(dx, dz) || 1, sx = -dz / q, sz = dx / q, pos = [], idx = []; let hh = h, ov = 0;
    for (let i = 0; i <= k; i++) { const t = i / k, end = Math.min(1, Math.min(t, 1 - t) * len / .12 + .15); hh += (h * (.65 + R() * .8) - hh) * .7; ov = R() * (o.drip ?? .5) * h;
      for (let j = 0; j <= M; j++) { const f = j / M * Math.PI, c = -Math.cos(f), s = Math.sin(f), low = j === 0 || j === M; pos.push(a[0] + dx * t + sx * c * w / 2 * (.92 + .1 * end), a[1] + (b[1] - a[1]) * t + (low ? -ov : Math.pow(s, .65) * hh * end), a[2] + dz * t + sz * c * w / 2 * (.92 + .1 * end)); } }
    for (let i = 0; i < k; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j; idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return this.add(g, { c: 0xd2c8aa, snow: 1, rim: o.rim ?? .0, gloss: o.lit ?? 0, ink: 0, hull: o.hull ?? 0 });
  }
  // one heap of snow: half an egg with a soft uneven skin
  lump(x, y, z, rx, ry, rz, seed, seg = 14) {
    const R = rnd(seed), a1 = R() * 6.28, a2 = R() * 6.28, rings = Math.max(seg < 8 ? 3 : 4, seg >> 1), pos = [], idx = [], uv = [], o1 = R() * 9, cr = Math.max(1, Math.round((rx + rz) * .9));
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { uv.push(o1 + i / seg * cr * 3.0303, o1 + j / rings * ry * 2.4); const u = (i % seg) / seg * 6.2832, f = j / rings * Math.PI * .56, k = 1 + .1 * Math.sin(u * 3 + a1) * Math.sin(f) + .06 * Math.sin(u * 7 + a2 + f * 3) * Math.sin(f); pos.push(x + Math.cos(u) * Math.sin(f) * rx * k, y + Math.cos(f) * ry * (1 + .07 * Math.sin(u * 2 + a2) * Math.sin(f)), z + Math.sin(u) * Math.sin(f) * rz * k); }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const p = j * (seg + 1) + i, q = p + seg + 1; if (j) idx.push(p, p + 1, q); idx.push(p + 1, q + 1, q); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= rings; j++) { const p = j * (seg + 1), q = p + seg; const nx = N.getX(p) + N.getX(q), ny = N.getY(p) + N.getY(q), nz = N.getZ(p) + N.getZ(q), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(p, nx / l, ny / l, nz / l); N.setXYZ(q, nx / l, ny / l, nz / l); }
    return this.add(g, { c: 0xcdc3a6, snow: 1, rim: 0, ink: 0, keepUV: [1, 1] });
  }
  count() { return { solid: this.solid.p.length / 9 | 0, free: this.free.p.length / 9 | 0, cut: this.cut.p.length / 9 | 0, hull: this.hull.p.length / 9 | 0, lines: this.L.a.length / 2 }; }
  meshes(M) {
    const made = this.made = {}, out = [made.solid = this.solid.mesh(M.solid)]; if (this.free.p.length) { const m = this.free.mesh(M.solid); m.userData.noShadow = 1; out.push(made.free = m); } if (this.cut.p.length) out.push(made.cut = this.cut.mesh(M.cut));
    if (this.hull.p.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.hull.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.hull.n), 4, true)); g.computeBoundingSphere(); const m = made.hull = new T.Mesh(g, M.hull); m.userData.noShadow = 1; out.push(m); }
    if (this.L.a.length) { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new T.InstancedBufferAttribute(new Float32Array(this.L.a), 4)); g.setAttribute('aB', new T.InstancedBufferAttribute(new Float32Array(this.L.b), 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(new Uint8Array(this.L.c), 4, true)); g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(this.L.s), 2));
      g.instanceCount = this.L.a.length / 4; const bb = new T.Box3(); for (let i = 0; i < this.L.a.length; i += 4) bb.expandByPoint(v.set(this.L.a[i], this.L.a[i + 1], this.L.a[i + 2])); g.boundingSphere = bb.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 1; const m = made.L = new T.Mesh(g, M.line); m.userData.noShadow = 1; m.renderOrder = 2; out.push(m); }
    this.solid = this.free = this.cut = this.hull = this.L = null; return out;
  }
}
