// Street things. Surfaces: draw.py makes plates.webp, places in it are in bits.js.
import { dumpster, bin } from './trash.js';
import { booth } from './phone.js';
import { hydrant, mailbox, newsbox, meter } from './post.js';
const like = (a, id, name, opt) => ({ ...a, id, name, opt });
export default {
  title: 'Street', plates: 'plates.webp',
  items: [
    dumpster, like(dumpster, 'dumpster_shut', 'Dumpster, shut', { shut: 1, tidy: 1 }), like(dumpster, 'dumpster_green', 'Dumpster, green', { c: 0x6f9a86 }),
    bin, like(bin, 'bin_open', 'Bin without belt', { chain: false, bent: 2 }), like(bin, 'bin_tipped', 'Bin, tipped over', { tipped: 1 }), like(bin, 'bin_far', 'Bin, for far away', { far: 1 }),
    booth, like(booth, 'booth_dead', 'Phone booth, dark', { dead: 1, open: 1 }),
    hydrant, like(hydrant, 'hydrant_bare', 'Hydrant, bare', { hat: false }),
    mailbox, newsbox, meter, like(meter, 'meter_two', 'Parking meter, double', { two: 1, lean: -.09 }),
  ],
};
