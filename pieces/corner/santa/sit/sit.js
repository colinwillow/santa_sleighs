// Santa's sitting clips: sit_booth (hands on the table), sit_stool (hands on his thighs, feet hang), sit_sleigh (fists round the levers),
// sit_counter (hands on the diner's counter, boots on the rail) and sit_counter_drink (one swig from a glass, 3.8 s, starts and ends as sit_counter).
//   const s = await sitting(H.M, 'sit_booth');      once
//   s.sit(dt);                                       every frame while he sits, INSTEAD of M.pose: his other clips are silenced, the drunk ones too
// Then place him: H.B.root on the FLOOR right under the middle of the seat, facing the table (sleigh: the origin of its part 'body'), H.B.model at 0, 0, 0.
// The swig: const d = await sitting(H.M, 'sit_counter_drink'); d.go(); then d.sit(dt) instead of s.sit(dt) until d.done, then s.sit(dt) again. They fade into each other by themselves. When he gets up, turn the weight of BOTH to 0.
//   d.glass = { from, to: when the hand holds it (0..1 of the clip, d.at says where he is), at, turn: its foot's place and its turn in the bone mixamorig_RightHand, stand: where it stands before and after, from the floor under the seat, his right = -x }
// Blending by hand: s is an ordinary three.js action, silent until you turn its weight up.
import * as T from 'three';
const FADE = .2;
// sitting(M, name, true) = the same the other way round: what his right hand does his left does (glass.hand says which)
const swap = n => n.replace(/Left|Right/, x => x === 'Left' ? 'Right' : 'Left'), flip = v => v.map((x, i) => i % 4 === 1 || i % 4 === 2 ? -x : x);
export async function sitting(M, name, other) {
  const r = await (await fetch(new URL(`./${M.sit || ''}${name}.json`, import.meta.url))).json(); if (other) { r.hips = r.hips.map((x, i) => i % 3 ? x : -x); r.tr = Object.fromEntries(Object.entries(r.tr).map(([n, v]) => [swap(n), flip(v)])); if (r.glass) { const g = r.glass; r.glass = { ...g, at: [-g.at[0], g.at[1], g.at[2]], turn: flip(g.turn), stand: [-g.stand[0], g.stand[1], g.stand[2]] }; } name += '_other'; } if (r.glass) r.glass.hand = other ? 'Left' : 'Right'; const t = Array.from({ length: r.frames }, (_, i) => i / r.fps);
  const a = M.mix.clipAction(new T.AnimationClip(name, -1, [new T.VectorKeyframeTrack('mixamorig_Hips.position', t, r.hips), ...Object.entries(r.tr).map(([n, v]) => new T.QuaternionKeyframeTrack(n + '.quaternion', t, v))]));
  a.play(); a.paused = true; a.setEffectiveWeight(0);
  // what else moves him (the elf's fidgeting, santa/elfish.js) stops as soon as he sits
  const weigh = a.setEffectiveWeight; a.setEffectiveWeight = w => { if (w > 0) M.quiet?.(); return weigh.call(a, w); };
  const all = M.sits ||= new Set(), len = a.getClip().duration; all.add(a); a.glass = r.glass; a.marks = r.marks; Object.defineProperties(a, { at: { get: () => a.time / len }, done: { get: () => !!r.once && a.time >= len } }); a.go = () => { a.time = 0; };
  a.sit = dt => { M.D.play?.(0, 0, 0, dt); for (const n in M.act) M.act[n].setEffectiveWeight(0); let o = 0; for (const b of all) if (b !== a) { const w = Math.max(0, b.getEffectiveWeight() - dt / FADE); b.setEffectiveWeight(w); o = Math.max(o, w); } a.setEffectiveWeight(1 - Math.min(1, o)); a.time = r.once ? Math.min(len, a.time + dt) : (a.time + dt) % len; M.mix.update(0); };
  return a;
}
