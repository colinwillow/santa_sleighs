// What passes behind Santa in the scene at the tree (undertree.js): bare feet, ankles, and the hem of a nightshirt. There is nothing above it, the picture never shows more. Colin's child comes later and takes its place.
import { K, T, INK, rod, ball, sheet, patch } from './lib.js';
const SKIN = 0xd2a27c, DARK = 0xa06c50;
export function small(P) {
  for (const s of [1, -1]) {
    const B = P.part(s > 0 ? 'left' : 'right', { mat: 'cloth', hp: 1 }), o = { c: SKIN, t: 'none', ink: 0, hull: 1 };
    // the foot: rings from the heel to the ball, flat below; then the shin out of it
    const R = [[-.062, .012, .02, .028], [-.054, .026, .012, .05], [-.03, .03, .004, .072], [0, .028, .006, .07], [.035, .031, .01, .05], [.07, .037, .006, .034], [.095, .036, .005, .026], [.108, .03, .008, .02]], N = 10, p = [], id = [];
    for (const [z, w, y0, y1] of R) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); p.push(c * w + s * .006 * (z > .04 ? 1 : 0), q < 0 ? y0 + (1 + q) * .012 : y0 + .012 + q * (y1 - y0 - .012), z); }
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N; id.push(a, b, a + N, b, b + N, a + N); } for (const [r, f] of [[0, 1], [R.length - 1, 0]]) for (let i = 1; i < N - 1; i++) id.push(r * N, r * N + (f ? i + 1 : i), r * N + (f ? i : i + 1));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(id); g.computeVertexNormals(); B.add(g, o);
    rod(B, [[0, .04, -.02], [0, .09, -.025], [0, .17, -.034], [0, .26, -.036], [0, .36, -.024], [0, .46, -.012]], .0225, { taper: .043, seg: 10, c: SKIN, t: 'none', ink: 0, hull: 1 });
    for (const q of [1, -1]) ball(B, q * .021, .07, -.024, .011, { ...o, hull: 0 }, 6);
    // toes, big one inside, each with its nail; dirt from the floor
    for (let k = 0; k < 5; k++) { const x = -s * (.026 - k * .0145), z = .118 - k * k * .0022, r = k ? .0098 - k * .0007 : .0145; ball(B, x, r + .002, z, r, { ...o, sc: [1, 1, 1] }, 8); patch(B.push(x, r * 1.75 + .002, z + r * .5, 0, -.75), 0, 0, .001, r * 1.1, r * .95, k + 2, { c: 0xe6c6a4, t: 'none' }); B.pop(); }
    B.path([[-.02, .058, .012], [0, .0655, .02], [.02, .058, .012]], .004, DARK, 0); for (const x of [-.012, .004]) B.path([[x, .058, .03], [x * 1.6, .037, .072]], .003, DARK, 0); B.path([[.012, .085, -.051], [.006, .15, -.063], [.01, .19, -.069]], .0035, DARK, 0);
    patch(B.push(s * .031, .022, -.03, s * Math.PI / 2), 0, 0, .001, .05, .02, 3, { c: 0x7c5a44, t: 'none' }); B.pop();
  }
  // the nightshirt: heavy old flannel, faded stripes, torn along the hem
  const C = P.part('hem', { mat: 'cloth', hp: 1 }), n = 48, tear = [0, .02, .008, .03, .012, 0, .034, .016, .004, .026, .01, .038], at = (u, v, out = 0) => { const a = u * Math.PI * 2, f = Math.sin(a * 7 + 1) * .5 + Math.sin(a * 4) * .5, w = 1 - v, r = .125 + .05 * w + f * (.006 + .016 * w) + out, i = Math.round(u * n) % n, y = .33 + v * .75 + (v < .01 ? tear[i % 12] - .012 * Math.sin(a * 3) : 0); return [Math.cos(a) * r * .95, y, Math.sin(a) * r * 1.06]; };
  sheet(C, (u, v) => at(u, v), n, 5, { c: 0xc7bb97, t: 'cloth', edge: .009, hull: 0 }); sheet(C, (u, v) => at(1 - u, v, -.004), n, 2, { c: 0x6f6650, t: 'cloth', hull: 0 });
  for (let i = 0; i < n; i += 4) for (let k = 0; k < 4; k++) { const v0 = k ? k / 4 : .035, v1 = (k + 1) / 4, u = i / n; C.quad(at(u + 1 / n * .9, v0, .002), at(u, v0, .002), at(u, v1, .002), at(u + 1 / n * .9, v1, .002), { c: i % 8 ? 0x8a9c8c : 0xa86a50, t: 'cloth', ink: 0 }); }
  { const q = [at(.145, .09, .012), at(.095, .08, .012), at(.09, .19, .012), at(.14, .2, .012)]; C.quad(...q, { c: K.must, t: 'cloth', ink: .005 }); for (let i = 0; i < 4; i++) for (const t of [.25, .7]) { const a = q[i], b = q[(i + 1) % 4], m = a.map((x, k) => x + (b[k] - x) * t), c = q.reduce((s, x) => s.map((y, k) => y + x[k] / 4), [0, 0, 0]), d = c.map((x, k) => (x - m[k]) * .14); C.seg(m.map((x, k) => x - d[k] * .6), m.map((x, k) => x + d[k]), .0035, INK, 0); } }
  return {};
}
