// GLORIA EXCELSIS (docs/CLUB.md), Colin's own model, forty years on the job. Here: her body, her clips and what hangs on her. Heavy, slow, dignified; never suggestive.
//   const p = await gloria(S, { at: [x, y, z], yaw })     then like everybody (person.js): p.go(name), p.walk(x, z, dt), p.face(yaw, dt), p.step(dt).   ?who=gloria shows her alone
import * as T from 'three';
import { person } from './person.js';
import { DANCES } from './gloria_dance.js';
export const MOVES = ['stand', 'walk', 'shuffle', 'twist', 'swing', 'yawn', 'bored', 'sit'], LOOPS = ['stand', 'walk', 'shuffle', 'twist', 'swing', 'sit', ...DANCES];
// played slower than they were danced; pace = metres a second of `walk` at its own speed (clips.py prints it)
export const RATE = { walk: .72, shuffle: .62, twist: .6, swing: .62, yawn: .9, stand: .8 }, FAST = {}, PACE = .68;
// what hangs on her, a spring each. pull: how hard it is drawn back, calm: how soon it is still, most: metres (lag) or radians (tilt) at the very most, give: how much of a jolt it takes
export const HANG = { belly: { lag: 1, pull: 95, calm: 5, most: .042, give: .7 }, seat: { lag: 1, pull: 120, calm: 11, most: .016, give: .45 }, hat_01: { pull: 170, calm: 9, most: .12, give: 1.1 }, hat_02: { pull: 120, calm: 6, most: .34, give: 2.2 }, ear_l: { pull: 75, calm: 2.6, most: .5, give: 6, down: 1 }, ear_r: { pull: 75, calm: 2.6, most: .5, give: 6, down: 1 } };
export function hang(B) {
  const q = new T.Quaternion(), qi = new T.Quaternion(), m = new T.Vector3(), a = new T.Vector3(), g = new T.Vector3(), ax = new T.Vector3(), up = new T.Vector3(0, 1, 0), L = Object.entries(HANG).filter(([n]) => B.bones[n]).map(([n, c]) => ({ c, b: B.bones[n], at: B.bones[n].position.clone(), rest: B.bones[n].userData.rest.clone(), was: new T.Vector3(), v0: new T.Vector3(), x: new T.Vector3(), v: new T.Vector3(), n: 0 }));
  // push(ax, ay, az): a jolt that comes from a pose laid on top of the clip (her shoulder dance), metres a second squared, once
  const extra = new T.Vector3(), run = dt => { if (dt <= 0) return; dt = Math.min(dt, .05);
    for (const h of L) { const { c, b } = h, P = b.parent; m.copy(h.at).applyMatrix4(P.matrixWorld);
      // how her body moves under it; a leap (another place, a new scene) is no jolt
      a.copy(m).sub(h.was).divideScalar(dt); h.was.copy(m); if (!h.n || a.length() > 9) { h.v0.set(0, 0, 0); h.n = 1; h.x.multiplyScalar(0); h.v.multiplyScalar(0); continue; } if (h.n < 3) { h.v0.copy(a); h.n++; } g.copy(a).sub(h.v0).divideScalar(dt).clampLength(0, 30); h.v0.copy(a);
      if (c.lag) g.add(extra); else g.y = 0;
      const k = Math.max(1, Math.ceil(dt * 120)), d = dt / k; for (let i = 0; i < k; i++) { h.v.addScaledVector(h.x, -c.pull * d).addScaledVector(g, -c.give * d); h.v.multiplyScalar(Math.exp(-c.calm * d)); h.x.addScaledVector(h.v, d); } if (h.x.length() > c.most) { h.x.setLength(c.most); h.v.multiplyScalar(.6); }
      P.getWorldQuaternion(q); qi.copy(q).invert();
      if (c.lag) { b.position.copy(h.at).add(a.copy(h.x).applyQuaternion(qi)); }
      // an earring hangs straight down whatever her head does, the hat leans with the head
      else { b.quaternion.copy(h.rest); if (c.down) { a.copy(up).applyQuaternion(qi); b.quaternion.setFromUnitVectors(up, a); if (1 - Math.abs(b.quaternion.w) > .12) b.quaternion.slerp(h.rest, .4); } const l = h.x.length(); if (l > 1e-5) { ax.set(c.down ? -h.x.z : h.x.z, 0, c.down ? h.x.x : -h.x.x).normalize().applyQuaternion(qi); b.quaternion.premultiply(q.setFromAxisAngle(ax, l)); } }
      b.updateMatrixWorld(true); } extra.set(0, 0, 0); };
  run.push = (x, y, z) => { extra.set(x, y, z); }; return run;
}
export async function gloria(S, o = {}) {
  const p = await person(S, 'gloria', { at: [0, 0, 0], yaw: 0, loops: LOOPS, pace: PACE, rate: RATE, fast: FAST, fade: .5, ...o }), H = hang(p.B), step = p.step;
  p.step = dt => { step(dt); H(dt); }; p.push = H.push; return p;
}
