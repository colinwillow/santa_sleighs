// THE LIST (street.html?list=1, docs/areas/list.md): all numbers in one place. Metres and seconds. The house looks along +z of its own axes, its door towards the street.
export const RUN = { time: 90, kids: 20 };
// the street runs along z. The sleigh comes about by itself beyond `x` and `z`
export const ARENA = { x: 27, z: 86, high: 24, low: 5.6 };
export const FLY = { speed: 14.5, acc: 2.6, turn: 1.25, turnIn: 4.6, climb: .62, pitchIn: 3.6, bank: .42, ease: .50, easeIn: 3.2 };
export const CAM = { back: 3.5, backTall: 4.9, up: 3.45, upTall: 4.3, fov: 64, fovTall: 80, down: .235, downTall: .20, lag: 6, glance: .55, glanceIn: 3.4 };
// the aiming device. cone: how far beside the nose a house may be (radians), reach: how far away; stick: how much better another one has to be
export const LOCK = { cone: .62, reach: 82, near: 21, stick: .10, take: .22 };
// load: Roger's seconds for the first one; every house that went up warms him: times `warm`, never under `least`
export const ROCKET = { load: 1.65, warm: .94, least: 1.15, from: 20, top: 62, acc: 60, turn: 2.6, curl: 2.1, curls: 15, near: 1.7, life: 5 };
// a parcel falls, the parachute opens after `open`, then it sinks and is drawn to a chimney within `reach`. Let go with the ring on a house nearer than `lock`: it sails to that chimney, `sail` m/s
export const PARCEL = { load: .85, open: .26, down: 5.2, reach: 11, pull: 3.4, slow: 2.6, sail: 21, lock: 36 };
// a red house: seconds after the hit. out: the owner comes flying; porch, boom; whole: so long the two halves of the roof stay in one piece
export const BLOW = { out: .10, porch: .26, boom: .66, whole: .32, grav: 19, slow: .34, smoke: 60 };
// THE HOUSES there are. A street is dealt out of them (deal.js), they are put down anew every time, nothing is loaded. kind: house.js, paint: walls, nice: green lamp
export const POOL = [
  { kind: 0, paint: 0x8d9a78, nice: 1 }, { kind: 1, paint: 0x7f9a80, nice: 1 }, { kind: 0, paint: 0x6f9084, nice: 1 }, { kind: 1, paint: 0xa79a72, nice: 1 }, { kind: 2, paint: 0x7c93a0, nice: 1 }, { kind: 2, paint: 0x98a08a, nice: 1 }, { kind: 0, paint: 0x9c9468, nice: 1 },
  { kind: 1, paint: 0x87443a, nice: 0 }, { kind: 2, paint: 0x8a4a38, nice: 0 }, { kind: 2, paint: 0x80403a, nice: 0 }, { kind: 0, paint: 0x864432, nice: 0 }, { kind: 0, paint: 0x7a4a52, nice: 0 }, { kind: 1, paint: 0x8f5a3c, nice: 0 }, { kind: 2, paint: 0x74483e, nice: 0 }, { kind: 1, paint: 0x7c3f34, nice: 0 },
].map((h, i) => ({ n: i + 1, ...h }));
// most houses in one street, the plots on each side, how much a house may stand off its plot
export const MOST = 14, PLOTS = [-63, -42, -21, 0, 21, 42, 63], OFF = 1.3;
// THE SCREWS: every level turns one of them, in turn: faster, one house more, less time (docs/ARCADE.md)
// of the houses this many are red: more than there are of our four, so some of them own a second one, and nobody is home there
export const REDS = { first: 7, most: 8 };
export const SCREW = { fast: .06, fastest: 1.5, less: 10, least: 36 };
export const level = l => ({ n: Math.min(MOST, 13 + Math.floor(l / 3)), red: Math.min(REDS.most, REDS.first + Math.floor(l / 3)), kids: Math.min(KIDS.most, KIDS.first + Math.floor((l + 1) / 3)), fast: Math.min(SCREW.fastest, 1 + SCREW.fast * Math.floor((l + 1) / 3)), time: Math.max(SCREW.least, RUN.time - SCREW.less * Math.floor((l - 1) / 3)) });
// what it pays; three marks: this much of the list done right, the third only without a single mistake
export const PAY = { right: 100, second: 2, marks: [.6, .85, 1] };
// THE LAST SECONDS (RUN.kids): so many kids, one more every other level. size: of the stand-in, under 60 % of Nick's sitting height; far: from there on a plain figure of a few hundred triangles; roofs: at most so many out of green houses, the rest from the hill; apart: metres a green house must stand from a burning one; rise, lift: metres a second and seconds up from the roof; sink, faster after `hurry` seconds, so that nobody hangs there when time is up; seen: a kid on a roof stands there, at most so many seconds, until the sleigh flies towards him, from so far to so near; reach: that near and he is aboard; yank: how the empty cloth goes up and along, so that it never hangs before the lens; glow: the warm light over the stern, metres and colour; pull, tug: from there on they paddle towards the sleigh
export const KIDS = { first: 6, most: 7, size: .76, far: 21, back: .6, up: 1.0, roofs: 4, apart: 15, rise: 9.5, lift: 1.25, sink: 1.15, hurry: 9, seen: [9, 52, 12], reach: 4.4, yank: [15, .80], glow: [3.2, 1.0, .88, .70], pull: 14, tug: 5.5, yard: 6.6, pay: 150, wait: 1.0, ease: .86 };
// the toys that hold the roofs: most of a kind, how far beside the kid, after how many seconds they fall off the back; ink: outlines from so near on
export const TOYS = { most: 4, apart: 1.25, fall: 3.6, size: 1.0, ink: 22 };
// brought home, before the diner's door. at: the middle of the heap; heap: its half width, height, half depth; low: over the ground; fast, slow: metres a second; from, drop, gap, gone: metres along the way, 0 = over the heap; sec: then the clipboard comes; folk: where the grown-ups stand and look; spots: where who lands; push: the lens goes nearer, from, to, metres; wide: what the lens sees across (radians)
export const HOME = { at: [2.55, 0, 90.4], heap: [2.7, 1.35, 1.9], low: 2.7, fast: 16, slow: 3.6, from: -9.5, drop: -1.9, gap: .52, gone: 2.2, sec: 3.5, push: [1.5, 3.4, 3.2], tall: 1.12, folk: [[-3.0, .5, 2.2], [-2.1, 1.75, 2.75], [2.9, .4, -2.3], [2.0, 1.8, -2.8]], spots: [[-.9, -.7], [.8, -.75], [-.1, -1.15], [1.5, -.45], [-1.6, -.4], [.1, -.25], [.75, -1.35]], wide: .74, eye: [-1.0, 2.3, -9.6], look: [2.9, 2.4], glow: [7.5, 1.0, .80, .48] };
// how far from the middle of the road the front walls stand, half the road
export const FRONT = 11.2, ROAD = 4.1;
