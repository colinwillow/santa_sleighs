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
export const CORNER = [-HX, 0, Math.PI / 2], HANDS = { crane: [-7.6, -9.25, 0], post: [6.6, -HZ + .56, 0], keys: [HX - 1.08, 8.3, -Math.PI / 2], drawers: [-HX + .56, 8.7, Math.PI / 2] };
// windows with somebody's light behind them: wall (w, e, n), place along it, foot, width, height
export const WINDOWS = [['w', -8.2, 5.5, 1.5, 3.1], ['w', -2.6, 5.5, 1.5, 3.1], ['w', 2.6, 5.5, 1.5, 3.1], ['w', 8.2, 5.5, 1.5, 3.1], ['e', -8.2, 5.5, 1.5, 3.1], ['e', -2.6, 5.5, 1.5, 3.1], ['e', 2.6, 5.5, 1.5, 3.1], ['e', 8.2, 5.5, 1.5, 3.1], ['n', -8.6, 5.4, 1.3, 2.4], ['n', -3.4, 5.4, 1.3, 2.4], ['n', 3.6, 9.2, 1.9, 2.9], ['n', 8.6, 5.4, 1.3, 2.4]];
// the light, painted into everything once (houses/roomlight.js). A big dark hall: cold from the skylight, amber islands where somebody works
export const AMB = [.30, .40, .39], LIGHTS = [
  [[0, 13.0, -2], 5.5, [1.0, 1.45, 1.40]], [[0, 9.6, 1.6], 5.2, [.62, .92, .90]], [[-1.5, 4.2, 4.6], 4.4, [.55, .80, .78]], [[2.6, 5, -8.4], 4.0, [.40, .60, .60]],
  // his corner
  [[-11.6, 1.9, 2.9], 3.4, [2.6, 1.55, .62]], [[-11.7, .6, -.3], 1.9, [2.0, .80, .24]], [[-10.6, 2.6, 1.6], 4.0, [1.2, .74, .34]],
  // the lift, the levers, the drawers, the crane, the letters, the car bay
  [[-1.9, 4.2, 9.6], 3.0, [1.7, 1.15, .55]], [[1.9, 4.2, 9.6], 3.0, [1.7, 1.15, .55]], [[10.9, 2.9, 8.3], 3.0, [2.1, 1.35, .60]], [[-11.4, 2.7, 8.7], 2.7, [2.0, 1.28, .55]], [[-7.4, 3.6, -9.6], 3.6, [1.35, 1.45, 1.10]], [[6.6, 2.7, -11.4], 2.8, [2.0, 1.32, .60]], [[8.6, 3.8, -1.4], 3.8, [1.6, 1.08, .52]],
  // what comes through the windows
  ...WINDOWS.map(([w, a, y]) => [w === 'w' ? [-HX + 1.1, y + 1.4, a] : w === 'e' ? [HX - 1.1, y + 1.4, a] : [a, y + 1.4, -HZ + 1.1], 2.7, [1.55, .92, .32]])];
export const ROOM = { cells: [{ x0: -HX, x1: HX, y1: TOP, z0: -HZ, z1: HZ }], ambient: AMB, lights: LIGHTS.map(([at, reach, color]) => ({ at, reach, color })) };
