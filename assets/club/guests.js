// Who is in the North Pole (docs/CLUB.md, "Sad, not glamorous"): almost nobody. Three dancers in a row at the bar (pieces/corner/people/gloria_girls.js), four laid-off elves and Dale in the corner booth (elves.js). Nobody talks.
// When Santa comes in, everybody looks up at him, and then down again.   A.club.clap() = the act is over: a tired applause
import * as T from 'three';
import { FY } from './plan.js';
import { nook, elves } from './elves.js';
// their three stools (plan.js STOOLS), Gloria, Noel, Holly; taken for Santa
export const ROW = [2, 3, 4], TAKEN = ROW;
export function guests(P) { nook(P); }
export function company() {
  let A = null, me = null, E = null, asked = false, was = false, clap = 9, clinks = 5, clock = 0, fright = 0; const v = new T.Vector3(), near = k => { if (!me) return 99; v.copy(me.pos); A.root.worldToLocal(v); return Math.hypot(v.x - k[0], v.z - k[1]); };
  const come = async () => { asked = true; const S = globalThis.CORNER?.S; if (!S) return; const G = await import('../../pieces/corner/people/gloria_act.js'); A.club.star = await G.act(A, globalThis.CORNER.H, A.club.evening); E = await elves(A, S); };
  return { get elves() { return E; }, ready(B) { A = B; }, clap() { clap = 0; A.club.star?.D.applaud(); }, fright() { fright = 2.2; }, see(P) { me = P; if (!asked && A && near([0, 5]) < 12) come().catch(e => console.warn('guests', e)); },
    step(dt, p) { clock += dt; if (!A) return; const here = !!A.inside; A.club.star?.idle(dt, here, A.club.sad?.rate ?? 1); if (E && me) E.step(dt, me, here || p.nook.visible); if (here && !was) E?.came(); was = here; if (!here) return;
      A.hum('bd_hum', .07, 1.2); clinks -= dt; if (clinks < 0) { clinks = 9 + Math.random() * 14; A.say('ms_clink', .14, .8 + Math.random() * .3); }
      const c0 = clap; clap += dt; if (clap < 6) for (const t of [.8, 1.35, 1.95, 2.6, 3.3, 4.6]) if (c0 < t && clap >= t) A.say('dn_flop', .28, 1.5);
      // Dale: he lowers the menu a little to see who it is, and puts it up again at once; when something breaks he shakes
      fright = Math.max(0, fright - dt); const g = p.dalemenu, u = clock % 11, peek = fright > 0 ? 0 : Math.max(0, Math.sin(Math.min(1, Math.max(0, (u - 8.2) / 1.7)) * Math.PI)); g.position.y = 1.10 - .07 * peek + (fright > 0 ? .012 * Math.sin(clock * 34) : 0); g.rotation.x = -.10 + .10 * peek; } };
}
void FY;
