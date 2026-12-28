// TRY THE HOUSE THAT BLOWS UP: street.html?boomhouse=1, at the end of the road (layouts/boomhouse.json). A tap starts it, a tap afterwards puts it back up. &at=x,z,degrees  &t=windows:.2,boom:2 = another table of seconds
import * as T from 'three';
import { make, place } from '../kit.js';
import { ears } from '../weapons/ears.js';
import { blast, TIMES } from './blast.js';
import { wrecks } from './breakhouse.js';
export async function boomhouse(S, H, cam, r, PL, q) {
  const A = await make('houses/lights'), [x, z, w] = (q.get('at') || '.5,-15.6,0').split(',').map(Number), off = place(S, A, x, z, w * Math.PI / 180), snd = ears(), B = await blast(S, cam, A, { snd, him: () => H.P.pos }), times = q.has('t') ? Object.fromEntries(q.get('t').split(',').map(s => s.split(':')).map(([k, v]) => [k, +v])) : TIMES; let t = 0, down = null;
  // the shadow of the street again, with and without it
  const shade = () => PL?.shade?.(); shade(); const P = H.P; if (!q.has('shot')) { P.pos.set(x - .4, S.ground(x, z + 9), z + 9); P.y = P.pos.y; P.yaw = 0; H.C.face(0); H.C.snap(P); }
  addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.timeStamp]; }); addEventListener('pointerup', e => { if (!down || q.has('shot') || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 14 || e.timeStamp - down[2] > 300 || e.target?.closest?.('button')) return; if (!B.on && !B.armed) { B.armed = true; B.play(times); } else if (B.since > 6) { B.armed = false; B.back(); } });
  Object.assign(B, { A, times, off, shade }); return Object.assign(B, { _s: B.step, step(dt) { t += dt; A.step(dt, t); B._s(dt); } });
}

// EIGHT HOUSES TO BREAK, the light way (breakhouse.js): street.html?boomhouse=row. A tap on a house and it goes, as many at once as one likes; when all lie down, the next tap puts them back up
export const ROW = [['homestreet/list', -1], ['homestreet/fish', 1], ['homestreet/pilot', -1], ['homestreet/birds', 1], ['homestreet/porch', -1], ['homestreet/eight', 1], ['houses/lights', -1], ['homestreet/halves', 1]];
export async function breakrow(S, H, cam, r, PL, q) {
  const snd = ears(), W = await wrecks(S, cam, { snd }), homes = []; let down = null, t = 0;
  for (const [i, [k, side]] of ROW.entries()) { const A = await make(k), x = side * 6 - .5 + (k === 'houses/lights' ? side * 2 : 0), z = 27 - (i >> 1) * 15 + (side > 0 ? 4 : 0); place(S, A, x, z, -side * Math.PI / 2); A.root.updateMatrixWorld(true); W.ready(A); homes.push(A); } PL?.shade?.();
  const P = H.P; if (!q.has('shot')) { P.pos.set(-.5, S.ground(-.5, 33), 33); P.y = P.pos.y; P.yaw = 0; H.C.face(0); H.C.snap(P); }
  const ray = new T.Raycaster(), hits = A => { const b = new T.Box3().setFromObject(A.root); return ray.ray.intersectBox(b, new T.Vector3())?.distanceTo(ray.ray.origin) ?? 1e9; }, whole = () => homes.filter(A => A.root.visible && ![...W.all].some(w => w.house === A));
  addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.timeStamp]; }); addEventListener('pointerup', e => { if (!down || q.has('shot') || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 14 || e.timeStamp - down[2] > 300 || e.target?.closest?.('button')) return; const l = whole(); if (!l.length) { if ([...W.all].every(w => w.still)) W.back(); return; } ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const A = l.map(A => [hits(A), A]).sort((a, b) => a[0] - b[0])[0]; if (A[0] < 1e9) W.breakHouse(A[1], cam.getWorldPosition(new T.Vector3())); });
  return Object.assign(W, { homes, _s: W.step, step(dt) { t += dt; for (const A of homes) if (A.root.visible) A.step(dt, t); W._s(dt); } });
}
