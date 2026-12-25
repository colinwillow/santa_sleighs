// The car and the snow of the tinkerer's yard where they lie in a place (../yard.js calls it when Santa comes near): loaded only then.
// fresh: the drawn snow on the road turns into snow that keeps its tracks, all pieces that lie in one line together. ride: behind the folded car the real one gets ready; when he taps it, it takes its place.
// From then on both are things of their own: what he cleared stays cleared, the car stays where he left it.
import { make } from '../../kit.js';
import { cover } from './snow.js';
import { drive } from './index.js';
const NEAR = 9, FAR = 32, LONG = 78;
let snow = null, car = null;
// everything that lies in this place under one name: { x, z, yaw, off() takes it out of the picture for good }
function all(k) {
  const P = globalThis.PLACE, L = []; if (!P) return L; if (P.TN) for (const g of P.TN.list) if (!g.home) for (const t of g.items) if (t.o.k === k && !t.taken) L.push({ x: t.X, z: t.Z, yaw: t.A0 * Math.PI / 180, A: t.A, off() { P.TN.take(t); if (t.A) t.A.root.visible = false; } });
  for (const o of P.now) if (o.k === k) { const w = P.V.get(o.u); L.push({ x: o.x, z: o.z, yaw: o.a * Math.PI / 180, A: w?.A, off() { if (w) { w.far = null; if (w.A) w.A.root.visible = false; } if (P.TN) for (const g of P.TN.list) if (g.home) for (const t of g.items) if (t.u === o.u) P.TN.take(t); } }); } return L;
}
export function fresh({ S, P }) {
  if (snow) return; const L = all('cars/freshsnow'); if (!L.length) return; L.sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
  // the pieces before and behind it on the same straight line
  const m = L[0], fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), on = q => [(q.x - m.x) * fx + (q.z - m.z) * fz, (q.x - m.x) * fz - (q.z - m.z) * fx], R = [m]; let lo = -13, hi = 13; for (let go = true; go;) { go = false; for (const q of L) { if (R.includes(q)) continue; const [d, s] = on(q); if (Math.abs(s) > .6 || Math.abs(Math.sin(q.yaw - m.yaw)) > .02 || hi - lo > LONG - 20) continue; if (Math.abs(d + 13 - lo) < 1) { lo -= 26; R.push(q); go = true; } else if (Math.abs(d - 13 - hi) < 1) { hi += 26; R.push(q); go = true; } } }
  const mid = (lo + hi) / 2; snow = cover(S, .16, { x: m.x + fx * mid, z: m.z + fz * mid, yaw: m.yaw, len: hi - lo }); snow.road = { x: m.x, z: m.z, yaw: m.yaw }; for (const q of R) q.off();
}
export function ride({ A, S, P, own }) {
  if (car || Math.hypot(P.pos.x - A.root.position.x, P.pos.z - A.root.position.z) > NEAR) return; const C = globalThis.CORNER, Q = globalThis.PLACE; if (!C || !Q) return; fresh({ S, P }); if (!snow) return; car = { on: false }; const me = all('cars/tinker_shut').find(q => q.A === A), at = A.root.position, H = C.H, stage = { A: null, dark: { visible: false }, still: true };
  drive(S, C.r, C.cam, H, new URLSearchParams(location.search), { id: 'tinker', start: [at.x, at.z, A.root.rotation.y], snow, road: snow.road, still(on) { stage.still = on; Q.shade(); } }).then(async D => {
    const R = D.A.root; R.visible = false; stage.A = D.A; (S.hunts ||= []).push(stage); let calm = false, far = null, asked = false;
    const swap = () => { car.on = true; for (const e of own) { const i = S.solids.indexOf(e); if (i >= 0) S.solids.splice(i, 1); } me?.off(); A.root.visible = false; R.visible = true; };
    const step = H.step; H.step = (dt, ...a) => { if (!car.on && D.riding()) swap(); const rides = D.riding(), d = Math.hypot(P.pos.x - D.J.pos.x, P.pos.z - D.J.pos.z);
      // while he drives, weapon and milk rest
      if (rides !== calm) { calm = rides; S.calm = rides; Q.extra.car = rides ? [D.A.tris, D.A.draws] : null; }
      // left somewhere far off it is only a simple one
      const away = car.on && !rides && d > FAR; if (car.on) { if (away && !asked) { asked = true; make('cars', 'tinker_far').then(B => { far = B; S.scene.add(B.root); }); } R.visible = !away || !far; if (far) { far.root.visible = away; far.root.position.copy(R.position); far.root.quaternion.copy(R.quaternion); } } D.crew.bottle.visible = d < FAR; if (S.indoors) { R.visible = false; if (far) far.root.visible = false; D.crew.bottle.visible = false; }
      if (d < FAR) D.step(dt); return step(dt, ...a); };
    car.D = D; }).catch(e => console.warn('tinker', e));
}
