// Things in a home. Shapes they share: lib.js. Pictures: plates.webp, made by plates.py and drawn.py.
import { fridge } from './fridge.js';
import { fireplace } from './fireplace.js';
export default {
  title: 'Home', indoor: true, plates: 'plates.webp',
  items: [
    { id: 'fridge', name: 'Refrigerator', tags: ['kitchen', 'opens', 'food', 'search'], size: [.8, 1.62, .72], build: fridge },
    { id: 'fridge_teal', name: 'Refrigerator, teal', tags: ['kitchen', 'opens', 'food', 'search'], size: [.8, 1.62, .72], build: fridge, opt: { c: 0x6f9486 } },
    { id: 'fireplace', name: 'Fireplace, brick', tags: ['living room', 'fire', 'climb'], size: [2.2, 1.95, .9], build: fireplace },
    { id: 'fireplace_stone', name: 'Fireplace, stone', tags: ['living room', 'fire', 'climb'], size: [2.2, 1.75, .9], build: fireplace, opt: { stone: 1 } },
  ],
};
