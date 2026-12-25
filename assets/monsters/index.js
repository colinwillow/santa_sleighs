// The monsters: harmless things that are not. One file each; what they share is in rig.js (movement), skin.js (few draws), shapes.js.
import { present } from './present.js';
import { toy } from './toy.js';
import { snowman } from './snowman.js';
import { hollow } from './hollow.js';
import { caroler } from './carolers.js';
import { door } from './caroldoor.js';
import { tree } from './tree.js';
import { snake } from './snake.js';
import { nutcracker } from './nutcracker.js';
import { puffer } from './puffer.js';
import { gnome } from './gnome.js';
import { stocking } from './stocking.js';
import { wreath } from './wreath.js';
import { stand, trail, bauble } from './treelot.js';
import { shop } from './shop.js';
import { windbox } from './windbox.js';
import { sounds, voiced } from './sound.js';
const tags = ['monster'];
export default {
  title: 'Monsters',
  sounds,
  items: [
    { id: 'shop', name: 'Behind the bolted door of the toy repair shop', tags: ['room', 'toyshop', 'light'], size: [10.4, 4.1, 8.2], build: shop, start: { at: [-.5, -9, 0], stand: [-3.9, 2.4], see: [-1.2, -2] } },
    { id: 'windbox', name: 'Music box with a bolted door', tags: ['toyshop', 'counter'], size: [.55, .6, .3], build: windbox },
    { id: 'present', name: 'Present spider', tags, size: [2.6, 1.2, 2.6], build: toy({ seed: 1 }) },
    { id: 'present_cream', name: 'Present spider, ribbon legs', tags, size: [1.6, 1.1, 1.6], build: present({ paper: 'cream', seed: 1 }) },
    { id: 'present_flat', name: 'Present spider, three eyes', tags, size: [1.8, 1, 1.7], build: present({ paper: 'mustard', seed: 5, w: .86, d: .66, h: .15, eyes: 3, span: .78, bow: 1.12, snow: 0 }) },
    { id: 'present_tall', name: 'Present spider, tall', tags, size: [1.4, 1.3, 1.4], build: present({ paper: 'green', seed: 9, w: .5, d: .5, h: .3, legs: 6, span: .64, bow: .85 }) },
    { id: 'present_small', name: 'Present spider, small', tags, size: [.8, .55, .8], build: present({ paper: 'red', seed: 4, w: .62, d: .62, size: .5, legs: 6, bow: 1.25, snow: 0 }) },
    { id: 'present_far', name: 'Present spider for crowds', tags: [...tags, 'far'], size: [2.6, 1.2, 2.6], build: toy({ seed: 1, far: 1 }) },
    { id: 'snowman', name: 'Snowman', tags, size: [4, 6.2, 3], build: snowman({ seed: 1 }) },
    { id: 'hollow', name: 'The snowman that isn\'t one', tags, size: [4, 5.1, 3.4], build: hollow({ seed: 1 }) },
    { id: 'hollow_far', name: 'The snowman that isn\'t one, from far away', tags: [...tags, 'far'], size: [4, 5.1, 3.4], build: hollow({ seed: 1, far: 1 }) },
    { id: 'caroltall', name: 'Caroler, tall: coat stand and record player', tags, size: [2.4, 4.7, 1.6], build: caroler({ who: 'tall', seed: 1 }) },
    { id: 'carolwireless', name: 'Caroler, wireless on a camera stand', tags, size: [2.2, 3.1, 1.4], build: caroler({ who: 'wireless', seed: 2 }) },
    { id: 'carollittle', name: 'Caroler, little: tin funnel on a music stand', tags, size: [1.5, 2.2, 1.2], build: caroler({ who: 'little', seed: 3 }) },
    { id: 'caroltall_far', name: 'Caroler, tall, from far away', tags: [...tags, 'far'], size: [2.4, 4.7, 1.6], build: caroler({ who: 'tall', seed: 1, far: 1 }) },
    { id: 'carolwireless_far', name: 'Caroler, wireless, from far away', tags: [...tags, 'far'], size: [2.2, 3.1, 1.4], build: caroler({ who: 'wireless', seed: 2, far: 1 }) },
    { id: 'carollittle_far', name: 'Caroler, little, from far away', tags: [...tags, 'far'], size: [1.5, 2.2, 1.2], build: caroler({ who: 'little', seed: 3, far: 1 }) },
    { id: 'caroldoor', name: 'Door that opens a little, an arm with a plate of cookies', tags: ['house'], size: [1.4, 2.3, 2.4], build: door },
    { id: 'snowman_green', name: 'Snowman, smaller, green', tags, size: [3, 4.6, 2.2], build: snowman({ seed: 6, scarf: 0x5d7a4e, size: .74, lite: 1 }) },
    { id: 'snowman_far', name: 'Snowman, from far away', tags: [...tags, 'far'], size: [4, 6.2, 3], build: snowman({ seed: 1, far: 1 }) },
    { id: 'tree', name: 'Christmas tree', tags, size: [2.8, 4, 2.8], build: tree({ lights: 1, seed: 1 }) },
    { id: 'tree_far', name: 'Christmas tree, from far away', tags: [...tags, 'far'], size: [2.9, 3.9, 2.9], build: tree({ lights: 1, seed: 1, far: 1 }) },
    { id: 'tree_dry', name: 'Christmas tree (thrown out)', tags, size: [2.6, 3.7, 2.6], build: tree({ seed: 4, needles: 'dry', snow: .25, baubles: 4, size: .92, lean: .5, wide: .88 }) },
    { id: 'tree_small', name: 'Christmas tree (small)', tags, size: [1.9, 2.5, 1.9], build: tree({ seed: 7, needles: 'blue', size: .62, legs: 6, wide: 1.1, baubles: 6 }) },
    { id: 'tree_lot', name: 'Christmas tree among trees for sale', tags, size: [2, 2.6, 2], build: tree({ seed: 6, lot: '$5', size: .7, snow: .6, baubles: 1 }) },
    { id: 'sale', name: 'Tree for sale on its cross', tags: ['lot', 'tree'], size: [1.7, 2.1, 1.7], build: stand },
    { id: 'ball', name: 'Bauble it throws', tags: ['lot', 'glass'], size: [.4, .5, .4], build: bauble },
    { id: 'trail', name: 'Trail of needles', tags: ['lot', 'ground'], size: [1.3, .1, 4], build: trail },
    { id: 'snake', name: 'String of bulbs', tags, size: [2, 1.4, 2.8], build: snake({ seed: 1 }) },
    { id: 'snake_far', name: 'String of bulbs, from far away', tags: [...tags, 'far'], size: [2, 1.4, 2.8], build: snake({ seed: 1, far: 1 }) },
    { id: 'snake_green', name: 'String of bulbs (green wire)', tags, size: [1.8, 1.2, 2.4], build: snake({ seed: 5, set: 'green', bulb: .16, size: .85 }) },
    { id: 'snake_red', name: 'String of bulbs (long, red)', tags, size: [2.5, 1.7, 3.4], build: snake({ seed: 9, set: 'red', bulb: .22, size: 1.2 }) },
    { id: 'nutcracker', name: 'Nutcracker', tags, size: [2.1, 3.3, 1.7], build: nutcracker({ seed: 1 }) },
    { id: 'nutcracker_far', name: 'Nutcracker, from far away', tags: [...tags, 'far'], size: [2.1, 3.3, 1.6], build: nutcracker({ seed: 1, far: 1 }) },
    { id: 'nutcracker_green', name: 'Nutcracker (green coat)', tags, size: [1.7, 2.7, 1.4], build: nutcracker({ seed: 4, coat: 'green', size: .82 }) },
    { id: 'nutcracker_big', name: 'Nutcracker (big, biggest jaw)', tags, size: [2.6, 4.1, 2.2], build: nutcracker({ seed: 8, coat: 'mustard', size: 1.25, jaw: 1.3 }) },
    { id: 'puffer', name: 'Inflatable Santa', tags, size: [2.6, 3, 4], build: puffer({ seed: 1 }) },
    { id: 'puffer_far', name: 'Inflatable Santa, from far away', tags: [...tags, 'far'], size: [2.6, 3, 4], build: puffer({ seed: 1, far: 1 }) },
    { id: 'puffer_green', name: 'Inflatable helper, small, green', tags, size: [1.9, 2.1, 2.9], build: puffer({ seed: 3, coat: 'green', size: .7 }) },
    { id: 'puffer_big', name: 'Inflatable Santa, big, faded', tags, size: [3.4, 4, 5.2], build: puffer({ seed: 5, coat: 'faded', size: 1.35 }) },
    { id: 'gnome', name: 'Garden gnome', tags, size: [1.1, 1.5, 1.2], build: gnome({ seed: 1 }) },
    { id: 'gnome_far', name: 'Garden gnome, from far away', tags: [...tags, 'far'], size: [1.1, 1.5, 1.2], build: gnome({ seed: 1, far: 1 }) },
    { id: 'gnome_blue', name: 'Garden gnome, blue hat', tags, size: [1, 1.3, 1], build: gnome({ seed: 4, paint: 'blue', size: .88 }) },
    { id: 'gnome_bare', name: 'Garden gnome, the paint long gone', tags, size: [1.3, 1.8, 1.4], build: gnome({ seed: 7, paint: 'bare', size: 1.2 }) },
    { id: 'stocking', name: 'Crawling stocking', tags, size: [1.4, 1.5, 2.4], build: stocking({ seed: 1 }) },
    { id: 'stocking_far', name: 'Crawling stocking, from far away', tags: [...tags, 'far'], size: [1.4, 1.5, 2.4], build: stocking({ seed: 1, far: 1 }) },
    { id: 'stocking_cream', name: 'Crawling stocking, cream', tags, size: [1.2, 1.2, 2], build: stocking({ seed: 3, wool: 'cream', size: .82 }) },
    { id: 'stocking_green', name: 'Crawling stocking, green and very long in the family', tags, size: [1.8, 1.9, 3], build: stocking({ seed: 6, wool: 'green', size: 1.25 }) },
    { id: 'wreath', name: 'Rolling wreath', tags, size: [1.8, 1.9, 2], build: wreath({ seed: 1 }) },
    { id: 'wreath_far', name: 'Rolling wreath, from far away', tags: [...tags, 'far'], size: [1.8, 1.9, 2], build: wreath({ seed: 1, far: 1 }) },
    { id: 'wreath_holly', name: 'Rolling wreath, small, all holly berries', tags, size: [1.4, 1.5, 1.6], build: wreath({ seed: 3, greens: 'holly', size: .76 }) },
    { id: 'wreath_dry', name: 'Rolling wreath from last year', tags, size: [2.1, 2.2, 2.4], build: wreath({ seed: 5, greens: 'dry', size: 1.18 }) },
  ].map(voiced),
};
