// ALL THE NUMBERS of the test stretch (street.html?road=1). Metres, seconds. No pictures in here.
export const CAR = {
  // half its width, front and back axle from its middle, half the distance between the wheels
  half: 1.05, front: 1.78, rear: -1.74, track: .92,
  // gas: top speed on the flat, how hard it pulls from standing; rev, brake; coast = what it loses without gas
  top: 13.5, pull: 7.2, rev: 4, brake: 11, coast: .9,
  // it always gets up: at least this much more than the hill pulls back, however slow it is
  climb: 1.1,
  // gravity in the air, and how much of it a hill has: less uphill than downhill, so it labours but does not die, and flies down
  g: 13, up: .62, down: .92, most: 25,
  // steering: the smallest circle, how it opens with speed (Cyanide drvArcR), how quickly the wheels come round, how far round the thumb has to go for all of it
  R: 5.4, A: 26, rate: 7, thumb: 1.05,
  // grip sideways in metres per second squared: snow, ice, beside the road; loose = how much of it is left once it slides, catch = how quickly a slide ends by itself
  grip: 9.4, ice: 2.6, off: 6, loose: .8, catch: 2.4,
  // pull and brakes on ice, and how fast it goes there
  icePull: .55, iceBrake: .3, iceTop: 15,
  // springs: how far they give, how stiff, how damped; nose and roll
  give: .30, k: 95, c: 7.5, nose: 60, noseC: 6.5, roll: 60, rollC: 7, tip: .012,
  // in the air: the nose follows the way it flies, so quickly; hard = a landing one feels
  air: 1.6, hard: 4.5 };
export const EDGE = {
  // the snow edge: how wide, how high it is ploughed up, how hard it pushes back, what it costs; over = so fast sideways it goes over it
  wide: 1.3, high: .55, push: 26, drag: 2.6, over: 9.5, bounce: .35 };
export const BACK = {
  // beside the road or fallen: so long it may plough about, then white, then on the road again with this speed
  off: .75, fall: .35, stuck: 3, white: .26, go: 5, deep: 9 };
export const LIFT = { time: 7.5, high: 12, wait: .5, go: 6, jump: 14.2, shove: 2.5 };
export const EYE = {
  // upright, wide: distance behind, height, how far ahead and how high it looks, lens
  tall: { back: 10.4, up: 4.7, ahead: 10, look: 1.2, fov: 64 }, wide: { back: 7.6, up: 3.3, ahead: 10, look: .9, fov: 50 },
  // further off and wider with speed
  far: .11, more: 13, from: 9, to: 23,
  // it swings behind him, and looks into the bend of the road before he is there
  turn: 3.4, air: 1.4, bend: .55, side: 2.6,
  // OVER THE CREST: it wants to see the road so many seconds ahead (at least, at most metres), rises for it up to `lift`, quickly up and slowly down
  see: 1.7, least: 15, most: 34, clear: .35, lift: 6.5, rise: 3.4, sink: 1.1, quick: 9, slow: 4,
  // height of the lens over the ground under it, and under a bridge
  floor: 1.5, roof: .8, shake: .14 };
