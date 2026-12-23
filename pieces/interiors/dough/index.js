// THE DOUGH THAT GOT OUT: the same one that stands in the kitchen (_lib/kitchenware.js).
import { single } from '../_lib/single.js';
import * as K from '../_lib/kitchenware.js';
export const make = async ctx => single(ctx, P => { K.dough(P, [0, 0, 0], .02); }, { moves: ['POKE'], play(m, st) { st.w = 1; }, tick(P, t, dt, st) { st.s = (st.s || 0) + ((st.w ? 1 : 0) - (st.s || 0)) * (1 - Math.exp(-(st.w ? 1.3 : 4) * dt)); if (st.s > .9) { st.w = 0; st.b = 1; } st.b = (st.b || 0) * Math.exp(-3 * dt);
  P.named('lump').forEach((q, i) => { if (!q.dyn) P.pose(q, [0, .015 * Math.sin(t * 1.6 + i * 1.3), 0], [0, 0, .05 * Math.sin(t * .9 + i * 2) + st.b * .12 * Math.sin(t * 24 + i)], 1 + .035 * Math.sin(t * 1.7 - i * .7) + st.s * .3); }); } });
