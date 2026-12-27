// A GUN KICKS, HIS BELLY ANSWERS (Colin wants to see it in him): belly, braces and the bottles on his belt are thrown back and wobble out. Only his skin and its ink are pushed, in the shader (body.js, uBelly): no bone moves, so arms, hands and whatever he holds stay where they are.
//   B.jolt(k, yaw)   k 0..1 = how hard, yaw = where he shoots. Many small ones add up to a shiver, never to more than one hard one
//   const F = kick(B, uBelly); F.step(dt)   once a frame (santa/index.js)
import * as T from 'three';
// back, up: metres at k = 1; slow, quick: swings a second (the whole belly, and the fat on it that hops up and down); calm: how soon they die, 0..1; most: how far many may add up; low, high: from which height to which it is belly (metres in the pose he was made in), front: from where to where it is the front, rest: how much of it his sides and back do
export const KICK = { back: .068, up: .048, slow: 4.0, quick: 7.5, calm: [.15, .11], most: 1.15, low: [-.17, -.03], high: [.17, .33], front: [-.06, .20], rest: .55, one: 1.25 };
const sm = (x, [a, b]) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function kick(B, u) {
  const K = KICK, own = /Hips|Spine1?$|bottle/;
  for (const m of [B.skin, B.ink]) { const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, yes = m.skeleton.bones.map(b => own.test(b.name)), a = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { let s = 0; for (let j = 0; j < 4; j++) if (yes[I.getComponent(i, j)]) s += W.getComponent(i, j); const y = P.getY(i); a[i] = s * sm(y, K.low) * (1 - sm(y, K.high)) * (K.rest + (1 - K.rest) * sm(P.getZ(i), K.front)); } g.setAttribute('aBelly', new T.BufferAttribute(a, 1)); }
  // x, v: thrown back, h, w: hopping; both as shares of the most
  let x = 0, v = 0, h = 0, w = 0, dx = 0, dz = 0, on = false; const A = K.slow * Math.PI * 2, C = K.quick * Math.PI * 2, soft = q => K.most * Math.tanh(q / K.most);
  B.jolt = (k, yaw = 0) => { if (!(k > 0)) return; k = Math.min(1, k); const n = on ? Math.min(1, k * 1.5) : 1; dx += (-Math.sin(yaw) - dx) * n; dz += (-Math.cos(yaw) - dz) * n; v += k * A * K.one; w += k * C * K.one; on = true; };
  return { step(dt) { if (!on || !(dt > 0)) return; for (let t = Math.min(dt, .1); t > 1e-5; t -= .004) { const d = Math.min(t, .004); v += (-A * A * x - 2 * K.calm[0] * A * v) * d; x += v * d; w += (-C * C * h - 2 * K.calm[1] * C * w) * d; h += w * d; } if (Math.abs(x) + Math.abs(h) < .004 && Math.abs(v) < A * .01 && Math.abs(w) < C * .01) { x = v = h = w = 0; on = false; } u.value.set(dx * soft(x) * K.back, soft(h) * K.up, dz * soft(x) * K.back); }, get on() { return on; } };
}
