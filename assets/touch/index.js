// THINGS HIS HANDS REALLY MOVE (docs/TOUCH.md): the test shelf, street.html?touch=1. How it works: reach.js, hand.js, data.js.
import { shelf } from './shelf.js';
import { flask } from '../garage/fit.js';
import { lit } from '../weapons/lit.js';
import { items as corner, sounds as cs } from '../workshop/hands/index.js';
export const sounds = { loop: cs.loop, one: { ...cs.one, th_glass: ['ms_clink_1', 'ms_clink_2'], th_glass_down: ['ms_clink_1'], th_tin: ['st_tin_1'], th_tin_down: ['st_tin_2'], th_paper: ['ms_rustle_1'], th_box: ['ms_rustle_1'], th_box_down: ['st_bag_1', 'st_bag_2'], th_cookie: ['st_paper'], th_cloth: ['fi_cloth_1', 'fi_cloth_2'], th_creak: ['hm_creak_1', 'hm_creak_2'], th_grunt: ['tw_mumble_1', 'tw_mumble_2'] } };
export default { title: 'Things his hands move', plates: '../home/plates.webp', sounds, items: [{ id: 'shelf', name: 'The shelf he takes things out of', tags: ['furniture'], size: [2.5, 2.4, .6], start: { at: [0, -14, 0], stand: [0, 1.9], see: [0, 0] }, build: lit(shelf) },
  // one milk out of a refrigerator: full, and drunk (fridge.js shows one of the two)
  { id: 'milk', name: 'One milk', tags: ['small'], size: [.13, .32, .13], build: lit(P => { P.part('bottle', { mat: 'glass' }); flask(P.part('full', { parent: 'bottle', mat: 'glass' }), 0, 0, 0, 1.25, { full: 1, cap: 1 }); flask(P.part('empty', { parent: 'bottle', mat: 'glass' }), 0, 0, 0, 1.25, {}); return {}; }) },
  // his corner in the workshop, one thing at a time: ?touch=1&thing=tube
  ...corner] };
