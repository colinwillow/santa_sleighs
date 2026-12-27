// The plough at his kerb: his own car, the bathtub in its nose is the blade (assets/cars/drive, CARS.plow; Colin, Dec 26: one plow, and it is his). To get in with the hand button. West of it the street is cleared, that is where it came from; east of it the snow still lies on the road, keeps every track and is pushed into heaps.
//   const L = await plough(S, r, cam, H, q); L.step(dt) once a frame before H.step
import * as T from 'three';
import { drive } from '../../assets/cars/drive/index.js';
import { cover } from '../../assets/cars/drive/snow.js';
import { ENDS, ROAD } from './plan.js';
import { nose } from '../../assets/cars/bed.js';
import { say, addSounds } from '../../assets/sound.js';
import { shoves } from './shoves.js';
// x, z, yaw of where it stands; aside: the same in the whole town, on the verge, so that a car gets past; west: where the fallen snow begins; deep: metres; weight: how much of its speed a full blade costs, full: how much goes onto it, cubic metres (plowjob.js is what one does with it)
export const PLOUGH = { at: [-9.5, -7.7, Math.PI / 2], aside: [-9.5, -6.1, Math.PI / 2], west: -12.5, deep: .30, soft: 3.6, far: 40, weight: .50, full: 21 };
// against the end of the road: from which speed it counts, how much of it comes back
// from up there he sees more of the street at once, and from further back: metres, triangles kept free (on foot 5 and 29000)
const VIEW = { trail: 9, spare: 29000 }, END = { from: .9, back: .22 };
export async function plough(S, r, cam, H, q) {
  const P = H.P, A = globalThis.PLACE, x1 = ENDS.east - 2.6, len = x1 - PLOUGH.west, snow = cover(S, PLOUGH.deep, { x: PLOUGH.west + len / 2, z: ROAD, yaw: Math.PI / 2, len, soft: PLOUGH.soft }), stage = { A: null, dark: { visible: false }, still: true };
  // what is solid for it: all that really stands there, and boxes for houses and cars that are only pictures at the moment
  let list = S.solids, n = -1, t = 0, far = [], D = null; const all = () => { const p = D?.J.pos || P.pos; if (--t < 0) { t = 12; far = A.TN.boxes(p.x, p.z, 26); n = -1; } if (n !== S.solids.length) { n = S.solids.length; list = (far.length ? S.solids.concat(far) : S.solids).filter(s => !SH.free(s)); } return list; };
  addSounds('plow', { one: { plow_boing: ['ms_spring'] } }); /* what he hung on in the workshop: the bathtub shoves, the bed springs */ let sprung = -9; const springs = S.springs = () => nose() === 'bed' && D?.A.state.tub?.k > .9, boing = S.boing = k => { const now = performance.now() / 1000; if (now - sprung < .35) return; sprung = now; say(D.A.root, 'plow_boing', .5 + .5 * k, 1.05 - .3 * k); window.FX?.shake?.(.3 * k); }; const SH = shoves(S, A, () => { n = -1; });
  D = await drive(S, r, cam, H, q, { id: 'plow', start: S.hills ? PLOUGH.aside : PLOUGH.at, snow, road: null, all, knock: SH.knock, spring: springs, boing, weight: PLOUGH.weight, full: PLOUGH.full, deep: true, lamp: () => !!globalThis.TOWN2?.JOB?.lamp(), drop: (...a) => D?.drop?.(...a), still(on) { stage.still = on; A.shade(); } }); stage.A = D.A; (S.hunts ||= []).push(stage); snow.mesh.userData.town = true; A.shade();
  const view = new T.Matrix4(), hull = new T.Frustum(), ball = new T.Sphere(new T.Vector3(), 7), sight = J => { ball.center.copy(J.pos); ball.center.y += 1; cam.updateMatrixWorld(); return hull.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(ball); };
  let struck = 0, last = 0; const L = {}; return Object.assign(L, { D, snow, SH, all, step(dt) { const J = D.J, v0 = last, there = !S.indoors && !S.shut && (!S.seen || S.seen(J.pos.x, J.pos.z, 4)); const on = D.riding(); S.ride = on; S.trail = on ? VIEW.trail : 5; S.spare = on ? VIEW.spare : 29000; A.extra.car = D.riding() || Math.hypot(P.pos.x - J.pos.x, P.pos.z - J.pos.z) < PLOUGH.far ? [D.A.tris, D.A.draws] : null; D.A.root.visible = there && (on || sight(J)); snow.mesh.visible = !S.indoors && !S.shut; SH.step(dt, J, on); D.step(dt); struck -= dt;
    // the bank at the end is frozen hard: it stops at once, dips on its nose, rolls back a little, and snow comes down over the blade
    if (J.met === 'edge' && struck <= 0 && Math.abs(v0) > END.from && on) { struck = 1; const bed = v0 > 0 && springs(); J.v = -v0 * (bed ? .7 : END.back); J.vp += .5 * Math.sign(v0); if (bed) boing(1); D.thud(); D.thud(); window.FX?.shake?.(.5); } last = J.v; } });
}
