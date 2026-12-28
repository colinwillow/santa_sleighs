// HOW A CAR TAKES THE COUNTRY: hills pull at it, it flies off a crest and lands on its springs, ice lets it slide. The cars themselves (assets/cars/drive) know only flat ground: this comes after their own step and changes nothing in their files.
//   const R = hills(A, snd);  R.move(J, D, dt, before) after J has moved by itself; R.look(cam, J, dt) after the camera stands
import * as T from 'three';
import { clamp } from './area.js';
// G: how heavy it falls; pull: how much of a slope it feels; off: metres in the air before it counts as flying; hard: from so many m/s down on the landing is heard; ice: how much of a turn goes on straight, how soon that ends, how much quicker it swings round; tilt: how much of a slope the camera leans with; calm: from this speed on the wheel answers less, by so much for each m/s
export const HILLS = { G: 13, pull: 7.2, off: .10, hard: 2.2, ice: [1.05, .55, .75], most: 7, tilt: .75, calm: [6, .16], near: .8, side: .5 };
export function hills(A, snd) {
  const o = {}, X = { air: 0, vy: 0, g0: null, J: null, sl: 0, slope: 0, tilt: 0, land: 0, ice: 0, top: 0 }, v = new T.Vector3(), ax = new T.Vector3(), q = new T.Quaternion();
  // the ground under its four wheels, and how it leans
  const under = (J, D) => { const c = Math.cos(J.yaw), n = Math.sin(J.yaw), z1 = D.rear + D.base, g = (x, z) => A.at(J.pos.x + c * x + n * z, J.pos.z - n * x + c * z, J.pos.y + .5, o).y, a = g(.9, z1), e = g(-.9, z1), f = g(.9, D.rear), h = g(-.9, D.rear); X.slope = (a + e - f - h) / 2 / D.base; /* two wheels over an edge are no hill */ if (Math.abs(X.slope) > 2) X.slope = 0; X.side = (a + f - e - h) / 2 / 1.8; A.at(J.pos.x, J.pos.z, J.pos.y + .5, o); return (a + e + f + h) / 4; };
  X.move = (J, D, dt, was) => {
    if (X.J !== J) { X.J = J; X.air = 0; X.vy = 0; X.sl = 0; X.g0 = null; } if (J.air) { X.g0 = null; X.air = 0; X.vy = 0; X.y = J.pos.y; return; }
    // a wall of rock before it, or a bank it flies against: it stays out
    const h1 = A.hill(J.pos.x, J.pos.z), h0 = A.hill(was.x, was.z), way = Math.hypot(J.pos.x - was.x, J.pos.z - was.z) || 1e-4; if (h1 > was.y + .9 && (h1 - h0) / way > 1.5 || X.air > .1 && h1 > was.y + .6) { J.pos.x = was.x; J.pos.z = was.z; J.v *= -.25; X.sl = 0; if (!J.hitAt || J.clock > J.hitAt) { J.hitAt = J.clock + .5; snd?.go('thud', .8, .8); J.vp += .4; } }
    J.pos.y = was.y; const g = under(J, D), y0 = was.y; X.road = o.r; X.i = o.i; X.kind = o.kind; X.ice = o.ice;
    if (X.g0 === null) { X.g0 = g; X.y = y0; } const vg = X.air > .05 ? clamp(X.slope * J.v, -6, 6) : clamp((g - X.g0) / dt, -14, 9); X.g0 = g; let y = X.y + X.vy * dt - HILLS.G * dt * dt / 2; X.vy -= HILLS.G * dt;
    if (y <= g + .004) { const hit = vg - X.vy; if (X.air > .16) { X.landed = hit; if (hit > HILLS.hard) { J.vp += Math.min(1.5, hit * .11); J.vl += (Math.random() - .5) * hit * .05; snd?.go('thud', Math.min(1, .3 + hit * .06), .8); snd?.go('snow', Math.min(.9, .2 + hit * .06), .85); if (hit > 7) snd?.go('clang', .4, .7); } } y = Math.max(g - .5, y + (g - y) * (1 - Math.exp(-26 * dt))); X.vy = vg; X.air = 0; } else { if (y - g > HILLS.off) X.air += dt; else X.air = Math.min(X.air, .05); }
    J.pos.y = X.y = y;
    const fx = Math.sin(J.yaw), fz = Math.cos(J.yaw), free = X.air > .05;
    if (free) { J.v = was.v; J.pitch += (clamp(-Math.atan2(X.vy, Math.max(4, Math.abs(J.v))) * .55, -.3, .35) - J.pitch) * (1 - Math.exp(-2.2 * dt)); J.vp *= Math.exp(-3 * dt); }
    else { /* slow and no gas: the brake holds it */ if (J.gas && !J.out || Math.abs(J.v) > .9 || Math.abs(X.slope) > .3) J.v -= Math.sign(X.slope) * (Math.min(1.4, Math.abs(X.slope)) * HILLS.pull + Math.max(0, Math.abs(X.slope) - .6) * 30) * dt; /* much too steep to the side: it slides down */ const s = Math.max(0, Math.abs(X.side) - HILLS.side) * Math.sign(X.side); if (s) { J.pos.x -= fz * s * 4 * dt; J.pos.z += fx * s * 4 * dt; } }
    // ice: it swings round quicker than it changes its way
    const [slide, soon, swing] = HILLS.ice, yr = J.turn || 0; if (X.ice && !free) { X.sl = clamp(X.sl - yr * J.v * slide * dt, -HILLS.most, HILLS.most) * Math.exp(-soon * dt); J.yaw += yr * swing * dt; } else X.sl *= Math.exp(-(free ? .2 : 6) * dt); if (Math.abs(X.sl) > .02) { J.pos.x += fz * X.sl * dt; J.pos.z -= fx * X.sl * dt; }
    // a ramp that ends in the air: whoever keeps the gas down gets there fast enough
    const K = o.kind, r = o.r; if (K?.push && r?.gap && (J.pull || 0) > .3) { const d = (r.gap[0] - o.i) * 2, [tx, tz] = r.T[o.i]; if (d > -1 && d < 46 && fx * tx + fz * tz > .8 && J.v < K.push) J.v = Math.min(K.push, Math.max(J.v, was.v) + 6 * dt); } };
  // parked it leans as the ground does
  X.stand = (J, D, root) => { const s0 = X.slope, s1 = X.side; J.pos.y = under(J, D); J.pitch = -Math.atan(X.slope); J.lean = Math.atan(X.side); root.position.y = J.pos.y + (D.lift || 0); root.rotation.set(J.pitch, J.yaw, J.lean); X.slope = s0; X.side = s1; };
  X.wheel = J => 1 / (1 + Math.max(0, Math.abs(J.v) - HILLS.calm[0]) * HILLS.calm[1]);
  // the camera leans with the hill and never goes into it
  X.look = (cam, J, dt, on) => { const to = on ? clamp(Math.atan(X.slope || 0), -.32, .32) * HILLS.tilt : 0; X.tilt += (to - X.tilt) * (1 - Math.exp(-2.6 * dt)); if (!J) return; if (Math.abs(X.tilt) > .002) { v.copy(cam.position).sub(J.pos); ax.set(1, 0, 0).applyQuaternion(cam.quaternion); /* seen along the car or against it */ const dir = -(v.x * Math.sin(J.yaw) + v.z * Math.cos(J.yaw)) / (Math.hypot(v.x, v.z) || 1); q.setFromAxisAngle(ax, X.tilt * dir); v.applyQuaternion(q); cam.position.copy(J.pos).add(v); cam.quaternion.premultiply(q); }
    const g = A.at(cam.position.x, cam.position.z, cam.position.y, o).y + HILLS.near; if (cam.position.y < g) cam.position.y = g; };
  return X;
}
