// THE DARK HOUSE: Naughty has moved in. Built by pieces/houses/_gen/dark.py, run by pieces/houses/_rt/house.js.
import { house } from '../_rt/house.js';
const U = f => new URL(f, import.meta.url).href;
export const make = ctx => house(ctx, { url: U('./'), sheet: U('../_rt/sheet_dark.webp'), smoke: [-3.32, 7.4, 1.1], lamp: 0x3cf09a, dust: 0x5c526e, self: .26,
  blasts: { LOW: [[1.7, 1.8, 3.0], 1.8, 1], ROOF: [[-.6, 8.4, 2.4], 2.0, 1] },
  fell: [[0, [3.7, 2.4, 1.0], 1.6, .5], [.3, [2.4, 1.6, 2.6], 1.7, .5], [.55, [0, 1.6, 3.9], 1.6, .5], [.8, [-2.3, 1.7, 2.6], 1.7, .5], [1.0, [-3.7, 1.6, 1.0], 1.6, .7], [1.25, [-2.4, 1.7, -.6], 1.7, .5], [1.45, [-1.6, 1.7, -2.6], 1.7, .5], [1.65, [1.6, 1.7, -2.6], 1.8, .5], [1.85, [2.3, 1.7, -.4], 1.7, .5], [2.0, [-.5, 1.6, 0], 1.8, .4]],
  solids: [{ min: [-2.5, 0, -2.9], max: [2.6, 10, 2.9] }, { min: [-4.8, 0, 0], max: [-2.6, 3.4, 2.1] }, { min: [-1.5, 0, 2.9], max: [1.8, .7, 4.4] }] });
