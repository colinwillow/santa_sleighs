// What the ice cream van does while Santa drives it: it goes on selling. The hatch is open, the arm with the cone swings about, the giant ice cream on the roof turns and sways far over,
// in every hard curve a scoop flies out and stays stuck on the road, and the music box gets slower the faster it goes (when it stands, it plays as it should).
// const C = await crew(S, H, A, J, snow, snd); C.step(dt) once a frame, after the van is where it belongs
import * as T from 'three';
import { V, clamp } from '../rig.js';
import { K } from '../car.js';
import { pool } from '../fly/shots.js';
const N = 26, FLAVOUR = [[.76, .43, .39], [.80, .74, .58], [.47, .66, .60], [.55, .36, .22]], REST = [-.10, 0, -.16];
export async function crew(S, H, A, J, snow, snd) {
  const balls = pool(S, new T.IcosahedronGeometry(1, 2), N, 0), hull = pool(S, new T.IcosahedronGeometry(1, 1), N, 2), L = Array.from({ length: N }, () => null), v = V(0, 0, 0), sc = V(0, 0, 0), q = new T.Quaternion(), one = new T.Quaternion(), m4 = new T.Matrix4(), c = new T.Color(), R = Math.random, sign = A.parts.sign;
  let t = 0, next = 0, owed = 0, sx = 0, vx = 0, sz = 0, vz = 0, spin = 0, tune = 0, oops = 0, was = 0; balls.frustumCulled = hull.frustumCulled = false;
  const throwOne = (hard, fx, fz) => { const i = next++ % N, s = J.lean > 0 ? 1 : -1; v.set((.95 + R() * .15) * K, (1.35 + R() * .3) * K, (-.4 - R() * .9) * K).applyMatrix4(A.root.matrixWorld); const cx = Math.cos(J.yaw), cz = -Math.sin(J.yaw), o = 1.4 + R() * 1.6 + hard * 2; L[i] = { p: v.clone(), v: V(fx * J.v * .6 + cx * o, 1.8 + R() * 1.6, fz * J.v * .6 + cz * o), r: .13 + R() * .06, flat: 0, on: true }; const f = FLAVOUR[R() * FLAVOUR.length | 0]; balls.setColorAt(i, c.setRGB(...f)); balls.instanceColor.needsUpdate = true; };
  return { balls: L, step(dt) { t += dt; const go = J.state === 'drive' || J.state === 'in', sp = clamp(Math.abs(J.v) / 5), fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), hard = clamp((Math.abs(J.lean) - .07) / .12) * sp; if (A.state.sell.to !== (go ? 1 : 0)) A.act('sell', go ? 1 : 0); A.reach?.(go ? clamp(-J.lean * 2.6 + Math.sin(t * 2.1) * .18 * sp - sp * .25, -.62, .62) : 0);
    // the big one on the roof: a heavy thing on a thin stick
    if (dt > 0) { vx += ((-(J.acc || 0) * .035 - sx) * 30 - vx * 1.9) * dt; sx += vx * dt; vz += ((-J.lean * 1.5 - sz) * 26 - vz * 1.7) * dt; sz += vz * dt; } spin += dt * (go ? .5 + sp * 2.6 : 0); sign.rotation.set(REST[0] + clamp(sx, -.35, .35), spin, REST[2] * (1 - sp * .5) + clamp(sz, -.42, .42), 'ZXY');
    // scoops: some in a hard curve, one when it runs into something
    if (go) { owed += hard * dt * 11; while (owed > 1) { owed--; throwOne(hard, fx, fz); } if (J.vp > .22 && was <= .22 && sp > .2) for (let i = 0; i < 3; i++) throwOne(1, fx, fz); was = J.vp; oops -= dt; if (hard > .6 && oops <= 0) { oops = 4; A.act('oops'); } }
    let any = false; for (let i = 0; i < N; i++) { const o = L[i]; if (!o) { balls.setMatrixAt(i, m4.makeScale(0, 0, 0)); hull.setMatrixAt(i, m4); continue; } any = true; if (o.on) { o.v.y -= 9.5 * dt; o.p.addScaledVector(o.v, dt); const y = Math.max(snow.at(o.p.x, o.p.z), S.ground(o.p.x, o.p.z)) + o.r * .3; if (o.p.y < y) { o.p.y = y; o.on = false; snd.go('plop', .35, 1.1); } } else o.flat = Math.min(1, o.flat + dt * 9); const k = o.on ? 0 : o.flat * (1 + .25 * Math.sin(o.flat * 3.1)); sc.set(o.r * (1 + k * .45), o.r * (1 - k * .52), o.r * (1 + k * .45)); balls.setMatrixAt(i, m4.compose(o.p, one, sc)); hull.setMatrixAt(i, m4); }
    balls.visible = hull.visible = any; if (any) balls.instanceMatrix.needsUpdate = hull.instanceMatrix.needsUpdate = true;
    // standing: as it should be; fast: tired and deep; in a curve it wails
    tune += ((go ? 1 : 0) - tune) * (1 - Math.exp(-2 * dt)); snd.loop('tune', tune * .30, 1 - sp * .42 + J.lean * .25 + Math.sin(t * 5) * .012 * sp); } };
}
