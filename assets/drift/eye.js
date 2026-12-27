// The camera: calm behind the car. It looks between the nose and where the car really goes, comes into a drift a little late, and never shakes. Numbers: EYE in numbers.js.
import { EYE as N, THUMB } from './numbers.js';
import { at, PLACE } from './course.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function lens(cam, R, wide) {
  const K = { yaw: 0, y: 0, fov: 60, off: 0, t: 0, rate: N.rate, sl: 0, d: 0 }, g = {}; let cut = true; const E = { K, eye: {}, cut() { cut = true; } };
  // turn: his right thumb sideways, -1..1, right = +
  E.step = (dt, turn = 0) => { const p = R.pos, C = (wide ?? innerWidth > innerHeight) ? N.wide : N.tall, go = Math.hypot(R.vx, R.vz), dir = go > 4 ? wrap(Math.atan2(R.vx, R.vz) - R.yaw) : 0, back = Math.abs(dir) > 1.9 ? 0 : dir;
    if (turn) { K.off = wrap(K.off - turn * THUMB.turn * dt); K.t = THUMB.hold; } else if ((K.t -= dt) <= 0) K.off = damp(K.off, 0, THUMB.back, dt);
    const want = R.yaw + back * N.way + K.off, rate = turn ? N.rate * 2.5 : !R.on ? N.air : R.k > .05 ? N.late : N.rate; K.rate = damp(K.rate, rate, 5, dt); const sp = clamp((go - N.from) / (N.to - N.from), 0, 1);
    const f0 = C.fov + N.more * sp + (R.boost > 0 ? N.boost : 0); if (cut) { K.yaw = want; K.y = p.y; K.fov = f0; K.d = go; K.off = K.t = 0; K.sl = R.slope; } K.yaw += wrap(want - K.yaw) * (1 - Math.exp(-K.rate * dt)); K.fov = damp(K.fov, f0, R.boost > 0 ? 6 : 2.2, dt); K.y = damp(K.y, p.y, R.on ? 9 : 5, dt); K.y = clamp(K.y, p.y - 1.4, p.y + 1.4); K.d = damp(K.d, go, 2.5, dt); K.sl = damp(K.sl, R.on ? R.slope : K.sl, 3, dt);
    const fx = Math.sin(K.yaw), fz = Math.cos(K.yaw), d = C.back + N.far * K.d, o = E.eye; o.x = p.x - fx * d; o.z = p.z - fz * d; o.y = K.y + C.up - K.sl * d * .8; at(o.x, o.z, R.i, g); const over = Math.max(0, Math.abs(g.u) - g.h), low = g.y + N.floor + (g.in || g.r < PLACE.r ? 0 : Math.min(3, over * .5)); if (o.y < low) o.y = low;
    if (cam) { cam.position.set(o.x, o.y, o.z); cam.up.set(0, 1, 0); cam.lookAt(p.x + fx * C.ahead, K.y + C.look + K.sl * C.ahead * .8, p.z + fz * C.ahead); cam.fov = K.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } cut = false; };
  return E;
}
