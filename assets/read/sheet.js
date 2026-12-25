// A paper in four shapes that run into each other: 0 crumpled and thrown away, 1 at rest (lying, or pinned to a wall), 2 the same with a corner lifted, 3 held up to be read: upright, its lower edge at FOOT, looking along +z.
import { PAGES, SIZE } from './texts.js';
import { posed, geo, rnd, clamp, smooth, lerp, egg, foot, soft, INK } from '../yard/util.js';
export const FOOT = .05, WALL = 1.12;
export function sheet(P, id, X, o) {
  const [W, H] = SIZE[X.paper], NX = 5, NY = 6, wall = X.wall && !o.flat, R = rnd(id.length * 7 + id.charCodeAt(id.length - 2)), torn = id === 'manual', zig = Array.from({ length: NX + 1 }, (_, i) => torn ? .05 + (i % 2 ? .045 : -.02) + R() * .03 : 0), wob = Array.from({ length: 80 }, () => R() - .5), up = wall ? 0 : 1;
  // u across, v from the top down, 0..1
  const at = (q, i, j) => { const u = i / NX, v0 = j / NY, v = j === NY ? 1 - zig[i] : v0 * (1 - (torn ? .04 : 0)), x = (u - .5) * W, y = FOOT + H * (1 - v), n = j * (NX + 1) + i;
    if (q === 0) { const a = u * 7.3 + v * 3.1, r = .085 + wob[n % 80] * .05; return [Math.sin(a) * r, .105 + Math.cos(v * 5.2 + u * 2) * .062 + wob[(n * 3) % 80] * .03, Math.cos(a) * r * .9]; }
    const c = q === 2 ? smooth((u + v - 1.25) / .75) : 0, k = Math.sin(u * 5 + v * 4 + id.length) * .006;
    if (q === 3) return [x, y + .004 * Math.sin(u * 3.1), .018 * Math.sin(u * Math.PI) + .004 * Math.sin(v * 9)];
    if (wall) return [x - c * .03, y + c * .07, .012 + Math.abs(k) * .5 + .02 * smooth((v - .5) * 2) + c * .15];
    return [x - c * .05, .03 + Math.abs(k) + (j === 0 ? .012 : 0) + c * .15, (v - .5) * H - c * .05]; };
  const [px, py, pw, ph] = PAGES[id], bk = X.back ? PAGES[id + '_back'] : null, uv = (i, j) => { const v = j === NY ? 1 - zig[i] : j / NY * (1 - (torn ? .04 : 0)); return [i / NX, 1 - v]; };
  const draw = (B, q) => {
    const p = [], t = [], a = [], b = [], w = NX + 1; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { p.push(at(q, i, j)); t.push(uv(i, j)); } for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * w + i; a.push(n, n + w, n + 1, n + 1, n + w, n + w + 1); b.push(n, n + 1, n + w, n + 1, n + w + 1, n + w); }
    const g = geo(p, a, t), N = g.attributes.normal, C = { ink: 0, gloss: 1 }; B.add(g, { ...C, c: 0xffffff, e: .78, pl: [px, py, pw, ph] }); const r = p.map((v, i) => [v[0] - N.getX(i) * .003, v[1] - N.getY(i) * .003, v[2] - N.getZ(i) * .003]); B.add(geo(r, b, t.map(([u, v]) => [1 - u, v])), bk ? { ...C, c: 0xffffff, e: .78, pl: bk } : { ...C, c: X.paper === 'concert' ? 0x9fb0a0 : X.paper === 'ticket' ? 0xcdb868 : 0xcdbb8e });
    // a label stuck on it (X.mark): it follows the bends of the sheet
    if (X.mark) { const q0 = [], t0 = [], a0 = []; for (const [r, j] of [4.72, 5.72].entries()) for (let i = 1; i <= 4; i++) { const J = Math.floor(j), f = j - J, m = J * w + i, n = m + w; q0.push([0, 1, 2].map(x => p[m][x] + (p[n][x] - p[m][x]) * f + N.getComponent(m, x) * .004)); t0.push([(i - 1) / 3, 1 - r]); } for (let i = 0; i < 3; i++) a0.push(i, i + 4, i + 1, i + 1, i + 4, i + 5); B.add(geo(q0, a0, t0), { ...C, c: 0xffffff, e: .78, pl: PAGES.unknown }); }
    const e = []; for (let i = 0; i <= NX; i++) e.push(p[i]); for (let j = 1; j <= NY; j++) e.push(p[j * w + NX]); for (let i = NX - 1; i >= 0; i--) e.push(p[NY * w + i]); for (let j = NY - 1; j >= 0; j--) e.push(p[j * w]); B.path(e, .006, INK, 0); };
  const y0 = wall ? (o.y ?? WALL) - FOOT : 0, blend = posed(P, 'page', draw, [0, 1, 2, 3], { at: [0, y0, 0], mat: 'cloth', hp: 1 });
  // what holds it on the wall, and what the lying one has pressed into the snow
  if (wall) { const Q = P.part('pins', { mat: 'metal' }); for (const s of X.paper === 'note' ? [0] : [-1, 1]) egg(Q, s * W * .42, y0 + FOOT + H - .025, .022, .016, .016, .012, { c: X.paper === 'note' ? 0xa93a2c : 0x6d7a74 }, 6, 4); }
  if (X.post) { const Q = P.part('post', { mat: 'wood' }); foot(Q, .16, .14, .07); const y = y0 + FOOT, m = W / 2; Q.box(-.0375, .0375, 0, y + H, -.09, -.03, { c: 0x6b4a30, d: .3 }); Q.box(-m - .035, m + .035, y - .035, y + H + .035, -.032, -.004, { c: 0x86603d, d: .3 }); Q.box(-m * .9, m * .9, y + H * .5 - .025, y + H * .5 + .025, -.05, -.03, { c: 0x5a3d28 }); { const h = y0 + FOOT + H + .045, w = W / 2 + .03; soft(Q, [[-w, h, -.025], [-w * .2, h + .012, -.025], [w, h, -.025]], [[.022, .03], [.034, .035], [.018, .028]], 7, { c: 0xe8dfc4, d: .2 }); } }
  return { W, H, y0, wall, blend, up };
}
