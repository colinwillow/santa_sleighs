// HIS COUPE FLIES. Nothing starts this yet: whether it flies is Colin's decision. To try it, with him at the wheel: DRIVE.big.take(), and down again: DRIVE.big.land(). (docs/BIGCAR.md)
// index.js leaves the car to this file while G.on. It stays open as it is on the road; the boosters are the road's own (couperun.js), J.push asks for them.
// Left thumb = that way; pushed all the way forward for a moment, or the rocket button held = the boosters push. Right thumb as in the sleigh: sideways turns, resting in the middle climbs, down sinks.
import * as T from 'three';
import { V, clamp, mix } from '../rig.js';
import { K } from '../car.js';
import { damp, sm, turn } from '../../../pieces/corner/santa/moves.js';
// heavy: slow to get going, slow to turn, leans a lot. low: how high it hovers; boost: after so many seconds of full stick
const FLY = { fwd: 11, back: 5, side: 6, up: 5, down: 6, acc: 1.3, glide: .55, vAcc: 2, turn: 1.6, turnIn: 2.8, bank: .50, slip: .035, tip: .30, low: .75, high: 38, hop: 7.5, boost: { wait: .45, fwd: 23, acc: 1.1 } };
const CAM = { wide: 17, tall: 21, up: 2.4, pitch: .42, near: 5, ahead: 3.2 };
// X: what index.js lends: S, cam, H, A, J, snow, snd, W, fling, crew, zoom, CAM, hold, carry; ready() = the land beyond the town, made when it is first needed, gives back how far it may fly
export function flight(X) {
  const { S, cam, H, J, snow, snd, W, fling, crew } = X, { P, C } = H, v = V(0, 0, 0), w = V(0, 0, 0), wish = V(0, 0, 0);
  const G = { on: false, mode: 'off', k: 0, FLY, CAM, shake: 0 }; J.vel = V(0, 0, 0); J.yr = J.aim = J.bump = 0;
  const key = {}; addEventListener('keydown', e => { key[e.code] = 1; }); addEventListener('keyup', e => { key[e.code] = 0; }); addEventListener('blur', () => { for (const n in key) key[n] = 0; });
  const kick = (a, l = 0) => { J.vp += a; J.vl += l; }, puff = (x, y, z, n, s = .08, up = 2.4) => { v.set(x * K, y * K, z * K).applyMatrix4(X.A.root.matrixWorld); fling(v.x, v.y, v.z, n, 0, up, 0, s); };
  G.take = () => { if (G.on || J.state !== 'drive' || J.out || X.A.state.open.k < 1) return false; const R = X.ready?.(); if (R) Object.assign(W.range, R); G.on = true; G.mode = 'fly'; J.air = true; G.fresh = true; J.gas = 0; J.vel.set(Math.sin(J.yaw) * J.v, FLY.hop, Math.cos(J.yaw) * J.v); J.v = 0; J.yr = 0; J.face = J.yaw; J.vp -= .5; snd.go('up', .6, 1.2); return true; };
  // he only lands where the town is
  const inside = o => { o.copy(J.pos); const B = S.box; if (B) { o.x = clamp(o.x, B.x0 + 7, B.x1 - 7); o.z = clamp(o.z, B.z0 + 7, B.z1 - 7); } return o; };
  G.land = () => { if (G.mode !== 'fly') return; G.spot = W.free(inside(w), J.yaw); G.mode = 'land'; };
  const shut = () => { G.on = false; G.mode = 'off'; G.boost = 0; J.air = J.push = false; J.v = 0; J.vel.set(0, 0, 0); J.yr = 0; snd.loop('wind', 0, 1); };
  // ---- the thumbs
  G.ask = (i, yaw) => { if (!G.on) return false; i.jump = i.slide = false; i.roll = null; const R = i.R, on = R.id !== null, hold = X.hold, x = hold.x ?? i.x, y = hold.y ?? i.y, rx = hold.rx ?? R.x, ry = hold.ry ?? R.y, th = on || hold.ry !== undefined, free = G.mode === 'fly', dt = J.dt; J.gas = 0;
    if (G.fresh) { G.fresh = false; G.stick = Math.hypot(x, y) > .3; } /* the stick that was held when he pressed does not count */ if (G.stick && Math.hypot(x, y) < .2) G.stick = false;
    if (!free) i.yaw += turn(J.yaw - Math.PI - yaw) * (1 - Math.exp(-3 * dt)); wish.set(0, 0, 0); if (free) wish.set(x, 0, y); G.sink = free && ((th && ry > .55) || !!key.KeyC); G.lift = free && !G.sink && ((th && (R.age > .12 || !on) && Math.hypot(rx, ry) < .35) || !!key.Space); J.face = yaw + Math.PI;
    G.full = free && -y > .93 ? (G.full || 0) + dt : 0; G.boost = damp(G.boost || 0, G.full > FLY.boost.wait || (free && (key.KeyQ || crew.held)) ? 1 : 0, 3, dt); const hm = free ? W.home(J.pos) : null; if (hm) { const d = turn(hm.yaw - J.face); if (!G.about || Math.abs(d) < 2) G.about = Math.sign(d) || 1; const e = Math.abs(d) < 2 ? d : G.about * Math.abs(d); if (Math.abs(e) > .25) i.yaw += clamp(e, -1, 1) * hm.k * 1.4 * dt; } else G.about = 0; return true; };
  // ---- in the air
  const spring = (a, b, to, k, z, dt) => { J[b] += (k * (to - J[a]) - 2 * Math.sqrt(k) * z * J[b]) * dt; J[a] += J[b] * dt; };
  G.move = dt => { J.t += dt; J.clock = (J.clock || 0) + dt; const s = J.vel, yaw0 = J.yaw; let pt = 0, bk = 0;
    { let ty = 0, err = 0, tx = 0, tz = 0, k = FLY.glide; const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), f0 = s.x * fx + s.z * fz;
      if (G.mode === 'land') { const L = G.spot, dx = L.x - J.pos.x, dz = L.z - J.pos.z, l = Math.hypot(dx, dz), f = snow.ground(L.x, L.z), h = J.pos.y - f, over = l > 1.2, up = over ? Math.max(l > 6 ? 9 : 0, f + 3) : 0; err = turn(L.yaw - J.yaw); const sp = Math.min(FLY.fwd * .8, l * 1.4) * (over && J.pos.y < up - 1.5 ? 0 : 1); tx = dx / (l || 1) * sp; tz = dz / (l || 1) * sp; k = 2.6; ty = over ? clamp((up - J.pos.y) * 1.4, -5, FLY.up) : -Math.min(4.6, .5 + h * 1.1); if (h < .04 && l < 1.3) { J.pos.y = f; s.set(0, 0, 0); snd.go('thud', 1, .6); snd.go('clang', .7, .7); kick(.5); puff(0, .1, 0, 30, .08, 2.2); return shut(); } }
      else { err = turn(J.face - J.yaw); const c = Math.cos(J.face), n = Math.sin(J.face), m = Math.hypot(wish.x, wish.z), B = FLY.boost, F = mix(FLY.fwd, B.fwd, G.boost), f = -wish.z * (wish.z < 0 ? F : FLY.back), d = -wish.x * FLY.side; tx = n * f + c * d; tz = c * f - n * d; if (m > .12) k = mix(FLY.acc, B.acc, G.boost); if (G.boost > .3 && !G.roar) { G.roar = true; G.shake = Math.max(G.shake, .55); J.vp -= .4; } if (G.boost < .1) G.roar = false; ty = G.lift ? FLY.up : G.sink ? -FLY.down : 0; const E = W.edge(J.pos, tx, tz, ty, { high: FLY.high }); tx = E.x; tz = E.z; ty = E.y; }
      const yT = clamp(err * 3, -FLY.turn, FLY.turn); J.yr += (yT - J.yr) * (1 - Math.exp(-FLY.turnIn * dt)); J.yaw += J.yr * dt; const a = 1 - Math.exp(-k * dt); s.x += (tx - s.x) * a; s.z += (tz - s.z) * a; s.y += (ty - s.y) * (1 - Math.exp(-FLY.vAcc * dt)); J.pos.addScaledVector(s, dt);
      const lo = Math.max(W.floor(J.pos.x, J.pos.z), snow.ground(J.pos.x, J.pos.z)) + (G.mode === 'land' ? 0 : FLY.low + Math.sin(J.clock * 2.1) * .06); if (J.pos.y < lo) { J.pos.y = damp(J.pos.y, lo, 9, dt); if (s.y < 0) s.y *= Math.exp(-10 * dt); }
      const hit = W.push(J, dt, G.mode === 'land'); if (hit > 1.6 && J.bump <= 0) { J.bump = .5; J.vl += (s.x * fz - s.z * fx > 0 ? 1 : -1) * Math.min(2, hit * .3); J.vp += Math.min(1, hit * .12); snd.go('clang', Math.min(.9, hit * .10), .7); snd.go('thud', Math.min(.9, hit * .08), .7); } J.bump -= dt;
      const vf = s.x * fx + s.z * fz, vl = s.x * fz - s.z * fx; G.acc = damp(G.acc || 0, (vf - f0) / dt, 6, dt); G.vf = vf; bk = -clamp(J.yr * FLY.bank * (.35 + Math.min(1, Math.abs(vf) / 7)) + vl * FLY.slip, -.62, .62); pt = clamp(G.acc * .018 + vf * .006 - s.y * .035 - .03, -FLY.tip, FLY.tip); }
    J.push = G.mode === 'fly' && G.boost > .25; spring('pitch', 'vp', pt, 26, .42, dt); spring('lean', 'vl', bk, 24, .5, dt); J.turn = J.yr; J.steer = damp(J.steer, clamp(turn(J.yaw - yaw0) / (dt || .016) * .5, -.6, .6), 6, dt); snd.loop('wind', Math.min(.35, s.length() * .02), .9);
    X.carry(); P.vel.copy(s); P.grounded = false; P.yaw = J.yaw; P.pos.copy(J.pos); P.y = J.pos.y; };
  G.step = dt => { G.shake = Math.max(0, G.shake - dt * 1.8); };
  // ---- the camera: far behind and above, the car ahead of it in the picture
  const eye = V(0, 0, 0), look = V(0, 0, 0), dir = V(0, 0, 0), po = V(0, 0, 0), qo = new T.Quaternion(), q2 = new T.Quaternion(), off = V(0, 0, 0); let room = 1;
  G.place = dt => { G.k = clamp(G.k + dt * (G.on ? 1 / .55 : -1 / 1.0)); if (G.k <= 0) { off.set(0, 0, 0); return; } po.copy(cam.position); qo.copy(cam.quaternion); const tall = innerWidth < innerHeight, s = J.vel; X.zoom(mix(X.CAM.zoom, 1, sm(G.k, 0, 1)));
    off.x = damp(off.x, s.x * .06, 2.2, dt); off.z = damp(off.z, s.z * .06, 2.2, dt); off.y = damp(off.y, s.y * .07, 2.6, dt); look.copy(J.pos).add(off); look.y += CAM.up; look.x += Math.sin(C.yaw + Math.PI) * CAM.ahead; look.z += Math.cos(C.yaw + Math.PI) * CAM.ahead; const pit = clamp(C.pitch + CAM.pitch, .02, 1.1), cp = Math.cos(pit), full = (tall ? CAM.tall : CAM.wide) + (G.boost || 0) * 2.5; dir.set(Math.sin(C.yaw) * cp, Math.sin(pit), Math.cos(C.yaw) * cp); const free = clamp(W.ray(look, dir, full, .3) / full, CAM.near / full, 1); room = damp(room, free, free < room ? 10 : 2, dt); eye.copy(look).addScaledVector(dir, full * room); eye.y = Math.max(eye.y + (1 - room) * 2.5, S.ground(eye.x, eye.z) + .5);
    cam.up.set(0, 1, 0); cam.position.copy(eye); cam.lookAt(look); if (G.k < 1) { const k = G.k * G.k * (3 - 2 * G.k); cam.position.lerpVectors(po, eye, k); q2.copy(cam.quaternion); cam.quaternion.copy(qo).slerp(q2, k); }
    if (G.shake > 0) { const k = G.shake ** 2 * .14; cam.position.x += (Math.random() - .5) * k; cam.position.y += (Math.random() - .5) * k; } };
  G.W = W; return G;
}
