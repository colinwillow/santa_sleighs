// Things he throws or puts down.
// Sounds needed: pin pulled, lever ringing away, milk boiling over, glass breaking wet. Effects needed: white splash with froth, puddle, cream running down a face.
import * as T from 'three';
import { C, pl, rod, post, disc, ring, ball, lathe, strap, bolts, at, over, out3, in2, hump, once, c01 } from './bits.js';
const iron = { c: 0x9a7a48, t: 'metal' }, brass = { c: C.brass, t: 'metal' };

// MILK BOTTLE GRENADE. Origin under the bottle; he holds it round the neck. `fire`: ring out, lever off, the milk starts to boil and the lid dances until it goes.
export function flask(B, o = {}) {
  const m = { c: o.sour ? 0xc3cf96 : 0xf0dfb8 }, g = { c: 0x9db5a2, gloss: .3 };
  lathe(B, [[0, .012], [.05, .0], [.088, .004], [.1, .02], [.1, .2]], { ...g, c: 0xa9b9a2 }, 14); lathe(B, [[.1005, .03], [.1005, .205], [.096, .232], [.078, .262], [.066, .278]], { ...m, gloss: 0, hull: 0 }, 14); lathe(B, [[.1, .2], [.098, .234], [.08, .266], [.062, .29], [.06, .335]], { ...g, hull: 1 }, 14);
  { const q = new T.CylinderGeometry(.1022, .1022, .165, 10, 1, true, -1.15, 2.3); q.translate(0, .115, 0); B.add(q, pl('cow', { uv: [.12, .16, .88, .84], c: o.sour ? 0xd6e0a8 : 0xffffff })); }
}
export function milk(P, o = {}) {
  const B = P.part('bottle', { mat: 'glass', hp: 3 }); flask(B, o);
  // everything that flies off when it goes
  const L = P.part('lid', { at: [0, .325, 0], parent: 'bottle', mat: 'metal', hp: 5 });
  post(L, 0, 0, -.012, .012, .074, { ...iron }, 14); post(L, 0, 0, .012, .05, .068, { c: 0x7d6440, t: 'metal' }, 14); post(L, 0, 0, .05, .062, .074, iron, 14); bolts(L, [0, 1.05, 2.1, 3.14, 4.2, 5.25].map(a => [Math.sin(a) * .069, .03, Math.cos(a) * .069]), .01);
  L.box(-.03, .042, .06, .125, -.028, .028, { ...iron, c: 0x6f7263, ink: .004 }); L.box(-.022, -.002, .12, .145, -.022, .022, { ...brass, ink: .003 }); rod(L, .02, .1, -.04, .04, .012, { c: C.steel }, 7);
  // the lever: rises over the block and hangs down along the glass
  const H = P.part('lever', { at: [-.02, .138, 0], parent: 'lid', mat: 'metal', hp: 2 }); strap(H, [[-.02, 0, 0], [.03, .018, 0], [.085, .012, 0], [.118, -.03, 0], [.135, -.1, 0], [.146, -.18, 0], [.15, -.26, 0], [.17, -.292, 0]], .042, .011, { c: 0xb9884a, t: 'metal' }, [0, 0, 1]);
  const R = P.part('ring', { at: [.02, .1, .042], parent: 'lid', mat: 'metal', hp: 1 }); { const q = new T.TorusGeometry(.042, .0065, 5, 14); q.rotateY(.5); q.translate(.02, -.04, .018); R.add(q, { c: C.brass, hull: 1, ink: 0, gloss: 1 }); R.box(-.004, .004, -.004, .004, -.08, .012, { c: C.steel, ink: 0 }); }
  P.round(0, 0, .11, 0, .46); P.spot('grip', [0, .27, 0]); P.spot('second', [.04, .43, .06]); P.spot('strapA', [0, .33, -.07]); P.spot('muzzle', [0, .33, 0]);
  let boil = 0;
  return { acts: {
    // small = lid screwed right down, ring and lever flat; out = it pops up with a twist
    stow: { time: .35, move(k, p) { const e = over(1 - k, 2.4); p.lid.position.y = .325 - .045 * (1 - e); p.lid.rotation.y = -2.2 * (1 - e); p.lever.rotation.z = -.11 * (1 - e); p.ring.rotation.x = -.7 * (1 - e); } },
    fire: { time: 1.6, move(k, p) { const a = out3(at(k, .05, .3)), l = at(k, .28, .62); p.ring.position.set(.02 + .1 * a, .1 + .2 * a - .9 * in2(at(k, .2, .6)), .042 + .34 * a); p.ring.rotation.z = a * 5; p.ring.visible = k < .55; p.lever.position.set(-.02 - .42 * l, .138 + .5 * l - .9 * l * l, 0); p.lever.rotation.z = 7 * l; p.lever.visible = l < 1; } },
    // a fresh one: lid spins on, lever clicks down, ring goes in
    reload: { time: .9, move(k, p) { if (!k) return; const e = out3(at(k, 0, .55)); p.lid.position.y = .325 + .16 * (1 - e); p.lid.rotation.y = -12 * (1 - e); p.lever.visible = p.ring.visible = true; p.lever.position.set(-.02, .138, 0); p.lever.rotation.z = .8 * (1 - over(at(k, .55, .8), 2.5)); p.ring.rotation.z = 0; p.ring.position.set(.02, .1, .042 + .2 * (1 - out3(at(k, .7, 1)))); } } },
    step(dt, t, p, st) { if (st.reload.to) st.fire.k = st.fire.to = 0; once(st, 'reload'); boil += (((st.fire.k > .4 ? 1 : 0) * (.4 + st.fire.k)) - boil) * (1 - Math.exp(-4 * dt)); if (!st.reload.k && !st.stow.k) { p.lid.position.y = .325 + Math.abs(Math.sin(t * 31)) * .02 * boil; p.lid.rotation.x = Math.sin(t * 43) * .13 * boil; } p.bottle.rotation.z = Math.sin(t * 57) * .035 * boil; } };
}
