// THE LADY OF THE SHOP. She sits on her stool behind the counter and knits, and she does not get up for you.
//   he comes in: her head goes up, the needles go on.   he touches something: needles stop, she looks, they go on.   the bell, with her right there: a long look.
//   he takes a gun off the board: she points a needle at the back door and looks at her knitting.   all the gnomes hit: one nod, when he is back.   he swings at her: she ducks without dropping a stitch, the blow meets the little rack beside her; she looks at the rack, then at him.
// No clips: hips, back, head, two short arms and ten fingers are set here, every frame (her body: pieces/corner/people/gunlady.py). No voice yet.
import * as T from 'three';
import { body } from '../../pieces/corner/santa/body.js';
import { FY, HZ, BAR, LADY, BACK } from './plan.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), c01 = x => Math.min(1, Math.max(0, x)), sm = (x, a = 0, b = 1) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); }, N = 'mixamorig_', PI = Math.PI;
// metres from the floor of the shop, seconds, radians. hands: where her left wrist is, seen from the middle of her hips; pace: stitches a second; grow: how much longer the scarf hangs, and in how many seconds
export const KNIT = { hips: .885, lean: .10, hands: [.128, .335, .335], pace: 1.9, way: .013, down: .40, up: .02, turn: 1.15, first: 1.9, touch: 1.5, bell: 3.6, point: [.35, 1.9, .5], duck: [.10, .75, .45], grow: [.62, 240] };
export async function lady(S, A) {
  const B = await body(S.scene, 'gunlady'), b = n => B.bones[N + n], p = A.parts; if (B.flat) B.flat.on = () => false;
  // everything as it is in her bind pose, in the axes of the model
  B.root.updateMatrixWorld(true); const inv = Q().copy(B.model.getWorldQuaternion(Q())).invert(), RW = {}, P0 = {}; for (const k in B.bones) { RW[k] = inv.clone().multiply(B.bones[k].getWorldQuaternion(Q())); P0[k] = B.model.worldToLocal(B.bones[k].getWorldPosition(V())); }
  const len = (a, c) => P0[N + a].distanceTo(P0[N + c]), L = { arm: len('LeftArm', 'LeftForeArm'), fore: len('LeftForeArm', 'LeftHand'), leg: len('LeftUpLeg', 'LeftLeg'), shin: len('LeftLeg', 'LeftFoot') };
  const m0 = Q(), q1 = Q(), q2 = Q(), a1 = V(), a2 = V(), a3 = V(), M4 = new T.Matrix4();
  // a bone turned so that it is `q` in the axes of the model
  const wq = (n, q) => { const o = b(n); o.parent.getWorldQuaternion(q2); o.quaternion.copy(q2.invert().multiply(B.model.getWorldQuaternion(m0)).multiply(q)); o.updateWorldMatrix(false, false); }, now = (n, q) => q.copy(B.model.getWorldQuaternion(m0)).invert().multiply(b(n).getWorldQuaternion(q2));
  const at = (n, v) => B.model.worldToLocal(b(n).getWorldPosition(v));
  // a bone pointed along d (model axes): the smallest turn away from how it is carried
  const aim = (n, child, d) => { const o = b(n); o.quaternion.copy(o.userData.rest); o.updateWorldMatrix(false, false); now(n, q1); a1.copy(P0[N + child]).sub(P0[N + n]).normalize().applyQuaternion(Q().copy(RW[N + n]).invert()).applyQuaternion(q1); wq(n, Q().setFromUnitVectors(a1, a2.copy(d).normalize()).multiply(q1)); };
  // two bones to a point, the elbow towards `pole`
  const limb = (u, l, h, l1, l2, to, pole) => { at(u, a3); const s = a3.clone(), d = to.clone().sub(s), D = Math.min(d.length(), (l1 + l2) * .995); d.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), o = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), e = s.clone().addScaledVector(d, x).addScaledVector(o, y); aim(u, l, e.clone().sub(s)); aim(l, h, s.clone().addScaledVector(d, D).sub(at(l, a3))); };
  const basis = (f, n) => { const z = n.clone().addScaledVector(f, -n.dot(f)).normalize(), x = V().crossVectors(f, z); return Q().setFromRotationMatrix(M4.makeBasis(x, f, z)); };
  const hand0 = Object.fromEntries(['Left', 'Right'].map(s => [s, basis(V(s === 'Left' ? 1 : -1, 0, 0), V(0, -1, 0)).invert().multiply(RW[N + s + 'Hand'])]));
  // fingers closed round a needle, once: nothing opens them again
  for (const s of ['Left', 'Right']) { const k = s === 'Left' ? -1 : 1; for (const [f, L3] of [['Index', [.75, 1.0, .5]], ['Middle', [1.15, 1.35, .8]], ['Ring', [1.25, 1.4, .8]], ['Pinky', [1.25, 1.4, .8]]]) L3.forEach((r, i) => { const n = N + s + 'Hand' + f + (i + 1), o = B.bones[n]; if (o) o.quaternion.copy(o.userData.rest).multiply(Q().setFromAxisAngle(V(0, 0, k).applyQuaternion(RW[n].clone().invert()), r)); });
    [[.35, .5], [.1, .55], [0, .5]].forEach(([r, u], i) => { const n = N + s + 'HandThumb' + (i + 1), o = B.bones[n]; if (o) o.quaternion.copy(o.userData.rest).multiply(Q().setFromAxisAngle(V(1, 0, 0).applyQuaternion(RW[n].clone().invert()), r)).multiply(Q().setFromAxisAngle(V(0, k * .9, k * .4).normalize().applyQuaternion(RW[n].clone().invert()), u)); }); }
  // legs: she sits. That never changes either
  const hips = b('Hips'), hp0 = hips.position.clone(), drop = V(); const sit = () => { for (const [s, k] of [['Left', 1], ['Right', -1]]) { aim(s + 'UpLeg', s + 'Leg', V(k * .28, -.16, .95)); aim(s + 'Leg', s + 'Foot', V(k * .04, -1, .06)); wq(s + 'Foot', RW[N + s + 'Foot']); } };
  const say = (k, v = 1, r = 1) => A.say(k, v, r), H = () => globalThis.CORNER?.H, X = { stop: 0, duck: 9, point: 9, nod: 9, look: 0, act: 1, ph: 0, y: 0, x: KNIT.down, vy: 0, vx: 0, grow: 0, met: 0, rack: 9 }, who = V(), eye = V(), aimAt = V(), tmp = V(), end = { rung: 0, taken: 0, inside: false, t: 0, ph: null, all: false, owed: false };
  let list = []; const look = (s, f, quietly) => { list = [[s, f]]; if (!quietly) X.stop = Math.max(X.stop, s - .25); }, himAt = v => { const h = H(); if (!h) return false; v.copy(h.P.pos); v.y += 1.5; A.root.worldToLocal(v); return true; }, rackAt = v => { v.copy(p.rack7.position); v.y += .1; return true; };
  // ---- a blow, a ball, whatever flies: she is not there. true would mean it met her
  const foe = { S, pos: V(), r: .62, h: 1.5, y0: 0, alive: true, folk: true, hit(power = 1, at5, d) { if (X.duck < .5 || !A.inside) return false; X.duck = 0; X.met = 1; X.side = d ? Math.sign(d.x || 1) : 1; list = [[.55, null], [1.0, rackAt], [2.4, himAt]]; return false; } }, M = { who: 'gunlady', B, foe, dodge: true, pos: foe.pos, deaf: () => false }; (globalThis.FOLK ||= []).push(M);
  const wrists = { Left: V(), Right: V() }, tip = V(), dir = V(), qn = Q(), up = V(0, 1, 0), r0 = p.rack7.position.clone(), nl = p.needleL, nr = p.needleR;
  // a needle lies in the fist, through the middle of the closed fingers; `d` = where its point goes, model axes
  const needle = (o, s, d, back) => { b(s + 'HandMiddle1').getWorldPosition(tip); tip.add(b(s + 'HandThumb3').getWorldPosition(tmp)).multiplyScalar(.5); A.root.worldToLocal(tip); dir.copy(d).applyQuaternion(B.root.quaternion).normalize(); o.position.copy(tip).addScaledVector(dir, -back); o.quaternion.setFromUnitVectors(up, dir); };
  const step = (dt, t) => { dt = Math.min(dt, .05); const an = A.answers || {}, TH = A.hands5;
    // ---- what he does
    const gn = A.yard?.range?.L.filter(s => s.k === 'gnome'), all = !!gn?.length && gn.every(s => !s.up); if (all && !end.all) end.owed = true; end.all = all;
    /* nobody sees her while he is out there, so she is not moved either */ if (t - end.t > .5) end.inside = false; end.t = t; if (A.inside && !end.inside) { if (end.owed) { end.owed = false; X.nod = -.7; look(2.6, himAt, true); } else look(KNIT.first, himAt, true); } end.inside = !!A.inside;
    const ph = TH?.now?.ph || null; if (ph === 'work' && end.ph !== 'work' && A.inside) look(KNIT.touch, himAt); end.ph = ph;
    if ((an.rung || 0) > end.rung) { end.rung = an.rung; look(KNIT.bell, himAt); }
    if ((A.taken?.size || 0) > end.taken) { end.taken = A.taken.size; X.point = 0; list = []; X.stop = KNIT.point[0] + KNIT.point[1] + .2; }
    // ---- the head: at her knitting, or at whatever there is to look at
    X.stop = Math.max(0, X.stop - dt); X.act += ((X.stop > 0 ? 0 : 1) - X.act) * (1 - Math.exp(-14 * dt)); if (list.length && (list[0][0] -= dt) <= 0) list.shift(); const f = list[0]?.[1]; let wy = Math.sin(t * .31) * .05, wx = KNIT.down + Math.sin(t * .53) * .02;
    if (f && f(aimAt)) { eye.set(LADY[0], FY + KNIT.hips + .70, LADY[1]); aimAt.sub(eye); wy = Math.max(-KNIT.turn, Math.min(KNIT.turn, Math.atan2(aimAt.x, aimAt.z))); wx = Math.max(-.25, Math.min(.5, Math.atan2(-aimAt.y, Math.hypot(aimAt.x, aimAt.z)))) + .10; }
    for (const [k, v, to, w] of [['y', 'vy', wy, 9], ['x', 'vx', wx, 10]]) { X[v] += (w * w * (to - X[k]) - 2 * w * X[v]) * dt; X[k] += X[v] * dt; }
    X.nod += dt; const nod = X.nod > 0 && X.nod < .75 ? Math.sin(X.nod / .75 * PI) ** 2 * .30 : 0; X.duck += dt; const [d0, d1, d2] = KNIT.duck, dk = X.duck < d1 + d2 ? sm(X.duck, 0, d0) * (1 - sm(X.duck, d1, d1 + d2)) : 0; X.point += dt; const [e0, e1, e2] = KNIT.point, pt = X.point < e0 + e1 + e2 ? sm(X.point, 0, e0) * (1 - sm(X.point, e0 + e1, e0 + e1 + e2)) : 0;
    // ---- the body
    const br = Math.sin(t * 1.5); hips.position.copy(hp0); drop.set(0, -.13 * dk, -.02 * dk); hips.position.add(drop); B.root.updateMatrixWorld(true); if (!X.sat) { X.sat = 1; sit(); }
    const back = KNIT.lean + .50 * dk + br * .008; for (const [n, k, y5] of [['Spine', .3, .10], ['Spine1', .35, .15], ['Spine2', .35, .12]]) { const o = b(n); o.quaternion.copy(o.userData.rest).premultiply(qn.setFromEuler(new T.Euler(back * k, X.y * y5, 0, 'YXZ'))); } hips.updateWorldMatrix(false, true);
    const hx = X.x + nod - back * .6 + dk * .25; now('Neck', q1); wq('Neck', Q().setFromEuler(new T.Euler(hx * .35 + back * .3, X.y * .45, 0, 'YXZ')).multiply(RW[N + 'Neck'])); wq('Head', Q().setFromEuler(new T.Euler(hx, X.y, Math.sin(t * .4) * .015, 'YXZ')).multiply(RW[N + 'Head']));
    // ---- the hands: small quick movements, the right one goes round the left one's point
    X.ph += dt * KNIT.pace * PI * 2 * X.act; if (Math.floor(X.ph / (PI * 4)) !== X.beat) { X.beat = Math.floor(X.ph / (PI * 4)); if (A.inside && X.act > .5) say('gu_click', .045, 1.9 + Math.random() * .3); }
    const [w0, w1, w2] = KNIT.hands, h0 = P0[N + 'Hips'], c = Math.cos(X.ph), s = Math.sin(X.ph), W = KNIT.way * (.25 + .75 * X.act);
    wrists.Left.set(w0 + W * .25 * s, h0.y + w1 - .02 * dk + W * .4 * c, h0.z + w2 - W * .2 * s); wrists.Right.set(-w0 + W * .9 * c, h0.y + w1 - .02 * dk + W * 1.0 * s, h0.z + w2 + W * .7 * c);
    if (pt > 0) { at('LeftArm', tmp); wrists.Left.lerp(tmp.add(V(.33, .16, -.12)), pt); }
    limb('LeftArm', 'LeftForeArm', 'LeftHand', L.arm, L.fore, wrists.Left, V(1, -.8, -.5)); limb('RightArm', 'RightForeArm', 'RightHand', L.arm, L.fore, wrists.Right, V(-1, -.8, -.5));
    const fl = V(-.52, .10, .85).normalize(), pl = V(-.62, -.72, -.3).normalize(), od = V(BACK.x - LADY[0], .15, -HZ - LADY[1]).normalize(); wq('LeftHand', basis(fl.lerp(V(od.x, .25, od.z), pt).normalize(), pl.lerp(V(0, -1, 0), pt).normalize()).multiply(hand0.Left)); wq('RightHand', basis(V(.52, .10 + .10 * s * X.act, .85).normalize(), V(.62, -.72, -.3).normalize()).multiply(hand0.Right)); b('LeftHand').updateWorldMatrix(false, true); b('RightHand').updateWorldMatrix(false, true);
    needle(nl, 'Left', V(-.62 + .05 * s * X.act, .50, .60).lerp(V(od.x, .30, od.z), pt), .15 - .10 * pt); needle(nr, 'Right', V(.62, .50 + .10 * c * X.act, .60 + .10 * s * X.act), .15);
    // ---- the scarf hangs from the needles, and grows
    if (A.inside) X.grow = Math.min(1, X.grow + dt / KNIT.grow[1]); p.scarf.scale.y = 1 + KNIT.grow[0] * X.grow; p.scarfup.position.y = FY + BAR.h + .27 + W * .35 * c * X.act; p.scarfup.rotation.x = .02 * s * X.act;
    // ---- his blow meets the rack
    if (X.met && X.duck > .06) { X.met = 0; X.rack = 0; say('gu_can', .8, .9); say('gu_float', .6, 1); } X.rack += dt; { const k = Math.exp(-3.2 * X.rack) * (X.rack < 2 ? 1 : 0); p.rack7.rotation.z = -(X.side || 1) * Math.sin(X.rack * 17) * .30 * k; p.rack7.rotation.y = .1 + Math.sin(X.rack * 9) * .25 * k; p.rack7.position.y = r0.y + Math.abs(Math.sin(X.rack * 17)) * .05 * k; } };
  const away = A.come('lady', B.root, { step }); B.root.position.set(LADY[0], FY + KNIT.hips - P0[N + 'Hips'].y, LADY[1]); B.root.rotation.set(0, LADY[2], 0); B.key.set(.35, .75, .55, 0).normalize(); step(.016, 0); A.lady = { B, X, M, foe };
  return () => { away(); const i = globalThis.FOLK.indexOf(M); if (i >= 0) globalThis.FOLK.splice(i, 1); };
}
