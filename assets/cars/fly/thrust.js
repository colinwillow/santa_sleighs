// The four small jets of the hot rod sleigh show what it really does. Nothing here steers: the flying is as before, the pushes are worked out from it.
// Wanted push = what its speed does (and the air holding it back) plus its weight; wanted twist = how its turning, nodding and banking changes. Both are shared over the four corners so that together they give exactly that:
// every corner gets a quarter of the push, and on top a push across its lever (l x r), which adds up to the twist and cancels out as a push.
// const TH = thrust(S, A, J, W); TH.step(dt) before A.step; it writes A.air.jets = [{ to: where it blows, k: how hard }], A.air.out = arms out or folded
import * as T from 'three';
import { V, clamp } from '../rig.js';
import { puffs } from '../../weapons/puffs.js';
// WEIGHT is more than the earth's, so that a dive still asks for a push from below. DRAG: how the flying slows down by itself. TWIST: how hard it is to nod, turn, bank
export const WEIGHT = 21, DRAG = .8, TWIST = [1.5, 2.6, 1.0], HOVER = WEIGHT / 4;
export function thrust(S, A, J, W) {
  const X = A.air, C = A.got.pods, mid = C.reduce((a, c) => a.add(V(...c)), V(0, 0, 0)).multiplyScalar(.25), r = C.map(c => V(...c).sub(mid)), I = [0, 1, 2].map(k => r.reduce((a, q) => a + q.lengthSq() - q.getComponent(k) ** 2, 0)), v0 = V(0, 0, 0), a = V(0, 0, 0), w0 = V(0, 0, 0), al = V(0, 0, 0), F = V(0, 0, 0), l = V(0, 0, 0), t = V(0, 0, 0), q = new T.Quaternion(), w = V(0, 0, 0);
  const P = C.map((_, i) => ({ f: V(0, HOVER, 0), v: V(0, 0, 0), want: V(0, HOVER, 0), to: V(0, -1, 0), k: 0, n: i * 1.7 })); X.jets = P; X.out = 0; X.big = 0; let time = 0, i = 0, wait = 0;
  // snow blown away in a ring where the four hit the ground
  const N = 48, snow = puffs(N), L = Array.from({ length: N }, () => ({ t: 0, len: 1, p: V(0, 0, 0), v: V(0, 0, 0), s: 0 })), m = new T.Matrix4(), qs = new T.Quaternion(), sc = V(0, 0, 0), ax = V(.6, .8, 0), col = new T.Color();
  snow.visible = false; S.scene.add(snow);
  const H = { P, F, mid, r, need: F, twist: t, step(dt) {
    if (dt <= 0) return; time += dt; const on = J.state === 'up' || J.state === 'air' || J.state === 'land'; X.out = on && !(J.state === 'land' && J.pos.y < W.floor(J.pos.x, J.pos.z) + .03) ? 1 : 0; q.copy(A.root.quaternion).invert();
    // speed and turning, a little smoothed: one frame's jump is a bump, not a push
    const s = 1 - Math.exp(-16 * dt); w.copy(J.vel).sub(v0).divideScalar(dt); v0.copy(J.vel); a.lerp(w, s); w.set(J.vp || 0, J.yr || 0, -(J.vb || 0)); t.copy(w).sub(w0).divideScalar(dt); w0.copy(w); al.lerp(t, s); al.clampLength(0, 14);
    F.copy(a); F.x += J.vel.x * DRAG; F.z += J.vel.z * DRAG; F.y += WEIGHT; F.applyQuaternion(q); X.big = X.drive ? X.drive(F) : 0; F.z -= X.big; t.set(al.x * TWIST[0], al.y * TWIST[1], al.z * TWIST[2]); l.set(t.x / I[0], t.y / I[1], t.z / I[2]);
    for (let c = 0; c < 4; c++) { const p = P[c]; p.want.copy(l).cross(r[c]).addScaledVector(F, .25); }
    // hanging still it never quite stands still: two and two against each other, so that nothing comes of it
    const n = .55 * Math.sin(time * 5.3) + .4 * Math.sin(time * 8.9), e = .5 * Math.sin(time * 4.1 + 1); for (let c = 0; c < 4; c++) { const g = (c === 0 || c === 3) ? 1 : -1; P[c].want.y += g * n; P[c].want.x += g * e; P[c].want.z += g * e * .7; if (P[c].want.y < 1) P[c].want.y = 1; }
    // each arm comes a little late and swings a little too far
    for (const p of P) { if (!on) p.want.set(0, HOVER, 0); const d = Math.min(dt, 1 / 40); for (let u = dt; u > 1e-5; u -= d) { const h = Math.min(u, d); w.copy(p.want).sub(p.f).multiplyScalar(320).addScaledVector(p.v, -20); p.v.addScaledVector(w, h); p.f.addScaledVector(p.v, h); } p.to.copy(p.f).negate().normalize(); p.k = X.out ? p.f.length() / HOVER : 0; }
    wait -= dt; const fl = W.floor(J.pos.x, J.pos.z), h = J.pos.y - fl; if (X.out && h < 2.6 && wait <= 0 && P[0].k > .3 && X.lit !== 0) { wait = .035; const c = i % 4, p = P[c]; w.set(...C[c]).applyMatrix4(A.root.matrixWorld); const o = L[i], b = Math.atan2(w.x - J.pos.x, w.z - J.pos.z) + (Math.random() - .5) * 1.3, sp = (3.4 + Math.random() * 2.6) * (1.2 - h * .3); o.t = o.len = .6 + Math.random() * .5; o.p.set(w.x + Math.sin(b) * .2, S.ground(w.x, w.z) + .06, w.z + Math.cos(b) * .2); o.v.set(Math.sin(b) * sp, .5 + Math.random() * 1.1, Math.cos(b) * sp); o.s = .10 + Math.random() * .12; snow.setColorAt(i, col.setRGB(.80, .77, .65)); snow.instanceColor.needsUpdate = true; i = (i + 1) % N; }
    let live = false; L.forEach((o, k) => { if (o.t > 0) { live = true; o.t -= dt; o.v.y -= 4 * dt; o.v.multiplyScalar(Math.exp(-1.6 * dt)); o.p.addScaledVector(o.v, dt); } const e = o.t > 0 ? o.t / o.len : 0, z = o.s * Math.min(1, e * 2.5) * (3.2 - 2.4 * e); snow.age[k] = 1 - e; snow.setMatrixAt(k, m.compose(o.p, qs.setFromAxisAngle(ax, o.t * 6 + k), sc.set(z, z * .8, z))); }); snow.visible = live; if (live) { snow.aged(); snow.instanceMatrix.needsUpdate = true; }
  } }; return H;
}
