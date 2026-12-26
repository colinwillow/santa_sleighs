// What a hand has to know about a thing, and nothing else: numbers, no code per thing (docs/TOUCH.md).
//   grips: [{ kind, at, axis | n, r, hand }]   in the thing's own axes, metres
//     kind   bottle bar knob ring box edge flat pinch block: how the fingers lie (FINGERS below, hand.js)
//     at     the middle of what lies in the hand
//     axis   what runs through the fist, thumb side up: bottle, bar, block. The hand may go round it as the forearm likes
//     n      where the palm looks: box, edge, flat, pinch. The hand may turn about it as the forearm likes
//     r      half as thick as what the fingers go round, a number or [[half, height], ...] from the foot up
//     hand   'Right' | 'Left' for a grip that belongs to one hand; two grips with hand = he takes it with both
//   weight  0 a cookie .. 1 all he can lift: how late it comes, how far he dips, how slowly it goes
//   size    half its width, its height, half its depth
export const THINGS = {
  bottle: { weight: .25, carry: 'up', size: [.05, .27, .05], grips: [{ kind: 'bottle', at: [0, .102, 0], axis: [0, 1, 0], r: .05 }], sound: ['th_glass', 'th_glass_down'] },
  tin: { weight: .3, size: [.056, .20, .056], grips: [{ kind: 'bottle', at: [0, .102, 0], axis: [0, 1, 0], r: .057 }], sound: ['th_tin', 'th_tin_down'] },
  present: { weight: .2, size: [.080, .18, .080], grips: [{ kind: 'block', at: [0, .092, 0], axis: [0, 1, 0], r: .094 }], sound: ['th_paper', 'th_box_down'] },
  book: { weight: .25, size: [.024, .215, .075], grips: [{ kind: 'block', at: [0, .10, .035], axis: [0, 1, 0], r: .036 }], sound: ['th_paper', 'th_box_down'] },
  cookie: { weight: 0, size: [.07, .016, .07], grips: [{ kind: 'pinch', at: [0, .018, .016], n: [0, -1, 0], r: .008 }], sound: ['th_cookie', 'th_cookie'] },
  box: { weight: .7, size: [.17, .19, .12], grips: [{ kind: 'box', at: [.176, .102, .015], n: [-1, 0, 0], r: 0, hand: 'Right' }, { kind: 'box', at: [-.176, .102, .015], n: [1, 0, 0], r: 0, hand: 'Left' }], sound: ['th_box', 'th_box_down'] },
};
// how far each joint of a finger is bent (index .. little finger alike), how much more the outer ones; the thumb's two joints: how much towards the thumb side, along the fingers, out of the palm
export const FINGERS = {
  open: { bend: [.10, .16, .12], fan: .04, thumb: [[.80, .55, .25], [.60, .75, .20]] },
  box: { bend: [-.02, .02, .02], fan: .05, thumb: [[.85, .50, .10], [.80, .60, .05]] },
  flat: { bend: [.06, .10, .06], fan: .03, thumb: [[.80, .60, .05], [.70, .70, .02]] },
  edge: { bend: [.75, 1.00, .55], fan: .03, thumb: [[.45, .60, .65], [.20, .85, .45]] },
  knob: { bend: [.62, .72, .55], fan: .05, thumb: [[.55, .45, .70], [.10, .60, .80]] },
  pinch: { bend: [.24, .50, .44], fan: .06, thumb: [[-.10, .84, .54], [-.15, .96, .24]] },
  // only the thumb of these; the fingers are laid on the thing itself (bottle, bar, block)
  block: { bend: [0, 0, 0], fan: 0, thumb: [[.02, .42, .90], [-.45, .45, .77]] },
  round: { bend: [0, 0, 0], fan: 0, thumb: [[.42, .30, .86], [.02, .74, .68]] },
};
// four heights, by how high the hand goes against his hip. belly = the nearest he may stand to the front edge (metres from the middle of his feet), like = how far in front of his feet he likes the thing best
export const HEIGHT = { floor: { slow: 1.35, to: .55, belly: .70, like: .94 }, waist: { to: 1.27, belly: .45, like: .70 }, chest: { to: 1.80, belly: .45, like: .72 }, over: { to: 9, belly: .43, like: .74 } };
export const HIP = .70, SIDE = .20;
// seconds
export const TIME = { look: .20, turn: .20, reach: .62, close: .13, pull: .40, down: .42, see: .2, put: .70, open: .14, back: .50 };
// a thing in one hand and in both: in front of his chest bone, metres to the side of the hand, up, forward
export const KEEP = { up: [.17, .95, .43], both: [0, .84, .37] };

// ---- things that stay where they are and move in his hand: grips in the moving part's own axes. swing: which way and how far it turns, weight: seconds it takes to come, stick: seconds it does not come at all
export const HANDLES = {
  lever: { weight: .26, size: [.05, .30, .05], grips: [{ kind: 'knob', at: [0, .27, 0], n: [0, -1, 0], r: .050 }], swing: { axis: 'x', to: 1.0 }, stick: .30, lean: .20, home: .46 },
  // a refrigerator's door: a bow one can put a fist round. h = how high the refrigerator is
  fridge: h => ({ weight: .50, size: [.04, .02, .04], grips: [{ kind: 'bar', at: [.695, h * .64, .135], axis: [0, 1, 0], r: .020 }], swing: { axis: 'y', to: 1.52 }, stick: .30, lean: .26, home: .40 }),
};
// a bottle out of the refrigerator (garage/fit.js, flask 1.25 as large)
THINGS.milk = { weight: .12, carry: 'up', size: [.0625, .31, .0625], grips: [{ kind: 'bottle', at: [0, .115, 0], axis: [0, 1, 0], r: .0625 }] };
