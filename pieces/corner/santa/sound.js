// Santa's boots, landing, sliding, rolling, and the letter he takes (audio/sa_*.mp3, recordings, made by tools/sfx_assets.py). It only watches him; the player is assets/sound.js.
//   const hear = steps(S, M, B, cam);  hear(dt) every frame, after M.pose        const paper = letter(B, take);  paper() every frame, take = act(M, 'take')
import { addSounds, say, hum, EAR } from '../../../assets/sound.js';
const n = (k, c) => Array.from({ length: c }, (_, i) => `${k}_${i + 1}`);
addSounds('santa', { one: { sa_snow: n('sa_snow', 6), sa_road: n('sb_road', 6), sa_wood: n('sb_wood', 6) /* soft ones, tools/sfx_steps.py (Colin, Dec 26: the old ones were 'tap dancing': two wood takes, one short, one long) */, sa_land: 'sa_land', sa_coat: ['fi_cloth_1', 'fi_cloth_2'], sa_take: 'sa_letter_take', sa_turn: 'sa_letter_turn', sa_pocket: 'sa_letter_pocket' }, loop: { sa_slide: ['sa_slide_loop', 2.08] } });
export function steps(S, M, B, cam) {
  const P = M.P, was = [true, true]; let up = 0, air = false, fall = 0, gap = 0, roll = false;
  return dt => {
    if (!(dt > 0)) return; EAR.at ||= cam.position; const sp = Math.hypot(P.vel.x, P.vel.z), snow = !P.on && S.ground(P.pos.x, P.pos.z) > .035, ground = snow ? 'sa_snow' : P.on ? 'sa_wood' : 'sa_road'; gap -= dt;
    // the camera stands well behind him; his own boots are heard as if it stood nearer
    // off the ground, and once more in the air: his boots push off, his coat goes with it
    if (P.vel.y > 3 && P.vel.y > up + 2) { if (!air) say(B.root, ground, .9, 1.25); say(B.root, 'sa_coat', air ? .5 : .35, air ? 1.35 : 1.15); } up = P.grounded ? 0 : P.vel.y;
    if (!P.grounded) { air = true; fall = Math.max(fall, -P.vel.y); was.fill(true); return; }
    if (air) { air = false; if (fall > 3) { say(B.root, 'sa_land', Math.min(1.2, fall / 9), snow ? .95 : 1.1); gap = .2; } fall = 0; }
    const low = P.slideT > 0; if (low && sp > 1) hum(B.root, 'sa_slide', Math.min(1, sp / 7), .75 + sp * .05); const r = P.rollT > 0 || P.frollT > .5; if (r && !roll) say(B.root, 'sa_land', .5, 1.25); roll = r;
    if (low || r || P.over) return; M.step.down(P.phase, M.W).forEach((on, i) => { if (on && !was[i] && sp > .3 && gap <= 0) { gap = .12; say(B.root, ground, .5 + Math.min(.6, sp * .1), 1 + sp * .015); } was[i] = on; });
  };
}
export function letter(B, take, at = [[.7, 'sa_take'], [2.05, 'sa_turn'], [3.1, 'sa_pocket']]) { let k = 0; return () => { const t = take.on ? take.t : 0; for (const [a, s] of at) if (k < a && t >= a && t - k < .4) say(B.root, s, 1.2); k = t; }; }
