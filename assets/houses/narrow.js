// The narrow one: one room wide, three high, with a chimney that has changed its mind twice.
import { House, C, TH } from './parts.js';
export function* narrow(P, opt) {
  const H = new House(P, opt, { number: 13, seed: 3 }), B = H.B, W = 2.5, D = 2.9, x0 = -W / 2, x1 = W / 2, z0 = -D / 2 - .2, z1 = D / 2 - .2, fl = .66, ye = 5.9, yp = 8.05, bd = H.o.boarded;
  H.base(x0, x1, z0, z1, fl); yield;
  H.wall('front', 0, z1, 0, W, fl, ye, [{ kind: 'door', x: .1, y: fl, w: 1.05, h: 2.2, wreath: H.lit }, { x: .02, y: 4.35, w: .95, h: 1.45, frame: .2, room: 'pots' }], { gable: yp }); yield;
  H.wall('right', x1, (z0 + z1) / 2, Math.PI / 2, D - 2 * TH, fl, ye, [{ x: .3, y: 3.75, w: .6, h: .95, room: 'lamp', look: bd ? 'boarded' : 'warm' }]); yield;
  H.wall('left', x0, (z0 + z1) / 2, -Math.PI / 2, D - 2 * TH, fl, ye, [{ x: -.1, y: 1.8, w: .85, h: 1.15, room: 'gifts', look: bd ? 'dark' : 'peek' }, { x: -.3, y: 4.5, w: .62, h: .62, room: 'attic', bars: [2, 1], look: 'boarded' }]); yield;
  H.wall('back', 0, z0, Math.PI, W, fl, ye, [{ x: -.4, y: 3.9, w: .8, h: 1.1, room: 'attic', curtains: false }], { gable: yp }); yield;
  for (const x of [x0, x1]) { for (const z of [z0, z1]) H.post(x, z, fl, ye); yield; }
  H.roof('main', { x0, x1, z0, z1, ye, yp, ov: .38, oz: .36 }); yield;
  H.chimney('crooked', .7, -.3, 6.2, 8.9); yield;
  H.antenna(-.5, 7.2, -1.1, 2.2, 1.6, .35, .14); yield;
  H.at(0, z1, 0, () => {
    H.hood(B, -.02, 3.9, 2.0, .74, .42); H.tube(B, .05, 3.2, .3, 1.15); H.glow(B, .1, 2.95, 1.3, 1.1); H.stairs(B, .1, fl, 1.55, 0, 3, .32); H.number(B, .97, 2.5);
    H.meter(B, -.86, 1.6, 3.3, .8);
    if (!H.far) { B.box(-W / 2, W / 2, 3.96, 4.06, -.02, .05, { ...H.tr, ink: .013 }); B.box(-.24, .24, 6.66, 7.24, -.02, .07, { ...H.tr, ink: .013 }); B.box(-.13, .13, 6.77, 7.13, .05, .085, { c: 0x5b4426, t: 'planks', ink: .012 }); H.stain(B, -.05, 6.72, .4); H.crack(B, -.95, 5.6, .8); H.crack(B, .9, 5.3, .6); H.scar(B, -.85, 4.25, .1); H.stain(B, .85, 3.96, .5, .06); H.crack(B, -.95, 3.2, .5); }
  }); yield;
  H.at(x1, (z0 + z1) / 2, Math.PI / 2, () => {
    H.meter(B, -.78, 1.6, 4.9, .95); H.meter(B, .08, 1.75, 3.2, 1.35); H.drain(B, -1.12, 5.6, .5, .42); H.pipes(B, [[.98, 5.6, .1], [.98, 1.4, .1], [.98, 1.3, .16], [.98, .3, .16]], .05); if (!H.far) { H.scar(B, -.5, 4.7, .2); H.crack(B, 1.0, 3.1, .8); H.crack(B, -.7, 3.6, .5); H.stain(B, -.3, 2.4, 0); }
  }); yield;
  H.at(x0, (z0 + z1) / 2, -Math.PI / 2, () => {
    H.drain(B, -1.12, 5.6, .5); H.pipes(B, [[.95, .2, .4], [.95, 1.2, .4], [.95, 1.4, .25], [.95, 1.4, .02]], .07, { c: 0xa0714c }); H.pipes(B, [[1.15, .1, .14], [1.15, 5.3, .14]], .05); if (!H.far) { H.scar(B, .8, 3.4, .2); H.crack(B, -.8, 3.4, .9); }
  }); yield;
  H.at(0, z0, Math.PI, () => { H.meter(B, .9, 1.5, 3.2); H.crack(B, .6, 5.5, .9); if (!H.far) H.scar(B, -.8, 2.2, .26); }); yield;
  // the crate that fell out of the sleigh and was never picked up
  if (!H.far) { B.push(1.72, .02, 1.0, .5, -.32, .1); const o = { c: C.wood, t: 'wood', ink: .013 }; B.box(-.42, .42, 0, .72, -.14, .14, { ...o, c: 0x6b4d30 }); for (const y of [.02, .62]) B.box(-.45, .45, y, y + .1, .13, .18, o); for (const x of [-.45, .35]) B.box(x, x + .1, .02, .72, .13, .175, o); B.push(0, .37, .155, 0, 0, .62); B.box(-.42, .42, -.045, .045, -.01, .02, o); B.pop(); if (H.sn > .1) B.cap([-.4, .71, 0], [.4, .71, 0], .3, .08 * H.sn, { step: .32, drip: .7 }); B.pop(); P.box(1.35, 2.1, 0, .7, .75, 1.25); }
  H.drift(x0 - .05, x1 + .05, z0 - .05, z1 + .1, [[-.7, .95, z1, z1 + 1.3]]); yield;
  H.bent = { lean: [-.034, .004], curve: .9, sag: .2, settle: .04, also: (x, y, z) => [x * (1 - .09 * Math.min(1, Math.max(0, y - .5) / 1.5)), y + .17 * Math.max(0, y - 3.3), z] };
  return H.done();
}
