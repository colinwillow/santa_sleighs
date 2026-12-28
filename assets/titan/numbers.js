// THE TITAN FIGHT, all numbers in one place (street.html?titan=1, docs/areas/titan.md). Metres and seconds.
export const K = 10; // the titan is built in units of ten metres
export const ARENA = { r: 185, high: 78, low: 1.1 };
// the sleigh at the wheel. turn: radians a second, climb: how steep, roll: the sideways dodge
export const FLY = { cruise: 25, boost: 52, acc: 1.6, boostAcc: 3.4, turn: 1.55, turnBoost: 1.15, turnIn: 5.5, climb: .72, pitchIn: 4.2, bank: .85, roll: { time: .62, side: 24, wait: .5 }, knock: 1.35 };
export const CAM = { back: 12.5, backTall: 17.5, up: 3.3, upTall: 5, fov: 64, fovTall: 78, fast: 15, pull: .30, /* he stays inside this share of the picture's half width, as long as the eye need not turn further than `most` */ keep: .5, most: 1.2, lag: 5 };
// how he moves: heavy means slow to start, slow to stop. step: seconds, stride: metres; see: from how far he hits at whoever flies; wind: how long one sees a blow coming; blow: how fast it is
export const BIG = { step: 1.5, rest: .28, stride: 8.5, turn: .66, near: 15, see: 30, wind: 1.55, blow: .46, after: 1.25, wait: [.8, 2], fist: 4.8, gust: 19, lead: 1.05 };
