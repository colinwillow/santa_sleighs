// Santa armed: street.html?arm=gatling (snowblower, bauble, wreath, crossbow, tape, milk, star). Together with other addresses: ?hunt=present&arm=gatling, ?try=street/bench&arm=bauble.
// Right thumb as in the game: sideways turns the view, held up = he turns to the aim and fires; from there further up or back down tips the aim. Tap = jump. The round picture = the next weapon.
// Keys: F (or the right mouse button) fires, X next weapon, R reload.
import * as T from 'three';
import { hold, HOLD, MORE } from './hold.js';
import { shots } from './shots.js';
import { ears } from './ears.js';
import { U } from '../../pieces/corner/look.js';
import { damp, turn, RUN } from '../../pieces/corner/santa/moves.js';
// mag = how much is in it, every = seconds between two shots, load = how fast he reloads
const GUNS = {
  gatling: { mag: 90, every: .085, spin: .26, shot: 'candy', power: 1, spread: .02, loft: 0, flash: .62 },
  snowblower: { mag: 110, every: .075, spin: .3, shot: 'lump', power: 1, spread: .085, loft: 1 },
  bauble: { mag: 1, every: .3, shot: 'ball', power: 2, spread: 0, loft: 1, flash: .8, load: 1.05, rest: .28 },
  wreath: { mag: 1, every: .3, shot: 'wreath', power: 2, spread: 0, loft: 1, flash: .95, load: .85, rest: .3 },
  crossbow: { mag: 1, every: .3, shot: 'ice', power: 2, spread: 0, loft: 1, load: 1.1, rest: .25 },
  tape: { mag: 8, every: .3, shot: 'tape', power: .5, spread: .015, loft: 1, load: 1.2, rest: .3 },
  milk: { mag: 1e9, every: 1.2, shot: 'jug', power: 1, spread: 0, loft: 1, hand: 1 },
  star: { hand: 1, mag: 1e9, every: .7, power: 2, spread: 0, loft: 0 },
};
// what the armed camera adds to Santa's own: metres to his right and up
export const SHOULDER = { side: .46, up: .2, wide: .3 };
const AIM = { at: .6, wait: .17, slow: .66, stay: .5, up: .52, down: -.5, det: .25, span: 1.1, help: .24, low: .13, far: 20, twist: .8 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp;
export async function arm(S, r, cam, H, q) {
  const { P, I, C, M, B } = H, ids = Object.keys(GUNS), snd = ears(), assets = () => [window.TRY?.A, ...(window.PLACE ? [...window.PLACE.V.values()].map(w => w.A) : [])].filter(A => A?.root?.parent);
  let first = q.get('arm'); if (!GUNS[first]) first = 'gatling'; const got = {}, left = {}; for (const k of ids) left[k] = GUNS[k].mag;
  const take = async id => got[id] ||= await hold(H, id, id === 'star' ? { fire: { ...HOLD.star.fire, gone: .46 } } : id === 'milk' ? { fire: MORE } : {}); let id = first, G = await take(id), GU = GUNS[id], old = null;
  let paint = null; G.A.root.traverse(m => { const u = m.isMesh && m.material.uniforms; if (u?.uPl && m.geometry.attributes.aK && !m.userData.packed && !/t\.a<\.5/.test(m.material.fragmentShader)) paint ||= m.material; });
  const F = await shots(S, cam, { solid: paint, cut: paint, hull: hullOf(G.A.root), line: null }, assets, snd);
  let want = false, key = false, mouse = false, out = 0, arm0 = null, yaw = P.yaw, pitch = 0, beside = 0, tip = 0, aim = 0, idle = 9, wait = 0, spun = 0, back = false, t = 0, spinning = false, star = null, side = 0, reloaded = true, seen = 0;
  // --- thumbs
  const fire = () => want || key || mouse;
  { const read = I.read; I.read = dt => { const R = I.R, p0 = I.pitch; read(dt); const up = -R.y; if (R.id === null) { out = 0; want = false; arm0 = null; } else { if (up > AIM.at) out += dt; else if (!want) out = 0; if (!want && out > AIM.wait) { want = true; arm0 = R.oy + R.y * 65; }
        // on its way up, and as long as he fires, the thumb tips the aim, not the view
        if (want || up > .25) { I.pitch = p0; R.tilted = 0; } if (want) { R.pend = null; const go = (arm0 - (R.oy + R.y * 65)) / 65, a = Math.max(0, Math.abs(go) - AIM.det) / AIM.span; tip = Math.sign(go) * Math.min(1, a) * (go > 0 ? AIM.up : -AIM.down); } }
      if (!fire()) tip = 0; if (aim > .5) { I.x *= AIM.slow; I.y *= AIM.slow; }
      // backwards: the same steps, played the other way
      wasT = GAITS.map(a => a.time); }; }
  let wasT = []; const GAITS = B.clips.filter(c => /^(dwalk|drun)$/.test(c.name)).map(c => M.mix.clipAction(c)), play = M.D.play; M.D.play = (...a) => { play?.(...a); if (back && aim > .5) GAITS.forEach((A, i) => { const d = A.getClip().duration, go = A.time - wasT[i]; A.time = (((wasT[i] - (go < 0 ? go + d : go)) % d) + d) % d; }); };
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyF') key = true; if (e.code === 'KeyX') next(); if (e.code === 'KeyR') load(); }); addEventListener('keyup', e => { if (e.code === 'KeyF') key = false; }); addEventListener('blur', () => { key = mouse = false; });
  r.domElement.addEventListener('pointerdown', e => { if (e.button === 2) mouse = true; }); addEventListener('pointerup', e => { if (e.button === 2) mouse = false; });
  // --- he turns to the aim; his legs go on where he walks, at most AIM.twist away from it, or backwards
  const free = () => !(P.rollT > 0 || P.slideT > 0 || P.frollT > 0 || P.flip);
  { const move = M.move; M.move = dt => { const y0 = P.yaw; move(dt); if (aim < .5 || !free()) return; let d = 0; if (Math.hypot(P.vel.x, P.vel.z) > .5) { d = turn(Math.atan2(P.vel.x, P.vel.z) - yaw); if (four) d = 0; const far = Math.abs(d); back = far > (back ? 1.6 : 1.95); if (back) d = turn(d + Math.PI); } else back = false; P.yaw = y0 + turn(yaw + clamp(d, -AIM.twist, AIM.twist) - y0) * (1 - Math.exp(-15 * dt)); }; }
  // legs for walking sideways and backwards while he aims (his own clips legs_f, _b, _l, _r); a body without them turns its legs into the walk instead
  const clip = n => B.clips.find(c => c.name === n), LEGS = ['legs_f', 'legs_b', 'legs_l', 'legs_r'].map(clip), four = LEGS.every(Boolean), W4 = [1, 0, 0, 0]; let step4 = 0;
  if (four) { const A4 = LEGS.map(c => M.mix.clipAction(c)), rest = B.clips.filter(c => !LEGS.includes(c)).map(c => M.mix.clipAction(c)), pose = M.pose; M.pose = dt => { pose(dt); const sp = Math.hypot(P.vel.x, P.vel.z), on = aim > .5 && P.grounded && !P.over && sp > .4; step4 = damp(step4, on ? 1 : 0, 11, dt); if (step4 < .01) return; const a = turn(Math.atan2(P.vel.x, P.vel.z) - P.yaw), c = Math.cos(a), s = Math.sin(a); [c > 0 ? c * c : 0, c < 0 ? c * c : 0, s > 0 ? s * s : 0, s < 0 ? s * s : 0].forEach((w, i) => { if (on) W4[i] = damp(W4[i], w, 12, dt); });
      for (const x of rest) if (x.getEffectiveWeight() > 0) x.setEffectiveWeight(x.getEffectiveWeight() * (1 - step4)); A4.forEach((x, i) => { x.time = P.phase * LEGS[i].duration; x.setEffectiveWeight(W4[i] * step4 + (i ? 0 : x.getEffectiveWeight() * (1 - step4))); }); M.mix.update(0); B.root.updateMatrixWorld(true); }; }
  // --- the camera over his right shoulder
  const e0 = V(), rt = V(), go = V(); { const place = C.place; C.place = (p, dt) => { place(p, dt); side = damp(side, 1, 4, dt); const half = 4.3 / cam.projectionMatrix.elements[0], x = Math.min(SHOULDER.side, half * SHOULDER.wide) * side; beside = x; rt.setFromMatrixColumn(cam.matrix.makeRotationFromQuaternion(cam.quaternion), 0); e0.copy(cam.position); go.copy(rt).multiplyScalar(x); go.y += SHOULDER.up * side; const l = go.length(); go.divideScalar(l || 1); const h = l > .01 && F.W.ray(e0, go, l + .16); const m = h ? Math.max(0, h.t - .16) : l; beside *= l ? m / l : 0; cam.position.addScaledVector(go, m); }; }
  // --- what he aims at: straight ahead of the view, helped a little towards whoever hunts him
  const eye = V(), dir = V(), at = V(), mz = V(), d = V(), from = V();
  // the line of fire lies in the middle of the picture, right under the sight; the shots leave the muzzle and meet it where it ends
  const side0 = v => { const a = C.yaw + Math.PI; v.set(P.pos.x - Math.cos(a) * beside, P.y + 1.3, P.pos.z + Math.sin(a) * beside); }, mid = V();
  function look(dt) { let y = C.yaw + Math.PI, p = tip, best = AIM.help, m = null; side0(eye);
    for (const f of S.foes || []) { if (f.alive === false) continue; const x = f.pos.x - eye.x, z = f.pos.z - eye.z, l = Math.hypot(x, z); if (l > AIM.far || l < .3) continue; const a = Math.max(0, Math.abs(turn(Math.atan2(x, z) - y)) - Math.min(.5, f.r / l)) + l * .004; if (a < best) { best = a; m = f; } }
    if (!m && fire()) { best = AIM.low; for (const f of F.loose()) { const x = f.pos.x - eye.x, z = f.pos.z - eye.z, l = Math.hypot(x, z); if (l > 8 || l < .6) continue; const a = Math.max(0, Math.abs(turn(Math.atan2(x, z) - y)) - Math.min(.3, f.r / l)) + Math.abs(tip) * .3; if (a < best) { best = a; m = f; } } }
    if (m) { const x = m.pos.x - eye.x, z = m.pos.z - eye.z; y = Math.atan2(x, z); p = clamp(Math.atan2(m.pos.y + m.h * .55 - eye.y, Math.hypot(x, z)), -1, 1); }
    const jump = aim < .05 ? 1 : 1 - Math.exp(-22 * dt); yaw += turn(y - yaw) * jump; pitch += (p - pitch) * jump; dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); const h = F.ray(eye, dir, 30), f = F.foeHit(eye, dir, h ? h.t : 30, .05); at.copy(eye).addScaledVector(dir, f ? f.t + .15 : h ? h.t : 30); return Math.max(.1, at.distanceTo(eye)); }
  // one shot leaves the weapon
  const hand = V(); function shoot(by) { const A = G.A, k = GU, spot = n => V(...A.spots[n].at).applyMatrix4(A.root.matrixWorld); A.root.updateWorldMatrix(true, false); mz.copy(by || spot('muzzle')); d.copy(at).sub(mz); let l = d.length(); if (l < .9 || d.dot(dir) < 0) d.copy(dir); d.normalize(); const K = F.kinds[k.shot];
    if (k.loft && K.g) { l = Math.min(l, k.shot === 'lump' ? 9 : k.shot === 'jug' ? 11 : 13); const up = .5 * Math.asin(clamp(K.g * l / K.v ** 2, 0, .9)); go.set(d.x, 0, d.z).normalize(); const p = Math.asin(clamp(d.y, -1, 1)) + up; d.set(go.x * Math.cos(p), Math.sin(p), go.z * Math.cos(p)); }
    if (k.spread) d.add(go.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(k.spread * 2)).normalize();
    // the muzzle may stand in a wall he presses against: then it is the wall that gets it
    mid.set(P.pos.x, P.y + 1.15, P.pos.z); go.copy(mz).sub(mid); const m = go.length(); go.divideScalar(m); const h = F.ray(mid, go, m); from.copy(mz); if (h) from.copy(h.p).addScaledVector(go, -.06);
    // somebody stands closer than the muzzle reaches: then it is he who gets it
    let near = null, nd = 1.7; for (const f of S.foes || []) { if (f.alive === false) continue; const x = f.pos.x - P.pos.x, z = f.pos.z - P.pos.z, l = Math.hypot(x, z); if (l - f.r < nd && Math.abs(turn(Math.atan2(x, z) - yaw)) < .9) { nd = l - f.r; near = f; } }
    if (near) { mid.y = clamp(P.y + 1.05, near.pos.y + .1, near.pos.y + near.h * .9); go.set(near.pos.x - mid.x, 0, near.pos.z - mid.z).normalize(); from.copy(mid); if (nd > .2) from.addScaledVector(go, nd - .15); } F.fly(k.shot, from, h || near ? go : d, k.power);
    if (k.flash) F.flash(go.copy(mz).addScaledVector(d, .1), k.flash * (.8 + Math.random() * .4)); left[id]--;
    if (k.shot === 'candy') { snd.go('shot', .3); rt.setFromMatrixColumn(A.root.matrixWorld, 0).normalize(); if (Math.random() < .3) F.bow(spot('eject'), V(P.vel.x, 0, P.vel.z).addScaledVector(rt, -1.3 - Math.random()).add(V(0, 1.9 + Math.random() * .8, 0)).addScaledVector(d, -.4)); if (Math.random() < .3) snd.go('case', .12); } else if (k.shot === 'lump') { if (Math.random() < .4) snd.go('wet', .2); } else if (k.hand || k.shot === 'ice' || k.shot === 'tape') snd.go('snap', .5, k.shot === 'ice' ? .75 : 1.1); else { F.spray(mz, 7, k.shot === 'ball' ? [F.cols.CREAM, F.cols.GOLD] : [F.cols.GREEN, F.cols.GREEN, F.cols.CREAM], .028, 1.6, d, .6); snd.go('pop', .7, k.shot === 'ball' ? .8 : .6); } }
  // the star: out, a bite, and back into his hand
  let twin = null; async function starTwin() { if (twin) return; twin = await (await import('../kit.js')).make('weapons/star'); twin.root.visible = false; S.scene.add(twin.root); }
  function throwStar(m) { if (!twin || star) return; const h = look(0); star = { p: V().setFromMatrixPosition(m), d: V(), far: Math.min(13, h - .1), n: 0, back: false, a: 0, bit: new Set(), hold: 0 }; star.d.copy(at).sub(star.p).normalize(); snd.go('snap', .5); }
  function flyStar(dt) { const s = star, v = 19 * dt; twin.root.visible = true; s.a += dt * 26; if (s.hold > 0) { s.hold -= dt; s.a -= dt * 26; } else { if (s.back) { G.A.root.updateWorldMatrix(true, false); go.set(0, .27, 0).applyMatrix4(G.A.root.matrixWorld).sub(s.p); const l = go.length(); if (l < Math.max(.35, v)) { star = null; twin.root.visible = false; G.A.state.fire.k = G.A.state.fire.to = 0; snd.go('snap', .4, .8); return; } go.divideScalar(l); if (!s.turned) { s.turned = true; s.d.copy(go).add(V(-go.z, .25, go.x).multiplyScalar(.45)).normalize(); } s.d.lerp(go, 1 - Math.exp(-5 * dt)).normalize(); if (l < 1.5) s.d.copy(go); }
        const f = F.foeHit(s.p, s.d, v, .28); if (f && !s.bit.has(f.f)) { s.bit.add(f.f); f.f.hit(2, f.p, s.d.clone()); F.spray(f.p, 8, [F.cols.GOLD, F.cols.WHITE], .024, 2.6, s.d.clone().negate()); snd.go('tok', .5); if (!s.back) { s.back = true; s.hold = .07; } }
        if (!s.back) { const h = F.ray(s.p, s.d, v); if (h || s.n * 19 > s.far) { s.back = true; s.n = 0; if (h) { s.hold = .16; s.p.copy(h.p).addScaledVector(h.n, .03); if (h.A) F.shake(h.A, h.bump); else F.marks.add(4, h.p, h.n, .19); F.spray(h.p, 7, [h.snow ? F.cols.WHITE : F.cols.CREAM, F.cols.GOLD], .022, 2, h.n); snd.go(h.snow ? 'snow' : 'thud', .5); } } } if (!s.hold) s.p.addScaledVector(s.d, v); s.n += dt; if (s.hold <= 0) F.trail(s.p, s.d); }
    const o = twin.root; o.position.set(0, 0, 0); o.rotation.set(1.15, Math.atan2(s.d.x, s.d.z), 0, 'YXZ'); o.scale.setScalar(1.3); o.rotateZ(s.a); o.position.set(0, -.27 * 1.3, 0).applyQuaternion(o.quaternion).add(s.p); twin.step(dt, t); }
  function load() { if (G.busy || GU.mag > 1e6 || left[id] === GU.mag) return; if (spinning) { G.fire(0); spinning = false; } if (GU.load) G.pace('reload', GU.load); G.reload(); reloaded = false; }
  // --- the round picture
  const face = button(() => next()), pics = {}; const ring = () => { const k = GU.mag > 1e6 ? 1 : clamp(left[id] / GU.mag, 0, 1); face.fill(k); };
  const shotOf = async k => { const g = await take(k); if (g !== G && g !== old) { g.on(false); g.step(9, t); } return pics[k] ||= portrait(r, S.scene, g); };
  async function next() { if (star) return; const k = ids[(ids.indexOf(id) + 1) % ids.length]; if (!got[k]) return; if (spinning) G.fire(0); spinning = false; if (old) { old.on(false); old.step(9, t); } old = G; old.on(false); id = k; GU = GUNS[k]; G = got[k]; G.on(true); wait = .25; spun = 0; reloaded = true; face.show(pics[k]); snd.go('snap', .4); hands(); }
  B.shadow(r); G.A.step(.02, 0); face.show(await shotOf(id)); if (id === 'star') await starTwin(); hands();
  function hands() { if (id === 'star') G.thrown = throwStar; if (id === 'milk') G.thrown = m => { hand.setFromMatrixPosition(m); look(0); shoot(hand); }; }
  // the others come in quietly, one after the other
  const later = (async () => { for (const k of ids) { if (got[k] && pics[k]) continue; if (!window.LOCK) await new Promise(f => setTimeout(f, 500)); await shotOf(k); } await starTwin(); })();
  const aimer = sight(S.scene);
  function step(dt) { t += dt; const on = fire(), f = free(); idle = on ? 0 : idle + dt; aim = damp(aim, (on || idle < AIM.stay) && f ? 1 : 0, on ? 26 : 9, dt); if (on && aim < .5) aim = .5; const far = look(dt);
    const w = aim > .02 && f ? clamp(turn(yaw - P.yaw), -1.25, 1.25) * aim : 0; G.turn = damp(G.turn, w, 24, dt); G.up = damp(G.up, pitch * aim * .8, 14, dt); if (G.turn !== 0 && Math.abs(G.turn) < 1e-4) G.turn = 0;
    // empty, or left alone half empty: he fills it up by himself
    if (!G.busy && !reloaded) { reloaded = true; left[id] = GU.mag; } wait -= dt; const auto = GU.spin !== undefined, can = on && f && !G.busy && reloaded && !star;
    if (left[id] <= 0 && reloaded && !G.busy && wait < -(GU.rest || 0) + .3) load(); else if (!on && idle > 1.4 && left[id] < GU.mag * .6 && f) load();
    if (auto) { const go = can && left[id] > 0; if (go !== spinning) { spinning = go; G.fire(go ? 1 : 0); if (id === 'gatling') snd.go(go ? 'up' : 'down', .3); } spun = go ? spun + dt : 0; snd.hum('spin', go ? (id === 'gatling' ? .16 : .2) : 0, id === 'gatling' ? 1.1 : .62); } else snd.hum('spin', 0);
    if (old) { old.turn = G.turn; old.up = G.up; old.step(dt, t); if (old.gone) old = null; } G.step(dt, t); if (id === 'snowblower') for (let i = 0; i < 6; i++) G.A.parts['snow' + i].visible = false; if (star) G.g.visible = false;
    // what the shelf shows flying out of them flies for real here
    if (id === 'crossbow' && G.A.state.fire.k > 0 && !G.A.state.reload.k) G.A.parts.bolt.visible = false; if (id === 'tape') G.A.parts.strip.visible = false;
    if (can && wait <= 0 && left[id] > 0 && Math.abs(turn(yaw - P.yaw) - G.turn) < .5) { if (auto) { if (spun > GU.spin) { shoot(); wait = Math.max(wait + GU.every, 0); } } else { G.fire(); wait = GU.every; if (!GU.hand) { shoot(); wait = GU.every; } } } if (wait < -1) wait = -1;
    if (star) flyStar(dt); F.step(dt); ring(); seen = damp(seen, aim > .5 ? 1 : 0, 14, dt); aimer(at, cam, seen); }
  return window.ARM = { step, next, load, later, F, get id() { return id; }, get G() { return G; }, left, want: v => { key = v; }, tip: v => { tip = v; }, info: () => ({ yaw, pitch, turn: G.turn, back, aim, live: F.live.length, star: star && [...star.p.toArray(), star.back, star.n], twin: twin?.root.visible, hand: G.g.visible, busy: G.busy, tris: F.W.tris }) };
}
const hullOf = root => { let h = null; root.traverse(m => { if (m.isMesh && !m.userData.packed && m.material.side === T.BackSide) h ||= m.material; }); return h; };
// a small ring of paper where the shot will land
function sight(scene) { const ring = (a, b, c, z) => { const g = new T.RingGeometry(a, b, 20).toNonIndexed(), n = g.attributes.position.count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { k.set(c, i * 3); g.attributes.position.setZ(i, z); } g.setAttribute('color', new T.BufferAttribute(k, 3)); return g; }, m = new T.Group(), mt = new T.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, transparent: true }); for (const g of [ring(.62, 1.12, [.082, .094, .06], 0), ring(.72, 1.02, [.95, .90, .74], .001), ring(0, .24, [.082, .094, .06], 0), ring(0, .15, [.95, .90, .74], .001)]) { const x = new T.Mesh(g, mt); x.renderOrder = 20 + m.children.length; x.frustumCulled = false; x.userData.noShadow = 1; m.add(x); } scene.add(m); m.visible = false;
  return (at, cam, k) => { m.visible = k > .05; if (!m.visible) return; mt.opacity = k; m.position.copy(at); m.quaternion.copy(cam.quaternion); m.scale.setScalar(Math.max(.4, at.distanceTo(cam.position)) * .021 / cam.projectionMatrix.elements[5] * (2 - k)); }; }
// the weapon by itself, once, for the button
function portrait(r, scene, G) { const N = 160, rt = new T.WebGLRenderTarget(N, N, { samples: 4 }), root = G.A.root, sc = new T.Scene(), px = new Uint8Array(N * N * 4), was = root.parent, p0 = root.position.clone(), q0 = root.quaternion.clone(), s0 = root.scale.clone(); sc.add(root); root.position.set(0, 60, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(1); sc.updateMatrixWorld(true); const b = new T.Box3(); root.traverse(m => { if (m.isMesh && m.parent.visible && !m.userData.packed && !m.geometry.isInstancedBufferGeometry && m.geometry.attributes.position?.count && !/^snow\d/.test(m.parent.name)) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
  const c = b.getCenter(new T.Vector3()), R = b.getSize(new T.Vector3()).length() * .43, cam = new T.PerspectiveCamera(20, 1, .1, 50); cam.position.copy(c).add(new T.Vector3(...(R > b.max.z - b.min.z && b.max.z - b.min.z < .2 ? [-.3, .2, .9] : R < .3 ? [.75, .3, .6] : [-.86, .42, .5])).normalize().multiplyScalar(R / Math.sin(.1745))); cam.lookAt(c); cam.updateMatrixWorld(); const px0 = U.uPx.value.clone(); U.uPx.value.set(N, N, .75); const a = r.getClearAlpha(), col = r.getClearColor(new T.Color()); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(null); r.setClearColor(col, a); rt.dispose(); U.uPx.value.copy(px0);
  was.add(root); root.position.copy(p0); root.quaternion.copy(q0); root.scale.copy(s0); root.updateMatrixWorld(true); const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N * 4; i++) { const v = px[(N - 1 - j) * N * 4 + i]; im.data[j * N * 4 + i] = i % 4 === 3 ? v : Math.min(255, v * (R < .3 ? 2.3 : 1.45)); } x.putImageData(im, 0, 0); return cv; }
// round, at the right edge; the striped rim is what is left in the weapon
function button(tap) { const b = document.createElement('div'), z = 74, d = Math.min(devicePixelRatio || 1, 2); b.style.cssText = `position:fixed;right:max(14px,env(safe-area-inset-right));top:30%;width:${z}px;height:${z}px;border-radius:50%;touch-action:none;cursor:pointer;z-index:5`; const cv = document.createElement('canvas'); cv.width = cv.height = z * d; cv.style.cssText = 'position:static;width:100%;height:100%;display:block'; b.append(cv); document.body.append(b); const x = cv.getContext('2d'); let pic = null, last = -1;
  const draw = k => { const c = z / 2; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, z, z); x.beginPath(); x.arc(c, c, c - 1, 0, 7); x.fillStyle = '#15180f'; x.fill(); const n = 24; for (let i = 0; i < n; i++) { if (i / n >= k) break; const a = -Math.PI / 2 + i / n * 6.2832, e = -Math.PI / 2 + Math.min(k, (i + 1) / n) * 6.2832; x.beginPath(); x.arc(c, c, c - 4.5, a, e + .01); x.lineWidth = 5; x.strokeStyle = i % 2 ? '#e6d8b2' : '#b84634'; x.stroke(); } x.beginPath(); x.arc(c, c, c - 8.5, 0, 7); x.fillStyle = '#6f9488'; x.fill(); if (pic) { x.save(); x.clip(); x.drawImage(pic, 7, 7, z - 14, z - 14); x.restore(); } };
  b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); tap(); }); return { el: b, show(p) { pic = p; last = -1; }, fill(k) { k = Math.ceil(k * 48) / 48; if (k !== last) { last = k; draw(k); } } }; }
