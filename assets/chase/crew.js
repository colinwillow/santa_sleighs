// WHO IS IN THE TRUCK: Nick stands in the bed with both hands on the grips, boots wide apart; Roger sits at the wheel. They only stand and sit: what they are told comes from page.js.
import * as T from 'three';
import { body } from '../../pieces/corner/santa/body.js';
import { sitting } from '../../pieces/corner/santa/sit/sit.js';
import { clasp } from '../../pieces/corner/santa/clasp.js';
import { rig } from '../../pieces/corner/santa/rig.js';
import { hat, beard } from '../../pieces/corner/santa/hat.js';
import { BED } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), Y = V(0, 1, 0), sm = x => x * x * (3 - 2 * x);
export async function crew(S, truck, W) {
  const B = await body(S.scene), E = await body(S.scene, 'elf'), C = clasp(B), R = rig(B), swing = hat(B), chin = beard(B), mix = new T.AnimationMixer(B.model), clip = B.clips.find(c => c.name === 'calm') || B.clips[0], act = mix.clipAction(clip); act.play();
  const sit = await sitting({ mix: new T.AnimationMixer(E.model), act: {}, D: {}, sit: 'elf/' }, 'sit_sleigh'), CE = clasp(E); sit.setEffectiveWeight(1);
  const bone = n => B.bones['mixamorig_' + n], tilt = W.M.parts.tilt, base = W.M.root, G = BED.grip, q = new T.Quaternion(), q2 = new T.Quaternion(), m = new T.Matrix4(), p = V(), a = V(), b = V(), s = V(), N = { B, E, lean: 0, yaw: 0, t: 0 }; let shot = 0;
  // his two boots stand on the planks until the gun has turned so far that he has to take a step
  const feet = [['Left', 1], ['Right', -1]].map(([side, x]) => ({ side, x, at: V(), from: V(), to: V(), k: 1, yaw: 0, y0: 0, y1: 0 })), spot = (f, o) => { const w = N.yaw, bk = BED.back + .04 + (f.x > 0 ? -BED.step[0] : BED.step[1]); return o.set(f.x * BED.wide + N.lean * .4, 0, -bk).applyAxisAngle(Y, w); }; for (const f of feet) { spot(f, f.at); f.to.copy(f.at); }
  const lift = B.root.localToWorld(V()).y; { mix.update(0); B.root.updateMatrixWorld(true); } const ankle = V().setFromMatrixPosition(bone('LeftFoot').matrixWorld).y - lift;
  const bent = new Map(); N.step = (dt, I, J) => { N.t += dt; C.tick(dt); /* the mixer only writes what has changed: what was bent has to be put back first */ for (const [o, k] of bent) o.quaternion.copy(k); bent.clear(); N.lean = damp(N.lean, I.lean * BED.lean, 7, dt); N.yaw = damp(N.yaw, W.yaw, 14, dt); shot = damp(shot, W.fire && W.spin > .9 ? 1 : 0, 12, dt); base.updateWorldMatrix(true, false); base.matrixWorld.decompose(a, q, s);
    const root = B.root; if (root.parent !== S.scene) S.scene.add(root); p.set(N.lean, 0, -BED.back - W.kick * .012).applyAxisAngle(Y, N.yaw); root.position.copy(base.localToWorld(p)); root.quaternion.copy(q).multiply(q2.setFromAxisAngle(Y, N.yaw)); act.time = (act.time + dt) % clip.duration; mix.update(0); B.model.position.set(0, -BED.down - Math.sin(N.t * 1.9) * .008, 0); root.updateMatrixWorld(true);
    // he leans into the gun, and away from where the bed tips
    const sp = bone('Spine'), sp1 = bone('Spine1'), hd = bone('Head'), wx = a.set(1, 0, 0).applyQuaternion(root.quaternion).clone(), wz = b.set(0, 0, 1).applyQuaternion(root.quaternion).clone(), bend = (o, ax, k) => { if (!bent.has(o)) bent.set(o, o.quaternion.clone()); o.parent.getWorldQuaternion(q2).invert(); p.copy(ax).applyQuaternion(q2); o.quaternion.premultiply(q2.setFromAxisAngle(p, k)); o.updateMatrixWorld(true); }; const shake = shot * Math.sin(N.t * 88) * .007; bend(sp, wx, -.04 + shot * .05 + shake); bend(sp, wz, -N.lean * BED.tilt / BED.lean - J.roll * .8); bend(sp1, wx, -.02 + shake); bend(hd, wx, -.18 - W.pitch * .5 + shake);
    // boots
    for (const f of feet) { spot(f, p); if (f.k >= 1 && p.distanceTo(f.at) > .20 && feet.every(o => o.k >= 1)) { f.k = 0; f.from.copy(f.at); f.to.copy(p); f.y0 = f.yaw; f.y1 = N.yaw; } if (f.k < 1) { f.k = Math.min(1, f.k + dt / .2); f.at.lerpVectors(f.from, f.to, sm(f.k)); f.yaw = f.y0 + (f.y1 - f.y0) * sm(f.k); } p.copy(f.at); p.y = ankle + Math.sin(Math.PI * f.k) * (f.k < 1 ? .12 : 0); base.localToWorld(p); const ft = bone(f.side + 'Foot'); base.getWorldQuaternion(q2); ft.getWorldQuaternion(q); a.set(f.x * .7, 0, .75).applyAxisAngle(Y, f.yaw).applyQuaternion(q2); R.foot(f.side, p.clone(), { k: 1, pole: a.clone() }); }
    root.updateMatrixWorld(true); tilt.updateWorldMatrix(true, false); for (const [side, x] of [['Left', 1], ['Right', -1]]) C.bar(side, tilt, [x * G.x, G.y, G.z], [0, 1, 0], .025, 1); swing?.(dt); chin?.(dt);
    // Roger
    const T0 = truck.root; T0.updateWorldMatrix(true, false); E.root.position.copy(T0.localToWorld(p.copy(N.seat))); T0.getWorldQuaternion(E.root.quaternion); sit.time = (sit.time + dt) % sit.getClip().duration; sit.getMixer().update(0); E.root.updateMatrixWorld(true); CE.tick(dt); const st = truck.parts.steer; if (st) for (const side of ['Left', 'Right']) CE.rim(side, st, [0, 0, 0], [0, 1, 0], .213, .016); };
  N.seat = V(.46, .64, -.12); N.C = C; N.R = R; return N;
}
