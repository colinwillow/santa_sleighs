// How he comes down. Clips from act/land.py: land (standing, deep into his knees), heavy (from high up, his hands catch him), stride (running, on into the next steps). From high up and running he rolls instead (moves.js FROLL.high).
//   const L = await landing(H);  L.step(dt) after M.move, before M.pose.  L.info() = what he is doing
// He reaches for the ground before he is there: M.down() says when that will be. Whatever he does next cuts it short.
import { act } from './act/act.js';
// touch: second in the clips at which the boots are down; soft: slower than this (m/s) only his knees give a little; high: from here it is heavy; run: faster than this he runs on; free: so long after the ground the left stick has no say; legs: so long after it a running landing keeps his legs; stick: how fast a heavy one stops him
const L = { touch: .12, soft: 6.5, high: 23, run: 2.4, free: { land: .1, heavy: .3, stride: 9 }, legs: .13, stop: 14 }, G = 28 * 1.35;
export async function landing(H) {
  const { P, M } = H, S = H.S, A = {}; await Promise.all(['land', 'heavy', 'stride'].map(async k => A[k] = await act(M, k)));
  let on = null, was = true, last = '';
  const busy = () => { const F = H.F; return !!(F?.busy || F?.sore) || P.rollT > 0 || P.slideT > 0 || P.frollT > 0 || !!P.flip?.roll || !!P.evade || S.down || S.calm || !!S.sack?.up || !!window.ARM?.LN?.busy || !!window.ARM?.BG?.busy || !!window.LOCK || !!P.blow || M.over?.(); };
  const end = () => { if (on) { on.a.whole = false; on.a.stop(); on = null; } };
  const begin = (vy, t) => { const v = Math.hypot(P.vel.x, P.vel.z), n = v > L.run ? 'stride' : vy > L.high ? 'heavy' : 'land'; on = { n, a: A[n], down: false }; on.a.whole = true; on.a.go(); on.a.t = t; last = n + ' ' + vy.toFixed(1); };
  function step(dt) {
    if (busy()) end(); else if (!P.grounded) {
      if (on?.down) end(); if (P.vel.y < -3) { const t = M.down(), vy = -P.vel.y + G * t; if (!on && t < L.touch && vy > L.soft && !(vy > L.high && Math.hypot(P.vel.x, P.vel.z) > L.run)) begin(vy, 0); if (on) on.a.t = Math.max(0, L.touch - t - dt); } else end();
    } else {
      if (!was && !on && -P.lastVy > L.soft && P.air === 0) begin(-P.lastVy, L.touch);
      if (on) { if (!on.down) { on.down = true; on.a.t = L.touch - dt; P.dip = P.dipS = P.yv = 0; P.y = P.pos.y; P.landT = 9; } const t = on.a.t - L.touch, st = Math.hypot(H.I.x, H.I.y); if (on.n === 'heavy' && t < L.free.heavy) { const f = Math.exp(-L.stop * dt); P.vel.x *= f; P.vel.z *= f; }
        if (on.n === 'stride') { if (t > L.legs) on.a.whole = false; if (st < .2 && t > .25) end(); } else if (st > .25 && t > L.free[on.n]) end(); if (on && !on.a.on) on = null; } }
    was = P.grounded; for (const k in A) A[k].run(dt); }
  return { step, end, info: () => ({ on: on && on.n, t: on && +on.a.t.toFixed(2), last }) };
}
