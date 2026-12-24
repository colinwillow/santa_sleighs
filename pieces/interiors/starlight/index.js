// THE STAR NIGHT-LIGHT: the same one that stands in the star room (_lib/bunkware.js).
import { single } from '../_lib/single.js';
import * as B from '../_lib/bunkware.js';
export const make = async ctx => { let a = 0, v = .5; return single(ctx, P => { B.nightlight(P, [0, 0, 0], { k: 1.6 }).hp = 3; }, { moves: ['SPIN'], play() { v = 9; }, tick(P, t, dt) { const q = P.named('shade')[0]; if (q.dyn) return; v += (.5 - v) * (1 - Math.exp(-.8 * dt)); a += v * dt; P.pose(q, null, [0, a, 0]); } }); };
