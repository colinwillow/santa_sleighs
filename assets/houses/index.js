// Houses, built from one box of parts (parts.js). Each house has its own file; opt: wall, door, snow, lights, far, number, inside, split.
import { snowEased } from './snow_eased.js';
import { WALLS } from './parts.js';
import { frame } from './star.js';
import { narrow } from './narrow.js';
import { black } from './black.js';
import { row, ROW } from './row.js';
import { bungalow } from './bungalow.js';
import { tower } from './tower.js';
import { towerroom } from './towerroom.js';
import { trailer } from './trailer.js';
import { kitchenroom } from './kitchenroom.js';
import { stairhouse } from './stairs.js';
import { lights } from './lights.js';
import { ruin } from './ruin.js';
import { shop } from './shop.js';
import { garage } from './garage.js';
import { hall } from './hall.js';
import { toyshop } from './toyshop.js';
import * as I from './works.js';
import { flat } from './flat.js';
import { loot } from './loot.js';
import { repairs } from './repairs.js';
import { cinema } from './cinema.js';
import { halfbuilt } from './halfbuilt.js';
import * as K from './takers.js';
import { outside } from './walter/outside.js';
import { inside } from './walter/inside.js';
import { tidy } from './walter/tidy.js';
import { WALTER } from './walter/plan.js';
import { gingerbread, SOUNDS as SB } from './gingerbread.js';
export default {
  title: 'Houses', plates: 'plates.webp',
  items: [
    { id: 'narrow', name: 'Narrow house', tags: ['house', 'opens', 'chimney'], size: [3.9, 9.4, 5], build: narrow },
    { id: 'narrow_night', name: 'Narrow, nobody home', tags: ['house'], size: [3.9, 9.4, 5], build: (P, o) => narrow(P, { wall: WALLS.sage, lights: false, snow: 1.4, number: 8, seed: 5, boarded: true, ...o }) },
    { id: 'narrow_far', name: 'Narrow, far away', tags: ['house', 'far'], size: [3.9, 9.4, 5], build: (P, o) => narrow(P, { far: true, ...o }) },
    ...ROW.flatMap((S, i) => { const size = [S.w + 1, Math.max(S.top[3], S.yp), S.d + 1.4]; return [{ id: 'row' + (i + 1), name: ['Thin brick house with a hoist', 'Two floors too far out', 'All bay windows', 'Balcony by one end', 'Shutter down for good', 'Held up by two beams', 'Look-out on the roof', 'Shed nailed on top'][i % 8] + (i > 7 ? ', the other way round' : ''), tags: ['house', 'row', 'shut'], size, build: row(i) }, { id: `row${i + 1}_far`, name: 'The row, far away', tags: ['house', 'far'], size, build: (P, o) => row(i)(P, { far: true, ...o }) }]; }),
    { id: 'bungalow', name: 'Bungalow with porch', tags: ['house', 'opens', 'chimney Santa fits'], size: [8.2, 7, 9.5], build: bungalow },
    { id: 'black', name: 'The one that is new', tags: ['house', 'uneasy', 'light', 'notices him'], size: [4.2, 10.4, 5], build: black },
    { id: 'black_far', name: 'The one that is new, far away', tags: ['house', 'far', 'uneasy'], size: [4.2, 10.4, 5], build: (P, o) => black(P, { far: true, ...o }) },
    { id: 'bungalow_night', name: 'Bungalow, deep snow', tags: ['house'], size: [8.2, 7, 9.5], build: (P, o) => bungalow(P, { wall: WALLS.teal, lights: false, snow: 1.5, number: 29, seed: 8, ...o }) },
    { id: 'bungalow_far', name: 'Bungalow, far away', tags: ['house', 'far'], size: [8.2, 7, 9.5], build: (P, o) => bungalow(P, { far: true, ...o }) },
    { id: 'tower', name: 'Round tower house', tags: ['house', 'opens', 'chimney'], size: [7.5, 10.8, 7], build: tower },
    { id: 'tower_night', name: 'Tower house, nobody home', tags: ['house'], size: [7.5, 10.8, 7], build: (P, o) => tower(P, { wall: 0x8f9a86, lights: false, snow: 1.3, number: 31, seed: 9, ...o }) },
    { id: 'tower_far', name: 'Tower house, far away', tags: ['house', 'far'], size: [7.5, 10.8, 7], build: (P, o) => tower(P, { far: true, ...o }) },
    { id: 'tower_room', name: 'Round room in the tower', tags: ['house', 'room', 'chimney Santa fits', 'christmas'], size: [5, 2.9, 5], build: towerroom },
    { id: 'inventor_kitchen', name: 'Inventor\'s kitchen, in the trailer', tags: ['house', 'room', 'machine', 'christmas'], size: [6.8, 3.6, 11.4], build: kitchenroom },
    { id: 'trailer', name: 'Trailer home', tags: ['house', 'opens', 'awning rolls up'], size: [7.4, 5.2, 4.6], build: trailer },
    { id: 'trailer_night', name: 'Trailer, moved out', tags: ['house'], size: [7.4, 5.2, 4.6], build: (P, o) => trailer(P, { wall: 0xa8b0a0, band: 0x3f6b66, lights: false, snow: 1.4, number: 66, seed: 12, chimney: 'tin', ...o }) },
    { id: 'trailer_far', name: 'Trailer, far away', tags: ['house', 'far'], size: [7.4, 5.2, 4.6], build: (P, o) => trailer(P, { far: true, ...o }) },
    { id: 'stairs', name: 'Two storeys, outside staircase', tags: ['house', 'opens', 'climb'], size: [7, 8.3, 7], build: stairhouse },
    { id: 'stairs_night', name: 'Two storeys, half given up', tags: ['house'], size: [7, 8.3, 7], build: (P, o) => stairhouse(P, { wall: WALLS.clay, lights: false, snow: 1.35, number: 52, seed: 15, ...o }) },
    { id: 'stairs_far', name: 'Two storeys, far away', tags: ['house', 'far'], size: [7, 8.3, 7], build: (P, o) => stairhouse(P, { far: true, ...o }) },
    { id: 'lights', name: 'Far too many lights', tags: ['house', 'opens', 'power fails in waves'], size: [8.4, 8, 8], build: lights },
    { id: 'lights_night', name: 'Too many lights, bill not paid', tags: ['house'], size: [8.4, 8, 8], build: (P, o) => lights(P, { wall: WALLS.sage, lights: false, snow: 1.2, number: 101, seed: 19, ...o }) },
    { id: 'lights_far', name: 'Too many lights, far away', tags: ['house', 'far'], size: [8.4, 8, 8], build: (P, o) => lights(P, { far: true, ...o }) },
    { id: 'ruin', name: 'What is left of too many lights', tags: ['house', 'after the blast'], size: [7.2, 2.6, 4.6], build: ruin },
    { id: 'shop', name: 'Corner shop with the teapot', tags: ['house', 'opens', 'teapot smokes'], size: [7.4, 8.4, 7], build: shop },
    { id: 'shop_night', name: 'Corner shop with the teapot, shut', tags: ['house'], size: [7.4, 8.4, 7], build: (P, o) => shop(P, { lights: false, wall: WALLS.clay, seed: 5, snow: 1.3, ...o }) },
    { id: 'shop_far', name: 'Corner shop with the teapot, far away', tags: ['house', 'far'], size: [7.4, 8.4, 7], build: (P, o) => shop(P, { far: true, ...o }) },
    { id: 'garage', name: 'Garage, something under a cover', tags: ['house', 'opens', 'door rolls up'], size: [6, 5, 7], build: garage },
    { id: 'garage_night', name: 'Garage, something under a cover, shut', tags: ['house'], size: [6, 5, 7], build: (P, o) => garage(P, { lights: false, wall: WALLS.sage, seed: 9, snow: 1.3, ...o }) },
    { id: 'garage_far', name: 'Garage, something under a cover, far away', tags: ['house', 'far'], size: [6, 5, 7], build: (P, o) => garage(P, { far: true, ...o }) },
    { id: 'hall', name: 'Church hall with the wrong clock', tags: ['house', 'opens', 'bell rings'], size: [8, 11, 10], build: hall },
    { id: 'hall_night', name: 'Church hall with the wrong clock, shut', tags: ['house'], size: [8, 11, 10], build: (P, o) => hall(P, { lights: false, wall: WALLS.sage, seed: 23, snow: 1.3, ...o }) },
    { id: 'hall_far', name: 'Church hall with the wrong clock, far away', tags: ['house', 'far'], size: [8, 11, 10], build: (P, o) => hall(P, { far: true, ...o }) },
    { id: 'toyshop', name: 'Toy repair shop', tags: ['house', 'opens', 'key winds it up', 'figure on the hour', 'chimney Santa fits'], size: [9, 10, 8], build: toyshop },
    { id: 'toyshop_night', name: 'Toy repair shop, run down', tags: ['house'], size: [9, 10, 8], build: (P, o) => toyshop(P, { lights: false, wall: WALLS.sage, seed: 27, snow: 1.35, ...o }) },
    { id: 'toyshop_far', name: 'Toy repair shop, far away', tags: ['house', 'far'], size: [9, 10, 8], build: (P, o) => toyshop(P, { far: true, ...o }) },
    { id: 'cinema', name: 'Closed cinema with the broken sign', tags: ['house', 'opens', 'sign blows its fuses', 'doll in the ticket box'], size: [9, 9.6, 9], build: cinema },
    { id: 'cinema_night', name: 'Closed cinema with the broken sign, dark', tags: ['house'], size: [9, 9.6, 9], build: (P, o) => cinema(P, { lights: false, wall: WALLS.clay, seed: 33, snow: 1.3, ...o }) },
    { id: 'cinema_far', name: 'Closed cinema with the broken sign, far away', tags: ['house', 'far'], size: [9, 9.6, 9], build: (P, o) => cinema(P, { far: true, ...o }) },
    { id: 'halfbuilt', name: 'House nobody finished', tags: ['house', 'walk in', 'climb', 'tarpaulin comes off'], size: [8, 8.2, 8], build: halfbuilt },
    { id: 'halfbuilt_night', name: 'House nobody finished, dark', tags: ['house'], size: [8, 8.2, 8], build: (P, o) => halfbuilt(P, { lights: false, seed: 37, snow: 1.3, ...o }) },
    { id: 'halfbuilt_far', name: 'House nobody finished, far away', tags: ['house', 'far'], size: [8, 8.2, 8], build: (P, o) => halfbuilt(P, { far: true, ...o }) },
    { id: 'gingerbread', name: 'Gingerbread house, second prize', tags: ['house', 'walk in', 'breaks'], onSnow: true, size: [8.8, 7.2, 5.8], build: gingerbread },
    { id: 'gingerbread_far', name: 'Gingerbread house, far away', tags: ['house', 'far'], size: [8.8, 7.2, 5.8], build: (P, o) => gingerbread(P, { far: true, ...o }) },
    { id: 'street_star', name: 'Star over the road, a point for every house', tags: ['street', 'light'], size: [8.6, 7, .6], build: frame },
    { id: 'snow_eased', name: 'Snow family, street lit again', tags: ['figure'], size: [1.9, 1.5, 1.3], build: snowEased },
    { id: 'take_mat', name: 'Doormat, worn through', tags: ['door', 'small'], size: [1, .04, .55], build: K.mat },
    { id: 'take_arm', name: 'Somebody\'s arm, too long', tags: ['door', 'grabs'], size: [.2, .2, 1.9], build: K.arm },
    { id: 'take_flap', name: 'Dog\'s flap, and whose it is', tags: ['door', 'opens', 'dog'], size: [.55, .6, .7], build: K.flap },
    { id: 'take_slot', name: 'Letterbox for thin ones', tags: ['door', 'opens'], size: [.4, .16, .05], build: K.slot },
    { id: 'take_wires', name: 'Wires up to the chimney', tags: ['light', 'roof'], size: [4, 3, 2], build: K.wires },
    { id: 'take_loose', name: 'Wires up to the chimney', tags: ['light', 'roof'], size: [4, 3, 2], build: K.loose },
    { id: 'ws_bench', name: 'Repair bench', tags: ['toyshop', 'furniture', 'somebody on it'], size: [2.2, 1.4, .8], build: I.bench },
    { id: 'ws_drawers', name: 'Forty-two drawers', tags: ['toyshop', 'furniture', 'search', 'opens by itself'], size: [1.7, 2.2, .5], build: I.drawers },
    { id: 'ws_parts', name: 'Shelf of eyes, arms and springs', tags: ['toyshop', 'wall', 'looks'], size: [1.9, 1.2, .3], build: I.parts },
    { id: 'ws_clockwork', name: 'The works', tags: ['toyshop', 'turns', 'lever'], size: [2.4, 2.4, .7], build: I.clockwork },
    { id: 'ws_case', name: 'Glass case, one toy', tags: ['toyshop', 'toy', 'faces the wall'], size: [.6, 1.55, .6], build: I.glasscase },
    { id: 'ws_stove', name: 'Stove with a kettle', tags: ['toyshop', 'fire', 'opens', 'light'], size: [.9, 2.6, .9], build: I.stove },
    { id: 'ws_stool', name: 'High stool', tags: ['toyshop', 'seat', 'spins'], size: [.5, .8, .5], build: I.stool },
    { id: 'ws_counter', name: 'Shop counter', tags: ['toyshop', 'furniture'], size: [2.2, 1, .6], build: I.counter },
    { id: 'ws_bell', name: 'Counter bell', tags: ['toyshop', 'small', 'rings'], size: [.14, .12, .14], build: I.bell },
    { id: 'ws_book', name: 'Book of repairs', tags: ['toyshop', 'small', 'read'], size: [.55, .05, .4], build: I.book },
    { id: 'ws_tea', name: 'Tea, still warm', tags: ['toyshop', 'small'], size: [.16, .1, .16], build: I.tea },
    { id: 'ws_lamp', name: 'Counter lamp', tags: ['toyshop', 'light'], size: [.35, .5, .25], build: I.lamp },
    { id: 'ws_door', name: 'Door, bolted from this side', tags: ['toyshop', 'opens', 'somebody behind it'], size: [1.2, 2.2, .15], build: I.bolted },
    { id: 'toyshop_room', name: 'Toy repair shop, the room', tags: ['toyshop', 'room', 'opens', 'light'], size: [6, 2.7, 4.4], build: repairs },
    { id: 'stairs_whole', name: 'Two storeys, the downstairs hallway', tags: ['house', 'building', 'room', 'opens', 'door opens by itself', 'light'], size: [7, 8.3, 7], build: flat, start: { at: [-4.4, -25, .15], stand: [1.75, 7.4], see: [1.9, 1.6], act: 'open' } },
    { id: 'garage_whole', name: 'Garage, under the cover is everything the street is missing', tags: ['house', 'building', 'room', 'opens', 'door rolls up', 'cover comes off', 'light'], size: [6, 5, 7], build: loot, start: { at: [-2.6, -25.5, .1], stand: [.3, 7.6], see: [0, 1], act: 'roll' } },
    { id: 'toyshop_whole', name: 'Toy repair shop, outside and inside', tags: ['toyshop', 'building', 'room', 'opens', 'light'], size: [7.2, 9.6, 6.4], build: (P, o) => repairs(P, { ...o, whole: 1 }) },
    { id: 'walter', name: 'Walter\'s house', tags: ['house', 'opens', 'enter', 'light'], size: [9.6, 7, 9.8], build: outside },
    { id: 'walter_far', name: 'Walter\'s house, far away', tags: ['house', 'far'], size: [9.6, 7, 9.8], build: (P, o) => outside(P, { ...o, far: true }) },
    { id: 'walter_room', name: 'Walter\'s house, the inside', tags: ['house', 'room', 'christmas'], size: [12.4, 3.6, 17.2], build: (P, o) => inside(P, WALTER, tidy, o) },
  ],
};
