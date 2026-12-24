// The monsters: harmless things that are not. One file each; what they share is in rig.js (movement), skin.js (few draws), shapes.js.
import { present } from './present.js';
import { snowman } from './snowman.js';
const tags = ['monster'];
export default {
  title: 'Monsters',
  items: [
    { id: 'present', name: 'Present spider', tags, size: [1.6, 1.1, 1.6], build: present({ paper: 'cream', seed: 1 }) },
    { id: 'present_flat', name: 'Present spider, three eyes', tags, size: [1.8, 1, 1.7], build: present({ paper: 'mustard', seed: 5, w: .86, d: .66, h: .15, eyes: 3, legs: 8, span: .78, bow: 1.12, snow: 0 }) },
    { id: 'present_tall', name: 'Present spider, tall', tags, size: [1.4, 1.3, 1.4], build: present({ paper: 'green', seed: 9, w: .5, d: .5, h: .3, legs: 6, span: .64, bow: .85 }) },
    { id: 'present_small', name: 'Present spider, small', tags, size: [.8, .55, .8], build: present({ paper: 'red', seed: 4, w: .62, d: .62, size: .5, legs: 6, bow: 1.25, snow: 0 }) },
    { id: 'snowman', name: 'Snowman', tags, size: [4, 6.2, 3], build: snowman({ seed: 1 }) },
    { id: 'snowman_green', name: 'Snowman, smaller, green', tags, size: [3, 4.6, 2.2], build: snowman({ seed: 6, scarf: 0x5d7a4e, size: .74 }) },
  ],
};
