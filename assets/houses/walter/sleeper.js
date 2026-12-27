// THE PERSON of the house, asleep on the couch. No meter: how much noise there is, one sees and hears on him.
//   0 he snores   1 the snoring stops, he smacks his lips   2 he grumbles and turns over   3 ONE eye is open: whoever moves now is seen   4 awake (temper.js)
// Every step holds for a moment and can settle again when it stays quiet.
// const Z = await sleeper({ S, home, plan });  Z.add(how loud, where [x, z]);  Z.step(dt, me, v) with Santa's place and speed in the house's own axes;  Z.awake;  Z.reset() = he lies there and sleeps
import * as T from 'three';
import { person } from '../../../pieces/corner/people/person.js';
import { addSounds, say } from '../../sound.js';
import { lids } from '../nap.js';
import { moves, LOOPS } from './moves.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// loudness of one: step at a run, landing after a jump, blow, shot, a blow that meets something, a door, a creeping step (nothing). near/far = metres: heard in full / hardly at all. fade = lost a second after `rest` seconds of peace
export const NOISE = { step: .30, stride: 1.05, soft: .4, land: .8, blow: .5, hit: 1.1, shot: 4, door: .25, slow: 1.9, near: 2, far: 13, least: .2, fade: .34, rest: 1.1, hold: [0, 1.0, 1.5, 2.6], moves: .45, see: 10 };
export async function sleeper({ S, home, plan, who = 'oldman' }) {
  addSounds('walter', { one: { wl_snore: 'tw_snore_1', wl_in: 'tw_snore_2', wl_smack: ['tw_mumble_1', 'tw_mumble_2'], wl_long: ['tw_mumble_3', 'tw_mumble_4'], wl_shout: ['tw_mumble_1', 'tw_mumble_2', 'tw_mumble_3', 'tw_mumble_4'], wl_couch: ['hm_creak_1', 'hm_creak_2'], wl_step: ['ms_woodstep_1', 'ms_woodstep_2'], wl_whoosh: ['swing'], wl_slap: ['sw_flesh'], wl_paper: ['ms_rustle_1', 'ms_rustle_2', 'ms_rustle_3'], wl_tin: ['st_tin_1', 'st_tin_2'], wl_metal: ['metal_clang'], wl_slam: ['ca_shut'], wl_thud: ['st_bag_2', 'st_bag_3'], wl_lock: ['ms_clack'], wl_switch: ['hm_switch'] } });
  // far below the street until his house takes him in: he is made in the middle of Santa's drive
  const p = await person(S, who, { at: [0, -60, 0], yaw: 0, loops: ['cross', 'hips', 'walk', ...LOOPS], pace: { walk: .49, run: 3.33 }, rate: { run: 1.2, walk: 1.7 }, fast: { run: .2, slap: .1, throw: .14, hips: .25, flinch: .08, fist: .2, point: .2, rise: .22, smack: .3, roll: .3 }, alone: 1 }), info = await moves(p), { eyes } = lids(p.B), [cx, cz] = plan.couch;
  p.pos.y = 0; home.add(p.B.root); const spot = p.B.root.children.filter(c => c !== p.B.model); p.B.ghost?.(0);
  let noise = 0, calm = 9, shown = 0, hold = 0, side = false, state = 'sleep', open = [0, 0], lay = 0, pt = 0, peeked = 0;
  const lid = (a, b, dt) => { const k = 1 - Math.exp(-11 * dt); open[0] += (a - open[0]) * k; open[1] += (b - open[1]) * k; eyes[0](open[0]); eyes[1](open[1]); };
  const Z = { p, info, get level() { return state === 'sleep' ? shown : 4; }, get noise() { return noise; }, get state() { return state; }, get awake() { return state === 'up'; }, get asleep() { return state === 'sleep'; }, get side() { return side; }, spot,
    add(v, x, z) { if (state !== 'sleep' || v <= 0) return; const d = x == null ? 0 : Math.hypot(x - cx, z - cz); noise = Math.min(4.4, noise + v * clamp(1 - (d - NOISE.near) / (NOISE.far - NOISE.near), NOISE.least, 1)); calm = 0; },
    wake() { if (state !== 'sleep') return; state = 'rise'; shown = 4; noise = 4; p.go('rise'); say(p.B.root, 'wl_shout', 1.2, 1.25, { near: true }); say(p.B.root, 'wl_couch', 1, .8); },
    reset() { state = 'sleep'; noise = shown = hold = 0; calm = 9; side = false; p.pos.set(cx, 0, cz); p.yaw = 0; p.cut('lie'); open = [0, 0]; for (const c of spot) c.visible = false; if (p.B.root.parent !== home) home.add(p.B.root); p.B.root.visible = true; },
    up() { if (state !== 'rise') return; state = 'up'; for (const c of spot) c.visible = true; },
    lid, step(dt, me, v = 0) {
      if (state === 'rise') { lid(1, 1, dt); p.step(dt); if (p.A.rise.time >= p.len('rise') - .03) { const s = info.rise.stand; p.pos.x += s[0]; p.pos.z += s[2]; p.cut('hips'); p.step(0); for (const c of spot) c.visible = true; state = 'up'; } return; }
      if (state === 'up') return;
      calm += dt; hold -= dt; if (calm > NOISE.rest) noise = Math.max(0, noise - NOISE.fade * dt); const want = Math.floor(noise + 1e-6);
      // a clip that plays once is over: he lies on
      if (p.done) p.go(shown === 3 && side ? 'peek' : side ? 'side' : 'lie');
      if (want > shown && hold <= 0) { const n = shown + 1;
        if (n === 1) { shown = 1; if (!side) p.go('smack'); say(p.B.root, 'wl_smack', .8, .9); }
        else if (n === 2) { shown = 2; p.go(side ? 'settle' : 'roll'); side = !side; say(p.B.root, 'wl_long', 1); say(p.B.root, 'wl_couch', .8, .9); }
        else if (n === 3) { shown = 3; peeked = 0; if (side) p.go('peek'); else { p.go('roll'); side = true; } say(p.B.root, 'wl_long', .8, 1.15); }
        else return Z.wake();
        hold = NOISE.hold[n]; }
      else if (want < shown && hold <= 0) { if (shown === 3) { noise = Math.min(noise, .95); shown = 1; hold = 1.2; p.go('side'); say(p.B.root, 'wl_smack', .7, .8); } else { shown--; hold = .8; } }
      // one eye. It takes a moment to focus; then it sees what moves, but not what stands still
      if (shown === 3) { if (p.now === 'peek') peeked += dt; const d = me ? Math.hypot(me.x - cx, me.z - cz) : 99; if (peeked > .7 && d < NOISE.see && me.z < plan.rooms.living[3] + .4 && me.z > plan.rooms.living[2] && v > NOISE.moves) return Z.wake(); }
      // after a while on his side he rolls back
      lay = side && shown === 0 ? lay + dt : 0; if (lay > 16) { lay = 0; side = false; p.go('settle'); }
      lid(0, shown === 3 && p.now === 'peek' ? 1 : 0, dt); p.step(dt);
      // the snoring goes with his breath
      if (shown === 0 && (p.now === 'lie' || p.now === 'side')) { const u = p.t / p.len(p.now); if (pt < .06 && u >= .06 || u < pt - .5 && u >= .06) say(p.B.root, 'wl_snore', .9, .95, { reach: 6 }); if (pt < .56 && u >= .56) say(p.B.root, 'wl_in', .45, .8, { reach: 6 }); pt = u; } } };
  Z.reset(); return Z;
}
