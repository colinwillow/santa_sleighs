// What all three dancers (gloria_act.js, gloria_girls.js) need for their bodies: feet that stand where they stand and take a step when she has moved on, and turns laid on top of a clip and taken off again before the next one.
//   const K = tools(p, say);   K.before(); p.step(dt); K.after();   then K.turn('Head', axis, radians), K.feet(dt, vx, vz, vr), K.stand(K.F.k), K.put(o, x, y, z) = a point in her own axes
import * as T from 'three';
import { rig } from '../santa/rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI, Y = V(0, 1, 0);
// far: from so many metres she takes a step
export const STEP = { time: .40, high: .055, far: .05, turn: .30, ahead: .5 }, SIDE = [['Left', 1], ['Right', -1]];
export function tools(p, say) {
  const B = p.B, R = rig(B), all = Object.values(B.bones), was = all.map(b => b.quaternion.clone()), qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), a = V(), want = {}, bone = n => B.bones['mixamorig_' + n]; let held = false, pose0 = null;
  const F = { k: 0, set: null, 0: null, 1: null, sway: 0, late: false };
  const turn = (n, axis, r) => { if (Math.abs(r) < 1e-4) return; const o = bone(n); o.parent.getWorldQuaternion(qa); qb.setFromAxisAngle(axis, r); o.quaternion.premultiply(qc.copy(qa).invert().multiply(qb).multiply(qa)); o.updateMatrixWorld(true); };
  const before = () => { if (held) all.forEach((o, i) => o.quaternion.copy(was[i])); if (pose0) B.model.position.copy(pose0); }, after = () => { all.forEach((o, i) => was[i].copy(o.quaternion)); held = true; pose0 = (pose0 || V()).copy(B.model.position); }, fresh = () => { held = false; };
  const learn = () => { /* how her feet stand under her when she just stands */ B.root.getWorldQuaternion(qa); const e = SIDE.map(([s, k]) => { const f = bone(s + 'Foot'), o = B.root.worldToLocal(a.setFromMatrixPosition(f.matrixWorld)).clone(), q = qa.clone().invert().multiply(f.getWorldQuaternion(new T.Quaternion())); return { o, q, k }; }); const z = (e[0].o.z + e[1].o.z) / 2, y = Math.min(e[0].o.y, e[1].o.y); for (const q of e) q.o.set(q.k * .115, y, z + (q.k > 0 ? .03 : -.02)); F.set = e; };
  const foot = (s, x, z, yaw, o) => { const q = F.set[s].o, n = Math.sin(yaw), m = Math.cos(yaw); o.x = x + m * q.x + n * q.z; o.z = z - n * q.x + m * q.z; o.yaw = yaw; return o; };
  const land = () => { SIDE.forEach((_, i) => { const f = bone(SIDE[i][0] + 'Foot'); a.setFromMatrixPosition(f.matrixWorld); F[i] = { x: a.x, z: a.z, yaw: p.yaw, t: -1, y: 0 }; }); };
  const feet = (dt, vx, vz, vr) => { const k = STEP.ahead * STEP.time * 1.6, tx = p.pos.x + vx * k, tz = p.pos.z + vz * k, tr = p.yaw + vr * k; let up = -1; for (const i of [0, 1]) if (F[i].t >= 0) up = i;
    if (up < 0) { let best = 1, pick = -1; for (const i of [0, 1]) { foot(i, tx, tz, tr, want); const m = Math.max(Math.hypot(want.x - F[i].x, want.z - F[i].z) / STEP.far, Math.abs(wrap(want.yaw - F[i].yaw)) / STEP.turn) * (F.last === i ? .75 : 1); if (m > best) { best = m; pick = i; } } if (pick >= 0) { const f = F[pick]; f.t = 0; f.x0 = f.x; f.z0 = f.z; f.r0 = f.yaw; up = F.last = pick; } }
    if (up >= 0) { const f = F[up]; f.t += dt / STEP.time; foot(up, tx, tz, tr, want); const u = clamp(f.t), e = u * u * (3 - 2 * u); f.x = f.x0 + (want.x - f.x0) * e; f.z = f.z0 + (want.z - f.z0) * e; f.yaw = f.r0 + wrap(want.yaw - f.r0) * e; f.y = Math.sin(u * PI) * STEP.high; if (f.t >= 1) { f.t = -1; f.y = 0; say('st_wood', .16, 1.7); } }
    F.sway += ((up < 0 ? 0 : up ? 1 : -1) * .028 - F.sway) * (1 - Math.exp(-7 * dt)); };
  const stand = k => { if (k <= 0) return; SIDE.forEach(([s], i) => { const f = F[i]; a.set(f.x, p.pos.y + F.set[i].o.y + f.y, f.z); qb.setFromAxisAngle(Y, f.yaw).multiply(F.set[i].q); R.foot(s, a, { k, turn: qb }); }); };
  const put = (o, x, y, z) => B.root.localToWorld(o.set(x, y, z));
  return { B, R, bone, turn, F, learn, land, feet, stand, put, before, after, fresh };
}
