// THE MOON CLOCK: the same one that stands in the living room (_lib/furniture.js).
import { single } from '../_lib/single.js';
import * as F from '../_lib/furniture.js';
export const make = async ctx => { let open = 0; return single(ctx, P => F.clock(P, [0, 0, 0]), { moves: ['WAKE', 'SLEEP'], play(m, st) { st.want = m === 'WAKE' ? 1 : 0; },
  tick(P, t, dt, st) { const p = P.find('clock'); if (p.broken) return; open += ((st.want || 0) - open) * (1 - Math.exp(-9 * dt)); const N = n => P.named(n)[0], eye = N('eye'); P.pose(N('pendulum'), null, [0, 0, .13 * Math.sin(t * Math.PI)]); P.pose(N('minute'), null, [0, 0, -t * .01 - 2.5]); P.pose(N('hour'), null, [0, 0, -.5]);
    const e = open < .03 ? 0 : open; P.pose(eye, [0, 0, e ? 0 : -.05]); for (let k = 0; k < 3; k++) P.mats[eye.i * 12 + k * 4 + 1] *= Math.max(.02, e); } }); };
