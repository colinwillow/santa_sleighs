// THE WAYS IN (Colin, Dec 28: "it just pops into the video"). Nobody is ever suddenly there: everybody comes from outside the picture or from under the snow, and one sees him come.
//   leap  = out of the woods beside the road in long bounds, over the bank; the last one lands on the road in a cloud of snow
//   roll  = a harmless shut present rolls down the slope, bumps onto the road; the legs shoot out, the lid flies open, it runs
//   snow  = something runs along under the bank, the snow heaps up over it, and he bursts out
//   stand = a toy stands beside the road like decoration. The truck goes past; he shakes the snow off and comes after it
import { COME as C, HORDE } from './numbers.js';
import { lerp, sm, clamp } from './chaser.js';
const o = {}, hop = x => 4 * x * (1 - x);
// hidden(d, u) = is that place outside the picture; gives { way, side, out, T } or stands when there is no good ground beside the road, or null: not now
export function wayIn(M, J, hidden, d) {
  const ways = M.K.ways, n = M.came = (M.came ?? -1) + 1, road = J.at(J.s - d, 0, {}).y, first = ways[n % ways.length], turn = (n + (M.K.first || 0)) % 2 ? 1 : -1;
  if (first !== 'stand') for (const side of [turn, -turn]) {
    if (first === 'snow') { if (Math.abs(J.at(J.s - d, side * C.snow.u, o).y - road) < 2.4 && Math.abs(J.at(J.s - d + 25, side * C.snow.u, o).y - J.at(J.s - d + 25, 0, {}).y) < 2.4) return { way: first, side, out: C.snow.u, T: C.snow.T, d0: d, d, t: 0 }; continue; }
    let u = 9; while (u < 62 && !hidden(d, side * u)) u += 1.5; if (u >= 62) continue; let ok = true; for (let i = 1; i <= 4; i++) if (Math.abs(J.at(J.s - d + i * 6, side * u * (1 - i / 5), o).y - road) > C.steep) ok = false;
    if (ok) return { way: first, side, out: u, T: C[first].T + u / C[first].fast, d0: d, d, t: 0 }; }
  // beside a bridge there is nothing to stand on: then nobody comes until it is behind them
  const firm = side => [26, 34, 42, 56].every(m => Math.abs(J.at(J.s + m, side * C.stand.u, o).y - J.at(J.s + m, 0, {}).y) < 1.2), side = [turn, -turn].find(firm); if (!side) return null;
  return { way: 'stand', side, out: C.stand.u, T: 99, d0: -C.stand.ahead, d, t: 0 };
}
// one step of it: where he is (d, u, height over the ground there), which way he turns
export function come(M, J, dt, tell, set) {
  const c = M.come, lane = M.lane * (innerWidth < innerHeight ? HORDE.tall : 1); c.t += dt; const f = Math.min(1, c.t / c.T); M.v = J.v; M.air = 0; M.heap = 0; let done = f >= 1, du = 0; const was = M.u;
  if (c.way === 'leap') { M.u = lerp(c.side * c.out, lane, f); const n = Math.max(2, Math.round(c.T / C.leap.bound)), x = f * n, i = Math.min(n - 1, Math.floor(x)); M.air = hop(x - i) * (i === n - 1 ? C.leap.up : C.leap.up * .7); if (i > (c.i || 0)) tell.leap(M); c.i = i; M.ph = (.80 + (x - i) * .5) % 1; }
  else if (c.way === 'roll') { const g = Math.min(1, f / .8), e = 1 - (1 - g) ** 1.25; M.u = lerp(c.side * c.out, lane, e); const n = 5, x = g * n, i = Math.min(n - 1, Math.floor(x)); M.shut = f < .8; if (M.shut) { M.air = hop(x - i) * lerp(1.7, .6, g); c.roll = c.side * 6.2832 * Math.max(2, Math.round(c.out / 6)) * (1 - e); if (i > (c.i || 0)) tell.bump(M); c.i = i; } else { c.roll = 0; if (!c.open) { c.open = true; tell.open(M); } M.air = hop((f - .8) / .2) * 1.3; } }
  else if (c.way === 'snow') { const under = C.snow.under / c.T; if (f < under) { M.u = c.side * c.out; M.air = -C.snow.deep; tell.heap(M, dt); } else { if (!c.open) { c.open = true; tell.rise(M); } const g = (f - under) / (1 - under); M.u = lerp(c.side * c.out, lane, sm(.15, 1, g)); M.air = g < .4 ? lerp(-C.snow.deep, C.snow.up, 1 - (1 - g / .4) ** 2) : lerp(C.snow.up, 0, ((g - .4) / .6) ** 2); } }
  else { M.u = c.side * c.out; if (c.s === undefined) { c.s = J.s + C.stand.ahead; } if (!c.go) { M.v = 0; M.still = true; M.d = J.s - c.s; if (M.d > C.stand.wake) { c.go = 1e-3; tell.wake(M); } } else { c.go += dt; M.still = c.go < .22; M.v = M.still ? 0 : J.v * 1.18 * sm(.22, 1.15, c.go); c.s += M.v * dt; M.d = J.s - c.s; M.u = lerp(c.side * c.out, lane, sm(.5, 1.8, c.go)); done = M.v >= J.v * 1.1 && c.go > 1.8; } }
  if (c.way !== 'leap' && !M.still && !M.shut) M.ph = (M.ph + dt / M.K.stride * clamp(M.v / 14, .3, 1.35)) % 1;
  if (c.way !== 'stand') M.d = c.d; M.s = J.s - M.d; du = dt ? (M.u - was) / dt : 0; const face = c.way === 'roll' && !M.shut || c.way === 'snow' && M.air < 0 ? 0 : Math.atan2(-du, Math.max(8, M.v)); c.yaw = clamp(face, -1.1, 1.1) * (c.way === 'roll' ? .3 : 1);
  if (done) { M.come = null; M.shut = M.still = false; M.air = 0; if (c.way !== 'stand' && c.way !== 'roll') { tell.down(M); M.trip = .25; } M.t = 0; }
  return c;
}
