// THE TOY TRAIN: the same one that stands in the living room (_lib/furniture.js).
import { single } from '../_lib/single.js';
import * as F from '../_lib/furniture.js';
export const make = async ctx => single(ctx, P => { F.loco(P, [0, 0, 1]); F.wagon(P, [0, 0, .22], { load: 0 }); F.wagon(P, [0, 0, -.38], { load: 1, tint: 0x9c2433 }); F.wagon(P, [0, 0, -.98], { load: 2, tint: 0x3e5c8c }); }, { moves: ['RUN', 'STOP'], play(m, st) { st.go = m === 'RUN'; },
  tick(P, t, dt, st) { st.v = (st.v || 0) + ((st.go ? 1.2 : 0) - (st.v || 0)) * (1 - Math.exp(-2 * dt)); st.a = (st.a || 0) + st.v * dt; for (const q of P.named('wheel')) if (!q.dyn && !q.prop.wob) P.pose(q, null, [st.a / q.wr, 0, 0]); } });
