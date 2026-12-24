// THE SUBURB BUNGALOW, the light house for a whole street. Built by pieces/houses/_gen/bungalow.py, run by pieces/houses/_rt/house.js.
import { house } from '../_rt/house.js';
const U = f => new URL(f, import.meta.url).href;
export const make = ctx => house(ctx, { url: U('./'), sheet: U('../_rt/sheet_wood.webp'), smoke: [-5.75, 7.9, -.5],
  blasts: { LOW: [[-2.5, 1.5, 3.7], 1.9, 1], ROOF: [[-1, 5.2, 1.4], 1.9, 1] },
  fell: [[0, [-3.5, 1.5, 3.6], 1.7, .6], [.25, [.4, 1.6, 3.6], 1.7, .5], [.45, [4, 1.6, 3.6], 1.7, .5], [.7, [7.4, 1.6, 4.4], 1.9, .5], [.9, [9.8, 1.6, 1], 1.8, .5], [1.1, [4, 1.6, -3.6], 1.8, .5], [1.3, [0, 1.6, -3.6], 1.8, .5], [1.5, [-4, 1.6, -3.6], 1.8, .5], [1.7, [-5.2, 1.6, 0], 1.8, .5]],
  solids: [{ min: [-5.35, 0, -3.8], max: [5.35, 6.2, 3.8] }, { min: [5.35, 0, -2.4], max: [9.9, 4.7, 4.6] }, { min: [-.35, 0, 3.8], max: [2.9, .33, 5.85] }] });
