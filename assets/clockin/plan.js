// THE CLOCKING-IN MACHINE, its plan: where everything is and when it happens. Drawing: images/feedback/push/assets/built/clockin_plan.jpg
// Axes of the wall: x = to the right as one looks at it, y = up, z = out of the wall towards us. He stands at HIM and looks at us; the gate is in the wall on the right.
export const ROOM = { x0: -2.3, x1: 1.45, h: 4.25, d: 4.7, gate: [.35, 2.95, 2.75] }, AT = [-2.3, 4.9, Math.PI / 2], HIM = [0, 0, 1.25];
// seconds after the card is swallowed. Two seconds of nothing first: the pause is the joke
export const CUE = { timer: 2, drop: 2.9, roll: 3.2, ladle: 6.9, needle: 7.9, wind: 8.2, vac: 9, hat1: 10.1, suck: 11, hat2: 12.3, back: 12.8, brooms: 13, grab: 13.7, snap1: 14.4, snap2: 15.2, hood: 15.3, warm: 16.1, toast: 17.2, pump: 17.6, full: 19, hang: 19.9, arm: 20, comb: 20.8, stuck: 21.4, tug: 22.2, free: 22.5, sack: 22.6, gate: 22.9, open: 24.4, bell: 25, bell2: 26, out: 24.6, end: 26.6 };
// which step fails, and when the machine stands still for it: A the bauble, B the second glove, C the milk pump
export const FAIL = [{ id: 'bauble', at: 6.75 }, { id: 'glove', at: 15.1 }, { id: 'pump', at: 18.1 }], WAIT = { long: 4.2, turn: 1.7, hit: 2.75 };
// the bauble's way: down three gutters. [x, y, z] and the second it is there
export const GUT = [[[-.84, 2.98, .16], [.62, 2.84, .16]], [[.74, 2.70, .16], [-.58, 2.50, .16]], [[-.70, 2.36, .16], [.20, 2.23, .16]]];
export const ROLL = [[3.2, -.76, 3.03], [4.35, .66, 2.90], [4.6, .70, 2.75], [5.7, -.62, 2.555], [5.95, -.66, 2.42], [6.75, .20, 2.29], [6.95, .31, 2.17]];
export const LAMPS = [[-.95, 1.72, 1.15], [-.76, 3.62, .5], [-.1, 2.98, .5], [.72, 2.42, .5], [.25, 2.75, 1.0], [-1.0, 1.95, .8], [-.72, .95, 1.75], [1.0, 1.32, 1.0], [.55, 1.95, .5], [1.2, 3.1, .7], [.23, 4.05, .5]];
// from when on which lamp is the bright one
export const TURN = [[-99, 0], [1.9, 1], [3.1, 2], [6.7, 3], [9, 4], [12.9, 5], [15.3, 6], [17.1, 7], [20, 8], [22.5, 9], [24.9, 10]];
export const LEVERS = { red: { at: [-.60, 1.02, .92], need: 1.9, lamp: 0xb8392a }, yellow: { at: [-.52, 1.72, .62], need: 2.6, lamp: 0xe3ae55 }, green: { at: [.62, 1.16, .92], need: 17.3, lamp: 0x2f6a55 } };
export const e01 = x => Math.min(1, Math.max(0, x)), sm = (x, a, b) => { x = e01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lin = (x, a, b) => e01((x - a) / (b - a)), wob = (T, t0, f = 26, d = 5) => T < t0 ? 0 : Math.exp(-d * (T - t0)) * Math.sin(f * (T - t0)), back = (x, a, b) => { x = e01((x - a) / (b - a)); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
