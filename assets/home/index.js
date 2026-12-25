// Things in a home. Shapes they share: lib.js. Pictures: plates.webp, made by plates.py and drawn.py.
import { fridge } from './fridge.js';
import { fireplace } from './fireplace.js';
import { tree } from './tree.js';
import { tv } from './tv.js';
import { sofa, armchair, chair_red } from './seats.js';
import { coffee, lamp } from './tables.js';
import { phone, record, radio, grandfather, mantel_clock, sun_clock, lava } from './music.js';
import { stove, chair, table, cupboard, pendant, tube } from './kitchen.js';
import { present, pile, rug, curtains, picture, photos, shelf, stack, plant, tv_stand, record_cabinet, crate, windowp, wall } from './things.js';
import { room } from './room.js';
import { bed, chest, nightlight, closet, mobile } from './child.js';
import { bedroom } from './bedroom.js';
import { small } from './small.js';
import { offer } from './offer.js';
import { stool, train_engine, train, cellar, washer, letter, stairs, bulge } from './odds.js';
const SET = {
  title: 'Home', indoor: true, plates: 'plates.webp',
  sounds: { one: { hm_switch: 'hm_switch', hm_fridge_open: 'hm_fridge_open', hm_fridge_shut: 'hm_fridge_shut', hm_gulp: ['hm_gulp_1', 'hm_gulp_2'], hm_creak: ['hm_creak_1', 'hm_creak_2'], hm_bauble: 'hm_bauble', hm_bite: ['ck_crunch_1', 'ck_crunch_2', 'ck_crunch_3', 'ck_crunch_4'], hm_needle: 'hm_needle', hm_burp: ['sk_burp_1', 'sk_burp_2'] },
    loop: { hm_fridge: ['hm_fridge_loop', 5.6], hm_music: ['hm_music_loop', 34], hm_static: ['hm_static_loop', 3] } },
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
    { id: 'small_feet', name: 'Bare feet under a nightshirt', tags: ['scene', 'small'], size: [.36, 1.08, .4], build: small },
    { id: 'plate_held', name: 'Plate of cookies in two small hands', tags: ['scene', 'small'], size: [.4, .1, .6], build: offer },
    { id: 'coffee_table', name: 'Coffee table', tags: ['living room', 'food'], size: [1.24, .55, .66], build: coffee },
    { id: 'lamp', name: 'Floor lamp', tags: ['living room', 'light'], size: [.48, 1.52, .48], build: lamp },
    { id: 'phone', name: 'Rotary phone on its table', tags: ['living room', 'phone'], size: [.56, .84, .56], build: phone },
    { id: 'phone_red', name: 'Rotary phone, red', tags: ['phone'], size: [.28, .2, .22], build: phone, opt: { table: 0, c: 0x9a3529 } },
    { id: 'record_player', name: 'Record player, red', tags: ['living room', 'music'], size: [.5, .62, .5], build: record },
    { id: 'record_player_wood', name: 'Record player, wood', tags: ['living room', 'music'], size: [.5, .62, .5], build: record, opt: { wood: 1 } },
    { id: 'grandfather_clock', name: 'Grandfather clock', tags: ['living room', 'clock'], size: [.54, 1.95, .38], build: grandfather },
    { id: 'stove', name: 'Stove', tags: ['kitchen', 'opens', 'fire'], size: [.76, 1.15, .66], build: stove },
    { id: 'kitchen_table', name: 'Kitchen table', tags: ['kitchen', 'food'], size: [1.3, .9, .9], build: table },
    { id: 'chair', name: 'Kitchen chair', tags: ['kitchen', 'seat', 'falls'], size: [.46, .93, .5], build: chair },
    { id: 'chair_broken', name: 'Kitchen chair, a stick missing', tags: ['kitchen', 'seat', 'falls'], size: [.46, .93, .5], build: chair, opt: { broken: 1, c: 0x5f8076 } },
    { id: 'chair_tube', name: 'Kitchen chair, steel tube', tags: ['kitchen', 'seat', 'falls'], size: [.44, .86, .5], build: chair, opt: { metal: 1 } },
    { id: 'counter', name: 'Kitchen counter with sink', tags: ['kitchen', 'opens', 'search'], size: [1.04, 1.1, .62], build: cupboard },
    { id: 'wall_cupboard', name: 'Wall cupboard', tags: ['kitchen', 'opens', 'search'], size: [1, .63, .32], build: cupboard, opt: { wall: 1 } },
    { id: 'pendant', name: 'Hanging lamp', tags: ['kitchen', 'light'], size: [.4, .7, .4], build: pendant },
    { id: 'tube_lamp', name: 'Ceiling tube lamp', tags: ['light'], size: [1.24, .48, .26], build: tube },
    { id: 'radio', name: 'Radio', tags: ['music', 'small'], size: [.4, .25, .18], build: radio },
    { id: 'mantel_clock', name: 'Mantel clock', tags: ['clock', 'small'], size: [.44, .26, .12], build: mantel_clock },
    { id: 'sun_clock', name: 'Sunburst clock', tags: ['clock', 'wall'], size: [.72, .72, .04], build: sun_clock },
    { id: 'lava_lamp', name: 'Lava lamp', tags: ['light', 'small'], size: [.14, .41, .14], build: lava },
    { id: 'present', name: 'Present, cube', tags: ['christmas', 'opens', 'small'], size: [.32, .36, .3], build: present, opt: { kind: 'cube', wrap: 1 } },
    { id: 'present_flat', name: 'Present, flat', tags: ['christmas', 'opens', 'small'], size: [.44, .2, .32], build: present, opt: { kind: 'flat', wrap: 3 } },
    { id: 'present_long', name: 'Present, long', tags: ['christmas', 'opens', 'small'], size: [.2, .25, .64], build: present, opt: { kind: 'long', wrap: 2 } },
    { id: 'present_round', name: 'Present, hat box', tags: ['christmas', 'opens', 'small'], size: [.34, .3, .34], build: present, opt: { kind: 'round', wrap: 2 } },
    { id: 'present_sock', name: 'Present, badly wrapped', tags: ['christmas', 'opens', 'small'], size: [.34, .36, .26], build: present, opt: { kind: 'sock', wrap: 4 } },
    { id: 'presents', name: 'Pile of presents', tags: ['christmas', 'opens'], size: [1.1, .5, .9], build: pile },
    { id: 'rug', name: 'Rug', tags: ['living room', 'floor'], size: [3, .1, 2], build: rug },
    { id: 'rug_round', name: 'Rug, round', tags: ['floor'], size: [1.24, .02, 1.24], build: rug, opt: { round: 1 } },
    { id: 'curtains', name: 'Curtains', tags: ['living room', 'wall'], size: [2.2, 1.65, .15], build: curtains },
    { id: 'window', name: 'Window', tags: ['wall', 'opens'], size: [1.7, 1.45, .25], build: windowp },
    { id: 'picture', name: 'Picture, stag', tags: ['wall', 'falls'], size: [.88, .62, .04], build: picture },
    { id: 'picture_town', name: 'Picture, village', tags: ['wall', 'falls'], size: [.88, .62, .04], build: picture, opt: { pic: 'town', tilt: .12 } },
    { id: 'picture_ship', name: 'Picture, airship', tags: ['wall', 'falls'], size: [.6, .62, .04], build: picture, opt: { pic: 'ship', tilt: .02 } },
    { id: 'photos', name: 'Family photos', tags: ['wall', 'small'], size: [.4, .4, .02], build: photos },
    { id: 'wallpaper', name: 'Papered wall', tags: ['wall'], size: [1, 2.6, .12], build: wall },
    { id: 'wallpaper_torn', name: 'Papered wall, torn', tags: ['wall'], size: [1, 2.6, .12], build: wall, opt: { torn: 1 } },
    { id: 'wallpaper_kitchen', name: 'Papered wall, kitchen', tags: ['wall', 'kitchen'], size: [1, 2.6, .12], build: wall, opt: { pl: 'wall2' } },
    { id: 'bookcase', name: 'Bookcase', tags: ['living room', 'search'], size: [.88, 1.8, .32], build: shelf },
    { id: 'books', name: 'Pile of books', tags: ['small'], size: [.26, .25, .2], build: stack },
    { id: 'plant', name: 'Ivy in a pot', tags: ['small', 'plant'], size: [.45, .42, .45], build: plant },
    { id: 'plant_hang', name: 'Ivy, hanging over', tags: ['small', 'plant'], size: [.45, .5, .45], build: plant, opt: { hang: 1 } },
    { id: 'plant_dead', name: 'Dead plant', tags: ['small', 'plant'], size: [.5, .5, .5], build: plant, opt: { dead: 1, pot: 0x4d7f76 } },
    { id: 'tv_stand', name: 'Low table with board games', tags: ['living room'], size: [.94, .47, .5], build: tv_stand },
    { id: 'record_cabinet', name: 'Record cabinet', tags: ['living room', 'music'], size: [.8, .62, .42], build: record_cabinet },
    { id: 'crate', name: 'Crate of records', tags: ['living room', 'search'], size: [.5, .35, .4], build: crate },
    { id: 'child_bed', name: 'Child\'s bed, somebody in it', tags: ['bedroom', 'search'], size: [1.5, 1.1, 2.1], build: bed },
    { id: 'toy_chest', name: 'Toy chest', tags: ['bedroom', 'opens', 'search', 'scare'], size: [.95, .5, .5], build: chest },
    { id: 'night_light', name: 'Night light, sleeping moon', tags: ['bedroom', 'light', 'small'], size: [.3, .29, .22], build: nightlight },
    { id: 'closet', name: 'Closet, door ajar', tags: ['bedroom', 'opens', 'search', 'scare'], size: [1.1, 2.15, .65], build: closet },
    { id: 'paper_stars', name: 'Paper stars on threads', tags: ['bedroom', 'small'], size: [.7, .7, .7], build: mobile },
    { id: 'stool', name: 'Stool', tags: ['bedroom', 'seat', 'small'], size: [.4, .5, .4], build: stool },
    { id: 'train', name: 'Model train on its ring', tags: ['living room', 'christmas', 'moves'], size: [1.75, .22, 1.75], build: train },
    { id: 'train_engine', name: 'Model engine', tags: ['small', 'christmas'], size: [.13, .21, .3], build: train_engine },
    { id: 'cellar_door', name: 'Cellar door, light under it', tags: ['opens', 'light', 'scare'], size: [1.06, 2.02, .4], build: cellar },
    { id: 'washer', name: 'Washing machine that walks', tags: ['kitchen', 'opens', 'moves'], size: [.66, 1.1, .8], build: washer },
    { id: 'letter', name: 'Letter to Santa with magnet', tags: ['kitchen', 'small', 'read', 'wall'], size: [.21, .21, .04], build: letter },
    { id: 'stairs', name: 'Stairs, narrow', tags: ['room', 'climb'], size: [2.8, 4.9, 1.1], build: stairs },
    { id: 'chimney_bulge', name: 'Chimney bricks that bulge', tags: ['climb'], size: [1.3, 1.8, 1.1], build: bulge },
    { id: 'bedroom', name: 'Child\'s bedroom, open', tags: ['room'], size: [3.9, 2.6, 3.8], build: bedroom, opt: { open: 1 } },
    { id: 'bedroom_closed', name: 'Child\'s bedroom, all walls', tags: ['room'], size: [3.9, 2.6, 3.8], build: bedroom },
    { id: 'living_room', name: 'Living room and kitchen, open', tags: ['room'], size: [8.9, 2.7, 5.3], build: room, opt: { open: 1 } },
    { id: 'living_room_closed', name: 'Living room and kitchen, all walls', tags: ['room'], size: [8.9, 2.7, 5.3], build: room },
  ],
};
for (const i of SET.items) if (/^fridge/.test(i.id)) i.says = { open: [[0, 'hm_fridge_open'], [.15, 'hm_fridge_shut', 1, 1, -1]] };
// opt.thin: no outline round it, for small things that only ever stand far away
for (const i of SET.items) { const b = i.build; i.build = (P, o = {}) => { const r = b(P, o); if (o.thin) for (const p of P.list.values()) p.B.hull = { p: [], n: [] }; return r; }; }
export default SET;
