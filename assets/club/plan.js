// THE NORTH POLE, in numbers. One room, 11 x 10 metres. +z = the street door, -z = behind the curtain, +x = the windows.
import { rnd } from '../../pieces/corner/build.js';
// H, CEIL: the ceiling in the room, low; TALL0, CEIL0: the walls of the house, as the street sees them
export const HX = 5.5, HZ = 5, FY = .3, H = 2.95, CEIL = FY + H, TALL0 = 3.2, CEIL0 = FY + TALL0, WALL = .22;
// the pictures in plates.webp (plates.py)
export const PL = { wall: [0, 0, 1024, 512], front: [1024, 0, 1024, 384], floor: [1024, 384, 512, 512], bartop: [0, 512, 512, 512], ceiling: [512, 512, 512, 512], velvet: [0, 1024, 1024, 384], poster_glo: [1024, 1024, 256, 384], poster_snow: [1280, 1024, 256, 384], poster_milk: [1536, 1024, 256, 384], poster_hat: [1792, 1024, 256, 384], window: [0, 1408, 384, 576], night: [1536, 384, 384, 256], clock: [1920, 384, 128, 128], list: [1920, 512, 84, 128], two: [1536, 640, 256, 170], touch: [1792, 640, 256, 170], tap: [384, 1408, 192, 128], naughty: [576, 1408, 192, 96], nice: [576, 1504, 144, 96], mittens: [384, 1536, 192, 64], slips: [768, 1408, 384, 256], cow: [1152, 1408, 256, 256], keys: [384, 1664, 576, 384], sweaters: [1024, 1664, 384, 384], photos: [1408, 1408, 640, 384], pad: [1408, 1792, 256, 256], pinball: [1664, 1792, 256, 256] };
// THE FLOOR (Dec 26, "a literal strip club looking thing"): a wide low stage at the curtain and a catwalk that runs out of it towards the door. SX = the middle of both, SZ = where the act stands (gloria_act.js), SH = how high
export const SX = -1.0, SZ = -1.95, SH = .5, BACK = { x0: -2.95, x1: 1.15, z0: -4.7, z1: -2.45 }, CAT = { x0: SX - .68, x1: SX + .68, z1: 1.75 }, STEPS = 2;
// the rail at the steps, on the left when one goes up: across, from .. to deep, how high there
export const RAIL = { x: SX - .50, z: [1.62, 2.50], y: [FY + SH + .84, FY + .85] };
// every place on the two one can stand on
export const onStage = (x, z, r = 0) => (x > BACK.x0 - r && x < BACK.x1 + r && z < BACK.z1 + r) || (x > CAT.x0 - r && x < CAT.x1 + r && z < CAT.z1 + r);
// the bar: from the taps at the back wall forward, a bow, then towards the wall on the right. n = the side the guests are on
export const BX = 2.5, BZ = .5, RB = 1.0, BW = .3, TOP = 1.02, L1 = 4.6, ARC = Math.PI / 2 * RB, L2 = 1.1;
export const BAR = { all: L1 + ARC + L2, L1, ARC, cuts: Array.from({ length: 10 }, (_, i) => L1 + ARC * i / 9),
  at(s) { if (s <= L1) return { x: BX, z: BZ - L1 + s, nx: -1, nz: 0 }; if (s >= L1 + ARC) return { x: BX + RB + s - L1 - ARC, z: BZ + RB, nx: 0, nz: 1 }; const a = (s - L1) / RB, c = Math.cos(a), n = Math.sin(a); return { x: BX + RB - c * RB, z: BZ + n * RB, nx: -c, nz: n }; } };
// stools: how far along the bar; a sitter's middle is OUT from the bar's middle line, his glass stands LANE from it
export const STOOLS = [1.0, 2.6, 3.82, 4.62, 5.42, 6.15], ROGER = 6.95, HAT = 6.5, LAMPS = [.9, 2.6, 4.2, 5.6], OUT = .62, LANE = .235;
export const DOOR = { x: -2.6, w: 1.1, h: 2.2 }, WINF = { x0: .7, x1: 3.9, y0: .95, y1: 2.5 }, WINR = [{ z: -1.5, w: 1.35 }, { z: 1.55, w: 1.35 }].map(w => ({ ...w, y0: .95, y1: 2.5 }));
export const SPOT = [1.35, FY + 2.42, 2.35], TAP = { x0: 1.97, x1: 4.02, z0: -4.98, z1: -4.1 }, CURT = { z: -4.15, x: 1.72, top: FY + 2.52 };
// two candy canes hold up the ceiling (POLES[0] turns), the four lamps on their beam: [across, colour]
export const POLES = [[-2.62, -2.80], [.82, -2.80]], CANS = [[-2.35, 0], [-1.62, 1, 1], [-.38, 1, 1], [.35, 0]], CANZ = -1.75;
// armchairs at the catwalk: [x, z, which way it looks]. Free places: HOLLY (the pole on the left), CAROL (the back stage, right), the bead curtain to the lap room (left wall)
export const CHAIRS5 = [[-3.05, -.55, 1.30], [-3.05, .85, 1.75], [1.00, -1.15, -1.45]], HOLLY = [-2.25, -2.75], CAROL = [.35, -3.0], BEADS = { z: -2.75, w: .9 }, BOOTH = { x0: -5.45, x1: -4.10, z0: -4.75, z1: -3.45 };
export const TABLES = [[4.28, 3.80], [2.95, 4.35], [1.15, 4.10]], LEAK = [5.05, .45], FAN = [.55, 3.15];
// a flat surface out of many small ones, so that painted light can lie on it. O corner, D along, E up (unit vectors; the face looks along D x E), tile = { pl, w, h }: metres one picture covers; every other one is mirrored. holes [u0, u1, v0, v1]
export function sheet(B, O, D, E, w, h, tile, holes = [], cell = .5, o = {}) {
  const cuts = (len, t, k) => { const n = Math.max(1, Math.round(t / cell)), L = [0, len]; for (let i = 1; i * t / n < len; i++) L.push(i * t / n); for (const q of holes) L.push(q[k], q[k + 1]); return [...new Set(L.filter(x => x >= 0 && x <= len).map(x => +x.toFixed(4)))].sort((a, b) => a - b); }, U = cuts(w, tile.w, 0), V = cuts(h, tile.h, 2), at = (u, v) => [0, 1, 2].map(i => O[i] + D[i] * u + E[i] * v);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < V.length; j++) { const a = U[i - 1], b = U[i], c = V[j - 1], d = V[j], m = (a + b) / 2, n = (c + d) / 2; if (b - a < .004 || d - c < .004 || holes.some(q => m > q[0] && m < q[1] && n > q[2] && n < q[3])) continue; const f = (x, m, t) => { const k = Math.floor(m / t), q = x / t - k; return k % 2 ? 1 - q : q; }; B.quad(at(a, c), at(b, c), at(b, d), at(a, d), { pl: Array.isArray(tile.pl) ? tile.pl : PL[tile.pl], c: tile.c || 0xffffff, ink: 0, uv: [f(a, m, tile.w), f(c, n, tile.h), f(b, m, tile.w), f(d, n, tile.h)], ...o }); }
}
export { rnd };
