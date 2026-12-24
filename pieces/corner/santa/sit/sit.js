// Santa's sitting clips: sit_booth (hands on the table), sit_stool (hands on his thighs, feet hang), sit_sleigh (fists round the levers).
//   const s = await sitting(H.M, 'sit_booth');      once
//   s.sit(dt);                                       every frame while he sits, INSTEAD of M.pose: his other clips are silenced, the drunk ones too
// Then place him: H.B.root on the FLOOR right under the middle of the seat, facing the table (sleigh: the origin of its part 'body'), H.B.model at 0, 0, 0.
// Blending by hand: s is an ordinary three.js action, silent until you turn its weight up.
import * as T from 'three';
export async function sitting(M, name) {
  const r = await (await fetch(new URL(`./${M.sit || ''}${name}.json`, import.meta.url))).json(), t = Array.from({ length: r.frames }, (_, i) => i / r.fps);
  const a = M.mix.clipAction(new T.AnimationClip(name, -1, [new T.VectorKeyframeTrack('mixamorig_Hips.position', t, r.hips), ...Object.entries(r.tr).map(([n, v]) => new T.QuaternionKeyframeTrack(n + '.quaternion', t, v))]));
  a.play(); a.paused = true; a.setEffectiveWeight(0);
  a.sit = dt => { M.D.play?.(0, 0, 0, dt); for (const n in M.act) M.act[n].setEffectiveWeight(0); a.setEffectiveWeight(1); a.time = (a.time + dt) % a.getClip().duration; M.mix.update(0); };
  return a;
}
