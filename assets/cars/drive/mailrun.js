// What goes along when Santa drives the mail van: two straps from his fists to the mirrors, like reins; the mailman, who jumps up into the open door and holds on, one hand on his cap;
// and the letters: the shutter at the back stands open and they stream out behind and stay lying on the road.
// const C = await crew(S, H, A, J, snow, snd); C.step(dt) once a frame, after the van and Santa are where they belong
import * as T from 'three';
import { V, clamp, mix } from '../rig.js';
import { K } from '../car.js';
import { body } from '../../../pieces/corner/santa/body.js';
import { sm } from '../../../pieces/corner/santa/moves.js';
const MAN = { ground: [-1.75, 1.0], sill: [-.90, .40, .50], turn: -.35, frame: [-.90, 1.62, .90], hop: .55 }, REAR = -1.95;
export async function crew(S, H, A, J, snow, snd) {
  const M = await body(S.scene, 'mailman'), b = M.bones, mixer = new T.AnimationMixer(M.model), act = n => { const a = mixer.clipAction(M.clips.find(c => c.name === n)); a.play(); a.paused = true; return a; }, idle = act('idle'), look = act('look'); look.setEffectiveWeight(0);
  const p = A.parts, v = V(0, 0, 0), w = V(0, 0, 0), a = V(0, 0, 0), c = V(0, 0, 0), e = V(0, 0, 0), q = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), one = V(1, 1, 1), eu = new T.Euler(0, 0, 0, 'YXZ'), UP = V(0, 1, 0), at = (o, x, y, z) => o.set(x * K, y * K, z * K).applyMatrix4(A.root.matrixWorld), wp = (o, n) => o.setFromMatrixPosition(b[n].matrixWorld);
  // a bone turned so that what hangs on it comes to lie at `to`, k = how much
  const aim = (n, child, to, k) => { const B = b[n]; wp(a, n); wp(c, child).sub(a).normalize(); w.copy(to).sub(a).normalize(); q.setFromUnitVectors(c, w); q2.identity().slerp(q, k); B.getWorldQuaternion(q); q2.multiply(q); B.parent.getWorldQuaternion(q); B.quaternion.copy(q.invert().multiply(q2)); B.updateMatrixWorld(true); };
  const arm = (s, to, out, k) => { const A1 = `mixamorig_${s}Arm`, A2 = `mixamorig_${s}ForeArm`, A3 = `mixamorig_${s}Hand`; const s0 = wp(V(0, 0, 0), A1), l1 = s0.distanceTo(wp(a, A2)), l2 = wp(c, A2).distanceTo(wp(a, A3)), d = w.copy(to).sub(s0), l = clamp(d.length(), .08, (l1 + l2) * .995); d.normalize(); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), dir = d.clone(), side = out.clone().addScaledVector(dir, -out.dot(dir)).normalize(); const elbow = s0.clone().addScaledVector(dir, x).addScaledVector(side, h); aim(A1, A2, elbow, k); aim(A2, A3, to, k); };
  let up = 0, t = 0, lag = 0, lv = 0, owed = 0, next = 0, open = 0; const tgt = V(0, 0, 0), out = V(0, 0, 0), g0 = V(0, 0, 0), g1 = V(0, 0, 0);
  const man = dt => { const on = J.state === 'in' && J.t > .25 || J.state === 'drive', was = up; up = clamp(up + (on ? dt : -dt) / MAN.hop); if (was === 0 && up === 0 && !on) { if (!M.home) { M.home = at(V(0, 0, 0), MAN.ground[0], 0, MAN.ground[1]); M.home.y = S.ground(M.home.x, M.home.z); } } else if (on) M.home = null;
    if (!M.home && !on) { M.home = at(V(0, 0, 0), MAN.ground[0], 0, MAN.ground[1]); M.home.y = S.ground(M.home.x, M.home.z); }
    const k = sm(up, 0, 1), fast = clamp(Math.abs(J.v) / 5); lv += ((-J.lean * 2.2 - lag) * 38 - lv * 5) * dt; lag += lv * dt; if (M.home) g0.copy(M.home); else g0.copy(at(g1, MAN.ground[0], 0, MAN.ground[1])); at(g1, ...MAN.sill); M.root.position.lerpVectors(g0, g1, k); M.root.position.y += Math.sin(Math.PI * k) * .45 * (up < 1 ? 1 : 0);
    // he hangs outward in the curve and leans back when it goes fast
    const face = Math.atan2(H.P.pos.x - g0.x, H.P.pos.z - g0.z); q.setFromEuler(eu.set(0, face, 0)); A.root.getWorldQuaternion(q2); q2.multiply(new T.Quaternion().setFromEuler(eu.set(-.10 * fast, MAN.turn, clamp(lag, -.32, .32) + .10 * fast))); M.root.quaternion.copy(q).slerp(q2, k);
    idle.time = (idle.time + dt * (1 + fast)) % idle.getClip().duration; look.time = (look.time + dt) % look.getClip().duration; const lk = k > 0 ? 0 : .5 + .5 * Math.sin(t * .4); look.setEffectiveWeight(lk); idle.setEffectiveWeight(1 - lk); mixer.update(0); for (const n of ['mixamorig_Neck', 'mixamorig_Head']) b[n].quaternion.multiply(q.setFromEuler(eu.set(-.18, 0, k * Math.sin(t * 23) * .02 * fast))); M.root.updateMatrixWorld(true);
    if (k > .3) { const h = sm(k, .3, 1); at(tgt, ...MAN.frame); out.set(0, -1, 0).applyQuaternion(A.root.quaternion); arm('Left', tgt, out, h); wp(tgt, 'mixamorig_Head'); out.set(-.9, .25, .2).applyQuaternion(A.root.quaternion).normalize(); v.set(-.09, .20, .02).applyQuaternion(M.root.quaternion); arm('Right', tgt.add(v), out, h); } };
  // the letters: each a part of the van, but lying in the world
  const row = (c, n) => Array.from({ length: n }, (_, i) => c + i), l0 = [...row('l', 26), ...row('k', 14)], names = row('m', 44).flatMap((n, i) => [n, l0[i]]).filter(n => p[n]), L = names.map(() => null), R = Math.random;
  let was = 'park', gust = 0, leaf = 0;
  const noise = dt => { if (J.state !== was) { if (J.state === 'in') snd.go('shutter', .7); if (J.state === 'park' && was === 'out') snd.go('shutter', .7, .9); was = J.state; } gust -= dt; if (J.state === 'drive' && Math.abs(J.lean) > .11 && Math.abs(J.v) > 2 && gust <= 0) { gust = 2.4; snd.go('gust', .55); } };
  const mail = dt => { const run = J.state === 'drive' ? clamp(Math.abs(J.v) / 2) : 0; open += ((J.state === 'in' || J.state === 'drive' ? 1 : 0) - open) * (1 - Math.exp(-5 * dt)); const flap = open * run * .05 * Math.sin(t * 19); p.shutter.scale.set(1, clamp(1 - open * .72 + flap, .06, 1), 1); p.load.scale.set(1, 1 - .25 * open, 1);
    if (J.state === 'drive') owed += dt * (Math.abs(J.v) * 2.8 + Math.abs(J.lean) * 14 * run); const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw);
    while (owed > 1) { owed--; const i = next++ % L.length; if (++leaf % 7 === 0) snd.go('leaf', .3, 1.1); at(v, (R() * 2 - 1) * .55, 1.0 + R() * .55, REAR - .08); L[i] = { p: v.clone(), v: V(fx * (J.v * .35 - 1.1) + (R() * 2 - 1) * .9, 1.2 + R() * 2, fz * (J.v * .35 - 1.1) + (R() * 2 - 1) * .9), r: R() * 6, s: 4 + R() * 9, f: R() * 6, on: true }; }
    L.forEach((o, i) => { const g = p[names[i]]; if (!o) return; if (o.on) { o.v.y -= 7 * dt; const dr = Math.exp(-1.6 * dt); o.v.x *= dr; o.v.z *= dr; if (o.v.y < 0) o.v.y *= Math.exp(-3 * dt); o.p.addScaledVector(o.v, dt); o.p.x += Math.sin(t * 6 + o.f) * .5 * dt; o.r += o.s * dt; const y = Math.max(snow.at(o.p.x, o.p.z), S.ground(o.p.x, o.p.z)) + .03; if (o.p.y < y && o.v.y < 0) { o.p.y = y; o.on = false; } }
      q.setFromEuler(o.on ? eu.set(o.r, o.r * .7, Math.sin(o.r) * .5) : eu.set(.10, o.r, .08)); g.visible = true; m4.copy(A.root.matrixWorld).invert().multiply(m4b.compose(o.p, q, one)).decompose(g.position, g.quaternion, g.scale); }); };
  const m4b = new T.Matrix4(), hands = ['Left', 'Right'].map(s => H.B.bones[`mixamorig_${s}Hand`]);
  // the reins: from his fists to the mirrors
  const reins = () => { const on = J.state === 'drive' || (J.state === 'in' && J.t / J.hop > .8); hands.forEach((h, i) => { const g = p[i ? 'reinR' : 'reinL']; if (!g) return; g.visible = on; if (!on) return; v.setFromMatrixPosition(h.matrixWorld); A.root.worldToLocal(v); e.set((i ? -1 : 1) * 1.10 * K, 1.72 * K, 1.12 * K); g.position.copy(v); c.copy(e).sub(v); const l = c.length(); g.quaternion.setFromUnitVectors(w.set(0, 0, 1), c.normalize()); g.scale.set(1, 1, l); }); };
  for (const n of names) p[n].visible = false;
  A.act('doorR', 1); return { man: M, letters: L, step(dt) { t += dt; noise(dt); man(dt); mail(dt); reins(); } };
}
