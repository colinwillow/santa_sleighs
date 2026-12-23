// THE IRON RANGE: the same one that stands in the kitchen (_lib/kitchenware.js).
import { single } from '../_lib/single.js';
import * as K from '../_lib/kitchenware.js';
export const make = async ctx => single(ctx, P => K.range(P, [0, 0, 0]), { moves: ['OPEN', 'SHUT'], play(m, st) { st.o = m === 'OPEN' ? 1 : 0; }, tick(P, t, dt, st) { const w = st.o ?? 1; st.a = (st.a ?? 1) + (w - (st.a ?? 1)) * (1 - Math.exp(-6 * dt)); P.pose(P.named('ovendoor')[0], null, [1.54 * st.a, 0, 0]); } });
