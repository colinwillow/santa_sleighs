// One front yard put together from the pieces: the path is trodden, the gate squeaks, and the washing has got further than it should.
import { foot, limb, geo, lerp, rnd, SNOW, INK } from './util.js';
export function front(P, o = {}) {
  const G = P.part('ground', { mat: 'snow' }), R = rnd(9), Z = o.depth || 6, D = .09, path = z => D + .16 * Math.sin(z * 1.1 + .4), put = (n, what, x, z, a = 0, opt = {}) => P.put(n, what, { at: [x, 0, z], rot: [0, a, 0], opt });
  put('house', 'houses/narrow', 0, 0);
  put('gate', 'yard/fence_gate', D, Z); put('fence1', 'yard/fence', D + 2.4, Z); put('fence2', 'yard/fence', D - 2.4, Z);
  put('washing', 'yard/washing', 3.15, 1.75, -.1); put('child', 'yard/snow_kid', -1.75, 3.35, 2.45); put('shovel', 'yard/shovel', 1.25, 4.55, -.35, { blocks: 0 }); put('pine', 'yard/pine_far', -2.75, .1, .4);
  // deep snow on both sides, thrown up along the path
  for (const [x, z, a, b, h, s] of [[-2.1, 3.8, 1.5, 1.95, .07, 3], [2.5, 3.9, 1.6, 1.4, .06, 5]]) { G.push(x, 0, z); foot(G, a, b, h, s, 7); G.pop(); }
  for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const z = lerp(2.75, Z - 1.4, i) + R() * .2, r = .15 + R() * .1; G.lump(path(z) + s * (.62 + R() * .1), -.03, z, r, r * .75, r * 1.7, i * 3 + s, 7); }
  // the path: slush, and prints of big boots that go in
  { const p = [], id = [], n = 12; for (let i = 0; i <= n; i++) { const z = lerp(2.5, Z + .5, i / n), w = .42 + (i % 2) * .07; p.push([path(z) - w, .008, z], [path(z) + w + .03 * (i % 3), .008, z]); } for (let i = 0; i < n; i++) id.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); G.add(geo(p, id), { c: 0x6f978d, t: 'cloth', ink: 0 }); }
  for (let i = 0; i < 8; i++) { const z = Z + .2 - i * .42, s = i % 2 ? 1 : -1; G.push(path(z) + s * .13, .014, z, Math.PI + s * .12); G.poly([[-.055, -.12], [.055, -.12], [.05, -.02], [.066, .08], [.03, .14], [-.03, .14], [-.066, .08], [-.05, -.02]].map(([x, y]) => [x, 0, y]).reverse(), { c: 0x35594f, ink: 0 }); G.seg([-.045, .002, -.03], [.045, .002, -.03], .012, 0x6f978d, 0); G.pop(); }
  P.spot('gate', [D, 0, Z + 1]); P.spot('yard', [D, 0, 4]);
}
