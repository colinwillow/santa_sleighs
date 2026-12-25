// He gets dressed: his trousers off their peg, one leg after the other.   const D = await dress(S, H, K, X); D.step(dt)
import * as T from 'three';
import { use } from '../use.js';
import { act } from '../../pieces/corner/santa/act/act.js';
import { PANTS } from './clothes.js';
export async function dress(S, H, G) {
  const { M, P, B } = H, { K, UN, wears, out, free } = G, V = (x, y, z) => new T.Vector3(x, y, z), clips = {}; for (const n of ['take', 'crouch', 'belt', 'tug', 'yawn', 'slap']) clips[n] = await act(M, n);
  let job = null, t = 0; const at = (s, f) => { if (t >= s && !job.done.has(s)) { job.done.add(s); f(); } }, start = j => { job = { ...j, done: new Set() }; t = 0; };
  // he hops while he pulls: up and down, and round a little
  const hop = k => { P.vel.set(0, 0, 0); H.B.model.position.y += .10 * Math.abs(Math.sin(k * Math.PI)); };
  const jobs = {
    pants: { end: 2.5, run() { const p = K.parts.pants; at(0, () => { clips.take.go(); K.say('ga_cloth', .7); }); at(.55, () => { p.visible = false; K.say('ga_cloth', 1); clips.take.stop(); clips.crouch.go(); }); at(1.05, () => { UN?.pants(true); wears.pants = true; G.bottles(); K.say('ga_cloth', 1, .8); }); at(1.1, () => K.say('ga_grunt', .9)); at(1.55, () => { clips.crouch.stop(); clips.belt.go(); K.say('ga_stretch', .7); }); at(1.85, () => { K.say('ga_snap', 1); K.say('ga_clink', .6); }); }, hops: [[.75, 1.1], [1.15, 1.5]] } };
  const near = V(PANTS[0], 1.0, .2); use({ at: () => out(near), r: 1.25, icon: 'wear', edge: () => K.parts.pants, stand: () => { const p = out(V(PANTS[0], 0, .78)); return [p.x, p.z, Math.PI]; }, when: () => free() && !job && !wears.pants, go: () => start(jobs.pants) });
  const pose = M.pose; M.pose = dt => { pose(dt); if (!job?.hops) return; for (const [a, b] of job.hops) if (t > a && t < b) hop((t - a) / (b - a)); }; const read = H.I.read; H.I.read = dt => { read(dt); if (job) { H.I.x = H.I.y = 0; H.I.jump = H.I.slide = false; H.I.roll = null; } };
  return { get busy() { return !!job; }, before(dt) { for (const n in clips) clips[n].run(dt); }, step(dt) { if (job) { job.run(); t += dt; if (t > job.end) { for (const n in clips) clips[n].stop(); job = null; } } }, start, jobs, clips };
}
