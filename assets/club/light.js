// The light of the club, painted onto its surfaces when it is built (assets/diner/light.js does it): a low dark room, red and violet round the stage (the one place in the game that may look like this), small warm islands at the bar and on the tables. Place, reach, colour, gold = keeps its colour on everything.
import { pt } from '../diner/geo.js';
import { JUKE, CLAW, PIN } from './dive.js';
import { FY, SX, SH, WINR, HX, HZ, BAR, TOP, LAMPS, TABLES, BACK, CAT, BOOTH, POLES } from './plan.js';
const y = h => FY + h, R = k => [.92 * k, .10 * k, .08 * k], U = k => [.34 * k, .12 * k, .50 * k];
export const AMB = [.255, .275, .245], LIGHTS = [
  // the stage: red from the left, violet from the right, both on the curtain
  [[-2.3, y(1.7), -3.5], 2.2, R(.66), 1], [[.4, y(1.8), -3.5], 2.2, U(.78), 1], [[-1.0, y(2.1), -3.3], 1.7, U(.55), 1], [[-1.5, y(1.5), -2.2], 1.7, R(.48), 1], [[SX, y(1.7), -1.1], 1.9, R(.95), 1], [[SX - .1, y(1.6), .5], 1.8, U(.75), 1], [[SX, y(2.4), -.4], 2.2, R(.45), 1],
  // what runs over the edge onto chairs, floor, ceiling and walls
  [[-2.9, y(1.1), .2], 1.7, R(.62), 1], [[.7, y(1.1), .6], 1.6, U(.62), 1], [[-4.0, y(1.9), -1.6], 2.4, U(.42), 1], [[1.5, y(1.8), -2.4], 1.7, R(.50), 1], [[SX, y(2.75), .9], 2.3, U(.45), 1], [[-1.0, y(2.8), -2.4], 2.4, R(.55), 1], [[SX, y(.7), 2.5], 1.6, R(.45), 1],
  // the bulbs along the edge
  ...[-2.0, -.6, .9].flatMap(z => [CAT.x0 - .18, CAT.x1 + .18].map(x => [[x, y(SH + .05), z], .85, [.75, .42, .12], 1])), ...[BACK.x0 + .6, BACK.x1 - .6].map(x => [[x, y(SH + .05), BACK.z1 + .2], .85, [.75, .42, .12], 1]),
  // lamps over the bar, and what they do to the lacquer
  ...LAMPS.flatMap((s, i) => { const k = i === 3 ? .7 : 1; return [[pt(BAR, s, -.05, y(1.98)), 1.7, [.85 * k, .53 * k, .22 * k]], [pt(BAR, s, 0, y(TOP + .42)), 1.10, [1.05 * k, .62 * k, .20 * k], 1], [pt(BAR, s, .85, y(1.0)), 1.3, [.50 * k, .32 * k, .15 * k]]]; }),
  // the tube over the three at the bar
  [[1.45, y(2.2), 1.35], 2.9, [.52, .72, .58]], [[1.9, y(.9), .6], 1.9, [.36, .50, .40]], [[2.4, y(.9), 1.6], 1.5, [.30, .42, .34]],
  // the shelves shine from behind, the machines, candles
  ...[-3.7, -2.8].map(z => [[4.75, y(1.8), z], 1.7, [.90, .54, .19], 1]), [[3.0, y(2.2), -4.5], 1.5, [.75, .46, .18], 1], [[-4.8, y(1.0), JUKE], 1.5, [1.0, .50, .16], 1], [[-4.7, y(1.5), CLAW], 1.4, [.85, .55, .20], 1], [[-4.9, y(1.5), PIN], 1.5, [.90, .55, .22], 1], [[4.7, y(.55), WINR[1].z], 1.7, [1.15, .46, .12], 1], [[1.15, y(1.6), 4.1], 1.6, [.60, .40, .18]], [[4.28, y(1.7), 3.80], 1.8, [.70, .46, .20]], ...TABLES.map(([x, z], i) => [[x, y(1.15), z], 1.6, i ? [.80, .47, .17] : [.95, .56, .2], 1]), [[-.62, y(1.2), HZ - .9], 1.7, [.95, .58, .20], 1],
  // the booth: a warm bulb inside, his sign above
  [[(BOOTH.x0 + BOOTH.x1) / 2, y(1.75), (BOOTH.z0 + BOOTH.z1) / 2], 1.1, [1.1, .58, .20], 1], [[-4.5, y(1.5), BOOTH.z1 + .7], 1.5, [.72, .40, .18]], [[-4.7, y(2.4), BOOTH.z1 + .6], 1.2, [.62, .42, .22]],
  // the sickly tube over the milk, the lamp on the pianola, the door, the two doors
  [[3.1, y(2.3), -3.3], 2.2, [.60, .76, .60]], [[4.3, y(1.9), -.9], 2.0, [.30, .25, .17]], [[-4.8, y(1.8), 2.8], 2.0, [1.25, .70, .22], 1], [[-2.6, y(2.2), 4.0], 2.1, [.56, .42, .24]], [[-4.9, y(2.0), 4.4], 1.4, [.60, .44, .26]], [[1.2, y(2.1), 3.2], 1.9, [.36, .27, .15]], [[4.6, y(1.9), .2], 1.7, [.44, .31, .17]],
  // the night, a little of it, under the windows
  ...WINR.map(w => [[HX - .5, y(1.3), w.z], 1.5, [.08, .26, .30], 1])]; void POLES;
