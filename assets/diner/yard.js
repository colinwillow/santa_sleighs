// The ground of the drive-in: a worn lane into every bay, two wet ruts in each with slush in the tread, oil under the engines, lines nobody keeps to, the drip line of the roof, snow coming in from the sides and between the lanes.
// It is a coarse net of points; each says how wet (red), how full of slush (green), how oily (blue) it is there, and look.js (yard) paints it with the street's own torn strokes, which all run the way the cars come in (z). No picture of its own, and it stays in the draw of the drive-in.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
const YARD = 130, LINE = 5, bump = (x, m, w) => Math.max(0, 1 - Math.abs(x - m) / w), up = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// triangles that carry their own three numbers a corner instead of a colour: V = [x, y, z, [wet, slush, oil]]
const lay = (B, V, I, line = 0) => { const g = new T.BufferGeometry(), n = I.length; g.setAttribute('position', new T.BufferAttribute(new Float32Array(I.flatMap(i => V[i].slice(0, 3))), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(I.flatMap(() => [0, 1, 0])), 3)); const D = B.solid, c0 = D.c.length, k0 = D.k.length, u0 = D.u.length; B.add(g, { c: 0, ink: 0 });
  I.forEach((v, i) => { const m = V[v][3]; for (let j = 0; j < 3; j++) D.c[c0 + i * 4 + j] = Math.round(255 * Math.max(0, Math.min(1, m[j]))); D.k[k0 + i * 4] = YARD; D.k[k0 + i * 4 + 2] = line; D.u[u0 + i * 2] = V[v][0]; D.u[u0 + i * 2 + 1] = V[v][2]; }); return n; };
// lanes = the middles of the bays, w = how wide a bay is
export function yard(P, lanes, w, o = {}) {
  const B = P.part('ground', { mat: 'brick' }), R = rnd(9), j = a => (R() - .5) * 2 * a, Y = .014, E = 5.6, Z0 = -3.45, Z1 = 3.25;
  const X = [-E, -E + .3], RUT = [-1.15, -.98, -.84, -.64, -.5, 0, .5, .64, .84, .98, 1.15]; for (const x of lanes) for (const r of o.far ? [-.95, -.74, -.5, .5, .74, .95] : RUT) X.push(x + r); X.push(-w / 2, w / 2, E - .3, E); X.sort((a, b) => a - b); const Z = o.far ? [Z0, -2, 1, 2.6, Z1] : [Z0, -3.05, -2.6, -1.9, -1, 0, .9, 1.6, 2.1, 2.36, 2.5, 2.75, Z1];
  // one rut comes a little from the left, one was driven twice
  const wet = (x, z) => { let k = 0; lanes.forEach((l, i) => { for (const s of [-1, 1]) k = Math.max(k, .92 * up(bump(x, l + s * .74, .36), .1, .75) * (.55 + .45 * up(z, -3, -.5))); }); return Math.max(k, .85 * up(-z, 2.5, 3.3), .8 * bump(z, 2.42, .13)); };
  const slush = (x, z) => { let k = up(Math.abs(x), 4.75, E) * .95, on = 0; for (const l of lanes) for (const s of [-1, 1]) { on = Math.max(on, up(bump(x, l + s * .74, .3), .1, .8)); k = Math.max(k, .60 * bump(x, l + s * .74, .56) * up(z, .2, 2.6)); } for (const b of [-w / 2, w / 2]) k = Math.max(k, .95 * bump(x, b, 1.0) * up(z, .3, 3.1)); return Math.min(1, k * (1 - on * .45) * (Math.abs(x) > 4.7 ? 1 : 1 - .45 * up(z, 2.6, Z1))); };
  const V = [], I = [], n = X.length; for (const [r, z] of Z.entries()) for (const [i, x] of X.entries()) { const side = i === 0 || i === n - 1, end = r === 0 || r === Z.length - 1, q = side ? (R() - .7) * .3 * Math.sign(x) : 0; V.push([x * (side && end ? .93 : 1) + q, Y, z + (r === 0 ? 0 : end ? j(.22) : 0), [wet(x, z), slush(x, z), 0]]); } for (let r = 0; r < Z.length - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } lay(B, V, I);
  if (o.far) return B;
  // oil under the engines, dragged a little towards the road; a small one where somebody stood and poured
  const pool = (x, z, r, k = 1.7) => { const V = [[x, Y + .003, z, [0, 0, 1]]], I = [], m = 12; for (const [f, b] of [[.6, .85], [1, 0]]) for (let i = 0; i < m; i++) { const a = i / m * 6.2832; V.push([x + Math.cos(a) * r * f, Y + .003, z + Math.sin(a) * r * f * (Math.sin(a) > 0 ? k : 1.1), [0, 0, b]]); } for (let i = 0; i < m; i++) { const q = (i + 1) % m; I.push(0, 1 + q, 1 + i, 1 + i, 1 + q, 1 + m + i, 1 + q, 1 + m + q, 1 + m + i); } lay(B, V, I); };
  lanes.forEach((l, i) => pool(l + [.05, .12, -.08][i], [-.5, -.7, 0][i], .56)); pool(lanes[1] - .15, 1.15, .28, 1.3);
  // the lines, and a bar where the bonnet should stop: in look.js the paint is worn off in strokes
  const line = (x0, x1, z0, z1) => { const m = (x, z) => [wet(x, z) * .5, slush(x, z), 0]; lay(B, [[x0, Y + .004, z0, m(x0, z0)], [x1, Y + .004, z0, m(x1, z0)], [x1, Y + .004, z1, m(x1, z1)], [x0, Y + .004, z1, m(x0, z1)]], [0, 3, 1, 1, 3, 2], LINE); };
  for (let i = 0; i <= lanes.length; i++) { const x = -w * 1.5 + i * w; for (const [a, b] of [[-2.6, -.9], [-.9, .8], [.8, 2.2], [2.2, 3]]) line(x - .07, x + .07, a, b); if (i < lanes.length) line(x + .45, x + w - .45, -2.62, -2.49); }
  // low banks at both sides, so that it lies between snow
  if (o.snow !== 0) for (const s of [-1, 1]) for (const [z, a, h, b, i] of [[-2.2, .34, .15, .6, 1], [-.7, .30, .11, .8, 2], [.9, .38, .18, .75, 3], [2.5, .46, .20, .8, 4]]) B.lump(s * 5.66, -.02, z + s * .15, a, h, b, i + (s > 0 ? 40 : 50), 8);
  return B;
}
