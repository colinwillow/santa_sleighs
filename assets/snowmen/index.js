// The bored snowmen of the front yards (bored.js). A set of its own, so that the street does not have to fetch all the monsters for him.
import { bored } from './bored.js';
const n = (k, c) => Array.from({ length: c }, (_, i) => `ms_${k}_${i + 1}`), tags = ['yard', 'person', 'reacts'], size = [3.4, 4.2, 2.6];
export default {
  name: 'Bored snowmen',
  // all from recordings that are already in the game (audio/CREDITS.txt)
  sounds: { one: { sn_sigh: 'ci_yawn', sn_breathin: 'ms_breathin', sn_slush: ['br_snowwet_1', 'br_snowwet_2', 'br_snowwet_3', 'br_snowwet_4'], sn_plop: 'st_snow_plop', sn_tin: ['st_tin_1', 'st_tin_2', 'st_tin_3'], sn_squeak: 'rs_squeak', sn_tear: 'ms_tear', sn_unstick: 'ms_tear', sn_ice: n('ice', 2), sn_rustle: n('rustle', 3), sn_sock: n('sock', 2), sn_snap: 'ms_snap', sn_clack: n('clack', 2), sn_woodbreak: 'ms_woodbreak', sn_woodstep: n('woodstep', 2) } },
  items: [
    { id: 'neighbor', name: 'The neighbour in his bathrobe', tags, size, build: bored('neighbor') },
    { id: 'neighbor_far', name: 'The neighbour, from far away', tags: ['yard', 'far'], size, build: bored('neighbor', { far: 1 }) },
    { id: 'bare', name: 'The neighbour without his clothes', tags, size, build: bored('bare') },
    { id: 'bare_far', name: 'The neighbour without his clothes, from far away', tags: ['yard', 'far'], size, build: bored('bare', { far: 1 }) },
    { id: 'slippers', name: 'The neighbour in slippers', tags, size, build: bored('slippers') },
    { id: 'slippers_far', name: 'The neighbour in slippers, from far away', tags: ['yard', 'far'], size, build: bored('slippers', { far: 1 }) },
    { id: 'patched', name: 'Patched for forty years', tags, size: [3.2, 4.7, 2.2], build: bored('patched') },
    { id: 'patched_far', name: 'Patched for forty years, from far away', tags: ['yard', 'far'], size: [3.2, 4.7, 2.2], build: bored('patched', { far: 1 }) },
  ],
};
