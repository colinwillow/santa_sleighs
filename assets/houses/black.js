// The house from Nellie's drawing: 'this one is new'. Nobody saw it being built. Same outline as the others, a little too tall, all black, a roof with nothing in it, steps that lead to no door.
// Two pale windows, high up and close together. They go out when he comes near, one after the other. When he is close and turns his back on it, they are lit again: he only sees the light on the snow in front of him.
import * as T from 'three';
import { House, mark } from './parts.js';
import { disc } from './tin.js';
import { smooth } from './bend.js';
export function black(P, opt) {
  const H = new House(P, { wall: 0x191d20, snow: 0, ...opt }, { number: 0, seed: 9 }), B = H.B, far = H.far, R = H.R, W = 2.9, D = 3.0, x0 = -W / 2, x1 = W / 2, z0 = -D / 2 - .1, z1 = D / 2 - .1, zm = (z0 + z1) / 2, ye = 7.0, yp = 9.9, OV = .42, OZ = .3;
  const k = (c, o) => ({ c, t: 'siding', ink: far ? .02 : .014, ...o }), BK = 0x191d20, ED = 0x23292c, GAP = 0x323b3f; H.tr = { c: ED, t: 'wood' }; H.conc = { c: 0x202628, t: 'metal', ink: .016 };
  H.peel = () => {};
  // four walls and not one door
  P.box(x0, x1, 0, ye, z0, z1); for (const [n, x, z, ry, w] of [['front', 0, z1, 0, W], ['right', x1, zm, Math.PI / 2, D], ['back', 0, z0, Math.PI, W], ['left', x0, zm, -Math.PI / 2, D]]) H.wall(n, x, z, ry, w, -.05, ye, [], { clean: 1, stop: false });
  B.box(x0, x1, ye - .06, ye, z0, z1, k(ED, { t: 'planks' })); for (const x of [x0, x1]) for (const z of [z0, z1]) H.post(x, z, -.05, ye + .02, .17);
  // the roof is only two slopes leaning on each other. You look straight through
  const th = .17, sl = (yp - ye) / x1, ex = x1 + OV, ey = ye - sl * OV, L = Math.hypot(ex, yp - ey), nx = (yp - ey) / L, ny = ex / L; for (const s of [-1, 1]) { const q = [[s * ex, ey], [0, yp], [0, yp + th / ny], [s * (ex + nx * th), ey + ny * th]]; B.prism(s > 0 ? q.slice().reverse() : q, z0 - OZ, z1 + OZ, k(0x14181a, { t: 'roof' })); for (const z of [z0 - OZ - .02, z1 + OZ + .02]) B.seg([s * (ex + nx * th), ey + ny * th, z], [0, yp + th / ny, z], far ? .06 : .03, 0x4c7f7a, .01); const n = 9; for (let i = 0; i < n; i++) { const a = s * ex * (1 - i / n), b = s * ex * (1 - (i + 1) / n), y = ey + (yp - ey) * (i + .6) / n + th; P.box(Math.min(a, b), Math.max(a, b), y - .42, y, z0 - OZ, z1 + OZ); } }
  // one beam across, with nothing hanging from it
  B.box(-1.0, 1.0, 7.9, 8.02, zm - .06, zm + .06, k(ED, { t: 'wood' })); if (!far) B.seg([.12, 7.9, zm], [.14, 7.25, zm], .018, 0x2f393b, 0);
  if (!far) {
    // scribbled with a crayon by somebody in a hurry: slanting strokes where the black has not covered, over corners and all, and hairs along the edges
    const wall = (x, z, ry, w) => { B.push(x, 0, z, ry); for (let i = 0; i < 9; i++) { const u = (R() - .5) * (w - 1.2), y = .4 + (i + R() * .7) * (ye - 1.5) / 9, a = .72 + R() * .22, m = 3 + Math.floor(R() * 4); if (!ry && Math.hypot(u, y - 5.1) < 1.0) continue; for (let q = 0; q < m; q++) { const l = .3 + R() * .5, X = u + (q - m / 2) * .13, Y = y + (R() - .5) * .16, p = []; for (let j = 0; j <= 3; j++) p.push([Math.max(.1 - w / 2, Math.min(w / 2 - .1, X + Math.cos(a) * l * j / 3 + (R() - .5) * .03)), Y + Math.sin(a) * l * j / 3, .008]); B.path(p, .03 + R() * .026, q % 2 ? GAP : 0x2a3235, 0); } }
      for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const y = .3 + i * .42 + R() * .2, o = .05 + R() * .1; B.path([[s * (w / 2 - .12), y, .1], [s * (w / 2 + o), y + .06 + R() * .1, .1], [s * (w / 2 - .06), y + .2, .1]], .02, 0x101416, 0); } B.pop(); }; wall(0, z1, 0, W); wall(x1, zm, Math.PI / 2, D); wall(x0, zm, -Math.PI / 2, D); wall(0, z0, Math.PI, W);
    // steps, a mat, a plate with no number on it: and a blank wall
    H.at(0, z1, 0, () => { for (const [a, b, h, d] of [[-.6, .7, .62, .5], [-.65, .72, .41, .84], [-.7, .75, .2, 1.18]]) B.box(a, b, 0, h, 0, d, { ...H.conc }); B.box(-.35, .5, .62, .645, .08, .46, { c: 0x2c3335, t: 'cloth', ink: .01 }); B.rbox(.88, 1.2, 2.2, 2.46, 0, .04, .02, { c: 0x101416, t: 'paint', ink: .012 }); B.quad([.91, 2.23, .042], [1.17, 2.23, .042], [1.17, 2.43, .042], [.91, 2.43, .042], { c: 0x2b3335, t: 'paint', ink: .006 }); });
    // a door handle, all by itself
    B.push(.42, 1.62, z1); disc(B, 0, 0, .012, .055, { c: 0x6d6038, t: 'metal', ink: .008 }, 1, 9); { const g = new T.SphereGeometry(.05, 8, 6); g.translate(0, 0, .07); B.add(g, { c: 0x8d7a42, t: 'metal', hull: 1, ink: 0, gloss: 1 }); } B.pop();
    // its icicles grow upwards
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = z0 - OZ + .15 + i * (D + 2 * OZ - .3) / 10, h = .14 + (i * 7 % 5) * .075, g = new T.ConeGeometry(.028 + h * .05, h, 5, 1, true); g.translate(s * (ex + nx * th - .02), ey + ny * th + h / 2 - .01, z); B.add(g, { c: 0xa9cdc6, t: 'none', hull: 1, ink: 0 }); }
    P.box(-.6, .7, 0, .62, z1, z1 + .5); P.box(-.65, .72, 0, .41, z1, z1 + .84); P.box(-.7, .75, 0, .2, z1, z1 + 1.18);
  } else B.box(-.6, .7, 0, .5, z1, z1 + .8, H.conc);
  // the two windows: pale, not like any other in the street
  const EY = [[-.33, 5.32, .235, .1], [.33, 5.24, .21, -.2]], blob = (r, a0, n = 13) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, q = r * (1 + .09 * Math.sin(a * 2 + a0) + .06 * Math.sin(a * 5 + a0 * 3)); return [Math.cos(a) * q, Math.sin(a) * q]; });
  EY.forEach(([x, y, r, a], i) => { const f = (D, q, z, c, e, ink) => D.poly(blob(q, a * 9).map(p => [...p, z]), { c, t: 'none', e, ink }); B.push(x, y, z1); f(B, r + .075, .012, 0x0c0f11, 0, far ? .02 : .014); f(B, r, .016, 0x111819, 1, 0); if (!far) B.path([[-r * .5, r * .1, .02], [-r * .2, r * .55, .02]], .012, 0x35494a, 0); B.pop(); const E = far ? B : P.part('eye' + i, { at: [x, y, z1 + .022], mat: 'glass', hp: 2 }); if (far) B.push(x, y, z1 + .022); if (H.lit) { f(E, r, 0, 0xd9d2ac, 1, 0); f(E, r * .8, .004, 0xf4efd2, 1, 0); } if (far) B.pop(); });
  if (H.lit && !far) P.light([.1, .25, z1 + 3.4], 4.4, [.92, .95, .78]);
  // ---- who is there?
  const on = [1, 1], to = [1, 1], v = new T.Vector3(), c = new T.Vector3(), inv = new T.Matrix4(); let near = false, back = false, held = 0, shut = false, A0 = null;
  H.acts.dark = { time: .1, move(q) { shut = q > .5; } };
  if (!far) H.steps.push((dt, t, p, st, l) => { const out = shut || (near && !back); held = out === (to[0] === 0) ? 0 : held + dt; if (held > (out ? .05 : back ? .5 : 2.2)) { to[0] = out ? 0 : 1; held = 0; } H.lag = to[0] === to[1] ? 0 : (H.lag || 0) + dt; if (H.lag > (out ? .34 : .5)) { to[1] = to[0]; }
    for (let i = 0; i < 2; i++) { on[i] += (to[i] - on[i]) * (1 - Math.exp(-dt * (to[i] ? 7 : 19))); const c = (t + i * .02) % 13.7, b = 1 - smooth(6, 6.08, c) * (1 - smooth(6.12, 6.24, c)), e = p['eye' + i]; e.scale.y = Math.max(.001, on[i] * b); e.visible = on[i] > .03; } if (A0?.lights[0]) A0.lights[0].k = (on[0] + on[1]) / 2; });
  const old = H.ready; if (!far) H.ready = A => { old?.(A); A0 = A; const was = A.meet; A.meet = (who, cam) => { was?.(who, cam); if (!who) { near = back = false; return; } A.root.updateWorldMatrix(true, false); v.copy(who).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); const d = Math.hypot(v.x, v.z - zm); near = d < (near ? 9.5 : 8); const e = cam || A.eye; if (e) { c.copy(e).applyMatrix4(inv); const a = v.x - c.x, b = v.z - c.z, q = Math.hypot(a, b) || 1, f = (-v.x * a + (zm - v.z) * b) / (q * d || 1); back = near && f < (back ? .1 : -.25); } }; const see = A.see; A.see = (cam, who, rest) => { A.eye = cam; return see?.(cam, who, rest) ?? false; }; };
  H.bent = { lean: [.045, -.012], curve: 1.1, sag: 0, settle: .02, also: (x, y, z) => [x * (1 + .06 * smooth(1, 7, y)), y, z] };
  return H.done();
}
