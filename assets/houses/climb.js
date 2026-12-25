// The ladder that leans at the last house of the round: the hand button (use.js) at its foot and he goes up, pull back and he comes down, jump and he lets go. deliver.js asks for it.
// const L = await climb(S, H, limbs, { foot, top, land }): three points of the world: where it stands, where it touches the eave, where he steps off on the roof.
import * as T from 'three';
import { make, place } from '../kit.js';
import { say, addSounds } from '../sound.js';
import { use } from '../use.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// metres a second up; how near he must be; how far his body stays off the rungs; the way from rung to rung; the last step over the eave, in seconds
const CLIMB = { up: 1.55, near: .8, off: .36, rung: .3, over: .55 };
export async function climb(S, H, L, { foot, top, land }) {
  addSounds('climb', { one: { cl_rung: ['st_wood_1', 'st_wood_2'], cl_rattle: 'ms_rattle' } });
  const { P, M } = H, to = V().subVectors(top, foot), flat = Math.hypot(to.x, to.z), yaw = Math.atan2(to.x, to.z), out = V(-to.x / flat, 0, -to.z / flat), side = V(-out.z, 0, out.x), long = to.length(), dir = to.clone().normalize();
  const A = await make('yard/ladder', null, { h: to.y + .1, lean: Math.atan2(flat, to.y), broken: -1 }); place(S, A, foot.x, foot.z, yaw + Math.PI, { y: foot.y });
  let on = null, wx = 0, wz = 0, last = 0; const p = V(), h = V(), body = s => p.copy(foot).addScaledVector(dir, s).addScaledVector(out, CLIMB.off);
  // the thumbs, as a direction in the world
  const ask = M.ask, still = { x: 0, y: 0 }; M.ask = (I, y) => { const c = Math.cos(y), s = Math.sin(y); wx = I.x * c + I.y * s; wz = -I.x * s + I.y * c; const push = -(wx * out.x + wz * out.z);
    if (!on) return ask(I, y); if (I.jump && !on.over) { I.jump = false; on = null; P.grounded = false; P.air = .2; P.vel.set(out.x * 2.2, 2, out.z * 2.2); return ask(I, y); } I.jump = I.slide = false; I.roll = null; on.go = push < -.35 ? -1 : 1; ask(still, y); };
  // only when he means it: whoever is pushed against it in a fight stays on the ground
  use({ at: V(foot.x + out.x * .15, foot.y + .8, foot.z + out.z * .15), r: CLIMB.near + .45, icon: 'hand', edge: () => A.root, when: () => !on && P.grounded && P.pos.y < foot.y + .8 && P.rollT <= 0 && P.slideT <= 0, go: () => { on = { s: Math.max(0, P.pos.y - foot.y), from: P.pos.clone(), t: 0, over: 0 }; P.flip = null; A.act('rock', 1); say(A.root, 'cl_rattle', .4, 1.2); } });
  // on the ladder the ground has no say
  const move = M.move; M.move = dt => { if (!on) return move(dt); on.t += dt; const e = long - .95;
    if (on.over) { on.over += dt / CLIMB.over; const k = Math.min(1, on.over); p.lerpVectors(on.from, land, sm(k)); p.y = on.from.y + (land.y - on.from.y) * sm(k, 0, .7) + .12 * Math.sin(k * Math.PI); if (k >= 1) on.done = 1; }
    else { on.s += on.go * CLIMB.up * dt * sm(on.t, .05, .3); if (on.s < 0) { P.pos.copy(body(0)); P.vel.set(0, 0, 0); on = null; return; } if (on.s > e) { on.s = e; on.from.copy(body(e)); on.over = 1e-3; } body(on.s); if (on.t < .25) p.lerpVectors(on.from, h.copy(p), sm(on.t, 0, .25)); }
    P.pos.copy(p); P.y = p.y; P.yv = 0; P.yaw += Math.atan2(Math.sin(yaw - P.yaw), Math.cos(yaw - P.yaw)) * (1 - Math.exp(-14 * dt)); P.grounded = true; P.air = 0; P.landT = 9; P.jumpT = 9; P.lean = P.bank = 0; P.vel.set(-out.x * 1.3, 0, -out.z * 1.3); if (on.done) { on = null; P.vel.set(0, 0, 0); } };
  return { A, get on() { return !!on; }, foot, top, land,
    // after his pose: hand over hand, each holds its rung until the other one has the next
    step(dt, t) { A.step(dt, t); if (A.state.rock.k === 1) { A.state.rock.k = A.state.rock.to = 0; } if (!on || on.over) return; const w = CLIMB.rung * 2; ['Left', 'Right'].forEach((n, i) => { const u = (on.s + i * CLIMB.rung) / w, r = Math.floor(u), f = u - r, at = Math.min(long - .05, (r + sm(f, .6, 1)) * w - i * CLIMB.rung + 1.45); h.copy(foot).addScaledVector(dir, at).addScaledVector(side, (i ? 1 : -1) * .14).addScaledVector(out, .03 + .1 * Math.sin(sm(f, .6, 1) * Math.PI)); L.arm(n, h, sm(on.t, 0, .25)); }); const n = Math.floor(on.s / CLIMB.rung); if (n !== last) { last = n; say(A.root, 'cl_rung', .45, 1.1 + (n % 2) * .12); } } };
}
