// The Christmas tree in its zinc bucket. Knock it and it rocks in the bucket, the big baubles swing on their own.
import { K, T, A, INK, rnd, cyl, lathe, ball, torus, disc, rod, spring, push, patch } from './lib.js';
const TAU = Math.PI * 2, G = [0x2c5544, 0x254a3c, 0x33604a], GL = [0x4a7a58, 0x416f52, 0x528260];
// one tier: a drooping skirt of branch fans, cut into teeth. at(angle, t) is its skin: t 0 near the trunk, 1 at the tips
function tier(y, hang, r, n, R) {
  const a0 = R() * 6, F = Array.from({ length: n }, () => ({ l: .86 + R() * .26, d: (R() - .4) * .2 }));
  return { n, a0, mid: i => a0 + (i + .5) / n * TAU, at(a, t, tooth = 0, up = 0) { const q = (((a - a0) / TAU * n) % n + n) % n, i = Math.floor(q), u = (q - i) * 2 - 1, f = F[i % n], c = 1 - Math.abs(u) ** 2.2, l = r * f.l * (1 - .26 * t * (1 - c)) * (1 + tooth * .12 * t) + up, s = .1 + .9 * t;
    return [Math.cos(a) * l * s, y + hang * (t < .55 ? 1 - t * 1.06 : .417 - (t - .55) * .75) - hang * t * t * (f.d + (1 - c) * .1) - Math.max(0, tooth) * .1 * hang * t * t - (1 - c) * hang * .1 * t + up * .6, Math.sin(a) * l * s]; } };
}
const skin = (p, id) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p.flat()), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length * 2), 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
function skirt(B, q, m, k, R, light) {
  const N = q.n * m, rows = [0, .55, 1], p = [], id = [], u = []; for (const t of rows) for (let j = 0; j < N; j++) p.push(q.at(q.a0 + (j + .001) / N * TAU, t, t === 1 ? (j % 2 ? 1 : -.6) : 0));
  for (let i = 0; i < 2; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; id.push(a, b, a + N, b, b + N, a + N); } B.add(skin(p, id), { c: G[k % 3], ink: 0 }); const e = p.slice(-N); B.path([...e, e[0]], .013, INK, 0);
  const P = p.slice(N * 2), y = P.reduce((s, v) => s + v[1], 0) / N; P.push([0, y + (p[0][1] - y) * .45, 0]); for (let j = 0; j < N; j++) u.push(N, j, (j + 1) % N); B.add(skin(P, u), { c: 0x14261f, ink: 0 });
  // brush strokes: light tufts on every bough, dark needles between them
  for (let i = 0; i < q.n; i++) { const a = q.mid(i), w = TAU / q.n; for (let j = 0; j < (light ? 2 : 3); j++) { const c = a + (R() - .5) * w * .7, t = .42 + R() * .3, l = .16 + R() * .14, d = w * .09; B.poly([q.at(c - d, t, 0, .006), q.at(c + (R() - .5) * d, t + l, 0, .008), q.at(c + d, t + .03, 0, .006), q.at(c, t - .1, 0, .006)], { c: GL[(i + j) % 3], ink: 0 }); } for (let j = 0; j < (light ? 2 : 4); j++) { const c = a + (R() - .5) * w * .85, t = .35 + R() * .35; B.seg(q.at(c, t, 0, .006), q.at(c + (R() - .5) * .05, t + .2, 0, .006), .008, 0x14261f, 0); } }
}
export function tree(P, opt = {}) {
  const H = opt.h ?? 2.15, R = rnd(opt.seed ?? 5), C = P.part('bucket', { mat: 'metal', hp: 15 }), y0 = .3, B = P.part('tree', { at: [0, y0, 0], mat: 'wood', hp: 30 }), tip = H - y0 - .2, lean = opt.lean ?? .055, yb = .06, W = H * .325, rad = y => W * Math.max(.03, 1 - (y - yb) / (tip * 1.04 - yb)) ** .9;
  lathe(C, [[.165, 0], [.215, .3], [.23, .305], [.23, .33], [.205, .33]], { c: 0x8f9488, t: 'metal', keepUV: [1.3, .35] }, 14); for (const y of [.1, .22]) torus(C, 0, y, 0, .17 + y * .165, .007, { rx: Math.PI / 2, c: 0x7c8177, hull: 0, ts: 3 }, 14); disc(C, null, 0, .3, 0, .21, { c: 0x4a3626, pl: 0, seg: 12 }); for (const s of [-1, 1]) torus(C, s * .235, .24, 0, .04, .008, { ry: Math.PI / 2, c: K.iron, hull: 0, ts: 3 }, 8);
  for (const [a, l] of [[.4, .13], [2.2, .11], [4.1, .14], [5.3, .1]]) C.box(Math.cos(a) * .1 - .02, Math.cos(a) * .1 + .03, .3, .3 + l * .4, Math.sin(a) * .1 - .02, Math.sin(a) * .1 + .04, { c: 0x77705c, t: 'paint', ink: .007 });
  cyl(B, 0, -.05, 0, .05, tip * .6, { r2: .03, c: 0x5b3d26, t: 'wood', seg: 7 });
  const tiers = opt.tiers ?? 6, gap = (tip * .93 - yb) / tiers; for (let k = 0; k < tiers; k++) skirt(B, tier(yb + gap * k, gap * 1.6, rad(yb + gap * k) * 1.05, Math.max(5, 9 - k), R), 6, k, R, opt.light);
  rod(B, [[0, tip * .86, 0], [.01, tip * .95, .006], [0, tip + .02, 0]], .05, { taper: .008, c: G[1], seg: 7 });
  const on = (y, a, k = 1) => { const r = (rad(y - gap * .25) * .93 + .03) * k; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  // tinsel, thick and shaggy, hung in loops by somebody in a hurry
  { const N = opt.light ? 54 : 72, q = []; for (let i = 0; i <= N; i++) { const t = i / N, a = 1.1 - t * TAU * 2.6, y = .2 + t * (tip * .84 - .2) - .05 * Math.abs(Math.sin(i / N * 16)); q.push(on(y, a, 1.03)); } for (let i = 0; i < N; i++) { const a = q[i], b = q[i + 1], o = Math.atan2((a[2] + b[2]) / 2, (a[0] + b[0]) / 2), X = Math.cos(o), Z = Math.sin(o), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], w = .036 + R() * .012, c = { c: [0xd9dcc9, 0xb7c3b8, 0xe6e4cf][i % 3], ink: 0, e: .18 };
      B.poly([[a[0], a[1] - .02, a[2]], [b[0], b[1] - .02, b[2]], [m[0] + X * .02, m[1] + w * 1.4, m[2] + Z * .02]], c); B.poly([[b[0], b[1] + .02, b[2]], [a[0], a[1] + .02, a[2]], [m[0] + X * .02, m[1] - w * 1.4, m[2] + Z * .02]], c); B.poly([[a[0] - X * .01, a[1], a[2] - Z * .01], [m[0] + X * w * 1.5, m[1] + .012, m[2] + Z * w * 1.5], [b[0] - X * .01, b[1], b[2] - Z * .01]], c); if (i % 2) B.seg([m[0] + X * .022, m[1] + w * 1.2, m[2] + Z * .022], [m[0] + X * .022, m[1] - w * 1.2, m[2] + Z * .022], .006, 0x6d7d74, 0); } }
  // warm bulbs, big worn baubles
  for (let i = 0; i < (opt.light ? 16 : 22); i++) { const a = i * 2.4 + .3, y = .1 + ((i * .5698) % 1) * (tip * .82), p = on(y, a, .97); ball(B, ...p, .021, { c: [0xffc65a, 0xf0803a, 0xffe09a][i % 3], e: 1, hull: 0 }, 5); }
  const bc = [0xb83427, 0xd19a2c, 0x7d8a3a, 0xb4532c], bauble = (D, x, y, z, r, c) => { D.push(x, y, z); ball(D, 0, -r - .02, 0, r, { c, gloss: 1 }, 7); cyl(D, 0, -.034, 0, r * .3, .026, { c: K.brass, ink: 0, seg: 5, hull: 0, open: 1 }); const a = Math.atan2(x, z); D.push(0, -r - .02, 0, a); patch(D, r * .3, -r * .3, r * .93, r * .5, r * .4, c & 7, { c: 0xd2c49a, t: 'none' }); D.pop(); D.pop(); };
  for (let i = 0; i < (opt.light ? 11 : 14); i++) { const a = i * 2.4 + .9, y = .16 + ((i * .7548) % 1) * (tip * .74); bauble(B, ...on(y, a, 1.03), .046 + R() * .014, bc[i % 4]); }
  // these swing by themselves; one is a tin rocket
  const big = []; for (const [i, [a, y, c]] of [[1.15, .62, 0xb83427], [1.75, 1.0, 0xd19a2c], [.75, .86, 0], [1.6, .28, 0xd19a2c], [2.4, .5, 0xb83427]].slice(0, opt.light ? 3 : 5).entries()) { const n = 'b' + i, D = P.part(n, { at: on(y, a, 1.06), parent: 'tree', mat: 'glass', hp: 1 }); big.push(n);
    if (c) bauble(D, 0, 0, 0, .07, c); else { lathe(D.push(0, -.2, 0), [[.022, 0], [.038, .05], [.038, .1], [.022, .15], [0, .19]], { c: 0xd9cfab, gloss: 1 }, 8); cyl(D, 0, .06, 0, .0385, .03, { c: K.red, ink: 0, seg: 8, hull: 0 }); lathe(D, [[.024, .145], [0, .195]], { c: K.red, hull: 0 }, 8); for (const q of [0, 2.09, 4.19]) { D.push(0, 0, 0, q); D.poly([[.03, .07, 0], [.072, .0, 0], [.06, -.035, 0], [.02, .01, 0]], { c: K.red, ink: .007 }); D.pop(); } D.pop(); } }
  // the star sits crooked
  { const S = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + Math.PI + i * Math.PI / 5, r = i % 2 ? .058 : .135; return [Math.cos(a) * r, Math.sin(a) * r]; }), D = P.part('star', { at: [.01, tip - .02, 0], rot: [0, .15, -.2], parent: 'tree', mat: 'metal', hp: 2 }); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = S[i], b = S[(i + 1) % 10]; D.poly(s > 0 ? [[0, .07, .035], [a[0], a[1] + .07, 0], [b[0], b[1] + .07, 0]] : [[0, .07, -.035], [b[0], b[1] + .07, 0], [a[0], a[1] + .07, 0]], { c: i % 2 ? 0xe2ab3a : 0xc88a26, e: .55, ink: s > 0 ? .006 : 0 }); } cyl(D, 0, -.06, 0, .02, .07, { c: K.brass, ink: 0, seg: 6, hull: 0 }); }
  P.round(0, 0, .3, 0, H * .7, 'tree'); P.spot('under', [0, 0, .75]); P.light([0, 1.0, .7], opt.reach ?? 1.4, opt.glow || [1.04, .9, .55]);
  const rx = spring(26, 1.5), rz = spring(22, 1.4), sw = big.map((_, i) => spring(70 + i * 9, 1.1)); let fall = 0;
  // sounds: needles rustling, glass balls ticking, the bucket scraping
  return { acts: { knock: push(() => { rz.kick(1.5); rx.kick(-.7); sw.forEach((s, i) => s.kick(3 + i * .5)); }), fall: { time: 1.5, move(k) { const q = Math.min(1, k * 1.5); fall = q * q * 1.42 - (k > .667 ? Math.abs(Math.sin((k - .667) * 18)) * .09 * (1 - k) * 3 : 0); } } },
    step(dt, t, p) { const x = rx.step(dt), z = rz.step(dt); p.tree.rotation.set(x, 0, z - fall - lean); p.bucket.rotation.z = z * .25 - fall * .2; big.forEach((n, i) => { p[n].rotation.z = sw[i].step(dt) - z + fall * .9; p[n].rotation.x = -x; }); } };
}
