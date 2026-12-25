// The wide one with the porch: television in the window, boiler in the way, and the only sensible chimney in the street.
import { House, C, TH, PLATE } from './parts.js';
export function bungalow(P, opt) {
  const H = new House(P, opt, { number: 27, seed: 4 }), B = H.B, W = 7, x0 = -3.5, x1 = 3.5, z0 = -3.9, z1 = 1.6, zp = 3.2, fl = .95, ye = 3.75, yp = 5.75, zm = (z0 + z1) / 2, D = z1 - z0;
  H.base(x0, x1, z0, z1, H.far ? fl : .22); if (!H.far) B.box(x0 + .06, x1 - .06, .2, fl, z0 + .06, z1 - .06, { c: 0x2a2f26 });
  const telly = (B, on) => { const x = -1.75, y = 1.92, z = -.62, w = .92; B.box(x - w / 2 - .5, x + w / 2 + .62, y - .1, y, z - .3, z + .3, { c: C.wood, t: 'wood', e: on ? .5 : 0, ink: .01 }); B.box(x - w / 2, x + w / 2, y, y + .74, z - .28, z + .22, { c: 0x6b5a36, t: 'paint', e: on ? .55 : 0 }); B.quad([x - w / 2, y, z + .225], [x + w / 2, y, z + .225], [x + w / 2, y + .74, z + .225], [x - w / 2, y + .74, z + .225], { pl: PLATE.tv, c: 0xffffff, e: on ? .9 : 0, ink: .012 }); if (on) B.poly([[.1, .2], [.12, .16], [.64, .16], [.66, .2], [.66, .57], [.64, .61], [.12, .61], [.1, .57]].map(p => [x - w / 2 + p[0] * w / .92, y + p[1], z + .23]), { c: 0xb4d8c2, e: 2.4, ink: .008 }); B.quad([x + .5, y, z + .1], [x + 1.02, y, z + .1], [x + 1.02, y + .72, z + .1], [x + .5, y + .72, z + .1], { pl: PLATE.plant, cut: 1, c: on ? 0x9fb87c : 0x51644e, e: on ? 1 : 0, ink: 0 }); for (const s of [-1, 1]) B.seg([x, y + .74, z], [x + s * .2, y + 1.08, z], .014); };
  H.wall('front', 0, z1, 0, W, fl, ye, [{ x: -1.75, y: 1.75, w: 2.15, h: 1.5, room: 'gifts', uv: [0, .1, 1, .8], bars: [3, 2], deep: 1.05, inside: telly, kid: -.72 }, { kind: 'door', x: .78, y: fl, w: 1.08, h: 2.25, wreath: true }], { gable: yp });
  H.wall('right', x1, zm, Math.PI / 2, D - 2 * TH, fl, ye, [{ x: -.7, y: 1.75, w: 1.45, h: 1.35, room: 'lamp', bars: [2, 2] }, { x: 1.5, y: 2.1, w: .8, h: .95, room: 'pots', bars: [2, 1], blinds: .45, curtains: false }]);
  H.wall('left', x0, zm, -Math.PI / 2, D - 2 * TH, fl, ye, [{ x: .9, y: 1.75, w: 1.05, h: 1.3, look: 'peek' }, { x: -1.4, y: 2.0, w: .9, h: 1.0, room: 'attic', look: 'warm' }]);
  H.wall('back', 0, z0, Math.PI, W, fl, ye, [{ kind: 'door', name: 'backdoor', x: -1.6, y: fl, w: 1.0, h: 2.15, style: 'doorglass', hinge: 'R' }, { x: 1.2, y: 1.85, w: 1.5, h: 1.15, room: 'pots', bars: [3, 1] }], { gable: yp });
  for (const x of [x0, x1]) for (const z of [z0, z1]) H.post(x, z, H.far ? 0 : .2, ye);
  H.roof('main', { x0, x1, z0, z1, ye, yp, ov: .42, oz: .4 });
  H.chimney('broad', 1.7, -2.1, 4.3, 7.35, { gulp: 1 }); H.antenna(1.1, 5.1, .1, 1.9, 2.1, .3, .1);
  // porch: floor, brick piers, posts, its own low roof
  B.box(x0, x1, .72, fl, z1, zp, { ...H.tr, t: 'planks', ink: .015 }); B.box(x0 + .1, x1 - .1, 0, .72, z1, zp - .1, { c: H.far ? C.conc : 0x2a2f26, ink: 0 }); P.box(x0, x1, 0, fl, z1, zp); P.box(x0 - .4, x1 + .4, 3.5, 4.2, z1, zp + .4);
  const col = [-3.38, -.16, 1.78, 3.38]; for (const x of col) { H.post(x, zp - .1, fl + .78, 3.55, .2); B.box(x - .23, x + .23, 0, fl + .72, zp - .32, zp + .14, { ...H.conc, c: 0xa49a80 }); B.box(x - .28, x + .28, fl + .72, fl + .82, zp - .37, zp + .19, { ...H.tr, ink: .014 }); if (H.sn > .1 && !H.far) B.cap([x - .26, fl + .81, zp - .08], [x + .26, fl + .81, zp - .08], .5, .1 * H.sn, { step: .32, drip: .7 }); P.box(x - .25, x + .25, 0, 3.5, zp - .34, zp + .16); }
  B.box(x0, x1, 3.45, 3.64, zp - .19, zp - .01, { ...H.tr, t: 'planks' });
  H.at(0, zp - .1, 0, () => { H.rail(B, col[0] + .24, col[1] - .24, fl, 0); H.rail(B, col[2] + .24, col[3] - .24, fl, 0); }); for (const s of [-1, 1]) H.at(s * 3.38, (z1 + zp) / 2 - .1, s * Math.PI / 2, () => H.rail(B, -.68, .62, fl, 0));
  H.roof('porch', { x0, x1, z0: z1 + .32, z1: zp, ye: 3.62, yp: 4.68, ov: .5, oz: .3, th: .11, gutter: false });
  H.at(0, z1, 0, () => {
    H.glow(B, .78, 2.95, 1.05, 1.5); H.tube(B, .5, 3.27, 1.62, 1.4, 3.6); H.number(B, 1.75, 2.75); H.meter(B, 2.7, 1.9, 3.7, 1.05); H.pipes(B, [[2.3, 3.6, .07], [2.3, 1.1, .07]], .04);
    if (!H.far) { B.box(-.36, .36, 4.62, 5.12, -.02, .07, { ...H.tr, ink: .013 }); B.box(-.26, .26, 4.71, 5.03, .05, .085, { c: 0x5b4426, t: 'planks', ink: .012 }); H.stain(B, -.1, 4.62, .3); H.scar(B, 2.9, 1.5, .12); }
  });
  // the string of bulbs under the porch gable; its tail came loose on the left
  if (!H.far) { const yb = x => 4.63 - Math.abs(x) * .265 - .13; H.string(B, [[-3.7, yb(3.7), zp + .4], [0, yb(0), zp + .4], [3.7, yb(3.7), zp + .4]], 1.12, 1.4, .07); H.string(B, [[-3.7, yb(3.7), zp + .4], [-3.55, 2.95, zp + .15], [-3.3, 2.7, z1 + 1.2]], .6, .5, .02); H.icicles([-3.9, 3.42, zp + .2], [-3.9, 3.42, z1 + .4]); }
  else for (let i = 0; i < 10; i++) { const x = -3.4 + i * .75; B.box(x - .07, x + .07, 4.3 - Math.abs(x) * .265, 4.55 - Math.abs(x) * .265, zp + .33, zp + .4, { c: i % 2 ? 0xc8432f : 0xf5b335, e: H.lit ? 1 : 0, ink: 0 }); }
  H.at(0, zp, 0, () => { H.stairs(B, .81, fl, 1.72, .02, 4, .34, { top: .34 }); H.boiler(B, -2.05, .5, .95, .88); H.pipes(B, [[-2.75, 0, .42], [-2.75, 1.25, .42], [-2.62, 1.38, .36], [-2.62, 1.38, -.1]], .075, { c: 0xa0714c }); H.pipes(B, [[-2.55, .6, .5], [-2.75, .6, .42]], .06, { c: 0xa0714c }); });
  if (!H.far) { const g = [-1.2, 0, zp + .42]; B.push(...g, .3); B.pipe([[0, 0, 0], [0, .34, 0]], .15, { ...H.tin, r2: .19 }, 9); B.cap([-.15, .33, 0], [.15, .33, 0], .3, .1, { step: .32, drip: .2 }); B.pop(); }
  H.at(x1, zm, Math.PI / 2, () => { H.lattice(B, -D / 2 + .15, D / 2 - .15, .2, fl - .06); H.drain(B, -2.45, 3.45, .3, .45); H.crack(B, .5, 3.3, .8); H.scar(B, -2.0, 1.4, .16); H.stain(B, .9, 3.7, .7, .08); });
  H.at(x0, zm, -Math.PI / 2, () => { H.lattice(B, -D / 2 + .15, D / 2 - .15, .2, fl - .06); H.drain(B, 2.45, 3.45, .3, .45); H.meter(B, -.2, 1.7, 3.6, 1.25); H.meter(B, -2.2, 1.8, 3.0); H.crack(B, 2.0, 3.2, .9); });
  H.at(0, z0, Math.PI, () => { H.lattice(B, -.8, 3.35, .2, fl - .06); H.stairs(B, -1.6, fl, 1.4, 0, 3, .3); H.hood(B, -1.6, 3.75, 1.7, .6, .3); H.pipes(B, [[2.9, .1, .1], [2.9, 4.1, .1]], .06); H.crack(B, .2, 4.9, .8); if (!H.far) H.scar(B, -.2, 2.2, .24); });
  H.drift(x0 - .05, x1 + .05, z0 - .1, zp + .1, [[-.1, 1.8, zp, zp + 1.5], [-2.7, -1.0, zp, zp + .7], [.9, 2.4, z0 - 1.3, z0]]);
  return H.done();
}
