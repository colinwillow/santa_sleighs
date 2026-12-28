// What the gun stands on: a wooden post with iron bands on the planks of the bed, a fork that turns, and behind it a bar with two upright grips for his hands
import { Build } from '../../pieces/corner/build.js';
import { BED } from './numbers.js';
const IRON = { c: 0x4b5250, t: 'metal', gloss: 1 }, WOOD = { c: 0x7d5b38, t: 'wood', ink: .010 }, BRASS = { c: 0xb98f45, t: 'metal', gloss: 1 };
function build(P) {
  const H = BED.high, B = P.part('post', { mat: 'wood', hp: 90 });
  B.box(-.30, .30, 0, .05, -.24, .24, { ...IRON, ink: .008 }); B.box(-.105, .105, .05, H - .20, -.105, .105, WOOD);
  for (const y of [.12, .46, .74]) { B.box(-.12, .12, y, y + .07, -.12, .12, { ...IRON, ink: .007 }); for (const x of [-.07, .07]) B.box(x - .016, x + .016, y + .02, y + .05, -.132, .132, { ...BRASS, ink: 0 }); }
  // four slanting irons down to the plate, nobody shakes this loose
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B.pipe([[x * .27, .05, z * .21], [x * .10, .40, z * .10]], .022, { ...IRON, ink: .005 }, 5);
  for (const x of [-.25, .25]) for (const z of [-.19, .19]) B.box(x - .025, x + .025, .05, .075, z - .025, z + .025, { ...BRASS, ink: 0 });
  const F = P.part('turn', { at: [0, H - .20, 0], mat: 'metal', hp: 60 }); F.box(-.15, .15, 0, .05, -.15, .15, { ...IRON, ink: .007 });
  for (const s of [-1, 1]) { F.box(s * .235 - .022, s * .235 + .022, .05, .27, -.06, .06, { ...IRON, ink: .007 }); F.box(Math.min(s * .1, s * .255), Math.max(s * .1, s * .255), .03, .07, -.06, .06, { ...IRON, ink: 0 }); }
  const T = P.part('tilt', { parent: 'turn', at: [0, .20, 0], mat: 'metal', hp: 60 }), G = BED.grip; T.pipe([[-.27, 0, 0], [.27, 0, 0]], .032, { ...BRASS, ink: .006 }, 8);
  // two arms run back beside the gun to the bar he holds on to
  for (const s of [-1, 1]) { T.pipe([[s * .185, 0, 0], [s * .20, -.02, -.4], [s * G.x, -.10, G.z]], .020, { ...IRON, ink: .005 }, 6); T.pipe([[s * G.x, -.12, G.z], [s * G.x, .15, G.z]], .025, { c: 0x5a3b24, t: 'wood', ink: .005 }, 8); for (const y of [-.12, .15]) T.pipe([[s * G.x, y - .012, G.z], [s * G.x, y + .012, G.z]], .036, { ...BRASS, ink: .004 }, 8); }
  T.pipe([[-G.x, .14, G.z], [G.x, .14, G.z]], .016, { ...IRON, ink: .004 }, 6);
}
export const SET = { name: 'chase', base: new URL('./', import.meta.url).href, items: [{ id: 'mount', name: 'Gun post', size: [.7, 1.2, 1], build }] };
