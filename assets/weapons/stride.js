// He looks one way and walks another: turned to what he aims at, his legs step sideways and backwards. For the guns (arm.js) and for the bomb or bottle he pulls out of its button (milk.js), as in Cyanide.
//   const Z = stride(H); Z.faces.push(() => null | { yaw, turn, rate });   the first that isn't null counts. turn: false = only the legs, somebody else turns him. rate: how quickly he turns. One for each Santa, whoever asks first makes it.
import { damp, clamp, turn } from '../../pieces/corner/santa/moves.js';
// a body without the four clips turns its legs into the walk instead, at most so far
const TWIST = .8;
export function stride(H) {
  if (H.stride) return H.stride;
  const { P, M, B } = H, Z = H.stride = { faces: [], get back() { return back; } }, want = () => { for (const f of Z.faces) { const w = f(); if (w) return w; } return null; }, LEGS = ['legs_f', 'legs_b', 'legs_l', 'legs_r'].map(n => B.clips.find(c => c.name === n)), four = LEGS.every(Boolean), W4 = [1, 0, 0, 0]; let back = false, k = 0;
  const move = M.move; M.move = dt => { const y0 = P.yaw; move(dt); const w = want(); if (!w || !w.turn) return; let d = 0; if (!four && Math.hypot(P.vel.x, P.vel.z) > .5) { d = turn(Math.atan2(P.vel.x, P.vel.z) - w.yaw); back = Math.abs(d) > (back ? 1.6 : 1.95); if (back) d = turn(d + Math.PI); } else back = false; P.yaw = y0 + turn(w.yaw + clamp(d, -TWIST, TWIST) - y0) * (1 - Math.exp(-w.rate * dt)); };
  if (!four) return Z;
  const A4 = LEGS.map(c => M.mix.clipAction(c)), rest = B.clips.filter(c => !LEGS.includes(c)).map(c => M.mix.clipAction(c)), pose = M.pose;
  M.pose = dt => { pose(dt); const on = P.grounded && !P.over && Math.hypot(P.vel.x, P.vel.z) > .4 && !!want(); k = damp(k, on ? 1 : 0, 11, dt); if (k < .01) return; const a = turn(Math.atan2(P.vel.x, P.vel.z) - P.yaw), c = Math.cos(a), s = Math.sin(a); [c > 0 ? c * c : 0, c < 0 ? c * c : 0, s > 0 ? s * s : 0, s < 0 ? s * s : 0].forEach((w, i) => { if (on) W4[i] = damp(W4[i], w, 12, dt); });
    for (const x of rest) if (x.getEffectiveWeight() > 0) x.setEffectiveWeight(x.getEffectiveWeight() * (1 - k)); A4.forEach((x, i) => { x.time = P.phase * LEGS[i].duration; x.setEffectiveWeight(W4[i] * k + (i ? 0 : x.getEffectiveWeight() * (1 - k))); }); M.mix.update(0); B.root.updateMatrixWorld(true); };
  return Z;
}
