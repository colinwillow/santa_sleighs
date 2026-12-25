// What closes a place: iron railings, a dark line of trees behind them, and gentle rises in the ground you can walk over.
import * as T from 'three';
import { limb, lathe, egg, geo, lerp, rnd, santa, once, TAU, SNOW, INK } from './util.js';
// run = how many stretches of 4 m stand in a row: one piece instead of many, a different bar gone in each
export function railing(P, o = {}) {
  const run = o.run || 1; for (let i = 0; i < run; i++) stretch(P, { ...o, seed: (o.seed || 3) + i, gone: o.gone ?? [13, 6, 99, 15, 9, 99][i % 6], end: o.end && i === run - 1 }, (i - (run - 1) / 2) * 4);
}
function stretch(P, o, X) {
  const B = P.part('rail', { mat: 'metal', hp: 60 }), S = P.part('snow', { mat: 'snow' }), R = rnd(o.seed), W = (o.w || 4) / 2, C = { c: 0x34433d, t: 'metal' }, n = Math.round(W * 2 / .2), gone = o.gone; B.push(X, 0, 0); S.push(X, 0, 0);
  for (const y of [.22, 1.12]) limb(B, [[-W, y, 0], [0, y - (y > 1 ? .03 : .01), 0], [W, y, 0]], [.022, .022, .022], C, 4);
  for (let i = 1; i < n; i++) { const x = -W + i * .2, k = i === gone; if (k) { B.seg([x, .22, 0], [x + .1, .62, .16], .03, 0x34433d, 0); continue; } const l = (R() - .5) * .025; B.seg([x, .02, 0], [x + l, 1.3, 0], .028, 0x34433d, 0); B.seg([x + l, 1.3, 0], [x + l, 1.42, 0], .05, 0x46574f, 0); }
  for (const s of o.end ? [-1, 1] : [-1]) { B.box(s * W - .055, s * W + .055, -.05, 1.5, -.055, .055, { ...C, ink: .012 }); egg(B, s * W, 1.58, 0, .085, .085, .085, C, 7, 5); S.lump(s * W, 1.63, 0, .09, .07, .09, 3, 6); S.lump(s * W, -.03, .05, .26, .15, .22, 5 + s, 8); }
  S.cap([-W + .1, 1.14, 0], [-W * .2, 1.12, 0], .08, .05, { lit: .8, step: .4 }); S.cap([W * .1, 1.12, 0], [W - .1, 1.14, 0], .08, .05, { lit: .8, step: .4 }); for (let i = 0; i < 4; i++) S.lump(-W + (i + .6) * W / 2, -.03, (R() - .5) * .1, .38 + R() * .14, .1 + R() * .08, .2, 20 + i, 7); B.pop(); S.pop(); P.box(X - W, X + W, 0, 1.45, -.06, .06);
}
// far trees with no light on them: only their edge has a little snow
export function treeline(P, o = {}) {
  const B = P.part('trees', { mat: 'wood', hp: 200 }), R = rnd(o.seed || 2), n = o.n || 11, W = (o.w || 9) / 2;
  for (let i = 0; i < n; i++) { const x = -W + (i + .5 + (R() - .5) * .7) / n * W * 2, z = (i % 3 - 1) * .9 + R() * .4, h = 3.2 + R() * 2.6, c = [0x24473c, 0x1f3e35, 0x2a5145][i % 3]; if (i % 4 === 3) { const l = (R() - .5) * .8, q = [[x, 0, z], [x + l * .3, h * .4, z], [x + l, h * .72, z], [x + l * .8, h * 1.02, z]]; B.path(q, .12, 0x22362e, 0); for (let k = 0; k < 6; k++) { const y = h * (.4 + k * .1), s = k % 2 ? 1 : -1, e = [x + l * .6 + s * (.5 + R() * .5), y + .5 + R() * .3, z]; B.seg([x + l * .5, y, z], e, .05, 0x22362e, 0); B.seg(e, [e[0] + s * .25, e[1] + .35, z], .03, 0x22362e, 0); } continue; }
    const m = 4, r = h * .23, a0 = R() * 6; for (let k = 0; k < m; k++) { const y0 = h * (.1 + k * .2), r0 = r * (1 - k * .21), p = [[x, y0 + h * .36, z]], id = [], N = 7; for (let j = 0; j < N * 2; j++) { const a = a0 + k + j / N / 2 * TAU, q = r0 * (j % 2 ? .72 : 1.05); p.push([x + Math.cos(a) * q, y0 + (j % 2 ? .1 : -.06) * h * .3, z + Math.sin(a) * q]); } for (let j = 0; j < N * 2; j++) id.push(0, 1 + (j + 1) % (N * 2), 1 + j); B.add(geo(p, id, null, 1), { c, ink: 0 }); } }
  P.box(-W, W, 0, 3, -.9, .9);
}
// a rise in the ground: Santa walks up and over in small steps
export function rise(P, o = {}) {
  const B = P.part('snow', { mat: 'snow' }), r = o.r || 2.4, h = o.h || .5, R = rnd(o.seed || 7); B.lump(0, -.05, 0, r, h + .05, r * .92, o.seed || 7, 20); for (let i = 0; i < 5; i++) { const a = R() * TAU, d = r * (.86 + R() * .12); B.lump(Math.cos(a) * d, -.03, Math.sin(a) * d * .92, .4 + R() * .3, .12 + R() * .1, .3 + R() * .2, i + 40, 7); } for (let i = 0; i < 3; i++) { const a = R() * TAU, x = Math.cos(a) * r * .4, z = Math.sin(a) * r * .4; for (let k = 0; k < 4; k++) B.seg([x + k * .05, h * .7, z], [x + k * .05 + (R() - .5) * .2, h * .85 + .2 + R() * .12, z + (R() - .5) * .1], .012, 0x8f7b4a, 0); }
  for (let i = 1; i <= 5; i++) { const y = h * i / 5.4, f = Math.acos(Math.min(1, (y + .02) / (h + .05))); P.round(0, 0, r * Math.sin(f) * .95, 0, y); }
}
