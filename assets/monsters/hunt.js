// street.html?hunt=present (or snowman, nutcracker, tree, snake, or any other name from index.js): one monster in the real street, alive.
// It sleeps where a harmless thing would stand, wakes when Santa comes near, comes after him, shows its blow long before it lands, can be hit, falls apart.
// Until the weapons are in: a tap on it (or E) = Santa throws his belly at it; sliding into it and jumping on it hurt it too. Rolling away saves him.
// A stream of small hits (power under 1) pushes it back but lets it flinch only now and then.
// Being hit, agreed with the weapons: S.foes holds { pos, r, h, alive, hit(power, point, dir) }, all in the world's metres; hit gives back true when it counted. With ?arm= the tap belongs to the weapons.
import * as T from 'three';
import { bakeShadow, U } from '../../pieces/corner/look.js';
import { make, place, among } from '../kit.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { clamp, smooth } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// at: where it sleeps, more than one = the next time somewhere else. wake: how near. past: wakes only when he has gone by. v, turn: what `drive` gets. from: begins its blow at this distance. front, reach: where the blow lands and how wide. knock: how hard. hp: ordinary hits. dark: its shadow. skip: seconds of waking up left out. quick: how much faster it wakes than on the shelf. cam, look: the camera steps back and up this much while it is awake
export const KINDS = {
  present: { quick: 1.35, at: [[-1.7, -13.2, .5], [1.5, -24, -.5], [-1.4, -33, .3], [1.2, -8, -.6]], wake: 3.4, v: 2.5, turn: 4.2, from: 1.75, front: .75, reach: .85, knock: 8, hp: 3, r: .5, h: 1.05, dark: [.75, .62] },
  snowman: { man: 1, at: [[-2.1, -12.5, .6]], wake: 9, past: 1.2, skip: 1.2, v: 1.5, turn: 1.5, from: 3.3, front: 2.5, reach: 1.25, knock: 13, hp: 6, r: 1.15, h: 5, dark: [1.7, 1.5], tough: 1, cam: 2.2, look: .75 },
  nutcracker: { at: [[-1.9, -13, .6], [1.6, -25, -.6]], wake: 3.8, v: 1.9, turn: 2.6, from: 2.05, front: .95, reach: .95, knock: 10, hp: 5, r: .65, h: 3, dark: [.85, .75] },
  tree: { at: [[-1.8, -13.5, .5], [1.5, -25, -.5]], wake: 3.6, v: 1.75, turn: 2.2, from: 2.3, front: 1.55, reach: 1.05, knock: 10, hp: 6, r: .8, h: 3.4, dark: [1.35, 1.25] },
  snake: { at: [[-1.7, -13, .5], [1.4, -24, -.5]], wake: 3.2, v: 1.5, turn: 2.6, from: 1.7, front: 1.1, reach: .8, knock: 7, hp: 3, r: .4, h: .9, dark: [.8, .7] },
  puffer: { at: [[-3.3, -9.2, .5], [1.5, -24, -.5]], quick: 1.15, wake: 4, v: 1.7, turn: 2.4, from: 2.3, front: 1.35, reach: 1.15, knock: 14, hp: 5, r: .85, h: 2.7, dark: [1.05, .95] },
};
export async function hunt(S, r, cam, H, q) {
  const id = /^[a-z]/.test(q.get('hunt')) ? q.get('hunt') : 'present', K = KINDS[id.split('_')[0]] || KINDS.present, A = await make('monsters/' + id), b = A.beast, P = H.P, z = A.root.scale.x, armed = q.has('arm'), R = Math.random, spots = K.at.slice(); let spot = 0;
  // the snowman takes the place of the one everybody knows
  if (K.man && S.man) { const m = S.man, i = S.solids.findIndex(s => s.n === 'snowman'); if (i >= 0) S.solids.splice(i, 1); m.visible = false; spots[0] = [m.position.x, m.position.z, m.rotation.y]; }
  place(S, A, ...spots[0]); const body = S.solids.at(-1); b.setState('asleep');
  const pos = V(), at = V(), to = V(), d = V(), kick = V(), c = Math.cos, n = Math.sin, foe = { id, pos, r: K.r * z, h: K.h * z, alive: true, hit }; (S.foes ||= []).push(foe);
  // his own flat shadow while it moves; asleep and in pieces it lies in the shadow of the street
  const dark = new T.Mesh(new T.CircleGeometry(1, 22), new T.MeshBasicMaterial({ color: new T.Color().setRGB(.5, .62, .62), blending: T.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); dark.geometry.rotateX(-Math.PI / 2); dark.userData.noShadow = true; dark.visible = false; dark.renderOrder = 1; S.scene.add(dark);
  const rt = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: Object.assign(new T.DepthTexture(2048, 2048, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const bake = on => { const v = H.B.root.visible, old = U.uSs.value; H.B.root.visible = false; A.root.visible = on; dark.visible = false; U.rt = rt; U.uSh.value = null; S.scene.updateMatrixWorld(true); bakeShadow(r, S.scene); H.B.root.visible = v; A.root.visible = true; dark.visible = !on; U.uSs.value = old; }; bake(true);
  const far0 = CAM.dist, look0 = CAM.look; let wide = 0, t = 0, rest = 0, hurtT = 9, flinch = 9, hp = K.hp, bit = false, bump = 0, still = 0, side = 0, sideT = 0, lx = 0, lz = 0, down = null, skip = false, laid = false, seen = 9;
  const world = () => { const y = A.root.rotation.y; pos.set(A.root.position.x + (b.pos.x * c(y) + b.pos.z * n(y)) * z, 0, A.root.position.z + (b.pos.z * c(y) - b.pos.x * n(y)) * z); pos.y = S.ground(pos.x, pos.z); return pos; };
  // shifts it in the world; planted feet stay unless `feet`
  const shift = (x, w, feet) => { const y = A.root.rotation.y, lx2 = (x * c(y) - w * n(y)) / z, lz2 = (x * n(y) + w * c(y)) / z; b.pos.x += lx2; b.pos.z += lz2; if (feet) for (const f of b.feet || []) for (const k of ['p', 'from', 'to']) if (f[k]) { f[k].x += lx2; f[k].z += lz2; } };
  // out of walls, cars and poles
  function clear() { for (let k = 0; k < 3; k++) for (const s of S.solids) { if (s === body || s.y1 < pos.y + .35 || s.y0 > pos.y + foe.h * .7) continue; const C = c(s.yaw || 0), N = n(s.yaw || 0), dx = pos.x - s.x, dz = pos.z - s.z; let x, w; if (s.r != null) { const l = Math.hypot(dx, dz) || 1e-4, m = s.r + foe.r - l; if (m <= 0) continue; x = dx / l * m; w = dz / l * m; } else { const u = C * dx - N * dz, v = N * dx + C * dz, qx = clamp(u, -s.hx, s.hx), qz = clamp(v, -s.hz, s.hz); let ax = u - qx, az = v - qz, l = Math.hypot(ax, az), m; if (l > 1e-5) { m = foe.r - l; ax /= l; az /= l; } else { const e = s.hx - Math.abs(u), f = s.hz - Math.abs(v); if (e < f) { ax = Math.sign(u) || 1; az = 0; m = e + foe.r; } else { ax = 0; az = Math.sign(v) || 1; m = f + foe.r; } } if (m <= 0) continue; x = (C * ax + N * az) * m; w = (-N * ax + C * az) * m; } shift(x, w); world(); } }
  function hit(power = 1, point, dir) { if (!foe.alive || (K.tough && b.state === 'wake')) return false; if (dir) d.copy(dir).setY(0); else d.subVectors(pos, P.pos).setY(0); d.normalize(); hp -= power; if (b.state === 'asleep' || b.state === 'wake') { if (b.state === 'wake') b.up(); laid = true; bake(false); } kick.addScaledVector(d, (K.tough ? .8 : 3.2) * Math.min(2, power)).clampLength(0, 5); const deep = power >= 1 ? flinch > .5 : flinch > 1.6; if (deep) rest = .35 + R() * .3;
    if (hp <= 0) { foe.alive = false; b.setState('dead'); const i = S.solids.indexOf(body); if (i >= 0) S.solids.splice(i, 1); seen = 0; } else if (deep && !(K.tough && b.state === 'attack')) { b.setState('hit'); flinch = 0; } hurtT = 0; return true; }
  // its blow meets Santa: he is thrown back, tumbling
  function bite() { d.subVectors(P.pos, pos).setY(0); if (d.lengthSq() < .01) d.set(n(b.yaw), 0, c(b.yaw)); d.normalize(); P.vel.set(d.x * K.knock, 4.6, d.z * K.knock); P.grounded = false; P.air = .13; P.jumps = 1; P.slideT = P.rollT = 0; P.frollT = .9; P.yaw = Math.atan2(-d.x, -d.z); S.hurt?.(1, pos, d); }
  const near = () => foe.alive && Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z) < foe.r + 1.9;
  const belly = () => { d.subVectors(pos, P.pos).setY(0).normalize(); P.yaw = Math.atan2(d.x, d.z); P.vel.set(d.x * 7.5, 3.4, d.z * 7.5); P.grounded = false; P.air = .13; P.jumps = 1; P.jumpT = 0; bump = .45; };
  if (!armed) { const ray = new T.Raycaster(); addEventListener('pointerdown', e => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; }, true);
    addEventListener('pointerup', e => { if (!down || down.id !== e.pointerId || e.timeStamp - down.t > 260 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14 || !near()) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); at.copy(pos).setY(pos.y + foe.h * .5); if (ray.ray.distanceToPoint(at) < Math.max(foe.r, foe.h * .5) + .3) { belly(); skip = true; } }, true);
    addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && near()) belly(); }); }
  function mind(dt) { const y = A.root.rotation.y + b.yaw; d.subVectors(P.pos, pos); const high = P.pos.y - pos.y, D = Math.hypot(d.x, d.z), turn = wrap(Math.atan2(d.x, d.z) - y), s = b.state;
    // eyes on him
    { const g = A.root.rotation.y, x = P.pos.x - A.root.position.x, w = P.pos.z - A.root.position.z; if (s === 'asleep' || (s === 'wake' && b.t < 4)) A.aimAt(); else A.aimAt((x * c(g) - w * n(g)) / z, (P.pos.y + 1.1 - A.root.position.y) / z, (x * n(g) + w * c(g)) / z); }
    if (s === 'asleep') { if (D < K.wake && (!K.past || P.pos.z < pos.z - K.past)) { b.setState('wake'); if (K.skip) b.t = K.skip; laid = true; bake(false); } return; }
    if (s === 'wake' || s === 'hit' || s === 'dead') return;
    if (s === 'attack') { if (!A.hot && !bit && b.t < .9) b.yaw += clamp(turn, -1, 1) * 1.1 * dt; if (A.hot && !bit) { at.set(pos.x + n(y) * K.front * z, 0, pos.z + c(y) * K.front * z); if (Math.hypot(P.pos.x - at.x, P.pos.z - at.z) < K.reach * z + .3 && high < foe.h && P.rollT <= 0) { bit = true; bite(); } } return; }
    rest -= dt; if (D < K.from * z && Math.abs(turn) < .4 && rest <= 0 && high < foe.h + .4) { bit = false; A.drive(); b.setState('attack'); rest = .7 + R() * .8; return; }
    const close = D < K.from * z * .8; if (close && Math.abs(turn) < .3) { if (s !== 'stand') { A.drive(); b.setState('stand'); } return; }
    // stuck on something: a few steps to the side
    still += dt; if (still > .8) { if (s === 'go' && !close && Math.hypot(pos.x - lx, pos.z - lz) < .22 && b.t > .8) { side = side ? -side : R() < .5 ? 1 : -1; sideT = .9; } still = 0; lx = pos.x; lz = pos.z; } sideT -= dt;
    if (s !== 'go') b.setState('go'); const go = close ? .15 : Math.max(.15, c(clamp(turn, -1.5, 1.5))); A.drive(sideT > 0 ? side * 1.1 : 0, K.v * go * (sideT > 0 ? .4 : 1), clamp(turn * 3, -K.turn, K.turn)); }
  // Santa's own body as the weapon: belly, slide, or from above
  function blows(dt) { bump -= dt; if (!foe.alive || armed) return; const dx = pos.x - P.pos.x, dz = pos.z - P.pos.z, D = Math.hypot(dx, dz) || 1e-4, gap = D - foe.r - .32, to2 = (P.vel.x * dx + P.vel.z * dz) / D, high = P.pos.y - pos.y;
    if (high > foe.h * .55 && P.vel.y < -3 && gap < .05 && high < foe.h + .35) { if (hit(1)) { P.vel.y = 9.5; P.grounded = false; P.jumps = 1; P.air = .13; P.pos.y += .05; } return; }
    if (gap < .16 && hurtT > .35 && (bump > 0 || (P.slideT > 0 && to2 > 2)) && high < foe.h) { d.set(dx / D, 0, dz / D); if (hit(1, null, d)) { bump = 0; P.slideT = 0; P.vel.set(-dx / D * 4.5, 3, -dz / D * 4.5); P.grounded = false; P.air = .13; P.jumps = 1; } } }
  // when he has gone away from the pieces, a new one stands somewhere else
  function again(dt) { seen += dt; const D = Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z); at.copy(pos).setY(1).project(cam); if (foe.alive || seen < 8 || D < 9 || (Math.abs(at.x) < 1.2 && at.z < 1)) return; const far = spots.map((s, i) => [i, Math.hypot(s[0] - P.pos.x, s[1] - P.pos.z)]).filter(s => s[1] > 8); if (!far.length) return; const s = spots[spot = far[R() * far.length | 0][0]]; A.root.position.set(s[0], S.ground(s[0], s[1]), s[1]); A.root.rotation.y = s[2]; b.setState('asleep'); A.step(0, t); hp = K.hp; foe.alive = true; S.solids.push(body); world(); laid = false; bake(true); }
  world(); return window.HUNT = { A, foe, belly, info: () => ({ state: b.state, hp, D: Math.hypot(P.pos.x - pos.x, P.pos.z - pos.z), pos: pos.toArray().map(x => +x.toFixed(2)) }), step(dt) { if (skip) H.I.jump = skip = false; t += dt; hurtT += dt; flinch += dt; among(S, [A], P, cam.position, dt); if (dt > 0) { mind(dt); if (kick.lengthSq() > .01) { shift(kick.x * dt, kick.z * dt, true); kick.multiplyScalar(Math.exp(-7 * dt)); } } A.step(b.state === 'wake' ? dt * (K.quick || 1) : dt, t); world(); if (foe.alive && b.state !== 'asleep') { clear(); if (b.state !== 'dead') A.root.position.y += (pos.y - A.root.position.y) * (1 - Math.exp(-9 * dt)); } blows(dt); again(dt); if (K.cam) { wide += ((b.state !== 'asleep' && foe.alive ? 1 : 0) - wide) * (1 - Math.exp(-1.2 * dt)); CAM.dist = far0 + K.cam * wide; CAM.look = look0 + K.look * wide; }
    // the stop goes with it; the camera is not pushed by it
    body.x = pos.x; body.z = pos.z; body.r = foe.r; body.y0 = pos.y - .5; body.y1 = pos.y + (b.state === 'asleep' ? A.solids[0]?.y1 * z || foe.h : foe.h); body.n = b.state === 'asleep' ? id : 'edge';
    if (laid && !foe.alive && b.bits?.every(x => x.still > .5)) { laid = false; bake(true); } if (laid) { const k = smooth(0, 3, b.state === 'wake' ? b.t : 9) * (b.bits ? .001 : 1); dark.position.set(pos.x, pos.y + .03, pos.z); dark.rotation.y = A.root.rotation.y + b.yaw; dark.scale.set(Math.max(.001, K.dark[0] * z * k), 1, Math.max(.001, K.dark[1] * z * k)); } } };
}
