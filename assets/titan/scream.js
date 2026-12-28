// MURRAY SCREAMS: his eyes pop out, his jaw drops. Real shapes on his head bone, seen only while he yells (seats.js: Q.shout).
//   const X = scream(E.bones.mixamorig_Head); X.step(dt, on)
import * as T from 'three';
import { Build } from '../../pieces/corner/build.js';
import { paints } from '../slope/land.js';
const SKIN = 0xb9654d, DARK = 0x2b0f10, WHITE = 0xe9e2c8, RED = 0xa8342c, HAIR = 0x4a2c1c;
// where on his face, in metres: x to his left, up, out of the face. He looks a little to one side in his own model
export const FACE = { eyes: [[-.030, .130, .158, .056], [.076, .124, .150, .064]], mouth: [.040, .046, .132], yaw: .16 };
// how loud each of his four screams is (audio/ro_scream_1..4.mp3), twenty numbers a second from 0 to 9: his jaw goes with it
export const LOUD = ['6999999999898999998888888888888888777777766', '18999887777777777877873000698998757789975889975899875599999998776654', '1117777522333322148899888875212222211111013898888888889999986520233433322211100000000399999999988889998887888777777654', '69898999961100002698899999971100001877832279988998538899988895110002789998888888888888888777753'];
export const VOICE = { loud: 1.4, /* everything else while he screams */ duck: .32, loops: .4 };
export function scream(head) {
  const M = paints(), top = new T.Group(), jaw = new T.Group(), eyes = []; top.rotation.x = Math.PI; head.add(top); let k = 0, v = 0, t = 0, m = .7;
  const ball = (B, x, y, z, a, b, c, o) => B.add(new T.SphereGeometry(1, 14, 10).scale(a, b, c).translate(x, y, z), o), put = (B, G) => { for (const m of B.meshes(M)) { m.frustumCulled = false; G.add(m); } };
  for (const [i, [x, y, z, r]] of FACE.eyes.entries()) { const G = new T.Group(), B = new Build(); ball(B, 0, 0, 0, r, r * 1.12, r * .8, { c: WHITE, ink: .006, hull: 1 }); ball(B, .002, 0, r * .74, r * .20, r * .22, r * .12, { c: 0x14100c, ink: 0 }); B.push(0, r * 1.62, r * .1, 0); B.add(new T.BoxGeometry(r * 1.7, r * .34, r * .4).rotateZ(i ? -.30 : .30), { c: HAIR, ink: 0 }); B.pop(); put(B, G); G.position.set(x, y, z); G.rotation.y = FACE.yaw; top.add(G); eyes.push(G); }
  { const B = new Build(); ball(B, 0, -.075, -.02, .172, .150, .115, { c: SKIN, ink: .007, hull: 1 }); ball(B, 0, -.060, .032, .140, .122, .082, { c: DARK, ink: .004, hull: 1 }); ball(B, 0, -.128, .070, .078, .040, .050, { c: RED, ink: 0 }); for (const [x, y, w, h] of [[.080, .010, .034, .044], [-.092, .008, .030, .038], [-.062, -.150, .030, .034]]) B.add(new T.BoxGeometry(w, h, .02).translate(x, y, y < -.1 ? .080 : .082), { c: WHITE, ink: .003, hull: 1 }); put(B, jaw); jaw.position.set(...FACE.mouth); jaw.rotation.y = FACE.yaw; top.add(jaw); }
  top.visible = false; const X = { top, jaw, eyes, get k() { return k; }, step(dt, on, open = .7) { t += dt; v += (420 * ((on ? 1 : 0) - k) - 22 * v) * dt; k = Math.max(0, k + v * dt); top.visible = k > .06; if (!top.visible) return; const q = Math.sin(t * 61) * .035 + Math.sin(t * 37) * .03; eyes.forEach((G, i) => G.scale.setScalar(k * (1 + (i ? q : -q) * 1.4))); m += (open - m) * (1 - Math.exp(-26 * dt)); jaw.scale.set(k * (1.06 - m * .12 - q * .8), k * (.42 + .78 * m + q * 1.4), Math.min(1, k)); } };
  return X;
}
