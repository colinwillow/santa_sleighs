// THE BAG'S CLOTH: a tube of 21 rings x 36 points. A set of drawn profiles says where the cloth WANTS to be; every point hangs on its own spring and pulls its neighbours,
// so blows run through it as waves and the mouth trails behind. Row 0 = the middle of the bottom, row 14 = the neck under the rope, row 20 = the rim.
import { THREE, C, tex, mat, rng, clamp } from '../../_kit/kit.js';
export const NU = 36, NV = 20, NECK = 14;
/* eleven points each: [radius, height]. The eighth is always the neck */
const SHAPES = {
  sit: [[0, 0], [.36, .005], [.535, .09], [.585, .23], [.54, .4], [.4, .56], [.215, .67], [.1, .735], [.18, .82], [.28, .905], [.31, .92]],
  open: [[0, 0], [.38, .005], [.55, .08], [.6, .21], [.565, .35], [.49, .48], [.41, .56], [.36, .605], [.4, .665], [.47, .69], [.505, .655]],
  float: [[0, 0], [.33, .05], [.56, .2], [.635, .42], [.57, .64], [.39, .79], [.19, .875], [.1, .92], [.17, 1], [.25, 1.08], [.265, 1.11]],
  tall: [[0, 0], [.24, .005], [.36, .12], [.39, .3], [.36, .52], [.29, .7], [.21, .83], [.19, .9], [.22, .98], [.27, 1.06], [.28, 1.09]],
  gape: [[0, 0], [.28, .005], [.4, .1], [.43, .26], [.38, .44], [.33, .6], [.32, .74], [.33, .82], [.37, .9], [.41, .97], [.42, 1]] };
const curve = L => { const c = new THREE.CatmullRomCurve3(L.map(([r, y]) => new THREE.Vector3(r, y, 0))); return Array.from({ length: NV + 1 }, (_, j) => { const p = c.getPoint(j / NV); return [Math.max(0, p.x), p.y]; }); };
const S = Object.fromEntries(Object.entries(SHAPES).map(([k, v]) => [k, curve(v)])), N = (NU + 1) * (NV + 1), TAU = Math.PI * 2;

export class Cloth {
  constructor(low) { const r = rng(4); this.w = { sit: 1, open: 0, float: 0, tall: 0, gape: 0 }; this.lean = [0, 0]; this.lift = 0; this.squash = 0; this.bulge = []; this.t = 0; this.twist = 0;
    this.P = new Float32Array(N * 3); this.V = new Float32Array(N * 3); this.T = new Float32Array(N * 3); this.D = new Float32Array(N * 3); this.nor = new Float32Array(N * 3);
    this.swell = null; this.lump = Array.from({ length: N }, (_, n) => { const j = Math.floor(n / (NU + 1)), a = (n % (NU + 1)) / NU * TAU; return 1 + .045 * Math.sin(3 * a + j * .5) + .03 * Math.sin(5 * a - j * .9 + 1) + .16 * Math.exp(-(((a - 1.15) * 3.2) ** 2 + ((j - 5) * .55) ** 2)) + .13 * Math.exp(-(((a - 4.6) * 3) ** 2 + ((j - 6.5) * .5) ** 2)); });
    const uv = new Float32Array(N * 2), col = new Float32Array(N * 3), ins = new Float32Array(N * 3), idx = [], a = new THREE.Color(0x1a0a1e), b = new THREE.Color(0xc8641e), c = new THREE.Color();
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const n = j * (NU + 1) + i, a0 = i / NU * TAU, fold = j > 7 ? Math.cos(9 * a0 + j * .12) : 0; uv.set([.44 + i / NU, .02 + .93 * (j / NV) ** .92], n * 2); const k = (j < 2 ? .7 : 1) * (1 + .4 * fold * clamp((j - 7) / 5)) * (j === NECK ? .5 : Math.abs(j - NECK) === 1 ? .75 : 1) * 1.25; col.set([k, k, k * 1.03], n * 3); c.copy(b).lerp(a, clamp(j / 11)); if (j > 13) c.lerp(new THREE.Color(j === NV ? 0xc89a5a : j === NV - 1 ? 0x4a1c30 : 0x74304a), clamp((j - 12) / 4) * (.72 + .28 * fold)); ins.set([c.r, c.g, c.b], n * 3); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const p = j * (NU + 1) + i, q = p + NU + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const geo = () => { const g = new THREE.BufferGeometry(); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 6); return g; }, pos = new THREE.BufferAttribute(this.P, 3), nrm = new THREE.BufferAttribute(this.nor, 3); pos.usage = nrm.usage = THREE.DynamicDrawUsage; this.pos = pos; this.nrm = nrm;
    const g = geo(); g.setAttribute('position', pos); g.setAttribute('normal', nrm); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const skin = new THREE.Mesh(g, mat({ map: tex(new URL('../shared/cloth.webp', import.meta.url).href), self: .24 })); skin.castShadow = skin.receiveShadow = true;
    const gi = geo(); gi.setAttribute('position', pos); gi.setAttribute('color', new THREE.BufferAttribute(ins, 3)); this.inMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); const inside = new THREE.Mesh(gi, this.inMat);
    this.group = new THREE.Group(); this.group.add(skin, inside); this.geos = [g, gi]; for (const m of [skin, inside]) { m.frustumCulled = false; }
    if (!low) { this.K = new Float32Array(N * 3); const gk = geo(), k = new THREE.BufferAttribute(this.K, 3); k.usage = THREE.DynamicDrawUsage; this.ink = k; gk.setAttribute('position', k); this.inkMat = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide }); const m = new THREE.Mesh(gk, this.inkMat); m.frustumCulled = false; this.group.add(m); this.geos.push(gk); }
    this.aim(); this.P.set(this.T); this.finish(); }
  aim() { const { T, w, lump } = this, t = this.t, [lx, lz] = this.lean, q = this.squash;
    for (let j = 0; j <= NV; j++) { let r = 0, y = 0; for (const k in w) if (w[k]) { r += S[k][j][0] * w[k]; y += S[k][j][1] * w[k]; } const f = j / NV, belly = Math.sin(clamp(f * 1.35) * Math.PI);
      r *= 1 + .012 * Math.sin(t * 1.7) * belly + q * .32 * Math.sin(clamp(f * 1.2) * Math.PI); y *= 1 - q; const s = clamp(y / .9) ** 1.5, loose = clamp(1 - (w.open + w.gape) * .55), pl = (j >= NECK ? .1 + .13 * clamp((j - NECK) / 4) : .17 * clamp((j - 6) / 6)) * loose, flute = j > NECK + 2 ? .028 * (j - NECK - 2) / 4 : 0;
      if (this.swell) { const d = (y + this.lift - this.swell.y) / this.swell.h; r = Math.max(r, this.swell.r * Math.exp(-d * d)); }
      for (let i = 0; i <= NU; i++) { const n = j * (NU + 1) + i, a = i / NU * TAU + this.twist * f; let R = r * lump[n] * (1 + pl * Math.cos(9 * a + j * .12)), yy = y + flute * Math.cos(9 * a + 1.2);
        for (const b of this.bulge) { let d = Math.abs(a - b.a); d = Math.min(d, TAU - d) * r / .42; R += b.k * Math.exp(-(d * d * 5.5 + (j - b.j) ** 2 * .16)); }
        const x = Math.sin(a) * R, z = Math.cos(a) * R; T[n * 3] = x + lx * s; T[n * 3 + 1] = Math.max(.004, yy - (lx * x + lz * z) * s * 1.5 - (lx * lx + lz * lz) * s * .5) + this.lift; T[n * 3 + 2] = z + lz * s; } } }
  /* everything near point p is pushed along v */
  push(p, v, rad = .25) { const { P, V } = this; for (let n = 0; n < N; n++) { const dx = P[n * 3] - p[0], dy = P[n * 3 + 1] - p[1], dz = P[n * 3 + 2] - p[2], k = Math.exp(-(dx * dx + dy * dy + dz * dz) / (rad * rad)); if (k > .01) for (let c = 0; c < 3; c++) V[n * 3 + c] += v[c] * k; } }
  ripple(v, from = 0, to = NV) { for (let j = from; j <= to; j++) for (let i = 0; i <= NU; i++) { const n = (j * (NU + 1) + i) * 3, a = i / NU * TAU; this.V[n] += Math.sin(a) * v; this.V[n + 2] += Math.cos(a) * v; } }
  tick(dt) { this.t += dt; this.aim(); const { P, V, T, D } = this, st = Math.max(1, Math.ceil(dt / .0085)), h = dt / st, R = NU + 1;
    for (let s = 0; s < st; s++) { for (let n = 0; n < N * 3; n++) D[n] = P[n] - T[n];
      for (let j = 0; j <= NV; j++) { const f = j / NV, kt = 210 - 135 * f, c = Math.exp(-(9.5 - 4 * f) * h); for (let i = 0; i < NU; i++) { const n = j * R + i, l = j * R + (i + NU - 1) % NU, r = j * R + (i + 1) % NU, u = (j < NV ? j + 1 : j) * R + i, d = (j ? j - 1 : j) * R + i;
          for (let q = 0; q < 3; q++) { const m = n * 3 + q, o = D[m], a = -kt * o + 900 * ((D[l * 3 + q] + D[r * 3 + q] + D[u * 3 + q] + D[d * 3 + q]) * .25 - o); V[m] = (V[m] + a * h) * c; P[m] += V[m] * h; }
          if (P[n * 3 + 1] < .004) { P[n * 3 + 1] = .004; if (V[n * 3 + 1] < 0) V[n * 3 + 1] = 0; } }
        const e = (j * R + NU) * 3, b = j * R * 3; for (let q = 0; q < 3; q++) { P[e + q] = P[b + q]; V[e + q] = V[b + q]; } } }
    this.finish(); }
  finish() { const { P, nor, K } = this, R = NU + 1; for (let q = 0; q < 3; q++) { let s = 0; for (let i = 0; i < NU; i++) s += P[i * 3 + q]; for (let i = 0; i <= NU; i++) P[i * 3 + q] = s / NU; }
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const n = (j * R + i) * 3, l = (j * R + (i + NU - 1) % NU) * 3, r = (j * R + (i % NU + 1) % NU) * 3, u = ((j < NV ? j + 1 : j) * R + i) * 3, d = ((j ? j - 1 : j) * R + i) * 3;
      const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const L = Math.hypot(x, y, z); if (L < 1e-9 || !j) { x = 0; y = -1; z = 0; } else { x /= L; y /= L; z /= L; }
      nor[n] = x; nor[n + 1] = y; nor[n + 2] = z; if (K) { K[n] = P[n] + x * .009; K[n + 1] = P[n + 1] + y * .009; K[n + 2] = P[n + 2] + z * .009; } }
    this.pos.needsUpdate = this.nrm.needsUpdate = true; if (this.ink) this.ink.needsUpdate = true; }
  /* a point of the cloth, o metres off its face. a = turns from the front */
  at(out, turn, j, o = 0) { const u = ((turn % 1) + 1) % 1 * NU, i = Math.floor(u), f = u - i, j0 = Math.floor(j), g = j - j0, R = NU + 1, q = [[j0 * R + i, (1 - f) * (1 - g)], [j0 * R + i + 1, f * (1 - g)]]; if (g) q.push([(j0 + 1) * R + i, (1 - f) * g], [(j0 + 1) * R + i + 1, f * g]); out.set(0, 0, 0); for (const [n, w] of q) { out.x += (this.P[n * 3] + this.nor[n * 3] * o) * w; out.y += (this.P[n * 3 + 1] + this.nor[n * 3 + 1] * o) * w; out.z += (this.P[n * 3 + 2] + this.nor[n * 3 + 2] * o) * w; } return out; }
  middle(out, j) { out.set(0, 0, 0); for (let i = 0; i < NU; i++) { const n = (j * (NU + 1) + i) * 3; out.x += this.P[n]; out.y += this.P[n + 1]; out.z += this.P[n + 2]; } return out.multiplyScalar(1 / NU); }
  reset() { this.w = { sit: 1, open: 0, float: 0, tall: 0, gape: 0 }; this.lean = [0, 0]; this.lift = this.squash = this.twist = 0; this.bulge = []; this.V.fill(0); this.aim(); this.P.set(this.T); this.finish(); }
  dispose() { for (const g of this.geos) g.dispose(); this.inMat.dispose(); this.inkMat && this.inkMat.dispose(); } }
