// THE DOLLS' HOUSE: the same one that stands in the attic (_lib/toys.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/toys.js';
export const make = async ctx => { let o = 0, w = 0; return single(ctx, P => { T.dollhouse(P, [0, 0, 0]); }, { moves: ['OPEN'], play() { w = w ? 0 : 1; }, tick(P, t, dt) { o += (w - o) * (1 - Math.exp(-5 * dt)); for (const [n, s] of [['dfrontL', -1], ['dfrontR', 1]]) { const q = P.named(n)[0]; if (!q.dyn) P.pose(q, null, [0, s * 2.0 * o, 0]); } } }); };
