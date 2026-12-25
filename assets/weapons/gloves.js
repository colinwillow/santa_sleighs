// THE BOXING GLOVES: a pair from the attic, each nearly as big as his belly, with a home-made punching engine at the wrist: a steam piston off an old press between two rails, a bed spring round it, an egg-timer valve on top and a pressure gauge that looks back at him.
// The pieces that move: front (the leather, on its rails), spring, rod, ratchet, valve, needle, lace. got.cock(0..1) = he winds up: the front is drawn back, the spring is squeezed, the ratchet turns, the needle climbs. got.punch() = it shoots out (OUT metres) and ratchets back by itself. got.reset() = at rest. got.vent = 0..1 while steam comes out of the spot 'valve'.
// H = the middle of his fist over the ground when it lies there. +z ahead over his knuckles, y up over his thumb. opt.left = the left one. The right one has the left one lying beside it for the shelf and the street ('mate'); got.worn(true) = he has them on.
import * as T from 'three';
import { C, pl, rod, post, ring, ball, lathe, disc, strap, gear, bolts, c01, out3 } from './bits.js';
const red = { c: 0x9e3022, t: 'cloth', gloss: .55, e: .07 }, dark = { c: 0x6a2018, t: 'cloth', hull: 0, ink: 0, e: .05 }, brass = { c: 0xcf9d46, t: 'metal', gloss: .9 }, iron = { c: 0x7f8276, t: 'metal' }, fur = { c: 0xc9bd97, t: 'cloth', e: .06 }, cord = { c: 0xe6d9b0, t: 'cloth', hull: 0, ink: 0, e: .08 };
export const OUT = .34; const H = .225;
// the leather: a fat rounded shape, flat in front, fuller above
const RX = .225, RY = .215, RZ = .235, MZ = .235;
const skin = (x, y, z) => { const l = Math.hypot(x, y, z) || 1, p = [x / l, y / l, z / l].map(v => Math.sign(v) * Math.abs(v) ** .84); let [a, b, c] = p; if (c > 0) c *= .94; b += .05 * Math.max(0, c); if (c < -.2) { const k = 1 - .16 * (-c - .2); a *= k; b *= k; } return [a * RX, b * RY, c * RZ]; };
// a point on it, u round (0 = towards his body side +x, up = .25 turn), w from behind (0) to the front (1), out = metres above it
const on = (u, w, o = 0) => { const a = u * 6.2832, c = -Math.cos(w * Math.PI), r = Math.sin(w * Math.PI), p = skin(Math.cos(a) * r, Math.sin(a) * r, c), l = Math.hypot(...p); return p.map(v => v * (1 + o / l)); };
function one(P, s, at, tag) {
  const n = x => tag + x, F = q => q.map(([x, y, z]) => [x * s, y, z]), cx = -.05 * s, par = tag ? { parent: 'mate' } : {}, B = P.part(n('body'), { at, mat: 'metal', hp: 60, ...par });
  // the leather sleeve and its laces, the fur at its end
  B.push(cx * .5, 0, 0, 0, Math.PI / 2); lathe(B, [[.15, -.33], [.18, -.33], [.189, -.24], [.182, -.15], [.186, -.09], [.13, -.09], [.13, -.33]], red, 16); B.pop();
  // dark in there: nobody looks through between his arm and the leather
  B.push(cx * .5, 0, 0, 0, Math.PI / 2); lathe(B, [[.004, -.27], [.155, -.285], [.155, -.262], [.004, -.25]], { c: 0x3a1610, t: 'cloth', hull: 0, ink: 0, e: .05 }, 16); B.pop();
  for (let i = 0; i < 4; i++) { const z = -.29 + i * .05; B.pipe([[cx * .5 - .045, .180, z], [cx * .5, .198, z + .012], [cx * .5 + .045, .180, z + .03]], .0085, cord, 5); B.pipe([[cx * .5 + .045, .181, z], [cx * .5, .200, z + .014], [cx * .5 - .045, .181, z + .03]], .0085, cord, 5); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832, k = 1 + .12 * Math.sin(i * 2.7); ball(B, cx * .5 + Math.cos(a) * .174, Math.sin(a) * .174, -.345 + .012 * Math.sin(i * 1.9), .062 * k, { ...fur, c: i % 4 === 1 ? 0x9c8f6c : i % 5 === 2 ? 0xb3a67f : fur.c }, 8, 6, [1, 1, 1.15]); }
  // the engine's bed: a brass collar with bolts, a drum round his fist, the two rails
  B.push(cx, 0, 0, 0, Math.PI / 2); lathe(B, [[.12, -.085], [.182, -.085], [.19, -.075], [.19, -.045], [.182, -.035], [.135, -.035], [.135, .13], [.12, .14], [.05, .14]], brass, 18); B.pop();
  bolts(B, Array.from({ length: 8 }, (_, i) => [cx + Math.cos(i * .7854 + .39) * .166, Math.sin(i * .7854 + .39) * .166, -.034]), .013, { c: 0x8a6428 });
  for (const k of [-1, 1]) rod(B, cx + k * .105, -.075, -.03, .30, .0145, iron, 7);
  // the cylinder on top, with a pipe from the valve, and the handle of a tin opener for a ratchet
  rod(B, cx, .19, -.25, -.02, .043, brass, 12); ring(B, cx, .19, -.21, .043, .009, iron, 12, 5); ring(B, cx, .19, -.06, .043, .009, iron, 12, 5); rod(B, cx, .19, -.265, -.25, .03, iron, 8); B.box(cx - .05, cx + .05, .135, .16, -.19, -.08, { ...iron, ink: .004 });
  B.pipe([[cx - .05 * s, .235, -.12], [cx - .11 * s, .23, -.12], [cx - .14 * s, .16, -.10], [cx - .15 * s, .11, -.06]], .013, { c: 0xb06a3a, t: 'metal', ink: 0 }, 6);
  const V1 = P.part(n('valve'), { at: [cx, .235, -.1], parent: n('body'), mat: 'metal', hp: 5 }); post(V1, 0, 0, -.05, .035, .02, brass, 9); post(V1, 0, 0, .035, .05, .034, { c: 0xc8503a, t: 'metal' }, 10); post(V1, 0, 0, .05, .062, .012, brass, 7);
  const G1 = P.part(n('gauge'), { at: [cx, .20, -.268], rot: [-.25, Math.PI, 0], parent: n('body'), mat: 'metal', hp: 5 }); rod(G1, 0, 0, -.02, .012, .062, brass, 16); disc(G1, 0, 0, .0135, .052, { c: 0xe8dcb8, e: .12 }, 16); for (let i = 0; i < 7; i++) { const a = 2.2 - i * .733 + Math.PI / 2; G1.box(Math.cos(a) * .041 - .004, Math.cos(a) * .041 + .004, Math.sin(a) * .041 - .004, Math.sin(a) * .041 + .004, .014, .0155, { c: i > 4 ? 0xc8503a : 0x2a2c25, ink: 0 }); }
  const N1 = P.part(n('needle'), { at: [0, 0, .017], parent: n('gauge'), mat: 'metal', hp: 1 }); N1.prism([[-.006, -.012], [.006, -.012], [0, .043]], 0, .004, { c: 0x2a2c25, ink: 0 });
  const R1 = P.part(n('ratchet'), { at: [cx - .158 * s, -.02, -.06], rot: [0, -Math.PI / 2 * s, 0], parent: n('body'), mat: 'metal', hp: 6 }); gear(R1, 0, 0, .025, .062, .016, 9, brass); ball(R1, 0, 0, .045, .02, { c: 0xc8503a }, 8, 5); R1.box(-.009, .009, 0, .085, .041, .053, { ...iron, ink: .003 }); ball(R1, 0, .09, .05, .016, { c: 0xe0d0aa, t: 'wood' }, 7, 5);
  // the piston rod and the bed spring: as long as the way is
  const Q = P.part(n('rod'), { at: [cx, .19, -.03], parent: n('body'), mat: 'metal', hp: 8 }); rod(Q, 0, 0, 0, 1, .02, { c: 0xd8d5c4, t: 'metal', gloss: 1 }, 8);
  const S1 = P.part(n('spring'), { at: [cx, 0, .0], parent: n('body'), mat: 'metal', hp: 8 }), co = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 5 * 6.2832; co.push([Math.cos(a) * .165, Math.sin(a) * .165, i / 60]); } S1.pipe(co, .0125, { c: 0xb9bbac, t: 'metal', gloss: 1, hull: 0, ink: 0 }, 5);
  // the leather
  const L = P.part(n('front'), { at: [cx, 0, 0], parent: n('body'), mat: 'wood', hp: 60 }); { const g = new T.SphereGeometry(1, 26, 18), p = g.attributes.position; g.rotateX(Math.PI / 2); for (let i = 0; i < p.count; i++) p.setXYZ(i, ...skin(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); g.translate(0, 0, MZ); L.add(g, { ...red, hull: 1, ink: 0, ang: 60, keepUV: [1.4, .7] }); }
  const O = ([x, y, z]) => [x * s, y, z + MZ], pt = (u, w, o) => O(on(u, w, o));
  // its thumb, on the side of his body, and the seam round it
  L.push(.19 * s, .085, MZ - .05, .24 * s, -.22, -.35 * s); ball(L, 0, 0, 0, .108, red, 14, 10, [.86, .9, 1.6]); L.pop(); L.pipe([pt(.02, .3, .004), pt(.06, .42, .07), pt(.08, .55, .068), pt(.07, .66, .03)], .007, dark, 4);
  // seams: across the knuckles and along both sides; piping where the leather begins
  L.pipe(Array.from({ length: 17 }, (_, i) => pt(i / 32 + .0, .70, .003)), .0075, dark, 4); for (const u of [.25, .52, .98]) L.pipe(Array.from({ length: 9 }, (_, i) => pt(u, .24 + i / 8 * (u === .25 ? .46 : .5), .003)), .0065, dark, 4); L.pipe(Array.from({ length: 25 }, (_, i) => pt(i / 24, .2, .004)), .013, { c: 0xc98f3c, t: 'cloth', hull: 0, ink: 0 }, 5);
  // cracks, each with a shorter one off it
  for (const [u, w, d, l] of [[.18, .5, .06, .1], [.36, .42, -.05, .13], [.42, .66, .05, .1], [.12, .74, .07, .09], [.62, .6, .04, .12], [.31, .82, -.05, .08], [.8, .55, .05, .1]]) { const q = i => pt(u + d * i + .008 * Math.sin(i * 9), w + l * i, .0015); L.pipe([q(0), q(.3), q(.55), q(1)], .0042, { c: 0x4a1a14, hull: 0, ink: 0 }, 3); L.pipe([q(.55), pt(u + d * .55 - d * .4, w + l * .8, .0015)], .0034, { c: 0x4a1a14, hull: 0, ink: 0 }, 3); }
  // patches: one of flannel on the back of the hand, a small one on the knuckles; big stitches
  for (const [u, w, a, b, c] of [[.335, .53, .062, .085, 0x5f7a4c], [.17, .8, .055, .05, 0xc9a25a]]) { const n1 = 5, g = [], ids = []; for (let j = 0; j <= n1; j++) for (let i = 0; i <= n1; i++) g.push(...pt(u + a * (i / n1 - .5) * 2, w + b * (j / n1 - .5) * 2, .0075)); for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const k = j * (n1 + 1) + i; s > 0 ? ids.push(k, k + n1 + 1, k + 1, k + 1, k + n1 + 1, k + n1 + 2) : ids.push(k, k + 1, k + n1 + 1, k + 1, k + n1 + 2, k + n1 + 1); }
    let q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(g), 3)); q.setIndex(ids); q = q.toNonIndexed(); q.computeVertexNormals(); q.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); L.add(q, { c, t: 'cloth', hull: 0, ink: 0, ang: 60, e: .06 }); L.pipe([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => pt(u + a * i, w + b * j, .006)), .004, { c: 0x2a2c25, hull: 0, ink: 0 }, 3);
    for (let i = 0; i < 12; i++) { const e = i >> 2, k = (i % 4 + .5) / 2 - 1, [x, y] = [[k, -1], [1, k], [k, 1], [-1, k]][e], o = .22, h = e % 2; L.pipe([pt(u + a * (h ? x * (1 - o) : x), w + b * (h ? y : y * (1 - o)), .010), pt(u + a * (h ? x * (1 + o) : x), w + b * (h ? y : y * (1 + o)), .006)], .0045, cord, 3); } }
  // a lace that came loose
  const Z = P.part(n('lace'), { at: [cx * .5 - .045 * s, .182, -.29], parent: n('body'), mat: 'wood', hp: 2 }); Z.pipe([[0, 0, 0], [-.04 * s, .02, -.02], [-.10 * s, -.03, -.03], [-.12 * s, -.12, -.035]], .008, cord, 4); ball(Z, -.12 * s, -.125, -.035, .013, brass, 6, 4);
}
export function gloves(P, opt = {}) {
  const s = opt.left ? -1 : 1; one(P, s, [0, H, 0], ''); const mate = !opt.left; if (mate) { P.part('mate', { at: [.62, H, .06], rot: [0, -.35, 0], mat: 'wood', hp: 60 }); one(P, -1, [0, 0, 0], 'm_'); }
  P.box(-.3, mate ? .9 : .3, 0, H + .3, -.42, .5); for (const [k, x, y, z] of [['grip', 0, 0, 0], ['second', 0, 0, -.2], ['muzzle', -.05 * s, .02, MZ + RZ], ['valve', -.05 * s, .3, -.1], ['ball', .28 * s, -.03, MZ + .05], ['strapA', 0, .1, .1], ['strapB', 0, .1, -.1]]) P.spot(k, [x, y + H, z]);
  let want = 0, ck = 0, out = 0, v = 0, hold = 9, turn = 0, gone = 0, wob = 0, wv = 0;
  const got = { flat: true, vent: 0, get out() { return out; }, get cocked() { return ck; }, click: 0, worn(on, p) { if (p.mate) p.mate.visible = !on; }, cock(x) { want = c01(x); if (x > 0 && hold < 9) hold = 9; }, punch() { hold = 0; want = 0; got.vent = 1; wv += 9; }, reset() { want = 0; if (hold < .1) hold = .1; } };
  return Object.assign(got, { acts: {
    stow: { time: .3, move(k, p) { p.body.scale.setScalar(1 - .5 * k * k); } }, fire: { time: .6, move() {} }, reload: { time: .7, move(k) { got.cock(k > 0 && k < 1 ? Math.min(1, k * 1.4) : 0); } } },
    step(dt, t, p, st) { const f = st.fire; if (f.k > 0 && !gone) { gone = 1; got.punch(); } if (f.k === 0) gone = 0; if (f.k === 1 && f.to === 1) f.k = f.to = 0; if (st.reload.k === 1 && st.reload.to === 1) st.reload.k = st.reload.to = 0;
      const was = turn; hold += dt;
      // out in three hundredths, still for a moment, back click by click
      if (hold < .13) { ck = 0; out += (1 - out) * (1 - Math.exp(-75 * dt)); } else if (out > 0) { const n = 5, b = c01((hold - .13) / .42), i = Math.floor(b * n), e = b * n - i; out = Math.max(0, Math.min(out, 1 - (i + out3(Math.min(1, e * 2.2))) / n)); if (b >= 1) out = 0; }
      ck += (want - ck) * (1 - Math.exp(-(want > ck ? 14 : 20) * dt)); if (ck < .002) ck = 0; turn = ck * 2.6 - out * 4; got.click = Math.floor(turn / .52) !== Math.floor(was / .52) ? 1 : 0; got.vent = Math.max(0, got.vent - dt / .34);
      wv += (-wob * 260 - wv * 9) * dt; wob += wv * dt; const z = OUT * out - .055 * ck, shake = ck > .9 ? Math.sin(t * 70) * .0035 : 0;
      for (const g of ['', 'm_']) { if (!p[g + 'body']) continue; const h = g ? 0 : z, c = g ? 0 : ck, o = g ? 0 : out; p[g + 'front'].position.z = h + (g ? 0 : shake); p[g + 'front'].scale.set(1 + .05 * c - .05 * o, 1 + .05 * c - .05 * o, 1 - .06 * c + .05 * o); p[g + 'rod'].scale.z = Math.max(.02, .17 + h); p[g + 'spring'].scale.z = Math.max(.03, .11 + h * .95); p[g + 'ratchet'].rotation.z = g ? 0 : turn; p[g + 'valve'].position.y = .235 + (g ? 0 : .03 * got.vent + .008 * c * (.5 + .5 * Math.sin(t * 50))); p[g + 'needle'].rotation.z = 2.1 - 4.1 * (g ? 0 : Math.max(c, o)) + shake * 30; p[g + 'lace'].rotation.x = g ? 0 : Math.max(-.7, Math.min(.7, wob * .5)); } } });
}
