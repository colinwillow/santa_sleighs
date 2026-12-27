// The small old bus stop: sheet metal on three sides, rusty, a plank to sit on that is too short for two, a tube under the roof, a lot of snow on top. (The big glass one is `shelter` in seats.js.) It is on the loading picture (tools/load_stage.js).
import { K, metal, wood, bolt, card, cup, can, letter } from './bits.js';
import * as T from 'three';
const icicle = (B, x, y, z, l) => { const g = new T.ConeGeometry(.016 + l * .05, l, 5); g.rotateX(Math.PI); g.translate(x, y - l / 2, z); return B.add(g, { free: 1, c: 0x9adbcd, e: .6, ink: 0, hull: l > .2 ? 1 : 0 }); };
// half width, half depth, height under the roof, the seat: height, front edge
const W = 1.02, D = .55, H = 2.02, SEAT = [.45, .18];
// opt: { dead: no light, far, open: without the side wall at -x, for looking in from there }
export const busstop = { id: 'bus_stop', name: 'Bus stop, small and rusty', tags: ['street', 'seat', 'light', 'roof'], size: [2.6, 2.6, 1.6],
  build(P, o) {
    const B = P.part('frame', { mat: 'metal', hp: 120 }), rust = { c: 0x8a5a3c, t: 'metal', ink: .014 }, wall = { c: 0x8f8560, t: 'metal', ink: .012 }, dark = { ...rust, c: 0x6b4630 }, plank = wood(0x7d5a3c);
    // three walls of sheet metal, the posts, the roof
    B.box(-W, W, .10, H, -D - .02, -D + .02, wall); for (const s of o.open ? [1] : [-1, 1]) B.box(s * W - .02, s * W + .02, .10, H, -D, D - .06, wall);
    for (const x of [-W, W]) for (const z of [-D, D]) { if (o.open && x < 0 && z > 0) continue; B.box(x - .05, x + .05, 0, H, z - .05, z + .05, rust); if (!o.far) B.box(x - .09, x + .09, 0, .035, z - .09, z + .09, dark); }
    B.push(0, H, 0, 0, .05); B.box(-W - .20, W + .20, .0, .06, -D - .16, D + .24, { c: 0x6f6446, t: 'metal', ink: .012 }); B.box(-W - .23, W + .23, -.03, .13, D + .22, D + .28, rust); for (const s of [-1, 1]) B.box(s * (W + .21) - .025, s * (W + .21) + .025, -.02, .12, -D - .16, D + .24, rust);
    B.cap([-W - .19, .06, .02], [W + .19, .06, .02], 1.52, o.far ? .2 : .25, { step: o.far ? .6 : .16, drip: .3 }); B.pop();
    // the seat
    B.box(-W + .04, W - .04, SEAT[0] - .05, SEAT[0], SEAT[1] - .40, SEAT[1] - .21, plank); B.box(-W + .04, W - .04, SEAT[0] - .05, SEAT[0], SEAT[1] - .19, SEAT[1], plank); for (const x of [-W + .16, .42, W - .12]) { B.box(x - .025, x + .025, 0, SEAT[0] - .05, SEAT[1] - .08, SEAT[1] - .03, dark); B.box(x - .025, x + .025, SEAT[0] - .10, SEAT[0] - .05, -D, SEAT[1] - .03, dark); }
    P.box(-W, W, 0, SEAT[0], -D, SEAT[1]); P.box(-W, W, 0, H, -D - .05, -D + .05); for (const s of [-1, 1]) P.box(s * W - .05, s * W + .05, 0, H, -D, D); P.box(-W - .22, W + .22, H, H + .3, -D - .16, D + .28, null, 'roof'); P.spot('seat0', [-.22, SEAT[0], .0]); P.spot('seat1', [.70, SEAT[0], .0]);
    const y = H - .10, z = .16; if (o.far) { B.box(-.42, .42, y - .03, y + .03, z - .06, z + .06, { c: o.dead ? 0x7f8576 : K.tube, e: o.dead ? 0 : 1, ink: .008 }); return {}; }
    // ribs in the sheet, bolts, a timetable nobody has changed, rubbish, snow blown in
    for (const x of [-.68, -.34, 0, .34, .68]) B.seg([x, .12, -D + .022], [x, H - .02, -D + .022], .006); B.box(-W, W, 1.02, 1.07, -D + .02, -D + .04, dark); for (let i = 0; i < 6; i++) bolt(B, -.85 + i * .34, 1.045, -D + .04, .012); for (const s of o.open ? [1] : [-1, 1]) for (const h of [.4, 1.0, 1.6]) bolt(B, s * W, h, D + .05, .014);
    B.push(.70, 1.42, -D + .025, 0, 0, .05); card(B, -.13, .13, -.18, .18, .004, 'bus', { ink: .008 }); B.pop();
    B.push(W + .052, 1.25, .1, Math.PI / 2, 0, -.06); card(B, -.16, .16, -.2, .2, .004, 'poster', { ink: .008 }); B.pop();
    cup(B, -.86, .012, .28, .4, 1.5); can(B, .28, .05, .36, .8); letter(B, .55, .012, .44, .5, -Math.PI / 2, 0, 1.1);
    for (const [x, z0, r] of [[-W, D, .24], [W, D, .26], [-W - .06, -.1, .3], [W + .08, 0, .3], [-.5, -D - .1, .34], [.4, -D - .1, .36], [W, -D, .34], [-W, -D, .34], [.12, D + .02, .12]]) if (!o.open || x > -.9) B.lump(x, -.02, z0, r * 1.25, r * .5, r * .85, 40 + x * 7 + z0 * 3, 9);
    [[-1.18, .30], [-1.10, .14], [-.62, .12], [-.1, .16], [.02, .09], [.86, .13], [1.10, .24], [1.19, .36]].forEach(([x, l]) => icicle(B, x, H - .05, D + .27, l));
    // the tube
    B.box(-.50, .50, y + .035, y + .09, z - .10, z + .10, metal(K.tin, { ink: .01 })); const Tb = P.part('tube', { at: [0, y, z], mat: 'glass', hp: 3 }); Tb.box(-.44, .44, -.028, .034, -.055, .055, { free: 1, c: o.dead ? 0x7f8576 : K.tube, e: o.dead ? 0 : 1, ink: .009 }); for (const s of [-1, 1]) Tb.box(s * .43 - .04, s * .43 + .04, -.034, .036, -.062, .062, { free: 1, c: 0xb9c4ae, e: .5, ink: .008 });
    if (!o.dead) P.light([0, H - .4, .25], 2.3, [1.05, .98, .72]);
    let next = 3, off = 0; return { step(dt, t, p, s, l) { if (o.dead) return; next -= dt; if (next < 0) { off = off ? 0 : 1; next = off ? .03 + Math.random() * .1 : 2 + Math.random() * 8; } p.tube.visible = !off; l[0].k = off ? .15 : 1; } };
  } };
