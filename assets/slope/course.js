// The run itself, made by hand: where it goes, how steep and how wide it is, what stands on it. No pictures in here, only numbers, so it can be checked without a screen (node assets/slope/check.mjs).
// s = metres down the run (the world's -z), d = metres to the right of its middle line, seen the way he rides
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smooth = sm;
//   s, middle x, drop per metre, half width
const LINE = [
  [-40, 0, 0, 13], [0, 0, .06, 13], [16, 0, .32, 18], [80, 5, .23, 25], [165, -14, .19, 26],
  [235, -8, .24, 23], [325, 17, .21, 21], [410, 5, .22, 19], [448, 0, .21, 13], [468, 0, .19, 12],
  [490, 0, .36, 11], [545, -15, .23, 10], [605, 13, .22, 10], [665, -13, .22, 10], [722, 5, .22, 12], [762, 0, .17, 20],
  [800, 0, .20, 24], [900, 0, .20, 24], [945, 0, .17, 17], [984, 0, .15, 14], [998, 0, .40, 14], [1035, -3, .34, 13],
  [1075, -6, .19, 11], [1130, 8, .17, 9], [1190, -4, .20, 10], [1245, 0, .36, 15], [1300, 0, .33, 15], [1345, 0, .13, 14],
  [1352, 0, .55, 17], [1400, 0, .60, 24], [1445, 0, .38, 28], [1500, 0, .17, 32], [1560, 0, .07, 36], [1640, 0, .02, 40], [1800, 0, 0, 44]];
export const END = 1560, LAST = 1700;
const row = (s, k) => { let i = 1; while (i < LINE.length - 1 && LINE[i][0] < s) i++; const a = LINE[i - 1], b = LINE[i], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))), u = (1 - Math.cos(t * Math.PI)) / 2; return a[k] + (b[k] - a[k]) * u; };
const S0 = -40, N = 1861, X = new Float32Array(N), Y = new Float32Array(N), W = new Float32Array(N); { let y = 0; for (let i = 0; i < N; i++) { const s = S0 + i; X[i] = row(s, 1); W[i] = row(s, 3); Y[i] = y; y -= row(s + .5, 2); } }
// tables with a soft curve between the metres
const tab = (A, s) => { const f = Math.min(N - 3, Math.max(1, s - S0)), i = Math.floor(f), t = f - i, a = A[i - 1], b = A[i], c = A[i + 1], d = A[i + 2]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
export const mid = s => tab(X, s), wide = s => tab(W, s), base = s => tab(Y, s);
// jumps: where the lip is, how long and how high the ramp, half its width
export const JUMPS = [{ s: 470, l: 17, h: 2.1, w: 12 }, { s: 985, l: 26, h: 4.4, w: 5.5 }, { s: 1345, l: 36, h: 6.2, w: 9 }];
export const CABIN = { s0: 986.4, s1: 994.4, w: 4.6, eave: 2.9, top: 5.0 };
const win = (s, a, b, c, d) => sm(a, b, s) * (1 - sm(c, d, s));
export const GULLY = s => win(s, 478, 505, 705, 750), FORK = s => win(s, 772, 806, 888, 928), RIDGE = s => win(s, 1062, 1092, 1182, 1250);
// the cold way at the fork is ice
export const ice = (s, d) => sm(.25, .8, FORK(s)) * sm(5.5, 7.5, d) * (1 - sm(14, 16, d));
export const deep = s => sm(1470, 1560, s);
// height without the cabin
export function snow(s, d) {
  const w = wide(s), a = Math.abs(d), g = GULLY(s), r = RIDGE(s), f = FORK(s); let y = base(s);
  const o = a - w, bank = o > 0 ? 8.5 * sm(0, 15, o) + 9 * sm(21, 40, o) : 0, q = Math.max(0, a - 3.6), pipe = q < 9.6 ? q * q * .082 : 7.56 + 1.6 * (1 - Math.exp(-(q - 9.6) * .5)) + 9 * sm(20, 40, q);
  let side = bank + (pipe - bank) * g;
  // the ridge: soft top, both flanks fall away into a trough one can ride along
  if (r > 0) { const fall = -14 * sm(3.4, 19, a) + 23 * sm(29, 46, a); side += (fall - side) * r; }
  // the fork: rock in the middle, a high shelf on the left, a cold trench on the right
  if (f > 0) { side += f * (3.6 * sm(3, 8, -d) - 3.4 * sm(4, 9, d) * (1 - sm(15, 22, d)) + 6.5 * Math.exp(-Math.pow(d / 3.6, 4))); }
  // right at the top the sides are low: the road from the town comes in there (pieces/town/downhill.js)
  side *= sm(-14, 34, s); y += side;
  // so that he is never just sliding on a plane: long swells, humps one feels in the knees, none where he takes off or lands
  let calm = sm(14, 40, s) * (1 - .75 * deep(s)); for (const j of JUMPS) calm *= 1 - (1 - sm(j.w, j.w + 6, a) * .6) * sm(j.s - j.l - 14, j.s - j.l, s) * (1 - sm(j.s + 6, j.s + 24, s));
  y += calm * (.42 * Math.sin(s * .235 + d * .07) * (.6 + .4 * Math.sin(s * .041 + 1)) + .26 * Math.sin(s * .41 + Math.sin(d * .31) * 2.2) * Math.sin(d * .29 + s * .05) + .35 * Math.sin(d * .19 - s * .063 + 2) * (1 - g));
  for (const j of JUMPS) if (s > j.s - j.l && s <= j.s) { const t = (s - j.s + j.l) / j.l; y += j.h * t * t * (1 - sm(j.w, j.w + 4.5, a)); }
  return y;
}
const roofAt = (s, d) => { const c = CABIN; if (s < c.s0 - .3 || s > c.s1 + .5 || Math.abs(d) > c.w + .5) return -1e9; const m = (c.s0 + c.s1) / 2, k = 1 - Math.abs(s - m) / ((c.s1 - c.s0) / 2 + .5); return floorY + c.eave + (c.top - c.eave) * Math.max(0, k); };
const floorY = base((CABIN.s0 + CABIN.s1) / 2);
export const cabinY = floorY;
// what he rides on: the snow, or the cabin's roof
export const ground = (x, z) => { const s = -z, d = x - mid(s); return Math.max(snow(s, d), roofAt(s, d)); };
export const rnd = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---- the milk: s, d in between straight; up = metres above the snow, where the row leads through the air
const ROWS = [
  [[52, 0], [80, 7], [112, 10], [142, 2], [170, -8], [200, -10]],
  [[246, -6], [268, 3], [290, 8], [312, 1], [336, -8], [360, -4], [384, 5], [412, 6], [436, 0]],
  [[516, 2], [534, 9], [554, 8], [572, -2], [592, -9.5], [612, -8], [632, 3], [650, 9.5], [672, 8], [694, -3]],
  [[790, -9], [815, -11], [850, -10.5], [885, -11], [905, -9]],
  [[798, 9], [820, 11], [850, 10], [880, 11.5], [900, 10]],
  [[1096, 0], [1130, 1.5], [1170, -1.5], [1186, 0]],
  [[1262, -5], [1285, 0], [1312, 0]]];
const ARCS = [{ s: 474, to: 492, v: 3 }, { s: 989, to: 1022, v: 5 }, { s: 1350, to: 1408, v: 8 }];
export function milk() {
  const out = []; for (const R of ROWS) for (let s = R[0][0]; s <= R.at(-1)[0]; s += 4.2) { let i = 1; while (R[i][0] < s) i++; const [a, b] = [R[i - 1], R[i]], d = a[1] + (b[1] - a[1]) * sm(a[0], b[0], s); out.push({ s, d, up: .62 }); }
  for (const a of ARCS) { const j = JUMPS.find(j => Math.abs(j.s - a.s) < 8), y0 = snow(j.s, 0), V = 24; for (let s = a.s; s <= a.to; s += 4.8) { const t = (s - j.s) / V, y = y0 + a.v * t - 9 * t * t + .9; out.push({ s, d: 0, up: Math.max(.62, y - ground(mid(s), -s)) }); } }
  return out.map(m => ({ x: mid(m.s) + m.d, z: -m.s, y: ground(mid(m.s) + m.d, -m.s) + m.up, s: m.s }));
}
// how far from the row of milk a spot is: nothing stands in its way
const free = (s, d) => { let b = 99; for (const R of ROWS) { if (s < R[0][0] - 6 || s > R.at(-1)[0] + 6) continue; let i = 1; while (i < R.length - 1 && R[i][0] < s) i++; b = Math.min(b, Math.abs(d - (R[i - 1][1] + (R[i][1] - R[i - 1][1]) * sm(R[i - 1][0], R[i][0], s)))); } return b; };
// ---- trees: the ones he weaves through set by hand, the wood beside the run from a fixed dice
const GROVE = [[238, 6], [244, -14], [252, 11], [256, -11], [263, -3], [268, 12], [272, -9], [281, 0], [285, 16], [290, -13], [297, -3], [301, 14], [306, -9], [313, 8], [318, -14], [323, 3], [329, 13], [333, -1], [340, -16], [344, 4], [349, 14], [355, -11], [360, 4], [366, 12], [371, -11], [377, -2], [383, -15], [388, 13], [394, -2], [399, 14], [404, -10], [410, -1], [416, 13], [421, -9], [428, 9]];
export function trees() {
  const R = rnd(41), out = [], put = (s, d, h, solid) => { const x = mid(s) + d; out.push({ x, z: -s, y: ground(x, -s) - .15, h, a: R() * 6.28, solid, kind: R() < .5 ? 0 : 1, s }); };
  for (const [s, d] of GROVE) put(s, d, 6.2 + R() * 3, true);
  for (const [s, d] of [[60, -17], [96, -12], [128, 18], [150, -19], [190, 8], [205, 14], [1262, 11], [1280, -11], [1230, -13], [940, -13], [936, 13], [960, 12], [964, -12], [1012, 11], [1024, -12]]) put(s, d, 5 + R() * 3, true);
  for (let s = -20; s < 1690; s += 2.1) for (const q of [-1, 1]) { const g = GULLY(s), r = RIDGE(s); if (R() > (s > 1440 ? .3 : g > .3 ? .5 : .72)) continue; const from = r > .3 ? 27 : g > .5 ? 20 : wide(s) + 7, d = q * (from + Math.pow(R(), 1.7) * 34); if (free(s, d) < 2.5) continue; put(s, d, 5.5 + R() * 5.5, true); }
  return out;
}
export const ROCKS = [[806, 0, 2.6], [818, -1, 2.2], [830, .8, 3], [845, -.6, 2.5], [858, .6, 2.8], [872, -.4, 2.4], [884, .4, 2], [118, -16, 1.6], [222, 17, 1.8], [735, -13, 1.8], [738, 13, 1.7], [1100, 19, 2], [1160, -20, 2.2]].map(([s, d, r], i) => { const x = mid(s) + d; return { x, z: -s, y: ground(x, -s), r, a: i * 1.7, s }; });
export const CRATES = [[132, -4], [134, -2.6], [133, 14], [210, -3], [211.2, 1], [352, -6], [745, 6], [746, 7.6], [748, -6], [842, 13.5], [868, 8], [936, 3], [937.4, -4.6], [1060, 4], [1254, 5], [1255, 6.6], [1290, -7], [1464, 6], [1466, -8]];
export const SNOWMEN = [[104, 3], [184, -14], [226, 4], [756, 0], [835, -14], [928, -2], [1050, -5], [1272, 7], [1476, 0], [1488, 9]];
// gnomes on sleds: from where on, on which side they come
export const GNOMES = [[88, 1], [205, -1], [560, 1], [688, -1], [782, 1], [880, -1], [1098, 1], [1252, -1], [1268, 1], [1430, 1], [1446, -1]];
