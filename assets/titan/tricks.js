// THE FUN AT THE WHEEL: close past a shining wheel, between his legs, a roll at the last moment. Nothing decides who flies: Murray may do it too.
//   const X = tricks(g, J, F, tell); X.step(dt) after the giant's step
import * as T from 'three';
import { TRICK, FLY } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function tricks(g, J, F, tell) {
  const seen = {}, a = V(), b = V(); let wait = 0, was = 0, lost = 0; const [L, R] = g.feet;
  const X = { get lost() { return lost; }, step(dt) { wait -= dt; lost = Math.max(0, lost - dt);
    // the nearest moment past a wheel: told when it is just over
    for (const t of g.targets()) { const s = seen[t.n] ||= { d: 1e9, wait: 0 }, d = J.pos.distanceTo(t.p); s.wait -= dt; if (d > s.d + .05 && s.d < TRICK.graze.near && s.wait <= 0 && !g.hold) { s.wait = TRICK.graze.wait; const fast = J.v > FLY.cruise * 1.4; a.lerpVectors(t.p, J.pos, .35); tell.graze(a, fast); F.hitGlow(t, fast ? TRICK.graze.fast : TRICK.graze.hurt, t.p); const N = t.n.slice(-1); F.hitTin((t.n[0] === 'K' ? 'shin' : 'arm') + (t.n === 'key' ? 'R' : N), 99, t.p); } s.d = d; }
    // from the front of the line between his feet to the back of it, or the other way
    const dx = L.x - R.x, dz = L.z - R.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, rx = J.pos.x - R.x, rz = J.pos.z - R.z, side = rx * nx + rz * nz, k = (rx * dx + rz * dz) / l / l; if (side * was < 0 && Math.abs(side - was) < 6 && k > .1 && k < .9 && J.pos.y < 15.5 && wait <= 0 && g.state !== 'gone') { wait = TRICK.legs.wait; lost = g.hold ? 0 : TRICK.legs.lost; b.copy(J.vel).setY(0).normalize(); tell.legs(b, side > 0 ? 1 : -1); } was = side;
    // a little help through: the gap is narrow for a thumb
    if (Math.abs(side) < 16 && side * (J.vel.x * nx + J.vel.z * nz) < 0 && k > .05 && k < .95 && J.pos.y < 15) { const o = (.5 - k) * l * (1 - Math.exp(-2.6 * dt)); J.pos.x += dx / l * o; J.pos.z += dz / l * o; } } };
  return X;
}
