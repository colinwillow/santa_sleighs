// The light of the shop, painted onto its surfaces when it is built (assets/diner/light.js does it): bottle green in the dark, one cold tube over the guns, one orange lamp on the counter, two snowmen and a lantern. Place, reach, colour, gold = keeps its colour on everything.
import { FY, HX, HZ, BAR, DOOR, WINF } from './plan.js';
const y = h => FY + h;
export const AMB = [.60, .66, .55], LIGHTS = [
  // the tube, along the board: the guns are the shop
  ...[-2.3, -1.1, .1, 1.3].map(x => [[x, y(2.55), -2.1], 2.4, [.86, .96, .74]]), ...[-2.2, -1.0, .1, 1.2].map(x => [[x, y(1.6), -HZ + .75], 1.25, [.72, .56, .30], 1]), [[-.6, y(2.7), -.9], 2.6, [.42, .50, .40]],
  // THE BRIGHTEST PLACE: the lamp on the counter, on its wood, on the floor before it
  [[-.62, y(1.50), -.62], 2.1, [2.0, 1.20, .42], 1], [[.45, y(1.62), -.72], 1.7, [1.35, .86, .34], 1], [[-1.9, y(1.6), -.62], 1.8, [1.25, .80, .32], 1], [[-.6, y(1.1), .45], 2.1, [1.30, .80, .30], 1], [[-.6, y(.3), .3], 1.6, [.90, .54, .20], 1],
  // in the glass case, and what falls out of it
  ...[-2.9, -1.9, -.9, .1, 1.0].map(x => [[x, y(.86), BAR.z1 - .1], .95, [1.7, 1.12, .42], 1]), ...[-2.4, -1.1, .3].map(x => [[x, y(.6), BAR.z1 + .35], 1.0, [.80, .52, .20], 1]),
  // the snowmen, the lantern under them; the one who is out of air
  [[-2.75, y(1.65), .55], 2.0, [1.55, .98, .36], 1], [[-2.75, y(.85), 1.25], 1.4, [1.45, .74, .24], 1], [[-2.6, y(1.9), 1.9], 1.9, [.90, .64, .30], 1], [[2.75, y(.7), -1.65], 1.5, [1.30, .86, .34], 1],
  // the bulbs over the door and round the canoe, the light in the window
  [[DOOR.x, y(2.3), HZ - .35], 1.8, [1.25, .66, .24], 1], [[(WINF.x0 + WINF.x1) / 2, y(1.9), HZ - .4], 2.3, [1.05, .70, .30], 1], ...[.1, 1.15, 2.2].map(z => [[-2.42, y(2.42), z], 1.4, [1.0, .62, .26], 1]),
  // the middle, the wall of jars on the right, the way to the yard
  [[-.9, y(1.5), 1.7], 1.8, [.70, .50, .24], 1], [[2.6, y(1.9), -.5], 2.0, [1.05, .72, .32], 1], [[2.4, y(1.9), 1.2], 2.0, [.92, .66, .32], 1], [[2.4, y(2.3), -2.3], 1.9, [.72, .74, .54]], [[1.7, y(1.4), .2], 2.0, [.72, .50, .22], 1]];
// ... and of the house from the street: a teal night, the window, the panes of the door, two tin shades over the sign, the tube on the pole
const Z = HZ + .2, WX = (WINF.x0 + WINF.x1) / 2;
export const NIGHT = [.46, .55, .53], LAMPS = [[[WX, 1.7, Z + .5], 2.6, [1.0, .68, .28], 1], [[WX, .5, Z + 1.3], 2.2, [.80, .56, .24], 1], [[DOOR.x, 1.8, Z + .5], 1.7, [.75, .42, .15], 1], [[DOOR.x, .3, Z + 1.1], 1.3, [.62, .38, .15], 1], ...[-2.27, -.42, 1.43].map(x => [[x, 3.75, Z + .55], 1.5, [.90, .72, .40], 1]), [[-.2, 4.5, Z + .6], 1.6, [.62, .30, .12], 1], [[-4.4, 4.5, Z + 1.2], 4.6, [.62, .72, .60]], [[.2, 5.6, Z + .4], 1.7, [.40, .36, .26]],
  // out the back: a tin shade beside the door, what comes through it
  [[DOOR.x - .2, 2.5, -Z - .5], 2.3, [1.10, .74, .32], 1], [[DOOR.x + .4, 1.0, -Z - .7], 1.8, [.75, .46, .18], 1], [[-1.6, 2.6, -Z - .8], 2.0, [.45, .40, .26]]];
