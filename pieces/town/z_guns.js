// ZONE: SILENT NIGHT GUNS & TACKLE (assets/guns). NOT JOINED YET: nothing in here is used by index.js. docs/areas/guns.md
// awake = front, room and yard in one (the room is only drawn when a door is open or he is inside); dozing = only its front, the same drawing, so nobody sees the change; asleep = nothing.
// To hang it into Main Street: GUNSHOP (place and way it looks), box(GUNSHOP) into BOX, ground(GUNSHOP) into CUTS, KEEP and GAPS of plan.js, then `await guns(S, H, r, cam)` into the list in index.js. Its side walls are blind: the next house may stand right against them.
import { room } from './room.js';
import { X0, Z, DOOR, YARD } from '../../assets/guns/plan.js';
export const GUNSHOP = { x: 0, z: 0, a: 0 };
const turn = (C, x, z) => { const c = Math.cos(C.a), n = Math.sin(C.a); return [C.x + c * x + n * z, C.z - n * x + c * z]; };
const rect = (C, x0, x1, z0, z1) => { const p = [turn(C, x0, z0), turn(C, x1, z0), turn(C, x0, z1), turn(C, x1, z1)], X = p.map(q => q[0]), Q = p.map(q => q[1]); return { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Q), z1: Math.max(...Q) }; };
// he is in it from about ten steps in front of the door; to: which zones it is joined to
export const box = (C = GUNSHOP, to = ['street']) => ({ ...rect(C, -9, 9, -Z - 13, Z + 10), next: to });
// where no snow lies, what the street may not fill by itself, the mouth in the bank at the kerb (road = z of the kerb)
export const ground = (C = GUNSHOP, road = null) => { const f = rect(C, -X0, X0, -Z, Z), w = rect(C, DOOR.x - 1, DOOR.x + 1, Z, Z + 3.2), m = turn(C, DOOR.x, Z + 1), k = rect(C, -X0 - .2, X0 + .2, -Z - 12, Z + 1.4); return { cuts: [{ ...f, h: .03, hole: true, e: .01 }, { ...w, h: .03, e: .5 }, { ...rect(C, -YARD.hx, YARD.hx, YARD.z1, -Z), h: .03, e: .01 }], keep: [k.x0, k.x1, k.z0, k.z1], gap: road === null ? null : [m[0], road, 2.0] }; };
export const guns = (S, H, r, cam, C = GUNSHOP, to) => room({ id: 'guns', what: 'guns/shop', front: 'guns/shop_far', C, box: { ...box(C, to), door: turn(C, DOOR.x, Z) }, heavy: [[60000, 14], [22000, 5]], reach: 5, S, H, r, cam });
