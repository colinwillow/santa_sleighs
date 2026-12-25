// The quiet bed under the whole street: wind, the factory far away, the hum of a transformer and the buzz of a tube light when a pole is near, a dog somewhere. Recorded (audio/bd_*, sources in audio/CREDITS.txt), all of it soft: what happens in the street must stay louder.
//   const B = bed(S, cam);  B.step(dt) every frame. S.indoors = he is in a room: the outside is only just there
import * as T from 'three';
import { addSounds, say, hum, EAR } from '../sound.js';
export const sounds = { one: { bd_dog: ['bd_dog_1', 'bd_dog_2'] }, loop: { bd_wind: ['bd_wind_loop', 22], bd_hum: ['bd_hum_loop', 8], bd_tube: ['bd_tube_loop', 7], bd_factory: ['bd_factory_loop', 18] } };
// how loud, 0..1
export const LOUD = { wind: .34, factory: .22, hum: .4, tube: .22, dog: .32, room: .3 };
// the poles of pieces/corner/things.js: where the grey cans hang, where the tube lights are
const CANS = [[2.9, 6.8, 5.5], [2.9, 6.9, -20.5], [3.1, 6.6, -42]], TUBES = [[2, 5.2, 5.5], [1.5, 5.75, -10.6], [1.9, 5.3, -20.5], [2.1, 5.1, -42]];
export function bed(S, cam) {
  addSounds('bed', sounds); const air = new T.Object3D(), can = new T.Object3D(), tube = new T.Object3D(); let t = Math.random() * 60, room = 1, dog = 18 + Math.random() * 25;
  const near = (o, list) => { let b = null, d = 1e9; for (const p of list) { const q = (p[0] - cam.position.x) ** 2 + (p[1] - cam.position.y) ** 2 + (p[2] - cam.position.z) ** 2; if (q < d) { d = q; b = p; } } o.position.set(...b); };
  return { step(dt) {
    t += dt; EAR.at = cam.position; air.position.copy(cam.position); near(can, CANS); near(tube, TUBES); room += ((S.indoors ? LOUD.room : 1) - room) * (1 - Math.exp(-4 * dt));
    // the wind comes and goes slowly, the factory is a little louder further down the street
    hum(air, 'bd_wind', LOUD.wind * room * (.75 + .25 * Math.sin(t * .13) + .15 * Math.sin(t * .31)), 1); hum(air, 'bd_factory', LOUD.factory * room * (1 + Math.min(1, Math.max(0, -cam.position.z / 60))), 1);
    hum(can, 'bd_hum', LOUD.hum * room, 1); hum(tube, 'bd_tube', LOUD.tube * room, 1);
    if ((dog -= dt) < 0) { dog = Math.random() < .3 ? 2.5 + Math.random() * 2 : 30 + Math.random() * 60; say(air, 'bd_dog', LOUD.dog * room * (.6 + Math.random() * .4), .96); }
  } };
}
