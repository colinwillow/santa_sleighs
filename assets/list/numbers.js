// THE LIST (street.html?list=1, docs/areas/list.md): all numbers in one place. Metres and seconds. The house looks along +z of its own axes, its door towards the street.
export const RUN = { time: 90, kids: 20 };
// the street runs along z. The sleigh comes about by itself beyond `x` and `z`
export const ARENA = { x: 27, z: 86, high: 24, low: 5.6 };
export const FLY = { speed: 14.5, acc: 1.6, turn: 1.25, turnIn: 4.6, climb: .62, pitchIn: 3.6, bank: .42, ease: .50, easeIn: 3.2 };
export const CAM = { back: 3.5, backTall: 4.9, up: 3.45, upTall: 4.3, fov: 64, fovTall: 80, down: .235, downTall: .20, lag: 6, glance: .55, glanceIn: 3.4 };
// the aiming device. cone: how far beside the nose a house may be (radians), reach: how far away; stick: how much better another one has to be
export const LOCK = { cone: .62, reach: 82, near: 21, stick: .10, take: .22 };
export const ROCKET = { load: 1.65, from: 20, top: 62, acc: 60, turn: 2.6, curl: 2.1, curls: 15, near: 1.7, life: 5 };
// a parcel falls, the parachute opens after `open`, then it sinks and is drawn to a chimney within `reach`. Let go with the ring on a house nearer than `lock`: it sails to that chimney, `sail` m/s
export const PARCEL = { load: .85, open: .26, down: 5.2, reach: 11, pull: 3.4, slow: 2.6, sail: 21, lock: 36 };
// a red house: seconds after the hit. out: the owner comes flying; porch, boom; whole: so long the two halves of the roof stay in one piece
export const BLOW = { out: .10, porch: .26, boom: .66, whole: .32, grav: 19, slow: .34, smoke: 60 };
// THE HOUSES there are. A street is dealt out of them (deal.js), they are put down anew every time, nothing is loaded. kind: house.js, paint: walls, nice: green lamp
export const POOL = [
  { kind: 0, paint: 0x8d9a78, nice: 1 }, { kind: 1, paint: 0x7f9a80, nice: 1 }, { kind: 0, paint: 0x6f9084, nice: 1 }, { kind: 1, paint: 0xa79a72, nice: 1 }, { kind: 2, paint: 0x7c93a0, nice: 1 }, { kind: 2, paint: 0x98a08a, nice: 1 },
  { kind: 1, paint: 0x87443a, nice: 0 }, { kind: 2, paint: 0x8a4a38, nice: 0 }, { kind: 2, paint: 0x80403a, nice: 0 }, { kind: 0, paint: 0x864432, nice: 0 }, { kind: 0, paint: 0x7a4a52, nice: 0 }, { kind: 1, paint: 0x8f5a3c, nice: 0 },
].map((h, i) => ({ n: i + 1, ...h }));
// most houses in one street, the plots on each side, how much a house may stand off its plot
export const MOST = 10, PLOTS = [-54, -27, 0, 27, 54], OFF = 2.2;
// THE SCREWS: every level turns one of them, in turn: faster, one house more, less time (docs/ARCADE.md)
export const SCREW = { fast: .06, fastest: 1.5, less: 10, least: 36 };
export const level = l => ({ n: Math.min(MOST, 8 + Math.floor(l / 3)), fast: Math.min(SCREW.fastest, 1 + SCREW.fast * Math.floor((l + 1) / 3)), time: Math.max(SCREW.least, RUN.time - SCREW.less * Math.floor((l - 1) / 3)) });
// what it pays; three marks: this much of the list done right, the third only without a single mistake
export const PAY = { right: 100, second: 2, marks: [.6, .85, 1] };
// how far from the middle of the road the front walls stand, half the road
export const FRONT = 11.2, ROAD = 4.1;
