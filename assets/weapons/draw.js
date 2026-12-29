// HE TAKES HIS WEAPONS OUT AND PUTS THEM AWAY (Colin, Dec 27: "there needs to be an animation for him, pulling it off his back or off his hip ... right now it just sort of appears in his hand ... maybe some weapons come from different spots").
// Three beats: his hand goes there, it grips (a jerk of the shoulder, leather, metal), it comes out in an arc into the hold. Away = the same backwards. From the grip on the thing is in his fist. Only arm and shoulder, his legs run on. A shot or a blow cuts it short at once.
// hold.js hangs this over every body of a weapon (drawn(...)), arm.js says when (G.on), what it waits for (G.delay) and whether it may stay to be seen (G.wear).
import * as T from 'three';
import { addSounds, say } from '../sound.js';
// PLACES, metres on Santa standing, his LEFT side is +x, he looks to +z; for his left hand all of it mirrored. at = where the handle is, way = which way the thing runs from there, flat = its side that lies on him looks this way, over = what the hand passes on its way out. time = seconds from the first movement until it is in the hold; twist = how far that shoulder goes back for it
export const PLACES = {
  back: { time: .45, at: [-.30, 1.56, -.44], way: [.52, -.85, 0], flat: [0, 0, -1], over: [-.62, 2.02, .02], twist: .26, say: ['dw_cloth', 'dw_metal'] },
  // out of the bag, or from as deep down behind him: it only comes out of there, it never hangs there
  bag: { time: .45, at: [-.24, 1.60, -.46], way: [.40, -.90, 0], flat: [0, 0, -1], over: [-.66, 2.12, .0], twist: .34, say: ['dw_bag', 'dw_metal'] },
  // the holsters (holster.js), and a loop on the belt for the other hand guns
  hip: { time: .3, at: [-.46, .84, -.12], way: [0, -1, .1], flat: [-1, 0, 0], over: [-.62, 1.10, .02], twist: .10, say: ['dw_cloth', 'dw_gun'] },
  // pulled on: one tug each
  glove: { time: .6, say: ['dw_cloth', 'dw_cloth'] } };
// which weapon comes from where. [place, see, roll, off, down]: roll = turned round its own length (radians), off = so much further from his back, down = so much further along its way. see: put away it may hang there to be seen (long and thin enough to lie on his back)
export const FROM = { shotgun: ['back', 1], rifle: ['back', 1, 0, 0, .15], crossbow: ['back'], hook: ['back', 1, 1.57, -.05], hook_green: ['back', 1, 1.57, -.05], bell: ['back', 1, 0, .06], icicle: ['back', 1], bat: ['back', 1], lumber: ['back', 1, 0, .04], gatling: ['bag'], belt: ['bag'], snowblower: ['bag'], bauble: ['bag'], wreath: ['bag'], toaster: ['bag'], sack: ['bag'], pistol: ['hip', 1], cannon: ['hip'], stitch: ['hip'], tape: ['hip'], grapple: ['hip'], gloves: ['glove'] };
// LONG GUNS OVER THE SHOULDER (Colin, Dec 28: "when his arm goes to put away or take out a weapon it bends crazy"): no solver on the way, it goes from pose to pose joint by joint. The gun = where his hand is on it when he reaches past his ear (at, rot as in hold.js), and exactly so it lies on his back; over = half way: the elbow out at the height of his shoulder, the hand above it, the muzzle up.
// Searched for with numbers: the upper arm no higher than 110 degrees, the elbow before the plane of his back, the wrist under 35, the gun clear of head, back and sleeve
export const REACH = { over: { at: [-.74, 1.78, .18], rot: [-1.35, 0, 0], elbowR: [-.6, -.8, .1] },
  rifle: { at: [-.51, 1.55, -.20], rot: [.78, 2.44, 1.63], elbowR: [-.85, .20, .48] },
  shotgun: { at: [-.51, 1.58, -.22], rot: [.83, 2.33, 1.81], elbowR: [-.60, .10, .79] } };
REACH.belt = REACH.rifle;
// what has a shaft (bat, block, bell, icicle, cane): [on his back, half way]. line = which way its head is, over = which way it faces, as in HOLD
{ const up = { at: [-.75, 1.72, .20], line: [.21, .7, .68], over: [-.35, .71, -.61], elbowR: [.2, -.8, .5] }, back = { at: [-.40, 1.59, -.30], line: [.55, -.64, .53], over: [.35, -.40, -.85], elbowR: [-1.34, -.3, .5] };
  REACH.stick = { lumber: [back, up], bat: [back, up], icicle: [back, up], bell: [{ ...back, at: [-.46, 1.59, -.38] }, up], hook: [{ at: [-.41, 1.59, -.30], line: [.62, -.57, .54], over: [.23, -.53, -.82], elbowR: [-.8, .1, .5] }, { at: [-.72, 1.72, .14], line: [.11, .47, .87], over: [.19, .85, -.49], elbowR: [-.2, -.8, .5] }] }; REACH.stick.hook_green = REACH.stick.hook; }
// grip = share of the time after which he has it; away = putting it away takes this share of taking it out; both = seconds for changing one for the other; cut = a shot: all that is left of it takes this many seconds (a blow does not wait for it at all); back = seconds until an empty hand is his clip's again
export const DRAW = { on: new URLSearchParams(location.search).get('draw') !== '0', grip: .42, away: .75, both: .8, cut: .06, back: .16 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), sm = (x, a = 0, b = 1) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// o: H, id, G, g (its group, a child of the chest), chest, K, A, LH, small, handle (the point in his fist) and axis, face (a stick) or none (a gun runs along z); toChest(p): a point of him standing in the chest's space, turnChest(q) the same for a turn; fist(p, q) = how it lies in that hand's bone; grasp(k); HO = its holster; RI = the rig; twist(x)
export function drawn(o) {
  const { H, id, G, g, chest, K, A, LH, HO, RI } = o, [name, see, roll = 0, off = 0, down = 0] = FROM[id] || ['bag'], W = PLACES[name], x = LH ? 1 : -1, SD = LH ? 'Left' : 'Right', hand = H.B.bones['mixamorig_' + SD + 'Hand'], s = o.small, step0 = G.step, on0 = G.on, open0 = Object.getOwnPropertyDescriptor(G, 'open').get, gone0 = Object.getOwnPropertyDescriptor(G, 'gone').get, hurry0 = G.hurry, adopt0 = G.adopt;
  addSounds('draw', { one: { dw_cloth: ['fi_cloth_1', 'fi_cloth_2'], dw_bag: ['st_bag_1', 'st_bag_2', 'st_bag_3'], dw_metal: 'mk_metal_1.jxa', dw_gun: 'fp_go_1' } });
  const at = a => V(LH ? -a[0] : a[0], a[1], a[2]);
  // where it lies, once for all: in the chest's space
  const lie = { p: V(), q: new T.Quaternion() }, m = new T.Matrix4(), v = V(), v2 = V(), p1 = V(), p2 = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), hp = V(), hq = new T.Quaternion(), hs = V();
  const way = o.way, arm = way && ['Arm', 'ForeArm', 'Hand'].map(n => H.B.bones['mixamorig_' + SD + n]), qa = new T.Quaternion(), qb = new T.Quaternion();
  if (way) { lie.p.copy(way[0].p); lie.q.copy(way[0].r); } else if (W.at) { const D = at(W.way).normalize(), N = at(W.flat); N.addScaledVector(D, -N.dot(D)).normalize(); let X, Y, Z; if (o.axis) { Y = D; Z = N; X = V().crossVectors(Y, Z); } else { Z = D; X = N.clone().multiplyScalar(-x); Y = V().crossVectors(Z, X); }
    q.setFromRotationMatrix(m.makeBasis(X, Y, Z)); if (o.axis) { /* its own handle may run a little askew */ const y = o.axis.clone().normalize(), z = o.face.clone().addScaledVector(y, -o.face.dot(y)).normalize(); q.multiply(q2.setFromRotationMatrix(m.makeBasis(V().crossVectors(y, z), y, z)).invert()); }
    if (roll) q.multiply(q2.setFromAxisAngle((o.axis || v.set(0, 0, 1)).clone().normalize(), roll));
    lie.p.copy(at(W.at)); lie.p.z -= off; lie.p.addScaledVector(D, down); lie.p.multiplyScalar(s).sub(v.copy(o.handle).multiplyScalar(K.s).applyQuaternion(q)); o.toChest(lie.p); lie.q.copy(q); o.turnChest(lie.q); }
  const place = (p, r) => { if (HO) return HO.place(p, r); p.copy(lie.p).applyMatrix4(chest.matrixWorld); r.setFromRotationMatrix(m.extractRotation(chest.matrixWorld)).multiply(lie.q); };
  const local = (p, r) => { chest.worldToLocal(p); r.premultiply(q3.setFromRotationMatrix(m.extractRotation(chest.matrixWorld)).invert()); };
  // mode: null, 'out', 'away'. t runs; T1 = how long; u: 1 = his hand is where it would be anyway, 0 = at the place
  let mode = null, t = 0, T1 = 1, want = true, worn = false, got = true, u = 1, fast = false, jerk = 0, tug = 0; const free = () => DRAW.on && W && G.may?.();
  const settle = () => { if (!mode) return; const m1 = mode; mode = null; fast = false; if (m1 === 'out') { if (!got) { on0(true); got = true; } worn = false; G.fold(0); u = 1; } else { on0(false); G.fold(1); got = false; worn = false; u = 1; } };
  const noise = i => { const n = W.say[i]; if (n) say(H.B.root, n, i ? .5 : .65, i && name === 'glove' ? .85 : 1); };
  G.on = val => { if (val === want) return; want = val; if (name === 'glove' && !val || !free() || (!val && (!g.visible || LH && G.loose > .5 && !HO))) { if (mode) { mode = null; fast = false; u = 1; } if (!val && HO && see && G.wear && (LH && G.loose > .5 || G.tuck > .5)) worn = true; else if (val) worn = false; on0(val); if (val && got === false && DRAW.on === false) G.fold(0); got = val; return; }
    if (val) { if (mode === 'away') { mode = null; return; } mode = 'out'; t = -(G.delay || 0); T1 = G.delay ? Math.max(.3, Math.min(W.time, DRAW.both - G.delay)) : W.time; G.delay = 0; got = false; on0(false); G.fold(worn ? 0 : 1); fast = false; }
    else { if (mode === 'out' && !got) { mode = null; on0(false); return; } mode = 'away'; t = 0; T1 = W.time * DRAW.away; fast = false; } };
  Object.defineProperties(G, { open: { get: () => mode === 'out' && !got ? 0 : open0() }, gone: { get: () => gone0() && !mode && u >= 1 }, worn: { get: () => worn }, place: { get: () => name }, wants: { get: () => want }, draws: { get: () => mode }, awayTime: { get: () => name !== 'glove' && g.visible && got && !(LH && G.loose > .5) && !(G.tuck > .5) && free() ? W.time * DRAW.away : 0 } });
  G.hurry = () => { if (mode) { fast = true; if (t < 0) t = 0; } hurry0(); }; G.strip = () => { worn = false; if (!got) g.visible = false; }; G.adopt = (...a) => { mode = null; worn = false; want = got = true; u = 1; return adopt0(...a); };
  G.step = (dt, now) => { if (dt > 1) { settle(); worn = false; step0(dt, now); return; }
    // rolling, a blow, a somersault: no arm for this
    if (mode && ((H.P.over && !/land|jump|float/.test(H.P.over)) || H.P.rollT > 0 || G.swung || G.tuck > .5 || G.may && !G.may())) settle(); const run = dt * (fast ? T1 / DRAW.cut : 1); let c = 1; const u0 = u;
    if (mode) { t += run; c = c01(t / T1); if (mode === 'out') { if (t < 0) u = Math.min(1, u + dt / DRAW.back); else if (!got) { u = Math.min(u0, 1 - sm(t, 0, DRAW.grip * T1)); if (c >= DRAW.grip) { got = true; u = 0; on0(true); if (worn) { worn = false; G.fold(0); G.from = 1; } else { G.from = 0; if (A.acts.stow) A.acts.stow.time = Math.min(A.acts.stow.time, T1 * .5); } jerk = 1; tug = 0; noise(0); } } else { u = sm(c, DRAW.grip, 1); if (tug < 1 && c > DRAW.grip + .2) { tug = 1; noise(1); } if (c >= 1) { if (fast) G.fold(0); mode = null; fast = false; u = 1; } } }
      else { u = 1 - sm(c, 0, .92); if (!(see && G.wear) && c > .5 && A.state.stow && !A.state.stow.to) { A.state.stow.to = 1; A.acts.stow.time = T1 * .4; } if (c >= 1) { mode = null; fast = false; got = false; u = .001; on0(false); worn = !!(see && G.wear); G.fold(worn ? 0 : 1); G.quit(); jerk = .5; noise(0); } } } else if (u < 1) u = Math.min(1, u + dt / DRAW.back);
    jerk *= Math.exp(-13 * dt); o.twist?.(u < 1 || jerk > .01 ? x * ((W.twist || 0) * (1 - u) - .22 * jerk) : 0);
    step0(dt, now); if (name === 'glove') { gloves(c); return; }
    const holds = got && (mode || u < 1); G.deep = worn ? 1 : 0;
    if (u < 1 && way) { const e = 1 - u; arm.forEach((B, i) => { qa.copy(B.quaternion).slerp(way[1].q[i], e); qb.copy(way[1].q[i]).slerp(way[0].q[i], e); B.quaternion.copy(qa.slerp(qb, e)); }); arm[0].updateMatrixWorld(true); RI.fixed[SD] = 1; }
    else if (u < 1) { chest.updateWorldMatrix(true, false); hand.updateWorldMatrix(true, false); hand.matrixWorld.decompose(hp, hq, hs); o.fist(v, q2); place(p1, q); q.multiply(q2.invert()); p1.sub(v.multiplyScalar(hs.x).applyQuaternion(q));
      // from the place over the shoulder (or up along the hip) to where the clip or the hold has this hand
      const e = u, a = (1 - e) * (1 - e), b = 2 * e * (1 - e), k = e * e; p2.copy(at(W.over)).multiplyScalar(s); H.B.model.localToWorld(p2); p1.multiplyScalar(a).addScaledVector(p2, b).addScaledVector(hp, k); q.slerp(hq, sm(e, .15, 1)); const fade = mode ? 1 : 1 - u;
      RI.hand(SD, p1, { k: mode ? sm(1 - e, 0, .12) : fade, at: 'wrist', turn: q, lean: 0, free: true }); }
    if (holds) { o.grasp(1); o.root.updateMatrixWorld(true); const k = mode === 'out' && G.from ? sm(c, DRAW.grip, DRAW.grip + .2) : mode === 'away' && worn1() ? 1 - sm(c, .82, 1) : 1; o.inHand(v, q); if (k < 1) { G.deep = 1 - k; place(v2, q2); local(v2, q2); v.lerp(v2, 1 - k); q.slerp(q2, 1 - k); } const w = mode ? sm(1 - u, 0, .15) : 0; g.position.lerp(v, w); g.quaternion.slerp(q, w); g.visible = true; g.updateMatrixWorld(true); }
    else if (worn) { chest.updateWorldMatrix(true, false); place(v, q); local(v, q); g.position.copy(v); g.quaternion.copy(q); g.visible = !G.under?.() && H.B.skin.visible; g.updateMatrixWorld(true); }
    else if (!got) g.visible = false; };
  const worn1 = () => see && G.wear;
  // --- the gloves: both fists together before his chest, the left hand pulls the right glove on, then the right one the left. The right body does it for both
  const M1 = V(), M2 = V(), d1 = V(), d2 = V(); function gloves(c) { if (LH || mode !== 'out' || t < 0) return; const w = sm(c, 0, .2) * (1 - sm(c, .84, 1)); if (w < .01) return; const first = c < .55, y = first ? sm(c, .22, .36) - sm(c, .40, .52) : sm(c, .58, .70) - sm(c, .74, .84), swap = sm(c, .46, .60), M = H.B.model; const P1 = (o1, a, b) => M.localToWorld(o1.set(a[0] + (b[0] - a[0]) * swap, a[1] + (b[1] - a[1]) * swap, a[2] + (b[2] - a[2]) * swap).multiplyScalar(s));
    P1(M1, [-.10, 1.30, .60], [-.05, 1.08 - .10 * y, .56]); P1(M2, [.05, 1.08 - .10 * y, .56], [.10, 1.30, .60]); M.getWorldQuaternion(q); d1.set(.35, .9, .1).applyQuaternion(q); d2.set(-.35, .9, .1).applyQuaternion(q); RI.hand('Right', M1, { k: w, at: 'wrist', fingers: d1, free: true }); RI.hand('Left', M2, { k: w, at: 'wrist', fingers: d2, free: true }); o.root.updateMatrixWorld(true); G.sleeve?.(1); }
  got = want = true; return G;
}
