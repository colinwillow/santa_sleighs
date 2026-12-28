// HIS COUPE HOVERS (Colin, Dec 26). A tap on the rocket button (couperun.js): the two round engines swing down, the wheels fold flat, it rises 2.5 feet, floats, dips and sways. Another tap: down onto its wheels.
// The left thumb drives it as on the road (index.js): sideways turns, up = gas, down = brake, then back. It turns on the spot too, and slides on a little when it turns. The right thumb up = it climbs, down = it sinks, sideways = the camera.
// It stays low: over cars, fences and low roofs, 25 feet at most. The sleigh is the one for the sky.
import { V, clamp, mix } from '../rig.js';
import { damp, sm } from '../../../pieces/corner/santa/moves.js';
// low, high: metres over the ground; up, down: how quickly it climbs and sinks; turn: how quickly it turns; slide: how soon it stops sliding sideways; over: air between it and a roof below; steps: how high something may stand out for it to be lifted over by itself
export const HOVER = { low: .76, high: 7.6, up: 3.6, down: 4.6, turn: 1.45, turnIn: 4, slide: 1.6, over: .55, steps: .45, bob: .055, k: 16, z: .42 };
// X: what index.js lends. L.on = it is off its wheels; L.k 0..1 = how far the engines have swung down; L.lift -1..1 = what the right thumb wants
export function hover(X) {
  const { S, A, J, snow, snd, hard, mine, D, keys } = X, L = { on: false, k: 0, h: 0, lift: 0, down: false, leave: false, high: 0, HOVER, sl: 0 }; let vy = 0, yr = 0, room = 0, t = 0;
  // the highest thing under it, and whether there is room for its wheels
  const each = f => { const c = Math.cos(J.yaw), n = Math.sin(J.yaw); for (const s of hard()) { if (mine.has(s) || s.foe || /^(edge|step)/.test(s.n || '')) continue; for (const [bx, bz, r] of D.body) { const dx = J.pos.x + c * bx + n * bz - s.x, dz = J.pos.z - n * bx + c * bz - s.z; let d; if (s.r != null) d = Math.hypot(dx, dz) - s.r; else { const e = Math.cos(s.yaw || 0), q = Math.sin(s.yaw || 0); d = Math.hypot(Math.max(Math.abs(e * dx - q * dz) - s.hx, 0), Math.max(Math.abs(q * dx + e * dz) - s.hz, 0)); } if (d < r * .85) { f(s); break; } } } };
  const ground = () => snow.ground(J.pos.x, J.pos.z), top = s => s.y1 + (s.n === 'house' ? 1.1 : 0);
  // where its four wheels stand (index.js puts it there too). On a snow bank the middle is much higher: lifting off from there it jumped
  const stand = () => { const c = Math.cos(J.yaw), n = Math.sin(J.yaw); let y = 0; for (const x of [.9, -.9]) for (const z of [D.rear + D.base, D.rear]) y += snow.ground(J.pos.x + c * x + n * z, J.pos.z - n * x + c * z) / 4; return y; };
  const below = g => { let y = -99; each(s => { const q = top(s); if (q > g + .5 && q < J.pos.y + HOVER.steps && q > y) y = q; }); return y; }, free = g => { let ok = true; each(s => { if (s.y1 > g + .35 && s.y0 < g + 2) ok = false; }); return ok; };
  L.toggle = () => { if (J.state !== 'drive' || J.out) return; if (!L.on) { L.on = true; L.down = L.leave = false; J.air = true; L.h = 0; L.lift = 0; L.sl = 0; vy = 0; yr = J.turn || 0; t = 0; A.act('hover', 1); snd.go('up', .7, 1.25); snd.go('clang', .5, 1.2); J.vp -= .12; return; } if (L.down) { L.down = false; L.h = Math.max(L.h, HOVER.low); A.act('hover', 1); return; } L.land(); };
  // down onto the wheels; something in the way under it: it dips, knocks and stays up
  L.land = leave => { if (!L.on || L.down) return; if (!free(ground())) { vy -= 1.6; J.vl += .25; snd.go('clang', .4, .7); return; } L.down = true; L.leave = !!leave; A.act('hover', 0); snd.go('rail', .7, 1.1); };
  L.cut = () => { L.on = L.down = L.leave = false; J.air = false; L.lift = L.sl = vy = 0; const s = A.state.hover; if (s) { s.to = 0; s.k = Math.max(s.k, .001); } };
  L.ask = i => { L.lift = 0; if (!L.on || L.down) return; const h = X.hold, x = h.rx ?? (i.R?.id != null ? i.R.x : 0), y = h.ry ?? (i.R?.id != null ? i.R.y : 0), a = Math.abs(y); if (a > .3 && a > Math.abs(x) * .8) { L.lift = -Math.sign(y) * Math.min(1, (a - .3) / .5); i.yaw = 0; } else if (keys.Space) L.lift = 1; else if (keys.KeyC) L.lift = -1; };
  // turning and going, instead of the four wheels
  L.turn = dt => { const back = J.v < -.35 && J.pull < 0 ? -1 : 1; yr = damp(yr, (J.wheel || 0) * HOVER.turn * back * sm(L.k, .3, 1), HOVER.turnIn, dt); return yr; };
  L.go = (dt, fx, fz) => { L.sl += -yr * J.v * dt * .55; L.sl = clamp(damp(L.sl, 0, HOVER.slide, dt), -4, 4); J.pos.x += (fx * J.v + fz * L.sl) * dt; J.pos.z += (fz * J.v - fx * L.sl) * dt; const B = S.box; if (B) { const x = clamp(J.pos.x, B.x0 + 1.4, B.x1 - 1.4), z = clamp(J.pos.z, B.z0 + 1.4, B.z1 - 1.4); if (x !== J.pos.x || z !== J.pos.z) { J.pos.x = x; J.pos.z = z; J.v *= Math.exp(-3 * dt); } } };
  // up and down on a soft spring: it floats, dips and sways
  L.float = dt => { t += dt; L.k = A.state.hover.k; const g = ground(), w = stand(), H = HOVER; room = below(g); if (L.down) { if (!free(g) && J.pos.y - g < 1.2) { L.down = L.leave = false; A.act('hover', 1); snd.go('clang', .4, .7); } L.h = Math.max(0, L.h - 3.4 * dt); } else if (L.lift) L.h = clamp(Math.max(L.h, H.low) + L.lift * (L.lift > 0 ? H.up : H.down) * dt, H.low, H.high); else if (L.k > .45) L.h = Math.max(L.h, H.low);
    const base = Math.max(w + (g - w) * sm(L.h, 0, H.low) + L.h, room > -90 ? room + H.over : -99), bob = Math.min(1, L.h / H.low), to = base + bob * H.bob * (Math.sin(t * 2.3) + .6 * Math.sin(t * 1.37 + 1)); vy += (H.k * clamp(to - J.pos.y, -1.6, 1.3) - 2 * Math.sqrt(H.k) * H.z * vy) * dt; J.pos.y += vy * dt; if (J.pos.y < w) { J.pos.y = w; vy = Math.max(0, vy); } L.high = J.pos.y - w; if (room > g + 1 && !L.down) L.h = Math.max(L.h, room + H.over * .5 - g);
    if (L.down && L.high < .05 && L.k <= 0) { L.on = L.down = false; J.air = false; J.pos.y = w; vy = 0; L.sl = 0; snd.go('thud', 1, .7); snd.go('clang', .35, .8); J.vp += .42; J.vl += .12; X.crew.dust?.(1); if (L.leave) J.out = true; L.leave = false; return; }
    // nose down when it pushes off, up when it climbs; into the bend
    const spring = (x, y, to, k, d) => { J[y] += (k * (to - J[x]) - 2 * Math.sqrt(k) * d * J[y]) * dt; J[x] += J[y] * dt; }; spring('pitch', 'vp', clamp((J.acc || 0) * .02 - vy * .035 + .012 * Math.sin(t * 1.7), -.24, .24), 26, .34); spring('lean', 'vl', clamp(-yr * (.10 + Math.abs(J.v) * .022) + L.sl * .02 + .022 * Math.sin(t * 1.15), -.42, .42), 22, .36); };
  return L;
}
