// The camera behind him. Lag and lead are the game's (10_update.js); nearer and lower than there, because this street is small and he should fill it.
import * as T from 'three';
import { damp, clamp, sm, RUN } from './moves.js';
export const CAM = { dist: 4.3, look: 1.18, lead: 1.1 * .55 / RUN, pitch: .15, min: -.32, max: .62, up: .42, side: .4, tall: .74, wide: 1.0 };
const UP = new T.Vector3(0, 1, 0), LIFT = [0, .2, .4, .6, .8, 1];
export function follow(cam, S) {
  const look = new T.Vector3(), lead = new T.Vector3(), dir = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e = new T.Vector3(); let hard = 0, half = 1, y1 = null, yawT = .12, pitT = CAM.pitch, d = 1, lift = 0, rise = 0; const F = { yaw: .12, pitch: CAM.pitch };
  // how far the view line runs before it meets something solid (boxes a hand wider than they are)
  function room(p, v, max) { let best = max; hard = max; for (const s of S.solids) { if (s.n === 'edge') continue; const g = .13, dx = p.x - s.x, dz = p.z - s.z; let t0 = 0, t1 = max; const cut = (o, w, lo, hi) => { if (Math.abs(w) < 1e-6) { if (o < lo || o > hi) t1 = -1; } else { const q = (lo - o) / w, r = (hi - o) / w; t0 = Math.max(t0, Math.min(q, r)); t1 = Math.min(t1, Math.max(q, r)); } };
      cut(p.y, v.y, s.y0 - g, s.y1 + g); if (s.r != null) { const A = v.x * v.x + v.z * v.z || 1e-9, B = dx * v.x + dz * v.z, D = B * B - A * (dx * dx + dz * dz - (s.r + g) ** 2); if (D <= 0) continue; t0 = Math.max(t0, (-B - Math.sqrt(D)) / A); t1 = Math.min(t1, (-B + Math.sqrt(D)) / A); }
      else { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0); cut(c * dx - n * dz, c * v.x - n * v.z, -s.hx - g, s.hx + g); cut(n * dx + c * dz, n * v.x + c * v.z, -s.hz - g, s.hz + g); }
      // poles, rails and posts may pass between him and the camera; it only may not stand in one
      if (t0 < t1 && t0 < hard && t1 >= max - .05) hard = t0; if (t0 < t1 && t0 < best && !(t1 < max - .05 && (s.r ?? Math.min(s.hx, s.hz)) < .4)) best = t0; } return best; }
  // last word: the lens itself never stands in something
  function out(p) { const g = .1; for (let k = 0; k < 2; k++) for (const s of S.solids) { if (s.n === 'edge' || p.y < s.y0 - g || p.y > s.y1 + g) continue; const dx = p.x - s.x, dz = p.z - s.z; if (s.r != null) { const l = Math.hypot(dx, dz) || 1e-4, m = s.r + g - l; if (m > 0) { p.x += dx / l * m; p.z += dz / l * m; } continue; }
      const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), x = c * dx - n * dz, z = n * dx + c * dz, a = s.hx + g - Math.abs(x), b = s.hz + g - Math.abs(z); if (a <= 0 || b <= 0) continue; const up = s.y1 + g - p.y; if (up < a && up < b) { p.y += up; continue; } const ax = a < b ? (x < 0 ? -a : a) : 0, az = a < b ? 0 : (z < 0 ? -b : b); p.x += c * ax + n * az; p.z += -n * ax + c * az; } }
  F.turn = (I) => { yawT += I.yaw; pitT = clamp(pitT + I.pitch, CAM.min, CAM.max); I.yaw = I.pitch = 0; };
  F.face = y => { yawT = F.yaw = y; };
  F.snap = P => { look.copy(P.pos); look.y += CAM.look; y1 = look.y; lead.set(0, 0, 0); };
  F.step = (P, dt) => { if (y1 === null) F.snap(P); F.yaw = damp(F.yaw, yawT, 18, dt); F.pitch = damp(F.pitch, pitT, 14, dt); lead.x = damp(lead.x, P.flip ? 0 : P.vel.x * CAM.lead, 2.5, dt); lead.z = damp(lead.z, P.flip ? 0 : P.vel.z * CAM.lead, 2.5, dt);
    y1 = damp(y1, P.y + CAM.look, 10, dt); look.x = damp(look.x, P.pos.x + lead.x, 6, dt); look.z = damp(look.z, P.pos.z + lead.z, 6, dt); look.y = damp(look.y, y1, 10, dt); };
  F.place = (P, dt) => { a.copy(look); a.y += CAM.up * .5; const rx = Math.cos(F.yaw), rz = -Math.sin(F.yaw), off = (P.pos.x - look.x) * rx + (P.pos.z - look.z) * rz, k = off - half * Math.tanh(off / half); a.x += rx * k; a.z += rz * k; 
    // from his head to where the camera wants to be: a car in between is looked over, a wall pulls it in
    c.set(P.pos.x, P.y + 1.4, P.pos.z); let full = 1; const aim = p => { const cp = Math.cos(p); dir.set(Math.sin(F.yaw) * cp, Math.sin(p), Math.cos(F.yaw) * cp); e.copy(a).addScaledVector(dir, CAM.dist).sub(c); full = e.length(); e.divideScalar(full); return Math.max(.02, room(c, e, full) / full); };
    let up = 0; for (const u of LIFT) if (aim(F.pitch + u) > .9) { up = u; break; } lift = damp(lift, up, up > lift ? 9 : 3, dt); const w = aim(F.pitch + lift); const wall = Math.max(.02, hard / full); d = w < d ? damp(d, w, 9, dt) : damp(d, w, 2.6, dt); d = Math.min(d, wall + .008); cam.position.copy(c).addScaledVector(e, full * d);
    // pressed against him by a wall: up over his head instead of into his back
    const near = sm(1 - d, .45, .85); rise = damp(rise, near > 0 ? Math.min(near * 1.7, room(cam.position, UP, 1.7)) : 0, 12, dt); cam.position.y = Math.max(cam.position.y + rise, S.ground(cam.position.x, cam.position.z) + .28); out(cam.position); b.copy(a); b.y += CAM.up * .5; b.lerp(c, 1 - d); b.addScaledVector(e.set(dir.x, 0, dir.z), -near * .5); cam.up.set(0, 1, 0); cam.lookAt(b); };
  F.lens = (w, h) => { const a = w / h, f = a < 1 ? CAM.tall : CAM.wide, n = .08, H = n / f / 2, W = H * a; half = Math.max(.3, CAM.dist * W / n * CAM.side); cam.projectionMatrix.makePerspective(-W, W, H, -H, n, 400); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  return F;
}
