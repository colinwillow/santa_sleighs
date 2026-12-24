// THE SQUEAKY DUCK: the same one that stands in the star room (_lib/bunkware.js).
import { THREE } from '../_lib/core.js';
import { single } from '../_lib/single.js';
import * as B from '../_lib/bunkware.js';
const place = (p, x, y, z, ry = 0, tilt = 0, roll = 0, sy = 1) => { p.at = [x, y, z]; p.M.makeRotationFromEuler(new THREE.Euler(tilt, ry, roll, 'YXZ')).scale(new THREE.Vector3(p.scale / Math.sqrt(sy), p.scale * sy, p.scale / Math.sqrt(sy))).setPosition(x, y, z); };
export const make = async ctx => { let s = 0, v = 0; return single(ctx, P => { B.duck(P, [0, 0, 0], { k: 1.5 }); }, { moves: ['SQUEAK'], play() { v = -7; }, tick(P, t, dt) { const p = P.find('duck'); if (p.broken) return; v += (-s * 260 - v * 9) * dt; s += v * dt; place(p, 0, 0, 0, 0, 0, .3 * s, Math.max(.45, Math.min(1.4, 1 + s))); P.pose(p.parts[0]); } }); };
