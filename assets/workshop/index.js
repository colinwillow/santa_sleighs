// THE WORKSHOP: street.html?workshop=1 (docs/WORKSHOP.md). plan.js = where everything is, shell.js = the hall, tower.js = the place of THE MACHINE, hands/ = what his hands do. One file per machine.
import { shell } from './shell.js';
import { tower } from './tower.js';
import { hang } from './hang.js';
import { run, cells } from './run.js';
import { ROOM } from './plan.js';
import { indoors } from '../houses/roomlight.js';
export default {
  title: 'The workshop under the garage', sounds: { one: { wk_tick: ['hm_tick_1.jxa', 'hm_tick_2.jxa'], wk_step: ['mk_metal_1.jxa', 'mk_metal_2.jxa'] }, loop: { wk_hall: ['bd_factory_loop', 18], wk_chain: ['mech_conv_loop.jxa', 2] } },
  items: [{ id: 'hall', name: 'The hall', tags: ['building', 'room'], size: [26, 13.6, 26], build(P, o) { shell(P); tower(P); const R = run(hang(P), o); return { step: R.step, ready(A) { cells(A); indoors(A, { ...ROOM, split: ['roof', 'floor', 'side_w', 'side_e', 'side_n', 'side_s', 'back'], max: 2.3, self: .30 }); R.ready(A); } }; } }],
};
