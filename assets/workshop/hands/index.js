// HIS CORNER IN THE WORKSHOP (docs/WORKSHOP.md): what his hands do there. One file per thing. Every one works wherever it is stood: make(await loadSet('workshop/hands'), 'tube'), then A.step(dt, t) every frame.
// To try one by itself: street.html?touch=1&thing=tube
import { tube } from './tube.js';
import { still } from './still.js';
import { lit } from '../../weapons/lit.js';
export const sounds = { one: { wh_nag1: ['wh_nag_1'], wh_nag2: ['wh_nag_2'], wh_nag3: ['wh_nag_3'], wh_nag4: ['wh_nag_4'], wh_mum1: ['wh_mum_1'], wh_mum2: ['wh_mum_2'], wh_mum3: ['wh_mum_3'], wh_mum4: ['wh_mum_4'], wh_peg: ['ms_clack_1', 'ms_clack_2'], wh_cloth: ['fi_cloth_1', 'fi_cloth_2'], wh_stuff: ['ms_sock_1', 'ms_sock_2'], wh_horn: ['st_tin_1', 'st_tin_2'], wh_pop: ['st_cork'], wh_slap: ['ms_sock_1'], wh_flop: ['st_bag_1'], wh_strain: ['ms_stretch'], wh_squeal: ['dn_squeak'], wh_tap: ['mk_metal_1.jxa', 'mk_metal_2.jxa'], wh_clink: ['ms_clink_1', 'ms_clink_2'], wh_gulp: ['hm_gulp_1', 'hm_gulp_2'], wh_burp: ['sk_burp_1', 'sk_burp_2'], wh_gurgle: ['wh_gurgle_1', 'wh_gurgle_2'], wh_smash: ['ms_glassfall'], wh_grunt: ['tw_mumble_1'], wh_grunt2: ['tw_mumble_2'] }, loop: { wh_wash: ['wh_wash_loop', 5], wh_boil: ['wh_boil_loop', 7], wh_pour: ['st_water_loop', 2] } };
const wall = (at, stand) => ({ at: [0, -14, 0], stand, see: at });
export const items = [{ id: 'tube', name: 'The speaking tube that nags', tags: ['furniture'], size: [.9, 3.4, .4], start: wall([0, 0], [-.5, 2.2]), build: lit(tube) },
  { id: 'still', name: 'The milk still', tags: ['furniture'], size: [2, 1.9, .8], start: wall([.4, 0], [.3, 2.2]), build: lit(still) }];
export default { title: 'His corner in the workshop', plates: '../../home/plates.webp', sounds, items };
