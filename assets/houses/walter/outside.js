// Walter's house from outside: the only one in the street that stands straight. Swept steps, bulbs at equal distances, the snow beside the path cut with a ruler. The porch light and the curtain of the front window are his (sleeper.js moves them).
import { House, C } from '../parts.js';
import { FL, WALTER } from './plan.js';
import { stripes } from './inside.js';
import { ON as TUBE } from '../../../pieces/corner/tubelook.js';
const WALL = 0xc9b27a, TRIM = 0x6b4a2c;
export function outside(P, opt = {}) {
  const H = new House(P, opt, { number: 11, seed: 8, wall: WALL, door: 0xc96a35, snow: .8, straight: 1, room: 1 }), B = H.B, [x0, x1, z0, z1] = WALTER.body, zp = WALTER.porch, fl = FL, ye = 4.0, yp = 5.9, zm = (z0 + z1) / 2, D = z1 - z0, W = x1 - x0, { w, h } = WALTER.door, b = WALTER.outs.back.out[0]; H.straight = true; H.tr = { c: TRIM, t: 'paint' };
  H.base(x0, x1, z0, z1, .2); if (!H.far) B.box(x0 + .06, x1 - .06, .2, fl - .02, z0 + .06, z1 - .06, { c: 0x2a2f26 });
  const win = (x, o = {}) => ({ x, y: 1.35, w: 1.9, h: 1.45, level: 1, bars: [2, 1], ...o });
  H.wall('front', 0, z1, 0, W, fl - .1, ye, [win(-3.0, { room: 'lamp', deep: .9, curtains: H.far, kid: false, w: 1.7 }), { kind: 'door', x: 0, y: fl, w, h, wreath: !TUBE, room: false }, win(3.0, { room: 'gifts', w: 1.7 })], { gable: yp });
  H.wall('left', x0, zm, -Math.PI / 2, D - .4, fl - .1, ye, [win(-1.4, { room: 'pots', w: 1.3 }), win(1.4, { w: 1.3, look: 'warm', blinds: .5, curtains: false })]);
  H.wall('right', x1, zm, Math.PI / 2, D - .4, fl - .1, ye, [win(-1.4, { room: 'lamp', w: 1.3 }), win(1.4, { room: 'gifts', w: 1.3 })]);
  H.wall('back', 0, z0, Math.PI, W, fl - .1, ye, [{ kind: 'door', name: 'back', x: -b, y: fl, w, h, style: 'doorglass', hinge: 'R', room: false }, win(-2.2, { room: 'pots', w: 1.5 })], { gable: yp });
  for (const x of [x0, x1]) for (const z of [z0, z1]) H.post(x, z, .2, ye);
  H.roof('main', { x0, x1, z0, z1, ye, yp, ov: .42, oz: .4, slide: false }); H.chimney('broad', 2.4, -3.6, 4.6, 7.2, { gulp: 0 });
  // porch: floor, three posts on each side of the steps, a flat roof
  B.box(x0, x1, fl - .14, fl, z1, zp, { c: 0x8a6a44, t: 'planks', ink: .015 }); B.box(x0 + .1, x1 - .1, 0, fl - .14, z1, zp - .1, { c: 0x2a2f26, ink: 0 }); P.box(x0, x1, 0, fl, z1, zp, undefined, 'porch'); P.box(x0 - .3, x1 + .3, 3.3, 3.9, z1, zp + .4, undefined, 'roof');
  const col = [x0 + .14, -1.55, 1.55, x1 - .14]; for (const x of col) { H.post(x, zp - .14, fl, 3.3, .18); P.box(x - .12, x + .12, fl, 3.3, zp - .26, zp - .02, undefined, 'post'); } B.box(x0, x1, 3.2, 3.42, zp - .24, zp - .04, { ...H.tr, ink: .012 });
  H.at(0, zp - .14, 0, () => { H.rail(B, col[0] + .1, col[1] - .1, fl, 0, .8); H.rail(B, col[2] + .1, col[3] - .1, fl, 0, .8); }); for (const s of [-1, 1]) H.at(s * (x1 - .14), zp / 2 - .1, s * Math.PI / 2, () => H.rail(B, -zp / 2 + .16, zp / 2 - .16, fl, 0, .8));
  for (const s of [-1, 1]) P.box(Math.min(s * 1.6, s * x1), Math.max(s * 1.6, s * x1), fl, fl + .85, zp - .2, zp - .06, undefined, 'rail'); for (const x of [x0 + .14, x1 - .14]) P.box(x - .06, x + .06, fl, fl + .85, z1, zp, undefined, 'rail');
  H.roof('porch', { x0, x1, z0: z1 + .1, z1: zp, ye: 3.4, yp: 3.95, ov: .3, oz: .28, th: .1, gutter: false, slide: false });
  // two broad steps, swept
  for (const [y, z] of [[.27, .4], [.135, .8]]) { B.box(-1.5, 1.5, 0, y, zp, zp + z, { ...H.conc, c: 0xa8a288, ink: .014 }); P.box(-1.5, 1.5, 0, y, zp, zp + z, undefined, 'step'); } B.box(b - 1, b + 1, 0, .2, z0 - .5, z0, { ...H.conc, ink: .014 }); P.box(b - 1, b + 1, 0, .2, z0 - .5, z0, undefined, 'step');
  if (H.far) return H.done();
  H.at(0, z1, 0, () => { H.number(B, 1.25, 2.05); H.at0 = 0; });
  // his things on the porch: a bench with a folded blanket, a shovel on its hook, a scraper, a milk box with his name on it
  B.box(2.0, 3.9, fl + .40, fl + .46, .22, .66, { c: 0x8a5a34, t: 'planks', ink: .011 }); for (const x of [2.1, 3.74]) B.box(x, x + .08, fl, fl + .40, .26, .62, { c: TRIM, t: 'wood', ink: .008 }); B.box(2.0, 3.9, fl + .58, fl + .86, .16, .21, { c: 0x8a5a34, t: 'planks', ink: .010 }); P.box(2.0, 3.9, fl, fl + .5, .14, .68, undefined, 'bench'); for (let i = 0; i < 3; i++) B.rbox(3.2, 3.75, fl + .46 + i * .055, fl + .51 + i * .055, .27, .62, .02, { c: [0xb2452f, 0xe0d2a4, 0xb2452f][i], t: 'cloth', ink: .007 });
  B.seg([-1.32, fl + .55, .08], [-1.32, fl + 1.72, .08], .035, 0x8a5a34, .006); B.box(-1.50, -1.14, fl + .15, fl + .58, .06, .10, { c: 0x9aa197, t: 'metal', ink: .010 });
  B.box(-4.1, -3.4, fl, fl + .42, .2, .6, { c: 0xe0d2a4, t: 'paint', ink: .011 }); B.box(-4.13, -3.37, fl + .42, fl + .47, .17, .63, { c: 0xc96a35, t: 'paint', ink: .010 }); P.box(-4.1, -3.4, fl, fl + .47, .2, .6, undefined, 'box');
  B.box(-.62, .62, fl + .002, fl + .02, .22, .82, { c: 0x7a4a2a, t: 'cloth', ink: .008 }); for (const x of [-.5, .5]) B.seg([x, fl + .024, .26], [x, fl + .024, .78], .014, 0xd9a84a, 0);
  // bulbs, each exactly as far from the next one; all warm, no colour out of line
  // (in the trial with the tube nobody has changed a bulb for years: two of nineteen still burn)
  { const n = 19, was = H.lit; let i = 0; if (TUBE) H.bulb = function (...a) { this.lit = was && (i === 5 || i === 16); i++; House.prototype.bulb.apply(this, a); this.lit = was; }; H.string(B, [[-4.3, 3.12, zp + .02], [4.3, 3.12, zp + .02]], 8.6 / n, 1.0, 0); }
  // snow, cut with a spade along the path
  for (const s of [-1, 1]) B.rbox(Math.min(s * 1.62, s * 4.4), Math.max(s * 1.62, s * 4.4), 0, .34, zp + .12, zp + .78, .07, { c: 0xd3d8c6, snow: 1, ink: .012 });
  // the porch light: a lantern on the wall beside the door; `pl_on` goes out when he has had enough
  B.box(-1.24, -1.10, 2.42, 2.62, 0, .05, { c: 0x2f2c24, t: 'metal', ink: .008 }); const L = P.part('pl', { at: [-1.17, 2.52, .17] }); L.box(-.085, .085, .13, .17, -.085, .085, { c: 0x2f2c24, t: 'metal', ink: .008 }); L.box(-.07, .07, -.15, -.12, -.07, .07, { c: 0x2f2c24, t: 'metal', ink: .008 }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.seg([x * .066, -.13, z * .066], [x * .076, .13, z * .076], .012); L.box(-.055, .055, -.12, .13, -.055, .055, { c: 0x37483f, ink: 0 });
  P.part('pl_on', { at: [-1.17, 2.52, .17] }).box(-.062, .062, -.12, .13, -.062, .062, { c: 0xffd98a, e: 1.6, ink: 0 }); P.light([-.6, 1.6, 1.1], 3.4, [1.5, 1.05, .5]);
  // his window: the curtain is his own, he stands behind it (sleeper.js)
  for (const [n, s] of [['cur_l', 1], ['cur_r', -1]]) { const Q = P.part(n, { at: [-3.0 - s * .92, 1.3, -.28], mat: 'cloth' }), k = 7, l = .98; for (let i = 0; i < k; i++) { const u0 = s * l * i / k, u1 = s * l * (i + 1) / k, a = -.04 * (i % 2), c = -.04 * (1 - i % 2), p = [[u0, 0, a], [u1, 0, c], [u1, 1.62, c], [u0, 1.62, a]]; Q.quad(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), { c: i % 2 ? 0xd98f2c : 0xefb145, e: 1, ink: i % 2 ? .007 : 0, lc: 0x7a4c18 }); } }
  // the hall as one sees it from the porch: its real walls, and at its end a warm picture of the room behind it
  { const [a, c, d] = [WALTER.rooms.hall[0], WALTER.rooms.hall[1], WALTER.rooms.hall[2]], hh = WALTER.h, y = fl, e = .75, Q = P.part('stub', { at: [0, y, -.2] }), z = d + .2, way = WALTER.ways[0], o = way.w / 2, zz = z - 1.5; stripes(Q, [a, 0], [a, z], hh, [], .3); stripes(Q, [c, z], [c, 0], hh, [], .3); stripes(Q, [a, z], [c, z], hh, [[c - o, c + o, way.h]], .3);
    Q.quad([a, 0, 0], [c, 0, 0], [c, 0, z], [a, 0, z], { c: 0x8a5a34, t: 'planks', e: .35, ink: 0 }); Q.quad([-.75, .006, 0], [.75, .006, 0], [.75, .006, z], [-.75, .006, z], { c: 0x9c4a2c, t: 'cloth', e: .35, ink: .006 }); Q.quad([a, hh, z], [c, hh, z], [c, hh, 0], [a, hh, 0], { c: 0xb8a478, e: .5, ink: 0 }); const q = 1.9;
    Q.quad([-q, 0, z], [q, 0, z], [q, 0, zz], [-q, 0, zz], { c: 0x9a5a2c, e, ink: 0 }); Q.quad([-q, 0, zz], [q, 0, zz], [q, 2.9, zz], [-q, 2.9, zz], { c: 0xc9883a, e, ink: 0 }); for (const s of [-1, 1]) Q.quad([s * q, 0, s > 0 ? zz : z], [s * q, 0, s > 0 ? z : zz], [s * q, 2.9, s > 0 ? z : zz], [s * q, 2.9, s > 0 ? zz : z], { c: 0xb3712c, e, ink: 0 }); Q.quad([-q, 2.85, zz], [q, 2.85, zz], [q, 2.85, z], [-q, 2.85, z], { c: 0xa8773a, e, ink: 0 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) Q.quad([-1.1 + i * .5, 1.45 + j * .5, zz + .02], [-.74 + i * .5, 1.45 + j * .5, zz + .02], [-.74 + i * .5, 1.8 + j * .5, zz + .02], [-1.1 + i * .5, 1.8 + j * .5, zz + .02], { c: [0xe0c98a, 0x7d8f6a, 0xb2452f][(i + j) % 3], e, ink: .012 }); Q.box(-1.3, 1.3, 0, .62, zz, zz + .3, { c: 0x5b3a20, e: .4, ink: .012 }); for (let i = 0; i < 5; i++) Q.box(-1.0 + i * .5 - .06, -1.0 + i * .5 + .06, .62, .86, zz + .08, zz + .2, { c: 0xd9a84a, e: .8, ink: .008 }); }
  const h0 = H.done(); return { ...h0, acts: { ...h0.acts } };
}
