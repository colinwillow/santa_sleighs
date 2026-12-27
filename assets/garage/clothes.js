// What he has to find and put on before he can go out, and what is in its way.
import { VAT } from './vat.js';
import { T, INK, rnd, cyl, lathe, ball, torus, rod, soft, milk } from '../home/lib.js';
const HP = Math.PI / 2, RED = 0xa8301f, WHITE = 0xe4dcc4, BELT = 0x6b4326, BRASS = 0xc9973a, TIND = 0x5f665d;
export const PANTS = [VAT.boiler[0], 1.68, VAT.boiler[1] + VAT.win[3] + .06];
export function clothes(P) {
  // they dry on the warm boiler of the toy swallower, on a string over its window. When he takes them the string goes too
  { const [x, y, z] = PANTS, N = P.part('pegs', { at: PANTS, mat: 'cloth' }); for (const s of [-1, 1]) { rod(N, [[s * .27, .36, .0], [s * .14, .21, .035], [0, .155, .055]], .010, { c: s > 0 ? 0xa8301f : 0xe4dcc4, seg: 5 }); ball(N, s * .27, .36, .0, .020, { c: BRASS, t: 'metal' }, 6); } }
  const B = P.part('pants', { at: PANTS, mat: 'cloth' }), C = { c: RED, t: 'cloth' };
  soft(B, -.30, .30, -.40, -.06, .0, .15, .06, { ...C, n: [6, 4, 3], f: v => { v.z += .02 * Math.sin(v.x * 14); } }); for (const s of [-1, 1]) { soft(B, s * .155 - .13, s * .155 + .13, -.96, -.34, .01, .14, .055, { ...C, n: [3, 6, 3], f: v => { v.x += s * .03 * (v.y + .4) + .012 * Math.sin(v.y * 16 + s); v.z += .012 * Math.sin(v.y * 11 + s * 2); } }); soft(B, s * .172 - .15, s * .172 + .15, -1.04, -.92, .0, .16, .05, { c: WHITE, t: 'cloth', n: [4, 2, 3] }); }
  soft(B, -.315, .315, -.12, -.03, -.005, .165, .03, { c: BELT, t: 'brick', n: [6, 1, 3] }); torus(B, .0, -.075, .170, .048, .012, { c: BRASS, t: 'metal' }, 14); cyl(B, 0, -.075, .160, .034, .012, { c: BRASS, t: 'metal', rx: HP, seg: 10, ink: 0 });
  for (const s of [-1, 1]) rod(B, [[s * .17, -.05, .165], [s * .13, .09, .12], [0, .155, .06], [-s * .10, .06, .03]], .017, { c: BELT, seg: 5 }); for (const x of [.215, .27]) { B.push(x, -.20, .155); milk(B, 0, 0, 0, .62, 1); B.pop(); }
}
