// Street things. Surfaces: draw.py makes plates.webp, places in it are in bits.js.
import { dumpster, bin } from './trash.js';
import { booth } from './phone.js';
import { bench, shelter, drum, manhole } from './seats.js';
import { busstop } from './busstop.js';
import { lamp, pole, sign } from './poles.js';
import { hydrant, mailbox, newsbox, meter } from './post.js';
import { pump, horse, bike, trees, ticket } from './more.js';
import { headlines, suitcase, stop, organ, kettle, light } from './five.js';
import { eave, cart, donate, grate, scope, stack, winder, flap } from './play.js';
import { listener } from './listen.js';
import { shoveler } from './shoveler.js';
import { crossing } from './crossing.js';
import { letterbox } from './letterbox.js';
import { sounds, voiced } from './sound.js';
const like = (a, id, name, opt) => ({ ...a, id, name, opt });
export default {
  title: 'Street', plates: 'plates.webp', sounds,
  items: [
    dumpster, like(dumpster, 'dumpster_shut', 'Dumpster, shut', { shut: 1, tidy: 1 }), like(dumpster, 'dumpster_green', 'Dumpster, green', { c: 0x6f9a86 }), like(dumpster, 'dumpster_far', 'Dumpster, for far away', { far: 1 }),
    bin, like(bin, 'bin_open', 'Bin without belt', { chain: false, bent: 2 }), like(bin, 'bin_tipped', 'Bin, tipped over', { tipped: 1 }), like(bin, 'bin_far', 'Bin, for far away', { far: 1 }), like(bin, 'bin_light', 'Bin, light, still rocks', { lite: 1 }),
    booth, like(booth, 'booth_dead', 'Phone booth, dark', { dead: 1, open: 1 }), like(booth, 'booth_far', 'Phone booth, for far away', { far: 1 }),
    hydrant, like(hydrant, 'hydrant_bare', 'Hydrant, bare', { hat: false }), like(hydrant, 'hydrant_far', 'Hydrant, for far away', { far: 1 }),
    mailbox, like(mailbox, 'mailbox_far', 'Mailbox, for far away', { far: 1 }), newsbox, like(newsbox, 'newsbox_far', 'Newspaper box, for far away', { far: 1 }), meter, like(meter, 'meter_far', 'Parking meter, for far away', { far: 1 }), like(meter, 'meter_two', 'Parking meter, double', { two: 1, lean: -.09, bend: .05 }),
    listener, shoveler, crossing, letterbox, lamp, like(lamp, 'lamp_two', 'Street lamp, two arms', { two: 1, lean: -.05, h: 4.3 }), like(lamp, 'lamp_ill', 'Street lamp, on its last leg', { ill: 1, lean: .24, h: 3.5 }), like(lamp, 'lamp_far', 'Street lamp, for far away', { far: 1 }),
    pole, like(pole, 'pole_lamp', 'Telephone pole with lamp', { lamp: 1, cans: 2, arms: 3, lean: -.07, h: 6.6 }), like(pole, 'pole_plain', 'Telephone pole, plain', { cans: 0, box: false, arms: 1, lean: .1, h: 5.2, seed: 9 }), like(pole, 'pole_town', 'Telephone pole with lamp, the town\'s own', { lamp: 1 }), like(pole, 'pole_far', 'Telephone pole, for far away', { far: 1, lamp: 1 }),
    sign, like(sign, 'sign_chance', 'Street sign, Last Chance', { plates: ['s2', 's3'], lean: -.08 }), like(sign, 'sign_sleigh', 'No sleighs', { plates: ['nosleigh'], lean: -.05 }), like(sign, 'sign_slow', 'Slow: slippery old man', { plates: ['slow'], lean: .09 }), like(sign, 'sign_tow', 'No parking', { plates: ['tow'], h: 2.2, lean: .04 }), like(sign, 'sign_bus', 'Bus stop sign', { plates: ['bus'], lean: -.03 }),
    bench, like(bench, 'bench_broken', 'Bench, broken', { broken: 1 }), like(bench, 'bench_red', 'Bench, short and red', { w: 1.3, c: 0x9a4a38 }), like(bench, 'bench_far', 'Bench, for far away', { far: 1 }),
    shelter, like(shelter, 'shelter_broken', 'Bus shelter, dark and broken', { dead: 1, broken: 1 }), like(shelter, 'shelter_far', 'Bus shelter, for far away', { far: 1 }),
    busstop, like(busstop, 'bus_stop_dark', 'Bus stop, dark', { dead: 1 }), like(busstop, 'bus_stop_far', 'Bus stop, for far away', { far: 1 }),
    drum, like(drum, 'drum_table', 'Cable drum as a table', { lying: 1, empty: 1 }), manhole, like(manhole, 'manhole_calm', 'Manhole, frozen', { calm: 1, frozen: 1 }), like(manhole, 'manhole_far', 'Manhole, for far away', { far: 1 }), like(drum, 'drum_far', 'Cable drum, for far away', { far: 1 }),
    pump, like(pump, 'pump_dead', 'Gas pump, dry', { dead: 1, c: 0x7fa392 }), like(pump, 'pump_far', 'Gas pump, for far away', { far: 1 }),
    horse, like(horse, 'horse_brown', 'Coin horse, brown', { c: 0xa87850 }), like(horse, 'horse_far', 'Coin horse, for far away', { far: 1 }),
    bike, like(bike, 'bike_red', 'Bicycle, red', { c: 0x9a4030 }), like(bike, 'bike_wheel', 'What is left of a bicycle', { wheel: 1 }), like(bike, 'bike_far', 'Bicycle, for far away', { far: 1 }),
    trees, like(trees, 'trees_sold', 'Tree stand, sold out', { sold: 1, dead: 1 }), like(trees, 'trees_far', 'Tree stand, for far away', { far: 1 }),
    ticket, like(ticket, 'ticket_far', 'Ticket machine, for far away', { far: 1 }),
    headlines, suitcase, like(suitcase, 'suitcase_far', 'Suitcase, for far away', { far: 1 }), stop,
    organ, like(organ, 'organ_red', 'Street organ, brown', { c: 0x8a5a34 }), like(organ, 'organ_far', 'Street organ, for far away', { far: 1 }),
    kettle, like(kettle, 'kettle_far', 'Donation kettle, for far away', { far: 1 }),
    light, like(light, 'yellow_light_hanging', 'Traffic light for a wire', { post: false }), like(light, 'yellow_light_far', 'Traffic light, for far away', { far: 1 }),
    eave, like(eave, 'snow_roof_far', 'Roof with snow, for far away', { far: 1 }),
    cart, like(cart, 'cart_tipped', 'Shopping cart, tipped over', { tipped: 1, c: 0x3f7a70 }), like(cart, 'cart_far', 'Shopping cart, for far away', { far: 1 }),
    donate, like(donate, 'clothes_box_far', 'Clothing box, for far away', { far: 1 }), grate, like(grate, 'grate_far', 'Sewer grate, for far away', { far: 1 }),
    scope, like(scope, 'telescope_far', 'Telescope, for far away', { far: 1 }), stack, like(stack, 'tree_stack_far', 'Stack of trees, for far away', { far: 1 }),
    winder, like(winder, 'meter_windup_far', 'Wind-up meter, for far away', { far: 1 }), flap, like(flap, 'cat_flap_far', 'Fence with a small door, for far away', { far: 1 }),
  ].map(voiced),
};
