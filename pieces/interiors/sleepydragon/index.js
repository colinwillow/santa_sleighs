// THE SLEEPY DRAGON: the same one that stands in the star room (_lib/bunkware.js).
import { single } from '../_lib/single.js';
import * as B from '../_lib/bunkware.js';
export const make = async ctx => single(ctx, P => { B.plush(P, [0, 0, 0], { k: 1.35 }); }, { tick(P, t) { const p = P.find('plush'); if (p.broken) return; P.pose(P.named('dbody')[0], null, null, 1 + .022 * Math.sin(t * 1.25)); P.pose(P.named('dhead')[0], [0, .008 * Math.sin(t * 1.25), 0], [.02 * Math.sin(t * 1.25 - .5), 0, 0]); } });
