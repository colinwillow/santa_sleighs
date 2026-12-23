// TRUNKS AND HAT BOXES: the same one that stands in the attic (_lib/toys.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/toys.js';
export const make = async ctx => { let o = 0, w = 0; return single(ctx, P => { T.trunk(P, [-.35, 0, 0], { ry: .1, w: 1.25, h: .7, d: .75, tint: 0x4a6480 }); T.trunk(P, [-.4, .73, -.02], { ry: -.12, w: .95, h: .5, d: .55, tint: 0x8a4038 }); T.hatbox(P, [.72, 0, .1], { look: 1, r: .3, h: .32 }); T.hatbox(P, [.7, .36, .08], { look: 2, ry: .5 }); }, { moves: ['OPEN'], play() { w = w ? 0 : 1; }, tick(P, t, dt) { o += (w - o) * (1 - Math.exp(-6 * dt)); const q = P.named('tlid')[1]; if (!q.dyn) P.pose(q, null, [-1.75 * o, 0, 0]); } }); };
