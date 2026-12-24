// THE PANTRY SHELF: the same one that stands in CHRISTMAS EVE DINNER (_lib/tableware.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/tableware.js';
export const make = async ctx => single(ctx, P => T.pantry(P, [0, 0, 0]));
