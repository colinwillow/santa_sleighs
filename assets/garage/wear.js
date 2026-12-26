// HE PUTS IT ON WITH HIS HANDS (docs/TOUCH.md): trousers off the peg, the boot out of the slush. Both hands are on it before it moves and stay on it until it sits; the thing leads, hands and foot go to it.
//   const W = await wear(S, H, G);   W.pants() W.boot() start it; W.busy; W.step(dt) every frame after his pose
// Taking it down and carrying it before the belly is assets/touch/reach.js; from there on this file says where the thing is. Pushing the stick lets him leave: the thing goes back to where it was.
import * as T from 'three';
import { toucher } from '../touch/reach.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { sm } from './plan.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), one = V(1, 1, 1);
// what the hands take hold of, in the thing's own axes. trousers: the belt at both hips. boot: its shaft from both sides (its toe looks away from him)
const PANTS = { weight: .15, carry: 'both', size: [.315, .10, .10], grips: [{ kind: 'flat', at: [.315, -.085, .10], n: [-1, 0, 0], r: 0, hand: 'Right', shape: { box: [.315, -.14, -.01, .17] } }, { kind: 'flat', at: [-.315, -.085, .10], n: [1, 0, 0], r: 0, hand: 'Left', shape: { box: [.315, -.14, -.01, .17] } }] };
const BOOT = { weight: .45, carry: 'both', size: [.12, .56, .12], grips: [{ kind: 'flat', at: [-.118, .44, -.025], n: [1, 0, 0], r: 0, hand: 'Right', shape: { can: [.118, .10, .56] } }, { kind: 'flat', at: [.118, .44, -.025], n: [-1, 0, 0], r: 0, hand: 'Left', shape: { can: [.118, .10, .56] } }] };
// seconds from the moment the thing hangs before his belly. metres: low = how low the belt goes, out = how far before his feet; lift, ahead, aside = where the foot in the air is; pull = how far before the foot the boot begins
export const ON = {
  pants: { down: .42, step: [[.46, .72, 'Right'], [.78, 1.04, 'Left']], up: [1.08, 1.62], on: 1.36, end: 1.78, low: .40, out: .47, bow: .80, sink: .17, knee: .30 },
  boot: { lift: .40, ahead: .44, up: .50, aside: .0, toe: .72, point: 1.05, thin: .52, slip: [.34, .56], stuck: .92, on: 1.06, end: 1.50, pull: .40, half: .15, bow: .66, sink: .06, hops: [[.60, .74], [.76, .90], [.94, 1.12]], stamp: .20 } };
export async function wear(S, H, G) {
  const { M, P, B } = H, { K, UN, wears } = G, TH = await toucher(H), R = rig(B), p = K.parts, bone = n => B.bones['mixamorig_' + n], q = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), a = V(), b = V(), c = V(), f = V(), r = V(), m = new T.Matrix4(), m1 = new T.Matrix4();
  let job = null, drop = null, squash = 1;
  const rot = (o, ax, w) => { o.parent.getWorldQuaternion(q1); o.getWorldQuaternion(q2); q.setFromAxisAngle(ax, w).multiply(q2); o.quaternion.copy(q1.invert().multiply(q)); o.updateMatrixWorld(true); };
  // his back goes down and his hips sink, his feet stay
  const bow = (w, sink) => { if (w < .002) return; R.plant(); const h = bone('Hips'); a.setFromMatrixPosition(h.matrixWorld); a.y -= sink; a.addScaledVector(f, -.05 * w); h.position.copy(h.parent.worldToLocal(a)); h.updateMatrixWorld(true); for (const n of ['Spine', 'Spine1', 'Spine2']) rot(bone(n), r, -w / 3); R.stand(1); };
  const axes = () => { f.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); r.set(-f.z, 0, f.x); }, foot0 = s => { const o = bone(s + 'Foot'); return { s, p: V().setFromMatrixPosition(o.matrixWorld), q: o.getWorldQuaternion(new T.Quaternion()), out: (a.setFromMatrixPosition(bone(s + 'ToeBase').matrixWorld), b.setFromMatrixPosition(o.matrixWorld), Math.atan2(a.x - b.x, a.z - b.z) - P.yaw) }; };
  const once = (j, k, x, at, fn) => { if (x >= at && !j.did.has(k)) { j.did.add(k); fn(); } }, hop = y => { if (y > 0) { B.model.position.y += y; B.root.updateMatrixWorld(true); } }, arc = (x, h) => { for (const [s, e] of h) if (x > s && x < e) return Math.sin((x - s) / (e - s) * Math.PI); return 0; };
  const mix = (o, to, k) => { o.decompose(a, q, c); to.decompose(b, q1, c); return o.compose(a.lerp(b, k), q.slerp(q1, k), one); }, yaw = (w = 0) => q2.setFromAxisAngle(UP, P.yaw + w);
  const thin = k => bone('LeftFoot').scale.setScalar(k);
  // ---- the trousers: down before his feet, one leg, the other leg, up with a jerk
  const pull = (x, dt, o, s) => { const j = job, K1 = ON.pants; if (!j) return false; axes(); const d = sm(x, 0, K1.down), u = sm(x, ...K1.up), low = d * (1 - u);
    hop(.05 * arc(x, K1.step) + .07 * arc(x, [[K1.on - .10, K1.on + .12]])); bow(K1.bow * low, K1.sink * low);
    // their front keeps looking at him, as they hung: so no hand has to change sides
    const y = P.y + K1.low + (.93 - K1.low) * u + .085, out = K1.out - .16 * u; m.compose(V(P.pos.x, y, P.pos.z).addScaledVector(f, out), yaw(Math.PI), one); mix(o, m, sm(x, 0, K1.down * .9));
    for (const [i, [s0, e0, side]] of K1.step.entries()) { if (x > s0 && x < e0) { const F = foot0(side), k = Math.sin((x - s0) / (e0 - s0) * Math.PI); R.foot(side, F.p.addScaledVector(UP, K1.knee * k).addScaledVector(f, .10 * k), { turn: F.q }); } once(j, 's' + i, x, s0, () => K1 && K.say('ga_cloth', .8, .9 + i * .15)); }
    once(j, 'up', x, K1.up[0], () => K.say('ga_stretch', .7)); once(j, 'on', x, K1.on, () => { p.pants.visible = false; UN?.pants(true); wears.pants = true; G.bottles(); K.say('ga_cloth', 1, .8); }); once(j, 'line', x, K1.on + .05, () => { if (!G.line('pants')) G.grunt(); }); once(j, 'snap', x, K1.up[1], () => { K.say('ga_snap', 1); K.say('ga_clink', .6); });
    s.eye = V().setFromMatrixPosition(o); s.look = 1 - u; if (x > K1.end) { finish(); return false; } return 0; };
  // ---- the boot: his foot comes up, the shaft goes over it, sticks, two tugs with a hop each, and in
  const haul = (x, dt, o, s) => { const j = job, K1 = ON.boot; if (!j) return false; axes(); j.f0 ||= foot0('Left'); const down = sm(x, K1.on + .03, K1.on + .03 + K1.stamp), rise = sm(x, K1.on + .03, K1.end), up = sm(x, 0, K1.lift) * (1 - down), y = .055 * arc(x, K1.hops), F = j.f0; hop(y); bow(K1.bow * sm(x, 0, K1.lift) * (1 - rise), K1.sink * sm(x, 0, K1.lift) * (1 - rise));
    const to = V(P.pos.x, P.y + K1.up, P.pos.z).addScaledVector(f, K1.ahead).addScaledVector(r, -K1.aside); to.lerpVectors(F.p, to, up).y += y; /* the shaft lies along his shin, whichever way that points */ const an = bone('LeftFoot').matrixWorld; R.foot('Left', to, { turn: F.q }); a.setFromMatrixPosition(bone('LeftLeg').matrixWorld).sub(b.setFromMatrixPosition(an)); const turn = q.setFromAxisAngle(r, Math.min(K1.toe, Math.atan2(-a.dot(f), a.y)) * up).multiply(F.q).clone(); /* his toes point into the shaft until the last jerk */ R.foot('Left', to, { turn: q.setFromAxisAngle(r, -K1.point * up * (1 - sm(x, K1.stuck, K1.on))).multiply(turn).clone() });
    // where the boot sits when it is on: its shaft round his ankle, its toe along his foot
    m1.compose(V(F.p.x + Math.sin(P.yaw + F.out) * .025, P.y + .03, F.p.z + Math.cos(P.yaw + F.out) * .025), yaw(F.out), one); m.compose(F.p, F.q, one).invert().multiply(m1); a.setFromMatrixPosition(an); m1.compose(a, turn, one).multiply(m);
    const shaft = V(0, -1, 0).transformDirection(m1), tug = arc(x, K1.hops), d = K1.pull + (K1.half - K1.pull) * sm(x, ...K1.slip) - .022 * tug * (x < K1.stuck ? 1 : 0) - K1.half * sm(x, K1.stuck, K1.on); m1.decompose(a, q, c); m1.setPosition(a.addScaledVector(shaft, d));
    /* a sock with a fat foot in it does not go into any shaft: inside it is thinner */ thin(1 - (1 - K1.thin) * sm(x, K1.slip[0] - .14, K1.slip[0] + .06)); mix(o, m1, sm(x, 0, K1.slip[0])); /* it is on: his foot stamps down with it, he comes up, his hands stay before his belly */ if (rise > 0) mix(o, m.compose(V(P.pos.x, P.y + .36, P.pos.z).addScaledVector(f, .42), yaw(), one), rise); once(j, 'in', x, K1.slip[0], () => K.say('ga_cloth', .7, 1.2)); once(j, 'tug', x, K1.hops[0][0], () => { K.say('ga_stretch', .5, 1.3); G.grunt(.6); }); once(j, 'tug2', x, K1.hops[1][0], () => K.say('ga_stretch', .5, 1.5));
    s.eye = V().setFromMatrixPosition(an); s.look = 1; if (x < K1.on) return 0; thin(1); if (!wears.boot) { p.boot.visible = false; UN?.boot(true); wears.boot = true; K.say('ga_pop', .8, .8); } once(j, 'stamp', x, K1.on + .03 + K1.stamp, () => K.say('ga_thud', .9, 1.1)); s.look = 1 - rise; if (x < K1.end) return 0; finish(); return false; };
  const MAKE = { pants: { g: p.pants, T: PANTS, near: .74, say: i => { if (!i) K.say('ga_cloth', 1); }, pose: pull }, boot: { g: p.boot, T: BOOT, near: .80, say: i => { if (!i) { K.say('ga_creak', .5, 1.4); K.say('ga_crack', .35, 1.5); } }, pose: haul } };
  function finish() { TH.letgo(); job = null; }
  function start(n) { const D = MAKE[n], g = D.g; g.updateWorldMatrix(true, false); const home = g.matrixWorld.clone(), face = n === 'pants' ? V(0, 0, 1) : V(0, 0, -1); face.transformDirection(home).setY(0).normalize();
    const t = { ...D, home, face, depth: 0, pace: 1.25, quick: true, see: .07, gone: () => {}, pose: null, then: () => { if (!job || TH.held !== t) return; t.pose = D.pose; t.then = null; TH.pose(t); } }; const old = [g.position.clone(), g.quaternion.clone()]; if (!TH.take(t)) return false; job = { n, t, g, old, did: new Set() }; return true; }
  return { pants: () => start('pants'), boot: () => start('boot'), get busy() { return !!job; }, ON, step(dt) {
    // he has run off with it in his hands: it goes back to where it hung
    if (job && !TH.busy) { thin(1); const t = job.t, g = job.g; if (TH.held === t) TH.letgo(); g.updateWorldMatrix(true, false); if (g.visible) drop = { g, t: 0, p: g.position.clone(), q: g.quaternion.clone(), old: job.old }; job = null; }
    if (drop) { drop.t += dt; const k = Math.min(1, drop.t / .28); drop.g.position.lerpVectors(drop.p, drop.old[0], k * k); drop.g.quaternion.copy(drop.q).slerp(drop.old[1], k); if (k === 1) { K.say('ga_thud', .5, 1.3); drop = null; } }
    // the legs of the trousers fold up on the floor, they do not go through it
    { const g = p.pants; if (g.visible) { g.updateWorldMatrix(true, false); const lo = g.matrixWorld.elements[13] - P.y; squash = job?.n === 'pants' && TH.held ? Math.max(.10, Math.min(1, (lo + .02) / 1.06)) : 1; if (Math.abs(g.scale.y - squash) > 1e-4) { g.scale.set(1 + .18 * (1 - squash), squash, 1 + .5 * (1 - squash)); if (squash < 1) g.position.y -= .085 * (1 - squash); g.updateMatrixWorld(true); } } } } };
}
