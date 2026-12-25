// What the child holds out to Santa in the scene at the tree (cookies.js): a plate with cookies in two small hands, sleeves of the same nightshirt as small.js. The rest of the child is where the camera is. +z = away from the child; the plate's middle is the origin.
import { K, INK, rod, ball, sheet, patch, cookie, torus, lathe, rnd } from './lib.js';
const SKIN = 0xd2a27c, DARK = 0xa06c50;
export function offer(P) {
  const B = P.part('plate', { mat: 'glass', hp: 2 }), o = { c: SKIN, t: 'none', ink: 0, hull: 1 }, R = rnd(4);
  lathe(B, [[.075, -.012], [.13, .006], [.127, .011], [.08, -.004], [0, -.004]], { c: 0xd9cfae, gloss: 1 }, 20); lathe(B, [[.1185, .0085], [.112, .0055]], { c: 0x8a3b2c, hull: 0 }, 20);
  for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = .03 + R() * .06, x = Math.cos(a) * r, z = Math.sin(a) * r; B.box(x, x + .006, -.003, .002, z, z + .005, { c: 0x9a6430, ink: 0 }); }
  for (const [x, y, z, q, k] of [[-.045, .0, -.03, 0, 1], [.04, .0, -.045, 0, 2], [-.035, .013, .035, -.12, 3]]) cookie(B, x, y, z, .047, k * 2.1, q);
  // each hand: the palm under the rim, four fingers beneath, the thumb over the edge, nails that need cutting
  for (const s of [1, -1]) { const A = P.part(s > 0 ? 'left' : 'right', { mat: 'cloth', hp: 1 });
    ball(A, s * .135, -.022, -.03, .03, { ...o, sc: [.72, .62, 1.15] }, 10);
    for (let i = 0; i < 4; i++) { const z = -.052 + i * .019, r = i === 3 ? .0082 : .0095; rod(A, [[s * .14, -.026, z], [s * .118, -.032, z + .006], [s * .088, -.024, z + .008], [s * .072, -.02, z + .008]], r, { ...o, taper: r * .8, seg: 7 }); }
    rod(A, [[s * .147, -.016, -.05], [s * .146, .008, -.034], [s * .13, .022, -.016], [s * .108, .02, -.004]], .0125, { ...o, taper: .0095, seg: 8 }); ball(A, s * .107, .0195, -.0035, .0098, { ...o, hull: 0 }, 8);
    patch(A.push(s * .112, .0302, -.0055, s * -.9, -1.45), 0, 0, 0, .015, .013, 3, { c: 0xe6c6a4, t: 'none' }); A.pop(); A.path([[s * .138, .029, -.018], [s * .132, .0325, -.022]], .0025, DARK, 0);
    // wrist, then the sleeve that is too wide
    rod(A, [[s * .138, -.022, -.05], [s * .143, -.034, -.1], [s * .15, -.05, -.17]], .021, { ...o, taper: .025, seg: 9 });
    const n = 18, tear = [0, .008, .002, .011, .004, .0], at = (u, v, out = 0) => { const a = u * 6.2832, f = Math.sin(a * 5 + s) * .5 + Math.sin(a * 3) * .5, r = .041 + .02 * v + f * .005 + out, z = -.115 - v * .36 + (v < .01 ? tear[Math.round(u * n) % 6] : 0); return [s * (.144 + .035 * v) + Math.cos(a) * r, -.04 - .11 * v + Math.sin(a) * r * 1.1, z]; };
    sheet(A, (u, v) => at(1 - u, v), n, 4, { c: 0xc7bb97, t: 'cloth', edge: .006, hull: 0 }); sheet(A, (u, v) => at(u, v, -.003), n, 1, { c: 0x6f6650, t: 'cloth', hull: 0 });
    for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const u = i / n, w = .8 / n, a = k ? k / 3 : .04, b = (k + 1) / 3; A.quad(at(u, a, .0015), at(u + w, a, .0015), at(u + w, b, .0015), at(u, b, .0015), { c: i % 2 ? 0x8a9c8c : 0xa86a50, t: 'cloth', ink: 0 }); }
  }
  // the one he takes, and what is left of it after the bite
  const W = P.part('take', { at: [.045, .013, .03], mat: 'wood', hp: 1 }); cookie(W, 0, 0, 0, .049, 1, 0);
  const H = P.part('half', { mat: 'wood', hp: 1 }), rim = []; for (let i = 0; i <= 9; i++) { const a = Math.PI + i / 9 * Math.PI; rim.push([Math.cos(a) * .049, Math.sin(a) * .049]); } rim.push([.03, -.003], [.022, .007], [.008, -.004], [-.006, .008], [-.02, -.003], [-.034, .006]);
  H.poly(rim.map(([x, z]) => [x, .012, z]).reverse(), { c: 0xc08a4a, t: 'none', ink: .005 }); H.poly(rim.map(([x, z]) => [x, 0, z]), { c: 0x8a5628, t: 'none' }); rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; H.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], .012, b[1]], [a[0], .012, a[1]], { c: i > 8 ? 0xe0b878 : 0x9a6430, ink: 0 }); });
  for (const [x, z] of [[-.022, -.02], [.012, -.028], [.024, -.012], [-.004, -.012]]) H.box(x - .005, x + .005, .011, .0165, z - .004, z + .004, { c: 0x3a2416, ink: 0 });
  P.spot('cookie', [.045, .02, .03]); return {};
}
