// MURRAY SCREAMS: he tears his own eyes open (people/elfface.js: wide; the lid stays above them, the bags below), his jaw drops. Seen only while he yells (seats.js: Q.shout).
//   const X = scream(E.bones.mixamorig_Head, E); X.step(dt, on)
import * as T from 'three';
import { Build } from '../../pieces/corner/build.js';
import { paints } from '../slope/land.js';
import { elfFace } from '../../pieces/corner/people/elfface.js';
const SKIN = 0xb9654d, DARK = 0x2b0f10, WHITE = 0xe9e2c8, RED = 0xa8342c;
// where on his face, in metres: x to his left, up, out of the face. He looks a little to one side in his own model
export const FACE = { mouth: [.040, .046, .132], yaw: .16 };
// how loud each of his four screams is (audio/ro_scream_1..4.mp3), twenty numbers a second from 0 to 9: his jaw goes with it. The fourth: "PULL UP! PULL UP!" and the scream, no more "I'm pulling up" (Colin, Dec 28: he gives himself a command and then answers)
export const LOUD = ['6999999999898999998888888888888888777777766', '18999887777777777877873000698998757789975889975899875599999998776654', '1117777522333322148899888875212222211111013898888888889999986520233433322211100000000399999999988889998887888777777654', '698989999611000026988999999711002789998888888888888888777753'];
export const VOICE = { loud: 1.4, /* everything else while he screams */ duck: .32, loops: .4 };
export function scream(head, body) {
  const M = paints(), top = new T.Group(), jaw = new T.Group(), eyes = elfFace(body); top.rotation.x = Math.PI; head.add(top); let k = 0, v = 0, t = 0, m = .7;
  const ball = (B, x, y, z, a, b, c, o) => B.add(new T.SphereGeometry(1, 14, 10).scale(a, b, c).translate(x, y, z), o), put = (B, G) => { for (const m of B.meshes(M)) { m.frustumCulled = false; G.add(m); } };
  { const B = new Build(); ball(B, 0, -.075, -.02, .172, .150, .115, { c: SKIN, ink: .007, hull: 1 }); ball(B, 0, -.060, .032, .140, .122, .082, { c: DARK, ink: .004, hull: 1 }); ball(B, 0, -.128, .070, .078, .040, .050, { c: RED, ink: 0 }); for (const [x, y, w, h] of [[.080, .010, .034, .044], [-.092, .008, .030, .038], [-.062, -.150, .030, .034]]) B.add(new T.BoxGeometry(w, h, .02).translate(x, y, y < -.1 ? .080 : .082), { c: WHITE, ink: .003, hull: 1 }); put(B, jaw); jaw.position.set(...FACE.mouth); jaw.rotation.y = FACE.yaw; top.add(jaw); }
  top.visible = false; const real = body.rhead; const X = { top, jaw, eyes, get k() { return k; }, /* line: [which recording, seconds since it began], for his drawn mouths */ step(dt, on, open = .7, line = null) { t += dt; v += (420 * ((on ? 1 : 0) - k) - 22 * v) * dt; k = Math.max(0, k + v * dt); const yell = k > .06; /* Roger's own head (rogerhead.js) has mouths of its own, no ball is needed */ top.visible = yell && !real; if (real) { if (on && line) real.talk(...line); else real.say(null); if (yell) { m += (open - m) * (1 - Math.exp(-26 * dt)); eyes.set({ wide: Math.min(1, k), brow: null, x: Math.sin(t * 23) * .12, open: Math.min(1, k) * (.35 + .75 * m + Math.sin(t * 61) * .05) }); real.set({ ears: -.8 * Math.min(1, k) + Math.sin(t * 47) * .15 }); } else if (eyes.now.wide) { eyes.set({ wide: 0, x: 0, open: 0 }); real.calm(); } return; } eyes.set({ wide: yell ? Math.min(1, k) : 0, x: yell ? Math.sin(t * 23) * .12 : 0 }); if (!yell) return; const q = Math.sin(t * 61) * .035 + Math.sin(t * 37) * .03; m += (open - m) * (1 - Math.exp(-26 * dt)); jaw.scale.set(k * (1.06 - m * .12 - q * .8), k * (.42 + .78 * m + q * 1.4), Math.min(1, k)); } };
  return X;
}
