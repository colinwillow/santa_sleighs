// How the elf finds his way: straight on as long as nothing is in between, else along the monsters' map of the ways (assets/monsters/path.js), and out again if he is stuck all the same.
//   const N = ways(S, p, F, P);  N.move(x, z, dt, clip, speed) -> metres still to go;  N.clear(ax, az, bx, bz);  N.far(x, z) = metres on foot, null = no way;  N.fails = how often he was stuck on this way;  N.fresh()
import { way } from '../../../assets/monsters/path.js';
import { floor } from './floor.js';
// wide: his half width; look: seconds between two looks ahead; again: the goal has moved so far, or the map is so old, before it is asked anew; stuck: less than so many metres in so many seconds; side: how far he then steps aside, and for how long
export const WAYS = { wide: .24, look: .14, again: [1.2, 1], stuck: [.3, 1], side: [.8, 2.2], aside: 1.3 };
export function ways(S, p, F, P) {
  const me = { alive: true }, key = { roger: 1 }, K = WAYS; let t = 0, lookT = 0, open = true, goal = null, goalT = 0, side = null, markT = 0, mx = 0, mz = 0, lx = 0, lz = 0, W = null;
  const wall = s => !(s.n === 'elf' || s.n === 'present' || s.foe || s === P?.solid || s.y1 < p.pos.y + .45 || s.y0 > p.pos.y + 1);
  function clear(ax, az, bx, bz, w = K.wide) { const vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz || 1e-6; for (const s of S.solids) { if (!wall(s)) continue; const dx = ax - s.x, dz = az - s.z;
    if (s.r != null) { const k = Math.min(1, Math.max(0, -(dx * vx + dz * vz) / l)); if (Math.hypot(dx + vx * k, dz + vz * k) < s.r + w) return false; continue; }
    const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), a = [c * dx - n * dz, n * dx + c * dz], v = [c * vx - n * vz, n * vx + c * vz], h = [s.hx + w, s.hz + w]; let t0 = 0, t1 = 1; for (let i = 0; i < 2; i++) { if (Math.abs(v[i]) < 1e-6) { if (Math.abs(a[i]) >= h[i]) t1 = -1; continue; } const u = (-h[i] - a[i]) / v[i], q = (h[i] - a[i]) / v[i]; t0 = Math.max(t0, Math.min(u, q)); t1 = Math.min(t1, Math.max(u, q)); } if (t0 < t1) return false; } return true; }
  const map = (x, z, dt) => { goalT += dt; if (!goal || Math.hypot(goal.x - x, goal.z - z) > K.again[0] || goalT > K.again[1] && (goal.x !== x || goal.z !== z)) { goal = { x, z, y: floor(S, x, z) }; goalT = 0; } return W = way(S, key, goal, me, t); };
  const N = { clear, fails: 0, asked: 0, fresh() { side = null; goal = null; lookT = 0; markT = 0; mx = p.pos.x; mz = p.pos.z; N.fails = 0; },
    far(x, z) { if (clear(p.pos.x, p.pos.z, x, z)) return Math.hypot(x - p.pos.x, z - p.pos.z); return map(x, z, 0).far(p.pos); },
    move(x, z, dt, clip, speed) { t += dt; const d = Math.hypot(x - p.pos.x, z - p.pos.z); if (Math.hypot(x - lx, z - lz) > 3) { N.fails = 0; markT = 0; mx = p.pos.x; mz = p.pos.z; } lx = x; lz = z;
      if (side) { side.t -= dt; F.step(side.x, side.z, dt, clip, Math.max(speed, .8)); if (side.t < 0 || Math.hypot(side.x - p.pos.x, side.z - p.pos.z) < .2) { side = null; lookT = 0; markT = 0; mx = p.pos.x; mz = p.pos.z; } return d; }
      lookT -= dt; if (lookT <= 0) { lookT = K.look; open = clear(p.pos.x, p.pos.z, x, z); if (!open) { N.asked++; } }
      let tx = x, tz = z; if (!open) { const n = map(x, z, dt).next(p.pos); if (n) { tx = n.x; tz = n.z; } } F.step(tx, tz, dt, clip, speed);
      // he wants to, and does not get on
      markT += dt; if (markT > K.stuck[1]) { const gone = Math.hypot(p.pos.x - mx, p.pos.z - mz); markT = 0; mx = p.pos.x; mz = p.pos.z; if (gone < Math.min(K.stuck[0], speed * .5) && d > .4) { N.fails++; const a0 = Math.atan2(tx - p.pos.x, tz - p.pos.z); let best = null, bs = -9; for (let i = 0; i < 12; i++) { const a = a0 + (Math.random() - .5) * 6.28, r = K.side[0] + Math.random() * (K.side[1] - K.side[0]), sx = p.pos.x + Math.sin(a) * r, sz = p.pos.z + Math.cos(a) * r; if (!clear(p.pos.x, p.pos.z, sx, sz, .1)) continue; const q = Math.cos(a - a0) + r * .3 + (clear(sx, sz, x, z) ? 2 : 0); if (q > bs) { bs = q; best = { x: sx, z: sz, t: K.aside }; } } side = best; } }
      return d; } };
  return N;
}
