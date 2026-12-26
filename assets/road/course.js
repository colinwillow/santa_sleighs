// The stretch as numbers: where the road is, how high the ground is, what stands at its edges. No pictures, so it runs without a screen too (check.mjs).
// at(x, z, y) = the highest ground not far above y: { y, r: which road, i: how far along, u: how far from its middle (right = +), ice, edge }
import { LINE } from './line.js';
export const YARD = { x: -160, z: 107, r: 15, y: 3 }, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ROADS = LINE.map((L, k) => { const n = L.P.length, T = [], S = [0]; for (let i = 0; i < n; i++) { const a = L.P[Math.max(0, i - 1)], b = L.P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; T.push([(b[0] - a[0]) / l, (b[2] - a[2]) / l]); if (i) S.push(S[i - 1] + Math.hypot(L.P[i][0] - L.P[i - 1][0], L.P[i][2] - L.P[i - 1][2])); } return { ...L, name: L.n, k, T, S, n, h: L.w / 2, len: S[n - 1], left: new Uint8Array(n), right: new Uint8Array(n) }; });
export const [HOLLY, SLED, CREEK, DOWN, UP, ABOVE] = ROADS;
// ---- which piece of road is near
const Q = 8, grid = new Map(), key = (i, j) => i * 4096 + j; for (const r of ROADS) for (let i = 0; i < r.n; i++) { const [x, , z] = r.P[i], R = r.h + 3; for (let a = Math.floor((x - R) / Q); a <= Math.floor((x + R) / Q); a++) for (let b = Math.floor((z - R) / Q); b <= Math.floor((z + R) / Q); b++) { const k = key(a, b); let l = grid.get(k); if (!l) grid.set(k, l = []); let e = l.find(e => e[0] === r); if (!e) l.push(e = [r, i, i]); e[1] = Math.min(e[1], i); e[2] = Math.max(e[2], i); } }
// nearest place on road r between the points a and b; answers with its share of the way, the side and the height
const E = { i: 0, f: 0, u: 0, y: 0, d: 0 };
export function on(r, x, z, a = 0, b = r.n - 1) { let m = 1e9, k = a; const P = r.P; for (let i = a; i <= b; i++) { const d = (P[i][0] - x) ** 2 + (P[i][2] - z) ** 2; if (d < m) { m = d; k = i; } } const [tx, tz] = r.T[k], dx = x - P[k][0], dz = z - P[k][2]; let f = dx * tx + dz * tz; E.d = Math.sqrt(m); E.u = -dx * tz + dz * tx; const j = Math.min(r.n - 1, Math.max(0, k + (f > 0 ? 1 : -1))), l = Math.abs(r.S[j] - r.S[k]) || 1, t = Math.min(1, Math.abs(f) / l); E.i = k; E.f = f; E.end = j === k ? Math.abs(f) : 0; E.y = P[k][1] + (P[j][1] - P[k][1]) * t; return E; }
const gap = (r, i, f) => r.gap && i + f > r.gap[0] && i + f < r.gap[1];
// ---- the hill between the roads, one height every CELL metres
export const CELL = 3, X0 = -216, Z0 = -156, NX = 146, NZ = 104, HILL = new Float32Array(NX * NZ);
{ const pts = []; for (const r of ROADS) for (let i = 0; i < r.n; i += 3) if (!r.ice) pts.push([r.P[i][0], r.P[i][2], r.P[i][1], r]); pts.push([YARD.x, YARD.z, YARD.y, null], [16, -58, 51.5, null], [16, -30, 48, null], [60, -40, 38, null], [40, 30, 22, null], [-40, 30, 24, null], [-110, -40, 27, null], [-100, -120, 33, null], [0, -130, 33, null], [180, -60, 26, null], [180, 40, 12, null], [0, 135, 4, null], [-200, 0, 12, null], [120, 130, 4, null], [-100, 135, 3, null], [-205, 100, 2, null]);
  for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) { const x = X0 + a * CELL, z = Z0 + b * CELL; let s = 0, w = 0; for (const [px, pz, py] of pts) { const d = (px - x) ** 2 + (pz - z) ** 2, k = 1 / (d + 60) ** 2; s += k * py; w += k; } let y = s / w + Math.sin(x * .11 + Math.sin(z * .07) * 2) * Math.cos(z * .09) * .8;
    // cut in under every road: right beside it a little lower than the road, further away as high as a bank can stand
    let low = 1e9; for (const r of ROADS) { const e = on(r, x, z), d = Math.max(0, e.d - r.h - (r.ice ? 2.4 : 3.6)); if (d < 40) low = Math.min(low, e.y - (r.ice ? .25 : .5) + d * (r.ice ? .55 : .9)); }
    { const d = Math.max(0, Math.hypot(x - YARD.x, z - YARD.z) - YARD.r - 3); low = Math.min(low, YARD.y - .4 + d * .8); } HILL[b * NX + a] = Math.min(y, low); } }
export function hill(x, z) { const a = Math.min(NX - 1.001, Math.max(0, (x - X0) / CELL)), b = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / CELL)), i = a | 0, j = b | 0, f = a - i, g = b - j, q = j * NX + i; return HILL[q] + (HILL[q + 1] - HILL[q]) * f + (HILL[q + NX] - HILL[q]) * g + (HILL[q] - HILL[q + 1] - HILL[q + NX] + HILL[q + NX + 1]) * f * g; }
// ---- the edges: 0 = open (another road joins there), 1 = ploughed snow, 2 = a rail, where it is a bridge
for (const r of ROADS) for (let i = 0; i < r.n; i++) for (const s of [-1, 1]) { const [x, y, z] = r.P[i], [tx, tz] = r.T[i], px = x - tz * s * (r.h + .6), pz = z + tx * s * (r.h + .6), qx = x - tz * s * (r.h + 4), qz = z + tx * s * (r.h + 4); let k = y - Math.max(hill(px, pz), hill(qx, qz)) > 2 ? 2 : 1;
  if (Math.hypot(px - YARD.x, pz - YARD.z) < YARD.r + .5 && Math.abs(y - YARD.y) < 2) k = 0; for (const o of ROADS) if (o !== r) { const e = on(o, px, pz); if (e.d < o.h + (o.ice ? 0 : 1.4) && Math.abs(e.y - y) < 1.6) k = 0; } if (r.gap && i >= r.gap[0] && i <= r.gap[1]) k = 0; r[s < 0 ? 'left' : 'right'][i] = k; }
// a rail begins a little before the bridge
for (const r of ROADS) for (const e of ['left', 'right']) { const o = r[e].slice(); for (let i = 0; i < r.n; i++) if (o[i] === 1) for (let j = -4; j <= 4; j++) if (o[i + j] === 2) r[e][i] = 2; }
// ---- the ground under a point
const A = { y: -99, r: null, i: 0, u: 0, ice: 0, edge: 0, over: 0 };
export function at(x, z, y, o = A) { o.y = hill(x, z); o.r = null; o.i = 0; o.u = 0; o.ice = 0; o.edge = 0; o.over = 1e9;
  if (Math.hypot(x - YARD.x, z - YARD.z) < YARD.r && YARD.y > o.y && YARD.y < y + 1.3) { o.y = YARD.y; o.r = HOLLY; }
  for (const [r, a, b] of grid.get(key(Math.floor(x / Q), Math.floor(z / Q))) || []) { const e = on(r, x, z, a, b); if (e.end > .8 || Math.abs(e.u) > r.h + EDGEW || e.d > r.h + EDGEW + 1 || gap(r, e.i, e.f)) continue; const k = r[e.u < 0 ? 'left' : 'right'][e.i], out = Math.abs(e.u) - r.h; if (out > 0 && k !== 1) continue;
    // the snow edge is a low bank
    const h = e.y + (out > 0 ? Math.sin(Math.min(1, out / EDGEW) * Math.PI) * .5 : 0); if (h > y + 1.3) { o.over = Math.min(o.over, h - 1); continue; } if (h >= o.y - .001) { o.y = h; o.r = r; o.i = e.i; o.u = e.u; o.ice = r.ice ? 1 : 0; o.edge = k; } } return o; }
const EDGEW = 1.3;
// a place on a road for the car: so far along
export function spot(r, s, u = 0) { let i = 0; while (i < r.n - 2 && r.S[i + 1] < s) i++; const f = Math.min(1, Math.max(0, (s - r.S[i]) / (r.S[i + 1] - r.S[i] || 1))), a = r.P[i], b = r.P[i + 1], [tx, tz] = r.T[i]; return { x: a[0] + (b[0] - a[0]) * f - tz * u, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f + tx * u, yaw: Math.atan2(tx, tz), i }; }
