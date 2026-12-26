// THE WAY DOWN FROM THE GARAGE: where everything is and how it moves. Metres, seconds. y = the top of the floor piece, 0 = the garage's floor.
import { AT } from '../garage/plan.js';
import { LIFT } from '../workshop/plan.js';
// the piece of the garage's floor that goes down: its middle in the world, half its width and depth. In there only flat things may lie
export const HOLE = { x: -1.15, z: 5.55, a: 1.55, b: 1.55 };
// the same in the room's own axes
export const RECT = { x0: HOLE.x - HOLE.a - AT[0], x1: HOLE.x + HOLE.a - AT[0], z0: HOLE.z - HOLE.b - AT[1], z1: HOLE.z + HOLE.b - AT[1] };
export const FLOOR = .035, THICK = .16, LIFTTOP = LIFT.top;
// the iron the piece lies on is as large as the hall's platform; it is what one sees of it down there
export const IRON = { a: LIFT.w / 2, b: LIFT.d / 2, rail: 1.02 };
// the shaft inside, from the middle of the piece: to the sides, to the front (-z), to the back. TILE = how high one piece of wall is; the shaft is TILES of them
export const SHAFT = { a: 2.36, front: -1.80, back: 2.08 }, TILE = 5.46, TILES = 3;
// where the hall stands: its floor in the world, its middle
export const HALL = { x: HOLE.x - LIFT.x, y: FLOOR - TILE * TILES - LIFT.top, z: HOLE.z - LIFT.z };
// how deep he goes: down there his boots are at the hall's landing
export const DEEP = HALL.y + LIFT.y - FLOOR, MOUTH = HALL.y + LIFT.shaft - FLOOR;
// the lamp, from the middle of the piece, and which way he looks when he pulls its cord
export const LAMP = { x: -1.18, z: -1.12, h: 1.72, face: [.55, 0, .84] };
// jolt: it comes loose and hangs a moment. pull, most: how it falls. hold: here it goes on falling past the walls until the hall is ready. brake: how hard, down to which speed, how far over the shaft's mouth it is slow. crawl: the last metres
export const DOWN = { jolt: .10, stuck: .62, pull: 21, most: 9.6, hold: -7.4, brake: 36, slow: 1.35, over: .15, crawl: 1.75, land: .55 };
export const UP = { jolt: .06, stuck: .55, crawl: 1.9, pull: 17, most: 9.0, brake: 30, slow: .95, under: 1.15, land: .35 };
// the camera while it rides: [back, up, how high over his boots it looks]. over = above him, while he drops out of the picture; ride = behind him; open = as the hall comes. roof: over that hang the garage's beams
export const EYES = { over: [.95, 3.05, .55], ride: [2.35, 2.05, 1.05], open: [2.35, 2.30, .75], roof: 3.05, lag: 7, give: 1.0, turn: 1.5 };
