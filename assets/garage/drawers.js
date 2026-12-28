// The two drawers under his workbench (docs/MORBID.md, THE HATS): on the left screws, on the right forty-six little green hats. What happens with them: hats.js.
// Parts: dr_frame (stands still), dr_a and dr_b (move along x, 0 = shut), dr_a_in and dr_b_in (what lies in them, only drawn while open), dr_46 (the last hat, a part of its own), dr_skate and dr_file (what Nick is at in the vise).
import { T, INK, rnd, cyl, ball } from '../home/lib.js';
import { ROOM } from './plan.js';
// face: x of the fronts; z: middle of each; w, h: size of a front; y: its middle; deep: how far the box goes in; pull: how far it comes out; bar: how far the handle stands off, how long it is
export const DRAWER = { face: ROOM.x1 - .70, z: [3.02, 3.49], w: .45, h: .165, y: .748, deep: .42, pull: .30, bar: [.045, .15] };
// HATS: three rows, from the back wall of the drawer to its front. The last row is not full: there is room for two more. lean: how far they lean back (radians)
export const HATS = { rows: [-.140, 0, .140], n: [16, 16, 14], back: .378, gap: [.0228, .0228, .0228], floor: -.066, lean: .62, size: [1.30, 1.12, 1], burnt: 31, bitten: 39 };
export const slot = i => { let r = 0, k = i - 1; while (k >= HATS.n[r]) k -= HATS.n[r++]; return [HATS.back - k * HATS.gap[r], HATS.floor, HATS.rows[r], k >= HATS.n[r] - 1]; };
// each lies a little otherwise than its neighbour
const off = i => (i * .618) % 1 - .5;
export const lie = i => { const [x, y, z] = slot(i), j = off(i); return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(-HATS.lean, -HP + j * .06, j * .05, 'YXZ')), new T.Vector3(...HATS.size)); };
// NICK'S WORK at the vise meanwhile: a skate in the jaws, a file in his right hand. at: middle of its handle at rest [x, y, z] in the room; way: how far it goes to and fro
export const FILE = { at: [4.10, 1.170, 3.985], way: .075, len: .30 };
const HP = Math.PI / 2, wood = (c, o) => ({ c, t: 'wood', ink: .010, ...o }), metal = (c, o) => ({ c, t: 'metal', ...o }), OLIVE = 0x68712c, CUFF = 0x7d8638, DARK = 0x3a4220, BRASS = 0xd8a840;
// one folded hat: its opening looks up, the brim lies over like a cuff, the end with the bell is laid across its corner. Only the first one of a row shows more than its upper edge
function folded(B, i) {
  const burnt = i === HATS.burnt, bit = i === HATS.bitten, j = off(i), front = slot(i)[3], k = 1 + j * .24, tone = c => [16, 8, 0].reduce((s, b) => s | Math.min(255, Math.round((c >> b & 255) * k)) << b, 0), cloth = { c: burnt ? 0x3d3420 : tone(OLIVE), t: 'cloth', ink: 0 }, cuff = { c: burnt ? 0x2a2417 : tone(CUFF), t: 'cloth', ink: .0030 }, w = .049;
  B.push(); B.m.multiply(lie(i));
  // the inside of the opening, higher at the back; the bitten one has a piece less, tooth by tooth
  const top = bit ? [[w, .070], [w, .094], [.040, .098], [.034, .084], [.027, .087], [.022, .072], [.012, .077], [.007, .095], [-.012, .104], [-.040, .100], [-w, .090]] : burnt ? [[w, .070], [w, .086], [.038, .097], [.030, .088], [.020, .100], [.006, .094], [-.008, .104], [-.030, .099], [-w, .090]] : [[w, .070], [w, .090], [.032, .104], [-.032, .104], [-w, .090]];
  B.poly([[-w, .050, -.004], [w, .050, -.004], ...top.map(([a, b]) => [a, b, -.006])], { c: burnt ? 0x12100b : DARK, t: 'cloth', ink: .0036 });
  if (front) B.box(-w, w, 0, .058, -.002, .015, { ...cloth, ink: .0035 });
  if (bit) { B.box(-w - .002, .006, .054, .070, -.002, .018, cuff); B.box(.036, w + .002, .056, .068, -.002, .017, cuff); } else B.box(-w - .002, w + .002, .054, .071, -.002, .018, cuff);
  if (front && !burnt) { B.seg([-.030, .010, .0155], [-.022, .048, .0155], .003, INK, 0); B.seg([.010, .036, .0155], [.022, .006, .0155], .0024, INK, 0); B.quad([-.012, .012, .0158], [.008, .010, .0158], [.009, .030, .0158], [-.010, .032, .0158], { c: 0xb58a3a, t: 'cloth', ink: .0022 }); }
  if (burnt) B.poly([[-.020, .054, .0186], [.030, .054, .0186], [.022, .066, .0186], [.004, .061, .0186], [-.012, .068, .0186]], { c: 0x9a5426, ink: 0 });
  // the end with its bell, over the corner of the cuff
  B.poly([[.050, .060, .0190], [.047, .092, .0060], [.020, .070, .0190]], { c: burnt ? 0x2a2417 : tone(0x59622a), t: 'cloth', ink: .0026 }); { const c = burnt ? 0x5d4a24 : BRASS, r = .0088, x = .046, y = .088, z = .010, P0 = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]]; for (let q = 0; q < 4; q++) { const a = P0[q], b = P0[(q + 1) % 4], at = ([p, , o]) => [x + p, y, z + o]; B.poly([at(b), at(a), [x, y + r, z]].reverse(), { c, t: 'metal', gloss: 1, ink: 0 }); } B.seg([x - r, y, z + .002], [x + r, y, z + .002], .0026, INK, 0); }
  B.pop();
}
export function drawers(P) {
  const D = DRAWER, R = rnd(46), X = D.face, y0 = D.y - D.h / 2, y1 = D.y + D.h / 2, z0 = D.z[0] - D.w / 2 - .018, z1 = D.z[1] + D.w / 2 + .018, mid = (D.z[0] + D.z[1]) / 2, F = P.part('dr_frame', { mat: 'wood' }), W = 0x7d5533;
  // the frame hangs under the bench: two cheeks, one board between, one below; inside it is dark
  for (const [a, b] of [[z0 - .012, z0 + .010], [mid - .009, mid + .009], [z1 - .010, z1 + .012]]) F.box(X + .004, X + .46, y0 - .012, .842, a, b, wood(W)); F.box(X + .004, X + .46, y0 - .026, y0 - .006, z0 - .012, z1 + .012, wood(W)); F.box(X + .004, X + .03, y1 + .003, .842, z0, z1, wood(W)); F.quad([X + .455, y0, z0], [X + .455, y0, z1], [X + .455, y1, z1], [X + .455, y1, z0], { c: 0x1c1a12, ink: 0 });
  // two more ways to hold it to the top: iron angles with screws
  for (const z of [z0 - .013, z1 + .013]) { F.box(X + .02, X + .06, .70, .84, z - .003, z + .003, metal(0x5f665d, { ink: .005 })); }
  for (const [i, n] of [[0, 'dr_a'], [1, 'dr_b']]) { const B = P.part(n, { at: [X, D.y, D.z[i]], mat: 'wood' }), h = D.h / 2, w = D.w / 2, c = i ? 0x9a6a44 : 0xa8723f;
    B.box(-.020, 0, -h, h, -w, w, { ...wood(c), ink: .012 }); /* a field in the front, worn pale round the handle, one old stain */ B.box(-.0235, -.019, -h + .024, h - .024, -w + .026, w - .026, wood(i ? 0x8a5c38 : 0x965f33, { ink: .006 })); B.poly([[-.0240, -.030, -.10], [-.0240, -.034, .09], [-.0240, .006, .115], [-.0240, .038, .06], [-.0240, .036, -.07], [-.0240, .004, -.12]], { c: 0xb8875a, t: 'wood', ink: 0 }); for (const [a, b, s] of [[-.17, .035, .016], [.16, -.03, .012]]) B.seg([-.0243, b - s, a], [-.0243, b + s, a + .02], .004, 0x4a3320, 0);
    // the bar and its two feet; a card in a brass frame, nothing on it
    cyl(B, -.020 - D.bar[0], 0, -D.bar[1] / 2, .0095, D.bar[1], { ...metal(BRASS, { ink: .004 }), rx: HP, seg: 8 }); for (const z of [-.055, .055]) B.box(-.020 - D.bar[0], -.020, -.007, .007, z - .008, z + .008, metal(0x9a7430, { ink: .004 })); B.box(-.0275, -.0235, .034, .060, -.042, .042, metal(BRASS, { ink: .004 })); B.box(-.0290, -.0265, .038, .056, -.036, .036, { c: 0xd6c69a, t: 'none', ink: 0 });
    // the box behind it
    const side = wood(0x8f6440, { ink: .006 }), t = .010; B.box(0, D.deep, -h + .010, h - .028, -w + .012, -w + .012 + t, side); B.box(0, D.deep, -h + .010, h - .028, w - .012 - t, w - .012, side); B.box(D.deep - t, D.deep, -h + .010, h - .028, -w + .012, w - .012, side); B.box(0, D.deep, -h + .008, -h + .016, -w + .012, w - .012, wood(0x6e4c30, { ink: 0 })); }
  // ---- screws, sorted once, long ago: three sections, some have moved
  { const B = P.part('dr_a_in', { parent: 'dr_a', mat: 'wood' }), f = -D.h / 2 + .017; for (const x of [.14, .275]) B.box(x - .004, x + .004, f, f + .075, -D.w / 2 + .022, D.w / 2 - .022, wood(0x8f6440, { ink: .005 })); B.box(.004, .136, f, f + .07, .012, .020, wood(0x8f6440, { ink: .005 }));
    const lots = [[.01, .13, -.19, .005, 0xb4b8a8, 26, .034], [.01, .13, .028, .19, 0xb98d3c, 22, .026], [.15, .268, -.19, .19, 0x8c9088, 34, .046], [.285, .405, -.19, .19, 0x7a5238, 26, .040]];
    for (const [xa, xb, za, zb, c, n, l] of lots) { B.poly([[xa, f + .006, zb], [xb, f + .006, zb], [xb, f + .006, za], [xa, f + .006, za]], { c: 0x3a3022, ink: 0 }); for (let i = 0; i < n; i++) { const a = R() * 6.28, x = xa + .012 + R() * (xb - xa - .024), z = za + .014 + R() * (zb - za - .028), y = f + .012 + R() * .022, dx = Math.cos(a) * l / 2, dz = Math.sin(a) * l / 2; B.seg([x - dx, y, z - dz], [x + dx, y + .006, z + dz], .0075, INK, 0); B.seg([x - dx, y + .003, z - dz], [x + dx, y + .009, z + dz], .0046, c, 0); B.push(x + dx, y + .010, z + dz, 0, 0, 0); B.poly(Array.from({ length: 6 }, (_, k) => [Math.cos(-k * 1.047) * .0062, 0, Math.sin(-k * 1.047) * .0062]), { c, t: 'metal', ink: .0018 }); B.pop(); } }
    // one half of a pair of scissors and a cookie somebody meant to come back for
    B.push(.075, f + .034, -.10, .7); B.poly([[-.06, 0, .004], [.02, 0, .010], [.02, 0, -.006]], { c: 0xa9ada0, t: 'metal', ink: .003 }); B.pop(); cyl(B, .33, f + .030, .10, .030, .010, { c: 0xa8703a, seg: 10, ink: .004 }); }
  // ---- the hats
  { const B = P.part('dr_b_in', { parent: 'dr_b', mat: 'cloth' }); B.poly([[.006, HATS.floor + .001, .19], [.404, HATS.floor + .001, .19], [.404, HATS.floor + .001, -.19], [.006, HATS.floor + .001, -.19]], { c: 0xc9b98c, t: 'cloth', ink: 0 }); /* clean paper under them, its edge turned up in front */ B.quad([.008, HATS.floor, -.19], [.008, HATS.floor, .19], [.002, HATS.floor + .022, .188], [.002, HATS.floor + .018, -.188], { c: 0xd8caa0, t: 'cloth', ink: .003 }); for (let i = 1; i < 46; i++) folded(B, i); folded(P.part('dr_46', { parent: 'dr_b', mat: 'cloth' }), 46); }
  // ---- in the vise: a skate upside down, its blade up; and the file
  { const B = P.part('dr_skate', { at: [4.40, 1.075, 3.98], mat: 'wood' }); B.box(-.10, .10, .062, .078, -.004, .004, metal(0xb9beb2, { ink: .005, gloss: 1 })); for (const x of [-.055, .055]) B.box(x - .010, x + .010, -.01, .064, -.005, .005, metal(0x8c9088, { ink: .005 })); B.seg([-.10, .078, 0], [-.122, .060, 0], .010, INK, 0); B.seg([-.10, .076, .001], [-.120, .060, .001], .006, 0xb9beb2, 0); B.box(-.075, .075, -.025, .004, -.020, .020, wood(0x8f4a30, { ink: .006 })); }
  { const B = P.part('dr_file', { at: FILE.at, mat: 'metal' }); cyl(B, -.055, 0, 0, .0135, .11, { ...wood(0xb0502c, { ink: .004 }), rz: -HP, seg: 7 }); B.box(.054, .066, -.009, .009, -.009, .009, metal(BRASS, { ink: .003 })); B.box(.066, FILE.len, -.0045, .0045, -.0125, .0125, metal(0x83897e, { ink: .005 })); for (let i = 0; i < 7; i++) B.seg([.085 + i * .028, .0050, -.010], [.100 + i * .028, .0050, .010], .0022, 0x4a4e46, 0); }
  return {};
}
