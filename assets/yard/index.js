// The things in the front yards. Rules: docs/areas/assets.md. Picture: images/feedback/push/assets/yard_things.jpg
import { pine } from './pine.js';
import { crooked } from './tree.js';
import { fence } from './fence.js';
import { string } from './string.js';
import { inflatable } from './inflatable.js';
import { reindeer, soldier, gnome } from './figures.js';
import { wreath, hedge } from './greens.js';
import { shovel, sled, hose, woodpile, barrow } from './tools.js';
import { pot, birdhouse, doghouse, cane, dish } from './garden.js';
import { snowfolk } from './snowfolk.js';
import { pond, bandstand, founder } from './park.js';
import { graves, yours, arch, garage, car } from './lots.js';
import { swallow, shifty, band, wants } from './park3.js';
import { sitter, bare, slide, seesaw, cart } from './park2.js';
import { railing, treeline, rise } from './edge.js';
import { cut, rail, lights, trailer, netter, netted, board, barrel, gone } from './lot.js';
import { hisMan, itsMan } from './men.js';
import { tube } from './tube.js';
import { sounds, SAYS } from './sound.js';
import { grump, chair as hisChair, pile, signs, you, square, snake, bell, meek, safe, tins, feud } from './feud.js';
import { yard, PIECES } from './yards.js';
import { chair, cups, pathbulbs, ladder, bulbbox, sign, postbox, field, prints, slush } from './small.js';
import { walkers, hopeful, vain, shy } from './residents.js';
import { snowmaker } from './snowmaker.js';
import { float, ribbon, floatFar } from './float.js';
import { washing, swings, pool, oldTree, trampoline } from './play.js';
const it = (id, name, tags, build, opt = {}) => ({ id, name, tags: ['yard', ...tags], build: (P, o) => build(P, { ...opt, ...o }) });
const items = [
    it('tube', 'Bare tube, porch or garage', ['lamp'], tube),
    it('pine_lights', 'Pine, big bulbs', ['tree', 'lights', 'bump'], pine, { h: 3.5, lights: 1, n: 12, seed: 2, dead: [3, 9] }),
    it('pine_big', 'Pine, tall, big bulbs', ['tree', 'lights', 'bump'], pine, { h: 5.2, lights: 1, seed: 5, n: 11, turns: 3.2, dead: [7] }),
    it('pine', 'Pine, bare', ['tree', 'bump'], pine, { h: 3.5, seed: 8 }),
    it('pine_small', 'Pine, small', ['tree', 'lights', 'bump'], pine, { h: 1.9, lights: 1, seed: 11, tiers: 4, n: 7, turns: 2.2, bs: .8 }),
    it('pine_trim', 'Pine, dressed up', ['tree', 'lights', 'bump'], pine, { h: 3.5, lights: 1, trim: 1, n: 10, seed: 2, dead: [4] }),
    it('pine_far', 'Pine for rows', ['tree', 'far'], pine, { h: 3.5, far: 1, seed: 2 }),
    it('tree', 'Crooked tree', ['tree', 'bump'], crooked, { seed: 3 }),
    it('tree_swing', 'Crooked tree, half a swing', ['tree', 'bump'], crooked, { seed: 6, shape: 2 }),
    it('fence', 'Picket fence', ['fence', 'joins'], fence, { seed: 1 }),
    it('fence_corner', 'Fence corner', ['fence', 'joins'], fence, { seed: 2, kind: 'corner' }),
    it('fence_gate', 'Fence gate', ['fence', 'joins', 'opens'], fence, { seed: 3, kind: 'gate' }),
    it('fence_broken', 'Fence, broken', ['fence', 'joins'], fence, { seed: 4, kind: 'broken' }),
    it('fence_post', 'Fence post, end', ['fence', 'joins'], fence, { seed: 5, kind: 'post' }),
    it('string', 'Big bulbs on a cable', ['lights', 'hangs'], string, { dead: [] }),
    it('string_tired', 'Big bulbs, tired', ['lights', 'hangs'], string, { a: [-1.8, 2.7, 0], b: [1.8, 1.9, .3], sag: .7, dead: [2, 5], odd: 1 }),
    it('inflatable', 'Inflatable Santa', ['figure', 'sags'], inflatable),
    it('reindeer', 'Plastic reindeer', ['figure', 'light'], reindeer),
    it('reindeer_far', 'Reindeer for rows', ['figure', 'far'], reindeer, { far: 1 }),
    it('soldier', 'Wind-up soldier', ['figure', 'clockwork'], soldier),
    it('gnome', 'Gnome', ['figure', 'watches'], gnome),
    it('gnome_blue', 'Gnome, blue hat', ['figure', 'watches'], gnome, { hat: 0x4f6a74, coat: 0x8a6d3c }),
    it('gnome_far', 'Gnome for rows', ['figure', 'far'], gnome, { far: 1 }),
    it('wreath', 'Wreath', ['hangs', 'door'], wreath),
    it('wreath_tired', 'Wreath, tired', ['hangs', 'door'], wreath, { tired: 1, seed: 4 }),
    it('hedge', 'Hedge, half dead', ['hedge', 'joins', 'bump'], hedge),
    it('hedge_full', 'Hedge', ['hedge', 'joins', 'bump'], hedge, { dead: 0, seed: 5 }),
    it('hedge_dead', 'Hedge, dead', ['hedge', 'joins', 'bump'], hedge, { dead: 1, seed: 7, mitten: 0 }),
    it('hedge_far', 'Hedge for rows', ['hedge', 'joins', 'far'], hedge, { far: 1, dead: .3 }),
    it('shovel', 'Snow shovel', ['tool', 'take'], shovel),
    it('sled', 'Sled', ['ride', 'take'], sled),
    it('sled_broken', 'Sled, broken', ['take'], sled, { broken: 1, c: 0x55736a }),
    it('pot_dead', 'Pot, dead fern', ['plant'], pot),
    it('pot_ball', 'Pot, clipped ball', ['plant', 'door'], pot, { kind: 'ball', c: 0x8f8a78 }),
    it('pot_cracked', 'Pot, burst', ['plant'], pot, { kind: 'cracked' }),
    it('birdhouse', 'Bird house', ['clockwork'], birdhouse),
    it('hose', 'Hose under snow', ['moves'], hose),
    it('doghouse', 'Dog house', ['moves', 'search'], doghouse),
    it('cane', 'Candy cane', ['light'], cane),
    it('cane_bent', 'Candy cane, bent', [], cane, { bent: 1, seed: 2 }),
    it('snow_merry', 'Snow family, merry', ['figure'], snowfolk, { mood: 'merry' }),
    it('snow_fedup', 'Snow family, fed up', ['figure'], snowfolk, { mood: 'fedup' }),
    it('snow_sly', 'Snow family, up to something', ['figure'], snowfolk, { mood: 'sly' }),
    it('snow_kid', 'Snow child alone', ['figure'], snowfolk, { mood: 'sly', who: 'kid' }),
    it('snow_far', 'Snow family for rows', ['figure', 'far'], snowfolk, { far: 1 }),
    it('dish', 'Satellite dish', ['moves'], dish),
    it('woodpile', 'Woodpile and axe', ['take', 'moves'], woodpile),
    it('barrow', 'Wheelbarrow', ['moves'], barrow),
    it('washing', 'Washing line, frozen', ['hangs', 'moves'], washing),
    it('washing_walks', 'Washing line, its long johns walk when nobody looks', ['hangs', 'moves', 'reacts'], walkers),
    it('swings_shy', 'Swing set with somebody on it', ['moves', 'by itself', 'reacts'], shy),
    it('chair_hopeful', 'Folding chair that wants to be sat on', ['seat', 'reacts'], hopeful),
    it('inflatable_vain', 'Inflatable Santa, gets up to be the bigger one', ['figure', 'reacts'], vain),
    it('washing_far', 'Washing line, far away', ['far'], washing, { far: 1 }),
    it('swings', 'Swing set', ['moves', 'by itself'], swings),
    it('swings_far', 'Swing set, far away', ['far'], swings, { far: 1 }),
    it('pool', 'Paddling pool, frozen', ['moves', 'ice'], pool),
    it('pool_far', 'Paddling pool, far away', ['far'], pool, { far: 1 }),
    it('tree_out', 'Last year\'s tree', ['tree', 'light', 'rubbish'], oldTree),
    it('chair_guest', 'Folding chair, kept free', ['seat'], chair),
    it('cups', 'Two cups and a candle', ['light', 'take'], cups),
    it('bulbs_path', 'Bulbs along a path', ['light', 'lights'], pathbulbs),
    it('ladder', 'Ladder', ['climb', 'leans'], ladder),
    it('bulb_box', 'Box of tangled bulbs', ['lights', 'take'], bulbbox),
    it('sign_neighbour', 'Sign to the neighbour', ['read'], sign),
    it('postbox', 'Letter box, empty', ['post'], postbox),
    it('postbox_full', 'Letter box, bursting', ['post'], postbox, { full: 1 }),
    it('inflatable_flat', 'Inflatable Santa, gone down', ['figure'], inflatable, { flat: 1 }),
    it('field', 'Untouched snow', ['ground'], field),
    it('prints', 'Boot prints', ['ground'], prints),
    it('slush', 'Trodden path', ['ground'], slush),
    it('pond', 'Pond, somebody lives there', ['park', 'ground', 'reacts'], pond),
    it('pond_long', 'Pond, lies along a road and covers it', ['park', 'ground', 'reacts'], pond, { rx: 4.7, rz: 2.7, face: 1.35 }),
    it('graves', 'Graves of broken decorations, the stones turn', ['lot', 'reacts'], graves),
    it('grave_yours', 'The last grave, a spade digs it', ['lot', 'reacts'], yours),
    it('grave_arch', 'Arch of the cemetery', ['lot', 'edge', 'reacts'], arch),
    it('garage', 'Garage, does not open', ['lot', 'house', 'light', 'reacts'], garage),
    it('car_shy', 'Car that plays a heap of snow', ['lot', 'light', 'reacts'], car),
    it('pond_hungry', 'Pond that swallows him and spits him out', ['park', 'ground', 'reacts'], swallow, { rx: 4.7, rz: 2.7, face: 1.35 }),
    it('snowmen_shifty', 'Two snowmen, never where they were', ['park', 'figure', 'reacts'], shifty),
    it('bandstand_shy', 'Bandstand, the band plays until somebody listens', ['park', 'enter', 'lights', 'reacts'], band),
    it('founder_wants', 'The founder, holds out his hand', ['park', 'figure', 'reacts'], wants),
    it('bandstand', 'Bandstand', ['park', 'enter', 'lights', 'reacts'], bandstand),
    it('founder', 'The founder of the town', ['park', 'figure', 'reacts'], founder),
    it('lawn', 'Snowed lawn to stand on, covers a piece of road', ['ground'], field, { rx: 3.3, rz: 5.2, h: .17, square: .9, floor: 1, seg: 34, lumps: 12, seed: 12 }),
    it('lawn_small', 'Snowed lawn, small', ['ground'], field, { rx: 1.5, rz: 1.3, h: .17, floor: 1, lumps: 5, seed: 13 }),
    it('sitter', 'Bench with somebody on it, or not', ['park', 'figure', 'reacts'], sitter),
    it('kite_tree', 'Bare tree with a kite', ['park', 'tree', 'reacts'], bare, { kite: 1, seed: 5 }),
    it('bare_tree', 'Bare thin tree', ['park', 'tree', 'reacts'], bare, { seed: 8 }),
    it('bare_tree_tall', 'Bare thin tree, tall', ['park', 'tree', 'reacts'], bare, { seed: 3, h: 5.4 }),
    it('slide', 'Slide', ['park', 'reacts'], slide),
    it('seesaw', 'Seesaw, never still', ['park', 'reacts'], seesaw),
    it('cocoa_cart', 'Cocoa cart', ['park', 'reacts', 'light'], cart),
    it('railing', 'Park railing', ['park', 'edge'], railing), it('railing_long', 'Park railing, six in a row', ['park', 'edge'], railing, { run: 6 }),
    it('treeline', 'Dark trees behind everything', ['edge', 'far'], treeline),
    it('treeline_b', 'Dark trees, other ones', ['edge', 'far'], treeline, { seed: 9, n: 9, w: 7.5 }),
    it('rise', 'A rise in the ground', ['ground'], rise),
    it('rise_low', 'A rise in the ground, low and wide', ['ground'], rise, { r: 3, h: .34, seed: 11 }),
    it('cut_tree', 'Tree for sale', ['lot', 'tree', 'reacts'], cut),
    it('cut_tree_b', 'Tree for sale, tall', ['lot', 'tree', 'reacts'], cut, { h: 2.4, seed: 6 }),
    it('cut_tree_c', 'Tree for sale, small, sold', ['lot', 'tree', 'reacts'], cut, { h: 1.6, seed: 9, sold: 1, snow: .3 }),
    it('lot_rail', 'Rail for trees to lean on', ['lot'], rail),
    it('lot_lights', 'Crooked pole with lights', ['lot', 'lights'], lights),
    it('lot_lights_end', 'Two crooked poles with lights', ['lot', 'lights'], lights, { end: 1, seed: 4, dead: [1] }),
    it('lot_trailer', 'Sales trailer, does not like customers', ['lot', 'light', 'reacts'], trailer),
    it('netter', 'Netting machine', ['lot', 'reacts'], netter),
    it('netted_snowman', 'Snowman, netted', ['lot', 'reacts'], netted),
    it('netted_chair', 'Folding chair, netted', ['lot', 'reacts'], netted, { what: 'chair', lying: 1 }),
    it('price_board', 'Price board, comes down', ['lot', 'read', 'reacts'], board),
    it('burn_barrel', 'Burn barrel', ['lot', 'light', 'reacts'], barrel),
    it('tree_gone', 'Where a tree is missing', ['lot', 'ground'], gone),
    it('grump_house', 'The old man, his house', ['feud', 'house', 'light', 'reacts'], grump),
    it('grump_chair', 'The old man, his chair', ['feud', 'sit', 'reacts'], hisChair),
    it('grump_pile', 'What he has confiscated', ['feud', 'reacts'], pile),
    it('grump_signs', 'What he has to say', ['feud', 'read', 'reacts'], signs),
    it('grump_you', 'Sign that means you', ['feud', 'reacts'], you),
    it('grump_square', 'The measured square', ['feud', 'ground', 'reacts'], square),
    it('grump_hose', 'Hose that thinks it is a snake', ['feud', 'reacts'], snake),
    it('grump_bell', 'Bell to ring at people', ['feud', 'reacts'], bell),
    it('meek_house', 'The neighbour, his house', ['feud', 'house', 'light', 'reacts'], meek),
    it('meek_snowman', 'Snowman, safe', ['feud', 'reacts'], safe),
    it('meek_tins', 'Tins on a string', ['feud', 'reacts'], tins),
    it('grump_man', 'The old man himself (in a layout)', ['feud', 'person', 'reacts'], hisMan),
    it('meek_man', 'The neighbour himself (in a layout)', ['feud', 'person', 'reacts'], itsMan),
    it('feud_fence', 'Fence both have built on', ['feud', 'fence', 'reacts'], feud),
    it('yard_front', 'Yard: number 13', ['scene', 'opens'], yard('yard_front')),
    it('yard_trailer', 'Yard: somebody waits', ['scene', 'opens'], yard('yard_trailer')),
    it('yard_bungalow', 'Yard: the lost competition', ['scene', 'opens'], yard('yard_bungalow')),
    it('yard_empty', 'Yard: nobody home', ['scene'], yard('yard_empty')),
    it('snowman_machine', 'Snowman machine, home-made, with a crank', ['park', 'reacts', 'takes a hand'], snowmaker),
    it('parade_float', 'Parade float that never got going', ['street', 'reacts', 'takes a hand'], float),
    it('parade_far', 'Parade float, far away', ['far'], floatFar, { far: 1 }),
    it('finish_ribbon', 'Last year\'s finishing ribbon (five metres before the float)', ['street', 'reacts'], ribbon),
    it('trampoline', 'Trampoline', ['moves', 'throws'], trampoline),
];
for (const [id, from, opt] of PIECES) { const b = items.find(i => i.id === from); items.push({ id, name: `${b.name} (${id.split('_').pop()})`, tags: [...b.tags, 'part of a yard'], build: (P, o) => b.build(P, { ...opt, ...o }) }); }
for (const i of items) if (SAYS[i.id]) i.says = SAYS[i.id];
export default { title: 'Yard', items, sounds };
