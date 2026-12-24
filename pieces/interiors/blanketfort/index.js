// THE BLANKET FORT: the same one that stands in the star room (_lib/bunkware.js).
import { single } from '../_lib/single.js';
import * as B from '../_lib/bunkware.js';
export const make = async ctx => { let o = .25, w = .25; return single(ctx, P => { B.fort(P, [0, 0, 0]); }, { moves: ['OPEN'], play() { w = w > .5 ? .25 : 1; }, tick(P, t, dt) { if (P.find('fort').broken) return; o += (w - o) * (1 - Math.exp(-5 * dt)); P.pose(P.named('flapL')[0], null, [0, -o * .9, 0]); P.pose(P.named('flapR')[0], null, [0, o * .9, 0]); } }); };
