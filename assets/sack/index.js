// SANTA'S SACK, for the whole game: const K = await sack(S, H); from then on it is on his back and moves with him, nothing more to call.
// K.fill = 0..1 how much is in it. K.info() for looking inside. street.html?sack=1 (&balls=1: his body as balls and capsules)
import * as T from 'three';
import { cloth, TIE, U } from './cloth.js';
import { bulk, THREE } from './body.js';
import { holder } from './hold.js';
import { drawn } from './draw.js';
import { limbs } from '../home/limbs.js';
const V = (x, y, z) => new T.Vector3(x, y, z), GROOVE = { 4: [-.185, .5], 5: [-.17, .4], 6: [-.13, .35], 7: [-.07, .3], 8: [-.03, .25], 9: [-.01, .2], 10: [0, .15] };
// in the axes of his upper back: where the fist holds the neck in front of his shoulder, where the elbow goes, how the neck runs through the fist (towards the thumb), how the hand stands
const FIST = V(-.19, .16, .30), ELBOW = V(-.55, -.8, .35), NECK = V(.02, .35, -1), HAND = V(.25, 1, .15);
// how much of his turning and of his starting and stopping the sack simply goes along with
const CARRY = [.86, .6];
export async function sack(S, H, o = {}) {
  const { B, M, P } = H, K = bulk(B, THREE.map(c => /arm|shoulder|hat/i.test(c[0]) ? [...c.slice(0, 4), c[4] + .014, c[5] + .014] : c)), A = holder(B), L = limbs(B), id = (i, j) => j * U + i;
  // what hangs out: the arm of a teddy and a string of bulbs from the tear, a candy cane and a ribbon through the seams further up
  const from = (i, j) => [id(i, j), id(i + 1, j), id(i, j + 1)], things = { teddy: { from: from(1, 7), n: 4, d: .075, r: .05, stiff: .6, out: .9 }, bulbs: { from: from(1, 8), n: 12, d: .085, r: .02 }, cane: { from: from(9, 8), n: 2, d: .17, r: .02, out: .8 }, ribbon: { from: from(2, 5), n: 7, d: .065, r: .012 } };
  const C = cloth(Object.values(things)), D = drawn(C, S.scene, things), back = A.bone('Spine2'), m = new T.Matrix4(), to = V(), along = V(), fingers = V(), pole = V(), f = V(), x = V(), y = V(), z = V(), up = V(0, 1, 0), was = V(), grip = { x: 0, y: 0, z: 0, m: new Float64Array(9) }; let lean = 0, ready = false, yaw = P.yaw, vx = 0, vz = 0;
  C.caps = K.caps; C.floor = (a, b) => S.ground(a, b); C.fill = o.fill ?? 1;
  const dir = (v, o) => o.copy(v).transformDirection(back.matrixWorld), fist0 = V(), fist1 = V();
  function arm() { to.copy(FIST).applyMatrix4(back.matrixWorld); A.reach('Right', to, dir(NECK, along), dir(HAND, fingers), dir(ELBOW, pole)); A.grab('Right'); A.fist('Right', f);
    // the neck in his fist: y runs out of the front of the fist, z is its upper side
    y.copy(dir(NECK, along)).negate(); z.copy(up).addScaledVector(y, -up.dot(y)).normalize(); x.crossVectors(y, z); x.set(1, 0, 0).transformDirection(back.matrixWorld); up.setFromMatrixPosition(back.matrixWorld); C.saddle = { x: up.x, y: up.y, z: up.z, sx: x.x, sy: x.y, sz: x.z, fx: Math.sin(P.yaw), fz: Math.cos(P.yaw), behind: -.30, at: GROOVE }; up.set(0, 1, 0); x.crossVectors(y, z); const g = grip.m; g[0] = x.x; g[1] = x.y; g[2] = x.z; g[3] = y.x; g[4] = y.y; g[5] = y.z; g[6] = z.x; g[7] = z.y; g[8] = z.z; }
  // over the shoulder and down his back, a hand's breadth away from him, then it settles
  function lay() { const s = Math.sin(P.yaw), c = Math.cos(P.yaw), p0 = f.clone(), top = V(-.2, 1.66, -.24), far = V(-.12, 1.45, -.62), low = V(-.06, .55, -.72), pts = [p0, ...[top, far, low].map(v => V(P.pos.x + v.x * c + v.z * s, P.y + v.y, P.pos.z - v.x * s + v.z * c))], line = new T.CatmullRomCurve3(pts), full = line.getLength(); C.face = [-s, .3, -c]; C.lay((d, out) => { line.getPointAt(Math.min(.999, Math.max(0, d) / full), x); if (d < 0) x.addScaledVector(y, -d); out[0] = x.x; out[1] = x.y; out[2] = x.z; }, .42); }
  const pose = M.pose; M.pose = dt => { pose(dt); B.root.updateMatrixWorld(true); const v = Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 3); lean += ((.05 + .10 * C.fill) * (1 - .35 * v) - lean) * (1 - Math.exp(-5 * dt)); L.bend(lean, P.yaw); arm();
    if (ready && was.distanceTo(P.pos) > 1.2) ready = false; was.copy(P.pos); if (!ready) { ready = true; yaw = P.yaw; K.jump(); Object.assign(grip, { x: f.x, y: f.y, z: f.z }); fist1.copy(f); C.grip = grip; lay(); if (window.SKLOG) SKLOG("lay"); for (let i = 0; i < 100; i++) { C.step(1 / 60); if (window.SKLOG && i % 12 === 0) SKLOG(i); } }
    fist0.copy(fist1); fist1.copy(f); K.read(); let k = 0; const n = Math.max(1, Math.round((C.rest60 = (C.rest60 || 0) + dt) * 60)); if (C.rest60 >= 1 / 60 - 1e-4) { const q = Math.min(4, n); C.rest60 = Math.max(0, C.rest60 - n / 60); const turn = Math.atan2(Math.sin(P.yaw - yaw), Math.cos(P.yaw - yaw)), ax = (P.vel.x - vx) * CARRY[1] / q, az = (P.vel.z - vz) * CARRY[1] / q; yaw = P.yaw; vx = P.vel.x; vz = P.vel.z; C.before = () => { C.carry(turn * CARRY[0] / q, P.pos.x, P.pos.z, ax, az); k++; K.at(k / q); grip.x = fist0.x + (fist1.x - fist0.x) * k / q; grip.y = fist0.y + (fist1.y - fist0.y) * k / q; grip.z = fist0.z + (fist1.z - fist0.z) * k / q; }; C.step(q / 60 + 1e-5); } else { fist1.copy(fist0); }
    D.step(K.caps); K.draw(); };
  if (B.cast) for (const g of [D.geometry, D.things]) { const c = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })); c.frustumCulled = false; B.cast.add(c); }
  if (o.balls) K.show(S.scene);
  // how deep the drawn cloth is in his real skin (cm: the worst place, and how many of its points are in at all). For testing only, slow
  const probe = () => { const k = B.skin, g = k.geometry, n = g.attributes.position.count, q = [], no = [], a = V(), b = V(), c = V(), I = g.index.array; for (let i = 0; i < n; i++) { q.push(k.getVertexPosition(i, V()).applyMatrix4(k.matrixWorld)); no.push(V()); } for (let t = 0; t < I.length; t += 3) { a.copy(q[I[t]]); b.copy(q[I[t + 1]]).sub(a); c.copy(q[I[t + 2]]).sub(a); b.cross(c); for (let d = 0; d < 3; d++) no[I[t + d]].add(b); } no.forEach(v => v.normalize()); const P0 = D.geometry.attributes.position, uv = D.geometry.attributes.uv; let worst = 0, inside = 0, all = 0, where = ''; for (let i = 0; i < P0.count; i++) { if (uv.getY(i) < .36) continue; all++; a.fromBufferAttribute(P0, i); let m = .02, j = -1; for (let s = 0; s < n; s++) { const d = a.distanceToSquared(q[s]); if (d < m) { m = d; j = s; } } if (j < 0) continue; const h = b.copy(q[j]).sub(a).dot(no[j]); if (h > .004) { inside++; if (h > worst) { worst = h; where = k.skeleton.bones[g.attributes.skinIndex.getX(j)].name; } } } return `${(worst * 100).toFixed(1)}cm ${where} ${inside}/${all}`; };
  return { C, D, probe, body: K, get fill() { return C.fill; }, set fill(v) { C.fill = Math.min(1, Math.max(0, v)); }, info: () => ({ volume: +(C.volume / C.FULL).toFixed(2), triangles: D.triangles(), points: C.points }) };
}
