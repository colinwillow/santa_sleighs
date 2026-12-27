// Roger on the roof: flat on his stomach, fingers in the gutter, screaming.
import * as T from 'three';
import { Build } from '../../pieces/corner/build.js';
import { egg, limb } from '../../assets/yard/util.js';
import { wave, LEN } from './scene.js';
import { BEATS, since, HEADON, shove } from './beats.js';
import { ride, SLAM } from './ride.js';
/* at a hit he goes up, stays there by his fingers for a moment and slams down again: u = height 0..1, slam = flat for a blink */
const jump = t => { let u = 0, slam = 0; for (const b of BEATS) { if (b.n === 'slam') continue; const s = since(t, b.t), T = .50 + .22 * b.a; if (s > 0 && s < T) { const x = s / T; u = Math.max(u, b.a * Math.min(1, 1.18 * Math.sin(x ** .8 * Math.PI))); } else if (s >= T && s < T + .35) slam = Math.max(slam, b.a * Math.exp(-(s - T) * 11)); } const a = ride((t - .10 + LEN) % LEN).air * .95, z = since(t, SLAM + .10); if (z > 0 && z < .5) slam = Math.max(slam, 1.2 * Math.exp(-z * 8)); return [Math.max(u, a), slam]; };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export async function roger(F, body, holder) {
  const B = await body(F.sc, 'elf'), hold = holder(B), bone = n => B.bones['mixamorig_' + n], R = { B, inks: [B.kit.ink] };
  const rest = Object.values(B.bones).map(b => [b, b.userData.rest.clone()]); R.k = 1.7; R.p = [-.14, 2.50, -.34]; R.r = [1.12, .42, 0]; R.head = [-.85, .15, 0]; R.hands = { Right: [-.60, 1.82, .20], Left: [.30, 1.82, .20] };
  /* he has no jaw and his eyes are half shut: a jaw that has dropped, a wide open mouth and two wide eyes are put on his face (his head's own axes: y down, z out of the back) */
  const face = [], SK = { c: 0xc07a5a, t: 'paint' }, part = f => { const b = new Build(), g = new T.Group(); f(b); g.add(...b.meshes(F.M)); F.sc.add(g); face.push(g); return g; };
  R.jaw = part(b => { egg(b, 0, .055, -.155, .150, .135, .105, SK, 16, 11); egg(b, 0, .055, -.222, .104, .098, .062, { c: 0x260d0b }, 16, 10); egg(b, .01, .112, -.268, .058, .034, .022, { c: 0xb24a3c, hull: 0 }, 11, 7); b.box(-.050, -.012, -.030, .010, -.292, -.268, { c: 0xd9cfae, ink: .006 }); b.box(.018, .052, .108, .140, -.276, -.254, { c: 0xc9bd98, ink: .006 }); });
  R.eyes = part(b => { for (const s of [-1, 1]) { egg(b, s * .080, -.158, -.205, .054, .060, .040, { c: 0xe9e0c2, e: .15 }, 13, 9); egg(b, s * .070, -.156, -.243, .011, .012, .006, { c: 0x14100c, hull: 0 }, 8, 5); limb(b, [[s * .030, -.235, -.225], [s * .080, -.258, -.215], [s * .140, -.222, -.185]], [.010, .016, .006], { c: 0x4a3426, t: 'paint' }, 6); } });
  R.at = t => { const [u, sl] = jump(t), sh = shove(t); for (const [b, q] of rest) b.quaternion.copy(q); const m = new T.Matrix4().compose(F.place(V(), R.p[0], R.p[1] + .62 * u - .10 * sl, R.p[2] - .16 * u), new T.Quaternion().setFromEuler(new T.Euler(R.r[0] + .55 * u, R.r[1] + .25 * u, .22 * u, 'YXZ')).premultiply(F.A.body.getWorldQuaternion(new T.Quaternion())), V(R.k, R.k, R.k)); m.decompose(B.root.position, B.root.quaternion, B.root.scale); B.root.position.addScaledVector(V(0, 1, 0).applyQuaternion(B.root.quaternion), -.75 * R.k); B.root.updateMatrixWorld(true); B.key.set(.4, .6, .6, 0);
    const x = V(1, 0, 0).applyQuaternion(B.root.quaternion), y = V(0, 1, 0).transformDirection(F.A.body.matrixWorld); F.turn(bone('Neck'), x.x, x.y, x.z, (R.head[0] - .35 * u) * .4); F.turn(bone('Head'), x.x, x.y, x.z, (R.head[0] - .35 * u + .25 * sl) * .6); F.turn(bone('Head'), y.x, y.y, y.z, R.head[1] - 1.15 * sh.look);
    for (const [n, s] of [['Left', 1], ['Right', -1]]) { F.turn(bone(n + 'UpLeg'), x.x, x.y, x.z, .25 + .25 * wave(t, 33, s)); F.turn(bone(n + 'Leg'), x.x, x.y, x.z, .5 + .35 * wave(t, 33, s + 1)); hold.reach(n, F.place(V(), ...R.hands[n].map((v, i) => n === 'Right' ? v + (sh.hand[i] - v) * sh.k : v)), F.way(V(), -s, 0, .2), F.way(V(), 0, -.75, .5), F.way(V(), s, .9, -.2), 1); hold.grab(n, .8); }
    const h = bone('Head'), k = wave(t, 88); for (const g of face) { g.position.setFromMatrixPosition(h.matrixWorld); h.getWorldQuaternion(g.quaternion); g.scale.setScalar(R.k); } R.eyes.scale.setScalar(R.k * (1 + .22 * u)); R.jaw.scale.set(R.k * (1 + .05 * k), R.k * (1 - .06 * k), R.k); };
  return R;
}
