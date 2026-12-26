// How somebody small gets about in the street (the elf: helper.js, roger.js): what he stands on, what he goes round, and no faster than his feet show.
//   const F = feet(S, p, { mine: solids to ignore (function), rate, PACE });  F.move(x, z, dt, clip, speed) -> metres still to go;  F.walls() keeps him out of things;  F.floor(x, z, y);  F.step(...) the same straight on, without looking for a way (ways.js does that);  F.fresh() forget the way round;  F.inside(solid, x, z, r)
import { wrap } from './person.js';
import { round } from './hide.js';
import * as T from 'three';
import { floor as snow } from './floor.js';
export function feet(S, p, { P, rate, PACE }) {
  const V = () => new T.Vector3();
  // what he stands on: the ground, or a step not higher than he can climb; and what he cannot walk through (up to low things he goes close, or the second step of a stair would stop him before the first)
  const local = (s, x, z) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), a = x - s.x, d = z - s.z; return [c * a - n * d, n * a + c * d]; }, inside = (s, x, z, r) => { if (s.r) return Math.hypot(x - s.x, z - s.z) < s.r + r; const [a, d] = local(s, x, z); return Math.abs(a) < s.hx + r && Math.abs(d) < s.hz + r; };
  const floor = (x, z, y) => { let g = snow(S, x, z); for (const s of S.solids) if (s.y1 > g && s.y1 < y + .45 && inside(s, x, z, .02)) g = s.y1; return g; };
  const walls = () => { let W = .2; for (let i = 0; i < 2; i++) for (const s of S.solids) { if (s.n === 'elf' || s.n === 'present' || s === P?.solid || s.y1 < p.pos.y + .45 || s.y0 > p.pos.y + 1 || !inside(s, p.pos.x, p.pos.z, W = s.y1 < p.pos.y + 1 ? .04 : .2)) continue; if (s.r) { const x = p.pos.x - s.x, z = p.pos.z - s.z, d = Math.hypot(x, z) || .01; p.pos.x = s.x + x / d * (s.r + W); p.pos.z = s.z + z / d * (s.r + W); continue; } const [a, d] = local(s, p.pos.x, p.pos.z), ea = s.hx + W - Math.abs(a), ed = s.hz + W - Math.abs(d), c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), da = ea < ed ? Math.sign(a) * ea : 0, dd = ea < ed ? 0 : Math.sign(d) * ed; p.pos.x += c * da + n * dd; p.pos.z += -n * da + c * dd; } };
  // his feet carry him: no faster than the clip shows, and where he looks. Gives back how far it still is
  // no headway for a moment (a car in between): round it, corner after corner
  let stuck = 0, detour = []; const was = V(); const move = (x, z, dt, n, speed) => { const go = Math.hypot(p.pos.x - was.x, p.pos.z - was.z); stuck = go < speed * dt * .35 && p.w[n] > .9 ? stuck + dt : Math.max(0, stuck - dt * 2); was.copy(p.pos); if (stuck > .25 && !detour.length) { detour = (round(S, p.pos.x, p.pos.z, x, z, true) || []).slice(0, -1); detour.t = 0; stuck = 0; } if (detour.length) { detour.t += dt; const [a, c] = detour[0], far = Math.hypot(x - p.pos.x, z - p.pos.z); if (stuck > .5 || detour.t > 4) { detour = []; stuck = 0; } else { if (Math.hypot(a - p.pos.x, c - p.pos.z) < .3) detour.shift(); step1(a, c, dt, n, Math.max(speed, 1.6)); return far; } } return step1(x, z, dt, n, speed); };
  const step1 = (x, z, dt, n, speed) => { const ex = x - p.pos.x, ez = z - p.pos.z, d = Math.hypot(ex, ez); if (d < .05) return d; const to = Math.atan2(ex, ez); rate[n] = speed / PACE[n]; p.go(n); p.face(to, dt, 8); const s = Math.min(d, speed * p.w[n] * Math.max(0, Math.cos(wrap(to - p.yaw))) * dt); p.pos.x += Math.sin(p.yaw) * s; p.pos.z += Math.cos(p.yaw) * s; return d; };
  return { floor, walls, move, step: step1, inside, local, fresh() { detour = []; stuck = 0; }, get detour() { return detour; } };
}
