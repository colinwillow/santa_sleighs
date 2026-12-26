// SILENT NIGHT GUNS & TACKLE. docs/areas/guns.md. Surfaces: plates_ask.py, plates.py -> plates.webp
import { room } from './room.js';
import { front } from './front.js';
export default {
  title: 'Gun shop', plates: 'plates.webp', // recorded, all of them: audio/CREDITS.txt
  sounds: { one: { di_doorbell: ['di_doorbell'], st_creak: ['st_creak'], st_wood: ['st_wood_1', 'st_wood_2'],
    gu_bell: ['pu_bell_2'], gu_click: ['ms_clack_1'], gu_trout: ['gu_trout'], gu_flap: ['ms_sock_1', 'ms_sock_2'], gu_scrape: ['di_slide'], gu_float: ['ms_nuts_1', 'ms_nuts_2', 'ms_clack_2'], gu_wood: ['ms_woodstep_1', 'ms_woodstep_2'], gu_hinge: ['st_creak'], gu_lid: ['st_lid_1', 'st_lid_2'], gu_stone: ['ms_pot_1', 'ms_pot_2'] }, loop: { bd_hum: ['bd_hum_loop', 8] } },
  items: [
    { id: 'shop', name: 'Silent Night Guns & Tackle', tags: ['building', 'room', 'opens', 'light'], size: [7.6, 6.4, 7.6], build: (P, o) => room(P, o) },
    { id: 'shop_far', name: 'Silent Night Guns & Tackle, from the street', tags: ['building', 'light', 'sign'], size: [7.6, 6.4, 7.6], build: (P, o) => front(P, o) },
  ],
};
