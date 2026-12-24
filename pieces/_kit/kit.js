// THE PIECE KIT: what every piece in pieces/ may share. Owner: the SHOWROOM + KIT worker. Others: read, don't edit; ask for what is missing.
// Additive only: a name that exists here keeps working. Units: metres. Feet at y 0. The front looks along +z.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { snowOn, snowPad, snowLine, icicles, rope, chain, belt, rivets, bolts } from './parts.js';
import { STUFF, stuffOf, lookOf, putLook, paintShader } from './paint.js';
export { THREE, mergeGeometries, STUFF };
export * from './parts.js';
export * from './fx.js';
export { placeLight } from '../interiors/_lib/actorlight.js';

/* ---- the house colours (docs/STYLE.md). Hex as seen on screen */
export const C = { night: 0x1b1f45, plum: 0x3b2350, snow: 0xdfe6ff, snowShade: 0x9aa6dc, amber: 0xffb347, cranberry: 0xb3202e, pine: 0x1f5a40, brass: 0xc08a3a, tin: 0x8c93ab,
  wood: 0x7a4a2d, woodDark: 0x43281e, soot: 0x1c1a22, mint: 0x7dffb0, cream: 0xffeed2, ink: 0x0d0b18 };

/* ---- one shared material per (map, flags): vertex colours x painted map, three flat light steps, a little self-light so nothing is ever black */
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mats = new Map();
export function mat({ map = null, self = .16, side = THREE.FrontSide } = {}) {
  const k = (map ? map.uuid : '-') + self + side; if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshToonMaterial({ map, gradientMap: RAMP, vertexColors: true, side });
  m.onBeforeCompile = s => paintShader(s, self, !!map);
  m.customProgramCacheKey = () => 'piece' + self + !!map; mats.set(k, m); return m; }
/* lit things: bulbs, windows, coals. Above 1 it blooms in the game: keep k 1..2.5 */
export function glow(hex, k = 1.4) { const key = 'g' + hex + k; if (mats.has(key)) return mats.get(key); const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) }); mats.set(key, m); return m; }

/* ---- the builder: add many shapes, get ONE geometry (one draw). const b = new Build(); b.box(1, .2, 1, C.wood, { at: [0, .1, 0], bevel: .03 }); const mesh = b.mesh() */
const looks = new WeakMap();
export class Build {
  constructor() { this.g = []; }
  add(geo, hex = 0xffffff, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], stuff } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); const s = Array.isArray(scale) ? scale : [scale, scale, scale], own = hex === null && g.attributes.color ? g.attributes.color : null;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('color', own || new THREE.BufferAttribute(a, 3)); if (n) { this.g.push(g); looks.set(g, { hex, stuff }); } return this; }
  box(w, h, d, hex, o = {}) { const b = Math.min(o.bevel ?? Math.min(w, h, d) * .12, Math.min(w, h, d) * .49);
    const x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape([[-x, -y - b], [x, -y - b], [x + b, -y], [x + b, y], [x, y + b], [-x, y + b], [-x - b, y], [-x - b, -y]].map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: true, bevelThickness: b, bevelSize: 0, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -d / 2 + b);
    { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(Math.abs(p.getZ(i)) - d / 2) < 1e-5) p.setXY(i, p.getX(i) * (1 - 2 * b / w), p.getY(i) * (1 - 2 * b / h)); g.computeVertexNormals(); }
    return this.add(g, hex, o); }
  cyl(r0, r1, h, hex, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 14, 1, !!o.open), hex, o); }
  ball(r, hex, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 14, o.rows ?? 10), hex, o); }
  ring(r, t, hex, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.rows ?? 8, o.seg ?? 20, o.arc ?? Math.PI * 2), hex, o); }
  lathe(pts, hex, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg ?? 18), hex, o); }
  tube(pts, r, hex, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.seg ?? 16, r, o.sides ?? 8), hex, o); }
  /* the parts (parts.js), added to this same draw. hex null in add() = keep the geometry's own vertex colours */
  /* snow on everything added SO FAR that looks up: call it last. */
  snow(o = {}) { return this.g.length ? this.add(snowOn(mergeGeometries(this.g), o), null) : this; }
  pad(w, d, at, o = {}) { return this.add(snowPad(w, d, o), null, { at, rot: o.rot }); }
  snowLine(pts, w, h, o = {}) { return this.add(snowLine(pts, w, h, o), null); }
  icicles(a, b, o = {}) { return this.add(icicles(a, b, o), null); }
  rope(pts, r, hex, o = {}) { return this.add(rope(pts, r, hex, o), null); }
  chain(pts, size, hex, o = {}) { return this.add(chain(pts, size, hex, o), null); }
  belt(pts, o = {}) { return this.add(belt(pts, o), null); }
  rivets(pts, o = {}) { return this.add(rivets(pts, o), null); }
  bolts(pts, o = {}) { return this.add(bolts(pts, o), null); }
  geo() { const g = mergeGeometries(this.g); g.computeBoundingSphere(); return g; }
  mesh({ map = null, self, ink = .012, shadow = true, wear } = {}) { const g = this.geo(); putLook(g, this.g.map(q => { const l = looks.get(q) || {}, c = q.attributes.color; return lookOf(q, l.stuff !== undefined ? STUFF[l.stuff] ?? 0 : stuffOf(l.hex ?? (c ? new THREE.Color(c.getX(0), c.getY(0), c.getZ(0)).getHex() : 0xffffff))); }), wear); const m = new THREE.Mesh(g, mat({ map, self })); m.castShadow = m.receiveShadow = shadow; if (ink) m.add(inkHull(g, ink)); return m; } }

/* ---- the ink line: the same shape pushed out along welded normals, drawn from the back. w = metres. One more draw per mesh: leave it off far versions */
const inkMats = new Map();
export function inkHull(geo, w = .012, hex = C.ink) {
  const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map(), key = i => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); sum.set(k, v); }
  const a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = sum.get(key(i)), l = Math.hypot(...v) || 1; a[i * 3] = p.getX(i) + v[0] / l * w; a[i * 3 + 1] = p.getY(i) + v[1] / l * w; a[i * 3 + 2] = p.getZ(i) + v[2] / l * w; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (geo.index) g.setIndex(geo.index);
  if (!inkMats.has(hex)) inkMats.set(hex, new THREE.MeshBasicMaterial({ color: hex, side: THREE.BackSide }));
  const m = new THREE.Mesh(g, inkMats.get(hex)); m.name = 'ink'; m.raycast = () => {}; return m; }

/* ---- motion helpers */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const span = (t, a, b) => clamp((t - a) / (b - a));                       // 0..1 while t runs a..b: overlap these to make parts follow each other
export const settle = x => x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x); // arrives, overshoots a little, rests
export const ease = x => x * x * (3 - 2 * x);
/* a repeatable random: const r = rng(7); r() */
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* a painted sheet of your own, next to your index.js: const map = tex(new URL('./sheet.webp', import.meta.url).href) */
const loader = new THREE.TextureLoader(), texs = new Map();
export function tex(url) { if (!texs.has(url)) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; texs.set(url, t); } return texs.get(url); }
