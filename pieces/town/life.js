// WHO LIVES IN THE WHOLE TOWN besides the people in their houses (street.html?town=3): a few monsters, asleep where a harmless thing would stand, and the mail truck on its round (mailround.js). None on Home Street.
// Only those near him exist. A beaten one stays away until he has been gone for a while.
//   const L = life(S, H, r, { PL, cars });  L.step(dt) once a frame.   ?life=0: without all of it
import { FOES } from './plan3.js';
// near: metres at which one is made (asleep, further off than he can see it well), far: at which it is taken away again, back: seconds until a beaten one lies there once more, gone: and he has to be so far away
const LIFE = { near: 30, far: 48, back: 240, gone: 60, most: 4 };
export function life(S, H, r, { PL, cars }) {
  const P = H.P, L = FOES.map(([id, x, z, a]) => ({ id, x, z, a, m: null, busy: false, dead: 0 })); let t = 0, clock = 0, MR = null, asked = false;
  const GO = PL.GO, find = f => GO.L.find(m => m.h === f.m);
  const drop = f => { const i = GO.L.indexOf(find(f)); if (i >= 0) GO.L.splice(i, 1); f.m.end(); f.m = null; GO.count(); };
  return { L, get mail() { return MR; }, step(dt) { clock += dt; MR?.step(dt); /* the town stands plainer where these are (place/town.js) */ if (S.heavy) { L.forEach((f, i) => { const h = S.heavy['foe' + i], q = f.m?.foe?.pos; if (!q) { if (h) delete S.heavy['foe' + i]; } else if (h) { h[0] = q.x; h[1] = q.z; } else S.heavy['foe' + i] = [q.x, q.z, 1.5, 11500, 3]; }); if (MR && Math.hypot(MR.at[0] - P.pos.x, MR.at[1] - P.pos.z) < 70) S.heavy.mail = [...MR.at, 3, 16500, 6]; else delete S.heavy.mail; } if ((t -= dt) > 0 || !GO.on || S.shut || !PL.TN?.ready) return; t = .3; if (!asked && clock > 2.5) { asked = true; import('./mailround.js').then(m => m.mailround(S, H, r, { cars })).then(m => MR = m).catch(e => console.warn('mail', e)); }
    let n = L.filter(f => f.m || f.busy).length; for (const f of L) { const d = Math.hypot(P.pos.x - f.x, P.pos.z - f.z); if (f.m && f.m.foe.alive === false) { f.dead ||= clock; if (clock - f.dead > 20 && Math.hypot(P.pos.x - f.m.foe.pos.x, P.pos.z - f.m.foe.pos.z) > 16) drop(f); continue; }
      if (f.m) { if (d > LIFE.far && f.m.info().D > LIFE.far) drop(f); continue; } if (f.dead && (clock - f.dead < LIFE.back || d < LIFE.gone)) continue; if (f.busy || S.indoors || d > LIFE.near || n >= LIFE.most) continue; f.dead = 0; f.busy = true; n++; GO.wake(f.id, [f.x, f.z, f.a]).then(h => { f.m = h; }).catch(e => console.warn(f.id, e)).finally(() => { f.busy = false; }); return; } } };
}
