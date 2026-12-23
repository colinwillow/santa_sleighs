// THE DOG'S BASKET: the same one that stands in the living room (_lib/furniture.js).
import { single } from '../_lib/single.js';
import * as F from '../_lib/furniture.js';
export const make = async ctx => single(ctx, P => F.basket(P, [0, 0, 0]));
