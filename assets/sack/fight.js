// The sack in a fight: what the round swing meets, small ones that fly, and the things that roll out when he is bitten. Used by index.js only.
// Monsters are S.foes (assets/monsters/hunt.js): { pos, r, h, alive, hit(power, point, dir), take, fly, put, hold, shove }.
import { floor as snowTop } from '../../pieces/corner/people/floor.js';
import * as T from 'three';
import { make } from '../kit.js';
// power, throw and push: [empty, full]. small: up to this size they fly. near: from here on he swings instead of letting go
export const BLOW = { power: [1.5, 5], throw: [5, 10], up: [3, 5], push: [.4, 1.1], small: { r: .75, h: 1.75 }, near: 2.5, wide: .52, fall: 13 };
// what may roll out: [what, how much larger, half its thickness, height of its middle]
const OUT = [['home/present', 1.25, .19, .2], ['home/present_round', 1.1, .17, .16], ['home/present_long', 1.1, .12, .13], ['finds/globe', 1.3, .14, .17]], LOST = .08, PICK = .85;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), mix = (a, k) => a[0] + (a[1] - a[0]) * k;
export function fight(S, H, C, sound, refill) {
  const { P } = H, met = new Set(), flying = [], things = [], a = V(), b = V(), d = V(), q = new T.Quaternion(); let asked = false;
  const awake = f => f.alive !== false && !f.thing && f.pos.y > -50;
  // the nearest one within reach of the swing
  const near = (more = 0) => { let best = null, bl = BLOW.near + more; for (const f of S.foes || []) { if (!awake(f) || Math.abs(f.pos.y - P.pos.y) > 1.4) continue; const l = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) - f.r; if (l < bl) { bl = l; best = f; } } return best; };
  // walls, cars and poles: is there something at this point
  const wall = (p, r) => S.solids.some(s => { if (s.foe || p.y + .1 > s.y1 || p.y + r * 2 < s.y0) return false; const x = p.x - s.x, z = p.z - s.z; if (s.r != null) return Math.hypot(x, z) < s.r + r; const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0); return Math.abs(c * x - n * z) < s.hx + r && Math.abs(n * x + c * z) < s.hz + r; });
  const dust = (p, n, v, to) => { const F = window.ARM?.F; F?.spray(p.clone(), n, [F.cols.WHITE, F.cols.CREAM, F.cols.GOLD], .05, v, to.clone(), 2); };
  function strike(f, spin) { met.add(f); const k = C.fill; d.subVectors(f.pos, P.pos).setY(0).normalize(); b.set(d.z * spin, 0, -d.x * spin).multiplyScalar(.75).addScaledVector(d, .7).normalize(); a.copy(f.pos).addScaledVector(d, -f.r * .8); a.y = Math.min(f.pos.y + f.h * .7, P.y + .9);
    const small = f.take && f.r <= BLOW.small.r && f.h <= BLOW.small.h, dir = b.clone(); if (!f.hit(mix(BLOW.power, k), a.clone(), dir)) return; dust(a, 16, 3.6, dir); sound('sk_hit', .7 + .3 * k, 1.15 - .3 * k); sound('sk_rattle', .3 + .5 * k, 1.1);
    if (f.alive === false) return; if (small) { const p = V(f.pos.x, f.pos.y + f.h * .5, f.pos.z), y = f.pos.y; f.take(); flying.push({ f, p, y, v: dir.clone().multiplyScalar(mix(BLOW.throw, k)).setY(mix(BLOW.up, k)), ax: V(dir.z, 0, -dir.x), a: 0, t: 0 }); } else if (!f.folk) { f.hold?.(.35 + .5 * k); things.push({ push: f, dir, left: mix(BLOW.push, k) * (f.h > 4 ? .15 : 1) }); } }
  // every frame of the swing: whoever the sack passes through, each of them once
  function sweep(spin) { for (const j of [6, 8, 10]) { C.ring(j, a); for (const f of [...(S.foes || []), ...(globalThis.HITTABLE?.(S) || [])]) { if (met.has(f) || !awake(f)) continue; if (a.y < f.pos.y - .5 || a.y > f.pos.y + f.h + .5 || Math.hypot(a.x - f.pos.x, a.z - f.pos.z) > f.r + BLOW.wide * (.55 + .45 * C.fill)) continue; const p = a.clone(); strike(f, spin); a.copy(p); } } }
  // ---- things out of the sack: made ahead, as soon as there is somebody who could bite
  const pool = []; async function fetchThings() { asked = true; for (const [id, z, r, h] of OUT) { const A = await make(id); A.root.scale.multiplyScalar(z); A.root.traverse(m => { m.frustumCulled = false; }); pool.push({ A, r, mid: V(0, h, 0) }); } }
  function spill(from, dir, n) { for (let i = 0; i < n && pool.length && C.fill > LOST; i++) { const o = pool.shift(), y = (Math.random() - .5) * 1.8, c = Math.cos(y), s = Math.sin(y); S.scene.add(o.A.root); things.push({ o, p: from.clone(), v: V(dir.x * c + dir.z * s, 0, dir.z * c - dir.x * s).multiplyScalar(2.2 + Math.random() * 1.6).setY(3 + Math.random()), q: new T.Quaternion().random(), t: 0, back: 0 }); refill(-LOST); } }
  // it rolls about its middle until it lies; then he only has to walk over it
  function roll(o, dt, home) { o.t += dt; const r = o.o.r; if (o.back) { o.back += dt / .42; const k = Math.min(1, o.back); home(a); o.p.lerpVectors(o.from, a, k * k * (3 - 2 * k)); o.p.y += Math.sin(k * Math.PI) * .8; if (k >= 1) { o.o.A.root.removeFromParent(); pool.push(o.o); refill(LOST); sound('sk_cloth', .6, 1.2); sound('sk_rattle', .3, 1.3); return false; } }
    else { o.v.y -= BLOW.fall * dt; b.copy(o.p).addScaledVector(o.v, dt); if (wall(b.setY(b.y - r), r)) { o.v.x *= -.4; o.v.z *= -.4; } o.p.addScaledVector(o.v, dt); const h = snowTop(S, o.p.x, o.p.z) + r; if (o.p.y < h) { if (o.v.y < -1.2) { sound('sk_tok', Math.min(.7, -o.v.y * .14), 1.1); o.v.y *= -.35; } else o.v.y = 0; o.p.y = h; const s = Math.exp(-1.9 * dt); o.v.x *= s; o.v.z *= s; } const l = Math.hypot(o.v.x, o.v.z); if (l > .12) o.q.premultiply(q.setFromAxisAngle(d.set(o.v.z / l, 0, -o.v.x / l), l * dt / r)); else o.v.x = o.v.z = 0;
      if (o.t > .9 && !S.down && Math.hypot(o.p.x - P.pos.x, o.p.z - P.pos.z) < PICK && Math.abs(o.p.y - P.pos.y) < 1) { o.back = 1e-3; o.from = o.p.clone(); } }
    const g = o.o.A.root; g.quaternion.copy(o.q); g.position.copy(o.p).sub(a.copy(o.o.mid).applyQuaternion(o.q)); return true; }
  function step(dt, home) { if (!asked && S.foes?.length) fetchThings();
    for (let i = things.length; i--;) { const o = things[i]; if (o.push) { const s = Math.min(o.left, dt * 4 * (o.left + .15)); if (o.push.alive) o.push.shove?.(o.dir.x * s, o.dir.z * s); o.left -= s; if (o.left < .02 || !o.push.alive) things.splice(i, 1); } else if (!roll(o, dt, home)) things.splice(i, 1); }
    for (let i = flying.length; i--;) { const s = flying[i]; s.t += dt; s.v.y -= BLOW.fall * dt; s.a += dt * 11; b.copy(s.p).addScaledVector(s.v, dt); const low = s.v.y < 0 && b.y < S.ground(b.x, b.z) + .3, stop = wall(d.copy(b).setY(b.y - .3), .3), other = (S.foes || []).find(f => f !== s.f && awake(f) && Math.hypot(f.pos.x - b.x, f.pos.z - b.z) < f.r + s.f.r * .7 && b.y < f.pos.y + f.h && b.y > f.pos.y);
      if (low || stop || other || s.t > 3) { flying.splice(i, 1); const e = d.copy(s.v).setY(0).normalize().clone(); s.p.y = S.ground(s.p.x, s.p.z); s.f.put(s.p.clone()); s.f.hit(1, s.p.clone().setY(s.p.y + .3), e); if (other) other.hit(2, b.clone(), e); dust(s.p, 14, 3, UP); sound('sk_down', .8, 1.1); } else { s.p.copy(b); s.f.fly(s.p, s.ax, s.a); } } }
  return { near, sweep, begin: () => met.clear(), spill, step, get met() { return met.size; }, things, flying };
}
