// A HEAP OF PRESENTS: the same one that stands in the living room (_lib/furniture.js).
import { single } from '../_lib/single.js';
import * as F from '../_lib/furniture.js';
export const make = async ctx => single(ctx, P => { [[-.4, .1, .6, .5, .5, 0, .2], [.3, .05, .5, .66, .46, 1, -.25], [-.05, .55, .46, .32, .42, 3, .1], [.62, .48, .36, .3, .36, 2, .5], [-.72, .55, .32, .36, .32, 4, -.4]].forEach(([x, z, w, h, d, look, ry]) => F.present(P, [x, 0, z], { w, h, d, look, ry })); F.present(P, [-.4, .5, .1], { w: .34, h: .24, d: .34, look: 2, ry: .8 }); });
