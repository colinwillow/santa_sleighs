// THE CANDLE WHEEL: the same one that stands in CHRISTMAS EVE DINNER (_lib/tableware.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/tableware.js';
export const make = async ctx => single(ctx, P => T.cartwheel(P, [0, 2.9, 0], { L: 2 }), { tick(P, t) { const q = P.named('wheel')[0]; if (!q.dyn) P.pose(q, null, [.04 * Math.sin(t * 1.4), t * .02, .03 * Math.sin(t * 1.1)]); } });
