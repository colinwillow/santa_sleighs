// The sack in play. In the air a pull of the trigger throws it over his head: it fills and he sinks slowly, until he lands or pulls again.
// On the ground he swings it low from right to left: somebody small goes in, struggles, and the next pull spits him out again, straight at the others.
import { floor as snowTop } from '../../pieces/corner/people/floor.js';
import * as T from 'three';
import { CAM } from '../../pieces/corner/santa/camera.js';
export const BAG = { sink: 1.35, lift: 1.6, reach: 2.2, wide: 1.25, small: { r: .75, h: 1.7 }, stay: 9, v: 21, drop: 9, hurt: 3, time: .62, hit: .46, back: 1.9, low: .2 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
export function bag(S, H, F, snd) {
  const { P, M } = H, a = V(), b = V(); let G = null, lock = false, st = 'idle', t = 0, was = false, inside = null, met = false, thump = 0, sway = 0; const fly = [];
  const mouth = v => { G.A.root.updateWorldMatrix(true, false); return v.set(...G.A.spots.muzzle.at).applyMatrix4(G.A.root.matrixWorld); }, to = s => { st = s; t = 0; };
  const high = () => !P.grounded && P.air > .12 && P.pos.y - M.floor(P.pos.x, P.pos.z, P.pos.y) > .5;
  function open() { to('float'); G.keep('float', 1); G.A.act('fill', 1); P.flip = null; P.vel.y = Math.max(P.vel.y, BAG.lift); snd.go('snow', .5, .6); snd.go('down', .25, .8); }
  function shut() { lock = true; G.keep('float', 0); G.A.act('fill', 0); to('shut'); snd.go('snap', .4, .7); }
  function swing() { to('scoop'); met = false; G.A.act('open', 1); G.keep('fire', 1); snd.go('snow', .3, 1.4); }
  // what his swing meets: the nearest small one goes in, everybody else gets a push
  function scoop(yaw) { let best = null, bl = 9; for (const f of [...(S.foes || []), ...(globalThis.HITTABLE?.(S) || [])]) { if (f.alive === false) continue; const x = f.pos.x - P.pos.x, z = f.pos.z - P.pos.z, on = x * Math.sin(yaw) + z * Math.cos(yaw), side = Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw)); if (on < -.3 || on - f.r > BAG.reach || side - f.r > BAG.wide || Math.abs(f.pos.y - P.pos.y) > 1.4) continue; const small = f.take && f.r <= BAG.small.r && f.h <= BAG.small.h, l = Math.hypot(x, z); if (small && l < bl) { bl = l; best = f; } else if (!small) { f.hit(1, V(f.pos.x, f.pos.y + .8, f.pos.z), V(x / l, 0, z / l)); snd.go('thud', .5, 1.2); } }
    if (!best) return; const p = V(best.pos.x, best.pos.y + best.h * .5, best.pos.z); best.hit(1, p, V(P.pos.x - best.pos.x, 0, P.pos.z - best.pos.z).normalize()); if (best.alive === false) return; best.take(); inside = best; F.spray(p, 12, [F.cols.WHITE, F.cols.CREAM], .045, 2.4, UP); G.A.act('kick', 1); snd.go('pop', .5, .7); snd.go('thud', .4, 1.2); }
  function spit(at, dir) { to('spit'); met = false; G.keep('carry', 0); G.keep('spit', 1); b.copy(at); fly.aim = { at: at.clone(), dir: dir.clone() }; }
  function launch() { const { at, dir } = fly.aim, p = mouth(V()), d = at.clone().sub(p); if (d.length() < 1.4 || d.dot(dir) < 0) d.copy(dir); d.normalize(); const w = F.ray(a.set(P.pos.x, P.y + 1, P.pos.z), b.copy(p).sub(a).normalize(), a.distanceTo(p)); if (w) p.copy(w.p).addScaledVector(b, -.3); d.y += .05; fly.push({ f: inside, p, v: d.multiplyScalar(BAG.v), a: 0, t: 0, ax: V(d.z, 0, -d.x).normalize() }); inside = null; G.A.act('kick', 0); G.A.act('open', 0); G.A.act('fire', 1); F.spray(p, 16, [F.cols.WHITE, F.cols.CREAM, F.cols.GOLD], .045, 3.4, d.clone().normalize()); snd.go('pop', .8, .75); snd.go('slam', .4, 1.4); }
  // it was too long in there: out it comes by itself, at his feet
  function burst() { const f = inside; inside = null; G.keep('carry', 0); for (const n of ['kick', 'open']) G.A.act(n, 0); f.put(V(P.pos.x + Math.sin(P.yaw) * 1.5, 0, P.pos.z + Math.cos(P.yaw) * 1.5)); F.spray(a.copy(f.pos).setY(f.pos.y + .5), 12, [F.cols.WHITE, F.cols.CREAM], .045, 3, UP); snd.go('pop', .6, .8); to('shut'); }
  function flying(dt) { for (const s of [...fly]) { s.t += dt; s.v.y -= BAG.drop * dt; const l = s.v.length() * dt, d = b.copy(s.v).normalize().clone(), e = F.foeHit(s.p, d, l + .1, s.f.r * .6), w = F.ray(s.p, d, l + s.f.r * .6), f = e && (!w || e.t < w.t) ? e.f : null, low = s.p.y < snowTop(S, s.p.x, s.p.z) + .25 && s.v.y < 0; s.a += dt * 17;
      if (f || w || low || s.t > 3) { fly.splice(fly.indexOf(s), 1); const p = f ? e.p : w ? w.p : s.p.clone(), n = w && !f ? w.n : d.clone().negate(), g = p.clone().addScaledVector(V(n.x, 0, n.z), s.f.r + .1), fl = d.clone().setY(0).normalize(); s.f.put(g); if (f) f.hit(BAG.hurt, p, fl); else if (w?.A) F.shake(w.A, w.bump, 3, w.p, d, 'body', 1.5); s.f.hit(BAG.hurt, p, fl.clone().negate()); F.spray(p, 18, [F.cols.WHITE, F.cols.CREAM, F.cols.GOLD], .05, 3.6, n); snd.go('slam', .6, 1); snd.go(f ? 'thud' : w?.snow ? 'snow' : 'tok', .6, .8); } else { s.p.addScaledVector(s.v, dt); s.f.fly(s.p, s.ax, s.a); } } }
  // he hangs under it
  { const move = M.move; M.move = dt => { move(dt); if (st !== 'float') return; P.flip = null; P.frollT = 0; if (P.grounded) return; const k = Math.min(1, t / .25); P.vel.y = Math.max(P.vel.y, -BAG.sink - (1 - k) * 3); }; }
  // and the camera goes lower and further back: the street under him, the sack against the sky
  let far = 0; { const C = H.C, place = C.place; C.place = (p, dt) => { far += ((st === 'float' ? 1 : 0) - far) * (1 - Math.exp(-3.2 * dt)); if (far < .01) return place(p, dt); const d = CAM.dist, y = C.pitch; CAM.dist += BAG.back * far; C.pitch = y - BAG.low * far; place(p, dt); CAM.dist = d; C.pitch = y; }; }
  return { get busy() { return st !== 'idle'; }, get state() { return st; }, get inside() { return inside; }, fly,
    // on = the trigger; free = his body has time for it
    trig(g, on, free, at, dir) { G = g; const down = on && !was; was = on; if (!on) lock = false; if (st === 'idle' && on && high() && down) { open(); return; } if (!free) return; if (st === 'float' && down && t > .3) shut(); else if (st === 'idle' && on && !lock && P.grounded) swing(); else if (st === 'full' && on && (down || t > .5)) spit(at, dir); },
    step(dt, yaw) { t += dt; flying(dt); if (!G || st === 'idle') return;
      if (st === 'float') { sway += dt; P.lean = Math.sin(sway * 1.9) * .07; P.bank = Math.sin(sway * 1.3) * .09; if (P.grounded) { shut(); F.spray(P.pos, 6, [F.cols.WHITE], .05, 1.6, UP, 1); } }
      if (st === 'scoop') { if (!met && t > BAG.time * BAG.hit) { met = true; scoop(yaw); } if (t > BAG.time * .8) { if (inside) { G.keep('carry', 1); to('full'); } else { G.keep('fire', 0); G.A.act('open', 0); to('shut'); } } }
      if (st === 'full') { thump -= dt; if (thump < 0) { thump = .25 + Math.random() * .5; snd.go('thud', .22, 1.5); } if (t > BAG.stay) burst(); }
      if (st === 'spit') { if (!met && t > .13) { met = true; launch(); } if (t > .4) { G.keep('spit', 0); to('shut'); } }
      if (st === 'shut' && t > .22) to('idle'); } };
}
