// Santa's sleigh asleep beside the road: snowed in, its lamp out, its clockwork still. When he comes near it wakes like an old dog: the lamp flickers on, it shakes itself and the snow flies off.
// Once he sits, he jerks the reins: it coughs, black smoke, the lamp dies; again; at the third jerk it goes.
// const N = nap(S, A, J, H, snd); N.asleep; N.step(dt) once a frame; N.cough(dt) while he sits and it will not start: true when it does; N.reins(on) after he is posed; N.jerk() his arms
import { clasp } from '../../../pieces/corner/santa/clasp.js';
import * as T from 'three';
import { V, clamp } from '../rig.js';
import { sm } from '../../../pieces/corner/santa/moves.js';
import { pool } from './shots.js';
import { puffs } from '../../weapons/puffs.js';
const NEAR = 6.5, SHAKE = 1.15, JERK = [.45, 1.65, 3.05], END = 3.3, DRIFTS = 5, N = 60, NONE = new T.Matrix4().makeScale(0, 0, 0);
export function nap(S, A, J, H, snd) {
  const p = A.parts, R = Math.random, lump = pool(S, new T.IcosahedronGeometry(1, 1), N, 0), black = puffs(N, [.24, .26, .22]), L = Array.from({ length: N }, () => ({ t: 0, p: V(0, 0, 0), v: V(0, 0, 0), s: 0, up: 0 })), m4 = new T.Matrix4(), q = new T.Quaternion(), sc = V(0, 0, 0), ax = V(.6, .8, 0), v = V(0, 0, 0), w = V(0, 0, 0), c = new T.Color(), CL = clasp(H.B);
  const bent = [['LeftForeArm', -.55], ['RightForeArm', -.55], ['Spine1', -.14]].filter(([n]) => H.B.bones['mixamorig_' + n]).map(([n, a]) => ({ b: H.B.bones['mixamorig_' + n], a, was: new T.Quaternion(), now: new T.Quaternion(9, 9, 9, 9) }));
  black.visible = false; S.scene.add(black);
  let i = 0, t = -1, pull = 9, dead = 0; const M = { asleep: true };
  const puff = (x, y, z, n, kind) => { v.set(x, y, z).applyMatrix4(A.root.matrixWorld); const f = Math.sin(J.yaw), g = Math.cos(J.yaw); for (let k = 0; k < n; k++) { const o = L[i], dark = kind === 'smoke'; o.t = o.len = dark ? .9 + R() * .7 : .6 + R() * .6; o.up = dark ? 1 : 0; o.p.copy(v).add(w.set(R() - .5, R() * .3, R() - .5).multiplyScalar(dark ? .15 : .7)); o.v.set((R() - .5) * (dark ? .8 : 3.4), dark ? .5 + R() * .8 : 1.4 + R() * 2.2, (R() - .5) * (dark ? .8 : 3.4)); if (dark) { o.v.x -= f * .8; o.v.z -= g * .8; } o.s = dark ? .07 + R() * .07 : .05 + R() * .09; lump.setColorAt(i, dark ? c.setRGB(.24, .26, .22) : c.setRGB(.80, .77, .65)); i = (i + 1) % N; } lump.instanceColor.needsUpdate = true; };
  const lumps = dt => { let on = false; L.forEach((o, k) => { if (o.t > 0) { on = true; o.t -= dt; if (o.up) o.v.multiplyScalar(Math.exp(-1.2 * dt)); else o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt); } const e = o.t > 0 ? o.t / o.len : 0, s = o.s * (o.up ? (1.2 + 2 * (1 - e)) * Math.min(1, e * 2.5) : Math.min(1, e * 5)) * (e > 0 ? 1 : 0); m4.compose(o.p, q.setFromAxisAngle(ax, o.t * (o.up ? 1 : 8) + k), sc.set(s, s * .85, s)); black.age[k] = 1 - e; black.setMatrixAt(k, o.up ? m4 : NONE); lump.setMatrixAt(k, o.up ? NONE : m4); }); lump.visible = black.visible = on; if (on) { black.aged(); black.instanceMatrix.needsUpdate = lump.instanceMatrix.needsUpdate = true; } };
  const drift = k => p['drift' + k]; A.act('lamp', 1); A.state.lamp.k = 1; p.lamp.visible = false;
  return Object.assign(M, { puff, wake() { if (t < 0) { t = 0; A.act('lamp', 0); snd.go('bell', .5, .7); } },
    step(dt) { if (M.asleep) for (let k = 0; k < 3; k++) p['puff' + k].visible = false; if (t < 0 && J.state === 'park' && A.root.visible && !J.wait?.() && Math.hypot(H.P.pos.x - J.pos.x, H.P.pos.z - J.pos.z) < NEAR) M.wake();
      if (t >= 0 && t < SHAKE + .2) { const was = t; t += dt; const k = clamp((t - .35) / SHAKE), a = Math.sin(Math.PI * k); J.bank = Math.sin(t * 34) * .075 * a; J.pitch = Math.sin(t * 29) * .018 * a; if (was < .35 && t >= .35) { snd.go('snow', .9); snd.go('bell', .7, .9); }
        for (let n = 0; n < DRIFTS; n++) { const g = drift(n), at = .42 + n * .11; if (g && was < at && t >= at) { const b = A.info?.['drift' + n]?.c; g.visible = false; puff(b?.x || 0, (b?.y || 1.2) + .1, b?.z || 0, 9); if (n === 2) snd.go('snow', .8, 1.1); } } if (t >= SHAKE + .2) { M.asleep = false; J.bank = J.pitch = 0; for (let k = 0; k < 3; k++) p['puff' + k].visible = true; } }
      pull += dt; lumps(dt); },
    cough(dt) { const a = J.t - dt; for (let n = 0; n < 3; n++) if (a < JERK[n] && J.t >= JERK[n]) { pull = 0; snd.go('rope', .7, 1 + n * .05); if (n < 2) { A.act('lamp', 1); dead = .55 + n * .25; snd.go('cough', .8, .85 - n * .1); } else { A.act('lamp', 0); snd.go('cough', .9, 1.1); snd.go('bell', .7); } }
      if (dead > 0) { dead -= dt; const u = Math.max(0, dead); J.pitch = Math.sin(J.t * 47) * .035 * Math.min(1, u * 3); J.bank = Math.sin(J.t * 39) * .03 * Math.min(1, u * 3); if (R() < dt * 34) for (const s of [1, -1]) puff(s * 1.05, .78, -1.3, 1, 'smoke'); if (dead <= 0) { snd.go('thud', .4, .8); J.pitch = J.bank = 0; } }
      return J.t >= END; },
    // his fists come up and back with every jerk. A bone that his clip does not turn is put back first, or it would add up
    jerk() { for (const o of bent) if (o.b.quaternion.equals(o.now)) o.b.quaternion.copy(o.was); const k = Math.exp(-pull * 5) * Math.min(1, pull * 14); for (const o of bent) { o.was.copy(o.b.quaternion); if (k > .01) o.b.quaternion.multiply(q.setFromAxisAngle(w.set(1, 0, 0), o.a * k)); o.now.copy(o.b.quaternion); } },
    reins(on) { const wave = Math.exp(-pull * 4) * .5; ['Left', 'Right'].forEach((s, n) => { const g = p[n ? 'reinR' : 'reinL']; if (!g) return; g.visible = on; if (!on) return; CL.rein(s, v); p.body.worldToLocal(v); w.set((n ? -1 : 1) * .40, 1.13, 1.62); g.position.copy(v); w.sub(v); const l = w.length(); g.quaternion.setFromUnitVectors(sc.set(0, 0, 1), w.normalize()); g.scale.set(1, 1 + wave * 30, l); }); } });
}
