// The diner: the building, what stands in it, and the whole room. Surfaces: plates.py -> plates.webp
import { shell } from './shell.js';
export default {
  title: 'Diner', plates: 'plates.webp',
  items: [
    { id: 'diner', name: 'Diner, outside', tags: ['building', 'opens', 'light'], size: [14, 6, 9], build: (P, o) => shell(P, o) },
    { id: 'diner_shut', name: 'Diner, shut for good', tags: ['building'], size: [14, 6, 9], build: (P, o) => shell(P, { dark: 1, snow: 1.4, ...o }) },
  ],
};
