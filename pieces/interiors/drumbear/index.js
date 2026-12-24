// THE DRUMMING BEAR: the same one that stands in the attic (_lib/toys.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/toys.js';
export const make = async ctx => { let g = 1, w = 1, ph = 0; return single(ctx, P => { T.bear(P, [0, 0, 0]); }, { moves: ['DRUM'], play() { w = w ? 0 : 1; }, tick(P, t, dt) { g += (w - g) * (1 - Math.exp(-6 * dt)); ph += 7.2 * g * dt; if (P.find('bear').broken) return; const b = Math.sin(ph), q = n => P.named(n)[0]; P.pose(q('barmL'), null, [-.55 * Math.max(0, b) * g, 0, 0]); P.pose(q('barmR'), null, [-.55 * Math.max(0, -b) * g, 0, 0]); P.pose(q('bhead'), null, [.06 * Math.abs(b) * g, .08 * b * g, .06 * Math.sin(ph * .5) * g]); P.pose(q('bdrum'), [0, -.008 * Math.abs(b) * g, 0]); } }); };
