// PRESENT BOMB: a present with an alarm clock and a key in its side. `fire` (put down and wound): the key turns, the hands race, it pulls its own bow open, the lid jumps up, four sides fall flat, and there it is.
// Sounds needed: winding ratchet, loud ticking that gets faster, ribbon slipping, cardboard flop, alarm bell. Effects needed: confetti and wrapping paper in the bang, smoke ring; the bang itself is at `muzzle`.
import * as T from 'three';
import { C, pl, rod, post, disc, ring, ball, strap, bow, key, gear, bolts, at, over, out3, in2, once, c01 } from './bits.js';
const S = .19, H = .36, ink = .005, card = { c: 0xb99c6c, t: 'cloth' };
export function bomb(P, o = {}) {
  const B = P.part('base', { mat: 'wood', hp: 10 }), W = o.plain ? { c: 0x5f8a62, t: 'cloth', ink: 0 } : pl('wrap'), rib = o.plain ? 0xd2a445 : 0xcf5440; B.box(-S, S, 0, .02, -S, S, { ...card, ink });
  // what is inside: three fat red crackers round a bell, tied with string
  for (const [x, z] of [[-.075, -.05], [.075, -.05], [0, .06]]) { post(B, x, z, .02, .25, .062, { c: 0xb03a2c, t: 'cloth' }, 10); post(B, x, z, .235, .252, .064, { c: C.brass }, 10); B.path([[x, .25, z], [x * .8, .28, z * .8], [x * .3, .29, 0]], .012, 0xd8c08a, .001); }
  { const g = new T.CylinderGeometry(.135, .135, .022, 9, 1, true); g.translate(0, .13, -.012); B.add(g, { c: 0xd8c08a, ink: .003 }); } ball(B, 0, .3, 0, .06, { c: C.brass, gloss: .5 }, 11, 7, [1, .8, 1]);
  // four sides that fall outwards; the front one carries the clock, the right one the key
  const side = (n, at0, ry) => { const p = P.part(n, { at: at0, rot: [0, ry, 0], parent: 'base', mat: 'wood', hp: 5 }); p.box(-S, S, 0, H - .06, -.012, 0, { ...card, ink }); p.quad([-S, 0, .001], [S, 0, .001], [S, H - .06, .001], [-S, H - .06, .001], W); p.box(-.04, .04, 0, H - .058, -.013, .005, { c: rib, t: 'cloth', ink: .004 }); for (const x of [-S, S - .035]) p.box(x, x + .035, -.001, .035, -.013, .006, { c: 0x9a8a5e, t: 'metal', ink: .003 }); return p; };
  const f = side('front', [0, .02, S], 0), r = side('right', [S, .02, 0], Math.PI / 2); side('back', [0, .02, -S], Math.PI); side('left', [-S, .02, 0], -Math.PI / 2);
  rod(f, -.03, .17, .004, .03, .108, { c: C.brass, t: 'metal' }, 18); disc(f, -.03, .17, .0312, .104, pl('clock'), 20); f.box(-.2, .16, .15, .19, .0, .012, { c: C.leather, t: 'cloth', ink: .003 }); gear(f, .125, .235, .004, .06, .014, 9); gear(f, .122, .125, .006, .052, .014, 8, { c: 0x9a7a48 }); bolts(f, [[.125, .235, .02], [.122, .125, .022]], .012);
  for (const x of [-.09, .03]) { ball(f, x, .285, .02, .028, { c: C.brass, gloss: .6 }, 8, 5, [1, .8, .8]); }
  const h1 = P.part('hour', { at: [-.03, .17, .035], parent: 'front', mat: 'metal', hp: 1 }), h2 = P.part('minute', { at: [-.03, .17, .038], parent: 'front', mat: 'metal', hp: 1 }); h1.box(-.006, .006, -.012, .05, 0, .003, { c: C.black, ink: 0 }); h2.box(-.004, .004, -.016, .08, 0, .003, { c: 0xa8402f, ink: 0 });
  rod(r, 0, .16, .0, .025, .05, { c: C.brass, t: 'metal' }, 12); const k = P.part('key', { at: [0, .16, .02], parent: 'right', mat: 'metal', hp: 2 }); key(k, .17);
  // lid with the bow on a spring
  const L = P.part('lid', { at: [0, H - .045, 0], parent: 'base', mat: 'wood', hp: 5 }), s = S + .016; L.box(-s, s, 0, .075, -s, s, { ...card, ink }); L.quad([-s, .0762, s], [s, .0762, s], [s, .0762, -s], [-s, .0762, -s], W); for (const a of [0, 1, 2, 3]) { L.push(0, 0, 0, a * Math.PI / 2); L.quad([-s, 0, s + .001], [s, 0, s + .001], [s, .075, s + .001], [-s, .075, s + .001], o.plain ? W : pl('wrap', { uv: [0, .1, 1, .3] })); L.box(-.041, .041, -.002, .081, s - .002, s + .005, { c: rib, t: 'cloth', ink: .004 }); L.box(-.041, .041, .076, .081, 0, s, { c: rib, t: 'cloth', ink: .003 }); L.pop(); }
  const w = P.part('bow', { at: [0, .085, 0], parent: 'lid', mat: 'cloth', hp: 1 }); w.push(0, .035, .02, 0, -.3); bow(w, .225, { c: rib, fine: 11 }, false); w.pop(); for (const q of [-1, 1]) strap(w, [[0, .02, .02], [q * .07, .02, .07], [q * .11, -.0, .13], [q * .14, .012, .19]], .055, .008, { c: rib }, [.8, 0, -q * .6]);
  P.box(-S, S, 0, .4, -S, S); P.spot('grip', [0, .2, 0]); P.spot('second', [-S, .16, 0]); P.spot('sideR', [-S + .03, .13, .02]); P.spot('sideL', [S - .03, .1, .1]); P.spot('muzzle', [0, .3, 0]); P.spot('strapA', [0, .4, -.1]);
  let wind = 0;
  return { acts: {
    // small = the box is pressed flat like a pancake with the bow on top; out = it pops up
    stow: { time: .4, move(k, p) { const e = over(1 - k, 2.2), y = .2 + .8 * e; p.base.scale.set(.75 + .25 * e, y, .75 + .25 * e); } },
    fire: { time: 4.2, move(k, p) { const tick = at(k, 0, .55); p.bow.scale.set(1 - .75 * at(k, .5, .62), 1, 1 - .5 * at(k, .5, .62)); p.bow.position.x = .55 * out3(at(k, .57, .72)); p.bow.position.y = .085 - .42 * in2(at(k, .6, .74)); p.bow.rotation.z = -1.3 * at(k, .57, .74); p.bow.visible = k < .735;
      const j = at(k, .64, .8), l = k < .64 ? 0 : 1; p.lid.position.set(-.42 * j, H - .045 + .75 * j - .985 * j * j, -.5 * j); p.lid.rotation.set(-3.1416 * j * l, .5 * j, 0); for (const [n, a, d] of [['front', 1, .0], ['back', 1, .02], ['left', 1, .035], ['right', 1, .015]]) { const x = at(k, .7 + d, .84 + d), b = x < .7 ? in2(x / .7) : 1 - .07 * Math.sin((x - .7) / .3 * Math.PI); p[n].rotation.x = a * 1.565 * b; } } },
    reload: { time: 1.0, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k, r = st.reload; if (r.to && f) { st.fire.k = st.fire.to = 0; for (const n of ['front', 'back', 'left', 'right']) p[n].rotation.x = 0; p.lid.position.set(0, H - .045, 0); p.lid.rotation.set(0, 0, 0); p.bow.position.set(0, .085, 0); p.bow.scale.set(1, 1, 1); p.bow.rotation.z = 0; } if (r.k > 0) p.base.scale.setScalar(.2 + .8 * over(r.k, 2)); once(st, 'reload'); if (!st.stow.k && !r.k) p.base.scale.setScalar(1);
      const run = f > 0 && st.fire.to ? 1 + f * 5 : 0; wind += dt * run * 5; p.key.rotation.z = -wind; p.minute.rotation.z = -Math.floor(t + wind * 3) * .1047 - .9; p.hour.rotation.z = -wind * .25 + .9; const sh = f > .35 && f < .72 ? 1 : f >= .72 ? .3 : 0; p.base.rotation.z = Math.sin(t * 60) * .018 * sh; p.base.position.y = Math.abs(Math.sin(t * 31)) * .008 * sh; } };
}
