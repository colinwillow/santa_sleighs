// THE LAID TABLE: the same one that stands in CHRISTMAS EVE DINNER (_lib/tableware.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/tableware.js';
const PI = Math.PI;
export const make = async ctx => single(ctx, P => { T.longtable(P, [0, 0, 0], { l: 3 }); const h = .85; for (const z of [-.7, .7]) for (const s of [1, -1]) { T.chair(P, [s * 1.02, 0, z], { ry: -s * PI / 2, cushion: z * s > 0 ? 0x9c2433 : 0x35684a }); T.place(P, [s * .47, h, z], { ry: s * PI / 2, look: z > 0 ? 1 : 0 }); } T.goose(P, [0, h, -.1], { ry: PI / 2 }); T.candelabra(P, [0, h, .62], { ry: PI / 2 }); T.pudding(P, [0, h, 1.05]); T.pie(P, [0, h, -.95]); });
