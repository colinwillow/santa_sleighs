// The light of the shop, painted onto its surfaces when it is built (assets/diner/light.js does it): bottle green in the dark, one cold tube over the guns, one orange lamp on the counter, two snowmen and a lantern. Place, reach, colour, gold = keeps its colour on everything.
import { FY, HX, HZ, BAR, DOOR, WINF } from './plan.js';
const y = h => FY + h;
export const AMB = [.46, .48, .42], LIGHTS = [
  // the tube, along the board
  ...[-1.9, -.7, .5, 1.6].map(x => [[x, y(2.75), -2.0], 2.7, [.56, .70, .58]]), [[-.6, y(2.7), -.6], 2.6, [.30, .38, .32]],
  // the lamp on the counter and what it does to the wood, the floor before it, the board behind it
  [[-1.0, y(1.45), -1.75], 2.2, [1.25, .74, .24], 1], [[-1.0, y(1.7), -2.6], 2.1, [.85, .54, .20], 1], [[-.9, y(1.2), -.6], 2.3, [.80, .48, .17], 1], [[-.9, y(.3), -.5], 1.5, [.45, .27, .10], 1],
  // in the glass case
  ...[-2.7, -1.6, -.5, .6].map(x => [[x, y(.86), BAR.z1 - .1], .85, [1.0, .66, .24], 1]),
  // the snowmen, the lantern under them
  [[-2.9, y(1.65), -.55], 1.8, [1.0, .62, .20], 1], [[-2.85, y(.85), .25], 1.2, [.95, .46, .14], 1], [[-2.6, y(1.7), 1.2], 1.9, [.44, .32, .15], 1],
  // the bulbs over the door, the light in the window
  [[DOOR.x, y(2.3), HZ - .35], 1.6, [.85, .40, .14], 1], [[(WINF.x0 + WINF.x1) / 2, y(1.9), HZ - .4], 2.3, [.80, .52, .20], 1], [[-2.2, y(1.5), HZ - .5], 1.5, [.55, .36, .14], 1],
  // the wall of jars on the right, the way to the yard
  [[2.7, y(1.9), -.5], 2.0, [.62, .42, .18], 1], [[2.6, y(2.0), 1.3], 1.8, [.42, .30, .15]], [[2.5, y(2.3), -2.6], 1.9, [.40, .46, .40]], [[.2, y(2.0), 1.2], 2.8, [.44, .34, .20]], [[1.2, y(1.6), .2], 2.4, [.34, .24, .11], 1], [[HX - .6, y(.8), .3], 1.5, [.35, .24, .11], 1]];
// ... and of the house from the street: a teal night, the window, the panes of the door, two tin shades over the sign, the tube on the pole
const Z = HZ + .2, WX = (WINF.x0 + WINF.x1) / 2;
export const NIGHT = [.46, .55, .53], LAMPS = [[[WX, 1.7, Z + .5], 2.6, [1.0, .68, .28], 1], [[WX, .5, Z + 1.3], 2.2, [.80, .56, .24], 1], [[DOOR.x, 1.8, Z + .5], 1.7, [.75, .42, .15], 1], [[DOOR.x, .3, Z + 1.1], 1.3, [.62, .38, .15], 1], ...[-2.27, -.42, 1.43].map(x => [[x, 3.75, Z + .55], 1.5, [.90, .72, .40], 1]), [[-.2, 4.5, Z + .6], 1.6, [.62, .30, .12], 1], [[-4.4, 4.5, Z + 1.2], 4.6, [.62, .72, .60]], [[.2, 5.6, Z + .4], 1.7, [.40, .36, .26]],
  // out the back: a tin shade beside the door, what comes through it
  [[DOOR.x - .2, 2.5, -Z - .5], 2.3, [1.10, .74, .32], 1], [[DOOR.x + .4, 1.0, -Z - .7], 1.8, [.75, .46, .18], 1], [[-1.6, 2.6, -Z - .8], 2.0, [.45, .40, .26]]];
