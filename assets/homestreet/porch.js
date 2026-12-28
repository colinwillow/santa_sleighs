// The porch house of the first street (pieces/corner/porch.js), the one from the start page, as a house of its own for the town: the same walls, porch, lights, pipes and snow, and the sides and the back nobody ever saw there.
// Its front looks at +z, the middle of it at x 0, z 0; the steps come out to z .8. In the first street it stands in deep snow (its walls begin .45 lower).
import * as T from 'three';
import { porch, C } from '../../pieces/corner/porch.js';
import { porchFront, porchSmall, win } from '../../pieces/corner/walls.js';
import { solids, heaps } from '../../pieces/corner/solids.js';
const MID = 5.45, FRONT = 4.8, DOWN = .45, D0 = .6, D1 = 10.3, BACK = -11.25;
// where the wires come in: under the gable, at the chimney, the corner of the porch roof, the end of the house [x, y, z]
export const EYES = [[-3.2, 3.45, .3], [4.45, 5.75, -1.6], [3.9, 3.5, .25], [-4.6, 3.5, -.9], [.75, 4.9, -.5]];
export function house(P) {
  const B = P.part('house', { mat: 'wood', hp: 400 }), a = solids.length, h = heaps.length;
  // x across the first street becomes z here, down that street becomes x
  B.push(-MID, -DOWN, FRONT, -Math.PI / 2);
  porch(B, true); porchFront(B); porchSmall(B); behind(B);
  B.pop();
  for (const s of solids.splice(a)) { if (s.r) { P.round(s.x, s.z, s.r, s.y0, s.y1, undefined, s.n); continue; } const t = Math.abs(Math.sin(s.yaw)) > .7, hx = t ? s.hz : s.hx, hz = t ? s.hx : s.hz; P.box(s.x - hx, s.x + hx, s.y0, s.y1, s.z - hz, s.z + hz, undefined, s.n); }
  heaps.length = h; P.box(D0 - MID, D1 - MID, -1, 5, BACK + FRONT, -4, undefined, 'house');
  P.light([2.3, 2.2, .2], 3.4, [1.0, .78, .4], 'house');
}
// the rest of it: walls to the end of the roof, the gable at the back, the lean-to roof beside the big one, a window on each side
function behind(B) {
  const W = { c: C.wall, t: 'siding' }, TR = { c: C.trim, t: 'paint' };
  B.push(0, 0, 0, Math.PI / 2);
  B.box(D0, D1, .2, 3.8, BACK, -9, W); B.box(2.1, D1, 3.8, 4.24, BACK, -5.95, W);
  B.poly([[D1, 4.2, BACK], [2.1, 4.2, BACK], [6.2, 5.42, BACK]], { ...W, ink: 0 });
  B.quad([D0 - .25, 3.86, -5.9], [2.2, 4.3, -5.9], [2.2, 4.3, BACK - .2], [D0 - .25, 3.86, BACK - .2], { c: 0xffffff, t: 'roof', ink: .014 }); B.quad([D0 - .25, 3.74, BACK - .2], [D0 - .25, 3.74, -5.9], [D0 - .25, 3.86, -5.9], [D0 - .25, 3.86, BACK - .2], { ...TR, ink: .014 });
  B.poly([[2.2, 3.8, BACK - .01], [D0, 3.8, BACK - .01], [2.2, 4.28, BACK - .01]], { ...W, ink: 0 });
  for (const [x, z] of [[D0, BACK], [D1, BACK]]) B.box(x - .06, x + .06, .2, 3.8, z - .06, z + .06, TR);
  B.box(D0 - .03, D1 + .03, .2, .95, BACK - .03, BACK + .01, { c: C.brick, t: 'brick' }); B.box(D1 - .01, D1 + .03, .2, .95, BACK, -5.95, { c: C.brick, t: 'brick' }); B.box(D0 - .03, D0 + .01, .2, .95, BACK, -4.85, { c: C.brick, t: 'brick' });
  B.push(0, 0, BACK, Math.PI); win(B, -8.8, -7.3, 1.9, 3.1); win(B, -4.4, -3.4, 2.1, 3.1, 0); B.pop();
  B.push(D1, 0, 0, Math.PI / 2); win(B, 7.6, 9, 1.85, 3.1, .85); B.pop();
  B.push(D0, 0, 0, -Math.PI / 2); win(B, -8.6, -7.4, 1.85, 3.0, .85); B.pop();
  B.pop();
}
