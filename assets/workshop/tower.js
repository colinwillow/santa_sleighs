// THE MACHINE, for now only its outline: a dark tower on the scale of a church, the ramp that winds round it, the clock in front. The working one (docs/WORKSHOP.md, picture 3) takes the place of this file.
import { INK } from '../../pieces/corner/build.js';
import { C, HP, TAU, metal, cyl, torus, lathe, ball, sheet } from './hands/lib.js';
import { TOWER } from './plan.js';
export const FACE = { y: 10.35, r: 1.12, z: 1.92 }, PEND = { y: 8.5, l: 2.15, z: 3.1 }, TURNS = 3.1;
// the ramp: u = 0 at the floor, 1 at the ledge. q = how far out, w = how wide
const angle = u => HP * 1.35 + u * TURNS * TAU, outer = u => 4.25 - 1.75 * u, wide = u => .78 - .18 * u;
export const ramp = u => { const a = angle(u), q = outer(u) - wide(u) / 2; return [TOWER.x + Math.cos(a) * q, .35 + 7.7 * u, TOWER.z + Math.sin(a) * q, -a]; };
export const RAMP = TURNS * TAU * 3.0;
export function tower(P) {
  const { x, z, r, ledge } = TOWER, B = P.part('tower', { at: [x, 0, z], mat: 'metal', hp: 9999 }), D = (c, o) => metal(c, { ink: .012, hull: 1, ang: 35, ...o });
  lathe(B, [[r, 0], [r, .5], [r - .22, .55], [r - .30, 3.9], [r - .05, 4.0], [r - .05, 4.25], [r - .75, 4.3], [r - .95, 8.35], [r - .5, 8.45], [r - .5, ledge], [1.75, ledge], [1.65, 11.5], [1.9, 11.6], [1.9, 11.75], [.9, 12.1], [.55, 12.9], [0, 13.4]], D(0x46534c), 16);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, c = Math.cos(a), s = Math.sin(a); B.path([[c * (r - .20), .5, s * (r - .20)], [c * (r - .28), 3.9, s * (r - .28)]], .09, 0x222b27, .003); B.path([[c * (r - .73), 4.3, s * (r - .73)], [c * (r - .93), 8.35, s * (r - .93)]], .07, 0x222b27, .003); }
  // the ramp: red edge, dark underside. It begins at the floor in front on the left
  const N = 78, at = (u, k) => { const a = angle(u), q = outer(u) - (k ? 0 : wide(u)); return [Math.cos(a) * q, .35 + 7.7 * u, Math.sin(a) * q]; };
  sheet(B, (u, v) => at(u, v), N, 1, { c: 0x57605a, t: 'planks', ink: 0 }); sheet(B, (u, v) => { const p = at(u, v); p[1] -= .12; return p; }, N, 1, { c: 0x1d2522, ink: 0, flip: 1 }); sheet(B, (u, v) => { const p = at(u, 1); p[1] += .07 - .24 * v; return p; }, N, 1, { c: 0x8a3428, t: 'paint', ink: 0, flip: 1 }); sheet(B, (u, v) => { const p = at(u, 1); p[1] += .07 - .24 * v; return p.map((q, i) => i === 1 ? q : q * .995); }, N, 1, { c: 0x4a201a, ink: 0 }); for (const h of [.07, -.17]) B.path(Array.from({ length: N + 1 }, (_, i) => { const p = at(i / N, 1); p[1] += h; return p; }), .022, INK, .001);
  // where the toys come out and where they are swallowed again: two iron hoods over the ramp
  for (const [u, h] of [[.018, .95], [.982, .95]]) { const [X, Y, Z, w] = ramp(u); B.push(X - x, Y, Z - z, w); B.box(-.42, .42, -.1, h, -.42, .42, { c: 0x7d2f25, t: 'metal', ink: .014 }); for (const s of [-1, 1]) B.poly([[-.28, 0, s * .425], [.28, 0, s * .425], [.28, h * .62, s * .425], [0, h * .82, s * .425], [-.28, h * .62, s * .425]], { c: 0x14191a, ink: 0 }); for (let i = 0; i < 4; i++) B.box(-.44 + i * .24, -.32 + i * .24, h - .12, h - .02, -.44, .44, { c: 0xb98f2e, ink: 0 }); B.pop(); }
  // wheels on the front of it
  const wheel = (n, X, Y, Z, R, k, c) => { const G = P.part(n, { at: [X, Y, Z], parent: 'tower', mat: 'metal', hp: 99 }), t = Math.round(R * 18); torus(G, 0, 0, 0, R * .86, R * .085, metal(c, { ink: .012 }), 22); for (let i = 0; i < t; i++) { const a = i / t * TAU; G.push(Math.cos(a) * R * .97, Math.sin(a) * R * .97, 0, 0, 0, a); G.box(-R * .06, R * .07, -.045, .045, -.05, .05, metal(c, { ink: 0 })); G.pop(); } for (let i = 0; i < k; i++) { const a = i / k * TAU; G.push(0, 0, 0, 0, 0, a); G.box(0, R * .84, -R * .05, R * .05, -.03, .03, metal(c, { ink: .009 })); G.pop(); } cyl(G, 0, 0, -.10, R * .2, .22, metal(C.BRASS, { rx: HP, seg: 12, ink: .010 })); };
  wheel('gear1', 1.25, 3.62, 2.95, .86, 6, 0x8a6a34); wheel('gear2', 2.40, 4.62, 2.2, .52, 5, 0x6d5a3a); wheel('gear3', -1.05, 6.20, 2.42, .98, 8, 0x7d5f30);
  B.box(-.05, .05, PEND.y - .05, PEND.y + .07, 2.2, PEND.z + .08, metal(C.BRASSD, { ink: .010 }));
  // the ledge one can walk on, four little spires
  torus(B, 0, ledge + .02, 0, r - .5, .05, D(0x55402c, { rx: HP }), 24); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; cyl(B, Math.cos(a) * 1.75, 11.7, Math.sin(a) * 1.75, .10, .7, D(0x55625a, { seg: 7 })); cyl(B, Math.cos(a) * 1.75, 12.4, Math.sin(a) * 1.75, .13, .5, D(0x7f5f27, { seg: 7, r2: .01 })); }
  P.round(x, z, r, 0, 4.25, null, 'tower'); P.round(x, z, r - .7, 4.25, ledge, null, 'tower'); P.round(x, z, r - .5, ledge - .2, ledge, null, 'tower'); P.round(x, z, 1.75, ledge, 13.3, null, 'tower');
  // the clock: it hangs before the tower and looks at the door
  const K = P.part('clock', { at: [x, FACE.y, z + FACE.z], mat: 'metal', hp: 999 }), R = FACE.r; cyl(K, 0, 0, -.34, R + .14, .34, D(0x7f5f27, { rx: HP, seg: 30 })); cyl(K, 0, 0, 0, R, .02, { c: 0xeadfae, e: .62, rx: HP, seg: 30, ink: .01, hull: 0 }); for (let i = 0; i < 60; i++) { if (i % 5 && i % 2) continue; const a = i / 60 * TAU, b = i % 5 ? .92 : .76; K.seg([Math.sin(a) * R * b, Math.cos(a) * R * b, .028], [Math.sin(a) * R * .96, Math.cos(a) * R * .96, .028], i % 5 ? .02 : .06, INK, .001); }
  const hand = (n, l, w) => { const H = P.part(n, { at: [0, 0, .04], parent: 'clock', mat: 'metal', hp: 99 }); H.poly([[-w, -l * .16, 0], [w, -l * .16, 0], [w * .5, l * .7, 0], [0, l, 0], [-w * .5, l * .7, 0]], { c: INK, ink: 0 }); }; hand('hour', R * .55, .055); hand('minute', R * .86, .035); ball(K, 0, 0, .05, .06, D(C.BRASS), 8);
  // the pendulum everything keeps time with
  const Q = P.part('pendulum', { at: [x, PEND.y, z + PEND.z], mat: 'metal', hp: 999 }); Q.box(-.03, .03, -PEND.l, 0, -.02, .02, metal(C.BRASSD, { ink: .008 })); cyl(Q, 0, -PEND.l, -.05, .46, .10, metal(C.BRASS, { rx: HP, seg: 22, gloss: .7, ink: .012 })); torus(Q, 0, -PEND.l, .055, .31, .02, metal(C.BRASSD), 18);
}
