// THE WORKSHOP: street.html?workshop=1 (docs/WORKSHOP.md). plan.js = where everything is, shell.js = the hall, tower.js = the place of THE MACHINE, hands/ = what his hands do. One file per machine.
import { shell } from './shell.js';
import { tower } from './tower.js';
import { run } from './run.js';
import { ROOM } from './plan.js';
import { indoors } from '../houses/roomlight.js';
export default {
  title: 'The workshop under the garage', sounds: { one: {}, loop: {} },
  items: [{ id: 'hall', name: 'The hall', tags: ['building', 'room'], size: [26, 13.6, 26], build(P, o) { shell(P, o); tower(P); const R = run(P, o); return { step: R.step, ready(A) { indoors(A, { ...ROOM, split: ['walls', 'floor'], max: 1.7, self: .42 }); R.ready(A); } }; } }],
};
