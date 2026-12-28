// THE TRUCK DRIVES ITSELF along a road of the back country: where it is, how fast, how it sways on its springs. Nothing shakes the lens: it leans and nods, slowly.
import * as T from 'three';
import { DRIVE } from './numbers.js';
const rnd2 = () => Math.random() * 2 - 1, clamp = T.MathUtils.clamp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function ride(A, car) {
  const D = DRIVE, road = A.byId[D.road], J = { road, s: D.from, v: D.v, pos: new T.Vector3(), yaw: 0, vel: new T.Vector3(), roll: 0, nod: 0, vr: 0, vn: 0, u: 0, kick: 0, tail: 0, vt: 0, hop: 0, vh: 0, land: 0, t: 0 }, W = ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR'].map(n => car.parts[n]).filter(Boolean), R = .57; car.root.rotation.order = 'YXZ'; let spin = 0, bump = 0, was = null;
  // which way the road looks round metre s: over a few metres, so that nothing jumps from one piece of it to the next
  J.way = s => { const a = A.spot(road, s - 3), b = A.spot(road, s + 3); return Math.atan2(b.x - a.x, b.z - a.z); };
  J.at = (s, u, o = {}) => { const p = A.spot(road, s, 0), w = J.way(s); o.x = p.x - Math.cos(w) * u; o.z = p.z + Math.sin(w) * u; o.y = A.at(o.x, o.z, p.y + 1).y; o.yaw = w; return o; };
  const o = {}, f = {}, b = {};
  J.step = dt => { J.t += dt; let turn = 0; for (const d of [6, 14, D.look]) turn = Math.max(turn, Math.abs(wrap(J.way(J.s + d) - J.way(J.s))) / d); const want = Math.max(D.least, D.v - turn * D.bend); J.v += clamp(want - J.v, -D.acc * 1.6 * dt, D.acc * dt); J.s += J.v * dt; J.u = Math.sin(J.t * .43) * D.wander + Math.sin(J.t * .97 + 1) * D.wander * .35;
    J.at(J.s, J.u, o); J.at(J.s + 1.7, J.u, f); J.at(J.s - 1.7, J.u, b); const yaw = Math.atan2(f.x - b.x, f.z - b.z), side = was === null || !dt ? 0 : clamp(wrap(yaw - was) / dt, -1.5, 1.5) * J.v; was = yaw; J.vel.set(o.x, (f.y + b.y) / 2, o.z).sub(J.pos).divideScalar(dt || 1); if (J.vel.length() > 60) J.vel.set(0, 0, 0); J.pos.set(o.x, (f.y + b.y) / 2, o.z); J.yaw = yaw;
    // springs: a bend leans it outwards, a hole nods it
    bump -= dt * J.v; if (bump < 0) { bump = 5 + Math.random() * 14; J.vn += (Math.random() - .4) * D.nod * 14 * D.bump; J.vr += (Math.random() - .5) * D.nod * 14 * D.bump; } J.vr += (clamp(side, -14, 14) * D.roll * 4 - J.roll) * D.k * dt + J.kick * dt; J.vn += -J.nod * D.k * dt; J.vr *= Math.exp(-D.c * dt); J.vn *= Math.exp(-D.c * dt); J.roll += J.vr * dt; J.nod += J.vn * dt; J.kick *= Math.exp(-9 * dt); J.vt += -J.tail * 42 * dt; J.vt *= Math.exp(-4.5 * dt); J.tail = clamp(J.tail + J.vt * dt, -.13, .13); if (J.hop > 0 || J.vh > 0) { J.vh -= 17 * dt; J.hop += J.vh * dt; if (J.hop <= 0) { J.hop = 0; J.vn -= J.vh * -.10; J.vr += rnd2() * .5; J.land = -J.vh; J.vh = 0; } }
    const g = car.root; J.slope = Math.atan2(f.y - b.y, 3.4); J.pos.y += J.hop; J.yaw = yaw + J.tail; g.position.copy(J.pos); g.rotation.set(-J.slope + J.nod, J.yaw, J.roll); spin += J.v / R * dt; W.forEach((w, i) => { w.rotation.x = spin; if (i < 2) w.rotation.y = clamp(wrap(J.way(J.s + 7) - yaw) * 1.2, -.5, .5); }); g.updateMatrixWorld(true); };
  J.at(J.s, 0, o); J.pos.set(o.x, o.y, o.z); return J;
}
