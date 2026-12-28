// TRY THE HOUSE THAT BLOWS UP: street.html?boomhouse=1, at the end of the road (layouts/boomhouse.json). A tap starts it, a tap afterwards puts it back up. &at=x,z,degrees  &t=windows:.2,boom:2 = another table of seconds
import { make, place } from '../kit.js';
import { ears } from '../weapons/ears.js';
import { blast, TIMES } from './blast.js';
export async function boomhouse(S, H, cam, r, PL, q) {
  const A = await make('houses/lights'), [x, z, w] = (q.get('at') || '.5,-15.6,0').split(',').map(Number), off = place(S, A, x, z, w * Math.PI / 180), snd = ears(), B = await blast(S, cam, A, { snd, him: () => H.P.pos }), times = q.has('t') ? Object.fromEntries(q.get('t').split(',').map(s => s.split(':')).map(([k, v]) => [k, +v])) : TIMES; let t = 0, down = null;
  // the shadow of the street again, with and without it
  const shade = () => PL?.shade?.(); shade(); const P = H.P; if (!q.has('shot')) { P.pos.set(x - .4, S.ground(x, z + 9), z + 9); P.y = P.pos.y; P.yaw = 0; H.C.face(0); H.C.snap(P); }
  addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.timeStamp]; }); addEventListener('pointerup', e => { if (!down || q.has('shot') || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 14 || e.timeStamp - down[2] > 300 || e.target?.closest?.('button')) return; if (!B.on && !B.armed) { B.armed = true; B.play(times); } else if (B.since > 6) { B.armed = false; B.back(); } });
  Object.assign(B, { A, times, off, shade }); return Object.assign(B, { _s: B.step, step(dt) { t += dt; A.step(dt, t); B._s(dt); } });
}
