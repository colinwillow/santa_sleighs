// The light of his garage (docs/LIGHT.md): which lamps, how dark, what is made of what. Room metres. The machinery is assets/roomlook.js.
// The bench is the brightest place, the chair half as strong; the heater and the lamp over the toy swallower glow low; at the gate lies the cold light of the street. The long tube over the sleigh is dead.
import { ROOM as R, SOUTH } from './plan.js';
import { RECT } from '../lift/plan.js';
const WARM = [1.0, .70, .34], HOT = [1.0, .42, .14];
export const LAMPS = [
  { id: 'bench', at: [4.02, 2.78, 3.4], color: [1.95, 1.22, .54], reach: 2.0, cone: .98, full: 1.0, pool: [2.5, 1.28, [1.0, .73, .38]], mirror: { w: .62, k: 1, c: 0xf0a842, pull: 1.9 } },
  { id: 'chair', at: [-2.45, 2.74, 5.95], color: [2.3, 1.30, .50], reach: 2.0, cone: .86, pool: [2.4, 1.15, WARM], mirror: { w: .50, k: .8, c: 0xd08c34, pull: 1.7 } },
  { id: 'heater', at: [1.86, .42, 5.1 + SOUTH], color: [3.0, .95, .24], reach: .85, pool: [1.35, .85, HOT], mirror: { w: .46, k: .95, c: 0xe0602c, h: [.15, .7], pull: .8 } },
  { id: 'swallower', at: [-3.2, 2.35, 1.75], color: [1.6, .85, .30], reach: 1.4, cone: .62, full: .7, pool: [1.9, .72, WARM], mirror: { w: .34, k: .7, c: 0xc07a2c } },
  { id: 'hose', at: [-2.2, .40, 1.60], color: [1.0, .42, .12], reach: .55 },
  { id: 'gate', at: [.0, 2.2, -.1], color: [.34, .62, .62], reach: 1.5, mirror: { w: .9, k: .35, c: 0x4f8f8a, h: [.6, 2.4], pull: .5 } }];
// turned down while a scene has light of its own: DIM.k = .3, afterwards 1 again
export const DIM = { k: 1 };
export const LIGHT = {
  dim: DIM,
  cells: [{ x0: R.x0, x1: R.x1, y1: R.h + 1.1, z0: 0, z1: R.d }], lamps: LAMPS, key: ['bench', 'chair'], ambient: [.085, .135, .140], self: .20, figures: .65, hole: RECT, floor: .035,
  // the lit wall over the bench, the green tube, the bulbs on their cables
  shine: [{ at: [4.7, 3.4], h: [.9, 2.0], w: 1.5, k: .5, c: 0x9a5a26, by: 'bench' }, { at: [-3.6, 2.4], h: [1.0, 1.3], w: .28, k: .6, c: 0x6fa08a }, { at: [1.35, .61], h: [3.1, 3.3], w: .22, k: .6, c: 0xd8a03a }, { at: [-2.0, .61], h: [3.1, 3.3], w: .22, k: .6, c: 0xc23a28 }, { at: [2.5, 3.6], h: [3.4, 3.6], w: .22, k: .55, c: 0xc23a28 }, { at: [-1.7, 3.7], h: [3.4, 3.6], w: .22, k: .55, c: 0xd8a03a }],
  split: ['north', 'south', 'west', 'east', 'floor', 'ceiling'], fine: [.42, 1.4, .55],
  matter: [[/^floor$/, 'floor'], [/^(chest|desk|works|vat|vat_(horn|lid|whistle|blower|spout|collars).*|pendant|heap_t|body|irons|fridge.*)$/, 'metal']],
  calm: [[/^fit_[wsn]$/, .45, .62], [/^fit_e$/, .25, .85], [/^(shelf|heap_.|mess|mess_d|loose|stains)$/, .35, .72], [/^(rafters|beams|ceiling)$/, .2, .62]],
  glow: [[/^pendant$/, e => e < 1 ? 1 : e], [/^cables$/, e => e > 1.5 ? 0 : e * .72], [/^string$/, e => e * .8]] };
