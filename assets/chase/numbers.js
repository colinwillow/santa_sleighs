// THE TRUCK CHASE, every number in one place (docs/CHASE.md, docs/areas/chase.md). Metres, seconds, radians.
// road: which one of the back country, from: metres along it; v: how fast the truck goes, bend: how much of that a bend takes, least: never slower
export const DRIVE = { road: 'loop', from: 300, v: 14.5, acc: 3, bend: 60, least: 8, look: 26, wander: .45, k: 60, c: 6, roll: .0016, nod: .010, bump: .5 };
// the gun: every: seconds from shot to shot at full spin, spin: until it gets there; hurt; speed of a stroke; cone, full: how far beside it the aim help still sees something, how near it is all his; heat, cool: a second; stop: how cool it has to be again
export const GUN = { every: .070, spin: .35, hurt: 1, speed: 170, far: 95, spread: .012, cone: .30, full: .09, heat: .17, cool: .36, stop: .25, yaw: 1.05, low: -.42, high: .30, turn: 1.9, tilt: 1.1, magnet: 3.4, scale: 1.12 };
// where things stand in the bed, from the post: he stands `back` behind it
export const BED = { post: .36, high: .84, x: .06, back: 1.10, grip: { x: .165, y: .05, z: -.80 }, lean: .30, tilt: .16 };
// tall = upright. back, up: from the pivot of the gun; aside: to his right; look: metres out along the aim, down: how far below the pivot the lens looks there; turn: how much of the gun's turning the lens goes along with
export const EYE = { tall: { fov: 66, back: 3.2, up: 2.95, aside: .42, look: 8, down: 1.75 }, wide: { fov: 56, back: 2.55, up: 1.42, aside: .62, look: 11, down: 1.5 }, turn: .8, k: 9 };
// a giant. size: times the street's nutcracker. from: how far behind he comes in, gain: metres a second he is faster than the truck; limb: shots one limb takes; limp: how far he falls back with one gone and how fast he comes again; bite: so near he snaps, off: then he is thrown back so far; again: seconds until the next one
export const GIANT = { size: 2.35, from: 46, gain: 3.4, limb: 26, head: 80, trunk: 90, limp: { back: 18, loss: 5, gain: 1.9 }, bite: 5.2, off: 19, again: 2.2, stride: .54, duty: .5, reach: .62, slow: 1.25, weave: 1.1 };
// the wood beside the road, for this page alone: he looks back at sixty an hour, so trees turn simple sooner than for somebody on foot (metres, see DRESS in assets/road/dress.js)
export const WOODS = { near: 27, mid: 66, gone: 190 };
