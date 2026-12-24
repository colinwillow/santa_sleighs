// The refrigerator: heavy round door, light inside, food, one milk bottle that can be taken.
import { K, T, A, INK, RIM, cyl, lathe, ball, torus, frame, rrect, soft, sheet, pic, patch, milk, jar, bottle, swing, smooth } from './lib.js';
const W = .4, H = 1.62, E = { c: K.cream, t: 'metal' };
export function fridge(P, opt = {}) {
  const e = { ...E, c: opt.c || E.c }, B = P.part('body', { mat: 'metal', hp: 80 });
  // shell: rounded frame, back, foot with a grille
  frame(B, rrect(-W, W, .1, H, [.05, .05, .17, .17], 4), rrect(-W + .06, W - .06, .3, H - .09, [.03, .03, .1, .1], 2), -.34, .26, { ...e, hull: 1, ang: 55, ink: .012 });
  B.prism(rrect(-W + .01, W - .01, .11, H - .01, [.05, .05, .17, .17], 4), -.36, -.3, { ...e, c: 0x5b5c4c });
  for (let i = 0; i < 4; i++) B.box(-.27, .27, .15 + i * .028, .165 + i * .028, .255, .264, { c: INK, ink: 0 });
  for (const x of [-.32, .32]) for (const z of [-.28, .2]) cyl(B, x, 0, z, .035, .11, { c: K.iron, seg: 6, hull: 0 });
  // inside, always lit: the closed door hides it
  const L = { e: .8, ink: 0 }, y0 = .3, y1 = H - .09, x1 = W - .058, z0 = -.295, zf = .255;
  B.quad([-x1, y0, z0], [x1, y0, z0], [x1, y1, z0], [-x1, y1, z0], { ...L, c: 0xe2a945 }); B.quad([-x1, y0, zf], [-x1, y0, z0], [-x1, y1, z0], [-x1, y1, zf], { ...L, c: 0xc99238 }); B.quad([x1, y0, z0], [x1, y0, zf], [x1, y1, zf], [x1, y1, z0], { ...L, c: 0xb9832f }); B.quad([-x1, y0 + .004, zf], [x1, y0 + .004, zf], [x1, y0 + .004, z0], [-x1, y0 + .004, z0], { ...L, c: 0xd8b468 }); B.quad([-x1, y1, z0], [x1, y1, z0], [x1, y1, zf], [-x1, y1, zf], { ...L, c: 0x9a6c2a });
  B.box(-.14, .14, y1 - .045, y1 - .01, -.1, .1, { c: 0xfff3c4, e: 1, ink: .008 });
  for (const y of [.68, 1.04]) { B.box(-x1, x1, y - .012, y, z0, .2, { c: 0xcfc49a, e: .5, ink: .009 }); }
  const keep = B.hull.p.length; // from afar the food needs no outline
  // food, lit by the same bulb
  const F = B.add.bind(B); B.add = (g, o = {}) => F(g, { ...o, e: Math.max(o.e || 0, .42) });
  jar(B, -.24, 1.04, .03, .068, .2, 0x8c2f28); jar(B, -.08, 1.04, .06, .07, .21, 0x6f7434); jar(B, .07, 1.04, -.06, .066, .23, 0x7d7a35, K.must);
  B.prism([[.13, 0], [.31, 0], [.31, .12], [.13, .09]].map(p => [p[0], p[1] + 1.04]), -.02, .14, { c: 0xe3b14a, ink: .01 }); for (const [x, y] of [[.17, 1.075], [.24, 1.1], [.275, 1.065]]) cyl(B, x, y, .138, .014, .004, { rx: Math.PI / 2, c: 0xa87420, ink: 0, hull: 0, seg: 7 });
  const sg = opt.light ? 8 : 11; lathe(B.push(-.13, .68, .03), [[0, 0], [.13, 0], [.15, .03], [.15, .12], [.155, .13]], { c: 0xdacfab, gloss: 1 }, sg); lathe(B, [[.155, .13], [.12, .165], [.04, .18], [.022, .185], [.03, .21], [0, .215]], { c: 0xcdbf97, gloss: 1, hull: 0 }, sg); for (const s of [-1, 1]) torus(B, s * .165, .1, 0, .026, .008, { rx: Math.PI / 2, c: K.red, hull: 0, ts: 4 }, 7); for (const x of [-.07, 0, .07]) for (let i = 0; i < 5; i++) { const a = i * 1.2566; B.poly([[x, .07], [x + Math.cos(a - .5) * .026, .07 + Math.sin(a - .5) * .026], [x + Math.cos(a + .5) * .026, .07 + Math.sin(a + .5) * .026]].map(p => [p[0], p[1], Math.sqrt(.0233 - p[0] * p[0])]), { c: i ? K.red : K.must, ink: 0 }); } B.pop();
  cyl(B, .1, .755, .04, .075, .2, { rz: -Math.PI / 2, c: 0x9a4a38, t: 'cloth', ink: .01 }); torus(B, .15, .755, .04, .076, .006, { ry: Math.PI / 2, c: 0xd8c79a, hull: 0, ts: 3 }, 10); torus(B, .24, .755, .04, .076, .006, { ry: Math.PI / 2, c: 0xd8c79a, hull: 0, ts: 3 }, 10);
  lathe(B.push(.19, y0, .05), [[0, .005], [.06, .005], [.075, .03], [.13, .09], [.12, .092], [0, .07]], { c: 0xd8d2b2, gloss: 1 }, sg); for (const [x, y, z] of [[-.06, .1, .03], [.02, .1, .06], [.07, .1, 0], [0, .1, -.05], [.02, .155, .01]]) ball(B, x, y, z, .043, { c: 0xa83a2c, gloss: 1 }, opt.light ? 5 : 8); B.pop();
  soft(B, -.05, .06, y0, y0 + .15, -.02, .1, .02, { c: 0xc9a878, t: 'cloth', n: [2, 2, 2] }); B.seg([-.05, y0 + .12, .102], [.06, y0 + .12, .102], .008);
  soft(B, -.3, -.1, y0, y0 + .1, -.26, -.12, .03, { c: 0x6f8a52, t: 'cloth', n: [2, 2, 2] }); delete B.add;
  if (opt.light) { B.hull.p.length = Math.min(B.hull.p.length, keep); B.hull.n.length = B.hull.p.length / 3 * 4; }
  // something at the very back looks out
  for (const x of [-.235, -.195]) { ball(B, x, .79, -.27, .016, { c: 0xf6efce, e: 1 }, 7); ball(B, x + .003, .788, -.257, .007, { c: INK, e: 1, hull: 0 }, 5); }
  // rust
  [[-.33, .2, .1, .14, 1], [.35, .16, .08, .1, 2], [-.36, .62, .05, .2, 3], [.37, 1.1, .035, .14, 5]].forEach(([x, y, w, h, s]) => patch(B, x, y, .263, w, h, s)); B.push(-W - .003, 0, 0, -Math.PI / 2); [[-.2, .24, .2, .22, 4], [.1, .17, .3, .1, 6], [.2, .9, .09, .18, 7], [-.05, 1.38, .12, .08, 8]].forEach(([x, y, w, h, s]) => patch(B, x, y, 0, w, h, s)); B.pop();
  B.push(W + .003, 0, 0, Math.PI / 2); [[.2, .22, .2, .2, 9], [-.15, .5, .08, .2, 10]].forEach(([x, y, w, h, s]) => patch(B, x, y, 0, w, h, s)); B.pop();
  // door, hinge on the right
  const D = P.part('door', { at: [W - .005, 0, .275], mat: 'metal', hp: 40 }), w = 2 * W - .01, d0 = .27, d1 = H - .012, X = x => x - w;
  D.prism(rrect(-w, 0, d0, d1, [.06, .06, .16, .16], 4), 0, .085, { ...e, bev: .024, hull: 1, ang: 55, ink: .01 }); D.prism(rrect(X(.05), -.05, d0 + .05, d1 - .05, [.05, .05, .12, .12], 2), -.012, .002, { c: 0x4b4d40, ink: .008 });
  D.seg([X(.12), d1 - .02, .07], [-.14, d1 - .02, .07], .016, RIM, .004);
  // its inner side: liner and three racks
  D.prism(rrect(X(.08), -.08, d0 + .08, d1 - .08, [.04, .04, .1, .1], 2), -.04, -.01, { c: 0xd6cba6, ink: .008 });
  for (const [y, h] of [[.4, .1], [.78, .09], [1.18, .07]]) { D.box(X(.1), -.1, y, y + .012, -.14, -.03, { c: 0xc3b88f, ink: .008 }); D.box(X(.1), -.1, y, y + h, -.15, -.138, { c: 0xd9cfab, ink: .009 }); for (const x of [X(.1), -.112]) D.box(x, x + .012, y, y + h, -.14, -.03, { c: 0xc3b88f, ink: .008 }); }
  for (let i = 0; i < 6; i++) ball(D, X(.16 + i * .092), 1.25, -.085, .036, { c: i === 3 ? 0xe4d6b4 : 0xb98256, sc: [1, 1.2, 1], hull: 0 }, opt.light ? 5 : 8);
  if (!opt.light) { bottle(D, X(.2), .79, -.085, .034, .24, 0xc4932f); bottle(D, X(.3), .79, -.085, .032, .22, 0x7e2c22, K.creamD); jar(D, X(.45), .79, -.085, .042, .13, 0xc9a24a, K.creamD); bottle(D, X(.2), .41, -.085, .034, .27, 0x8c2f24); bottle(D, X(.31), .41, -.085, .034, .26, 0x8c2f24, K.cream); jar(D, X(.5), .41, -.085, .045, .16, 0x5d6d38, K.red); } else { bottle(D, X(.3), .79, -.085, .032, .22, 0x7e2c22, K.creamD); bottle(D, X(.2), .41, -.085, .034, .27, 0x8c2f24); }
  // handle, hinges, badge plate, the notes on the front
  const ch = { c: K.chrome, t: 'metal', gloss: 1 }; D.box(X(.055), X(.105), .92, 1.0, .08, .11, { ...ch, ink: .006 }); D.box(X(.055), X(.105), 1.22, 1.3, .08, .11, { ...ch, ink: .006 }); D.pipe([[X(.08), .9, .12], [X(.08), .94, .135], [X(.08), 1.28, .135], [X(.08), 1.33, .12]], .018, { ...ch, ink: 0 }, 6);
  for (const y of [.42, 1.38]) D.box(-.05, .012, y, y + .09, .03, .1, { ...ch, ink: .007 }); D.box(X(.3), X(.5), 1.42, 1.455, .08, .096, { ...ch, ink: .006 });
  if (!opt.plain) P.put('letter', 'home/letter', { at: [X(.36), 1.32, .088], parent: 'door', opt: { y: 1.25 } });
  D.push(X(.47), 1.03, .09, 0, 0, -.07); pic(D, 'draw', -.1, .1, -.13, .13, 0); cyl(D, 0, .1, 0, .016, .014, { rx: Math.PI / 2, c: K.red, ink: 0, seg: 8 }); D.pop(); D.push(X(.27), .76, .09, 0, 0, .09); pic(D, 'ph2', -.05, .05, -.05, .05, 0); cyl(D, 0, .035, 0, .012, .012, { rx: Math.PI / 2, c: K.must, ink: 0, seg: 8 }); D.pop();
  patch(D, X(.09), .36, .087, .09, .1, 11); patch(D, -.1, .34, .087, .12, .07, 12); patch(D, -.05, 1.0, .087, .04, .16, 13); patch(D, X(.6), 1.5, .087, .1, .03, 14);
  // towel over the handle
  sheet(D, (u, v) => [X(.018) + u * .13 + (v - .5) * .015 * Math.sin(u * 9), 1.0 - v * .34 - u * .02, .158 + .012 * Math.sin(u * 11) * (.3 + v)], 5, 2, { pl: A.gingham, uv: [0, 0, .4, 1], c: 0xffffff, edge: .009 });
  // the bottle he is after
  const M = P.part('milk', { at: [-.2, y0 + .006, .1], mat: 'glass', hp: 2 }); milk(M, 0, 0, 0, 1.15, 1);
  P.box(-W, W, 0, H, -.36, .36); P.spot('handle', [-.32, 1.1, .45]); P.spot('milk', [-.2, .45, .1]); P.light([0, 1.0, .5], 1.7, [1.05, .94, .6]); const lamp = P.lights.at(-1); lamp.k = 0;
  // sounds: rubber seal letting go, bottles clinking, compressor hum while open
  return { acts: { open: { time: 1.1, move(k, p) { p.door.rotation.y = 1.95 * swing(k); lamp.k = smooth(k * 3); } }, take: { time: .7, move(k, p) { const q = smooth(k); p.milk.position.set(-.2 - .05 * q, y0 + .006 + .13 * Math.sin(Math.min(1, q * 1.4) * 1.57), .1 + .75 * q); p.milk.rotation.z = Math.sin(q * 3.14) * .25; p.milk.visible = k < 1; } } } };
}
