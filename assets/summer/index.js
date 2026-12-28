// SUMMER IN WINTER (docs/DUCKS.md, Colin's idea): what a poor neighbourhood still has standing about from July, and the ducks. Surfaces: plates.py -> plates.webp
import { pool, chair, flamingo, palm, grill } from './yard.js';
import { pond } from './pond.js';
import { duck, crown, CROWN } from './duck.js';
const one = (P, o = {}) => { const B = P.part('duck', { mat: 'plastic', hp: 1 }); duck(B, o); if (o.crown) { B.push(...CROWN); crown(B); B.pop(); } let t0 = 0, A = null; return { acts: { squeeze: { time: .4, once: true, move(k, p) { const s = Math.sin(k * Math.PI) * .3; p.duck.scale.set(1 + s * .5, 1 - s, 1 + s * .5); } } }, ready(a) { a.strike = () => { a.hit('squeeze'); }; } }; };
const sounds = { one: { duck: ['vat_squeak_1', 'vat_squeak_2', 'vat_squeak_3'], pool_crack: ['ms_ice_1', 'ms_ice_2'], pool_ice: ['ms_ice_1', 'ms_ice_2'], pool_break: 'st_ice', pool_wall: ['ms_sock_1', 'ms_sock_2'], chair_tick: ['st_tin_1', 'st_tin_2', 'st_tin_3'], chair_fold: ['st_spring_1', 'st_spring_2'], chair_clack: ['st_post_1', 'st_post_2'], bird_boing: ['st_spring_1', 'st_spring_2'], palm_squeak: 'rs_squeak', palm_air: 'ms_stretch', grill_ring: ['st_tin_1', 'st_tin_2', 'st_tin_3'], grill_lid: ['st_lid_1', 'st_lid_2'], splash: ['st_splash_1', 'st_splash_2'] } };
export default { title: 'Summer in winter', plates: 'plates.webp', sounds, items: [
  { id: 'duck', name: 'Rubber duck', tags: ['squeaks'], size: [.36, .42, .44], build: one, says: { squeeze: [[0, 'duck']] } },
  { id: 'duck_king', name: 'Rubber duck, the one with the crown', tags: ['squeaks'], size: [.36, .5, .44], opt: { crown: 1 }, build: one, says: { squeeze: [[0, 'duck', 1, .8]] } },
  { id: 'kiddie_pool', name: 'Kiddie pool, frozen solid', tags: ['yard', 'cracks', 'fixed'], size: [2.6, .5, 2.3], build: pool, fine: .3 },
  { id: 'lawn_chair', name: 'Lawn chair', tags: ['yard', 'folds'], size: [.95, 1.15, .95], build: chair, fine: .5 },
  { id: 'flamingo', name: 'Flamingo on two rods', tags: ['yard', 'springs back'], size: [.6, 1.3, 1.1], build: flamingo, fine: .4 },
  { id: 'palm', name: 'Inflatable palm with lights', tags: ['yard', 'lights', 'wobbles'], size: [2.2, 2.0, 2.0], build: palm, fine: .3 },
  { id: 'barbecue', name: 'Barbecue, still warm', tags: ['yard', 'lid'], size: [.8, .9, .8], build: grill },
  { id: 'duck_pond', name: 'Pond with a sawn hole (the ducks come from the town)', tags: ['ground', 'fixed'], size: [13, 1.1, 10.4], build: pond },
  { id: 'duck_pond_full', name: 'Pond with a sawn hole and thirty ducks', tags: ['ground', 'fixed'], size: [13, 1.1, 10.4], opt: { ducks: 1 }, build: pond },
] };
