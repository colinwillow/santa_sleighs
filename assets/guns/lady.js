// THE LADY OF THE SHOP. She sits on her stool behind the counter and knits, and she does not get up for you.
//   he comes in: her head goes up, the needles go on.   he touches something: needles stop, she looks, they go on.   the bell, with her right there: a long look.
//   he takes a gun off the board: she points a needle at the back door and looks at her knitting.   all the gnomes hit: one nod, when he is back.   he swings at her: she ducks without dropping a stitch, the blow meets the little rack beside her; she looks at the rack, then at him.
// No clips: hips, back, head, two short arms and ten fingers are set here, every frame (her body: pieces/corner/people/gunlady.py). No voice yet.
import * as T from 'three';
import { body } from '../../pieces/corner/santa/body.js';
import { SCARF } from './things.js';
import { FY, HZ, BAR, LADY, BACK } from './plan.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), c01 = x => Math.min(1, Math.max(0, x)), sm = (x, a = 0, b = 1) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); }, N = 'mixamorig_', PI = Math.PI;
// metres from the floor of the shop, seconds, radians. hands: where her left wrist is, seen from the middle of her hips; pace: stitches a second; grow: how much longer the scarf hangs, and in how many seconds
export const KNIT = { hips: .885, lean: .10, hands: [.140, .395, .315], pace: 1.9, way: .013, down: .40, up: .02, turn: 1.15, first: 1.9, touch: 1.5, bell: 3.6, point: [.35, 1.9, .5], duck: [.10, .75, .45], grow: [.62, 240],
  // she is never still. row: seconds she knits, then one of the three: drum = her fingers on the counter, one after another; held = the piece up to her nose; pull = more wool. sway: how far she shifts on the stool (metres, radians, how often a second)
  row: [7, 11], drum: 2.9, held: 2.4, pull: 1.5, sway: [.022, .045, .13], beat: .115 };
// how far each joint of a finger is bent, first to last: knitting, flat on the counter, a fist, pointing. Thumb: turned in, bent
const CURL = { knit: { Index: [.62, .95, .45], Middle: [1.05, 1.30, .75], Ring: [1.20, 1.38, .80], Pinky: [1.18, 1.38, .80] }, flat: { Index: [.42, .42, .25], Middle: [.45, .48, .28], Ring: [.45, .46, .28], Pinky: [.42, .40, .25] }, point: { Index: [.02, .06, .04], Middle: [1.45, 1.55, 1.0], Ring: [1.50, 1.60, 1.0], Pinky: [1.50, 1.55, 1.0] } }, THUMB = { knit: [[.35, .5], [.1, .55], [0, .5]], flat: [[.15, .1], [0, .15], [0, .1]], point: [[.55, .7], [.2, .75], [0, .8]] }, FING = ['Index', 'Middle', 'Ring', 'Pinky'];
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
  // the fingers, each on its own: axes once, bends every frame
  const FA = []; for (const s of ['Left', 'Right']) { const k = s === 'Left' ? -1 : 1; for (const [fi, f] of FING.entries()) for (let i = 0; i < 3; i++) { const n = N + s + 'Hand' + f + (i + 1), o = B.bones[n]; if (o) FA.push({ s, f, fi, i, o, rest: o.userData.rest.clone(), a: V(0, 0, k).applyQuaternion(RW[n].clone().invert()), v: null }); } for (let i = 0; i < 3; i++) { const n = N + s + 'HandThumb' + (i + 1), o = B.bones[n], inv5 = RW[n].clone().invert(); if (o) FA.push({ s, th: 1, i, o, rest: o.userData.rest.clone(), a: V(1, 0, 0).applyQuaternion(inv5), b: V(0, k * .9, k * .4).normalize().applyQuaternion(inv5) }); } }
  // w = { knit, flat, point } for this hand, together 1; live = small own movement of a finger and joint, radians
  const fingers = (s, w, live) => { for (const x of FA) { if (x.s !== s) continue; const L5 = x.th ? THUMB : CURL; if (x.th) { let u = 0, v = 0; for (const k in w) { u += L5[k][x.i][0] * w[k]; v += L5[k][x.i][1] * w[k]; } v += live(4, x.i); x.o.quaternion.copy(x.rest).multiply(q1.setFromAxisAngle(x.a, u)).multiply(q2.setFromAxisAngle(x.b, v)); } else { let u = 0; for (const k in w) u += L5[k][x.f][x.i] * w[k]; x.o.quaternion.copy(x.rest).multiply(q1.setFromAxisAngle(x.a, Math.max(-.35, u + live(x.fi, x.i)))); } } };
  // legs: she sits. That never changes either
  const hips = b('Hips'), hp0 = hips.position.clone(), drop = V(); const sit = () => { for (const [s, k] of [['Left', 1], ['Right', -1]]) { aim(s + 'UpLeg', s + 'Leg', V(k * .28, -.16, .95)); aim(s + 'Leg', s + 'Foot', V(k * .04, -1, .06)); wq(s + 'Foot', RW[N + s + 'Foot']); } };
  const say = (k, v = 1, r = 1) => A.say(k, v, r), H = () => globalThis.CORNER?.H, X = { stop: 0, duck: 9, point: 9, nod: 9, look: 0, act: 1, ph: 0, y: 0, x: KNIT.down, vy: 0, vx: 0, grow: 0, met: 0, rack: 9, z: 0, vz: 0, mode: 'knit', mt: 0, next: 5, n: 0, side5: 1, d: 0, h: 0, q: 0, tap: -1 }, who = V(), eye = V(), aimAt = V(), tmp = V(), end = { rung: 0, taken: 0, inside: false, t: 0, ph: null, all: false, owed: false };
  let list = []; const look = (s, f, quietly) => { list = [[s, f]]; if (!quietly) X.stop = Math.max(X.stop, s - .25); }, himAt = v => { const h = H(); if (!h) return false; v.copy(h.P.pos); v.y += 1.5; A.root.worldToLocal(v); return true; }, rackAt = v => { v.copy(p.rack7.position); v.y += .1; return true; };
  // ---- a blow, a ball, whatever flies: she is not there. true would mean it met her
  const foe = { S, pos: V(), r: .62, h: 1.5, y0: 0, alive: true, folk: true, hit(power = 1, at5, d) { if (X.duck < .5 || !A.inside) return false; X.duck = 0; X.met = 1; X.side = d ? Math.sign(d.x || 1) : 1; list = [[.55, null], [1.0, rackAt], [2.4, himAt]]; return false; } }, M = { who: 'gunlady', B, foe, dodge: true, pos: foe.pos, deaf: () => false }; (globalThis.FOLK ||= []).push(M);
  const wrists = { Left: V(), Right: V() }, tip = V(), dir = V(), qn = Q(), up = V(0, 1, 0), v5 = V(), top5 = V(), low5 = V(), mid5 = V(), q5 = Q(), r0 = p.rack7.position.clone(), nl = p.needleL, nr = p.needleR;
  // a needle lies in the fist, through the middle of the closed fingers; `d` = where its point goes, model axes
  const needle = (o, s, d, back) => { b(s + 'HandMiddle1').getWorldPosition(tip); tip.add(b(s + 'HandThumb3').getWorldPosition(tmp)).multiplyScalar(.5); A.root.worldToLocal(tip); dir.copy(d).applyQuaternion(B.root.quaternion).normalize(); o.position.copy(tip).addScaledVector(dir, -back); o.quaternion.setFromUnitVectors(up, dir); };
  const step = (dt, t) => { dt = Math.min(dt, .05); const an = A.answers || {}, TH = A.hands5;
    // ---- what he does
    const gn = A.yard?.range?.L.filter(s => s.k === 'gnome'), all = !!gn?.length && gn.every(s => !s.up); if (all && !end.all) end.owed = true; end.all = all;
    /* nobody sees her while he is out there, so she is not moved either */ if (t - end.t > .5) end.inside = false; end.t = t; if (A.inside && !end.inside) { if (end.owed) { end.owed = false; X.nod = -.7; look(2.6, himAt, true); } else look(KNIT.first, himAt, true); } end.inside = !!A.inside;
    const ph = TH?.now?.ph || null; if (ph === 'work' && end.ph !== 'work' && A.inside) look(KNIT.touch, himAt); end.ph = ph;
    if ((an.rung || 0) > end.rung) { end.rung = an.rung; look(KNIT.bell, himAt); }
    if ((A.taken?.size || 0) > end.taken) { end.taken = A.taken.size; X.point = 0; list = []; X.stop = KNIT.point[0] + KNIT.point[1] + .2; }
    // ---- what she does by herself: rows, and between them her fingers on the counter, a look at the piece, more wool. Whatever he does comes first
    X.mt += dt; if (X.mode === 'knit') { if (X.mt > X.next && X.stop <= 0 && X.point > 3 && X.duck > 2) { X.mode = ['drum', 'held', 'drum', 'pull'][X.n++ % 4]; X.mt = 0; } } else if (X.mt > KNIT[X.mode] || X.point < .1 || X.duck < .1) { X.mode = 'knit'; X.mt = 0; X.next = KNIT.row[0] + Math.random() * (KNIT.row[1] - KNIT.row[0]); }
    const ease = (k, on, w = 7) => { X[k] += ((on ? 1 : 0) - X[k]) * (1 - Math.exp(-w * dt)); return X[k]; }, dr = ease('d', X.mode === 'drum'), hu = ease('h', X.mode === 'held', 5), pu = ease('q', X.mode === 'pull', 6), work = X.act * (1 - dr) * (1 - hu * .9) * (1 - pu * .8);
    // ---- the head: at her knitting, or at whatever there is to look at
    X.stop = Math.max(0, X.stop - dt); X.act += ((X.stop > 0 ? 0 : 1) - X.act) * (1 - Math.exp(-14 * dt)); if (list.length && (list[0][0] -= dt) <= 0) list.shift(); const f = list[0]?.[1]; let wy = Math.sin(t * .31) * .05, wx = KNIT.down + Math.sin(t * .53) * .02;
    if (f && f(aimAt)) { eye.set(LADY[0], FY + KNIT.hips + .70, LADY[1]); aimAt.sub(eye); wy = Math.max(-KNIT.turn, Math.min(KNIT.turn, Math.atan2(aimAt.x, aimAt.z))); wx = Math.max(-.25, Math.min(.5, Math.atan2(-aimAt.y, Math.hypot(aimAt.x, aimAt.z)))) + .10; }
    // on the stool from one side to the other, a little longer on each; back, then head and hair come after it
    const swy = Math.sin(t * PI * 2 * KNIT.sway[2] + .8 * Math.sin(t * .37)), lean5 = Math.tanh(swy * 1.7); if (!f) { wx += Math.sin(X.ph * .5) * .012 * work - .30 * hu + .02 * dr; wy += dr * (.22 + .1 * Math.sin(t * .9)) - pu * .35; }
    for (const [k, v, to, w, z] of [['y', 'vy', wy, 9, .8], ['x', 'vx', wx, 10, .75], ['z', 'vz', -lean5 * .05 + hu * .09 - dr * .05 + (X.vy || 0) * .035, 6.5, .42]]) { X[v] += (w * w * (to - X[k]) - 2 * z * w * X[v]) * dt; X[k] += X[v] * dt; }
    X.nod += dt; const nod = X.nod > 0 && X.nod < .75 ? Math.sin(X.nod / .75 * PI) ** 2 * .30 : 0; X.duck += dt; const [d0, d1, d2] = KNIT.duck, dk = X.duck < d1 + d2 ? sm(X.duck, 0, d0) * (1 - sm(X.duck, d1, d1 + d2)) : 0; X.point += dt; const [e0, e1, e2] = KNIT.point, pt = X.point < e0 + e1 + e2 ? sm(X.point, 0, e0) * (1 - sm(X.point, e0 + e1, e0 + e1 + e2)) : 0;
    // ---- the body
    const br = Math.sin(t * 1.7) * .8 + Math.sin(t * 3.4 - .6) * .2; hips.position.copy(hp0); drop.set(lean5 * KNIT.sway[0], -.13 * dk - .004 * Math.abs(lean5), -.02 * dk); hips.position.add(drop); B.root.updateMatrixWorld(true); if (!X.sat) { X.sat = 1; sit(); }
    const back = KNIT.lean + .50 * dk + br * .018 + .17 * dr - .05 * hu; for (const [n, k, y5] of [['Spine', .3, .10], ['Spine1', .35, .15], ['Spine2', .35, .12]]) { const o = b(n); o.quaternion.copy(o.userData.rest).premultiply(qn.setFromEuler(new T.Euler(back * k, X.y * y5 + (n === 'Spine2' ? .02 * Math.sin(X.ph) * work : 0), -lean5 * KNIT.sway[1] * k * 1.6 - .05 * dr * k, 'YXZ'))); } hips.updateWorldMatrix(false, true);
    const hx = X.x + nod - back * .6 + dk * .25; now('Neck', q1); wq('Neck', Q().setFromEuler(new T.Euler(hx * .35 + back * .3, X.y * .45, X.z * .5, 'YXZ')).multiply(RW[N + 'Neck'])); wq('Head', Q().setFromEuler(new T.Euler(hx, X.y, X.z, 'YXZ')).multiply(RW[N + 'Head']));
    // ---- the hands: small quick movements, the right one goes round the left one's point
    // each stitch a little different: quick, slower, a tug
    const beat = 1 + .22 * Math.sin(t * .83) + .15 * Math.sin(t * 2.1); X.ph += dt * KNIT.pace * beat * PI * 2 * work; if (Math.floor(X.ph / (PI * 4)) !== X.beat) { X.beat = Math.floor(X.ph / (PI * 4)); if (A.inside && work > .5) say('gu_click', .045, 1.9 + Math.random() * .3); }
    const [w0, w1, w2] = KNIT.hands, h0 = P0[N + 'Hips'], c = Math.cos(X.ph), s = Math.sin(X.ph), W = KNIT.way * (.15 + .85 * work), hy = h0.y + w1 + br * .004 - .02 * dk + .085 * hu + Math.sin(t * 2.3) * .002, hz = h0.z + w2 - .03 * hu;
    wrists.Left.set(w0 + W * .3 * s, hy + W * .45 * c, hz - W * .25 * s); wrists.Right.set(-w0 + W * .8 * c - .05 * dr, hy + W * .9 * s - .045 * dr, hz + W * .7 * c);
    // more wool: the right hand goes off to the balls and tugs
    if (pu > .001) wrists.Right.add(tmp.set(-.12, -.05, .05).multiplyScalar(pu * (.75 + .25 * Math.sin(X.mt * 9))));
    // the left hand on the counter
    if (dr > .001) wrists.Left.lerp(tmp.set(.30 + lean5 * .01, FY + BAR.h + .068 - B.root.position.y, .285), dr);
    if (pt > 0) { at('LeftArm', tmp); wrists.Left.lerp(tmp.add(V(.31, .15, -.13)), pt); }
    const lo = Math.sin(dr * PI) * .05; wrists.Left.y += lo;
    limb('LeftArm', 'LeftForeArm', 'LeftHand', L.arm, L.fore, wrists.Left, V(1, -.8, -.5)); limb('RightArm', 'RightForeArm', 'RightHand', L.arm, L.fore, wrists.Right, V(-1, -.8, -.5));
    const jab = pt * .10 * Math.sin(Math.min(1, Math.max(0, (X.point - .45) / .5)) * PI * 2), od = V(BACK.x - LADY[0], .15, -HZ - LADY[1]).normalize(), fl = V(-.66 + .06 * s * work, .34, .55).normalize().lerp(V(-.12, -.10, 1), dr).lerp(V(od.x, .12 + jab, od.z), pt).normalize(), pl = V(-.42, -.40 + .08 * c * work, -.80).normalize().lerp(V(0, -1, -.1), dr).lerp(V(0, -1, 0), pt).normalize();
    wq('LeftHand', basis(fl, pl).multiply(hand0.Left)); wq('RightHand', basis(V(.66 - .07 * c * work, .34 + .12 * s * work + .08 * hu, .55).normalize(), V(.42, -.40 + .12 * s * work, -.80).normalize()).multiply(hand0.Right));
    // the fingers: the right first finger throws the wool round, the others feed it on, one after the other. Drumming: little finger first, four beats, a rest
    const fr = X.mt - .45, per = KNIT.beat * 4 + .16, u5 = fr > 0 && X.mode === 'drum' ? fr % per : 9, hit = i => { const q = (u5 - (3 - i) * KNIT.beat) / (KNIT.beat * 1.5); return q > 0 && q < 1 ? Math.sin(q * PI) : 0; };
    fingers('Left', { knit: (1 - dr) * (1 - pt), flat: dr * (1 - pt), point: pt }, (f, i) => (f === 4 ? .10 * Math.sin(X.ph + 1) * work : (.13 + .05 * (i === 1)) * Math.sin(X.ph - f * .9) * work * (i < 2 ? 1 : .5) - (i ? 0 : .52 * hit(f) * dr)) + .025 * Math.sin(t * 1.3 + f * 1.7 + i) * (1 - work));
    fingers('Right', { knit: 1, flat: 0, point: 0 }, (f, i) => (f === 0 ? (i ? .24 : .34) * Math.sin(X.ph * 1 + .4) - .12 : f === 4 ? .16 * Math.sin(X.ph - .5) : (.17 - f * .03) * Math.sin(X.ph - 1 - f * .8)) * work + .025 * Math.sin(t * 1.1 + f * 2.1 + i) * (1 - work));
    if (X.mode === 'drum' && dr > .8 && u5 < 1) { const n5 = Math.floor((u5 - KNIT.beat * .9) / KNIT.beat); if (n5 !== X.tap) { X.tap = n5; if (n5 >= 0 && n5 < 4 && A.inside) say('gu_wood', .05 + (n5 === 3 ? .03 : 0), 2.3 - n5 * .1); } }
    b('LeftHand').updateWorldMatrix(false, true); b('RightHand').updateWorldMatrix(false, true);
    // while her left hand is busy elsewhere the right one holds both needles, side by side
    const both = Math.max(sm(dr, .05, .55), sm(pt, .0, .35)), dR = V(.62, .50 + .10 * c * work, .60 + .10 * s * work); needle(nl, 'Left', V(-.62 + .07 * s * work, .50 + .05 * c * work, .60), .15); if (both > 0) { v5.copy(nl.position); q5.copy(nl.quaternion); needle(nl, 'Right', V(.40, .62, .66), .13); nl.position.lerpVectors(v5, nl.position, both); nl.quaternion.slerpQuaternions(q5, nl.quaternion.clone(), both); } needle(nr, 'Right', dR, .15);
    // ---- the scarf hangs from the needles, and grows
    if (A.inside) X.grow = Math.min(1, X.grow + dt / KNIT.grow[1]); p.scarf.scale.y = 1 + KNIT.grow[0] * X.grow; { // its upper end lies where the needles cross; held up close it comes along, with one hand it hangs from that one
      const e = Math.max(both, 0); tip.set(LADY[0] + W * .3 * s - .10 * e, B.root.position.y + hy + .015, LADY[1] + hz + .135); top5.copy(tip); low5.set(LADY[0], FY + BAR.h - .055, BAR.z0 - .044); mid5.set(top5.x * .5 + low5.x * .5 + .014 * Math.sin(t * 1.9 + X.ph * .5), FY + BAR.h - .36, top5.z * .35 + low5.z * .65 - .05 + .012 * Math.sin(X.ph + .7) * work);
      const q = (u, o) => o.set(0, 0, 0).addScaledVector(top5, (1 - u) ** 2).addScaledVector(mid5, 2 * u * (1 - u)).addScaledVector(low5, u * u); q(0, a1); for (let i = 0; i < SCARF; i++) { const g = p['scarf' + i]; q((i + 1) / SCARF, a2); a3.copy(a1).sub(a2); const l = a3.length(); a3.divideScalar(l || 1); g.position.copy(a1); tmp.set(1, 0, 0).addScaledVector(a3, -a3.x).normalize(); v5.crossVectors(tmp, a3); g.quaternion.setFromRotationMatrix(M4.makeBasis(tmp, a3, v5)); g.scale.y = l * 1.12; a1.copy(a2); } }
    // ---- his blow meets the rack
    if (X.met && X.duck > .06) { X.met = 0; X.rack = 0; say('gu_can', .8, .9); say('gu_float', .6, 1); } X.rack += dt; { const k = Math.exp(-3.2 * X.rack) * (X.rack < 2 ? 1 : 0); p.rack7.rotation.z = -(X.side || 1) * Math.sin(X.rack * 17) * .30 * k; p.rack7.rotation.y = .1 + Math.sin(X.rack * 9) * .25 * k; p.rack7.position.y = r0.y + Math.abs(Math.sin(X.rack * 17)) * .05 * k; } };
  const away = A.come('lady', B.root, { step }); B.root.position.set(LADY[0], FY + KNIT.hips - P0[N + 'Hips'].y, LADY[1]); B.root.rotation.set(0, LADY[2], 0); B.key.set(.35, .75, .55, 0).normalize(); step(.016, 0); A.lady = { B, X, M, foe };
  return () => { away(); const i = globalThis.FOLK.indexOf(M); if (i >= 0) globalThis.FOLK.splice(i, 1); };
}
