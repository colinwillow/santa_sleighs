// node assets/slope/check.mjs: the run in numbers, and one run without anybody steering
import { ground, mid, END, milk, trees, JUMPS } from './course.js';
import { rider } from './ride.js';
let last = 0; for (let s = 0; s <= 1600; s += 100) { const y = ground(mid(s), -s); console.log(s, 'x', mid(s).toFixed(1), 'y', y.toFixed(1), 'drop', ((last - y) / 100).toFixed(2)); last = y; }
console.log('milk', milk().length, 'trees', trees().length);
for (const way of ['none', 'crouch', 'milk', 'left', 'right', 'wild', 'link', 'link slow']) {
  const R = rider(), M = milk(), I = { x: 0, y: 0, rx: 0, ry: 0, up: 0, upEnd: 0, down: 0, tap: false }; let t = 0, hi = 0, air = 0, got = 0, slow = 99, ev = {}, out = 0, jumps = []; const dt = 1 / 60;
  while (t < 200 && !R.done) { I.tap = false; I.y = way === 'crouch' ? -1 : 0; I.x = way === 'left' ? -1 : way === 'right' ? 1 : way === 'wild' ? Math.sign(Math.sin(t * 1.7)) : 0;
    if (way === 'milk') { let b = null; for (const m of M) if (m.s > R.s + 5 && m.s < R.s + 26) { b = m; break; } const tx = b ? b.x : mid(R.s + 14), tz = b ? b.z : -(R.s + 14); let a = Math.atan2(tx - R.pos.x, -(tz - R.pos.z)) - Math.atan2(R.vel.x, -R.vel.z); I.x = Math.max(-1, Math.min(1, a * 4)); }
    if (way.startsWith('link')) { const c = Math.atan2(mid(R.s + 5) - mid(R.s - 1), 6), q = way === 'link' ? .45 : .9; I.x = R.lk ||= 1; if (R.on && R.side0 === R.lk && (R.bite > (way === 'link' ? .6 : .99) || (R.a - c) * R.lk > q || R.d * R.lk > 8 && R.bite > .3)) R.lk = -R.lk; }
    R.step(dt, I); t += dt; hi = Math.max(hi, R.v); if (t > 4 && R.s < 1480) slow = Math.min(slow, R.v); if (!R.on) air += dt; else if (air > .5) { jumps.push(air.toFixed(1) + 's@' + Math.round(R.s)); air = 0; } else air = 0; out = Math.max(out, Math.abs(R.d)); for (const e of R.events) ev[e[0]] = (ev[e[0]] || 0) + 1; for (const m of M) if (!m.got && Math.hypot(m.x - R.pos.x, m.z - R.pos.z) < 1.6 && Math.abs(m.y - R.pos.y - .6) < 1.8) { m.got = 1; got++; }
    if (!isFinite(R.pos.y)) { console.log('NaN', t); break; } }
  console.log(way, 'time', t.toFixed(1), 'top', hi.toFixed(1), 'slowest', slow.toFixed(1), 'milk', got, 'furthest off', out.toFixed(1), 'jumps', jumps.join(' '), JSON.stringify(ev)); }
