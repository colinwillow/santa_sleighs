// The arm goes on feeding him. It takes the next cookie, dips it, comes after him and tries for his mouth: his ear, the other ear, then, if he holds still, the mouth. Then it gets another one.
//   const F = feeder(H, G); F.step(dt); F.state = what move.js wants to know
import * as T from 'three';
import { ROOM as R, MUG, CRANE, sm, wob } from './plan.js';
import { off, last } from './move.js';
export const FEED = { rest: 5.5, load: 2.6, fast: 2.0, near: .55, still: .35, reach: .42, hold: .22, back: .7, wait: .5 };
export function feeder(H, G) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { P, B, M } = H, { K, him, into, free } = G, st = { at: V(0, 2, 4), trolley: V(0, CRANE.y, 4), open: 0, tilt: 0, cookie: true, turn: 0 }, want = V(), aim = V(), home = off(MUG[0], MUG[1] + .72, MUG[2], V()), side = V(), was = V(), g = V(), q0 = new T.Quaternion(), head = B.bones.mixamorig_Head;
  let mode = 'rest', t = 0, n = 0, calm = 0, hit = 9, hs = 1, held = null, begun = false; const to = m => { mode = m; t = 0; }, body = V();
  // where he pokes: 0 his left ear, 1 his right ear, 2 the mouth. The tongs hold the cookie .235 under themselves
  const spot = (k, o) => { side.set(him.face.z, 0, -him.face.x); o.copy(him.mouth); if (k < 2) o.addScaledVector(side, (k ? -1 : 1) * .20).addScaledVector(him.face, -.10).setY(o.y + .10); else o.addScaledVector(him.face, .10).setY(o.y - .02); o.y += .235; return o; };
  const pose = M.pose; M.pose = dt => { if (held) { head.quaternion.copy(held); held = null; } pose(dt); if (hit < .8) { held = q0.copy(head.quaternion).clone(); const k = hs * .34 * wob(hit, 0, 11, 6) + hs * .10 * Math.exp(-7 * hit); g.set(0, 0, 1); head.quaternion.multiply(new T.Quaternion().setFromAxisAngle(g, k)); head.updateMatrixWorld(true); } };
  const step = dt => {
    t += dt; hit += dt; if (!begun) { begun = true; st.at.copy(last); st.trolley.copy(last).setY(CRANE.y); st.cookie = false; } body.set(him.mouth.x, 0, him.mouth.z); const v = Math.hypot(P.vel.x, P.vel.z), ok = free() && P.grounded && body.x > R.x0 && body.x < R.x1 && body.z > .1 && body.z < R.d; calm = ok && v < 1.1 ? calm + dt : 0; let open = 0, k = 5, speed = FEED.fast; want.copy(home);
    if (mode === 'rest') { want.y = home.y + .25; if (t > FEED.rest && ok) to('load'); }
    else if (mode === 'load') { open = t < .9 ? 1 : 0; if (t > .9 && !st.cookie) { st.cookie = true; K.say('ga_click', .7); K.say('ga_ding', .3, 1.6); } if (t > 1.2 && t < 1.9) { want.y -= .38; if (was.w !== n) { was.w = n; } } if (t > 1.45 && t - dt <= 1.45) K.say('ga_slosh', .4, 1.4); if (t > FEED.load) { n = 0; K.say('ga_rattle', .5); to('follow'); } }
    else if (mode === 'follow') { if (!ok && t > 6) { want.copy(st.at); want.y = 2.1; } else { spot(2, want); want.addScaledVector(him.face, .28); want.y += .40; } K.hum('ga_pump', .22, 1.4); if (ok && calm > FEED.still && Math.hypot(st.at.x - want.x, st.at.z - want.z) < FEED.near * .5) { to('reach'); K.say('ga_lever', .45, 1.4); } }
    else if (mode === 'reach') { spot(Math.min(2, n), want); k = 13; speed = 5; if (!ok || v > 1.6) to('follow'); else if (t > FEED.reach) { if (n < 2) { hit = 0; hs = n ? -1 : 1; K.say('ga_slap', .5, 1.5); K.say('ga_snap', .4, 1.5); if (n || !G.line('ear')) { if (n === 0 || Math.random() < .5) G.grunt(); } } else { K.say('ga_crunch', .9); G.crumb(); st.cookie = false; } to('hold'); } }
    else if (mode === 'hold') { spot(Math.min(2, n), want); k = 14; speed = 5; open = st.cookie ? 0 : 1; if (t > FEED.hold) { if (n >= 2) { K.say('ga_chew', .8); G.ate(); to('rest'); } else { n++; to('back'); } } }
    else if (mode === 'back') { spot(2, want); want.addScaledVector(him.face, .30); want.y += .30 + .03 * Math.sin(t * 20) * (t < .3 ? 1 : 0); k = 7; if (t > FEED.back) to('follow'); }
    want.x = Math.min(R.x1 - .35, Math.max(R.x0 + 1.0, want.x)); want.z = Math.min(R.d - .3, Math.max(.45, want.z)); was.copy(want).sub(st.at); const far = was.length(), go = Math.min(far * (1 - Math.exp(-k * dt)), speed * dt); if (far > 1e-4) st.at.addScaledVector(was, go / far);
    st.trolley.x += (st.at.x - st.trolley.x) * (1 - Math.exp(-5 * dt)); st.trolley.z += (st.at.z - st.trolley.z) * (1 - Math.exp(-5 * dt)); st.open += (open - st.open) * (1 - Math.exp(-16 * dt)); const yaw = mode === 'rest' || mode === 'load' ? Math.PI / 2 : Math.atan2(him.face.x, him.face.z); st.turn += Math.atan2(Math.sin(yaw - st.turn), Math.cos(yaw - st.turn)) * (1 - Math.exp(-6 * dt)); };
  return { state: st, step, get mode() { return mode; }, get n() { return n; }, start() { begun = false; to('rest'); t = FEED.rest - 1.5; }, soon() { t = Math.max(t, FEED.rest); } };
}
