// THE RED FAMILY HOUSE. Built by pieces/houses/_gen/red.py, run by pieces/houses/_rt/house.js.
import { house } from '../_rt/house.js';
const U = f => new URL(f, import.meta.url).href;
export const make = ctx => house(ctx, { url: U('./'), sheet: U('../_rt/sheet_wood.webp'), smoke: [-1.95, 9.3, .45],
  blasts: { LOW: [[-1.9, 1.5, 3.4], 1.9, 1], ROOF: [[1.2, 6.4, 1.2], 1.9, 1] },
  fell: [[0, [2.9, 1.2, 4.4], 1.3, .6], [.25, [3.1, 1.6, 1.5], 1.6, .5], [.5, [3.0, 1.6, -2.2], 1.6, .5], [.75, [0, 1.6, -3.4], 1.7, .5], [.95, [-1.0, 1.6, 3.3], 1.6, .5], [1.2, [-3.0, 1.6, -1.6], 1.8, .5], [1.45, [-3.0, 1.6, 1.8], 1.7, .5], [1.6, [-1.75, 1.4, .4], 1.2, .4], [1.8, [1.4, 1.6, .4], 1.8, .4]],
  solids: [{ min: [-3.3, 0, -3.6], max: [3.4, 8, 3.6] }, { min: [0, 0, 3.6], max: [3.4, .58, 5.2] }] });
