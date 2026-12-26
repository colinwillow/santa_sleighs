// THE GREY CANVAS OVER HIS OLD COUPE (docs/BIGCAR.md, "old classic under a cover"): one piece of cloth, ROWS by COLS corners, that lies over the car's outline, stirs at the hem, is pulled off over the nose and lies in a heap.
//   const C = carcover(S);  C.root stands like the car.  C.at(t, { q, D, hand, fall, melt }) lays it: D = metres of cloth between nose and hands (REST = nobody holds it), hand = [y, z, how firmly 0..1] of the hem in the car's own metres, fall 0..1 = down to the heap, melt 0..1 = the snow on it is gone
import * as T from 'three';
import { Build } from '../../pieces/corner/build.js';
import { K } from './car.js';
import { flats } from '../../pieces/corner/flat.js';
// the car's outline from the nose backwards: z, y, half the width on top, half the width at the shoulder
const LINE = [[2.90, .92, .80, .99], [1.06, 1.06, .84, 1.03], [.34, 1.67, .78, 1.04], [-.86, 1.67, .78, 1.04], [-1.74, 1.05, .82, 1.03], [-2.72, 1.05, .84, 1.0], [-2.84, .24, .86, 1.0]].map(r => r.map(v => v * K));
const ROWS = 19, COLS = 11, LIFT = .15, HEM = .20, GREY = [0xb3b2a4, 0xaaa99c], HEMC = 0x8f9087, UNDER = 0x4d524f, SNOW = 0xd6ccb0;
// It is a bit too short in front: the bumper, the lower half of the front wheels and one headlight peek out. bare: which side the headlight shows (-1 = the car's right), low, high: where the hem hangs in front on the covered and on the bare side, up: how much higher the side hems are at the nose than behind
const SHORT = { bare: -1, low: .70 * K, high: .93 * K, up: .40 };
// now and then the wind gets under one side: every so many seconds, how long, how high, how far out
const GUST = { every: 7.5, len: 2.3, up: .64, out: .34 };
// the heap: where it lies, seen from the car, and how big
const HEAP = { x: -2.0, z: 4.3, w: 1.05, l: .40 };
const mix = (a, b, k) => a + (b - a) * k, clamp = x => Math.min(1, Math.max(0, x)), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const cut = [0]; for (let i = 1; i < LINE.length; i++) cut.push(cut[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
export const REST = .78, LONG = REST + cut[cut.length - 1], NOSE = LINE[0][0];
export function carcover(S) {
  const root = new T.Group(), B = new Build(), V = Array.from({ length: ROWS * COLS }, () => new T.Vector3()), N = V.map(() => new T.Vector3()), n = (i, j) => i * COLS + j, order = [], hull = []; let t = 0;
  // rows sit where the outline bends, so few are enough
  const s = [0, .36, REST]; for (let i = 1; i < cut.length; i++) { const k = [3, 3, 3, 3, 2, 2][i - 1]; for (let j = 1; j <= k; j++) s.push(REST + mix(cut[i - 1], cut[i], j / k)); }
  const w = Array.from({ length: COLS }, (_, j) => j / (COLS - 1) * 2 - 1), r = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };
  const cell = (i, j, o, back, up) => { const q = [n(i, j), n(i, j + 1), n(i + 1, j + 1), n(i + 1, j)]; if (back) q.reverse(); B.quad([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], { ink: 0, ...o }); for (const k of [0, 1, 2, 0, 2, 3]) { order.push([q[k], back ? -1 : 1, up]); if (o.hull) hull.push(q[k]); } };
  for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < COLS - 1; j++) { const rim = i === 0 || i === ROWS - 2 || j === 0 || j === COLS - 2; cell(i, j, { c: rim ? HEMC : GREY[r(i, j) > .72 ? 1 : 0], hull: 1 }); cell(i, j, { c: UNDER }, true); }
  // a little snow on what lies flat
  for (let i = 3; i < ROWS - 3; i++) for (let j = 3; j < COLS - 4; j++) { const z = LINE.findIndex((_, k) => cut[k] > s[i] - REST + .01), flat = z === 1 || z === 3 || z === 5; if (flat && r(i + 7, j) > .30) cell(i, j, { c: SNOW, snow: 1 }, false, 1); }
  const M = B.meshes(S.mats), solid = B.made.solid, out = B.made.hull, P = solid.geometry.attributes.position, Q = solid.geometry.attributes.normal, HP = out.geometry.attributes.position, HN = out.geometry.attributes.normal; for (const m of M) { m.frustumCulled = false; if (m === solid || m === out) root.add(m); } for (const a of [P, Q, HP, HN]) a.setUsage(T.DynamicDrawUsage);
  const front = u => mix(SHORT.low, SHORT.high, soft(u * SHORT.bare * 1.4 + .25)) - .03 * Math.sin(u * 8);
  // the gust: which side, how strong now, and where along the car it has got to
  let blow = 0, side = 1, along = 0; const wave = d => blow * Math.exp(-(((d - along) / 1.25) ** 2));
  // a point of the outline, d metres behind the edge of the nose, u across from -1 to 1
  const over = (o, d, u, wind) => { let k = 1; while (k < cut.length - 1 && cut[k] < d) k++; const f = Math.max(0, (d - cut[k - 1]) / (cut[k] - cut[k - 1])), a = LINE[k - 1], b = LINE[k], z = mix(a[0], b[0], f), y = mix(a[1], b[1], f), wt = mix(a[2], b[2], f), ws = mix(a[3], b[3], f), e = Math.abs(u), g = Math.sign(u), mir = 1.25 * Math.exp(-(((z - .90) / .42) ** 2)), bum = .13 * (Math.exp(-(((z - 3.1) / .35) ** 2)) + Math.exp(-(((z + 3.05) / .35) ** 2))), sh = Math.min(y, 1.02 * K + .13 * mir);
    if (e < .42) o.set(u / .42 * wt, y + .05 + .02 * (1 - e / .42) - .035 * (1 + Math.sin(d * 5.3)) * (e / .42), z); else if (e < .62) { const h = (e - .42) / .2; o.set(g * (mix(wt + .03, ws + .09, h) + .20 * h * mir), mix(y + .03, sh - .03, h), z); } else { const h = (e - .62) / .38, fold = Math.sin(d * 4.1 + g * 1.3) * .6 + Math.sin(d * 9.7) * .4; o.set(g * (ws + .10 + .20 * (1 - h) * mir + bum * Math.min(1, h * 2) + h * ((g === side ? wave(d) * GUST.out : 0) + .07 + .11 * fold + wind * (.05 + .05 * Math.sin(t * 2.3 + d * 1.9)))), mix(sh - .03, HEM + SHORT.up * soft((z - .2) / 3) + (g === side ? wave(d) * GUST.up : 0) + .07 * Math.sin(d * 3.1 + 1) + wind * .05 * h * Math.max(0, Math.sin(t * 1.7 + d * 1.3)), h), z); }
    if (d > cut[cut.length - 2]) o.y = Math.min(o.y, y + .02); o.y += LIFT; };
  const b = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), edge = new T.Vector3();
  function at(time, { D = REST, hand = null, fall = 0, melt = 0, wind = 1 } = {}) {
    t = time; const gust = wind * (.45 + .55 * Math.max(0, Math.sin(time * .43) + .5 * Math.sin(time * 1.13)));
    { const n = Math.floor(time / GUST.every), x = (time / GUST.every - n) * GUST.every / GUST.len; blow = x < 1 ? wind * Math.sin(Math.PI * x) ** 1.5 * (.75 + .25 * Math.sin(time * 9)) : 0; side = n % 2 ? 1 : -1; along = 1.0 + x * 2.6; }
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const o = V[n(i, j)], u = w[j], d = s[i] - D;
      if (d >= 0) over(o, d, u, gust); else { // between the nose and his hands, or hanging down before the nose
        over(edge, 0, u, 0); const k = -d / D, hy = hand ? mix(front(u), hand[0], hand[2] ?? 1) : front(u), hz = hand ? hand[1] : NOSE + .10, g = hand ? soft((D - REST) / 1.2) : 0; o.set(mix(edge.x, u * mix(.96 * K, .42, g), k), 0, mix(NOSE, hz, hand ? k : Math.sqrt(k)) + (1 - g) * .05 * Math.sin(u * 7 + k * 2) * k + (hand ? 0 : gust * k * .06 * Math.sin(time * 2 + u * 3))); const low = Math.min(edge.y, .95 * K + LIFT); o.y = Math.max(.04, mix(low, hy, k) - g * .30 * Math.sin(Math.PI * k) + g * .05 * Math.sin(u * 9 + k * 5) - g * Math.abs(u) * .22 * (1 - k * .4)); }
      if (fall > 0) { const f = soft(fall * 1.5 - (i / ROWS) * .5), q = r(i, j), m = Math.sin(i * 1.7 + j * .9) * .5 + Math.sin(i * .8 - j * 1.6) * .5, en = 1 - Math.max(Math.abs(u), Math.abs(i / (ROWS - 1) * 2 - 1)) ** 4; b.set(HEAP.x + u * HEAP.w * (.85 + .25 * Math.sin(i * 1.3)) + .10 * Math.sin(i * 2.4), .035 + en * (.05 + .15 * Math.max(0, m) + .05 * q), HEAP.z - (s[i] - LONG / 2) * HEAP.l + .12 * Math.sin(j * 1.9 + i)); o.lerp(b, f); o.y += Math.sin(Math.PI * f) * .10; } }
    // smooth normals from the neighbours
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { e1.subVectors(V[n(i, Math.min(COLS - 1, j + 1))], V[n(i, Math.max(0, j - 1))]); e2.subVectors(V[n(Math.min(ROWS - 1, i + 1), j)], V[n(Math.max(0, i - 1), j)]); N[n(i, j)].crossVectors(e1, e2).normalize(); }
    const R = v => Math.round(v * 127), lift = .022 * (1 - melt) - .03 * melt; for (let k = 0; k < order.length; k++) { const [q, f, up] = order[k], p = V[q], m = N[q], l = up ? lift : f < 0 ? s[q / COLS | 0] >= D && Math.abs(w[q % COLS]) < .7 ? -.16 : -.03 : 0; P.setXYZ(k, p.x + m.x * l, p.y + m.y * l, p.z + m.z * l); Q.array[k * 4] = R(m.x * f); Q.array[k * 4 + 1] = R(m.y * f); Q.array[k * 4 + 2] = R(m.z * f); }
    for (let k = 0; k < hull.length; k++) { const p = V[hull[k]], m = N[hull[k]]; HP.setXYZ(k, p.x, p.y, p.z); HN.array[k * 4] = R(m.x); HN.array[k * 4 + 1] = R(m.y); HN.array[k * 4 + 2] = R(m.z); } for (const x of [P, Q, HP, HN]) x.needsUpdate = true; }
  at(0); S.scene.add(root); flats(S).add({ root, r: [1.15, 3.1], h: 1.4, on: () => root.visible && !C.down && !C.under });
  // corner(i): where the hem is he holds, left and right, in the world
  const C = { root, at, tris: order.length / 3 + hull.length / 3, down: false, hem: (side, o) => root.localToWorld(o.copy(V[n(0, side < 0 ? 3 : COLS - 4)])) }; return C;
}
