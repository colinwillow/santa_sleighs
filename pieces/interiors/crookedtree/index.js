// THE CROOKED TREE: the same one that stands in the living room (_lib/furniture.js).
import { single } from '../_lib/single.js';
import * as F from '../_lib/furniture.js';
export const make = async ctx => single(ctx, P => { const p = F.tree(P, [0, 0, 0], { H: 5.0, R: 2.3, top: [-.95, .42, .6] }); for (const q of p.parts) q.loose = true; });
