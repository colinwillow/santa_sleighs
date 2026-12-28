// THE TITAN FIGHT, all numbers in one place (street.html?titan=1, docs/areas/titan.md). Metres and seconds.
export const K = 10; // the titan is built in units of ten metres
export const ARENA = { r: 185, high: 78, low: 1.1 };
// the sleigh at the wheel. turn: radians a second, climb: how steep, roll: the sideways dodge
export const FLY = { cruise: 25, boost: 52, acc: 1.6, boostAcc: 3.4, turn: 1.55, turnBoost: 1.15, turnIn: 5.5, climb: .72, pitchIn: 4.2, bank: .85, roll: { time: .62, side: 24, wait: .5 }, knock: 1.35 };
export const CAM = { back: 12.5, backTall: 17.5, up: 3.3, upTall: 5, fov: 64, fovTall: 78, fast: 15, pull: .30, /* he stays inside this share of the picture's half width, as long as the eye need not turn further than `most` */ keep: .5, most: 1.2, lag: 5, /* near him the eye sinks and looks up along him: from, to (metres) */ under: [62, 24] };
// how he moves: heavy means slow to start, slow to stop. step: seconds, stride: metres; see: from how far he hits at whoever flies; wind: how long one sees a blow coming; blow: how fast it is
export const BIG = { /* a step onto a house: so much longer, so high he lifts the foot, from which part of the step on it comes down, where the ridge is, which part of the way down is free fall */ crush: { slow: 1.3, high: 11.5, from: .66, ridge: 7.6, hit: .34 }, step: 1.85, rest: .34, stride: 11, /* a foot down: so far the roofs jump */ quake: 46, turn: .66, near: 15, see: 30, wind: 1.55, blow: .46, after: 1.25, wait: [.8, 2], /* further away he picks up a house: how long he takes, how fast it flies, how near is a hit, how far he throws, how much shooting it takes to burst it in the air */ toss: { wind: 2.1, speed: 62, near: 5.4, far: 135, tough: 9 }, fist: 4.8, gust: 19, lead: 1.05 };
// the guns. gun: at the wheel, only forward; twin: in the bathtub. cone: how far off the aim help still turns a shot (radians), full: within this it hits the middle. spread: radians
export const GUN = { speed: 190, gun: { every: .10, hurt: 1, spread: .012, cone: .42, full: .20 }, twin: { every: .062, hurt: 1.25, spread: .010, cone: .50, full: .24 }, helper: { hurt: .5, burst: [.7, 1.5], rest: [.5, 1.1], reach: 78, spread: .035 }, far: 210 };
export const ROCKET = { rack: 4, again: 1.25, wait: .30, from: 24, top: 105, acc: 95, turn: 3.4, hurt: 13, reach: 9, big: 19 };
// what the shining wheels and the tin can take
export const TOUGH = { gear: 96, knee: 104, key: 120, /* he did not get up there in time: this much of it is whole again */ again: .5, plate: 46 };
export const TURRET = { at: [0, 2.02, -1.62], turn: 2.7, pitch: 1.7, low: -.75, high: 1.15, back: 7.4, up: 3.3, tall: 1.35, /* upright: so much higher and to the side, or the sleigh hides him */ upTall: 7.2, aside: 2.4, fov: 60, fovTall: 76, magnet: 2.6, sway: .34 };
export const SWAP = { time: .55 };
// Murray at the wheel: circles, wobbles, sees a blow late
export const PILOT = { ring: [20, 29], change: [5, 9], late: [.62, .80], wobble: .28, flee: 1.0 };
// on foot. window: how long an arm is a bridge, stay: how long more once he is on it; reach: from how far the sleigh a jump finds it; leap: metres a second of the jump; key: from how far he jumps at the key; run: faster than in the street
export const FOOT = { window: 7.5, stay: 9, reach: 62, leap: 34, key: 18, run: 1.4, step: .9, fling: [18, 17], fall: 19, chute: { down: 4.6, side: 9 }, cam: { back: 8.2, tall: 11, up: 4.3, fov: 66, fovTall: 80 }, catch: { near: 3.4, speed: 78 }, whistle: 1.1 };
// up on a tower. seen: seconds until he notices; again: until milk and rockets lie there again; push, weight: how a tower tips (slowly first); rack: rockets one takes along; milk: so long and so much stronger is every shot
export const REST = { seen: 3.2, again: 40, push: .15, weight: 1.15, rack: 8, milk: { time: 16, hurt: 1.7 } };
// what the one at the wheel can do. graze: so near past a shining wheel (metres) tears tin off and hurts so much, again after `wait`; roll: a blow or a house that comes so near during the dodge goes past; legs: between his feet: the push, how long he looks for the sleigh down there, again after `wait`
export const TRICK = { graze: { near: 9.5, hurt: 15, fast: 24, wait: 1.5 }, roll: { slow: .34, off: 1.5 }, legs: { push: 26, lost: 2.6, hurt: 14, wait: 3, slow: .30 } };
// the ending. wind: seconds he winds up, hush: nothing at all; near, low: where the eye is; past: pieces that fly past it; ring: how fast the windows light up (metres a second); church: seconds after the bang until the spire, last: how long it is seen; spire: how high the crown sits; skip: seconds held
export const END = { wind: 3.7, hush: .5, near: 25, low: 2.2, past: 14, ring: 62, church: 2.5, last: 2.3, far: 27, spire: 26.6, skip: 1 };
