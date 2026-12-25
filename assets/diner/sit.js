// Santa sits down where he is tapped to, and gets up as soon as a thumb moves. seats(A, [...]) in ready(A) gives the asset A.touch(H, ray): true = the tap was for us. H is what santa() returns.
//   seat: { at: [x, y, z] the floor under the seat, ry: which way he faces, out: [x, z] where he stands up, clip: 'sit_stool' | 'sit_booth', h: seat height, on(A, H) }
//   thing: { at, r, reach, go(A, H) } anything else that answers a tap (the jukebox)
import * as T from 'three';
import { sitting } from '../../pieces/corner/santa/sit/sit.js';
const men = new WeakMap(), HOP = .42, HIP = { sit_stool: .82, sit_counter: .82, sit_booth: .57 };
// one sitter per Santa: it stands in front of his own moves while he sits, and is out of the way otherwise
export function sitter(H) {
  if (men.has(H)) return men.get(H); const { M, P, B } = H, { ask, move, pose } = M, clips = {}, from = new T.Vector3(); let s = null, k = 0, yaw0 = 0, lock = 0;
  const S = { get on() { return !!s; }, async sit(q) { const c = clips[q.clip] ||= sitting(M, q.clip).catch(() => sitting(M, 'sit_stool')), a = await c; if (s) return; from.copy(P.pos); yaw0 = P.yaw; k = 0; lock = .25; s = { ...q, a }; P.vel.set(0, 0, 0); }, up() { if (!s) return; s.a.setEffectiveWeight(0); P.pos.copy(s.out); P.y = P.pos.y; P.yaw = s.yaw; P.vel.set(0, 0, 0); const q = s; s = null; q.gone?.(); } };
  M.ask = (I, y) => { if (!s) return ask(I, y); lock -= 1 / 60; if (lock < 0 && (Math.hypot(I.x, I.y) > .35 || I.jump)) S.up(); I.jump = I.slide = false; I.roll = null; };
  M.move = dt => { if (!s) return move(dt); P.vel.set(0, 0, 0); };
  M.pose = dt => { if (!s) return pose(dt); k = Math.min(1, k + dt / HOP); const u = k * k * (3 - 2 * k), d = Math.atan2(Math.sin(s.yaw - yaw0), Math.cos(s.yaw - yaw0)); P.pos.lerpVectors(from, s.pos, u); P.y = P.pos.y; P.yaw = yaw0 + d * u; if (k < 1) { s.a.setEffectiveWeight(u * 8); s.a.time = 0; pose(dt); } else s.a.sit(dt); B.root.position.copy(P.pos); B.root.rotation.set(0, P.yaw, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); B.root.updateMatrixWorld(true);
    // his hips are held at the height of the seat (HIP), whatever height the clip was baked at
    B.model.position.y = .67 + (HIP[s.clip] - .67) * u + Math.sin(k * Math.PI) * .14 - (B.bones.mixamorig_Hips.matrixWorld.elements[13] - B.root.position.y); B.root.updateMatrixWorld(true); if (k === 1 && s.on) { const f = s.on; s.on = null; f(); } };
  // while he sits he is not drawn as dots through what stands before him: the counter simply hides his legs
  const dots = B.ghost; B.ghost = g => dots.call(B, s ? 0 : g);
  men.set(H, S); return S;
}
export function seats(A, list, things = []) {
  const v = new T.Vector3(), w = p => A.root.localToWorld(new T.Vector3(...p));
  A.touch = (H, ray) => { A.root.updateWorldMatrix(true, false); const S = sitter(H), me = H.P.pos; let best = null, bd = 9; if (list.length && Math.abs(A.root.worldToLocal(v.copy(me)).y - list[0].at[1]) > .6) return false;
    const look = (q, h, r, reach) => { const p = w([q.at[0], q.at[1] + h, q.at[2]]), d = ray.distanceToPoint(p); if (d < r && d / r < bd && Math.hypot(p.x - me.x, p.z - me.z) < reach) { bd = d / r; best = q; } };
    for (const q of things) look(q, 0, q.r, q.reach); if (!S.on) for (const q of list) look(q, q.h * .8, .42, 2.4); if (!best) return false; if (best.go) { best.go(A, H); return true; }
    const q = best, ry = A.root.rotation.y; S.sit({ clip: q.clip, yaw: q.ry + ry, pos: w(q.at), out: w([q.out[0], q.at[1], q.out[1]]), on: () => q.on?.(A, H), gone: () => q.off?.(A, H) }); return true; };
}
