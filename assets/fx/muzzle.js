// FIRE OUT OF A GUN'S MOUTH, for every gun (Colin, Dec 28: "The guns need to be big, loud and effective: recoil, shock, sounds, muzzle flash, smoke"). One number says how big: metres of the long tongue (pistol .7, shotgun 1.9, minigun 2.2).
// Layers: a long torn tongue, a ragged crown of short ones round the mouth, a rolling white core, sparks, smoke, light on him and the ground, snow that is blown away under the mouth. No drawn star, no drawn ring. A new shape every picture.
//   import { muzzle } from '../fx/muzzle.js';   const M = muzzle(X, { under })      X = fx(S) of weapons/fx.js, the page's own. under(x, z, y) = height of the snow below that place, null = none there; left out = no snow flies
//   M.shot(mouth, size, { smoke, light, snow, sparks, stay, vel, wide })      once for every shot. mouth(p, d) writes where the mouth is NOW into p and which way it points into d; it is asked every picture, so the fire stays at a gun that moves
//         stay: seconds the fire stands (.05; a fast gun a little less than from shot to shot), vel: Vector3, what the smoke goes along with (a truck), smoke, light, snow, sparks: 0 = none, 1 = as it is; wide: how thick for its length (shotgun 1.5)
//   M.step(dt)      once a picture, after the guns and BEFORE X.step(dt). It does nothing while nobody shoots
//   M.after(mouth, k, vel)      smoke out of a hot barrel, every picture as long as it is hot, k 0..1
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0];
export const MOUTH = { stay: .05, /* how much of it there is in its first, second .. picture */ falls: 2.2, crown: 6, wide: [.45, 1.05], most: 6, high: 2.4 };
const HOT = [.46, .42, .34], SMOKE = [[.80, .80, .74], [.70, .71, .67], [.60, .61, .58]], SNOW = [[.95, .94, .85], [.88, .89, .82], [.74, .82, .80]], GOLD = [[1.05, .74, .24], [1.1, .92, .56], [1, .5, .15]];
export function muzzle(X, { under = null } = {}) {
  const on = [], p = V(), d = V(), r = V(), u = V(), a = V(), b = V(); let hot = 0;
  const ask = f => { f(p, d); d.normalize(); r.set(d.z, 0, -d.x); if (r.lengthSq() < 1e-4) r.set(1, 0, 0); r.normalize(); u.crossVectors(d, r).normalize(); if (u.y < 0) u.negate(); };
  // out: how far off the barrel (radians), g: to which side of it
  const jet = (out, g, size, long, L, from = 0) => X.add('jet', { p: b.copy(p).addScaledVector(d, from), v: a.copy(d).multiplyScalar(Math.cos(out)).addScaledVector(r, Math.sin(out) * Math.cos(g)).addScaledVector(u, Math.sin(out) * Math.sin(g)), life: L, size, long, drag: 1 });
  function flame(size, k, dt, wide) { const L = dt * 1.9, K = size * k * rnd(.8, 1.18), hold = .03; ask(on.now);
    // seen from behind or from the front (he is seen from behind most of the time) it is thicker, and the torn tongues stand behind the balls and only look out round them
    const eye = X.C.eye, along = eye ? Math.min(1, Math.max(0, (Math.abs(b.copy(eye.position).sub(p).normalize().dot(d)) - .45) / .45)) : 0, back = K * .38 * along, fat = (1 + .45 * along) * wide;
    // the balls: they give it a body, white at the mouth, yellow and orange further out
    const n = Math.min(18, 7 + Math.round(size * 5)); for (let i = 0; i < n; i++) { const w = i / (n - 1), R = K * (.075 + .125 * Math.sin(3.1416 * (.12 + .75 * w))) * fat * rnd(.8, 1.2), o = X.ball({ p: b.copy(p).addScaledVector(d, K * (.03 + .72 * w)).addScaledVector(r, rnd(-1, 1) * K * (.05 + .10 * w) * wide).addScaledVector(u, rnd(-.8, 1.1) * K * (.05 + .10 * w) * wide), v: a.copy(d).multiplyScalar(K * 3 * w), life: L + hold, r: R, c: HOT, heat: (L + hold) * (3 - 2.1 * w), drag: 3, fast: 9 }); o.t = hold; }
    // the tongues: one long, one shorter in it, two or three to the sides, all of them forward
    jet(rnd(0, .07), rnd(0, 6.28), K, .30, L, back); jet(rnd(.03, .14), rnd(0, 6.28), K * rnd(.6, .78), .30, L, back); for (const s of [0, 3.1416]) jet(rnd(.24, .48), s + rnd(-.5, .7) * (s ? -1 : 1), K * rnd(.42, .62), .28, L, back); if (Math.random() < .6) jet(rnd(.25, .5), rnd(1, 2.1), K * rnd(.4, .58), .28, L, back);
    // the crown: short and ragged, all round the mouth
    const g0 = rnd(0, 6.28); for (let i = 0; i < MOUTH.crown; i++) jet(rnd(...MOUTH.wide) * (.6 + .4 * wide), g0 + (i + rnd(-.3, .3)) / MOUTH.crown * 6.2832, K * rnd(.18, .36) * wide, .46, L, K * .02 + back); }
  return {
    shot(mouth, size = 1, { smoke = 1, light = 1, snow = 1, sparks = 1, stay = MOUTH.stay, vel = null, wide = 1 } = {}) {
      let o = on.find(e => e.mouth === mouth); if (!o) { if (on.length >= MOUTH.most) on.shift(); on.push(o = { mouth }); } o.size = size; o.wide = wide; o.t = 0; o.stay = stay; o.first = true; ask(mouth); const big = Math.sqrt(size), vx = vel?.x || 0, vz = vel?.z || 0;
      if (light) X.light(b.copy(p).addScaledVector(d, size * .3).setY(p.y + .3), 3.4 + 3 * size, [1.2 * light, .84 * light, .42 * light], [[0, 1.1], [stay * .6, 1], [stay, .5], [stay + .09, 0]]);
      for (let i = Math.round(5 * sparks * big); i-- > 0;) X.add('spark', { p: b.copy(p).addScaledVector(d, size * .2), v: a.copy(d).multiplyScalar(rnd(7, 22) * big).addScaledVector(r, rnd(-3, 3)).addScaledVector(u, rnd(-1.5, 3.5)), life: rnd(.12, .34), size: rnd(.03, .06) * big, c: pick(GOLD), drag: 2.4, g: 9, long: .10 });
      // the smoke rolls out ahead, then stands and goes up
      for (let i = Math.round(4 * smoke * size); i-- > 0;) { const w = rnd(.1, 1); X.ball({ p: b.copy(p).addScaledVector(d, size * .25 * w), v: a.copy(d).multiplyScalar(size * 5 * w).addScaledVector(r, rnd(-.8, .8) * big).addScaledVector(u, rnd(-.2, 1) * big).add(V(vx, 0, vz)), wait: stay * rnd(.3, 1), life: rnd(.45, 1) * big, r: rnd(.09, .19) * size ** .7, c: pick(SMOKE), drag: 4.2, g: -.6, fast: 1.4 }); }
      // the blow of it on the snow: low, outwards, ahead most of all
      if (snow && under) { b.copy(p).addScaledVector(d, size * .45); const y = under(b.x, b.z, p.y), h = p.y - y; if (y != null && h > -.2 && h < MOUTH.high) { const x0 = b.x, z0 = b.z, k = snow * size * (1 - .6 * Math.max(0, h) / MOUTH.high), n = Math.round(4 + 6 * k), w0 = Math.atan2(d.x, d.z), t0 = rnd(0, 1); for (let i = 0; i < n; i++) { const w = w0 + ((i + t0) / n - .5) * 6.2832, f = .55 + .45 * Math.cos(w - w0), x = Math.sin(w), z = Math.cos(w); X.ball({ p: b.set(x0 + x * .25 * size, y + .05, z0 + z * .25 * size), v: a.set(x, 0, z).multiplyScalar((2.5 + 4.5 * f) * Math.sqrt(k) * rnd(.8, 1.2)).setY(rnd(.25, 1.1) * k), life: rnd(.3, .6), r: rnd(.07, .15) * (.6 + .4 * size), c: pick(SNOW), drag: 4.6, g: 1.2, floor: y }); } } }
      X.sent(); },
    after(mouth, k = 1, vel = null) { hot -= k; if (hot > 0) return; hot = 3; ask(mouth); X.ball({ p, v: a.set(rnd(-.3, .3), rnd(.7, 1.5), rnd(-.3, .3)).add(vel ? b.copy(vel).multiplyScalar(.8) : b.set(0, 0, 0)), life: rnd(.6, 1.1), r: rnd(.05, .12) * (1 + k), c: pick(SMOKE), drag: 1.4, g: -.6 }); },
    step(dt) { if (!on.length || dt <= 0) return; for (let i = on.length; i--;) { const o = on[i]; if (!o.first && o.t >= o.stay) { on.splice(i, 1); continue; } on.now = o.mouth; flame(o.size, Math.max(.3, 1 - MOUTH.falls * o.t / Math.max(.05, o.stay) * .25), dt, o.wide); o.first = false; o.t += dt; } X.sent(); },
    get on() { return on.length; }, stop() { on.length = 0; },
  };
}
