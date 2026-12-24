// Street things. The dumpster is the example for how an asset is written.
const rust = { c: 0x5d6b5a, t: 'metal', ink: .014 };
export default {
  title: 'Street',
  items: [
    { id: 'dumpster', name: 'Dumpster', tags: ['street', 'opens', 'search'], size: [2, 1.4, 1.2],
      build(P) {
        const B = P.part('body', { mat: 'metal', hp: 60 });
        B.box(-1, 1, .16, .2, -.55, .55, rust); B.box(-1, 1, .2, 1.1, -.55, -.5, rust); B.box(-1, 1, .2, 1.0, .5, .55, rust); for (const s of [-1, 1]) { B.box(s * 1, s * .95, .2, 1.05, -.55, .55, rust); B.box(s * 1.0, s * 1.09, .62, .74, -.4, .4, { ...rust, c: 0x4a5648 }); for (const z of [-.42, .42]) B.box(s * .8 - .06, s * .8 + .06, 0, .16, z - .06, z + .06, { c: 0x23261f }); }
        B.rbox(-.8, -.1, .5, .95, -.4, .1, .1, { c: 0x2c3530, t: 'cloth', hull: 1, ink: 0 }); B.rbox(-.1, .7, .45, .9, -.3, .4, .12, { c: 0x3a352a, t: 'cloth', hull: 1, ink: 0 });
        for (const [n, x] of [['lidL', -.5], ['lidR', .5]]) { const L = P.part(n, { at: [x, 1.1, -.53], mat: 'metal', hp: 20 }); L.box(-.49, .49, 0, .05, 0, 1.1, { ...rust, c: 0x3f4a40 }); L.cap([-.42, .05, .5], [.42, .05, .5], .8, .1); }
        P.box(-1, 1, 0, 1.1, -.55, .55); P.spot('search', [0, .9, .9]);
        return { acts: { open: { time: .7, move(k, p) { const e = 1 - (1 - k) ** 3, b = Math.sin(k * 9) * (1 - k) * .12; p.lidL.rotation.x = -(e * 1.9 + b); p.lidR.rotation.x = -(Math.max(0, e * 1.25 - .25) * 1.9); } } } };
      } },
  ],
};
