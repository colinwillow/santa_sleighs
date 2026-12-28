// THE NORTH POLE: a tired little club with a milk bar round its stage. docs/CLUB.md. Surfaces: plates.py -> plates.webp
import { room } from './room.js';
import { stoolAlone } from './bar.js';
import { front } from './front.js';
export default {
  title: 'Club', plates: 'plates.webp', // recorded, all of them: audio/CREDITS.txt. st_*, ms_*, di_*, dn_*, hm_* are cut for other places
  sounds: { one: { st_tin: ['st_tin_1', 'st_tin_2', 'st_tin_3'], st_coin: ['st_coin_1', 'st_coin_2'], st_wood: ['st_wood_1', 'st_wood_2'], dn_flop: ['ms_sock_1', 'ms_sock_2'], ms_coat: ['ms_sock_1', 'ms_sock_2'], cl_pin: ['cl_pin_1', 'cl_pin_2', 'cl_pin_3'], cl_scratch: ['cl_scratch'], hm_needle: ['hm_needle'], br_woodfall: ['br_woodfall_1', 'br_woodfall_2'], st_spring: ['st_spring_1', 'st_spring_2'], cl_smack: ['cl_smack_1', 'cl_smack_2', 'cl_smack_3'], cl_hic: ['cl_hic_1', 'cl_hic_2', 'cl_hic_3'], hm_gulp: ['hm_gulp_1', 'hm_gulp_2'], hm_creak: ['hm_creak_1', 'hm_creak_2'], ms_cough: ['ms_cough_1', 'ms_cough_2'], ms_clink: ['ms_clink_1', 'ms_clink_2', 'ms_clink_3'], ms_rustle: ['ms_rustle_1', 'ms_rustle_2', 'ms_rustle_3'], imp_metal: ['ms_boot_1', 'ms_boot_2'], ...Object.fromEntries(['ms_clack_1', 'ms_block', 'ms_gasp', 'ms_rope', 'ms_glassfall', 'di_slide', 'di_bearing', 'dn_squeak', 'dn_sofa', 'fi_slosh', 'pl_relay', 'st_creak', 'st_china', 'dn_zap', 'ms_woodbreak', 'ms_collapse', 'st_paper'].map(n => [n, [n]])) }, loop: { mu_club: ['mu_club', 119.001, true], mu_gloria: ['mu_gloria', 98.7, true], mu_gloria_2: ['mu_gloria_2', 127.7, true], mu_lounge: ['mu_lounge', 109.7, true], cl_roll_loop: ['cl_roll_loop', 54.2], ms_fan_loop: ['ms_fan_loop', 3.7], bd_hum: ['bd_hum_loop', 8], cl_murmur_loop: ['cl_murmur_loop', 10.3], cl_crackle: ['ci_crackle_loop', 4] } },
  items: [
    { id: 'club', name: 'The North Pole, the room', tags: ['building', 'room', 'opens', 'light'], size: [11.5, 6, 11.5], build: (P, o) => room(P, o) },
    { id: 'club_far', name: 'The North Pole, from the street', tags: ['building', 'light', 'sign'], size: [11.5, 6, 11.5], build: (P, o) => front(P, o) },
    ...[['back', 'yellow, with a back'], ['red', 'red, taped'], ['tin', 'tin'], ['wood', 'kitchen chair, sawn up'], ['yellow', 'yellow'], ['tractor', 'tractor seat']].map(([k, n]) => ({ id: 'stool_' + k, name: 'Bar stool, ' + n, tags: ['seat', 'spins'], size: [.5, 1.15, .5], build: stoolAlone(k) })),
  ],
};
