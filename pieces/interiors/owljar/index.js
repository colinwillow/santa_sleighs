// THE OWL JAR: the same one that stands in the kitchen (_lib/kitchenware.js).
import { single } from '../_lib/single.js';
import * as K from '../_lib/kitchenware.js';
export const make = async ctx => { let e = 0; return single(ctx, P => K.owljar(P, [0, 0, 0]), { moves: ['WAKE', 'SLEEP'], play(m, st) { st.w = m === 'WAKE' ? 1 : 0; }, tick(P, t, dt, st) { if (P.find('owljar').broken) return; e += ((st.w || 0) - e) * (1 - Math.exp(-9 * dt)); for (const q of P.named('owleye')) { P.pose(q); for (let k = 0; k < 3; k++) P.mats[q.i * 12 + k * 4 + 1] *= Math.max(.06, e); } } }); };
