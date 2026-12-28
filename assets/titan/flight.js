// THE SLEIGH IN THE FIGHT: it never stops, it swings into every turn, it goes where the left thumb points. Told by whoever is at the wheel: { x, y, boost, roll }, a person or not.
import * as T from 'three';
import { ARENA, FLY, CAM, TURRET, SWAP } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function flight(L, g) {
  const J = { state: 'air', pos: V(0, 17, 62), vel: V(), yaw: Math.PI, pitch: 0, bank: 0, v: FLY.cruise, yr: 0, vp: 0, vb: 0, kick: V(), roll: 0, rollT: 0, rollD: 1, wait: 0, spin: 0, spinV: 0, boost: 0, events: [], bump: 0, skim: 0, slope: 0 };
  const a = V(), b = V(), d = V(), u = V(); const near = (p, A, B, o) => { u.subVectors(B, A); const t = clamp(d.subVectors(p, A).dot(u) / (u.lengthSq() || 1), 0, 1); return o.copy(A).addScaledVector(u, t); };
  const knock = (x, y, z, turn = 1) => { J.kick.x += x; J.kick.y += y; J.kick.z += z; J.spinV += turn * 7; };
  const bump = (nx, ny, nz, depth, hard = 1) => { J.pos.x += nx * depth; J.pos.y += ny * depth; J.pos.z += nz * depth; const vn = J.vel.x * nx + J.vel.y * ny + J.vel.z * nz; if (vn < 0) { J.kick.x -= nx * vn * 1.25; J.kick.y -= ny * vn * 1.1; J.kick.z -= nz * vn * 1.25; const side = nx * Math.cos(J.yaw) - nz * Math.sin(J.yaw); J.yaw += clamp(side * 1.4, -.35, .35) * Math.min(1, -vn / 14); if (vn < -5 && J.bump <= 0) { J.bump = .4; J.v *= .6; J.events.push(['bump', -vn, hard]); J.vb += side * 5; } } };
  J.knock = knock;
  J.step = (dt, W) => { J.events.length = 0; J.bump -= dt; J.wait -= dt; let x = W.x, y = W.y;
    // at the edge of the town it comes about by itself in a wide curve, the thumb still counts a little
    const r = Math.hypot(J.pos.x, J.pos.z), out = sm(ARENA.r - 45, ARENA.r + 10, r), home = wrap(Math.atan2(-J.pos.x, -J.pos.z) - J.yaw); if (out > 0 && Math.abs(home) > .5) { const s = Math.abs(home) > 2.6 ? (Math.sign(J.yr) || 1) : Math.sign(home); x = x * (1 - out) - s * out * 1.15; }
    J.boost = damp(J.boost, W.boost ? 1 : 0, W.boost ? 7 : 2.4, dt); if (W.boost && !J.was) J.events.push(['boost']); J.was = W.boost;
    J.v = damp(J.v, W.boost ? FLY.boost : FLY.cruise, W.boost ? FLY.boostAcc : FLY.acc, dt);
    const most = FLY.turn + (FLY.turnBoost - FLY.turn) * J.boost, curve = Math.sign(x) * Math.abs(x) ** 1.35; J.yr = damp(J.yr, -curve * most, FLY.turnIn, dt); J.yaw = wrap(J.yaw + J.yr * dt);
    let up = -Math.sign(y) * Math.abs(y) ** 1.25 * FLY.climb; up = Math.min(up, clamp((ARENA.high - J.pos.y) * .06, -.4, 1)); const s0 = J.slope; J.slope = damp(J.slope, up, FLY.pitchIn, dt);
    // a sideways dodge, once round itself
    if (W.roll && J.wait <= 0) { J.rollT = FLY.roll.time; J.rollD = W.roll > 0 ? 1 : -1; J.wait = FLY.roll.time + FLY.roll.wait; J.events.push(['roll', J.rollD]); } let side = 0; if (J.rollT > 0) { J.rollT = Math.max(0, J.rollT - dt); const k = 1 - J.rollT / FLY.roll.time; J.roll = -J.rollD * sm(0, 1, k) * 6.2832; side = J.rollD * FLY.roll.side * Math.sin(Math.PI * Math.min(1, k * 1.1 + .05)); if (!J.rollT) J.roll = 0; }
    const cp = Math.cos(J.slope), fx = Math.sin(J.yaw), fz = Math.cos(J.yaw); J.vel.set(fx * cp * J.v - fz * side, Math.sin(J.slope) * J.v, fz * cp * J.v + fx * side).add(J.kick); J.kick.multiplyScalar(Math.exp(-2.1 * dt)); J.pos.addScaledVector(J.vel, dt);
    // roofs and snow: it is lifted over them, just so
    const f = Math.max(L.floor(J.pos.x, J.pos.z), L.floor(J.pos.x + J.vel.x * .22, J.pos.z + J.vel.z * .22) - 1) + ARENA.low; J.skim = clamp(1 - (J.pos.y - f) / 3, 0, 1); if (J.pos.y < f) { if (J.vel.y < -9 && J.bump <= 0) { J.events.push(['skim', -J.vel.y]); J.bump = .3; } J.pos.y = damp(J.pos.y, f, 16, dt); if (J.slope < 0) J.slope = damp(J.slope, .03, 12, dt); if (J.kick.y < 0) J.kick.y = 0; }
    // the giant himself, towers, steeples
    for (const c of g.caps) { near(J.pos, c.a, c.b, a); b.subVectors(J.pos, a); const l = b.length(), R = c.r + 1.5; if (l < R && l > 1e-3) { b.divideScalar(l); bump(b.x, b.y, b.z, R - l); } }
    const pillar = (x, z, R, y0, y1) => { if (J.pos.y < y0 || J.pos.y > y1) return; const dx = J.pos.x - x, dz = J.pos.z - z, l = Math.hypot(dx, dz) || 1; if (l < R) bump(dx / l, 0, dz / l, R - l, .8); }; for (const t of L.towers) if (t.state === 'up') { pillar(t.x, t.z, t.r + 1.4, t.top - .8, t.top + 7); if (t !== J.at) pillar(t.x, t.z, t.deck + 1, t.top - 1.4, t.top + .4); pillar(t.x, t.z, 4, -9, t.top - 1); } for (const t of L.steeples) if (t.state === 'up') pillar(t.x, t.z, J.pos.y > 23 ? 5 * (1 - (J.pos.y - 23) / 15) + 1 : 5, -9, 37);
    // how it lies in the air: springs, so that a knock is seen
    const sp = (n, v, to, K, z) => { J[v] += (K * (to - J[n]) - 2 * Math.sqrt(K) * z * J[v]) * dt; J[n] += J[v] * dt; }; sp('bank', 'vb', clamp(J.yr / FLY.turn, -1, 1) * FLY.bank + side * .01, 70, .62); sp('pitch', 'vp', -J.slope * .85 + J.boost * .05 - clamp((J.slope - s0) / Math.max(dt, 1e-3) * .05, -.2, .2), 60, .62); J.spinV = damp(J.spinV - J.spin * 26 * dt, 0, 2.2, dt); J.spin += J.spinV * dt; };
  return J;
}
// ---- the eye: low behind it, wide, always a little towards the giant, so that he stands in the picture without being asked for
// mode('turret'): behind the barrels, looking where they look; it goes over from the one to the other while the two climb past each other. E.tub = { at, dir } from turret.js
export function eye(cam, J, g) {
  const E = { yaw: J.yaw, pitch: 0, pos: V(), shake: 0, first: true, fov: 60, roll: 0 }, dir = V(), at = V(), to = V(), o = V(), p2 = V();
  E.now = 'wheel'; E.k = 0; E.mode = n => { E.now = n; }; E.cut = () => { E.first = true; }; E.step = (dt, t) => { const tall = clamp((1.25 - cam.aspect) / .75, 0, 1), mix = (a, b) => a + (b - a) * tall, k = E.first ? 1e3 : 1;
    to.copy(g.chest).sub(J.pos); const far = Math.hypot(to.x, to.z), bear = wrap(Math.atan2(to.x, to.z) - J.yaw), front = sm(2.95, 2.2, Math.abs(bear)), half = Math.atan(Math.tan(cam.fov * .00873) * cam.aspect), pull = Math.sign(bear) * clamp(Math.max(Math.abs(bear) - half * CAM.keep, Math.min(Math.abs(bear), .9) * CAM.pull), 0, CAM.most) * front * sm(170, 90, far); E.yaw += wrap(J.yaw + pull - E.yaw) * (1 - Math.exp(-CAM.lag * k * dt));
    // near him it looks up along him
    const high = clamp(Math.atan2(to.y, Math.max(12, far)), -.5, .75) * sm(120, 30, far) * sm(2.4, 1.6, Math.abs(bear)); E.pitch = damp(E.pitch, J.slope * .62 + high * .42, 5 * k, dt);
    const back = mix(CAM.back, CAM.backTall) + J.boost * 1.6, up = mix(CAM.up, CAM.upTall), cp = Math.cos(E.pitch); dir.set(Math.sin(E.yaw) * cp, Math.sin(E.pitch), Math.cos(E.yaw) * cp); at.copy(J.pos).addScaledVector(dir, -back); at.y += up; at.y = Math.max(at.y, 1.1); if (E.first) E.pos.copy(at); else { E.pos.addScaledVector(J.vel, dt); E.pos.lerp(at, 1 - Math.exp(-9 * dt)); } E.pos.y = Math.max(E.pos.y, .9);
    E.shake = Math.max(0, E.shake - dt * 1.7); const s = E.shake * E.shake, q = n => Math.sin(t * 43 + n * 7) * .6 + Math.sin(t * 71 + n * 3) * .4; cam.position.copy(E.pos); o.copy(J.pos).addScaledVector(dir, 22); o.y += up * .9 + mix(5.4, 8.5); if (E.tub) { E.k = clamp(E.k + (E.now === 'turret' ? dt : -dt) / SWAP.time, 0, 1); if (E.k > 0) { const e = sm(0, 1, E.k), D = E.tub.dir, back = TURRET.back * mix(1, TURRET.tall); p2.copy(E.tub.at).addScaledVector(D, -back); p2.y += mix(TURRET.up, TURRET.up * TURRET.tall); p2.y = Math.max(.9, p2.y); cam.position.lerp(p2, e); o.lerp(p2.copy(E.tub.at).addScaledVector(D, 46).setY(E.tub.at.y + D.y * 46 + .8), e); } }
    cam.up.set(0, 1, 0); cam.lookAt(o); E.roll = damp(E.roll, J.bank * .22, 5, dt); cam.rotateZ(E.roll + q(3) * s * .035); cam.rotateX(q(1) * s * .03); cam.rotateY(q(2) * s * .03);
    E.fov = damp(E.fov, mix(CAM.fov, CAM.fovTall) + J.boost * CAM.fast * (1 - E.k * .7), 4 * k, dt); cam.fov = E.fov + (mix(TURRET.fov, TURRET.fovTall) - mix(CAM.fov, CAM.fovTall)) * sm(0, 1, E.k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); E.first = false; };
  return E;
}
