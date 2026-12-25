// THE CLOCKING-IN MACHINE, its plan: where everything is and when it happens. Drawing: images/feedback/push/assets/built/clockin_plan.jpg
// Axes of the wall: x = to the right as one looks at it, y = up, z = out of the wall towards us. He stands at HIM and looks at us; the gate is in the wall on the right.
export const ROOM = { x0: -2.3, x1: 1.45, h: 5.0, d: 4.7, gate: [.35, 2.95, 2.75] }, AT = [-2.3, 4.9, Math.PI / 2], HIM = [0, 0, 1.25];
// seconds after the card is swallowed. Two seconds of nothing first: the pause is the joke
export const CUE = { timer: 2, drop: 2.9, roll: 3.1, ladle: 6.9, needle: 7.9, wind: 8.2, vac: 9, hat1: 10.1, suck: 11, hat2: 12.3, back: 12.8, brooms: 13, grab: 13.7, snap1: 14.4, snap2: 15.2, hood: 15.3, warm: 16.1, toast: 17.1, pump: 17.8, full: 19, hang: 19.9, arm: 19.95, comb: 21.0, stuck: 21.6, tug: 22.6, free: 23.1, sack: 23.2, gate: 23.5, open: 25, bell: 25, bell2: 26.2, peg: 25.05, shove: 26.0, hand: 26.15, out: 25.4, end: 27.4 };
// his sack comes along a bent curtain rail under the ceiling: where the rail runs, how long the rope is, how far the sack swings on at its end until his back stops it
export const RAIL = [[-1.92, 4.66, 2.10], [-1.55, 4.61, 2.06], [-1.18, 4.55, 1.90], [-.86, 4.50, 1.62]], ROPE = 2.36, SWING = .25;
// which step fails, and when the machine stands still for it: A the bauble, B the second glove, C the milk pump
export const FAIL = [{ id: 'bauble', at: 6.75 }, { id: 'glove', at: 15.1 }, { id: 'pump', at: 18.1 }], WAIT = { long: 4.2, turn: 1.7, hit: 2.75 };
// the bauble's way: down three gutters. [x, y, z] and the second it is there
export const GUT = [[[-1.0, 3.20, .35], [.55, 3.02, .35]], [[.76, 2.83, .35], [-.64, 2.665, .35]], [[-.86, 2.47, .35], [.20, 2.335, .35]]];
export const ROLL = [[3.1, -.85, 3.22], [4.3, .58, 3.05], [4.55, .66, 2.853], [5.65, -.62, 2.70], [5.9, -.74, 2.49], [6.75, .18, 2.372], [6.95, .33, 2.32]];
// where the light of each step hangs (in front of the part, so that its face is lit), and how the camera leans to it: aim x, y, how far away it stands
export const LAMPS = [[-1.05, 1.85, 1.7], [-.75, 3.75, 1.2], [-.1, 2.85, 1.1], [.70, 2.15, 1.35], [.45, 3.85, 1.45], [0, 1.75, 2.35], [-.55, .95, 2.75], [1.0, 1.25, 2.0], [0, 2.2, 2.6], [1.0, 2.9, 1.7], [.9, 3.1, 1.6]];
export const LEAN = [[-.58, 1.72, 4.3], [-.42, 2.95, 4.35], [-.10, 2.70, 4.45], [.42, 2.25, 4.0], [.22, 2.80, 4.9], [0, 1.80, 4.35], [-.22, 1.05, 4.3], [.42, 1.40, 4.25], [0, 2.05, 4.75], [.30, 2.25, 4.9], [.35, 2.35, 4.8]];
export const GAIN = [1.7, 2.0, 2.3, 2.3, 1.7, 1.6, 1.7, 1.9, 1.7, 2.2, 2.6], REACH = [1.5, 1.5, 2.1, 1.7, 1.5, 1.5, 1.6, 1.6, 1.8, 1.8, 1.5];
// from when on which lamp is the bright one
export const TURN = [[-99, 0], [1.9, 1], [3.1, 2], [6.7, 3], [9, 4], [12.9, 5], [15.3, 6], [17.55, 7], [20, 8], [23.1, 9], [24.9, 10]];
export const LEVERS = { red: { at: [-.98, 1.52, 1.05], need: 1.9, lamp: 0xb8392a }, yellow: { at: [-.62, 2.02, .80], need: 2.6, lamp: 0xe3ae55 }, green: { at: [.86, 1.82, 1.16], need: 17.5, lamp: 0x2f6a55 } };
// the arm from the tiny door: up, over his head, round the back of everything and down to his beard from the other side
export const NA = 11, ARM = [[.52, 2.12, .08], [.98, 2.42, 1.0], [.72, 3.02, 1.5], [-.20, 3.12, 1.7], [-.90, 2.55, 1.9], [-.80, 1.70, 2.15]];
export const e01 = x => Math.min(1, Math.max(0, x)), sm = (x, a, b) => { x = e01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lin = (x, a, b) => e01((x - a) / (b - a)), wob = (T, t0, f = 26, d = 5) => T < t0 ? 0 : Math.exp(-d * (T - t0)) * Math.sin(f * (T - t0)), back = (x, a, b) => { x = e01((x - a) / (b - a)); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
