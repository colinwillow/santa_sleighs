// THE TRUCK CHASE, every number in one place (docs/CHASE.md, docs/areas/chase.md). Metres, seconds, radians.
// road: which one of the back country, from: metres along it; v: how fast the truck goes, bend: how much of that a bend takes, least: never slower
export const DRIVE = { road: 'loop', from: 300, v: 14.5, acc: 3, bend: 60, least: 8, look: 26, wander: .45, k: 60, c: 6, roll: .0016, nod: .010, bump: .5 };
// the gun: every: seconds from shot to shot at full spin, spin: until it gets there; hurt; speed of a stroke; cone, full: how far beside it the aim help still sees something, how near it is all his; heat, cool: a second; stop: how cool it has to be again
// spin: seconds until the barrels are fast enough, down: how long they run on, turns: radians a second
export const GUN = { every: .060, spin: .5, down: 1.6, turns: 34, hurt: 1, speed: 170, far: 95, spread: .012, cone: .30, full: .09, heat: .155, cool: .52, stop: .25, yaw: 1.05, low: -.42, high: .30, turn: 1.9, tilt: 1.1, magnet: 3.4, fire: 3.3, scale: 1.12 };
// where things stand in the bed, from the post: he stands `back` behind it
export const BED = { post: .32, high: .84, x: .06, back: 1.24, grip: { x: .165, y: .05, z: -.80 }, lean: .30, tilt: .16, wide: .44, step: [.30, .13], down: .15,
  // what lies there: [which, [metres to his left, up, from the tailgate], turned, size]; cases: empty ones at most, lie: at the start
  load: [['crate', [.66, 0, .42], .12, 1.15], ['sack', [-.60, 0, 1.38], .5, 1.05], ['milk', [.93, .06, 1.12], 0, 1.1]], cases: 130, lie: 14, push: .15, fight: .05 };
// tall = upright. back, up: from the pivot of the gun; aside: to his right; look: metres out along the aim, down: how far below the pivot the lens looks there; turn: how much of the gun's turning the lens goes along with
export const EYE = { tall: { fov: 62, back: 4.75, up: 3.35, aside: .95, look: 6, down: .45, pan: -.55 }, wide: { fov: 50, back: 4.6, up: 2.3, aside: -1.5, look: 9, down: 1.0, pan: .45 }, turn: .8, k: 9 };
// everybody who runs after them. from: how far behind one comes in, gain: metres a second he is faster than the truck; limp: how far he falls back with a limb gone and how fast he comes again; bite: so near he snaps, off: then he is thrown back so far; leap: over one who lies there; burst: seconds after he has toppled
export const GIANT = { from: 46, gain: 3.4, limp: { back: 18, loss: 5, gain: 1.9 }, bite: 5.2, off: 19, duty: .5, reach: .62, slow: 1.25, weave: 1.1, leap: { time: .8, up: 2.7 }, burst: 1.0 };
// size: times the one in the street; limb, head, trunk: shots each of them takes; need: so many limbs gone and he topples; stride: seconds; leap: how often he jumps over one who lies there, else he stumbles; big: metres of his burst; cold: he bursts in snow
export const KIND = { nutcracker: { size: 2.35, limb: 26, head: 200, trunk: 200, need: 2, shed: 2.6, frame: 50, end: 80, stride: .54, leap: .5, big: 6.2 }, spider: { size: 3.1, limb: 11, head: 60, trunk: 70, need: 3, end: 42, stride: .40, leap: .85, big: 4.4 }, snowman: { size: 1.12, limb: 19, head: 70, trunk: 90, need: 2, end: 58, stride: .82, leap: .3, big: 5, cold: true } };
// how many at once: at the first moment, after so many seconds, after so many have fallen; gap: metres between two who run; again: seconds until the next one comes; lanes: metres beside the middle of the road
export const HORDE = { first: 2, most: 3, third: 14, gap: 6, again: 1.3, lanes: [0, -2.9, 2.9], order: ['red', 'spider', 'snowman', 'green'] };
// the wood beside the road, for this page alone: he looks back at sixty an hour, so trees turn simple sooner than for somebody on foot (metres, see DRESS in assets/road/dress.js)
export const WOODS = { near: 18, mid: 46, gone: 130, /* the land in larger pieces: fewer draws (assets/road/view.js) */ land: { square: 26, lot: 60 } };
