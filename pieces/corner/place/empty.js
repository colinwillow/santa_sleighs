// Free ground for new areas: squares of 26 metres on a grid, each with its piece of road, kerbs, and snow on both sides. One square at first; town.js lays more of them side by side. Where all of it ends the snow rises a little, softly, and behind that lies the same horizon as in the street.
import * as T from 'three';
import { Build } from '../build.js';
import { U, materials, textures, bakeShadow, TILE, MID, TOWN } from '../look.js';
import { horizon } from './horizon.js';
export const H2 = TILE / 2, AREA = { x0: MID[0] - H2, x1: MID[0] + H2, z0: MID[1] - H2, z1: MID[1] + H2 };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// squares: { x, z: place in the grid, a: 0..3 quarter turns, road: 'one' | 'cross' | 'bend' (from +z round to +x) | 'end' (comes in from +z), bare: without kerbs and drifts }
let sq = [{ x: 0, z: 0, a: 0, road: 'one' }], at = new Map([['0,0', sq[0]]]);
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1], home = (s, x, z) => { const X = x - MID[0] - s.x * TILE, Z = z - MID[1] - s.z * TILE, c = COS[s.a], n = SIN[s.a]; return [c * X - n * Z, n * X + c * Z]; };
// how far from the middle of the road, in the square's own axes
const off = (road, x, z) => road === 'cross' ? Math.min(Math.abs(x), Math.abs(z)) : road === 'bend' ? Math.abs(Math.hypot(x - H2, z - H2) - H2) : road === 'end' && z < 0 ? Math.hypot(x, z) : Math.abs(x);
const side = (s, x, z) => .16 * sm(2.55, 3, off(s.road, ...home(s, x, z)));
// the same for a square that lies alone, in its own axes
export const alone = (road, x, z) => { const d = Math.max(0, Math.abs(x) - H2, Math.abs(z) - H2); return .16 * sm(2.55, 3, off(road, x, z)) * (1 - sm(0, 3, d)) + .16 * sm(0, 3, d) + sm(0, 10, d) * .6; };
// which sides the road leaves by, as steps in the grid
export const ends = (road, a) => (road === 'cross' ? [[0, 1], [0, -1], [1, 0], [-1, 0]] : road === 'bend' ? [[0, 1], [1, 0]] : road === 'end' ? [[0, 1]] : [[0, 1], [0, -1]]).map(([x, z]) => [COS[a] * x + SIN[a] * z, COS[a] * z - SIN[a] * x]);
// height you stand on: road 0, pavement and yards under a hand of snow, from the edge on a very gentle rise
export function ground(x, z) {
  const i = Math.floor((x - AREA.x0) / TILE), j = Math.floor((z - AREA.z0) / TILE), s = at.get(i + ',' + j); if (s) return side(s, x, z);
  let best = sq[0], d = 1e9; for (const s of sq) { const e = Math.max(Math.abs(x - MID[0] - s.x * TILE), Math.abs(z - MID[1] - s.z * TILE)) - H2; if (e < d) { d = e; best = s; } } d = Math.max(0, d); return side(best, x, z) * (1 - sm(0, 3, d)) + .16 * sm(0, 3, d) + sm(0, 10, d) * .6;
}
const FINE = [-13, -11, -8.5, -6, -4.1, -3, -2.75, -2.55, -1.2, 0, 1.2, 2.55, 2.75, 3, 4.1, 6, 8.5, 11, 13], OUT = [1, 2.2, 3.6, 5.5, 8, 10, 14, 24, 45, 75];
export async function empty(r) {
  await textures(r); const M = materials(), scene = new T.Scene(), solids = [], cnt = [];
  U.uP.value = [...Array(6)].map(() => new T.Vector4(-99, 0, 0, 1)); U.uC.value = [...Array(6)].map(() => new T.Vector3(1, 1, 1)); U.uR.value = [...Array(12)].map(() => new T.Vector4(0, 50, 0, 0)); U.uRC.value = [...Array(12)].map(() => new T.Vector4());
  M.road = M.road.clone(); M.road.uniforms = U; M.road.defines = { TOWN: 1 }; const road = new T.Mesh(new T.BufferGeometry(), M.road); road.frustumCulled = false; road.renderOrder = 1; scene.add(road);
  const land = new T.Group(), kerbs = new T.Group(), HZ = horizon(M); scene.add(land, kerbs, HZ.root); const sky = new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky); sky.frustumCulled = false; sky.userData.noShadow = 1; sky.renderOrder = 3; scene.add(sky);
  const wipe = g => { for (const m of [...g.children]) { m.geometry.dispose(); g.remove(m); } }, S = { road, kerbs, solids, ground, scene, cnt, squares: () => sq, rim: HZ.root, rear: new T.Group(), far: new T.Group(), near: new T.Group(), update(t) { U.uT.value = t; } };
  // lays the ground anew; returns false when nothing has changed
  let was = ''; S.lay = l => {
    const key = JSON.stringify(l); if (key === was) return false; was = key; sq = l; at = new Map(l.map(s => [s.x + ',' + s.z, s])); const xs = l.map(s => s.x), zs = l.map(s => s.z), lo = [Math.min(...xs), Math.min(...zs)], hi = [Math.max(...xs), Math.max(...zs)]; U.uTw.value.set(...lo, ...hi); TOWN.cells = l.map(s => [s.x, s.z]);
    const box = S.box = { x0: AREA.x0 + lo[0] * TILE, x1: AREA.x1 + hi[0] * TILE, z0: AREA.z0 + lo[1] * TILE, z1: AREA.z1 + hi[1] * TILE };
    // the snow: one net over everything, fine where a road's edge runs. A square of the net that lies in the road is left out
    const lines = (k, a, b, m) => { const q = new Set(OUT.flatMap(o => [a - o, b + o])); for (let i = lo[k]; i <= hi[k]; i++) for (const f of FINE) q.add(+(m + i * TILE + f).toFixed(3)); return [...q].sort((x, y) => x - y); }, X = lines(0, box.x0, box.x1, MID[0]), Z = lines(1, box.z0, box.z1, MID[1]), n = X.length, pos = [], ix = [], B = new Build();
    for (const z of Z) for (const x of X) { const h = ground(x - 1e-3 * Math.sign(x - MID[0]), z - 1e-3 * Math.sign(z - MID[1])); pos.push(x, h < .004 ? -.09 : h, z); }
    // a road that is not straight gets its own strips of snow along it, the net only begins beside them
    const round = l.filter(s => s.road === 'bend' || s.road === 'end'), near = (x, z) => round.some(s => { const [u, w] = home(s, x, z); return Math.abs(u) < H2 && Math.abs(w) < H2 && off(s.road, u, w) < 3.05; });
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; if (round.length && near((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2) || round.length && [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].some(([p, q]) => { const mx = (X[i] + X[i + 1]) / 2, mz = (Z[j] + Z[j + 1]) / 2; return near(X[p] + (mx - X[p]) * .01, Z[q] + (mz - Z[q]) * .01); })) continue; if ([a, a + 1, a + n, a + n + 1].every(k => pos[k * 3 + 1] < 0)) continue; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 }); for (const s of round) strips(B, s); wipe(land); land.add(...B.meshes(M));
    // the roads: across and along instead of x and z, so that the wheel tracks run on from square to square
    const rp = [], ru = [], quad = (s, x0, x1, z0, z1, turn) => { const cx = MID[0] + s.x * TILE, cz = MID[1] + s.z * TILE; for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { rp.push(cx + x, 0, cz + z); if (turn) ru.push(z + MID[0], 16.5 - cx - x); else ru.push(x + MID[0], cz + z); } }, w = 3.2;
    for (const s of l) { if (s.road === 'bend') arc(s, rp, ru); else if (s.road === 'end') arc(s, rp, ru, 1); else if (s.road === 'cross') { quad(s, -w, w, -H2, H2, 0); quad(s, -H2, -w, -w, w, 1); quad(s, w, H2, -w, w, 1); } else if (s.a % 2) quad(s, -H2, H2, -w, w, 1); else quad(s, -w, w, -H2, H2, 0); }
    road.geometry.dispose(); road.geometry = new T.BufferGeometry(); road.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(rp), 3)); road.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(ru), 2));
    // kerbs from end to end, so that they run on without a gap, and a few soft drifts. A layout with ground 'bare' goes without them
    const K = new Build(); let any = false; for (const s of l) if (!s.bare) { any = true; edge(K, s); } wipe(kerbs); if (any) kerbs.add(...K.meshes(M));
    // nobody walks off: a wall along every side that has no neighbour
    for (let i = solids.length; i--;) if (solids[i].land) solids.splice(i, 1); for (const s of l) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!at.has(s.x + dx + ',' + (s.z + dz))) solids.push({ x: MID[0] + s.x * TILE + dx * (H2 + 1.5), z: MID[1] + s.z * TILE + dz * (H2 + 1.5), hx: dx ? 1.5 : H2 + 1, hz: dz ? 1.5 : H2 + 1, yaw: 0, y0: -1, y1: 20, n: 'edge', land: 1 });
    HZ.at(box); scene.updateMatrixWorld(true); return true;
  };
  // points along the middle of a road: x, z, and which way is right (own axes)
  const way = road => { const p = []; if (road === 'bend') for (let i = 0; i <= 18; i++) { const w = i / 18 * Math.PI / 2; p.push([H2 - Math.cos(w) * H2, H2 - Math.sin(w) * H2, Math.cos(w), Math.sin(w)]); } else { for (const z of [H2, 9, 4.5, 0]) p.push([0, z, 1, 0]); for (let i = 1; i <= 12; i++) { const w = i / 12 * Math.PI / 2; p.push([0, 0, Math.cos(w), -Math.sin(w), 1]); } } return p; };
  const spin = s => new T.Matrix4().makeRotationY(s.a * Math.PI / 2).setPosition(MID[0] + s.x * TILE, 0, MID[1] + s.z * TILE);
  function strips(B, s) { const P = way(s.road), O = [2.55, 2.75, 3, 4.1, 6.6], pos = [], v = new T.Vector3(), m = spin(s); for (const q of [-1, 1]) for (let i = 1; i < P.length; i++) for (let k = 1; k < O.length; k++) { const c = (p, o) => { const mir = p[4] && q < 0 ? -1 : 1; const x = p[0] + (p[4] ? mir * p[2] : q * p[2]) * o, z = p[1] + (p[4] ? p[3] : q * p[3]) * o, h = .16 * sm(2.55, 3, o); v.set(x, h < .004 ? -.09 : h, z).applyMatrix4(m); return v.toArray(); }, A = c(P[i - 1], O[k - 1]), C = c(P[i - 1], O[k]), D = c(P[i], O[k - 1]), E = c(P[i], O[k]); for (const t of q > 0 ? [A, C, D, C, E, D] : [A, D, C, C, D, E]) pos.push(...t); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 }); }
  function arc(s, rp, ru, end) { const m = spin(s), v = new T.Vector3(), w = 3.2, put = (x, z, a, b) => { v.set(x, 0, z).applyMatrix4(m); rp.push(v.x, 0, v.z); ru.push(a + MID[0], b); }, y0 = -9 - (s.x + s.z) * TILE; if (end) { for (const [x, z] of [[-w, -w], [-w, H2], [w, -w], [w, -w], [-w, H2], [w, H2]]) put(x, z, x, y0 + z); return; } const P = way('bend'); for (let i = 1; i < P.length; i++) { const c = (p, o, b) => put(p[0] + p[2] * o, p[1] + p[3] * o, o, y0 + H2 - b / 18 * TILE); c(P[i - 1], -w, i - 1); c(P[i - 1], w, i - 1); c(P[i], -w, i); c(P[i - 1], w, i - 1); c(P[i], w, i); c(P[i], -w, i); } }
  function edge(K, s) { let k = 7 + (s.x * 31 + s.z * 57 + 977) % 800; const R = () => (k = (k * 16807) % 2147483647) / 2147483647, cross = s.road === 'cross'; R(); K.push(MID[0] + s.x * TILE, 0, MID[1] + s.z * TILE, s.a * Math.PI / 2);
    const wall = (x, z0, z1) => { for (let z = z1; z > z0 + .01;) { let l = .9 + R() * 1.4; if (z - l < z0 + .7) l = z - z0; K.box(x - .13, x + .13, -.1, .115 + R() * .02, z - l + .012, z - .012, { c: 0x8f9389, t: 'paint', ink: .012 }); z -= l; } };
    const drift = (x, z, rx, rz, h, ry) => { const n = 12, p = [], ix = [], c = Math.cos(ry), q = Math.sin(ry), v = new T.Vector3(); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, w = j / n * 2 - 1, r = Math.min(1, u * u + w * w), X = x + c * u * rx + q * w * rz, Z = z - q * u * rx + c * w * rz; v.set(X, 0, Z).applyMatrix4(K.m); p.push(X, ground(v.x, v.z) - .03 + (h + .03) * (1 - r) * (1 - r), Z); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); K.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 }); };
    // kerb stones round a bend or round the end of a road, and the heap the plough leaves there
    if (s.road === 'bend' || s.road === 'end') { const st = (x, z, ry, l) => { K.push(x, 0, z, ry); K.box(-.13, .13, -.1, .115 + R() * .02, -l / 2 + .012, l / 2 - .012, { c: 0x8f9389, t: 'paint', ink: .012 }); K.pop(); }; if (s.road === 'bend') for (const r of [H2 - 2.58, H2 + 2.58]) { const n = Math.round(r * Math.PI / 2 / 1.25); for (let i = 0; i < n; i++) { const w = (i + .5) / n * Math.PI / 2; st(H2 - Math.cos(w) * r, H2 - Math.sin(w) * r, -w, r * Math.PI / 2 / n + .02); } } else { for (const x of [-2.58, 2.58]) wall(x, 0, H2); for (let i = 0; i < 8; i++) { const w = (i + .5) / 8 * Math.PI; st(Math.cos(w) * 2.58, -Math.sin(w) * 2.58, w, 2.58 * Math.PI / 8 + .02); } drift(.2, -1.7, 2.9, 1.9, .85, .2); drift(-1.3, -1.2, 1.5, 1.3, .5, .6); } K.pop(); return; }
    for (const x of [-2.58, 2.58]) { if (cross) { wall(x, -H2, -2.71); wall(x, 2.71, H2); } else wall(x, -H2, H2); } if (cross) { K.push(0, 0, 0, Math.PI / 2); for (const x of [-2.58, 2.58]) { wall(x, -H2, -2.45); wall(x, 2.45, H2); } K.pop(); }
    if (!cross) for (const x of [-1, 1]) for (let i = 0; i < 3; i++) drift(x * (4.2 + R() * .7), 9.6 - i * 7.4 - R() * 3, .85 + R() * .4, 1.7 + R() * 1.1, .15 + R() * .08, (R() - .5) * .5); K.pop(); }
  S.lay(sq); bakeShadow(r, scene); return S;
}
