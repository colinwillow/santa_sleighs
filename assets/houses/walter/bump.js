// NOBODY WALKS THROUGH ANYBODY (Colin, Dec 27: "there should be a collider on any character so you can't just go through them"). Walter is solid from the moment he gets up, and whoever stands where he comes to stand is bumped and takes one small step: back if there is room, else to the side, never into the table.
// const BU = bump({ S, H, Z, X, yaw });  BU.step(dt, me) after Walter's step;  BU.on = he is taking that step
import * as T from 'three';
import { SIZE } from '../../../pieces/corner/santa/moves.js';
// near: this close to where Walter will stand (metres between the two middles) is in the way; at: seconds after he starts to get up, his belly arrives; step: how long Santa's step takes; clear: how far apart they are afterwards; r: half as wide as Walter is
export const BUMP = { near: .92, at: .52, step: .34, clear: .98, r: .24 };
export function bump({ S, H, Z, X, yaw }) {
  const { P } = H, K = BUMP, a = new T.Vector3(), d = new T.Vector3(), solid = Z.p.solid; let t = -1, dx = 0, dz = 0, told = false, u0 = 0; const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  // may Santa stand there? x, z in the room's own axes
  const room = (x, z) => { a.copy(X.W(x, 0, z)); for (const s of S.solids) { if (s === solid || s.leaf || s.y1 <= X.y0 + .14 || s.y0 > X.y0 + 1.6) continue; const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), u = a.x - s.x, v = a.z - s.z, q = s.r != null ? Math.hypot(u, v) - s.r : Math.hypot(Math.max(Math.abs(c * u - n * v) - s.hx, 0), Math.max(Math.abs(n * u + c * v) - s.hz, 0)); if (q < SIZE.r - .015) return false; } return true; };
  // the nearest free place at arm's length from him, straight back first
  function aside(me, x, z) { const w = Math.atan2(me.x - x, me.z - z); let best = null, b = 9; for (let i = 0; i < 24; i++) { const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, u = x + Math.sin(w + k) * K.clear, v = z + Math.cos(w + k) * K.clear, l = Math.hypot(u - me.x, v - me.z); if (l + Math.abs(k) * .12 > b) continue; if (!room(u, v) || !room((u + me.x) / 2, (v + me.z) / 2)) continue; b = l + Math.abs(k) * .12; best = [u, v]; } return best; }
  return { get on() { return t >= 0; }, room, hit: null,
    step(dt, me) { const p = Z.p, up = Z.state === 'rise', on = up || Z.awake; if (!on) told = false;
      // where his body really is: getting up the clip carries him from the couch onto his feet
      if (up) { p.B.bones.mixamorig_Hips.getWorldPosition(a); solid.r = K.r * sm(p.A.rise.time / .7); solid.x = a.x; solid.z = a.z; } else { a.copy(X.W(p.pos.x, 0, p.pos.z)); solid.r = K.r; solid.x = a.x; solid.z = a.z; }
      solid.y0 = on ? X.y0 : -99; solid.y1 = on ? X.y0 + 1.8 : -98;
      if (up && !told && p.A.rise.time >= K.at) { told = true; const s = Z.info.rise.stand, x = p.pos.x + s[0], z = p.pos.z + s[2]; if (Math.hypot(me.x - x, me.z - z) < K.near && Math.abs(me.y) < .6) { const to = aside(me, x, z); this.hit?.(); if (to) { t = u0 = 0; dx = to[0] - me.x; dz = to[1] - me.z; d.set(dx, 0, dz); if (d.lengthSq() < 1e-4) d.set(me.x - x, 0, me.z - z); d.normalize().transformDirection(X.home.matrixWorld); a.set(dx, 0, dz).applyAxisAngle(new T.Vector3(0, 1, 0), yaw); dx = a.x; dz = a.z; } else d.set(me.x - x, 0, me.z - z).normalize().transformDirection(X.home.matrixWorld); S.bite = { power: 1, at: P.pos.clone().setY(P.pos.y + 1), dir: d.clone(), kind: 'bump', force: 0, up: 0 }; } }
      if (t >= 0) { t += dt; const u = sm(t / K.step); P.pos.x += dx * (u - u0); P.pos.z += dz * (u - u0); u0 = u; if (t >= K.step) t = -1; } } };
}
