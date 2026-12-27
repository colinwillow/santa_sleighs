// What happens, second by second (BEATS), and what it does to the car, the lens and his hand. All places are the car's own (metres, x to his left, z forward).
import * as T from 'three';
import { LEN, SPEED, wave } from './scene.js';
import { Build } from '../../pieces/corner/build.js';
import { egg } from '../../assets/yard/util.js';
import { gnome, picket, rail, chip, lump, clay, plume, present } from './things.js';
/* t = the moment of the hit, a = how hard */
export const BEATS = [{ t: 10.58, n: 'fence', a: 1 }, { t: 2.2, n: 'mailbox', a: .8 }, { t: 5.5, n: 'gnome_hood', a: .7 }, { t: 8.7, n: 'snowman', a: 1 }, { t: 9.55, n: 'presents', a: .5 }];
const beat = n => BEATS.find(b => b.n === n).t, rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* seconds since something happened, -LEN/2 .. LEN/2 */
const since = (t, t0) => { let s = (t - t0) % LEN; if (s > LEN / 2) s -= LEN; if (s < -LEN / 2) s += LEN; return s; }, ring = (s, f, d) => Math.exp(-s * d) * Math.sin(s * f), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export async function beats(F) {
  const { M, sc } = F, E = {}, fly = [], R = rnd(4711), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), BUMP = 3.35, ruts = [];
  /* what flies goes over the bonnet (0) or low past the door (1): his face stays free */
  const lane = l => l ? [[1.35 + R() * .9, .12 + R() * .25, BUMP - .5 - R() * 2.2], [.3 + R() * 1.2, .5 + R() * 1.3, -2 - R() * 4]] : [[-1.3 + R() * 1.4, 1.0 + R() * .5, BUMP - .9 - R() * 1.2], [(R() - .5) * 1.6, 3.6 + R() * 2.6, 1 - R() * 3]];
  /* a thing in the air: from p with speed v, tumbling w (radians a second); air = how fast the wind takes it back past the car; from, to: seconds after the hit it can be seen */
  const thrown = (g, t0, p, v, w, o = {}) => { sc.add(g); g.scale.setScalar(o.k || 1); fly.push({ g, t0, p, v, w, r: o.r || [R() * 6, R() * 6, R() * 6], air: o.air ?? 9, gr: o.g ?? 7, from: o.from ?? 0, to: o.to ?? 2.2 }); return g; };
  E.jolt = t => { let j = 0; for (const b of BEATS) { const s = since(t, b.t); if (s > 0 && s < 2.5) j += b.a * ring(s, 17, 4.2); } return j; };
  E.shake = t => { const j = E.jolt(t); return { x: .02 * wave(t, 9), y: .035 * wave(t, 23) + .018 * wave(t, 41, 1) + .10 * j, pitch: .010 * wave(t, 19, 2) - .045 * j, yaw: .012 * wave(t, 5), roll: .030 + .016 * wave(t, 13, 1) + .02 * j }; };
  E.lens = t => { const j = E.jolt(t); return { x: .012 * wave(t, 37), y: .014 * wave(t, 53, 1) + .03 * j, roll: .008 * wave(t, 29, 2) + .012 * j }; };
  /* the arm over the door */
  E.HANG = { p: [1.18, .74, .36], along: [.80, .50, .30], fingers: [.30, -.85, .35], pole: [.9, .1, -.3] }; E.hand = t => E.HANG;
  /* --- the fence: whole until the bumper is there, then every picket for itself */
  { const t0 = beat('fence'), x0 = -3.2, x1 = 3.4, whole = E.fence = new T.Group(); sc.add(whole); for (let x = x0, i = 0; x < x1; x += .19, i++) { const hit = Math.abs(x) < 1.55, near = x > .2, g = picket(M, 1.0 + .03 * (i % 2), i, hit && i % 3 === 0); g.position.set(x, .56, 0); whole.add(g); if (!hit) continue; const c = picket(M, i % 3 ? 1.0 : .62, i, i % 3 !== 1); thrown(c, t0, ...lane(i % 4 === 0), [(R() - .5) * 16, (R() - .5) * 10, (R() - .5) * 18], { r: [0, 0, (R() - .5) * .6] }); g.userData.hit = 1; }
    for (const y of [.36, .80]) { const g = rail(M, x1 - x0); g.position.set((x0 + x1) / 2, y, -.04); whole.add(g); g.userData.hit = 1; for (const l of [.9, .7]) thrown(rail(M, l), t0, ...lane(0), [R() * 5, R() * 9 - 4, R() * 12 - 6]); }
    for (let i = 0; i < 46; i++) thrown(chip(M, i), t0, ...lane(i % 2), [R() * 20, R() * 20, R() * 20], { to: 1.6 });
    for (let i = 0; i < 40; i++) thrown(lump(M, .02 + R() ** 2 * .09, i), t0, ...lane(i % 3 > 0), [R() * 5, R() * 5, R() * 5], { to: 1.8 }); }
  /* --- the gnome who stood behind it: off the bumper and at the lens */
const path = (P, s) => { let i = 0; while (i < P.length - 2 && s > P[i + 1][0]) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], k = Math.min(1, Math.max(0, (s - b[0]) / (c[0] - b[0]))), h = c[0] - b[0]; return b.slice(1).map((v, n) => { const w = c[n + 1], m0 = c === a ? 0 : (w - a[n + 1]) / (c[0] - a[0] || 1) * h, m1 = d === b ? 0 : (d[n + 1] - v) / (d[0] - b[0] || 1) * h, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * w + (k3 - k2) * m1; }); };
  /* [seconds, x, y, z, turned up, round, over] */
  const HOP = E.HOP = [[0, 1.2, .35, 3.05, 0, .3, 0], [.16, 1.44, .36, 2.40, -.15, .3, -.12], [.42, 1.50, .33, 1.92, -.42, .30, -.62], [.80, 1.66, .40, 2.05, -.30, .15, -.95], [1.1, 2.05, .34, 1.6, .7, -.4, -1.4], [1.4, 2.7, .2, -1.5, 3.5, -1.2, -2.4], [1.75, 3.4, -.4, -9, 7, -2, -4]], first = E.first = gnome(M); first.scale.setScalar(.58); sc.add(first); for (let i = 0; i < 9; i++) thrown(clay(M, i), beat('fence') + .04, [1.35 + R() * .3, .2 + R() * .3, 2.4], [R() * 1.4 - .5, .8 + R() * 2, -.6 - R()], [R() * 14, R() * 14, R() * 14], { air: 4 });
  /* --- presents: a heap of them, they go up over the bonnet */
  [[.20, .13, .15, 0xb8402c, 0xe2dcc8], [.15, .15, .15, 0x3f7f78, 0xb8402c], [.25, .09, .16, 0xd8cda8, 0xb8402c], [.13, .10, .13, 0x4a6f86, 0xe2dcc8]].forEach((p, i) => thrown(present(M, ...p), beat('presents') + i * .06, [-.2 + i * .35, .5, BUMP], [.4 + i * .55, 4.6 + i * .4, 1.2], [2 + i, 3 - i, 2.4], { g: 6, air: 4.5, to: 2.0 }));
  /* --- fire: long tongues behind the two engines, with smoke that comes out in puffs, n of them on their way at any time */
  const fire = []; for (const s of [1, -1]) { const g = plume(M, 4.4, .56); sc.add(g); fire.push([g, s]); } const puffs = []; for (let i = 0; i < 44; i++) { const g = lump(M, .5, 200 + i); g.traverse(m => { m.renderOrder = 0; }); sc.add(g); puffs.push([g, i % 2 ? 1 : -1, i / 44, R(), R()]); }
  /* snow that the front wheel throws up, without end */
  const spray = []; for (let i = 0; i < 130; i++) { const g = lump(M, .02 + R() ** 2 * .13, 300 + i); sc.add(g); spray.push([g, i % 4 ? 1 : -1, i / 130, 1 + (R() - .5), 2 + R() * 3, R()]); }
  /* what the wind tears off the cigar: sparks and a thin rag of smoke */
  const sparks = [], rags = []; for (let i = 0; i < 26; i++) { const b = new Build(), l = .04 + R() * .10; b.seg([0, 0, 0], [0, 0, -l], .012, 0xffb24a, 0); const g = new T.Group(), k = .003 + R() * .003; b.box(-k, k, -k, k, -l, 0, { c: i % 3 ? 0xffb24a : 0xfff0b8, e: 1, ink: 0 }); b.L.a.length = 0; g.add(...b.meshes(M)); sc.add(g); sparks.push([g, i / 26, R(), R(), R()]); } for (let i = 0; i < 40; i++) { const g = lump(M, .055 + R() * .035, 0, { c: i % 3 ? 0x8f8b7c : 0xa8a291, e: .8, hull: 0, ink: 0 }); sc.add(g); rags.push([g, i / 40, R(), R()]); }
  /* snow in the air */
  const flakes = []; for (let i = 0; i < 130; i++) { const b = new Build(), k = .006 + R() * .009; egg(b, 0, 0, 0, k, k, k * 3.2, { c: 0xe4dfcc, e: .5, ink: 0, hull: 0 }, 6, 4); const g = new T.Group(); g.add(...b.meshes(M)); sc.add(g); flakes.push([g, R() * 9 - 4, R() * 6, R(), 4 + (i % 4)]); }
  const m = V(), tilt = new T.Quaternion(), eu = new T.Euler();
  E.at = t => { const car = F.car, dz = F.fz || 0; E.jol = E.jolt(t);
    const s0 = since(t, beat('fence')); E.fence.position.set(car.position.x, 0, car.position.z + BUMP - SPEED * s0); E.fence.visible = s0 > -.6 && s0 < 3.5; for (const g of E.fence.children) g.visible = !(g.userData.hit && s0 > 0);
    for (const f of fly) { const s = since(t, f.t0), on = s >= f.from && s < f.to; f.g.visible = on; if (!on) continue; const y = f.p[1] + f.v[1] * s - f.gr * s * s / 2; f.g.position.set(car.position.x + f.p[0] + f.v[0] * s, y, car.position.z + f.p[2] + f.v[2] * s - f.air * s * s); f.g.rotation.set(f.r[0] + f.w[0] * s, f.r[1] + f.w[1] * s, f.r[2] + f.w[2] * s, 'YXZ'); if (y < -.3) f.g.visible = false; }
    { const s = since(t, beat('fence')); first.visible = s > 0 && s < 1.75; if (first.visible) { const h = path(HOP, s); first.position.set(...h.slice(0, 3)).add(m.set(car.position.x, 0, car.position.z)); first.rotation.set(h[3], h[4], h[5], 'YXZ'); } }
    for (const [g, s] of fire) { const e = F.A.parts['jet' + (s > 0 ? 'L' : 'R')]; e.updateWorldMatrix(true, false); g.position.set(0, 0, -1.55).applyMatrix4(e.matrixWorld); e.getWorldQuaternion(g.quaternion); g.quaternion.multiply(tilt.setFromEuler(eu.set(-.20 + .05 * wave(t, 31, s), -s * (.52 + .06 * wave(t, 43, s)), 0, 'YXZ'))); const k = Math.floor(t * 15 + 1e-4); g.scale.set(1 + .06 * wave(t, 66, s), 1 + .06 * wave(t, 77, s), 1 + .16 * wave(t, 99, s) + .10 * wave(t, 143)); g.children.forEach((c, i) => { c.rotation.z = k * (1.1 + i * .7) + s; }); }
    for (const [g, s, o, a, b] of puffs) { const k = (t / LEN * 13 + o) % 1; g.position.set(s * (1.6 + a * .5) + (a - .5) * k * 3, 1.0 + k * (1.0 + b * 2.2), -5.0 - k * 26).applyMatrix4(car.matrixWorld); g.scale.setScalar((.5 + a * .5) * (.5 + 2.6 * Math.sqrt(k)) * (1 - sm(.75, 1, k))); g.rotation.set(a * 6 + k * 2, b * 6, 0); }
    for (const [g, o, a, b, c] of sparks) { const k = (t / LEN * 19 + o) % 1, q = k * .55; g.position.copy(F.ember).add(m.set(q * (.5 + a * 1.1) + .03 * Math.sin(k * 20 + a * 6), q * (.2 + b * 1.2) + .03 * Math.sin(k * 17 + b * 9), -q * (.6 + c * 2.6))); g.rotation.set(-.4 * b, -(.3 + a * .5), 0); g.scale.setScalar(1.25 * (1 - k * .7)); }
    for (const [g, o, a, b] of rags) { const k = (t / LEN * 15 + o) % 1; g.position.copy(F.ember).add(m.set(.03 + k * .75 + .09 * k * Math.sin(k * 9 + a * 6), .02 + k * .5 + .16 * k * Math.sin(k * 8 + b * 3), -k * 1.7)); g.scale.setScalar((.25 + 1.5 * k) * (1 - sm(.55, 1, k))); g.rotation.set(a * 6 + k * 4, b * 6, 0); }
    for (const [g, x, y, o, n] of flakes) { const k = (t / LEN * n * 2 + o) % 1; g.position.set(car.position.x + x + 1.2 * k, y + 1.2 - 1.6 * k, car.position.z + 4 - 24 * k); g.rotation.set(-.07, -.05, 0); }
    for (const [g, s, o, vx, vy, a] of spray) { const k = (t / LEN * 17 + o) % 1, q = k * .6; g.position.set(car.position.x + s * (1.0 + vx * q * 1.8), .05 + vy * q - 7 * q * q, car.position.z + 1.6 + a * .3 - q * 15); g.visible = g.position.y > -.1; g.rotation.set(a * 9 + k * 5, k * 4, 0); }
  };
  return E;
}
