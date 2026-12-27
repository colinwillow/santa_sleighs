// SHOOTING IN THE AIR HOLDS HIM UP (Colin, Dec 27: "if you jump and then hold the shoot button he should kind of hover a little bit. Maybe he slowly falls ... the shotgun physically blows him back a little bit more in the air"). How Cyanide does it (10_update.js, the shooting hang): gravity eased out, the fall drawn to a slow sink, a rise never cut, so much of it a jump.
// Whatever has a trigger: assets/weapons/arm.js says when he holds it and calls shot() for every one that leaves the barrel. Blows in the air have their own (HOVER, fight.js).
import * as T from 'three';
import { rig } from './rig.js';
// sink: metres a second he comes down while he shoots (falling freely he is at 5 to 8), for `full` seconds of a jump; over the next `fade` seconds it grows to `end` and the hang is over. grip: how fast the fall is caught, g: gravity left meanwhile, keep: seconds after the last shot it still holds, held: with the trigger down (while he fills it he falls)
// lean: radians he tips back while he hangs, kick: more with a shot; level: so much of it his chest takes back; pedal: [thigh, knee, turns a second]
export const AIRSHOT = { on: new URLSearchParams(location.search).get('airshot') !== '0', sink: 1.3, full: 1.5, fade: 1.3, end: 9, grip: 9, g: .12, keep: .12, held: .5, lean: -.10, kick: -.16, level: 1, pedal: [.36, .42, 1.5],
  // the shotgun: metres a second away from the shot, drag: how soon that is over, up = a hop, the second barrel of the same jump the same; flail = seconds his left arm paddles; heels = how far he slides on when he lands, 1 = like a shot on the ground
  buck: { back: 4, up: 3, most: 5.5, drag: 4, flail: .62, heels: .8 },
  // guns that run hot: metres a second more for every second of fire, at most
  hot: { gatling: [2.8, 1.5], belt: [4, 2.1], rifle: [1.8, 1.1], snowblower: [2.2, 1.3] },
  // one pistol, then the other: a hop each, smaller every time, and that side goes back
  fist: { up: 1.2, less: .62, side: .7, back: .5, roll: .13 } };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), sm = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);
export function airshot(S, H) {
  const { P, B } = H, A = AIRSHOT, RI = rig(B); let hung = 0, since = 9, n = 0, kick = 0, roll = 0, k = 0, phase = 0, flail = 9, blown = 0, tip = false, up = true; const way = V(), q = new T.Quaternion(), pq = new T.Quaternion(), right = V(), p = V(), bones = {}; for (const s of ['Left', 'Right']) for (const b of ['UpLeg', 'Leg']) bones[s + b] = B.bones['mixamorig_' + s + b];
  const spine = B.bones.mixamorig_Spine1 || B.bones.mixamorig_Spine; const loft = () => !P.grounded && !P.flip && !P.evade && P.rollT <= 0 && P.slideT <= 0 && !window.FIGHT?.busy && !S.sack?.up && !S.calm && !S.down && !P.lock;
  const turn = (b, a) => { b.parent.updateWorldMatrix(true, false); b.parent.matrixWorld.decompose(p, pq, way1); q.setFromAxisAngle(right, a); b.quaternion.premultiply(q.premultiply(pq.clone().invert()).multiply(pq)); }, way1 = V();
  return {
    // d = where it went, hand = 'Left' or 'Right'
    shot(id, K, d, hand) { if (!A.on || P.grounded) return; since = 0; kick = 1; const l = Math.hypot(d.x, d.z) || 1, x = -d.x / l, z = -d.z / l; if (!loft()) return;
      if (K.buck) { const F = A.buck, v = P.vel.x * x + P.vel.z * z, v1 = Math.max(v, Math.min(F.most, Math.max(0, v) + F.back)); P.vel.x += x * (v1 - v); P.vel.z += z * (v1 - v); P.vel.y = Math.max(P.vel.y, F.up * (n ? .8 : 1)); flail = 0; blown = 1; way.set(d.x / l, 0, d.z / l); n++; return true; }
      if (K.fist) { const F = A.fist, c = Math.cos(P.yaw), s = Math.sin(P.yaw), side = hand === 'Left' ? 1 : -1, w = F.less ** n; P.vel.y = Math.max(P.vel.y, Math.min(F.up, P.vel.y + F.up * 1.5 * w)); P.vel.x += x * F.back * w - c * side * F.side * w; P.vel.z += z * F.back * w + s * side * F.side * w; roll = side * F.roll; n++; return; }
      const h = A.hot[id]; if (h) { const v = P.vel.x * x + P.vel.z * z, a = Math.max(0, Math.min(h[0] * K.every, h[1] - v)); P.vel.x += x * a; P.vel.z += z * a; } },
    // held = he keeps the trigger down with something that shoots
    step(dt, held) { since += dt; kick = damp(kick, 0, 7, dt); roll = damp(roll, 0, 6, dt); flail += dt;
      if (P.grounded) { if (!up && blown > 0) { const v = -(P.vel.x * way.x + P.vel.z * way.z); if (v > -.8) window.ARM?.heels?.(way, A.buck.heels); blown = 0; } up = true; hung = n = 0; } else up = false;
      const on = A.on && loft() && since < (held ? A.held : A.keep) && P.air > .05, live = on && hung < A.full + A.fade; P.hang = 1; if (blown > 0 && flail < .8 && !P.grounded) { const f = Math.exp(-A.buck.drag * dt); P.vel.x *= f; P.vel.z *= f; }
      if (live && P.vel.y <= .4) { hung += dt; const e = sm((hung - A.full) / A.fade), v = A.sink + (A.end - A.sink) * e; P.hang = A.g + (1 - A.g) * e; if (P.vel.y < -v) P.vel.y = damp(P.vel.y, -v, A.grip, dt); }
      /* his hips tip, his chest stays level: what he holds points where he aims, not into the sky */ if (tip && Math.abs(P.tipS || 0) > .01 && loft()) { B.model.updateWorldMatrix(true, false); right.setFromMatrixColumn(B.model.matrixWorld, 0).normalize(); turn(spine, -P.tipS * A.level); B.root.updateMatrixWorld(true); }
      // how he looks: tipped back by the kick, legs hanging and pedaling
      k = damp(k, live ? 1 : 0, live ? 9 : 12, dt); if (k > .02 && loft()) { P.tip = k * (A.lean + A.kick * kick); tip = true; } else if (tip) { P.tip = 0; tip = false; }
      if (k > .02 && !P.grounded) { phase += dt * A.pedal[2] * (1 + (flail < A.buck.flail ? .8 : 0)); B.model.updateWorldMatrix(true, false); right.setFromMatrixColumn(B.model.matrixWorld, 0).normalize(); for (const [s, o] of [['Left', 0], ['Right', .5]]) { const f = (phase + o) * 6.2832; turn(bones[s + 'UpLeg'], -k * (.12 + A.pedal[0] * Math.sin(f))); turn(bones[s + 'Leg'], k * (.25 + A.pedal[1] * (1 + Math.cos(f)) * .5)); } B.root.updateMatrixWorld(true); }
      // the left arm lets go of the shotgun and paddles for balance
      if (flail < A.buck.flail && !P.grounded) { const u = flail / A.buck.flail, w = sm(u / .18) * sm((1 - u) / .3), a = u * 9.5 + .8; p.set(.86, 1.45 + .30 * Math.sin(a), .12 + .34 * Math.cos(a)).multiplyScalar(B.W.elf ? .56 : 1); B.model.localToWorld(p); RI.hand('Left', p, { k: w, at: 'wrist', free: true }); } },
    get roll() { return roll; }, info: () => ({ hung, k, n, y: P.pos.y, vy: P.vel.y }) };
}
