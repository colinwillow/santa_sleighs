// The tray the machine pushes out when it has something to choose from: copper, two hollows, a scissor arm behind it, on two little wheels.
import { cyl, rod, torus } from '../home/lib.js';
export function tray(P) {
  const B = P.part('tray', { mat: 'metal' }), COP = { c: 0xa85a2c, t: 'metal', ink: .010 }, DARK = { c: 0x4a3426, t: 'metal', ink: .008 }, W = .92, D = .34, H = .34;
  B.box(-W, W, H, H + .045, -D, D, COP); for (const z of [-D, D]) B.box(-W - .02, W + .02, H + .01, H + .10, z - .02, z + .02, COP); for (const x of [-W, W]) B.box(x - .02, x + .02, H + .01, H + .10, -D, D, COP);
  for (const x of [-.42, .44]) { cyl(B, x, H + .046, 0, .27, .006, { c: 0x2a2420, t: 'metal', seg: 18, ink: .004 }); torus(B, x, H + .052, 0, .28, .016, { c: 0xd79a3e, t: 'metal', rx: Math.PI / 2, ink: .004 }, 18); }
  for (const x of [-W + .12, W - .12]) for (const z of [-D + .08, D - .08]) { rod(B, [[x, H, z], [x, .10, z]], .022, { ...DARK, seg: 6 }); cyl(B, x - .02, .07, z, .07, .04, { ...DARK, rz: -Math.PI / 2, seg: 10 }); }
  for (const s of [-1, 1]) rod(B, [[s * .5, H - .06, -D], [-s * .5, H - .12, -D - .30], [s * .4, H - .06, -D - .60]], .016, { ...COP, seg: 5 });
  P.box(-W, W, 0, H + .1, -D, D, null, 'tray');
  return { acts: {}, step() { } };
}
