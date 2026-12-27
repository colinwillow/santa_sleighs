// His sprint, as in Cyanide (07b_wallrun.js SPRINT): the right thumb rests in the middle, the left one runs. H.P.sprint = 0 to 1, for the camera, the snow at his boots (strokes.js) and the weapons.
//   const R = await sprint(H);  R.ask(dt) before M.ask, R.step(dt) after M.move, before M.pose
// The clip is made for his body (act/sprint.py): `len` metres a cycle, so its speed follows from his, and nothing slides.
import { act } from './act/act.js';
// inT, outT: seconds up and down. carry: so long after the thumb is gone it still counts, for a jump, a slide or a blow out of the sprint. move: so far the left stick has to be out. k: times his run; sack: the same with the sack; on: from here his body sprints
export const SPRINT = { inT: .25, outT: .4, carry: .4, move: .3, k: 1.5, sack: 1.3, on: .3 };
export async function sprint(H) {
  const { P, M } = H, S = H.S, I = H.I, J = await (await fetch(new URL(`./act/${M.own}sprint.json`, import.meta.url))).json(), a = await act(M, 'sprint'), b = n => H.B.bones['mixamorig_' + n], LF = b('LeftFoot'), RF = b('RightFoot');
  let k = 0, carry = 0, leap = false, ph = 0, was = 0, mul = 1; P.sprint = 0; P.fastK = 1;
  // how far his left foot is before the right one, along the way he looks
  const apart = () => { const l = LF.matrixWorld.elements, r = RF.matrixWorld.elements; return (l[12] - r[12]) * Math.sin(P.yaw) + (l[14] - r[14]) * Math.cos(P.yaw); };
  const may = () => !S.calm && !S.down && !window.LOCK && !(H.F?.busy || H.F?.sore) && !(window.ARM?.raised > .5) && !window.ARM?.LN?.busy && !I.up && !I.down && S.sack?.state !== 'drag' && !M.over?.();
  function ask(dt) { const run = Math.hypot(I.x, I.y) > SPRINT.move, held = I.sprint && run && P.rollT <= 0 && P.slideT <= 0 && P.grounded && may(), sack = !!S.sack && /^(back|swing|sling|slip)$/.test(S.sack.state);
    if (held) { carry = SPRINT.carry; mul = sack ? SPRINT.sack : SPRINT.k; } else carry -= dt; const free = !(window.ARM?.raised > .5) && !S.calm && !(H.F?.busy && P.grounded);
    // off the ground he keeps what he had
    if (!P.grounded) { if (was && k > .5 && carry > 0) leap = true; } else if (!was) leap = false; was = P.grounded;
    const go = held || (free && run && (carry > 0 || (leap && !P.grounded))); k = Math.max(0, Math.min(1, k + (go ? dt / SPRINT.inT : -dt / SPRINT.outT))); if (leap && !P.grounded && free) carry = Math.max(carry, .1); P.sprint = k * k * (3 - 2 * k); P.fastK = 1 + (mul - 1) * P.sprint; }
  function step(dt) { const v = Math.hypot(P.vel.x, P.vel.z), body = P.sprint > SPRINT.on && P.grounded && v > 4 && P.rollT <= 0 && P.slideT <= 0 && P.frollT <= 0 && !P.flip && !H.F?.busy && !H.F?.sore && !H.land?.info().on && !P.blow;
    // it takes over in the step he is in
    if (body && !a.on) { const d = apart(), e = Math.max(-1, Math.min(1, d / (J.len * .2))), back = d < (step.d ?? d), u = Math.asin(-e) / 6.2832; ph = J.left + (back ? u : .5 - u); a.whole = true; a.go(); } else if (!body && a.on) { a.whole = false; a.stop(); }
    step.d = apart(); ph = (ph + dt * v / J.len) % 1; if (ph < 0) ph += 1; a.t = ph * a.len - dt; a.run(dt); }
  return { ask, step, info: () => ({ k: +k.toFixed(2), on: a.on, ph: +ph.toFixed(2), carry: +carry.toFixed(2), leap }) };
}
