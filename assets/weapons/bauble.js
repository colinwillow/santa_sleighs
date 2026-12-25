// BAUBLE LAUNCHER: a stovepipe on a sledge that spits glass baubles. The plywood Christmas tree is the shield he hides behind; the star is the sight.
// Held at the right hip like the gatling; the wide tree stands well in front of his belly.
// Sounds needed: crank and ratchet, hollow cork pop, glass squeak when the ball goes in, plywood rattle. Effects needed: puff of glitter at `muzzle`, glass burst where it lands.
import * as T from 'three';
import { carrygrip, foregrip, C, pl, rod, post, disc, ring, ball, gear, bolts, at, over, out3, in2, hump, once, c01 } from './bits.js';
const Y = .33, TILT = .34, iron = { c: 0x94917a, t: 'metal' }, red = { c: C.red, t: 'paint' }, brass = { c: C.brass, t: 'metal' }, ink = .006;
export const glass = { red: 0xc04030, gold: 0xd29a34, green: 0x5f8f5a, blue: 0x4f8a90 };
// a bauble with its cap and wire, hanging from the origin side: cap towards +y
export function bauble(B, r, o = {}, seg = 13) { const q = new T.SphereGeometry(r, seg, 8); B.add(q, o.color && o.color !== 'red' ? { c: glass[o.color], hull: 1, ink: 0, gloss: .4 } : pl('bauble', { hull: 1, gloss: .4 })); post(B, 0, 0, r * .93, r * 1.2, r * .26, brass, 8); const g = new T.TorusGeometry(r * .17, r * .045, 4, 9); g.translate(0, r * 1.36, 0); B.add(g, { c: C.brass, hull: 1, ink: 0 }); }
export function launcher(P, o = {}) {
  const B = P.part('body', { mat: 'wood', hp: 60 });
  // sledge: two red runners, cross boards, iron corners
  for (const x of [-.1, .1]) { B.prism([[-.42, .02], [-.38, 0], [.3, 0], [.38, .05], [.4, .1], [.36, .1], [.3, .06], [-.42, .06]].map(([z, y]) => [-z, y]), x - .02, x + .02, { c: 0xa87a48, t: 'wood', ink, shape: g => g.rotateY(Math.PI / 2) }); }
  B.box(-.125, .125, .06, .14, -.38, .26, { ...red, ink }); for (const z of [-.385, .225]) B.box(-.13, .13, .055, .146, z, z + .04, { ...iron, ink: .004 }); B.quad([-.127, .068, -.33], [-.127, .068, .2], [-.127, .134, .2], [-.127, .134, -.33], pl('band', { uv: [0, .3, 1, .7] }));
  // cradle
  for (const x of [-.135, .135]) B.prism([[-.12, .14], [.12, .14], [.05, .36], [.03, .39], [-.03, .39], [-.05, .36]].map(([z, y]) => [-z + .0, y]), x - .017, x + .017, { c: 0xb8ab86, t: 'metal', ink, shape: g => g.rotateY(Math.PI / 2) });
  { const g = new T.CylinderGeometry(.038, .038, .33, 9); g.rotateZ(Math.PI / 2); g.translate(0, Y + .02, 0); B.add(g, { ...brass, hull: 1, ink: 0 }); }
  // spade handle behind, rolling-pin handle on the belly side
  B.box(0.04, 0.12, .4, .435, -.56, -.34, { ...iron, ink }); B.box(0.035, 0.125, .14, .18, -.56, -.34, { ...iron, ink }); post(B, 0.08, -.52, .18, .4, .043, { c: C.wood, t: 'wood' }, 9); B.box(0.035, 0.125, .18, .435, -.37, -.33, { ...iron, ink }); B.box(0.068, 0.092, .26, .32, -.48, -.42, { c: C.red, ink: .003 });
  foregrip(P, 'body', [[.17, .28, .0], [.26, .36, 0], [.45, .35, -.02]], [.55, .19, -.02]); carrygrip(B, [0, .6, -.03], [[-.2, .3], [.13, .42]]);
  // the lower skirt of the tree is fixed, the rest folds back over the breech
  const G = { c: 0x5f8a52, t: 'planks', ink: .007 }, edge = 0xcaa14a;
  const notch = []; for (let i = 0; i <= 7; i++) { const a = Math.PI * i / 7; notch.push([Math.cos(a) * .13, .375 - Math.sin(a) * .125]); }
  B.prism([[-.31, .12], [.31, .12], [.15, .465], [.13, .465], ...notch, [-.13, .465], [-.15, .465]], .235, .262, G);
  B.path([[-.27, .137, .264], [.27, .137, .264]], .014, edge, .001); B.path([[-.27, .137, .233], [.27, .137, .233]], .014, edge, .001);
  const bulb = (D, x, y, c) => { for (const z of [-.012, .05]) { ball(D, x, y, z + (z > 0 ? -.01 : -.012), .025, { c, e: .85, hull: z > 0 ? 1 : 0, gloss: 1 }, 6, 4); } };
  B.push(0, 0, .235); bulb(B, -.22, .19, 0xffc04a); bulb(B, .21, .2, 0xe0523a); B.pop();
  const F = P.part('tree', { at: [0, .47, .235], parent: 'body', mat: 'wood', hp: 25 });
  F.prism([[-.235, 0], [.235, 0], [.115, .2], [.17, .2], [0, .43], [-.17, .2], [-.115, .2]], 0, .027, G);
  for (const z of [-.002, .029]) { F.path([[-.205, .018, z], [.205, .018, z]], .014, edge, .001); F.path([[-.14, .218, z], [.14, .218, z]], .014, edge, .001); }
  for (const [x, y, c] of [[-.12, .07, 0xe0523a], [.11, .09, 0xffc04a], [.05, .26, 0x7fc48a], [-.03, .33, 0xe0523a]]) bulb(F, x, y, c);
  { const s = []; for (let i = 0; i < 10; i++) { const a = i * .6283 + Math.PI / 2, r = i % 2 ? .042 : .1; s.push([Math.cos(a) * r, .49 + Math.sin(a) * r]); } F.prism(s, -.008, .036, { c: 0xe0a83a, ink: .006, gloss: 1, ang: 20 }); disc(F, 0, .49, .037, .014, { c: C.black }, 7); disc(F, 0, .49, -.009, .014, { c: C.black }, 7); }

  // the pipe: cream enamel, brass rings, a flared mouth
  P.part('tube', { at: [0, Y + .03, .25], rot: [-TILT, 0, 0], parent: 'body', mat: 'metal', hp: 40 });
  const c = P.part('pipe', { at: [0, 0, -.25], parent: 'tube', mat: 'metal', hp: 40 }), cr = { c: 0xe6cf9f, t: 'paint' };
  rod(c, 0, 0, -.3, .4, .1, cr, 14, .1, true); rod(c, 0, 0, .4, .54, .1, cr, 14, .15, true); { const g = new T.CylinderGeometry(.14, .09, .13, 14, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .47); c.add(g, { c: 0x1d1f18, ink: 0 }); } ring(c, 0, 0, .54, .148, .015, brass, 14, 4); rod(c, 0, 0, .36, .4, .112, brass, 14, .112, true); rod(c, 0, 0, -.2, -.15, .112, brass, 14, .112, true); disc(c, 0, 0, .41, .1, { c: 0x14150f }, 12);
  ball(c, 0, 0, -.3, .1, { c: 0x94917a, t: 'metal' }, 12, 5, [1, 1, .6]); rod(c, 0, 0, -.4, -.35, .03, brass, 8); for (let i = 0; i < 3; i++) c.quad([-.102, -.05 + i * .035, -.1], [-.102, -.05 + i * .035, .02 + i * .03], [-.102, -.035 + i * .035, .02 + i * .03], [-.102, -.035 + i * .035, -.1], { c: C.red, ink: 0 });

  // crank wheel outside: winds the spring
  const w = P.part('crank', { at: [-.2, Y - .1, -.16], rot: [0, -Math.PI / 2, 0], parent: 'body', mat: 'metal', hp: 10 }); gear(w, 0, 0, -.02, .085, .024, 8, brass); rod(w, 0, 0, -.08, .03, .026, iron, 7); w.box(-.014, .014, 0, .12, .012, .026, { ...iron, ink: .004 }); rod(w, 0, .11, .02, .09, .022, { c: C.red }, 8);
  const b = P.part('ball', { at: [0, 0, .33], rot: [.8, 0, .25], parent: 'tube', mat: 'glass', hp: 1 }); bauble(b, .145, o);
  // three spare baubles in an egg tray on the outside
  B.box(-.215, -.135, .1, .13, .0, .2, { c: 0xa89878, t: 'cloth', ink: .004 }); for (const [z, k] of [[.05, 'gold'], [.15, 'green']]) ball(B, -.18, .165, z, .045, { c: glass[k], gloss: .5 }, 7, 5);

  P.box(-.3, .3, 0, .95, -.56, .7); P.spot('grip', [0.08, .29, -.52]); P.spot('second', [.55, .19, -.02]); P.spot('carry', [0, .6, -.03]); P.spot('muzzle', [0, Y + .17, .66]); P.spot('strapA', [-.12, .1, .24]); P.spot('strapB', [-.12, .1, -.37]);
  let s = 0, sv = 0, last = 0;
  // carried: the tree lies down along the barrel; up it jumps when he aims
  return { low(k, p, st) { if (!st.stow.k) p.tree.rotation.x += 1.12 * (1 - over(1 - k, 1.8)); }, acts: {
      stow: { time: .5, move(k, p) { const e = over(at(1 - k, .15, .9), 1.5), g = over(at(1 - k, 0, .55), 1.2); p.tree.rotation.x = -1.52 * (1 - e); p.pipe.scale.z = .72 + .28 * g; } },
      fire: { time: .5, move() {} }, reload: { time: 1.5, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k, r = st.reload.k; if (st.reload.to && r > .3 && f) st.fire.k = st.fire.to = 0; if (f > 0 && last === 0 && st.fire.to) sv += 9; last = f; once(st, 'reload');
      // the pipe jumps back, the plywood rattles after it
      const kick = f > 0 && st.fire.to ? hump(f, 0, .07, .12, 1) : 0; if (!st.stow.k) { p.pipe.position.z = -.25 - .13 * kick; p.body.position.z = -.03 * kick; p.body.rotation.x = -.09 * kick; sv += (-s * 520 - sv * 7) * Math.min(dt, .03); s += sv * Math.min(dt, .03); p.tree.rotation.x = Math.max(-.3, Math.min(.3, s)); }
      const S = p.ball, z0 = .33 - .2 * st.stow.k; S.visible = f === 0 || f < .3 || (r > .3); S.scale.setScalar(st.stow.k > .3 ? .7 : 1);
      if (r > .3) { const q = at(r, .3, .62); S.position.set(-.3 * (1 - q) * (1 - q), -.1 * (1 - q), .33 + .28 * (1 - over(q, 2))); } else if (r > 0) S.visible = f === 0 && r < .02; else S.position.set(0, 0, z0 + (f > 0 && f < .3 ? f * 9 : 0) + (st.stow.k ? 0 : p.pipe.position.z + .25));
      p.crank.rotation.z = -12.566 * out3(at(r, .6, 1)); } };
}
