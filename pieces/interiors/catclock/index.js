// THE CAT CLOCK: the same one that hangs in CHRISTMAS EVE DINNER (_lib/tableware.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/tableware.js';
let run = null;
export const make = async ctx => single(ctx, P => T.catclock(P, [0, 1.1, 0]), { tick(P, t) { run && run.P === P || (run = { P, f: T.catClock(P) }); run.f(t); } });
