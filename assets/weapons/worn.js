// Years of use, the same for every weapon: colours a shade darker, dirt towards the bottom, soot round the muzzle, enamel chipped down to dark iron, thinner ink on small parts. top = how much lighter what looks up is (guns, seen from behind and above at night).
import { rnd } from '../../pieces/corner/build.js';
export const WORN = { dark: .88, dirt: .16, soot: .62, reach: .26, chips: 26, ink: .78, low: .45, big: 1, top: 0, mats: /metal|wood/ };
export const worn = (build, o = {}) => (P, opt) => {
  const got = build(P, opt), W = { ...WORN, ...o }, R = rnd(o.seed || 7), muz = o.sootAt || P.spots.muzzle?.at, base = p => { let a = [0, 0, 0]; for (let q = p; q; q = q.parent && P.list.get(q.parent)) a = a.map((v, i) => v + q.at[i]); return a; }, tris = []; let sum = 0;
  for (const p of P.list.values()) { const D = p.B.solid, b = base(p), c = D.c, q = D.p;
    for (let i = 0, j = 0; i < q.length; i += 3, j += 4) { if (D.k[j + 1] > 20) continue; const y = q[i + 1] + b[1], d = muz ? Math.hypot(q[i] + b[0] - muz[0], y - muz[1], q[i + 2] + b[2] - muz[2]) : 9, s = Math.max(0, 1 - d / W.reach) * W.soot, m = W.dark * (1 - W.dirt * Math.max(0, 1 - y / W.low)) * (1 - s), up = W.top * Math.max(0, Math.min(1, (D.n[j + 1] - .25) * 2.5)) * (1 - s); for (let k = 0; k < 3; k++) c[j + k] = Math.min(255, Math.round(c[j + k] * m * (1 + up) * (k === 2 ? .96 : 1) + up * 26)); if (up > .1) D.k[j + 1] = Math.min(20, D.k[j + 1] + up * 34); }
    // flat painted faces that can lose a flake
    if (W.chips) for (let i = 0, j = 0; i < q.length; i += 9, j += 12) { const red = c[j] > 95 && c[j] - c[j + 2] > 28; if (!red || D.k[j + 1] || p.B === null || p.mat !== undefined && !W.mats.test(p.mat)) continue; const a = q.slice(i, i + 3), u = [0, 1, 2].map(k => q[i + 3 + k] - a[k]), v = [0, 1, 2].map(k => q[i + 6 + k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < .0009 * W.big ** 2) continue; sum += l; tris.push({ B: p.B, a, u, v, n: n.map(x => x / l), l }); }
    for (const L of [p.B.L.a, p.B.L.b]) for (let i = 3; i < L.length; i += 4) L[i] *= W.ink; }
  for (let i = 0; i < W.chips && tris.length; i++) { let x = R() * sum, t = tris[0]; for (t of tris) if ((x -= t.l) <= 0) break; const lu = Math.hypot(...t.u), lv = Math.hypot(...t.v), s = R() * .8 + .1, r = R() * (.9 - s) + .05, e = t.u.map(k => k / lu), f = [t.n[1] * e[2] - t.n[2] * e[1], t.n[2] * e[0] - t.n[0] * e[2], t.n[0] * e[1] - t.n[1] * e[0]], z = (.007 + R() * .015) * W.big, a0 = R() * 6.28, long = 1 + R() * 1.2;
    const c = [0, 1, 2].map(k => t.a[k] + t.u[k] * s + t.v[k] * r), at = (m, h) => Array.from({ length: 5 }, (_, j) => { const a = a0 + j * 1.2566, g = z * m * (.6 + .6 * R()); return [0, 1, 2].map(k => c[k] + e[k] * Math.cos(a) * g * long + f[k] * Math.sin(a) * g + t.n[k] * h); }), P5 = at(1, .0014 * W.big);
    // stay on the face
    const uu = lu * lu, vv = lv * lv, uv = t.u[0] * t.v[0] + t.u[1] * t.v[1] + t.u[2] * t.v[2], det = uu * vv - uv * uv; if (P5.some(p => { const w = p.map((q, k) => q - t.a[k]), wu = w[0] * t.u[0] + w[1] * t.u[1] + w[2] * t.u[2], wv = w[0] * t.v[0] + w[1] * t.v[1] + w[2] * t.v[2], b1 = (wu * vv - wv * uv) / det, b2 = (wv * uu - wu * uv) / det; return b1 < -.02 || b2 < -.02 || b1 + b2 > 1.02; })) continue;
    t.B.poly(P5, { c: 0x3d392e, t: 'none', ink: 0 }); }
  return got;
};
