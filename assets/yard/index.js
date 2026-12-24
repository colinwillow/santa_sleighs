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
import { sitter, bare, slide, seesaw, cart } from './park2.js';
import { yard, PIECES } from './yards.js';
import { chair, cups, pathbulbs, ladder, bulbbox, sign, postbox, field, prints, slush } from './small.js';
import { washing, swings, pool, oldTree, trampoline } from './play.js';
const it = (id, name, tags, build, opt = {}) => ({ id, name, tags: ['yard', ...tags], build: (P, o) => build(P, { ...opt, ...o }) });
const items = [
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
    it('yard_front', 'Yard: number 13', ['scene', 'opens'], yard('yard_front')),
    it('yard_trailer', 'Yard: somebody waits', ['scene', 'opens'], yard('yard_trailer')),
    it('yard_bungalow', 'Yard: the lost competition', ['scene', 'opens'], yard('yard_bungalow')),
    it('yard_empty', 'Yard: nobody home', ['scene'], yard('yard_empty')),
    it('trampoline', 'Trampoline', ['moves', 'throws'], trampoline),
];
for (const [id, from, opt] of PIECES) { const b = items.find(i => i.id === from); items.push({ id, name: `${b.name} (${id.split('_').pop()})`, tags: [...b.tags, 'part of a yard'], build: (P, o) => b.build(P, { ...opt, ...o }) }); }
export default { title: 'Yard', items };
