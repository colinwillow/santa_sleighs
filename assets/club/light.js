// The light of the club, painted onto its surfaces when it is built (assets/diner/light.js does it): a dark teal room with warm islands. Place, reach, colour, gold = keeps its colour on everything.
import { pt } from '../diner/geo.js';
import { FY, SZ, WINR, HX, BAR, TOP } from './plan.js';
const y = h => FY + h;
export const AMB = [.27, .33, .32], LIGHTS = [
  // the stage: the one place anybody is meant to look at
  [[0, y(2.6), SZ], 2.6, [1.15, .86, .44]], [[0, y(1.0), SZ + .2], 1.7, [.50, .34, .14], 1], [[0, y(2.0), -3.6], 1.5, [.40, .28, .12], 1],
  // bulbs over the bar, and what they do to the lacquer
  ...[[-2.7, .1], [-1.0, .9], [1.0, .9], [2.75, .1], [-3.0, -1.9], [3.0, -1.9]].map(([x, z]) => [[x, y(2.1), z], 2.5, [.70, .47, .22]]),
  ...[2.75, 5.0, 7.8, .5, 6.3, 8.9].map(s => { const p = pt(BAR, s, 0, y(TOP + .14)); return [p, .62, [.85, .48, .16], 1]; }),
  ...[1.6, 3.4, 5.25, 7.1, 8.8].map(s => [pt(BAR, s, 1.15, y(.9)), 1.6, [.52, .34, .17]]),
  // the sickly tube over the milk, the shelf, the lamp on the pianola, the door
  [[-3.2, y(2.7), -3.7], 2.4, [.66, .76, .62]], [[-4.9, y(2.3), -.9], 2.2, [.80, .54, .24]], [[-4.8, y(1.9), 2.8], 2.1, [1.05, .60, .20], 1], [[-2.6, y(2.3), 4.0], 2.3, [.62, .46, .26]], [[2.3, y(2.2), 3.2], 2.6, [.70, .50, .26]], [[-.2, y(1.8), 2.6], 2.3, [.42, .33, .20]], [[4.5, y(2.3), -4.0], 2.1, [.74, .52, .28]],
  // the night, a little of it, under the windows
  ...WINR.map(w => [[HX - .5, y(1.3), w.z], 1.7, [.10, .32, .34], 1])];
