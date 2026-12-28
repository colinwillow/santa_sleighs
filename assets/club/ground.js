// The snow before THE NORTH POLE: one piece of ground from the wall over the pavement and the kerb out onto the road. It is the street's own snow (paint 60, one wide low mesh), so pieces/corner/mush.js takes it over by itself: boots, slams, blasts. docs/areas/club.md
// Where it is thin the road or the pavement looks out, with a torn edge. What shines lies IN those bare places only: the street's own wet asphalt with the club's lights upside down in it (look.js, uR).
import * as T from 'three';
import { U } from '../../pieces/corner/look.js';
import { HX, HZ, WALL, DOOR, WINF, FY } from './plan.js';
const c01 = x => Math.min(1, Math.max(0, x)), sm = (a, b, x) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// what is different from house to house: wall = z of its front, snow(Z, KERB, ROAD) = the numbers of SNOW, glow and mirror the same way, name of its mesh. The gun shop (assets/guns/front.js) brings its own
const CLUB = { wall: HZ + WALL, name: 'club',
  snow: (Z, KERB, ROAD) => ({ x: 13.4, z1: Z + 9.3, cell: .18, low: .034,
  // how deep it lies: pavement, against the wall, what the plough left at the kerb, the driven road, between road and bank
  walk: .13, wall: .16, ridge: .34, road: .105, far: .20,
  // where people come out and go over to the road: middle of the path at z, half its width
  path: z => DOOR.x + .05 + .55 * sm(Z + 1.4, Z + 6, z) + .16 * Math.sin(z * 1.7), wide: .62,
  // wheels: z of a track, half its width, how much of it is worn through
  tracks: [[ROAD + 1.55, .15, .75], [ROAD + 3.05, .16, .95], [ROAD + 3.95, .14, .55], [ROAD + 5.35, .15, .7]],
  // bare places: x, z, half length, half width, turned. A car stood here till just now; people stamp their feet there; it drips there
  bare: [[4.9, ROAD + 1.45, 2.05, .80, -.03], [-2.25, ROAD + 1.0, .95, .62, .5], [1.25, ROAD + 2.9, 1.25, .40, .1], [-6.3, ROAD + 3.3, 1.7, .5, -.08], [-2.5, Z + .75, .75, .42, 0], [9.8, ROAD + 3.7, 1.5, .42, .06], [2.0, Z + 1.75, 1.0, .34, .04]] }),
  glow: Z => ([[DOOR.x + .2, Z + 1.2, 2.1, 2.3, [1.10, .86, .50], 1], [(WINF.x0 + WINF.x1) / 2, Z + 1.4, 2.6, 2.5, [1.10, .82, .44], 1], [-.2, Z + 4.4, 4.2, 2.5, [1.0, .66, .56], .85], [4.98, Z + 1.0, 1.4, 1.9, [.90, 1.0, .80], .8], [-4.6, Z + 3.4, 1.8, 1.9, [1.0, .68, .58], .7], [2.9, Z + 4.6, 1.6, 2.6, [1.08, .80, .44], .7]]),
  mirror: () => ([[DOOR.x, .62, FY, 2.3, [.86, .60, .24]], [(WINF.x0 + WINF.x1) / 2, 1.55, FY + WINF.y0, 1.5, [.85, .58, .20]], [-1.1, 1.5, 4.55, .95, [.80, .22, .15]], [1.6, 1.0, 4.55, .95, [.80, .22, .15]], [4.98, .42, 1.2, 1.3, [.56, .64, .46]]]) };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v - .5; };
const torn = (x, z) => noise(x * 1.1, z * 1.6) * .6 + noise(x * 2.7 + 9, z * 3.3) * .34 + noise(x * 6.1, z * 6.7 + 4) * .16;
// every ground of this kind goes through one place. Before, each visit wrapped S.ground once more, and what lay under another one could never be taken off again: the sack's cloth asks thousands of times a picture
const snows = S => S.snows ||= (() => { const l = [], was = S.ground; S.ground = (x, z) => { let y = was(x, z); for (const f of l) y = f(x, z, y); return y; }; return l; })();
export function grounds(K) {
const Z = K.wall, KERB = Z + 2.62, ROAD = KERB + .17, SNOW = K.snow(Z, KERB, ROAD), GLOW = K.glow(Z), MIRROR = K.mirror(Z);
// height of the snow in the club's own axes; under SNOW.low there is none
function deep(x, z) {
  const Q = SNOW, n = torn(x, z), soft = noise(x * .55 + 3, z * .8) * .5 + n * .35;
  let y = z < ROAD ? Q.walk + Q.wall * sm(Z + 1.0, Z, z) * (.5 + soft) : Q.road + Q.far * sm(ROAD + 6.0, ROAD + 7.6, z);
  { const lie = c01(.50 + 1.9 * noise(x * .36 + 1.5, 2) + n * .5), at = ROAD + .34 + noise(x * .8, 7) * .22; y += Q.ridge * Math.exp(-(((z - at) / .27) ** 2)) * lie; } y += soft * .07;
  // the kerb looks out in long stretches: the plough has gone right along it
  { const k = sm(.24, .10, Math.abs(z - KERB - .07) + n * .16) * sm(-.10, .10, noise(x * .5 + 7, 1) + n * .3 + .06); y += (-.02 - y) * k; }
  // the path: trodden down, worn through here and there
  { const d = Math.abs(x - Q.path(z)) - Q.wide * (1 + n * .5), k = (1 - sm(-.12, .38, d)) * (1 - sm(ROAD + 1.4, ROAD + 2.4, z)); y += (.055 + n * .06 - y) * k; }
  for (const [tz, w, worn] of Q.tracks) { const d = Math.abs(z - tz - .22 * Math.sin(x * .23 + tz) - .06 * Math.sin(x * .9)) - w * (1 + n * .5), k = 1 - sm(-.03, .13, d), thin = .062 - .075 * worn * sm(-.22, .22, noise(x * .42 + tz * 3, tz) + n * .3); y += (thin - y) * k; y += .035 * Math.exp(-(((d - .16) / .09) ** 2)) * (.6 + n); }
  for (const [bx, bz, a, b, w] of Q.bare) { const c = Math.cos(w), s = Math.sin(w), u = ((x - bx) * c - (z - bz) * s) / a, v = ((x - bx) * s + (z - bz) * c) / b, d = (Math.pow(u ** 4 + v ** 4, .25) - 1) * Math.min(a, b) + n * .62, k = 1 - sm(-.08, .16, d); y += .05 * Math.exp(-(((d - .30) / .13) ** 2)) * (.7 + n); y += (-.05 - y) * k; }
  return y < Q.low ? y - .03 : y;
}
// the light that lies on it, torn like everything here: x, z, how far to each side, colour, how much
const NIGHT = [.80, .90, .93], BASE = [.804, .765, .651];
function paint(x, z) { const n = torn(x * .8 + 5, z * .55), c = [...NIGHT]; for (const [gx, gz, a, b, L, k] of GLOW) { const d = Math.hypot((x - gx) / a, (z - gz) / b) + n * .75, f = (sm(1.02, .86, d) * .45 + sm(.68, .52, d) * .55) * k; for (let i = 0; i < 3; i++) c[i] += (L[i] - c[i]) * f; } const out = Math.max(sm(SNOW.z1 - 2.2 + n * 2, SNOW.z1 - .5, z), sm(SNOW.x - 2 + n * 2, SNOW.x - .4, Math.abs(x))); return c.map(v => v + (1 - v) * out).map((v, i) => Math.round(255 * Math.min(1, v * BASE[i]))); }
function sheet(to) {
  const Q = SNOW, nx = Math.round(Q.x * 2 / Q.cell), nz = Math.round((to - Z) / Q.cell), w = nx + 1, p = [], c = [], k = [], ix = [], uv = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const e = i && i < nx && j && j < nz, x = -Q.x + (i + (e ? (hash(i, j) - .5) * .5 : 0)) * Q.cell, z = Z + (j + (e ? (hash(j, i) - .5) * .5 : 0)) * (to - Z) / nz; p.push(x, deep(x, z), z); c.push(...paint(x, z), 255); k.push(60, 0, 0, 0); uv.push(x * .6 + z * .22, x * .1); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * w + i, q = (i + j) & 1 ? [[a, a + w, a + 1], [a + 1, a + w, a + w + 1]] : [[a, a + w, a + w + 1], [a, a + w + 1, a + 1]]; for (const t of q) if (t.some(v => p[v * 3 + 1] > 0)) ix.push(...t); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c), 4, true)); g.setAttribute('aK', new T.BufferAttribute(new Uint8Array(k), 4)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// what stands on its head in the wet asphalt: middle, half width, foot, height, colour
function ground(o = {}) {
  const wide = o.street !== 0, to = wide ? SNOW.z1 : KERB; let mesh = null, road = null;
  // the same for whoever asks where he stands: worked out once for a corner of the mesh, straight in between
  const half = SNOW.cell / 2, NU = Math.ceil(SNOW.x * 2 / half) + 2, NV = Math.ceil((to - Z) / half) + 2; let grid = null; const at = (i, j) => { const n = j * NU + i, y = grid[n]; return y === y ? y : grid[n] = deep(i * half - SNOW.x, Z + j * half); };
  const lies = (u, v) => { grid ||= new Float32Array(NU * NV).fill(NaN); const p = (u + SNOW.x) / half, q = (v - Z) / half, i = p | 0, j = q | 0, a = p - i, b = q - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  return { get mesh() { return mesh; },
    ready(A) { let mat = null; A.root.traverse(m => { if (!mat && m.material?.fragmentShader?.includes('bool snow') && !m.material.fragmentShader.includes('discard')) mat = m.material; }); mesh = new T.Mesh(sheet(to), mat); mesh.name = K.name + '_snow'; mesh.userData.noShadow = mesh.userData.packed = 1; A.root.add(mesh); },
    show(v) { if (mesh) mesh.visible = v; if (road) road.visible = v; if (window.MUSH?.on) MUSH.mesh.visible = v; },
    // stands in a street now: its snow and its asphalt are that street's own
    lay(S, A, x, z, yaw) {
      if (S.mats?.solid) mesh.material = S.mats.solid; const c = Math.cos(yaw), n = Math.sin(yaw), y0 = A.root.position.y; let mirror = [];
      const over = (X, Zz, b) => { const dx = X - x, dz = Zz - z, u = dx * c - dz * n, v = dx * n + dz * c; if (v < Z || v > to || Math.abs(u) > SNOW.x) return b; return Math.max(b, y0 + Math.max(0, lies(u, v))); }, all = snows(S); all.push(over);
      if (wide && S.road) { const g = new T.PlaneGeometry(26.8, 6.6), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < 4; i++) { const u = P.getX(i), v = ROAD + 3.3 - P.getY(i); P.setXYZ(i, x + u * c + v * n, y0 + .012, z - u * n + v * c); uv.setXY(i, v - ROAD - 3.4, u + 9); } road = new T.Mesh(g, S.road.material); road.frustumCulled = false; road.renderOrder = 1; road.userData.noShadow = 1; road.name = K.name + '_road'; S.scene.add(road); }
      // the road's mirror knows only walls that look down the street or up it
      if (Math.abs(n) < .02) { const free = U.uR.value.map((v, i) => i).filter(i => U.uR.value[i].w < 1e-4); for (const [i, [mx, w, y, h, L]] of MIRROR.entries()) { const k = free[i]; if (k == null) break; U.uR.value[k].set(x + mx * c, z + Z * c, y0 + y, w); U.uRC.value[k].set(...L, h); mirror.push(k); } }
      return () => { const i = all.indexOf(over); if (i >= 0) all.splice(i, 1); if (road) { S.scene.remove(road); road.geometry.dispose(); road = null; } for (const k of mirror) { U.uR.value[k].set(0, 50, 0, 0); U.uRC.value[k].set(0, 0, 0, 0); } mirror = []; };
    } };
}
return { SNOW, deep, ground };
}
export const { SNOW, deep, ground } = grounds(CLUB);
