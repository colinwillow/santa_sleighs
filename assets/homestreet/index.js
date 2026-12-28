// THE HOUSES OF HOME STREET for the town: the porch house, cut out of the first street (pieces/corner, the start page), and six more in its paints (people.js). They wear that street's own pictures, so no atlas here.
import { house } from './porch.js';
import { list, halves, eight, fish, pilot, birds } from './people.js';
const T = ['house', 'lived in'];
export default { title: 'Home Street', items: [
  { id: 'porch', name: 'The porch house', tags: T, size: [9.9, 6.6, 8.2], fine: .42, build: house },
  { id: 'list', name: 'The one with the list', tags: T, size: [8, 6.4, 10], fine: .42, build: list },
  { id: 'halves', name: 'The two who no longer talk', tags: T, size: [8.2, 8.2, 10.4], fine: .42, build: halves },
  { id: 'eight', name: 'Eight children', tags: T, size: [9.4, 5.6, 11], fine: .42, build: eight },
  { id: 'fish', name: 'The one fish', tags: T, size: [7.6, 7.3, 9], fine: .42, build: fish },
  { id: 'pilot', name: 'The pilot', tags: T, size: [9, 7, 8.4], fine: .42, build: pilot },
  { id: 'birds', name: 'The bird lady', tags: T, size: [7.4, 6.8, 9.6], fine: .42, build: birds },
] };
