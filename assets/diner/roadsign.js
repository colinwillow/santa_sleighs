// The tall sign at the road: THE TIRED GOOSE (without the THE, that fell off). The D is dying, so half the night it sells tires. Glass from the title screen's neon maker, both sides.
// uL: 0-4 TIRED, 5-9 GOOSE, 10 the goose, 11 its neck up, 12 its neck down, 13 14 Z Z, 15-22 the bulbs in the arrow
import * as T from 'three';
import { INK, rnd } from '../../pieces/corner/build.js';
import { layout, dist } from '../../pieces/corner/title/letters.js';
import { Neon } from '../../pieces/corner/title/neon.js';
import { turned, icicles, plane } from './geo.js';
import { dying } from './sign.js';
import { meet, when } from './near.js';
import { wet, RED as ROAD, GOLD } from '../wet.js';
// its picture in the wet road: the words in two columns, the arrow
const SHINE = [[-.8, 1], [.9, 7]].map(([x, i]) => ({ i, at: [x + .25, 0], h: [3.5, 5.1], w: .34, pull: 1.9, c: ROAD })).concat([{ i: 16, at: [2.6, 0], h: [3.4, 4.6], w: .15, c: GOLD }]);
const KINK = 1.95, UPM = .95, SICK = 4, ST = { c: 0x6f7263, t: 'metal' }, RED = 0x9a3a2c;
const GX = s => s > 0 ? -.36 : -.04, GY = 4.98;
const curve = (P, n = 5) => { const q = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], p[1], 0))); return q.getPoints(P.length * n).map(p => [p.x, p.y]); };
// a fat goose sitting down: tail left, folded wing, two feet it no longer uses. Neck up it looks at the road; neck down it has seen enough
const BODY = curve([[-.86, .34], [-.66, .10], [-.60, -.16], [-.36, -.36], [.08, -.40], [.42, -.30], [.56, -.04], [.50, .16], [.30, .26], [.02, .20], [-.34, .20], [-.60, .30], [-.86, .34]], 2), WING = curve([[-.44, .04], [-.16, -.16], [.18, -.14], [.36, .06]], 3), FEET = [[-.12, -.41], [-.14, -.52], [.04, -.52]], FEET2 = [[.16, -.40], [.16, -.52], [.34, -.52]];
const UP = [curve([[.34, .25], [.42, .52], [.40, .78], [.52, .95], [.70, .90], [.70, .74], [.60, .62], [.62, .40], [.55, .10]], 2), [[.71, .90], [.98, .76], [.70, .74]], [[.56, .84], [.61, .84]]], DOWN = [curve([[.40, .24], [.66, .30], [.80, .10], [.98, .02], [1.12, -.14], [1.06, -.32], [.88, -.30], [.72, -.12], [.55, -.08]], 2), [[1.13, -.18], [1.30, -.40], [1.05, -.33]], [[.94, -.13], [1.01, -.19]]];
const BOARD = [[-1.72, 2.55], [1.42, 2.36], [1.80, 4.14], [-1.42, 4.50]], PANEL = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832; return [-.16 + Math.cos(a) * 1.42, 5.02 + Math.sin(a) * .92]; });
const ARROW = [[1.35, 4.25], [2.0, 4.1], [2.36, 3.5], [2.42, 2.72]];
// letters with their place on the board, one side of it
const words = () => { const out = []; for (const [w, size, x, y, lean, i0] of [['TIRED', .60, -.06, 3.60, .02, 0], ['GOOSE', .66, .02, 2.72, .02, 5]]) { const { letters, w: W } = layout(w, .25, .14); letters.forEach((L, i) => out.push({ i: i0 + i, L: L.strokes.map(s => s.map(([a, b]) => { const u = (a - W / 2) * size; return [x + u, y + b * size - u * .055]; })) })); } return out; };
export function roadsign(P, o = {}) {
  const { far, dark } = o, G = P.part('foot', { mat: 'metal', hp: 200 }), M = P.part('mast', { at: [0, KINK, 0], rot: [0, 0, -.075], mat: 'metal', hp: 60 }), Y = UPM - KINK, R = rnd(5), k = far ? 5 : 9;
  // the foot, and the place where a car once met it
  if (!far) { G.box(-.42, .42, 0, .22, -.42, .42, { c: 0x86836f, ink: .014 }); turned(G, [[.26, .22], [.26, .27], [.15, .29]], { ...ST }, 10); for (const [x, z] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) G.box(x - .03, x + .03, .26, .32, z - .03, z + .03, { ...ST, ink: 0 }); }
  G.pipe([[0, .1, 0], [.02, 1.2, 0], [.09, 1.62, .02], [0, KINK, 0]], .125, { ...ST, ink: far ? 0 : .012 }, k); M.pipe([[0, 0, 0], [-.04, 3.0 - KINK, 0], [0, 4.4 + Y, 0]], .115, { ...ST, ink: far ? 0 : .012 }, k);
  if (!far) { for (const [y, w] of [[1.5, .1], [1.56, .16], [1.63, .12]]) G.seg([-.02 - w * .5, y, .135], [.05 + w, y + .02, .135], .012); G.quad([-.1, 1.4, .13], [.14, 1.42, .13], [.18, 1.66, .15], [-.08, 1.62, .13], { c: 0xc08a34, ink: 0 }); M.cap([-.12, .06, .02], [.12, .07, .02], .2, .08); G.lump(-.36, 0, .36, .6, .3, .5, 4, 9); G.lump(.5, 0, .1, .5, .22, .45, 9, 9); }
  // the board, the goose's panel behind it, the arrow
  M.push(0, Y, 0); M.prism(PANEL, -.13, .05, { c: 0x243f3b, t: 'metal', ink: .018, ang: 50 }); M.prism(BOARD, -.17, .17, { c: 0x2c5a53, t: 'metal', ink: .02 });
  const inner = (L, d) => { const c = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]); return L.map(p => { const x = c[0] - p[0], y = c[1] - p[1], l = Math.hypot(x, y); return [p[0] + x / l * d, p[1] + y / l * d]; }); }, frame = (L, d, z, o) => { const I = inner(L, d); L.forEach((p, i) => { const j = (i + 1) % L.length; M.quad([...p, z], [...L[j], z], [...I[j], z], [...I[i], z], o); }); };
  for (const s of [1, -1]) { frame(BOARD, .13, s * .174, { c: 0xc9b98a, t: 'metal', ink: far ? 0 : .01 }); }
  const A0 = curve(ARROW, 3), nrm = i => { const a = A0[Math.max(0, i - 1)], b = A0[Math.min(A0.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, band = [...A0.map((p, i) => { const n = nrm(i), w = .1 + .1 * i / A0.length; return [p[0] + n[0] * w, p[1] + n[1] * w]; }).reverse(), ...A0.map((p, i) => { const n = nrm(i), w = .1 + .1 * i / A0.length; return [p[0] - n[0] * w, p[1] - n[1] * w]; })], e = A0.at(-1), n = nrm(A0.length - 1), d = [-n[1], n[0]], tip = [[e[0] + n[0] * .42, e[1] + n[1] * .42], [e[0] - n[0] * .42, e[1] - n[1] * .42], [e[0] - d[0] * -.62, e[1] + d[1] * .62]];
  if (tip[2][1] > e[1]) tip[2] = [e[0] - d[0] * .62, e[1] - d[1] * .62]; const S = L => { const a = L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); return a > 0 ? L : [...L].reverse(); };
  M.prism(S(band), -.09, .09, { c: 0xc28f34, t: 'metal', ink: .016, ang: 40 }); M.prism(S(tip), -.10, .10, { c: 0xc28f34, t: 'metal', ink: .016 });
  // the little board under it hangs by one chain and a half
  const H = P.part('small', { parent: 'mast', at: [.98, 2.34 + Y, 0], rot: [0, 0, .10], mat: 'wood', hp: 8 }); H.box(-.74, .76, -.60, -.18, -.04, .04, { c: 0xbfb189, t: 'paint', ink: .016 }); for (const x of [-.62, .64]) H.seg([x, -.18, 0], [x, .12, 0], .022, 0x33352c, 0);
  for (const s of [1, -1]) { const { letters, w } = layout('DRIVE IN', .24, .1); H.push(0, 0, 0, s < 0 ? Math.PI : 0); for (const L of letters) for (const q of L.strokes) H.path(q.map(([a, b]) => [(a - w / 2) * .225 + .01 * s, -.50 + b * .225, .046]), far ? .05 : .042, RED, 0); H.pop(); }
  // snow, thick, because nobody goes up there any more
  for (const [a, b, h] of [[2.35, 1.9, .13], [1.95, 1.45, .2], [1.5, 1.0, .2], [1.05, .65, .12]]) M.cap([-.16 + Math.cos(a) * 1.40, 5.0 + Math.sin(a) * .90, -.04], [-.16 + Math.cos(b) * 1.40, 5.0 + Math.sin(b) * .90, -.04], .3, h, { drip: .35, step: far ? .6 : .2 }); M.cap([1.02, 4.24, 0], [1.76, 4.16, 0], .34, .17, { drip: .9, step: far ? .4 : .18 }); if (!far) { H.cap([-.7, -.18, 0], [.2, -.18, 0], .13, .09); M.cap([1.9, 4.22, 0], [2.2, 3.9, 0], .2, .08); icicles(M, plane(0, 0), -1.4, 1.2, .1, 2.47, 8, 6); }
  M.pop();
  const W = words();
  if (far) { M.push(0, Y, 0); for (const s of [1, -1]) { M.push(0, 0, 0, s < 0 ? Math.PI : 0); for (const { i, L } of W) for (const q of L) M.path(q.filter((_, j) => q.length < 6 || j % 3 === 0 || j === q.length - 1).map(p => [...p, .19]), .06, dark || i === SICK ? 0x3a3a30 : 0xf0683c, 0); for (const q of [BODY, ...DOWN.slice(0, 2)]) M.path(q.filter((_, j) => q.length < 5 || j % 2 === 0 || j === q.length - 1).map(p => [GX(s) + p[0], GY + p[1], s > 0 ? .07 : .15]), .05, dark ? 0x3a3a30 : 0xf3c04a, 0); M.pop(); } M.pop(); return {}; }
  P.round(0, 0, .3, 0, 2.2, 'mast'); P.round(0, 0, .3, 0, 1.7); if (!dark) P.light([.6, 2.4, .9], 2.8, [1.15, .48, .36], 'mast');
  for (const [n, a, b] of [['lieB', -5.6, -2.6], ['lieF', 2.6, 5.6]]) { P.part(n, { mat: 'none' }); P.box(-1.7, 2.5, 0, 1.1, a, b, n); }
  for (let i = 0; i < 5; i++) { const Q = P.part('spark' + i, { mat: 'none' }); Q.path([[0, 0, 0], [.07, .06, 0], [.05, .1, 0], [.15, .17, 0]], .022, 0xffe9a0, 0); }
  const N = new Neon(), glass = () => {
    for (const s of [1, -1]) { N.m.makeRotationY(s < 0 ? Math.PI : 0).setPosition(0, Y, 0); const tube = (q, i, y, z = .23) => { if (q.length > 1) N.tube(q, z, .028, i, y, false, 2); };
      for (const { i, L } of W) { for (const q of L) tube(q.filter((_, j) => q.length < 9 || j % 2 === 0 || j === q.length - 1), i, 0); const a = L.flat(), x = a.map(p => p[0]), y = a.map(p => p[1]), f = dist(L); N.glow((u, v) => Math.max(0, f(u, v) - .03), [Math.min(...x) - .2, Math.min(...y) - .2, Math.max(...x) + .2, Math.max(...y) + .2], .24, .18, i, 0, .9); }
      const at = q => q.map(p => [p[0] + GX(s), p[1] + GY]), z = s > 0 ? .11 : .19; for (const [L, i] of [[[BODY, WING, FEET, FEET2], 10], [UP, 11], [DOWN, 12]]) { const Q = L.map(at); for (const q of Q) tube(q, i, 1, z); const a = Q.flat(), x = a.map(p => p[0]), y = a.map(p => p[1]), f = dist(Q); N.glow((u, v) => Math.max(0, f(u, v) - .03), [Math.min(...x) - .2, Math.min(...y) - .2, Math.max(...x) + .2, Math.max(...y) + .2], .24, z - .05, i, 1, .8); }
      for (const [i, x, y, k] of [[13, .62, .62, .15], [14, .86, .84, .2]]) tube([[0, 1], [.7, 1], [0, 0], [.7, 0]].map(p => at([[x + p[0] * k, y + p[1] * k - .3]])[0]), i, 1, z);
      for (let i = 0; i < 8; i++) { const p = A0[Math.round(i / 7 * (A0.length - 1))]; N.bulb(p[0] * s, p[1], .10, .078, 15 + i, 6); } }
    const tex = new T.DataTexture(new Uint8Array([200, 60, 40, 255]), 1, 1); tex.needsUpdate = true; const v = new Float32Array(32).fill(1), ms = N.meshes(tex); for (const m of ms) m.material.uniforms.uL = { value: v }; if (dark) { v.fill(0); ms[1].visible = false; } return { ms, v }; };
  // sounds wanted: transformer hum, the tick of a dying tube, a long steel groan, glass
  let Wet = null, N1 = null, a = 0, w = 0, fit = 0, zap = 0, down = 0, side = -1, on = 1; const die = dying(); let S1 = 0;
  const FALL = 1.98, drop = k => { const g = Math.min(1, k / .62); if (k < .62) return g * g * g; const b = (k - .62) / .38; return 1 - Math.abs(Math.sin(b * 9.4)) * (1 - b) ** 2 * .07; };
  const acts = { flicker: { time: .1, start() { fit = 3.2; }, move() {} }, hit: { time: .1, start() { w += 1.6 * -side; fit = Math.max(fit, .7); zap = .35; }, move() {} }, off: { time: .1, move(k) { on = 1 - k; } }, fall: { time: 1.7, start(to) { if (to) { zap = 1.6; fit = 5; } }, move(k) { down = drop(k); } } };
  return { acts, near: [{ at: [0, 0, 0], r: 2.2, go(k) { if (k && !down) fit = Math.max(fit, .9); } }],
    // force 0..1 and which way it came (+1 = from the front). A real blow brings it down
    ready(A) { A.strike = (force, from = 1) => { side = from > 0 ? -1 : 1; if (force > .75 && !down) A.act('fall', true); else A.act('hit', true); }; meet(A, this.near); when(A, 'lieB', () => down > .9 && side < 0); when(A, 'lieF', () => down > .9 && side > 0); if (!dark) Wet = wet(A.root, SHINE); },
    step(dt, t, p, st, L) { if (!N1) { N1 = glass(); p.mast.add(...N1.ms); } w += (-46 * a - 1.5 * w) * dt; a += w * dt; p.mast.rotation.set(a * .1 + side * FALL * down, 0, -.075 + Math.sin(t * .7) * .004 + a * .05); p.small.rotation.set(-a * .3 - side * down * .9, 0, .10 + Math.sin(t * 1.3) * .025);
      fit = Math.max(0, fit - dt); zap = Math.max(0, zap - dt); for (let i = 0; i < 5; i++) { const g = p['spark' + i], q = zap > 0 && !dark && Math.sin(t * 47 + i * 2.1) > .2; g.visible = q; if (q) { const u = (t * 3 + i * .37) % 1, y = KINK + (1 - down) * (1 + i * .5), z = side * down * (1 + i * .8); g.position.set(-.4 + i * .25 + u * .3, y + .4 - u * u, z + .25); g.rotation.z = i * 1.7 + t * 9; } }
      if (dark) return; const v = N1.v, bad = die(dt), s = fit > 0 ? (Math.sin(t * 53) + Math.sin(t * 31 + 1) > .1 ? 1 : .12) : 1, base = on * s * (1 - (Math.sin(t * 27) > .985 ? .3 : 0)); for (let i = 0; i < 23; i++) v[i] = base; v[SICK] = bad * base; if (down > .9) { for (const i of [1, 3, 6, 8, 11, 13]) v[i] = 0; }
      const n = t % 5.2; S1 = n < 1.5 ? 1 : n < 1.62 ? .4 : 0; v[11] *= S1 > .5 ? 1 : .0; v[12] *= S1 > 0 ? 0 : 1; v[13] *= S1 || n % 1.8 < .5 ? 0 : 1; v[14] *= S1 || n % 1.8 < 1 ? 0 : 1; for (let i = 0; i < 8; i++) v[15 + i] *= i === 5 ? 0 : ((t * 6 | 0) - i + 80) % 4 < 2 ? 1 : .1; if (Wet) SHINE.forEach((l, i) => Wet.set(i, down < .5 ? v[l.i] : 0)); if (L[0]) L[0].k = base * (1 - down); } };
}
