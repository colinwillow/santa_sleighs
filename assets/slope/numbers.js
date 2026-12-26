// THE TEST SLOPE: every number of the ride in one place (street.html?slope=1). Metres, seconds, radians.
//
// THE THUMBS
//   left   left / right     he leans over and carves
//          forward          crouch, faster
//          back             across the slope, brakes, a wall of snow (he never stops)
//   right  up, short        jump                   up, held     crouch, the longer the higher, let go = jump      (a tap jumps too)
//          left / right     on the snow: a blow to that side      in the air: he spins that way for as long as it is held, a short push = once round
//          down, held       on the snow: his hand in the snow, tight curve      in the air: backflip (up = front flip)
//   keys   WASD, Space = jump, F held = big jump, V = hand in the snow, J / L = blow or spin
export const RIDE = {
  // how fast: pull = how hard the slope pulls, drag = what holds him back (bigger = slower), least = he is pushed on below this
  pull: 24, drag: .0074, crouch: .62, stand: 1, least: 8, push: 11, deep: 4, ice: .72, most: 39,
  // turning. edge = how quickly he goes from one edge to the other (spring, damping); r0 + r2 * v * v = radius of the curve; grip = how soon the hood goes where it points; scrub = speed lost in a hard curve; wide = furthest he turns away from the way down; home = how fast he comes back to it when the thumb rests
  // lead: near the edge of the run the ground brings him back even while the thumb is held outward: from `in` metres before the edge, fully after `over` metres, wall / ridge = that much later there; back = how far he then points inward, pull = how firmly
  edge: [105, 18], r0: 3.2, r2: .034, grip: 5.2, gripIce: 2, scrub: .055, wide: 1.12, home: 1.5, lead: { in: 10, over: 10, wall: 7, ridge: 10, back: .35, pull: 5 },
  // hand in the snow: the curve so much tighter, and the push out of it (metres a second for every second held, at most)
  hand: { r: .5, grip: 9, out: 3.2, most: 4.5 },
  // brake: how hard, never slower than this
  brake: { by: 15, least: 5 },
  // the ground is left when it falls away faster than this
  hold: 15,
  // jump: least, most (metres a second up), seconds until the biggest; wall = never thrown up faster than this by a bank or a ramp; fall = how hard he comes down, steer = sideways in the air
  jump: { least: 7.4, most: 13.5, wall: 10.5, full: .55, fall: 18, steer: 10, again: .12 },
  // turns in the air: spin and flip in radians a second, near = from here on he turns on to upright by himself, help = how fast
  air: { spin: 8.6, flip: 7.6, quick: 13, help: 5.5 },
  // coming down: straight within `clean`, crooked past `bad`, falls past `fall`. gain = speed for it, turn = for every whole turn more
  land: { clean: .42, bad: .85, fall: 1.75, gain: 2.6, turn: 3.6, long: .55, hard: 21 },
  // hitting things. off = glancing blow (share of the width), keep = speed left (glancing, wobble, tumble), big = faster than this straight on = he tumbles, time = until he stands on the hood again, safe = nothing touches him that long afterwards, gap = seconds between two rams of the gnomes
  hit: { off: .62, keep: [.86, .68, .52], big: 13, time: 1.3, safe: .9, gap: .8, wobble: 1 },
  // his blow
  blow: { reach: 3.1, along: 3.4, time: .42, again: .3, gain: 1.6 },
  milk: { near: 1.35, gain: .22, tone: .055, top: 1.9 } };
export const CAM = {
  // upright and wide screens: distance behind, height above the snow under him, how far ahead of him and how high it looks, lens (degrees from top to bottom)
  tall: { back: 4.7, up: 2.95, ahead: 9, look: .85, fov: 64 }, wide: { back: 4.0, up: 2.05, ahead: 9, look: .75, fov: 52 },
  // with speed: further back (metres per m/s), lower, lens wider by so many degrees between `from` and `to`
  far: .05, low: .012, more: 15, from: 13, to: 32,
  // how quickly it swings behind him, sideways lag, tilt in a curve, how much of a jump it follows, sideways look into the curve
  turn: 4.2, air: 1.6, rise: 5, fall: 9, tilt: .075, into: 1.6, shake: .16 };
export const BODY = {
  // feet on the hood: half the distance between them, how far to the toes side, turned out
  feet: { x: .33, z: .02, out: .28 }, lean: .62, hood: .34, bow: .5,
  // height of his hips above the hood: standing, crouched, in the air; the spring that takes the bumps
  hips: [.60, .43, .56], spring: [150, 15], give: .013, deepest: .36 };
export const GNOME = { ahead: 34, v: 1.03, swerve: 5.5, ram: 1.25, knock: .4, from: [3.2, 5], lost: 7, seat: .30 };
