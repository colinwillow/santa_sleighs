// THE TEST SLOPE: every number of the ride in one place (street.html?slope=1). Metres, seconds, radians.
//
// THE THUMBS
//   left   left / right     he leans over and carves
//          forward          crouch, faster
//          back             across the slope, brakes, a wall of snow (he never stops)
//   right  a tap            jump                   rested       crouch, the longer the higher, let go = jump
//          a swipe          a snowball that way    held out     he keeps throwing that way      (a gnome or a crate right beside him: a blow)
//   IN THE AIR   left thumb held: he turns that way, front flip, back flip, spin      right thumb, a flick: up / down a whole flip, to a side a barrel roll; more flicks = more turns, faster
//   keys   WASD, Space = jump, F held = big jump, V = hand in the snow, J / L / I / K = snowballs, in the air tricks
export const RIDE = {
  // how fast: pull = how hard the slope pulls, drag = what holds him back (bigger = slower), least = he is pushed on below this
  pull: 24, drag: .0074, crouch: .62, stand: 1, least: 8, push: 11, deep: 4, ice: .72, most: 39,
  // turning. edge = how quickly he goes from one edge to the other (spring, damping); r0 + r2 * v * v = radius of the curve; grip = how soon the hood goes where it points; scrub = speed lost in a hard curve; wide = furthest he turns away from the way down; home = how fast he comes back to it when the thumb rests
  // lead: near the edge of the run the ground brings him back even while the thumb is held outward: from `in` metres before the edge, fully after `over` metres, wall / ridge = that much later there; back = how far he then points inward, pull = how firmly
  edge: [105, 18], r0: 3.2, r2: .034, grip: 5.2, gripIce: 2, scrub: .055, wide: 1.12, home: 1.5, lead: { in: 15, over: 10, wall: 7, ridge: 10, back: .35, pull: 8 },
  // the carve. dig = seconds until the edge has bitten in fully; press = how much more the edge holds him down on the snow over small bumps; tight = the curve so much tighter by then; hold = grip more; glide = the drag that is left on a clean edge
  // link = metres a second for a change of edge at the right moment (first, second, third .. of the chain); good = how far the edge must have bitten in for the full push, from .. to; past `late` seconds on one edge the push fades; most = no push above this speed; kick = how fast the push comes (m/s2); light = how long he is light in between, rush = how long the streaks and the wider lens show the push (both: bigger = shorter)
  carve: { dig: .5, press: 2.6, tight: .38, hold: 5, glide: .82, link: [4, 5.5, 7], good: [.35, .75], late: 1.7, most: 62, kick: 16, light: 5.5, rush: 1.9 },
  // hand in the snow: the curve so much tighter, and the push out of it (metres a second for every second held, at most)
  hand: { r: .5, grip: 9, out: 3.2, most: 4.5 },
  // brake: how hard, never slower than this
  brake: { by: 15, least: 5 },
  // the ground is left when it falls away faster than this
  hold: 15,
  // jump: least, most (metres a second up), seconds until the biggest; wall = never thrown up faster than this by a bank or a ramp; fall = how hard he comes down, steer = sideways in the air
  jump: { least: 7.4, most: 13.5, wall: 10.5, full: .55, fall: 18, steer: 10, again: .12 },
  // turns in the air, radians a second. spin, flip: the left thumb held. flick: one turn thrown by the right thumb, more: so much faster with every further one, top: never faster
  // near: so many seconds before the ground the turn is brought to an end for him, last = as fast as that may go, help = how fast he is put upright. risk: a flick later than this before the ground comes down crooked. from: a flight must last this long before the left thumb turns him
  air: { spin: 7.5, flip: 6.5, flick: 8.2, more: 1.4, top: 19, last: 17, near: .5, help: 9, from: .6, risk: .34 },
  // coming down: straight within `clean`, crooked past `bad`, falls past `fall`. gain = speed for it, turn = for every whole turn more
  land: { clean: .42, bad: .75, fall: 2.6, gain: 2.6, turn: 3.6, long: .55, hard: 21 },
  // hitting things. off = glancing blow (share of the width), keep = speed left (glancing, wobble, tumble), big = faster than this straight on = he tumbles, time = until he stands on the hood again, safe = nothing touches him that long afterwards, gap = seconds between two rams of the gnomes
  hit: { off: .78, keep: [.86, .68, .52], big: 13, time: 1.3, safe: .9, gap: .8, wobble: 1 },
  // his blow
  blow: { reach: 3.1, along: 3.4, time: .42, again: .3, gain: 1.6 },
  milk: { near: 1.35, gain: .22, tone: .055, top: 1.9 } };
export const CAM = {
  // upright and wide screens: distance behind, height above the snow under him, how far ahead of him and how high it looks, lens (degrees from top to bottom)
  tall: { back: 4.7, up: 2.95, ahead: 9, look: .85, fov: 64 }, wide: { back: 4.0, up: 2.05, ahead: 9, look: .75, fov: 52 },
  // with speed: further back (metres per m/s), lower, lens wider by so many degrees between `from` and `to`
  far: .05, low: .012, more: 15, from: 13, to: 32,
  // how quickly it swings behind him, sideways lag, tilt in a curve and how late it follows (smaller = later), how much of a jump it follows, sideways look into the curve
  turn: 4.2, air: 1.6, rise: 5, fall: 9, tilt: .17, roll: 3, into: 1.6, shake: .16,
  // a well timed change of edge: the lens opens by so many degrees
  rush: 9 };
export const BODY = {
  // his sack: 1 = small, rolled up on the back of his belt, 0 = none
  sack: 1,
  // ?sack=fly (the trailer): the sack is not rolled up, it flies behind him, half empty: how thick piece by piece, how long a piece, how flat
  fly: { r: [.05, .09, .15, .22, .27, .29, .27, .19, .05], piece: .125, flat: .62 },
  // feet on the hood: half the distance between them, how far to the toes side, turned out; knees = how far they look outwards
  feet: { x: .37, z: .02, out: .30 }, knees: .55,
  // height of his hips above the hood: riding, crouched, in the air; deepest; sink = lower on an edge; tuck = lower while he turns in the air; back = how far they stay behind the middle, over the rear foot; bow = how far he bends forward when he just rides
  hips: [.525, .315, .47], deepest: .27, sink: .13, tuck: .13, back: -.10, bow: .16,
  // a heavy man on soft knees: spring, damping, how hard a bump presses him down
  spring: [120, 13], bump: 11,
  // lean = how much further than the hood he leans into a curve: on a fresh edge, and when it has bitten in; up = how far he comes up between two edges; open = hips and chest turned down the hill out of "sideways" (radians)
  lean: [.36, .88], up: .10, open: [.16, .30],
  // chin up: he looks down the hill, not at the snow
  chin: .30,
  // where his hands hang, front (left) and rear (right): in arm lengths from the shoulder, x down the hill, y up, z to the toes
  arms: { ride: [[.44, -.46, .60], [-.48, -.64, -.14]], crouch: [[.46, -.50, .52], [-.62, -.40, .10]], toe: [[.36, -.78, .34], [-.52, -.52, .22]], heel: [[.42, -.48, .50], [-.44, -.62, .10]], toeIn: [[.30, -.62, .66], [-.62, -.22, -.18]], heelIn: [[.50, -.20, .62], [-.44, -.72, -.42]], light: [[.62, -.40, .30], [-.62, -.36, .20]],
    brake: [[.55, -.42, .38], [-.55, -.40, .38]], air: [[.55, -.42, .30], [-.60, -.34, .18]], snow: [[.10, -.92, -.20], [-.10, -.95, .20]], tuck: [[.22, -.58, .52], [-.22, -.58, .52]], land: [[.72, -.22, .30], [-.74, -.14, .10]], hitL: [[.30, -.05, -.80], [0, 0, 0]], hitR: [[0, 0, 0], [.10, -.10, .90]] },
  // how loosely they hang: spring, damping, thrown by a bump, thrown by the change of edge
  loose: [70, 11, 3.2, 1.1] };
// snowballs. v: how fast they leave him (as in snowballs.js), cone: so far beside the thumb's line somebody still gets it (radians), far: metres, fat: gnomes are that much easier to hit, big: so much bigger than in the street, he is seen from further away, hits: balls until a gnome flies off his sled
export const THROW = { v: 26, cone: .62, far: 34, fat: .28, big: 1.7, hits: 2 };
// on foot at the end. wait: seconds on the hood after it has stopped, hop: sideways and up (m/s), blend: seconds from the stance of the ride into his own, gone: so far away he must have been before the hood takes him again, glide: seconds for the camera, edge: metres before the end of the world
export const WALK = { wait: .55, hop: [2.7, 7], blend: .2, gone: 1.5, glide: 1.1, edge: 70, cam: { back: 4.9, up: .95, look: 1.25, tall: 62, wide: 50 } };
export const GNOME = { ahead: 34, v: 1.03, swerve: 5.5, ram: 1.25, knock: .4, from: [3.2, 5], lost: 7, seat: .30 };
