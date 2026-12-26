// THE NORTH POLE, in numbers. One room, 11 x 10 metres. +z = the street door, -z = behind the curtain, +x = the windows.
import { rnd } from '../../pieces/corner/build.js';
export const HX = 5.5, HZ = 5, FY = .3, H = 3.2, CEIL = FY + H, WALL = .22;
// the pictures in plates.webp (plates.py)
export const PL = { wall: [0, 0, 1024, 512], front: [1024, 0, 1024, 384], floor: [1024, 384, 512, 512], stage: [1536, 384, 512, 512], bartop: [0, 512, 512, 512], ceiling: [512, 512, 512, 512], velvet: [0, 1024, 1024, 384], poster_glo: [1024, 1024, 256, 384], poster_snow: [1280, 1024, 256, 384], poster_milk: [1536, 1024, 256, 384], poster_hat: [1792, 1024, 256, 384], window: [0, 1408, 384, 576], tv: [384, 1408, 384, 256], slips: [768, 1408, 384, 256], cow: [1152, 1408, 256, 256], keys: [384, 1664, 576, 384], sweaters: [1024, 1664, 384, 384], photos: [1408, 1408, 640, 384], pad: [1408, 1792, 256, 256], pinball: [1664, 1792, 256, 256] };
// the stage, and the bar round it: a horseshoe, open at the back right, where one gets in
export const SX = 0, SZ = -1.95, SR = 1.3, SH = .5, BZ = -1.15, RB = 2.5, BW = .3, TOP = 1.02;
export const L1 = 2.95, ARC = Math.PI * RB, L2 = 1.75;
export const BAR = { all: L1 + ARC + L2, L1, ARC, cuts: Array.from({ length: 23 }, (_, i) => L1 + ARC * i / 22),
  at(s) { if (s <= L1) return { x: SX - RB, z: BZ - L1 + s, nx: -1, nz: 0 }; if (s >= L1 + ARC) return { x: SX + RB, z: BZ - (s - L1 - ARC), nx: 1, nz: 0 }; const a = Math.PI - (s - L1) / RB, c = Math.cos(a), n = Math.sin(a); return { x: SX + c * RB, z: BZ + n * RB, nx: c, nz: n }; } };
// stools: how far along the bar; a sitter's middle is OUT from the bar's middle line, his glass stands LANE from it
export const STOOLS = [2.75, 3.9, 5.05, 6.2, 7.35, 8.5, 9.65, 10.8], ROGER = 11.95, HAT = 8.95, LAMPS = [2.3, 4.45, 6.75, 8.95, 11.0], OUT = .62, LANE = .235;
export const DOOR = { x: -2.6, w: 1.1, h: 2.2 }, WINF = { x0: .7, x1: 3.9, y0: .95, y1: 2.5 }, WINR = [{ z: -1.5, w: 1.35 }, { z: 1.55, w: 1.35 }].map(w => ({ ...w, y0: .95, y1: 2.5 }));
export const SPOT = [2.05, FY + 2.62, 2.15], TAP = { x0: -4.25, x1: -2.2, z0: -4.98, z1: -4.1 }, CURT = { z: -4.15, x: 1.72, top: FY + 2.74 }, POLE = [-.82, SZ - .75];
export const TABLES = [[4.72, 3.85], [2.95, 4.35], [1.15, 4.10]], LEAK = [5.0, .05], FAN = [-1.35, 3.35];
// a flat surface out of many small ones, so that painted light can lie on it. O corner, D along, E up (unit vectors; the face looks along D x E), tile = { pl, w, h }: metres one picture covers; every other one is mirrored. holes [u0, u1, v0, v1]
export function sheet(B, O, D, E, w, h, tile, holes = [], cell = .5, o = {}) {
  const cuts = (len, t, k) => { const n = Math.max(1, Math.round(t / cell)), L = [0, len]; for (let i = 1; i * t / n < len; i++) L.push(i * t / n); for (const q of holes) L.push(q[k], q[k + 1]); return [...new Set(L.filter(x => x >= 0 && x <= len).map(x => +x.toFixed(4)))].sort((a, b) => a - b); }, U = cuts(w, tile.w, 0), V = cuts(h, tile.h, 2), at = (u, v) => [0, 1, 2].map(i => O[i] + D[i] * u + E[i] * v);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < V.length; j++) { const a = U[i - 1], b = U[i], c = V[j - 1], d = V[j], m = (a + b) / 2, n = (c + d) / 2; if (b - a < .004 || d - c < .004 || holes.some(q => m > q[0] && m < q[1] && n > q[2] && n < q[3])) continue; const f = (x, m, t) => { const k = Math.floor(m / t), q = x / t - k; return k % 2 ? 1 - q : q; }; B.quad(at(a, c), at(b, c), at(b, d), at(a, d), { pl: PL[tile.pl], c: tile.c || 0xffffff, ink: 0, uv: [f(a, m, tile.w), f(c, n, tile.h), f(b, m, tile.w), f(d, n, tile.h)], ...o }); }
}
export { rnd };
