// PAINTED SURFACES: every shape gets a painted, tiling surface; everything in one build is one draw. Owner: the SURFACES worker. How to: docs/areas/surfaces.md
//   import { Painted, ready } from '../../surfaces/surfaces.js';   await ready();
//   const b = new Painted(); b.box(4, 3, .2, 'planksRed', { at: [0, 1.5, 0] }).box(.2, 3, .2, 'timber').ball(.2, C.brass); root.add(b.mesh({ snow: 1 }));
import { THREE, Build, mergeGeometries, mat, inkHull } from '../_kit/kit.js';

/* ---- the sheets. name: [metres one tile covers, boards in a tile (0 = not boards), mean colour: seen until the picture is there] */
export const SHEETS = {
  main: { url: new URL('./main.webp', import.meta.url).href, cells: {
    planksRed: [1.4, 5, 0x8f2f30], planksPine: [1.4, 5, 0x5a5a3c], planksCream: [1.4, 5, 0xccaa9a], timber: [1.1, 3, 0x945538],
    brick: [1.7, 0, 0x8f5663], stone: [2.2, 0, 0x7d6681], shingles: [1.8, 0, 0x794c51], gingerbread: [1.6, 0, 0xbb765a],
    snow: [3, 0, 0xafa6e9], brass: [1.2, 0, 0xa76e37], tin: [1.3, 0, 0x7f767f], iron: [1.3, 0, 0x5f5159],
    quilt: [1.1, 0, 0x8d5b4a], velvet: [1.6, 0, 0x7f3135], paperStar: [.55, 0, 0xa05148], paperBell: [.8, 0, 0x695531],
    paperStripe: [.6, 0, 0xc08b72], ice: [3, 0, 0x7297a5], candy: [.5, 0, 0xc08b72], paint: [1.6, 0, 0xe8e8e8] } },
  naughty: { url: new URL('./naughty.webp', import.meta.url).href, hot: true, cells: {
    scorched: [1.3, 4, 0x5d4242], rust: [1.4, 0, 0x754642], tornPaper: [1.6, 0, 0x9a685a], coal: [1.3, 0, 0x58506a], slag: [2, 0, 0x655e5e],
    sootBrick: [1.7, 0, 0x6e5155], corrugated: [1.5, 0, 0x7a6662], bodge: [1.5, 5, 0x825c4a], dirtySnow: [2.4, 0, 0x988fbb] } },
  indoor: { url: new URL('./indoor.webp', import.meta.url).href, cells: {
    wallPine: [1.1, 0, 0x6c6342], wallBerry: [1.1, 0, 0x974938], floorboards: [1.3, 5, 0x854627], tiles: [1.4, 0, 0xa58968], knit: [.7, 0, 0x935d4c],
    rug: [1.4, 0, 0x894f34], tartan: [1, 0, 0x724b35], plaster: [2.4, 0, 0xdfb593], panels: [1.3, 0, 0x774027] } },
  ground: { url: new URL('./ground.webp', import.meta.url).href, cells: {
    powder: [5, 0, 0xb6aeeb], trodden: [3.2, 0, 0x9998dd], slush: [3.6, 0, 0x7d6c95], cobbles: [2.4, 0, 0x7e6d99], street: [4.5, 0, 0x5a5d86],
    rink: [4.5, 0, 0x80a2bc], slabs: [2.4, 0, 0x877498], mud: [2.8, 0, 0x6a546a], winterGrass: [2.6, 0, 0x9c97be] } },
  toys: { url: new URL('./toys.webp', import.meta.url).href, cells: {
    timber: [1.1, 3, 0x945538], planksRed: [1.4, 5, 0x8f2f30], brass: [1.2, 0, 0xa76e37], iron: [1.3, 0, 0x5f5159], candy: [.5, 0, 0xc08b72], paint: [1.6, 0, 0xe8e8e8], snow: [3, 0, 0xafa6e9], stone: [2.2, 0, 0x7d6681], ice: [3, 0, 0x7297a5],
    brassPlain: [.6, 0, 0xbf7e3a], ironPlain: [.7, 0, 0x534c5a], harlequin: [.8, 0, 0xa56f53], drum: [1, 0, 0x955c44], moon: [.8, 0, 0x8c675b], uniform: [.9, 0, 0x9b5e48], cookie: [.9, 0, 0xb45923], gift: [1.5, 0, 0x6f5650], enamel: [1.2, 0, 0xdec6b1],
    garland: [.8, 0, 0x655f51], puffy: [1.2, 0, 0xc4adb4] } } };
const COLS = 4, CELL = 512, WHERE = {}, live = new Map();
for (const [s, d] of Object.entries(SHEETS)) Object.keys(d.cells).forEach((n, i) => { const w = { sheet: s, layer: i, m: d.cells[n][0], rows: d.cells[n][1] }; WHERE[n] ||= w; WHERE[s + '.' + n] = w; });
export const NAMES = Object.keys(WHERE).filter(n => !n.includes('.')), where = n => WHERE[n], sheetTexture = n => sheet(n).t;

/* ---- one texture array per sheet: real repeat and real mips, no bleeding. Loaded once, on first use */
function sheet(name) {
  if (live.has(name)) return live.get(name);
  const d = SHEETS[name], cols = Object.values(d.cells), n = cols.length, a = new Uint8Array(n * 4); cols.forEach((c, i) => a.set([c[2] >> 16, c[2] >> 8 & 255, c[2] & 255, 255], i * 4));
  const t = new THREE.DataArrayTexture(a, 1, 1, n), e = { t, ready: null }; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; live.set(name, e);
  e.ready = new Promise(done => { const im = new Image(); im.onerror = () => { console.warn('surfaces: no', d.url); done(); }; im.onload = () => {
    const S = low ? CELL / 2 : CELL, c = document.createElement('canvas'), px = new Uint8Array(S * S * 4 * n); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, S);
    for (let i = 0; i < n; i++) { x.drawImage(im, i % COLS * CELL, Math.floor(i / COLS) * CELL, CELL, CELL, 0, 0, S, S); px.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); }
    t.dispose(); t.image = { data: px, width: S, height: S, depth: n }; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = low ? 1 : 4; t.needsUpdate = true; done(); }; im.src = d.url; });
  return e; }
let low = false;
/* await ready() in make(): the picture is there on the first frame. ready('main', 'naughty') for more sheets. { low: true } = half size (7 MB instead of 28), the first call decides */
export const ready = (...a) => { const o = typeof a[a.length - 1] === 'object' ? a.pop() : null; if (o && o.low) low = true; return Promise.all((a.length ? a : ['main']).map(n => sheet(n).ready)); };

/* sour mint paint and slag shine by themselves */
export const HOT = '\n totalEmissiveRadiance += diffuseColor.rgb * vec3(.35, .8, .5) * smoothstep(.1, .35, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));';
/* ---- one material per (sheet, self, snow, side). snow 0..1.5: snow lies on whatever looks up in the world, with a ragged edge */
const mats = new Map();
export function surfaceMat({ sheet: s = 'main', self = .16, snow = 0, side = THREE.FrontSide } = {}) {
  const k = [s, self, snow, side].join(); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshToonMaterial({ gradientMap: mat().gradientMap, vertexColors: true, side }), T = { value: sheet(s).t }, M = { value: sheet('main').t };
  m.onBeforeCompile = q => { q.uniforms.uSurf = T; if (snow) q.uniforms.uMain = M;
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
      attribute float surf, lit; varying vec2 vSuv; varying float vLay, vLit; varying vec3 vSp; varying float vUp;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vSuv = uv; vLay = surf; vLit = lit; vSp = position; vec3 nUp = normal;
      #ifdef USE_INSTANCING
        nUp = mat3(instanceMatrix) * nUp;
      #endif
      vUp = normalize(mat3(modelMatrix) * nUp).y;`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2DArray uSurf; varying vec2 vSuv; varying float vLay, vLit; varying vec3 vSp; varying float vUp; ${snow ? 'uniform sampler2DArray uMain;' : ''}`).replace('#include <map_fragment>', `
      diffuseColor.rgb *= texture(uSurf, vec3(vSuv, floor(vLay + .5))).rgb;
      ${snow ? `{ vec3 sn = texture(uMain, vec3((vSp.xz + vSp.y * vec2(.31, .23)) * .4, ${WHERE.snow.layer}.)).rgb; vec2 sp = vSp.xz + vSp.y * vec2(.31, .23); float r = texture(uMain, vec3(sp * .17, ${WHERE.paint.layer}.)).r * .6 + texture(uMain, vec3(sp.yx * .55, ${WHERE.paint.layer}.)).r * .4 - (dot(diffuseColor.rgb, vec3(.33)) - .15) * .12;
        float a = (vLay - floor(vLay + .5) > .1 ? -9. : vUp) - ${(1 - snow * .45).toFixed(3)} + (r - .8) * 1.3; diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .35 * smoothstep(-.12, 0., a)), sn * 1.25, smoothstep(0., .05, a)); }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (${self.toFixed(3)} + vLit);${SHEETS[s].hot ? HOT : ''}`); };
  m.customProgramCacheKey = () => 'surf' + self + ',' + snow + (SHEETS[s].hot ? 'h' : ''); mats.set(k, m); return m; }

/* ---- how a surface is laid on a shape: metres, not 0..1. Faces next to each other in one build run on. Boards follow the long side of a beam; a thin one gets exactly one board */
const ROUND = { CylinderGeometry: 'uv', ConeGeometry: 'uv', LatheGeometry: 'uv', SphereGeometry: 'uv', TorusGeometry: 'both', TubeGeometry: 'tube' };
const V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), P = [V(), V(), V()];
export function lay(geo, name, { m = null, turn = false, snow = true, fit = 0, sheet: pick = '', at = [0, 0, 0], rot = [0, 0, 0], scale = 1, density = 1 } = {}) {
  const w = WHERE[pick + '.' + name] || WHERE[name]; if (!w) throw new Error('surfaces: no surface called ' + name + '. There are: ' + NAMES.join(', '));
  const type = ROUND[geo.type], g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, uv0 = g.attributes.uv, out = new Float32Array(n * 2), size = (m || w.m) * (m ? 1 : density), S = Array.isArray(scale) ? scale : [scale, scale, scale];
  const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), back = Q.clone().invert(), off = V().set(...at).applyQuaternion(back), up = V().set(0, 1, 0).applyQuaternion(back), hash = Math.abs(Math.sin(at[0] * 12.9 + at[1] * 78.2 + at[2] * 37.7) * 43758.5) % 1;
  const lo = V().setScalar(1e9), hi = V().setScalar(-1e9), get = (v, i) => v.set(p.getX(i) * S[0], p.getY(i) * S[1], p.getZ(i) * S[2]); for (let i = 0; i < n; i++) { get(A, i); lo.min(A); hi.max(A); } const dim = [hi.x - lo.x, hi.y - lo.y, hi.z - lo.z], el = (v, k) => v.getComponent(k);
  let su = 0, sv = 0, sa = 0; const cap = i => { get(P[0], i); get(P[1], i + 1); get(P[2], i + 2); D.crossVectors(B.subVectors(P[1], P[0]), A.subVectors(P[2], P[0])); const l = D.length(); D.normalize(); return l; };
  if (type) { for (let i = 0; i < n; i += 3) { const ar = cap(i); if (geo.type[0] === 'C' && Math.abs(D.y) > .999) continue; const a = uv0.getX(i + 1) - uv0.getX(i), b = uv0.getY(i + 1) - uv0.getY(i), c = uv0.getX(i + 2) - uv0.getX(i), d = uv0.getY(i + 2) - uv0.getY(i), de = a * d - b * c; if (Math.abs(de) < 1e-9) continue;
      B.subVectors(P[1], P[0]); A.subVectors(P[2], P[0]); su += ar * Math.hypot(B.x * d - A.x * b, B.y * d - A.y * b, B.z * d - A.z * b) / Math.abs(de); sv += ar * Math.hypot(A.x * a - B.x * c, A.y * a - B.y * c, A.z * a - B.z * c) / Math.abs(de); sa += ar; } su /= sa || 1; sv /= sa || 1; }
  const around = type === 'tube' ? sv : su, one = type ? Math.min(size, Math.max(around, size * .3)) : size, rep = fit || Math.max(1, Math.round(around / one));
  for (let i = 0; i < n; i += 3) { cap(i);
    if (type && !(geo.type[0] === 'C' && Math.abs(D.y) > .999)) { for (let j = i; j < i + 3; j++) { let r, l; if (type === 'tube') { r = uv0.getY(j) * rep; l = uv0.getX(j) * su / one; } else { r = uv0.getX(j) * rep; l = fit ? uv0.getY(j) : uv0.getY(j) * (type === 'both' ? Math.max(1, Math.round(sv / one)) : sv / one); }
        const along = (w.rows > 0 || type === 'tube') !== turn; out[j * 2] = along ? l + hash : r; out[j * 2 + 1] = along ? r : l; } continue; }
    const ax = [Math.abs(D.x), Math.abs(D.y), Math.abs(D.z)], k = ax[2] >= ax[0] - .02 && ax[2] >= ax[1] - .02 ? 2 : ax[1] >= ax[0] - .02 ? 1 : 0, sg = el(D, k) < 0 ? -1 : 1, f = [0, 1, 2].filter(q => q !== k);
    let v = Math.abs(el(up, f[0])) > .15 || Math.abs(el(up, f[1])) > .15 ? (Math.abs(el(up, f[0])) > Math.abs(el(up, f[1])) ? f[0] : f[1]) : (k === 1 ? 2 : f[1]), vs = Math.abs(el(up, v)) > .15 ? Math.sign(el(up, v)) : (k === 1 ? -sg : 1), fitv = null;
    if (w.rows) { const bw = size / w.rows, L = dim[f[0]] > dim[f[1]] ? f[0] : f[1], X = L === f[0] ? f[1] : f[0]; if (dim[X] < bw * 3.2 && dim[L] > dim[X] * 1.15) { v = X; vs = 1; } }
    let u = f[0] === v ? f[1] : f[0]; if (turn) { const q = u; u = v; v = q; vs = 1; }
    if (w.rows && dim[v] < size / w.rows * 1.45) fitv = Math.floor(hash * w.rows);
    A.set(0, 0, 0).setComponent(v, vs); B.set(0, 0, 0).setComponent(k, sg); const us = Math.sign(el(A.cross(B), u)) || 1;
    if (fit) { for (let j = i; j < i + 3; j++) { get(P[0], j); const a = (el(P[0], u) - el(lo, u)) / (dim[u] || 1), c = (el(P[0], v) - el(lo, v)) / (dim[v] || 1); out[j * 2] = us > 0 ? a : 1 - a; out[j * 2 + 1] = vs > 0 ? c : 1 - c; } continue; }
    for (let j = i; j < i + 3; j++) { get(P[0], j); const pu = (el(P[0], u) + el(off, u)) * us / size; out[j * 2] = pu + (w.rows && fitv !== null ? hash * 3.7 : 0);
      out[j * 2 + 1] = fitv !== null ? (fitv + .06 + .88 * (el(P[0], v) - el(lo, v)) / (dim[v] || 1)) / w.rows : (el(P[0], v) + el(off, v)) * vs / size; } }
  g.setAttribute('uv', new THREE.BufferAttribute(out, 2)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n).fill(w.layer + (snow ? 0 : .25)), 1)); g.userData.sheet = w.sheet; return g; }

/* ---- the kit's builder, but a colour may be a surface name. Options on top of at / rot / scale / bevel: m (metres per tile), turn (quarter turn), tint (hex over the picture), snow: false (keep this one clear), fit: 1 (the picture once over each face; on round things: this often around), lit: 2 (shines by itself). new Painted({ density: .3 }) for things in the hand */
export class Painted extends Build {
  constructor({ density = 1, sheet = '' } = {}) { super(); this.density = density; this.sheet = sheet; }
  add(geo, s = 0xffffff, o = {}) { const name = typeof s === 'string' ? s : 'paint', g = lay(geo.clone(), name, { sheet: this.sheet, ...o, density: this.density }); const lays = g.attributes.surf, from = g.userData.sheet; super.add(g, typeof s === 'string' ? o.tint ?? 0xffffff : s, o);
    if (!g.attributes.position.count) return this; const q = this.g[this.g.length - 1]; q.setAttribute('surf', lays); q.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(o.lit || 0), 1)); q.userData.sheet = from; return this; }
  geo() { const by = {}; for (const g of this.g) (by[g.userData.sheet] ||= []).push(g); this.sheets = Object.keys(by); const G = mergeGeometries(this.sheets.map(k => mergeGeometries(by[k])), this.sheets.length > 1); G.computeBoundingSphere(); return G; }
  mesh({ self, ink = .012, shadow = true, snow = 0, side } = {}) { const g = this.geo(), ms = this.sheets.map(s => surfaceMat({ sheet: s, self, snow, side })), m = new THREE.Mesh(g, ms.length > 1 ? ms : ms[0]); m.castShadow = m.receiveShadow = shadow; if (ink) m.add(inkHull(g, ink)); return m; } }
/* a geometry you made yourself (or a loaded one) as a painted mesh:  paint(geo, 'velvet', { m: .8 }) */
export const paint = (geo, name, o = {}) => new Painted().add(geo, name, o).mesh(o);
