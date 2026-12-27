// ZONE: THE NORTH POLE, the club (assets/club). NOT JOINED YET: nothing in here is used by index.js. docs/CLUB.md, docs/areas/club.md
// awake = the whole place, front and room in one (the room is only drawn when the door is open or he is inside); dozing = only its front, the same drawing, so nobody sees the change; asleep = nothing.
// To hang it into the town: CLUB (place and way it looks), box(CLUB) into BOX, ground(CLUB) into CUTS, KEEP and GAPS of plan.js, then `await club(S, H, r, cam)` into the list in index.js.
import { make, place, among } from '../../assets/kit.js';
export const CLUB = { x: 0, z: 0, a: 0 };
const HX = 5.72, HZ = 5.22, turn = (C, x, z) => { const c = Math.cos(C.a), n = Math.sin(C.a); return [C.x + c * x + n * z, C.z - n * x + c * z]; };
const rect = (C, x0, x1, z0, z1) => { const p = [turn(C, x0, z0), turn(C, x1, z0), turn(C, x0, z1), turn(C, x1, z1)], X = p.map(q => q[0]), Z = p.map(q => q[1]); return { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; };
// he is in it from about ten steps in front of the door; to: which zones it is joined to
export const box = (C = CLUB, to = ['street']) => ({ ...rect(C, -11, 11, -HZ - 3, HZ + 10), next: to });
// where no snow lies, what the street may not fill by itself, the mouth in the bank at the kerb (road = z of the kerb)
export const ground = (C = CLUB, road = null) => { const f = rect(C, -HX, HX, -HZ, HZ), w = rect(C, -4.4, 1.2, HZ, HZ + 3.4), m = turn(C, -2.6, HZ + 1), k = rect(C, -HX - .6, HX + .6, -HZ - .6, HZ + 2.2); return { cuts: [{ ...f, h: .03, hole: true, e: .01 }, { ...w, h: .03, e: .5 }], keep: [k.x0, k.x1, k.z0, k.z1], gap: road === null ? null : [m[0], road, 2.4] }; };
export async function club(S, H, r, cam, C = CLUB, to) {
  const far = await make('club/club_far', null, { street: 0 }); let near = null, off = null, on = null, t = 0;
  const stand = A => { if (on === A) return; if (off) { off(); off = null; } on?.root.removeFromParent(); on = A; if (A) { A.him = H; off = place(S, A, C.x, C.z, C.a); } S.heavy && (S.heavy.club = [C.x, C.z, 7, ...(A === near && A ? [41000, 24] : A ? [19000, 8] : [0, 0])]); };
  return { id: 'club', box: box(C, to), get A() { return near; }, get now() { return !on ? 'asleep' : on === far ? 'dozing' : 'awake'; }, get inside() { return !!near?.inside; },
    async awake() { near ||= await make('club/club', null, { street: 0 }); stand(near); }, doze() { stand(far); }, sleep() { stand(null); },
    // the sign and the eyes of the man at the door go on while it dozes; the rest thinks only when he is there
    step(dt) { if (on === near && near && !S.guests) among(S, [near], H, cam.position, dt); }, always(dt) { if (on) { t += dt; on.step(dt, t); } } };
}
