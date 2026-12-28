// THE COVERED BRIDGE at the west end of Play Street: the way out of the town. A long red shed over the road with a bend in it, so that from neither end one sees out at the other. In the bend the town is changed for the back country (outside.js).
//   way(s) = { x, z, dx, dz }: s metres from its mouth in the town;  along(x, z) = { s, u }: how far in, how far beside the middle (+ = the inside of the bend);  bridge(M) = { root, solids, bulbs }
import * as T from 'three';
import { Build } from '../corner/build.js';
// at: its mouth in the town, it runs to -x from there; straight: metres before and after the bend; round: how wide the bend is, turn: how far it turns (towards +z); half: from the middle to the walls, high: the walls, ridge: the roof; bulb: a lamp every so many metres
export const BRIDGE = { at: [-101.2, -61], straight: [13, 13], round: 26, turn: Math.atan(.5), half: 3.5, high: 3.7, ridge: 5.7, bulb: 4.3 };
const [X0, Z0] = BRIDGE.at, [L1, L2] = BRIDGE.straight, R = BRIDGE.round, A = BRIDGE.turn, CX = X0 - L1, CZ = Z0 + R, EX = CX - R * Math.sin(A), EZ = CZ - R * Math.cos(A), DX = -Math.cos(A), DZ = Math.sin(A);
export const LONG = L1 + R * A + L2, MID = L1 + R * A / 2;
export const way = s => { if (s < L1) return { x: X0 - s, z: Z0, dx: -1, dz: 0 }; if (s < L1 + R * A) { const a = (s - L1) / R; return { x: CX - R * Math.sin(a), z: CZ - R * Math.cos(a), dx: -Math.cos(a), dz: Math.sin(a) }; } const k = s - L1 - R * A; return { x: EX + DX * k, z: EZ + DZ * k, dx: DX, dz: DZ }; };
export const along = (x, z) => { if (x >= CX) return { s: X0 - x, u: z - Z0 }; const a = Math.atan2(CX - x, CZ - z); if (a <= A && z < CZ) return { s: L1 + R * a, u: R - Math.hypot(x - CX, z - CZ) }; return { s: L1 + R * A + (x - EX) * DX + (z - EZ) * DZ, u: (x - EX) * DZ - (z - EZ) * DX }; };
const RED = { c: 0x8c3b2c, t: 'siding', ink: .012 }, IN = { c: 0x5d4431, t: 'siding', ink: 0 }, BEAM = { c: 0x6f4d33, t: 'wood', ink: .012 }, FLOOR = { c: 0x6a5038, t: 'wood', ink: 0 }, PALE = { c: 0xd8cfb4, t: 'paint', ink: .014 }, SNOW = { c: 0xcdc3a6, snow: 2, ink: 0 }, DARK = { c: 0x4a3526, t: 'wood', ink: 0 };
export function bridge(M) {
  const root = new T.Group(), solids = [], bulbs = [], { half: w, high: h, ridge: top } = BRIDGE, n = Math.round(LONG / 2.1), l = LONG / n; root.name = 'bridge'; root.userData.keep = true;
  // in two halves, so that only one is drawn when he stands in the bend
  for (const part of [0, 1]) { const B = new Build(), from = part ? n >> 1 : 0, to = part ? n : n >> 1;
    for (let i = from; i < to; i++) { const p = way((i + .5) * l), e = l / 2 + .07; B.push(p.x, 0, p.z, Math.atan2(p.dx, p.dz));
      // floor: boards across; one is newer than the others
      for (let k = 0; k < 4; k++) { const z = -l / 2 + k * l / 4; B.box(-w, w, -.12, .035 + ((i * 7 + k * 3) % 5) * .004, z + .012, z + l / 4 - .012, (i * 4 + k) % 11 === 5 ? { ...FLOOR, c: 0x94714c } : { ...FLOOR, c: (i + k) % 3 ? 0x6a5038 : 0x5e4632 }); }
      for (const q of [-1, 1]) { const a = q * w, b = q * (w + .14); B.box(Math.min(a, b), Math.max(a, b), -.5, h, -e, e, RED); const i0 = q * (w - .015); q > 0 ? B.quad([i0, 0, e], [i0, 0, -e], [i0, h, -e], [i0, h, e], IN) : B.quad([i0, 0, -e], [i0, 0, e], [i0, h, e], [i0, h, -e], IN);
        // the frame inside: a post, a slanting beam the other way each time, a rail at the height of a bumper
        B.box(q * (w - .24), q * (w - .02), 0, h, -l / 2 - .1, -l / 2 + .1, BEAM); const s = i % 2 ? 1 : -1; B.pipe([[q * (w - .12), .3, -s * l / 2], [q * (w - .12), h - .2, s * l / 2]], .085, { ...DARK, hull: 1 }, 4); B.box(q * (w - .16), q * (w - .02), .62, .84, -e, e, { ...BEAM, ink: 0 });
        // the roof: snow above, boards below, the edge
        const o = q * (w + .55), y = h - .28; q > 0 ? B.quad([o, y, e], [o, y, -e], [0, top, -e], [0, top, e], SNOW) : B.quad([o, y, -e], [o, y, e], [0, top, e], [0, top, -e], SNOW); q > 0 ? B.quad([o, y - .16, -e], [o, y - .16, e], [0, top - .2, e], [0, top - .2, -e], DARK) : B.quad([o, y - .16, e], [o, y - .16, -e], [0, top - .2, -e], [0, top - .2, e], DARK); B.box(Math.min(o, o - q * .07), Math.max(o, o - q * .07), y - .24, y + .03, -e, e, { ...BEAM, ink: 0 });
        const c = way((i + .5) * l), yaw = Math.atan2(c.dx, c.dz); solids.push({ x: c.x - c.dz * -q * 0 + Math.cos(yaw) * q * (w + .1), z: c.z - Math.sin(yaw) * q * (w + .1), hx: .2, hz: l / 2 + .12, yaw, y0: -1, y1: h, n: 'bridge' }); }
      B.box(-w, w, h - .26, h - .04, -l / 2 - .1, -l / 2 + .1, BEAM); B.box(-.1, .1, top - .42, top - .2, -e, e, { ...DARK }); B.pop(); }
    // its mouth: a gable with a pale edge, a stout frame
    { const s = part ? LONG : 0, p = way(s), out = part ? 1 : -1; B.push(p.x, 0, p.z, Math.atan2(p.dx * out, p.dz * out)); const z = .05, a = w + .55, y = h - .28; B.poly([[-w - .14, h - .35, z], [w + .14, h - .35, z], [w + .14, h - .02, z], [0, top - .12, z], [-w - .14, h - .02, z]], RED); B.poly([[w + .14, h - .35, z - .1], [-w - .14, h - .35, z - .1], [-w - .14, h - .02, z - .1], [0, top - .12, z - .1], [w + .14, h - .02, z - .1]], IN);
      for (const q of [-1, 1]) { B.box(q > 0 ? w - .02 : -w - .3, q > 0 ? w + .3 : -w + .02, -.4, h - .2, -.1, .16, PALE); B.pipe([[q * a, y - .08, .12], [0, top - .02, .12]], .13, { ...PALE, hull: 1 }, 4); B.cap([q * (a + .05), y + .06, .06], [0, top + .1, .06], .34, .2, { drip: .5 }); B.pipe([[q * (w - .02), h - 1.25, .04], [q * (w - 1.1), h - .32, .04]], .09, { ...PALE, hull: 1 }, 4); }
      B.box(-w - .2, w + .2, h - .46, h - .22, -.06, .18, PALE); B.box(-.2, .2, h - .02, h + .62, .08, .13, { c: 0x2b2019, ink: .014 }); B.lump(-w - .9, 0, .2, .9, .5, .8, 31 + part, 9); B.lump(w + .95, 0, .1, 1.0, .55, .9, 41 + part, 9); B.pop(); }
    for (const m of B.meshes(M)) if (m.geometry.attributes.position?.count) { m.userData.noShadow = true; root.add(m); } }
  // bulbs on a wire along the ridge
  { const B = new Build(); for (let s = 2.4; s < LONG - 1; s += BRIDGE.bulb) { const p = way(s), y = h - .55; B.pipe([[p.x, h - .2, p.z], [p.x, y + .1, p.z]], .012, { c: 0x1c1712, ink: 0 }, 3); B.box(p.x - .035, p.x + .035, y + .04, y + .12, p.z - .035, p.z + .035, { c: 0x2b2019, ink: 0 }); B.lump(p.x, y - .02, p.z, .07, .085, .07, 1, 7); bulbs.push([p.x, y, p.z, s]); B.box(p.x - .05, p.x + .05, y - .07, y + .04, p.z - .05, p.z + .05, { c: 0xffdf9a, e: 1, ink: .01 }); } for (const m of B.meshes(M)) if (m.geometry.attributes.position?.count) { m.userData.noShadow = true; root.add(m); } }
  return { root, solids, bulbs };
}
