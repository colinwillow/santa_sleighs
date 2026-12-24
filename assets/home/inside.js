// A house with an inside, no loading in between: street.html?inside=1 (the third house on the left, behind the snowman); &empty=1 = the same on free ground. Only then is this file fetched.
// The rooms really stand in the house: the living room behind the red door, the kitchen sticks out through the side wall (bigger inside than outside), the stairs and the child's room are up where the neighbour would be.
// The house is there from the start; its rooms are made in small slices while he plays, until then the door stays shut. Outside only what door and window show is drawn.
// Over the sill nothing moves him or the camera: the street stays until the camera has come through the wall as well, then street and house go and the rooms come, in one frame.
// Down the chimney: jump in from the roof. Up again: walk into the fireplace.
import * as T from 'three';
import { make, place, lamps, PAUSE } from '../kit.js';
import { clear } from '../try.js';
import { bakeShadow, U } from '../../pieces/corner/look.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { RISE, swell } from './odds.js';
import { soot as sootOf } from './soot.js';
const V = (...a) => new T.Vector3(...a), sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const FLOOR = .95, DOOR = [.725, 2.5], STAIR = [5.52, 1.4], BED = [STAIR[0] + 4.49, STAIR[1] - .9], FIRE = V(-2.14, 0, -.75);
// what the old house took up, in the new one's axes: +x up the street, +z towards the road
const LOT = { min: { x: -4.95, z: -5.2 }, max: { x: 4.95, z: 3.9 } };
// what door and window can show from outside
const PEEK = new Set(['fire', 'tree', 'sofa', 'tv', 'lamp', 'curtains', 'window', 'tube', 'town', 'ivy', 'clock', 'radio', 'gift0', 'gift1', 'photos', 'photos2', 'chair']), AJAR = ['tree', 'sofa', 'tv', 'lamp', 'gift0', 'gift1', 'chair'];
const KITCHEN = ['fridge', 'sink', 'stove', 'cupboard', 'ktable', 'kchair1', 'kchair2', 'kchair3', 'pendant'];
const depth = n => new T.WebGLRenderTarget(n, n, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: Object.assign(new T.DepthTexture(n, n, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) });
// clear() only folds the old house away; this really takes its triangles and strokes out
function squeeze(scene) { scene.traverse(m => { const g = m.isMesh && m.geometry, a = g && g.attributes; if (!a || g.index && !a.aA) return; const line = a.aA, src = line || a.position, z = src.itemSize, n = line ? 1 : 3, keep = []; for (let i = 0; i < src.count; i += n) if (src.array[i * z + 1] > -90) keep.push(i); if (keep.length * n === src.count) return; for (const k in a) { if (line && k === 'position') continue; const A = a[k], w = A.itemSize * n, o = new A.array.constructor(keep.length * w); keep.forEach((i, j) => o.set(A.array.subarray(i * A.itemSize, i * A.itemSize + w), j * w)); g.setAttribute(k, new A.constructor(o, A.itemSize, A.normalized)); } if (line) { g.instanceCount = keep.length; } }); }
export async function inside(S, r, cam, H, q) {
  const EMPTY = q?.has('empty'), AT = EMPTY ? { x: -8.6, z: -9.2, yaw: Math.PI / 2 } : { x: -8.35, z: -19.1, yaw: Math.PI / 2 }, { P, M, B, C } = H;
  if (!EMPTY) { clear(S, LOT, [AT.x, AT.z, AT.yaw]); squeeze(S.scene);
    // the invisible edge of the street opens round this lot, so that he can go up on the roof
    const e = S.solids.findIndex(s => s.n === 'edge' && s.x < -5 && s.hz > 10); if (e >= 0) { const o = S.solids[e], face = o.x + o.hx, a = AT.z - 4.7, b = AT.z + 4.7, w = (x0, x1, z0, z1) => S.solids.push({ ...o, x: (x0 + x1) / 2, hx: (x1 - x0) / 2, z: (z0 + z1) / 2, hz: (z1 - z0) / 2 }); S.solids.splice(e, 1); w(-20, face, o.z - o.hz, a); w(-20, face, b, o.z + o.hz); w(-20, AT.x - 5.2, a, b); } }
  const house = await make('houses/bungalow', null, { inside: true }); place(S, house, AT.x, AT.z, AT.yaw);
  const y0 = house.root.position.y, sill = house.spots.door.at, top = V(...house.spots.chimney.at), wide = house.spots.chimney.size, foot = house.parts.ring0?.position || V(top.x, top.y - 3.05, top.z), LONG = top.y - .23 - foot.y;
  const home = new T.Group(); home.position.set(AT.x, y0, AT.z); home.rotation.y = AT.yaw; home.updateMatrixWorld(true); const toW = v => v.applyMatrix4(home.matrixWorld), inv = home.matrixWorld.clone().invert(), dirW = v => v.applyAxisAngle(V(0, 1, 0), AT.yaw), O = V(sill[0] - DOOR[0], FLOOR, sill[2] - DOOR[1] - .06);
  // the street's shadow again, with this house in it. Inside there is none: `lit` is an empty one
  const lit = depth(4); r.setRenderTarget(lit); r.clear(); r.setRenderTarget(null);
  { const v = B.root.visible, old = U.uSs.value; B.root.visible = false; U.rt = depth(2048); U.uSh.value = null; S.scene.updateMatrixWorld(true); bakeShadow(r, S.scene); B.root.visible = v; U.uSs.value = old; }
  const shade = U.uSh.value, clearC = r.getClearColor(new T.Color()).clone(), dark = new T.Color(.05, .075, .066), DIST = CAM.dist, LOOK = CAM.look, soot = sootOf(), puff = soot.puff; S.scene.add(home, soot.mesh); home.visible = false;
  // --- his size, from his bones: another Santa needs nothing changed here
  const bone = n => B.bones['mixamorig_' + n]; B.root.updateMatrixWorld(true); const by = n => V().setFromMatrixPosition(bone(n).matrixWorld), feet = V().setFromMatrixPosition(B.root.matrixWorld).y, HIP = by('Hips').y - feet, HEAD = by('Head').y - feet, TALL = HEAD * 1.25, WIDE = by('LeftArm').distanceTo(by('RightArm')) * 1.92, FIT = Math.min(1, (wide[0] - .12) / WIDE);
  // --- the rooms
  let live, hall, bed, sock, rooms = [], breast, hung = [], hx = [], ready = false, warm = null, warmed = null; const solid = [];
  const slice = () => { let t0 = performance.now(); return async () => { if (performance.now() - t0 > 4) { await new Promise(requestAnimationFrame); t0 = performance.now(); } }; }, frames = n => new Promise(k => { warm = { n, k }; });
  async function load() {
    const note = window.INLOG = [], say = k => note.push([k, Math.round(performance.now())]); say('start'); PAUSE.on = slice(); live = await make('home/living_room_closed', null, { house: 1 }); say('live'); await PAUSE.on(); bed = await make('home/bedroom_closed', null, { house: 1 }); say('bed'); await PAUSE.on(); hall = await make('home/stairs', null, { house: 1 }); sock = await make('home/chimney_bulge', null, { size: [1.23, 1.09, LONG] }); PAUSE.on = null; rooms = [live, hall, bed];
    const put = (A, x, y, z, ry = 0) => { A.root.position.set(x, y, z); A.root.rotation.y = ry; home.add(A.root); }; put(live, O.x, O.y, O.z); put(hall, O.x + STAIR[0], O.y, O.z + STAIR[1]); put(bed, O.x + BED[0], O.y + RISE, O.z + BED[1], -Math.PI / 2); put(sock, foot.x, foot.y, foot.z); sock.root.rotation.set((top.z - foot.z) / (top.y - foot.y), 0, (foot.x - top.x) / (top.y - foot.y));
    // doors stand open; the living room's opens the other way round, like the house's
    const door = live.parts.door; door.position.x = .25; door.scale.x = -1; door.rotation.y = 1.5; bed.parts.door.rotation.y = -1.62; breast = live.parts.breast; wz = live.parts.wall_front.position.z; hung = ['town', 'photos', 'photos2'].map(n => live.kids[n].root); hx = hung.map(g => g.position.x); breast.visible = sock.root.visible = sock.parts.skin.visible = false; home.updateMatrixWorld(true);
    // what stops him inside; floors are things to stand on, so he leaves no footprints
    const box = (x0, x1, z0, z1, y) => { const c = toW(V((x0 + x1) / 2, 0, (z0 + z1) / 2)); solid.push({ x: c.x, z: c.z, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, yaw: AT.yaw, y0: y0 + y - .5, y1: y0 + y, n: 'floor' }); };
    for (const A of rooms) { const m = A.root.matrixWorld, yaw = Math.atan2(m.elements[8], m.elements[0]), h = m.elements[13]; for (const s of A.solids) { if (s.part === 'door') continue; const b = s.hx != null, o = s.r != null, c = V(o || b ? s.x : (s.x0 + s.x1) / 2, 0, o || b ? s.z : (s.z0 + s.z1) / 2).applyMatrix4(m), e = { x: c.x, z: c.z, y0: h + s.y0, y1: h + s.y1, n: s.n === 'roof' ? 'lid' : s.n || A.item.id }; if (o) e.r = s.r; else { e.hx = b ? s.hx : Math.abs(s.x1 - s.x0) / 2; e.hz = b ? s.hz : Math.abs(s.z1 - s.z0) / 2; e.yaw = yaw + (s.yaw || 0); } solid.push(e); } }
    box(O.x - 2.6, O.x + STAIR[0] + .02, O.z - 2.45, O.z + 3.6, FLOOR); box(O.x + BED[0] - 1.95, O.x + BED[0] + 1.9, O.z + BED[1] - 1.95, O.z + BED[1] + 1.95, FLOOR + RISE);
    say('hall');
    // the painted light comes in slices, then the shaders, then one mesh a frame goes up to the phone
    for (const A of rooms) do { A.step(0, 0); await new Promise(requestAnimationFrame); } while (A.busy);
    say('light'); for (const A of [...rooms, sock]) A.root.visible = true; soot.mesh.visible = true; await Promise.race([r.compileAsync(S.scene, cam), new Promise(k => setTimeout(k, 4000))]); soot.mesh.visible = false;
    say('shaders'); warmed = []; home.traverse(m => { if (m.isMesh && m.layers.mask) warmed.push(m); }); await frames(warmed.length); sock.root.visible = false; say('mesh'); peek(true); ready = true;
  }
  // one mesh of the rooms drawn alone, before the real picture of this frame wipes it
  function warmUp() { if (!warm) return; const m = warmed[--warm.n]; if (m) { const c = m.frustumCulled, l = cam.layers.mask, k = m.layers.mask, on = home.visible, sk = m.visible; m.frustumCulled = false; m.visible = home.visible = true; m.layers.set(9); cam.layers.set(9); r.render(S.scene, cam); cam.layers.mask = l; m.layers.mask = k; m.frustumCulled = c; m.visible = sk; home.visible = on; } if (warm.n <= 0) { const k = warm.k; warm = null; k(); } }
  // --- in and out. `state` = what he stands on and runs against, `shown` = what is drawn
  let state = 'out', shown = false, since = 0, keep = null, off = null, now = null, gone = []; const mine = new Set([home, B.root, soot.mesh]);
  const lampsOf = A => { off?.(); off = null; now = A; if (A) { home.updateMatrixWorld(true); off = lamps(A); } };
  const whole = A => { for (const w of A.walls) if (w.off) { w.off = false; for (const g of w.g) g.visible = true; } };
  // a camera that stands in the room itself needs no wall taken away
  const holds = A => { e2.copy(cam.position).applyMatrix4(inv).sub(O); const { x, y, z } = e2, a = A === live ? 0 : RISE; return y > a && y < a + 2.45 && (A === live ? x > -2.5 && z < 2.4 && (x < 2.56 ? z > -2.4 : x < 5.42 && z > -1.5) : x > BED[0] - 1.72 && x < BED[0] + 1.85 && Math.abs(z - BED[1]) < 1.9); };
  function peek(on) { for (const n in live.kids) if (!n.includes('.')) live.kids[n].root.visible = !on || PEEK.has(n); for (const n in live.parts) if (/^kitchen/.test(n)) live.parts[n].visible = !on; live.parts.wall_front.visible = live.parts.door.visible = !on; for (const n of KITCHEN) if (on) live.kids[n].root.visible = false; }
  const enter = () => { if (state === 'in') return; state = 'in'; since = 0; keep = S.solids.slice(); S.solids.length = 0; S.solids.push(...solid); CAM.dist = 1.9; };
  const draw = on => { if (shown === on) return; shown = on; if (on) { trim(false); gone = S.scene.children.filter(o => !mine.has(o)); S.scene.remove(...gone); keep.p = U.uP.value.map(v => v.clone()); keep.c = U.uC.value.map(v => v.clone()); for (const v of U.uP.value) v.set(-99, 0, 0, 1); U.uSh.value = lit.depthTexture; r.setClearColor(dark, 1); sock.root.visible = false; peek(false); lampsOf(live); }
    else { lampsOf(null); S.scene.add(...gone); gone = []; U.uP.value.forEach((v, i) => v.copy(keep.p[i])); U.uC.value.forEach((v, i) => v.copy(keep.c[i])); U.uSh.value = shade; r.setClearColor(clearC, 1); rooms.forEach(whole); peek(true); } };
  const leave = () => { if (state === 'out') return; state = 'out'; S.solids.length = 0; S.solids.push(...keep); draw(false); CAM.dist = DIST; CAM.look = LOOK; };
  const l = V(), e2 = V(), slip = V(); let away = 0, cut = false, wz = 0, out = false;
  // from inside the room the door shows only the other side of the road: the far ends of the street stay out of it
  const ends = [S.rear, S.far].filter(o => o?.parent), ofs = ends.map(o => o.parent), trim = on => { if (cut === on) return; cut = on; ends.forEach((o, i) => on ? ofs[i].remove(o) : ofs[i].add(o)); };
  function show() { if (!ready) return; l.copy(P.pos).applyMatrix4(inv); const up = l.y - FLOOR; home.visible = true; e2.copy(cam.position).applyMatrix4(inv); const within = e2.z < sill[2] - .1 && e2.z > O.z - 2.5 && Math.abs(e2.x - O.x) < 2.6 && e2.y > FLOOR && e2.y < FLOOR + 2.6; trim(!shown && within); if (!shown) live.parts.wall_front.visible = live.parts.door.visible = within; live.parts.wall_front.position.z = wz - (!shown && within ? .2 : 0); live.root.visible = shown ? up < RISE + .9 && now !== bed : state === 'in' || l.z > sill[2] - .4 && l.y < 6 && Math.hypot(l.x - sill[0], l.z - sill[2]) < 14; if (!shown) { const on = house.state.open.k > 0; cam.getWorldDirection(aim); for (const n of PEEK) { const g = live.kids[n]?.root; if (g) g.visible = (on || !AJAR.includes(n)) && (!within || g.getWorldPosition(eye).sub(cam.position).dot(aim) > -.5); } } e2.copy(cam.position).applyMatrix4(inv); hall.root.visible = shown && !(now === bed && e2.x < O.x + STAIR[0] + 2.72); bed.root.visible = shown && up > .7; }
  // the camera stays in the room with him: as far back as the wall behind it lets it, and a hand more
  function near(dt) { const x = l.x - O.x, z = l.z - O.z, a = C.yaw - AT.yaw, dx = Math.sin(a), dz = Math.cos(a), b = now === bed ? [BED[0] - 1.7, BED[0] + 1.8, BED[1] - 1.85, BED[1] + 1.85] : now === hall ? null : x > 2.56 ? [2.56, 5.4, -1.5, 2.4] : [-2.5, 2.5, -2.35, 2.4]; let d = 2.7; if (b) { const t = Math.min(dx > 0 ? (b[1] - x) / dx : dx < 0 ? (b[0] - x) / dx : 9, dz > 0 ? (b[3] - z) / dz : dz < 0 ? (b[2] - z) / dz : 9); d = Math.min(3.1, Math.max(1.9, t + .45)); } CAM.dist = damp(CAM.dist, d, 5, dt); CAM.look = damp(CAM.look, now === hall ? 1.62 : LOOK, 5, dt); }
  // --- the bump in the bricks: at height y (house axes), a = how much; what hangs on them is pushed out with them
  const bumpOut = (y, a) => { sock.root.visible = a > 0; home.visible = true; sock.swell(y - foot.y, a); }, bumpIn = (y, a) => { swell(breast, 1.64, .5, y - FLOOR - 1.25, a); hung.forEach((g, i) => { const d = Math.max(0, Math.abs(y - FLOOR - (i ? 1.95 : 2.1)) - (i ? .15 : .32)) / .34; g.position.x = hx[i] + a * .42 * Math.exp(-d * d); }); };
  // --- played by itself: he is moved by hand here, thumbs wait
  let play = null, t = 0, from = null, free = 0; const eye = V(), aim = V(), q0 = new T.Quaternion(), pos = (x, y, z) => { toW(P.pos.set(x, y, z)); P.y = P.pos.y; }, look = (e, a, k = 1) => { toW(eye.copy(e)); toW(aim.copy(a)); cam.position.lerpVectors(from.p, eye, k); cam.up.set(0, 1, 0); cam.lookAt(aim); if (k < 1) { q0.copy(cam.quaternion); cam.quaternion.slerpQuaternions(from.q, q0, k); } };
  const begin = f => { play = f; t = 0; from = { p: cam.position.clone(), q: cam.quaternion.clone() }; P.vel.set(0, 0, 0); P.rollT = P.slideT = P.frollT = 0; P.flip = null; P.grounded = true; P.lean = P.bank = 0; H.I.jump = false; };
  const end = () => { play = null; B.root.scale.setScalar(1); free = .6; from = { p: cam.position.clone(), q: cam.quaternion.clone() }; H.I.jump = H.I.slide = false; H.I.roll = null; };
  const once = (a, dt) => t >= a && t - dt < a, face = a => { P.yaw = AT.yaw + a; }, room = (x, y, z) => [O.x + x, O.y + y, O.z + z], outside = () => look(V(top.x + 3.1, top.y + 1.25, top.z + 4.2), V(top.x, top.y - .35, top.z), play === down ? sm(t, 0, .45) : 1);
  function down(dt) {
    if (t < 1.75) { // stuck at the belly, wriggles, plop
      const st = sm(t, 0, .3), pl = sm(t, .95, 1.2), wr = (t > .3 && t < .95 ? 1 : 0) * Math.sin(t * 26), sl = 1 - sm(t, 0, .16), y = top.y - HIP * (.45 + .65 * st) - pl * TALL * 1.2, w = 1 - (1 - FIT) * st; pos(top.x + wr * .035 + slip.x * sl, y + (slip.y - y) * sl, top.z + slip.z * sl); face(.5 + wr * .16); P.grounded = false; P.air = 1; P.vel.y = -3; B.root.scale.set(w, 1 + .1 * st, w); B.hide(t > 1.2);
      bumpOut(t < 1 ? top.y - .5 : top.y - .5 - (t - 1) / .75 * 2.5, .1 * st + .34 * sm(t, .95, 1.1)); if (once(1.05, dt)) puff(toW(V(top.x, top.y + .1, top.z)), V(0, 1, 0), 1.15); outside(); return; }
    if (state === 'out') { bumpOut(0, 0); P.pos.copy(toW(V(...room(FIRE.x, .2, FIRE.z)))); P.y = P.pos.y; enter(); draw(true); } const u = t - 1.75; B.hide(u < .62);
    bumpIn(FLOOR + 2.7 - u / .62 * 1.5, u < .7 ? .34 : 0); if (once(1.95, dt)) live.act('town.bump'), live.act('clock.bump'); if (once(2.3, dt)) { live.act('fire.out', 1); puff(toW(V(...room(FIRE.x + .35, .45, FIRE.z))), dirW(V(1.3, .5, -.3)), 1.1); }
    const s = sm(u, .62, 1.25), s1 = 1 - (1 - s) ** 2; pos(...room(FIRE.x + .1 + 1.05 * s1, u < .62 ? .1 : .16 * (1 - sm(u, .8, 1)), FIRE.z)); face(Math.PI / 2); P.vel.set(0, 0, 0); P.grounded = true; P.air = 0; P.slideT = u < 1.62 ? 1.05 - Math.max(0, u - .6) * .72 : 0; B.root.scale.setScalar(1 - .35 * (1 - sm(u, .62, .9))); look(V(...room(.95, 1.5, .75)), V(...room(-1.75, 1.05, -.7)).lerp(V(...room(-1.2, .7, -.7)), sm(u, .6, 1.2)));
    if (u > 1.95) { P.slideT = 0; CAM.dist = 2.6; C.face(AT.yaw + .1); C.snap(P); setTimeout(() => state === 'in' && live.act('fire.out', 0), 7000); end(); }
  }
  // finger to the nose: the right arm bends by itself until the hand is there
  const h = V(), j = V(), g = V(), qw = new T.Quaternion(), qp = new T.Quaternion();
  function nose(k) { if (k <= 0) return; const arm = [bone('RightForeArm'), bone('RightArm')], hand = bone('RightHandIndex1') || bone('RightHand'), z = TALL / 1.67; g.setFromMatrixPosition(bone('Head').matrixWorld).add(h.set(0, .09 * z, .25 * z).applyQuaternion(bone('Head').getWorldQuaternion(qw))); const was = arm.map(b => b.quaternion.clone()); for (let n = 0; n < 8; n++) for (const b of arm) { h.setFromMatrixPosition(hand.matrixWorld); j.setFromMatrixPosition(b.matrixWorld); h.sub(j).normalize(); const w = g.clone().sub(j).normalize(); qw.setFromUnitVectors(h, w); b.parent.getWorldQuaternion(qp); b.quaternion.premultiply(qp.clone().invert().multiply(qw).multiply(qp)); b.updateMatrixWorld(true); } arm.forEach((b, i) => { const f = b.quaternion.clone(); b.quaternion.copy(was[i]).slerp(f, k); }); bone('RightArm').updateMatrixWorld(true); }
  function rise(dt) {
    if (t < 2.15) { const s = sm(t, 1.2, 1.55), x0 = FIRE.x + .95; pos(...room(x0 + (FIRE.x + .05 - x0) * s, .16 * s + .5 * sm(t, 1.45, 1.6), FIRE.z)); face(Math.PI / 2); P.grounded = true; const z = 1 - .5 * s; B.root.scale.set(z, 1 + .3 * s, z); B.hide(t > 1.42);
      if (once(1.32, dt)) { live.act('fire.out', 1); puff(toW(V(...room(FIRE.x + .4, .4, FIRE.z))), dirW(V(1.0, .4, -.2)), 1.1); } if (once(1.7, dt)) live.act('town.bump'), live.act('clock.bump'); bumpIn(FLOOR + 1.1 + (t - 1.55) / .6 * 1.6, t > 1.55 ? .34 : 0); look(V(...room(.75, 1.5, .1)), V(...room(-1.7, 1.15, -.72)), sm(t, 0, .4)); return; }
    if (state === 'in') { bumpIn(0, 0); live.act('fire.out', 0); pos(top.x, top.y - 2, top.z); leave(); } const u = t - 2.15; B.hide(true); bumpOut(top.y - 2.8 + u / .55 * 2.75, .34); outside();
    if (u > .55) { bumpOut(0, 0); B.hide(false); pos(top.x, top.y + .1, top.z); puff(toW(V(top.x, top.y + .15, top.z)), V(0, 1.7, 0), 1.3); P.vel.copy(dirW(V(-2.6, 8.5, .9))); P.grounded = false; P.jumps = 1; P.air = .2; P.jumpT = 0; away = 1.5; C.face(AT.yaw + .63); C.snap(P); end(); }
  }
  // --- every frame, round Santa's own step
  const real = H.step; let push = 0, T0 = 0, count = 0, loading = null;
  H.step = (dt, fr, blind) => { T0 += dt; if (++count > 20 && !loading) loading = load(); if (!blind || warm) warmUp(); away = Math.max(0, away - dt); l.copy(P.pos).applyMatrix4(inv); soot.step(dt);
    if (!shown) { const by = ready && Math.hypot(l.x - sill[0], l.z - sill[2]) < 3.4 && l.y < 3; if (state === 'out' && by !== !!house.state.open.to) house.act('open', by); house.step(dt, T0); }
    if (ready && live.root.visible) live.step(dt, T0); if (shown) { hall.step(dt, T0); if (bed.root.visible) bed.step(dt, T0); }
    if (play) { t += dt; H.I.read(dt); H.I.yaw = H.I.pitch = 0; M.ask({ x: 0, y: 0 }, C.yaw); const y = P.yaw, p = play; M.pose(dt); p(dt); B.root.position.copy(P.pos); B.root.rotation.y = P.yaw = play ? P.yaw : y; B.root.updateMatrixWorld(true); if (p === rise) nose(sm(t, .3, .6) * (1 - sm(t, 1.25, 1.4))); B.ghost(0); if (!blind) B.shadow(r); if (!play) B.hide(false); }
    else { real(dt, fr, blind); if (free > 0 && !fr) { free = Math.max(0, free - dt); const k = 1 - sm(free / .6); cam.position.lerpVectors(from.p, cam.position, k); cam.quaternion.slerpQuaternions(from.q, q0.copy(cam.quaternion), k); }
      l.copy(P.pos).applyMatrix4(inv);
      if (state === 'out') { if (!ready) ; else if (l.y > -.2 && l.y < 3 && Math.abs(l.x) < 3.1 && l.z < sill[2] - .2 && l.z > -3.3) { if (l.y < FLOOR) P.pos.y = P.y = y0 + FLOOR; enter(); }
        else if (!away && l.y > top.y - 2.2) { const dx = top.x - l.x, dz = top.z - l.z, d = Math.hypot(dx, dz);
          // the opening helps: whoever comes down over it is drawn in, whoever lands on the rim slips in
          if (d < .75 && l.y < top.y + .2 && P.vel.y <= 0) { slip.set(-dx, l.y, -dz); begin(down); } else if (d < 1.9 && !P.grounded && l.y > top.y - .1 && P.vel.y < 4) { e2.set(dx * 7, 0, dz * 7).clampLength(0, 7); dirW(e2); const k = 1 - Math.exp(-14 * dt); P.vel.x += (e2.x - P.vel.x) * k; P.vel.z += (e2.z - P.vel.z) * k; } } }
      else { since += dt; if (l.z > sill[2] + .15 && l.x < O.x + 2.4) leave(); else { e2.copy(cam.position).applyMatrix4(inv); const z1 = l.z - O.z; out = now !== bed && l.x < O.x + 2.4 && e2.z < l.z - .8 && Math.abs(l.x - sill[0]) < 1.3 && z1 > (out ? .5 : .9); if (out) draw(false); else if (!shown && (e2.z < sill[2] + .1 || since > .9)) draw(true);
        near(dt); const x = l.x - O.x, z = l.z - O.z, w = H.I, c = Math.cos(C.yaw - AT.yaw), s = Math.sin(C.yaw - AT.yaw), to = -(w.x * c + w.y * s); push = x < -1.05 && x > -2 && Math.abs(z - FIRE.z) < .5 && l.y < FLOOR + .6 && to > .5 ? push + dt : 0; if (push > .28) { push = 0; draw(true); begin(rise); } } } }
    if (shown) { l.copy(P.pos).applyMatrix4(inv); const want = l.x > O.x + STAIR[0] + 2.7 ? bed : l.x > O.x + STAIR[0] ? hall : live; if (want !== now && !(want === hall && now === bed && l.x > O.x + STAIR[0] + 2.4)) lampsOf(want); }
    show(); if (shown) { home.updateMatrixWorld(true); for (const A of rooms) { if (A === hall && now === bed) whole(hall); else if (A !== hall && holds(A)) whole(A); else A.see(cam.position, P.pos); const s = A.root.children.find(o => o.name === 'shell'); if (s) s.visible = false; } } };
  if (EMPTY) { P.pos.set(-2.2, 0, AT.z + .6); P.y = P.pos.y = S.ground(P.pos.x, P.pos.z); P.yaw = -Math.PI / 2; C.face(Math.PI / 2); C.snap(P); }
  return window.IN = { get state() { return state; }, get shown() { return shown; }, get ready() { return ready; }, get play() { return play?.name; }, get room() { return now?.item.id; }, get rooms() { return rooms; }, house, home, O, top, sill, size: { HIP, HEAD, TALL, WIDE, FIT }, local: () => P.pos.clone().applyMatrix4(inv).toArray().map(v => +v.toFixed(2)), go: (x, y, z, f = 0) => { pos(x, y, z); P.vel.set(0, 0, 0); P.yaw = AT.yaw + f; C.face(AT.yaw + f - Math.PI); C.snap(P); } };
}
