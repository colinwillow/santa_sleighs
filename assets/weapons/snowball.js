// SNOWBALLS: what lies in his palms. One ball, pressed with his fingers, a little flat on one side. How he throws them: snowballs.js.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
// a lumpy ball of radius 1 round the middle: dents where fingers pressed, crumbs that stick out. n = how fine
export function lump(seed = 3, n = 2, rough = .1) { const g = new T.IcosahedronGeometry(1, n), P = g.attributes.position, R = rnd(seed), K = Array.from({ length: 11 }, () => [new T.Vector3(R() - .5, R() - .5, R() - .5).normalize(), (R() - .42) * rough * 2.2, .55 + R() * .5]), v = new T.Vector3(), d = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); d.copy(v).normalize(); let k = 1; for (const [a, h, w] of K) { const c = d.angleTo(a); if (c < w) k += h * (1 - c / w) ** 1.5; } v.copy(d).multiplyScalar(k); P.setXYZ(i, v.x, v.y, v.z); } return g; }
export const SNOW = { c: 0xf8eedb, t: 'cloth', keepUV: [.02, .02], e: .56, ink: 0, hull: 1, ang: 34 };
export function snowball(P) {
  const B = P.part('ball', { at: [0, .1, 0], mat: 'snow', hp: 2 }); const g = lump(5, 2, .1); g.scale(.1, .094, .1); B.add(g, SNOW);
  P.round(0, 0, .1, 0, .2); P.spot('grip', [0, .1, 0]); P.spot('second', [0, .1, 0]); P.spot('muzzle', [0, .1, .1]); P.spot('strapA', [0, .1, -.1]); P.spot('strapB', [0, .1, -.1]);
  return { acts: { stow: { time: .12, move(k, p) { p.ball.scale.setScalar(1 - .97 * k); } }, fire: { time: .1, move() {} }, reload: { time: .1, move() {} } } };
}
