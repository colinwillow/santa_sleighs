// REACHING FOR A THING AND TAKING IT, the way Cyanide does it (jax src/12m_reach.js), for a fat man with short arms:
//   look: eyes and head first | step: he walks to where his belly just fits and the thing lies before the nearer shoulder | reach: a recorded body per height (clips/, bake.py), the hand goes in from the front, open | close: fingers round it, only then does it move | pull: lifted, straight out, back to his chest, he looks at it
//   put: the same way back, the hand opens before it leaves.
// THE THING LEADS: its place is worked out, the hand is put to its grip (hand.js). So the hand can never miss it, and nothing moves that no hand is on.
// HANDLES (levers, doors): the same way there, then the thing moves in its own way with his hand on it: TH.work(t), t.drive(seconds, dt) turns it and returns how far he leans back, or false when he lets go; t.gone() when he runs off in the middle.
//   const TH = await toucher(H);  TH.take(t); TH.put(); TH.held, TH.busy, TH.stat      t = { g: Object3D, T: THINGS.x, home: Matrix4, face: which way it is taken out, depth: metres behind the front edge, say }
// Pushing the stick lets him leave at any moment: what he has not got yet stays, what he has got he keeps.
import * as T from 'three';
import { hands } from './hand.js';
import { legs } from '../../pieces/corner/santa/legs.js';
import { HEIGHT, HIP, SIDE, TIME, KEEP } from './data.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), sm = (x, a = 0, b = 1) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), UP = V(0, 1, 0), NONE = { x: 0, y: 0, raw: 0, jump: false, roll: null, slide: false };
const swap = n => n.replace(/Left|Right/, s => s === 'Left' ? 'Right' : 'Left'); let clips = null;
const load = () => clips ||= Promise.all(Object.keys(HEIGHT).map(async k => [k, await (await fetch(new URL(`./clips/${k}.json`, import.meta.url))).json()])).then(Object.fromEntries);
export async function toucher(H) {
  if (H.TH) return H.TH; const C = await load(), { M, P, B } = H, HD = hands(B), LG = legs(B, M.act, M.mix), b = n => B.bones['mixamorig_' + n], hips = b('Hips'), spine = ['Spine', 'Spine1', 'Spine2'].map(b), feet = ['Left', 'Right'].map(s => [b(s + 'Foot'), b(s + 'ToeBase')]);
  const q = new T.Quaternion(), qw = new T.Quaternion(), qp = new T.Quaternion(), a = V(), c = V(), d = V(), e = V(), fw = V(), rt = V(), m = new T.Matrix4(), inv = new T.Matrix4();
  // turn a bone in the world, move the hips in the world
  const rot = (o, ax, w) => { if (!o || Math.abs(w) < 1e-5) return; o.parent.getWorldQuaternion(qp); o.getWorldQuaternion(qw); q.setFromAxisAngle(ax, w).multiply(qw); o.quaternion.copy(qp.invert().multiply(q)); o.updateMatrixWorld(true); }, shift = (x, y, z) => { a.setFromMatrixPosition(hips.matrixWorld); a.x += x; a.y += y; a.z += z; hips.position.copy(hips.parent.worldToLocal(a)); hips.updateMatrixWorld(true); };
  const bones = Object.fromEntries(Object.entries(C).map(([k, r]) => [k, Object.entries(r.tr).filter(([n]) => !/(UpLeg|Leg|Foot|ToeBase)$/.test(n)).map(([n, v]) => [n, v])]));
  // the recorded body, w = how much of it, other = the left hand reaches
  const q1 = new T.Quaternion(), q2 = new T.Quaternion();
  const IDLE = /^mixamorig_Left(Shoulder|Arm|ForeArm|Hand)$/;
  function body(k, t, w, other) { if (w < .002) return; const r = C[k], f = Math.min(r.frames - 1.001, Math.max(0, t * r.fps)), i = Math.floor(f), u = f - i; for (const [n, v] of bones[k]) { const o = B.bones[other ? swap(n) : n]; if (!o) continue; q1.fromArray(v, i * 4); q2.fromArray(v, i * 4 + 4); q1.slerp(q2, u); if (other) { q1.y *= -1; q1.z *= -1; } o.quaternion.slerp(q1, IDLE.test(n) ? w * .4 : w); }
    const h = j => r.hips[i * 3 + j] + (r.hips[i * 3 + 3 + j] - r.hips[i * 3 + j]) * u; a.set(h(0) * (other ? -1 : 1), h(1), h(2)); hips.position.lerp(a, w); B.root.updateMatrixWorld(true); }
  // S = what he is at: { t, ph, T: seconds in it, side, band, both, yaw, stand }
  let S = null, held = null, w = 0, look = 0, crouch = 0, lean = 0, twist = 0, tip = 0; const eye = V(), rel = new T.Matrix4(), now = new T.Matrix4(), from = new T.Matrix4(), stat = { short: 0, lean: 0, crouch: 0, tip: 0, belly: 9 }, at0 = V(), side = V(), grip = s => S0.t.T.grips.find(g => !g.hand || g.hand === s); let S0 = null;
  const heightOf = t => { let y = 0; for (const g of t.T.grips) y += (e.set(...g.at).applyMatrix4(t.home).y - P.pos.y) / t.T.grips.length / HIP; return Object.keys(HEIGHT).find(k => y < HEIGHT[k].to); };
  // where he stands for it: square to it, the reaching shoulder before it, as near as his belly lets him
  function plan(t, put) { const band = heightOf(t), X = HEIGHT[band], both = t.T.grips.some(g => g.hand); if (t.drive) c.set(...t.T.grips[0].at).applyMatrix4(t.home); else c.setFromMatrixPosition(t.home); const f = t.face; side.set(f.z, 0, -f.x); const off = (P.pos.x - c.x) * side.x + (P.pos.z - c.z) * side.z, hand = put && S0 && !both ? S0.side : off <= 0 ? 'Right' : 'Left', sd = hand === 'Right' ? 1 : -1, back = t.near || Math.max(X.belly, X.like - t.depth) + t.depth;
    // already before it: he does not take a step for a few centimetres sideways, the arm does it
    const want = both ? 0 : -sd * SIDE, lat = Math.abs(off - want) < (both ? .03 : .16) ? off : want + Math.sign(off - want) * (both ? 0 : .06);
    return { t, band, both, side: hand, yaw: Math.atan2(-f.x, -f.z), stand: V(c.x + f.x * back + side.x * lat, 0, c.z + f.z * back + side.z * lat) }; }
  const go = (t, ph, put) => { if (S || !P.grounded || P.rollT > 0 || P.slideT > 0 || H.F?.busy) return false; S0 = S = { ...plan(t, put), ph: 'look', T: 0, then: ph }; eye.setFromMatrixPosition(t.home); M.quiet?.(); stat.short = stat.lean = stat.crouch = stat.tip = 0; return true; };
  const TH = H.TH = { C, HD, stat, get held() { return held; }, get side() { return S0?.side; }, get busy() { return !!S && S.ph !== 'see'; }, get now() { return S ? { ph: S.ph, T: S.T, side: S.side, band: S.band } : null; }, w: () => w, take(t) { return !held && go(t, 'reach'); }, work(t) { t.g.updateWorldMatrix(true, false); t.home = t.g.matrixWorld.clone(); return !held && go(t, 'reach'); }, put() { if (!held) return false; if (S?.ph === 'see') S = null; return go(held, 'put', true); }, drop() { S = null; } };
  const live = t => { if (!t.drive) return t.home; t.g.updateWorldMatrix(true, false); return t.g.matrixWorld; };
  const ph = n => { S.ph = n; S.T = 0; };
  // ---- the thumbs: he goes to his place by himself, looking at it. A push of the stick and he is his own man again
  const ask = M.ask; M.ask = (i, y) => { if (!S || S.ph === 'see') { if (S && Math.hypot(i.x, i.y) > .3) S = null; if (P.face === mine) P.face = null; return ask(i, y); } if (S.T > .12 && Math.hypot(i.x, i.y) > .45) { leave(); return ask(i, y); } i.jump = i.slide = false; i.roll = null; P.face = mine = S.yaw; if (S.ph !== 'step') return ask({ ...NONE }, 0);
    d.copy(S.stand).sub(P.pos).setY(0); const l = d.length(), k = Math.min(.34, .10 + l * .5) / Math.max(l, 1e-3); ask(l > .05 ? { ...NONE, x: d.x * k, y: d.z * k, raw: .3 } : { ...NONE }, 0); }; let mine = null;
  function leave() { if (S.ph === 'work') S.t.gone?.(); S = null; P.face = null; }
  const elbow = V(), gap = V(), quat = new T.Quaternion(), hq = new T.Quaternion(), one = V(1, 1, 1), hold = new T.Matrix4();
  // before his chest: beside his beard, upright, turned to his eyes
  function keep(o) { const K = S0.both ? KEEP.both : KEEP.one, sd = S0.side === 'Right' ? 1 : -1; at0.setFromMatrixPosition(spine[2].matrixWorld); const h = Math.max(1.0, Math.min(1.24, at0.y - P.y)); a.copy(P.pos).setY(P.y + h + K[1]).addScaledVector(rt, K[0] * sd * (S0.both ? 0 : 1)).addScaledVector(fw, K[2]); a.y -= S0.t.T.size[1] * .45; q1.setFromAxisAngle(UP, Math.atan2(fw.x, fw.z) + Math.PI); q2.setFromAxisAngle(rt, .12); return o.compose(a, q2.multiply(q1), one); }
  const place = (t, x) => { t.g.parent.updateWorldMatrix(true, false); inv.copy(t.g.parent.matrixWorld).invert(); m.multiplyMatrices(inv, x).decompose(t.g.position, t.g.quaternion, t.g.scale); t.g.updateMatrixWorld(true); };
  let heave = 0, ik = 0, fk = 0, op = 0, shy = 0, base = 0, ct = 0;
  // what this file has bent is put back before the next picture is worked out: the mixer only writes a bone again when its clip has moved it
  const mine0 = Object.values(B.bones).filter(o => /^mixamorig_/.test(o.name)).map(o => [o, new T.Quaternion()]), hip0 = V(); let bent = false;
  const pose0 = M.pose; M.pose = dt => {
    if (bent) { for (const [o, x] of mine0) o.quaternion.copy(x); hips.position.copy(hip0); } pose0(dt); if (bent = !!(S || held || w > .002 || ik > .002 || look > .01)) { for (const [o, x] of mine0) x.copy(o.quaternion); hip0.copy(hips.position); } fw.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); rt.set(-fw.z, 0, fw.x); let wB = 0, kI = held ? 1 : 0, kF = held ? 1 : 0, kL = 0, kO = 0;
    if (S) { S.T += dt; const t = S.t, r = C[S.band].marks, h = t.T.weight; let x = S.T;
      if (S.ph === 'look') { kL = 1; if (x > TIME.look) ph('step'); }
      else if (S.ph === 'step') { kL = 1; const l = Math.hypot(S.stand.x - P.pos.x, S.stand.z - P.pos.z), y = Math.abs(turn(S.yaw - P.yaw)); if (l < .09 && y < .12 || x > 3) { S.slip = V(S.stand.x - P.pos.x, 0, S.stand.z - P.pos.z); if (l > .3) { S = null; return; } ph(S.then); x = 0; ct = S.then === 'put' ? r.end : 0; now.copy(held ? held.g.matrixWorld : t.home); } }
      if (S && (S.ph === 'reach' || S.ph === 'put') && S.slip) { const k = 1 - Math.exp(-9 * dt); P.pos.x += S.slip.x * k; P.pos.z += S.slip.z * k; S.slip.multiplyScalar(1 - k); }
      if (S.ph === 'reach') { const u = x / TIME.reach; kL = 1; wB = sm(u, 0, .75); ct = r.grab * c01(u); kI = sm(u, .10, .72); kO = sm(u, .15, .5); shy = 1 - sm(u, .55, 1); now.copy(live(t)); if (u >= 1) { ph('close'); } }
      else if (S.ph === 'close') { kL = wB = kI = kO = 1; shy = 0; kF = sm(x, 0, TIME.close); if (x >= TIME.close && t.drive) { t.say?.(0, .5); ph('work'); } else if (x >= TIME.close) { held = t; t.held = true; t.say?.(0, .5 + h * .4); keep(from); ph('pull'); } }
      else if (S.ph === 'work') { kL = wB = kI = kF = 1; ct = r.grab; const b = t.drive(x, dt); heave = damp(heave, b === false ? 0 : b, 14, dt); now.copy(live(t)); if (b === false) ph('open'); }
      else if (S.ph === 'pull') { const L = TIME.pull * (1 + h * .45), u = x / L, up = sm(u, .02 + h * .10, .26 + h * .1), out = sm(u, .18 + h * .1, .66), in_ = sm(u, .50, 1); kL = 1; kI = kF = 1; ct = r.grab + (r.end - r.grab) * sm(u, .1, 1); wB = 1 - sm(u, .30, .95); path(t, up, out, in_); if (u >= 1) ph('see'); }
      else if (S.ph === 'see') { kL = 1 - sm(x, TIME.see - .3, TIME.see); keep(now); eye.setFromMatrixPosition(now).y += t.T.size[1] * .6; if (x > TIME.see) S = null; }
      else if (S.ph === 'put') { const L = TIME.put * (1 + h * .35), u = c01(x / L), in_ = 1 - sm(u, 0, .45), out = 1 - sm(u, .30, .80), up = 1 - sm(u, .80, 1); kL = 1; kI = kF = 1; wB = sm(u, .05, .65); ct = r.end + (r.grab - r.end) * sm(u, 0, .9); path(t, up, out, in_); if (u >= 1) { held = null; t.held = false; place(t, t.home); t.say?.(1, .4 + h * .4); ph('open'); } }
      else if (S.ph === 'open') { kL = 1; wB = kI = kO = 1; kF = 1 - sm(x, 0, TIME.open); now.copy(live(t)); if (x >= TIME.open) ph('back'); }
      else if (S.ph === 'back') { const u = x / TIME.back; kL = 1 - sm(u, 0, .6); kO = 1 - sm(u, .3, 1); kI = 1 - sm(u, .15, 1); shy = sm(u, 0, .6); ct = r.grab + (r.end - r.grab) * u; wB = 1 - sm(u, .1, 1); now.copy(live(t)); if (u >= 1) S = null; } }
    // a step on the stick in the middle of it: nothing jumps back, everything runs out
    const free = !S; base = free ? Math.max(0, base - dt / .25) : wB; w = base; ik = free && !held ? Math.max(0, ik - dt / .22) : free ? Math.min(1, ik + dt / .3) : kI; fk = free ? (held ? 1 : Math.max(0, fk - dt / .2)) : kF; op = free ? Math.max(0, op - dt / .2) : kO; look = damp(look, kL, 9, dt); if (!S0) return;
    const off = P.rollT > 0 || P.slideT > 0 || P.flip || P.over && P.over !== 'land' || H.F?.busy, T0 = S0.t; if (held && free && !off) keep(now); if (held && off) { ik = Math.max(0, ik - dt / .06); }
    if (w > .002) { LG.keep(); if (tip > .003) heels(tip); const other = S0.side === 'Left' && !S0.both; body(S0.band, ct, w, other); }
    const list = S0.both ? ['Right', 'Left'] : [S0.side];
    // ---- what the recording does not reach: down with the hips, forward with the back, up on his toes
    if (w > .002) { let need = 0, low = 0, hi = 0; for (const s of list) { const g = grip(s); HD.shoulder(s, a); c.set(...g.at).applyMatrix4(now); const l = HD.len(s) * .93 + .05, dl = a.distanceTo(c) - l; need = Math.max(need, dl); low = Math.max(low, a.y - c.y); hi = Math.max(hi, c.y - a.y); }
      const go = w * sm(ik, .2, 1), n = Math.max(0, need); crouch = damp(crouch, low > .35 ? Math.min(.16, n * .8) * go : 0, 16, dt); tip = damp(tip, hi > .22 ? Math.min(.09, n + .02) * go : 0, 14, dt); lean = damp(lean, hi < .5 ? Math.min(.62, lean * .92 + n * 1.5) * go : 0, 16, dt); if (n > .001) twist = damp(twist, S0.both ? 0 : Math.min(.45, twist + n * 2) * go, 14, dt); else twist = damp(twist, twist * go, 14, dt);
      if (S?.ph !== 'work') heave = damp(heave, 0, 9, dt); shift(-fw.x * heave * .28, tip - crouch - heave * .10, -fw.z * heave * .28); for (const [s, k] of [[spine[0], .34], [spine[1], .33], [spine[2], .33]]) { rot(s, rt, (heave - lean) * k); rot(s, UP, (S0.side === 'Right' ? 1 : -1) * twist * k); } LG.hold(1); stat.lean = Math.max(stat.lean, lean); stat.crouch = Math.max(stat.crouch, crouch); stat.tip = Math.max(stat.tip, tip); } else { heave = lean = twist = tip = crouch = 0; }
    // ---- the head: his eyes are on it before anything else moves
    if (look > .01) { if (S && S.ph !== 'see') eye.setFromMatrixPosition(now).y += T0.T.size[1] * .5; const hd = b('Head'); a.setFromMatrixPosition(hd.matrixWorld); a.y += .10; d.copy(eye).sub(a).normalize(); c.set(0, 0, 1).applyQuaternion(hd.getWorldQuaternion(qw)); const g = Math.min(.95, c.angleTo(d)); if (g > .01) { e.crossVectors(c, d).normalize(); rot(b('Neck'), e, g * .4 * look); rot(hd, e, g * .6 * look); } }
    // ---- arms and fingers
    // what his arm cannot follow, the thing does not do either: it stays in his hand and comes a little less far
    if (held && ik > .98) for (let i = 0; i < 2; i++) { gap.set(0, 0, 0); let far = 0; for (const s of list) { far = Math.max(far, HD.arm(s, grip(s), now, pole(s), null, true)); gap.addScaledVector(HD.gap, 1 / list.length); } if (far < .002) break; now.elements[12] += gap.x; now.elements[13] += gap.y; now.elements[14] += gap.z; }
    if (ik > .002) for (const s of list) { const g = grip(s), F = HD.arms[s], sd = s === 'Right' ? 1 : -1; if (fk <= .01) HD.loose(s); const was = [F.up, F.low, F.hand].map(o => o.quaternion.clone()); d.set(0, 0, 0); if (shy > 0 && !held) { d.copy(T0.face).multiplyScalar(.15 * shy); if (g.n) d.addScaledVector(c.set(...g.n).transformDirection(now), -.06 * shy); else d.addScaledVector(rt, sd * .035 * shy); d.y += .02 * shy; }
        const miss = HD.arm(s, g, now, pole(s), d.clone(), fk > .01); if (S?.ph === 'close') stat.short = Math.max(stat.short, miss); if (ik > .98 && !shy) stat.touch = miss; if (ik < 1) { [F.up, F.low, F.hand].forEach((o, i) => { q1.copy(o.quaternion); o.quaternion.copy(was[i]).slerp(q1, ik); }); F.up.updateMatrixWorld(true); } }
    if (op > .002) for (const s of list) HD.lay(s, 'open', op); if (fk > .002) for (const s of list) HD.close(s, grip(s), now, fk, dt);
    // ---- the thing: where it was worked out to be; when his arm has other things to do it stays in the hand
    if (held) { const F = HD.arms[S0.side].hand; if (ik > .98) { rel.copy(F.matrixWorld).invert().multiply(now); place(held, now); } else place(held, now.multiplyMatrices(F.matrixWorld, rel)); } };
  // from its place, up a little, straight out over the edge, then to his chest
  // the elbow: out to his side, down and back, moving with his chest
  function pole(s) { return elbow.copy(rt).multiplyScalar(s === 'Right' ? .80 : -.80).addScaledVector(UP, -.42).addScaledVector(fw, -.42).normalize(); }
  const p0 = V(), p1 = V(); function path(t, up, out, in_) { t.home.decompose(p0, quat, c); p0.y += .035 * up; p0.addScaledVector(t.face, (t.depth + t.T.size[2] + .06) * out); keep(hold).decompose(p1, hq, c); now.compose(p0.lerp(p1, in_), quat.clone().slerp(hq, in_), one); }
  // his heels come up, the balls of his feet stay
  function heels(h) { for (const [f, toe] of feet) { const g = Math.asin(Math.min(.8, h / .16)); a.setFromMatrixPosition(toe.matrixWorld); d.setFromMatrixPosition(f.matrixWorld).sub(a).applyAxisAngle(rt, -g).add(a); rot(f, rt, -g); f.matrixWorld.setPosition(d); } LG.keep(); }
  return TH;
}
