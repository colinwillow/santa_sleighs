// THE POND AT THE EDGE OF TOWN (docs/DUCKS.md no. 2): somebody sawed a hole into the ice, thirty rubber ducks float in it. The ducks themselves are not here: pieces/town/ducks.js, they turn. The ice lies at 0; the ground under it is lower there (plan3.js, POND).
import * as T from 'three';
import { limb, egg, lathe, geo, lerp, rnd, TAU, SNOW, INK } from '../yard/util.js';
import { ALU, ICE, icicle, skin, ring } from './util.js';
import { duck, crown, CROWN, WATER } from './duck.js';
// the ice, half width and half depth; the hole: its middle, half width and half depth; water: how high it stands in it, floor: how deep his boots go
export const POND = { rx: 5.1, rz: 4.0, hole: [.4, .1], hx: 1.95, hz: 1.55, water: -.12, floor: -.3 };
const wave = a => 1 + .05 * Math.sin(a * 2 + 1) + .035 * Math.sin(a * 5 + 2), nick = a => 1 + .018 * Math.sin(a * 5 + 1) + .012 * Math.sin(a * 13);
// how far out of the hole a spot of the ice is: under 1 = in the water; and the same for the ice
export const inHole = (x, z) => Math.hypot((x - POND.hole[0]) / POND.hx, (z - POND.hole[1]) / POND.hz), inIce = (x, z) => { const a = Math.atan2(z / POND.rz, x / POND.rx); return Math.hypot(x / POND.rx, z / POND.rz) / wave(a); };
export function pond(P, o = {}) {
  const { rx, rz, hole: h, hx, hz, water } = POND, I = P.part('ice', { mat: 'glass', hp: 60 }), W = P.part('water', { mat: 'glass' }), S = P.part('bank', { mat: 'snow' }), R = rnd(8), N = 44;
  const out = (k, y = 0) => a => [Math.cos(a) * rx * wave(a) * k, y, Math.sin(a) * rz * wave(a) * k], hol = (k, y = 0) => a => [h[0] + Math.cos(a) * hx * k * nick(a), y, h[1] + Math.sin(a) * hz * k * nick(a)], half = (f, g, t) => a => { const u = f(a), v = g(a); return u.map((x, i) => lerp(x, v[i], t)); };
  // from the shore to the hole: pale, darker where it gets thin, the wet edge, the sawn wall down to the water
  skin(I, N, [out(1.03), half(out(1.03), hol(1.34), .5), hol(1.34)], { c: 0x8ab6ab, gloss: .3 }); skin(I, N, [hol(1.34), hol(1.16)], { c: 0x6ea298, gloss: .4 }); skin(I, N, [hol(1.16, .002), hol(1.05, .012), hol(1.0, .008)], { c: 0xcfe2d2, gloss: .4 }); skin(I, N, [hol(1.0, .008), hol(.985, -.07), hol(1.0, water - .12)], { c: 0x9cc9bd, e: .2 }); I.path(ring(N, hol(1.0, .012)), .016, INK, 0); I.path(ring(N, hol(1.05, .014)), .01, 0xeaf0de, 0);
  // strokes of the saw in its wall
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + R() * .06; if (Math.sin(a) > .35) continue; const u = hol(.978, -.012 - R() * .02)(a), v = hol(.98, water + .01 + R() * .04)(a); I.seg(u, v, .008, i % 3 ? 0xd9ece0 : 0x4e837b, 0); }
  // black water, rings on it
  W.poly(ring(30, hol(1.03, water)).slice(0, 30).reverse(), { c: 0x12302f, ink: 0, gloss: 1.4 }); for (const [k, c, w] of [[.94, 0x4d8078, .018], [.72, 0x2c5a55, .013], [.45, 0x2c5a55, .012]]) for (let q = 0; q < 5; q++) { const a0 = q * 1.31 + k * 7, p = []; for (let i = 0; i <= 5; i++) p.push(hol(k + .012 * Math.sin(i * 2), water + .005)(a0 + i * .13)); W.path(p, w, c, 0); }
  // where the wind has swept it, and lines of an old game
  for (const [x, z, l, w] of [[-3.1, 1.6, 1.2, .16], [-1.9, -2.4, 1.6, .2], [-3.2, -1.0, .9, .13], [1.4, 2.6, 1.3, .14], [3.4, -1.6, .9, .13], [-1.8, 2.7, .8, .1]]) { const e = .2; I.poly([[x - l, .004, z + l * e], [x - l * .3, .004, z + l * e * .3 + w], [x + l, .004, z - l * e], [x + l * .2, .004, z - l * e * .2 - w]], { c: 0xb2d0c2, ink: 0 }); I.seg([x - l * .7, .006, z + l * e * .7 + w * 1.5], [x + l * .5, .006, z - l * e * .5 + w * 1.5], .02, 0xd6e6d6, 0); }
  // long cracks from the hole to the shore
  for (const a of [.35, 1.9, 2.75, 3.9, 5.2]) { const p = []; for (let i = 0; i <= 6; i++) { const t = i / 6, u = half(hol(1.06, .006), out(.96, .006), t)(a + (i && i < 6 ? (R() - .5) * .22 : 0)); p.push(u); } I.path(p, .017, 0xdcebdb, 0); I.path([p[2], [lerp(p[2][0], p[4][0], .8) + .35, .006, lerp(p[2][2], p[4][2], .8) + .3]], .011, 0xdcebdb, 0); }
  // the next piece: marked out, one side already sawn
  { const q = [[-2.55, .35], [-1.62, .5], [-1.72, 1.3], [-2.65, 1.12]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; I.seg([a[0], .007, a[1]], [b[0], .007, b[1]], i === 0 ? .05 : .018, i === 0 ? 0x17383a : 0x4e837b, 0); } }
  // blocks that came out of it
  const block = (x, y, z, w, hh, d, a, t = 0) => { I.push(x, y, z, a, t); I.rbox(-w / 2, w / 2, 0, hh, -d / 2, d / 2, .03, { c: 0xa5d3c8, e: .22, gloss: 1, ink: 0 }); I.box(-w * .36, w * .36, hh, hh + .004, -d * .3, d * .3, { c: 0xdcefe2, e: .1, ink: 0 }); for (const s of [-.3, .1, .34]) I.seg([w * s, .05, d / 2 + .004], [w * s + .05, hh - .06, d / 2 + .004], .009, 0xe6f3e6, 0); I.pop(); };
  block(2.95, 0, .95, .62, .3, .5, .5); block(3.1, .3, .98, .5, .26, .42, .15); block(3.35, 0, .2, .46, .24, .4, 1.2); block(-1.6, 0, -1.35, .5, .26, .42, -.4, .05);
  // the two-man saw. There was only one man
  { const G = P.part('saw', { at: [-.85, .02, 2.05], rot: [0, .26, .0], mat: 'metal', hp: 8 }), n = 22, l = .82; const p = []; for (let i = 0; i <= n; i++) { const x = lerp(-l, l, i / n); p.push([x, -.075 - (i % 2 ? .035 : 0) - .02 * (1 - (x / l) ** 2)]); } G.push(0, .02, 0, 0, Math.PI / 2 - .06); G.prism([[-l, .055], ...p, [l, .055]], -.006, .006, { c: 0xa9b3ad, t: 'metal', ink: .008, gloss: 1 }); G.seg([-l * .9, .02, -.009], [l * .85, .02, -.009], .02, 0x8a4a2c, 0); G.pop(); for (const s of [-1, 1]) { limb(G, [[s * (l + .02), .035, -.17], [s * (l + .035), .04, 0], [s * (l + .02), .035, .15]], [.026, .032, .026], { c: 0xa8622e, t: 'wood', hull: 1, ink: 0 }, 7); limb(G, [[s * (l - .06), .03, 0], [s * (l + .02), .04, 0]], [.018, .02], { c: 0x59605c, t: 'metal' }, 5); } G.cap([-.4, .03, .02], [.1, .03, .03], .1, .03, { lit: .8 }); }
  // his lantern stands on the blocks
  { const L = P.part('lantern', { at: [3.12, .56, 1.0], mat: 'metal', hp: 3 }); lathe(L, [[.075, 0], [.08, .03], [.05, .05]], { c: 0xa33a28, t: 'paint' }, 9); lathe(L, [[.045, .05], [.06, .1], [.045, .17]], { c: 0xffc45a, e: 1.9 }, 8); lathe(L, [[.055, .17], [.06, .185], [.02, .225]], { c: 0xa33a28, t: 'paint' }, 9); L.path(ring(8, a => [Math.cos(a / 2) * .075, .1 + Math.sin(a / 2) * .19, 0]), .008, INK, 0); P.light([2.6, 1.1, 1.0], 4.2, [1.0, .66, .30], 'lantern'); }
  // the bank all round, open to the road
  { const gate = a => { const d = Math.abs(Math.atan2(Math.sin(a + 1.1), Math.cos(a + 1.1))); return lerp(.25, 1, Math.min(1, Math.max(0, (d - .25) / .35))); }, K = [[1.3, -.16], [1.17, .13], [1.07, .30], [.985, .22], [.955, -.02]], p = [], uv = [], id = []; for (let j = 0; j < 5; j++) for (let i = 0; i < N; i++) { const a = i / N * TAU, g = gate(a), q = out(K[j][0] + (j === 4 ? (i % 2 ? -.012 : .012) + .015 * Math.sin(a * 6) : .02 * Math.sin(a * 6 + j)), K[j][1] > 0 ? K[j][1] * g * (.7 + .5 * Math.sin(a * 4 + 1) ** 2) : K[j][1])(a); p.push(q); uv.push([q[0] * 1.1, q[2] * 1.1]); } for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const q = (i + 1) % N, a = j * N + i, b = j * N + q; id.push(a, a + N, b, b, a + N, b + N); } S.add(geo(p, id, uv), { c: SNOW, snow: 1, ink: 0, gloss: .5, keepUV: [1, 1] });
    for (let i = 0; i < 17; i++) { const a = (i + R() * .7) / 17 * TAU; if (gate(a) < .8) continue; const r = .24 + R() * .24, q = out(1.08 + R() * .08)(a); S.lump(q[0], .02, q[2], r * 1.5, .3 + R() * .16, r, 80 + i, 8); } for (const [x, z, r] of [[-2.9, -.2, .3], [2.3, -2.2, .26], [.4, 2.35, .22], [3.6, 2.0, .3]]) S.lump(x, -.02, z, r * 1.5, .07, r, 20 + x * 9 | 0, 9); }
  // reeds
  for (const [a, n] of [[2.4, 9], [3.6, 8], [5.9, 6], [1.0, 6]]) for (let i = 0; i < n; i++) { const q = out(1.0 + R() * .09, .1)(a + (R() - .5) * .26), t = [(R() - .5) * .3, .55 + R() * .6, (R() - .5) * .2], e = q.map((v, k) => v + t[k]); S.seg(q, e, .018, 0x9c8650, 0); if (i % 3 === 0) S.seg(q.map((v, k) => lerp(v, e[k], .8)), e, .05, 0x5b3d24, 0); }
  // only for the inventory: the ducks as they lie when nobody is there
  if (o.ducks) spots(30).forEach(([x, z, a], i) => { const Q = P.part('d' + i, { at: [x, water - WATER, z], rot: [0, a, 0], mat: 'plastic', hp: 1 }); duck(Q, { low: i % 3 > 0 }); if (!i) { Q.push(...CROWN); crown(Q); Q.pop(); } });
  // blocks can be stood on; the water stops nobody
  P.round(3.05, .95, .34, 0, .56, 'ice'); P.round(3.35, .2, .27, 0, .24, 'ice'); P.round(-1.6, -1.35, .28, 0, .26, 'ice');
  return { step(dt, t, p, s, L) { if (L[0]) L[0].k = .9 + .1 * Math.sin(t * 9) * Math.sin(t * 3.3); } };
}
// where they float, the crowned one first, near the middle; none on another
export function spots(n) { const R = rnd(77), l = [[POND.hole[0] + .1, POND.hole[1] - .1, .3]]; for (let k = 0; l.length < n && k < 9000; k++) { const a = R() * TAU, r = Math.sqrt(R()) * .87, x = POND.hole[0] + Math.cos(a) * POND.hx * r, z = POND.hole[1] + Math.sin(a) * POND.hz * r, m = .54 - k * .00004; if (l.every(q => Math.hypot(q[0] - x, q[1] - z) > m)) l.push([x, z, R() * TAU]); } return l; }
