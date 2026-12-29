// Who is in the North Pole (docs/CLUB.md, "Sad, not glamorous"): almost nobody. Three dancers in a row at the bar (pieces/corner/people/gloria_girls.js), four laid-off elves and Dale in the corner booth (elves.js). Nobody talks.
// When Santa comes in, everybody looks up at him, and then down again.   A.club.clap() = the act is over: a tired applause
import * as T from 'three';
import { FY } from './plan.js';
import { nook, elves, struckable, NOOK, BLOW } from './elves.js';
import { FRIGHT } from './bang.js';
import { HX, HZ, CEIL, DOOR } from './plan.js';
import { barkeep, things, HOME } from './barkeep.js';
// their three stools (plan.js STOOLS), Gloria, Noel, Holly; taken for Santa
export const ROW = [2, 3, 4], TAKEN = ROW;
// a monster out in the street does not count
const at5 = new T.Vector3(), inRoom = (A, f) => { if (!f) return false; A.root.worldToLocal(at5.copy(f.pos)); return Math.abs(at5.x) < HX - .3 && Math.abs(at5.z) < HZ - .3; };
// the far houses, the kerbs, and while the door is shut the ground and the banks of snow outside: from inside nobody sees them (what is behind the panes is painted), only through the open door. Away while he is deep in the room and the lens too (17,800 triangles, 14 draws)
const away = []; let shut9 = false; const outside = (S, A, on) => { const sh = on && !(A.state?.open?.k > .001 || A.state?.open?.to || A.state?.kicked?.k > .001); if (!on || sh !== shut9) { shut9 = sh; for (const o of away.splice(0)) o.visible = true; if (!on) return; } if (!away.length) for (const o of S.scene.children) if ((o.name === 'horizon' || o.name === 'kerbs' || sh && (o.name === 'snow' || o.name === 'bank')) && o.visible) { o.visible = false; away.push(o); } };
const deep = (A, p, y) => { if (!p) return false; A.root.worldToLocal(at5.copy(p)); return Math.abs(at5.x) < HX + (y ? 0 : 3) && at5.z < HZ && at5.z > -HZ - (y ? 0 : 3) && Math.hypot(at5.x - DOOR.x, at5.z - HZ) > y; };
export function guests(P) { nook(P); things(P); P.round(HOME.x, HOME.z, .36, FY, FY + 1.9); }
const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, tilt = new T.Vector3(), up5 = new T.Vector3(0, 1, 0), q5 = new T.Quaternion();
export function company() {
  let A = null, me = null, E = null, asked = false, was = false, clap = 9, clinks = 5, clock = 0, fright = 0; const dale = { k: 0, under: 9, jolt: 9, big: 1, dir: new T.Vector3() }; const v = new T.Vector3(), near = k => { if (!me) return 99; v.copy(me.pos); A.root.worldToLocal(v); return Math.hypot(v.x - k[0], v.z - k[1]); };
  let S9 = null; const come = async () => { asked = true; const S = S9 = globalThis.CORNER?.S; if (!S) return; 
    // whatever is loud in the room frightens it (assets/club/bang.js)
    const was = S.loud, q = new T.Vector3(); S.loud = (at, far) => { was?.(at, far); if (!A.inside || !at || (far !== undefined && far < FRIGHT.far)) return; A.root.worldToLocal(q.set(at.x, at.y, at.z)); if (Math.abs(q.x) < HX + .3 && Math.abs(q.z) < HZ + .3 && q.y < CEIL + .5) A.club.bang?.bang(); };
    const G = await import('../../pieces/corner/people/gloria_act.js'); A.club.star = await G.act(A, globalThis.CORNER.H, A.club.evening); E = await elves(A, S); A.club.keep = await barkeep(A, S).catch(e => (console.warn('barkeep', e), null));
    struckable(S, A, 'clubdale', [NOOK.at[0] + Math.cos(NOOK.dale) * .82, FY, NOOK.at[1] + Math.sin(NOOK.dale) * .82], (d, hard) => { dale.jolt = 0; dale.big = hard ? 1.7 : 1; dale.dir.copy(d); if (hard) dale.under = 0; fright = 2.2; A.say('ms_coat', .8, .85); }); };
  /* fill(): everybody there, before he can open the door (pieces/town/z_club.js); in the try-out they come when he is near */ let come1 = null;
  return { get elves() { return E; }, ready(B) { A = B; A.fill = () => come1 ||= come().catch(e => console.warn('guests', e)); }, clap() { clap = 0; A.club.star?.D.applaud(); }, fright() { fright = 2.2; }, see(P) { me = P; if (!asked && A && near([0, 5]) < 12) A.fill(); },
    step(dt, p) { clock += dt; if (!A) return; const here = !!A.inside; if (S9) outside(S9, A, here && deep(A, me?.pos, 2.4) && deep(A, globalThis.CORNER?.H?.cam?.position, 0)); A.club.star?.idle(dt, here, A.club.sad?.rate ?? 1); A.club.keep?.step(dt, me, { bang: A.club.bang, foe: inRoom(A, A.club.war?.foe) }); if (E && me) E.step(dt, me, here || p.nook.visible, A.club.bang); if (here && !was) E?.came(); was = here; if (!here) return;
      A.hum('bd_hum', .07, 1.2); clinks -= dt; if (clinks < 0) { clinks = 9 + Math.random() * 14; A.say('ms_clink', .14, .8 + Math.random() * .3); }
      const c0 = clap; clap += dt; if (clap < 6) for (const t of [.8, 1.35, 1.95, 2.6, 3.3, 4.6]) if (c0 < t && clap >= t) A.say('dn_flop', .28, 1.5);
      // Dale: he lowers the menu a little to see who it is, and puts it up again at once; when something breaks he shakes
      fright = Math.max(0, fright - dt); const g = p.dalemenu, u = clock % 11, peek = fright > 0 ? 0 : Math.max(0, Math.sin(Math.min(1, Math.max(0, (u - 8.2) / 1.7)) * Math.PI)); g.position.y = 1.10 - .07 * peek + (fright > 0 ? .012 * Math.sin(clock * 34) : 0); g.rotation.x = -.10 + .10 * peek;
      // a bang: he goes down behind his menu, and first of all only his eyes come over it again
      const F = A.club.bang, D5 = p.dale; dale.jolt += dt; dale.under += dt; const un = sm(dale.under, .06, .3) * (1 - sm(dale.under, BLOW.under - .3, BLOW.under + .4)), dk = F ? F.duck(.10, 1.5) : 0, eyes = F?.on && dk > .5 ? sm(F.t, 1.5, 1.9) : 0, k = Math.max(dk * (1 - .38 * eyes), un); D5.position.y = FY - .30 * k; if (dk > .01) g.position.y = 1.12 + .05 * dk - .11 * eyes + .010 * Math.sin(clock * 34) * dk * (1 - eyes); const j = dale.jolt < 1.6 ? .30 * dale.big * Math.exp(-BLOW.calm * dale.jolt) * Math.sin(dale.jolt * 11) : 0; tilt.set(dale.dir.z, 0, -dale.dir.x); D5.quaternion.setFromAxisAngle(up5, D5.userData.ry5 ??= D5.rotation.y); if (Math.abs(j) > 1e-4) D5.quaternion.premultiply(q5.setFromAxisAngle(tilt, j)); } };
}
void FY;
