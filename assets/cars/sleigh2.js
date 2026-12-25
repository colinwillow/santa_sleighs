// The second sleigh (?sleigh=2): small, old, shabby and harmless. One sweep from the scrolls at the back into a long swan neck with a bell; a worn-out armchair in the middle.
// Nothing gives away what is in it but a hatch in the back with a crooked latch. Same calls as sleigh.js (parts, acts, spots, air), so everything that flies the first one flies this one.
import * as T from 'three';
import { INK } from '../../pieces/corner/build.js';
import { PL, V, clamp, mix, arc, skin, ribbon, cylX, cylZ, cylY, ball, discZ, turn, tube, bolts } from './rig.js';
import { LIFT } from './sleigh.js';
const red = { c: 0x8f3529, t: 'cloth' }, brass = { c: 0xbb8829, t: 'cloth' }, iron = { c: 0x77725f, t: 'metal', e: .20 }, wood = { c: 0x7d5434, t: 'planks' }, hide = { c: 0x6d4430, t: 'cloth' }, dark = { c: 0x1a1f1a, ink: 0 }, S2 = [1, -1];
// ---- the hull: at every station a foot (z, y), a rim (z, y) and half a width. Behind it is a boat, in front it runs out into the neck and curls over
const ST = [
  [-1.24, .72, -1.74, 1.78, .60], [-1.06, .57, -1.42, 1.53, .65], [-.80, .47, -1.05, 1.33, .69], [-.45, .42, -.62, 1.19, .71], [-.05, .40, -.12, 1.05, .71], [.35, .41, .34, .97, .69], [.75, .46, .78, .99, .62],
  [1.10, .60, 1.10, 1.08, .47], [1.40, .84, 1.38, 1.20, .30], [1.62, 1.14, 1.55, 1.42, .18], [1.77, 1.46, 1.66, 1.68, .12], [1.94, 1.76, 1.79, 1.93, .09], [2.16, 1.90, 2.06, 2.12, .078], [2.38, 1.87, 2.38, 2.09, .068], [2.49, 1.74, 2.64, 1.88, .058], [2.45, 1.62, 2.62, 1.62, .046], [2.36, 1.60, 2.44, 1.48, .03]];
const N = 40, curve = a => new T.CatmullRomCurve3(ST.map(s => V(...a.map(i => i < 0 ? 0 : s[i])))), FOOT = curve([0, 1, -1]), RIM = curve([2, 3, 4]), at = i => { const a = FOOT.getPoint(i / N), b = RIM.getPoint(i / N); return { z0: a.x, y0: a.y, z1: b.x, y1: b.y, w: b.z }; }, H = Array.from({ length: N + 1 }, (_, i) => at(i));
// across: how wide (of w) at which height between foot and rim
const ACR = [[0, 0], [.60, .0], [.86, .16], [.98, .42], [1.0, .72], [.97, 1]], RING = [...ACR.slice(1).reverse().map(([x, y]) => [-x, y]), ...ACR], hull = (i, j, d = 0) => { const s = H[i], [x, y] = RING[j]; return [x * (s.w - d), mix(s.y0, s.y1, y) + d * (y < .1 ? 1 : 0), mix(s.z0, s.z1, y)]; };
// a point on the side at z of the rim's own row: i may be a fraction, y 0..1
const side = (s, i, y, u = .006) => { const a = Math.floor(clamp(i, 0, N - 1)), f = i - a, A = H[a], B = H[a + 1], w = mix(A.w, B.w, f), k = ACR.findIndex(q => q[1] >= y && q[0] > 0.7), p = ACR[Math.max(2, k)], o = ACR[Math.max(1, k - 1)], x = mix(o[0], p[0], clamp((y - o[1]) / Math.max(.01, p[1] - o[1]))); return [s * (x * w + u), mix(mix(A.y0, A.y1, y), mix(B.y0, B.y1, y), f), mix(mix(A.z0, A.z1, y), mix(B.z0, B.z1, y), f)]; };
const DECK = 20;
function body(B) {
  const L = RING.length - 1; skin(B, N, L, (i, j) => hull(i, j), { ...red, hull: 1 }); skin(B, DECK, L, (i, j) => hull(i, j, .035), { ...wood, flip: 1 });
  // the neck and the little deck before his feet are closed on top
  skin(B, N - DECK + 2, 2, (i, j) => { const s = H[i + DECK - 2]; return [(j - 1) * s.w * .97, s.y1 + (j === 1 ? .035 * s.w / .5 : 0), s.z1]; }, { ...red, c: 0x7c2e25, flip: 1 }); { const s = H[N], p = RING.map((_, j) => hull(N, j)); B.poly(p.slice(1, -1), { ...red, ink: 0 }); }
  // ink where the shape turns, seams of the planks, a worn gold line
  for (const s of S2) { for (const y of [.42, .72]) B.path(Array.from({ length: 28 }, (_, i) => side(s, i, y, .003)), y === .42 ? .010 : .008, INK, .002); B.path(Array.from({ length: 33 }, (_, i) => side(s, 1 + i, .86, .007)), .020, 0xc79a3c, 0); B.path(H.map((_, i) => hull(i, s > 0 ? L - 4 : 4)), .013, INK, .002); }
  // back wall: planks between the two sides, a brass rim over it
  const b = H[0], back = (u, v, d = 0) => { const y = mix(b.y0, b.y1 + .10 * (1 - (2 * u - 1) ** 2), v), z = mix(b.z0, b.z1, v), w = b.w * (v < .16 ? mix(.60, .86, v / .16) : v < .42 ? mix(.86, .98, (v - .16) / .26) : 1); return [(2 * u - 1) * w, y, z - d]; };
  skin(B, 6, 5, (i, j) => back(i / 6, j / 5), { ...red, c: 0x86321f }); skin(B, 6, 5, (i, j) => back(i / 6, j / 5, -.035), { ...wood, flip: 1 }); for (const u of [.2, .4, .6, .8]) B.path([0, .25, .5, .75, 1].map(v => back(u, v, .004)), .008); tube(B, Array.from({ length: 9 }, (_, i) => back(i / 8, 1, .0)), .034, { ...brass, ink: 0 }, 6);
  // the rail: one line over the whole sleigh, rolled up behind the back
  for (const s of S2) { const rim = H.slice(0, 31).map(q => [s * q.w * .97, q.y1 + .012, q.z1]), c0 = rim[0], roll = Array.from({ length: 13 }, (_, i) => { const a = .62 + i / 12 * 5.6, r = .17 * (1 - i / 12 * .62); return [c0[0], c0[1] - .135 + Math.sin(a) * r * 1.0 + .036, c0[2] - .137 - Math.cos(a) * -r]; }).reverse(); tube(B, [...roll, ...rim], .033, { ...brass, hull: 1, r2: .015 }, 6); ball(B, c0[0], c0[1] - .10, c0[2] - .137, .05, .05, .05, { ...brass, ink: 0 }, 7, 5); }
  // floor and what his feet stand against
  B.box(-.60, .60, .50, .54, -1.1, .9, { ...wood, ink: .008 }); B.box(-.5, .5, .54, .65 + LIFT, .34, .74, { c: 0x6e4a30, t: 'planks', ink: .010 });
}
// scrapes down to the wood, two tin patches, one wooden one, the snowflake that was once gold
function worn(B) {
  let q = 11; const R = () => (q = q * 16807 % 2147483647) / 2147483647, rag = (s, i, y, r, c, w = 7) => { const k = 8; B.poly(Array.from({ length: k }, (_, j) => { const a = -j / k * 6.2832 * s, d = r * (j % 2 ? .45 + R() * .3 : .85 + R() * .4); return side(s, clamp(i - Math.cos(a) * d * w, 0, 33), clamp(y + Math.sin(a) * d * 1.8, .17, .82), .0065); }), { c, ink: 0 }); };
  for (const s of S2) { for (const [i, y, r, w] of [[1.6, .20, .055, 14], [9.5, .30, .06, 20], [15.5, .66, .045, 16], [19.5, .35, .05, 14], [23, .60, .05, 12], [26.5, .35, .06, 10], [31, .5, .10, 6], [12.5, .60, .07, 20], [1.4, .62, .07, 10], [28.6, .74, .07, 8], [21.4, .16, .05, 14]]) { rag(s, i + s * .6, y, r * 1.3, 0x54201b, w); rag(s, i + s * .6 + .1, y, r * .9, 0xa9805a, w); }
    const patch = (i0, i1, y0, y1, o) => { const e = [[i0, y0], [i1, y0 + .04], [i1 + .15, y1], [i0 + .1, y1 - .05]], p = e.map(([i, y]) => side(s, i, y, .016)); if (s > 0) p.reverse(); B.quad(...p, { ink: .012, ...o }); bolts(B, e.map(([i, y]) => side(s, mix(i, (i0 + i1) / 2, .15), mix(y, (y0 + y1) / 2, .18), .022)), .026); };
    if (s > 0) { patch(17.2, 19.4, .10, .42, iron); patch(22.6, 24.0, .46, .78, { c: 0x9a6a40, t: 'planks' }); } else { patch(14.2, 16.4, .14, .46, { c: 0x9a6a40, t: 'planks' }); patch(24.2, 25.7, .30, .62, iron); }
    // the flake: six arms with twigs, one of them broken off
    const c = [5.2, .46], P = (a, r) => side(s, c[0] + Math.cos(a) * r * 6.6, c[1] + Math.sin(a) * r * 1.3, .010); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .52, l = k === 4 ? .13 : .25; B.seg(P(a, 0), P(a, l), .026, 0xc79a3c, 0); if (k !== 4) for (const t of [1, -1]) B.seg(P(a, l * .55), P(a + t * .34, l * .86), .020, 0xc79a3c, 0); } }
}
// ---- the armchair: nobody would throw it out, nobody would buy it. y = top of the cushion
function chair(B, y) {
  const fold = (x0, x1, y0, y1, z0, z1, r, o) => B.rbox(x0, x1, y0, y1, z0, z1, r, { ...hide, ink: .010, ...o });
  B.push(0, 0, -.02, .02); fold(-.52, .52, .54, y - .16, -.50, .30, .03, { c: 0x57351f }); fold(-.42, .42, y - .17, y, -.42, .34, .06, { c: 0x7d5238 }); B.path([[-.42, y - .085, .342], [.42, y - .085, .342]], .008);
  // the back leans, round at the top, in five tufted pipes that bulge
  const bk = (u, v, d) => { const a = (2 * u - 1), top = .86 - .20 * a * a, h = v * top, w = .50 - .07 * v * v; return [a * w, y - .10 + h, -.40 - h * .26 - .07 * a * a * -1 + d]; }, puffs = u => .055 * Math.abs(Math.sin(u * Math.PI * 5)) ** .6;
  skin(B, 15, 6, (i, j) => { const v = j / 6; return bk(i / 15, v, puffs(i / 15) * Math.sin(Math.min(1, v * 1.2) * Math.PI * .82 + .3)); }, { ...hide, hull: 0 }); skin(B, 6, 4, (i, j) => bk(i / 6, j / 4, -.15), { ...hide, c: 0x553420, flip: 1, hull: 1 });
  for (const s of S2) skin(B, 5, 1, (i, j) => bk(s > 0 ? 1 : 0, i / 5, j ? -.15 : 0), { ...hide, flip: s > 0 }); skin(B, 8, 1, (i, j) => bk(i / 8, 1, j ? -.15 : 0), { ...hide, flip: 1 }); B.path(Array.from({ length: 13 }, (_, i) => bk(i / 12, 1, .006)), .014); for (let k = 1; k < 5; k++) { B.path([.12, .4, .7, .93].map(v => bk(k / 5, v, .006)), .009); for (const v of [.36, .70]) { const p = bk(k / 5, v, .012); B.seg([p[0] - .008, p[1], p[2]], [p[0] + .008, p[1], p[2]], .034, 0xbb8829, 0); } }
  // wings and arms, rolled in front with brass nails
  for (const s of S2) { cylZ(B, s * .53, y + .21, -.46, .30, .095, { ...hide, c: 0x764a33 }, 9); fold(s > 0 ? .46 : -.60, s > 0 ? .60 : -.46, y - .3, y + .20, -.44, .27, .02); const g = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 6.2832; return [s * .53 + Math.cos(a) * .070, y + .21 + Math.sin(a) * .070, .304]; }); bolts(B, g, .017, 0xd6a537); B.path(arc(s * .53, y + .21, .035, 0, 4.6, 7).map(([a, b]) => [a, b, .306]), .009); }
  // the leather has burst: stuffing, a cross of tape, a sewn cut
  B.poly([[-.31, .50], [-.17, .56], [-.13, .66], [-.24, .70], [-.34, .63]].map(([u, v]) => bk(.5 + u, v + .08, .064)), { c: 0xcbbf98, t: 'cloth', ink: .009 }); B.push(...bk(.76, .52, .068), .0, .25, .55); B.box(-.11, .11, -.024, .024, 0, .006, { c: 0xb8b19a, ink: .006 }); B.box(-.024, .024, -.10, .10, .002, .009, { c: 0xb8b19a, ink: .006 }); B.pop();
  B.pop();
}
const SQ = [0x8a3a2e, 0xc6a65c, 0x5f6b50, 0x6b4a34, 0xb9ad8c, 0x6f6a5c, 0xa8603a, 0x8a7a4c];
// patchwork over the left arm of the chair and over the side of the sleigh, squares of what was left over
function blanket(B, y) { const X = [.36, .50, .62, .735, .765, .775], Y = [y + .02, y + .325, y + .20, .99 + .10, .86, .70], f = (u, v) => { const k = v * 5, i = Math.min(4, Math.floor(k)), t = k - i, z = mix(-.34, .22, u) + .02 * Math.sin(v * 7); return [mix(X[i], X[i + 1], t) + .012 * Math.sin(u * 9 + v * 3), mix(Y[i], Y[i + 1], t) - (v > .9 ? .03 * Math.sin(u * 11) : 0), z - .03 * v]; };
  let k = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const a = i / 5, b = j / 6, c = f(a, b), d = f(a + .2, b), e = f(a + .2, b + 1 / 6), g = f(a, b + 1 / 6); B.quad(d, c, g, e, { c: SQ[(i * 3 + j * 5 + (k++ % 3)) % 8], t: 'cloth', ink: .007 }); } skin(B, 5, 6, (i, j) => { const p = f(i / 5, j / 6); p[0] -= .015; p[1] -= .012; return p; }, { c: 0x5a4a38, flip: 0 });
  for (let i = 0; i <= 14; i++) { const p = f(i / 14, 1); B.seg(p, [p[0] + .006, p[1] - .055, p[2] + .01 * Math.sin(i * 2)], .011, 0xb9ad8c, 0); } }
// what is tied down behind the chair: parcels, one of them soft, a rope that has seen better nights
function load(B) {
  const box = (x, y, z, w, h, d, ry, c, r, rz = 0) => { B.push(x, y, z, ry, 0, rz); B.box(-w / 2, w / 2, 0, h, -d / 2, d / 2, { c, t: 'cloth', ink: .012 }); for (const [a, b] of [[w * .08, d / 2 + .004], [w / 2 + .004, d * .08]]) B.box(-a, a, -.002, h + .005, -b, b, { c: r, ink: .005 }); for (const s of S2) { B.path([[0, h, 0], [s * .06, h + .075, .02], [s * .11, h + .04, .01], [0, h + .01, 0]], .024, r, 0); B.seg([0, h + .01, 0], [s * .07, h + .012, .08], .020, r, 0); } B.pop(); };
  box(-.27, .84, -.96, .50, .50, .44, .10, 0xa88a5c, 0x8c3527); box(.27, .84, -.94, .44, .42, .42, -.14, 0x5f7a5e, 0xcfb98a); box(.21, 1.26, -.98, .42, .30, .36, .22, 0x9d4334, 0xd9c79a, -.03); box(-.24, 1.34, -.98, .34, .28, .32, -.30, 0x4d6b78, 0xc79a3c, .05); box(.02, 1.60, -1.0, .30, .22, .28, .5, 0xc0a56e, 0x8c3527, -.08);
  for (const z of [-.86, -1.12]) tube(B, [[.70, 1.30 - (z + 1) * .5, z], [.46, 1.50, z], [.24, 1.575, z], [0, 1.64, z], [-.26, 1.64, z], [-.44, 1.50, z], [-.70, 1.31 - (z + 1) * .5, z]], .017, { c: 0x8d7448, t: 'cloth', ink: 0, hull: 1 }, 5);
}
// milk in a leather holster on his right, and what he drives with
function bits(B) {
  B.push(-.765, .78, .47, -.12, 0, .06); B.box(-.075, .02, 0, .19, -.075, .075, { c: 0x66412a, t: 'cloth', ink: .012 }); B.box(-.082, .0, .05, .085, -.082, .082, { c: 0x3f2818, ink: .008 }); B.box(-.086, -.078, .045, .09, -.02, .02, { ...brass, ink: .005 }); turn(B, -.035, .02, 0, [[0, .056], [.20, .058], [.25, .036], [.30, .027], [.325, .027]], 8, { c: 0xe6dcc0, t: 'cloth', gloss: 1 }); turn(B, -.035, .345, 0, [[.0, .031], [.018, .031], [.02, .001]], 8, { c: 0xa5402f, hull: 0 }); B.pop();
  // the board: three clocks that disagree, on a bent brass frame between neck and feet
  B.push(0, 1.06, .97, Math.PI, .30); B.rbox(-.35, .35, -.06, .24, -.05, .05, .03, { c: 0x4b4334, t: 'metal', ink: .012 }); tube(B, [[-.37, -.05, .05], [-.35, .20, .05], [-.18, .27, .05], [.18, .27, .05], [.35, .20, .05], [.37, -.05, .05]], .017, { ...brass, ink: 0 }, 5); for (const [x, y, r, a] of [[0, .115, .105, .6], [-.225, .08, .068, 2.4], [.225, .08, .068, 4.2]]) { discZ(B, x, y, .055, r, { pl: PL.gauge, ink: .008, cut: 1 }, 16); B.seg([x, y, .062], [x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, .062], .012, 0x9c2f22, 0); } B.pop();
  for (const s of S2) { tube(B, [[s * .27, .82, .80], [s * .27, 1.24 + LIFT, .66], [s * .27, 1.29 + LIFT, .65]], .024, { ...iron, ink: 0 }, 6); cylX(B, s * .19, s * .35, 1.24 + LIFT + .02, .645, .038, { c: 0x2a2620, ink: .008 }, 7); ball(B, s * .27, .83, .80, .06, .06, .06, { ...iron, hull: 0 }, 6, 4); }
  // before the bow: an iron eye for reindeer, and a rope end that is still tied to it
  tube(B, [[0, .66, 1.10], [0, .58, 1.42], [0, .56, 1.66]], .034, { ...iron, ink: 0 }, 6); tube(B, arc(0, 0, .075, 0, 6.2832, 10).map(([a, b]) => [a, .56, 1.735 + b]), .022, { ...iron, ink: 0 }, 5); B.cable([0, .55, 1.67], [.20, .50, 1.22], .20, .02, .0, 7, 0x8d7448); cylZ(B, 0, .565, 1.56, 1.61, .048, { ...brass }, 7);
}
// ---- runners: two long skates that roll up in front, on six thin bent legs
const RUN = [...Array.from({ length: 25 }, (_, i) => { const a = 4.9 - i / 24 * 6.47, r = .075 + .405 * (i / 24) ** 1.55; return [1.50 + Math.cos(a) * r * .92, .525 + Math.sin(a) * r]; }), [.7, .045], [-1.30, .045], [-1.56, .07], [-1.76, .135], [-1.90, .24], [-1.95, .36], [-1.91, .45], [-1.83, .48], [-1.77, .44], [-1.78, .385]], LEGS = [.86, .0, -.92];
function runners(B) {
  for (const s of S2) { ribbon(B, RUN, s > 0 ? .56 : -.66, s > 0 ? .66 : -.56, .062, { ...iron, c: 0x5b574a, ink: .012 }); B.path([[1.1, .083], [-1.35, .083]].map(([z, y]) => [s * .612, y, z]), .02, 0xbb8829, 0);
    for (const z of LEGS) { const y = side(s, z > .5 ? 17.4 : z > -.5 ? 10.4 : 4.4, .0)[1] + .03; for (const d of [-1, 1]) tube(B, [[s * .61, .07, z + d * .17], [s * .60, .20, z + d * .055], [s * .48, y - .03, z + d * .02], [s * .36, y + .02, z + d * .10]], .024, { ...iron, ink: 0, hull: 1 }, 5); B.box(s * .56, s * .66, .07, .105, z - .23, z + .23, { ...iron, ink: .010 }); bolts(B, [-.18, .18].map(d => [s * .61, .115, z + d]), .028); }
    tube(B, [[s * .43, .24, .86], [s * .43, .26, 0], [s * .43, .24, -.92]], .017, { ...iron, ink: 0 }, 5); }
  tube(B, [[-.6, .20, .92], [0, .24, .92], [.6, .20, .92]], .018, { ...iron, ink: 0 }, 5); tube(B, [[-.6, .20, -.86], [0, .24, -.86], [.6, .20, -.86]], .018, { ...iron, ink: 0 }, 5);
}
function lantern(P, n, at) { const B = P.part(n, { at, parent: 'body', mat: 'glass', hp: 6 }), k = { c: 0x57523f, t: 'metal', e: .2 }; B.path([[0, 0, 0], [0, -.05, 0]], .012); tube(B, arc(0, -.16, .075, -.35, 3.49, 7).map(([a, b]) => [a, b * 1.0, 0]), .008, { ...k, ink: 0 }, 4); cylY(B, 0, -.19, -.13, 0, .066, { ...k }, 7, .02); cylY(B, 0, -.33, -.19, 0, .050, { c: 0xffdc85, e: 1, hull: 0, ink: 0 }, 7); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; B.seg([Math.cos(a) * .056, -.33, Math.sin(a) * .056], [Math.cos(a) * .056, -.19, Math.sin(a) * .056], .010); } cylY(B, 0, -.375, -.33, 0, .072, { ...k }, 7, .058); }

export default { id: 'sleigh2', name: "Santa's sleigh, the harmless one", tags: ['sleigh', 'flies', 'seat', 'opens'], size: [1.6, 2.1, 4.7],
  build(P, o = {}) {
    const B = P.part('body', { mat: 'wood', hp: 400 }), y = 1.0 + LIFT, sub = (n, at, m, hp) => P.part(n, { at, parent: 'body', mat: m, hp }); body(B); worn(B); chair(B, y); load(B); bits(B); blanket(B, y); runners(P.part('irons', { parent: 'body', mat: 'metal', hp: 200 }));
    // the bell hangs in the curl of the neck
    { const Q = sub('bell', [0, 1.55, 2.39], 'metal', 10); B.path([[0, 1.60, 2.39], [0, 1.53, 2.39]], .016); turn(Q, 0, -.27, 0, [[0, .125], [.02, .118], [.07, .085], [.16, .066], [.205, .036], [.215, .001]], 10, { ...brass, c: 0xd0a040, gloss: 1 }); turn(Q, 0, -.27, 0, [[.012, .001], [.012, .110]], 10, { ...dark, hull: 0 }); ball(Q, 0, -.285, 0, .03, .03, .03, { ...iron, hull: 0 }, 6, 4); Q.path(arc(0, -.03, .026, 0, 6.28, 6).map(([a, b]) => [a, b, 0]), .010); }
    // one headlight, a little beside the middle, looks where it likes
    { B.push(-.43, 1.18, 1.16, -.10, .02); tube(B, [[.02, -.16, -.03], [0, .02, -.02]], .022, { ...iron, ink: 0 }, 5); turnZ(B, [[-.21, .02], [-.17, .10], [-.03, .165], [.055, .18], [.06, .158]], .17); B.pop(); const Q = sub('lamp', [-.43, 1.33, 1.16], 'glass', 8); Q.push(0, 0, 0, -.10, .02); discZ(Q, 0, .02, .052, .160, { c: 0xfff0ad, e: 1, ink: 0 }, 14); Q.pop(); }
    function turnZ(Q, prof, up) { skin(Q, prof.length - 1, 12, (i, j) => { const a = j / 12 * 6.2832; return [Math.cos(a) * prof[i][1], up + Math.sin(a) * prof[i][1], prof[i][0]]; }, { ...brass, hull: 1 }); }
    for (const s of S2) { const p = [s * .60, 1.53, -2.02]; tube(B, [[s * .60, 1.62, -1.87], [s * .60, 1.67, -1.97], [s * .60, 1.55, -2.03]], .012, { ...iron, ink: 0 }, 4); lantern(P, s > 0 ? 'lantL' : 'lantR', p); }
    // the hatch in the back, hinged on top; its latch hangs from one screw
    const bz = v => [mix(H[0].y0, H[0].y1, v), mix(H[0].z0, H[0].z1, v)], [hy, hz] = bz(.80), [ly, lz] = bz(.24), tilt = Math.atan2(hz - lz, hy - ly), hl = Math.hypot(hy - ly, hz - lz), Q = sub('hatch', [0, hy, hz - .012], 'wood', 30); B.push(0, hy, hz - .004, 0, tilt); B.quad([.33, -hl, 0], [-.33, -hl, 0], [-.33, 0, 0], [.33, 0, 0], { ...dark, c: 0x0d100c }); B.pop();
    Q.push(0, 0, 0, 0, tilt); Q.box(-.35, .35, -hl, .02, -.035, 0, { c: 0x8a5a36, t: 'planks', ink: .013 }); for (const h of [-.10, -hl + .11]) { Q.box(-.36, .36, h - .025, h + .025, -.047, -.03, { ...iron, ink: .009 }); bolts(Q, [-.3, 0, .3].map(x => [x, h, -.05]), .026); } for (const s of S2) cylX(Q, s * .20 - .06, s * .20 + .06, .02, -.03, .024, { ...iron, ink: 0 }, 6); Q.pop();
    { const l = sub('latch', [.02, ly + .17, lz - .125], 'metal', 5); l.push(0, 0, 0, 0, tilt, .42); l.box(-.17, .21, -.034, .034, -.014, .008, { ...brass, c: 0xd0a040, ink: .012 }); l.box(-.22, -.12, -.05, .05, -.004, .02, { ...iron, ink: .009 }); ball(l, .18, 0, -.03, .045, .045, .045, { ...brass, hull: 0 }, 6, 4); l.pop(); }
    if (o.reins) for (const n of ['reinL', 'reinR']) P.part(n, { parent: 'body', at: [0, 0, 0], mat: 'cloth', hp: 5 }).box(-.022, .022, -.006, .006, 0, 1, { c: 0x5a3622, ink: .006 });
    if (o.nap) { const n = { drip: .9, lit: .5, step: .3 }; [[[0, 1.14, 1.0], [0, 1.50, 1.55], .40, .15], [[-.5, 1.42, -.05], [-.5, 1.44, -.4], .22, .12], [[-.36, 1.21, 0], [.36, 1.21, 0], .34, .18], [[-.36, 1.60, -1.0], [.36, 1.56, -1.0], .44, .22], [[-.27, 1.92, -.66], [.27, 1.92, -.66], .17, .11]].forEach((a, i) => sub('drift' + i, [0, 0, 0], 'snow', 0).cap(...a, n)); }
    for (let i = 0; i < 3; i++) { const q = sub('puff' + i, [0, 0, 0], 'snow', 0); ball(q, 0, 0, 0, 1, .85, 1, { c: 0xd3cdb8, e: .35, free: 1, hull: 0 }, 7, 4); ball(q, .7, .5, .2, .6, .55, .6, { c: 0xd3cdb8, e: .35, free: 1, hull: 0 }, 6, 4); }
    P.box(-.74, .74, 0, 1.25, -1.95, 1.3); P.box(-.6, .6, 1.0, 2.0, -1.4, -.35); P.box(-.12, .12, .5, 2.0, 1.3, 2.7);
    P.spot('seat', [0, 1.04, -.02]); P.spot('reinL', [.27, 1.18, .645]); P.spot('reinR', [-.27, 1.18, .645]); P.spot('bomb', [0, .25, -.6]); P.spot('stepL', [.8, .46, .5], [0, -Math.PI / 2, 0]); P.spot('stepR', [-.8, .46, .5], [0, Math.PI / 2, 0]); P.spot('hitch', [0, .56, 1.735]); P.spot('lamp', [-.43, 1.35, 1.25]); P.spot('muzzleL', [.62, .62, 1.5]); P.spot('muzzleR', [-.62, .62, 1.5]);
    P.light([-.43, 1.1, 2.6], 2.2, [1.25, 1.15, .8], 'lamp'); P.light([0, 1.2, -2.5], 1.1, [1.25, .88, .42], 'lamp');
    const air = { flap: 0, push: 0, fire: 0, beat: 0 };
    return { lift: LIFT, acts: {
      fly: { time: 3.6, move(k, p) { p.body.position.y = .4 * clamp(k * 2 - 1); } },
      lamp: { time: .3, move(k, p) { p.lamp.visible = !(k > 0 && (k > .85 || (k > .2 && k < .5))); } },
      drop: { time: .5, move() {} },
    }, ready(A) { A.air = air; for (const k in A.acts) A.acts[k].move(0, A.parts); for (const n of ['reinL', 'reinR']) if (A.parts[n]) A.parts[n].visible = false; },
      step(dt, t, p, st, lights) { for (const l of lights || []) l.k = p.lamp.visible ? 1 : 0; p.bell.rotation.x = Math.sin(t * 1.7) * .10 + Math.sin(t * 2.9) * .03; p.bell.rotation.z = Math.sin(t * 1.3 + 1) * .05; for (const [n, a] of [['lantL', 0], ['lantR', 1.4]]) { p[n].rotation.x = Math.sin(t * 1.5 + a) * .09; p[n].rotation.z = Math.sin(t * 1.1 + a) * .05; }
        for (let i = 0; i < 3; i++) p['puff' + i].scale.setScalar(.0001); } };
  } };
