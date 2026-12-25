// The waitress outside: she comes through the kitchen door into the snow, in her slippers, the cigarette in her mouth, the tray in her right hand; hangs it up, looks at him, and goes in again.
//   const C = await carhop(S, H, A, o): o.way = [[x, z], ...] from the kitchen to where she hangs it up, o.face = which way she stands there, o.tray, o.slip = [left, right], o.cig = names of the parts, o.hook() = { at: [x, y, z], ry } where it hangs. C.go() -> she brings it. C.step(dt) every frame. C.pos, C.stage: 'in', 'out', 'hang', 'look', 'back'
// Everything in the axes of the asset A. Her walk is her own clip; her right arm is held as when she lifts the jug (clip `pour`), only for the last hand's breadth it reaches (../home/limbs.js).
import * as T from 'three';
import { person, wrap } from '../../pieces/corner/people/person.js';
import { LOOPS, RATE } from '../../pieces/corner/people/waitress.js';
import { smoke } from '../../pieces/corner/santa/life.js';
import { limbs } from '../home/limbs.js';
import { put } from './eat.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, ONE = V(1, 1, 1), UP = V(0, 1, 0);
export const HANG = { reach: .7, there: 1.25, off: 1.7, look: 2.6, big: 1.3 };
export async function carhop(S, H, A, o) {
  const root = A.root; root.updateMatrixWorld(true); const v = V(), a = V(), b = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), m = new T.Matrix4(), w = (x, z, y = 0) => root.localToWorld(V(x, y, z)), at0 = w(...o.way[0]), ry = root.rotation.y;
  const p = await person(S, 'waitress', { at: at0.toArray(), yaw: ry, loops: LOOPS, pace: .81, rate: RATE, alone: 1 }), B = p.B.bones, bone = n => B['mixamorig_' + n], L = limbs(p.B), hand = bone('RightHand');
  // her arm with the tray: what the clip says at one moment
  const HOLD = [], clip = p.B.clips.find(c => c.name === 'pour'); for (const t of clip.tracks) { const n = t.name.match(/mixamorig_?:?(Right(?:Shoulder|Arm|ForeArm|Hand\w*))\.quaternion/); if (n && bone(n[1])) HOLD.push([bone(n[1]), new T.Quaternion().fromArray(t.createInterpolant().evaluate(.93))]); }
  // measured once on her: slippers over her shoes, the cigarette where it sits when she pulls on it
  p.step(0); const rel = {}; for (const [s, n] of [['Left', o.slip[0]], ['Right', o.slip[1]]]) { a.setFromMatrixPosition(bone(s + 'Foot').matrixWorld); b.setFromMatrixPosition(bone(s + 'ToeBase').matrixWorld); const y = Math.atan2(b.x - a.x, b.z - a.z); v.copy(a).lerp(b, .55); v.y = p.pos.y; rel[n] = [bone(s + 'Foot'), bone(s + 'Foot').matrixWorld.clone().invert().multiply(new T.Matrix4().compose(v, q.setFromAxisAngle(UP, y), ONE))]; }
  { for (const n in p.w) p.w[n] = 0; p.w.smoke = 1; p.A.smoke.time = 2.3; const was = p.now; p.go('smoke'); p.A.smoke.time = 2.3; p.w.smoke = 1; p.step(0); a.setFromMatrixPosition(bone('RightHandIndex2').matrixWorld); b.setFromMatrixPosition(bone('RightHandMiddle2').matrixWorld); a.lerp(b, .5); hand.getWorldQuaternion(q); const lips = L.mouth(V()); v.set(0, 0, 1).applyQuaternion(q); const f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)); f.y = -.28; f.x += Math.cos(p.yaw) * .35; f.z -= Math.sin(p.yaw) * .35; q.setFromUnitVectors(V(0, 0, 1), f.normalize()); const M = new T.Matrix4().compose(lips.clone().add(V(Math.cos(p.yaw) * .012, o.lip ?? .040, -Math.sin(p.yaw) * .012)).addScaledVector(f, .004), q, ONE); rel[o.cig] = [bone('Head'), bone('Head').matrixWorld.clone().invert().multiply(M)]; for (const n in p.w) p.w[n] = 0; p.go(was); p.w[was] = 1; }
  const fume = smoke(S.scene, [.003, .013]), tip = V(); let stage = 'in', i = 0, t = 0, held = 0, look = 0, from = null; const P = A.parts, set = (n, on) => { if (P[n]) P[n].visible = on; };
  const show = on => { p.B.root.visible = on; for (const n of [...o.slip, o.cig]) set(n, on); }; show(false);
  // where the tray is when she carries it: flat on her fist, a little before it
  const carried = () => { a.setFromMatrixPosition(hand.matrixWorld); b.setFromMatrixPosition((bone('RightHandMiddle1') || hand).matrixWorld); a.lerp(b, .7); const y = p.yaw; a.x += Math.sin(y) * .15 - Math.cos(y) * .10; a.z += Math.cos(y) * .15 + Math.sin(y) * .10; a.y += .035; return m.compose(a, q.setFromAxisAngle(UP, y + Math.PI / 2), V(HANG.big, HANG.big, HANG.big)); };
  const C = { p, get stage() { return stage; }, get pos() { return p.pos; }, get out() { return stage !== 'in'; }, get hung() { return stage === 'look' || stage === 'back' || (stage === 'hang' && t > HANG.off); },
    go() { if (stage !== 'in') return false; stage = 'out'; i = 1; t = 0; p.pos.copy(w(...o.way[0])); p.yaw = ry + Math.atan2(o.way[1][0] - o.way[0][0], o.way[1][1] - o.way[0][1]); p.go('walk'); p.w.stand = 0; p.w.walk = 1; held = 1; S.carhop = C; show(true); o.take?.(); return true; },
    gone() { stage = 'in'; held = 0; show(false); if (S.carhop === C) S.carhop = null; fume.step(9, tip, false); },
    step(dt) { if (stage === 'in') { fume.step(dt, tip, false); return; } t += dt; root.updateWorldMatrix(true, false); const last = o.way.length - 1;
      if (stage === 'out') { if (p.walk(...(v.copy(w(...o.way[i])), [v.x, v.z]), dt)) { if (++i > last) { stage = 'hang'; t = 0; p.go('stand'); } } }
      else if (stage === 'hang') { if (p.face(ry + o.face, dt, 5) > .1 && t > .05) t = .05; if (t > HANG.off + .5) { stage = 'look'; t = 0; p.go('glance'); } }
      else if (stage === 'look') { p.face(ry + o.face, dt, 3); if (t > HANG.look) { stage = 'back'; i = last - 1; p.go('walk'); } }
      else if (stage === 'back') { if (p.walk(...(v.copy(w(...o.way[i])), [v.x, v.z]), dt) && --i < 0) { C.gone(); return; } }
      p.step(dt); held += ((stage === 'out' || (stage === 'hang' && t < HANG.off) ? 1 : 0) - held) * (1 - Math.exp(-9 * dt)); const k = held < .002 ? 0 : held; if (k) for (const [g, x] of HOLD) g.quaternion.slerp(x, k); p.B.root.updateMatrixWorld(true);
      const near = Math.hypot(H.P.pos.x - p.pos.x, H.P.pos.z - p.pos.z) < 6, side = wrap(Math.atan2(H.P.pos.x - p.pos.x, H.P.pos.z - p.pos.z) - p.yaw), want = near && Math.abs(side) < 1.9 && stage !== 'hang' ? Math.max(-.8, Math.min(.8, side)) * (stage === 'look' ? 1 : .55) : 0; look += (want - look) * (1 - Math.exp(-4 * dt)); for (const [n, z] of [['Neck', .35], ['Head', .65]]) { const g = bone(n); g.parent.getWorldQuaternion(q); q2.setFromAxisAngle(UP, look * z).multiply(q); g.quaternion.premultiply(q2).premultiply(q.invert()); g.updateWorldMatrix(false, true); }
      const T1 = P[o.tray]; if (stage === 'out') { put(T1, carried()); T1.scale.setScalar(HANG.big); from = null; } else if (stage === 'hang') { if (!from) { from = { p: T1.position.clone(), q: T1.quaternion.clone() }; } const h = o.hook(), u = sm(t, HANG.reach - .4, HANG.there); T1.position.lerpVectors(from.p, v.set(...h.at), u); T1.position.y += Math.sin(u * Math.PI) * .07; T1.quaternion.slerpQuaternions(from.q, q.setFromAxisAngle(UP, h.ry), u);
        // her hand stays at its near edge until it hangs
        v.set(0, .01, 0).applyMatrix4(T1.matrixWorld.compose(T1.position, T1.quaternion, T1.scale).premultiply(root.matrixWorld)); a.set(p.pos.x, v.y, p.pos.z).sub(v).normalize().multiplyScalar(.24); L.arm('Right', v.add(a), sm(t, .05, .4) * (1 - sm(t, HANG.off, HANG.off + .4))); p.B.root.updateMatrixWorld(true); }
      for (const n in rel) put(P[n], m.multiplyMatrices(rel[n][0].matrixWorld, rel[n][1])); tip.set(0, 0, .065); P[o.cig].updateWorldMatrix(true, false); tip.applyMatrix4(P[o.cig].matrixWorld); fume.step(dt, tip, true); } };
  return C;
}
