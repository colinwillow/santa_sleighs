// The yard pine: heavy boughs in tiers, snow on every bough, a cable of big bulbs wound round it. Bump it and the snow comes down.
import { limb, Bulbs, rnd, lerp, geo, foot, smooth, clamp, TAU, SNOW, INK } from './util.js';
const G = [0x3c5a42, 0x34503d, 0x446349];
// one bough: a fan with torn edges, thick in the middle, hanging at the tip. Returns its spine so that snow can lie on it
function bough(B, S, a, y, r0, r1, w, dy, R, o) {
  const c = Math.cos(a), s = Math.sin(a), at = (r, q, h) => [c * r - s * q, h, s * r + c * q], L = r1 - r0, n = o.teeth, drop = t => y - dy * (t ** .78) - .02 * L, E = [], up = [];
  // edge from the left root round the tip to the right root, zigzag
  for (let i = 0; i <= n * 2; i++) { const f = i / (n * 2) * 2 - 1, t = 1 - Math.abs(f) ** 1.7 * .8, tooth = i % 2 ? 1.0 : .8, W = w * Math.sin(clamp(Math.abs(f) * 1.35) * 1.45) * Math.sign(f), k = tooth + (R() - .5) * .09; E.push(at(r0 + L * t * k, W * (.8 + .2 * tooth) * (.94 + R() * .12), drop(t * k) - Math.abs(W) * .34 - (i % 2 ? .05 * L : 0))); }
  const sp = [0, .4, .75].map(t => at(r0 + L * t, 0, drop(t) + .13 * w * (1 - t * .4))), P = [...sp, ...E], id = [], m = E.length, und = P.length;
  const near = i => { const t = 1 - Math.abs(i / (m - 1) * 2 - 1); return t > .72 ? 2 : t > .3 ? 1 : 0; }; for (let i = 0; i < m - 1; i++) { const a0 = near(i), a1 = near(i + 1); id.push(a0, 3 + i + 1, 3 + i); if (a0 !== a1) id.push(a0, a1, 3 + i + 1); }
  B.add(geo(P, id), { c: G[R() * 3 | 0], ink: 0 });
  // the dark belly under it
  P.push(at(r0, 0, y - dy * .55 - .1 * w), at(r0 + L * .55, 0, drop(.55) - .16 * w)); const u = []; for (let i = 0; i < m - 1; i += 2) { const t = 1 - Math.abs(i / (m - 1) * 2 - 1) > .45 ? 1 : 0; u.push(und + t, 3 + i, 3 + Math.min(m - 1, i + 2)); } B.add(geo(P, u), { c: 0x22372c, ink: 0 });
  if (o.ink) { B.path(E, o.ink, INK, 0); for (const i of [1, 3, n * 2 - 3, n * 2 - 1]) if (E[i]) B.seg([lerp(sp[1][0], E[i][0], .35), lerp(sp[1][1], E[i][1], .3), lerp(sp[1][2], E[i][2], .35)], [lerp(sp[1][0], E[i][0], .8), lerp(sp[1][1], E[i][1], .76), lerp(sp[1][2], E[i][2], .8)], o.ink * .7, INK, 0); }
  if (S) { const k = .8 + R() * .16, sk = [], tip = o.teeth; for (let i = 0; i <= tip * 2; i++) { const f = i / (tip * 2) * 2 - 1, t = 1 - Math.abs(f) ** 1.7 * .8, tooth = i % 2 ? 1 : .74 + R() * .1, W = w * .95 * Math.sin(clamp(Math.abs(f) * 1.35) * 1.45) * Math.sign(f) * tooth; sk.push(at(r0 + L * t * k * tooth, W, drop(t * k * tooth) - Math.abs(W) * .3 + .035 * L + .01)); }
    const top = [0, .36, .7].map(t => at(r0 + L * t, 0, drop(t) + .13 * w + .075 * L + .012)), Q = [...top, ...sk], ix = []; for (let i = 0; i < sk.length - 1; i++) { const a0 = near(i), a1 = near(i + 1); ix.push(a0, 3 + i + 1, 3 + i); if (a0 !== a1) ix.push(a0, a1, 3 + i + 1); } S.add(geo(Q, ix), { c: SNOW, snow: 1, ink: 0, gloss: .6 }); if (o.ink) S.path(sk, o.ink * .55, 0x3f5a50, 0); }
}
export function pine(P, o = {}) {
  const H = o.h || 3.4, far = o.far, R = rnd(o.seed || 1), W = H * .41, T0 = P.part('tree', { mat: 'wood', hp: 40 }), F = P.part('ground', { mat: 'snow' }), tiers = far ? 4 : o.tiers || 6, y0 = H * .155, sn = o.snow ?? 1, acts = {};
  limb(T0, [[0, -.05, 0], [0, H * .05, 0], [.01, H * .2, 0], [0, H * .6, 0]], [H * .062, H * .042, H * .036, H * .012], { c: 0x6d5038, t: 'wood', ends: 0 }, far ? 5 : 8, (u, i) => i ? 1 : 1 + .28 * Math.max(0, Math.sin(u * 3)));
  const S = sn ? [0, 1, 2].slice(0, far ? 1 : 3).map(i => P.part('snow' + i, { parent: 'tree', mat: 'snow' })) : null, rad = y => W * Math.max(.02, 1 - (y - y0) / (H - y0)) ** .92;
  const gap = (H - y0) / (tiers + .45), hang = gap * 1.5;
  for (let k = 0; k < tiers; k++) { const f = k / tiers, ye = y0 + gap * k, r = rad(ye), n = far ? 5 : Math.max(4, Math.round(8.4 - k * .85)), a0 = R() * 6;
    for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - .5) * .35) / n * TAU, l = r * (.86 + R() * .24) * (k === tiers - 1 ? .86 : 1), d = hang * (k === tiers - 1 ? .8 : 1) * (.92 + R() * .16); bough(T0, S && (R() < sn * .93 ? S[far ? 0 : Math.min(2, k * 3 / tiers | 0)] : null), a, ye + hang * (k === tiers - 1 ? .8 : 1) + (R() - .5) * gap * .1, 0, l, l * Math.min(1.05, 4 / n), d, R, { teeth: far ? 3 : k > 3 ? 3 : 5 - (k > 1), ink: far ? 0 : .011 + H * .0012 }); } }
  // the top: a spike with its own cap
  { const n = far ? 4 : 5, c = [[0, H, 0]], id = [], yb = H - gap * 1.3, rb = rad(yb) * .92; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? .7 : 1; c.push([Math.cos(a) * rb * q * 1.12, yb + (i % 2 ? .16 : 0) * gap, Math.sin(a) * rb * q * 1.12]); } for (let i = 0; i < n * 2; i++) id.push(0, 1 + (i + 1) % (n * 2), 1 + i); T0.add(geo(c, id), { c: G[0], ink: 0, hull: far ? 0 : 1 });
    if (S) S.at(-1).add(geo(c.map(([x, y, z], i) => i ? [x * .8, y + (i % 2 ? .5 : .3) * gap, z * .8] : [x, y + H * .016, z]), id), { c: SNOW, snow: 1, ink: 0, gloss: .6, hull: far ? 0 : 1 }); }
  if (!far) foot(F, H * .24, H * .21, H * .035, 3 + (o.seed || 1), 14);
  let L; if (o.lights) { L = new Bulbs(P, 'bulbs', { parent: 'tree' }); const turns = o.turns || 3.1, n = o.n || 14, cab = [], q = t => { const y = lerp(H * .2, H * .86, t), a = t * turns * TAU - 1.9; return [a, y]; }, bs = o.bs || .8 + H * .06;
    for (let i = 0; i <= n * 6; i++) { const t = i / (n * 6), [a, y] = q(t ** .85), s = Math.abs(Math.sin(i / 6 * Math.PI)), r = rad(y - H * .05) * .97 + .02; cab.push([Math.cos(a) * r, y - s * .05 * H * (1 - t * .5) * .8, Math.sin(a) * r]); } T0.path(cab, .022, 0x1c211a, 0); { const [x, y, z] = cab[0], g = [[x, y, z], [x * 1.1, y * .5, z * 1.12], [x * 1.05, .02, z * 1.25], [x * .6, .02, z * 1.5]]; F.path(g, .022, 0x1c211a, 0); F.box(x * .6 - .04, x * .6 + .04, 0, .05, z * 1.5 - .09, z * 1.5, { c: 0x2c3a33, ink: .008 }); }
    for (let i = 0; i < n; i++) { const p = cab[i * 6 + 3]; L.add(p[0] * 1.03, p[1], p[2] * 1.03, i, bs, !(o.dead || []).includes(i)); } acts.out = { time: 1.1, move(k, p) { if (!p.bulbs.userData.set) L.start(p); L.at.forEach((b, i) => L.set(p, i, b.first && k <= (i + .5) / n ? 1 : 0)); } }; }
  P.round(0, 0, H * .07, 0, H * .5); P.round(0, 0, W * .6, H * .12, H * .5); P.spot('top', [0, H, 0], [0, 0, 0], 'tree');
  if (S && !far) acts.bump = { time: 1.5, move(k, p) { const w = Math.sin(k * 26) * (1 - k) ** 2 * .07; p.tree.rotation.set(w * .6, 0, w); // the snow lets go from the top down, slides out, drops and is gone in the heap at the foot. SOUND: branches creak, soft thump of snow
      S.forEach((_, i) => { const g = p['snow' + i], d = clamp((k - .06 - (2 - i) * .09) / .42), y = H * (.1 + i * .27); g.position.set(0, -d * d * y * 1.05, 0); g.scale.set(1 + d * .28, 1 - d * .55, 1 + d * .28); g.rotation.y = d * .3; g.visible = d < 1; }); const h = smooth((k - .3) / .4); p.ground.scale.set(1 + h * .75, 1 + h * 1.3, 1 + h * .75); } };
  return { acts: { ...(acts.bump && { bump: acts.bump }), ...(acts.out && { out: acts.out }) } };
}
