// What happens, second by second (BEATS), and what it does to the car, the lens and his hand. All places are the car's own (metres, x to his left, z forward).
import * as T from 'three';
import { LEN, SPEED, WAY, HOME, wave } from './scene.js';
import { Build } from '../../pieces/corner/build.js';
import { egg, limb } from '../../assets/yard/util.js';
import { gnome, toadstool, clod, plank, picket, rail, chip, lump, clay, present, splash } from './things.js';
/* t = the moment of the hit, a = how hard */
export const BEATS = [{ t: 10.58, n: 'fence', a: 1 }, { t: 2.2, n: 'mailbox', a: .8 }, { t: 5.5, n: 'gnome_hood', a: .7 }, { t: 8.7, n: 'snowman', a: 1 }, { t: 9.55, n: 'presents', a: .5 }];
const beat = n => BEATS.find(b => b.n === n).t, rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* seconds since something happened, -LEN/2 .. LEN/2 */
const since = (t, t0) => { let s = (t - t0) % LEN; if (s > LEN / 2) s -= LEN; if (s < -LEN / 2) s += LEN; return s; }, ring = (s, f, d) => Math.exp(-s * d) * Math.sin(s * f), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* the moment of the hit that is shown in the first picture */
const SHOW = .42;
export async function beats(F) {
  const { M, sc } = F, E = {}, fly = [], R = rnd(4711), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), put = f => { const b = new Build(), g = new T.Group(); f(b); g.add(...b.meshes(M)); sc.add(g); return g; };
  /* a thing in the air. p, r: where it is and how it is turned in the first picture; v, w: how it goes on from there; it comes from the bumper, slows down before the lens, and then the wind takes it */
  const held = E.held = (g, t0, p, r, v, w, o = {}) => { sc.add(g); g.scale.setScalar(o.k || 1); F.casts(g); fly.push({ g, t0, p, r, v, w, from: o.from ?? 0, to: o.to ?? 1.7, air: o.air ?? 10, out: o.out || 0, lens: o.lens }); return g; };
  /* the same place said by the lens (upright): f metres before it, r to the right, u up; turned as the lens sees it */
  const VL = F.VIEW.t, look = new T.Matrix4().lookAt(V(...VL.p), V(...VL.l), V(0, 1, 0)), Q0 = new T.Quaternion().setFromRotationMatrix(look).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), VL.roll)), spot = E.spot = (f, r, u) => V(r, u, -f).applyQuaternion(Q0).add(V(...VL.p)).toArray(), eq = new T.Quaternion(), ee = new T.Euler();
  E.jolt = t => { let j = 0; for (const b of BEATS) { const s = since(t, b.t); if (s > 0 && s < 2.5) j += b.a * ring(s, 17, 4.2); } return j; };
  E.shake = t => { const j = E.jolt(t); return { x: .02 * wave(t, 9), y: .030 * wave(t, 23) + .015 * wave(t, 41, 1) + .10 * j, pitch: .010 * wave(t, 19, 2) - .045 * j, yaw: .012 * wave(t, 5), roll: .014 * wave(t, 13, 1) + .02 * j }; };
  E.lens = t => { const j = E.jolt(t); return { x: .010 * wave(t, 37), y: .012 * wave(t, 53, 1) + .02 * j, roll: .008 * wave(t, 29, 2) + .012 * j }; };
  /* the arm over the door */
  E.HANG = { p: [1.40, .90, .84], along: [.45, -.55, .55], fingers: [.45, -.35, .75], pole: [.5, .3, -.9] }; E.hand = t => E.HANG;
  const F0 = beat('fence');
  /* --- the fence, right before the lens: every plank breaks out of the line towards us */
  E.planks = [[.72, .265, -.40, [-.10, .25, -.30], .60, .060], [.64, .150, -.46, [-.15, .30, -.62], .54, .054], [.90, .40, -.28, [-.08, .2, -.10], .72, .066], [1.05, .60, -.02, [.2, .5, -1.0], .44, .052], [1.5, .66, .24, [.6, .3, -.5], .50, .055], [.95, .62, -.26, [-.1, -.1, .02], .80, .07], [1.0, .84, -.34, [-.1, -.2, .18], .85, .07], [1.1, 1.10, -.30, [-.2, -.3, .28], .85, .07], [.60, .03, -.46, [-.2, .3, -1.15], .34, .043]].map(([f, r, u, q, l, w], i) => held(plank(M, l, w, i + 1), F0, spot(f, r, u), q, [.4 + .3 * R(), .4 + R() * .5, .3 - R() * .8], [(R() - .5) * 3, (R() - .5) * 2, (R() - .5) * 4], { out: .5, lens: 1 }));
  for (let i = 0; i < 44; i++) held(chip(M, i), F0, spot(.9 + R() * 1.0, .10 + R() * .9, -.60 + R() * .55), [R() * 6, R() * 6, R() * 6], [(R() - .2) * 2.4, R() * 2.6, -R() * 3], [R() * 12, R() * 12, R() * 12], { k: .5 + R() * .7 }); { const far = []; for (let i = 0; i < 12; i++) { const g = picket(M, 1, i); far.push(g); held(g, F0, [2.5 + i * .30, .5 + (i % 3) * .03, -.6 - i * .18], [0, -.5, i < 5 ? -.7 + i * .13 : 0], [0, 0, -SPEED * .8], [0, 0, 0], { air: 0, to: 2.6 }); } for (const y of [.30, .74]) held(rail(M, 3.4), F0, [4.2, y, -1.6], [0, .55, 0], [0, 0, -SPEED * .8], [0, 0, 0], { air: 0, to: 2.6 }); }
  /* --- the gnome: off the bumper, sole first */
  E.gnome = held(gnome(M), F0 + .02, spot(.86, -.17, -.37), [-.16, .22, -.95], [.25, .15, .2], [.4, .2, 1.1], { k: .40, air: 9, lens: 1 });
  [[.80, -.02, -.44, .5, .3, -.5, 0], [.95, .16, -.52, -.4, 1.0, .9, 1]].forEach(([f, r, u, a, b, c, h]) => held(toadstool(M, h), F0 + .02, spot(f, r, u), [a, b, c], [.3, .4, .2], [2, 1.5, 3], { k: .55, lens: 1 }));
  for (let i = 0; i < 20; i++) held(clod(M, .010 + R() ** 2 * .030, 40 + i), F0 + .02, spot(.7 + R() * .5, -.30 + R() * .50, -.62 + R() * .22), [R() * 6, R() * 6, R() * 6], [(R() - .4) * 1.2, R() * 1.2, (R() - .5)], [R() * 7, R() * 7, R() * 7]); for (let i = 0; i < 8; i++) held(clay(M, i), F0 + .02, spot(.8 + R() * .5, -.30 + R() * .55, -.60 + R() * .25), [R() * 6, R() * 6, R() * 6], [(R() - .4) * 1.4, R() * 1.6, R() - .5], [R() * 9, R() * 9, R() * 9], { k: .6 });
  /* --- presents: a heap of them, they go up over the bonnet */
  [[.20, .13, .15, 0xb8402c, 0xe2dcc8], [.15, .15, .15, 0x3f7f78, 0xb8402c], [.25, .09, .16, 0xd8cda8, 0xb8402c], [.13, .10, .13, 0x4a6f86, 0xe2dcc8]].forEach((p, i) => held(present(M, ...p), beat('presents') + i * .06, [-1.3 - i * .5, 1.9 + i * .3, -1.0 - i * .8], [i, i * 2, i], [-.5, 1.4, -2], [2 + i, 3 - i, 2.4], { to: 2.0 }));
  /* --- snow, without end: walls from the front wheel, one drawing of a splash after the other running back along the car; behind them a bank from the back wheel */
  const walls = []; for (let i = 0; i < 9; i++) { const g = splash(M, 3 + i, 1.1); sc.add(g); walls.push([g, i / 9, 1, 1.15 + .35 * R(), [1.08, 1.45], R()]); } for (let i = 0; i < 7; i++) { const g = splash(M, 23 + i, 1.2); sc.add(g); walls.push([g, i / 7, 1, 1.25 + .3 * R(), [1.15, -1.1], R()]); } for (let i = 0; i < 6; i++) { const g = splash(M, 43 + i, 1.1); sc.add(g); walls.push([g, i / 6, -1, 1.1, [1.12, 1.2], R()]); }
  /* lumps and drops out of it, some come past the lens */
  const spray = []; for (let i = 0; i < 420; i++) { const r = .008 + R() ** 3 * .034, g = put(b => i % 4 ? egg(b, 0, 0, 0, r * .8, r * .8, r * (1.5 + R()), { c: i % 5 ? 0xf0ead8 : 0xf0b886, e: .55, hull: 0 }, 8, 6) : egg(b, 0, 0, 0, r * 1.1, r, r * 1.2, { c: 0xdfe0d2, e: .4, hull: 0 }, 9, 7)); spray.push([g, i / 420 + R() * .01, .2 + R() * 1.7, 1.2 + R() * 2.9, R(), i % 5 === 0]); }
  /* slush right before the lens: long drops that fly at us out of the wheel */
  const slush = []; for (let i = 0; i < 90; i++) { const k = .005 + R() ** 2 * .013; slush.push([put(b => egg(b, 0, 0, 0, k, k, k * (2.2 + R() * 2.5), { c: [0xf4eedc, 0xf4eedc, 0xf0b070, 0x9fb0a8][i % 4], e: .75, hull: k > .014 ? 1 : 0, ink: 0 }, 8, 6)), i / 90, R(), R(), R()]); }
  /* streaks: in the air and on the ground */
  const lines = []; for (let i = 0; i < 90; i++) { const l = .8 + R() * 2.6, w = .0035 + R() * .006, g = put(b => limb(b, [[0, 0, 0], [0, 0, -l * .4], [0, 0, -l]], [.0008, w, .0008], { c: i % 5 ? 0xd9d6c2 : 0xffb45a, e: .8, hull: 0 }, 4)), a = R() * 6.28, q = 2.4 + R() * 4.0; let x = Math.cos(a) * q + 1.2, y = Math.abs(Math.sin(a)) * q * .9 + .15; if (x < 1.15 && y < 2.4) x = 3.2 + R() * 2.0; lines.push([g, R(), x, y, 9 + i % 4]); }
  const skid = []; for (let i = 0; i < 330; i++) { const l = 1.0 + R() * 3.4, w = .010 + R() ** 2 * .075, x = .5 + (i % 3 ? R() * 2.3 : R() * 6), c = [0x33504f, 0xf0ead6, 0x274241, 0x7d8a80, 0xe8c08a][i % 5], g = put(b => b.poly([[-w * .2, 0, -l], [-w, 0, -l * .45], [-w * .15, 0, 0], [w * .3, 0, 0], [w, 0, -l * .55], [w * .1, 0, -l]].reverse(), { c, e: .35, ink: 0 })); skid.push([g, R(), x * (i % 9 ? 1 : -1.6), 7 + i % 3, .012 + i * .00008]); }
  /* what the wind tears off the cigar: sparks and a thin rag of smoke */
  const sparks = [], rags = []; for (let i = 0; i < 30; i++) { const l = .04 + R() * .10, k = .004 + R() * .004; sparks.push([put(b => b.box(-k, k, -k, k, -l, 0, { c: i % 3 ? 0xffa23a : 0xfff0b8, e: 1, ink: 0 })), i / 30, R(), R(), R()]); } for (let i = 0; i < 40; i++) { const g = lump(M, .06 + R() * .04, 0, { c: i % 3 ? 0x8f8b7c : 0xa8a291, e: .7, hull: 0, ink: 0 }); sc.add(g); rags.push([g, i / 40, R(), R()]); }
  /* sparks out of the engines, over everything */
  const hot = []; for (let i = 0; i < 60; i++) { const k = .006 + R() * .010; hot.push([put(b => limb(b, [[0, 0, 0], [0, 0, -k * 4], [0, 0, -k * 12]], [.001, k, .001], { c: i % 2 ? 0xffa23a : 0xffd98a, e: 1, hull: 0 }, 5)), R(), R(), R(), R()]); }
  /* smoke behind it all */
  const puffs = []; for (let i = 0; i < 40; i++) { const g = lump(M, .5, 0, { c: [0x4c4d47, 0x5d5a50, 0x3c423f][i % 3], hull: 1, ink: 0 }); sc.add(g); puffs.push([g, i % 2 ? 1 : -1, i / 40, R(), R()]); }
  /* snow in the air, some of it right before the lens */
  const flakes = []; for (let i = 0; i < 240; i++) { const near = i % 5 === 0, k = near ? .005 + R() * .008 : .010 + R() * .020; flakes.push([put(b => egg(b, 0, 0, 0, k, k, k * (near ? 2.0 : 2.8), { c: 0xf0ead8, e: .55, ink: 0, hull: 0 }, 8, 6)), near ? 1.5 + R() * 1.7 : R() * 11 - 4.5, near ? .5 + R() * 1.6 : R() * 6.5, R(), 3 + i % 4]); }
  for (const l of [walls]) for (const q of l) F.casts(q[0]);
  const m = V();
  E.at = t => { const car = F.car, C = car.position, n = Math.floor(t * 15 + 1e-4);
    for (const f of fly) { const s = since(t, f.t0), on = s >= f.from && s < f.to; f.g.visible = on; if (!on) continue; const q = s - SHOW, k = q < 0 ? q * (1 - q * 2.2) : q, e = Math.max(0, q - .28), z = f.p[2] + f.v[2] * q - f.air * e * e * 2.2; f.g.position.set(C.x + f.p[0] + f.v[0] * k + f.out * e * 2, f.p[1] + f.v[1] * k - (f.air ? 3.2 : 0) * e * e, C.z + z); f.g.rotation.set(f.r[0] + f.w[0] * k, f.r[1] + f.w[1] * k, f.r[2] + f.w[2] * k, 'YXZ'); if (f.lens) f.g.quaternion.premultiply(Q0); }
    for (const [g, o, s, k, [x, z], a] of walls) { const u = (t / LEN * 33 + o) % 1, up = Math.sin(Math.min(1, u * 1.25) * 2.5); g.position.set(C.x + s * (x + u * .30), -.12 - .5 * sm(.55, 1, u), C.z + z + .05 - u * 2.1); g.scale.set(s * k * (.55 + .8 * u), Math.max(.02, k * (.30 + .95 * up) * (1 - .6 * sm(.6, 1, u))), k * (.7 + .7 * u)); g.rotation.set(0, (a - .5) * .3, 0); }
    for (const [g, o, vx, vy, a, near] of spray) { const u = (t / LEN * 22 + o) % 1, q = u * .62, back = near ? 1.5 : 7 + a * 7; g.position.set(C.x + 1.12 + vx * q * (near ? 1.4 : 1.5) + .05, .05 + vy * q - 5.4 * q * q, C.z + 1.3 + (near ? 1.3 * q * 2 : 0) - q * back); g.visible = g.position.y > -.05; g.rotation.set(-.4 + u, -.1 * vx, 0); }
    for (const [g, o, a, b, c] of slush) { const u = (t / LEN * 21 + o) % 1, q = u * .6; g.position.set(C.x + 1.1 + (a * 2.4 - .5) * q * 1.6, .10 + (.5 + b * 2.1) * q - 4.2 * q * q, C.z + 1.5 + (1.0 + c * 2.6) * q); g.visible = g.position.y > .02; g.rotation.set(-(.5 + b * 2.1 - 8.4 * q) * .35, (a * 2.4 - .5) * .7, 0, 'YXZ'); }
    for (const [g, o, x, y, n1] of lines) { const u = (t / LEN * n1 * 5 + o) % 1; g.position.set(C.x + x, y, C.z + 5 - 26 * u); }
    for (const [g, o, x, n1, y] of skid) { const u = (t / LEN * n1 * 4 + o) % 1; g.position.set(C.x + x, .07 + y, C.z + 5.5 - 15 * u); }
    for (const [g, o, a, b, c] of sparks) { const u = (t / LEN * 19 + o) % 1, q = u * .55; g.position.copy(F.ember).add(m.set(q * (.4 + a * 1.1) + .03 * Math.sin(u * 20 + a * 6), q * (.1 + b * 1.5) + .03 * Math.sin(u * 17 + b * 9), -q * (.6 + c * 2.6))); g.rotation.set(-.5 * b, -(.3 + a * .5), 0); g.scale.setScalar(1.5 * (1 - u * .7)); }
    for (const [g, o, a, b] of rags) { const u = (t / LEN * 15 + o) % 1; g.position.copy(F.ember).add(m.set(.03 + u * .70 + .09 * u * Math.sin(u * 9 + a * 6), .03 + u * .75 + .16 * u * Math.sin(u * 8 + b * 3), -u * 1.9)); g.scale.setScalar((.25 + 1.7 * u) * (1 - sm(.55, 1, u))); g.rotation.set(a * 6 + u * 4, b * 6, 0); }
    for (const [g, o, a, b, c] of hot) { const u = (t / LEN * 17 + o) % 1; g.position.set((a < .5 ? 1 : -1) * (.8 + b * 1.6 * u), 1.7 + (c - .25) * 2.6 * u + .1 * Math.sin(u * 14 + a * 20), -2.4 - u * 5.5).applyMatrix4(car.matrixWorld); g.rotation.set(-.35 * c, (a - .5) * .5, 0); }
    for (const [g, s, o, a, b] of puffs) { const u = (t / LEN * 13 + o) % 1; g.position.set(s * (1.0 + a * .7) + (a - .5) * u * 4, 2.3 + u * (1.4 + b * 2.4), -5.6 - u * 24).applyMatrix4(car.matrixWorld); g.scale.setScalar((.5 + a * .6) * (.5 + 2.8 * Math.sqrt(u)) * (1 - sm(.75, 1, u))); g.rotation.set(a * 6 + u * 2, b * 6, 0); }
    for (const [g, x, y, o, n1] of flakes) { const u = (t / LEN * n1 * 3 + o) % 1; g.position.set(C.x + x + .8 * u, y + .6 - 1.2 * u, C.z + 3.0 - 20 * u); g.rotation.set(-.07, -.05, 0); }
  };
  return E;
}
