// THE MACHINE, for now only its outline: a dark tower on the scale of a church, the ramp that winds round it, the clock in front. The working one (docs/WORKSHOP.md, picture 3) takes the place of this file.
import * as T from 'three';
import { INK } from '../../pieces/corner/build.js';
import { C, HP, TAU, metal, cyl, torus, lathe, ball, sheet } from './hands/lib.js';
import { TOWER } from './plan.js';
export const FACE = { y: 10.35, r: 1.12, z: 1.92 }, PEND = { y: 8.5, l: 1.75, z: 3.5 }, TURNS = 2.87;
// the ramp: u = 0 at the floor, 1 under the ledge. It keeps clear of the wall by a hand's breadth all the way: round the collar in the middle it swings out, above it comes in again. The toys stand in the middle of it and touch nothing
const ease = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, HIGH = .35, UP = 6.95, angle = u => HP * 1.35 + u * TURNS * TAU, wide = u => .78 - .04 * ease(u, 0, .25);
const inner = u => { const y = HIGH + UP * u, foot = 3.47 - .204 * (Math.min(y, 2) - HIGH); return foot + (3.29 - 3.133) * ease(y, 2, 2.8) - .63 * ease(y, 4.3, 5.4) - .14 * ease(y, 5.4, 7.3); }, outer = u => inner(u) + wide(u);
export const ramp = u => { const a = angle(u), q = inner(u) + wide(u) / 2; return [TOWER.x + Math.cos(a) * q, HIGH + UP * u, TOWER.z + Math.sin(a) * q, -a]; };
export const RAMP = TURNS * TAU * 3.3;
// what the belt lies on: its rollers, evenly spaced. The belt is THICK, a roller has the radius ROLL
const THICK = .09, ROLL = .08, ROLLS = 26, rollAt = i => .0536 + .0356 * i;
// THE WHEELS: one train, all in one plane before the spiral, each on its own axle that comes out of the wall between two turns of the belt. The same tooth everywhere (PITCH = radius per tooth), so they really run in each other. [name, x, y, teeth, spokes, colour]; the place of the second and third follows from where they touch
const PITCH = .05, PLANE = 4.35, WHEELS = [['gear1', .34, 4.32, 16, 5, 0x8a6a34], ['gear2', -1.45, 4.51, 20, 6, 0x6d5a3a], ['gear3', -1.70, 6.7964, 26, 8, 0x7d5f30]];
// b = beats with the climbers' step in them: one tooth of the first wheel with every beat; whoever is driven by it stands so that its gap meets the other's tooth
export function turning(p, b, way) {
  let was = 0; WHEELS.forEach(([n, x, y, t], i) => { let a = b * TAU / t; if (i) { const [, X, Y, k] = WHEELS[i - 1], f = Math.atan2(y - Y, x - X); a = f + Math.PI - (Math.PI - (f - was) * k) / t; } p[n].rotation.z = was = a; });
  for (let i = 0; i < ROLLS; i++) { const q = p['roll' + i].rotation; q.order = 'YXZ'; q.x = way / ROLL; }
}
// a cog wheel's rim cut out of one plate: teeth outside, round inside, ink along the front
function cog(B, R, t, o) {
  const p = [], q = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z], w = PITCH * TAU, Z = .06, lo = R - .065, hi = R + .055, inn = R - .20, tri = (a, b, c) => p.push(...a, ...b, ...c), four = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < t; i++) { const m = i / t * TAU, f = TAU / t, A = [[lo, m - w * .29 / R], [hi, m - w * .19 / R], [hi, m + w * .19 / R], [lo, m + w * .29 / R], [lo, m + f - w * .29 / R]], I = [m, m + f];
    for (const s of [1, -1]) { const g = (...v) => tri(...(s > 0 ? v : v.reverse())), P = A.map(e => q(...e, Z * s)), n = I.map(e => q(inn, e, Z * s)); g(P[0], P[1], P[2]); g(P[0], P[2], P[3]); g(n[0], P[0], P[3]); g(n[0], P[3], n[1]); g(n[1], P[3], P[4]); }
    for (let k = 0; k < 4; k++) { const [a, b] = [A[k], A[k + 1]]; four(q(...a, -Z), q(...b, -Z), q(...b, Z), q(...a, Z)); B.seg(q(...a, Z), q(...b, Z), .016, INK, 0); } four(q(inn, I[1], -Z), q(inn, I[0], -Z), q(inn, I[0], Z), q(inn, I[1], Z)); B.seg(q(inn, I[0], Z), q(inn, I[1], Z), .014, INK, 0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); B.add(g, o);
}
export function tower(P) {
  const { x, z, r, ledge } = TOWER, B = P.part('tower', { at: [x, 0, z], mat: 'metal', hp: 9999 }), D = (c, o) => metal(c, { ink: .012, hull: 1, ang: 35, ...o });
  lathe(B, [[r, 0], [r, .5], [r - .22, .55], [r - .30, 3.9], [r - .05, 4.0], [r - .05, 4.25], [r - .75, 4.3], [r - .95, 8.35], [r - .5, 8.45], [r - .5, ledge], [1.75, ledge], [1.65, 11.5], [1.9, 11.6], [1.9, 11.75], [.9, 12.1], [.55, 12.9], [0, 13.4]], D(0x46534c), 16);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, c = Math.cos(a), s = Math.sin(a); B.path([[c * (r - .20), .5, s * (r - .20)], [c * (r - .28), 3.9, s * (r - .28)]], .09, 0x222b27, .003); B.path([[c * (r - .73), 4.3, s * (r - .73)], [c * (r - .93), 8.35, s * (r - .93)]], .07, 0x222b27, .003); }
  // the ramp: red edge, dark underside. It begins at the floor in front on the left
  const N = 66, at = (u, k) => { const a = angle(u), q = outer(u) - (k ? 0 : wide(u)); return [Math.cos(a) * q, HIGH + UP * u, Math.sin(a) * q]; };
  sheet(B, (u, v) => at(u, v), N, 1, { c: 0x57605a, t: 'planks', ink: 0 }); sheet(B, (u, v) => { const p = at(u, v); p[1] -= THICK; return p; }, N, 1, { c: 0x1d2522, ink: 0, flip: 1 }); sheet(B, (u, v) => { const p = at(u, 1); p[1] += .07 - .17 * v; return p; }, N, 1, { c: 0x8a3428, t: 'paint', ink: 0, flip: 1 }); sheet(B, (u, v) => { const p = at(u, 1); p[1] += .07 - .17 * v; return p.map((q, i) => i === 1 ? q : q * .995); }, N, 1, { c: 0x4a201a, ink: 0 }); for (const h of [.07, -.10]) B.path(Array.from({ length: N + 1 }, (_, i) => { const p = at(i / N, 1); p[1] += h; return p; }), .022, INK, .001);
  // where the toys come out and where they are swallowed again: two iron hoods over the ramp
  for (const [u, h] of [[.018, .95], [.982, .95]]) { const [X, Y, Z, w] = ramp(u); B.push(X - x, Y, Z - z, w); B.box(-.42, .42, -.1, h, -.42, .42, { c: 0x7d2f25, t: 'metal', ink: .014 }); for (const s of [-1, 1]) B.poly([[-.28, 0, s * .425], [.28, 0, s * .425], [.28, h * .62, s * .425], [0, h * .82, s * .425], [-.28, h * .62, s * .425]], { c: 0x14191a, ink: 0 }); for (let i = 0; i < 4; i++) B.box(-.44 + i * .24, -.32 + i * .24, h - .12, h - .02, -.44, .44, { c: 0xb98f2e, ink: 0 }); B.pop(); }
  // the tower's own radius at a height: from there every bracket starts
  const wall = y => y < 3.9 ? r - .23 - .02 * y : y < 4.3 ? r - .05 : r - .75 - .049 * (y - 4.3), iron = o => metal(0x343d39, { ink: .006, hull: 0, ...o });
  // the rollers under the belt: each lies in a fork at both ends, on an arm out of the wall with a stay under it
  for (let i = 0; i < ROLLS; i++) {
    const u = rollAt(i), a = angle(u), q0 = inner(u), q1 = outer(u), y = HIGH + UP * u - THICK - ROLL, w = wall(y - .15) - .04;
    // its own axis (x) points outwards
    const G = P.part('roll' + i, { at: [Math.cos(a) * (q0 + q1) / 2, y, Math.sin(a) * (q0 + q1) / 2], rot: [0, -a, 0], parent: 'tower', mat: 'metal', hp: 99 }), l = (q1 - q0) / 2 + .03; G.push(-l, 0, 0, 0, 0, -HP); cyl(G, 0, 0, 0, ROLL, l * 2, metal(0x8f8a72, { seg: 6, ink: 0, hull: 0 })); G.pop();
    B.push(0, 0, 0, -a); B.box(w, q1 + .09, y - .19, y - .11, -.05, .05, iron({ ink: 0 })); for (const z of [-.05, .05]) B.seg([w, y - .19, z], [q1 + .09, y - .19, z], .010, INK, 0); const e = q1 + .092, F = [[e, y - .19, -.055], [e, y - .19, .055], [e, y + .045, .055], [e, y + .045, -.055]]; B.box(q1 + .04, q1 + .09, y - .12, y + .045, -.055, .055, iron({ ink: 0 })); F.forEach((f, k) => B.seg(f, F[(k + 1) % 4], .010, INK, 0)); const low = y > 4.3 && y < 4.75 ? 4.27 : y - .19 - Math.min(.45, y * .6); if (y > .5) B.seg([wall(low) - .02, low, 0], [q1 - .12, y - .17, 0], .045, 0x2a332f, .002); B.pop();
  }
  // the wheels: rim, teeth, spokes, a brass hub; the axle runs back into the wall and lies in two bearings on a bracket
  for (const [n, X, Y, t, k, c] of WHEELS) {
    const R = PITCH * t, G = P.part(n, { at: [X, Y, PLANE], parent: 'tower', mat: 'metal', hp: 99 }); cog(G, R, t, metal(c, { ink: 0, hull: 0 }));
    for (let i = 0; i < k; i++) { G.push(0, 0, 0, 0, 0, i / k * TAU + .1); G.box(.10, R - .16, -.04, .04, -.035, .035, metal(c, { ink: 0, hull: 0 })); for (const y of [-.04, .04]) G.seg([.14, y, .036], [R - .19, y, .036], .012, INK, 0); G.pop(); }
    const z0 = Math.sqrt(Math.max(.1, wall(Y - .30) ** 2 - X * X)) - .15, zb = PLANE - .30; cyl(G, 0, 0, -.12, .17, .24, metal(C.BRASS, { rx: HP, seg: 10, ink: .012, hull: 0 })); cyl(G, 0, 0, z0 - PLANE, .055, PLANE - z0, metal(0x8f8a72, { rx: HP, seg: 6, ink: 0, hull: 0 }));
    // the bracket under it, two bearings with caps, a plate on the wall
    B.box(X - .07, X + .07, Y - .24, Y - .12, z0, zb + .11, iron({ ink: .010 })); for (const z of [zb, (z0 + zb) / 2 + .05]) { B.box(X - .13, X + .13, Y - .14, Y + .02, z - .09, z + .09, metal(0x5a655d, { ink: 0, hull: 0 })); cyl(B, X, Y, z - .075, .115, .15, metal(C.BRASSD, { rx: HP, seg: 8, ink: .008, hull: 0 })); } B.box(X - .20, X + .20, Y - .34, Y + .20, z0 - .25, z0 + .13, iron({ ink: .010 }));
  }
  B.box(-.05, .05, PEND.y - .05, PEND.y + .07, 2.2, PEND.z + .08, metal(C.BRASSD, { ink: .010 })); for (const s of [-1, 1]) B.seg([s * .55, PEND.y + .02, 2.6], [s * .04, PEND.y + .01, PEND.z], .05, 0x54391f, .002);
  // the ledge one can walk on, four little spires
  torus(B, 0, ledge + .02, 0, r - .5, .05, D(0x55402c, { rx: HP }), 24); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; cyl(B, Math.cos(a) * 1.75, 11.7, Math.sin(a) * 1.75, .10, .7, D(0x55625a, { seg: 5, ang: 80 })); cyl(B, Math.cos(a) * 1.75, 12.4, Math.sin(a) * 1.75, .13, .5, D(0x7f5f27, { seg: 5, r2: .01, ang: 80 })); }
  P.round(x, z, r, 0, 4.25, null, 'tower'); P.round(x, z, r - .7, 4.25, ledge, null, 'tower'); P.round(x, z, r - .5, ledge - .2, ledge, null, 'tower'); P.round(x, z, 1.75, ledge, 13.3, null, 'tower');
  // the clock: it hangs before the tower and looks at the door
  const K = P.part('clock', { at: [x, FACE.y, z + FACE.z], mat: 'metal', hp: 999 }), R = FACE.r; cyl(K, 0, 0, -.34, R + .14, .34, D(0x7f5f27, { rx: HP, seg: 30 })); cyl(K, 0, 0, 0, R, .02, { c: 0xeadfae, e: .62, rx: HP, seg: 30, ink: .01, hull: 0 }); for (let i = 0; i < 60; i++) { if (i % 5 && i % 2) continue; const a = i / 60 * TAU, b = i % 5 ? .92 : .76; K.seg([Math.sin(a) * R * b, Math.cos(a) * R * b, .028], [Math.sin(a) * R * .96, Math.cos(a) * R * .96, .028], i % 5 ? .02 : .06, INK, .001); }
  const hand = (n, l, w) => { const H = P.part(n, { at: [0, 0, .04], parent: 'clock', mat: 'metal', hp: 99 }); H.poly([[-w, -l * .16, 0], [w, -l * .16, 0], [w * .5, l * .7, 0], [0, l, 0], [-w * .5, l * .7, 0]], { c: INK, ink: 0 }); }; hand('hour', R * .55, .055); hand('minute', R * .86, .035); ball(K, 0, 0, .05, .06, D(C.BRASS), 8);
  // the pendulum everything keeps time with
  const Q = P.part('pendulum', { at: [x, PEND.y, z + PEND.z], mat: 'metal', hp: 999 }); Q.box(-.03, .03, -PEND.l, 0, -.02, .02, metal(C.BRASSD, { ink: .008 })); cyl(Q, 0, -PEND.l, -.05, .46, .10, metal(C.BRASS, { rx: HP, seg: 22, gloss: .7, ink: .012 })); torus(Q, 0, -PEND.l, .055, .31, .02, metal(C.BRASSD), 18);
}
