// Whole front yards, told only by things. Each one is a list: name, what, x, z, turn, opt, height. The same lists are saved as layouts, so they can be taken apart and moved about.
// The origin is the middle of the house, +z is the road.
const D = .09, Z = 6;
export const YARDS = {
  // number 13: the washing has got further than it should
  yard_front: [
    ['house', 'houses/narrow', 0, 0], ['gate', 'yard/fence_gate', D, Z], ['fence1', 'yard/fence', D + 2.4, Z], ['fence2', 'yard/fence', D - 2.4, Z],
    ['washing', 'yard/washing', 3.15, 1.75, -.1], ['child', 'yard/snow_kid', -1.75, 3.35, 2.45], ['shovel', 'yard/shovel', 1.25, 4.55, -.35, { blocks: 0 }], ['pine', 'yard/pine_far', -2.75, .1, .4],
    ['snow1', 'yard/snow_field', -2.1, 3.9, 0, { rx: 1.45, rz: 1.85, seed: 3, lumps: 5, swells: [[-.5, .4, .5]] }], ['snow2', 'yard/snow_field', 2.55, 3.95, 0, { rx: 1.7, rz: 1.6, seed: 5, lumps: 4, swells: [[.45, .2, .5]] }],
    ['path', 'yard/path_slush', D, 4.3, 0, { pts: [[0, 2.1], [.12, .6], [-.05, -1.7]] }], ['prints', 'yard/prints', D, 4.3, 0, { pts: [[0, 2], [.12, .6], [-.05, -1.6]], y: .078, c: 0x35594f }],
  ],
  // the trailer: somebody waits here for someone. Two chairs, two cups, a present, a path of lights; one line of prints goes to the road and comes back, again and again
  yard_trailer: [
    ['house', 'houses/trailer', 0, 0], ['cups', 'yard/cups', 2.25, 2.35, .1], ['guest', 'yard/chair_guest', 2.95, 2.5, -.2], ['present', 'home/present_round', -.12, 1.62, .4, {}, .41],
    ['path', 'yard/path_slush', -.25, 4.2, 0, { pts: [[.25, 2], [-.1, .5], [0, -1.8]], heaps: 0 }], ['bulbs', 'yard/path_bulbs', 0, 0, 0, { pts: [[-1.0, 2.55], [-.95, 3.25], [-1.08, 3.95], [-.9, 4.65], [-.72, 5.35], [-.62, 6.05]], dead: [3] }],
    ['snow1', 'yard/snow_field', -2.75, 4.3, 0, { rx: 1.45, rz: 1.5, seed: 4, lumps: 8, swells: [[-.4, .1, .55], [.35, .5, .4], [.4, -.4, .35]] }], ['snow2', 'yard/snow_field', 2.35, 4.4, 0, { rx: 1.9, rz: 1.45, seed: 9, lumps: 8, swells: [[.55, .35, .55], [.2, .6, .35]] }],
    ['out', 'yard/prints', 1.75, 4.3, 0, { pts: [[0, -1.5], [.25, 0], [-.1, 1.7]] }], ['back', 'yard/prints', 1.3, 4.3, 0, { pts: [[.05, 1.7], [-.12, .2], [.2, -1.5]] }],
    ['wood', 'yard/woodpile', -3.15, 2.75, .35], ['dish', 'yard/dish', 4.05, 3.35, -.5], ['post', 'yard/postbox', .75, 6.0, .1], ['pine', 'yard/pine_far', -4.4, .9, .8, { h: 2.6 }],
  ],
  // the bungalow: the competition with the house next door has been lost
  yard_bungalow: [
    ['house', 'houses/bungalow', 0, 0], ['santa', 'yard/inflatable_flat', -1.75, 5.75, .45], ['ladder', 'yard/ladder', 2.55, 4.85, .06, { h: 3.1, lean: .33 }],
    ['lights1', 'yard/string_tired', 0, 0, 0, { a: [2.95, 3.0, 3.95], b: [4.35, .16, 5.3], sag: .25, n: 5, dead: [0, 2, 3, 4], hooks: 0 }], ['lights2', 'yard/string_tired', 0, 0, 0, { a: [2.3, 3.05, 3.98], b: [1.95, .4, 5.75], sag: .3, n: 4, dead: [1, 2, 3], hooks: 0 }],
    ['box', 'yard/bulb_box', 1.95, 6.0, -.25], ['sign', 'yard/sign_neighbour', 3.65, 6.75, -.12],
    ['path', 'yard/path_slush', .78, 5.9, 0, { pts: [[.05, 1.5], [-.06, .3], [0, -1.3]], w: .42, heaps: 0 }], ['snow1', 'yard/snow_field', -1.95, 5.75, 0, { rx: 2.1, rz: 1.35, seed: 2, lumps: 6, swells: [[-.6, .5, .4], [.55, .55, .4]] }], ['snow2', 'yard/snow_field', 3.1, 5.75, 0, { rx: 1.7, rz: 1.4, seed: 8, lumps: 5, swells: [[-.3, .55, .4], [.6, -.5, .35]] }],
    ['prints', 'yard/prints', 3.0, 5.9, 0, { pts: [[-.4, -.75], [.1, 0], [.55, .7]] }],
  ],
  // the empty house: nobody has walked to the door this winter. Somebody small came through the gap in the fence, and is still on the swing
  yard_empty: [
    ['house', 'houses/narrow_night', 0, 0], ['snow', 'yard/snow_field', 1.55, 3.85, 0, { rx: 4.3, rz: 1.95, seed: 6, seg: 40, lumps: 8, swells: [[-.55, .45, .6], [-.2, .1, .45], [.1, .62, .4]] }], ['swings', 'yard/swings', 3.1, 2.75, -.05],
    ['gate', 'yard/fence_gate', D, Z], ['fence1', 'yard/fence', D + 2.4, Z], ['gap', 'yard/fence_broken', D + 4.8, Z], ['prints', 'yard/prints', 4.5, 6.1, 0, { pts: [[.75, 1.1], [.42, .1], [-.2, -.95]], s: .6, y: .06 }],
    ['post', 'yard/postbox_full', -.95, 6.45, .15], ['paper1', 'finds/newspaper', .3, 1.75, .5, {}, .46], ['paper2', 'finds/newspaper', -.55, 5.2, 1.4, {}, .07], ['paper3', 'finds/newspaper', .65, 4.4, 2.3, {}, .07],
    ['tree', 'yard/tree', -2.6, 2.3, .5],
  ],
};
export const yard = id => P => { for (const [n, what, x, z, a = 0, opt = {}, y = 0] of YARDS[id]) P.put(n, what, { at: [x, y, z], rot: [0, a, 0], opt }); P.spot('gate', [D, 0, 7]); };
