// Santa's weapons: home-made from Christmas and household things. How to write one: docs/areas/assets.md. Shared bits: bits.js, painted surfaces: plates.py
// Every weapon has `stow` (1 = small and folded, run it backwards to take it out), `fire`, `reload`, and the spots grip (right hand), second (left hand), muzzle, strapA, strapB. It looks to +z.
import { gatling } from './gatling.js'; import { milk } from './throwables.js'; import { launcher } from './bauble.js';
export default {
  title: 'Weapons', plates: 'plates.webp',
  items: [
    { id: 'gatling', name: 'Candy cane gatling', tags: ['weapon', 'gun', 'two hands'], size: [.65, .95, 1.55], build: gatling },
    { id: 'milk', name: 'Milk bottle grenade', tags: ['weapon', 'thrown'], size: [.25, .47, .2], build: P => milk(P) },
    { id: 'milk_sour', name: 'Milk bottle, gone off', tags: ['weapon', 'thrown'], size: [.25, .47, .2], build: P => milk(P, { sour: 1 }) },
    { id: 'bauble', name: 'Bauble launcher', tags: ['weapon', 'gun', 'two hands'], size: [.6, 1.06, 1.25], build: P => launcher(P) },
  ],
};
