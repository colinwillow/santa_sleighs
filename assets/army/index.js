// THE TOY ARMY (Colin, Dec 27: "50 or 100 of them and you're just mowing through them, like a literal battlefield"; docs/LOOP.md, docs/areas/army.md). street.html?army=1, &n=20 / 50 / 80.
// Piece 1: the rifleman and the crowd. They come up Home Street in step, halt in front of him, close up when he goes back, step aside for his boots. They do not fight yet.
import { crowd } from './crowd.js';
import { ROW } from './man.js';
// up: the road's snow lies so much higher than its ground. loose: metres each one stands beside his place, so it is a troop and no fence.
// rate: poses a second. pace: metres in one of them. wide: so many side by side, gap: metres between two beside and behind each other. halt: how near the first row comes, again: he has to be this far away before they march on. room: they keep this far from his middle. far: where they begin
export const ARMY = { n: 80, rate: 8, pace: .125, wide: 8, gap: [.60, .66], halt: 2.3, again: 3.4, room: .52, up: .112, loose: .10, far: 9, turn: .5, troop: 4 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// the test page: he stands on the road and looks at them
function P0(H, S, [x, z], dir) { const P = H.P; P.pos.set(x, S.ground(x, z), z); P.y = P.pos.y; P.vel.set(0, 0, 0); P.yaw = dir * Math.PI / 2; H.C.face(-dir * Math.PI / 2); H.C.snap(P); }
export function army(S, H, cam, { n = ARMY.n, road = -9, dir = 1, him = null } = {}) {
  if (him) { P0(H, S, him, dir); } const K = ARMY, C = crowd(S, Math.max(1, n)), P = H.P, men = C.men; let head = P.pos.x + dir * K.far, side = dir, go = true, ms = 0;
  for (let i = 0; i < n; i++) { const r = Math.floor(i / K.wide), f = i % K.wide, m = { i, r, f, on: true, seed: (i * .61803) % 1 * 9 + .13, team: Math.floor(r / K.troop) % 2, size: .97 + .07 * ((i * .7548) % 1), lx: (((i * .3247) % 1) - .5) * 2 * K.loose, lz: (((i * .8191) % 1) - .5) * 2 * K.loose, t: ((r % 2) * .5 + ((i * .569) % 1) * .12) / K.rate, k: 0, still: 0, clip: 'march', x: 0, y: 0, z: 0, yaw: 0, row: 0, x0: 0, z0: 0, y0: 0, x1: 0, z1: 0, y1: 0, a1: 0 }; m.x1 = m.x0 = head + side * r * K.gap[1] + m.lx; m.z1 = m.z0 = lane(m); m.y1 = m.y0 = S.ground(m.x1, m.z1) + K.up; m.a1 = m.yaw = -side * Math.PI / 2; m.x = m.x1; m.y = m.y1; m.z = m.z1; men.push(m); }
  function lane(m) { return road + (m.f - (K.wide - 1) / 2 + (m.r % 2 ? .25 : -.25)) * K.gap[0] + m.lz; }
  // out of whatever stands in the street
  function free(m) { for (const s of S.solids) { const dx = m.x1 - s.x, dz = m.z1 - s.z, R = (s.r ?? Math.hypot(s.hx, s.hz)) + .16; if (Math.abs(dx) > R || Math.abs(dz) > R || s.y0 > m.y1 + .5 || s.y1 < m.y1 + .05) continue; if (s.r != null) { const d = Math.hypot(dx, dz); if (d < R && d > 1e-4) { m.x1 = s.x + dx / d * R; m.z1 = s.z + dz / d * R; } } else { const c = Math.cos(s.yaw || 0), q = Math.sin(s.yaw || 0), u = c * dx - q * dz, v = q * dx + c * dz, a = s.hx + .15, b = s.hz + .15; if (Math.abs(u) < a && Math.abs(v) < b) { let U = u, W = v; if (a - Math.abs(u) < b - Math.abs(v)) U = Math.sign(u || 1) * a; else W = Math.sign(v || 1) * b; m.x1 = s.x + c * U + q * W; m.z1 = s.z - q * U + c * W; } } } }
  // one jerk of one man: everything he decides, he decides here, eight times a second
  function jerk(m) {
    m.x0 = m.x1; m.y0 = m.y1; m.z0 = m.z1; m.a0 = m.a1; const tx = head + side * m.r * K.gap[1] + m.lx, tz = lane(m); let dx = tx - m.x1, dz = tz - m.z1; const l = Math.hypot(dx, dz), step = Math.min(l, K.pace * (l > .5 ? 1.35 : 1)), walks = l > .05;
    if (walks) { m.x1 += dx / l * step; m.z1 += dz / l * step; } const px = m.x1 - P.pos.x, pz = m.z1 - P.pos.z, d = Math.hypot(px, pz); if (d < K.room && Math.abs(P.pos.y - m.y1) < 1) { const k = (K.room - d) / (d || 1); m.x1 += px * k; m.z1 += pz * k; m.still = 0; } free(m); m.y1 = S.ground(m.x1, m.z1) + K.up;
    const moved = Math.hypot(m.x1 - m.x0, m.z1 - m.z0) > .02; if (moved) m.still = 0; else m.still++; const to = moved && l > .25 ? Math.atan2(m.x1 - m.x0, m.z1 - m.z0) : Math.atan2(P.pos.x - m.x1, P.pos.z - m.z1); m.a1 += clamp(wrap(to - m.a1), -K.turn, K.turn);
    const c = m.still < 2 ? 'march' : m.r < 2 ? 'aim' : 'halt'; if (c !== m.clip) { m.clip = c; m.k = c === 'halt' ? m.i * 5 : 0; } else m.k++; m.row = ROW[c][0] + m.k % ROW[c][1]; }
  const A = { C, men, get ms() { return ms; }, step(dt) {
    const t0 = performance.now(); if (n) {
      // the troop as a whole: where its first row is. It turns round when he has got behind it
      const long = Math.ceil(n / K.wide) * K.gap[1], away = (head - P.pos.x) * side; if (away < -long - 1.5) { side = -side; head = head - side * long; } if (go ? away <= K.halt : away > K.again) go = !go; if (go) head -= side * Math.min(K.pace * K.rate * dt, Math.max(0, away - K.halt + .01));
      for (const m of men) { m.t += dt; if (m.t >= 1 / K.rate) { m.t = m.t > .4 ? 0 : m.t - 1 / K.rate; jerk(m); } /* a quick push and then he stands: nearly the whole way in the first half */ const k = Math.min(1, m.t * K.rate * 1.9), e = k * (2 - k); m.x = m.x0 + (m.x1 - m.x0) * e; m.y = m.y0 + (m.y1 - m.y0) * e; m.z = m.z0 + (m.z1 - m.z0) * e; m.yaw = m.a0 === undefined ? m.a1 : m.a0 + wrap(m.a1 - m.a0) * e; } }
    ms = performance.now() - t0; },
  draw() { const t0 = performance.now(); C.draw(cam); ms += performance.now() - t0; } };
  return A;
}
