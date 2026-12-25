// Whole front yards, told only by things. Each one is a list: name, what, x, z, turn, opt, height. node assets/yard/layouts.mjs writes the same lists to layouts/, where they can be taken apart and moved with a thumb.
// A layout knows no opt, so everything with an opt here is an item of its own as well: the slush of yard_front is yard/slush_front.
// The origin is the middle of the house, +z is the road.
const D = .09, Z = 6;
export const YARDS = {
  // number 13: the washing has got further than it should
  yard_front: [
    ['house', 'houses/narrow', 0, 0], ['gate', 'yard/fence_gate', D, Z], ['fence1', 'yard/fence', D + 2.4, Z], ['fence2', 'yard/fence', D - 2.4, Z],
    ['washing', 'yard/washing_walks', 3.15, 1.75, -.1], ['child', 'yard/snow_kid', -1.75, 3.35, 2.45], ['shovel', 'yard/shovel', 1.25, 4.55, -.35, { blocks: 0 }], ['lost', 'read/lost_snowman', 1.0, 6.75, .15], ['pine', 'yard/pine_far', -2.75, .1, .4],
    ['snow1', 'yard/field', -2.1, 3.9, 0, { rx: 1.45, rz: 1.85, seed: 3, lumps: 5, swells: [[-.5, .4, .5]] }], ['snow2', 'yard/field', 2.55, 3.95, 0, { rx: 1.7, rz: 1.6, seed: 5, lumps: 4, swells: [[.45, .2, .5]] }],
    ['path', 'yard/slush', D, 4.3, 0, { pts: [[0, 2.1], [.12, .6], [-.05, -1.7]] }], ['prints', 'yard/prints', D, 4.3, 0, { pts: [[0, 2], [.12, .6], [-.05, -1.6]], y: .078, c: 0x35594f }],
  ],
  // the trailer: somebody waits here for someone. Two chairs, two cups, a present, a path of lights; one line of prints goes to the road and comes back, again and again
  yard_trailer: [
    ['house', 'houses/trailer', 0, 0], ['cups', 'yard/cups', 2.25, 2.35, .1], ['guest', 'yard/chair_hopeful', 2.95, 2.5, -.2], ['present', 'home/present_round', -.12, 1.62, .4, {}, .41], ['slip', 'read/repair_slip', .72, 2.75, .3],
    ['path', 'yard/slush', -.25, 4.2, 0, { pts: [[.25, 2], [-.1, .5], [0, -1.8]], heaps: 0 }], ['bulbs', 'yard/bulbs_path', -.95, 4.3, 0, { pts: [[-.05, -1.75], [0, -1.05], [-.13, -.35], [.05, .35], [.23, 1.05], [.33, 1.75]], dead: [3] }],
    ['snow1', 'yard/field', -2.75, 4.3, 0, { rx: 1.45, rz: 1.5, seed: 4, lumps: 8, swells: [[-.4, .1, .55], [.35, .5, .4], [.4, -.4, .35]] }], ['snow2', 'yard/field', 2.35, 4.4, 0, { rx: 1.9, rz: 1.45, seed: 9, lumps: 8, swells: [[.55, .35, .55], [.2, .6, .35]] }],
    ['out', 'yard/prints', 1.75, 4.3, 0, { pts: [[0, -1.5], [.25, 0], [-.1, 1.7]] }], ['back', 'yard/prints', 1.3, 4.3, 0, { pts: [[.05, 1.7], [-.12, .2], [.2, -1.5]] }],
    ['wood', 'yard/woodpile', -3.15, 2.75, .35], ['dish', 'yard/dish', 4.05, 3.35, -.5], ['post', 'yard/postbox', .75, 6.0, .1], ['pine', 'yard/pine_far', -4.4, .9, .8, { h: 2.6 }],
  ],
  // the bungalow: the competition with the house next door has been lost
  yard_bungalow: [
    ['house', 'houses/bungalow', 0, 0], ['santa', 'yard/inflatable_vain', -1.75, 5.75, .45], ['ladder', 'yard/ladder', 2.55, 4.85, .06, { h: 3.1, lean: .33 }],
    ['lights1', 'yard/string_tired', 3.6, 4.6, 0, { a: [-.65, 3.0, -.65], b: [.75, .16, .7], sag: .25, n: 5, dead: [0, 2, 3, 4], hooks: 0 }], ['lights2', 'yard/string_tired', 2.1, 4.8, 0, { a: [.2, 3.05, -.82], b: [-.15, .4, .95], sag: .3, n: 4, dead: [1, 2, 3], hooks: 0 }],
    ['box', 'yard/bulb_box', 1.95, 6.0, -.25], ['sign', 'yard/sign_neighbour', 3.65, 6.75, -.12], ['letter', 'read/complaint', -.35, 6.75, -.3],
    ['path', 'yard/slush', .78, 5.9, 0, { pts: [[.05, 1.5], [-.06, .3], [0, -1.3]], w: .42, heaps: 0 }], ['snow1', 'yard/field', -1.95, 5.75, 0, { rx: 2.1, rz: 1.35, seed: 2, lumps: 6, swells: [[-.6, .5, .4], [.55, .55, .4]] }], ['snow2', 'yard/field', 3.1, 5.75, 0, { rx: 1.7, rz: 1.4, seed: 8, lumps: 5, swells: [[-.3, .55, .4], [.6, -.5, .35]] }],
    ['prints', 'yard/prints', 3.0, 5.9, 0, { pts: [[-.4, -.75], [.1, 0], [.55, .7]] }],
  ],
  // the empty house: nobody has walked to the door this winter. Somebody small came through the gap in the fence, and is still on the swing
  yard_empty: [
    ['house', 'houses/narrow_night', 0, 0], ['snow', 'yard/field', 1.55, 3.85, 0, { rx: 4.3, rz: 1.95, seed: 6, seg: 36, lumps: 6, swells: [[-.55, .45, .6], [-.2, .1, .45], [.1, .62, .4]] }], ['swings', 'yard/swings_shy', 3.1, 2.75, -.05],
    ['gate', 'yard/fence_gate', D, Z], ['fence1', 'yard/fence', D + 2.4, Z], ['gap', 'yard/fence_broken', D + 4.8, Z], ['prints', 'yard/prints', 4.5, 6.1, 0, { pts: [[.75, 1.1], [.42, .1], [-.2, -.95]], s: .6, y: .06 }],
    ['post', 'yard/postbox_full', -.95, 6.45, .15], ['paper', 'finds/newspaper', -.3, 6.95, 1.4], ['paper2', 'read/news_shop', 1.05, 6.85, .25],
    ['tree', 'yard/tree', -2.6, 2.3, .5],
  ],
};
export const yard = id => P => { for (const [n, what, x, z, a = 0, opt = {}, y = 0] of YARDS[id]) P.put(n, what, { at: [x, y, z], rot: [0, a, 0], opt }); P.spot('gate', [D, 0, 7]); };
// the things with an opt, as items: [id, what they are made from, opt]. Name of such an item: what it is, then the yard (and 2 for the second of its kind)
const own = t => t[5] && Object.keys(t[5]).length;
export const itemOf = (y, t) => { if (!own(t)) return t[1]; const same = YARDS[y].filter(q => own(q) && q[1] === t[1]), n = same.indexOf(t); return `${t[1]}_${y.slice(5)}${n ? n + 1 : ''}`; };
export const PIECES = Object.entries(YARDS).flatMap(([y, L]) => L.filter(own).map(t => [itemOf(y, t).split('/')[1], t[1].split('/')[1], t[5]]));

// THE LITTLE PARK behind the houses: single things only, [what, x, z, degrees, percent, height]. The road runs into it and ends at the pond.
export const PARK = [
  ['yard/pond_hungry', -.55, -8.7, 270, 100, .02], ['yard/bandstand_shy', -.5, -18, 0, 100, .12], ['yard/lawn', -.55, -17.6, 0, 100], ['yard/lawn_small', -3.2, -13.3, 90, 118, .03], ['yard/lawn_small', 2.1, -13.3, 90, 118, .03], ['yard/founder_wants', 4.2, -3.2, 335, 100], ['yard/sitter', -6.6, -7.6, 70, 100],
  ['yard/cocoa_cart', -5.1, -1.3, 62, 100], ['read/concert', -2.9, -14.6, 12, 100], ['read/news_bench', 4.45, -8.2, 300, 100], ['yard/slide', 9.2, -9.4, 300, 100], ['yard/snowmen_shifty', 8.2, -7.4, 0, 100], ['yard/seesaw', 7.6, -5.2, 12, 100], ['yard/rise', 6.6, -14.4, 0, 100], ['yard/kite_tree', 6.6, -14.4, 0, 110, .4], ['yard/rise_low', -8.4, -13.0, 40, 100], ['yard/bare_tree', -8.7, -13.2, 40, 105, .26], ['yard/bare_tree_tall', 7.6, -19.4, 0, 100], ['yard/rise_low', 9.8, -1.0, 0, 90], ['yard/bare_tree', 9.9, -1.0, 200, 95, .24],
  ['street/lamp', -3.95, -3.2, 90, 100], ['street/lamp_ill', 3.3, -14.6, 250, 100], ['street/lamp_far', -4.6, -15.6, 60, 100], ['street/bench_red', 5.5, -9.0, 285, 100],
  ['yard/railing', -11, -22.2, 0, 100], ['yard/railing', -7, -22.2, 0, 100], ['yard/railing', -3, -22.2, 0, 100], ['yard/railing', 1, -22.2, 0, 100], ['yard/railing', 5, -22.2, 0, 100], ['yard/railing', 9, -22.2, 0, 100],
  ['yard/treeline', -9.2, -25.2, 0, 100], ['yard/treeline_b', -1.2, -25.8, 0, 105], ['yard/treeline', 6.8, -25.2, 180, 100], ['yard/treeline_b', -14.6, -17.6, 90, 100], ['yard/treeline_b', 14.0, -17.4, 270, 100], ['yard/treeline_b', 14.4, -7.6, 90, 95], ['yard/treeline_b', -14.8, -8.2, 270, 95],
  ['yard/pine_far', -10.9, -18.6, 0, 120], ['yard/pine_far', -11.4, -7.2, 150, 105], ['yard/pine_far', 11.2, -13.0, 220, 115],
  ['yard/prints', -5.6, -3.6, 25, 100],
];
// THE TREE LOT on the empty corner: the trees left of the road, the machine and what it has done to the right
const R3 = (x, z, a) => [['yard/lot_rail', x, z, 90, 100]].concat([['cut_tree', -1.45, a], ['cut_tree_b', 0, a], ['cut_tree_c', 1.4, a], ['cut_tree', -.7, -a], ['cut_tree_c', .8, -a]].map(([k, d, s], i) => ['yard/' + k, x + s * .52, z + d, s > 0 ? 90 : 270, [100, 95, 105, 90, 110][i]]));
export const LOT = [
  ...R3(-6.2, -9.4, 1), ...R3(-6.2, -14.6, -1).filter((_, i) => i < 2 || i === 3), ...R3(-9.4, -9.4, -1), ...R3(-9.4, -14.6, 1),
  ['yard/tree_gone', -6.75, -14.6, 180, 100],
  ['yard/lot_trailer', -9.6, -2.6, 38, 100], ['read/fridge_note', -8.465, -2.414, 38, 100, -.08], ['yard/burn_barrel', -6.3, -3.9, 0, 100], ['yard/price_board', -4.6, .3, 32, 115], ['yard/chair_guest', -7.5, -3.6, 80, 100],
  ['yard/lot_lights_end', -4.05, -1.6, 90, 100], ['yard/lot_lights_end', -4.05, -9.2, 90, 100], ['yard/lot_lights_end', -4.2, -6.7, 180, 105], ['yard/lot_lights_end', -12.2, -6.6, 90, 100], ['yard/lot_lights_end', -13.9, -17.7, 0, 100], ['yard/lot_lights_end', 3.4, -9.9, 90, 100],
  ['street/trees', 6.4, -3.4, 300, 100], ['yard/netter', 6.2, -9.0, 340, 100], ['yard/netted_snowman', 9.6, -8.2, 330, 100], ['yard/netted_chair', 8.7, -11.0, 20, 100], ['street/tree_stack', 9.9, -4.9, 300, 100], ['cars/pickup', 6.6, -15.6, 200, 100],
  ['yard/treeline', -9.2, -23.6, 0, 100], ['yard/treeline_b', -14.6, -12, 90, 100], ['yard/treeline', 7.0, -23.8, 180, 100], ['yard/treeline_b', 14, -11, 270, 100], ['yard/treeline_b', -1.2, -26, 0, 105], ['yard/treeline_b', -14.8, -2.8, 270, 100], ['yard/treeline', 14.6, -2, 90, 95], ['yard/pine_far', -11.6, -20.4, 30, 115], ['yard/snow_far', 9.4, .2, 200, 100], ['yard/fence_broken', 3.4, .6, 270, 100],
];
// THE FEUD: the old man (the near house) and his neighbour, side by side left of the road, the fence between them. ry(x, z) = a place in a yard seen from its own house, front to the road
const plot = (cx, cz) => (what, x, z, a = 0, s = 100, y = 0) => [what, +(cx + z).toFixed(2), +(cz - x).toFixed(2), (90 + a + 360) % 360, s, y], G = plot(-9.5, -4.4), M = plot(-9.5, -14.2);
export const FEUD = [
  G('yard/grump_house', 0, 0), G('yard/grump_man', 0, 0), G('yard/grump_chair', 1.75, .72, 0, 100, .36), G('yard/grump_bell', -.72, 1.3, 15, 100, .36), G('yard/grump_pile', -2.35, 3.05, 20), G('yard/grump_square', 1.95, 4.05), G('yard/grump_you', .35, 4.75, 0), G('yard/grump_hose', 3.55, 2.5, 10), G('yard/grump_signs', -1.15, 5.35, -8), G('yard/slush', -.35, 3.9, 0),
  ['yard/feud_fence', -6.6, -9.3, 0, 100], ['read/agreement', -4.3, -9.2, 90, 100],
  M('yard/meek_house', 0, 0), M('yard/meek_man', 0, 0), M('yard/meek_snowman', 2.55, 3.35, 0), M('yard/meek_tins', 0, 2.95, 0, 95), M('yard/postbox_full', 1.35, 5.45, 10), M('yard/fence_gate', 0, 5.0, 0), M('yard/fence', 2.4, 5.0, 0), M('yard/fence', -2.4, 5.0, 0), M('yard/slush', 0, 3.6, 0),
  ['cars/camper', -10.2, -19.7, 90, 100], ['yard/prints', -7.0, -19.4, 200, 90], ['houses/narrow_far', 9.0, -15.6, 270, 100], ['yard/pine_far', 6.4, -7.2, 20, 120], ['yard/pine_far', -11.3, -9.6, 0, 125], ['yard/pine_far', -5.9, -18.5, 80, 110],
  ['yard/treeline', -9.0, -29.0, 0, 115], ['yard/treeline_b', -.6, -28.6, 0, 110], ['yard/treeline', 6.8, -25.0, 180, 100], ['yard/treeline_b', -15.4, -9.2, 270, 110], ['yard/treeline_b', -15.4, -.8, 270, 100],
];
// TWO HALF PIECES for the gaps along the roads: 13 m of road, everything left of it. Written like the feud: seen from the road, x to the right, z towards it
const C = plot(-8.6, -9);
export const GRAVES = [
  C('yard/graves', 0, 0), C('yard/grave_yours', 2.75, -.4, -8), C('yard/grave_arch', .55, 4.5), C('yard/railing', -2.55, 4.5), C('yard/railing', -5.3, 4.5, 0, 60), C('yard/railing', 3.7, 4.5), C('yard/fence_post', 5.9, 4.5),
  C('yard/slush', .5, 3.0), C('yard/bare_tree', 5.2, -2.9, 40, 105), C('yard/wreath_tired', -.47, 4.6, 0, 60), C('yard/shovel', 5.0, 2.7, -40, 90), C('read/manual', 1.3, 1.9, -15), C('yard/pine_far', -5.9, -4.1, 30, 105), C('street/lamp_ill', -5.5, 2.6, 140), C('yard/treeline_b', 0, -4.9),
];
export const GARAGE = [
  C('yard/garage', -.7, -.6, 3), C('yard/car_shy', -2.75, 2.3, 9), C('yard/ladder', 2.2, -1.6, 90), C('yard/burn_barrel', 2.9, 1.2), C('yard/sled_broken', 4.6, -.7, 60), C('read/ticket', 4.1, .5, 10), C('yard/cut_tree_c', 4.9, 1.8, 200), C('yard/fence_broken', 4.0, 4.4), C('yard/pine_far', 4.9, -3.4, 0, 110), C('yard/hedge_far', -5.6, 1.6, 90), C('yard/slush', .9, 3.0), C('yard/treeline', 0, -4.9),
];
