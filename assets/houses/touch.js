// Santa does it himself: a tap on a thing close to him sets that one thing going (the lever, a page, the bell), not just the next one in the list.
// In ready(A): touch(A, { list: [{ act, g: thing, grow, ring, wag: [part, axis, how far] }], here: () => is he in reach of them at all, sound: (act, on) => {} })
//   moves: true = it does not lie where it lay when the room was made: measured again at every tap
//   can: () => false = not now (it still lies under something)
//   wag = how it draws his eye when he stands beside it: that part stirs by itself now and then. No words needed
// The street asks A.touch(H, ray) for every tap (ray in world axes, H = what santa() returns): true = done. A tap that meets nothing falls to A.tap(): in reach of the things that is nothing (then he jumps), elsewhere o.out(null).
import * as T from 'three';
const REACH = 1.35, inv = new T.Matrix4(), v = new T.Vector3(), hit = new T.Vector3(), R = new T.Ray();
// the box round a thing, in the asset's own axes
export function bounds(A, g) { const b = new T.Box3(), k = new T.Box3(), i = new T.Matrix4().copy(A.root.matrixWorld).invert(); g.traverse(m => { if (!m.isMesh || m.userData.packed || m.geometry.isInstancedBufferGeometry || !m.geometry.attributes.position?.count) return; m.geometry.computeBoundingBox(); b.union(k.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(i)); }); return b; }
export function touch(A, o) {
  A.root.updateMatrixWorld(true); const L = o.list.map((l, i) => { const b = bounds(A, l.g), size = b.getSize(new T.Vector3()).length(); return { ...l, b, size, fat: b.clone().expandByScalar(l.grow ?? .07), near: false, t: i * .7, off: 0 }; }), me = new T.Vector3(99, 0, 99); let P = null, turn = null;
  const far = (l, p) => Math.hypot(Math.max(l.b.min.x - p.x, p.x - l.b.max.x, 0), Math.max(l.b.min.z - p.z, p.z - l.b.max.z, 0));
  const old = A.tap; A.tap = () => o.here() ? false : o.out ? o.out(null, me) : old();
  A.touch = (H, world) => {
    const who = H.P; v.copy(who.pos).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); const ray = R.copy(world).applyMatrix4(inv); if (!o.here()) return !!o.out?.(ray, v); o.tapped?.(); for (const l of L) if (l.moves) { l.b.copy(bounds(A, l.g)); l.fat.copy(l.b).expandByScalar(l.grow ?? .07); } let best = null, k = 1e9;
    for (const l of L) if ((!l.can || l.can()) && far(l, v) < REACH && ray.intersectBox(l.fat, hit) && l.size < k) { k = l.size; best = l; }
    if (!best) return false; const c = best.b.getCenter(new T.Vector3()); P = who; turn = Math.atan2(c.x - v.x, c.z - v.z) + A.root.rotation.y; A.act(best.act); best.t = 0; o.sound?.(best.act, !!A.state[best.act].to); return true;
  };
  const meet = A.meet, step = A.step; A.meet = (who, cam) => { meet?.(who, cam); if (who) me.copy(who).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); else me.set(99, 0, 99); };
  A.step = function (dt, t) {
    for (const l of L) if (l.off) { l.wag[0].rotation[l.wag[1]] -= l.off; l.off = 0; }
    step.call(A, dt, t); const on = o.here();
    for (const l of L) { if (!l.wag) continue; const s = A.state[l.act], near = on && far(l, me) < REACH; if (near && !l.near) l.t = 0; l.near = near; if (!near || s.k !== s.to) continue; l.t += dt; const c = l.t % 4.5; if (c < .8) { l.off = l.wag[2] * Math.abs(Math.sin(c * 11.8)) * (1 - c / .8); l.wag[0].rotation[l.wag[1]] += l.off; } }
    // he looks at what he touches
    if (turn !== null && P) { const d = Math.atan2(Math.sin(turn - P.yaw), Math.cos(turn - P.yaw)); P.yaw += d * (1 - Math.exp(-14 * dt)); if (Math.abs(d) < .03 || Math.hypot(P.vel.x, P.vel.z) > .6) turn = null; }
  };
}
