// Santa's garage: the machine that clocks him in. street.html?clockin=1 plays it (run.js)
import { room } from './room.js';
import { grey } from './grey.js';
import { lit } from '../weapons/lit.js';
import { pose } from './move.js';
export const sounds = { one: { ci_ding: ['di_doorbell'], ci_bell: ['st_bell'], ci_ring: ['st_alarm'], ci_tick: ['deb_tok_1', 'deb_tok_2'], ci_click: ['hm_switch'], ci_lever: ['st_ratchet'], ci_needle: ['hm_needle'], ci_snap: ['ms_snap'], ci_stretch: ['ms_stretch'], ci_spring: ['st_spring_1', 'st_spring_2'], ci_slap: ['st_sheet_1', 'st_sheet_2'], ci_slosh: ['fi_slosh'], ci_clink: ['ms_clink_1', 'ms_clink_2'], ci_rattle: ['ca_rail'], ci_gate: ['ms_gate'], ci_thud: ['st_bag_1', 'st_bag_2'], ci_creak: ['hm_creak_1', 'hm_creak_2'], ci_yawn: ['ms_breathin'], ci_cough: ['ms_cough_1', 'ms_cough_2'], ci_paper: ['ms_rustle_1'], ci_pop: ['ms_pop_1', 'ms_pop_2'], ci_hat: ['fi_cloth_1', 'fi_cloth_2'], ci_grunt: ['tw_mumble_1', 'tw_mumble_2', 'tw_mumble_3', 'tw_mumble_4'], ci_tin: ['st_tin_1', 'st_tin_2'], ci_hiss: ['ca_hiss'] }, loop: { ci_roll: ['di_bearing', 1.7], ci_music: ['dn_juke_loop', 29], ci_fan: ['ms_fan_loop', 3.7], ci_pump: ['di_pump_loop', 2], ci_static: ['hm_static_loop', 3] } };
export default { title: 'The clocking-in machine', sounds, items: [{ id: 'room', name: 'Garage', tags: ['room'], build: lit(P => { room(P); }) }, { id: 'machine', name: 'The machine', tags: ['machine'], build: lit(P => { grey(P); return {}; }) }] };
export { pose };
