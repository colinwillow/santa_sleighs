// SILENT NIGHT GUNS & TACKLE. docs/areas/guns.md. Surfaces: plates_ask.py, plates.py -> plates.webp
import { room } from './room.js';
import { front } from './front.js';
export default {
  title: 'Gun shop', plates: 'plates.webp', // recorded, all of them: audio/CREDITS.txt
  sounds: { one: { di_doorbell: ['di_doorbell'], st_creak: ['st_creak'], st_wood: ['st_wood_1', 'st_wood_2'] }, loop: { bd_hum: ['bd_hum_loop', 8] } },
  items: [
    { id: 'shop', name: 'Silent Night Guns & Tackle', tags: ['building', 'room', 'opens', 'light'], size: [7.6, 6.4, 7.6], build: (P, o) => room(P, o) },
    { id: 'shop_far', name: 'Silent Night Guns & Tackle, from the street', tags: ['building', 'light', 'sign'], size: [7.6, 6.4, 7.6], build: (P, o) => front(P, o) },
  ],
};
