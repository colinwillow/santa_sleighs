// THE SMALL HATCHBACK HE REALLY SITS IN (?drive=small). No real make: a shabby late seventies box, built round him: the roof as low as his bent head allows, the floor low, one seat pushed right back.
// All numbers in the car's own measure; car.js makes everything K = 1.15 times as big. He gets in at +x (his left). FIT = what the moves in drive/small_moves.py need to know, in metres
import { PL, mix, arc, skin, cylZ, discZ, ball, tube } from './rig.js';
import { bumper, chrome, dark, frame, shine, snowOn, side, S2 } from './car.js';
import { INK } from '../../pieces/corner/build.js';
const vinyl = { c: 0x74482c, t: 'cloth', ink: 0 }, rug = { c: 0x4a4434, t: 'cloth', ink: 0 };
// floor, seat: height of its top, behind: where its back begins, x: the middle of his seat, wheel: the steering wheel's middle, its radius, how far it leans back
export const FLOOR = .215, SEAT = { x: .30, y: .275, z0: -.54, z1: -.09 }, WHEEL = { x: .325, y: .80, z: .125, r: .165, tilt: -1.02 };
export const compact = ({ tailLamp, plate, lens, LIT, RED }) => ({
  c: 0xb5522f, zf: 1.50, zr: -1.42, R: .275, Ra: .335, sill: .215, wz: [.99, -.95], wx: .645, wheel: 'wheels', snow: .55, rust: .9, seed: 52, crown: .035, bow: .025, swing: 1.22, down: 1,
  top: [[-1.42, .74], [-1.3, .79], [-.8, .805], [.72, .80], [1.3, .75], [1.50, .70]], wid: [[-1.42, .66], [-1.2, .725], [-.6, .75], [.7, .75], [1.2, .73], [1.50, .67]],
  house: { a0: .80, a1: .40, c1: -.98, c0: -1.34, yb: .81, yr: 1.27, wb: .70, wr: .575, posts: [-.585] }, doors: [[-.565, .60]], hood: [.84, 1.48], hatch: 1, slant: 0, crease: .42, bay: [.52, .46], iw: .82, cabinEnd: -1.3, seatZ: -.3, trim: .47,
  front(B, G, o) { const z = 1.50; B.box(-.63, .63, .50, .675, z + .005, z + .035, { c: 0x1d211b, ink: .012 }); B.quad([-.33, .515, z + .037], [.33, .515, z + .037], [.33, .66, z + .037], [-.33, .66, z + .037], { pl: PL.grille, e: .15, ink: .01 });
    for (const s of S2) { cylZ(B, s * .48, .588, z + .02, z + .06, .083, { ...chrome, hull: 0, ink: .010 }, 14); discZ(B, s * .48, .588, z + .062, .070, lens, 14); B.path([[s * .48 - .035, .625, z + .065], [s * .48 + .01, .635, z + .065]], .012, 0xf4efd8, 0); B.box(s * .60 - .035, s * .60 + .035, .43, .475, z + .01, z + .045, { c: 0xd07a2c, e: .3, ink: .009 }); }
    // the left wing came off another car
    const pr = { c: 0x9fa390, t: 'cloth', ink: 0 }; side(B, G, -1, .92, 1.47, { ...pr }, .004); },
  back(B, G, o) { for (const s of S2) tailLamp(B, s * .64, s * .40, .55, .70, -1.43); plate(B, .52, -1.455); },
  lamps(Q) { for (const s of S2) { discZ(Q, s * .48, .588, 1.566, .072, LIT, 14); Q.quad([Math.max(s * .64, s * .40) - .01, .56, -1.472], [Math.min(s * .64, s * .40) + .01, .56, -1.472], [Math.min(s * .64, s * .40) + .01, .69, -1.472], [Math.max(s * .64, s * .40) - .01, .69, -1.472], RED); } },
  house2(B, G, o, { paint, K: glass, sub, acts }) {
    for (const s of S2) { // the long side window at the back, and the slanted corner behind it
      const g = (y, z) => [s * (G.gx(y) + .003), y, z], w = [g(.815, -.62), g(.815, -1.16), g(1.20, -.90), g(1.20, -.62)], l = s > 0 ? w : w.slice().reverse(); frame(B, l, .032, paint); B.path([...l, l[0]], .009, INK, 0); shine(glass, s > 0 ? [g(.86, -.68), g(.86, -1.06), g(1.16, -.88), g(1.16, -.68)] : [g(.86, -1.06), g(.86, -.68), g(1.16, -.68), g(1.16, -.88)], 0);
      const c = [g(.79, -1.14), g(.79, -1.36), g(1.235, -1.005), g(1.235, -.87)]; B.poly(s > 0 ? c : c.reverse(), { ...paint, ink: .011 }); }
    sub('trunk', [0, 1.25, -.99], 'metal', Q => { const y = t => mix(.79, 1.235, t), z = t => mix(-1.385, -1.01, t), x = t => mix(.60, .52, t), w = [[x(0), y(0), z(0)], [-x(0), y(0), z(0)], [-x(1), y(1), z(1)], [x(1), y(1), z(1)]]; const q = frame(Q, w, .055, paint); shine(Q, q, 0); Q.path([...w, w[0]], .012); Q.box(-.07, .07, .775, .80, -1.415, -1.38, { ...chrome, ink: .008 }); snowOn(Q, (u, v) => { const t = v * .30 + .02; return [mix(.52, -.52, u), y(t) + .012, z(t) - .015]; }, .05, o.snow, 8, { n: 12, hull: 0 }); });
    acts.trunk = { time: .9, move(k, p) { const u = 1 - (1 - k) ** 2; p.trunk.rotation.x = u * 1.25 + Math.sin(k * 9) * (1 - k) * .06 * k; } }; },
  // inside: a low floor, one seat for him pushed right back, a thin one beside it with his flask on it
  inside(P, B, G, o) { const w = .665, f = FLOOR, yb = .81, ez = -1.32, quad = (...a) => B.quad(...a);
    quad([-w, f, .66], [w, f, .66], [w, f, ez], [-w, f, ez], rug); quad([-w, f, .66], [w, f, .66], [w, .60, .80], [-w, .60, .80], { c: 0x2a2620, ink: 0 });
    for (const s of S2) { const c = G.cols(ez, -.565), hi = [s * w, yb, -.565], q = [[s * w, f, ez], [s * w, f, -.565], hi, [s * w, yb, ez]]; quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), { c: 0x5d3a24, t: 'cloth', ink: 0 }); }
    quad([-w, f, ez], [w, f, ez], [w, .79, ez - .05], [-w, .79, ez - .05], { c: 0x4a2f1e, ink: 0 }); B.box(-w, w, f, .46, ez, -.80, { c: 0x5a4a35, t: 'cloth', ink: 0 }); B.rbox(-.60, .60, .40, .72, -.93, -.82, .04, { ...vinyl });
    // the dash is thin: his knees need the room under it
    B.box(-w, w, .66, .80, .47, .76, { c: 0x2f261d, ink: 0 }); quad([.62, .665, .466], [-.62, .665, .466], [-.62, .795, .466], [.62, .795, .466], { pl: PL.dash, e: .12, ink: .01 }); B.seg([.0, f, .20], [-.02, .47, .14], .022, 0x2a2620, 0); ball(B, -.02, .48, .138, .028, .028, .028, { c: 0x2a2620, hull: 0 }, 6, 4);
    // his seat: sat flat, the back leans. The other one
    const S = SEAT; for (const [x, h, y, z0] of [[S.x, .235, S.y, S.z0], [-.34, .20, S.y + .05, S.z0 + .06]]) { B.rbox(x - h, x + h, f + .02, y, z0, S.z1, .04, { ...vinyl }); quad([x - h + .03, y + .004, S.z1 - .03], [x + h - .03, y + .004, S.z1 - .03], [x + h - .03, y + .004, z0 + .03], [x - h + .03, y + .004, z0 + .03], { pl: PL.seat, ink: 0 }); B.push(x, y - .02, z0 + .02, 0, x > 0 ? -.36 : -.24); B.rbox(-h, h, 0, x > 0 ? .40 : .46, -.09, .0, .035, { ...vinyl, hull: 1 }); quad([-h + .03, .02, .004], [h - .03, .02, .004], [h - .03, x > 0 ? .38 : .44, .004], [-h + .03, x > 0 ? .38 : .44, .004], { pl: PL.seat, ink: 0 }); B.pop(); }
    B.push(-.34, S.y + .05, -.24); B.box(-.045, .045, 0, .02, -.045, .045, { ...chrome, ink: 0 }); tube(B, [[0, .01, 0], [0, .17, 0]], .042, { c: 0x4f7a55 }, 8); tube(B, [[0, .17, 0], [0, .22, 0]], .034, { ...chrome, end: 1 }, 8); B.pop();
    const W = WHEEL, Q = P.part('steer', { at: [W.x, W.y, W.z], rot: [W.tilt, 0, 0], mat: 'plastic', hp: 10 }), ring = Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * 6.2832) * W.r, 0, Math.sin(i / 16 * 6.2832) * W.r]); tube(Q, ring, .014, { c: 0x231f19 }, 5); Q.box(-W.r, W.r, -.012, .010, -.016, .016, { c: 0x3a2b1f, ink: 0 }); Q.box(-.016, .016, -.012, .010, 0, W.r, { c: 0x3a2b1f, ink: 0 }); ball(Q, 0, 0, 0, .045, .022, .045, { c: 0xa5402f }, 8, 4); B.seg([W.x, W.y - .02, W.z + .02], [W.x, .70, .50], .036, 0x231f19, 0); },
  // the bumpers are parts of their own, like doors, lid and hatch: they can come off
  extra(P, G, o, got) { const b = [[.28, -.02], [.295, .03], [.365, .045], [.38, .03], [.44, .03], [.45, -.02]]; for (const [n, z, e] of [['bumperF', 1.535, 1], ['bumperB', -1.455, -1]]) { const Q = P.part(n, { at: [0, .36, z], mat: 'metal', hp: 30 }); Q.push(0, -.36, -z, 0, 0, n === 'bumperB' ? .035 : 0); bumper(Q, G, z, e, .735, b, { c: 0x8f8b78, t: 'metal', e: .15, gloss: 1 }); Q.pop(); } return got; }
});
