// street.html?town=2: the joined town. He wakes in his garage, the gate goes up, he walks out into the street; Walter lives next door. ?at=street: he stands in his drive already, dressed, the gate open. &plow=1: she has just told him to plow (plowjob.js).
// begin(S) before anything stands (the ground must know where no snow lies), join(...) when garage and street are there, step(dt) every frame after the street's own step.
import { life } from './life.js';
import { snowmen } from './snowmen.js';
import { closed } from './closed.js';
import { carve } from '../corner/place/empty.js';
import { U } from '../corner/look.js';
import { steam } from '../corner/place/steam.js';
import { works } from './works.js';
import { downhill, prepare as hill1 } from './downhill.js';
import { CUTS, KEEP, GAPS, BOX, GX, ENDS } from './plan.js';
// ?at=...: start at one of the ways out of the town: x, z, yaw
const WAYS = { bridge: [-84, -62.6, -Math.PI / 2], scrap: [-91, -6.4, -2.42], /* on the crest, the whole run before him */ slope: [-79.3, -96.5, Math.PI] };
import { zones, AWAKE } from './zones.js';
import { shelf } from './shelf.js';
import { share, SHARE } from '../corner/share.js';
import { chip } from '../corner/chip.js';
import { COLD } from '../corner/cold.js';
import { hills } from './hills.js';
import { club } from './z_club.js';
import { guns } from './z_guns.js';
import { garage } from './z_garage.js';
import { walter } from './z_walter.js';
import { plough } from './plough.js';
import { things, marks } from './yards.js';
import { ends } from './ends.js';
import { wide } from './wide.js';
import { through } from './through.js';
import { day, SUN } from '../corner/day.js';
import { ROOMW, GATE } from './plan.js';
import { plowjob } from './plowjob.js';
import * as P3 from './plan3.js';
import { ride } from '../../assets/lift/ride.js';
import { classic } from './classic.js';
import { greentruck } from './greentruck.js';
import { pass } from './pass.js';
import { outside, prepare } from './outside.js';
import { ducks, icy } from './ducks.js';
import { homeward } from './homeward.js';
import * as LOOP from '../../assets/loop/plan.js';
// what takes longer than a few milliseconds goes on in the next frame
const rest = () => share();
export function begin(S) {
  // ?day=1: morning (../corner/day.js); in his rooms the lamps burn as at night
  { const d = new URLSearchParams(location.search).get('day'); if (d !== null) day(+d || 0); SUN.inside = () => !!(S.indoors || S.shut); }
  // ?town=3: all of it, one ring (plan3.js); ?town=2: only his own street, a bank at each end
  const W3 = new URLSearchParams(location.search).get('town') === '3' ? P3 : null; if (W3) hills(S); carve(W3 ? W3.CUTS : CUTS); S.keep = W3 ? W3.KEEP : KEEP; S.gaps = W3 ? W3.GAPS : GAPS; if (W3) { S.wider = W3.wider; S.works = W3.WORKS; S.worn = W3.worn; if (S.scene) S.steam = steam(S.scene); } S.heavy = {}; if (W3) icy(S); if (W3) S.rooms = 9; S.yards = things(); if (W3 && !LOOP.on()) { prepare(S); hill1(S); } if (W3) S.yards.push({ k: 'summer/duck_pond', x: W3.POND.x, z: W3.POND.z, a: W3.POND.a * 57.2958, s: 100 }, { k: 'cars/truck', x: W3.TRUCK[0], z: W3.TRUCK[1], a: W3.TRUCK[2] * 57.2958, s: 100 }); S.trail = 5; S.hall = ROOMW; S.holds = 3.4; S.plain = 10; S.spare = 29000;
  if (W3 && LOOP.on()) LOOP.prepare(S);
  const TW = { out: false, step() { }, before(dt) { TW.LP?.before(dt); TW.LI?.before(dt); if (TW.LI?.in) return; /* he is out in the back country */ if (TW.OUT?.before(dt)) return; /* or down the hill */ if (TW.DOWN?.before(dt)) return; TW.WA?.before(); if (TW.late && window.FIRST.done) { TW.late = false; TW.JOB.start(); } if (TW.now && TW.KA !== undefined) { TW.now = false; if (TW.KA) TW.KA.skip(); else TW.plowJob(); } TW.car?.step(dt); TW.CL?.step(dt); TW.GT?.step(dt); TW.PS?.before(dt); TW.KA?.before(dt); }, async join(r, cam, H, q, G, PL) {
    const P = H.P, E = ends(S, W3 ? [] : ['west', 'east'], !W3); S.scene.add(E.root); const MK = marks(S); S.scene.add(MK); S.heavy.marks = [2, -2, 9, 2600, 3]; for (const l of E.L) S.heavy[l.id] = [ENDS[l.id], -9, 12, 4100, 4]; if (!W3) for (const z of [-31, 13]) S.heavy['fence' + z] = [2, z, 26, 900, 2];
    const ROOMS = W3 ? [await club(S, H, r, cam, W3.CLUB, ['main']), await guns(S, H, r, cam, W3.GUNSHOP, ['main'])] : []; if (W3) S.guests = () => ROOMS.filter(z => z.now === 'awake').map(z => z.A);
    const WA = await walter(S, H, r, cam), Z = zones([garage(S, r, cam, H, G, rest, () => PL.shade()), WA, { id: 'street', box: W3 ? W3.BOX.street : BOX.street, step: dt => E.step(dt, P.pos), always() { MK.visible = E.root.visible = !S.shut; for (const l of E.L) l.g.visible = !S.thin; E.fences.visible = !S.thin; } }, ...(W3 ? [...ROOMS, ...W3.OPEN.map(id => ({ id, box: W3.BOX[id] }))] : [{ id: 'west', box: BOX.west, most: 1 }, { id: 'east', box: BOX.east, most: 1 }])]);
    TW.WA = WA; TW.car = await plough(S, r, cam, H, q); wide(S, cam, { fences: E.fences, plow: () => TW.car?.D.A?.root }); if (W3) through(S, cam, { room: ROOMW, gate: GATE, not: new Set([H.B.root, G.A.root, G.K.root, G.SK?.root]) }); TW.JOB = plowjob(S, H, r, cam, { TW, CAR: TW.car }); /* his list and the lamp only when he is the player's (corner/title/first.js) */ TW.plowJob = () => { if (window.FIRST && !window.FIRST.done) TW.late = true; else TW.JOB.start(); }; S.dull = (x, z) => Z.over(x, z) < AWAKE;
    // straight into the street: everything he does in there has been done
    if (LOOP.on() || q.has('begin') || q.get('at') === 'street' || q.get('at') === 'lamp' || q.get('at') === 'tunnel' || WAYS[q.get('at')] || q.get('karen') === '1' || q.has('hats') || q.has('gag')) { TW.out = true; dressed(S, H, G); /* the start: he stands under the sign (../corner/title) */ if (!q.has('begin')) { const [x, z, a] = WAYS[q.get('at')] || [GX, 1, Math.PI]; P.pos.set(x, S.ground(x, z), z); P.y = P.pos.y; P.yaw = a; H.C.face(a - Math.PI); H.C.snap(P); } }
    else { G.T = 0; }
    // the way down to the workshop: his lamp in the garage (assets/lift). While he is under the ground nothing up here goes on
    const LI = TW.LI = await ride(S, H, r, cam, { G, idle: () => !TW.KA?.busy }), up = G.step; G.step = dt => { if (!LI.in) up(dt); }; if (q.get('at') === 'lamp') { P.pos.set(GX - .95, .035, 5.45); P.y = .035; P.yaw = Math.PI; H.C.face(0); H.C.snap(P); }
    const HW = TW.HW = await homeward(S, H, cam, { LI, car: TW.car, idle: () => !TW.KA?.busy && !TW.KA?.home, begin: q.get('at') === 'tunnel' }); TW.CL = classic(S, r, cam, H, q, { car: TW.car, idle: () => !TW.KA?.busy && !TW.KA?.home }); if (W3) TW.GT = greentruck(S, r, cam, H, { car: TW.car, idle: () => !TW.KA?.busy && !TW.KA?.home }); /* the way to the mountains */ if (W3 && !LOOP.on()) { TW.PS = pass(S, r, cam, H, TW); TW.OUT = outside(S, r, cam, H, TW); TW.DOWN = downhill(S, r, cam, H, TW); /* he arrives on top of the run: it has to lie there, it is what he looks at */ if (q.get('at') === 'slope') await TW.DOWN?.load(); } if (W3) works(S);
    /* THE GAGS (docs/GAGS.md): short scenes, by name; assets/gags */ const gag = q.get('gag') || (q.has('hats') ? 'hats' : null); if (gag) { P.pos.set(GX + 1.6, .035, 6.0); P.y = .035; P.yaw = 2.2; H.C.face(0); H.C.snap(P); TW.HA = await (await import('../../assets/gags/index.js')).play(gag, S, H, cam, { G, ready: () => G.mode === 'play' && G.nap <= 0 && !G.D?.busy && !G.PK?.reading }); }
    let armed = false;
    // the conversation in his drive (karen.js): there at once with ?karen=1, else fetched while he dresses; not with ?at=street, not with ?karen=0
    const KA = now => import('./karen.js').then(m => m.karen(S, r, cam, H, { TW, G, now })).then(k => { TW.KA = k; /* while she talks or does her part of the job no blow meets her (../corner/people/struck.js) */ k.p.deaf = () => k.mode !== 'watch' || !!k.job || !!k.home; }).catch(e => console.warn(e)); let asked = q.get('karen') === '0' || TW.out; if (q.get('karen') === '1') await KA(true); if (q.get('plow') === '1') { if (q.get('karen') !== '0') await KA(false); TW.KA ||= null; TW.now = true; }
    const BARS = TW.BARS = W3 ? closed(S, PL.TN) : null;
    const DU = TW.DU = W3 ? ducks(S, H, { TW }) : null;
    const SM = TW.SM = snowmen(S, cam);
    const LF = TW.LF = W3 && !LOOP.on() && q.get('life') !== '0' ? life(S, H, r, { PL, cars: () => [TW.car?.D.J, TW.CL?.D?.J, TW.GT?.D?.J].filter(Boolean) }) : null;
    if (W3 && LOOP.on()) TW.LP = await (await import('../../assets/loop/run.js')).loop(S, H, cam, { G, PL });
    const SF = TW.SF = W3 && !LOOP.on() && q.get('shelf') !== '0' ? shelf(S, P) : null; if (W3) SHARE.fight = () => (S.foes || []).some(f => f.alive !== false && !f.thing && !f.folk && f.pos && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 9);
    /* shapes that nobody has looked at for a while leave the graphics chip */ if (W3 && !LOOP.on()) S.chip = TW.CH = chip(S, r, P, () => { for (const z of Z.list) if (z.inside && z.out) return z.out; return null; });
    Z.begin(P.pos); PL.shade(); Object.defineProperties(TW, Object.getOwnPropertyDescriptors({ Z, E, get in() { return WA.inside || LI.in || !!TW.OUT?.out || !!TW.DOWN?.out; }, step(dt) { TW.CH?.step(dt); COLD.step(dt); COLD.around(S, P.pos, (window.PLACE?.TN?.list || []).map(g => g.root)); LI.step(dt); if (LI.in) return; if (TW.OUT) { TW.OUT.step(dt); if (TW.OUT.out) { if (window.ARM && window.ARM.id !== 'snowball') window.ARM.step(dt); return; } } if (TW.DOWN) { TW.DOWN.step(dt); if (TW.DOWN.out) { if (window.ARM && window.ARM.id !== 'snowball') window.ARM.step(dt); return; } } TW.LP?.step(dt); if (WA.inside) { WA.M.step(dt); return; } Z.step(dt, P.pos); SF?.step(dt); HW.step(dt); /* behind the wheel the eye is as high as the wires over the road: none of them right before it */ if (W3) U.uWn.value = S.ride ? 10 : 0; if (S.steam) { if (S.indoors || S.shut) S.steam.root.visible = false; else S.steam.step(dt, P.pos); } LF?.step(dt); SM.step(P.pos); DU?.step(dt); BARS?.step(P.pos); TW.KA?.step(dt); TW.HA?.step(dt); TW.JOB.step(dt); if (!asked && G.mode === 'play') { asked = true; KA(false); } if (!armed && G.Q.gate > .9) { armed = true; PL.GO.take(true).catch(e => console.warn(e)); } } })); window.TOWN2 = TW; return TW; } };
  return TW;
}
// what the first minutes in the garage come to (docs/STORY.md, beat 1), without playing them
function dressed(S, H, G) {
  const { UN, wears, W, K, D, SK, Q } = G; D.melt(); UN?.pants(true); UN?.boot(true); UN?.lids(false); wears.pants = wears.boot = wears.hat = true; W?.taken?.removeFromParent(); W?.on(); for (const n of ['pants', 'boot', 'ice', 'crack0', 'crack1']) if (K.parts[n]) K.parts[n].visible = false;
  for (const n of ['bottle_1', 'bottle_2']) H.B.bones[n]?.scale.setScalar(1); /* his body goes along: he sits, he gets up. Sitting down later needs the pose he sat in (rise.js again) */ G.T = 99; H.M.pose(1 / 20); for (let i = 0; i < 160 && G.mode !== 'play'; i++) { G.step(1 / 20); H.M.pose(1 / 20); } Q.gate = 1; for (let i = 0; i < 3; i++) G.step(1 / 30);
}
