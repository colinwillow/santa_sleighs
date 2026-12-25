// WHAT A HIT DOES TO AN ENEMY, after filming Cyanide's fight frame by frame (tools/combat_film.mjs there: chain, lunge, slam):
//   1. it stands: he and the target, trembling along the blow, for as long as the blow stands (the one clock is his: STOP in pieces/corner/santa/fight.js)
//   2. a link of a string: it staggers back on its feet, no further than the next blow reaches. A throwing one: low and flat, over backwards, down, a skid with a roll, it lies there, it scrambles up
//   3. what it runs into gets a hit, and so does it
//   4. pieces fly from the first real blow on, and where it was hit it stays broken
// Nothing springs: a jolt goes out at once and comes back slowly, without swinging past.
// It sits on top of whatever the monster does by itself: pose() after its step, undo() before the next one.
import * as T from 'three';
import { MATTER, debris } from './debris.js';
// size: 0 small, 1 medium, 2 big. link: metres a second it is pushed back by a shot, a blow. jolt: how far it is thrown out of its line (radians) by a shot, a blow, a heavy one
// far: metres a second out of the blow's force, at most. low: metres a second up out of its `up`, at most (a launch and whoever is in the air already keep all of it). skid: metres a second it loses each second. down: seconds it lies there. rise: seconds until it stands
export const FEEL = { link: [[1.3, 5.4], [.35, 2.7], [0, .5]], grip: 7, jolt: [[.1, .4, .5], [.05, .2, .3], [.022, .06, .13]], back: 5.5, far: [.5, .34, .11], most: [10, 6, 2.4], low: [.46, .3, 0], lowMost: [5.2, 2.6, 0], fall: 24, skid: [16, 16, 12], down: [[.5, .85], [1, 1.4]], rise: [.4, .85], roll: 5.4, crash: 4, met: 3, limp: .8, flash: .1, spot: [.2, .3, .42], stagger: .6, tremble: [.03, .024, .018], burst: 4.5, stop: { blow: .06, hard: .12, kill: .02 } };
export const SIZE = { gnome: 0, present: 0, stocking: 0, wreath: 0, snake: 0, carollittle: 0, nutcracker: 1, tree: 1, puffer: 1, carolwireless: 1, snowman: 2, hollow: 2, caroltall: 2 };
// what comes off whole: bullets take it when only this share of its life is left, a blow takes the one nearest to the place. Its own things, never what it stands or bites with
export const LOOSE = {
  gnome: [[.75, 'hat1'], [.45, 'hat0', 'sh3']], present: [[.75, 'tag', 'bow'], [.45, 'key', 'fbow']], stocking: [[.75, 'loop'], [.45, 'eye1']], wreath: [[.75, 'bow', 'tail0', 'tail1'], [.45, 'q3', 'q7']], snake: [[.75, 'b3', 'b6'], [.45, 'b9', 'b12']],
  nutcracker: [[.75, 'hat'], [.5, 'ey1'], [.25, 'lever']], tree: [[.8, 'bb1', 'bb4'], [.55, 'star'], [.3, 'bb2', 'bb6']], puffer: [[.7, 'buckle'], [.4, 'pom']], snowman: [[.85, 'bt0'], [.7, 'hat', 'bt1'], [.5, 'g0', 'k3'], [.3, 'scarf', 'g2'], [.15, 'bt2', 'k5', 'g1']],
  hollow: [[.8, 'hat'], [.5, 'scarf']], caroltall: [[.5, 'hat']], carolwireless: [[.5, 'hat']], carollittle: [[.5, 'hat']],
};
const V = () => new T.Vector3(), v1 = V(), v2 = V(), v3 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), R = Math.random, PI = Math.PI, sp = V(), sq = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), SNOW = [0xf2eedd, 0xe4e0d0, 0xc9d6d0], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function feel({ A, b, foe, kind, S, cam, tear, floor }) {
  const size = SIZE[kind] ?? 0, z = Math.min(size, 1), matter = MATTER[kind] || ['chip'];
  // x, z, vy: how it moves; y: height of its lowest point over the ground. a: turned over so far along (ex, ez); s: round itself. j: the jolt, p: where it is going, along (jx, jz)
  const o = { x: 0, z: 0, y: 0, vy: 0, a: 0, w: 0, ex: 0, ez: 1, s: 0, sv: 0, j: 0, p: 0, jx: 0, jz: 1, tw: 0, sag: 0, side: 1, t: 0, T: 0, a0: 0, s0: 0, puff: 0 }, off = [], held = new Map(), hitAt = V(), scars = [], met = new Set(); let mode = '', on = null, high = 0, white = 0, spot = .3, lifted = 0, fresh = 0, flip = 1, links = 0; let plan = (LOOSE[kind] || []).slice(); debris(S, cam);
  // white where it was hit, broken where it was hit before: its materials are shared by all monsters, so the numbers are handed over right before each of its own draws
  const paint = L => { for (const m of L || []) { const u = m.material.uniforms?.uHit; if (!u) continue; const sc = m.material.uniforms.uScar, old = m.onBeforeRender; m.onBeforeRender = function (...a) { old?.apply(this, a); const w = white > 0 ? spot : 0; let same = u.value.w === 0 && w === 0; u.value.set(hitAt.x, hitAt.y, hitAt.z, w); for (let i = 0; i < 4; i++) { const c = scars[i], d = sc.value[i]; if (d.w === 0 && !c) continue; same = false; if (c) d.copy(c); else d.w = 0; } if (!same) m.material.uniformsNeedUpdate = true; }; } }; paint(A.meshes);
  const names = Object.keys(A.parts).filter(n => A.info?.[n]?.h.lengthSq() > 1e-4), bones = A.meshes?.[0]?.skeleton, middle = (n, out) => out.copy(A.info[n].c).applyMatrix4(A.parts[n].matrixWorld), keep = n => { const g = A.parts[n]; if (!held.has(n)) held.set(n, [g.position.clone(), g.quaternion.clone()]); }, lost = n => off.some(e => e.n === n);
  // the dent: at the place, on the part that was hit, so it goes along with it
  function scar(at, w) { if (!bones || b.bits) return; let n = null, bd = 1e9; for (const y of names) { if (lost(y)) continue; const d = middle(y, v1).distanceTo(at) - Math.min(.3, A.info[y].h.length() * .5); if (d < bd) { bd = d; n = y; } } if (!n) return; const i = bones.bones.indexOf(A.parts[n]); if (i < 0) return; const p = v1.copy(at).applyMatrix4(m1.copy(A.parts[n].matrixWorld).invert()), I = A.info[n]; p.sub(I.c).clamp(v2.copy(I.h).negate(), I.h).add(I.c).applyMatrix4(m1.copy(bones.boneInverses[i]).invert()); if (scars.length > 3) scars.shift(); scars.push(new T.Vector4(p.x, p.y, p.z, w / (A.root.scale.x || 1))); }
  // a part as it lies in the world now, whatever its parent does
  const put = (n, p, q) => { const g = A.parts[n]; keep(n); m1.copy(g.parent.matrixWorld).invert(); g.parent.matrixWorld.decompose(v3, q2, v2); g.position.copy(v3.copy(p).applyMatrix4(m1)); g.quaternion.copy(q2.invert().multiply(q)); g.updateMatrixWorld(true); };
  function lose(list, dir, f = 1) { for (const n of list) { const g = A.parts[n]; if (!g || !names.includes(n) || lost(n)) continue; g.updateWorldMatrix(true, true); const e = { n, p: V(), q: new T.Quaternion(), s: V(), c: V(), v: V(), a: new T.Vector3(R() * 2 - 1, (R() * 2 - 1) * .4, R() * 2 - 1).normalize(), w: 7 + R() * 9, still: false, h: Math.max(.03, Math.min(A.info[n].h.x, A.info[n].h.y, A.info[n].h.z)) }; g.matrixWorld.decompose(e.p, e.q, e.s); middle(n, e.c); e.arm = e.p.clone().sub(e.c).applyQuaternion(q1.copy(e.q).invert());
      const sd = (R() - .5) * 1.3; e.v.set(dir.x + dir.z * sd, 0, dir.z - dir.x * sd).multiplyScalar((3.4 + R() * 3) * f); e.v.y = 2.6 + R() * 2.2; off.push(e); } A.say?.('ms_tin', .5, 1.2); }
  const flying = () => mode === 'fly' || mode === 'skid', speed = () => Math.hypot(o.x, o.z), low = a => Math.abs(Math.cos(a)) * foe.h * .5 + Math.abs(Math.sin(a)) * foe.r * .85;
  const thud = (k, n) => { S.shards(v1.set(foe.pos.x, foe.pos.y - high + .06, foe.pos.z), v2.set(o.x, 0, o.z).normalize(), n, ['snow'], SNOW, .45); A.say?.('ms_plop', k, .7); };
  const F = {
    paint, size, slide: o, off, met,
    // power and how as in assets/hit.js, share = how much of its life is left
    hit(power, at, dir, how, share, dead) {
      const shot = how.kind ? how.kind === 'shot' || how.kind === 'gun' : power <= 1.5, k = shot ? 0 : how.big || power >= 3 || (how.force ?? 0) >= 9 ? 2 : 1, l = Math.hypot(dir.x, dir.z) || 1, x = dir.x / l, w = dir.z / l, up = how.up ?? 0, force = how.force ?? [2, 6, 16][k], air = o.y > .3, weak = force < 1;
      hitAt.copy(at); white = FEEL.flash; spot = FEEL.spot[k] * [1, 1.4, 2][size]; fresh = shot ? 0 : 1; o.jx = x; o.jz = w; o.p = Math.max(o.p, FEEL.jolt[size][k] * (weak ? .5 : 1)); o.j = Math.max(o.j, o.p * .45);
      if (!dead && !weak) { if (up < 0) { if (air) { o.vy = Math.min(o.vy, up); o.x = x * 2; o.z = w * 2; } else { o.x = x * 3; o.z = w * 3; } if (size < 2) go('fly', x, w); }
        else if (size < 2 && (k === 2 || air || how.kind === 'launch' || (mode && !shot))) {
          const lift = how.kind === 'launch' || air, v = Math.min(FEEL.most[size], force * FEEL.far[size]) * (.92 + R() * .16); o.x = x * v; o.z = w * v; o.vy = Math.max(lift ? o.vy : 0, lift ? up * [1, .5][size] : Math.max(1.6, Math.min(FEEL.lowMost[size], up * FEEL.low[size]))); go('fly', x, w); met.clear(); }
        else if (!mode || shot) { const v = FEEL.link[size][Math.min(k, 1)] + (size === 2 && k === 2 ? Math.min(FEEL.most[2], force * FEEL.far[2]) : 0); if (shot) { if (!mode) { o.x += x * v; o.z += w * v; const m = speed(); if (m > 3) { o.x *= 3 / m; o.z *= 3 / m; } } } else { o.x = x * v; o.z = w * v; o.tw = (links++ % 2 ? 1 : -1) * [.5, .22, .05][size]; } if (size === 2 && k === 2) { o.sag = FEEL.limp; o.side = R() < .5 ? 1 : -1; } } }
      // what comes off: the nearest thing, two at a heavy one
      if (!b.bits && !dead) { if (shot) { while (plan.length && share <= plan[0][0]) lose(plan.shift().slice(1), dir, .6); } else if (!weak) for (let i = 0; i < k && plan.length; i++) { const L = plan.map(p => [Math.min(...p.slice(1).filter(n => names.includes(n)).map(n => middle(n, v1).distanceTo(at)), 9), p]).sort((a, c) => a[0] - c[0])[0][1]; plan.splice(plan.indexOf(L), 1); lose(L.slice(1), dir); } }
      if (!shot || R() < .3) scar(at, shot ? .07 : k === 2 ? .27 : .19); const say = window.FIGHT; return dead && shot ? FEEL.stop.kill : shot || say ? 0 : k === 2 ? FEEL.stop.hard : FEEL.stop.blow;
    },
    // off its feet: it can do nothing until it stands again
    get air() { return flying(); }, get busy() { return !!mode; }, get mode() { return mode; }, get fast() { return flying() && speed() > FEEL.crash; },
    // how quickly its own body goes on moving meanwhile: limp in the air and on the ground, in a hurry when it scrambles up
    get pace() { return mode === 'up' ? 1.5 : mode ? .12 : o.j > .12 ? .3 : 1; },
    // against a wall or a car; true = hard enough to hurt
    bounce() { const v = speed(), hard = flying() && v > FEEL.crash; if (hard) { S.shards(v1.set(foe.pos.x, foe.pos.y + foe.h * .4, foe.pos.z), v2.set(-o.x / v, .5, -o.z / v), 7, matter, foe.bits, .6); thud(1, 5); o.w = 0; o.sv *= .3; } o.x *= hard ? -.16 : -.05; o.z *= hard ? -.16 : -.05; return hard; },
    slow(k) { o.x *= k; o.z *= k; },
    // the small ones burst at once, along the blow
    burst(dir, force = 0) { const f = [b.crash, b.burst, b.cut].find(x => typeof x === 'function'); if (size || !f || b.bits) return false; if (on) { A.root.position.copy(on.p); A.root.quaternion.copy(on.q); on = null; A.root.position.y += o.y; A.root.updateMatrixWorld(true); lifted = o.y; } const st = held.get('slab'); if (st) { A.parts.slab.position.copy(st[0]); A.parts.slab.quaternion.copy(st[1]); } held.clear(); f.call(b); if (lifted) { A.root.position.y -= lifted; for (const x of b.bits || []) { x.c.y += lifted / A.root.scale.y; x.g.position.y += lifted / A.root.scale.y; } lifted = 0; } if (!b.bits) return false; const lying = off.map(e => e.n), y = A.root.rotation.y, c = Math.cos(y), s = Math.sin(y), w = Math.max(FEEL.burst, Math.min(11, force * .62)); for (const x of b.bits) { if (lying.includes(x.n)) { x.v.set(0, 0, 0); x.w.set(0, 0, 0); continue; } const r = w * (.35 + R() * .85); x.v.x = x.v.x * .7 + (dir.x * c - dir.z * s) * r; x.v.z = x.v.z * .7 + (dir.x * s + dir.z * c) * r; x.v.y += .4 + R() * 1.6; x.wait = 0; } foe.pos.y -= high; high = 0; mode = ''; o.y = o.vy = o.a = o.s = o.w = o.j = o.p = 0; scars.length = 0; return true; },
    undo() { foe.pos.y -= high; high = 0; if (on) { A.root.position.copy(on.p); A.root.quaternion.copy(on.q); on = null; } if (held.size) { if (!b.bits) for (const [n, [p, q]] of held) { A.parts[n].position.copy(p); A.parts[n].quaternion.copy(q); } held.clear(); } },
    // how far it goes in this step, in the world
    push(dt, out) { out.set(o.x * dt, 0, o.z * dt); if (mode === 'fly') return out; const m = speed(); if (mode === 'skid') { const k = Math.max(0, m - FEEL.skid[size] * dt) / (m || 1); o.x *= k; o.z *= k; } else { const e = Math.exp(-FEEL.grip * dt); o.x *= e; o.z *= e; } if (speed() < .06) o.x = o.z = 0; return out; },
    pose(dt, real) {
      white = Math.max(0, white - dt); const still = (window.FIGHT?.stop || 0) > 0; if (fresh && !still && dt > .002) fresh = fresh > 1 ? 0 : fresh + 1; if (b.bits) { off.length = 0; return; }
      o.j += (o.p - o.j) * (1 - Math.exp(-48 * dt)); o.p *= Math.exp(-FEEL.back * dt); if (o.p < .004) { o.p = 0; if (o.j < .004) o.j = 0; } if (!mode) o.tw *= Math.exp(-6 * dt); o.sag = Math.max(0, o.sag - dt); over(dt);
      const shiver = fresh && still ? (flip = -flip) * FEEL.tremble[size] : 0, sag = o.sag > 0 ? Math.sin(Math.min(1, (FEEL.limp - o.sag) / .16) * PI / 2) * Math.min(1, o.sag / .4) * .15 : 0;
      if (mode || o.j || shiver || sag || Math.abs(o.tw) > .01) { const g = A.root, st = A.parts.slab; if (st) { st.updateWorldMatrix(true, false); st.matrixWorld.decompose(sp, sq, v2); } on = { p: g.position.clone(), q: g.quaternion.clone() };
        if (mode) { const h = foe.h * .5; v2.set(foe.pos.x, g.position.y + h, foe.pos.z); q1.setFromAxisAngle(v1.set(o.ez, 0, -o.ex), o.a).multiply(q2.setFromAxisAngle(Y, o.s)); g.position.sub(v2).applyQuaternion(q1); v2.y += o.y + low(o.a) - h; g.position.add(v2); g.quaternion.premultiply(q1); high = o.y; foe.pos.y += high; }
        else { v2.set(foe.pos.x, g.position.y, foe.pos.z); q1.setFromAxisAngle(v1.set(o.jz, 0, -o.jx), Math.min(.6, o.j)); if (o.tw) q1.multiply(q2.setFromAxisAngle(Y, o.tw)); if (sag) q1.premultiply(q2.setFromAxisAngle(v1.set(o.jx * o.side, 0, o.jz * o.side), sag)); g.position.sub(v2).applyQuaternion(q1).add(v2); g.quaternion.premultiply(q1); g.position.y += Math.sin(Math.min(.6, o.j)) * foe.r * (size === 2 ? .25 : .55); }
        g.position.x += o.jx * shiver; g.position.z += o.jz * shiver; if (st) { g.updateMatrixWorld(true); put('slab', sp, sq); } }
      if (!off.length) return; A.root.updateMatrixWorld(true); for (const e of off) { if (!e.still) { e.v.y -= 15 * dt; e.c.addScaledVector(e.v, dt); e.q.premultiply(q1.setFromAxisAngle(e.a, e.w * dt)); const y = floor(e.c.x, e.c.z, e.c.y) + e.h; if (e.c.y < y) { e.c.y = y; if (e.v.y < -1) { e.v.y *= -.3; e.v.x *= .6; e.v.z *= .6; e.w *= .5; } else e.still = true; } } put(e.n, v1.copy(e.arm).applyQuaternion(e.q).add(e.c).clone(), e.q); }
    },
    reset() { foe.pos.y -= high; high = 0; off.length = scars.length = 0; held.clear(); met.clear(); on = null; mode = ''; white = fresh = links = 0; plan = (LOOSE[kind] || []).slice(); for (const k in o) o[k] = 0; o.ez = o.jz = o.side = 1; },
  };
  // it goes over backwards, so that it comes down lying; from high up once more round
  function go(m, x, w) { const was = mode; mode = m; o.t = 0; if (!was || was === 'up') { o.a = was ? wrap(o.a) : 0; if (!was) o.s = 0; } if (was && Math.sign(o.ex * x + o.ez * w) < 0) o.a = -o.a; o.ex = x; o.ez = w; const T1 = Math.max(.12, (o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * FEEL.fall * o.y))) / FEEL.fall), to = PI / 2 + (T1 > .62 && !size ? 2 * PI : 0); let d = to - wrap(o.a); if (d < .3) d += PI; o.w = d / T1; o.sv = (R() < .5 ? -1 : 1) * (size ? .4 : 1 + R() * 2.4); }
  function over(dt) { if (!mode || dt <= 0) return; o.t += dt;
    if (mode === 'fly') { o.vy -= FEEL.fall * dt; o.y += o.vy * dt; o.a += o.w * dt; o.s += o.sv * dt; if (o.y <= 0 && o.vy < 0) { const v = -o.vy; o.y = o.vy = 0; mode = 'skid'; o.t = o.puff = 0; o.x *= .8; o.z *= .8; thud(Math.min(1.1, .6 + v * .05), 4 + Math.min(8, v | 0)); if (v > 12) S.shards(foe.pos, v2.set(o.jx, 0, o.jz), 5, matter, foe.bits, .5); } return; }
    if (mode === 'skid') { const v = speed(); if (v > 2.6 && (o.puff -= dt) < 0) { o.puff = .05; S.shards(v1.set(foe.pos.x, foe.pos.y + .04, foe.pos.z), v2.set(o.x / v, 0, o.z / v), 1, ['snow'], SNOW, .32); }
      if (!size && v > FEEL.roll) o.a += v / (foe.h * .5) * dt; else { const N = (Math.floor(o.a / PI) + .5) * PI, k = 1 - Math.exp(-(size ? 16 : 13) * dt); o.a += (N - o.a) * k; if (v < .3 && Math.abs(N - o.a) < .08) { mode = 'lie'; o.t = 0; const [p, q] = FEEL.down[z]; o.T = p + R() * (q - p); o.x = o.z = 0; } } o.s += o.sv * dt; o.sv *= Math.exp(-4 * dt); return; }
    if (mode === 'lie') { if (o.t > o.T) { mode = 'up'; o.t = 0; o.a0 = o.a = wrap(o.a); o.s0 = wrap(o.s); } return; }
    const u = Math.min(1, o.t / FEEL.rise[z]), k = 1 - u * u * (3 - 2 * u); o.a = o.a0 * k; o.s = o.s0 * k; if (u >= 1) { mode = ''; o.a = o.s = 0; o.j = o.p = o.tw = 0; } }
  return F;
}
