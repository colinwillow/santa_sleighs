// The old man: bathrobe, pyjamas, slippers, furious at everybody and afraid of nothing. He keeps watch on his porch, arms crossed or hands on his hips, shuffles from one end to the other and shakes his head at the street.
// When Santa comes near he turns to him: shakes his fist, points him off his land, waves him away. The closer Santa is, the less time he leaves between two of them. A shot (S.loud) makes him duck, and that makes him angrier still: up again, and his fist.
import { person } from './person.js';
// the porch behind the red door (y = its floor); where he stands, beside the steps, so the way to the red door stays free. see: from how far away Santa annoys him, close: on his land
const HOME = { y: 1.4, at: [[-5.05, -6.38], [-5.3, -5.8]], yaw: Math.PI / 2 }, SEE = 9, CLOSE = 4.2, PACE = .49, SHOT = 13;
export const MOVES = ['cross', 'hips', 'walk', 'fist', 'point', 'wave', 'no', 'flinch'], LOOPS = ['cross', 'hips', 'walk'];
export async function oldman(S, H) {
  const [x, z] = HOME.at[0], p = await person(S, 'oldman', { at: [x, HOME.y, z], yaw: HOME.yaw, loops: LOOPS, pace: PACE, fast: { flinch: .1 } }); let wait = 3, here = 0, last = '', said = 0, bang = 0, rest = 0; const was = S.loud; S.loud = (at, far = SHOT) => { was?.(at, far); if (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < far) bang = 1; };
  const calm = () => { p.go(Math.random() < .5 ? 'cross' : 'hips'); }, pick = a => { const b = a.filter(n => n !== last); last = b[Math.floor(Math.random() * b.length)]; return last; };
  return { ...p, p, step(dt) { const P = H.P, dx = P.pos.x - p.pos.x, dz = P.pos.z - p.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), mad = d < SEE; wait -= dt; rest -= dt;
    if (bang && rest <= 0) { p.go('flinch'); rest = 6; } bang = 0; if (p.now === 'flinch') { if (p.done) { last = 'fist'; p.go('fist'); } p.step(dt); return; }
    if (p.now === 'walk' && !mad) { const [a, b] = HOME.at[here]; if (p.walk(a, b, dt)) { calm(); wait = 3 + Math.random() * 4; } }
    else { if (p.now === 'walk') { calm(); wait = .3; }
      p.face(mad ? to : HOME.yaw, dt, mad ? 3 : 1.6);
      if (!LOOPS.includes(p.now)) { if (p.done) { calm(); wait = mad ? (d < CLOSE ? .5 : 1.6) + Math.random() * 1.2 : 4 + Math.random() * 4; } }
      else if (wait <= 0) { if (mad) { p.go(said++ ? pick(d < CLOSE ? ['fist', 'point'] : ['fist', 'point', 'wave', 'no']) : (last = 'fist')); } else { said = 0; const r = Math.random(); if (r < .45) { here = 1 - here; p.go('walk'); wait = 9; } else if (r < .75) { p.go('no'); } else { p.go(p.now === 'cross' ? 'hips' : 'cross'); wait = 4 + Math.random() * 4; } } } }
    p.step(dt); } };
}
