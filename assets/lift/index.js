// The parts of the way down: `tile` = one piece of the shaft (three kinds), `mouth` = the edge of the hole in the garage's floor, `iron` = what the piece of floor lies on. Who moves them: ride.js.
import { metal, paint, bolt, cyl, HP } from '../workshop/hands/lib.js';
import { indoors } from '../houses/roomlight.js';
import { HOLE, IRON, SHAFT as S, TILE, THICK } from './plan.js';
const BRICK = { c: 0x46554d, t: 'brick', off: 0, ink: 0 }, SOOT = { c: 0x28332f, t: 'brick', off: 0, ink: .012 }, STEEL = (o = {}) => metal(0x5a655d, { ink: .014, ...o }), PLANK = (c = 0x4c3626) => ({ c, t: 'planks', ink: .012 }), D = S.back - S.front, MID = (S.back + S.front) / 2;
// into the axes of a wall: x along it, z out into the shaft
const on = (B, w, f) => { B.push(...{ n: [0, 0, S.front, 0], w: [-S.a, 0, MID, HP], e: [S.a, 0, MID, -HP], s: [0, 0, S.back, Math.PI] }[w]); f(); B.pop(); };
const lamp = (B, x, y) => { B.box(x - .11, x + .11, y - .20, y + .20, 0, .05, STEEL()); B.box(x - .07, x + .07, y - .15, y + .15, .05, .15, { c: 0xffd98a, e: .97, ink: .008 }); for (const v of [-.08, .03]) B.box(x - .09, x + .09, y + v, y + v + .02, .04, .17, STEEL({ ink: .004 })); };
const gift = (B, x, y, s, c, r) => { B.box(x - s, x + s, y, y + s * 1.5, .06, .06 + s * 1.7, paint(c)); B.box(x - s * .2, x + s * .2, y, y + s * 1.52, .055, .065 + s * 1.7, paint(r, { ink: .004 })); };
// what each kind of piece has on its walls. One should be able to read them for a blink: that is what makes it fast
const KIND = [
  // a lamp, the pipes, a boarded-up door nobody has used since
  B => { on(B, 'n', () => { lamp(B, -1.35, 3.9); B.box(-.62, .62, .50, 2.62, 0, .05, { c: 0x141b19, ink: .014 }); for (const [y, r] of [[.75, .03], [1.32, -.05], [1.86, .04], [2.35, -.02]]) { B.push(0, y, .08, 0, r); B.box(-.80, .80, -.13, .13, -.03, .03, PLANK()); for (const x of [-.68, .68]) bolt(B, x, 0, .035, .02); B.pop(); } }); on(B, 'e', () => { for (const x of [-.9, -.62]) B.pipe([[x, 0, .12], [x, TILE, .12]], .07, metal(0x8a4f32, { ink: 0, hull: 1 }), 8); }); on(B, 'w', () => gift(B, .7, 2.52, .17, 0xa8382c, 0xd9c48c)); },
  // a shelf with what once fell down here, a lamp
  B => { on(B, 'n', () => { B.box(-.2, 1.7, 2.0, 2.08, 0, .30, PLANK(0x6b4a30)); for (const x of [0, 1.5]) B.box(x - .04, x + .04, 1.7, 2.0, 0, .22, STEEL()); B.push(0, 0, -.02); gift(B, .2, 2.08, .16, 0x4d6f66, 0xc8963c); gift(B, .62, 2.08, .12, 0xc8963c, 0xa8382c); gift(B, 1.2, 2.08, .19, 0xa8382c, 0xe8dcb8); B.pop(); lamp(B, .2, 4.35); }); on(B, 'e', () => { for (const x of [-.9, -.62]) B.pipe([[x, 0, .12], [x, TILE, .12]], .07, metal(0x8a4f32, { ink: 0, hull: 1 }), 8); cyl(B, -.62, 3.0, .12, .13, .16, metal(0xb98d3c)); }); on(B, 'w', () => { lamp(B, -.5, 1.4); }); },
  // a hole where the roots come through, ice under it
  B => { on(B, 'n', () => { lamp(B, 1.2, 1.2); const p = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.283, r = [.62, .48, .70, .55, .66, .44, .60, .72, .5, .62, .5][i]; return [-.75 + Math.cos(a) * r, 3.35 + Math.sin(a) * r * .8, .012]; }); B.poly(p, { c: 0x17110c, ink: .02 }); for (const [x, y, u, v, w] of [[-1.2, 3.6, -1.5, 2.2, .06], [-.9, 3.3, -.8, 1.9, .075], [-.5, 3.4, -.1, 2.3, .05], [-.7, 3.6, -.45, 2.0, .035]]) B.path([[x, y, .03], [(x + u) / 2 + .10, (y + v) / 2, .16], [u, v, .06]], w, 0x4a3322, .012); for (const [x, l] of [[-1.05, .5], [-.86, .8], [-.66, .42], [-.4, .62]]) B.poly([[x - .07, 2.86, .05], [x, 2.86 - l, .05], [x + .07, 2.86, .05]], { c: 0xb5dcd3, e: .5, ink: .008 }); }); on(B, 'w', () => { B.pipe([[.8, 0, .10], [.8, TILE, .10]], .05, metal(0x6d776f, { ink: 0, hull: 1 }), 8); }); on(B, 'e', () => gift(B, -.4, 1.5, .15, 0x4d6f66, 0xd9c48c)); },
];
function tile(P, o) {
  const B = P.part('walls', { mat: 'stone', hp: 9999 }), M = P.part('things', { mat: 'metal', hp: 9999 }), half = D / 2;
  for (const w of ['n', 's']) on(B, w, () => { B.quad([-S.a, 0, 0], [S.a, 0, 0], [S.a, TILE, 0], [-S.a, TILE, 0], BRICK); B.box(-S.a, S.a, 0, .30, 0, .07, SOOT); }); for (const w of ['w', 'e']) on(B, w, () => { B.quad([-half, 0, 0], [half, 0, 0], [half, TILE, 0], [-half, TILE, 0], BRICK); B.box(-half, half, 0, .30, 0, .07, SOOT); });
  // iron all round at every joint, the two guides the platform runs on, their bolts
  for (const w of ['n', 's']) on(M, w, () => M.box(-S.a, S.a, TILE - .14, TILE, 0, .10, STEEL())); for (const s of [-1, 1]) { M.box(s * S.a - (s > 0 ? .20 : 0), s * S.a + (s > 0 ? 0 : .20), 0, TILE, -.10, .10, STEEL()); for (let y = .45; y < TILE; y += .91) M.box(s * (S.a - .21) - .015, s * (S.a - .21) + .015, y - .06, y + .06, -.13, .13, metal(0x343d39, { ink: .006 })); }
  KIND[o.kind || 0](M); return null;
}
// the edge of the hole: as thick as the floor, dark below it, so that nobody sees how thin a garage is
function mouth(P) { const B = P.part('edge', { mat: 'stone', hp: 9999 }), { a, b } = HOLE, C = { c: 0x4d5a57, t: 'paint', ink: .012 }, h = .30; B.box(-S.a, -a, 0, h - .004, S.front, S.back, C); B.box(a, S.a, 0, h - .004, S.front, S.back, C); B.box(-a, a, 0, h - .004, S.front, -b, C); B.box(-a, a, 0, h - .004, b, S.back, C); return null; }
// y = 0 is where the piece of floor lies on it
function iron(P) {
  const { a, b, rail: h } = IRON, L = P.part('plate', { mat: 'metal', hp: 9999 }), R = P.part('rail', { mat: 'metal', hp: 9999 }), W = P.part('ropes', { mat: 'metal', hp: 9999 }), y1 = THICK - .012, F = metal(0x5b635c, { ink: .014 });
  L.box(-a, a, -.12, 0, -b, b, F); for (const s of [-1, 1]) L.box(s > 0 ? HOLE.a + .004 : -a, s > 0 ? a : -HOLE.a - .004, 0, y1, -b, b, F); for (const s of [-1, 1]) L.box(-HOLE.a, HOLE.a, 0, y1, s > 0 ? HOLE.b + .004 : -b, s > 0 ? b : -HOLE.b - .004, F);
  for (let i = 0; i < 12; i++) L.poly([[-a + .13 + i * .35, y1 - .01, -b - .003], [-a + .30 + i * .35, y1 - .01, -b - .003], [-a + .17 + i * .35, -.11, -b - .003], [-a + i * .35, -.11, -b - .003]], { c: 0xc79a30, ink: 0 });
  // the shoes that run on the guides
  for (const s of [-1, 1]) L.box(s > 0 ? a - .06 : -a - .10, s > 0 ? a + .10 : -a + .06, -.05, .34, -.20, .20, metal(0x3a433f, { ink: .012 }));
  const bar = (p, r = .032) => R.pipe(p, r, paint(0x9a3326, { ink: 0, hull: 1 }), 7), y = y1; for (const s of [-1, 1]) { const x = s * (a - .06); bar([[x, y, -b + .1], [x, y + h, -b + .1], [x, y + h, b - .05], [x, y, b - .05]]); bar([[x, y + h / 2, -b + .1], [x, y + h / 2, b - .05]], .022); bar([[x, y, 0], [x, y + h, 0]], .022); bar([[x, y + h, -b + .1], [s * 1.2, y + h, -b + .1], [s * 1.2, y, -b + .1]]); bar([[x, y + h / 2, -b + .1], [s * 1.2, y + h / 2, -b + .1]], .022); }
  // four ropes, one metre long: ride.js pulls them as long as the way up is
  for (const s of [-1, 1]) for (const q of [-b + .22, b - .16]) W.seg([s * (a - .16), 0, q], [s * (a - .16), 1, q], .055, 0x12181a, 0); return null;
}
const lit = (cell, lights, ambient, self = .42) => A => indoors(A, { cells: [cell], lights, ambient, self, max: 1.1, split: ['walls'] });
const LAMPS = [[[-1.35, 3.9, S.front + .5]], [[.2, 4.35, S.front + .5], [-S.a + .5, 1.4, MID + .5]], [[1.2, 1.2, S.front + .5]]];
export default {
  title: 'The way down from the garage',
  sounds: { one: { li_click: ['hm_switch'], li_jolt: ['imp_metal_hit_03.jxa', 'imp_metal_hit_04.jxa'], li_creak: ['hm_creak_1', 'hm_creak_2'], li_chain: ['st_chain'], li_ratchet: ['st_ratchet'], li_brake: ['ca_rail'], li_land: ['imp_metal_hit_01.jxa', 'imp_metal_hit_02.jxa'], li_thud: ['st_bag_1', 'st_bag_2'], li_go: ['mech_lift_down.jxa'], li_up: ['mech_lift_up.jxa'], li_rail: ['sw_metal_1.jxa', 'sw_metal_2.jxa'] }, loop: { li_wind: ['bd_wind_loop', 2], li_roll: ['di_bearing', 1.7] } },
  items: [
    { id: 'tile', name: 'A piece of the shaft', tags: ['part'], size: [S.a * 2, TILE, D], build: (P, o) => { tile(P, o); return { ready: lit({ x0: -S.a, x1: S.a, y1: TILE + 1, z0: S.front, z1: S.back }, LAMPS[o.kind || 0].map(at => ({ at, reach: 1.7, color: [2.5, 1.55, .62] })), [.30, .33, .31]) }; } },
    { id: 'mouth', name: 'The edge of the hole', tags: ['part'], size: [S.a * 2, .3, D], build: P => { mouth(P); return { ready: lit({ x0: -4, x1: 4, y1: 3, z0: -4, z1: 4 }, [], [.55, .55, .50]) }; } },
    { id: 'iron', name: 'What the floor lies on', tags: ['part'], size: [IRON.a * 2, 1.3, IRON.b * 2], build: P => { iron(P); return { ready: lit({ x0: -4, x1: 4, y1: 9, z0: -4, z1: 4 }, [{ at: [-1.2, 1.7, -1.1], reach: 2, color: [2.0, 1.25, .5] }], [.42, .43, .40]) }; } },
  ],
};
