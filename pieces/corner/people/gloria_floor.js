// GLORIA AT WORK (docs/CLUB.md, "A real dive"): always on. Up the steps, along the catwalk, a turn, a look at her watch, down again, between the chairs, a break at the bar with her knitting, and up again. The dance is the least there is: from one foot to the other, and now and then the shoulders shake for a second, as if she had just remembered that she is at work.
//   What she does with him: he comes near = she looks at him, chews, shakes her shoulders twice, keeps looking. He runs into her = he bounces off. He puts his hand out (for the ornaments in her ears) = smack; again = harder, and his cigar flies. He sinks into an armchair = she comes, five seconds, her hand is open, he has a cookie.
//   gloria_act.js owns her body and calls: const G = work(ctx); G.step(dt, call) -> 'bar' (she has come to her stool) | 'hide' (behind the curtain); G.pose(dt) after her clip; G.visit(i) / G.leave()
import * as T from 'three';
import { RATE } from './gloria.js';
import { SX, CHAIRS5, onStage } from '../../../assets/club/plan.js';
import { lifter } from '../../../assets/club/arm.js';
import { sitter } from '../../../assets/diner/sit.js';
import { use } from '../../../assets/use.js';
import { got } from '../../../assets/got.js';
import { rig } from '../santa/rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
// her ways, a tree: [across, deep, height of the floor, the next one towards the foot of the steps]
export const WAYS = { foot: [SX, 2.78, .3], s1: [SX, 2.22, .467, 'foot'], s2: [SX, 1.92, .633, 's1'], front: [SX, 1.22, .8, 's2'], mid: [SX, -1.65, .8, 'front'], pole: [-2.02, -2.80, .8, 'mid'], wing: [.45, -3.30, .8, 'mid'], gap: [.70, -3.90, .8, 'wing'], hide: [.15, -4.55, .8, 'gap'], L0: [-2.12, 2.35, .3, 'foot'], L1: [-2.10, .85, .3, 'L0'], L2: [-2.16, -.55, .3, 'L1'], R0: [.10, 2.20, .3, 'foot'], R1: [.05, .75, .3, 'R0'], R2: [.10, -.50, .3, 'R1'] };
// her round: where, how many seconds, which way she looks (0 = the door), once round herself; bar = a break
export const ROUND = [['front', 13, 0, 1], ['mid', 6, 0, 0], ['pole', 11, .55, 0], ['front', 10, .12, 0], ['L1', 8, 1.75 + PI, 0], ['bar', 24], ['R1', 7, -1.75 + PI, 0]], SEATS = ['L2', 'L1', 'R1'];
// seconds and metres. beat: from one foot to the other; shake: how long the shoulders shake, every: how often; near/far: he is close, he has gone; bored: so long she keeps looking; bump: how hard he flies back; lap: the five seconds
export const WORK = { beat: 1.32, sway: .040, shake: 1.0, every: [4.2, 7.5], watch: [9, 15], near: 1.55, far: 2.1, bored: 9, bump: 3.4, touch: .78, lap: 5, pace: 1.0, hurry: 1.75, again: 14 };
const SLAP = [{ hit: .50, up: .34, vol: .9, rate: 1 }, { hit: .62, up: .52, vol: 1, rate: .84 }], PAY = { ask: .5, pat: .9, give: 2.3, take: 2.9, bite: 3.9, end: 5.0 };
export function work({ A, H, S, p, w, R, turn, feet, land, stand, F, put, OUTSIDE, SLOW }) {
  WAYS.bar = [OUTSIDE[0], OUTSIDE[1], .3, 'R2']; const me = H.P, ry = A.root.rotation.y, at = V(), c = V(), d = V(), side = V(), fwd = V(), old = { x: 0, z: 0, r: 0 }, bone = n => p.B.bones['mixamorig_' + n];
  let here = 'front', path = [], goal = null, step = 0, t = 0, yaw = 0, turned = 0, plant = false, beat = 0, shake = 9, next = 3, watch = 9, nextW = 6, look = 0, seen = 0, mode = 'dance', shy = 0, gaze = 0, visit = -1, pay = -1, bump = 9, clock = 0;
  const up = n => { const l = [n]; while (WAYS[n][3]) l.push(n = WAYS[n][3]); return l; }, way = (a, b) => { const x = up(a), y = up(b), i = x.findIndex(n => y.includes(n)); return [...x.slice(1, i + 1), ...y.slice(0, y.indexOf(x[i])).reverse()]; };
  const send = n => { goal = n; path = n === here ? [] : way(here, n); mode = path.length ? 'walk' : 'dance'; t = 0; if (path.length) { plant = false; } }, set = n => { here = n; const q = WAYS[n]; w(q[0], q[2], q[1], p.pos); path = []; };
  const plan = () => { const q = ROUND[step]; goal = null; send(q[0]); turned = 0; }, shaking = () => { shake = 0; next = WORK.every[0] + Math.random() * (WORK.every[1] - WORK.every[0]); };
  // ---- he puts his hand out
  let slap = null, count = 0, last = -99; const glove = V(), ear = V(), cig = cigar(S, H, A);
  const reach = () => { const again = clock - last < WORK.again; count = again ? Math.min(2, count + 1) : 1; last = clock; slap = { t: 0, q: SLAP[count - 1], n: count, hit: false }; };
  use({ of: A, icon: 'hand', r: 1.25, up: 1.5, at: () => p.pos, when: h => G.out && !slap && pay < 0 && visit < 0 && !sitter(h).busy && Math.abs(me.pos.y - p.pos.y) < .5, go: reach });
  // ---- the cookie
  const cookie = biscuit(S); const palm = V(), his = V();
  const G = { out: false, get here() { return here; }, get mode() { return mode; }, get slap() { return slap; }, get visiting() { return visit; }, get pay() { return pay; }, get goal() { return goal; }, cig, shake: shaking,
    from(n) { set(n); step = ROUND.findIndex(q => q[0] === n); if (n === 'bar') step = ROUND.length - 1; else if (step < 0) step = 0; visit < 0 ? plan() : send(SEATS[visit]); }, start() { set('front'); p.yaw = yaw = ry; step = 0; goal = null; mode = 'dance'; t = 0; turned = 0; plant = false; visit = -1; pay = -1; slap = null; count = 0; cookie.visible = false; look = seen = 0; cig.back(); next = 1.6; nextW = 5; },
    visit(i) { visit = i; pay = -1; if (G.out && here !== 'bar') send(SEATS[i]); }, leave() { if (visit < 0) return; visit = -1; pay = -1; cookie.visible = false; if (G.out) plan(); },
    step(dt, call) { clock += dt; t += dt; let done = null; const gx = me.pos.x - p.pos.x, gz = me.pos.z - p.pos.z, dist = Math.hypot(gx, gz), level = Math.abs(me.pos.y - p.pos.y) < .75, sits = sitter(H).busy;
      if (call && goal !== 'hide') { visit = -1; pay = -1; cookie.visible = false; send('hide'); } else if (!call && goal === 'hide') { step = 0; plan(); }
      // he is close: whatever she was doing can wait
      const close = level && !sits && !call && visit < 0; if (close && dist < WORK.near && !look && seen < .1) { look = 1; seen = .001; next = .9; shy = 2; } if (look) { seen += dt; if (dist > WORK.far || !close || (seen > WORK.bored && !slap)) { look = 0; seen = dist > WORK.far ? 0 : 9; } } else if (dist > WORK.far + .3 || seen > 18) seen = 0; else if (seen >= 9) seen += dt;
      const face = Math.atan2(gx, gz);
      if (look || slap) { yaw = p.yaw + wrap(face - p.yaw); mode = 'look'; }
      else if (mode === 'look') { mode = path.length ? 'walk' : 'dance'; plant = false; yaw = p.yaw; }
      if (mode === 'walk') { RATE.walk = SLOW * (visit >= 0 || call ? WORK.hurry : WORK.pace); p.go('walk'); const q = WAYS[path[0]]; w(q[0], q[2], q[1], at); const y = p.pos.y, there = p.walk(at.x, at.z, dt); p.pos.y = y + clamp(at.y - y, -1.1 * dt, 1.1 * dt); if (there) { here = path.shift(); if (!path.length) { t = 0; yaw = p.yaw; turned = 0; if (goal === 'hide') done = 'hide'; else if (goal === 'bar') done = 'bar'; else mode = 'dance'; } } }
      else { p.go('stand'); if (mode === 'dance') { const q = ROUND[step]; let to; if (visit >= 0) { const s = CHAIRS5[visit]; to = Math.atan2(s[0] - WAYS[here][0], s[1] - WAYS[here][1]) + ry; } else { to = ry + q[2] + .25 * Math.sin(t * .22); if (q[3]) turned = sm(t, 5.5, 9.0) * PI * 2; if (t > q[1] && shake > WORK.shake && watch > 2.4) { step = (step + 1) % ROUND.length; plan(); } } yaw = p.yaw + wrap(to + turned - p.yaw); }
        const m = 2.1 * dt; p.yaw += clamp(wrap(yaw - p.yaw) * (1 - Math.exp(-5 * dt)), -m, m); }
      const on = mode !== 'walk'; if (on && !plant) { plant = true; F.k = 0; F.late = true; } if (!on) { plant = false; F.k = 0; }
      // shoulders, watch
      beat += dt; shake += dt; watch += dt; if (on && !slap && !(pay >= 0)) { next -= dt; if (next < 0 && watch > 2.4) { shaking(); if (look && --shy > 0) next = 1.25; else if (look) next = 5.5; } if (!look && visit < 0 && (nextW -= dt) < 0 && shake > WORK.shake + .3) { watch = 0; nextW = WORK.watch[0] + Math.random() * (WORK.watch[1] - WORK.watch[0]); next = Math.max(next, 2.9); } }
      // he sits before her: five seconds, then she holds out her hand
      if (visit >= 0 && mode === 'dance' && here === SEATS[visit]) { if (pay < 0 && t > WORK.lap) pay = 0; if (pay >= 0) { const q = pay; pay += dt; const ran = x => q < x && pay >= x; if (ran(PAY.pat)) A.say('ms_rustle', .5, 1.2); if (ran(PAY.pat + .5)) A.say('ms_rustle', .4, 1.0); if (ran(PAY.give)) cookie.visible = true; if (ran(PAY.bite)) { got('cookie', { vol: .8 }); cookie.scale.setScalar(.62); } if (pay > PAY.end) { cookie.visible = false; cookie.scale.setScalar(1); visit = -1; pay = -1; step = 0; plan(); } } }
      // he runs into her
      bump += dt; if (!sits && level && bump > .7 && dist < WORK.touch && me.vel && -(me.vel.x * gx + me.vel.z * gz) / (dist || 1) > .7) { bump = 0; G.bx = gx / (dist || 1); G.bz = gz / (dist || 1); A.say('dn_sofa', .9, .75); A.say('dn_flop', .8, .7); sitter(H).jolt(d.set(G.bx, 0, G.bz), false); if (!look) { look = 1; seen = .001; shy = 1; next = 1.4; } } if (bump < .26) { const v = WORK.bump * (1 - bump / .30); me.vel.x = G.bx * v; me.vel.z = G.bz * v; }
      return done; },
    // after her clip, before the wool
    pose(dt) { const on = mode !== 'walk'; side.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)); fwd.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      if (on) { if (F.late) { land(); old.x = p.pos.x; old.z = p.pos.z; old.r = p.yaw; F.late = false; } F.k = Math.min(1, F.k + dt / .3); feet(dt, (p.pos.x - old.x) / dt, (p.pos.z - old.z) / dt, wrap(p.yaw - old.r) / dt); old.x = p.pos.x; old.z = p.pos.z; old.r = p.yaw;
        const b = Math.sin(beat / WORK.beat * PI), k = F.k * (look && shake > WORK.shake ? .45 : 1), s = shake < WORK.shake ? Math.sin(shake * 25) * sm(shake, 0, .12) * (1 - sm(shake, WORK.shake - .25, WORK.shake)) : 0, tw = sm(watch, 0, .45) * (1 - sm(watch, 1.8, 2.3)); const m = p.B.model;
        m.position.x += (b * WORK.sway + F.sway) * k; m.position.y -= (.012 + .014 * (1 - Math.abs(b))) * F.k; p.B.root.updateMatrixWorld(true);
        turn('Spine', fwd, -b * .045 * k); turn('Spine2', fwd, b * .060 * k + s * .025); turn('Spine2', T.Object3D.DEFAULT_UP, s * .15); turn('LeftShoulder', fwd, s * .11); turn('RightShoulder', fwd, s * .11); turn('Head', fwd, -b * .03 * k);
        const chew = look || slap || visit >= 0 || !tw ? Math.sin(clock * 8.2) * (Math.sin(clock * .9) > -.5 ? 1 : 0) : 0; turn('Head', side, .018 * chew + .20 * tw); turn('Head', T.Object3D.DEFAULT_UP, .24 * tw + .012 * chew); turn('Neck', side, .08 * tw);
        if (visit >= 0) turn('Head', side, .14);
        stand(F.k); if (tw > 0) R.hand('Left', put(c, .06, 1.10, .36), { k: tw, at: 'wrist' });
        if (pay >= 0) { const u = sm(pay, 0, PAY.ask) * (1 - sm(pay, PAY.end - .5, PAY.end)), e = sm(pay, PAY.take + .25, PAY.bite); put(palm, -.16 + .10 * e, 1.02 + .33 * e, .48 - .17 * e); R.hand('Right', palm, { k: u, lean: 0, at: 'palm', palm: d.set(0, 1, 0).multiplyScalar(1 - e).addScaledVector(fwd, -e).normalize() }); } }
      else { F.sway *= Math.exp(-6 * dt); if (!look) turn('Head', side, .05); }
      if (slap) { const q = slap.q, u = slap.t += dt, k = sm(u, .06, q.hit - .16) * (1 - sm(u, q.hit + .22, q.hit + .6)); ear.copy(p.pos).addScaledVector(fwd, .43).addScaledVector(side, .10); ear.y += 1.34; const lift = u < q.hit - .12 ? sm(u, .06, q.hit - .16) : 1 - sm(u, q.hit - .12, q.hit), drop = sm(u, q.hit, q.hit + .12); c.copy(ear).addScaledVector(side, -.16 * lift).addScaledVector(fwd, -.10 * lift); c.y += .05 + q.up * lift - .22 * drop; R.hand('Right', c, { k, lean: 0, at: 'palm' });
        // his glove: out, and down it goes
        const L = lifter(H), out = sm(u, 0, .34); glove.copy(ear); if (u > q.hit) { const f = sm(u, q.hit, q.hit + .14); glove.addScaledVector(fwd, .28 * f); glove.y -= (.52 + .16 * slap.n) * f; glove.x += Math.sin(u * 38) * .03 * (1 - sm(u, q.hit + .2, 1.3)); } L.at.copy(glove); L.want = u < 1.35 ? out : 0; me.yaw += wrap(Math.atan2(p.pos.x - me.pos.x, p.pos.z - me.pos.z) - me.yaw) * (1 - Math.exp(-9 * dt));
        if (!slap.hit && u >= q.hit) { slap.hit = true; A.say('cl_smack', q.vol, q.rate); A.say('ms_block', .35 * slap.n, 1.5); d.copy(fwd); sitter(H).jolt(d, false); if (slap.n > 1) { A.say('ms_gasp', .6, .9); cig.fly(fwd, side); } }
        if (u > 1.5) { slap = null; next = .5; shy = 1; if (!look) { look = 1; seen = .5; } } }
      // he looks for money, and has a cookie
      if (pay >= PAY.ask && pay < PAY.take + .5) { const L = lifter(H), hip = H.B.bones.mixamorig_Hips, n = Math.sin(me.yaw), m = Math.cos(me.yaw), g = sm(pay, PAY.give - .5, PAY.take); his.setFromMatrixPosition(hip.matrixWorld); his.x += -m * .30 + n * .10; his.z += n * .30 + m * .10; his.y += .10 + .05 * Math.abs(Math.sin(pay * 7)) * (1 - g); d.copy(palm); d.y += .03; const reachy = V().setFromMatrixPosition(H.B.bones.mixamorig_RightArm.matrixWorld), l = reachy.distanceTo(d); if (l > .62) d.lerp(reachy, 1 - .62 / l); his.lerp(d, g); L.at.copy(his); L.want = 1 - sm(pay, PAY.take + .1, PAY.take + .5); }
      if (cookie.visible) { const g = sm(pay, PAY.take - .1, PAY.take + .15); rig(H.B).at('Right', 'fist', c); R.at('Right', 'palm', d); cookie.position.lerpVectors(c, d.addScaledVector(T.Object3D.DEFAULT_UP, .025), g); cookie.rotation.set(.5 * (1 - g), p.yaw, 0); }
      cig.step(dt); } };
  void onStage; void gaze; return G;
}
// ---- his cigar on its own: over his shoulder, a bounce, it lies there and glows; a little later he has another one
function cigar(S, H, A) {
  const g = new T.Group(), M = (c, side = T.FrontSide) => new T.MeshBasicMaterial({ color: new T.Color().setHex(c, T.LinearSRGBColorSpace), side }), add = (r0, r1, y0, y1, c, s) => { const q = new T.CylinderGeometry(r1, r0, y1 - y0, 8); q.translate(0, (y0 + y1) / 2, 0); const m = new T.Mesh(q, M(c, s)); m.userData.noShadow = 1; m.frustumCulled = false; g.add(m); return m; }; add(.027, .030, -.075, .085, 0x120c08, T.BackSide); add(.018, .022, -.068, .060, 0x5a3218); add(.0225, .0225, -.030, -.012, 0xb98a2c); add(.022, .020, .060, .078, 0xff7a24); g.visible = false; S.scene.add(g);
  const v = V(), b = H.B.bones.cigar, full = b?.scale.clone(); let t = -1, floor = 0, q = 0; const back = () => { if (t < 0) return; t = -1; g.visible = false; b?.scale.copy(full); };
  return { back, get flying() { return t >= 0; }, fly(f, s) { if (!b || t >= 0) return; g.position.setFromMatrixPosition(b.matrixWorld); v.copy(f).multiplyScalar(1.5).addScaledVector(s, 1.1); v.y = 3.1; floor = H.P.pos.y + .02; b.scale.setScalar(1e-4); g.visible = true; t = q = 0; },
    step(dt) { if (t < 0) return; t += dt; if (g.position.y > floor || v.y > 0) { v.y -= 9.5 * dt; g.position.addScaledVector(v, dt); q += dt; g.rotation.set(q * 13, q * 4, 0); if (g.position.y <= floor) { g.position.y = floor; if (v.y < -1.2) { v.y *= -.32; v.x *= .5; v.z *= .5; A.say('st_wood', .3, 1.9); } else { v.set(0, 0, 0); g.rotation.set(PI / 2, 0, .7); } } } if (t > 5.5) { back(); A.say('ms_clack_1', .3, 1.7); } } };
}
function biscuit(S) { const g = new T.Group(), M = (c, s = T.FrontSide) => new T.MeshBasicMaterial({ color: new T.Color().setHex(c, T.LinearSRGBColorSpace), side: s }), add = (q, m) => { const o = new T.Mesh(q, m); o.userData.noShadow = 1; o.frustumCulled = false; g.add(o); }; add(new T.CylinderGeometry(.070, .070, .034, 14), M(0x24160c, T.BackSide)); add(new T.CylinderGeometry(.060, .063, .022, 14), M(0xc48a46)); for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .012 + i * .007, q = new T.CylinderGeometry(.009, .010, .008, 6); q.translate(Math.cos(a) * r, .014, Math.sin(a) * r); add(q, M(0x3a1c0e)); } g.visible = false; S.scene.add(g); return g; }
