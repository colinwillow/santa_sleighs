// What the room does when somebody fights in it: a weapon that lands (A.strike), a monster that walks through (A.danger, among() in ../kit.js, every frame). Everything here is what stands there anyway; it adds no triangle.
//   stools spin, plates, pies and pancakes fly and stay lying where they fall, the lamps swing, the jukebox loses its groove, till, coffee, gumballs and television answer when they are hit,
//   and the counter is cover: a blow that would have to go through it hits the counter (S.cover, asked by assets/monsters/hunt.js)
// When Santa has been away everything is back in its place.
import * as T from 'three';
import { say } from '../sound.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a);
// o: y = floor, on = top of the counter, HX, HZ (inner), CEIL, bar: [x0, x1, z0, z1], tables: [[x0, x1, z0, z1, top]], stools: [[part, x, z]], loose: [[part, its height, sound, parent, pitch]], lamps: [[part, x, z]], answers: [[act, at, r]], door: [x, z], shown(): the room is there
export function fight(o) {
  const { y, on, HX, HZ, CEIL, bar } = o, spin = o.stools.map(() => 0), sway = o.lamps.map(() => ({ a: 0, v: 0 })), out = new Map(), inv = new T.Matrix4(), m = new T.Matrix4(), q = new T.Quaternion(), e = V(), u = V(), w = V(), ONE = V(1, 1, 1); let A = null, shake = 0, wait = 0, inside = 0;
  // where a loose thing is, in the axes of the room
  const at = (g, v) => { v.copy(g.position); if (g.parent && g.parent !== A.root) { g.parent.updateMatrix(); v.applyMatrix4(g.parent.matrix); } return v; };
  const free = l => !o.held?.(l[0]);
  function launch(l, vx, vy, vz) {
    const g = A.parts[l[0]]; if (!g || g.scale.x < .5 || !free(l)) return; let s = out.get(l[0]);
    if (!s) { const kid = !!l[3]; if (kid) { launch(o.loose.find(k => k[0] === l[3]), vx * .7, vy * .8, vz * .7); g.parent.updateMatrix(); } s = { l, g, kid, p0: g.position.clone(), q0: g.quaternion.clone(), p: at(g, V()), q: g.quaternion.clone(), v: V(), w: V(), rest: false, flip: Math.random() < .5 }; if (kid) s.q.premultiply(g.parent.quaternion); out.set(l[0], s); }
    if (s.t0 > 0) return; s.t0 = .12; s.rest = false; s.v.set(vx, vy, vz); s.w.set(rnd(-9, 9), rnd(-4, 4), rnd(-9, 9)); s.flip = Math.random() < .5; s.h = s.flip ? l[1] : .004;
  }
  const land = (s, top) => { const hard = Math.abs(s.v.y); s.p.y = top + s.h; if (hard > .8) say(A.root, s.l[2], Math.min(1, .3 + hard * .16), s.l[4] || 1); if (hard > 1.6) { s.v.y = hard * (s.l[2] === 'dn_flop' ? .12 : .28); s.v.x *= .6; s.v.z *= .6; s.w.multiplyScalar(.5); } else { s.rest = true; s.v.set(0, 0, 0); } };
  function fly(dt) { for (const s of out.values()) { s.t0 -= dt;
    if (!s.rest) { const y0 = s.p.y; s.v.y -= 9.5 * dt; s.p.addScaledVector(s.v, dt); const r = .12; if (Math.abs(s.p.x) > HX - r) { s.p.x = clamp(s.p.x, r - HX, HX - r); s.v.x *= -.4; } if (Math.abs(s.p.z) > HZ - r) { s.p.z = clamp(s.p.z, r - HZ, HZ - r); s.v.z *= -.4; } if (s.p.y > CEIL - .1) { s.p.y = CEIL - .1; s.v.y *= -.3; }
      let top = y; for (const [x0, x1, z0, z1, h] of [[...bar, on], ...o.tables]) if (s.p.x > x0 && s.p.x < x1 && s.p.z > z0 && s.p.z < z1) { if (y0 - s.h >= h - .03) top = Math.max(top, h); else if (h === on) { if (s.p.z > (z0 + z1) / 2) { s.p.z = z1; s.v.z = Math.abs(s.v.z) * .3; } else { s.p.z = z0; s.v.z = -Math.abs(s.v.z) * .3; } } }
      if (s.p.y - s.h < top && s.v.y < 0) land(s, top); const a = s.w.length(); if (a > .01) s.q.premultiply(q.setFromAxisAngle(e.copy(s.w).divideScalar(a), a * dt)); }
    else { // flat on its face or on its back
      e.set(0, 1, 0).applyQuaternion(s.q); u.set(0, s.flip ? -1 : 1, 0); if (e.dot(u) < .999) { if (e.dot(u) < -.99) e.x += .1; q.setFromUnitVectors(e.normalize(), u); s.q.premultiply(q.slerp(new T.Quaternion(), Math.exp(-14 * dt))); } }
    if (!s.kid) { s.g.position.copy(s.p); s.g.quaternion.copy(s.q); } }
    for (const s of out.values()) if (s.kid) { const P = s.g.parent; P.updateMatrix(); inv.copy(P.matrix).invert().multiply(m.compose(s.p, s.q, ONE)).decompose(s.g.position, s.g.quaternion, e); } }
  const tidy = () => { for (const s of out.values()) { s.g.position.copy(s.p0); s.g.quaternion.copy(s.q0); } out.clear(); };
  // a blow at p (room axes) from direction d
  function blow(p, d, f) { const R = .45 + .3 * Math.min(2, f); let did = false;
    o.stools.forEach(([n, x, z], i) => { const l = Math.hypot(p.x - x, p.z - z); if (l < R + .1 && p.y < on + .1 && p.y > y) { spin[i] += ((p.x - x) * d.z - (p.z - z) * d.x < 0 ? -1 : 1) * (7 + 9 * Math.min(2, f)); say(A.root, 'di_bearing', .8); did = true; } });
    for (const l of o.loose) { const g = A.parts[l[0]]; if (!g) continue; const s = out.get(l[0]); s ? w.copy(s.p) : at(g, w); const k = w.distanceTo(p); if (k > R) continue; const a = (1.4 - k / R) * Math.min(2, .5 + f); e.set(w.x - p.x, 0, w.z - p.z).normalize().multiplyScalar(.6).add(d).multiplyScalar(1.7 * a * rnd(.7, 1.2)); launch(l, e.x + rnd(-.4, .4), 1.2 + 1.1 * a * rnd(.7, 1.2), e.z + rnd(-.4, .4)); did = true; }
    o.lamps.forEach(([n, x, z], i) => { const l = Math.hypot(p.x - x, p.z - z); if (l < 1.6) sway[i].v += (d.x >= 0 ? 1 : -1) * f * (1.6 - l) * 1.6; });
    for (const [k, c, r] of o.answers) if (Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]) < r + .12 * f) { A.hit(k); did = true; }
    if (f >= 1) shake = Math.max(shake, .5 * f); return did; }
  const local = v => A.root.worldToLocal(v), here = p => Math.abs(p.x) < HX && Math.abs(p.z) < HZ && p.y > -.6 && p.y < CEIL + .2;
  // a line on the floor from a to b meets the counter: where
  const bars = (a, b) => { let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[a.x, b.x - a.x, bar[0], bar[1]], [a.z, b.z - a.z, bar[2], bar[3]]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return null; continue; } const s = (lo - p) / d, r = (hi - p) / d; t0 = Math.max(t0, Math.min(s, r)); t1 = Math.min(t1, Math.max(s, r)); } return t0 < t1 && t0 > 0 && t1 < 1 ? V(a.x + (b.x - a.x) * t0, on - .1, a.z + (b.z - a.z) * t0) : null; };
  return { out: n => out.has(n), get busy() { return out.size > 0; }, blow, tidy,
    ready(B) { A = B; const was = new Map(); let step = 0, asked = null;
      A.strike = (force, side, h) => { if (!h?.p || !o.shown(A)) return false; A.root.updateWorldMatrix(true, false); const p = local(h.p.clone()); if (!here(p)) return false; const d = h.d ? h.d.clone().transformDirection(inv.copy(A.root.matrixWorld).invert()) : V(0, 0, side || 1); d.y = 0; blow(p, d, force); return false; };
      const cover = (from, to, foe) => { if (!A.root.parent) return false; A.root.updateWorldMatrix(true, false); const a = local(V().copy(from)), b = local(V().copy(to)); if (!here(a) || !here(b)) return false; const c = bars(a, b); if (!c) return false; const d = V(b.x - a.x, 0, b.z - a.z).normalize(); c.addScaledVector(d, .3); blow(c, d, 2); say(A.root, 'st_wood', 1, .7); return true; };
      A.danger = (S, P, dt) => { if (asked !== S) { asked = S; (S.cover ||= []).push(cover); } if (!S.foes?.length) return; A.root.updateWorldMatrix(true, false); local(u.copy(P.pos)); const he = here(u); let any = false;
        for (const f of S.foes) { if (f.alive === false || f.pos.y < -20) { was.delete(f); continue; } const p = local(V().copy(f.pos)); let k = was.get(f); if (!k) { was.set(f, k = { p: p.clone(), v: V(), in: false }); continue; } k.v.lerp(e.copy(p).sub(k.p).divideScalar(Math.max(dt, .004)), .3); k.p.copy(p); const sp = Math.hypot(k.v.x, k.v.z), now = here(p);
          // through the door, whether it is open or not
          if (he && !now && sp > .3 && Math.hypot(p.x - o.door[0], p.z - o.door[1]) < 1.3 + f.r && !A.state.open?.to) { A.act('open', true); shake = 1; }
          if (now && !k.in && o.shown(A)) { A.hit('juke_skip'); o.lamps.forEach((_, i) => { sway[i].v += rnd(-1, 1); }); } k.in = now; if (!now || !o.shown(A)) continue; any = true; if (sp < .25) continue;
          if (f.r > .55) { step -= dt * sp; if (step < 0) { step = .75; shake = Math.max(shake, Math.min(1, f.r * .8)); } }
          o.stools.forEach(([n, x, z], i) => { const dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) < f.r + .38 && Math.abs(spin[i]) < 6) { spin[i] = (dx * k.v.z - dz * k.v.x > 0 ? 1 : -1) * (6 + sp * 5); say(A.root, 'di_bearing', .7); } });
          for (const l of o.loose) { const g = A.parts[l[0]]; if (!g) continue; const s = out.get(l[0]); s ? w.copy(s.p) : at(g, w); if (w.y < p.y + f.h && Math.hypot(w.x - p.x, w.z - p.z) < f.r + (s ? .1 : .3) && !(s && !s.rest)) launch(l, k.v.x * 1.1 + rnd(-.5, .5), s ? rnd(.6, 1.4) : rnd(1.6, 2.8), k.v.z * 1.1 + rnd(-.5, .5)); } }
        inside = any ? 1 : 0; }; },
    // after everything else has moved
    step(dt, p) { if (!A) return; dt = Math.min(dt, .05); o.stools.forEach(([n], i) => { if (!spin[i]) return; p[n].rotation.y += spin[i] * dt; p[n].rotation.z = Math.sin(p[n].rotation.y * 2) * Math.min(.05, Math.abs(spin[i]) * .003); spin[i] *= Math.exp(-.8 * dt); if (Math.abs(spin[i]) < .15) { spin[i] = 0; p[n].rotation.z = 0; } });
      o.lamps.forEach(([n, x], i) => { const s = sway[i]; if (!s.a && !s.v) return; s.v += (-22 * s.a - .8 * s.v) * dt; s.a = clamp(s.a + s.v * dt, -.8, .8); if (Math.abs(s.a) + Math.abs(s.v) < .004) s.a = s.v = 0; const g = p[n], c = Math.cos(s.a), n2 = Math.sin(s.a); g.rotation.z = s.a; g.position.x = x - c * x + n2 * CEIL; g.position.y = CEIL - n2 * x - c * CEIL; });
      if (out.size) fly(dt);
      // a heavy step: what still stands there hops
      if (shake > 0) { shake = Math.max(0, shake - dt * 2.2); for (const [i, l] of o.loose.entries()) { if (l[3] || out.has(l[0]) || !free(l)) continue; const g = p[l[0]]; if (!g) continue; const y0 = g.userData.y0 ??= g.position.y; g.position.y = y0 + Math.abs(Math.sin(shake * 15 + i * 1.7)) * .03 * shake; } } },
  };
}
