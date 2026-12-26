// THE WORKSHOP, in numbers (docs/WORKSHOP.md). One hall, 26 x 26 metres, 13.6 high. Middle of the floor = origin; +z = where he comes in, -x = his corner, +x = the car bay. All of it in the hall's own axes, metres.
export const HX = 13, HZ = 13, EAVE = 9.4, TOP = 13.6, FLAT = 5.2;
// iron ribs across the hall: where they stand along z. The wide bay in the middle belongs to THE MACHINE, under the skylight
export const RIBS = [-11, -5.5, 5.5, 11];
// THE MACHINE stands here; so far only its outline (tower.js). ledge = a walk round it, up where the bridge ends
export const TOWER = { x: 0, z: -2, r: 3.3, ledge: 8.6, sky: 3.1 };
// the way in from above: the lift's platform where it stands when it is down, and the shaft it comes out of. HOME brings the ride: move the part 'lift' (its rest is y = 0 of the part)
export const LIFT = { x: 0, z: 10.9, y: 2.42, w: 4.2, d: 3.4, top: 13.6, shaft: 8.8 };
// walks: G1 round three walls, G2 along the back wall. w = how wide
export const G1 = { y: 4.4, w: 1.7 }, G2 = { y: 8.6, w: 1.5, x0: -13, x1: 1.6 };
// stairs: [x, z of the lowest step's front edge, direction x, z, width, from height, to height, how far they run]
export const STAIRS = [[0, 6.0, 0, 1, 2.2, 0, 2.42, 3.2], [3.0, 12.15, 1, 0, 1.4, 0, 4.4, 8.3], [9.4, -10.65, -1, 0, 1.2, 4.4, 8.6, 7.8]];
export const BRIDGE = { x: -.2, w: 1.2, z0: -11.6, z1: -4.0, y: 8.6 };
export const BAY = { x: 8.1, z: -1.4, r: 3.1, gate: [-4.6, 1.8], h: 4.0 };
// the hand things (hands/): [x, z, turned]; the corner is a wall of its own, 10.4 m of it
export const CORNER = [-HX, 0, Math.PI / 2], HANDS = { crane: [-7.6, -9.25, 0], post: [6.6, -HZ + .56, 0], keys: [HX - 1.08, 8.3, -Math.PI / 2], drawers: [-HX + .56, 8.7, Math.PI / 2], machine: [TOWER.x, TOWER.z, 0], bay: [BAY.x, BAY.z, 0] };
// openings high in the brick with fire behind them (furnaces of the old works, nobody has seen who feeds them): wall (w, e, n), place along it, foot, width, height, does somebody walk past
export const WINDOWS = [['w', -8.2, 5.5, 1.5, 3.1, 0], ['w', 2.6, 5.5, 1.5, 3.1, 1], ['e', -8.2, 5.5, 1.5, 3.1, 1], ['e', 8.2, 5.5, 1.5, 3.1, 0], ['n', -3.4, 5.4, 1.3, 2.4, 0], ['n', 8.6, 5.4, 1.3, 2.4, 1]];
// THE FLOOR: rails from the car's plate to the lift's side, a drain across the hall, cable trunks from the machine to whatever it feeds, and the horse nobody finished
export const RAILS = [[8.1, 1.8], [8.1, 4.6], [7.7, 6.6], [6.4, 8.2], [4.6, 8.95], [2.45, 9.1]], DRAIN = { x: -4.9, z0: -10.8, z1: 4.6, w: .62 }, HORSE = { x: -7.4, z: 8.0, yaw: .55, s: 3.6 };
export const TRUNKS = [[[-2.6, .3], [-4.6, 1.6], [-7.4, 1.0], [-9.6, -.2], [-12.9, -.4]], [[-1.6, -5.0], [-2.6, -7.4], [-4.6, -9.6], [-5.4, -12.9]], [[2.6, .4], [3.6, 3.4], [4.2, 5.8], [8.4, 7.4], [12.9, 7.0]], [[1.8, -4.8], [3.0, -8.0], [5.0, -10.6], [5.6, -12.9]]];
// the light, painted into everything once (houses/roomlight.js). NEARLY BLACK, with pools: the shaft on the tower, one pool to every station, his corner the warmest of all
export const AMB = [.085, .135, .14], LIGHTS = [
  [[0, 12.9, -2], 4.4, [1.25, 1.75, 1.66]], [[0, 10.6, 1.4], 3.6, [.80, 1.16, 1.10]], [[-1.4, 6.6, 2.6], 3.0, [.42, .64, .62]], [[1.6, 3.4, 2.8], 2.9, [.44, .66, .64]], [[-1.2, .9, 3.2], 2.4, [.52, .78, .74]],
  // his corner
  [[-11.6, 1.9, 2.9], 3.5, [3.1, 1.8, .70]], [[-11.7, .6, -.3], 2.1, [2.6, 1.0, .28]], [[-10.4, 2.4, 1.6], 3.6, [1.5, .90, .38]],
  // the lift, the levers, the drawers, the crane, the letters, the car's place, the horse
  [[-1.7, 4.4, 9.4], 2.0, [1.7, 1.15, .55]], [[1.7, 4.4, 9.4], 2.0, [1.7, 1.15, .55]], [[10.7, 2.7, 8.3], 2.9, [3.6, 2.35, 1.05]], [[-11.1, 2.6, 8.7], 2.6, [3.1, 2.0, .88]], [[-7.4, 3.1, -9.2], 3.4, [2.7, 2.65, 1.85]], [[6.6, 2.5, -11.2], 2.8, [3.5, 2.3, 1.05]], [[8.9, 4.9, .9], 4.4, [5.6, 4.6, 2.9]], [[9.6, 3.3, 4.6], 2.6, [2.2, 1.75, 1.05]], [[-6.8, 2.9, 6.4], 2.6, [1.1, 1.3, 1.15]],
  // THE MACHINE: a row of lamps over its bow
  [[-6.3, 3.0, -3.0], 2.8, [2.5, 1.9, 1.0]], [[-5.0, 3.1, 1.4], 2.8, [2.3, 1.75, .95]], [[-1.4, 3.1, 4.4], 2.5, [2.1, 1.6, .9]],
  // the fires behind the wall
  ...WINDOWS.map(([w, a, y]) => [w === 'w' ? [-HX + .8, y + .9, a] : w === 'e' ? [HX - .8, y + .9, a] : [a, y + .9, -HZ + .8], 1.5, [1.7, .66, .18]])];
export const ROOM = { cells: [{ x0: -HX, x1: HX, y1: TOP, z0: -HZ, z1: HZ }], ambient: AMB, lights: LIGHTS.map(([at, reach, color]) => ({ at, reach, color })) };
