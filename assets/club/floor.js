// THE FLOOR of the North Pole (docs/CLUB.md, "A real dive"): the wide low stage, the catwalk with its steps, taped armchairs along it, four lamps on a beam, the announcer's booth, two restroom doors, and the signs. What shines, chases and smokes on it: glow.js
import * as T from 'three';
import { turned, pt } from '../diner/geo.js';
import { HX, HZ, FY, CEIL, PL, SX, SH, BACK, CAT, STEPS, RAIL, CANS, CANZ, POLES, CHAIRS5, BOOTH, BAR, BW, DOOR, sheet, rnd } from './plan.js';
const y = FY, W = 0xffffff, ST = { c: 0x8f8a74, t: 'metal' }, BR = { c: 0xb08a3a, t: 'metal' }, RIM = { c: 0x5a1f1b, t: 'wood', ink: .010 }, TAPE = { c: 0xa3a297, t: 'cloth', ink: .006 }, LEA = { c: 0x7d221e, t: 'cloth' };
// a picture on a board that hangs in B's own axes: middle at the bottom edge, looks to +z
const sign = (B, pl, w, h, o = {}) => { B.box(-w / 2 - .012, w / 2 + .012, -.012, h + .012, -.016, 0, { c: o.back || 0x3a2a1c, t: 'wood', ink: .009 }); B.quad([-w / 2, 0, .003], [w / 2, 0, .003], [w / 2, h, .003], [-w / 2, h, .003], { pl: PL[pl], c: W, ink: 0, ...(o.e ? { e: o.e } : 0) }); };
export function catwalk(P) {
  const B = P.part('stage', { mat: 'wood', hp: 200 }), t = y + SH, X = [1, 0, 0], Z_ = [0, 0, -1], Y = [0, 1, 0], dark = { c: 0x8a6d70 }, tile = { pl: 'floor', w: 1.9, h: 1.9 };
  sheet(B, [BACK.x0, t, BACK.z1], X, Z_, BACK.x1 - BACK.x0, BACK.z1 - BACK.z0, tile, [], .48, dark); sheet(B, [CAT.x0, t, CAT.z1], X, Z_, CAT.x1 - CAT.x0, CAT.z1 - BACK.z1, tile, [], .34, dark);
  // its red sides, a rim to stub one's toe on
  const side = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), D = [(bx - ax) / l, 0, (bz - az) / l]; sheet(B, [ax, y, az], D, Y, l, SH - .05, { pl: 'front', w: 2.2, h: .62 }, [], .55, { c: 0xc9a6a0 }); B.push(ax, 0, az, Math.atan2(-D[2], D[0])); B.box(-.02, l + .02, t - .06, t + .012, -.07, .025, RIM); B.box(0, l, y, y + .05, 0, .012, { c: 0x1c1712, ink: 0 }); B.pop(); };
  side(BACK.x0, BACK.z0, BACK.x0, BACK.z1); side(BACK.x0, BACK.z1, CAT.x0, BACK.z1); side(CAT.x0, BACK.z1, CAT.x0, CAT.z1); side(CAT.x0, CAT.z1, CAT.x1, CAT.z1); side(CAT.x1, CAT.z1, CAT.x1, BACK.z1); side(CAT.x1, BACK.z1, BACK.x1, BACK.z1); side(BACK.x1, BACK.z1, BACK.x1, BACK.z0);
  P.box(BACK.x0, BACK.x1, y, t, BACK.z0, BACK.z1); P.box(CAT.x0, CAT.x1, y, t, BACK.z1, CAT.z1);
  // down to the door: two steps, the first one mended with a crate
  for (let i = 1; i <= STEPS; i++) { const h = SH * (1 - i / (STEPS + 1)), z = CAT.z1 + (i - 1) * .30, w = .44; B.box(SX - w, SX + w, y, y + h, z + .012, z + .30, { c: i === 2 ? 0x8a6a3e : 0x5f2a22, t: 'planks', ink: .012 }); B.box(SX - w - .02, SX + w + .02, y + h - .03, y + h, z + .27, z + .33, { c: 0x98978a, t: 'metal', ink: .008 }); P.box(SX - w, SX + w, y, y + h, z, z + .30); }
  // a brass rail for the ladies, worn, with a bandage of tape
  { const x = RAIL.x, [a, b] = RAIL.z, [h, l] = RAIL.y, g = { c: 0xe0ae52, t: 'paint', e: .30, ink: .007 }, on = z => h + (l - h) * (z - a) / (b - a); B.pipe([[x, h - .10, a - .05], [x, h, a], [x, l, b], [x, l - .10, b + .05]], .021, g, 7); B.pipe([[x, y + SH, a + .05], [x, on(a + .05), a + .05]], .017, g, 6); B.pipe([[x, y, b - .07], [x, on(b - .07), b - .07]], .017, g, 6); for (const [z, y0] of [[a + .05, y + SH], [b - .07, y]]) B.box(x - .045, x + .045, y0, y0 + .02, z - .045, z + .045, { ...g, c: 0x8a6a30 }); B.pipe([[x, on(2.02), 2.02], [x, on(2.10), 2.10]], .027, { ...TAPE, ink: 0 }, 7); P.round(x, b - .07, .035, y, l); }
  // what lies about: a cross of tape, tinsel, one slipper
  for (const r of [.78, -.78]) { B.push(SX, t + .003, -1.95, r); B.box(-.13, .13, 0, .003, -.02, .02, { ...TAPE, ink: 0 }); B.pop(); }
}
// ---- the armchairs: sat through, taped, stuffing coming out. He looks along +z
// Q: { base, back, l, r } = the four parts it falls into (gloria_lap.js), all the same one where it stays whole; each has its own hinge
const HINGE5 = { base: [0, 0, 0], back: [0, .36, -.30], l: [.42, .08, 0], r: [-.42, .08, 0] };
const chair = (Q, i) => {
  const o = { ...LEA, ink: .011 }, R = rnd(i + 3), split = Q.base !== Q.back, use5 = n => { const h = HINGE5[n]; if (split) Q[n].push(-h[0], -h[1], -h[2]); return Q[n]; }, done5 = n => { if (split) Q[n].pop(); }; let B = use5('base'); B.rbox(-.50, .50, .07, .33, -.42, .42, .04, { ...o, c: 0x641a18 }); for (const a of [-.42, .42]) for (const b of [-.34, .34]) B.box(a - .035, a + .035, 0, .08, b - .035, b + .035, { c: 0x2a1a12, t: 'wood', ink: 0 });
  B.rbox(-.31, .31, .30, .455, -.24, .45, .055, { ...o, c: 0x8a2923 }); done5('base'); B = use5('back'); B.push(0, .36, -.30, 0, -.17); B.rbox(-.42, .42, -.06, .68, -.14, .08, .07, o); B.quad([-.33, .10, .083], [.33, .10, .083], [.33, .60, .083], [-.33, .60, .083], { pl: PL.pad, c: W, ink: .006 }); B.pop(); done5('back');
  for (const s of [-1, 1]) { B = use5(s > 0 ? 'l' : 'r'); B.push(s * .42, 0, 0); B.rbox(-.095, .095, .10, .56, -.40, .42, .05, o); B.push(0, .56, 0, 0, Math.PI / 2); turned(B, [[0, -.43], [.10, -.42], [.118, -.36], [.118, .38], [.10, .425], [0, .43]], { ...o, c: 0x8a2923 }, 11); B.pop(); B.pop(); done5(s > 0 ? 'l' : 'r'); }
  // tape, and what comes out where there is none
  const tape = (n, x, h, z, ry, rx, rz, l) => { B = use5(n); B.push(x, h, z, ry, rx, rz); B.box(-l / 2, l / 2, -.028, .028, 0, .004, TAPE); B.pop(); done5(n); }; for (const r of [.7, -.75]) { tape(i % 2 ? 'r' : 'l', i % 2 ? -.42 : .42, .52, .434, 0, 0, r, .24); tape('base', .12, .457, .16, 0, -Math.PI / 2, r, .30); } tape('back', i % 2 ? .24 : -.22, .93, -.27, 0, -.17, .5, .26);
  const q = i % 2 ? .42 : -.42, n5 = i % 2 ? 'l' : 'r'; B = use5(n5); B.lump(q, .655, .22, .075, .035, .11, 5 + i, 7); for (let k = 0; k < 4; k++) B.seg([q + (R() - .5) * .1, .67, .2 + R() * .1], [q + (R() - .5) * .22, .70, .28 + R() * .1], .012, 0xcfc4a0, 0); done5(n5); };
export function armchairs(P) { CHAIRS5.forEach(([x, z, r], i) => { const B = P.part('arm' + i, { at: [x, y, z], rot: [0, r, 0], mat: 'cloth', hp: 60 }), Q = i === 2 ? Object.fromEntries(Object.entries(HINGE5).map(([n, at]) => [n, P.part(`arm${i}_${n}`, { parent: 'arm' + i, at, mat: 'cloth', hp: 60 })])) : { base: B, back: B, l: B, r: B }; chair(Q, i); P.round(x, z, .44, y, y + .66, 'arm' + i); }); }
// ---- the beam with four lamps, one hangs by its cable
export const CANH = CEIL - .34, AIM5 = [[SX + .10, y + SH, .35], [-2.2, y + SH + .9, -4.1], [.35, y + SH + .9, -4.1], [SX - .15, y + SH, -1.2]];
export function cans(P) { const B = P.part('hung'), D = { c: 0x2f3430, t: 'metal', ink: .009 }; B.box(-3.0, 1.2, CEIL - .13, CEIL - .06, CANZ - .035, CANZ + .035, { ...D, c: 0x4a4a42 }); for (const x of [-2.8, 1.0]) B.box(x - .02, x + .02, CEIL - .13, CEIL, CANZ - .05, CANZ + .05, D);
  CANS.forEach(([x, k], i) => { const a = AIM5[i], d = [a[0] - x, a[1] - CANH, a[2] - CANZ], f = Math.hypot(d[0], d[2]); B.seg([x, CEIL - .12, CANZ], [x, CANH + .06, CANZ], .022, 0x5f6153, .008); B.push(x, CANH, CANZ, Math.atan2(d[0], d[2]), -Math.atan2(d[1], f)); B.push(0, 0, 0, 0, Math.PI / 2); turned(B, [[0, -.17], [.07, -.16], [.095, -.10], [.095, .12], [.115, .13], [.115, .19]], { ...D, ang: 50 }, 11); turned(B, [[.108, .185], [0, .14]], { c: k ? 0x3a3440 : 0xff5a48, e: k ? 0 : 1, hull: 0, ink: 0 }, 11); B.pop(); B.pop(); });
}
// ---- the booth: like a confessional, with a window over the counter. He is so small that only his hair is to be seen (his model is Colin's to make)
export function booth(P) {
  const B = P.part('booth', { mat: 'wood', hp: 120 }), { x0, x1, z0, z1 } = BOOTH, h = 1.10, top = 2.02, D = { c: 0x5a1f1b, t: 'planks', ink: .012 }, w = x1 - x0, d = z1 - z0, X = [1, 0, 0], Y = [0, 1, 0], Z_ = [0, 0, -1];
  sheet(B, [x0, y, z1], X, Y, w, h, { pl: 'front', w: 2.2, h: 1.1 }, [], .5, { c: 0xd8b0a8 }); sheet(B, [x1, y, z1], Z_, Y, d, h, { pl: 'front', w: 2.2, h: 1.1 }, [], .5, { c: 0xd8b0a8 });
  B.box(x0, x1 + .07, y + h, y + h + .05, z1 - .16, z1 + .08, { c: 0x8f8a74, t: 'metal', ink: .010 }); B.box(x1 - .16, x1 + .07, y + h, y + h + .05, z0, z1 - .16, { c: 0x8f8a74, t: 'metal', ink: .010 });
  for (const [x, z] of [[x0 + .05, z1 - .02], [x1 - .02, z1 - .02], [x1 - .02, z0 + .05]]) B.box(x - .045, x + .045, y + h + .05, y + top, z - .045, z + .045, { c: 0x6d2620, t: 'wood', ink: .010 });
  B.box(x0, x1 + .06, y + top, y + top + .10, z0, z1 + .06, { ...D, c: 0x6d2620 }); for (let i = 0; i < 9; i++) { const a = x0 + w * i / 9, b = x0 + w * (i + 1) / 9, m = (a + b) / 2; B.poly([[a, y + top, z1 + .05], [m, y + top - .13, z1 + .05], [b, y + top, z1 + .05]], { c: i % 2 ? 0xc79a34 : 0x8c2720, t: 'cloth', free: 1, ink: .005 }); }
  // behind him a red lamp and a wall of old notes
  B.quad([x0 + .02, y + h, z0 + .02], [x1 - .05, y + h, z0 + .02], [x1 - .05, y + top, z0 + .02], [x0 + .02, y + top, z0 + .02], { c: 0x4a1714, e: .35, ink: 0 }); B.quad([x0 + .02, y + h, z1], [x0 + .02, y + h, z0], [x0 + .02, y + top, z0], [x0 + .02, y + top, z1], { c: 0x3a1210, e: .3, ink: 0 }); const R = rnd(4); for (let i = 0; i < 7; i++) { B.push(x0 + .18 + i * .16, y + 1.35 + R() * .42, z0 + .03, 0, 0, (R() - .5) * .5); B.box(-.05, .05, -.06, .06, 0, .004, { c: [0xd8cfb4, 0xc79a34, 0xb9b299][i % 3], ink: .004 }); B.pop(); }
  { B.push((x0 + x1) / 2, y + top - .16, (z0 + z1) / 2); const g = new T.SphereGeometry(.065, 9, 7); B.add(g, { c: 0xffc46a, e: 1, ink: 0, hull: 1, free: 1 }); B.pop(); }
  // the microphone: bigger than he is
  B.push(x1 - .30, y + h + .05, z1 - .06, .5); turned(B, [[.12, 0], [.12, .02], [.03, .05], [.022, .15]], { ...ST, ink: .007 }, 12); B.push(0, .27, 0, 0, -.35); B.rbox(-.095, .095, -.15, .15, -.075, .075, .06, { c: 0x8b8c79, t: 'metal', gloss: .7, ink: .010 }); for (let i = 0; i < 5; i++) B.box(-.10, .10, -.095 + i * .045, -.08 + i * .045, -.08, .08, { c: 0x33372f, ink: 0 }); B.box(-.102, .102, -.008, .012, -.082, .082, { ...BR, ink: .004 }); B.pop(); B.pop();
  // his hair
  const H = P.part('toupee', { at: [(x0 + x1) / 2 - .08, y + h + .02, z1 - .36], mat: 'cloth', hp: 4 }), HA = { c: 0xc98f3a, t: 'cloth', ink: 0, hull: 1 }, blob = (a, b, c, x, h, z, col) => { const g = new T.SphereGeometry(1, 9, 6); g.scale(a, b, c); g.translate(x, h, z); H.add(g, { ...HA, c: col || HA.c }); }; blob(.19, .13, .17, 0, .06, 0); blob(.215, .12, .15, .02, .17, .06); blob(.13, .085, .11, -.13, .23, .10, 0xd8a24a); for (let i = 0; i < 5; i++) H.pipe([[-.2 + i * .06, .14 + i * .012, .16], [-.05 + i * .055, .27, .14], [.10 + i * .025, .22 - i * .02, .15]], .006, { c: 0x7a4f1c, ink: 0, hull: 0 }, 4);
  P.box(x0, x1 + .05, y, y + 1.15, z0, z1 + .05); P.box(x0, x1 + .05, y + 1.9, y + top + .1, z0, z1 + .05);
  // and on its roof what this house has to offer
  B.push((x0 + x1) / 2 + .10, y + top + .115, z1 + .02, .10, 0, -.025); sign(B, 'night', 1.22, .78, { e: .82 }); B.pop();
}
// ---- two doors. The floor before the one is worn
export function restrooms(P) {
  const B = P.part('left'); [[3.98, 'naughty', 0x6d2620], [4.63, 'nice', 0x39544c]].forEach(([z, k, c], i) => { B.push(-HX, y, z, Math.PI / 2); B.box(-.27, .27, 0, 1.92, 0, .035, { c, t: 'planks', ink: .011 }); for (const s of [-1, 1]) B.box(s * .30 - .03, s * .30 + .03, 0, 1.98, 0, .06, { c: 0x4d3a28, t: 'wood', ink: .009 }); B.box(-.33, .33, 1.92, 2.0, 0, .06, { c: 0x4d3a28, t: 'wood', ink: .009 }); { const g = new T.SphereGeometry(.028, 8, 6); g.translate(.20, .95, .065); B.add(g, { ...BR, ink: 0, hull: 1 }); } B.push(0, 1.38, .04, 0, 0, i ? .03 : -.05); sign(B, k, i ? .36 : .44, i ? .24 : .22); B.pop(); B.pop(); });
  const F = P.part('floor'), R = rnd(8); for (let i = 0; i < 9; i++) { const x = -HX + .35 + R() * .7, z = 4.63 + (R() - .5) * .34, r = .10 + R() * .16; F.poly(Array.from({ length: 9 }, (_, j) => { const a = -j / 9 * 6.283, k = r * (.7 + R() * .5); return [x + Math.cos(a) * k * 1.5, y + .004 + i * .0004, z + Math.sin(a) * k]; }).reverse(), { c: i % 2 ? 0x8a7a6a : 0x7a6a5c, ink: 0 }); }
}
// ---- house rules
export function rules(P) {
  // on the candy cane: do not touch. Taped
  { const B = P.part('stage'), [x, z] = POLES[1]; B.push(x, y + SH + .95, z + .15, .06, 0, .05); sign(B, 'touch', .66, .44, { back: 0x6b5a3a, e: .62 }); B.pop(); }
  { const B = P.part('bar'), q = pt(BAR, 1.02, .235, y + .38); B.push(...q, -Math.PI / 2, 0, -.04); sign(B, 'two', .54, .36, { back: 0x6b5a3a, e: .55 }); B.pop(); }
  { const B = P.part('hung'); B.push(3.05, y + 2.10, -3.62, .04, .06); sign(B, 'tap', .84, .56, { e: .75 }); for (const s of [-1, 1]) B.seg([s * .34, .57, -.01], [s * .34, CEIL - y - 2.10, -.03], .010, 0x8f8a74, 0); B.pop(); }
  { const B = P.part('right'); B.push(HX, y + 1.72, -.52, -Math.PI / 2, 0, .06); turned(B.push(0, .25, 0, 0, Math.PI / 2), [[0, .035], [.25, .035], [.262, .02], [.262, 0]].reverse(), { c: 0x8c2720, ink: .010 }, 20); B.pop(); const g = new T.CircleGeometry(.243, 24), Q = g.attributes.position, u = []; for (let i = 0; i < Q.count; i++) u.push(.5 + Q.getX(i) / .243 * .485, .5 + Q.getY(i) / .243 * .485); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.translate(0, .25, .038); B.add(g, { pl: PL.clock, c: W, ink: 0 }); B.pop(); }
  { const B = P.part('front'); B.push(DOOR.x + 1.02, y + 1.22, HZ, Math.PI, 0, -.04); sign(B, 'list', .34, .52); B.pop(); }
}
