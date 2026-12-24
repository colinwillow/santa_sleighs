// THE GINGERBREAD MANSION. Built by pieces/houses/_gen/ginger.py, run by pieces/houses/_rt/house.js.
import { house } from '../_rt/house.js';
const U = f => new URL(f, import.meta.url).href;
export const make = ctx => house(ctx, { url: U('./'), sheet: U('../_rt/sheet_ginger.webp'), smoke: [1.7, 11.2, -1.4], crumble: true, dust: 0xb07a4a, lamp: 0xffa03c,
  blasts: { LOW: [[2.0, 1.8, 3.3], 1.8, 1], ROOF: [[-2.9, 8.2, 3.1], 2.1, 1] },
  fell: [[0, [-3.2, 1.4, 3.6], 1.8, .6], [.3, [-3.4, 1.6, .6], 1.6, .5], [.55, [-.1, 1.6, 4.0], 1.5, .5], [.8, [2.7, 1.6, 2.6], 1.7, .5], [1.05, [3.0, 1.6, -.4], 1.7, .5], [1.3, [2.6, 1.6, -3], 1.7, .5], [1.5, [-.2, 1.6, -3.2], 1.7, .5], [1.7, [-2.9, 1.6, -2.6], 1.8, .5], [1.9, [1.5, 1.4, -1.4], 1.2, .4], [2.05, [0, 1.6, .2], 1.9, .4]],
  solids: [{ min: [-3, 0, -3.3], max: [3, 10, 3.3] }, { min: [-4.3, 0, 1.4], max: [-1.2, 8, 4.5] }, { min: [-1.1, 0, 3.3], max: [.95, .5, 4.8] }] });
