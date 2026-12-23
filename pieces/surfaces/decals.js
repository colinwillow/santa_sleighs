// DECALS: signs, graffiti, stains, cracks, prints. All decals of one place are ONE draw. How to: docs/areas/surfaces.md
//   import { Decals, decalsReady } from '../../surfaces/decals.js';   await decalsReady();
//   const d = new Decals(); d.put('mine', { at: [0, 1.4, .1], w: 1.2, spin: .1 }).put('oil', { at: [1, 0, 1], on: [0, 1, 0] }).walk([[0, 3], [0, 0]]); root.add(d.mesh());
import { THREE, mat, tex } from '../_kit/kit.js';
import { HOT } from './surfaces.js';
import { UV } from './decals_uv.js';
export const DECALS = Object.keys(UV);
/* usual width in metres; anything not named here: .8 */
const WIDE = { badge: .8, beGood: 1.1, bellRight: 1, thisWayUp: 1, mindElves: 1, mitten: .8, mine: 1.3, noCarols: 1.3, framed: 1.3, santaOwes: 1.4, soot: .5, rustRun: .45, scorch: 1.1, cracks: 1.2, dent: .3, claws: .7, bootL: .17, bootR: .17, hops: 1, wax: .3, hand: .3, crumbs: .4, milk: .5 };
let map = null, M = null, got = null;
const sheet = () => map ||= tex(new URL('./decals.webp', import.meta.url).href);
export const decalsReady = () => got ||= new Promise(done => { const t = sheet(), go = () => t.image && t.image.complete !== false && (t.image.width || t.image.naturalWidth) ? done() : setTimeout(go, 30); go(); setTimeout(done, 15000); });
function decalMat() { if (M) return M; M = new THREE.MeshToonMaterial({ map: sheet(), gradientMap: mat().gradientMap, vertexColors: true, transparent: true, depthWrite: false, alphaTest: .03, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; diffuseColor.a *= vColor.a > 1.5 ? vColor.a - 2. : vColor.a;
      if (vColor.a > 1.5) { float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); diffuseColor.rgb = mix(vec3(.62, .58, .66), diffuseColor.rgb, smoothstep(.05, .16, hi)); }`);
    q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .16;' + HOT); }; M.customProgramCacheKey = () => 'decal'; return M; }
export class Decals {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  /* at: the middle, ON the surface. on: which way that surface looks ([0,0,1] a front wall, [0,1,0] the ground). spin: turned by, radians. w: width in metres. tint, alpha, lift (metres off the surface). chalk: true = the black strokes become pale ash, for dark walls */
  put(name, { at = [0, 0, 0], on = [0, 0, 1], spin = 0, w = WIDE[name] ?? .8, flip = false, tint = 0xffffff, alpha = 1, chalk = false, lift = .008 } = {}) {
    const r = UV[name]; if (!r) throw new Error('decals: none called ' + name + '. There are: ' + DECALS.join(', '));
    const N = new THREE.Vector3(...on).normalize(), Y = Math.abs(N.y) > .9 ? new THREE.Vector3(0, 0, -Math.sign(N.y)) : new THREE.Vector3(0, 1, 0), X = Y.clone().cross(N).normalize(); Y.copy(N).cross(X); X.applyAxisAngle(N, spin); Y.applyAxisAngle(N, spin);
    const h = w / r[4] / 2, c = new THREE.Color(tint), O = new THREE.Vector3(...at).addScaledVector(N, lift + this.p.length / 18 * .0004), u0 = flip ? r[2] : r[0], u1 = flip ? r[0] : r[2];
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const q = O.clone().addScaledVector(X, x * w / 2).addScaledVector(Y, y * h); this.p.push(q.x, q.y, q.z); this.n.push(N.x, N.y, N.z); this.u.push(x < 0 ? u0 : u1, y < 0 ? r[1] : r[3]); this.c.push(c.r, c.g, c.b, chalk ? alpha + 2 : alpha); }
    return this; }
  /* boot prints along a path on the ground: [[x, z], [x, z], ...] */
  walk(path, { y = 0, step = .55, wide = .13, w } = {}) { let left = 0, k = 0; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let s = left;
      for (; s <= L; s += step) { const o = k++ % 2 ? 1 : -1; this.put(o < 0 ? 'bootL' : 'bootR', { at: [ax + dx * s - dz * o * wide, y, az + dz * s + dx * o * wide], on: [0, 1, 0], spin: Math.atan2(-dx, -dz), w }); } left = s - L; } return this; }
  mesh() { const g = new THREE.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); a('position', this.p, 3); a('normal', this.n, 3); a('uv', this.u, 2); a('color', this.c, 4); g.computeBoundingSphere(); const m = new THREE.Mesh(g, decalMat()); m.receiveShadow = true; m.renderOrder = 1; m.raycast = () => {}; return m; } }
