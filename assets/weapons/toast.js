// The toaster in play. He pushes the lever: down it goes, tick, tick, tick, and when he lets go it throws two slices of gingerbread, one round each side, that meet where he aims and come home into the slots.
// A short push is enough, they need their time anyway. Held too long it smokes and jumps in his hands, and then it throws by itself: black slices, twice as hard, which burst and do not come back.
//   const TO = await toast(S, H, F, snd);  every frame TO.step(dt, t, G or null, on, at, dir);  TO.hot = it is baking, he keeps it in his hands
import * as T from 'three';
import { make } from '../kit.js';
export const TOAST = { ready: .95, smoke: 1.5, most: 2.7, far: 13, speed: 15, back: 17, size: 1.35, wide: .3, r: .36, power: 2, burnt: 4, rest: .35, sad: 1.5 };
const V = (x, y, z) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), bez = (o, a, b, c, d, u) => { const w = 1 - u; return o.set(0, 0, 0).addScaledVector(a, w * w * w).addScaledVector(b, 3 * w * w * u).addScaledVector(c, 3 * w * u * u).addScaledVector(d, u * u * u); };
export async function toast(S, H, F, snd) {
  const K = TOAST, P = H.P, load = async id => { const A = await make('weapons/' + id); A.root.visible = false; S.scene.add(A.root); return A; }, good = [await load('slice'), await load('slice')], bad = [await load('slice_burnt'), await load('slice_burnt')], CR = [[.72, .42, .18], [.98, .92, .76], [.85, .6, .2]], BL = [[.17, .11, .08], [.3, .2, .15], [.95, .4, .12]];
  let st = 'idle', h = 0, tick = 0, cool = 0, wait = 0, gun = null, was = false; const air = [], top = V(), p = V(), n = V(), d = V(), rt = V(), up = V(0, 1, 0), m = new T.Matrix4();
  const U = () => gun.A.parts.body.userData, mouth = () => { gun.A.root.updateWorldMatrix(true, false); return top.set(...gun.A.spots.muzzle.at).applyMatrix4(gun.A.root.matrixWorld); };
  const drop = () => { if (gun) { gun.keep('fire', false); Object.assign(U(), { heat: 0, down: 0, full: false, sad: 0, pop: 0 }); } st = 'idle'; h = 0; for (const a of air) a.A.root.visible = false; air.length = 0; };
  function pop(at, dir, burnt) { mouth(); S.loud?.(top); snd.go('jump', .9, burnt ? .8 : 1); gun.keep('fire', false); gun.kick(burnt ? 3 : 1.7); Object.assign(U(), { down: 0, full: false, pop: .3, sad: burnt ? K.sad : 0 }); F.spray(top, burnt ? 16 : 10, burnt ? BL : CR, .04, 3, up, 2); F.flash(top, burnt ? .9 : .55, .05);
    const to = V().copy(at), l0 = V().copy(at).sub(top); if (l0.length() > K.far) to.copy(top).addScaledVector(l0.normalize(), K.far); d.copy(to).sub(top); const l = Math.max(1.6, d.length()); if (d.length() < 1.6 || d.dot(dir) < 0) to.copy(top).addScaledVector(dir, l); d.copy(to).sub(top).setY(0).normalize(); rt.set(-d.z, 0, d.x);
    for (const s of [-1, 1]) { const A = (burnt ? bad : good)[s < 0 ? 0 : 1]; A.root.visible = true; air.push({ A, s, burnt, u: 0, back: false, len: (l + 1.2) / K.speed, a: top.clone(), b: top.clone().addScaledVector(up, 1.1).addScaledVector(rt, s * .5), c: V().copy(to).addScaledVector(rt, s * (.6 + l * K.wide)).addScaledVector(d, -l * .25).addScaledVector(up, .25), d: to.clone(), p: top.clone(), rt: rt.clone(), spin: 0, bit: new Set(), hold: 0, age: 0 }); } st = 'air'; }
  const home = a => { a.back = true; a.u = 0; a.bit.clear(); a.a.copy(a.p); mouth(); const l = a.p.distanceTo(top); a.len = Math.max(.35, (l + 1) / K.back); a.b.copy(a.p).lerp(top, .3).addScaledVector(a.rt, a.s * (.5 + l * .22)).addScaledVector(up, .5); };
  const end = a => { a.A.root.visible = false; air.splice(air.indexOf(a), 1); if (!air.length) { st = 'rest'; wait = a.burnt ? K.sad : K.rest; } };
  // a black one breaks and takes everybody near with it
  const burst = (a, q, nn) => { F.spray(q, 26, BL, .06, 4.5, nn, 2.4); F.flash(q, .8, .06); snd.go('slam', .5, 1.1); for (const f of S.foes || []) if (f.alive !== false && !a.bit.has(f) && Math.hypot(f.pos.x - q.x, Math.max(0, f.pos.y - q.y, q.y - f.pos.y - f.h), f.pos.z - q.z) - f.r < 1.2) f.hit(K.power, q, V(f.pos.x - q.x, 0, f.pos.z - q.z).normalize()); end(a); };
  function fly(a, dt, t) { a.age += dt; if (a.hold > 0) { a.hold -= dt; if (a.hold <= 0 && !a.back) home(a); } else {
      a.u = Math.min(1, a.u + dt / a.len); if (a.back) { mouth(); a.d.copy(top); a.c.copy(top).addScaledVector(up, 1.3).addScaledVector(a.rt, a.s * .25); } bez(p, a.a, a.b, a.c, a.d, a.u); n.copy(p).sub(a.p); const l = n.length(); if (l > 1e-4) { n.divideScalar(l);
        const f = F.foeHit(a.p, n, l, K.r); if (f && !a.bit.has(f.f)) { a.bit.add(f.f); f.f.hit(a.burnt ? K.burnt : K.power * (a.back ? .5 : 1), f.p, n.clone()); snd.go('thud', .5, 1.15); snd.go('bite', .35); if (a.burnt) return burst(a, f.p, up); F.spray(f.p, 12, CR, .045, 3.2, n.clone().negate(), 2.2); }
        // the first bit goes up out of his own arms, the last one down into them: nothing stops it there
        const w = !a.back && a.u > .12 ? F.ray(a.p, n, l + .12) : null; if (w) { if (w.A) F.shake(w.A, w.bump, 2, w.p, n.clone(), 'slice', 1.2); if (a.burnt) return burst(a, w.p, w.n); F.spray(w.p, 9, w.snow ? [[1, .97, .88], ...CR] : CR, .04, 2.4, w.n); snd.go(w.snow ? 'snow' : 'thud', .5); a.p.copy(w.p).addScaledVector(w.n, .12); a.hold = .07; }
        else { a.p.copy(p); F.trail(a.p, n); } }
      if (a.u >= 1 && a.hold <= 0) { if (a.back) { snd.go('clack', .5, 1.1); gun.kick(.8); U().full = true; U().pop = .1; F.spray(top, 4, CR, .025, 1.4, up, 1); end(a); return; } if (a.burnt) return burst(a, a.p, up); a.hold = .02; } }
    // on edge at first, then flat like a thrown plate, and on edge again to fit the slot
    const flat = c01(a.age / .2) * (a.back ? c01((1 - a.u) / .2) : 1), big = .42 + (K.size - .42) * flat, r = a.A.root; a.spin += dt * 17 * a.s * flat; r.scale.setScalar(big); r.rotation.set(-1.15 * flat, P.yaw + (1 - flat) * 1.5708, 0, 'YXZ'); r.rotateZ(a.spin * flat); r.position.set(0, -.28 * big, 0).applyQuaternion(r.quaternion).add(a.p); a.A.step(dt, t); }
  return { step(dt, t, G, on, at, dir) { if (G !== gun) { drop(); gun = G; if (gun) U().full = true; } if (!gun) return; const u = U(); if (st === 'bake' && gun.open < 1) { drop(); u.full = true; }
      if (st === 'idle' && on && !was && !gun.busy) { st = 'bake'; h = 0; tick = .3; u.full = true; gun.keep('fire', true); snd.go('toast', .8); }
      if (st === 'bake') { if (h < K.ready && h + dt >= K.ready) snd.go('ding', .4, 1.5); h += dt; u.down = c01((h - .06) / .14); tick -= dt; if (tick <= 0) { tick = h < K.ready ? .22 : h > K.smoke ? .09 : .16; snd.go('tick', h > K.smoke ? .6 : .45, 1.3 + .4 * c01(h - K.ready)); } u.heat = h < K.ready ? h / K.ready : 1 + (h - K.ready) / (K.most - K.ready); if (h > K.most) pop(at, dir, true); else if (!on && h >= K.ready) pop(at, dir, h > K.smoke + .5); }
      else u.heat = Math.max(0, (u.heat || 0) - dt * 1.4);
      if (st === 'rest' && (wait -= dt) <= 0) { st = 'idle'; if (u.sad) { u.sad = 0; u.full = true; snd.go('clack', .4); } }
      for (const a of [...air]) fly(a, dt, t); was = on; },
    get hot() { return st === 'bake' || st === 'air'; }, drop, info: () => ({ st, h: +h.toFixed(2), air: air.map(a => [+a.u.toFixed(2), a.back, ...a.p.toArray().map(x => +x.toFixed(1))]) }) };
}
