// ?garage=1 without the joined town: the garage has its outside here too (front.js), otherwise one sees the back of the room's own walls from the street, with every beam's ink coming through. Same rule as in z_garage.js: not there while the camera is in the room.
import { front } from './front.js';
import { ROOMW as R, GZ } from './plan.js';
export function alone(S, H, cam, G) {
  const F = front(S), inn = p => p.x > R.x0 && p.x < R.x1 && p.z > R.z0 && p.z < R.z1; S.scene.add(F);
  const see = () => { const c = cam.position; F.visible = !inn(c) && !(inn(H.P.pos) && c.z > GZ - .3); }, step = G.step; G.step = dt => { step(dt); see(); }; see(); return F;
}
