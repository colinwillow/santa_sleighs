// Whole front yards, told only by things. Each one is a list: name, what, x, z, turn, opt, height. node assets/yard/layouts.mjs writes the same lists to layouts/, where they can be taken apart and moved with a thumb.
// A layout knows no opt, so everything with an opt here is an item of its own as well: the slush of yard_front is yard/slush_front.
// The origin is the middle of the house, +z is the road.
const D = .09, Z = 6;
export const YARDS = {
  // number 13: the washing has got further than it should
  yard_front: [
    ['house', 'houses/narrow', 0, 0], ['gate', 'yard/fence_gate', D, Z], ['fence1', 'yard/fence', D + 2.4, Z], ['fence2', 'yard/fence', D - 2.4, Z],
    ['washing', 'yard/washing', 3.15, 1.75, -.1], ['child', 'yard/snow_kid', -1.75, 3.35, 2.45], ['shovel', 'yard/shovel', 1.25, 4.55, -.35, { blocks: 0 }], ['pine', 'yard/pine_far', -2.75, .1, .4],
    ['snow1', 'yard/field', -2.1, 3.9, 0, { rx: 1.45, rz: 1.85, seed: 3, lumps: 5, swells: [[-.5, .4, .5]] }], ['snow2', 'yard/field', 2.55, 3.95, 0, { rx: 1.7, rz: 1.6, seed: 5, lumps: 4, swells: [[.45, .2, .5]] }],
    ['path', 'yard/slush', D, 4.3, 0, { pts: [[0, 2.1], [.12, .6], [-.05, -1.7]] }], ['prints', 'yard/prints', D, 4.3, 0, { pts: [[0, 2], [.12, .6], [-.05, -1.6]], y: .078, c: 0x35594f }],
  ],
  // the trailer: somebody waits here for someone. Two chairs, two cups, a present, a path of lights; one line of prints goes to the road and comes back, again and again
  yard_trailer: [
    ['house', 'houses/trailer', 0, 0], ['cups', 'yard/cups', 2.25, 2.35, .1], ['guest', 'yard/chair_guest', 2.95, 2.5, -.2], ['present', 'home/present_round', -.12, 1.62, .4, {}, .41],
    ['path', 'yard/slush', -.25, 4.2, 0, { pts: [[.25, 2], [-.1, .5], [0, -1.8]], heaps: 0 }], ['bulbs', 'yard/bulbs_path', -.95, 4.3, 0, { pts: [[-.05, -1.75], [0, -1.05], [-.13, -.35], [.05, .35], [.23, 1.05], [.33, 1.75]], dead: [3] }],
    ['snow1', 'yard/field', -2.75, 4.3, 0, { rx: 1.45, rz: 1.5, seed: 4, lumps: 8, swells: [[-.4, .1, .55], [.35, .5, .4], [.4, -.4, .35]] }], ['snow2', 'yard/field', 2.35, 4.4, 0, { rx: 1.9, rz: 1.45, seed: 9, lumps: 8, swells: [[.55, .35, .55], [.2, .6, .35]] }],
    ['out', 'yard/prints', 1.75, 4.3, 0, { pts: [[0, -1.5], [.25, 0], [-.1, 1.7]] }], ['back', 'yard/prints', 1.3, 4.3, 0, { pts: [[.05, 1.7], [-.12, .2], [.2, -1.5]] }],
    ['wood', 'yard/woodpile', -3.15, 2.75, .35], ['dish', 'yard/dish', 4.05, 3.35, -.5], ['post', 'yard/postbox', .75, 6.0, .1], ['pine', 'yard/pine_far', -4.4, .9, .8, { h: 2.6 }],
  ],
  // the bungalow: the competition with the house next door has been lost
  yard_bungalow: [
    ['house', 'houses/bungalow', 0, 0], ['santa', 'yard/inflatable_flat', -1.75, 5.75, .45], ['ladder', 'yard/ladder', 2.55, 4.85, .06, { h: 3.1, lean: .33 }],
    ['lights1', 'yard/string_tired', 3.6, 4.6, 0, { a: [-.65, 3.0, -.65], b: [.75, .16, .7], sag: .25, n: 5, dead: [0, 2, 3, 4], hooks: 0 }], ['lights2', 'yard/string_tired', 2.1, 4.8, 0, { a: [.2, 3.05, -.82], b: [-.15, .4, .95], sag: .3, n: 4, dead: [1, 2, 3], hooks: 0 }],
    ['box', 'yard/bulb_box', 1.95, 6.0, -.25], ['sign', 'yard/sign_neighbour', 3.65, 6.75, -.12],
    ['path', 'yard/slush', .78, 5.9, 0, { pts: [[.05, 1.5], [-.06, .3], [0, -1.3]], w: .42, heaps: 0 }], ['snow1', 'yard/field', -1.95, 5.75, 0, { rx: 2.1, rz: 1.35, seed: 2, lumps: 6, swells: [[-.6, .5, .4], [.55, .55, .4]] }], ['snow2', 'yard/field', 3.1, 5.75, 0, { rx: 1.7, rz: 1.4, seed: 8, lumps: 5, swells: [[-.3, .55, .4], [.6, -.5, .35]] }],
    ['prints', 'yard/prints', 3.0, 5.9, 0, { pts: [[-.4, -.75], [.1, 0], [.55, .7]] }],
  ],
  // the empty house: nobody has walked to the door this winter. Somebody small came through the gap in the fence, and is still on the swing
  yard_empty: [
    ['house', 'houses/narrow_night', 0, 0], ['snow', 'yard/field', 1.55, 3.85, 0, { rx: 4.3, rz: 1.95, seed: 6, seg: 36, lumps: 6, swells: [[-.55, .45, .6], [-.2, .1, .45], [.1, .62, .4]] }], ['swings', 'yard/swings', 3.1, 2.75, -.05],
    ['gate', 'yard/fence_gate', D, Z], ['fence1', 'yard/fence', D + 2.4, Z], ['gap', 'yard/fence_broken', D + 4.8, Z], ['prints', 'yard/prints', 4.5, 6.1, 0, { pts: [[.75, 1.1], [.42, .1], [-.2, -.95]], s: .6, y: .06 }],
    ['post', 'yard/postbox_full', -.95, 6.45, .15], ['paper', 'finds/newspaper', -.3, 6.95, 1.4],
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
  ['yard/pond', -.6, -9.2, 0, 100, .02], ['yard/bandstand', -.5, -18, 0, 100, .12], ['yard/lawn', -.55, -16.9, 0, 100], ['yard/founder', 3.7, -3.4, 335, 100], ['yard/sitter', -6.6, -7.6, 70, 100],
  ['yard/cocoa_cart', -4.9, -1.3, 62, 100], ['yard/slide', 9.2, -9.4, 300, 100], ['yard/seesaw', 7.3, -5.4, 12, 100], ['yard/kite_tree', 5.6, -13.2, 0, 110], ['yard/bare_tree', -8.6, -12.6, 40, 105], ['yard/bare_tree_tall', 7.2, -18.8, 0, 100], ['yard/bare_tree', 9.9, -1.2, 200, 95],
  ['street/lamp', -3.75, -4.6, 90, 100], ['street/lamp_ill', 3.4, -13.9, 250, 100], ['street/lamp', -5.2, -15.4, 60, 100], ['street/bin_open', -6.2, -4.9, 70, 100], ['street/bench_red', 5.3, -8.6, 285, 100],
  ['yard/pine_far', -10.8, -17.6, 0, 125], ['yard/pine_far', -8.4, -20.8, 80, 105], ['yard/pine_far', -11.6, -8.4, 150, 110], ['yard/pine_far', 10.9, -14.8, 220, 125], ['yard/pine_far', 4.4, -21.6, 300, 95], ['yard/pine_far', -11.2, -2.2, 20, 90], ['yard/pine_far', 11.4, -20.4, 130, 110],
  ['yard/snow_far', 6.0, .6, 200, 100], ['yard/prints', -5.6, -3.2, 25, 100], ['yard/prints', 6.0, -6.9, 60, 90],
];
