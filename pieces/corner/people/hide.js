// Where somebody small hides, and how he gets there without running through a car. Used by the elf (elf.js).
//   cover(S, x, z, dx, dz, o) -> { way: [[x, z], ...], yaw } behind the nearest car, away from (dx, dz); he stands just inside the end that lies to his left, so that leaning left shows him the danger. null = nothing near enough
//   round(S, x, z, tx, tz) -> [[x, z], ...] from here to there, round the cars
// how far he runs at most; how far from the car's side, and how far inside its end he stands; how wide he is; beyond ROAD, between cars and houses, he goes only if he must
const FAR = 16, OFF = .52, INSIDE = .20, WIDE = .34, ROAD = 2.6;
const cars = S => S.solids.filter(s => s.n === 'car');
const into = (s, x, z) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), a = x - s.x, b = z - s.z; return [c * a - n * b, n * a + c * b]; }, out = (s, u, v) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0); return [s.x + c * u + n * v, s.z - n * u + c * v]; };
// does the straight way from a to b cross this car, m metres wider all round?
const cuts = (s, a, b, m) => { const p = into(s, ...a), q = into(s, ...b), h = [s.hx + m, s.hz + m]; let t0 = 0, t1 = 1; for (let i = 0; i < 2; i++) { const d = q[i] - p[i]; if (Math.abs(d) < 1e-6) { if (Math.abs(p[i]) >= h[i]) return false; continue; } let u = (-h[i] - p[i]) / d, v = (h[i] - p[i]) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } return true; };
// something else stands there (a post, a wall, a snowman); a kerb or low snow does not count
const taken = (S, x, z, r = .26) => { const g = S.ground(x, z); return S.solids.some(s => { if (s.n === 'elf' || s.n === 'present' || s.y1 < g + .4 || s.y0 > g + 1) return false; if (s.r) return Math.hypot(x - s.x, z - s.z) < s.r + r; const [u, v] = into(s, x, z); return Math.abs(u) < s.hx + r && Math.abs(v) < s.hz + r; }); };
const clear = (S, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .3); for (let i = 1; i < n; i++) if (taken(S, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .18)) return false; return true; };
// loose: through a heap of snow rather than not at all, but never through a car
export function round(S, x, z, tx, tz, loose) {
  const C = cars(S), P = [[x, z], [tx, tz]]; for (const s of C) for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const p = out(s, i * (s.hx + WIDE + .06), j * (s.hz + WIDE + .06)); if (loose || !taken(S, ...p, .2)) P.push(p); }
  const D = P.map(() => 1e9), from = [], done = []; D[0] = 0; for (;;) { let i = -1; for (let k = 0; k < P.length; k++) if (!done[k] && D[k] < 1e9 && (i < 0 || D[k] < D[i])) i = k; if (i < 0) return null; if (i === 1) break; done[i] = 1;
    for (let k = 1; k < P.length; k++) { if (done[k]) continue; const d = D[i] + Math.hypot(P[k][0] - P[i][0], P[k][1] - P[i][1]) + (k > 1 ? Math.max(0, Math.abs(P[k][0]) - ROAD) * 2.5 : 0); if (d >= D[k] || C.some(s => cuts(s, P[i], P[k], WIDE)) || (!loose && !clear(S, P[i], P[k]))) continue; D[k] = d; from[k] = i; } }
  const w = []; for (let k = 1; k; k = from[k]) w.unshift(P[k]); w.long = D[1]; return w;
}
// to some place r metres beside (bx, bz) that he can get to; if there is none, straight there
export function reach(S, x, z, bx, bz, r) { const a0 = Math.atan2(x - bx, z - bz); for (const loose of [false, true]) for (const k of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1, 3.14]) { const tx = bx + Math.sin(a0 + k) * r, tz = bz + Math.cos(a0 + k) * r; if (!loose && taken(S, tx, tz)) continue; const w = round(S, x, z, tx, tz, loose); if (w) return w; } return [[bx + Math.sin(a0) * r, bz + Math.cos(a0) * r]]; }
// a thing of half width w and half height h that flies: c its middle, v its speed. It bounces off the nearest side of a car
export function bump(S, c, v, w, h) { for (const s of cars(S)) { if (c.y - h > s.y1) continue; const [u, k] = into(s, c.x, c.z), a = s.hx + w - Math.abs(u), b = s.hz + w - Math.abs(k); if (a <= 0 || b <= 0) continue; const p = a < b ? out(s, u + Math.sign(u) * a, k) : out(s, u, k + Math.sign(k) * b), dx = p[0] - c.x, dz = p[1] - c.z, d = Math.hypot(dx, dz) || 1, n = (v.x * dx + v.z * dz) / d; c.x = p[0]; c.z = p[1]; if (n < 0) { v.x -= 1.3 * n * dx / d; v.z -= 1.3 * n * dz / d; return true; } } return false; }
export function cover(S, x, z, dx, dz) {
  let best = null; for (const s of cars(S)) { if (Math.hypot(s.x - x, s.z - z) > FAR) continue; const d = into(s, dx, dz);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = nx ? s.hx : s.hz, w = nx ? s.hz : s.hx, side = nx * d[0] + nz * d[1]; if (side > -h - .6) continue;
      // he looks against n, at the danger; what lies to his left then: (-nz, nx) turned with the car
      const lx = -nz, lz = nx, u = nx * (h + OFF) + lx * (w - INSIDE), v = nz * (h + OFF) + lz * (w - INSIDE), p = out(s, u, v); if (taken(S, ...p)) continue; const way = round(S, x, z, ...p); if (!way) continue;
      const a = out(s, u - nx, v - nz), cost = way.long + (nx ? 0 : 1) + Math.max(0, Math.abs(p[0]) - 4) * 2 + Math.max(0, 3 - Math.hypot(p[0] - dx, p[1] - dz)) * 3; if (!best || cost < best.cost) best = { way, yaw: Math.atan2(a[0] - p[0], a[1] - p[1]), cost }; } }
  return best;
}
