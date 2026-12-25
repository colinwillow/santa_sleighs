// Hats for Santa's bald head. Every one stands on its rim: y = 0 is where it sits on his brow, the middle of his head is the axis, +z his face. His head there: .145 to the side, .155 to front and back, .105 up to the top, three hairs up to .19.
import * as T from 'three';
import { loft, oval } from '../finds/wear.js';
import { limb, soft, egg, lathe, geo, rnd, lerp, TAU } from '../yard/util.js';
const PI = Math.PI;
// knitting: rings of points, and a colour for every stitch. of(i, j) -> colour
export function knit(B, rings, of, o = {}) {
  const n = rings[0].length, m = rings.length, p = [], id = []; for (const r of rings) for (let j = 0; j <= n; j++) p.push(r[j % n]); for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = geo(p, id), N = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < m; i++) { const a = i * (n + 1), b = a + n; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  const by = new Map(); for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const c = of(i, j); if (!by.has(c)) by.set(c, []); by.get(c).push(...id.slice((i * n + j) * 6, (i * n + j) * 6 + 6)); }
  for (const [c, l] of by) { const q = g.clone(); q.setIndex(l); B.add(q, { c, t: 'cloth', hull: 1, ink: 0, ...o }); }
}
// a stroke of ink on a surface, pushed out a little
const dash = (B, a, b, w = .0035, c) => B.seg(a, b, w, c, 0);

// A KNITTED HAT WITH EARS. Somebody's aunt began a bear and ended with a moose. One ear has given up.
export function eared(P, o = {}) {
  const B = P.part('it', { mat: 'cloth', hp: 3 }), n = 24, Y = 0xd99a2b, C = 0xe8d9b0, R = 0x8e3324, G = 0x2f5f58;
  // the dome, a little pointed, slouching to the back
  const H = [[-.012, .168], [.03, .176], [.062, .178], [.094, .172], [.124, .158], [.150, .136], [.171, .106], [.186, .07], [.194, .034], [.196, .004]], ring = ([y, r], k = 0) => oval(0, y, -.012 * (Math.max(0, y) / .1) ** 1.5, r + k, (r + k) * 1.06, n, (i, a) => [1 + .012 * Math.sin(i * PI), 0]);
  // one zigzag, two plain lines, a dotted one, green on top
  knit(B, H.map(h => ring(h)), (i, j) => { const k = j % 4; if (i === 1) return C; if (i === 2) return k === 0 ? R : C; if (i === 3) return k % 2 ? R : C; if (i === 4) return k === 2 ? R : C; if (i === 6) return j % 2 ? C : Y; return i > 6 ? G : Y; }, { e: .22 });
  // stitches: small slanting strokes, denser towards the shade
  const q = rnd(4); for (let i = 1; i < 8; i++) for (let j = 0; j < n; j += 1) { if (q() < .52) continue; const a = ring(H[i], .0015)[j], b = ring(H[i + 1], .0015)[(j + 1) % n]; dash(B, [lerp(a[0], b[0], .2), lerp(a[1], b[1], .2), lerp(a[2], b[2], .2)], [lerp(a[0], b[0], .62), lerp(a[1], b[1], .62), lerp(a[2], b[2], .62)], .0032, i > 0 && i < 5 ? 0xa8865a : i > 6 ? 0x1c3f3a : 0x8a5a18); }
  // the turned-up band, ribbed
  const band = [[-.032, .166], [-.032, .186], [-.004, .195], [.030, .189], [.034, .172]]; knit(B, band.map(([y, r]) => oval(0, y, 0, r, r * 1.06, 26, i => [i % 2 ? .985 : 1.01, 0])), () => R); for (let j = 0; j < 26; j++) { const a = oval(0, -.03, 0, .191, .191 * 1.06, 26)[j], b = oval(0, .03, 0, .192, .192 * 1.06, 26)[j]; dash(B, a, b, .004, 0x4e1a12); }
  // inside it is dark
  loft(B, [oval(0, .036, 0, .16, .17, 14), oval(0, -.03, 0, .166, .176, 14)].reverse().map(r => r.slice().reverse()), { c: 0x5a2a16, t: 'cloth', hull: 0 });
  // ears: a thick leaf, dished in front, lined with cream
  for (const [s, up] of [[1, 1], [-1, 0]]) { const E = P.part(s > 0 ? 'ear_l' : 'ear_r', { parent: 'it', at: [s * .118, .128, -.03], rot: [.05, s * .25, up ? -s * .5 : -s * 1.15], mat: 'cloth', hp: 1 });
    const pts = up ? [[0, -.02, 0], [0, .03, 0], [.0, .085, -.004], [0, .13, -.004], [0, .155, 0]] : [[0, -.02, 0], [0, .03, .004], [0, .074, .014], [0, .092, .05], [0, .07, .088]], rad = [[.034, .02], [.052, .02], [.060, .018], [.042, .015], [.012, .008]];
    soft(E, pts, rad, 6, { c: Y, t: 'cloth', e: .2 }, 8); const off = [.019, .02, .018, .017, .012]; if (up) { const f = pts.map((p, i) => [p[0], p[1] * .92 + .008, p[2] + off[i]]); soft(E, f, [[.012, .004], [.034, .005], [.040, .005], [.026, .005], [.006, .003]], 5, { c: C, t: 'cloth', hull: 0 }, 6); for (let k = 0; k < 4; k++) dash(E, [-.02 + k * .013, .035 + (k % 2) * .01, .0265], [-.017 + k * .012, .075 + (k % 2) * .012, .0265], .003, 0xa8865a); }
    for (let k = 0; k < 5; k++) dash(E, [-.045 + k * .02, .012, .0205], [-.04 + k * .02, .004, .0205], .003, 0x5a2418); }
  // flaps over his real ears, a plaited cord on each that falls forward over the beard, a pompom at the end
  for (const s of [1, -1]) { const F = P.part(s > 0 ? 'cord_l' : 'cord_r', { parent: 'it', at: [s * .176, -.02, 0], mat: 'cloth', hp: 1 }), n = 7, L = s > 0 ? .175 : .21, w = rnd(s + 5);
    soft(F, [[0, .02, 0], [s * .008, -.03, .004], [s * .01, -.075, .008], [s * .008, -.108, .016]], [[.062, .013], [.058, .014], [.04, .013], [.012, .01]], 6, { c: Y, t: 'cloth', up: [1, 0, 0], e: .2 }, 8); for (let k = 0; k < 4; k++) dash(F, [s * .023, -.012 - k * .02, -.034 + k * .007], [s * .024, -.012 - k * .02, .044 - k * .006], .005, k % 2 ? R : G);
    const at = u => [s * (.010 + .055 * Math.sin(u * 1.7)), -.105 - u * L, .016 + .17 * u]; for (let k = 0; k < n; k++) { const q = at((k + .5) / n); egg(F, q[0] + (k % 2 ? .004 : -.004), q[1], q[2], .013, .017, .012, { c: k % 2 ? C : R, t: 'cloth', hull: 0, ink: 0 }, 5, 4); }
    const [x, y, z] = at(1.16), c = s > 0 ? G : R; egg(F, x, y, z, .036, .036, .036, { c, t: 'cloth' }, 7, 5); for (let k = 0; k < 14; k++) { const a = w() * TAU, f = w() * PI, d = [Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)]; F.seg([x + d[0] * .03, y + d[1] * .03, z + d[2] * .03], [x + d[0] * .043, y + d[1] * .043, z + d[2] * .043], .009, s > 0 ? 0x3f776d : 0xb5432f, 0); } }
  return { hang: ['ear_l', 'ear_r', 'cord_l', 'cord_r'], flat: { cord_l: [0, 0, 1.42], cord_r: [0, 0, -1.42] } };
}

// A PAPER CROWN, cut from gold card in a hurry. The jewels are crayon. One point is folded, the back is stapled, the tape has not held.
export function crown(P) {
  const B = P.part('it', { mat: 'paper', hp: 1 }), G = 0xe6ac2c, D = 0x9c7430, n = 8, seg = 48, up = u => { const k = u * n % 1, i = Math.floor(u * n), tall = [.17, .125, .15, .135, .16, .12, .15, .13][i % 8]; return .062 + (tall - .062) * (1 - Math.abs(k * 2 - 1)); };
  const at = (u, y, k = 0) => { const a = PI / 2 + u * TAU, lean = 1 + y * .42 + .02 * Math.sin(u * 19) * (y > .06 ? 1 : .3), r = (.166 + k) * lean; return [Math.cos(a) * r, y, Math.sin(a) * r * 1.04]; };
  const fold = 2, inn = -.004; for (const [k, c] of [[0, G], [inn, D]]) { const p = [], id = []; for (let j = 0; j <= seg; j++) { const u = j / seg, y = up(u >= 1 ? 0 : u); p.push(at(u, -.018, k), at(u, .062, k), at(u, Math.floor(u * n) === fold ? Math.min(y, .092) : y, k)); } for (let j = 0; j < seg; j++) for (let r = 0; r < 2; r++) { const a = j * 3 + r, b = a + 3; k ? id.push(a, b, a + 1, a + 1, b, b + 1) : id.push(a, a + 1, b, a + 1, b + 1, b); } B.add(geo(p, id), { c, ink: 0, hull: 0, t: 'cloth', e: .24 }); }
  // the cut edge, drawn; and the lower one
  const top = [], bot = []; for (let j = 0; j <= seg; j++) { const u = j / seg, y = up(u >= 1 ? 0 : u); top.push(at(u, Math.floor(u * n) === fold ? Math.min(y, .092) : y, .001)); bot.push(at(u, -.018, .001)); } B.path(top, .0075, 0x1c1a14, 0); B.path(bot, .0075, 0x1c1a14, 0);
  // the folded point hangs forward: its pale back
  { const u0 = (fold + .24) / n, u1 = (fold + .76) / n, a = at(u0, .092, .002), b = at(u1, .092, .002), c = at((fold + .5) / n, .05, .026), h = [(a[0] + b[0]) / 2 * 1.06, .1, (a[2] + b[2]) / 2 * 1.06]; B.poly([a, c, h], { c: 0xcfc3a0, ink: 0 }); B.poly([c, b, h], { c: 0xdcd0ac, ink: 0 }); B.poly([b, c, a], { c: 0xb59a5e, ink: 0 }); B.path([a, c, b], .006, 0x1c1a14, 0); B.seg(a, h, .003, 0x6a5226, 0); B.seg(h, b, .003, 0x6a5226, 0); }
  // crayon: a line that goes round twice, jewels, scribbled not quite inside
  const w = rnd(11); for (const [y0, c] of [[.004, 0xb5402c], [.045, 0xb5402c]]) for (let j = 0; j < 40; j++) { const u = j / 40; B.seg(at(u, y0 + .004 * Math.sin(j * 1.7), .003), at(u + 1 / 40, y0 + .004 * Math.sin(j * 1.7 + 1.7), .003), .0065, c, 0); }
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, c = [0xb5402c, 0x2b6f68, 0x6a4a8a][i % 3], y = .026, s = .017 + w() * .004, d = [[0, s], [s * .8 / 1.0, 0], [0, -s], [-s * .8, 0]].map(([x, h]) => at(u + x / 1.06, y + h, .0035)); const g = at(u, y, .004); for (let k = 0; k < 4; k++) B.seg(d[k], d[(k + 1) % 4], .005, 0x1c1a14, 0); for (let k = 0; k < 5; k++) { const h = -s * .6 + k * s * .3, x = (s - Math.abs(h)) * .7; B.seg(at(u - x / 1.06, y + h, .0045), at(u + x / 1.06, y + h + .005, .0045), .0065, c, 0); }
    if (i !== fold) { const t = [.17, .125, .15, .135, .16, .12, .15, .13][i]; B.push(...at(u, t - .022, .004)); egg(B, 0, 0, 0, .0085, .0085, .0085, { c, hull: 0 }, 6, 4); B.pop(); } }
  // two staples and a strip of old tape at the back
  for (const y of [.005, .04]) B.seg(at(.51, y, .004), at(.535, y + .003, .004), .005, 0xcfd4c8, 0); { const q = [[.475, .052], [.545, .058], [.548, .022], [.478, .016]].map(([u, y]) => at(u, y, .0035)); B.poly(q, { c: 0xd8cb98, ink: .003 }); }
  return { };
}

// A COLANDER. Good steel, holes in a pattern, one handle bent, and one noodle that would not leave.
export function colander(P) {
  const B = P.part('it', { mat: 'metal', hp: 20 }), S = { c: 0xa9b3a6, t: 'metal', gloss: .12 }, R = .19, H = .185, prof = f => [Math.sin(f) ** .9 * R, Math.cos(f) * H], pts = Array.from({ length: 9 }, (_, i) => { const f = lerp(.36, PI / 2, i / 8), [r, y] = prof(f); return [r, y]; });
  const all = [[.004, H * .945], [.062, H * .94], ...pts]; lathe(B, all.slice().reverse(), S, 20); lathe(B, all.map(([r, y]) => [r * .965, y - .006]), { c: 0x4f5a54, t: 'metal', hull: 0 }, 12);
  // the rolled rim, the foot it stands on when it is a colander
  const ring = (y, r, w, c, m = 20) => { const p = Array.from({ length: m + 1 }, (_, i) => { const a = i / m * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; }); limb(B, p, p.map(() => w), { c, t: 'metal', ends: 0, up: [0, 1, 0] }, 5); }; ring(0, R + .006, .0105, 0xc4c8b4); lathe(B, [[.082, H * .9], [.076, H + .014], [.068, H + .014], [.07, H * .92]], { c: 0xb7bca8, t: 'metal' }, 18);
  // holes: seven rays that swing round, and three rings low down
  const hole = (a, f, s) => { const [r, y] = prof(f), n = new T.Vector3(Math.cos(a) * Math.sin(f), Math.cos(f), Math.sin(a) * Math.sin(f)).normalize(), k = .0022, g = new T.CircleGeometry(s, 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n)); g.translate(Math.cos(a) * r + n.x * k, y + n.y * k, Math.sin(a) * r + n.z * k); B.add(g, { c: 0x1d211d, ink: 0 }); };
  for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) hole(i / 8 * TAU + k * .11, .56 + k * .155, .0108); for (let i = 0; i < 24; i++) hole(i / 24 * TAU + .1, 1.38, .009);
  // handles: two loops with a flat end each side
  for (const s of [1, -1]) { const y = .012, d = s > 0 ? 0 : -.045, l = [[s * (R + .0), y, .062], [s * (R + .038), y + d * .5, .058], [s * (R + .06), y + d, .03], [s * (R + .062), y + d, -.03], [s * (R + .038), y + d * .5, -.058], [s * (R + .0), y, -.062]]; soft(B, l, l.map(() => .0095), 7, { c: 0xc4c8b4, t: 'metal' }, 5); for (const z of [.062, -.062]) egg(B, s * (R - .002), y, z, .012, .016, .016, { c: 0xc4c8b4, t: 'metal' }, 6, 4); }
  // dents and a scratch
  for (const [a, f, b, g] of [[.9, .9, 1.25, 1.15], [2.6, 1.1, 2.85, .95], [4.2, .8, 4.4, 1.2]]) { const q = (a, f) => { const [r, y] = prof(f); return [Math.cos(a) * r * 1.012, y * 1.012, Math.sin(a) * r * 1.012]; }; B.seg(q(a, f), q(b, g), .0035, 0xe4e2cc, 0); }
  // the noodle hangs from a hole on the left, over his ear; it swings
  { const a = .62, [r, y] = prof(1.18), N = P.part('noodle', { parent: 'it', at: [Math.cos(a) * r, y, Math.sin(a) * r], mat: 'food', hp: 1 }), p = [[-.012, .004, -.008], [.012, .006, .01], [.03, -.03, .02], [.026, -.08, .014], [.036, -.13, .022], [.024, -.175, .012], [.034, -.2, .022]]; soft(N, p, p.map(() => .0085), 11, { c: 0xe6c877, e: .3 }, 6); }
  return { hang: ['noodle'] };
}

// A TRAFFIC CONE. Snow on the tip, a tyre has been over one corner.
export function cone(P) {
  const B = P.part('it', { mat: 'rubber', hp: 6 }), O = 0xe0602a, W = 0xe6dcc0, H = .56, r = y => lerp(.176, .034, y / H), at = (y0, y1, c, o = {}) => lathe(B, [[r(y0), y0], [r((y0 + y1) / 2), (y0 + y1) / 2], [r(y1), y1]], { c, t: 'paint', gloss: .3, ...o }, 20);
  // the foot: a square of black rubber with thick rounded corners, one of them pressed flat and turned up
  const n = 7, L = .205, c = .05, sq = (e, y) => { const p = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) { const a = (k + i / n) * PI / 2, sx = [1, -1, -1, 1][k], sz = [1, 1, -1, -1][k], x = sx * (L - c) + Math.cos(a) * (c + e), z = sz * (L - c) + Math.sin(a) * (c + e), up = Math.max(0, (x + z) / 2 - L * .62) * 1.0; p.push([x, y + up, z]); } return p; };
  const sk = [sq(-.004, -.022), sq(0, -.016), sq(0, .008), sq(-.01, .016)].map(l => l.slice().reverse()); loft(B, sk, { c: 0x3a3f39, t: 'cloth' }); const top = sq(-.01, .016), inn = top.map((_, i) => { const a = Math.atan2(top[i][2], top[i][0]); return [Math.cos(a) * .178, .024, Math.sin(a) * .178]; }); loft(B, [top, inn].map(l => l.slice().reverse()), { c: 0x454b43, t: 'cloth', hull: 0 });
  const low = sq(-.004, -.022), hole = low.map((_, i) => { const a = Math.atan2(low[i][2], low[i][0]); return [Math.cos(a) * .162, -.02, Math.sin(a) * .162]; }); loft(B, [hole, low].map(l => l.slice().reverse()), { c: 0x2b2f2a, hull: 0 }); lathe(B, [[.162, -.02], [.15, .1], [.1, .3]].map(([a, b]) => [a, b]).reverse(), { c: 0x7a2c12, hull: 0 }, 14);
  at(.02, .15, O); at(.15, .27, W); at(.27, .33, O); at(.33, .42, W); at(.42, H, O); lathe(B, [[.034, H], [.036, H + .008], [.026, H + .014], [.02, H + .004]], { c: O }, 14); lathe(B, [[.02, H + .004], [.001, H - .01]], { c: 0x2b1a12, hull: 0 }, 10);
  for (const y of [.15, .27, .33, .42]) { const p = Array.from({ length: 21 }, (_, i) => { const a = i / 20 * TAU; return [Math.cos(a) * (r(y) + .0015), y, Math.sin(a) * (r(y) + .0015)]; }); B.path(p, .0035, 0x2c2a22, 0); }
  // a tyre went over it: tread across the lower white, scuffs
  for (let i = 0; i < 7; i++) { const a = 1.25 + i * .1, y = .165 + i * .011; for (const d of [0, .034]) { const q = (a, y) => [Math.cos(a) * (r(y) + .002), y, Math.sin(a) * (r(y) + .002)]; B.seg(q(a, y + d), q(a + .055, y + d + .02), .011, 0x6d6a58, 0); } } const w = rnd(9); for (let i = 0; i < 9; i++) { const a = w() * TAU, y = .05 + w() * .44, q = (a, y) => [Math.cos(a) * (r(y) + .0018), y, Math.sin(a) * (r(y) + .0018)]; B.seg(q(a, y), q(a + .12 + w() * .15, y + .03 * (w() - .5)), .004, w() < .5 ? 0x9b3b16 : 0xf0b48a, 0); }
  // snow: a cap on the tip, a little on the foot behind
  const S = P.part('snow', { parent: 'it', mat: 'snow' }); S.lump(.002, H + .006, 0, .046, .034, .044, 3, 8); S.lump(-.13, .026, -.13, .06, .028, .05, 5, 7); S.lump(-.02, .024, -.186, .06, .022, .024, 6, 6);
  return { };
}
