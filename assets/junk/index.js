// What comes out of Santa's sack, or a dumpster, when he was looking for something else.
import { boot, duck } from './junk.js';
export default { title: 'Junk', items: [
  { id: 'boot', name: 'One old boot', tags: ['junk'], size: [.17, .38, .36], build: boot },
  { id: 'duck', name: 'Rubber duck', tags: ['junk', 'toy'], size: [.22, .24, .27], build: duck },
] };
