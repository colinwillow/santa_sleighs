// SNOW GROUND on the 6 m grid: a little map in letters becomes one mesh, one draw, with real ploughed edges. How to: docs/areas/surfaces.md
//   import { ground } from '../../surfaces/ground.js'; import { ready } from '../../surfaces/surfaces.js';   await ready('ground');
//   const g = ground({ map: ['. # .', '# # o', '. # .'] }); root.add(g.mesh);   g.y(x, z) = height there
// Letters (one per 6 x 6 m): . deep snow   # street (joins its neighbours, runs out at the edge of the map)   + cobbled square   = paved square   o frozen pond   t trodden   s slush   g winter grass   m mud
import { THREE, mat } from '../_kit/kit.js';
import { where, sheetTexture } from './surfaces.js';
export const GRID = 6, UP = .115;      // everything lies this much higher, so that the lowest ground (ice) is just above 0 and a street at about .04
/* s: surface. dip: metres it lies lower. ridge: height of the snow pushed up along its edge */
const KIND = { '#': { s: 'street', dip: .07, ridge: .42 }, '+': { s: 'cobbles', dip: .05, ridge: .13 }, '=': { s: 'slabs', dip: .05, ridge: .13 }, o: { s: 'rink', dip: .1, ridge: .24 }, t: { s: 'trodden', dip: .05, ridge: .03 }, s: { s: 'slush', dip: .06, ridge: .05 }, g: { s: 'winterGrass', dip: .02, ridge: .02 }, m: { s: 'mud', dip: .05, ridge: .06 } };
const wave = (x, z) => { const k = Math.PI * 2 / GRID; return (Math.sin(x * k + 1.3) * Math.cos(z * k) + Math.sin(x * k * 2 - z * k + .7) * .5 + Math.cos(z * k * 3 + x * k) * .28) / 1.78; };       // repeats every 6 m: chunks made apart still meet
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/* metres inside a layer (minus = outside) */
function inside(l, x, z) { let d = -99; for (const p of l.paths || []) for (let i = 1; i < p.length; i++) d = Math.max(d, l.w / 2 - seg(x, z, p[i - 1], p[i])); for (const [x0, z0, x1, z1] of l.boxes || []) { const a = Math.min(x - x0, x1 - x), b = Math.min(z - z0, z1 - z); d = Math.max(d, a < 0 && b < 0 ? -Math.hypot(a, b) : Math.min(a, b)); }
  for (const [cx, cz, r, rz = r] of l.blobs || []) { const a = Math.atan2(z - cz, x - cx), q = 1 + Math.sin(a * 2 + cx) * .07 + Math.sin(a * 3 + cz) * .06; d = Math.max(d, (1 - Math.hypot((x - cx) / r, (z - cz) / rz) / q) * Math.min(r, rz)); } return d; }
/* map: rows of letters, or null. lay: your own layers on top, in metres from the middle: { s: 'trodden', paths: [[[x, z], [x, z]]], w: 1.4 } | { s, blobs: [[x, z, r]] } | { s, boxes: [[x0, z0, x1, z1]] }, + dip, ridge.
   size: [cells x, cells z] without a map. origin: where the middle lies in the world (metres), so that chunks meet. wide: of the street. bumps: height of the drifts */
export function ground({ map = null, size = [1, 1], lay = [], base = 'powder', wide = 4.4, bumps = .07, origin = [0, 0], step = .375 } = {}) {
  const rows = map && map.map(r => r.replace(/\s+/g, '').split('')), nx = rows ? Math.max(...rows.map(r => r.length)) : size[0], nz = rows ? rows.length : size[1], G = GRID, at = (i, j) => (rows && rows[j] && rows[j][i]) || '', L = [], cx = i => (i - (nx - 1) / 2) * G, cz = j => (j - (nz - 1) / 2) * G;
  if (rows) for (const k of ['g', 'm', 't', 's', '=', '+', 'o', '#']) { const l = { ...KIND[k], w: wide, paths: [], boxes: [], blobs: [] }; let any = false;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (at(i, j) === k) { any = true; const x = cx(i), z = cz(j), same = (a, b) => at(a, b) === k;
      if (k === '#') { const out = (a, b, a2, b2) => same(a, b) || (at(a, b) === '' && same(a2, b2)) || '+='.includes(at(a, b) || '-'), n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([p, q]) => out(i + p, j + q, i - p, j - q)); for (const [p, q] of n) l.paths.push([[x, z], [x + p * G * .56, z + q * G * .56]]); if (!n.length) l.paths.push([[x, z - .1], [x, z + .1]]); }
      else if ('+='.includes(k)) l.boxes.push([x - (same(i - 1, j) ? 4 : 2.7), z - (same(i, j - 1) ? 4 : 2.7), x + (same(i + 1, j) ? 4 : 2.7), z + (same(i, j + 1) ? 4 : 2.7)]);
      else { l.blobs.push([x, z, 2.75]); for (const [p, q] of [[1, 0], [0, 1]]) if (same(i + p, j + q)) l.blobs.push([x + p * 3, z + q * 3, p ? 3 : 2.5, q ? 3 : 2.5]); } }
    if (any) L.push(l); }
  for (const l of lay) L.push({ dip: .04, ridge: .05, w: 1.5, ...l }); for (const l of L) { l.c = where(l.s); if (!l.c || l.c.sheet !== 'ground') throw new Error('ground: ' + l.s + ' is not on the ground sheet'); }
  const D = (x, z) => { const n = wave((z + origin[1]) * 2 + 1, (x + origin[0]) * 2) * .22; return L.map(l => inside(l, x, z) + (l.s === 'slabs' ? n * .3 : n)); }, H = (x, z, d) => { const n = wave(x + origin[0], z + origin[1]); const lump = wave((x + origin[0]) * 3 + n, (z + origin[1]) * 3); let h = n * bumps, open = 1, r = 0; L.forEach((l, i) => { const q = Math.min(1, Math.max(0, d[i] / .5 + .35)); h = h * (1 - q) - l.dip * q; r *= 1 - q; open *= 1 - q; const e = (d[i] + .42) / .42; r = Math.max(r, l.ridge * Math.exp(-e * e) * (.75 + lump * .6)); }); return h + r + UP; };
  const y = (x, z) => H(x, z, D(x, z)), NX = Math.round(nx * G / step), NZ = Math.round(nz * G / step), X0 = -nx * G / 2, Z0 = -nz * G / 2, W = NX + 1, ds = [], hs = new Float32Array(W * (NZ + 1));
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * step, z = Z0 + j * step, d = D(x, z); ds.push(d); hs[j * W + i] = H(x, z, d); }
  const n = NX * NZ * 6, P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Float32Array(n * 2), K = new Float32Array(n * 2), U = new Float32Array(n * 4), bm = where(base).m, nv = new THREE.Vector3(); let o = 0;
  const put = (i, j, a, b) => { const v = j * W + i, x = X0 + i * step, z = Z0 + j * step, e = .15; P.set([x, hs[v], z], o * 3); nv.set(y(x - e, z) - y(x + e, z), e * 2, y(x, z - e) - y(x, z + e)).normalize(); N.set([nv.x, nv.y, nv.z], o * 3); const w = q => q < 0 ? 0 : Math.min(1, Math.max(0, .5 + ds[v][q] / 1.4)), l = q => q < 0 ? 0 : L[q].c.layer, m = q => q < 0 ? bm : L[q].c.m, wx = x + origin[0], wz = -z - origin[1];
    I.set([l(a), l(b)], o * 2); K.set([w(a), w(b)], o * 2); U.set([wx / m(a), wz / m(a), wx / m(b), wz / m(b)], o * 4); o++; };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) for (const t of (i + j) % 2 ? [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]] : [[[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 1], [1, 0]]]) {
    const near = []; for (let q = 0; q < L.length; q++) if (Math.max(...t.map(([p, r]) => ds[(j + r) * W + i + p][q])) > -.75) near.push(q); const b = near.length ? near[near.length - 1] : -1, a = near.length > 1 ? near[near.length - 2] : -1; for (const [p, r] of t) put(i + p, j + r, a, b); }
  const g = new THREE.BufferGeometry(); for (const [k, v, c] of [['position', P, 3], ['normal', N, 3], ['gLay', I, 2], ['gWet', K, 2], ['gUv', U, 4]]) g.setAttribute(k, new THREE.BufferAttribute(v, c)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, groundMat(base)); m.receiveShadow = true; m.name = 'ground'; return { mesh: m, y, size: [nx * G, nz * G] }; }
const mats = new Map();
function groundMat(base) { if (mats.has(base)) return mats.get(base); const w = where(base), m = new THREE.MeshToonMaterial({ gradientMap: mat().gradientMap }), T = { value: sheetTexture('ground') }, tr = where('trodden').layer;
  m.onBeforeCompile = q => { q.uniforms.uG = T;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 gLay, gWet; attribute vec4 gUv; varying vec2 vL, vW, vP; varying vec4 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = gLay; vW = gWet; vU = gUv; vP = position.xz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uG; varying vec2 vL, vW, vP; varying vec4 vU;
      vec3 over(vec3 c, float l, vec2 u, float w, float n) { float a = w + (n - .5) * .34; vec3 t = texture(uG, vec3(u, floor(l + .5))).rgb;
        c *= 1. - .3 * smoothstep(.4, .5, a); c = mix(c, t * mix(.62, 1., smoothstep(.5, .62, a)), smoothstep(.49, .515, a)); return c; }`).replace('#include <map_fragment>', `
      float n0 = texture(uG, vec3(vP * .21, ${tr}.)).g, n1 = texture(uG, vec3(vP.yx * .067 + .31, 0.)).g, nn = clamp((n0 - .33) * 1.6 + .5, 0., 1.);
      vec3 gc = texture(uG, vec3(vec2(vP.x, -vP.y) / ${w.m.toFixed(2)}, ${w.layer}.)).rgb;
      if (vW.x > .01) gc = over(gc, vL.x, vU.xy, vW.x, nn); if (vW.y > .01) gc = over(gc, vL.y, vU.zw, vW.y, nn);
      diffuseColor.rgb *= gc * (.8 + .45 * n1);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .16;'); };
  m.customProgramCacheKey = () => 'ground' + base; mats.set(base, m); return m; }
