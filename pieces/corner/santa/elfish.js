// The elf when he is played (?santa=elf): his own man, not a small Santa. What he holds is as heavy as he is.
//   A gun pushes him backwards over the snow while he fires (two furrows from his heels), he leans into it; carrying it he leans back. A blow that meets nothing swings him round once, then he sways.
//   Nobody asks anything of him: arms crossed, one foot tapping; in between he scratches his belly, or licks his pencil and writes it down.
// It listens to assets/weapons/arm.js (F.fly = something left his weapon, F.blow = how much a blow met) and changes nothing there. His thumbs count as before: he always walks and aims where he is told.
import * as T from 'three';
import { pencil } from '../people/pencil.js';
// metres a second backwards for each shot, what is left of it after a second = exp(-DRAG); more than MOST never. HOLD = how far he leans back under what he carries, PUSH = into it while it fires
const SHOT = { candy: .55, lump: .42, ball: 5.2, wreath: 4.2, ice: 1.8, tape: .8 }, DRAG = 5, MOST = 5.5, HOLD = { gatling: .15, snowblower: .15, bauble: .10, bell: .12, wreath: .10 }, PUSH = .30;
// seconds once round, by weapon; sweep = from his right to his left, sweepL the other way
const ROUND = { hook: .5, bell: .72 }, WAY = { sweep: 1, sweepL: -1 }, SWAY = { time: 1.1, big: .20, hz: 2.1 };
// seconds until he is bored, how long he stands with his arms crossed, how long one clip takes to melt into the next, when the pencil is in his hand
const BORED = 3.5, CROSS = [5, 9], FADE = .45, PENCIL = [.45, 4.0], SMALL = ['i_belly', 'i_note', 'i_pockets'];
export function elfish(S, B, M) {
  const P = M.P, A = {}, w = {}, pen = pencil(S.scene, B.bones), slip = new T.Vector3(), foot = ['Left', 'Right'].map(s => B.bones['mixamorig_' + s + 'Foot']), at = new T.Vector3(), quick = x => 1 - (1 - x) ** 2.2;
  for (const c of B.clips) if (c.name.startsWith('i_')) { const a = A[c.name] = M.mix.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); w[c.name] = 0; }
  let heel = null, down = false, arm = null, lean = 0, jolt = 0, spin = null, dizzy = 9, still = 0, now = null, left = 0, last = '';
  const len = n => A[n].getClip().duration, calm = () => P.grounded && !P.over && Math.hypot(P.vel.x, P.vel.z) < .15;
  const listen = X => { arm = X; const fly = X.F.fly, blow = X.F.blow;
    X.F.fly = (kind, from, d, ...r) => { const k = SHOT[kind], l = Math.hypot(d.x, d.z); if (k && l > .01) { slip.x -= d.x / l * k; slip.z -= d.z / l * k; slip.clampLength(0, MOST); if (k > 1.5) jolt = Math.min(1, k / 5); } return fly.call(X.F, kind, from, d, ...r); };
    X.F.blow = (kind, from, yaw, o) => { const n = blow.call(X.F, kind, from, yaw, o); if (!n && !o.still && ROUND[kind] && WAY[o.act] && !spin && P.grounded) spin = { t: 0, len: ROUND[kind], way: WAY[o.act] }; return n; }; };
  const held = () => arm && arm.G?.g.visible ? arm.id : null;
  const move = M.move; M.move = dt => { if (slip.lengthSq() > 1e-4) { P.pos.x += slip.x * dt; P.pos.z += slip.z * dt; slip.multiplyScalar(Math.exp(-(P.grounded ? DRAG : 1.5) * dt)); } move(dt); };
  // something else moves his body: a blow, a letter, a seat, the milk
  const others = () => M.mix._actions.some(a => { const n = a.getClip().name; return !A[n] && !M.act[n] && a.getEffectiveWeight() > .02; });
  function fidget(dt) { const free = !E.full && !window.READER?.on && !window.FIGHT?.busy && calm() && !held() && slip.lengthSq() < .01 && !spin && !others() && !B.bones.mixamorig_RightHand.children.some(o => o.isMesh && o.visible); still = free ? still + dt : 0;
    if (!free) now = null; else if (!now && still > BORED) { now = 'i_cross'; left = CROSS[0] + Math.random() * (CROSS[1] - CROSS[0]); A.i_cross.time = 0; }
    else if (now) { left -= dt; if (left < 0) { if (now === 'i_cross') { const L = SMALL.filter(n => n !== last); now = last = L[Math.floor(Math.random() * L.length)]; A[now].time = 0; left = now === 'i_pockets' ? 4 + Math.random() * 3 : len(now) - FADE; } else { now = 'i_cross'; left = CROSS[0] + Math.random() * (CROSS[1] - CROSS[0]); } } }
    let s = 0; for (const n in A) { w[n] = Math.max(0, Math.min(1, w[n] + (n === now ? dt / FADE : -dt / (free ? FADE : .16)))); if (w[n] > 0) A[n].time = (A[n].time + dt) % len(n); s += w[n]; }
    // the mixer shares by weight: all of his own together get e, the rest is what he does anyway
    const e = Math.min(1, s), k = e * e * (3 - 2 * e), all = k > .998 ? 500 : k / (1 - k); for (const n in A) A[n].setEffectiveWeight(s > 0 ? all * w[n] / s : 0); }
  // he sits down (sit/sit.js): none of this then
  M.quiet = () => { if (!now && !still) return; now = null; still = 0; for (const n in A) { w[n] = 0; A[n].setEffectiveWeight(0); } };
  const pose = M.pose; M.pose = dt => { if (!arm && window.ARM?.F) listen(window.ARM); fidget(dt); const on = held(), v = slip.length(), l0 = P.lean, b0 = P.bank, y0 = P.yaw, ok = P.grounded && !P.over;
    const goal = !ok ? 0 : v > .25 ? PUSH * Math.min(1, v / 1.1) : on ? -(HOLD[on] || 0) : 0; lean += (goal - lean) * (1 - Math.exp(-9 * dt)); jolt *= Math.exp(-6 * dt); dizzy += dt;
    if (spin) { spin.t += dt; if (spin.t >= spin.len || !P.grounded || P.rollT > 0 || P.slideT > 0) { spin = null; dizzy = 0; } }
    const f = Math.max(0, 1 - dizzy / SWAY.time), a = dizzy * SWAY.hz * 2 * Math.PI; P.lean = l0 + lean - jolt * .55 + f * f * SWAY.big * .5 * Math.sin(a + 1); P.bank = b0 + f * f * SWAY.big * Math.sin(a); if (spin) P.yaw = y0 + spin.way * 2 * Math.PI * quick(spin.t / spin.len);
    pose(dt); P.lean = l0; P.bank = b0; P.yaw = y0; };
  // full: he has something in his hand all the time (the milk of ?milk=1)
  const E = { full: false, get now() { return now; }, get slip() { return slip.length(); }, get spin() { return !!spin; },
    step(dt, furrow) { pen(now === 'i_note' && A.i_note.time > PENCIL[0] && A.i_note.time < PENCIL[1]); if (!furrow) return; const on = slip.length() > .5 && P.grounded; if (on && !heel) heel = foot.map(() => furrow({})); if (heel) heel.forEach((f, i) => { if (!on) { if (down) f.up(); return; } at.setFromMatrixPosition(foot[i].matrixWorld); f.to(at.x, at.z, { width: .15, depth: .07 }); }); down = on; } };
  return E;
}
