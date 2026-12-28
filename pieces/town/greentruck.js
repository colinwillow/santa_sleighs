// THE GREEN TRUCK ON HOME STREET (docs/TRUCK.md): at the kerb beside his drive (plan3.js, TRUCK). From afar it is a thing of the town like any parked car; when he comes near the one that drives is made and takes its place, the same picture.
//   const L = greentruck(S, r, cam, H, { car: the plow, idle }); L.step(dt) once a frame before H.step, after classic's
import { drive } from '../../assets/cars/drive/index.js';
import { shoves } from './shoves.js';
import { TRUCK } from './plan3.js';
// near: it is made; fwd, acc: how it goes in the town, m/s flat out: slower than his coupe, it is the heavy one
export const TOWNTRUCK = { near: 16, /* standing where it was parked, further from him than this: the town's own light one again (16,000 triangles less), back to the real one nearer than that */ light: [36, 32], tune: { fwd: 11.5, acc: .55, slow: .95 }, push: { car: /cars\/(round|small|sedan|wagon|pickup)/, len: 2.95, wide: 1.15, drag: 2.9 } };
export function greentruck(S, r, cam, H, { car, idle }) {
  const P = H.P, A = globalThis.PLACE, [X, Z, YAW] = TRUCK, stage = { A: null, dark: { visible: false }, still: true }; let D = null, asked = false, n = -1, t = 0, far = [], list = S.solids;
  const SH = shoves(S, A, () => { n = -1; }, { ...TOWNTRUCK.push, side: () => 1 });
  // what stops it: all that really stands there, boxes for houses that are only pictures at the moment, not the car it pushes
  const all = () => { const p = D?.J.pos || P.pos; if (--t < 0) { t = 12; far = A.TN.boxes(p.x, p.z, 26); n = -1; } if (n !== S.solids.length) { n = S.solids.length; list = (far.length ? S.solids.concat(far) : S.solids).filter(s => !SH.free(s) && !car.SH.free(s)); } return list; };
  // the parked one goes, the real one stands in its place
  // (the town makes and drops its squares as he goes: it is looked after again and again)
  const swap = () => { let any = false; for (const g of A.TN.list) for (const q of g.items) if (q.o.k === 'cars/truck' && !q.taken) { q.off?.(); q.off = null; if (q.A) { q.A.root.visible = false; q.A = null; } q.is = 3; q.gone = true; A.TN.take(q); g.stale = any = true; } if (any) { n = -1; A.shade(); } }; let look = 0, lit = false;
  const lighten = () => { let any = false; for (const g of A.TN.list) for (const q of g.items) if (q.o.k === 'cars/truck' && q.taken) { q.taken = q.gone = false; q.is = 1; g.stale = any = true; } if (any) A.shade(); return any; };
  let job = null; const load = () => job ||= bring(), bring = () => { asked = true; const was = window.DRIVE, sd = S.drive; return drive(S, r, cam, H, new URLSearchParams(''), { id: 'truck', tune: TOWNTRUCK.tune, start: [X, Z, YAW], snow: car.snow, road: null, all, knock: SH.knock, still(s) { stage.still = s; A.shade(); } }).then(d => { window.DRIVE = was; S.drive = sd; D = L.D = d; stage.A = d.A; (S.hunts ||= []).push(stage); swap(); return d; }).catch(e => console.warn('green truck', e)); };
  const L = { D: null, load, step(dt) { const there = !S.indoors && !S.shut; if (!D) { if (!asked && there && A.TN && idle() && !window.DRIVE?.riding?.() && Math.hypot(P.pos.x - X, P.pos.z - Z) < TOWNTRUCK.near) load(); return; }
    const J = D.J, rides = !!D.riding(), d = Math.hypot(P.pos.x - J.pos.x, P.pos.z - J.pos.z); if (rides) { S.ride = true; S.trail = 9; if (window.DRIVE !== D) { window.DRIVE = D; S.drive = J; } } else if (window.DRIVE === D) { window.DRIVE = car.D; S.drive = car.D.J; }
    if ((look -= dt) < 0) { look = .25; const home = !rides && J.state === 'park' && Math.hypot(J.pos.x - X, J.pos.z - Z) < .15, [out, back] = TOWNTRUCK.light; if (home && d > (lit ? back : out)) { if (!lit) lit = lighten(); } else { lit = false; swap(); } } D.A.root.visible = !lit && there && (rides || !S.seen || S.seen(J.pos.x, J.pos.z, 4)); SH.step(dt, J, rides); if (rides || d < 60 || Math.abs(J.v) > .01) D.step(dt); if (D.A.root.visible && d < 40) { const c = A.extra.car ||= [0, 0]; c[0] += D.A.tris; c[1] += D.A.draws || 3; } } };
  return L;
}
