// AN EXPLOSION, the one Colin likes (the house, Dec 28), for everything that bursts, large and small. Rolling fire with a body, bright inside, one ball after the other; black smoke that stays; pieces that burn and draw a trail; its light on whatever is near.
// Never a drawn star, a ring or a disc (Colin, Dec 28: "ring sprite explosion things ... so 2-D ... horrendous"). It has no picture of its own: all of it is balls and sparks of assets/weapons/fx.js, so it costs no draw more.
//   const F = boom(X, { piece, ground });   X = the fx(S) that is there already. piece(at, v, size) = throw something real, it must fly by { g, drag: 0 } of PIECE; ground(x, z)
//   F.at(point, metres, { dir, smoke, pieces, up, light })   metres = how far the fire reaches. dir = away from the wall it bursts on (or the wall hides half of it)
//        cold: the same in snow, without fire
//   F.small(point, metres, { dir, c })   a shot that hits, something little that dies: a gulp of fire, sparks. c = colour of a puff without fire (snow, feathers)
//   F.trail(t => point or null, { r, life, hot })   smoke behind something that flies.   F.after(seconds, f).   F.step(dt) once a frame, before X.step
import * as T from 'three';
export const PIECE = { g: 22 };
// waves: balls of the first, the climbing and the late fire for 6 metres; soot: black balls, seconds they stay; lit: how far its light goes, times its size; trail: a ball of smoke every so many times its own size
export const BOOM = { waves: [20, 12, 9], soot: [9, 3.2, 5.4], lit: 3.4, trail: 1.15 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0], SOOT = [[.34, .30, .25], [.42, .39, .33]], BLACK = [[.17, .175, .16], [.22, .22, .20], [.27, .265, .235]], SNOW = [[.95, .94, .85], [.88, .89, .82], [.74, .82, .80]], GOLD = [[1.05, .72, .24], [1.1, 1, .78], [1.05, .5, .18]];
export function boom(X, { piece = null, ground = null } = {}) {
  const a = V(), b = V(), c = V(), late = [], trails = [], out = (dir, flat) => { a.set(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize(); if (dir) { const k = a.dot(dir); if (k < 0) a.addScaledVector(dir, -1.7 * k); a.addScaledVector(dir, .35).normalize(); } a.y *= flat; return a; };
  const F = { X,
    after(t, f) { late.push({ t, f }); },
    trail(at, o = {}) { if (trails.length > 26) trails.shift(); trails.push({ at, r: .6, life: 1.3, hot: .4, for: 6, t: 0, n: 0, was: null, ...o }); },
    at(p0, R = 6, { dir = null, smoke = 1, pieces = 5, up = 1, light = 1, cold = false } = {}) {
      const p = p0.clone(), n = Math.min(1.7, Math.max(.45, Math.sqrt(R / 6))), s = R > 3 ? Math.min(1.5, Math.max(.75, (R / 5) ** .35)) : Math.max(.42, .75 * (R / 3) ** .4), ball = o => { if (cold) { o.heat = 0; o.c = pick(SNOW); } X.ball(o); }; if (dir) dir = dir.clone().normalize();
      // white and thick in the middle, there at once
      for (let i = 0; i < 7; i++) { const d = out(dir, 1); ball({ p: b.copy(p).addScaledVector(d, R * rnd(0, .22)), v: d.multiplyScalar(R * rnd(.4, 1.2)), life: s * rnd(.55, .9), r: R * rnd(.34, .5), c: SOOT[0], heat: s * (R > 7 ? .8 : R < 3 ? .7 : 1.7), drag: 2.6, g: -.6, fast: 3 }); }
      // out of it the fire, rolling; what is further out is smaller and black sooner
      for (let i = BOOM.waves[0] * n; i-- > 0;) { const d = out(dir, .8), k = rnd(.5, 1), L = s * rnd(.9, 1.6); ball({ p: b.copy(p).addScaledVector(d, R * .2), v: d.multiplyScalar(R * 2.6 * k).setY(d.y + R * .25 * up), wait: rnd(0, .07), life: L, r: R * (.50 - .24 * k) * rnd(.8, 1.2), c: pick(SOOT), heat: L * rnd(.55, .95), drag: 3.1, g: -1.2, fast: 2.4 }); }
      // the crown climbs and rolls over
      for (let i = 0, m = BOOM.waves[1] * n; i < m; i++) { const w = i * 2.39996, u = i / m, L = s * rnd(1.4, 2.3), x = Math.cos(w), z = Math.sin(w); ball({ p: b.set(p.x + x * R * .28, p.y + R * rnd(0, .3), p.z + z * R * .28), v: a.set(x * R * .35, R * (1.7 - .7 * u) * up, z * R * .35), wait: s * (.06 + u * .5), life: L, r: R * rnd(.22, .42), c: pick(SOOT), heat: L * rnd(.7, 1), drag: 1.5, g: -.4, roll: { v: V(x * R * .9, -R * .3, z * R * .9), t0: .4 * s, t1: 1.1 * s } }); }
      // once more when one thinks it is over
      if (R > 2.5) late.push({ t: .22 * s, f: () => { const c = p.clone().add(V(rnd(-.4, .4) * R, rnd(-.1, .4) * R, rnd(-.4, .4) * R)); for (let i = BOOM.waves[2] * n; i-- > 0;) { const d = out(dir, 1), L = s * rnd(.7, 1.3); ball({ p: b.copy(c).addScaledVector(d, R * .1), v: d.multiplyScalar(R * rnd(.7, 1.9)), life: L, r: R * rnd(.2, .36), c: pick(SOOT), heat: L * rnd(.9, 1.4), drag: 2.8, g: -1, fast: 2.2 }); } } });
      // black smoke: it comes out of the fire and hangs there
      for (let i = BOOM.soot[0] * n * smoke; i-- > 0;) { const d = out(dir, .8); ball({ p: b.copy(p).addScaledVector(d, R * rnd(.2, .6)), v: d.multiplyScalar(R * rnd(.15, .5)).setY(d.y + R * rnd(.12, .34) * up), wait: s * rnd(.3, .95), life: s * rnd(BOOM.soot[1], BOOM.soot[2]), r: R * rnd(.26, .5), c: pick(BLACK), drag: .8, g: -.12, fast: .8, wind: .5 }); }
      const big = Math.sqrt(R); for (let i = cold ? 0 : 26 * n; i-- > 0;) { const d = out(dir, 1); X.add('spark', { p, v: d.multiplyScalar(R * rnd(1.6, 5)), life: s * rnd(.5, 1.5), size: .055 * big * rnd(.7, 1.3), c: pick(GOLD), drag: 1.7, g: 7, long: .35 / big }); }
      for (let i = 0; i < pieces; i++) { const d = out(dir, 1).clone(), sp = Math.sqrt(R) * rnd(4.5, 9); F.piece(p, d.multiplyScalar(sp).setY(Math.abs(d.y) * .7 + sp * rnd(.35, 1.1)), R * rnd(.05, .12)); }
      light *= Math.min(1, R / 4) ** .6; if (light && !cold) X.light(b.copy(p).addScaledVector(dir || a.set(0, 1, 0), R * .5), R * BOOM.lit, [1.35 * light, .82 * light, .38 * light], [[0, 1.2], [.12, 1], [.22 * s, .72], [.34 * s, .95], [.9 * s, .5], [1.7 * s, 0]]); },
    // it burns and smokes on its way down
    piece(p, v, size) { const p0 = p.clone(), v0 = v.clone(); if (!piece) return; piece(p0, v0, size); let t = 0; F.trail(dt => { t += dt; a.copy(p0).addScaledVector(v0, t); a.y -= PIECE.g * t * t / 2; return a.y < (ground ? ground(a.x, a.z) : 0) + .2 ? null : a; }, { r: size * 1.9, life: 1.15, hot: .35, for: 4 }); },
    // so many burning pieces fly out of it and leave smoke; how fast, how thick
    fling(p, many, speed = 10, r = .16) { for (let i = 0; i < many; i++) { const p0 = p.clone(), w = (i + rnd(0, .7)) / many * 6.2832, sp = speed * rnd(.65, 1.15), v0 = V(Math.cos(w) * sp * .62, sp * rnd(.55, .95), Math.sin(w) * sp * .62), low = p.y - .3; let t = 0; F.trail(dt => { t += dt; a.copy(p0).addScaledVector(v0, t); a.y -= 8 * t * t; return a.y < low ? null : a; }, { r: r * rnd(.7, 1.2), life: .8, hot: .42, for: 2.5 }); } },
    small(p, R = 1, { dir = null, c = null, sparks = 6 } = {}) { if (dir) dir = b.copy(dir).normalize().clone(); for (let i = 0; i < 4; i++) { const d = out(dir, 1), L = rnd(.22, .42) * (.8 + .25 * R); X.ball({ p: b.copy(p).addScaledVector(d, R * (i ? .3 : .05)), v: d.multiplyScalar(R * rnd(1, 3.4)), wait: i * .015, life: L, r: R * (i ? rnd(.26, .44) : .55), c: c || SOOT[1], heat: c ? 0 : L * (i ? rnd(.7, 1.2) : 2), drag: 3, g: -1, fast: 2.6 }); }
      if (!c && Math.random() < .5) X.ball({ p, v: a.set(rnd(-.4, .4), rnd(.6, 1.6), rnd(-.4, .4)).multiplyScalar(R), wait: .1, life: rnd(.8, 1.4), r: R * rnd(.3, .5), c: pick(BLACK), drag: 1, g: -.3, fast: 1, wind: .4 }); for (let i = 0; i < sparks; i++) { const d = out(dir, 1); X.add('spark', { p, v: d.multiplyScalar(R * rnd(4, 13)), life: rnd(.25, .6), size: .07 * Math.sqrt(R) * rnd(.7, 1.2), c: pick(GOLD), drag: 2, g: 12, long: .16 }); } },
    // snow that rolls outwards over the ground, metres far
    sweep(p, R, k = .5) { const n = Math.round(14 + 14 * k); for (let i = 0; i < n; i++) { const w = i / n * 6.2832 + rnd(-.12, .12), x = Math.cos(w), z = Math.sin(w); for (let j = 0; j < 2; j++) X.ball({ p: b.set(p.x + x * .5, p.y + .12, p.z + z * .5), v: a.set(x, 0, z).multiplyScalar(R * 4.2 * (1 - .28 * j) * rnd(.8, 1.1)).setY(rnd(.3, 1.4)), wait: j * .03, life: rnd(.45, .85), r: rnd(.16, .34) * (.8 + .6 * k), c: pick(SNOW), drag: 4.2, g: .4, floor: p.y }); } },
    step(dt) { for (let i = late.length; i--;) if ((late[i].t -= dt) <= 0) late.splice(i, 1)[0].f();
      for (let i = trails.length; i--;) { const o = trails[i], p = o.at(dt); o.t += dt; if (!p || o.t > o.for) { trails.splice(i, 1); continue; } o.was ||= p.clone(); const way = p.distanceTo(o.was), gap = o.r * BOOM.trail; for (o.n += way; o.n > gap; o.n -= gap) { c.lerpVectors(p, o.was, Math.min(1, (o.n - gap) / Math.max(way, 1e-3))); const hot = o.t < o.hot * 3 && Math.random() < .75; X.ball({ p: c, v: b.set(rnd(-.8, .8), rnd(-.2, 1), rnd(-.8, .8)).multiplyScalar(o.r), life: o.life * rnd(.7, 1.2), r: o.r * rnd(.7, 1.25), c: pick(BLACK), heat: hot ? o.life * o.hot : 0, drag: 1.4, g: -.3, fast: 1.8, wind: .3 }); } o.was.copy(p); } },
    clear() { late.length = trails.length = 0; } };
  return F;
}
// brighter, rounder fire than fx.js draws by itself. Give it X.C.body.material
export function paint(m) { const a = 'float k=z*1.75-.35-up*.42+n*.5-(1.-s)*.10;', b = 'c=k>.98?vec3(1.18,1.08,.76):k>.66?vec3(1.10,.72,.22):k>.36?vec3(.88,.33,.11):k>.16?vec3(.42,.15,.08):c;'; if (!m.fragmentShader.includes(a) || !m.fragmentShader.includes(b)) { console.warn('blast.js: fx.js has changed'); return; }
  m.fragmentShader = m.fragmentShader.replace(a, 'float k=sqrt(z)*1.42-.20-up*.30+n*.55-(1.-s)*.27;').replace(b, 'c=k>.90?vec3(1.20,1.10,.72):k>.66?vec3(1.16,.84,.30):k>.40?vec3(1.05,.50,.14):k>.18?vec3(.70,.22,.09):k>.02?vec3(.34,.13,.08):c;'); }
