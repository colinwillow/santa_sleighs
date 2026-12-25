// The waitress while something is at the door, until she can duck: in the dark she steps back to the shelves and holds the coffee pot in front of her with both hands. Her own file (pieces/corner/people/waitress.js) stays as it is: her walking and her moves are only held still meanwhile, afterwards she goes on where she was.
//   const F = scared(W, A, z);  F(dt, on) every frame INSTEAD of W.step(dt); z = where she stands, in the axes of the diner
import * as T from 'three';
import { limbs } from '../home/limbs.js';
import { put } from './eat.js';
export function scared(W, A, z) {
  const p = W.p, { go, walk } = p, v = new T.Vector3(), at = new T.Vector3(), l = new T.Vector3(), r = new T.Vector3(), m = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), pot = A.parts.coffee_pot; let k = 0, t = 0, L = null, rest = null;
  const still = on => { p.go = on ? () => {} : go; p.walk = on ? () => false : walk; };
  return (dt, on) => {
    // with the jug in her hand she finishes first
    if (on && !k && !['home', 'go', 'watch', 'back'].includes(W.stage)) { W.step(dt); return; }
    if (on && !k) { go('stand'); still(true); L ||= limbs(p.B); rest = [pot.position.clone(), pot.quaternion.clone()]; }
    if (!on && !k) { W.step(dt); return; }
    t += dt; k = Math.max(0, Math.min(1, k + (on ? dt : -dt) / .5)); if (!k) { still(false); pot.position.copy(rest[0]); pot.quaternion.copy(rest[1]); W.step(dt); return; }
    A.root.worldToLocal(v.copy(p.pos)); v.z += (z - v.z) * (1 - Math.exp(-6 * dt)) * (on ? 1 : 0); A.root.localToWorld(v); p.pos.x = v.x; p.pos.z = v.z; W.step(dt);
    const y = p.yaw, s = Math.sin(y), c = Math.cos(y), u = k * k * (3 - 2 * k), shiver = Math.sin(t * 31) * .003 + Math.sin(t * 2.1) * .006; at.set(p.pos.x + s * .30, p.pos.y + 1.10 + shiver, p.pos.z + c * .30); l.set(at.x + c * .085, at.y + .07, at.z - s * .085); r.set(at.x - c * .085, at.y + .05, at.z + s * .085); L.arm('Left', l, u); L.arm('Right', r, u);
    // the wall with the shelves is not drawn while the camera stands behind it, the pot is
    if (k > .3) pot.visible = true, put(pot, m.compose(at, q.setFromAxisAngle(v.set(0, 1, 0), y + 1.6), one)); };
}
