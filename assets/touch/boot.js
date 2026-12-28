// HE KICKS THINGS (Colin, Dec 27: "I love the idea that he kicks stuff, kicks things open, kicks things when they don't work, kicks his car when it won't start"). One kick for the whole game, short, dry, bored. Nothing ever hurts him.
//   const BT = await boot(H);
//   BT.kick({ at, out, strength, mat, g, hit, done, run, style });   true = he does it
//     at        () => Vector3, the spot on the thing in the world          out   Vector3 or () => Vector3, level, straight away from the thing towards him (without it: towards where he stands)
//     strength  0 (hardly) .. 1 (through the door): how quick, how loud, how long the tiny pause when the boot is on it
//     mat       metal | tin | wood | glass | snow: what one hears          g     Object3D that jumps by itself for a moment; or do it in hit
//     hit       k => {}  the frame in which his boot is on it              done  () => {}  his foot is down again
//     back      true: with his foot down he stands again where he stood before
//     run       true: in passing, his legs and his speed stay his own       style toe | sole | side; without it one that fits the height, never the same twice in a row
//     ok        () => false in the last moment: it isn't there any more, he kicks the air, no sound, no hit
//   BT.lead(strength, style)   seconds from kick() to the boot on it, for somebody who has to foresee it (a door he runs at)
//   BT.fits(at, out)           can he kick it from where he stands?   BT.busy, BT.now
// Left or right foot: whichever side the thing is on. The recorded kick (boot.py) does the work, the rig only brings the boot the last bit onto the thing and holds it there (docs/TOUCH.md).
import * as T from 'three';
import { act } from '../../pieces/corner/santa/act/act.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { addSounds, say } from '../sound.js';
addSounds('boot', { one: { bt_swing: ['sa_swing_1', 'sa_swing_2'], bt_boot: ['sa_thump'], bt_metal: ['imp_metal_hit_01.jxa', 'imp_metal_hit_02.jxa', 'imp_metal_hit_03.jxa', 'imp_metal_hit_04.jxa'], bt_tin: ['st_tin_1', 'st_tin_2', 'st_tin_3'], bt_wood: ['imp_wood_hit_01.jxa', 'imp_wood_hit_02.jxa', 'imp_wood_hit_03.jxa'], bt_glass: ['ld_glass_1.jxa', 'ld_glass_2.jxa'], bt_snow: ['st_snow_plop'] } });
// act, own: the recording and the foot it was made with; high: what it is for, metres above his feet; near: how far before him the thing is best; mark: which part of the boot meets it; away: he looks somewhere else (radians); level: his toes point at the thing, that much upwards
export const KICKS = {
  toe: { act: 'kick_toe', own: 'Left', high: [0, .62], near: .56, mark: 'tip', level: .22, away: .30 },
  sole: { act: 'kick', own: 'Right', high: [.28, 1.1], near: .65, mark: 'sole', away: 0 },
  side: { act: 'kick_side', own: 'Right', high: [.2, .85], near: .62, mark: 'tip', away: .75 } };
// seconds: on, off = the rig takes the foot and gives it back; pause: the boot rests on the thing [at strength 0, 1]; pace: speed of the recording. slip: metres he shifts by himself; far: further away than that he cannot
export const BOOT = { on: .15, off: .17, pause: [.035, .085], pace: [1.0, 1.35], slip: .50, room: .03, /* running: the recording begins that much later */ skip: .11, turn: 14, jump: [.012, .05], after: .30, /* is the thing out of reach, his hips go along, at most that far */ lunge: .22 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), sm = (x, a, b) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (p, k) => p[0] + (p[1] - p[0]) * k, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), UP = V(0, 1, 0), SNOW = [0xffffff, 0xe6f0f2, 0xcfe0e4].map(c => new T.Color(c));
export async function boot(H) {
  // a page on which he only sits in a car has no legs that kick
  if (!H.M?.mix) return null;
  if (H.BT) return H.BT; const { M, P, B, I } = H, R = rig(B), bone = n => B.bones['mixamorig_' + n], C = {};
  await Promise.all(Object.entries(KICKS).flatMap(([n, k]) => [false, true].map(async o => { C[n + (o ? k.own === 'Left' ? 'Right' : 'Left' : k.own)] = await act(M, k.act, o); })));
  if (H.BT) return H.BT;
  // his boots, measured on the skin as it was made: tip of the toe and middle of the sole, seen from the ankle
  const sk = B.skin.skeleton, F = {}; for (const s of ['Left', 'Right']) { const f = bone(s + 'Foot'), i = sk.bones.indexOf(f), j = sk.bones.indexOf(bone(s + 'ToeBase')), m = sk.boneInverses[i].clone().invert(), at = V().setFromMatrixPosition(m), g = B.skin.geometry.attributes, p = V(), list = []; for (let k = 0; k < g.position.count; k++) { let w = 0; for (let n = 0; n < 4; n++) { const b = g.skinIndex.getComponent(k, n); if (b === i || b === j) w += g.skinWeight.getComponent(k, n); } if (w > .6) list.push(p.fromBufferAttribute(g.position, k).clone()); }
    const z1 = Math.max(...list.map(p => p.z)), y0 = Math.min(...list.map(p => p.y)), tips = list.filter(p => p.z > z1 - .05), mid = l => l.reduce((a, p) => a.add(p), V()).divideScalar(l.length), inv = sk.boneInverses[i], tip = mid(tips).setZ(z1), sole = V(tip.x * .5 + at.x * .5, y0, at.z * .35 + z1 * .65 - .10);
    F[s] = { bone: f, tip: tip.applyMatrix4(inv), sole: sole.applyMatrix4(inv), up: V(0, 1, 0).transformDirection(inv), toe: V(0, 0, 1).transformDirection(inv) }; F[s].local = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(F[s].up, F[s].toe).normalize(), F[s].up, F[s].toe)).invert(); }
  let K = null, last = '', hold = 0, w = 0; const at = V(), n = V(), a = V(), b = V(), c = V(), goal = V(), q = new T.Quaternion(), q1 = new T.Quaternion(), qp = new T.Quaternion(), m = new T.Matrix4(), jumps = [], shoved = V(), home = V(), headQ = new T.Quaternion(); let looked = false;
  const read = o => { at.copy(typeof o.at === 'function' ? o.at() : o.at); if (o.out) n.copy(typeof o.out === 'function' ? o.out() : o.out); else n.copy(P.pos).sub(at); n.y = 0; n.normalize(); };
  // how far it is, and how far beside him it lies (+ = to his right)
  const gap = () => a.copy(P.pos).sub(at).setY(0).dot(n), beside = yaw => (at.x - P.pos.x) * -Math.cos(yaw) + (at.z - P.pos.z) * Math.sin(yaw);
  const pick = o => { const y = at.y - P.y, L = Object.keys(KICKS).filter(k => y >= KICKS[k].high[0] && y <= KICKS[k].high[1]); if (o.style) return o.style; const M1 = L.filter(k => k !== last); return (M1.length ? M1 : L.length ? L : ['sole'])[Math.floor(Math.random() * (M1.length || L.length || 1))]; };
  const crash = k => { const o = K.o, s = K.s, mat = o.mat || 'wood', g = o.g || H.B.root; say(g, 'bt_boot', .45 + .4 * s, .85 + .1 * Math.random()); say(g, 'bt_' + mat, .5 + .5 * s, 1.12 - .3 * s + .08 * Math.random()); if (s > .6 && mat === 'metal') say(g, 'bt_tin', .5, .7);
    window.ARM?.F?.spray?.(b.copy(at).addScaledVector(n, .04), 5 + Math.round(9 * s), SNOW, .035, .5 + s, c.copy(n).multiplyScalar(.5).setY(.35), .8); if (H.C) H.C.punch = Math.max(H.C.punch || 0, .006 + .010 * s); if (o.g) jumps.push({ g: o.g, t: 0, s, n: n.clone(), was: V() }); o.hit?.(s); };
  const BT = H.BT = { get busy() { return !!K; }, get now() { return K && { style: K.style, side: K.side, t: K.c.t, hit: K.done, short: K.short }; }, last: () => last,
    lead: (s = .5, style = 'sole') => (C[style + 'Right'].hit - BOOT.skip) / mix(BOOT.pace, s), fits: o => { read(o); const d = gap(); return d > .3 && d < .62 + BOOT.slip && Math.abs(at.y - P.y) < 1.2; },
    kick(o) { if (K || !P.grounded) return false; read(o); const d = gap(); if (!o.run && (d < .3 || d > .62 + BOOT.slip)) return false; const s = c01(o.strength ?? .4), style = pick(o), X = KICKS[style], yaw = o.run ? P.yaw : Math.atan2(-n.x, -n.z), l = beside(yaw), side = o.side || (Math.abs(l) > .07 ? l > 0 ? 'Right' : 'Left' : Math.random() < .5 ? 'Right' : 'Left'); last = style;
      K = { o, s, style, X, side, yaw, c: C[style + side], done: false, off: 0, short: 0, need: 0, stand: null }; K.c.whole = !!o.run; K.c.go(); if (o.run) K.c.t = BOOT.skip; shoved.set(0, 0, 0); hold = 0; if (!o.run) { P.vel.x = P.vel.z = 0; const sd = side === 'Right' ? .12 : -.12, want = Math.max(X.near - BOOT.room, Math.min(X.near + BOOT.room, d)); shoved.copy(n).multiplyScalar(want - d); a.set(-Math.cos(yaw), 0, Math.sin(yaw)); shoved.addScaledVector(a, Math.max(-.25, Math.min(.25, l - sd))); if (shoved.length() > BOOT.slip) shoved.setLength(BOOT.slip); home.copy(P.pos); }
      say(o.g || B.root, 'bt_swing', .25 + .3 * s, .8 + .3 * s); return true; },
    stop() { if (K) { K.c.stop(); K = null; } } };
  // until the boot is on it the thumb waits; afterwards he is free to go
  const read0 = I.read; I.read = dt => { read0(dt); if (K && !K.o.run && !K.done) { I.x = I.y = 0; I.jump = I.slide = false; I.roll = null; } };
  let lunged = false; const hipsP = V(); const pose = M.pose; M.pose = dt => {
    if (looked) { bone('Head').quaternion.copy(headQ); looked = false; } if (lunged) { bone('Hips').position.copy(hipsP); lunged = false; }
    let step = dt; if (K) { if (hold > 0) { hold -= dt; step = 0; } else step = dt * mix(BOOT.pace, K.s); if (!K.o.run && !K.done) { P.yaw += turn(K.yaw - P.yaw) * (1 - Math.exp(-BOOT.turn * dt)); const k = 1 - Math.exp(-12 * dt); P.pos.addScaledVector(shoved, k); shoved.multiplyScalar(1 - k); } if (K.o.back && K.done && !hold) { const k = 1 - Math.exp(-7 * dt); P.pos.x += (home.x - P.pos.x) * k; P.pos.z += (home.z - P.pos.z) * k; } }
    for (const k in C) if (!K || C[k] !== K.c || step || !K.done) C[k].run(K && C[k] === K.c ? step : dt); pose(dt);
    for (let i = jumps.length; i--;) { const j = jumps[i]; j.g.position.sub(j.was); j.t += dt; if (j.t > .45) { jumps.splice(i, 1); j.g.updateMatrixWorld(true); continue; } j.g.parent.getWorldQuaternion(qp).invert(); j.was.copy(j.n).negate().applyQuaternion(qp).multiplyScalar(mix(BOOT.jump, j.s) * Math.exp(-9 * j.t) * Math.cos(j.t * 48)); j.g.position.add(j.was); j.g.updateMatrixWorld(true); }
    if (!K) return; const X = K.X, c0 = K.c, t = c0.t; if (K.o.live || K.o.run) read({ at: K.o.at, out: K.o.out || n });
    const on = sm(t, c0.hit - BOOT.on, c0.hit - .01), offK = K.done ? 1 - sm(t, c0.hit + .01, c0.hit + BOOT.off) : 1; w = on * offK;
    if (X.away) { const h = bone('Head'); headQ.copy(h.quaternion); looked = true; const e = sm(t, 0, .15) * (1 - sm(t, c0.hit + .1, c0.hit + .4)); h.parent.getWorldQuaternion(qp); q1.copy(qp).invert(); q.setFromAxisAngle(UP, (K.side === 'Right' ? 1 : -1) * X.away * e); h.quaternion.premultiply(qp).premultiply(q).premultiply(q1); h.updateMatrixWorld(true); }
    if (w > .002 && !(K.o.run && K.done)) { const f = F[K.side], s = f.bone.matrixWorld.getMaxScaleOnAxis(); f.bone.getWorldQuaternion(q); if (X.mark === 'sole' || X.level) { if (X.level) { b.copy(n).negate().addScaledVector(UP, X.level).normalize(); c.crossVectors(UP, b).normalize(); m.makeBasis(c, a.crossVectors(b, c), b); } else { c.crossVectors(n, UP); m.makeBasis(c, n, UP); } q1.setFromRotationMatrix(m).multiply(f.local); q.slerp(q1, w); }
      goal.copy(f[X.mark]).multiplyScalar(s).applyQuaternion(q); goal.subVectors(at, goal);
      if (K.need > .004) { const h = bone('Hips'), k = Math.min(BOOT.lunge, K.need) * w; hipsP.copy(h.position); lunged = true; h.getWorldPosition(a); b.copy(goal).sub(a).setY(0).normalize(); a.addScaledVector(b, k); h.position.copy(h.parent.worldToLocal(a)); h.updateMatrixWorld(true); }
      K.short = R.foot(K.side, goal, { k: w, turn: q }); if (!K.done && !K.o.run) K.need = Math.min(BOOT.lunge, K.need + K.short); B.root.updateMatrixWorld(true); }
    if (!K.done && t >= c0.hit) { K.done = true; if (!K.o.ok || K.o.ok()) { hold = K.o.run ? 0 : mix(BOOT.pause, K.s); crash(); } }
    if (!c0.on || K.done && t > c0.hit + (K.o.run ? .14 : BOOT.after)) { const o = K.o; if (!c0.on || K.o.run || Math.hypot(I.x, I.y) > .3) { c0.stop(); K = null; o.done?.(); } } };
  return BT;
}
