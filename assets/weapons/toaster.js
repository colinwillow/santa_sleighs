// THE TOASTER: a harmless kitchen toaster on a bread board. In his hands it opens in the middle, a dish rack stands up out of it, and two slices of gingerbread far too big for it go in at the bottom and come out at the top.
// Carried like the gatling: fist on the spade handle behind, the left hand on the lever, which stands out on his belly side. The egg timer at the back is what he looks at while he waits.
// What happens to it in play (heat, lever, slices in it) is set from toast.js through parts.body.userData: heat 0..1 = ready, up to 2 = burnt; down 0..1; full = the slices are in.
import * as T from 'three';
import { C, pl, rod, post, disc, ball, bolts, gauge, bulb, at, over, hump, once, c01 } from './bits.js';
const X = Math.PI / 2, ink = .006, iron = { c: 0x8d8c78, t: 'metal' }, chrome = { c: 0xc9c6b2, t: 'metal', gloss: 1 }, bak = { c: 0x4a2a1c, gloss: 1 };
// a slice standing on y = 0, looking to +z. burnt: black, with embers along its edge
export function slice(P, o = {}) {
  const B = P.part('body', { mat: 'food', hp: 5 }), out = [[-.23, 0], [.23, 0], [.25, .03], [.245, .3], [.3, .36], [.31, .44], [.27, .52], [.17, .565], [0, .575], [-.17, .565], [-.27, .52], [-.31, .44], [-.3, .36], [-.245, .3], [-.25, .03]], H = .05;
  B.prism(out, -H, H, { c: o.burnt ? 0x2b1c15 : 0xb56a2c, ink: .009, e: o.burnt ? 0 : .22 });
  // its crust glows; the icing runs along inside it in little waves
  const ring = (k, z) => { const e = out.map(([x, y]) => [x * k, .285 + (y - .285) * k, z]); return [...e, e[0]]; };
  for (const z of [-1, 1]) { B.path(ring(.975, z * (H + .002)), .017, o.burnt ? 0xe8501c : 0xffb050, .001); const w = [], r = ring(.8, z * (H + .004)); for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05)); for (let q = 0; q < n; q++) { const u = q / n, m = w.length % 2 ? .93 : 1.03; w.push([(a[0] + (b[0] - a[0]) * u) * m, .285 + (a[1] + (b[1] - a[1]) * u - .285) * m, a[2]]); } } w.push(w[0]); if (!o.burnt) B.path(w, .013, 0xf4e6c4, .001);
    const f = z * (H + .006), ice = o.burnt ? 0x6d5a48 : 0xf4e6c4; for (const x of [-.085, .085]) { ball(B, x, .35, f, .028, { c: ice, hull: 0, gloss: 0 }, 7, 4, [1, 1.15, .4]); B.path([[x - .05 * Math.sign(x), .388, f], [x + .045 * Math.sign(x), .425, f]], .014, ice, .001); }
    B.path([[-.1, .2, f], [-.05, .235, f], [0, .245, f], [.05, .235, f], [.1, .2, f]], .015, ice, .001); if (!o.burnt) for (const y of [.08, .14]) ball(B, 0, y, f, .02, { c: C.red, hull: 0, gloss: 1 }, 6, 4, [1, 1, .6]); }
  P.box(-.31, .31, 0, .58, -.06, .06); P.spot('grip', [0, .28, 0]); return { acts: {} };
}
const shell = side => [[0, .15], [.115, .15], [.125, .17], [.125, .36], [.1, .425], [.055, .445], [.0, .445]].map(([x, y]) => [side * x, y]);
export function toaster(P) {
  const B = P.part('body', { mat: 'metal', hp: 60 });
  // bread board, two bolts, spade handle, trigger
  B.box(-.13, .13, .085, .13, -.38, .3, { c: C.wood, t: 'wood', ink }); B.box(-.05, .05, .02, .085, -.2, .2, { c: 0x7a5a3c, t: 'wood', ink });
  B.box(.035, .135, .43, .47, -.56, -.3, { ...iron, ink }); B.box(.035, .135, .13, .17, -.56, -.36, { ...iron, ink }); B.box(.035, .135, .13, .47, -.36, -.32, { ...iron, ink }); post(B, .085, -.53, .165, .435, .043, { c: C.wood, t: 'wood' }, 9);
  // inside: the frame with the heating wires
  B.box(-.105, .105, .13, .2, -.21, .21, { ...iron, ink }); for (const z of [-.215, .19]) B.box(-.03, .03, .2, .4, z, z + .025, { ...iron, ink: .004 });
  // the lever's rail on the belly side
  B.pipe([[.1, .17, .0], [.255, .2, .0], [.255, .49, .0], [.2, .51, .0]], .012, iron, 5);
  // flex with its plug, wound round nothing at all
  B.path([[-.06, .15, -.3], [-.16, .1, -.34], [-.21, .0, -.27], [-.2, -.08, -.16], [-.17, -.12, -.1]], .013, 0x23221b, .001); B.box(-.195, -.145, -.18, -.12, -.125, -.07, { ...bak, ink: .004 }); for (const z of [-.112, -.083]) B.box(-.176, -.164, -.215, -.18, z - .004, z + .004, { c: C.brass, ink: 0 });
  // the kettle's whistle, where the smoke comes out
  B.pipe([[-.1, .2, -.2], [-.2, .24, -.22], [-.21, .42, -.22]], .02, { c: C.brass, t: 'metal' }, 6); post(B, -.21, -.22, .42, .49, .034, { c: C.brass, t: 'metal' }, 8, .024);
  gauge(P, 'dial', { at: [-.02, .33, -.27], rot: [.25, Math.PI, 0], r: .088, parent: 'body' }); post(B, -.02, -.25, .13, .3, .016, iron, 6); bulb(P, 'bulb', { at: [.085, .47, -.4], r: .03, parent: 'body' });
  // the two halves of its chrome shell
  for (const s of [-1, 1]) { const h = P.part(s < 0 ? 'left' : 'right', { at: [0, 0, 0], parent: 'body', mat: 'metal', hp: 25 }), q = shell(s); if (s < 0) q.reverse(); h.prism(q, -.24, .24, { ...chrome, ink, bev: .012 }); h.box(s > 0 ? .02 : -.125, s > 0 ? .125 : -.02, .135, .155, -.25, .25, { ...bak, ink: .004 });
    for (const z of [-1, 1]) { ball(h, s * .068, .3, z * .243, .022, { ...bak }, 8, 5); for (let i = 0; i < 3; i++) h.seg([s * .03, .19 + i * .022, z * .2425], [s * .105, .19 + i * .022, z * .2425], .005, undefined, 0); }
    h.quad(...(s > 0 ? [[.1265, .19, .19], [.1265, .19, -.19], [.1265, .35, -.19], [.1265, .35, .19]] : [[-.1265, .19, -.19], [-.1265, .19, .19], [-.1265, .35, .19], [-.1265, .35, -.19]]), pl('scroll', { uv: [.05, .1, .95, .9] }));
    const g = P.part(s < 0 ? 'glowL' : 'glowR', { at: [0, 0, 0], parent: s < 0 ? 'left' : 'right', mat: 'metal', hp: 1 }); for (let i = 0; i < 4; i++) g.box(s > 0 ? -.008 : -.004, s > 0 ? .004 : .008, .2 + i * .055, .222 + i * .055, -.18, .18, { c: 0xff7a2a, e: 1, ink: 0 }); }
  // the dish rack that stands up: three hoops of wire a side, one bar along
  const R = P.part('rack', { at: [0, 0, 0], parent: 'body', mat: 'metal', hp: 8 }); for (const x of [-.115, 0, .115]) { R.pipe([[x, .2, -.17], [x, .56, -.2], [x, .6, -.16], [x, .6, .16], [x, .56, .2], [x, .2, .17]], .009, iron, 4); } R.pipe([[-.115, .47, -.193], [.115, .47, -.193]], .008, iron, 4); R.pipe([[-.115, .47, .193], [.115, .47, .193]], .008, iron, 4);
  // the same wires, red hot
  { const Q = P.part('hot', { at: [0, 0, 0], parent: 'rack', mat: 'metal', hp: 1 }); for (const x of [-.115, 0, .115]) Q.pipe([[x, .2, -.17], [x, .56, -.2], [x, .6, -.16], [x, .6, .16], [x, .56, .2], [x, .2, .17]], .0165, { c: 0xff7a2a, e: 1, ink: 0, hull: 0 }, 4); }
  // the lever: a fork out of the pram, its knob a rolling pin
  const L = P.part('lever', { at: [0, .44, 0], parent: 'body', mat: 'wood', hp: 5 }); L.pipe([[.235, 0, 0], [.4, 0, 0]], .02, iron, 6); rod(L, .255, 0, -.03, .03, .032, { c: C.brass, t: 'metal' }, 8); { const g = new T.CylinderGeometry(.043, .043, .18, 9); g.rotateZ(X); g.translate(.47, 0, 0); L.add(g, { c: C.wood, t: 'wood', hull: 1, ink: 0 }); ball(L, .57, 0, 0, .038, { c: C.red }, 7, 4); }
  // what looks out of the rack while it bakes
  for (const s of [-1, 1]) { const D = P.part(s < 0 ? 'breadL' : 'breadR', { at: [s * .058, .3, 0], parent: 'body', mat: 'food', hp: 2 }); D.prism([[-.13, 0], [.13, 0], [.135, .2], [.16, .24], [.13, .3], [0, .325], [-.13, .3], [-.16, .24], [-.135, .2]].map(([z, y]) => [-z, y]), -.024, .024, { c: 0xb56a2c, ink: .006, e: .15, shape: g => g.rotateY(X) }); }
  for (let i = 0; i < 5; i++) { const s = P.part('puff' + i, { at: [-.21, .5, -.22], parent: 'body', mat: 'cloth', hp: 1 }); s.add(new T.SphereGeometry(.06 + .012 * (i % 3), 8, 6), { c: 0x9a9888, e: .25, ang: 80, ink: 0, hull: 1 }); }
  P.box(-.3, .3, 0, .7, -.57, .32); P.spot('grip', [.085, .3, -.53]); P.spot('second', [.47, .44, 0], [0, 0, -X]); P.spot('muzzle', [0, .66, 0]); P.spot('strapA', [-.12, .11, .2]); P.spot('strapB', [-.12, .11, -.3]);
  let smoke = 0, a = 0;
  return { acts: {
    // folded: a toaster. Out: click, it opens in the middle; click, it opens further than a toaster can; CLACK, the rack stands up
    stow: { time: .7, beats: [.2, .5, .86], move(k, p) { const o = 1 - k, w = .035 * over(at(o, .05, .28), 2.4) + .065 * over(at(o, .32, .6), 2.6), u = over(at(o, .64, .95), 2.4); p.left.position.x = -w; p.right.position.x = w; p.left.rotation.z = w * 1.6; p.right.rotation.z = -w * 1.6; p.rack.position.y = -.33 * (1 - u); p.rack.visible = u > .02; } },
    fire: { time: .5, move() {} } },
    step(dt, t, p, st) { const U = p.body.userData, h = U.heat || 0, hot = c01(h), bad = c01(h - 1.15), ding = U.pop > 0 ? (U.pop -= dt) : 0; p.lever.position.y = .44 - .2 * (U.down || 0); a += dt;
      p.dialhand.rotation.z = 2.2 - 2.9 * hot - 1.5 * c01(h - 1) + Math.sin(t * 60) * .12 * bad; for (const g of [p.glowL, p.glowR]) { g.visible = hot > .04 && !st.stow.k; g.scale.y = 1; } p.hot.visible = hot > .45 && !st.stow.k; p.bulblit.visible = h >= 1 ? h < 1.15 || Math.sin(t * 40) > -.2 : false;
      for (const s of ['breadL', 'breadR']) { p[s].visible = !!U.full && !st.stow.k; p[s].position.y = .3 - .17 * (U.down || 0) + .012 * Math.max(0, Math.sin(t * 30 + (s === 'breadL' ? 2 : 0))) * hot; }
      // too long: it jumps and smokes
      const j = Math.abs(Math.sin(t * 19)) * bad; p.body.position.y = .045 * j + .05 * Math.max(0, ding); p.body.rotation.z = Math.sin(t * 27) * .07 * bad; p.body.rotation.x = -.35 * Math.max(0, ding); smoke += ((bad > 0 || (U.sad || 0) > 0 ? 1 : 0) - smoke) * (1 - Math.exp(-5 * dt));
      for (let i = 0; i < 5; i++) { const u = (t * .8 + i / 5) % 1, S = p['puff' + i]; S.visible = smoke > .1 && !st.stow.k; S.position.set(-.21 - .16 * u + Math.sin(i * 2.1) * .05 * u, .5 + .75 * u, -.22 - .1 * u); S.scale.setScalar(smoke * (.4 + 1.5 * Math.sin(u * 3.1416))); S.rotation.set(i, u * 3, 0); } } };
}
