// WHAT IS LEFT OF HIM when everything is shot off: ribs and spine of iron, a stove glowing in the middle, two wheels. It sits where his painted trunk was and moves with it.
import { Build } from '../../pieces/corner/build.js';
const IRON = { c: 0x4a423a, t: 'metal', ink: .010 }, HOT = { c: 0xd8602a, e: .9, ink: .006 }, COAL = { c: 0xffb347, e: 1, ink: 0 }, BRASS = { c: 0x9b7432, t: 'metal', gloss: 1, ink: .007 };
function build(P) { const B = P.part('cage', { mat: 'metal', hp: 60 });
  B.pipe([[0, -.12, -.10], [0, .22, -.17], [0, .56, -.12]], .042, IRON, 7); B.pipe([[-.42, .52, -.02], [0, .56, -.08], [.42, .52, -.02]], .042, IRON, 7); B.pipe([[-.27, -.06, 0], [.27, -.06, 0]], .045, IRON, 7);
  for (const [y, w, d] of [[.04, .27, .21], [.17, .32, .25], [.30, .34, .26], [.43, .32, .22]]) { const l = Array.from({ length: 11 }, (_, i) => { const a = -Math.PI * .5 + (i / 10 - .5) * Math.PI * 1.72 + Math.PI; return [Math.cos(a) * w, y + .03 * Math.sin(i * 2.1), Math.sin(a) * d * -1]; }); B.pipe(l, .021, y > .1 && y < .35 ? HOT : IRON, 5); }
  B.pipe([[0, .06, 0], [0, .38, 0]], .13, HOT, 9); for (const y of [.12, .21, .30]) B.box(-.10, .10, y, y + .035, .10, .142, COAL); for (const y of [.05, .385]) B.pipe([[0, y, 0], [0, y + .03, 0]], .15, IRON, 9);
  for (const [x, y, r] of [[.21, .10, .085], [-.20, .33, .10]]) { B.pipe([[x, y, .10], [x, y, .13]], r, BRASS, 9); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.box(x + Math.cos(a) * r - .016, x + Math.cos(a) * r + .016, y + Math.sin(a) * r - .016, y + Math.sin(a) * r + .016, .10, .13, { ...BRASS, ink: 0 }); } } }
export const SET = { name: 'chase_frame', base: new URL('./', import.meta.url).href, items: [{ id: 'frame', name: 'What is left of him', size: [.8, .7, .5], build }] };
