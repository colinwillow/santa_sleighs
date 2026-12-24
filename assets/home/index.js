// Things in a home. Shapes they share: lib.js. Pictures: plates.webp, made by plates.py and drawn.py.
import { fridge } from './fridge.js';
import { fireplace } from './fireplace.js';
import { tree } from './tree.js';
import { tv } from './tv.js';
import { sofa, armchair, chair_red } from './seats.js';
import { coffee, lamp } from './tables.js';
export default {
  title: 'Home', indoor: true, plates: 'plates.webp',
  items: [
    { id: 'fridge', name: 'Refrigerator', tags: ['kitchen', 'opens', 'food', 'search'], size: [.8, 1.62, .72], build: fridge },
    { id: 'fridge_teal', name: 'Refrigerator, teal', tags: ['kitchen', 'opens', 'food', 'search'], size: [.8, 1.62, .72], build: fridge, opt: { c: 0x6f9486 } },
    { id: 'fireplace', name: 'Fireplace, brick', tags: ['living room', 'fire', 'climb'], size: [2.2, 1.95, .9], build: fireplace },
    { id: 'fireplace_stone', name: 'Fireplace, stone', tags: ['living room', 'fire', 'climb'], size: [2.2, 1.75, .9], build: fireplace, opt: { stone: 1 } },
    { id: 'tree', name: 'Christmas tree', tags: ['living room', 'christmas', 'falls'], size: [1.4, 2.15, 1.4], build: tree },
    { id: 'tree_small', name: 'Christmas tree, small', tags: ['living room', 'christmas', 'falls'], size: [1.2, 1.6, 1.2], build: tree, opt: { h: 1.6, seed: 11 } },
    { id: 'tv', name: 'Television', tags: ['living room', 'light'], size: [.82, 1.33, .5], build: tv },
    { id: 'tv_flat', name: 'Television without legs', tags: ['living room', 'light'], size: [.82, 1.08, .5], build: tv, opt: { legs: 0 } },
    { id: 'sofa', name: 'Sofa, plaid', tags: ['living room', 'seat'], size: [2.2, .95, 1], build: sofa },
    { id: 'sofa_mustard', name: 'Sofa, mustard', tags: ['living room', 'seat'], size: [2.2, .95, 1], build: sofa, opt: { must: 1 } },
    { id: 'chair_red', name: 'Armchair, red leather', tags: ['living room', 'seat'], size: [.75, .95, .95], build: chair_red },
    { id: 'armchair', name: 'Armchair with lace', tags: ['living room', 'seat'], size: [1, 1.05, .95], build: armchair },
    { id: 'coffee_table', name: 'Coffee table', tags: ['living room', 'food'], size: [1.24, .55, .66], build: coffee },
    { id: 'lamp', name: 'Floor lamp', tags: ['living room', 'light'], size: [.48, 1.52, .48], build: lamp },
  ],
};
