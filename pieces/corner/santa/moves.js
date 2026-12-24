// How he moves. The numbers are the game's live ones (src/07_player.js, 08_select.js, 10_update.js, 07f_stepglide.js); everything Santa meets there (guns, enemies, jets) stayed behind.
import * as T from 'three';
export const RUN = 6.8;
const STAND = ['calm'], LOOP = { calm: 1, float: 1 };
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), sm = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp;
export function mover(B) {
  const mix = new T.AnimationMixer(B.model), act = {}, W = {};
  for (const c of B.clips) { const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0); a.paused = true; act[c.name] = a; W[c.name] = 0; } W.calm = 1;
  const P = { pos: new T.Vector3(), vel: new T.Vector3(), yaw: Math.PI, grounded: true, t: 0 };
  function pose(dt) {
    const lo = { calm: 1 }; let s = 0; for (const n in act) { W[n] = damp(W[n], lo[n] || 0, 9, dt); s += W[n]; }
    for (const n in act) { const a = act[n]; a.setEffectiveWeight(W[n] / s); if (LOOP[n]) a.time = (a.time + dt) % a.getClip().duration; } mix.update(0);
  }
  return { P, step(dt) { P.t += dt; pose(dt); B.root.position.copy(P.pos); B.root.rotation.y = P.yaw; B.root.updateMatrixWorld(true); } };
}
