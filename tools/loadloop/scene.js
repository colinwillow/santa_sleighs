// THE LOADING LOOP: Santa's old coupe right through the front gardens. Every picture is worked out from the time alone (F.at(t), 0..LEN), so it can be made again and has no seam. render.mjs makes the pictures and the film.
import * as T from 'three';
import { Build, INK } from '../../pieces/corner/build.js';
import { U } from '../../pieces/corner/look.js';
import { K } from '../../assets/cars/car.js';
import { WHEEL, BOOST, COUPE, fold, hang } from '../../assets/cars/coupe.js';
import { make } from '../../assets/kit.js';
import { twin } from '../../assets/cars/fly/shade.js';
import { holder } from '../../assets/sack/hold.js';
import { body } from '../../pieces/corner/santa/body.js';
import { yard } from './yard.js';
import { beats } from './beats.js';
import { roger } from './roger.js';
export const LEN = 11, SPEED = 22, WAY = LEN * SPEED, HOME = [-4, 0, -14];
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
/* a wave that fits n times into the loop */
export const wave = (t, n, o = 0) => Math.sin(t / LEN * TAU * n + o);
/* where he sits (added to the seat of the game, metres): well over to the window. lean: how far he hangs out of it */
const SEAT = [.17, .08, .32], LEAN = .95, VIEW = { t: { p: [2.05, .60, 3.12], l: [1.02, 1.10, .3], fov: 84, roll: -.30 }, w: { p: [1.70, .66, 3.55], l: [1.0, 1.0, .6], fov: 64, roll: -.22 } };
export async function film() {
  const { H, S, r } = CORNER, B = H.B, J = DRIVE.J, M = S.mats, sc = new T.Scene(), car = new T.Group(), F = { sc, car, B, VIEW, SEAT, M, LEN, lean: LEAN, big: 1.14 }, up = o => { sc.add(o); return o; }; car.position.set(...HOME); sc.add(car);
  /* how he sits in the game, kept: every bone, and his place in the car */
  DRIVE.A.root.updateMatrixWorld(true); B.root.updateMatrixWorld(true); const rel = DRIVE.A.root.matrixWorld.clone().invert().multiply(B.root.matrixWorld), sat = Object.values(B.bones).map(b => [b, b.quaternion.clone(), b.position.clone(), b.scale.clone()]);
  /* a car of its own, without the door mirror: that one stands right before his face */
  COUPE.mirror = 0; const A = await make('cars', 'coupe', { film: 1 }); COUPE.mirror = undefined; F.A = A; car.add(A.root); for (const n of ['open', 'jets']) A.act(n, 1); A.act('lights', 1); for (let i = 0; i < 200; i++) A.step(1 / 30, i / 30); A.parts._back = .2; for (const s of [1, -1]) hang(A.parts, s);
  sc.add(B.root); B.root.visible = true; B.hide(false); B.bones.cigar?.scale.setScalar(.001); up(new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky)).frustumCulled = false; sc.children.at(-1).renderOrder = 3;
  const hold = holder(B), bone = n => B.bones['mixamorig_' + n], q = new T.Quaternion(), qp = new T.Quaternion(), ax = V(), a = V(), b = V();
  const turn = (o, x, y, z, k) => { o.parent.getWorldQuaternion(qp); o.quaternion.premultiply(qp.clone().invert().multiply(q.setFromAxisAngle(ax.set(x, y, z).normalize(), k)).multiply(qp)); o.updateMatrixWorld(true); };
  const at = (o, x, y, z) => o.set(x * K, y * K, z * K).applyMatrix4(car.matrixWorld), way = (o, x, y, z) => o.set(x, y, z).applyQuaternion(car.quaternion);
  F.turn = turn; F.place = at; F.way = way;
  /* the one cigar: in the hand */
  const cig = new T.Group(); { const b = new Build(), g = (r0, r1, l, z, o) => { const c = new T.CylinderGeometry(r1, r0, l, 10); c.rotateX(Math.PI / 2); c.translate(0, 0, z + l / 2); b.add(c, { hull: 1, ink: 0, ...o }); }; g(.019, .026, .17, -.10, { c: 0x6e4426, t: 'paint' }); g(.0275, .0275, .022, -.02, { c: 0xa93e2c, t: 'paint' }); g(.0275, .0265, .022, .07, { c: 0x3a332c }); g(.0268, .0255, .020, .092, { c: 0xff6a24, e: 1 }); g(.0245, .015, .014, .112, { c: 0xffc65a, e: 1, hull: 0 }); cig.add(...b.meshes(M)); } cig.scale.setScalar(1.7); sc.add(cig); F.cig = cig;
  const shadow = twin(B, A, car.position, 6.5, () => F.R ? F.R.inks : []); F.R = await roger(F, body, holder);
  F.yard = await yard(F); F.beats = await beats(F);
  const santa = t => {
    for (const [b, r, p, s] of sat) { b.quaternion.copy(r); b.position.copy(p); if (b.name !== 'cigar') b.scale.copy(s); }
    const m = new T.Matrix4().makeTranslation(...SEAT).multiply(rel).multiply(new T.Matrix4().makeScale(F.big, F.big, F.big)).premultiply(car.matrixWorld); m.decompose(B.root.position, B.root.quaternion, B.root.scale); B.root.updateMatrixWorld(true);
    const l = F.lean + .03 * wave(t, 7), z = way(V(), 0, 0, 1), x = way(V(), 1, 0, 0), y = way(V(), 0, 1, 0); for (const n of ['Spine', 'Spine1', 'Spine2']) { turn(bone(n), z.x, z.y, z.z, -l / 3); turn(bone(n), x.x, x.y, x.z, .10); }
    const H = bone('Head'); turn(H, z.x, z.y, z.z, l * .62); turn(H, y.x, y.y, y.z, F.look ?? .42); turn(H, x.x, x.y, x.z, F.nod ?? 0);
    /* right hand on the wheel, on top of it */
    const c = Math.cos(WHEEL.tilt), s = Math.sin(WHEEL.tilt); at(a, WHEEL.x, WHEEL.y + WHEEL.r * -s * 0 + WHEEL.r * .8, WHEEL.z + WHEEL.r * .5); hold.reach('Right', a, way(V(), 1, .1, 0), way(V(), 0, .3, .9), way(V(), -.6, -1, -.2), 1); hold.grab('Right', 1);
    /* the left one hangs out of the window */
    const h = F.beats.hand(t); at(a, ...h.p); hold.reach('Left', a, way(V(), ...h.along), way(V(), ...h.fingers), way(V(), ...h.pole), 1); hold.grab('Left', 1);
    hold.fist('Left', b); hold.thumb('Left', a); cig.position.copy(b).addScaledVector(a, .10); cig.quaternion.setFromUnitVectors(V(0, 0, 1), a); cig.updateMatrixWorld(true); F.ember = V(0, 0, .125).applyMatrix4(cig.matrixWorld);
  };
  F.at = t => { t = ((t % LEN) + LEN) % LEN; U.uT.value = t / LEN * TAU * 2 / 1.1 * 1; U.uSky.value = 1; U.uNight.value = F.night ?? .8; U.uShM.value.makeTranslation(9, 9, 9);
    const k = F.beats.shake(t); car.position.set(HOME[0] + k.x, HOME[1] + .10 + k.y, HOME[2]); car.rotation.set(-.05 + k.pitch, k.yaw, k.roll, 'YXZ'); car.updateMatrixWorld(true);
    const p = A.parts, spin = t / LEN * TAU * Math.round(WAY / (TAU * .45)); fold(p); for (const n of ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR']) p[n].rotation.x = spin; for (const n of ['fanL', 'fanR']) if (p[n]) p[n].rotation.z = t / LEN * TAU * 60;
    for (const [n, s] of [['L', 1], ['R', -1]]) { const f = p['fj' + n], a = 1.5 + .22 * wave(t, 77, s) + .14 * wave(t, 121, s * 3); f.visible = true; f.scale.set(1.0, 1.0, a); f.rotation.z = Math.floor(t * 15 + 1e-4) * 1.3 + s; }
    santa(t); F.R.at(t); F.yard.at(t); F.beats.at(t); A.root.updateMatrixWorld(true); lamps(t); sc.updateMatrixWorld(true); A.pack?.check?.(); };
  /* six lights: the two fires, the ember, three that go by with the houses */
  const lamps = t => { const P = U.uP.value, C = U.uC.value; for (const p of P) p.set(-99, 0, 0, 1); const f = 1 + .06 * wave(t, 88); at(a, 1.3, .9, -3.6); P[0].set(a.x, a.y, a.z, 4.6 * f); C[0].set(1.30, .92, .30); at(a, -1.3, .9, -3.6); P[1].set(a.x, a.y, a.z, 4.2 * f); C[1].set(1.30, .92, .30); P[2].set(F.ember.x + .1, F.ember.y + .1, F.ember.z + .2, .55 * f); C[2].set(1.5, .85, .40); at(a, 1.9, 1.75, 1.35); P[3].set(a.x, a.y, a.z, F.key ?? 1.75); C[3].set(1.28, 1.05, .72); at(a, 2.3, 1.5, 3.4); P[4].set(a.x, a.y, a.z, F.near ?? 2.4); C[4].set(1.12, .98, .76); at(a, .3, 2.5, .9); P[5].set(a.x, a.y, a.z, 1.5); C[5].set(1.2, 1.0, .72); };
  const cam = new T.PerspectiveCamera(80, 1, .05, 400), eye = new T.Group(); F.cam = cam;
  F.shot = (t, w = innerWidth, h = innerHeight, v = w < h ? VIEW.t : VIEW.w) => { F.at(t); cam.fov = v.fov; cam.aspect = w / h; cam.updateProjectionMatrix(); const k = F.beats.lens(t); cam.position.set(v.p[0] + k.x, v.p[1] + k.y, v.p[2]).applyMatrix4(car.matrixWorld); if (cam.position.y < .22) cam.position.y = .22; cam.up.set(0, 1, 0); cam.lookAt(V(...v.l).applyMatrix4(car.matrixWorld)); cam.rotateZ(v.roll + k.roll); cam.updateMatrixWorld(true);
    shadow(r); r.setRenderTarget(null); r.autoClear = true; r.render(sc, cam); return r.domElement.toDataURL('image/png'); };
  return F;
}
