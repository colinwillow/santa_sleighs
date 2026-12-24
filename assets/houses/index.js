// Houses, built from one box of parts (parts.js). Each house has its own file; opt: wall, door, snow, lights, far, number, inside, split.
import { WALLS } from './parts.js';
import { narrow } from './narrow.js';
export default {
  title: 'Houses', plates: 'plates.webp',
  items: [
    { id: 'narrow', name: 'Narrow house', tags: ['house', 'opens', 'chimney'], size: [3.9, 9.4, 5], build: narrow },
    { id: 'narrow_night', name: 'Narrow, nobody home', tags: ['house'], size: [3.9, 9.4, 5], build: (P, o) => narrow(P, { wall: WALLS.sage, lights: false, snow: 1.4, number: 8, seed: 5, boarded: true, ...o }) },
    { id: 'narrow_far', name: 'Narrow, far away', tags: ['house', 'far'], size: [3.9, 9.4, 5], build: (P, o) => narrow(P, { far: true, ...o }) },
  ],
};
