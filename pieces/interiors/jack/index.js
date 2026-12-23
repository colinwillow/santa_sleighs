// JACK IN THE BOX: the same one that stands in the attic (_lib/toys.js).
import { single } from '../_lib/single.js';
import * as T from '../_lib/toys.js';
export const make = async ctx => { let o = 0, v = 0, w = 0, k = 0, c = 0; return single(ctx, P => { T.jack(P, [0, 0, 0]); }, { moves: ['POP'], play() { if (!w) { w = 1; v = 9; k = 0; } }, tick(P, t, dt) { const p = P.find('jack'); if (p.broken) return; if (w) { k += dt; v += ((1 - o) * 120 - v * 4.5) * dt; o += v * dt; if (k > 4.5) { w = 0; v = 0; } } else { o = Math.max(0, o - .55 * dt); if (o > 0) c += dt * 7; } T.poseJack(P, p, o, .28 * Math.sin(t * 7) * Math.min(1, o) * (w ? Math.exp(-k * .7) : .2)); P.pose(P.named('jcrank')[0], null, [-c, 0, 0]); } }); };
