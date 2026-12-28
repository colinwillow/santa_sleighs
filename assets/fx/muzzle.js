// FIRE OUT OF A GUN'S MOUTH, for every gun (Colin, Dec 28: "The guns need to be big, loud and effective: recoil, shock, sounds, muzzle flash, smoke"). `size` says how strong (pistol 1, shotgun 1.75, minigun 2.2), `gun` how long the gun is: the fire is measured by that.
// ONE FIRE OUT OF ONE HAND (Colin, Dec 28: "looks like there's two muzzle flashes ... the longer ones are just too much ... I like them going outward and I want a little bit of one going forward, but the one that goes forward is bigger than the gun itself"): only rolling balls, no torn tongue. Short lumpy flames out of the SIDES of the mouth, others for every shot; forward at most half the gun; the middle always on the line of the barrel. Then sparks, smoke, light on him and the ground, snow that is blown away under the mouth.
//   import { muzzle } from '../fx/muzzle.js';   const M = muzzle(X, { under })      X = fx(S) of weapons/fx.js, the page's own. under(x, z, y) = height of the snow below that place, null = none there; left out = no snow flies
//   M.shot(mouth, size, { smoke, light, snow, sparks, stay, vel, wide, gun, most })      once for every shot. mouth(p, d) writes where the mouth is NOW into p and which way it points into d; it is asked every picture, so the fire stays at a gun that moves
//         stay: seconds the fire stands (.05; a fast gun a little less than from shot to shot), vel: Vector3, what the smoke goes along with (a truck), smoke, light, snow, sparks: 0 = none, 1 = as it is; wide: how far out to the sides (shotgun 1.5); gun: its length in metres (left out: size * .65); most: no wider than this share of the picture
//   M.step(dt)      once a picture, after the guns and BEFORE X.step(dt). It does nothing while nobody shoots
//   M.after(mouth, k, vel)      smoke out of a hot barrel, every picture as long as it is hot, k 0..1
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0];
export const MOUTH = { stay: .05, ahead: .5, /* so much of the gun's length the fire reaches forward, everything counted */ side: .72, /* and to each side */ out: [.95, 1.5], /* radians off the barrel */ arms: [4, 5], picture: .15, most: 6, high: 2.4 };
const HOT = [.46, .42, .34], SMOKE = [[.80, .80, .74], [.70, .71, .67], [.60, .61, .58]], SNOW = [[.95, .94, .85], [.88, .89, .82], [.74, .82, .80]], GOLD = [[1.05, .74, .24], [1.1, .92, .56], [1, .5, .15]];
export function muzzle(X, { under = null } = {}) {
  const on = [], p = V(), d = V(), r = V(), u1 = V(), a = V(), b = V(); let hot = 0;
  const ask = f => { f(p, d); d.normalize(); r.set(d.z, 0, -d.x); if (r.lengthSq() < 1e-4) r.set(1, 0, 0); r.normalize(); u1.crossVectors(d, r).normalize(); if (u1.y < 0) u1.negate(); };
  const jig = q => q.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1));
  function flame(o) { const u = Math.min(1, o.t / Math.max(.03, o.stay)), eye = X.C.eye; ask(o.mouth);
    // never wider than its share of the picture, however near the camera is
    let A = o.gun * MOUTH.ahead * o.k, W = o.gun * MOUTH.side * o.wide * o.k; /* the very first picture has no camera yet */ W = Math.min(W, !eye ? o.gun * .25 : eye.position.distanceTo(p) / eye.projectionMatrix.elements[0] * o.most * (.93 + .10 * o.k));
    // the forward flame counts too: with the barrel kicked up or turned aside it lies across the picture
    if (eye) { a.copy(p).sub(eye.position).normalize(); const c = a.dot(d); A = Math.min(A, 1.15 * W / Math.max(.25, Math.sqrt(Math.max(0, 1 - c * c)))); }
    const grow = .80 + .20 * Math.min(1, u * 2), thin = 1 - .34 * u, put = (R, z) => { const x = X.ball({ p: b, r: R * thin, c: HOT, once: .16, heat: .16 / (1 - Math.min(.97, z - .16 * u)) }); x.s = o.seed + R * 40; };
    // white in the mouth, a short roll forward that gets smaller
    for (let i = 0; i < 6; i++) { const w = i / 5, R = Math.min(A * .32, W * .72) * (1 - .55 * w); b.copy(p).addScaledVector(d, Math.min(A - R, A * (.06 + .9 * w) * grow)).addScaledVector(jig(a), R * .22); put(R, .97 - .24 * w); }
    // out of the sides: fat at the mouth, small and orange at their tips
    for (const f of o.arms) { const c = Math.cos(f.out), l = W * f.l * grow; for (let i = 0; i < 5; i++) { const w = i / 4, R = W * (.52 - .26 * w) * f.r, far = Math.max(0, l * (.30 + .70 * w) - R), g = f.g + f.bend * w; b.copy(p).addScaledVector(d, Math.min(A * .75, A * .10 + W * .55 * w + c * l * w)).addScaledVector(r, Math.cos(g) * far).addScaledVector(u1, Math.sin(g) * far).addScaledVector(jig(a), R * .12); put(R, .95 - .30 * w); } } }
  return {
    shot(mouth, size = 1, { smoke = 1, light = 1, snow = 1, sparks = 1, stay = MOUTH.stay, vel = null, wide = 1, gun = size * .65, most = MOUTH.picture } = {}) {
      let o = on.find(e => e.mouth === mouth); if (!o) { if (on.length >= MOUTH.most) on.shift(); on.push(o = { mouth }); } o.gun = gun; o.most = most; o.k = rnd(.84, 1); o.seed = rnd(0, 6.28); { const n = MOUTH.arms[0] + (Math.random() * (MOUTH.arms[1] - MOUTH.arms[0] + 1) | 0), /* one arm always goes out to a side, the others round about */ g0 = rnd(-.6, .6) + (Math.random() < .5 ? 0 : Math.PI); o.arms = Array.from({ length: n }, (_, i) => ({ g: g0 + (i === 1 ? Math.PI + rnd(-.5, .5) : (i > 1 ? i - .5 : i) / (n - 1) * 6.2832 + rnd(-.3, .3)), out: rnd(...MOUTH.out), l: i < 2 ? rnd(.85, 1) : rnd(.5, .85), r: rnd(.8, 1.1), bend: rnd(-.35, .35) })); } o.wide = wide; o.t = 0; o.stay = stay; o.first = true; ask(mouth); const big = Math.sqrt(size), vx = vel?.x || 0, vz = vel?.z || 0;
      if (light) X.light(b.copy(p).addScaledVector(d, size * .3).setY(p.y + .3), 3.4 + 3 * size, [1.2 * light, .84 * light, .42 * light], [[0, 1.1], [stay * .6, 1], [stay, .5], [stay + .09, 0]]);
      for (let i = Math.round(5 * sparks * big); i-- > 0;) X.add('spark', { p: b.copy(p).addScaledVector(d, size * .2), v: a.copy(d).multiplyScalar(rnd(7, 22) * big).addScaledVector(r, rnd(-3, 3)).addScaledVector(u1, rnd(-1.5, 3.5)), life: rnd(.12, .34), size: rnd(.03, .06) * big, c: pick(GOLD), drag: 2.4, g: 9, long: .10 });
      // the smoke rolls out ahead, then stands and goes up
      for (let i = Math.round(2 * smoke * size + .4); i-- > 0;) { const w = rnd(.1, 1); X.ball({ p: b.copy(p).addScaledVector(d, size * .25 * w), v: a.copy(d).multiplyScalar(size * 5 * w).addScaledVector(r, rnd(-.8, .8) * big).addScaledVector(u1, rnd(-.2, 1) * big).add(V(vx, 0, vz)), wait: stay * rnd(.3, 1), life: rnd(.45, 1) * big, r: rnd(.09, .19) * size ** .7, c: pick(SMOKE), drag: 4.2, g: -.6, fast: 1.4 }); }
      // the blow of it on the snow: low, outwards, ahead most of all
      if (snow && under) { b.copy(p).addScaledVector(d, size * .45); const y = under(b.x, b.z, p.y), h = p.y - y; if (y != null && h > -.2 && h < MOUTH.high) { const x0 = b.x, z0 = b.z, k = snow * size * (1 - .6 * Math.max(0, h) / MOUTH.high), n = Math.round(4 + 6 * k), w0 = Math.atan2(d.x, d.z), t0 = rnd(0, 1); for (let i = 0; i < n; i++) { const w = w0 + ((i + t0) / n - .5) * 6.2832, f = .55 + .45 * Math.cos(w - w0), x = Math.sin(w), z = Math.cos(w); X.ball({ p: b.set(x0 + x * .25 * size, y + .05, z0 + z * .25 * size), v: a.set(x, 0, z).multiplyScalar((2.5 + 4.5 * f) * Math.sqrt(k) * rnd(.8, 1.2)).setY(rnd(.25, 1.1) * k), life: rnd(.3, .6), r: rnd(.07, .15) * (.6 + .4 * size), c: pick(SNOW), drag: 4.6, g: 1.2, floor: y }); } } }
      X.sent(); },
    after(mouth, k = 1, vel = null) { hot -= k; if (hot > 0) return; hot = 3; ask(mouth); X.ball({ p, v: a.set(rnd(-.3, .3), rnd(.7, 1.5), rnd(-.3, .3)).add(vel ? b.copy(vel).multiplyScalar(.8) : b.set(0, 0, 0)), life: rnd(.6, 1.1), r: rnd(.05, .12) * (1 + k), c: pick(SMOKE), drag: 1.4, g: -.6 }); },
    step(dt) { if (!on.length || dt <= 0) return; for (let i = on.length; i--;) { const o = on[i]; if (!o.first && o.t >= o.stay) { on.splice(i, 1); continue; } flame(o); o.first = false; o.t += dt; } X.sent(); },
    get on() { return on.length; }, stop() { on.length = 0; },
  };
}
