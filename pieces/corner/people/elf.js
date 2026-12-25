// The elf: a metre fifteen, big nose, one tooth, a pencil behind his ear, and he has worked too long. He carries a present as big as himself through the street and sees nothing at all behind it.
// So he trips, or walks into Santa: the present flies ahead and rolls over, he lands flat behind it. He gets up, kicks it, the kick puts it back on its feet, he heaves it up and goes on. At the end of the road it was the wrong address: he comes back.
import * as T from 'three';
import { person, shade, wrap } from './person.js';
import { hat } from '../santa/hat.js';
import { make } from '../../../assets/kit.js';
import { addSounds, say, hum } from '../../../assets/sound.js';
export const MOVES = ['dwarf', 'carry', 'trip', 'up', 'kick', 'dis', 'sigh', 'angry', 'heave', 'hold', 'walk'], LOOPS = ['dwarf', 'carry', 'hold', 'walk'], RATE = { walk: 1.5, carry: 1.35, trip: 1.15, heave: .85 }, FAST = { trip: .14, kick: .2, carry: .25, hold: .25 };
// the way he goes, left of the middle of the road; TRIPS = seconds of carrying until his feet get mixed up, FALL = when the present leaves his hands (seconds of the clip), how far he slides, KICK = when his boot arrives and when he has had enough
const WAY = [[-1.55, -5.2], [-1.75, -12], [-1.45, -21]], TRIPS = [7, 13], FALL = [.30, .95, .42], KICK = [1.18, 1.8], STEP = .39;
// the present: how much bigger than the ones in the homes, and where its middle is from the middle between his wrists
const BIG = 1.95, HELD = [0, .235, .355], G = 9.8;
addSounds('elf', { one: { elf_thud: ['impact_thud_a_1', 'impact_thud_a_2'], elf_bell: ['pu_bell_1', 'pu_bell_2', 'pu_bell_3'] }, loop: { elf_bells: ['sl_bells_loop', 6.05] } });
// something that flies, turns over about its near edge and comes to rest on the ground again. half: half its height and half its depth; it always ends on a whole side
function box(S, A) {
  const o = A.root, [w, h, d] = A.item.size.map(v => v * BIG), spot = shade(); spot.scale.set(w * 1.5, 1, w * 1.5); S.scene.add(spot);
  const c = new T.Vector3(), v = new T.Vector3(), q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), up = new T.Vector3(); let yaw = 0, turn = 0, goal = 0, rate = 0, mode = 'held', hits = 0, wob = 0, t = 0;
  const high = a => (Math.abs(Math.cos(a)) * h + Math.abs(Math.sin(a)) * d) / 2;
  const B = { o, w, h, d, c, solid: { n: 'present', x: 0, z: 0, r: w * .52, y0: 0, y1: h }, get rests() { return mode === 'rest'; }, onland: null,
    // its middle and how it is turned; the model stands on its own bottom
    put() { q.setFromAxisAngle(X, turn + Math.sin(t * 17) * wob); o.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(q); up.set(0, -h / 2, 0).applyQuaternion(o.quaternion); o.position.copy(c).add(up); const g = S.ground(c.x, c.z); spot.position.set(c.x, g + .014, c.z); spot.visible = c.y - h / 2 < g + .35; B.solid.x = c.x; B.solid.z = c.z; B.solid.y0 = c.y - high(turn); B.solid.y1 = c.y + high(turn); },
    hold(x, y, z, a, tilt) { mode = 'held'; c.set(x, y, z); yaw = a; turn = goal = tilt; wob = 0; B.put(); },
    fly(a, ahead, high_, quarter) { mode = 'air'; yaw = a; v.set(Math.sin(a) * ahead, high_, Math.cos(a) * ahead); const now = Math.round(turn / (Math.PI / 2)); goal = (now + quarter) * Math.PI / 2; const g = S.ground(c.x, c.z), drop = c.y - g - high_ * 0, T_ = (high_ + Math.sqrt(Math.max(.1, high_ * high_ + 2 * G * Math.max(0, drop - (Math.abs(Math.cos(goal)) * h + Math.abs(Math.sin(goal)) * d) / 2)))) / G; rate = (goal - turn) / T_; hits = 0; },
    step(dt) { t += dt; wob *= Math.exp(-6 * dt); if (mode === 'rest' || mode === 'held') { if (wob > .002) B.put(); return; }
      c.addScaledVector(v, dt); v.y -= G * dt; turn = rate > 0 ? Math.min(goal, turn + rate * dt) : Math.max(goal, turn + rate * dt); const g = S.ground(c.x, c.z) + high(turn);
      if (c.y < g) { c.y = g; if (v.y < -.35 && hits < 3) { const k = -v.y; v.y *= -.28; v.x *= .5; v.z *= .5; hits++; wob = Math.min(.09, k * .03); B.onland?.(k); } else { v.y = 0; const f = Math.exp(-6 * dt); v.x *= f; v.z *= f; if (Math.abs(turn - goal) < .01 && Math.hypot(v.x, v.z) < .03) { turn = goal = goal % (Math.PI * 2); mode = 'rest'; } } }
      B.put(); } };
  S.scene.add(o); S.solids.push(B.solid); return B;
}
export async function elf(S, H, o = {}) {
  const way = o.way || WAY, A = await make('home/present', null, { wrap: 2 }); A.root.scale.setScalar(BIG); const p = await person(S, 'elf', { at: [way[0][0], S.ground(...way[0]), way[0][1]], yaw: Math.PI, loops: LOOPS, pace: STEP, rate: RATE, fast: FAST, alone: o.alone }), tail = hat(p.B), b = box(S, A), L = p.B.bones.mixamorig_LeftHand, R = p.B.bones.mixamorig_RightHand, u = new T.Vector3(), v = new T.Vector3(), f = new T.Vector3();
  let state = 'carry', to = 1, dir = 1, left = 5, done = false, calm = 0, tries = 0; p.solid.y1 = p.pos.y + 1.15; p.go('carry');
  const rnd = (x, y) => x + Math.random() * (y - x), ring = (k = .5) => say(p.B.root, 'elf_bell', k, 1.5); b.onland = k => say(b.o, 'elf_thud', Math.min(.9, .25 + k * .16), 1.15);
  // the present goes where his two hands are
  const inhands = () => { L.getWorldPosition(u); R.getWorldPosition(v); u.add(v).multiplyScalar(.5); f.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); b.hold(u.x + f.x * HELD[2], u.y + HELD[1], u.z + f.z * HELD[2], p.yaw, Math.sin(p.t * 5.2) * .012 - .03); };
  // how far ahead of him, and beside him, something is
  const seen = (x, z) => { const dx = x - p.pos.x, dz = z - p.pos.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw); return [dx * s + dz * c, dx * c - dz * s]; };
  const fall = () => { state = 'trip'; done = false; p.go('trip'); };
  return { ...p, p, box: b, fall, get state() { return state; }, step(dt) {
    const P = H.P, [ahead, beside] = seen(P.pos.x, P.pos.z), inway = !o.alone && H.B.root.visible && Math.abs(beside) < .6 && ahead > 0 && ahead < 1.25; calm -= dt;
    if (state === 'carry') { left -= dt; const [x, z] = way[to]; p.go('carry'); if (p.walk(x, z, dt, 'carry')) { if (to + dir < 0 || to + dir >= way.length) dir = -dir; to += dir; if (way.length > 2) { state = 'wait'; p.go('hold'); calm = 1.4; } } if ((left < 0 || (inway && calm < 0)) && p.w.carry > .95) fall(); }
    // the wrong house: he stands there with it, then turns round
    else if (state === 'wait') { if (calm < 0) { const [x, z] = way[to]; if (Math.abs(p.face(Math.atan2(x - p.pos.x, z - p.pos.z), dt, 1.6)) < .1) state = 'carry'; } }
    else if (state === 'trip') { if (!done && p.t > FALL[0]) { done = true; b.fly(p.yaw, 2.35, 1.4, 1); ring(.6); } if (p.t > FALL[0] && p.t < FALL[1]) { const d = FALL[2] * dt * RATE.trip / (FALL[1] - FALL[0]); p.pos.x += Math.sin(p.yaw) * d; p.pos.z += Math.cos(p.yaw) * d; } if (p.t > FALL[1] && done === true) { done = 2; say(p.B.root, 'elf_thud', .5, 1.4); ring(.5); } if (p.done) { state = 'lie'; calm = .7; } }
    else if (state === 'lie') { if (calm < 0) { state = 'up'; p.go('up'); } }
    else if (state === 'up') { if (p.done) { state = 'look'; p.go(tries++ % 2 ? 'sigh' : 'dis'); } }
    else if (state === 'look') { if (p.done || (p.now === 'dis' && p.t > 2.4)) state = 'near'; }
    // to the present: near enough for his boot, later near enough for his hands
    else if (state === 'near' || state === 'grab') { const far = (state === 'near' ? .80 : HELD[2] + .245), dx = b.c.x - p.pos.x, dz = b.c.z - p.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d > far + .08) { p.go('walk'); p.walk(b.c.x - dx / d * far, b.c.z - dz / d * far, dt); } else if (d < far - .06) { p.go('walk'); p.face(a, dt); p.pos.x -= dx / d * dt * .3; p.pos.z -= dz / d * dt * .3; } else { p.go('dwarf'); if (Math.abs(p.face(a, dt, 5)) < .06) { if (state === 'near') { state = 'kick'; done = false; p.go('kick'); p.A.kick.time = .45; } else { state = 'heave'; p.go('heave'); } } } }
    else if (state === 'kick') { if (!done && p.t > KICK[0]) { done = true; b.fly(p.yaw, 1.5, 3.3, 3); say(b.o, 'elf_thud', .8, .9); ring(.7); } if (p.t > KICK[1]) { state = 'grab0'; p.go('sigh'); } }
    else if (state === 'grab0') { if (p.t > 1.6 && b.rests) state = 'grab'; }
    else if (state === 'heave') { if (p.done) { state = 'carry'; left = rnd(...TRIPS); calm = 2.5; p.go('carry'); } }
    if (p.now === 'walk' || p.now === 'carry') hum(p.B.root, 'elf_bells', .10, 1.5);
    p.pos.y += (S.ground(p.pos.x, p.pos.z) - p.pos.y) * (1 - Math.exp(-14 * dt)); p.step(dt); if (dt > 0) tail(dt);
    if (state === 'carry' || state === 'wait' || (state === 'trip' && !done) || (state === 'heave' && p.t > .72)) inhands(); else b.step(dt); } };
}
// ?who=elf: only he and his present, close to the camera. A drag turns the picture, a tap makes him fall.
export async function show(S, H) {
  const e = await elf(S, H, { alone: 1, way: [[0, -9], [0, -4], [0, -9]] }), at = e.pos.clone(); let turn = .9, down = null; H.B.root.visible = false;
  addEventListener('pointerdown', a => { down = { x: a.clientX, x0: a.clientX, y0: a.clientY, t: a.timeStamp }; }); addEventListener('pointermove', a => { if (down) { turn -= (a.clientX - down.x) * .01; down.x = a.clientX; } }); addEventListener('pointerup', a => { if (down && a.timeStamp - down.t < 260 && Math.hypot(a.clientX - down.x0, a.clientY - down.y0) < 14 && e.state === 'carry') e.fall(); down = null; });
  return { L: [e], p: e.p, e, step(dt) { e.step(dt); H.B.root.visible = false; at.lerp(e.box.c, 0).lerp(e.pos, 1 - Math.exp(-3 * dt)); const a = innerWidth / innerHeight, d = a < 1 ? 3.4 : 4; window.CORNER?.set(at.x + Math.sin(turn) * d, at.y + .85, at.z + Math.cos(turn) * d, turn, -.09); } };
}
