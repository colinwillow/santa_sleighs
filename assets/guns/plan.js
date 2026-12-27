// SILENT NIGHT GUNS & TACKLE, in numbers. One room, 7 x 6.2 metres, and a yard behind it. +z = the street, -z = the yard, +x = the side with the doors. docs/areas/guns.md
export { sheet, rnd } from '../club/plan.js';
export const HX = 3.5, HZ = 3.1, FY = .2, H = 3.05, CEIL = FY + H, WALL = .2, X0 = HX + WALL, Z = HZ + WALL;
// the pictures in plates.webp (plates.py)
export const PL = { wall: [0, 0, 768, 512], siding: [768, 0, 768, 512], fence: [1536, 0, 512, 512], floor: [0, 512, 512, 512], ceiling: [512, 512, 512, 512], jars: [1024, 512, 768, 512], calendar: [1792, 512, 256, 384], sign: [0, 1024, 640, 384], gnomes: [640, 1024, 576, 384], boxes: [1216, 1024, 512, 384], rules: [1728, 1024, 256, 384], front: [0, 1408, 512, 320], trout: [512, 1408, 640, 192], lures: [1152, 1408, 448, 256], night: [1600, 1408, 448, 256], target: [0, 1728, 320, 320], slate: [320, 1728, 448, 320], card: [768, 1728, 288, 192], permit: [1056, 1728, 256, 192], record: [1312, 1728, 320, 214], peg: [1632, 1728, 384, 256] };
// one of several pictures that stand in a grid: cell(PL.boxes, 4, 2, i)
export const cell = (p, nx, ny, i) => [p[0] + (i % nx) * p[2] / nx, p[1] + Math.floor(i / nx) * p[3] / ny, p[2] / nx, p[3] / ny];
// the two doors, the window with its bay (dz = how deep the bay is). Heights from the floor
export const DOOR = { x: 2.05, w: 1.05, h: 2.15 }, BACK = { x: 2.55, w: .95, h: 2.12 }, WINF = { x0: -2.95, x1: .8, y0: .62, y1: 2.2, dz: .52 };
// the counter from the left wall to its free end; the board with the guns; what hangs on it: name in assets/weapons, x, y from the floor, size
export const BAR = { x0: -HX, x1: 1.35, z0: -1.0, z1: -.30, h: 1.04 }, PEG = { x0: -2.86, x1: 1.90, y0: 1.06, y1: 2.06 };
export const GUNS5 = [['bauble', -2.22, 1.56, 1.12], ['crossbow', -1.06, 1.60, 1.12], ['toaster', .10, 1.37, 1.18], ['snowblower', 1.22, 1.48, 1.12], ['shotgun', -1.86, 1.02, 1.0], ['rifle', -.02, 1.05, .74], ['pistol', 1.04, 1.20, .80], ['belt', .64, .35, .74]], PRICE = ['12', '9', '3', '40', '24'];
// where the price hangs: beside the gun, up from the lower edge of the board; and the two hooks of a gun that does not lie on the usual ones: [x, y] from its own place
export const TAG = [[.62, .46], [.40, .44], [.40, .20], [.60, .03], [.42, .12]], HOOKS = { shotgun: [[-.50, .245], [.03, .175]], rifle: [[-.40, .20], [.24, .17]], pistol: [[-.12, .17], [.12, .17]], belt: [] };
// the second of the pair hangs here, seen from the first. IN: this one does not hang, it lies behind glass in the right bay of the counter: how far from the back wall, how he takes it out (up, towards him), from how far away he reaches
export const PAIR = { pistol: [.46, -.01] }, IN = { belt: { z: 2.56, off: [.02, .46], near: .84 } };
export const GNOMES = [-2.34, -1.54, -.74, .06, .86, 1.66], GY = 2.44, SEAT = [-3.19, 1.66], TROUT = { z: 2.02, y: 1.74, l: 1.36 };
// who comes later stands here: [x, z, which way she or he looks]
export const LADY = [1.04, -1.34, 0], DEER = [-.62, .18, 2.6];
// what fills the middle: the low double shelf (x0, x1, z0, z1, height), the carousel of lures, the bin of snowballs, the snowman who is out of air
export const ISLE = { x0: -1.72, x1: -.06, z0: .92, z1: 1.36, h: .92 }, SPIN = [.28, 1.14], BIN = [1.74, .02], FLAT = [3.04, -1.88], LEFT = 1.12;
// roof: the ridge runs away from the street, a hand's breadth off the middle; the left eave is higher than the right one. The house has been leaning since before the factory
export const ROOF = { x: .34, y: 5.12, l: 3.66, r: 3.14, over: .34 }, roofY = x => x < ROOF.x ? ROOF.y + (ROOF.l - ROOF.y) * (ROOF.x - x) / (ROOF.x + X0) : ROOF.y + (ROOF.r - ROOF.y) * (x - ROOF.x) / (X0 - ROOF.x);
export const SIGN = { x: -.42, y: 3.13, w: 4.7, h: 1.0, tilt: .014 };

// THE NUGGET, out the back: half as wide as this, from the wall to z1. The plank he shoots over, the crank at its right end, the slate on the fence
export const YARD = { hx: 5, z0: -Z, z1: -15, fence: 2.15 }, PLANK = { x0: -2.3, x1: 1.75, z: -7.0, h: .96 }, CRANK5 = { x: 2.02, y: 1.02, z: -7.0, r: .13 }, SLATE = { x: .1, y: 2.02, w: 2.3, h: 1.62 };
// what stands there to be shot at. gnomes: x, y (of the feet), z, turned; cans: x, y, z; baubles: x, how far they hang; the deer runs from -x to x
export const SHELVES = [[-2.75, -.15, .72, -10.6], [.35, 3.1, 1.16, -11.9], [-3.6, -2.3, 1.0, -12.7]];
export const AIMS = { gnomes: [[-2.3, .72, -10.6, .15], [-.75, .72, -10.6, -.1], [.80, 1.16, -11.9, -.05], [2.6, 1.16, -11.9, -.2], [-3.0, 1.0, -12.7, .2]], cans: [[-1.72, .72, -10.6], [-1.51, .72, -10.6], [-1.61, .95, -10.6], [1.62, 1.16, -11.9], [1.83, 1.16, -11.9], [1.72, 1.39, -11.9]], baubles: [-2.0, -1.1, -.1, .9, 3.5], wire: [2.16, -13.0], rail: { z: -13.9, y: .62, x: 3.1 } };
// he does not stand straight before every gun: how far to his right he goes from its handle, as a part of the way to it (another gun hangs over this one, at the height of his head)
export const ASIDE = { shotgun: .62 };
