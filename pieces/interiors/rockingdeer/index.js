// THE ROCKING REINDEER: the same one that stands in the attic (_lib/toys.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/toys.js';
import { THREE } from '../_lib/core.js';
const place = (p, x, y, z, ry = 0, tilt = 0, roll = 0) => { p.at = [x, y, z]; p.M.makeRotationFromEuler(new THREE.Euler(tilt, ry, roll, 'YXZ')).scale(new THREE.Vector3(p.scale, p.scale, p.scale)).setPosition(x, y, z); };
export const make = async ctx => { let a = .06, k = 0; const R = { place }; return single(ctx, P => { T.reindeer(P, [0, 0, 0]); }, { moves: ['ROCK'], play() { a = .3; }, tick(P, t, dt) { const p = P.find('reindeer'); a += (.05 - a) * (1 - Math.exp(-.35 * dt)); k += dt * 3.1; if (!p.broken) T.poseRock(P, p, R, [0, 0, 0], 0, a * Math.sin(k)); } }); };
