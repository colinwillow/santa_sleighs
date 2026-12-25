// The elf on the bench beside Santa, in the sleigh with room for two (?sleigh=2; ?elf=0 leaves him at home). He sits on the very edge with his feet in the air and his fists on his knees; when it goes up, down or round a corner fast he pulls his hat over his ears.
//   const E = await beside(S, window.FLY);   once, after the sleigh is there
// company(S, FLY) does the same and answers null where he has no place: another sleigh, ?elf=0, or the player is the elf himself. If the sleigh was asleep under snow (F.nap) nobody sees him until it coughs: that throws him out of the trunk onto the bench
//   E.step(dt);                               every frame
// He hangs on the sleigh's own part `body`, so he goes wherever it goes. x to Santa's left, y = Santa's own place on the bench (LIFT of fly/index.js)
import * as T from 'three';
import { body as load } from '../santa/body.js';
import { sitting } from '../santa/sit/sit.js';
import { LIFT } from '../../../assets/cars/sleigh.js';
const PLACE = [.53, 0, .03];
// how much rising (m/s), leaning (rad) and speeding up makes him afraid; how fast fear comes and goes (per second); how long it lasts at least
const FEAR = { up: 2.2, down: -2.6, bank: .30, come: 7, go: 2.2, hold: .9 };
const POP = { time: .55, from: [-.05, .05, -1.05], high: .95 };
export async function company(S, F) { const q = new URLSearchParams(location.search); return !F || F.A.root.name !== 'sleigh2' || q.get('elf') === '0' || q.get('santa') === 'elf' ? null : beside(S, F); }
export async function beside(S, F, lift = LIFT) {
  const B = await load(S.scene, 'elf'), M = { mix: new T.AnimationMixer(B.model), act: {}, D: {}, sit: 'elf/' };
  const easy = await sitting(M, 'sit_beside'), hat = await sitting(M, 'sit_hat'), body = F.A.parts.body, bone = n => B.bones['mixamorig_' + n]; let f = 0, t = 0, nod = 0, bump = 0, last = 0, clock = 0, pop = F.nap && !F.nap.done ? 0 : 1; if (pop < 1) B.root.visible = false;
  body.add(B.root); B.root.position.set(PLACE[0], PLACE[1] + lift, PLACE[2]); B.root.rotation.set(0, 0, 0); B.root.children.forEach(c => { if (c !== B.model) c.visible = false; });
  return window.EB_ = { B, get fear() { return f; }, scare(s) { t = Math.max(t, s); }, step(dt) { if (!F.A.root.visible) return; const J = F.J; if (pop < 1) { const on = !['park', 'in'].includes(J.state); B.root.visible = on; if (!on) return; if (J.state === 'air') pop = 1; t = FEAR.hold; pop = Math.min(1, pop + dt / POP.time); const k = 1 - pop; B.root.position.set(PLACE[0] + POP.from[0] * k, PLACE[1] + lift + POP.from[1] * k + POP.high * 4 * pop * k, PLACE[2] + POP.from[2] * k); } const away = J.state !== 'park' && J.state !== 'in', v = away ? J.vel.y : 0;
    if (away && (v > FEAR.up || v < FEAR.down || Math.abs(J.bank) > FEAR.bank || J.state === 'cough')) t = FEAR.hold; t = Math.max(0, t - dt); f += ((t > 0 ? 1 : 0) - f) * (1 - Math.exp(-(t > 0 ? FEAR.come : FEAR.go) * dt));
    const e = f * f * (3 - 2 * f); hat.setEffectiveWeight(e); easy.setEffectiveWeight(1 - e); for (const a of [easy, hat]) a.time = (a.time + dt) % a.getClip().duration; M.mix.update(0);
    // his body is thrown about: against the turn, down at the start; his eyes are on Santa while nothing happens, on the depths when they are high
    const g = dt > 0 ? Math.max(-12, Math.min(12, (v - last) / dt)) : 0; last = v; bump += (g * .012 - bump) * (1 - Math.exp(-9 * dt)); clock += dt; nod += ((Math.sin(clock * .4) > -.2 ? .55 : 0) * (away ? (1 - e) * .5 : 1) - nod) * (1 - Math.exp(-3 * dt));
    B.root.rotation.set(bump, 0, (away ? J.bank * .35 : 0)); bone('Head').rotateY(nod); } };
}
