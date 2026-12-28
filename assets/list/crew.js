// THE TWO IN THE SLEIGH. Nick has both fists on the bar and sees nothing special. Murray sits turned to the stove pipe with his headphones on: takes a rocket out of the crate, holds it in the pipe's back end, shoves it in when it is time.
import * as T from 'three';
import { body } from '../../pieces/corner/santa/body.js';
import { sitting } from '../../pieces/corner/santa/sit/sit.js';
import { clasp } from '../../pieces/corner/santa/clasp.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { make } from '../kit.js';
import { SET } from './index.js';
import { AT } from './sleigh.js';
import { ROCKET } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (a, b, x) => { const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export async function crew(scene, B, A) {
  const hull = A.parts.body, E = await body(scene, 'elf'), M = { santa: { B, mix: new T.AnimationMixer(B.model), act: {}, D: {} }, elf: { B: E, mix: new T.AnimationMixer(E.model), act: {}, D: {}, sit: 'elf/' } }, C = {}; for (const n in M) { C[n] = await sitting(M[n], 'sit_sleigh'); C[n].setEffectiveWeight(1); }
  const CL = clasp(B), R = rig(E), H = await make(SET, 'phones'), eb = E.bones, head = eb.mixamorig_Head, loads = [0, 1, 2].map(k => A.parts['load' + k]), q = new T.Quaternion(), a = V(), b = V(), s = V(), d = V(), eu = new T.Euler(), br = V(...AT.breech), rk = [0, 1, 2, 3, 4, 5].map(i => A.parts['rk' + i]), had = rk.map(g => g.position.y); scene.add(H.root); const Q = { E, H, t: 9, ready: true, shove: 0, kind: 0, look: 0, lookTo: 0, glance: 0, nick: 0, nod: 0, next: 0, load: ROCKET.load };
  // WHAT MURRAY DOES, one after the other (parts of ROCKET.load): head down and hands on his ears until it is gone; round on his knees over the back of the bench; takes the next one out of the crate, carries it across, pushes it half into the pipe; round again, sits, holds on, looks over the edge. In the sights: hands on his ears again
  const KIND = [0, 1, 2, 2, 0, 1], DO = { ears: .20, reach: .36, grab: .45, over: .74, push: .88 }, YAW = { rest: -.40, crate: -3.30, pipe: -2.45, count: -3.05 }, at0 = rk.map((g, n) => V(g.position.x, had[n], g.position.z)), way = [V(), V(), V(-.74, 1.82, -.84), V(br.x, br.y + .02, br.z - .74), V(br.x, br.y, br.z - .34)], tilt = [-1.5708, -1.45, -.75, -.06, 0];
  // the mixer writes a bone only when the clip moves it: what is turned by hand here is taken back first, or it adds up and he spins
  const kept = {}, take = (n, l) => { const o = kept[n] ||= l.map(b => [b, new T.Quaternion()]); for (const [b, q] of o) q.copy(b.quaternion); }, give = n => { for (const [b, q] of kept[n] || []) b.quaternion.copy(q); };
  // his head bone stands on its head: y down, z to the back
  const FLIP = new T.Quaternion(1, 0, 0, 0); const P = { yaw: YAW.rest, kneel: 0, ears: 0, duck: 0, twist: 0, nod: 0, grip: 0, Left: V(), Right: V(), set: false }, up = V(0, 1, 0), h1 = V(), h2 = V(), foot = V();
  Q.fire = () => { if (!Q.ready || Q.t < Q.load) return false; Q.ready = false; Q.shove = .001; return true; };
  Q.step = dt => { CL.tick(dt); R.tick(dt); if (Q.shove > 0) { Q.shove += dt / .10; if (Q.shove >= 1) { Q.shove = 0; Q.t = 0; Q.load = Math.max(ROCKET.least, ROCKET.load * ROCKET.warm ** (Q.warm || 0)); Q.next = (Q.next + 1) % 6; Q.kind = KIND[Q.next]; } } else if (Q.t < Q.load) { Q.t += dt; if (Q.t >= Q.load) { Q.ready = true; Q.click = 1; } }
    const u = Q.ready || Q.shove ? 1 : Q.t / Q.load, idle = Q.ready || Q.shove > 0, N = Q.next, load = loads[KIND[N]]; for (const o of loads) if (o !== load) o.position.set(0, -50, 0);
    // the rocket: in the crate, in his hands, in the pipe
    way[0].copy(at0[N]); way[1].copy(at0[N]).lerp(way[2], .22).setY(at0[N].y + .42); const w = u < DO.grab ? 0 : u < DO.over ? sm(DO.grab, DO.over, u) * 3 : 3 + sm(DO.over, DO.push, u), i = Math.min(3, Math.floor(w)), f = w - i; load.position.lerpVectors(way[i], way[i + 1], f); load.rotation.set(tilt[i] + (tilt[i + 1] - tilt[i]) * f, 0, 0); if (Q.shove) load.position.z += Q.shove * .62; const has = u >= DO.reach; if (!has) load.position.set(0, -50, 0); rk.forEach((g, n) => { if (Q.kids && !Q.covered && g.position.y > had[n] - 1) g.position.y = Math.max(had[n] - .34, g.position.y - dt * 1.6); else if (!Q.kids) g.position.y = n === N && !idle && has ? had[n] - 40 : g.position.y < had[n] - 1 ? had[n] - .6 : damp(g.position.y, had[n], 7, dt); });
    if (Q.kids) { load.position.set(0, -50, 0); if (Q.covered) for (const g of rk) g.position.y = -50; } if (Q.gone !== !!Q.covered) { Q.gone = !!Q.covered; for (const g of [...rk, ...loads]) g.visible = !Q.gone; }
    hull.updateWorldMatrix(true, true);
    // where he looks to, kneels, ducks
    Q.tap = Math.max(0, (Q.tap || 0) - dt); const back = Q.kids ? Q.tap > 0 : !idle && u > DO.ears && u < DO.push, toY = Q.kids ? (back ? YAW.count : YAW.rest) : !back ? YAW.rest : u < DO.grab ? YAW.crate : YAW.pipe, scared = !Q.kids && (Q.shove > 0 || !idle && u < DO.ears || idle && Q.watch), kids = Q.kids ? P.kneel : 0; P.yaw = damp(P.yaw, toY, back ? 17 : 11, dt); P.kneel = damp(P.kneel, back ? 1 : 0, 15, dt); P.ears = damp(P.ears, scared ? 1 : 0, scared ? 22 : 12, dt); P.duck = damp(P.duck, !Q.kids && (Q.shove > 0 || !idle && u < DO.ears * .8) ? 1 : scared ? .35 : 0, 20, dt); P.grip = back && !Q.kids && u > DO.reach - .08 ? Math.min(1, P.grip + dt * 14) : Math.max(0, P.grip - dt * 9);
    Q.lookT = (Q.lookT || 0) - dt; if (Q.lookT < 0) { Q.lookT = 1.1 + Math.random() * 1.8; Q.lookTo = Math.random() < .55 ? -.95 : .55; } Q.look = damp(Q.look, back || scared ? 0 : Q.lookTo, 6, dt); Q.nod = Math.max(0, Q.nod - dt); Q.nodT = (Q.nodT || 0) + dt * 24;
    for (const n of ['santa', 'elf']) { const c = C[n], X = M[n].B, elf = n === 'elf'; give(n); hull.matrixWorld.decompose(s, q, d); s.set(...AT[n]); if (elf) { s.y += .20 * P.kneel - .05 * P.duck; s.z -= (u < DO.grab + .08 ? .36 : .16) * P.kneel; s.x += (u < DO.grab ? .14 : -.04) * P.kneel; } X.root.position.copy(hull.localToWorld(s)); X.root.quaternion.copy(q); if (elf) X.root.rotateY(P.yaw); c.time = (c.time + dt) % c.getClip().duration; M[n].mix.update(0); take(n, elf ? ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'].map(k => eb['mixamorig_' + k]).filter(Boolean) : [X.bones.mixamorig_Head]);
      if (elf) { const bend = .42 * P.duck + .30 * P.kneel, tw = -.10 * (1 - P.kneel) + Q.look * .25; for (const k of ['Spine', 'Spine1', 'Spine2']) { const o = eb['mixamorig_' + k]; o?.rotateX(bend / 3); o?.rotateY(tw / 3); } head.rotateY(-Q.look * .75); head.rotateX(-.08 + .35 * P.duck + (Q.look < -.4 ? .22 : 0) + Q.nod * Math.sin(Q.nodT) * .2); } else { const h = X.bones.mixamorig_Head; Q.nick = damp(Q.nick, Q.glance, 5, dt); h.rotateY(Q.nick * .5); }
      X.root.updateMatrixWorld(true); }
    for (const [side, x] of [['Left', 1], ['Right', -1]]) CL.bar(side, hull, [AT.bar.x + x * AT.bar.half, AT.bar.y, AT.bar.z], [x, 0, 0], AT.bar.r, 1);
    // on his knees: the feet are behind him on the bench
    if (P.kneel > .03) for (const [side, x] of [['Left', .13], ['Right', -.13]]) { foot.set(x, .20, -.34); E.root.localToWorld(foot); R.foot(side, foot, { k: Math.min(1, P.kneel * 1.2) }); }
    // the hands. Free ones: one on the pipe, one on the bench. On his ears. On the rocket, and only while he has it
    head.matrixWorld.decompose(h2, q, s); const hs = s.x || 1, g = has ? load : rk[N]; g.updateWorldMatrix(true, false);
    for (const [side, x] of [['Left', 1], ['Right', -1]]) { h1.set(...(x > 0 ? [-.26, .86, .30] : [-.98, 1.60, .34])); if (P.kneel > .5) h1.set(x > 0 ? -.86 : -.26, 1.16, -.42); if (!P.set) P[side].copy(h1); P[side].x = damp(P[side].x, h1.x, 12, dt); P[side].y = damp(P[side].y, h1.y, 12, dt); P[side].z = damp(P[side].z, h1.z, 12, dt); a.copy(P[side]).applyMatrix4(hull.matrixWorld); let at = 'fist', o = { k: 1 }; if (kids > .02 && x < 0) { b.set(-.62, 1.92 + .10 * Math.max(0, Math.sin(Q.tap * 9)), -.62).applyMatrix4(hull.matrixWorld); a.lerp(b, kids); }
      if (P.ears > .02) { b.set(x * .235 / hs, -.15 / hs, .01 / hs).applyMatrix4(head.matrixWorld); a.lerp(b, P.ears); if (P.ears > .5) { o.at = 'palm'; o.palm = d.set(-x, 0, 0).applyQuaternion(q).clone(); } }
      if (P.grip > .02) { const lift = has ? 0 : .30; b.set(-x * .095, .04, (x > 0 ? .12 : -.14) + .24 * (1 - sm(DO.grab, DO.over, u))).applyMatrix4(g.matrixWorld); a.lerp(b, P.grip); if (P.grip > .6 && has) o.along = d.set(0, 0, 1).transformDirection(g.matrixWorld).clone(); o.lean = .35; }
      R.hand(side, a, o); } P.set = true;
    // the headphones sit on his head, over the hat
    E.root.updateMatrixWorld(true); head.matrixWorld.decompose(a, q, s); H.root.position.copy(b.set(0, -.145 / (s.x || 1), .015 / (s.x || 1)).applyMatrix4(head.matrixWorld)); H.root.quaternion.copy(q).multiply(FLIP); };
  Q.P = P;
  return Q;
}
