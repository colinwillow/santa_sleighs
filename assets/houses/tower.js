// The stone one with the round tower: somebody here once had money, and a taste for castles.
import * as T from 'three';
import { House, C, TH } from './parts.js';
import { pliant } from './gulp.js';
export function tower(P, opt) {
  const H = new House(P, { wall: 0xb0a68a, ...opt }, { number: 4, seed: 6 }), B = H.B, far = H.far, x0 = -3.3, x1 = .9, z0 = -3.1, z1 = 1.0, fl = .75, ye = 5.1, yp = 7.25, cx = 1.8, cz = .45, r = 1.6, zm = (z0 + z1) / 2, D = z1 - z0, red = 0x8a3a2c;
  H.skin = { c: H.o.wall, t: 'brick', keepUV: [.3, .3], off: .2 }; const st = { ...H.skin, c: 0xa49a80 };
  const base = (a, b, c, d) => P.box(a, b, 0, fl, c, d) || B.box(a, b, -.05, fl, c, d, { ...H.conc }); base(x0 - .07, x1, z0 - .07, z1 + .07);
  { const g = new T.CylinderGeometry(r + .16, r + .2, fl + .1, far ? 8 : 14); g.translate(cx, fl / 2 + .02, cz); B.add(g, { ...H.conc, hull: 1, ink: 0 }); }
  const sh = { shutters: red };
  H.wall('front', (x0 + x1) / 2, z1, 0, x1 - x0, fl, ye, [{ kind: 'door', x: .95, y: fl, w: 1.02, h: 2.15, wreath: true, frame: .1 }, { x: .95, y: 3.02, w: 1.0, h: .52, arch: 1, plain: 1, frame: 0, room: 'gifts', bars: [3, 1], curtains: false }, { x: -.95, y: 1.6, w: .85, h: 1.15, room: 'pots', ...sh }, { x: -.45, y: 3.95, w: .9, h: 1.1, room: 'lamp', crooked: 1, ...sh }], { gable: yp });
  H.wall('left', x0, zm, -Math.PI / 2, D - 2 * TH, fl, ye, [{ x: .8, y: 1.6, w: .85, h: 1.15, look: 'peek' }, { x: -.9, y: 3.7, w: .8, h: 1.0, room: 'attic' }]);
  H.wall('right', x1, -2.1, Math.PI / 2, 1.7, fl, ye, [{ x: .1, y: 3.75, w: .7, h: .95, room: 'attic', look: 'boarded' }]);
  H.wall('back', (x0 + x1) / 2, z0, Math.PI, x1 - x0, fl, ye, [{ x: .7, y: 1.7, w: 1.1, h: 1.15, room: 'gifts' }, { x: -.6, y: 3.9, w: .8, h: 1.0, room: 'lamp' }], { gable: yp });
  H.roof('main', { x0, x1, z0, z1, ye, yp, ov: .36, oz: .34 });
  // tower: ten flat stones round, two rows of arched windows, the red hat
  const aw = (y, room, o = {}) => ({ x: 0, y, w: .64, h: 1.5, arch: 1, frame: .02, room, bars: [2, 3], deep: .36, wide: .04, ...o });
  H.round('tower', cx, cz, r, 10, fl, 7.15, { 0: [aw(1.55, 'gifts'), aw(4.75, 'attic')], 1: [aw(1.55, 'pots'), aw(4.75, 'lamp')], 2: [aw(4.75, 'pots')], 3: [aw(2.4, 'lamp')] }, { from: { 6: 4.4, 7: 3.4, 8: 3.4 }, lines: [4.3, 7.0] });
  if (!far) { const g = new T.CylinderGeometry(r + .13, r + .13, .1, 20, 1, true); g.translate(cx, 4.3, cz); B.add(g, { c: C.trim, t: 'paint', ink: 0, hull: 1 }); }
  H.cone(cx, cz, 7.2, 2.0, 2.65);
  // entry: an arch of stones standing out from the wall, a lamp in it, a round roof on it
  const ex = -.25, ew = .95, ez = z1 + .95, cy = 2.86, arc = (R, n, a = 0, b = Math.PI) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [ex + Math.cos(t) * R, cy + Math.sin(t) * R]; });
  { const o = new T.Shape([[ex - ew, fl], [ex + ew, fl], ...arc(ew, 10)].map(p => new T.Vector2(...p))), h = new T.Path(); const q = [[ex + .66, fl], ...arc(.66, 10), [ex - .66, fl]]; h.setFromPoints(q.map(p => new T.Vector2(...p)).reverse()); o.holes.push(h); const g = new T.ExtrudeGeometry(o, { depth: .22, bevelEnabled: false }); g.translate(0, 0, ez - .22); B.add(g, { ...st, ink: .013 }); }
  for (const s of [-1, 1]) B.box(ex + s * ew, ex + s * (ew - .16), fl, cy, z1, ez - .2, { ...st, ink: .012 }); B.box(ex - ew - .06, ex + ew + .06, 0, fl, z1, ez + .06, H.conc); P.box(ex - ew, ex - .66, 0, 3.8, z1, ez); P.box(ex + .66, ex + ew, 0, 3.8, z1, ez); P.box(ex - ew, ex + ew, 0, fl, z1, ez);
  if (!far) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI, b = (i + 1) / 9 * Math.PI, p = (R, t) => [ex + Math.cos(t) * R, cy + Math.sin(t) * R]; B.prism([p(.65, a + .02), p(.9, a + .02), p(.9, b - .02), p(.65, b - .02)], ez - .03, ez + .04 + (i % 3) * .012, { c: i % 2 ? 0xbfb292 : 0xaea287, t: 'paint', ink: .012 }); }
  B.prism([...arc(ew + .16, 10, -.12, Math.PI + .12), ...arc(ew + .02, 10, -.12, Math.PI + .12).reverse()], z1 - .02, ez + .16, { c: C.trim, t: 'planks', ink: .014 });
  if (H.sn > .1) H.blanket(B, far ? 6 : 12, far ? 2 : 4, (u, v) => { const a = Math.PI + .05 - u * (Math.PI + .1), z = z1 + (ez + .24 - z1) * v, k = Math.pow(Math.max(0, Math.sin(a)), .5), n = .5 + .5 * Math.sin(u * 17 + v * 3) * Math.cos(v * 7 + u * 9), t = (.06 + .13 * k) * (.7 + .5 * n) * H.sn, e = v === 1 ? .1 : 0, R = ew + .15 + (v === 1 ? .02 : t) + (u === 0 || u === 1 ? -.03 : 0); return [ex - Math.cos(a) * R, cy + Math.sin(a) * R - e * (1 - k * .4), z + (v === 1 ? -.02 : 0), 1]; });
  H.lantern(B, ex, 3.12, ez - .45, 1.15, true); H.at(0, ez, 0, () => { for (const s of [-1, 1]) H.lantern(B, ex + s * .82, 2.45, .16, 1); }); if (H.lit) P.light([ex, 2.9, ez - .25], 2.3, [1.05, .84, .46]);
  H.at(ex, ez, 0, () => { H.number(B, -.79, 1.9, undefined, .1); H.stairs(B, 0, fl, 1.75, .06, 4, .3, { top: .3 }); });
  // the little roof between the floors, and the lean-to behind the tower
  H.lean('pent', { o: [(x0 + ex - ew) / 2 - .12, 3.12, z1 + .52], w: ex - ew - x0 + .22, l: .74, ang: .62, side: 0 });
  const lx = 3.05, lz = -3.0; H.wall('leanR', lx, -1.9, Math.PI / 2, 2.2, .1, 2.75, [{ x: .1, y: 1.3, w: .6, h: .7, room: 'pots', look: 'dark', bars: [2, 1] }]); H.wall('leanB', (x1 + lx) / 2, lz, Math.PI, lx - x1, .1, 2.75, [{ kind: 'door', name: 'cellar', x: .1, y: .1, w: .95, h: 2.1, style: 'doorglass', hinge: 'R' }]);
  H.lean('back', { o: [lx + .3, 2.85, -1.95], w: 2.6, l: 2.75, ang: .5, side: 1 }); if (!far) B.prism([[x1, 2.72], [lx, 2.72], [x1, 3.95]], lz, lz + .1, { ...H.skin, ink: .012 });
  H.chimney('square', -.75, -.75, 6.0, 8.75, { pot: false }); H.antenna(-2.5, 5.7, -.9, 2.5, 1.7, .5, -.16);
  H.at((x0 + x1) / 2, z1, 0, () => { if (!far) { B.box(-.24, .24, 6.0, 6.55, -.02, .07, { ...H.tr, ink: .013 }); B.box(-.14, .14, 6.1, 6.45, .05, .085, { c: 0x5b4426, t: 'planks', ink: .012 }); H.crack(B, .8, 5.0, .7); H.crack(B, -1.7, 4.9, .8); H.stain(B, -1.7, 2.2, .5, .06); H.meter(B, .15, 1.2, 0, .85); } });
  H.at(x0, zm, -Math.PI / 2, () => { H.drain(B, 1.78, 4.8, .3, .4); H.pipes(B, [[-1.6, .1, .12], [-1.6, 4.7, .12]], .055); H.meter(B, -.2, 1.4, 3.3, 1.1); H.crack(B, .2, 4.8, .8); });
  // a pipe that somebody screwed onto the castle, and a stone box with firewood
  if (!far) { const a = -.36; H.at(cx + Math.sin(a) * (r + .02), cz + Math.cos(a) * (r + .02), a, () => { H.pipes(B, [[-.1, .1, .3], [-.1, .55, .3], [-.1, .75, .14], [-.1, 2.1, .14], [-.1, 2.25, .02]], .07); const g = new T.TorusGeometry(.13, .025, 5, 10); g.translate(-.1, 1.5, .24); B.add(g, { c: C.red, t: 'metal', ink: 0, hull: 1 }); }); H.crack(B, 0, 0, 0); }
  H.at(cx, cz + r, 0, () => { H.crack(B, .3, 4.2, .7); H.crack(B, -.3, 3.9, .5); H.scar(B, .1, 3.7, .12, 0x8d8268); });
  if (!far) { B.box(-3.2, -2.45, 0, .62, 1.25, 1.75, { ...st, ink: .013 }); if (H.sn > .1) B.cap([-3.2, .61, 1.5], [-2.45, .61, 1.5], .5, .12 * H.sn, { step: .32, drip: .6 }); P.box(-3.2, -2.45, 0, .62, 1.25, 1.75); for (const [x, y] of [[-2.25, .1], [-2.03, .1], [-2.14, .28]]) { const g = new T.CylinderGeometry(.1, .1, .5, 7); g.rotateX(Math.PI / 2); g.translate(x, y, 1.45); B.add(g, { c: 0x6b4a30, t: 'wood', ink: .01 }); } }
  H.twigs(-3.7, 1.3, 1.5, 3); H.twigs(1.05, 2.4, 1.2, 5); H.twigs(3.7, .4, 1.6, 8);
  H.drift(x0 - .05, 3.2, z0 - .05, 2.0, [[-1.2, .7, 1.9, 3.4], [1.0, 2.2, -4.2, -3], [-9, -2.2, 1.9, 3]]);
  H.bent = { tol: .02, lean: [.016, .004], sag: .22, also: (x, y, z) => { const d = Math.hypot(x - cx, z - cz), w = 1 - Math.min(1, Math.max(0, (d - 2.35) / .5)), f = 1 + .13 * w * Math.max(0, Math.min(1, (y - 1) / 6.2)), t = Math.max(0, y - 7.6) / 3.2 * w; return [cx + (x - cx) * f + .62 * t * t, y - .1 * t * t, cz + (z - cz) * f]; } };
  return far ? H.done() : pliant(H.done(), { at: [cx, cz], r, top: 7.2 }, { at: [-.75, -.75], y0: 6.0, y1: 8.75 });
}
