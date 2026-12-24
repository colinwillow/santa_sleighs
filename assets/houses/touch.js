// Santa does it himself: a tap on a thing close to him sets that one thing going (the lever, a page, the bell), not just the next one in the list.
// In ready(A): touch(A, { list: [{ act, g: thing, grow, ring, wag: [part, axis, how far] }], here: () => is he in reach of them at all, sound: (act, on) => {} })
//   wag = how it draws his eye when he stands beside it: that part stirs by itself now and then. No words needed
// The street asks A.tap(ray, P) for every tap: ray in the asset's own axes (null = the E key: whatever is nearest in front of him), P = Santa. true = done, false = nothing there (then it is a jump), null = not my business.
import * as T from 'three';
const REACH = 1.35, inv = new T.Matrix4(), v = new T.Vector3(), hit = new T.Vector3();
// the box round a thing, in the asset's own axes
export function bounds(A, g) { const b = new T.Box3(), k = new T.Box3(), i = new T.Matrix4().copy(A.root.matrixWorld).invert(); g.traverse(m => { if (!m.isMesh || m.userData.packed || m.geometry.isInstancedBufferGeometry || !m.geometry.attributes.position?.count) return; m.geometry.computeBoundingBox(); b.union(k.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(i)); }); return b; }
export function touch(A, o) {
  A.root.updateMatrixWorld(true); const L = o.list.map((l, i) => { const b = bounds(A, l.g), size = b.getSize(new T.Vector3()).length(); return { ...l, b, size, fat: b.clone().expandByScalar(l.grow ?? .07), near: false, t: i * .7, off: 0 }; }), me = new T.Vector3(99, 0, 99); let P = null, turn = null;
  const far = (l, p) => Math.hypot(Math.max(l.b.min.x - p.x, p.x - l.b.max.x, 0), Math.max(l.b.min.z - p.z, p.z - l.b.max.z, 0));
  A.tap = (ray, who) => {
    v.copy(who.pos).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); if (!o.here()) return o.out ? o.out(ray, v) : null; o.tapped?.(); let best = null, k = 1e9;
    for (const l of L) { const d = far(l, v); if (d > REACH) continue; let s; if (ray) { if (!ray.intersectBox(l.fat, hit)) continue; s = l.size; } else { const a = who.yaw - A.root.rotation.y, c = l.b.getCenter(hit), x = c.x - v.x, z = c.z - v.z, f = (x * Math.sin(a) + z * Math.cos(a)) / (Math.hypot(x, z) || 1); s = d + (1 - f) * 1.2 + l.size * .1; } if (s < k) { k = s; best = l; } }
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
