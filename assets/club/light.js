// The light of the club, painted onto its surfaces when it is built (assets/diner/light.js does it): a brown room with warm islands and corners one had better not look into. Place, reach, colour, gold = keeps its colour on everything.
import { pt } from '../diner/geo.js';
import { JUKE, CLAW, PIN } from './dive.js';
import { FY, SZ, WINR, HX, HZ, BAR, TOP, LAMPS, TABLES } from './plan.js';
const y = h => FY + h;
export const AMB = [.40, .345, .27], LIGHTS = [
  // the stage: the one place anybody is meant to look at
  [[0, y(2.6), SZ], 2.6, [1.15, .86, .44]], [[0, y(1.0), SZ + .2], 1.7, [.50, .34, .14], 1], [[0, y(2.0), -3.6], 1.5, [.40, .28, .12], 1],
  // bulbs over the bar, and what they do to the lacquer
  ...LAMPS.flatMap((s, i) => { const k = i === 4 ? .7 : 1; return [[pt(BAR, s, -.05, y(2.1)), 1.9, [.95 * k, .62 * k, .27 * k]], [pt(BAR, s, 0, y(TOP + .42)), 1.15, [1.05 * k, .62 * k, .20 * k], 1], [pt(BAR, s, .95, y(1.0)), 1.55, [.60 * k, .40 * k, .19 * k]]]; }),
  ...[3.1, 6.5, 10.15].map(s => [pt(BAR, s, -.1, y(TOP + .14)), .6, [.85, .48, .16], 1]),
  // the shelves shine from behind, a candle on a table, the candy machine
  ...[-2.2, -1.2].map(z => [[-4.75, y(1.9), z], 1.7, [.80, .47, .17], 1]), [[-4.8, y(1.0), JUKE], 1.5, [1.0, .50, .16], 1], [[-4.7, y(1.5), CLAW], 1.4, [.85, .55, .20], 1], [[-4.9, y(1.5), PIN], 1.5, [.90, .55, .22], 1], [[4.7, y(.55), WINR[1].z], 1.7, [1.15, .46, .12], 1], [[1.15, y(1.7), 4.1], 1.7, [.60, .40, .18]], [[4.72, y(1.8), 3.85], 1.9, [.70, .46, .20]], [[4.6, y(2.2), .1], 1.8, [.40, .29, .15]], [[4.0, y(2.2), -4.2], 1.8, [.40, .29, .15]], [[-4.6, y(2.2), .6], 2.2, [.45, .30, .14]], [[-3.7, y(2.4), -4.5], 1.5, [.75, .46, .18], 1], ...TABLES.map(([x, z], i) => [[x, y(1.15), z], 1.7, i ? [.80, .47, .17] : [.95, .56, .2], 1]), [[-.62, y(1.2), HZ - .9], 1.7, [.85, .52, .18], 1],
  // the sickly tube over the milk, the shelf, the lamp on the pianola, the door
  [[-3.4, y(2.4), -3.7], 2.3, [.66, .76, .62]], [[0, y(1.6), 3.4], 2.6, [.30, .22, .13]], [[4.2, y(1.9), -1.0], 2.4, [.34, .27, .17]], [[-3.7, y(1.7), 1.0], 2.3, [.34, .23, .12]], [[-4.8, y(1.9), 2.8], 2.1, [1.25, .70, .22], 1], [[-2.6, y(2.3), 4.0], 2.3, [.62, .46, .26]], [[1.2, y(2.2), 3.4], 2.2, [.46, .34, .18]], [[4.5, y(2.3), -4.0], 1.8, [.46, .34, .20]],
  // the night, a little of it, under the windows
  ...WINR.map(w => [[HX - .5, y(1.3), w.z], 1.7, [.10, .32, .34], 1])];
