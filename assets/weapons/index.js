// Santa's weapons: home-made from Christmas and household things. How to write one: docs/areas/assets.md. Shared bits: bits.js, painted surfaces: plates.py
// Every weapon has `stow` (1 = small and folded, run it backwards to take it out), `fire`, `reload`, and the spots grip (right hand), second (left hand), muzzle, strapA, strapB. It looks to +z.
import { gatling } from './gatling.js';
export default {
  title: 'Weapons', plates: 'plates.webp',
  items: [
    { id: 'gatling', name: 'Candy cane gatling', tags: ['weapon', 'gun', 'two hands'], size: [.65, .95, 1.55], build: gatling },
  ],
};
