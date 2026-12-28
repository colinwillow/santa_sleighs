// What a hand has to know about a thing, and nothing else: numbers, no code per thing (docs/TOUCH.md).
//   grips: [{ kind, at, axis | n, r, hand }]   in the thing's own axes, metres
//     kind   round (bottle, handle), ball (knob), can, pinch, book, flat, palm: how the fingers lie is worked out in pieces/corner/santa/fist.js, nothing of it here
//     shape.x  where the middle of a box lies across, 0 if not said (the brim of a hat: assets/garage/hats.js)
//     at     the point he takes it by. round, ball, can: its middle. pinch: on its upper side. flat, palm: on its skin
//     axis   what runs through the fist, thumb side up: round, can. The hand may go round it as the forearm likes
//     n      where the palm looks: flat, palm, pinch, book. The hand may turn about it as the forearm likes. mirror: the other way round for the left hand
//     shape  what the fingers stop at: { can: [half, from, to] } or { box: [half x, from y, to y, half z] }
//     r      half as thick as what the fingers go round, a number or [[half, height], ...] from the foot up
//     hand   'Right' | 'Left' for a grip that belongs to one hand; two grips with hand = he takes it with both
//   hang    he has it by its neck: carried, it hangs between thumb and fingers
//   weight  0 a cookie .. 1 all he can lift: how late it comes, how far he dips, how slowly it goes
//   size    half its width, its height, half its depth
// the milk bottle of the fridge, 1.25 times as large (garage/fit.js flask)
const BOTTLE = [[.059, 0], [.065, .110], [.065, .160], [.058, .182], [.034, .245], [.033, .278], [.040, .285], [.055, .295], [.055, .322], [.050, .330]];
export const THINGS = {
  bottle: { weight: .25, carry: 'up', size: [.065, .330, .065], grips: [{ kind: 'round', at: [0, .098, 0], axis: [0, 1, 0], r: BOTTLE, top: .330 }], sound: ['th_glass', 'th_glass_down'] },
  // the same by its neck: on the way down it swings under his hand and hangs there
  neck: { weight: .25, hang: true, size: [.065, .330, .065], grips: [{ kind: 'round', at: [0, .262, 0], axis: [0, 1, 0], r: BOTTLE, top: .330 }], sound: ['th_glass', 'th_glass_down'] },
  tin: { weight: .3, size: [.080, .19, .080], grips: [{ kind: 'can', at: [0, .097, 0], axis: [0, 1, 0], r: .081, shape: { can: [.081, 0, .19] } }], sound: ['th_tin', 'th_tin_down'] },
  present: { weight: .2, size: [.094, .17, .094], grips: [{ kind: 'palm', at: [0, .158, .012], n: [0, -1, 0], r: 0, shape: { box: [.093, 0, .147, .093] } }], sound: ['th_paper', 'th_box_down'] },
  book: { weight: .25, size: [.024, .215, .075], grips: [{ kind: 'book', at: [0, .115, 0], n: [-1, 0, 0], mirror: true, r: .025, shape: { box: [.025, 0, .215, .076] } }], sound: ['th_paper', 'th_box_down'] },
  cookie: { weight: 0, size: [.07, .016, .07], grips: [{ kind: 'pinch', at: [0, .017, .036], n: [0, -1, 0], r: .008, shape: { can: [.067, 0, .017] } }], sound: ['th_cookie', 'th_cookie'] },
  box: { weight: .7, size: [.17, .19, .12], grips: [{ kind: 'flat', at: [.169, .102, .015], n: [-1, 0, 0], r: 0, hand: 'Right', shape: { box: [.169, 0, .188, .119] } }, { kind: 'flat', at: [-.169, .102, .015], n: [1, 0, 0], r: 0, hand: 'Left', shape: { box: [.169, 0, .188, .119] } }], sound: ['th_box', 'th_box_down'] },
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
  lever: { weight: .26, size: [.05, .30, .05], grips: [{ kind: 'ball', at: [0, .27, 0], n: [0, -1, 0], r: .050 }], swing: { axis: 'x', to: 1.0 }, stick: .30, lean: .20, home: .46 },
  // a refrigerator's door: a bow one can put a fist round. h = how high the refrigerator is
  fridge: h => ({ weight: .50, size: [.04, .02, .04], grips: [{ kind: 'round', at: [.695, h * .64, .135], axis: [0, 1, 0], r: .020 }], swing: { axis: 'y', to: 1.52 }, stick: .30, lean: .26, home: .40 }),
};
// a bottle out of the refrigerator (garage/fit.js, flask 1.25 as large)
THINGS.milk = { weight: .12, carry: 'up', size: [.0625, .31, .0625], grips: [{ kind: 'round', at: [0, .100, 0], axis: [0, 1, 0], r: [[.0635, 0], [.0635, .176], [.054, .209], [.031, .25], [.028, .306], [.037, .311], [.037, .326]], top: .326 }] };
