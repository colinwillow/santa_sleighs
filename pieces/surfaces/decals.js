// DECALS: signs, graffiti, stains, cracks, prints. all decals of one place are ONE draw. How to: docs/areas/surfaces.md
//   import { Decals, decalsReady } from '../../surfaces/decals.js';   await decalsReady();
//   const d = new Decals(); d.put('mine', { at: [0, 1.4, .1], w: 1.2, spin: .1 }).put('oil', { at: [1, 0, 1], on: [0, 1, 0] }).walk([[0, 3], [0, 0]]); root.add(d.mesh());
import { THREE, mat, tex } from '../_kit/kit.js';
import { HOT } from './surfaces.js';
import { UV } from './decals_uv.js';
export const DECALS = Object.keys(UV);
/* usual width in metres; anything not named here: .8 */
const WIDE = { badge: .8, beGood: 1.1, bellRight: 1, thisWayUp: 1, mindElves: 1, mitten: .8, mine: 1.3, noCarols: 1.3, framed: 1.3, santaOwes: 1.4, soot: .5, rustRun: .45, scorch: 1.1, cracks: 1.2, dent: .3, claws: .7, bootL: .17, bootR: .17, hops: 1, wax: .3, hand: .3, crumbs: .4, milk: .5,
  icePuddle: 1.8, icePuddle2: 1.8, slushPatch: 1.8, meltwater: 1.8, meltCobbles: 1.9, meltGrass: 1.9, sled: .85, tyres: 1.5, plough: .9, hooves: .45, snowAngel: 1.7, twigs: .8, coalBits: .8, scraps: .8 };
const URLS = [new URL('./decals.webp', import.meta.url).href, new URL('./prints.webp', import.meta.url).href], M = [], got = [];
const one = k => got[k] ||= new Promise(done => { const t = tex(URLS[k]), go = () => t.image && t.image.complete !== false && (t.image.width || t.image.naturalWidth) ? done() : setTimeout(go, 30); go(); setTimeout(done, 15000); });
/* decalsReady() = signs and marks; decalsReady('prints') = the ground ones as well */
export const decalsReady = p => Promise.all(p ? [one(0), one(1)] : [one(0)]);
function decalMat(k) { if (M[k]) return M[k]; const m = M[k] = new THREE.MeshToonMaterial({ map: tex(URLS[k]), gradientMap: mat().gradientMap, vertexColors: true, transparent: true, depthWrite: false, alphaTest: .03, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; diffuseColor.a *= vColor.a > 1.5 ? vColor.a - 2. : vColor.a;
      if (vColor.a > 1.5) { float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); diffuseColor.rgb = mix(vec3(.62, .58, .66), diffuseColor.rgb, smoothstep(.05, .16, hi)); }`);
    q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .16;' + HOT); }; m.customProgramCacheKey = () => 'decal'; return m; }
export class Decals {
  /* y: (x, z) => height of the ground, so prints and puddles lie on it (ground().y does it) */
  constructor({ y = null } = {}) { this.y = y; this.s = [0, 1].map(() => ({ p: [], n: [], u: [], c: [] })); this.k = 0; }
  /* at: the middle, ON the surface. on: which way that surface looks ([0,0,1] a front wall, [0,1,0] the ground). spin: turned by, radians. w: width in metres. tint, alpha, lift (metres off the surface). chalk: true = the black strokes become pale ash, for dark walls */
  put(name, { at = [0, 0, 0], on = [0, 0, 1], spin = 0, w = WIDE[name] ?? .8, flip = false, tint = 0xffffff, alpha = 1, chalk = false, lift = .008 } = {}) {
    const r = UV[name]; if (!r) throw new Error('decals: none called ' + name + '. There are: ' + DECALS.join(', '));
    const N = new THREE.Vector3(...on).normalize(), Y = Math.abs(N.y) > .9 ? new THREE.Vector3(0, 0, -Math.sign(N.y)) : new THREE.Vector3(0, 1, 0), X = Y.clone().cross(N).normalize(); Y.copy(N).cross(X); X.applyAxisAngle(N, spin); Y.applyAxisAngle(N, spin);
    const h = w / r[4] / 2, c = new THREE.Color(tint), O = new THREE.Vector3(...at).addScaledVector(N, lift + this.k++ / 3 * .0004), u0 = flip ? r[2] : r[0], u1 = flip ? r[0] : r[2], drape = this.y && N.y > .9, n = drape ? Math.max(1, Math.min(6, Math.ceil(w / .4))) : 1, C4 = [c.r, c.g, c.b, chalk ? alpha + 2 : alpha];
    const V = (i, j) => { const x = i / n * 2 - 1, y = j / n * 2 - 1, q = O.clone().addScaledVector(X, x * w / 2).addScaledVector(Y, y * h); if (drape) q.y = this.y(q.x, q.z) + (q.y - at[1]) + .012; return [q, u0 + (u1 - u0) * i / n, r[1] + (r[3] - r[1]) * j / n]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.quad(r[5], V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1), N, C4);
    return this; }
  quad(k, a, b, c, d, N, col) { const o = this.s[k]; for (const [q, u, v] of [a, b, c, a, c, d]) { o.p.push(q.x, q.y, q.z); o.n.push(N.x, N.y, N.z); o.u.push(u, v); o.c.push(...col); } }
  /* a track along a path on the ground, bends smoothly: 'sled', 'tyres', 'plough'. [[x, z], ...] */
  track(name, path, { y = 0, w = WIDE[name], alpha = 1 } = {}) { const r = UV[name], c = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(p[0], 0, p[1]))), T = w / r[4], reps = Math.max(1, Math.round(c.getLength() / T)), sub = Math.max(2, Math.ceil(T / .3)), n = reps * sub, up = new THREE.Vector3(0, 1, 0), pts = c.getSpacedPoints(n), lift = .012 + this.k++ / 3 * .0004;
    const V = (i, s, v) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, q = new THREE.Vector3(pts[i].x - (b.z - a.z) / l * s * w / 2, 0, pts[i].z + (b.x - a.x) / l * s * w / 2); q.y = (this.y ? this.y(q.x, q.z) : y) + lift; return [q, s < 0 ? r[0] : r[2], r[1] + (r[3] - r[1]) * v]; };
    for (let i = 0; i < n; i++) { const a = i % sub / sub, b = a + 1 / sub, f = t => [1, 1, 1, alpha * Math.min(1, t / 2, (n - t) / 2)]; this.quad(r[5], V(i, -1, a), V(i, 1, a), V(i + 1, 1, b), V(i + 1, -1, b), up, f(i + .5)); } return this; }
  /* boot prints along a path on the ground: [[x, z], [x, z], ...] */
  walk(path, { y = 0, step = .55, wide = .13, w } = {}) { let left = 0, k = 0; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let s = left;
      for (; s <= L; s += step) { const o = k++ % 2 ? 1 : -1; this.put(o < 0 ? 'bootL' : 'bootR', { at: [ax + dx * s - dz * o * wide, y, az + dz * s + dx * o * wide], on: [0, 1, 0], spin: Math.atan2(-dx, -dz), w }); } left = s - L; } return this; }
  mesh() { const g = new THREE.BufferGeometry(), on = [0, 1].filter(k => this.s[k].p.length), a = (n, f, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(on.flatMap(q => this.s[q][f]), k)); a('position', 'p', 3); a('normal', 'n', 3); a('uv', 'u', 2); a('color', 'c', 4); g.computeBoundingSphere();
    let at = 0; if (on.length > 1) on.forEach((q, i) => { const n = this.s[q].p.length / 3; g.addGroup(at, n, i); at += n; }); const ms = on.map(decalMat), m = new THREE.Mesh(g, ms.length > 1 ? ms : ms[0]); m.receiveShadow = true; m.renderOrder = 1; m.raycast = () => {}; return m; } }
