// The things in the front yards. Rules: docs/areas/assets.md. Picture: images/feedback/push/assets/yard_things.jpg
import { pine } from './pine.js';
const it = (id, name, tags, build, opt = {}) => ({ id, name, tags: ['yard', ...tags], build: (P, o) => build(P, { ...opt, ...o }) });
export default {
  title: 'Yard',
  items: [
    it('pine_lights', 'Pine, big bulbs', ['tree', 'lights', 'bump'], pine, { h: 3.5, lights: 1, n: 12, seed: 2, dead: [3, 9] }),
    it('pine_big', 'Pine, tall, big bulbs', ['tree', 'lights', 'bump'], pine, { h: 5.2, lights: 1, seed: 5, n: 14, turns: 3.4, dead: [7] }),
    it('pine', 'Pine, bare', ['tree', 'bump'], pine, { h: 3.5, seed: 8 }),
    it('pine_small', 'Pine, small', ['tree', 'lights', 'bump'], pine, { h: 1.9, lights: 1, seed: 11, tiers: 4, n: 7, turns: 2.2, bs: .8 }),
    it('pine_far', 'Pine for rows', ['tree', 'far'], pine, { h: 3.5, far: 1, seed: 2 }),
  ],
};
