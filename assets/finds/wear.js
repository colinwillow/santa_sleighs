// Things to wear. Hats: the spot `head` is the middle of the head, at the height of the brow.
// Sounds needed: soft cloth flop, little bells on the antlers, paper crackle.
import * as T from 'three';
import { pl } from './paper.js'; import { rnd } from '../../pieces/corner/build.js';
import { C, ball, strap, at, over, out3, hump, once } from '../weapons/bits.js';
const X = Math.PI / 2;
// skin over closed rings of points; every ring has the same number of points. mirror = the picture runs round to the back in reverse, so front and back both show it
export function loft(B, rings, o = {}) {
  const n = rings[0].length, m = rings.length, pos = [], uv = [], ix = []; let L = [0]; for (let i = 1; i < m; i++) L.push(L[i - 1] + Math.hypot(...rings[i][0].map((v, k) => v - rings[i - 1][0][k]))); const U = L[m - 1] || 1;
  rings.forEach((r, i) => { for (let j = 0; j <= n; j++) { pos.push(...r[j % n]); const u = j / n; uv.push(o.mirror ? 1 - Math.abs(u * 2 - 1) : u, o.vr ? Math.abs((i / o.vr + 1) % 2 - 1) : o.v ? o.v[0] + (o.v[1] - o.v[0]) * L[i] / U : L[i] / U); } });
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < m; i++) { const a = i * (n + 1), b = a + n; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  const f = o.flat ? g.toNonIndexed() : g; if (o.flat) f.computeVertexNormals(); return B.add(f, { hull: 1, ink: 0, ...o });
}
// ring of points: an oval in the xz plane, starting at the left (-x) and passing the front (+z) first
export const oval = (x, y, z, rx, rz, n = 14, f) => Array.from({ length: n }, (_, i) => { const a = Math.PI - i / n * 6.28318, k = f ? f(i, a) : [1, 0]; return [x + Math.cos(a) * rx * k[0], y + k[1], z + Math.sin(a) * rz * k[0]]; });
// the same, square to a direction
const tube = (p, d, r1, r2, n = 8) => { const D = new T.Vector3(...d).normalize(), F = new T.Vector3(0, 0, 1), S = new T.Vector3().crossVectors(F, D).normalize(); F.crossVectors(D, S); return Array.from({ length: n }, (_, i) => { const a = Math.PI - i / n * 6.28318; return [0, 1, 2].map(k => p[k] + S.getComponent(k) * Math.cos(a) * r1 + F.getComponent(k) * Math.sin(a) * r2); }); };
const fur = 0xe2d3ae;
// ribbed knitting: every second groove as an ink line down the rings
const ribs = (B, rings, w = .003, step = 2) => { const n = rings[0].length; for (let j = 0; j < n; j += step) for (let i = 1; i < rings.length; i++) B.seg(rings[i - 1][j], rings[i][j], w, undefined, .0003); };
const ribbed = (B, rings, c, w, step) => { loft(B, rings, { c, t: 'cloth' }); ribs(B, rings, w, step); };
// short strokes that make a surface furry
const tufts = (B, R, rings, n, w = .0028) => { for (let i = 0; i < n; i++) { const a = Math.floor(R() * (rings.length - 1)), b = Math.floor(R() * rings[0].length), c = (b + 1) % rings[0].length, u = R(), v = R(), p = [0, 1, 2].map(k => (rings[a][b][k] * (1 - u) + rings[a][c][k] * u) * (1 - v) + (rings[a + 1][b][k] * (1 - u) + rings[a + 1][c][k] * u) * v), q = [p[0] * 1.02, p[1], p[2] * 1.02], d = (R() - .5) * .02; B.seg(q, [q[0] * 1.012 + d * .4, q[1] - .011, q[2] * 1.012 + d * .3], w, 0x8d7850, 0); } };

// UGLY SWEATER: stands by itself, that is how often it was worn. One elbow is gone. The label sticks out at the hem.
export function sweater(P) {
  const B = P.part('body', { mat: 'cloth', hp: 5 }), n = 16, w = (y, rx, rz, z = 0) => oval(0, y, z, rx, rz, n);
  loft(B, [w(.07, .245, .125), w(.12, .27, .145), w(.26, .275, .15), w(.4, .262, .135), w(.485, .235, .115), w(.535, .16, .09, -.004), w(.56, .1, .078, -.01)], pl('sweater', { mirror: 1, v: [.12, 1] }));
  ribbed(B, [oval(0, 0, 0, .25, .125, 24), oval(0, .035, 0, .262, .134, 24), oval(0, .08, 0, .252, .13, 24)], 0xb04a36, .003, 1);
  ribbed(B, [oval(0, .54, -.01, .108, .084, 16), oval(0, .585, -.012, .122, .096, 16), oval(0, .612, -.014, .106, .082, 16), oval(0, .59, -.012, .085, .062, 16)], 0xb04a36, .003, 1); B.poly(oval(0, .575, -.012, .092, .07, 12).reverse(), { c: 0x3a1a15, ink: 0 });
  for (const s of [-1, 1]) { const p = [[s * .1, .455, 0], [s * .2, .445, 0], [s * .285, .39, .005], [s * .335, .3, .015], [s * .35, .19, .03], [s * .345, .1, .05]], d = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(5, i + 1)]; return b.map((v, k) => v - a[k]); }), r = [.045, .078, .082, .075, .068, .06]; loft(B, p.map((q, i) => tube(q, d[i], r[i], r[i] * .95, 10)), pl('sweater', { mirror: 1, uv: [.2, .98, .8, .12] }));
    ribbed(B, [[s * .345, .11, .05], [s * .342, .06, .058], [s * .34, .02, .064]].map((q, i) => tube(q, [0, -1, .15], [.054, .061, .052][i], [.054, .061, .052][i], 12)), 0xb04a36, .003, 1); }
  // the elbow, with threads hanging out of it, and a darned patch on the belly
  { const h = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, q = 1 + .22 * Math.sin(i * 2.6); const dx = Math.cos(a) * .036 * q - .012; return [-.338 + dx, .285 + Math.sin(a) * .044 * q, .02 + .076 * Math.sqrt(1 - (dx / .08) ** 2)]; }); B.poly(h, { c: 0x2c1713, ink: .004 }); for (const [x, y, l] of [[-.36, .27, .06], [-.345, .25, .085], [-.325, .258, .05]]) B.path([[x, y, .09], [x - .006, y - l * .5, .1], [x + .008, y - l, .092]], .003, 0xd8c79c, .001); }
  B.push(.15, .1, .132, .45, .0, .2); B.quad([-.035, -.03, 0], [.035, -.03, 0], [.035, .03, 0], [-.035, .03, 0], { c: 0x4f7f74, t: 'cloth', ink: .003 }); for (const [a, b] of [[[-.03, .03], [-.03, .042]], [[0, .03], [0, .042]], [[.03, .03], [.03, .042]], [[.035, 0], [.047, 0]], [[-.035, 0], [-.047, 0]], [[0, -.03], [0, -.042]]]) B.seg([...a, .001], [...b, .001], .003, 0xe2d3ae, 0); B.pop();
  const L = P.part('label', { at: [-.1, .05, .134], rot: [-.35, -.28, .06], parent: 'body', mat: 'cloth', hp: 1 }); L.quad([-.07, -.042, .001], [.07, -.042, .001], [.07, 0, .001], [-.07, 0, .001], pl('lab', { ink: .002 })); L.quad([.07, -.042, 0], [-.07, -.042, 0], [-.07, 0, 0], [.07, 0, 0], { c: 0xcbbb92, ink: 0 });
  P.spot('take', [0, .35, .1]); P.spot('page', [-.1, .46, .16]); let s = 0, v = 0;
  return { acts: { read: { time: .7, move() {} }, shake: { time: .8, move() {} } }, step(dt, t, p, st) { const r = over(st.read.k, 1.1), k = st.shake.k, h = hump(k, 0, .15, .75, 1); once(st, 'shake'); v += (Math.sin(k * 40) * 40 * h - s * 80 - v * 6) * Math.min(dt, .03); s += v * Math.min(dt, .03); p.body.position.y = .45 * r + .12 * h; p.body.rotation.set(.0, s * .25, s * .5); p.label.rotation.x = -.35 + .35 * r - Math.abs(s) * .5; } };
}

// SCARF: wound once and dropped, both ends hanging.
export function scarf(P, o = {}) {
  const B = P.part('scarf', { mat: 'cloth', hp: 2 }), red = o.green ? { c: 0x56805a, t: 'cloth' } : pl('wool'), pale = o.green ? { c: 0xd8b05a, t: 'cloth' } : { c: 0xecdcb4, t: 'cloth' }, deep = o.green ? 0x4b7350 : 0xb04a36;
  // one long roll that goes round twice, higher at the back so you look into the hole
  const N = 27, rings = [], cen = i => { const q = -1.2 + i / N * 13.6, u = i / N, R = .1 + .03 * u + .006 * Math.sin(q * 2.3); return [Math.sin(q) * R * 1.12, .2 - .138 * u + .005 * Math.sin(q * 1.7) - Math.cos(q) * .036 * Math.max(0, 1 - u) ** .6, Math.cos(q) * R]; };
  for (let i = 0; i <= N; i++) { const c = cen(i), n = cen(i + .5), m = cen(i - .5), D = new T.Vector3(n[0] - m[0], n[1] - m[1], n[2] - m[2]).normalize(), S = new T.Vector3(0, 1, 0).cross(D).normalize(), V = new T.Vector3().crossVectors(D, S), k = i === 0 || i === N ? .55 : 1 + .09 * Math.sin(i * 2.1); rings.push(Array.from({ length: 8 }, (_, j) => { const t = j / 8 * 6.28318, f = 1 + .07 * Math.sin(j * 2.6 + i * .5), x = Math.cos(t) * .042 * k * f, y = Math.sin(t) * .053 * k * f; return [c[0] + S.x * x + V.x * y, c[1] + S.y * x + V.y * y, c[2] + S.z * x + V.z * y]; })); }
  loft(B, rings, { ...red, mirror: 1, vr: 4 });
  // creases along the roll
  for (const [i0, j, l] of [[4, 1, 2], [8, 2, 3], [15, 1, 2], [20, 1, 3], [24, 1, 2], [17, 7, 3]]) for (let i = i0; i < i0 + l; i++) B.seg(rings[i][j], rings[i + 1][j], .0042, undefined, .001);
  const end = (n2, at0, pts, w) => { const E = P.part(n2, { at: at0, parent: 'scarf', mat: 'cloth', hp: 1 }), m = pts.length, R = pts.map(([x, y, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dy, dz), ny = dz / l, nz = -dy / l, h = w / 2 * Math.min(1, .55 + i * .16), t = .011; return [[h, 0], [h * .75, t], [-h * .75, t], [-h, 0], [-h * .75, -t], [h * .75, -t]].map(([u, v]) => [x + u, y + ny * v, z + nz * v]); });
    loft(E, R.slice(0, m - 4), red); for (let i = 0; i < 4; i++) loft(E, R.slice(m - 5 + i, m - 3 + i), i % 2 ? { c: deep, t: 'cloth' } : pale);
    const e = pts[m - 1]; for (let i = 0; i < 7; i++) { const u = (i - 3) * w / 7.4, d = (i * 37 % 5 - 2) * .004; E.pipe([[e[0] + u, e[1], e[2] - .003], [e[0] + u * 1.2 + d, .005 - at0[1], e[2] + .04 + d]], .0052, { c: deep, t: 'cloth', ink: 0, hull: 0 }, 3); }
    for (const [i, x] of [[1, .01], [2, -.015], [3, .02]]) if (i < m - 5) E.seg([R[i][1][0] * .5 + R[i][2][0] * .5 + x, R[i][1][1] + .001, R[i][1][2] + .001], [R[i + 1][1][0] * .5 + R[i + 1][2][0] * .5 + x * 1.3, R[i + 1][1][1] + .001, R[i + 1][1][2] + .001], .004); };
  end('endR', [.062, .118, .125], [[0, .02, -.02], [.006, .028, .014], [.014, .008, .046], [.022, -.034, .074], [.028, -.062, .098], [.032, -.076, .114], [.034, -.085, .126], [.037, -.094, .142], [.039, -.099, .154]], .125);
  end('endL', [-.05, .08, .128], [[0, .0, -.01], [-.008, .004, .018], [-.02, -.018, .044], [-.03, -.036, .062], [-.036, -.046, .078], [-.041, -.054, .09], [-.046, -.06, .104], [-.05, -.063, .115]], .115);
  P.spot('take', [0, .2, .12]); P.spot('neck', [0, .15, 0]); return { acts: { shake: { time: .8, move() {} } }, step(dt, t, p, st) { const k = st.shake.k, h = hump(k, 0, .2, .7, 1); once(st, 'shake'); p.scarf.position.y = .16 * h; p.scarf.rotation.y = Math.sin(k * 22) * .25 * h; p.endL.rotation.set(.75 * h, 0, Math.sin(k * 22 - .8) * .5 * h); p.endR.rotation.set(.75 * h, 0, Math.sin(k * 22 - 1.1) * .5 * h); } };
}

// ONE MITTEN, lying on its palm. The other one is somewhere.
export function mitten(P) {
  const B = P.part('mitten', { at: [0, .045, .1], rot: [-X + .16, .25, 0], mat: 'cloth', hp: 1 }), n = 14, W = (y, rx, rz, x = 0, z = 0) => oval(x, y, z, rx, rz, n);
  loft(B, [W(.02, .058, .036), W(.06, .074, .042), W(.11, .08, .042), W(.155, .076, .038, -.003), W(.19, .058, .03, -.005), W(.21, .032, .018, -.006), W(.217, .004, .003, -.006)], pl('mitten', { mirror: 1 }));
  const th = [[.055, .055, .004], [.088, .088, .006], [.108, .118, .006], [.112, .142, .005], [.112, .154, .004]], r = [.03, .031, .028, .019, .004]; loft(B, th.map((p, i) => tube(p, [i < 2 ? .8 : .25, 1, 0], r[i], r[i] * .85, 9)), pl('wool'));
  ribbed(B, [oval(0, -.055, 0, .05, .032, 18), oval(0, -.065, 0, .066, .044, 18), oval(0, -.02, 0, .073, .049, 18), oval(0, .03, 0, .064, .041, 18)], fur, .0028, 1); B.poly(oval(0, -.05, 0, .055, .035, 12).reverse(), { c: 0x3a1a15, ink: 0 });
  // the string that should have kept both together
  B.path([[.03, -.05, .03], [.06, -.09, .012], [.04, -.12, .0], [-.02, -.13, .0], [-.05, -.105, .0], [-.09, -.12, .0]], .006, 0xd8c79c, .002);
  P.spot('take', [0, .08, 0]); return { acts: { wave: { time: 1.1, move() {} } }, step(dt, t, p, st) { const k = st.wave.k, h = over(hump(k, 0, .2, .8, 1), .8); once(st, 'wave'); p.mitten.position.set(0, .045 + .08 * h, .1 * (1 - h)); p.mitten.rotation.set((-X + .16) * (1 - h), .25 * (1 - h), Math.sin(k * 26) * .35 * h); } };
}

// EAR-FLAP HAT. `tie`: the flaps go up and are knotted on top.
export function hat(P) {
  const B = P.part('cap', { at: [0, .165, 0], mat: 'cloth', hp: 3 }), lea = { c: 0x8f6242, t: 'cloth' }, wool = { c: 0xf0d6a2, t: 'cloth' }, n = 14, W = (y, r) => oval(0, y, -.005, r, r * 1.08, n), R = rnd(5);
  loft(B, [W(0, .132), W(.05, .138), W(.1, .127), W(.14, .098), W(.165, .055), W(.174, .004)], lea); loft(B, [W(.0, .128), W(.05, .122), W(.1, .1), W(.13, .04), W(.135, .004)].reverse(), { c: 0x4a2f22, t: 'cloth', hull: 0 });
  for (const a of [0, 1, 2]) B.path(Array.from({ length: 9 }, (_, i) => { const u = i / 8 * Math.PI, c = Math.cos(u) * .137, y = .04 + Math.sin(u) * .136, q = a * 1.047 + .52; return [Math.cos(q) * c, y, Math.sin(q) * c * 1.08 - .005]; }), .0032, undefined, .0005); ball(B, 0, .176, -.005, .013, { c: 0x6e4a32, hull: 1 }, 7, 4, [1, .6, 1]);
  // sheepskin: a cushion with a scalloped edge. f(u, v, h) puts a point of the cushion in space, u and v from -1 to 1, h is how thick
  const fleece = (D, f, m, dir, dots) => { const ring = (k, h, sc) => Array.from({ length: m }, (_, i) => { const t = i / m * 6.28318, c = Math.cos(t), s = Math.sin(t), q = k * (1 - (i % 2) * sc) / Math.pow(c ** 4 + s ** 4, .25); return f(dir * c * q, s * q, h); }); loft(D, [ring(.86, -.1, 0), ring(1, .35, .1), ring(.8, 1, .04), ring(.42, 1.12, 0), ring(.02, 1.14, 0)], wool);
    for (let i = 0; i < dots; i++) { const u = (R() * 2 - 1) * .74, v = (R() * 2 - 1) * .68, a = R() * 6.28, d = .035 + R() * .03, h = Math.max(Math.abs(u), Math.abs(v)) > .55 ? 1.04 : 1.1; D.seg(f(u, v, h), f(u + Math.cos(a) * d, v + Math.sin(a) * d * 1.6, h), .0038, i % 4 ? 0x9c7c4c : 0xfff2d0, .0012); } };
  fleece(B, (u, v, h) => { const a = u * 1.12, r = .134 + h * .036; return [Math.sin(a) * r, .034 + v * .052 + h * .004, Math.cos(a) * r * 1.08 - .005]; }, 34, 1, 38);
  // the low roll behind, from ear to ear
  loft(B, Array.from({ length: 13 }, (_, i) => { const a = 1.1 + i / 12 * 4.08, e = i % 2 ? .02 : .025; return Array.from({ length: 5 }, (_, j) => { const t = j / 5 * 6.28318, r = .143 + Math.cos(t) * e; return [Math.sin(a) * r, .008 + Math.sin(t) * e * 1.25, Math.cos(a) * r * 1.08 - .005]; }); }), wool);
  // the belt round the side
  for (const s of [-1, 1]) strap(B, Array.from({ length: 6 }, (_, i) => { const a = s * (1.0 + i * .36), r = .142; return [Math.sin(a) * r, .062 - i * .003, Math.cos(a) * r * 1.08 - .005]; }), .024, .006, { c: 0xa06e48 }, [0, 1, 0]);
  for (const s of [-1, 1]) { const L = P.part(s < 0 ? 'flapL' : 'flapR', { at: [s * .146, .012, 0], parent: 'cap', mat: 'cloth', hp: 1 }), f = (u, v, h) => [s * (.008 - h * .032), -.064 + v * .082, u * (.069 + v * .012)];
    fleece(L, f, 20, s, 10); const pan = (k, x) => Array.from({ length: 9 }, (_, i) => { const t = i / 9 * 6.28318, c = Math.cos(t), y = Math.sin(t), q = k / Math.pow(c ** 4 + y ** 4, .25), g = f(-s * c * q, y * q, 0); return [s * x, g[1] + .008, g[2]]; }); loft(L, [pan(.84, .004), pan(.8, .02), pan(.02, .023)], { ...lea, c: 0xa06e48, hull: 0 });
    strap(L, [[s * .022, -.075, .012], [s * .027, -.115, .014], [s * .038, -.158, .02], [s * .06, -.174, .03], [s * .085, -.175, .04]], .026, .006, { c: 0xa87650 }, [0, 0, 1]); for (const [x, y, z] of [[.028, -.09, .013], [.033, -.125, .015], [.064, -.169, .032]]) ball(L, s * x, y, z, .0055, { c: C.brass, hull: 0, gloss: .6, ink: 0 }, 6, 4, [.8, .8, 1]); }
  P.round(0, 0, .16, 0, .34); P.spot('take', [0, .33, 0]); P.spot('head', [0, .165, 0]); let s = 0, v = 0;
  return { acts: { tie: { time: .7, move() {} }, shake: { time: .7, move() {} } }, step(dt, t, p, st) { const k = st.shake.k, h = hump(k, 0, .2, .7, 1), e = over(st.tie.k, 1.3); once(st, 'shake'); v += (Math.cos(k * 30) * 50 * h - s * 90 - v * 6) * Math.min(dt, .03); s += v * Math.min(dt, .03); p.cap.position.y = .176 - .15 * e * (1 - h) + .08 * h; p.cap.rotation.z = s * .2; p.flapL.rotation.z = -3.5 * e + s * .5 - Math.abs(s) * .3 - .06; p.flapR.rotation.z = 3.5 * e + s * .5 + Math.abs(s) * .3 + .06; } };
}
