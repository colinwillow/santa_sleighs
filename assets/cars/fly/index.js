// Santa gets into his sleigh and flies it: street.html?fly=1 (a rough test; nothing of this is loaded without it).
// Next to it a round button appears: he hops in, the wings unfold, it lifts off. The same button lands it and he climbs out.
// Left thumb: it goes that way (forward, back, left, right). Right thumb: sideways turns the view and the sleigh after it; held still in the middle climbs; pulled down sinks;
// pushed up shoots, and as long as that thumb stays on, sliding it down aims down. Keys: WASD, Space climbs, C sinks, F shoots, E = the button, G = a present.
// Nothing in santa/ knows about this: his moves and his camera are swapped for these while he sits in it.
import { sitting } from '../../../pieces/corner/santa/sit/sit.js';
import * as T from 'three';
import { bakeShadow, U } from '../../../pieces/corner/look.js';
import { damp, sm, turn } from '../../../pieces/corner/santa/moves.js';
import { make } from '../../kit.js';
import { V, clamp } from '../rig.js';
import { LIFT } from '../sleigh.js';
import { space } from './space.js';
import { button, GIFT } from './button.js';
import { shots } from './shots.js';
import { gifts } from './gifts.js';
import { lighter } from './light.js';
import { sounds } from './sound.js';
import { twin } from './shade.js';
import { nap } from './nap.js';
import { air } from '../drive/air.js';
export const FLY = { fwd: 13, back: 7, side: 9, up: 5.5, down: 6.5, acc: 2.4, glide: .8, vAcc: 3, turn: 2.3, turnIn: 5, bank: .42, slip: .03, tip: .35, start: 2.7, low: .45, high: 24, aim: 1.05 };
const WHICH = { 2: 'sleigh2', swan: 'sleigh_swan' }[new URLSearchParams(location.search).get('sleigh')], TWO = !!WHICH;
const LOOP2 = { motor: 'loop_jet.jxa', wind: 'loop_wind.jxa', bells: 'sl_bells_loop.jxa', spin: 'gat_spin_loop.mp3' }, ONE2 = { lever: ['mech_lever.jxa'], unfold: ['mech_lever.jxa'], fold: ['mech_lever.jxa'], down: ['imp_metal_hit_01.jxa', 'imp_metal_hit_02.jxa'], clang: ['imp_metal_hit_03.jxa', 'imp_metal_hit_04.jxa', 'imp_metal_hit_05.jxa'], flap: ['k_swoosh_1.jxa'], canvas: ['k_swoosh_2.jxa', 'k_swoosh_3.jxa'], snow: ['br_snow_1.jxa', 'br_snow_2.jxa', 'br_snow_3.jxa'], thud: ['impact_thud_a_1.jxa', 'impact_thud_a_2.jxa'], cough: ['mech_conv_start.jxa'], rope: ['ms_rope.mp3'], bell: ['pu_bell_1.jxa', 'pu_bell_2.jxa', 'pu_bell_3.jxa'], shot: ['gat_shot_1.mp3', 'gat_shot_2.mp3', 'gat_shot_3.mp3', 'gat_shot_4.mp3'], knock: ['bh_wood_1.jxa', 'bh_wood_2.jxa', 'bh_wood_3.jxa', 'bh_wood_4.jxa'], wood: ['imp_wood_hit_01.jxa', 'imp_wood_hit_02.jxa', 'imp_wood_hit_03.jxa'], spring: ['ms_spring.mp3'], servo: ['mech_lift_down.jxa'], boom: ['k_boom.jxa'] };
const CAM = { wide: 8.0, tall: 10.6, up: 1.55, pitch: .30, near: 3.4, side: 1.9, sideTall: 1.3, keep: .45 }, HOP = .8, PLACE = [.15, -8.6, Math.PI + .06];
// o.at: x, z, yaw where it is parked instead of PLACE. o.from: x, z where Santa starts, looking at it. o.nap: it sleeps under snow, wakes when he comes near, has reins and coughs before it flies (nap.js). o.hidden: loaded, but not there until show(). o.left(): told once, when he has flown up and away
export async function fly(S, r, cam, H, o = {}) {
  const START = o.at || PLACE; if (o.from) { const [x, z] = o.from, { P, C } = H; P.pos.set(x, 0, z); P.y = P.pos.y = S.ground(x, z); P.yaw = Math.atan2(START[0] - x, START[1] - z); C.face(P.yaw + Math.PI); C.snap(P); }
  // low: a smaller sack, so that from behind one sees him and not only his hat
  const A = await make('cars', WHICH || 'sleigh', { low: 1, ...(o.nap ? { nap: 1, reins: 1 } : {}) }), { P, C, M, B, I } = H, W = space(S), body = A.parts.body, snd = TWO ? sounds(cam, LOOP2, ONE2) : sounds(cam), gun = shots(S, W, snd);
  const J = { state: 'park', t: 0, pos: V(START[0], 0, START[1]), vel: V(0, 0, 0), yaw: START[2], yr: 0, pitch: 0, bank: 0, vp: 0, vb: 0, aim: 0, fire: false, lift: false, down: false, latch: false, k: 0, dt: .016, bump: 0, spot: null }; J.pos.y = S.ground(J.pos.x, J.pos.z); A.root.rotation.order = 'YXZ'; S.scene.add(A.root); W.field(S.scene);
  // his sitting clip: he only breathes and looks round
  const sit = await sitting(M, 'sit_sleigh');
  // two of the street's six lamp places for the headlamp and the tail lights, carried along
  let lit = []; const light = () => { lit = A.lights.map(l => { const i = U.uP.value.findIndex(p => p.x < -90); if (i >= 0) U.uP.value[i].x = 0; return [i, l]; }).filter(l => l[0] >= 0); }; if (!o.hidden) light(); const v = V(0, 0, 0), w = V(0, 0, 0), q = new T.Quaternion(), q2 = new T.Quaternion();
  const orient = () => { A.root.position.copy(J.pos); A.root.rotation.set(J.pitch, J.yaw, -J.bank); A.root.updateMatrixWorld(true); for (const [i, l] of lit) { v.set(...l.at).applyMatrix4(A.root.matrixWorld); U.uP.value[i].set(v.x, v.y, v.z, Math.max(.001, l.reach * l.k)); U.uC.value[i].set(...l.color); } };
  // parked it stops him like everything else; its shadow is in the street's one drawing. In the air it has a shadow of its own, together with him
  let stops = [], rt = null; const own = B.shadow, solid = on => { for (const s of stops) S.solids.splice(S.solids.indexOf(s), 1); stops = on ? A.solids.map(s => { const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2, c = Math.cos(J.yaw), n = Math.sin(J.yaw); return { x: J.pos.x + c * x + n * z, z: J.pos.z - n * x + c * z, y0: J.pos.y + s.y0 - .3, y1: J.pos.y + s.y1, hx: (s.x1 - s.x0) / 2, hz: (s.z1 - s.z0) / 2, yaw: J.yaw, n: 'sleigh' }; }) : []; S.solids.push(...stops); };
  const still = on => { const a = B.root.visible, b = A.root.visible, o = U.uSs.value; B.root.visible = false; A.root.visible = on; U.rt = rt ||= new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: Object.assign(new T.DepthTexture(2048, 2048, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.uSh.value = null; S.scene.updateMatrixWorld(true); bakeShadow(r, S.scene); B.root.visible = a; A.root.visible = b; U.uSs.value = o; };
  const both = twin(B, A, J.pos, TWO ? 7.4 : 4.6), rise = A.got?.rise || (k => sm(k, .30, .95));
  // where he stands beside it: next to it and free to stand
  const from = { p: V(0, 0, 0), yaw: 0 }, local = p => v.copy(p).sub(J.pos).applyAxisAngle(w.set(0, 1, 0), -J.yaw);
  const near = () => { if (!A.root.visible || J.state !== 'park' || !P.grounded || P.slideT > 0 || P.rollT > 0) return false; const l = local(P.pos); return Math.max(Math.abs(l.x) - 1, 0) < 1.5 && l.z > -2.7 && l.z < 3.2; };
  const beside = () => { for (const [x, z] of [[1.75, .5], [-1.75, .5], [1.75, -.8], [-1.75, -.8], [2.3, .3], [-2.3, .3], [0, 3.1]]) { v.set(x, 0, z).applyAxisAngle(w.set(0, 1, 0), J.yaw).add(J.pos); if (!S.solids.some(s => { if (s.n === 'sleigh' || s.y1 < J.pos.y + .45 || s.y0 > J.pos.y + 1.7) return false; const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = v.x - s.x, dz = v.z - s.z; return Math.abs(c * dx - n * dz) < (s.r ?? s.hx) + .4 && Math.abs(n * dx + c * dz) < (s.r ?? s.hz) + .4; })) break; } v.y = S.ground(v.x, v.z); return v.clone(); };
  const to = s => { J.state = s; J.t = 0; };
  const press = () => { if (near()) { from.p.copy(P.pos); from.p.y = P.y; from.yaw = P.yaw; J.k0 = J.k; to('in'); snd.go('lever', .5); solid(false); still(false); } else if (J.state === 'up' || J.state === 'air') { J.spot = W.free(J.pos, J.yaw); to('land'); } };
  const icon = button(press); addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat) press(); });
  const key = {}, hold = {}; addEventListener('keydown', e => { key[e.code] = 1; }); addEventListener('keyup', e => { key[e.code] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
  const riding = () => J.state !== 'park', flying = () => J.state === 'up' || J.state === 'air' || J.state === 'land', wish = V(0, 0, 0), foot = { ask: M.ask, move: M.move, pose: M.pose, place: C.place, inside: C.inside, veil: C.veil };
  // ---- the thumbs
  M.ask = (i, yaw) => { if (!riding()) return foot.ask(i, yaw); i.jump = i.slide = false; i.roll = null; const R = i.R, on = R.id !== null, x = hold.x ?? i.x, y = hold.y ?? i.y, c = Math.cos(yaw), s = Math.sin(yaw), rx = hold.rx ?? R.x, ry = hold.ry ?? R.y, th = on || hold.ry !== undefined, free = J.state === 'air';
    // while it unfolds the view swings round behind it
    if (TWO && J.state === 'up' && J.t > .2 && Math.hypot(x, y) > .35) A.air.skip = 1;
    if (J.state === 'in' || J.state === 'up') i.yaw += turn(J.yaw - Math.PI + (A.air.view || 0) * .95 - yaw) * (1 - Math.exp(-3 * J.dt));
    wish.set(0, 0, 0); if (free) wish.set(x, 0, y); J.latch = free && th && (J.latch || ry < -.55); J.fire = free && (J.latch || !!key.KeyF); J.down = free && !J.fire && ((th && ry > .55) || !!key.KeyC); J.lift = free && !J.fire && !J.down && ((th && (R.age > .12 || !on) && Math.hypot(rx, ry) < .35) || !!key.Space); J.aimTo = J.latch ? -sm(ry, -.45, .85) * FLY.aim : 0; J.face = yaw + Math.PI; };
  // ---- the flight: where the thumb points, that way it goes; swings into turns, glides on when he lets go
  M.move = dt => { if (!riding()) return foot.move(dt); const v3 = J.vel; J.t += dt; J.aim = damp(J.aim, J.aimTo || 0, 7, dt); const yaw0 = J.yaw;
    if (flying()) { let vyT = 0, err = 0, tx = 0, tz = 0, k = FLY.glide;
      if (J.state === 'land') { const G = J.spot, dx = G.x - J.pos.x, dz = G.z - J.pos.z, l = Math.hypot(dx, dz), g = W.floor(G.x, G.z), h = J.pos.y - g, over = l > 1.2 && Math.abs(J.pos.x) > 2.4, up = over ? Math.max(9.6, g) : 0; err = turn(G.yaw - J.yaw); const sp = Math.min(FLY.fwd * .75, l * 1.6), go = over && J.pos.y < up - 1.2 ? 0 : 1; tx = dx / (l || 1) * sp * go; tz = dz / (l || 1) * sp * go; k = 3.2; vyT = over ? clamp((up - J.pos.y) * 1.5, -4, FLY.up) : l > .8 ? clamp((Math.max(g + 3, Math.min(J.pos.y, l * .8 + g + 2.4)) - J.pos.y) * 1.5, -4, 3) : -Math.min(FLY.down * .7, .35 + h * 1.1);
        if (h < 1.5 && l < .8 && A.state.fly.to) { A.act('fly', 0); snd.go('fold', .5); } if (h < .02 && l < .25) { J.vel.set(0, 0, 0); J.pos.y = g; if (!A.state.fly.to && A.state.fly.k <= 0) { snd.go('down', .5); to('out'); from.p.copy(beside()); from.yaw = Math.atan2(from.p.x - J.pos.x, from.p.z - J.pos.z); still(true); } } }
      else if (J.state === 'up') { const h = rise(A.state.fly.k) * FLY.start; vyT = (J.y0 + h - J.pos.y) * 6; err = 0; if (o.nap) { const e = TWO ? rise(A.state.fly.k) : sm(A.state.fly.k, .25, .5); tx = clamp(.2 - J.pos.x, -1, 1) * 1.6 * e; k = 3; } if (A.state.fly.k >= 1 && (!TWO || J.pos.y > J.y0 + 1.6)) to('air'); }
      else { err = turn(J.face - J.yaw); const c = Math.cos(J.face), s = Math.sin(J.face), m = Math.hypot(wish.x, wish.z), f = -wish.z * (wish.z < 0 ? FLY.fwd : FLY.back), d = -wish.x * FLY.side; tx = s * f + c * d; tz = c * f - s * d; if (m > .12) k = FLY.acc; vyT = J.lift ? FLY.up : J.down ? -FLY.down : 0; const E = W.edge(J.pos, tx, tz, vyT, FLY); tx = E.x; tz = E.z; vyT = E.y; }
      const yT = clamp(err * 4, -FLY.turn, FLY.turn); J.yr += (yT - J.yr) * (1 - Math.exp(-FLY.turnIn * dt)); J.yaw += J.yr * dt; const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), f0 = v3.x * fx + v3.z * fz, a = 1 - Math.exp(-k * dt); v3.x += (tx - v3.x) * a; v3.z += (tz - v3.z) * a; v3.y += (vyT - v3.y) * (1 - Math.exp(-(J.state === 'air' ? FLY.vAcc : 6) * dt)); J.pos.addScaledVector(v3, dt);
      const g = W.floor(J.pos.x, J.pos.z), lo = J.state === 'air' ? g + FLY.low : g; if (J.pos.y < lo) { J.pos.y = J.state === 'air' ? damp(J.pos.y, lo, 10, dt) : lo; if (v3.y < 0) v3.y *= Math.exp(-12 * dt); }
      // a soft bump: pushed out, a little back, a wobble and a clank
      if (J.state !== 'up') { const hit = W.push(J, dt, J.state === 'land'); if (hit > 1.6 && J.bump <= 0) { J.bump = .5; J.vb += (v3.x * fz - v3.z * fx > 0 ? -1 : 1) * Math.min(2.4, hit * .35); J.vp -= Math.min(1.2, hit * .15); snd.go('clang', Math.min(.7, hit * .08)); } } J.bump -= dt;
      const vf = v3.x * fx + v3.z * fz, vl = v3.x * fz - v3.z * fx; J.acc = damp(J.acc || 0, (vf - f0) / dt, 8, dt); J.vf = vf; const spring = (x, y, to, K, Z) => { J[y] += (K * (to - J[x]) - 2 * Math.sqrt(K) * Z * J[y]) * dt; J[x] += J[y] * dt; };
      spring('bank', 'vb', clamp(J.yr * FLY.bank * (.35 + Math.min(1, Math.abs(vf) / 6)) + vl * FLY.slip, -.55, .55), 40, .7); spring('pitch', 'vp', clamp(J.acc * .02 + vf * .008 - v3.y * .02, -FLY.tip, FLY.tip) - J.aim * .45, 40, .7); }
    else { J.bank = damp(J.bank, 0, 8, dt); J.pitch = damp(J.pitch, 0, 8, dt); J.vb = J.vp = J.yr = 0; }
    // on foot the camera and the hat look at P; now P is the sleigh
    P.vel.copy(J.vel); P.grounded = false; P.yaw = J.yaw; if (flying()) { P.pos.copy(J.pos); P.y = J.pos.y; } };
  // ---- what is drawn: sleigh, then him on its bench
  const a = V(0, 0, 0), b = V(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion(); let T0 = 0;
  M.pose = dt => { if (!riding()) return foot.pose(dt); T0 += dt; J.dt = dt; const X = A.air; X.flap = J.state === 'up' ? sm(J.vel.y, .1, 2) * .7 : J.lift ? 1 : J.state === 'land' ? sm(J.vel.y, -.5, -3) * .5 : Math.min(.35, Math.max(0, J.acc || 0) * .05); X.push = Math.min(1, Math.hypot(J.vel.x, J.vel.z) / 9 + (J.lift ? .6 : 0)); X.turn = J.yr; if (X.hear) { for (const h of X.hear) snd.go(...h); X.hear.length = 0; } X.fire = damp(X.fire, J.fire ? 1 : 0, J.fire ? 9 : 2.5, dt);
    if (J.state === 'in' && J.t >= HOP && Z && !Z.done) { to('cough'); snd.go('thud', .5); } if (J.state === 'in' && J.t >= HOP || J.state === 'cough' && Z.cough(dt)) { if (Z) Z.done = true; to('up'); J.y0 = J.pos.y; A.act('fly', 1); snd.go('unfold', .6); } orient(); A.step(dt, T0); A.root.updateMatrixWorld(true);
    let k = J.state === 'in' ? J.t / HOP : J.state === 'out' ? 1 - J.t / HOP : 1; const done = J.state === 'out' && k <= 0; k = clamp(k); const e = sm(k, 0, 1), s = sm(k, .45, .95); body.localToWorld(b.set(0, LIFT, 0)); body.getWorldQuaternion(qb); qa.setFromAxisAngle(w.set(0, 1, 0), from.yaw); a.copy(from.p); B.root.position.lerpVectors(a, b, e); B.root.position.y += Math.sin(Math.PI * k) * (.95 - .25 * k); B.root.quaternion.copy(qa).slerp(qb, e); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0);
    const stand = (1 - s) * (1 - sm(k, 0, .15)); M.D.play?.(stand, 0, 0, dt); for (const n in M.act) { M.act[n].setEffectiveWeight(n === 'float' ? (1 - s) * sm(k, 0, .15) : n === 'calm' && !M.D.on ? stand : 0); } M.act.float.time = (M.act.float.time + dt) % M.act.float.getClip().duration; sit.setEffectiveWeight(s); sit.time = (sit.time + dt) % sit.getClip().duration; M.mix.update(0);
    // he leans with it: into the turn, forward when it pushes, and looks where he aims. Hips and arms stay with the sleigh, so his hands stay on the levers
    if (k >= 1) { const h = B.bones.mixamorig_Head; q.setFromEuler(E.set(clamp(-J.aim * .35 - J.pitch * .5, -.35, .4), clamp(turn((J.face ?? J.yaw) - J.yaw) * .5 * (J.state === 'air' ? 1 : TWO ? 0 : 1), -.5, .5) + (X.look || 0) * 1.25, J.bank * .55)); h.quaternion.multiply(q); }
    if (Z) { Z.step(dt); if (k >= 1) Z.jerk(); } B.root.updateMatrixWorld(true); Z?.reins(k > .9); if (J.state === 'in' || J.state === 'out') { P.pos.copy(B.root.position); P.y = P.pos.y; }
    gun.step(dt, J, A, X); if (J.state !== 'cough') snd.air(dt, J, X); if (o.left && J.state === 'air' && (J.pos.y > 9 || J.t > 7)) { const f = o.left; o.left = null; f(); } if (done) { to('park'); solid(true); P.pos.copy(from.p); P.y = P.pos.y = S.ground(P.pos.x, P.pos.z); P.yv = 0; P.yaw = from.yaw; P.vel.set(0, 0, 0); P.grounded = true; P.air = P.jumps = 0; P.jumpBuf = 0; P.landT = 9; P.flip = null; for (const n in M.W) M.W[n] = 0; M.W.calm = 1; sit.setEffectiveWeight(0); B.root.rotation.set(0, P.yaw, 0); foot.pose(0); } };
  const E = new T.Euler(0, 0, 0, 'YXZ');
  // ---- the camera: further back and higher, held up by walls, the street's own one takes over again on foot
  const eye = V(0, 0, 0), at = V(0, 0, 0), look = V(0, 0, 0), dir = V(0, 0, 0), qo = new T.Quaternion(), po = V(0, 0, 0); let room = 1, off = V(0, 0, 0);
  C.place = (p, dt) => { const on = J.state !== 'park' && J.state !== 'out'; J.k = clamp(J.k + dt * (on ? 1 / 1.5 : -1 / 1.1)); if (J.k <= 0) { off.set(0, 0, 0); return foot.place(p, dt); } if (J.k < 1) { foot.place(p, dt); po.copy(cam.position); qo.copy(cam.quaternion); }
    off.x = damp(off.x, J.vel.x * .07, 2.5, dt); off.z = damp(off.z, J.vel.z * .07, 2.5, dt); off.y = damp(off.y, J.vel.y * .08, 3, dt); at.copy(J.pos).add(off); at.y += CAM.up; const tall = innerWidth < innerHeight, pit = clamp(C.pitch + CAM.pitch - J.aim * .35, -.12, 1.1), full = (tall ? CAM.tall : CAM.wide) + (A.air.long || 0) * 3.6, cp = Math.cos(pit); dir.set(Math.sin(C.yaw) * cp, Math.sin(pit), Math.cos(C.yaw) * cp); look.copy(at); look.y += .55;
    const free = clamp(W.ray(look, dir, full, .3) / full, CAM.near / full, 1); room = free < room ? damp(room, free, 10, dt) : damp(room, free, 2, dt); // a little to his right, so that one looks past the sack at him; the view itself is moved less than the eye
    const sd = (tall ? CAM.sideTall : CAM.side) * room; v.set(Math.cos(C.yaw), 0, -Math.sin(C.yaw)); eye.copy(look).addScaledVector(dir, full * room).addScaledVector(v, sd); look.addScaledVector(v, sd * CAM.keep); eye.y = Math.max(eye.y + (1 - room) * 1.6, S.ground(eye.x, eye.z) + .4); if (A.air.shake) { const k = A.air.shake ** 2 * .16; eye.x += (Math.random() - .5) * k; eye.y += (Math.random() - .5) * k; } cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); if (J.k < 1) { const k = J.k * J.k * (3 - 2 * J.k); cam.position.lerpVectors(po, eye, k); q2.copy(cam.quaternion); cam.quaternion.copy(qo).slerp(q2, k); } };
  C.inside = p => J.k > 0 ? false : foot.inside(p); C.veil = (p, dt) => J.k > 0 ? 0 : foot.veil(p, dt); B.shadow = r => riding() ? both(r) : own(r);
  // beside the road he takes off between wires and a pole: what stands before the lens dissolves
  const over = o.nap ? air(S) : null, seen = C.place; if (over) W.snow.visible = false; if (over) C.place = (p, dt) => { W.snow.visible = J.k > 0; const low = J.k > 0 && cam.position.y < 9; over.step(cam.position.z, low ? cam.position : null); over.fade(low ? sm(J.k, .3, 1) : 0, cam.position.distanceTo(J.pos) + 1.5); seen(p, dt); };
  const high = lighter(S, [A.root, B.root, W.snow, S.man]); let up = false;
  // presents: windows are painted after the lists are sorted
  const G = gifts(S, W, snd, cam), drop = () => { if (J.state === 'air') G.drop(J, A); }, gift = button(drop, GIFT, 96, 86); addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat) drop(); });
  const Z = o.nap ? nap(S, A, J, H, snd) : null, show = () => { if (A.root.visible) return; A.root.visible = true; light(); solid(true); orient(); still(true); };
  A.step(0, 0); if (o.hidden) A.root.visible = false; else solid(true); orient(); if (!o.hidden) still(true);
  return window.FLY = { J, A, W, hold, press, near, G, drop, FLY, CAM, gun, nap: Z, show, step(dt) { up = riding() && cam.position.y > (up ? 7.2 : 8) - (Z ? 2.6 : 0); high(up); if (!riding()) { A.air.flap = A.air.push = A.air.fire = 0; if (Z) Z.step(dt); if (!Z?.asleep) T0 += dt; A.step(Z?.asleep && A.state.lamp.k === A.state.lamp.to ? 0 : dt, T0); if (Z?.asleep) for (let k = 0; k < 3; k++) A.parts['puff' + k].visible = false; orient(); snd.air(dt, J, A.air); gun.step(dt, J, A, A.air); } icon(near() ? 1 : J.state === 'air' ? 2 : 0, dt); G.step(dt); gift(J.state !== 'air' ? 0 : G.ready(J, A) ? 2 : 1); } };
}
