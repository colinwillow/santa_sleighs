// EVERY SWIPE COUNTS (Colin, Dec 27: "once you're already doing an attack, the direction that you press with the right stick becomes the direction that he goes ... almost like Fruit Ninja"). One thumb's path cut into strokes, while it is still on its way: quick or slow, bent, off the middle, one after the other without lifting.
//   const W = swipes((x, y) => ...)   called once for every stroke, x, y its way (length 1, y downwards), as soon as it is clear
//   the third thing told: its best speed on the way, pixels a millisecond. W.fast = the speed the thumb has right now
//   W.start(x, y, t), W.move(x, y, t), W.look(t) once a frame, W.end(t); pixels, milliseconds. W.moved = when it last moved
// far: pixels, then it is one at once; near: from here on it is one as soon as the thumb slows down (slow = share of its best speed), after `soon` ms or when it lifts. bend: radians, less than that is the same stroke bent; follow: how fast the way of a bent one is followed. A thumb that only comes back to where it started is no stroke: past it by `past` pixels it is. rest: [pixels, ms] = it lies still, whatever comes next is new
export const SWIPE = { far: 42, near: 22, slow: .5, soon: 60, step: 5, bend: .95, follow: .16, back: 2.2, past: 18, rest: [5, 130] };
export function swipes(tell) {
  let ax = 0, ay = 0, ox = 0, oy = 0, x = 0, y = 0, t = 0, on = false, dir = null, told = true, near = 0, best = 0, speed = 0, rx = 0, ry = 0, rt = 0, top = 0;
  const W = { moved: 0, get fast() { return speed; } }, off = (a, b, d) => Math.abs(Math.atan2(a * d.y - b * d.x, a * d.x + b * d.y)), fire = (vx, vy) => { const l = Math.hypot(vx, vy) || 1, d = { x: vx / l, y: vy / l }, v = top; dir = d; told = true; near = best = 0; ax = x; ay = y; top = 0; tell(d.x, d.y, v); };
  // from the anchor to here: another stroke than the last one?
  function judge(now, last) { const vx = x - ax, vy = y - ay, l = Math.hypot(vx, vy);
    if (dir && l >= SWIPE.step) { const a = off(vx, vy, dir);
      if (a < SWIPE.bend) { const k = SWIPE.follow; let dx = dir.x + (vx / l - dir.x) * k, dy = dir.y + (vy / l - dir.y) * k; const n = Math.hypot(dx, dy) || 1; dir = { x: dx / n, y: dy / n }; ax = x; ay = y; near = 0; if (told) top = 0; if (!told && (x - ox) * dir.x + (y - oy) * dir.y > SWIPE.past) fire(dir.x, dir.y); return; }
      if (a > SWIPE.back && l > SWIPE.near && (x - ox) * vx / l + (y - oy) * vy / l < SWIPE.past) { dir = { x: vx / l, y: vy / l }; told = false; ax = x; ay = y; near = 0; return; } }
    if (l < SWIPE.near) { near = 0; return; } near ||= now; best = Math.max(best, speed); if (last || l >= SWIPE.far || now - near >= SWIPE.soon || speed < best * SWIPE.slow) fire(vx, vy); }
  W.start = (a, b, now) => { ax = ox = rx = x = a; ay = oy = ry = y = b; t = rt = W.moved = now; on = true; dir = null; told = true; near = best = speed = top = 0; };
  W.move = (a, b, now) => { if (!on) return; const d = Math.hypot(a - x, b - y), dt = Math.max(1, now - t); speed += (d / dt - speed) * Math.min(1, dt / 16); top = Math.max(top, speed); x = a; y = b; t = now; if (Math.hypot(x - rx, y - ry) > SWIPE.rest[0]) { rx = x; ry = y; rt = W.moved = now; } judge(now); };
  W.look = now => { if (!on) return; if (now - t > 20) speed *= .6; if (now - rt > SWIPE.rest[1]) { if (near) judge(now, true); dir = null; ax = x; ay = y; near = top = 0; rt = now; return; } if (near) judge(now); };
  W.end = now => { if (!on) return; if (told || !dir) judge(now, true); on = false; };
  return W;
}
