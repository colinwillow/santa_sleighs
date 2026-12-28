// HE LIES ON THE ROOF OF THE GREEN TRUCK (Colin's picture: images/feedback/push/reindeer_drive/1_road.jpg, docs/REINDEER_DRIVE.md): on his back, roped to a rack, four legs straight up, his head hanging over the windscreen. Dead, plainly; no wound, no blood. The road shakes what hangs, and the bells are the music.
//   const L = await load(S, D);   D = the truck (assets/cars/drive), L.step(dt) once a frame, after the truck is where it belongs.   street.html?country=1&deer=1
import * as T from 'three';
import { deer, twist } from './deer.js';
import { make } from '../kit.js';
// roof: height, and where the rack stands along it (metres in the truck's axes); back: his back over his hoofs, parts of his height; along: his middle from the rack's; flat: how he lies, turned a little and rolled a little; neck, head: radians from how he carries them alive (+ = further down to the road)
// hang: his head on its neck, legs: his stiff legs: [how quickly it swings, how soon it hangs still, how much a push moves it, the furthest]
export const ROOF = { y: 2.53, z: .05, back: .605, along: .46, turn: .04, roll: .05, size: 1.15, neck: -.44, head: -.14, hang: [62, .10, .085, .42], legs: [150, .09, .030, .16], bells: 1.5, bump: [.9, 9] };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export async function load(S, D) {
  const R = D.A.root, G = await make('deer/ropes'), rope = G.root; R.add(rope); rope.position.set(0, ROOF.y, ROOF.z); const snow = D.A.parts?.roofsnow; if (snow) snow.visible = false; /* one pair of antlers on this truck is enough */ if (D.A.parts?.antlers) D.A.parts.antlers.visible = false; rope.traverse(o => { o.userData.noShadow = true; });
  const Y = await deer(S, { at: [D.J.pos.x, D.J.pos.z, 0], size: ROOF.size, shut: true }), B = Y.B, b = B.bones, root = Y.root; B.aloft = true; Y.pose('Stiff'); Y.act.Stiff.time = 0;
  const m = new T.Matrix4(), local = new T.Matrix4().compose(V(0, ROOF.y + .13 + ROOF.back * Y.H, ROOF.z + ROOF.along), new T.Quaternion().setFromEuler(new T.Euler(0, ROOF.turn, Math.PI + ROOF.roll, 'YXZ')), V(Y.H, Y.H, Y.H)), q = new T.Quaternion(), X = V(), Z = V(), at = V(), was = V(), vel = V(), v0 = V(), a = V(), F = {}; let first = true;
  // a thing on a spring, two ways: x = to his side, z = along the road
  const spring = () => ({ x: 0, z: 0, vx: 0, vz: 0 }), head = spring(), legs = spring(), pull = (s, [k, d, g, most], ax, az, dt) => { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, c = 2 * Math.sqrt(k) * d; for (let i = 0; i < n; i++) { s.vx += (-k * s.x - c * s.vx + ax * g * k * .12) * h; s.vz += (-k * s.z - c * s.vz + az * g * k * .12) * h; s.x += s.vx * h; s.z += s.vz * h; for (const w of ['x', 'z']) if (Math.abs(s[w]) > most) { s[w] = clamp(s[w], -most, most); s['v' + w] *= -.35; } } };
  const L = { Y, rope, head, legs, on: true, step(dt) { root.visible = rope.visible = L.on && R.visible; if (!root.visible) return; R.updateMatrixWorld(true); m.multiplyMatrices(R.matrixWorld, local).decompose(root.position, root.quaternion, root.scale);
    for (const n in b) if (!/^bell/.test(n)) b[n].quaternion.copy(b[n].userData.rest); Y.act.Stiff.getMixer().update(0);
    // what the road does to him: how the place on the roof is pushed about, in the truck's own axes
    at.setFromMatrixPosition(root.matrixWorld.copy(m)); if (first || dt <= 0) { was.copy(at); v0.set(0, 0, 0); first = false; } vel.copy(at).sub(was).divideScalar(dt || 1); a.copy(vel).sub(v0).divideScalar(dt || 1).clampLength(0, 40); was.copy(at); v0.copy(vel); X.setFromMatrixColumn(R.matrixWorld, 0); Z.setFromMatrixColumn(R.matrixWorld, 2); const ax = -a.dot(X), az = -a.dot(Z) - a.y * .55; F.a = a.y;
    pull(head, ROOF.hang, ax + a.y * .25 * Math.sin(was.x * 1.7 + was.z), az, dt); pull(legs, ROOF.legs, ax + a.y * .3 * Math.sin(was.x * 2.3 - was.z), az * .6, dt); root.updateMatrixWorld(true);
    // the neck hangs over the edge of the roof, the head after it
    twist(b.neck, q.setFromAxisAngle(X, ROOF.neck + head.z * .5)); twist(b.neck, q.setFromAxisAngle(Z, head.x * .5)); twist(b.head, q.setFromAxisAngle(X, ROOF.head + head.z * .8)); twist(b.head, q.setFromAxisAngle(Z, head.x * .8));
    for (const [i, n] of ['f1_L', 'f1_R', 'h1_L', 'h1_R'].entries()) { const k = 1 + .22 * ((i * 7 % 4) - 1.5) / 1.5; twist(b[n], q.setFromAxisAngle(Z, legs.x * k)); twist(b[n], q.setFromAxisAngle(X, legs.z * k)); } for (const [i, n] of ['ear_L', 'ear_R'].entries()) twist(b[n], q.setFromAxisAngle(X, head.z * (i ? 1.2 : .9)));
    Y.swing(dt); Y.sound(ROOF.bells); } };
  return L;
}
