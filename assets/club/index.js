// THE NORTH POLE: a tired little club with a milk bar round its stage. docs/CLUB.md. Surfaces: plates.py -> plates.webp
import { room } from './room.js';
import { stoolAlone } from './bar.js';
export default {
  title: 'Club', plates: 'plates.webp', sounds: { one: {}, loop: {} },
  items: [
    { id: 'club', name: 'The North Pole, the room', tags: ['building', 'room', 'opens', 'light'], size: [11.5, 4.2, 10.5], opt: { out: 0 }, build: (P, o) => room(P, o) },
    ...[['back', 'yellow, with a back'], ['red', 'red, taped'], ['tin', 'tin'], ['wood', 'kitchen chair, sawn up'], ['yellow', 'yellow'], ['tractor', 'tractor seat']].map(([k, n]) => ({ id: 'stool_' + k, name: 'Bar stool, ' + n, tags: ['seat', 'spins'], size: [.5, 1.15, .5], build: stoolAlone(k) })),
  ],
};
