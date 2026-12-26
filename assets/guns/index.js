// SILENT NIGHT GUNS & TACKLE. docs/areas/guns.md. Surfaces: plates_ask.py, plates.py -> plates.webp
import { room } from './room.js';
import { front } from './front.js';
import { yard } from './yard.js';
export default {
  title: 'Gun shop', plates: 'plates.webp', // recorded, all of them: audio/CREDITS.txt
  sounds: { one: { di_doorbell: ['di_doorbell'], st_creak: ['st_creak'], st_wood: ['st_wood_1', 'st_wood_2'],
    gu_bell: ['pu_bell_2.jxa'], gu_click: ['ms_clack_1'], gu_trout: ['gu_trout'], gu_flap: ['ms_sock_1', 'ms_sock_2'], gu_scrape: ['di_slide'], gu_float: ['ms_nuts_1', 'ms_nuts_2', 'ms_clack_2'], gu_wood: ['ms_woodstep_1', 'ms_woodstep_2'], gu_hinge: ['st_creak'], gu_lid: ['st_lid_1', 'st_lid_2'], gu_stone: ['ms_pot_1', 'ms_pot_2'],
    gu_gnome: ['ms_potcrack_1', 'ms_potcrack_2'], gu_can: ['st_tin_1', 'st_tin_2', 'st_tin_3'], gu_ball: ['ms_bauble_1', 'ms_bauble_2'], gu_deer: ['st_sheet_1', 'st_sheet_2', 'st_sheet_3'], gu_squeak: ['dn_squeak'], gu_ratchet: ['st_ratchet'], gu_chalk: ['hm_tick_1.jxa', 'hm_tick_3.jxa'], gu_rail: ['di_bearing'], gu_snow: ['br_snow_1', 'br_snow_2'] }, loop: { bd_hum: ['bd_hum_loop', 8] } },
  items: [
    { id: 'shop', name: 'Silent Night Guns & Tackle', tags: ['building', 'room', 'opens', 'light'], size: [7.6, 6.4, 7.6], build: (P, o) => room(P, o) },
    { id: 'shop_far', name: 'Silent Night Guns & Tackle, from the street', tags: ['building', 'light', 'sign'], size: [7.6, 6.4, 7.6], build: (P, o) => front(P, o) },
    { id: 'yard', name: 'The Nugget, a shooting range', tags: ['yard', 'range', 'moves'], size: [10, 3.7, 11.4], build: (P, o) => yard(P, o) },
  ],
};
