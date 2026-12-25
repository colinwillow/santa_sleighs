// Puts the clips of moves.json onto a person (pieces/corner/people/person.js): after this p.go('lie'), p.go('slap') ... work like his own. The names that go round must be in `loops` when the person is made: LOOPS.
import * as T from 'three';
export const LOOPS = ['lie', 'side', 'peek', 'run'], PACE = { run: 3.33 };
export async function moves(p, url = new URL('./moves.json', import.meta.url)) {
  const J = await (await fetch(url)).json(), info = {};
  for (const n in J) { const r = J[n], t = Array.from({ length: r.frames }, (_, i) => i / r.fps); const a = p.mix.clipAction(new T.AnimationClip(n, (r.frames - 1) / r.fps, [new T.VectorKeyframeTrack('mixamorig_Hips.position', t, r.hips), ...Object.entries(r.tr).map(([k, v]) => new T.QuaternionKeyframeTrack(k + '.quaternion', v.length > 4 ? t : [0], v))])); a.play(); a.paused = true; a.setEffectiveWeight(0); p.A[n] = a; p.w[n] = 0; info[n] = r; }
  // from one clip into the next without a blend: only where the last picture of one is the first of the other, somewhere else in the room
  p.cut = n => { for (const k in p.w) p.w[k] = k === n ? 1 : 0; p.go(n); p.w[n] = 1; p.A[n].time = 0; };
  return info;
}
