// The camera of the stretch: behind the car, wider and further off with speed. Three things it must do: see the road beyond a crest BEFORE the car is there, never go into the hill, look into a bend early. Numbers: EYE in numbers.js. Needs no picture, only a camera (check.mjs runs it too).
import { EYE as N } from './numbers.js';
import { at, hill, spot, sm } from './course.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function lens(cam, R, wide) {
  const K = { yaw: 0, y: 0, rise: 0, fov: 60, d: 0, side: 0, pitch: 0, need: 0, look: 0 }, g = {}; let cut = true; const E = { K, cut() { cut = true; } };
  const eye = { x: 0, y: 0, z: 0 }; E.eye = eye;
  E.step = (dt, shake = 0, T0 = 0) => { const p = R.pos, C = (wide ?? innerWidth > innerHeight) ? N.wide : N.tall, v = Math.max(0, R.v), sp = clamp((v - N.from) / (N.to - N.from), 0, 1), r = R.road, dir = R.dir, lift = !!R.lift;
    // the road ahead
    const see = clamp(v * N.see, N.least, N.most), way = d => spot(r, clamp(R.s + dir * d, 0, r.len)), near = way(7), then = way(clamp(v * 1.1, 9, 18)); let bend = lift ? 0 : wrap(Math.atan2(then.x - p.x, then.z - p.z) - R.yaw); if (Math.abs(bend) > 1.5 || Math.hypot(near.x - p.x, near.z - p.z) > 16) bend = 0;
    const want = R.yaw + clamp(bend, -.9, .9) * N.bend; if (cut) { K.yaw = want; K.y = p.y; K.rise = 0; K.fov = C.fov; K.d = sp; K.look = p.y; } K.yaw += wrap(want - K.yaw) * (1 - Math.exp(-(R.on ? N.turn : N.air) * dt)); K.d = damp(K.d, sp, 2.5, dt); K.fov = damp(K.fov, C.fov + N.more * sp, 3, dt); K.y = cut ? p.y : damp(K.y, p.y, R.on ? 11 : 6, dt); if (Math.abs(K.y - p.y) > 1.6) K.y = p.y + Math.sign(K.y - p.y) * 1.6;
    const fx = Math.sin(K.yaw), fz = Math.cos(K.yaw), back = C.back + N.far * v; eye.x = p.x - fx * back; eye.z = p.z - fz * back;
    // over the crest: the line from the eye to the road `see` metres ahead has to clear everything between
    K.sl = cut ? 0 : damp(K.sl, clamp(R.slope * Math.sign(R.v || 1), -.5, .5), 3, dt); let need = K.y + C.up - K.sl * back * .55; const base = need; if (!lift) { const t = way(see), left = dir > 0 ? r.len - R.s : R.s, D = Math.min(see, left), ty = way(D).y + .3; for (let d = 1; d < D - 3; d += 1.5) { const y = way(d).y + N.clear; need = Math.max(need, y + (y - ty) * (d + back) / (D - d)); } }
    // nothing of the hill between the eye and the car
    for (const f of [.25, .5, .75]) { const y = hill(eye.x + (p.x - eye.x) * f, eye.z + (p.z - eye.z) * f) + .5, y1 = p.y + 1; if (y > y1) need = Math.max(need, y1 + (y - y1) / (1 - f)); } K.need = need - base;
    const rise = clamp(need - base, 0, N.lift); K.rise = cut ? rise : damp(K.rise, rise, rise > K.rise ? N.rise : N.sink, dt); eye.y = base + K.rise;
    const o = at(eye.x, eye.z, Math.max(p.y, eye.y - 1.5), g); let low = Math.max(o.y, hill(eye.x, eye.z)) + N.floor; if (eye.y < low) eye.y = low; K.over = o.over; if (o.over < 1e8 && eye.y > o.over - N.roof && p.y < o.over - 1) eye.y = Math.max(p.y + 1.2, o.over - N.roof);
    // whatever it wants, it goes there smoothly; only the snow itself is a wall
    const off = eye.y - K.y; K.off = cut ? off : damp(K.off, off, off > K.off ? N.quick : N.slow, dt); eye.y = Math.max(K.y + K.off, Math.max(hill(eye.x, eye.z), o.over < 1e8 ? -99 : o.y) + .7);
    // it looks at the road in front of the car, not at the car
    const a = lift ? { y: p.y } : way(C.ahead), ly = clamp(a.y, p.y - 4, p.y + 3) + C.look; K.look = cut ? ly : damp(K.look, ly, 6, dt); let ex = eye.x, ey = eye.y; if (shake > 0) { ex += Math.sin(T0 * 71) * shake * N.shake; ey += Math.sin(T0 * 83) * shake * N.shake; }
    if (cam) { cam.position.set(ex, ey, eye.z); cam.up.set(0, 1, 0); cam.lookAt(p.x + fx * C.ahead, K.look, p.z + fz * C.ahead); cam.fov = K.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } cut = false; };
  return E;
}
