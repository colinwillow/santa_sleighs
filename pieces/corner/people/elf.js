// BERNIE (sets.js; the elf who follows Santa is MURRAY, roger.js): a metre ten, heavy, big nose, one tooth, a pencil behind his ear, and he has worked too long. He carries a present as big as himself through the street and sees nothing at all behind it.
// So he trips, or walks into Santa: the present flies ahead and rolls over, he lands flat behind it. He gets up, kicks it, the kick puts it back on its feet, he heaves it up and goes on. At the end of the road it was the wrong address: he comes back.
import * as T from 'three';
import { person, shade, wrap } from './person.js';
import { pencil } from './pencil.js';
import { cover, round, reach, bump } from './hide.js';
import { hat } from '../santa/hat.js';
import { rig } from '../santa/rig.js';
import { make } from '../../../assets/kit.js';
import { addSounds, say, hum } from '../../../assets/sound.js';
import { floor as snow } from './floor.js';
export const MOVES = ['dwarf', 'carry', 'peek', 'trip', 'up', 'kick', 'dis', 'sigh', 'angry', 'heave', 'hold', 'toss', 'flee', 'cower', 'spy', 'walk', 'pockets', 'belly', 'note', 'point'], LOOPS = ['dwarf', 'carry', 'peek', 'hold', 'walk', 'pockets', 'flee', 'cower'], RATE = { flee: 1.7, peek: 1.35, toss: 1.1, walk: 1.5, carry: 1.35, trip: 1.15, heave: .85 }, FAST = { flee: .18, cower: .2, spy: .25, peek: .25, toss: .2, trip: .14, kick: .2, carry: .25, hold: .25 };
// the way he goes, left of the middle of the road; TRIPS = seconds of carrying until his feet get mixed up, FALL = when the present leaves his hands (seconds of the clip), how far he slides, KICK = when his boot arrives and when he has had enough, TOSS = when it leaves his hands, PENCIL = from when to when he has the pencil in his hand
const WAY = [[-1.55, -5.2], [-1.75, -12], [-1.45, -21]], TRIPS = [7, 13], FALL = [.30, .95, .42], KICK = [1.18, 1.8], STEP = .39, TOSS = .62, PENCIL = [.45, 4.0];
// his bad back: how he stands whenever he may. One hand wipes his brow (the clip `dwarf`), the other goes to the small of his back and he straightens up against it, slowly, twice. at: from his hips, to his left, up, forward; bend: radians backwards; long: seconds; ease: seconds until the hand is there
export const ACHE = { at: [.17, .17, -.35], bend: .17, long: 4.2, ease: .7 };
// the present: how much bigger than the ones in the homes, and where its middle is from the middle between his wrists: when he carries it from below, and when he takes hold of its sides on the ground
export const BIG = 1.95, HELD = [0, .395, .375], LOW = [0, .19, .355], G = 9.8;
// while he looks past it the present slides over to the other side on his hands: [seconds of the clip, metres to his right]
const OVER = { peek: [[0, 0], [.5, .11], [1.2, .11], [1.55, .05], [1.95, .19], [2.8, .19], [3.35, 0]], hold: [[0, 0], [.7, .18], [1.7, .18], [2.3, -.18], [3.1, -.18], [3.8, 0]] };
addSounds('elf', { one: { elf_thud: ['ms_box_1', 'ms_box_2'], elf_bell: 'fi_bells' }, loop: { elf_bells: ['sl_bells_loop', 6.05] } });
// something that flies, turns over about its near edge and comes to rest on the ground again. half: half its height and half its depth; it always ends on a whole side
// free: it is in nobody's way
export function box(S, A, free) {
  const o = A.root, [w, h, d] = A.item.size.map(v => v * BIG), spot = shade(); spot.scale.set(w * 1.5, 1, w * 1.5); S.scene.add(spot);
  const c = new T.Vector3(), v = new T.Vector3(), q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), up = new T.Vector3(); let yaw = 0, turn = 0, goal = 0, rate = 0, mode = 'held', hits = 0, wob = 0, t = 0;
  const high = a => (Math.abs(Math.cos(a)) * h + Math.abs(Math.sin(a)) * d) / 2;
  const B = { o, w, h, d, c, solid: { n: 'present', x: 0, z: 0, r: w * .52, y0: 0, y1: h }, get rests() { return mode === 'rest'; }, onland: null,
    // its middle and how it is turned; the model stands on its own bottom
    put() { q.setFromAxisAngle(X, turn + Math.sin(t * 17) * wob); o.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(q); up.set(0, -h / 2, 0).applyQuaternion(o.quaternion); o.position.copy(c).add(up); const g = snow(S, c.x, c.z); spot.position.set(c.x, g + .014, c.z); spot.visible = c.y - h / 2 < g + .35; B.solid.x = c.x; B.solid.z = c.z; B.solid.y0 = c.y - high(turn); B.solid.y1 = c.y + high(turn); },
    hold(x, y, z, a, tilt) { mode = 'held'; c.set(x, y, z); yaw = a; turn = goal = tilt; wob = 0; B.put(); },
    fly(a, ahead, high_, quarter) { mode = 'air'; yaw = a; v.set(Math.sin(a) * ahead, high_, Math.cos(a) * ahead); const now = Math.round(turn / (Math.PI / 2)); goal = (now + quarter) * Math.PI / 2; const g = snow(S, c.x, c.z), drop = c.y - g - high_ * 0, T_ = (high_ + Math.sqrt(Math.max(.1, high_ * high_ + 2 * G * Math.max(0, drop - (Math.abs(Math.cos(goal)) * h + Math.abs(Math.sin(goal)) * d) / 2)))) / G; rate = (goal - turn) / T_; hits = 0; },
    step(dt) { t += dt; wob *= Math.exp(-6 * dt); if (mode === 'rest' || mode === 'held') { if (wob > .002) B.put(); return; }
      c.addScaledVector(v, dt); v.y -= G * dt; turn = rate > 0 ? Math.min(goal, turn + rate * dt) : Math.max(goal, turn + rate * dt); if (bump(S, c, v, w / 2, h / 2)) B.onland?.(1.5); const g = snow(S, c.x, c.z) + high(turn);
      if (c.y < g) { c.y = g; if (v.y < -.35 && hits < 3) { const k = -v.y; v.y *= -.28; v.x *= .5; v.z *= .5; hits++; wob = Math.min(.09, k * .03); B.onland?.(k); } else { v.y = 0; const f = Math.exp(-6 * dt); v.x *= f; v.z *= f; if (Math.abs(turn - goal) < .01 && Math.hypot(v.x, v.z) < .03) { turn = goal = goal % (Math.PI * 2); mode = 'rest'; } } }
      B.put(); } };
  S.scene.add(o); if (!free) S.solids.push(B.solid); return B;
}
export async function elf(S, H, o = {}) {
  const way = o.way || WAY, A = await make('home/present', null, { wrap: 2 }); A.root.scale.setScalar(BIG); const p = await person(S, 'elf', { as: o.as === undefined ? 'bernie' : o.as, at: [way[0][0], S.ground(...way[0]), way[0][1]], yaw: Math.PI, loops: LOOPS, pace: { walk: STEP, carry: STEP, peek: STEP, flee: 1.58 }, rate: RATE, fast: FAST, alone: o.alone }), tail = hat(p.B), pen = pencil(S.scene, p.B.bones), b = box(S, A), L = p.B.bones.mixamorig_LeftHand, R = p.B.bones.mixamorig_RightHand, u = new T.Vector3(), v = new T.Vector3(), f = new T.Vector3();
  let ache = 0, hurt = 0; const R0 = rig(p.B), bent = new T.Quaternion(), side = new T.Vector3(), spine = p.B.bones.mixamorig_Spine, keep = new T.Quaternion(); let kept = false;
  const back = dt => { const k0 = p.now === 'dwarf' && state === 'look' ? 1 : 0; hurt = k0 ? hurt + dt : 0; ache = Math.max(0, Math.min(1, ache + (k0 && hurt < ACHE.long - ACHE.ease ? dt : -dt) / ACHE.ease)); if (ache <= 0) return; const k = sm(ache), c = Math.cos(p.yaw), s = Math.sin(p.yaw), [a, h, f0] = ACHE.at; keep.copy(spine.quaternion); kept = true;
    side.set(c, 0, -s); spine.parent.getWorldQuaternion(bent).invert(); side.applyQuaternion(bent); bent.setFromAxisAngle(side, -ACHE.bend * k * (.55 + .45 * Math.sin(hurt * 3.1 - 1.2))); spine.quaternion.premultiply(bent); p.B.root.updateMatrixWorld(true);
    u.setFromMatrixPosition(p.B.bones.mixamorig_Hips.matrixWorld); u.set(u.x + c * a + s * f0, u.y + h, u.z - s * a + c * f0); R0.hand('Left', u, { k, at: 'palm', palm: f.set(s * .9 - c * .35, 0, c * .9 + s * .35).normalize().clone(), fingers: v.set(-c * .75, -.65, s * .75).normalize().clone(), lean: 0 }); p.B.root.updateMatrixWorld(true); };
  let state = 'carry', to = 1, dir = 1, left = 5, done = false, calm = 0, tries = 0, next = 2.5; p.solid.y1 = p.pos.y + 1.15; p.go('carry');
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, rnd = (x, y) => x + Math.random() * (y - x), ring = (k = .5) => say(p.B.root, 'elf_bell', k, 1.5); b.onland = k => say(b.o, 'elf_thud', Math.min(.9, .25 + k * .16), 1.15);
  // the present goes where his two hands are
  const at = new T.Vector3(...HELD), inhands = () => { const k = state === 'heave' ? sm((p.t - .95) / .75) : 1; let out = 0; for (const n in OVER) { const L = OVER[n], t = p.A[n].time, i = L.findIndex(x => x[0] > t); if (p.w[n] > 0 && i > 0) out += p.w[n] * (L[i - 1][1] + (L[i][1] - L[i - 1][1]) * sm((t - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); } at.fromArray(LOW).lerp(v.fromArray(HELD), k); L.getWorldPosition(u); R.getWorldPosition(v); u.add(v).multiplyScalar(.5); f.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); b.hold(u.x + f.x * at.z - f.z * out, u.y + at.y, u.z + f.z * at.z + f.x * out, p.yaw, (Math.sin(p.t * 5.2) * .012 - .05) * k); };
  // how far ahead of him, and beside him, something is
  const seen = (x, z) => { const dx = x - p.pos.x, dz = z - p.pos.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw); return [dx * s + dz * c, dx * c - dz * s]; };
  const fall = () => { state = 'trip'; done = false; p.go('trip'); };
  // he throws it at somebody (toss(x, z): there; for the night fight, nothing calls it yet), runs for it with his arms in the air, hides behind the nearest car with his hat over his ears, leans out twice to see whether it is over, and fetches the present again.
  // flee(x, z): only that, without a throw, from wherever he is on his feet. again(): it is not over yet, he stays down. at.hidden = he sits behind the car
  let danger = null, way2 = null, look = 0, looks = 0, detour = []; const toss = (x, z) => { if (state !== 'carry' && state !== 'wait') return false; state = 'toss'; done = false; danger = x === undefined ? null : [x, z]; p.go('toss'); return true; };
  const run = () => { const d = danger || [p.pos.x + Math.sin(p.yaw) * 5, p.pos.z + Math.cos(p.yaw) * 5], c = cover(S, p.pos.x, p.pos.z, ...d); if (!c) { state = 'look'; p.go('pockets'); return false; } danger = d; way2 = c.way; look = c.yaw; looks = 0; state = 'flee'; ring(.6); return true; };
  const flee = (x, z) => { if (!['look', 'near', 'grab', 'grab0', 'back'].includes(state)) return false; danger = x === undefined ? null : [x, z]; return run(); }, again = () => { looks = 0; };
  // along the way, corner after corner; true = there
  const along = (dt, n) => { if (way2.length && p.walk(way2[0][0], way2[0][1], dt, n)) way2.shift(); else if (way2.length > 1 && Math.hypot(way2[0][0] - p.pos.x, way2[0][1] - p.pos.z) < .3) way2.shift(); return !way2.length; };
  return { ...p, p, box: b, fall, toss, flee, again, get hidden() { return state === 'hide' || state === 'spy'; }, get state() { return state; }, step(dt) {
    const P = H.P, [ahead, beside] = seen(P.pos.x, P.pos.z), inway = !o.alone && H.B.root.visible && Math.abs(beside) < .6 && ahead > 0 && ahead < 1.25; calm -= dt;
    if (state === 'carry') { left -= dt; next -= dt; const [x, z] = detour[0] || way[to], one = p.len('carry');
      if (p.now === 'carry' && next < 0 && left > 3.2 && p.w.carry > .95) { p.go('peek'); p.A.peek.time = p.A.carry.time; } else if (p.now === 'peek' && p.t > 2.95 * one) { p.go('carry'); p.A.carry.time = p.A.peek.time % one; next = rnd(2, 5); } else if (p.now !== 'peek') p.go('carry');
      if (p.walk(x, z, dt, 'carry', 'peek')) { if (detour.length) detour.shift(); else { if (to + dir < 0 || to + dir >= way.length) dir = -dir; to += dir; if (way.length > 2) { state = 'wait'; p.go('hold'); p.A.hold.time = 0; calm = 3.7; } } } if ((left < 0 || (inway && calm < 0)) && p.w.carry + p.w.peek > .95) fall(); }
    // the wrong house: he stands there with it, then turns round
    else if (state === 'wait') { if (calm < 0) { const [x, z] = way[to]; if (Math.abs(p.face(Math.atan2(x - p.pos.x, z - p.pos.z), dt, 1.6)) < .1) state = 'carry'; } }
    else if (state === 'trip') { if (!done && p.t > FALL[0]) { done = true; b.fly(p.yaw, 2.35, 1.4, 1); ring(.6); } if (p.t > FALL[0] && p.t < FALL[1]) { const d = FALL[2] * dt * RATE.trip / (FALL[1] - FALL[0]); p.pos.x += Math.sin(p.yaw) * d; p.pos.z += Math.cos(p.yaw) * d; } if (p.t > FALL[1] && done === true) { done = 2; say(p.B.root, 'elf_thud', .5, 1.4); ring(.5); } if (p.done) { state = 'lie'; calm = .7; } }
    else if (state === 'toss') { if (!done && danger) p.face(Math.atan2(danger[0] - p.pos.x, danger[1] - p.pos.z), dt, 7); if (!done && p.t > TOSS) { done = true; b.fly(p.yaw, 5.2, 2.4, 2); ring(.6); } if (done && p.t > 1.0) run(); }
    else if (state === 'flee') { p.go('flee'); if (along(dt, 'flee')) { state = 'hide'; p.go('cower'); calm = 2.4; } }
    else if (state === 'hide') { p.face(look, dt, 6); if (calm < 0) { if (looks < 2) { looks++; state = 'spy'; p.go('spy'); } else { state = 'back'; way2 = null; } } }
    else if (state === 'spy') { if (p.done) { state = 'hide'; p.go('cower'); calm = looks < 2 ? 1.3 : .5; } }
    else if (state === 'back') { if (!way2) way2 = reach(S, p.pos.x, p.pos.z, b.c.x, b.c.z, 1.1); p.go('walk'); if (along(dt, 'walk')) state = 'near'; }
    else if (state === 'lie') { if (calm < 0) { state = 'up'; p.go('up'); } }
    else if (state === 'up') { if (p.done) { state = 'look'; p.go(['dwarf', 'dis', 'dwarf', 'sigh', 'dwarf', 'belly'][tries++ % 6]); } }
    else if (state === 'look') { if (p.done || ((p.now === 'dis' || p.now === 'pockets') && p.t > 2.4) || (p.now === 'dwarf' && hurt > ACHE.long)) state = 'near'; }
    // to the present: near enough for his boot, later near enough for his hands
    else if (state === 'near' || state === 'grab') { const far = (state === 'near' ? .80 : LOW[2] + .245), dx = b.c.x - p.pos.x, dz = b.c.z - p.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d > far + .08) { p.go('walk'); p.walk(b.c.x - dx / d * far, b.c.z - dz / d * far, dt); } else if (d < far - .06) { p.go('walk'); p.face(a, dt); p.pos.x -= dx / d * dt * .3; p.pos.z -= dz / d * dt * .3; } else { p.go('dwarf'); if (Math.abs(p.face(a, dt, 5)) < .06) { if (state === 'near') { state = 'kick'; done = false; p.go('kick'); p.A.kick.time = .45; } else { state = 'heave'; p.go('heave'); } } } }
    else if (state === 'kick') { if (!done && p.t > KICK[0]) { done = true; b.fly(p.yaw, 1.5, 3.3, 3); say(b.o, 'elf_thud', .8, .9); ring(.7); } if (p.t > KICK[1]) { state = 'grab0'; p.go(tries % 2 ? 'note' : 'sigh'); } }
    else if (state === 'grab0') { if ((p.now === 'note' ? p.done : p.t > 1.6) && b.rests) state = 'grab'; }
    else if (state === 'heave') { if (p.done) { state = 'carry'; left = rnd(...TRIPS); calm = 2.5; p.go('carry'); detour = (round(S, p.pos.x, p.pos.z, ...way[to]) || []).slice(0, -1); } }
    if (['walk', 'carry', 'peek', 'flee'].includes(p.now)) hum(p.B.root, 'elf_bells', .10, 1.5);
    p.pos.y += (snow(S, p.pos.x, p.pos.z) - p.pos.y) * (1 - Math.exp(-14 * dt)); if (kept) { spine.quaternion.copy(keep); kept = false; } p.step(dt); back(dt); if (dt > 0) tail(dt); pen(p.now === 'note' && p.t > PENCIL[0] && p.t < PENCIL[1]);
    if (state === 'carry' || state === 'wait' || ((state === 'trip' || state === 'toss') && !done) || (state === 'heave' && p.t > .72)) inhands(); else b.step(dt); } };
}
// ?who=elf: only he and his present, close to the camera. A drag turns the picture, a tap makes him fall.
export async function show(S, H) {
  const e = await elf(S, H, { alone: 1, way: [[0, -9], [0, -4], [0, -9]] }), at = e.pos.clone(); let turn = .9, down = null; H.B.root.visible = false;
  addEventListener('pointerdown', a => { down = { x: a.clientX, x0: a.clientX, y0: a.clientY, t: a.timeStamp }; }); addEventListener('pointermove', a => { if (down) { turn -= (a.clientX - down.x) * .01; down.x = a.clientX; } }); addEventListener('pointerup', a => { if (down && a.timeStamp - down.t < 260 && Math.hypot(a.clientX - down.x0, a.clientY - down.y0) < 14 && e.state === 'carry') e.fall(); down = null; });
  return { L: [e], p: e.p, e, step(dt) { e.step(dt); H.B.root.visible = false; at.lerp(e.box.c, 0).lerp(e.pos, 1 - Math.exp(-3 * dt)); const a = innerWidth / innerHeight, d = a < 1 ? 3.4 : 4; window.CORNER?.set(at.x + Math.sin(turn) * d, at.y + .85, at.z + Math.cos(turn) * d, turn, -.09); } };
}
