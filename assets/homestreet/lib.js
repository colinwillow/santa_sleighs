// WHAT THE NEW HOUSES OF HOME STREET ARE MADE OF: walls, roofs, doors and windows in the paints of the first street (pieces/corner). x to the right as you face the house, y up, z out to the road; the front wall stands at z 0. They stand in deep snow, so walls begin at LOW.
import * as T from 'three';
import { C, bulb, icicle } from '../../pieces/corner/porch.js';
import { win } from '../../pieces/corner/walls.js';
export { C, win, bulb, icicle, T };
export const LOW = -.6, TRIM = { c: C.trim, t: 'paint' }, TIN = { c: C.tin, t: 'metal' }, CONC = { c: C.conc, t: 'metal', ink: .017 };
export const at = (B, x, y, z, ry, f, rx = 0, rz = 0) => { B.push(x, y, z, ry, rx, rz); f(); B.pop(); };
// a flat piece that looks towards `to`, whichever way its corners were given
export function face(B, p, to, o) { const u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? [...p].reverse() : p; B.poly(l, o); }
// one slope of a roof: from its low edge [x, y] to its high one, z0 (front) to z1 (back), th thick; snow along the front edge
export function slope(B, a, b, z0, z1, { th = .16, c = C.trim, under = C.soffit, cap = true } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), up = (p, k) => [p[0], p[1] + k], q = (p, z) => [p[0], p[1], z], A = up(a, th), D = up(b, th), side = Math.sign(a[0] - b[0]) || 1, R = { c: 0xffffff, t: 'roof', snow: 0, keepUV: [len, Math.abs(z1 - z0)], turn: 1, ink: .014 };
  const l = [q(A, z0), q(D, z0), q(D, z1), q(A, z1)]; if (side > 0) B.quad(l[3], l[2], l[1], l[0], R); else B.quad(...l, R);
  face(B, [q(a, z0), q(b, z0), q(b, z1), q(a, z1)], [0, -1, 0], { c: under, t: 'planks', ink: .012 }); for (const [z, s] of [[z0, 1], [z1, -1]]) face(B, [q(a, z), q(b, z), q(D, z), q(A, z)], [0, 0, s], { c, t: 'paint', ink: .016 }); face(B, [q(a, z0), q(A, z0), q(A, z1), q(a, z1)], [side, 0, 0], { c, t: 'paint', ink: .014 });
  if (cap) B.cap([A[0], A[1] - .01, z0 - .1], [D[0], D[1] - .01, z0 - .1], .26, .1, { drip: .7, rim: 1 });
}
// the whole roof, its gable to the road: over a house from x -w to w, eaves at ye, ridge at yp
export function gable(B, w, ye, yp, d, { ov = .35, out = .4, wall, x = 0, back = true, ...o } = {}) { const k = (yp - ye) / w, lo = ye - ov * k; for (const s of [-1, 1]) slope(B, [x + s * (w + ov), lo], [x, yp], out, -d - .2, o); if (wall) { B.poly([[x - w, ye, 0], [x + w, ye, 0], [x, yp, 0]], { ...wall, ink: 0 }); if (back) B.poly([[x + w, ye, -d], [x - w, ye, -d], [x, yp, -d]], { ...wall, ink: 0 }); } }
// a roof whose long side looks at the road: the front slope, the back one, the two ends
export function long(B, x0, x1, ye, yp, d, { out = .45, end = .3, wall, c = C.trim, th = .16 } = {}) {
  const m = -d / 2, k = (yp - ye) / (d / 2), lo = ye - out * k, R = { c: 0xffffff, t: 'roof', keepUV: [x1 - x0 + 2 * end, Math.hypot(d / 2, yp - ye)], ink: .014 }, a = x0 - end, b = x1 + end;
  B.quad([a, lo + th, out], [b, lo + th, out], [b, yp + th, m], [a, yp + th, m], R); B.quad([b, lo + th, -d - out], [a, lo + th, -d - out], [a, yp + th, m], [b, yp + th, m], R);
  for (const [z, s] of [[out, 1], [-d - out, -1]]) { B.box(a, b, lo, lo + th, z - .03, z + .03, { c, t: 'paint', ink: .014 }); face(B, [[a, lo, z], [b, lo, z], [b, yp, m], [a, yp, m]], [0, -1, 0], { c: C.soffit, t: 'planks', ink: 0 }); }
  for (const [x, s] of [[a, -1], [b, 1]]) for (const z of [out, -d - out]) face(B, [[x, lo, z], [x, yp, m], [x, yp + th, m], [x, lo + th, z]], [s, 0, 0], { c, t: 'paint', ink: .014 });
  if (wall) for (const [x, s] of [[x0, -1], [x1, 1]]) face(B, [[x, ye, 0], [x, ye, -d], [x, yp, m]], [s, 0, 0], { ...wall, ink: 0 }); B.cap([a + .05, lo + th - .02, out], [b - .05, lo + th - .02, out], .3, .15, { drip: .4, step: .16, lit: 1 });
}
export const box = (B, x0, x1, y0, y1, d, o) => B.box(x0, x1, y0, y1, -d, 0, o);
export function corners(B, x0, x1, y0, y1, d, o = TRIM) { for (const x of [x0, x1]) for (const z of [0, -d]) B.box(x - .065, x + .065, y0, y1, z - .065, z + .065, o); }
export function base(B, x0, x1, y, d, o = { c: C.brick, t: 'brick' }) { B.box(x0 - .04, x1 + .04, LOW, y, -d - .04, .04, o); }
export function shutters(B, a, b, y0, y1, c) { for (const [p, q] of [[a - .4, a - .06], [b + .06, b + .4]]) { B.box(p, q, y0, y1, 0, .05, { c, t: 'paint', ink: .014 }); for (let i = 1; i < 5; i++) { const y = y0 + (y1 - y0) * i / 5; B.seg([p + .05, y, .056], [q - .05, y, .056], .014); } } }
// a door, painted and shut: nobody can go in yet
export function door(B, a, b, y, c, h = 2.15) { B.box(a - .1, b + .1, y, y + h + .1, 0, .06, TRIM); B.quad([a, y, .07], [b, y, .07], [b, y + h, .07], [a, y + h, .07], { pl: 'door', c, ink: .018 }); }
export function steps(B, a, b, y, n, z = .1) { for (let i = 0; i < n; i++) { const top = y - i * .26, e = z + .85 + i * .32; B.box(a - i * .05, b + i * .05, LOW, top, z - .1, e, CONC); B.cap([a + .05, top - .01, e - .15], [b - .05, top - .01, e - .15], .22, .05, { drip: 1 }); } }
export function stack(B, x, z, y0, y1, w = .62, d = .6) { B.box(x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, { c: C.brick, t: 'brick' }); B.box(x - w / 2 - .07, x + w / 2 + .07, y1, y1 + .18, z - d / 2 - .07, z + d / 2 + .07, { c: C.brick, t: 'paint' }); B.box(x - w * .28, x + w * .28, y1 + .18, y1 + .4, z - d * .28, z + d * .28, { c: C.conc, t: 'metal' }); B.cap([x - w / 2, y1 + .17, z + .05], [x + w / 2, y1 + .17, z + .05], .5, .1); }
export function string(B, a, b, n, sag = .2, on = () => true, seg = 6, s = 1) { const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; B.path(Array.from({ length: 13 }, (_, i) => P(i / 12)), .014); for (let i = 0; i < n; i++) { const p = P((i + .5) / n); if (on(i)) bulb(B, p[0], p[1] - .14 * s, p[2], i, s, seg); } }
export function drift(B, a, b, y, n, z, s = 1) { for (let i = 0; i < n; i++) { const k = (i * 37 % 10) / 10; B.lump(a + (b - a) * (i + .5) / n, y - .12, z + k * .12, (.42 + k * .25) * s, (.34 + .24 * ((i * 53 % 10) / 10)) * s, (.42 + k * .14) * s, 700 + i + Math.round(a * 10), 8); } }
export const lathe = (B, pts, seg, o) => B.add(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), o);
export const ball = (B, r, x, y, z, o, sx = 1, sy = 1, sz = 1, seg = 9) => { const g = new T.SphereGeometry(r, seg, Math.max(5, seg - 3)); g.scale(sx, sy, sz); g.translate(x, y, z); return B.add(g, o); };
