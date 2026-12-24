// The yard pine: heavy boughs in tiers, snow on every bough, a cable of big bulbs wound round it. Bump it and the snow comes down.
import { egg, lathe, litUp, limb, Bulbs, rnd, lerp, geo, foot, smooth, clamp, TAU, SNOW, INK } from './util.js';
const G = [0x3c5a42, 0x34503d, 0x446349];
// one tier: a drooping skirt of branch fans. at(angle, t) is its skin: t 0 near the trunk, 1 at the tips
export function tier(k, y, hang, r, n, R) {
  const a0 = R() * 6, F = Array.from({ length: n }, () => ({ l: .88 + R() * .2, d: (R() - .4) * .16 }));
  const at = (a, t, tooth = 0, up = 0) => {
    const q = (((a - a0) / TAU * n) % n + n) % n, i = Math.floor(q), u = (q - i) * 2 - 1, f = F[i % n], c = 1 - Math.abs(u) ** 2.2, l = r * f.l * (1 - .24 * t * (1 - c)) * (1 + tooth * .11 * t), s = .1 + .9 * t;
    const h = y + hang * (t < .55 ? 1 - t * 1.06 : .417 - (t - .55) * .927) - hang * t * t * (f.d + (1 - c) * .1) - Math.max(0, tooth) * .07 * hang * t * t - (1 - c) * hang * .1 * t + up;
    return [Math.cos(a) * l * s, h, Math.sin(a) * l * s];
  };
  return { at, n, mid: i => a0 + (i + .5) / n * TAU, step: TAU / n, a0 };
}
export function skirt(B, q, m, far, c, ink) {
  const N = q.n * m, rows = far ? [0, .55, 1] : [0, .55, 1], p = [], id = [];
  for (const t of rows) for (let j = 0; j < N; j++) p.push(q.at(q.a0 + (j + .001) / N * TAU, t, t === 1 ? (j % 2 ? 1 : -.6) : 0));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, d = a + N, e = b + N; id.push(a, b, d, b, e, d); }
  B.add(geo(p, id), { c, ink: 0 }); if (!far) { const e = p.slice(-N); B.path([...e, e[0]], ink, INK, 0); }
  // the dark inside
  const h = (rows.length - 1) * N, P = p.slice(h), u = [], y = P.reduce((s, v) => s + v[1], 0) / N; P.push([0, y + (p[0][1] - y) * .45, 0]); for (let j = 0; j < N; j++) u.push(N, j, (j + 1) % N); B.add(geo(P, u), { c: 0x1d3027, ink: 0 });
}
// a heavy pillow of snow lying on one fan: middle at angle a, t; half as wide as w (radians), half as long as l (t)
export function pillow(S, q, a, t, w, l, h, R, far) {
  const n = far ? 13 : 12, rings = far ? [1] : [.62, 1], p = [q.at(a, t, 0, h)], id = [], o = R() * 6;
  for (const g of rings) for (let i = 0; i < n; i++) { const u = i / n * TAU, e = far ? (i % 2 ? 1.12 : .82) + .12 * Math.sin(i * 2.3 + o) : 1 + (g === 1 ? .1 * Math.sin(u * 4 + o) + .04 * Math.sin(u * 7 + o * 2) : 0), f = Math.cos(u); p.push(q.at(a + Math.sin(u) * g * e * w * (.86 + .14 * f), clamp(t + f * g * e * l, .02, .97), 0, g === 1 ? -.012 * h : h * .82)); }
  for (let i = 0; i < n; i++) { const e = (i + 1) % n; id.push(0, 1 + e, 1 + i); if (!far) id.push(1 + i, 1 + e, 1 + n + i, 1 + e, 1 + n + e, 1 + n + i); }
  const n0 = S.solid.n.length; S.add(geo(p, id), { c: SNOW, snow: 1, ink: 0, gloss: .75 }); litUp(S, n0, .35);
}
export function pine(P, o = {}) {
  const H = o.h || 3.4, far = o.far, R = rnd(o.seed || 1), W = H * .41, T0 = P.part('tree', { mat: 'wood', hp: 40 }), F = P.part('ground', { mat: 'snow' }), tiers = far ? 4 : o.tiers || 5, y0 = H * .175, sn = o.snow ?? 1, acts = {};
  limb(T0, [[0, -.05, 0], [0, H * .05, 0], [.01, H * .2, 0], [0, H * .6, 0]], [H * .062, H * .042, H * .036, H * .012], { c: 0x6d5038, t: 'wood', ends: 0 }, far ? 5 : 8, (u, i) => i ? 1 : 1 + .28 * Math.max(0, Math.sin(u * 3)));
  const S = sn ? [0, 1, 2].slice(0, far ? 1 : 3).map(i => P.part('snow' + i, { parent: 'tree', mat: 'snow' })) : null, rad = y => W * Math.max(.02, 1 - (y - y0) / (H - y0)) ** .92;
  const skins = [], gap = (H * .9 - y0) / tiers, hang = gap * 1.5;
  for (let k = 0; k < tiers; k++) { const r = rad(y0 + gap * k) * 1.04, n = far ? 7 - (k >> 1) : Math.max(5, 9 - k), q = tier(k, y0 + gap * k, hang, r, n, R), h = H * .03 * (1 - k * .06); skins.push(q); skirt(T0, q, far ? 2 : 6, far, G[k % 3], .013 + H * .0016);
    if (S) for (let i = 0; i < n; i++) { if (R() > sn * .9 && k < tiers - 1) continue; const wide = R() < .35; pillow(S[far ? 0 : Math.min(2, k * 3 / tiers | 0)], q, q.mid(i) + (wide ? .2 : (R() - .5) * .2) * q.step, .6 + R() * .08, q.step * (wide ? .72 : .5), .34 + R() * .05, h * (.85 + R() * .4), R, far); } }
  // the top: thin and crooked, under a cap that has slipped a little
  { const b = H * .012, yb = H * .84, pt = [[0, yb, 0], [b * .6, H * .9, b * .4], [b * 2, H * .955, 0], [b * 1.2, H, b * .5]]; limb(T0, pt, [H * .062, H * .037, H * .016, .004], { c: G[0], hull: far ? 0 : 1, ends: 0 }, far ? 5 : 9, (u, i) => 1 + (i < 2 ? .16 : 0) * Math.sin(u * 4 + i * 2));
    const n0 = S?.at(-1).solid.n.length; if (S) limb(S.at(-1), pt.map((p, i) => i ? [p[0] + .004, p[1] + H * .01, p[2]] : [p[0], yb + H * .035, p[2]]), [H * .058, H * .042, H * .023, H * .007], { c: SNOW, snow: 1, gloss: 1, hull: far ? 0 : 1, ends: 0 }, far ? 5 : 9, (u, i) => 1 + (i ? .04 : .2) * Math.sin(u * 3 + 1)); if (S) litUp(S.at(-1), n0, .5); }
  if (!far) foot(F, H * .24, H * .21, H * .035, 3 + (o.seed || 1), 14);
  let L; if (o.lights) { L = new Bulbs(P, 'bulbs', { parent: 'tree' }); const turns = o.turns || 3.1, n = o.n || 14, cab = [], q = t => { const y = lerp(H * .2, H * .86, t), a = t * turns * TAU - 1.9; return [a, y]; }, bs = o.bs || .8 + H * .06;
    for (let i = 0; i <= n * 6; i++) { const t = i / (n * 6), [a, y] = q(t ** .85), s = Math.abs(Math.sin(i / 6 * Math.PI)), r = rad(y - H * .05) * .97 + .02; cab.push([Math.cos(a) * r, y - s * .05 * H * (1 - t * .5) * .8, Math.sin(a) * r]); } T0.path(cab, .022, 0x1c211a, 0); { const [x, y, z] = cab[0], g = [[x, y, z], [x * 1.1, y * .5, z * 1.12], [x * 1.05, .02, z * 1.25], [x * .6, .02, z * 1.5]]; F.path(g, .022, 0x1c211a, 0); F.box(x * .6 - .04, x * .6 + .04, 0, .05, z * 1.5 - .09, z * 1.5, { c: 0x2c3a33, ink: .008 }); }
    for (let i = 0; i < n; i++) { const p = cab[i * 6 + 3]; const g = 1 + .07 / Math.hypot(p[0], p[2]); L.add(p[0] * g, p[1], p[2] * g, i, bs, !(o.dead || []).includes(i)); } acts.out = { time: 1.1, move(k, p) { if (!p.bulbs.userData.set) L.start(p); L.at.forEach((b, i) => L.set(p, i, b.first && k <= (i + .5) / n ? 1 : 0)); } }; }
  // dressed up: star, baubles hanging from the tips, tinsel in loops
  if (o.trim) { const D = P.part('trim', { parent: 'tree', mat: 'glass' }), RR = rnd(77 + (o.seed || 0)), C = [0xb23a2b, 0xd39a35, 0x4f7f8c, 0xb23a2b, 0xc9bf9e];
    for (let k = 0; k < tiers; k++) { const q = skins[k], y = y0 + gap * k; for (let i = 0; i < q.n; i++) { if ((i + k) % 2) continue; const p = q.at(q.mid(i) + (RR() - .5) * .1, 1), r = H * (.017 + RR() * .008), c = C[(i + k * 2) % 5], yy = p[1] - r * 1.5; D.seg([p[0], p[1] + .02, p[2]], [p[0], yy + r, p[2]], .009, INK, 0); egg(D, p[0], yy, p[2], r, r, r, { c, gloss: 1 }, 7, 5); lathe(D.push(p[0], yy + r * .85, p[2]), [[r * .3, 0], [r * .28, r * .35], [0, r * .36]], { c: 0xb99a48, t: 'metal' }, 5); D.pop(); if (i % 3 === 0) { const a = q.mid(i), s = [Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02]; D.path([[-.6, .1], [-.2, -.12], [.25, .12], [.6, -.08]].map(([u, v]) => [p[0] + s[0] * Math.sqrt(1 - u * u) - Math.sin(a) * r * u, yy + v * r, p[2] + s[1] * Math.sqrt(1 - u * u) + Math.cos(a) * r * u]), .009, 0xe9dfc2, 0); } }
      const t = []; for (let j = 0; j <= 36; j++) { const a = j / 36 * TAU, e = q.at(a, .78, 0, H * .012); t.push([e[0] * 1.03, e[1] - Math.abs(Math.sin(j / 36 * Math.PI * q.n)) * H * .012, e[2] * 1.03]); } if (k % 2 === 0) { D.path(t, .026, 0xd8ae48, 0); for (let j = 0; j < 72; j++) { const e = t[j >> 1], b = j * 2.4; D.seg([e[0] - Math.cos(b) * .03, e[1] - Math.sin(b) * .03, e[2]], [e[0] + Math.cos(b) * .03, e[1] + Math.sin(b) * .03, e[2]], .009, j % 3 ? 0xefd68c : 0x9a7428, 0); } } }
    const s = [], r = H * .05; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2; s.push([Math.cos(a) * r * (i % 2 ? .42 : 1), Math.sin(a) * r * (i % 2 ? .42 : 1)]); } D.push(H * .014, H * 1.03, 0, .3, 0, .12); for (const z of [1, -1]) { const v = [[0, 0, z * r * .3], ...s.map(([x, y]) => [x, y, 0])], id = []; for (let i = 0; i < 10; i++) z > 0 ? id.push(0, 1 + i, 1 + (i + 1) % 10) : id.push(0, 1 + (i + 1) % 10, 1 + i); D.add(geo(v, id, null, 1), { c: 0xe0a93a, t: 'metal', e: .35, ink: 0 }); } D.path([...s, s[0]].map(([x, y]) => [x, y, 0]), .015, INK, 0); D.pop(); }
  P.round(0, 0, H * .07, 0, H * .5); P.round(0, 0, W * .6, H * .12, H * .5); P.spot('top', [0, H, 0], [0, 0, 0], 'tree');
  if (S && !far) acts.bump = { time: 1.5, move(k, p) { const w = Math.sin(k * 26) * (1 - k) ** 2 * .07; p.tree.rotation.set(w * .6, 0, w); // the snow lets go from the top down, slides out, drops and is gone in the heap at the foot. SOUND: branches creak, soft thump of snow
      S.forEach((_, i) => { const g = p['snow' + i], d = clamp((k - .06 - (2 - i) * .09) / .42), y = H * (.1 + i * .27); g.position.set(0, -d * d * y * 1.05, 0); g.scale.set(1 + d * .28, 1 - d * .55, 1 + d * .28); g.rotation.y = d * .3; g.visible = d < 1; }); const h = smooth((k - .3) / .4); p.ground.scale.set(1 + h * .75, 1 + h * 1.3, 1 + h * .75); } };
  return { acts: { ...(acts.bump && { bump: acts.bump }), ...(acts.out && { out: acts.out }) } };
}
