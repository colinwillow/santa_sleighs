// Santa's whole-body blows and throws: smash (heavy, from over his shoulder down into the ground: the bell), sweep (quick, both fists on the handle, down across him: the candy cane), throw (standing), throw_run (while he runs), take (a letter from somebody's hand, take.mjs), belt (a bottle off his belt, also while he walks; ends where throw begins), kick (flat boot against something hip-high .75 m in front of him, then he hops, moves.py), yawn, slap (flat right hand at his side), tug (something out of his beard), tired.py.
//   const a = await act(H.M, 'smash');     once
//   a.go();                                 starts it; again while it plays = from the start
//   a.run(dt);                              every frame BEFORE H.step(dt): lays it over whatever he is doing, in and out by itself. True on the one frame in which it hits or lets go.
// act(H.M, 'sweep', true) = the same from the other side, left and right swapped (the thing then hangs on weapon_root_left).
// a.on = it plays, a.t = seconds, a.hit = second of the blow or the release, a.stop() ends it early. Weapon or thing: child of the bone weapon_root_right, handle towards weapon_tip_2.
// Only his upper body plays while he runs or walks (legs: false), his own legs carry on; standing still he puts his whole body into it.
import * as T from 'three';
export const ACTS = { smash: { hit: .8 }, sweep: { hit: .6 }, throw: { hit: .53 }, throw_run: { hit: .53, legs: false }, take: { hit: .7, in: .3 }, belt: { hit: .27, legs: false, in: .08 }, kick: { hit: .42, in: .06 }, yawn: { hit: 2.8, legs: false }, slap: { hit: .46, legs: false, in: .06 }, tug: { hit: 1.62, in: .06 } }, FADE = { in: .12, out: .22 };
const LOW = /(Hips|UpLeg|Leg|Foot|ToeBase|Toe_End)$/;
const swap = (n, v) => { const q = v.slice(); for (let i = 0; i < q.length; i += 4) { q[i + 1] *= -1; q[i + 2] *= -1; } return [n.replace(/Left|Right/, s => s === 'Left' ? 'Right' : 'Left'), q]; };
export async function act(M, name, other = false) {
  const A = ACTS[name], r = await (await fetch(new URL(`./${M.own || ''}${name}.json`, import.meta.url))).json(), t = Array.from({ length: r.frames }, (_, i) => i / r.fps), hips = other ? r.hips.map((x, i) => i % 3 ? x : -x) : r.hips, all = Object.entries(r.tr).map(([n, v]) => other ? swap(n, v) : [n, v]).map(([n, v]) => [n, new T.QuaternionKeyframeTrack(n + '.quaternion', t, v)]), len = t.at(-1);
  const mk = (tag, tracks) => { const a = M.mix.clipAction(new T.AnimationClip(name + (other ? '_other' : '') + tag, -1, tracks)); a.play(); a.paused = true; a.setEffectiveWeight(0); return a; }, up = mk('_up', all.filter(([n]) => !LOW.test(n)).map(x => x[1])), low = mk('_low', [new T.VectorKeyframeTrack('mixamorig_Hips.position', t, hips), ...all.filter(([n]) => LOW.test(n)).map(x => x[1])]);
  let k = 0, l = 0; const a = { on: false, t: 0, hit: A.hit, len, go() { a.on = true; a.t = 0; }, stop() { a.on = false; },
    run(dt) { const P = M.P, was = a.t; if (a.on) { a.t += dt; if (a.t > len - FADE.out) a.on = false; } else if (k > 0) a.t = Math.min(len, a.t + dt); else return false; const v = Math.hypot(P.vel.x, P.vel.z), still = A.legs !== false && P.grounded && v < .4 ? 1 : 0; k = Math.max(0, Math.min(1, k + (a.on ? dt / (A.in || FADE.in) : -dt / FADE.out))); l += (still - l) * (1 - Math.exp(-14 * dt));
      // the mixer shares by weight: w / (1 + w) of the pose is the blow
      const e = k * k * (3 - 2 * k), w = x => x > .998 ? 500 : x / (1 - x); up.time = low.time = Math.min(len - 1e-3, a.t); up.setEffectiveWeight(w(e)); low.setEffectiveWeight(w(e * l)); return was < A.hit && a.t >= A.hit; } };
  return a;
}
