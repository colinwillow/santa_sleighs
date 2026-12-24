// THE SWELLING CHIMNEY on its own, on a piece of roof (_lib/chimney.js).
import { single } from '../_lib/single.js';
import { stack, roofPatch, TOP } from '../_lib/chimney.js';
export const make = async ctx => { let st, u = -1, up = false; const a = single(ctx, P => { roofPatch(P); st = stack(P); }, { moves: ['SWALLOW', 'SPIT'], play(m) { up = m === 'SPIT'; u = 0; if (!up) st.jump(3); }, tick(P, t, dt) { if (u >= 0) { u += dt / 1.1; if (u > 1) { u = -1; if (up) st.jump(5); } } const k = up ? 1 - u : u; st.swell(u >= 0 ? [{ y: TOP - .3 - 3.4 * k * k, k: 1.05, w: .5 }] : [], t, dt); } }); a.root.children.forEach(c => { c.position.y = 1.25; }); return a; };
