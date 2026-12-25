// The garage round the machine: four walls that look inwards only (the camera stands outside the open one), a gate to the street, a floor, a roof. In the axes of the wall (plan.js).
import { ROOM as R } from './plan.js';
export function room(P) {
  const { x0, x1, h, d, gate: [g0, g1, gh] } = R, W = { c: 0x5a7268, t: 'planks', ink: 0 }, w = P.part('wall', { mat: 'wood' }); w.quad([x0, 0, 0], [x1, 0, 0], [x1, h, 0], [x0, h, 0], W);
  const l = P.part('left', { mat: 'wood' }); l.quad([x0, 0, d], [x0, 0, 0], [x0, h, 0], [x0, h, d], W); const f = P.part('front', { mat: 'wood' }); f.quad([x1, 0, d], [x0, 0, d], [x0, h, d], [x1, h, d], W);
  const r = P.part('right', { mat: 'wood' }), q = (a, b, lo, hi) => r.quad([x1, lo, a], [x1, lo, b], [x1, hi, b], [x1, hi, a], W); q(0, g0, 0, h); q(g1, d, 0, h); q(g0, g1, gh, h);
  P.part('floor', { mat: 'stone' }).quad([x0, .035, d], [x1 + .1, .035, d], [x1 + .1, .035, 0], [x0, .035, 0], { c: 0x7d7762, t: 'paint', ink: 0 }); P.part('ceiling', { mat: 'wood' }).quad([x0, h, 0], [x1, h, 0], [x1, h, d], [x0, h, d], { c: 0x4a5a50, t: 'planks', ink: 0 });
  const m = P.part('marks', { mat: 'stone' }); for (const s of [-1, 1]) m.quad([s * .17 - .07, .04, 1.52], [s * .17 + .07, .04, 1.52], [s * .17 + .07, .04, 1.16], [s * .17 - .07, .04, 1.16], { c: 0xd8b04a, t: 'paint', ink: 0 });
  P.box(x0, x1, 0, h, -.3, .12, null, 'garage'); P.box(x0 - .3, x0, 0, h, 0, d, null, 'garage'); P.box(x0, x1, 0, h, d, d + .3, null, 'garage'); P.box(x1 - .05, x1 + .15, 0, h, -.3, g0, null, 'garage'); P.box(x1 - .05, x1 + .15, 0, h, g1, d + .3, null, 'garage');
  P.box(-1.2, -.7, 0, 1.7, .3, 1.1, null, 'clock'); P.box(.55, 1.25, 0, 1.2, .3, 1.15, null, 'pump');
}
