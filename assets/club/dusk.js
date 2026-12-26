// The light before THE NORTH POLE, painted on when it is built: everything outside goes down into a dirty teal dark, and out of it come the pools of the lamp over the door, the window, the tube by the phone and the red of the sign, with hard edges. It costs a few hundred triangles and no lamp; the four lights in front.js only add what also falls on people and what flickers.
import * as T from 'three';
import { HX, HZ, WALL, FY, DOOR, WINF, rnd } from './plan.js';
import { AWN, VENT } from './yard.js';
const Z = HZ + WALL, X0 = HX + WALL, SID = 0x808973;
// what lies in no light: walls and things; the gaps between the houses. Snow stays the lightest thing there
const DARK = [.50, .60, .58], GAP = [.30, .38, .37], SNOW = [.80, .90, .92];
// place, reach, colour, which way it shines (none = all round), how strongly it takes over
const LAMPS = [
  { at: [DOOR.x + .05, 2.85, Z + .55], r: 3.3, c: [1.18, .93, .52] },
  { at: [(WINF.x0 + WINF.x1) / 2, FY + 1.75, Z - .1], r: 3.0, c: [1.20, .86, .38], out: 1 },
  { at: [4.98, 2.42, Z + .35], r: 2.5, c: [1.02, 1.08, .84] },
  { at: [.75, 5.0, Z + .75], r: 2.9, c: [1.12, .40, .30] },
  { at: [-3.5, 5.6, Z + .35], r: 2.4, c: [1.08, .38, .28] },
  // what of it reaches the snow at the kerb
  { at: [DOOR.x, 1.3, Z + 2.4], r: 1.9, c: [1.15, .92, .52], low: 1 }, { at: [2.4, 1.3, Z + 2.4], r: 1.9, c: [1.15, .84, .40], low: 1 }, { at: [.05, 1.2, Z + 2.5], r: 1.5, c: [1.05, .42, .32], low: 1 }, { at: [4.98, 1.2, Z + 2.3], r: 1.4, c: [1.0, 1.02, .82], low: 1 }];
export function dusk(P, names) {
  const v = new T.Vector3(), n = new T.Vector3(), mats = {}, mat = k => { if (mats[k]) return mats[k]; const p = P.list.get(k), m = new T.Matrix4().compose(new T.Vector3(...p.at), new T.Quaternion().setFromEuler(new T.Euler(...p.rot, 'YXZ')), new T.Vector3(1, 1, 1)); return mats[k] = p.parent ? mat(p.parent).clone().multiply(m) : m; };
  for (const name of names) { const m = mat(name), B = P.list.get(name).B; for (const D of [B.solid, B.cut, B.free]) for (let i = 0; i < D.p.length / 3; i += 3) {
    if (D.k[i * 4 + 1] >= 80) continue; const snow = D.k[i * 4] === 60; v.set(0, 0, 0); n.set(0, 0, 0); for (let j = 0; j < 3; j++) { v.x += D.p[(i + j) * 3] / 3; v.y += D.p[(i + j) * 3 + 1] / 3; v.z += D.p[(i + j) * 3 + 2] / 3; n.x += D.n[(i + j) * 4]; n.y += D.n[(i + j) * 4 + 1]; n.z += D.n[(i + j) * 4 + 2]; } v.applyMatrix4(m); n.transformDirection(m);
    // a whole triangle is lit or it is not: that is what makes the edge hard. Two steps, like everything else here
    let best = 0, L = null; if (name !== 'man') for (const l of LAMPS) { const x = l.at[0] - v.x, y = l.at[1] - v.y, z = l.at[2] - v.z, d = Math.hypot(x, y, z); if (d > l.r || (name === 'awning' && l.c[1] > .5) || (l.low && !snow) || l.out && v.z < Z + .04) continue; const f = (x * n.x + y * n.y + z * n.z) / (d || 1); if (f < .10) continue; const k = (1 - d / l.r) * (.45 + .55 * f); if (k > best) { best = k; L = l; } }
    const step = !L ? 0 : best > .20 ? 1 : best > .07 ? .5 : 0, gap = v.z < Z - .35 && Math.abs(v.x) > X0 - .05 && Math.abs(v.x) < 7.4 && v.y < 3.2, dim = name === 'man' ? [.92, .94, .92] : name === 'awning' && !snow ? [.72, .74, .72] : snow ? (gap ? DARK : name === 'next' ? [.62, .74, .76] : SNOW) : gap ? GAP : DARK, big = name === 'face' && Math.abs(v.z - Z) < .01 || name === 'street' && !snow;
    const f = big || !step ? dim : dim.map((q, j) => q + (L.c[j] - q) * step); for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) { const o = (i + j) * 4 + q; D.c[o] = Math.min(255, Math.round(D.c[o] * f[q])); }
    if (step && !big) for (let j = 0; j < 3; j++) { const o = (i + j) * 4 + 1; D.k[o] = Math.max(D.k[o], step === 1 ? (snow ? 78 : 60) : (snow ? 45 : 34)); } } }
  pools(P.list.get('face').B, P.list.get('yard').B);
}
// On the big flat walls and the pavement the light is a shape of its own, cut out like paper
function pools(F, G) {
  const R = rnd(91), D0 = DOOR.x - DOOR.w / 2 - .09, D1 = DOOR.x + DOOR.w / 2 + .09, top = FY + DOOR.h + .09, wt = FY + WINF.y1 + .02, wb = FY + WINF.y0 - .02;
  // columns from lo(x) to hi(x), never across the door or the window
  const wall = (a, b, lo, hi, c, e, d, w = .17) => { const n = Math.ceil((b - a) / w), X = [...Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), D0, D1, WINF.x0, WINF.x1].filter(x => x >= a - 1e-6 && x <= b + 1e-6).sort((p, q) => p - q), o = { c, t: 'siding', e, ink: 0 }; for (let i = 1; i < X.length; i++) { const p = X[i - 1], q = X[i], m = (p + q) / 2; if (q - p < .004) continue; const hole = m > D0 && m < D1 ? [0, top] : m > WINF.x0 && m < WINF.x1 ? [wb, wt] : null, put = (u0, u1, v0, v1) => { if (Math.max(v0 - u0, v1 - u1) > .01) F.quad([p, u0, Z + d], [q, u1, Z + d], [q, Math.max(u1, v1), Z + d], [p, Math.max(u0, v0), Z + d], o); }, l0 = lo(p), l1 = lo(q), h0 = hi(p), h1 = hi(q); if (!hole) put(l0, l1, h0, h1); else { const [g, h] = hole; put(Math.min(l0, g), Math.min(l1, g), Math.min(h0, g), Math.min(h1, g)); put(Math.max(l0, h), Math.max(l1, h), Math.max(h0, h), Math.max(h1, h)); } } };
  const mul = (c, f) => [16, 8, 0].reduce((s, b, i) => s | Math.min(255, Math.round((c >> b & 255) * f[i])) << b, 0), rag = (x, a) => Math.sin(x * 7.3) * a + Math.sin(x * 17.1 + 1) * a * .6, disc = (x0, y0, a, b, s, cap = 9) => [x => Math.max(0, y0 - b * Math.sqrt(Math.max(0, 1 - ((x - x0) / a) ** 2)) + rag(x, .03)), x => Math.min(cap, y0 + b * Math.sqrt(Math.max(0, 1 - ((x - x0) / a) ** 2)) + rag(x + 3, .03))];
  const DEEP = mul(SID, [.24, .31, .31]), dx = DOOR.x + .02, cap = 2.98;
  // shadow under the eaves, behind the awning, under the box with the fan
  wall(-X0, X0, x => 3.70 + rag(x, .035), () => 4.02, DEEP, .3, .003, .3); wall(AWN[0] - .12, AWN[1] + .16, x => 2.98 + rag(x, .03) - .10 * Math.exp(-(((x + 2.75) / .9) ** 2)), () => 3.74, DEEP, .3, .004, .22); wall(VENT.x - .95, VENT.x + .74, x => 2.86 + rag(x, .03), () => 3.72, DEEP, .3, .004, .22);
  // the lamp over the door: a wide half-light, a warm middle
  { const [l, h] = disc(dx, 1.95, 1.92, 2.1, 0, cap); wall(dx - 1.92, dx + 1.92, l, h, mul(SID, [1.05, .92, .60]), .5, .005); } { const [l, h] = disc(dx, 2.15, 1.36, 1.75, 0, cap); wall(dx - 1.36, dx + 1.36, l, h, mul(SID, [1.78, 1.44, .80]), .78, .006); }
  // the tube by the phone
  { const cx = 4.98, w = 1.0, sh = (k, b) => [x => Math.max(.02, b + 1.5 * (Math.abs(x - cx) / (w * k)) ** 3 + rag(x, .03)), x => 2.60 + rag(x + 1, .02) - .9 * Math.max(0, Math.abs(x - cx) - .4)], [a, b] = sh(1, .55), [c, d] = sh(.72, 1.0); wall(cx - w * .98, Math.min(X0, cx + w), a, b, mul(SID, [.98, 1.12, .96]), .5, .005); wall(cx - w * .70, cx + w * .70, c, d, mul(SID, [1.38, 1.48, 1.24]), .74, .006); }
  // what stands in the light throws a hard shadow: cans and crates to the left of the door, the snowman to the right
  wall(-5.35, -3.66, x => 0 * x, x => 1.16 - .55 * Math.max(0, -4.7 - x) + rag(x, .05), DEEP, .3, .008); wall(-.92, .10, () => 0, x => 2.0 * Math.sqrt(Math.max(0, 1 - ((x + .55) / .66) ** 2)) + rag(x, .02), DEEP, .3, .008, .1);
  // on the pavement: torn pools, flat as spilt milk
  const pool = (x, z, a, b, y, c, e, s = 0) => { const p = []; for (let i = 0; i < 26; i++) { const t = i / 26 * 6.2832, k = .90 + R() * .2; p.push([x + Math.cos(t) * a * k + s * (1 - Math.sin(t)) * .5, y, Math.max(Z + .02, z - Math.sin(t) * b * k)]); } G.poly(p, { c, e, ink: 0 }); };
  pool(dx, Z + 1.05, 1.75, 1.35, .0175, 0x5c5636, .7); pool(dx, Z + .85, 1.15, .95, .0185, 0xb0904c, .79); pool(2.3, Z + 1.25, 2.0, 1.15, .0175, 0x5e522c, .7); pool(2.35, Z + 1.1, 1.45, .75, .0185, 0xbb8a38, .79); pool(4.98, Z + .85, 1.0, .85, .0175, 0x55624b, .7); pool(4.98, Z + .7, .62, .55, .0185, 0x9aa47c, .78);
}
