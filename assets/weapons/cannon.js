// THE ALARM CLOCK CANNON: a hand gun as wide as his fist. The breech is an old alarm clock with two bells, its face looks back at him; in front of it a fat pudding tin with a brass horn for a mouth; under it the handle of an old flat iron.
// `fire`: the hammer between the bells strikes, the tin breaks open downwards, the empty cup hops out, it snaps shut, and the clock has gone on by five minutes. One walnut a time.
import { C, pl, rod, post, ring, ball, lathe, disc, bolts, bow, at, over, hump, once } from './bits.js';
const X = Math.PI / 2, ink = .005, red = { c: 0xc8503a, t: 'metal', e: .06 }, iron = { c: 0x84867a, t: 'metal' }, side = { shape: g => g.rotateY(X) }, zy = q => q.map(([z, y]) => [-z, y]);
const AY = .335;
export function cannon(P) {
  const B = P.part('body', { mat: 'metal', hp: 40 });
  // the handle: turned wood, swelling at its foot, a brass cap under it
  const G = [[-.115, .235], [-.135, .17], [-.165, .10], [-.195, .035], [-.175, .0], [-.105, .0], [-.075, .035], [-.06, .1], [-.04, .17], [-.03, .235]];
  B.prism(zy(G), -.036, .036, { c: 0xb87a48, t: 'wood', ink, bev: .012, ...side }); B.box(-.041, .041, -.014, .014, -.186, -.1, { c: C.brass, t: 'metal', ink: .004 });
  for (const y of [.075, .105, .135]) B.box(-.04, .04, y, y + .013, -.168 + (y - .075) * .42, -.066 + (y - .075) * .4, { c: 0x6e4327, t: 'cloth', ink: 0 });
  // the frame: two iron cheeks from under the clock to the hinge of the tin
  const cheek = [[-.125, .215], [.06, .2], [.10, .215], [.10, .262], [.02, .29], [-.05, .33], [-.125, .33]]; for (const x of [-.062, .046]) B.prism(zy(cheek), x, x + .016, { ...iron, ink, ...side }); B.box(-.047, .047, .212, .235, -.12, .05, { ...iron, ink: .003 });
  rod(B, 0, 0, 0, .001, .0001, iron, 3); { B.push(0, .235, .078, X); rod(B, 0, 0, -.075, .075, .017, { c: C.brass, t: 'metal' }, 8); B.pop(); }
  bolts(B, [[.064, .3, -.09], [-.064, .3, -.09], [.064, .235, -.03], [-.064, .235, -.03]], .011);
  // guard and trigger
  B.pipe([[0, .215, .04], [0, .15, .045], [0, .115, .015], [0, .125, -.055]], .0105, iron, 6); const Tr = P.part('trigger', { at: [0, .212, -.012], parent: 'body', mat: 'metal', hp: 5 }); Tr.box(-.011, .011, -.07, 0, -.01, .012, { c: C.brass, t: 'metal', ink: .003 });
  // the clock: a drum, its glass rim, its face towards him, two feet left on it
  rod(B, 0, AY, -.128, -.012, .102, red, 20); ring(B, 0, AY, -.128, .098, .013, { c: C.brass, t: 'metal' }, 22, 6); ring(B, 0, AY, -.014, .1, .011, { c: C.brass, t: 'metal' }, 22, 5);
  { B.push(0, AY, -.1295, Math.PI); disc(B, 0, 0, 0, .092, pl('clock', { e: .3 }), 22); B.pop(); }
  for (const s of [-1, 1]) { B.push(s * .098, AY - .02, -.07, 0, 0, s * -1.2); post(B, 0, 0, 0, .03, .012, { c: C.brass, t: 'metal' }, 6, .017); B.pop(); }
  // hands
  const M = P.part('minute', { at: [0, AY, -.134], parent: 'body', mat: 'metal', hp: 1 }); M.box(-.0055, .0055, -.012, .072, -.002, .002, { c: C.black, ink: 0 }); const HH = P.part('hour', { at: [0, AY, -.132], parent: 'body', mat: 'metal', hp: 1 }); HH.box(-.008, .008, -.01, .045, -.002, .002, { c: C.black, ink: 0 }); ball(M, 0, 0, -.002, .011, { c: C.brass, hull: 0 }, 7, 4);
  // two bells on their stalks, and the bow between them
  for (const s of [-1, 1]) { const Q = P.part(s < 0 ? 'bellR' : 'bellL', { at: [s * .064, AY + .092, -.07], rot: [0, 0, -s * .5], parent: 'body', mat: 'metal', hp: 8 }); post(Q, 0, 0, -.01, .03, .008, iron, 6); lathe(Q, [[.058, .022], [.057, .036], [.044, .058], [.02, .07], [0, .073]], { c: 0xd9a24a, t: 'metal', gloss: 1 }, 14); lathe(Q, [[0, .052], [.04, .044], [.052, .024], [.058, .022]], { c: 0x6b4a20, t: 'metal', ink: 0 }, 14); ball(Q, 0, .076, 0, .012, { c: C.brass }, 7, 5); }
  // the hammer: a nutcracker's lever with a lead ball for a head
  const K = P.part('hammer', { at: [0, AY + .075, -.03], parent: 'body', mat: 'metal', hp: 6 }); K.box(-.010, .010, 0, .082, -.008, .008, { ...iron, ink: .003 }); ball(K, 0, .092, 0, .024, { c: 0x5b5f58, t: 'metal' }, 9, 6);
  // the tin on its hinge: ribs, a paper band round it, the horn
  const T = P.part('tin', { at: [0, .235, .078], parent: 'body', mat: 'metal', hp: 30 }), ty = AY - .235, tz = z => z - .078;
  T.push(0, ty, 0, 0, X); const L = (pts, o, n = 20) => lathe(T, pts.map(([r, z]) => [r, tz(z)]), o, n);
  L([[.094, 0], [.100, .004], [.100, .012], [.094, .016], [.094, .062]], { c: 0x9fa08c, t: 'metal' }); L([[.095, .06], [.095, .158]], pl('band', { uv: [0, 0, 1, 1], e: .1 })); L([[.094, .156], [.094, .196], [.101, .201], [.101, .209], [.094, .214], [.088, .22]], { c: 0x9fa08c, t: 'metal' });
  L([[.088, .218], [.09, .24], [.104, .272], [.130, .302], [.134, .308], [.130, .314], [.118, .310], [.092, .272], [.078, .24], [.074, .10]], { c: 0xcf9a44, t: 'metal', gloss: 1 }, 22); L([[.0745, .20], [.0735, .12], [0, .119]], { c: 0x14150f, ink: 0 }, 16); T.pop();
  // rear side of the tin, seen when it is open: a dark hole with a brass edge
  ring(T, 0, ty, tz(-.001), .074, .008, { c: C.brass, t: 'metal' }, 18, 5); { T.push(0, ty, tz(-.002), Math.PI); disc(T, 0, 0, 0, .074, { c: 0x14150f }, 18); T.pop(); }
  // a knot of ribbon that is left from the tin, and a sprig: his
  { T.push(-.098, ty + .01, tz(.108), -X, 0, 0); bow(T, .055, { c: 0x5d7f49, fine: 3 }); T.pop(); }
  // the empty cup
  const S = P.part('cup', { at: [0, AY, -.0], parent: 'body', mat: 'cloth', hp: 1 }); rod(S, 0, 0, -.05, .03, .052, { c: 0xc8503a, t: 'cloth' }, 12); rod(S, 0, 0, -.062, -.05, .057, { c: C.brass, t: 'metal' }, 12);
  P.box(-.13, .13, 0, .5, -.2, .32); P.spot('grip', [0, .11, -.118]); P.spot('second', [0, .24, .1]); P.spot('muzzle', [0, AY, .33]); P.spot('strapA', [0, .3, .1]); P.spot('strapB', [0, .3, -.1]);
  let hour = .5, go = .5, r1 = 0;
  return { acts: {
    stow: { time: .3, move(k, p) { const e = over(1 - k, 1.7); p.body.scale.setScalar(.5 + .5 * e); p.tin.rotation.x = .9 * Math.min(1, k * 1.6); } }, fire: { time: .8, move() {} }, reload: { time: .7, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k; once(st, 'fire', 'reload'); if (f > 0 && f < .1 && r1 === 0) { go += .5236; r1 = 1; } if (f === 0 || f > .5) r1 = 0; hour += (go - hour) * (1 - Math.exp(-14 * dt)); p.minute.rotation.z = hour; p.hour.rotation.z = hour / 12 + 2.2;
      // hammer: falls at once, is drawn back while the tin closes
      p.hammer.rotation.x = f > 0 ? .75 - 1.35 * at(f, .62, .8) : -.6; p.hammer.rotation.z = f > 0 && f < .35 ? Math.sin(f * 190) * .55 * (1 - f / .35) : 0; for (const [n, s] of [['bellR', -1], ['bellL', 1]]) p[n].rotation.z = -s * .5 + (f > 0 && f < .5 ? Math.sin(f * 160 + s) * .13 * (1 - f / .5) : 0);
      p.trigger.rotation.x = .5 * hump(f, 0, .02, .2, .3); const o = f > 0 ? at(f, .16, .30) - over(at(f, .62, .76), 2.2) : 0; if (!st.stow.k) p.tin.rotation.x = .95 * o;
      const c = at(f, .26, .74); p.cup.visible = f > .22 && c < 1; p.cup.position.set(.35 * c, AY + .52 * c - 1.1 * c * c, -.02 - .5 * c); p.cup.rotation.x = -9 * c; } };
}
