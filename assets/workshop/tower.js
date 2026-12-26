// THE MACHINE, for now only its outline: a dark tower on the scale of a church, the ramp that winds round it, the clock in front. The working one (docs/WORKSHOP.md, picture 3) takes the place of this file.
import { INK } from '../../pieces/corner/build.js';
import { C, HP, TAU, metal, cyl, torus, lathe, ball, sheet } from './hands/lib.js';
import { TOWER } from './plan.js';
export const FACE = { y: 10.35, r: 1.12, z: 1.92 }, PEND = { y: 9.0, l: 2.5 };
export function tower(P) {
  const { x, z, r, ledge } = TOWER, B = P.part('tower', { at: [x, 0, z], mat: 'metal', hp: 9999 }), D = (c, o) => metal(c, { ink: .012, hull: 1, ang: 35, ...o });
  lathe(B, [[r, 0], [r, .5], [r - .22, .55], [r - .30, 3.9], [r - .05, 4.0], [r - .05, 4.25], [r - .75, 4.3], [r - .95, 8.35], [r - .5, 8.45], [r - .5, ledge], [1.75, ledge], [1.65, 11.5], [1.9, 11.6], [1.9, 11.75], [.9, 12.1], [.55, 12.9], [0, 13.4]], D(0x46534c), 16);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, c = Math.cos(a), s = Math.sin(a); B.path([[c * (r - .20), .5, s * (r - .20)], [c * (r - .28), 3.9, s * (r - .28)]], .09, 0x222b27, .003); B.path([[c * (r - .73), 4.3, s * (r - .73)], [c * (r - .93), 8.35, s * (r - .93)]], .07, 0x222b27, .003); }
  // the ramp: red edge, dark underside. It begins at the floor in front on the left
  const N = 78, turns = 3.1, at = (u, k) => { const a = HP * 1.35 + u * turns * TAU, q = 4.25 - 1.75 * u - (k ? 0 : .78 - .18 * u); return [Math.cos(a) * q, .35 + 7.7 * u, Math.sin(a) * q]; };
  sheet(B, (u, v) => at(u, v), N, 1, { c: 0x57605a, t: 'planks', ink: 0 }); sheet(B, (u, v) => { const p = at(u, v); p[1] -= .12; return p; }, N, 1, { c: 0x1d2522, ink: 0, flip: 1 }); sheet(B, (u, v) => { const p = at(u, 1); p[1] += .07 - .24 * v; return p; }, N, 1, { c: 0x8a3428, t: 'paint', ink: 0, flip: 1 }); sheet(B, (u, v) => { const p = at(u, 1); p[1] += .07 - .24 * v; return p.map((q, i) => i === 1 ? q : q * .995); }, N, 1, { c: 0x4a201a, ink: 0 }); for (const h of [.07, -.17]) B.path(Array.from({ length: N + 1 }, (_, i) => { const p = at(i / N, 1); p[1] += h; return p; }), .022, INK, .001);
  // the ledge one can walk on, four little spires
  torus(B, 0, ledge + .02, 0, r - .5, .05, D(0x55402c, { rx: HP }), 24); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; cyl(B, Math.cos(a) * 1.75, 11.7, Math.sin(a) * 1.75, .10, .7, D(0x55625a, { seg: 7 })); cyl(B, Math.cos(a) * 1.75, 12.4, Math.sin(a) * 1.75, .13, .5, D(0x7f5f27, { seg: 7, r2: .01 })); }
  P.round(x, z, r, 0, 4.25, null, 'tower'); P.round(x, z, r - .7, 4.25, ledge, null, 'tower'); P.round(x, z, r - .5, ledge - .2, ledge, null, 'tower'); P.round(x, z, 1.75, ledge, 13.3, null, 'tower');
  // the clock: it hangs before the tower and looks at the door
  const K = P.part('clock', { at: [x, FACE.y, z + FACE.z], mat: 'metal', hp: 999 }), R = FACE.r; cyl(K, 0, 0, -.34, R + .14, .34, D(0x7f5f27, { rx: HP, seg: 30 })); cyl(K, 0, 0, 0, R, .02, { c: 0xeadfae, e: .62, rx: HP, seg: 30, ink: .01, hull: 0 }); for (let i = 0; i < 60; i++) { if (i % 5 && i % 2) continue; const a = i / 60 * TAU, b = i % 5 ? .92 : .76; K.seg([Math.sin(a) * R * b, Math.cos(a) * R * b, .028], [Math.sin(a) * R * .96, Math.cos(a) * R * .96, .028], i % 5 ? .02 : .06, INK, .001); }
  const hand = (n, l, w) => { const H = P.part(n, { at: [0, 0, .04], parent: 'clock', mat: 'metal', hp: 99 }); H.poly([[-w, -l * .16, 0], [w, -l * .16, 0], [w * .5, l * .7, 0], [0, l, 0], [-w * .5, l * .7, 0]], { c: INK, ink: 0 }); }; hand('hour', R * .55, .055); hand('minute', R * .86, .035); ball(K, 0, 0, .05, .06, D(C.BRASS), 8);
  // the pendulum everything keeps time with
  const Q = P.part('pendulum', { at: [x, PEND.y, z + FACE.z - .12], mat: 'metal', hp: 999 }); Q.box(-.03, .03, -PEND.l, 0, -.02, .02, metal(C.BRASSD, { ink: .008 })); cyl(Q, 0, -PEND.l, -.05, .36, .10, metal(C.BRASS, { rx: HP, seg: 22, gloss: .7, ink: .012 })); torus(Q, 0, -PEND.l, .055, .24, .018, metal(C.BRASSD), 18);
}
