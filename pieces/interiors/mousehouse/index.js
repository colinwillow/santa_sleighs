// THE MICE'S CHRISTMAS: the same one that stands in CHRISTMAS EVE DINNER (_lib/tableware.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/tableware.js';
export const make = async ctx => single(ctx, P => T.mousehouse(P, [0, 0, 0]), { moves: ['OPEN'], play(m, st) { st.open = !st.open; }, tick(P, t, dt, st) { if (st.mend) { st.mend = st.open = false; } st.o = (st.o || 0) + ((st.open ? 1 : 0) - (st.o || 0)) * (1 - Math.exp(-4 * dt)); P.named('mdoor').forEach((q, i) => { if (!q.dyn) P.pose(q, null, [0, (i ? -1 : 1) * 1.95 * st.o, 0]); }); } });
