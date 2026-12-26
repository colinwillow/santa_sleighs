// He reaches in: into a dumpster, a mailbox, a car boot ('high') or a sack on the ground, a bin ('low'), up to the shoulder, looking away; rummages as long as you like; tears it out and stumbles one step back.
//   const R = await reach(H);                      once (H = what santa() gives)
//   R.start('high', yaw);                           he stands at R.stand(kind) metres in front of the near edge, looking along yaw. false = he cannot now (in the air, already in there)
//   R.out(fn);                                      it is enough: he pulls. fn() runs at the moment his hand comes free, that is when the thing should be in it. Called too early it waits until he is in
//   R.hold(lip)                                  his left hand takes a lid by its edge ({ node, at, r }, clasp.js `lip`), follows it and lets it fly when it is too high; true = he does. R.has = the hand is on it
//   R.now: '' | 'in' | 'dig' | 'tug' | 'free'       R.edge(kind) = [height, distance] of the opening he was made for      R.stop() = at once, when he is hit
// The thumbs do nothing meanwhile. Everything hangs itself into M.pose and M.ask, nothing has to be called every frame. His right hand must be empty: hide what he holds while R.now is not ''.
import * as T from 'three';
import { rig } from '../rig.js';
import { clasp } from '../clasp.js';
// the hand on a lid: seconds to get there and to come back, how high over his shoulder and how far from it he lets go
const GRAB = { on: .13, off: .2, high: .75, far: .95 };
const FADE = .12, NONE = { x: 0, y: 0, raw: 0, jump: false, roll: null, slide: false };
export async function reach(H) {
  const { M, P, B, I } = H, own = B.W.own || 'three/', load = async k => { const r = await (await fetch(new URL(`./${own}reach_${k}.json`, import.meta.url))).json(), t = Array.from({ length: r.frames }, (_, i) => i / r.fps), a = M.mix.clipAction(new T.AnimationClip('reach_' + k, -1, [new T.VectorKeyframeTrack('mixamorig_Hips.position', t, r.hips), ...Object.entries(r.tr).map(([n, v]) => new T.QuaternionKeyframeTrack(n + '.quaternion', t, v))])); a.play(); a.paused = true; a.setEffectiveWeight(0); return { r, a }; };
  const C = { high: await load('high'), low: await load('low') }; let c = null, t = 0, w = 0, want = false, fn = null, leave = false, yaw = 0;
  const went = x => { const g = c.r.go, f = Math.min(g.length - 1.001, x * c.r.fps), i = Math.floor(f); return g[i] + (g[i + 1] - g[i]) * (f - i); };
  // the elf is wider than a bin: in there he is small from the waist up (dive.py, `tuck`)
  const waist = B.bones.mixamorig_Spine, tuck = () => { const u = c?.r.tuck; if (u || waist.scale.x !== 1) waist.scale.setScalar(u ? 1 - .5 * w * u[Math.min(u.length - 1, Math.round(t * c.r.fps))] : 1); };
  const ask = M.ask, pose = M.pose; M.ask = (i, y) => { if (!c || leave) return ask(i, y); i.jump = false; i.roll = null; i.slide = false; ask(NONE, y); };
  // the left hand on a lid: on the way there it is quick, then the lid is what leads it
  const CL = clasp(B), RI = rig(B), at = new T.Vector3(), sh = new T.Vector3(); let lid = null, kl = 0, fly = false;
  const lift = dt => { if (!lid) return; at.fromArray(lid.at); lid.node.updateWorldMatrix(true, false); at.applyMatrix4(lid.node.matrixWorld); sh.setFromMatrixPosition(B.bones.mixamorig_LeftArm.matrixWorld); if (leave || at.y > sh.y + GRAB.high || kl > .9 && at.distanceTo(sh) > GRAB.far) fly = true; kl += fly ? -dt / GRAB.off : dt / GRAB.on; kl = Math.min(1, kl); if (kl <= 0) { lid = null; return; } CL.bar('Left', lid.node, lid.at, [1, 0, 0], lid.r, kl * kl * (3 - 2 * kl)); };
  M.pose = dt => {
    if (lid) CL.loose();
    if (c) { const m = c.r.marks, t0 = t; if (!leave) { t += dt; if (t > m.round && t0 <= m.round && !want) t -= m.round - m.loop;
        // asked to pull in the middle of the loop: he does it from where he is, the two pictures melt (see `from`)
        if (want && t >= m.loop && t < m.round) { from = t; melt = 0; t = m.round; }
        if (t >= m.free && t0 < m.free) { fn?.(); fn = null; } const d = went(t) - went(Math.min(t, t0)); P.pos.x += Math.sin(yaw) * d; P.pos.z += Math.cos(yaw) * d; P.vel.x = P.vel.z = 0; P.yaw = yaw; if (t >= m.end) { t = m.end; leave = true; } }
      w = Math.max(0, Math.min(1, w + (leave ? -dt : dt) / FADE)); }
    pose(dt); if (!c) return; if (leave && w <= 0) { c.a.setEffectiveWeight(0); c = null; tuck(); M.mix.update(0); return; }
    for (const a of M.mix._actions) if (a !== c.a) { const v = a.getEffectiveWeight(); if (v > 0) a.setEffectiveWeight(v * (1 - w)); }
    c.a.time = t; c.a.setEffectiveWeight(w); M.mix.update(0);
    if (from !== null) { for (const [b, q] of last) b.quaternion.slerp(q, 1 - (melt = Math.min(1, melt + dt / .14))); if (melt >= 1) from = null; } else for (const [b, q] of last) q.copy(b.quaternion);
    tuck(); B.root.updateMatrixWorld(true); lift(dt); };
  let from = null, melt = 0; const last = new Map(Object.keys(C.high.r.tr).map(n => [B.bones[n], new T.Quaternion()]).filter(x => x[0]));
  const R = { hold(l) { if (!c || !l || !CL.on) return false; lid = l; kl = 0; fly = false; return true; }, get has() { return !!lid && kl > .95; }, get left() { return lid ? kl : 0; }, start(kind = 'high', y = P.yaw) { if (c || !P.grounded || P.rollT > 0 || P.slideT > 0) return false; c = C[kind]; t = 0; w = 0; want = leave = false; fn = null; from = null; lid = null; yaw = y; P.yaw = y; M.quiet?.(); return true; }, out(f) { if (!c || want) return false; want = true; fn = f; return true; }, stop() { if (c) { leave = true; fn = null; } },
    edge: k => C[k].r.edge, stand: k => C[k].r.edge[1], get kind() { return c ? c.r.name.slice(6) : ''; }, get now() { if (!c || leave) return ''; const m = c.r.marks; return t < m.in ? 'in' : t < m.tug ? 'dig' : t < m.free ? 'tug' : 'free'; } };
  return H.reach = R;
}
