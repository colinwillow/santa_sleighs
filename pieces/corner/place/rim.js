// The end of a place: a high bank of pushed snow all round it, GAP metres outside the last squares, and across every road that leaves it a taller heap with a snowed-in road barrier and its lamp.
// What stops him, a car or a monster lies exactly at the foot of what one sees.
import * as T from 'three';
import { Build, rnd } from '../build.js';
import { TILE, MID } from '../look.js';
import { ends } from './empty.js';
export const GAP = 9;
const H = TILE / 2, SNOW = { c: 0xcdc3a6, snow: 2, ink: 0 }, RED = { c: 0xa8402e, t: 'paint', ink: .012 }, PALE = { c: 0xe4dcc2, t: 'paint', ink: .012 }, IRON = { c: 0x4c564f, t: 'metal', ink: .012 };
// the outline: every square grown by GAP to all sides, as straight pieces { x0, z0, x1, z1, n: outwards }
export function outline(l) {
  const lines = k => [...new Set(l.flatMap(s => [s[k] * TILE - H - GAP, s[k] * TILE + H + GAP]))].sort((a, b) => a - b), X = lines('x'), Z = lines('z'), inn = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Z.length - 1) return false; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; return l.some(s => Math.max(Math.abs(x - s.x * TILE), Math.abs(z - s.z * TILE)) < H + GAP); }, out = [];
  // side by side pieces become one
  const run = (n, m, at) => { for (let a = 0; a <= n; a++) for (const d of [-1, 1]) { let from = -1; for (let b = 0; b <= m; b++) { const on = b < m && at(a, b, d); if (on && from < 0) from = b; if (!on && from >= 0) { out.push([a, from, b, d]); from = -1; } } } }, res = [];
  run(X.length - 1, Z.length - 1, (a, b, d) => inn(d > 0 ? a - 1 : a, b) && !inn(d > 0 ? a : a - 1, b)); for (const [a, b0, b1, d] of out.splice(0)) res.push({ x0: X[a], x1: X[a], z0: Z[b0], z1: Z[b1], n: [d, 0] });
  run(Z.length - 1, X.length - 1, (a, b, d) => inn(b, d > 0 ? a - 1 : a) && !inn(b, d > 0 ? a : a - 1)); for (const [a, b0, b1, d] of out) res.push({ z0: Z[a], z1: Z[a], x0: X[b0], x1: X[b1], n: [0, d] });
  return res.map(q => ({ ...q, x0: q.x0 + MID[0], x1: q.x1 + MID[0], z0: q.z0 + MID[1], z1: q.z1 + MID[1] }));
}
// free: [[x, z, half the width], ...]: here the bank has a gap and no barrier, the road goes on (pieces/town/outside.js)
export function rim(l, ground, M, solids, free = []) {
  const has = new Set(l.map(s => s.x + ',' + s.z)), exits = []; for (const s of l) for (const [dx, dz] of ends(s.road, s.a)) { const x = Math.round(dx), z = Math.round(dz); if (!has.has(s.x + x + ',' + (s.z + z))) exits.push([MID[0] + s.x * TILE + x * (H + GAP), MID[1] + s.z * TILE + z * (H + GAP), x, z]); }
  const R = rnd(31), meshes = [], road = (x, z) => { let k = 0; for (const [a, b] of exits) k = Math.max(k, 1 - Math.min(1, Math.max(0, (Math.hypot(x - a, z - b) - 2.4) / 3.2))); return k * k * (3 - 2 * k); };
  // across the bank: how far out, how high; its foot lies a little inside the wall
  const CUT = [[-1.0, -.12], [-.25, .55], [.55, 1.35], [1.5, 1.9], [2.7, 1.75], [4.4, .9], [6.4, -.15]], wave = (x, z) => .82 + .20 * Math.sin(x * .41 + z * .27) + .14 * Math.sin(x * .97 - z * 1.13 + 2) + .08 * Math.sin(x * 2.3 + z * 1.9), lump = (x, z) => .5 * Math.sin(x * .73 + z * .61 + 1) + .35 * Math.sin(x * 1.61 - z * 1.37);
  const opened = (x, z) => free.some(f => Math.hypot(f[0] - x, f[1] - z) < f[2]), parts = q => { const f = free.find(f => q.n[0] ? Math.abs(q.x0 - f[0]) < 1 && f[1] > q.z0 && f[1] < q.z1 : Math.abs(q.z0 - f[1]) < 1 && f[0] > q.x0 && f[0] < q.x1); if (!f) return [q]; return q.n[0] ? [{ ...q, z1: f[1] - f[2], cut1: 1 }, { ...q, z0: f[1] + f[2], cut0: 1 }] : [{ ...q, x1: f[0] - f[2], cut1: 1 }, { ...q, x0: f[0] + f[2], cut0: 1 }]; };
  for (let i = exits.length; i--;) if (opened(exits[i][0], exits[i][1])) exits.splice(i, 1);
  for (const q of outline(l).flatMap(parts)) {
    const L = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), tx = (q.x1 - q.x0) / L, tz = (q.z1 - q.z0) / L, [nx, nz] = q.n, n = Math.max(1, Math.round((L + 5) / 1.5));
    solids.push({ x: (q.x0 + q.x1) / 2 + nx * 1.5, z: (q.z0 + q.z1) / 2 + nz * 1.5, hx: nx ? 1.5 : L / 2 + (q.cut0 || q.cut1 ? 0 : 1), hz: nz ? 1.5 : L / 2 + (q.cut0 || q.cut1 ? 0 : 1), yaw: 0, y0: -1, y1: 20, n: 'edge', land: 1 });
    // in lengths of about 25 metres, so that only what is in the picture is drawn. It runs on a little round the corner
    const per = 17; for (let a = 0; a < n; a += per) { const b = Math.min(n, a + per), P = [], ix = [], w = CUT.length; for (let i = a; i <= b; i++) { const t = Math.min(q.cut1 ? L : 1e9, Math.max(q.cut0 ? 0 : -1e9, -2.5 + (L + 5) * i / n)), x = q.x0 + tx * t, z = q.z0 + tz * t, k = road(x, z), end = Math.min(1, .35 + Math.min(i, n - i) / 3); for (const [o, h] of CUT) { const f = o + lump(x, z) * (o > 0 ? .55 : .22), X = x + nx * f, Z = z + nz * f; P.push(X, ground(X, Z) * (h < 0 ? 1 : .6) + h * (h > 0 ? wave(X, Z) * (1 + k * .55) * end : 1), Z); } }
      for (let i = 0; i < b - a; i++) for (let j = 0; j < w - 1; j++) { const c = i * w + j; ix.push(c, c + w, c + 1, c + 1, c + w, c + w + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(nx * tz - nz * tx > 0 ? ix.flatMap((v, i) => i % 3 ? [] : [v, ix[i + 2], ix[i + 1]]) : ix); g.computeVertexNormals(); if (g.attributes.normal.getY(3) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.computeVertexNormals(); }
      const B = new Build(); B.add(g, SNOW); meshes.push(...B.meshes(M)); }
  }
  // where a road goes on under the snow: a barrier up to its boards in it, one end has given way, and a lamp somebody still fills
  for (const [x, z, dx, dz] of exits) { const B = new Build(), y = ground(x, z), a = Math.atan2(-dx, -dz), tip = (R() - .5) * .14; B.push(x - dx * 1.5, y, z - dz * 1.5, a, 0, tip); for (const s of [-1.9, 1.9]) B.box(s - .06, s + .06, -.4, 1.35, -.07, .05, { ...IRON }); for (const [h, o] of [[.62, 0], [1.02, 1]]) for (let i = 0; i < 8; i++) { const u = -2.3 + i * .575; B.quad([u, h - .13, .06], [u + .575, h - .13, .06], [u + .575, h + .13, .06], [u, h + .13, .06], (i + o) % 2 ? RED : PALE); } for (const h of [.62, 1.02]) B.box(-2.3, 2.3, h - .13, h + .13, .0, .05, { ...PALE }); B.cap([-2.3, 1.15, .03], [2.3, 1.15, .03], .16, .10, { drip: .7 });
    B.box(1.80, 2.0, 1.35, 1.40, -.09, .09, IRON); B.box(1.80, 2.0, 1.62, 1.68, -.09, .09, IRON); B.box(1.82, 1.98, 1.40, 1.62, -.07, .07, { c: 0xffb347, e: 1, ink: .01 }); for (let i = 0; i < 4; i++) B.lump(-2.4 + i * 1.5 + R() * .5, .02, .25 + R() * .3, .8 + R() * .4, .34 + R() * .22, .6 + R() * .3, 900 + i + Math.round(R() * 99), 9); B.pop(); { const l = B.meshes(M); /* god mode takes it away (assets/debug/run.js) */ for (const m of l) m.userData.barrier = [x, z]; meshes.push(...l); } solids.push({ x: x - dx * 1.5, z: z - dz * 1.5, hx: dx ? .12 : 2.35, hz: dz ? .12 : 2.35, yaw: 0, y0: y - .4, y1: y + 1.2, n: 'barrier', land: 1 }); }
  return meshes.filter(m => m.geometry.attributes.position?.count);
}
