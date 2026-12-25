// WHAT A HIT DOES TO AN ENEMY. Rules and numbers from Cyanide (12zzx_robohit.js "hitting the small robots", 12zzx_podlife.js podHurt), the pieces are ours:
//   it is knocked back and tips over its far feet, the place that was hit goes white for a tenth of a second, the part there jumps, sparks; at some shares of its life parts of its own come off and lie about; the small ones burst at the end, away from the blow.
// It sits on top of whatever the monster does by itself: pose() after its step, undo() before the next one.
import * as T from 'three';
// size: 0 small (flies back, tips), 1 medium (slides a little), 2 big (stands, only the place that was hit gives way)
// back: metres a second from one hit by a gun, a blow, a hard blow; never more than most. It slides about a ninth of that. tip: the same for tipping, radians a second. spring, damp: how it comes up again. lean: at most
export const FEEL = { back: [2.2, 3.5, 4.6], most: 4.6, tip: [2, 3.3, 4.7], tipMost: 5.2, slide: 9, spring: 115, damp: 10.5, lean: .62, lift: .24, slideBy: [1, .45, 0], tipBy: [1, .5, .12], flash: .13, spot: [.23, .33, .42], stagger: .6, stop: { blow: .04, hard: .05, kill: .085 }, upBy: [1, .5, 0], over: 8, fall: 24, drag: .4, burst: 3.4 };
export const SIZE = { gnome: 0, present: 0, stocking: 0, wreath: 0, snake: 0, carollittle: 0, nutcracker: 1, tree: 1, puffer: 1, carolwireless: 1, snowman: 2, hollow: 2, caroltall: 2 };
// what comes off, when only this share of its life is left. Its own things, never what it stands or bites with
export const LOOSE = {
  gnome: [[.75, 'hat1'], [.45, 'hat0', 'sh3']], present: [[.75, 'tag', 'bow'], [.45, 'key', 'fbow']], stocking: [[.75, 'loop'], [.45, 'eye1']], wreath: [[.75, 'bow', 'tail0', 'tail1'], [.45, 'q3', 'q7']], snake: [[.75, 'b3', 'b6'], [.45, 'b9', 'b12']],
  nutcracker: [[.75, 'hat'], [.5, 'ey1'], [.25, 'lever']], tree: [[.8, 'bb1', 'bb4'], [.55, 'star'], [.3, 'bb2', 'bb6']], puffer: [[.7, 'buckle'], [.4, 'pom']], snowman: [[.85, 'bt0'], [.7, 'hat', 'bt1'], [.5, 'g0', 'k3'], [.3, 'scarf', 'g2'], [.15, 'bt2', 'k5', 'g1']],
  hollow: [[.8, 'hat'], [.5, 'scarf']], caroltall: [[.5, 'hat']], carolwireless: [[.5, 'hat']], carollittle: [[.5, 'hat']],
};
const V = () => new T.Vector3(), v1 = V(), v2 = V(), v3 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), R = Math.random;
export function feel({ A, b, foe, kind, S, tear, floor }) {
  const size = SIZE[kind] ?? 0, o = { x: 0, z: 0, tx: 0, tz: 0, wx: 0, wz: 0, y: 0, vy: 0, sx: 0, sz: 0, sp: 0, sv: 0 }, off = [], held = new Map(), jump = new Map(), hitAt = V(); let on = null, high = 0, white = 0, spot = .3, step = 0; let lifted = 0; const plan = LOOSE[kind] || [];
  // white where it was hit: its materials are shared by all monsters, so the number is handed over right before each of its own draws
  const paint = L => { for (const m of L || []) { const u = m.material.uniforms?.uHit; if (!u) continue; const old = m.onBeforeRender; m.onBeforeRender = function (...a) { old?.apply(this, a); const w = white > 0 ? spot * Math.min(1, white / FEEL.flash * 1.6) : 0; if (u.value.w === 0 && w === 0) return; u.value.set(hitAt.x, hitAt.y, hitAt.z, w); m.material.uniformsNeedUpdate = true; }; } }; paint(A.meshes);
  const names = Object.keys(A.parts).filter(n => A.info?.[n]?.h.lengthSq() > 1e-4), middle = (n, out) => out.copy(A.info[n].c).applyMatrix4(A.parts[n].matrixWorld), keep = n => { const g = A.parts[n]; if (!held.has(n)) held.set(n, [g.position.clone(), g.quaternion.clone()]); };
  // a part as it lies in the world now, whatever its parent does
  const put = (n, p, q) => { const g = A.parts[n]; keep(n); m1.copy(g.parent.matrixWorld).invert(); g.parent.matrixWorld.decompose(v3, q2, v2); g.position.copy(v3.copy(p).applyMatrix4(m1)); g.quaternion.copy(q2.invert().multiply(q)); g.updateMatrixWorld(true); };
  function lose(list, dir) { for (const n of list) { const g = A.parts[n]; if (!g || !names.includes(n) || off.some(e => e.n === n)) continue; g.updateWorldMatrix(true, true); const e = { n, p: V(), q: new T.Quaternion(), s: V(), c: V(), v: V(), a: new T.Vector3(R() * 2 - 1, (R() * 2 - 1) * .4, R() * 2 - 1).normalize(), w: 4 + R() * 4, still: false, h: Math.max(.03, Math.min(A.info[n].h.x, A.info[n].h.y, A.info[n].h.z)) }; g.matrixWorld.decompose(e.p, e.q, e.s); middle(n, e.c); e.arm = e.p.clone().sub(e.c).applyQuaternion(q1.copy(e.q).invert());
      e.v.subVectors(e.c, foe.pos).setY(0); if (e.v.lengthSq() < 1e-3) e.v.set(R() - .5, 0, R() - .5); e.v.normalize().multiplyScalar(1.2 + R() * .8); e.v.y = 1.8 + R() + (size ? 1 : 0); if (dir) e.v.addScaledVector(dir, 1.6); off.push(e); tear(e.c, e.v, 5); } A.say?.('ms_tin', .5, 1.2); }
  return {
    // its light version for far away goes white, too
    paint, size, slide: o, off,
    // power and how as in assets/hit.js, share = how much of its life is left. Gives back how long everything about it stands still
    hit(power, at, dir, how, share, dead) {
      const k = how.big || power >= 3 ? 2 : (how.kind ? how.kind === 'shot' || how.kind === 'gun' : power <= 1.5) ? 0 : 1, l = Math.hypot(dir.x, dir.z) || 1, x = dir.x / l, z = dir.z / l; hitAt.copy(at); white = FEEL.flash; spot = FEEL.spot[k] * [1, 1.5, 2.2][size]; const v = (how.force ?? FEEL.back[k]) * FEEL.slideBy[size], w = FEEL.tip[k] * FEEL.tipBy[size], most = Math.max(FEEL.most, v);
      o.x += x * v; o.z += z * v; let m = Math.hypot(o.x, o.z); if (m > most) { o.x *= most / m; o.z *= most / m; } o.wx += z * w; o.wz -= x * w; m = Math.hypot(o.wx, o.wz); if (m > FEEL.tipMost) { o.wx *= FEEL.tipMost / m; o.wz *= FEEL.tipMost / m; }
      // struck out of the air: down
      if (how.up < 0 && o.y > .02) o.vy = Math.min(o.vy, how.up);
      const up = (how.up ?? 0) * FEEL.upBy[size]; if (up > 0 && !dead) { o.vy = Math.max(o.vy, up); if (up >= FEEL.over && !size) { const T1 = (o.vy + Math.sqrt(o.vy * o.vy + 2 * FEEL.fall * o.y)) / FEEL.fall; o.sx = z; o.sz = -x; o.sv = (Math.PI * 2 - o.sp) / T1; } }
      // the part that was hit gives way by itself
      if (!b.bits) { let n = null, bd = 1e9; for (const y of names) { if (off.some(e => e.n === y)) continue; const d = middle(y, v1).distanceTo(at) - Math.min(.3, A.info[y].h.length() * .5); if (d < bd) { bd = d; n = y; } } if (n) { const q = jump.get(n) || { d: V(), v: V() }; q.v.addScaledVector(dir, [1.1, 2, 3][k] * [1, 1.15, 1.6][size]).clampLength(0, 5); jump.set(n, q); } }
      while (step < plan.length && share <= plan[step][0]) { if (!dead && !b.bits) lose(plan[step].slice(1), dir); step++; if (size === 0 && step === 2) { o.wx *= 1.7; o.wz *= 1.7; } }
      return dead ? FEEL.stop.kill : k === 2 ? FEEL.stop.hard : k ? FEEL.stop.blow : 0;
    },
    // in the air: it can do nothing until it is down again
    get air() { return o.y > .02 || o.vy > 0; },
    // against a wall
    bounce() { if (Math.hypot(o.x, o.z) > 5) { tear(v1.copy(foe.pos).setY(foe.pos.y + foe.h * .5), v2.set(-o.x, 1, -o.z).multiplyScalar(.15), 6); A.say?.('ms_plop', .8, .8); } o.x *= -.25; o.z *= -.25; },
    // the small ones do not fall over first: they burst at once, away from the blow
    burst(dir, force = 0) { const f = [b.crash, b.burst, b.cut].find(x => typeof x === 'function'); if (size || !f || b.bits) return false; if (on) { A.root.position.copy(on.p); A.root.quaternion.copy(on.q); on = null; A.root.position.y += o.y; A.root.updateMatrixWorld(true); lifted = o.y; } held.clear(); f.call(b); if (lifted) { A.root.position.y -= lifted; for (const x of b.bits || []) { x.c.y += lifted / A.root.scale.y; x.g.position.y += lifted / A.root.scale.y; } lifted = 0; } if (!b.bits) return false; const lying = off.map(e => e.n), y = A.root.rotation.y, c = Math.cos(y), s = Math.sin(y), w = Math.max(FEEL.burst, Math.min(9, force)); for (const x of b.bits) { if (lying.includes(x.n)) { x.v.set(0, 0, 0); x.w.set(0, 0, 0); continue; } const r = w * (.35 + R() * .9); x.v.x += (dir.x * c - dir.z * s) * r; x.v.z += (dir.x * s + dir.z * c) * r; x.v.y += 1 + R() * 1.8; x.wait = 0; } foe.pos.y -= high; high = o.y = o.vy = o.sp = o.sv = 0; return true; },
    undo() { foe.pos.y -= high; high = 0; if (on) { A.root.position.copy(on.p); A.root.quaternion.copy(on.q); on = null; } if (held.size) { if (!b.bits) for (const [n, [p, q]] of held) { A.parts[n].position.copy(p); A.parts[n].quaternion.copy(q); } held.clear(); } },
    // how far it slides in this step, in the world
    push(dt, out) { out.set(o.x * dt, 0, o.z * dt); const e = Math.exp(-(o.y > .02 || o.vy > 0 ? FEEL.drag : FEEL.slide) * dt); o.x *= e; o.z *= e; if (Math.hypot(o.x, o.z) < .06) o.x = o.z = 0; return out; },
    pose(dt, real) {
      white = Math.max(0, white - real); if (o.vy || o.y > 0) { o.vy -= FEEL.fall * dt; o.y += o.vy * dt; o.sp += o.sv * dt; if (o.y <= 0) { o.y = o.sp = o.sv = 0; if (o.vy < -2.5) { o.wx *= .5; o.wz *= .5; tear(foe.pos, v1.set(0, 1, 0), 3, [0xe4e0d0, 0xc9d6d0]); A.say?.('ms_plop', .6, 1); } o.vy = 0; } }
      if (!b.bits) { for (let i = 0; i < 3; i++) { const h = Math.min(.017, dt / 3); o.wx += (-FEEL.spring * o.tx - FEEL.damp * o.wx) * h; o.wz += (-FEEL.spring * o.tz - FEEL.damp * o.wz) * h; o.tx += o.wx * h; o.tz += o.wz * h; }
        const a = Math.hypot(o.tx, o.tz); if (a > .003 || o.y > 0) { const g = A.root, c = Math.min(FEEL.lean + (o.y > 0 ? .4 : 0), a); on = { p: g.position.clone(), q: g.quaternion.clone() }; if (a > .003) { q1.setFromAxisAngle(v1.set(o.tx / a, 0, o.tz / a), c); v2.set(foe.pos.x, g.position.y, foe.pos.z); g.position.sub(v2).applyQuaternion(q1).add(v2); g.quaternion.premultiply(q1); } if (o.sp) { q1.setFromAxisAngle(v1.set(o.sx, 0, o.sz), o.sp); v2.set(foe.pos.x, g.position.y + foe.h * .5, foe.pos.z); g.position.sub(v2).applyQuaternion(q1).add(v2); g.quaternion.premultiply(q1); } g.position.y += Math.sin(c) * FEEL.lift * (foe.r / .4) * (size === 2 ? .3 : 1) + o.y; high = o.y; foe.pos.y += high; } }
      else { off.length = 0; jump.clear(); return; } if (!jump.size && !off.length) return; A.root.updateMatrixWorld(true);
      for (const [n, j] of jump) { const k = 330, c = 15, s = Math.max(1, Math.ceil(dt * 120)), h = dt / s; for (let i = 0; i < s; i++) { j.v.addScaledVector(j.d, -k * h).multiplyScalar(Math.exp(-c * h)); j.d.addScaledVector(j.v, h); } if (j.d.lengthSq() < 1e-6 && j.v.lengthSq() < 1e-3) { jump.delete(n); continue; } if (off.some(e => e.n === n)) continue; const g = A.parts[n]; g.matrixWorld.decompose(v1, q1, v2); put(n, v1.add(j.d).clone(), q1.clone()); }
      for (const e of off) { if (!e.still) { e.v.y -= FEEL.fall * dt; e.c.addScaledVector(e.v, dt); e.q.premultiply(q1.setFromAxisAngle(e.a, e.w * dt)); const y = floor(e.c.x, e.c.z, e.c.y) + e.h; if (e.c.y < y) { e.c.y = y; if (e.v.y < -1) { e.v.y *= -.3; e.v.x *= .6; e.v.z *= .6; e.w *= .5; } else e.still = true; } } put(e.n, v1.copy(e.arm).applyQuaternion(e.q).add(e.c).clone(), e.q); }
    },
    reset() { foe.pos.y -= high; high = 0; off.length = 0; jump.clear(); held.clear(); on = null; step = 0; white = 0; for (const k in o) o[k] = 0; },
  };
}
