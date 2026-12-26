// THE BEDSHEET WITH THE TUNNEL ON IT. He painted it himself: a black mouth, a ring of stones, a road that does not quite meet it. It hangs on a line beside his garage (outside.js in this folder's sheet set), he drives into it, and it comes along over his windscreen (bay.js).
//   sheet(B, at, o): at(u, v, lift) = where a point of the cloth is; u -1..1 across, v 0..1 from the hem up; lift = that far off the cloth, on the painted side. o.n, o.m = how many pieces across and up; o.back = also from behind
import { skin } from '../cars/rig.js';
const LINEN = 0xe2dac2, GRASS = 0x7d9465, STONE = [0xa9a08a, 0x8f8877, 0xb8ad94], SKY = 0xa9c2c0, DARK = 0x101311, ROAD = 0x6e6a60;
export function sheet(B, at0, o = {}) {
  // the paint lies on the same folds as the cloth: between the corners of its pieces everything is straight
  const n = o.n || 8, m = o.m || 8, at = (u, v, l = 0) => { const x = Math.max(0, Math.min(n - 1e-6, (u + 1) / 2 * n)), y = Math.max(0, Math.min(m - 1e-6, v * m)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = (p, w) => at0(-1 + 2 * p / n, w / m, l * 2.2), A = q(i, j), C = q(i + 1, j), D = q(i, j + 1), E = q(i + 1, j + 1); return A.map((_, k) => (A[k] * (1 - a) + C[k] * a) * (1 - b) + (D[k] * (1 - a) + E[k] * a) * b); }, cloth = { c: LINEN, t: 'cloth', hull: 0, ink: 0, e: .22 };
  const strip = (l, r, v0, v1, k, c, h) => { for (let j = 0; j < k; j++) { const a = v0 + (v1 - v0) * j / k, b = v0 + (v1 - v0) * (j + 1) / k; for (let i = 0; i < n; i++) { const x0 = -1 + 2 * i / n, x1 = x0 + 2 / n, f = x => Math.max(x0, Math.min(x1, x)), p = [f(l(a)), f(r(a)), f(r(b)), f(l(b))]; if (p[1] - p[0] + p[2] - p[3] < 1e-4) continue; B.quad(at(p[0], a, h), at(p[1], a, h), at(p[2], b, h), at(p[3], b, h), { ...cloth, c }); } } };
  skin(B, n, m, (i, j) => at0(-1 + 2 * i / n, j / m, 0), { ...cloth, flip: 0 }); if (o.back) skin(B, n, m, (i, j) => at0(-1 + 2 * i / n, j / m, -.006), { ...cloth, c: 0xc9c1a8, flip: 1 });
  // sky and grass, laid on with the broad brush: they stop where the paint ran out
  for (const s of [-1, 1]) { strip(() => s < 0 ? -.94 : .62, () => s < 0 ? -.62 : .92, .10, .30, 2, GRASS, .006); strip(() => s < 0 ? -.90 : .70, () => s < 0 ? -.70 : .86, .62, .80, 2, SKY, .006); }
  // the mouth of the tunnel: straight sides, then an arch that has slipped a little
  const W = .50, V1 = .46, TOP = .84, half = v => v < V1 ? W : W * Math.sqrt(Math.max(0, 1 - ((v - V1) / (TOP - V1)) ** 2)), off = v => .03 * v;
  strip(v => off(v) - half(v), v => off(v) + half(v), .13, TOP, 10, DARK, .010);
  // the road into it, with a dotted line
  strip(v => -.40 + (v - .02) * .9, v => .44 - (v - .02) * .7, .02, .14, 2, ROAD, .012);
  for (let i = 0; i < 3; i++) strip(() => -.02, () => .05, .16 + i * .10, .21 + i * .10, 1, 0xe0c56a, .016);
  // stones round it
  const R = []; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) R.push([s * (W + .07), .17 + i * .085]); for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; R.push([off(.7) + Math.cos(a) * (W + .07), V1 + .02 + Math.sin(a) * (TOP - V1 + .035)]); }
  R.forEach(([u, v], i) => { const du = .066, dv = .034; B.quad(at(u - du, v - dv, .014), at(u + du * .9, v - dv * 1.1, .014), at(u + du, v + dv, .014), at(u - du * .85, v + dv * .9, .014), { ...cloth, c: STONE[i % 3], ink: .006 }); });
}
// the same cloth over bonnet and windscreen of his car, in the car's own axes: [height, forward] from its hem to the roof
const LIE = [[.96, 2.90], [1.20, 2.72], [1.30, 2.1], [1.33, 1.5], [1.30, 1.02], [1.95, .46], [2.03, .05]], len = [0]; for (let i = 1; i < LIE.length; i++) len.push(len[i - 1] + Math.hypot(LIE[i][0] - LIE[i - 1][0], LIE[i][1] - LIE[i - 1][1]));
export function drape(B) {
  const all = len[len.length - 1]; sheet(B, (u, v, l = 0) => { const s = Math.max(0, Math.min(1, v)) * all; let i = 1; while (i < LIE.length - 1 && len[i] < s) i++; const k = (s - len[i - 1]) / (len[i] - len[i - 1]), y = LIE[i - 1][0] + (LIE[i][0] - LIE[i - 1][0]) * k, z = LIE[i - 1][1] + (LIE[i][1] - LIE[i - 1][1]) * k, d = Math.max(0, Math.abs(u) - .72) / .28; return [u * (1.14 - .06 * d * d), y + l * 1.2 - .42 * d * d + .025 * Math.sin(u * 7 + v * 9), z + l * .8 + .03 * Math.sin(u * 5)]; }, { n: 10, m: 7, back: 1 });
}
