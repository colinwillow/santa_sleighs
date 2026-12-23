// A TOWER OF PANS: the same one that stands in the kitchen (_lib/kitchenware.js).
import { single } from '../_lib/single.js';
import * as K from '../_lib/kitchenware.js';
export const make = async ctx => single(ctx, P => K.pans(P, [0, 0, 0], 8, 2));
