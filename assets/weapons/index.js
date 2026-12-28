// Santa's weapons: home-made from Christmas and household things. How to write one: docs/areas/assets.md. Shared bits: bits.js, painted surfaces: plates.py
// Every weapon has `stow` (1 = small and folded, run it backwards to take it out), `fire`, `reload`, and the spots grip (right hand), second (left hand), muzzle, strapA, strapB. It looks to +z.
import { gatling } from './gatling.js'; import { sack } from './sack.js'; import { milk } from './throwables.js'; import { launcher } from './bauble.js'; import { bomb } from './bomb.js'; import { snowblower } from './snowblower.js'; import { grapple } from './grapple.js'; import { wreathLauncher } from './wreath.js'; import { hook, star } from './blades.js'; import { jack } from './jack.js'; import { bellHammer } from './bell.js'; import { shield } from './shield.js';
import { spear } from './icicle.js';
import { bat, lumber } from './timber.js';
import { tapeGun } from './tape.js'; import { crossbow } from './crossbow.js';
import { cannon } from './cannon.js'; import { stitch } from './stitch.js'; import { gloves } from './gloves.js'; import { snowball } from './snowball.js';
import { shotgun } from './shotgun.js';
import { rifle } from './rifle.js'; import { pistol } from './pistol.js'; import { belt } from './belt.js'; import { holster } from './holster.js';
import { toaster, slice } from './toaster.js';
import { worn } from './worn.js';
import { lit } from './lit.js';
import { ornament } from './ornament.js'; import { body as nogBody } from './nog.js';
export default {
  title: 'Weapons', plates: 'plates.webp',
  items: [
    { id: 'gatling', name: 'Candy cane gatling', tags: ['weapon', 'gun', 'two hands'], size: [.65, .95, 1.55], build: worn(gatling, { chips: 8, top: .6 }) },
    { id: 'ornament', name: 'Christmas ball with a pin', tags: ['weapon', 'thrown'], size: [.33, .36, .27], build: worn(ornament, { soot: 0, chips: 0, dirt: .05 }) },
    { id: 'milk', name: 'Milk bottle grenade', tags: ['weapon', 'thrown'], size: [.25, .47, .2], build: worn(P => milk(P)) },
    { id: 'nog', name: 'Burning eggnog, the rag not lit yet', tags: ['weapon', 'thrown'], size: [.25, .47, .2], build: worn(P => nogBody(P.part('bottle', { mat: 'glass' })), { soot: 0, chips: 0, dirt: 0 }) },
    { id: 'milk_sour', name: 'Milk bottle, gone off', tags: ['weapon', 'thrown'], size: [.25, .47, .2], build: worn(P => milk(P, { sour: 1 })) },
    { id: 'shotgun', name: 'Shotgun, two barrels', tags: ['weapon', 'gun', 'two hands'], size: [.2, .5, 1.15], build: worn(shotgun, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'rifle', name: 'Automatic rifle, a tin of rounds', tags: ['weapon', 'gun', 'two hands'], size: [.36, .62, 1.44], build: worn(rifle, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'rifle_far', name: 'Automatic rifle, from far away', tags: ['weapon', 'gun', 'far'], size: [.36, .62, 1.44], opt: { far: 1 }, build: worn(rifle, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'pistol', name: 'Fat pistol, a bell for a hammer', tags: ['weapon', 'gun', 'hand gun'], size: [.15, .5, .6], build: worn(pistol, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'pistol_left', name: 'Fat pistol, its twin', tags: ['weapon', 'gun', 'hand gun'], size: [.15, .5, .6], opt: { left: 1 }, build: worn(pistol, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'pistol_far', name: 'Fat pistol, from far away', tags: ['weapon', 'gun', 'far'], size: [.15, .5, .6], opt: { far: 1 }, build: worn(pistol, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'holster', name: 'Holster for the fat pistol, right hip', tags: ['weapon', 'worn'], size: [.22, .52, .47], build: worn(holster, { soot: 0, chips: 0 }) },
    { id: 'holster_left', name: 'Holster for its twin, left hip', tags: ['weapon', 'worn'], size: [.22, .52, .47], opt: { left: 1 }, build: worn(holster, { soot: 0, chips: 0 }) },
    { id: 'belt', name: 'Belt gun, fed from a lunch box', tags: ['weapon', 'gun', 'two hands'], size: [.6, .74, 1.64], build: worn(belt, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'belt_far', name: 'Belt gun, from far away', tags: ['weapon', 'gun', 'far'], size: [.6, .74, 1.64], opt: { far: 1 }, build: worn(belt, { chips: 0, soot: .4, reach: .16, top: .5 }) },
    { id: 'bauble', name: 'Bauble launcher', tags: ['weapon', 'gun', 'two hands'], size: [.6, 1.06, 1.25], build: worn(P => launcher(P), { top: .5 }) },
    { id: 'toaster', name: 'The toaster', tags: ['weapon', 'gun', 'two hands'], size: [.86, .7, .9], build: worn(toaster, { soot: 0, top: .4 }) },
    { id: 'slice', name: 'Gingerbread slice', tags: ['weapon', 'shot'], size: [.62, .58, .12], build: P => slice(P) },
    { id: 'slice_burnt', name: 'Gingerbread slice, burnt', tags: ['weapon', 'shot'], size: [.62, .58, .12], build: P => slice(P, { burnt: 1 }) },
    { id: 'bomb', name: 'Present bomb', tags: ['weapon', 'put down'], size: [.6, .55, .42], build: worn(P => bomb(P)) },
    { id: 'bomb_green', name: 'Present bomb, the other paper', tags: ['weapon', 'put down'], size: [.6, .55, .42], build: worn(P => bomb(P, { plain: 1 })) },
    { id: 'snowblower', name: 'Snow blower cannon', tags: ['weapon', 'gun', 'two hands'], size: [.62, .9, 1.28], build: worn(snowblower, { top: .5 }) },
    { id: 'grapple', name: 'Light string grapple', tags: ['weapon', 'tool'], size: [.4, .45, .65], build: worn(grapple, { top: .5 }) },
    { id: 'sack', name: "Santa's sack", tags: ['weapon', 'tool', 'two hands'], size: [.6, .9, .6], build: worn(sack, { soot: 0, chips: 0 }) },
    { id: 'wreath', name: 'Wreath launcher', tags: ['weapon', 'gun', 'two hands'], size: [.85, .74, 1.14], build: worn(wreathLauncher, { top: .5 }) },
    { id: 'hook', name: 'Candy cane hook', tags: ['weapon', 'melee', 'two hands'], size: [.45, 1.23, .12], build: worn(P => hook(P)) },
    { id: 'hook_green', name: 'Candy cane hook, mint', tags: ['weapon', 'melee', 'two hands'], size: [.45, 1.23, .12], build: worn(P => hook(P, { green: 1 })) },
    { id: 'icicle', name: 'Icicle spear', tags: ['weapon', 'melee', 'thrown', 'two hands'], size: [.2, 1.6, .2], build: worn(spear, { soot: 0 }) },
    { id: 'bat', name: 'Baseball bat', tags: ['weapon', 'melee', 'two hands'], size: [.2, 1.14, .2], build: worn(bat, { soot: 0, chips: 0, top: .3 }) },
    { id: 'lumber', name: 'Four-by-four', tags: ['weapon', 'melee', 'two hands'], size: [.26, 1.3, .2], build: worn(lumber, { soot: 0, chips: 0, top: .3 }) },
    { id: 'star', name: 'Star blade', tags: ['weapon', 'thrown', 'melee'], size: [.55, .56, .05], build: worn(star) },
    { id: 'jack', name: 'Jack-in-the-box mine', tags: ['weapon', 'put down'], size: [.8, 1.2, .8], build: worn(jack, { chips: 0 }) },
    { id: 'bell', name: 'Bell hammer', tags: ['weapon', 'melee', 'two hands'], size: [.55, 1.35, .7], build: worn(bellHammer) },
    { id: 'shield', name: 'Cookie tin shield', tags: ['weapon', 'shield'], size: [.84, .86, .35], build: worn(shield) },
    { id: 'tape', name: 'Tape gun', tags: ['weapon', 'gun', 'tool'], size: [.34, .74, .9], build: worn(tapeGun, { chips: 14, top: .4 }) },
    { id: 'cannon', name: 'Alarm clock cannon', tags: ['weapon', 'gun', 'hand gun'], size: [.3, .53, .53], build: worn(cannon, { chips: 8, top: .4 }) },
    { id: 'stitch', name: 'Sewing machine', tags: ['weapon', 'gun', 'hand gun'], size: [.2, .54, .62], build: worn(stitch, { chips: 0, top: .7, dark: 1 }) },
    { id: 'snowball', name: 'Snowball', tags: ['weapon', 'thrown', 'pair'], size: [.2, .2, .2], build: P => snowball(P) },
    { id: 'gloves', name: 'Boxing gloves', tags: ['weapon', 'melee', 'pair'], size: [1.2, .54, .92], build: worn(gloves, { chips: 0, top: .7, dark: 1 }) },
    { id: 'crossbow', name: 'Icicle crossbow', tags: ['weapon', 'gun', 'two hands'], size: [1.26, .65, 1.3], build: worn(crossbow, { soot: 0, chips: 8, top: .6 }) },
  ].map(o => ({ ...o, build: lit(o.build) })),
};
