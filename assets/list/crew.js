// THE TWO IN THE SLEIGH. Nick has both fists on the bar and sees nothing special. Murray sits turned to the stove pipe with his headphones on: takes a rocket out of the crate, holds it in the pipe's back end, shoves it in when it is time.
import * as T from 'three';
import { body } from '../../pieces/corner/santa/body.js';
import { sitting } from '../../pieces/corner/santa/sit/sit.js';
import { clasp } from '../../pieces/corner/santa/clasp.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { make } from '../kit.js';
import { SET } from './index.js';
import { AT } from './sleigh.js';
import { ROCKET } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (a, b, x) => { const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export async function crew(scene, B, A) {
  const hull = A.parts.body, E = await body(scene, 'elf'), M = { santa: { B, mix: new T.AnimationMixer(B.model), act: {}, D: {} }, elf: { B: E, mix: new T.AnimationMixer(E.model), act: {}, D: {}, sit: 'elf/' } }, C = {}; for (const n in M) { C[n] = await sitting(M[n], 'sit_sleigh'); C[n].setEffectiveWeight(1); }
  const CL = clasp(B), R = rig(E), H = await make(SET, 'phones'), eb = E.bones, head = eb.mixamorig_Head, load = A.parts.load, q = new T.Quaternion(), a = V(), b = V(), s = V(), d = V(), eu = new T.Euler(), br = V(...AT.breech), rk = [0, 1, 2, 3, 4, 5].map(i => A.parts['rk' + i]), had = rk.map(g => g.position.y); scene.add(H.root); const Q = { E, H, t: 9, ready: true, shove: 0, kind: 0, look: 0, lookTo: 0, glance: 0, nick: 0, nod: 0, next: 0, load: ROCKET.load };
  // the rocket he has: from the crate (k = 0) to the back end of the pipe (k = 1), half in; shove: the rest of the way
  const paths = [V(AT.crate[0] - .2, AT.crate[1] + .75, AT.crate[2] + .30), V(-.72, 1.75, -.40), V(br.x, br.y, br.z - .34)], rot = [[-1.2, .3], [-.6, .1], [0, 0]];
  Q.fire = () => { if (!Q.ready || Q.t < Q.load) return false; Q.ready = false; Q.shove = .001; return true; };
  Q.step = dt => { CL.tick(dt); R.tick(dt); if (Q.shove > 0) { Q.shove += dt / .10; if (Q.shove >= 1) { Q.shove = 0; Q.t = 0; Q.next = (Q.next + 1) % 6; Q.kind = [0, 1, 2, 2, 0, 1][Q.next]; } } else if (Q.t < Q.load) { Q.t += dt; if (Q.t >= Q.load) { Q.ready = true; Q.click = 1; } }
    const k = Q.ready || Q.shove ? 1 : sm(.12, .88, Q.t / Q.load), i = k < .5 ? 0 : 1, f = k < .5 ? k * 2 : k * 2 - 1; a.lerpVectors(paths[i], paths[i + 1], f); if (Q.shove) a.z += Q.shove * .62; const show = Q.shove || Q.t / Q.load > .12; load.position.copy(a); if (!show) load.position.set(0, -50, 0); load.rotation.set(rot[i][0] + (rot[i + 1][0] - rot[i][0]) * f, rot[i][1] + (rot[i + 1][1] - rot[i][1]) * f, 0, 'YXZ'); rk.forEach((g, n) => { g.position.y = damp(g.position.y, n === Q.next && !(Q.ready || Q.shove) && Q.t / Q.load > .12 ? had[n] - .5 : had[n], 14, dt); });
    hull.updateWorldMatrix(true, true);
    for (const n of ['santa', 'elf']) { const c = C[n], X = M[n].B; hull.matrixWorld.decompose(s, q, d); X.root.position.copy(hull.localToWorld(s.set(...AT[n]))); X.root.quaternion.copy(q); if (n === 'elf') X.root.rotateY(-.92); c.time = (c.time + dt) % c.getClip().duration; M[n].mix.update(0);
      if (n === 'elf') { eb.mixamorig_Spine1?.rotateY(-.10); Q.lookT = (Q.lookT || 0) - dt; if (Q.lookT < 0) { Q.lookT = .7 + Math.random() * 1.8; Q.lookTo = Math.random() < .45 ? -.25 : .75 + Math.random() * .3; } Q.look = damp(Q.look, Q.watch ? .9 : Q.lookTo, 7, dt); head.rotateY(Q.look * .8); head.rotateX(-.08 + Q.nod * Math.sin(Q.nodT = (Q.nodT || 0) + dt * 24) * .2); Q.nod = Math.max(0, Q.nod - dt); } else { const h = X.bones.mixamorig_Head; Q.nick = damp(Q.nick, Q.glance, 5, dt); if (h) h.rotateY(Q.nick * .5); }
      X.root.updateMatrixWorld(true); }
    for (const [side, x] of [['Left', 1], ['Right', -1]]) CL.bar(side, hull, [AT.bar.x + x * AT.bar.half, AT.bar.y, AT.bar.z], [x, 0, 0], AT.bar.r, 1);
    // both hands on the rocket, or on their way to the next one
    const g = Q.ready || Q.shove || Q.t / Q.load > .12 ? load : rk[(Q.next + 1) % 6]; g.updateWorldMatrix(true, false); for (const [side, z, x] of [['Left', -.24, .13], ['Right', -.06, -.10]]) { a.set(x, .05, z).applyMatrix4(g.matrixWorld); d.set(0, 0, 1).transformDirection(g.matrixWorld); R.hand(side, a, { k: Math.min(1, Q.t * 5), along: d }); }
    // the headphones sit on his head, over the hat
    E.root.updateMatrixWorld(true); head.matrixWorld.decompose(a, q, s); H.root.position.copy(b.set(0, .16 / (s.x || 1), .03 / (s.x || 1)).applyMatrix4(head.matrixWorld)); H.root.quaternion.copy(q); };
  return Q;
}
