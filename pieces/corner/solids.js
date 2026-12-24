// What stops you. Every maker in things.js and porch.js reports its own boxes here while it builds, in its own axes; they come out in world axes.
// { x, z, hx, hz, yaw, y0, y1, n } or, for round things, { x, z, r, y0, y1, n }. Metres; yaw as three.js rotation.y; y0, y1 = bottom and top.
import * as T from 'three';
import { ground } from './snow.js';
export const solids = [], heaps = [];
const p = new T.Vector3();
const put = (B, x0, x1, y0, y1, z0, z1, n) => { p.set((x0 + x1) / 2, 0, (z0 + z1) / 2).applyMatrix4(B.m); const e = B.m.elements, s = Math.hypot(e[0], e[1], e[2]); return { x: p.x, z: p.z, y0: e[13] + y0 * s, y1: e[13] + y1 * s, n, s, yaw: Math.atan2(e[8], e[0]) }; };
export function box(B, x0, x1, y0, y1, z0, z1, n) { const { s, ...o } = put(B, x0, x1, y0, y1, z0, z1, n); solids.push({ ...o, hx: Math.abs(x1 - x0) / 2 * s, hz: Math.abs(z1 - z0) / 2 * s }); }
export function round(B, x, z, r, y0, y1, n) { const { s, yaw, ...o } = put(B, x, x, y0, y1, z, z, n); solids.push({ ...o, r: r * s }); }
// the edges of the place: nobody walks off between the houses or out of the ends
export const EDGE = { x0: -6.6, x1: 6.3, z0: -43, z1: 3.6 };
export function edges() { const { x0, x1, z0, z1 } = EDGE, w = (x, z, hx, hz) => solids.push({ x, z, hx, hz, yaw: 0, y0: -1, y1: 20, n: 'edge' }), zc = (z0 + z1) / 2, hz = (z1 - z0) / 2 + 3, xc = (x0 + x1) / 2, hx = (x1 - x0) / 2; w(x0 - 1.5, zc, 1.5, hz); w(x1 + 1.5, zc, 1.5, hz); w(xc, z0 - 1.5, hx, 1.5); w(xc, z1 + 1.5, hx, 1.5); }
// height you stand on at world x, z: road 0, snow banks, and the heaps on them, into which you sink a little
const C = .15, X0 = -7.2, Z0 = -46, NX = 98, NZ = 340; let H = null;
export function groundMap() {
  H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = ground(X0 + i * C, -(Z0 + j * C));
  const top = H.slice(); for (const [x, y, z, rx, ry, rz] of heaps) for (let j = Math.max(0, Math.ceil((z - rz - Z0) / C)); j < NZ && Z0 + j * C <= z + rz; j++) for (let i = Math.max(0, Math.ceil((x - rx - X0) / C)); i < NX && X0 + i * C <= x + rx; i++) { const q = 1 - ((X0 + i * C - x) / rx) ** 2 - ((Z0 + j * C - z) / rz) ** 2; if (q > 0) { const k = j * NX + i; top[k] = Math.max(top[k], y + ry * Math.sqrt(q)); } }
  for (let k = 0; k < H.length; k++) H[k] += (top[k] - H[k]) * .6; heaps.length = 0;
}
export function height(x, z) { const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / C)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / C)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NX] * (1 - a) + H[k + NX + 1] * a) * b; }
