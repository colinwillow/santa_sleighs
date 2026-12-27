// ALL THE NUMBERS of the snow drift test (street.html?drift=1). Metres, seconds, radians. No pictures in here.
// CAR, ARC, WHIP and BOOST are Cyanide's own (jax src/12z_drive.js DRV, src/05mt_truck.js TRK and TKB): tuned by Colin there, so change them only on his word. What is new here says so.
export const CAR = {
  top: 31, rev: 9, acc: 17.5, accLow: .3, brake: 24, coast: 2.2, grip: 10,
  // snow holds as much as Cyanide's dirt road (dirtG)
  snow: .82,
  // how quickly the thumb gets to the wheels, and how much slower at speed
  steerRate: 16, steerFall: .15, steerMax: .55,
  // the plain tyres: how much they hold sideways (x 9.8) once they have let go, how the nose turns to where it goes, what a slide costs
  latG: 2.2, align: 3, scrub: .7,
  // new: the size of his coupe (half its width, axles from its middle, half the distance between its wheels), gravity, how much of it a hill has
  half: 1.12, front: 1.91, rear: -1.72, track: .98, g: 13, down: .7, up: .5 };
// the plain turn: the stick sets the circle, R(v) = sqrt(R² + (v² / A)²)
export const ARC = { R: 4.9, A: 42, lift: .88, brake: .74, bite: 16, expo: 1.25, calm: 1, sharpLo: 7, sharpHi: 15, sharpAt: .8, sharpR: .75 };
// the drift: the rear lets go, the front holds. turn: x tighter than the best plain turn, ang: how far the rear comes out, k: how quickly, brake: what it costs a second, ramp: seconds to all of it, in: the pull's own way in, let: so long without steering and it has caught (driftLet)
export const WHIP = { turn: 1.15, ang: .8, k: 6, brake: 10, ramp: .9, in: .15, land: .3, min: .12, from: 7, let: .35 };
// a flick = so long, one more adds one, never more than two ahead. top, acc: x the car's own; punch: the shove at once, in m/s
export const BOOST = { burst: .9, top: 1.45, acc: 2.2, punch: 3.5 };
// new (the producer's wish): let go and it catches with a kick, the stronger the longer it drifted. full: seconds to the strongest, least and most in m/s, over: spread over so long, keep: how much of the sideways speed goes into the way ahead
export const KICK = { from: .25, full: 1.8, least: 1.5, most: 8, over: .35, keep: .75 };
// THE RIGHT THUMB. down: so far = the drift, off: so far back = let go (in between it may lie as slanted as it likes), wait: so long before it counts, side: x how much more down than sideways at the start; up, within: a flick is so far in so many seconds; rest: after a flick the thumb's place is its new middle once it lies still for so long
// turn, cam, hold, back: the camera sideways (rad/s, from so far, stays so long, comes back at this rate); align, dead, level: the left thumb: so many degrees off straight up are still straight, so far before it is gas, so far below level is no brake yet
export const THUMB = { down: .45, off: .25, side: .8, wait: .05, up: .55, within: .16, rest: .09, turn: 2.6, cam: .25, hold: 1.2, back: 1.4, align: 8, dead: .2, level: .12 };
// new: the soft walls. push: m/s² back, along: how much of what the wall takes goes on along it, drag: what it costs, but nothing below `slow`, turn: how quickly it puts the nose along the road
export const EDGE = { along: .75, wide: 1.5, high: 1.15, push: 30, drag: .9, deep: 1.0, turn: 1.5, slow: 9 };
export const EYE = {
  tall: { back: 9.6, up: 4.3, ahead: 9, look: .9, fov: 62 }, wide: { back: 7.6, up: 3.1, ahead: 9, look: .9, fov: 50 },
  far: .07, more: 5, from: 12, to: 31,
  // Cyanide: it looks .6 of the way from the nose to where the car goes, rate 4.5. late: slower while it drifts
  way: .6, rate: 4.5, late: 2.6, air: 2, floor: 1.4, boost: 8 };
