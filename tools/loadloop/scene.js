// THE LOADING LOOP: Santa's old coupe right through the front gardens. Every picture is worked out from the time alone (F.at(t), 0..LEN), so it can be made again and has no seam. render.mjs makes the pictures and the film.
import * as T from 'three';
import { Build, INK } from '../../pieces/corner/build.js';
import { U } from '../../pieces/corner/look.js';
import { hero, D } from './car.js';
import { holder } from '../../assets/sack/hold.js';
import { body } from '../../pieces/corner/santa/body.js';
import { yard } from './yard.js';
import { beats, warp } from './beats.js';
import { roger } from './roger.js';
import { ride } from './ride.js';
import { eyes } from './things.js';
export const LEN = 14, SPEED = 22, WAY = LEN * SPEED, HOME = [-4, 0, -14];
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
/* a wave that fits n times into the loop */
export const wave = (t, n, o = 0) => Math.sin(t / LEN * TAU * Math.round(n * LEN / 11) + o);
/* where his hips are in the car (metres, x to his left, z forward), how big he is for this lens, how far he leans out (radians) and turns to us */
const SEAT = { p: [.50, .62, .02], k: 1.72, lean: .66, turn: .40 }, VIEW = { t: { p: [1.92, .40, 3.36], l: [.80, 1.17, .45], fov: 66, roll: -.24 }, w: { p: [2.10, .40, 3.25], l: [.90, 1.06, .50], fov: 56, roll: -.22 } };
export async function film() {
  const { H, S, r } = CORNER, B = H.B, J = DRIVE.J, M = S.mats, sc = new T.Scene(), car = new T.Group(), F = { sc, car, B, VIEW, SEAT, M, LEN, base: new T.Group() }, up = o => { sc.add(o); return o; }; car.position.set(...HOME); sc.add(car);
  /* how he sits in the game, kept: every bone */
  DRIVE.A.root.updateMatrixWorld(true); B.root.updateMatrixWorld(true); const rel = DRIVE.A.root.matrixWorld.clone().invert().multiply(B.root.matrixWorld), sat = Object.values(B.bones).map(b => [b, b.quaternion.clone(), b.position.clone(), b.scale.clone()]);
  const A = F.A = hero(M); car.add(A.root);
  sc.add(B.root); B.root.visible = true; B.hide(false); B.bones.cigar?.scale.setScalar(.001); up(new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky)).frustumCulled = false; sc.children.at(-1).renderOrder = 3;
  const hold = holder(B), bone = n => B.bones['mixamorig_' + n], q = new T.Quaternion(), qp = new T.Quaternion(), ax = V(), a = V(), b = V();
  const turn = (o, x, y, z, k) => { o.parent.getWorldQuaternion(qp); o.quaternion.premultiply(qp.clone().invert().multiply(q.setFromAxisAngle(ax.set(x, y, z).normalize(), k)).multiply(qp)); o.updateMatrixWorld(true); };
  const at = (o, x, y, z) => o.set(x, y, z).applyMatrix4(A.body.matrixWorld), way = (o, x, y, z) => o.set(x, y, z).transformDirection(A.body.matrixWorld);
  F.hold = hold; F.turn = turn; F.place = at; F.way = way;
  /* the one cigar: in the hand */
  const cig = new T.Group(); { const b = new Build(), g = (r0, r1, l, z, o) => { const c = new T.CylinderGeometry(r1, r0, l, 10); c.rotateX(Math.PI / 2); c.translate(0, 0, z + l / 2); b.add(c, { hull: 1, ink: 0, ...o }); }; g(.019, .026, .17, -.10, { c: 0x6e4426, t: 'paint' }); g(.0275, .0275, .022, -.02, { c: 0xa93e2c, t: 'paint' }); g(.0275, .0265, .022, .07, { c: 0x3a332c }); g(.0268, .0255, .020, .092, { c: 0xff6a24, e: 1 }); g(.0245, .015, .014, .112, { c: 0xffc65a, e: 1, hull: 0 }); cig.add(...b.meshes(M)); } cig.scale.setScalar(1.7); sc.add(cig); F.cig = cig;
  /* one shadow for all that stands or flies on this set, drawn from the lamp: whoever carries layer 1 throws one */
  const RT = new T.WebGLRenderTarget(1536, 1536, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: Object.assign(new T.DepthTexture(1536, 1536, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) }), sun = new T.OrthographicCamera(-5.5, 5.5, 5.5, -5.5, .1, 30), dark = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }); sun.layers.set(1);
  F.casts = o => o.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !m.geometry.isInstancedBufferGeometry && !m.userData.noShadow && m.visible) m.layers.enable(1); }); F.casts(A.root); B.kit.ink.layers.enable(1);
  const shadow = r => { const m = V(HOME[0] + .5, .8, HOME[2]), d = V(-.55, 1, .30).normalize(); sun.position.copy(m).addScaledVector(d, 14); sun.up.set(0, 0, 1); sun.lookAt(m); sun.updateMatrixWorld(); B.key.set(-.35, .55, .75, 0).normalize(); U.uSs.value = null; const was = sc.overrideMaterial; sc.overrideMaterial = dark; r.setRenderTarget(RT); r.clear(); r.render(sc, sun); r.setRenderTarget(null); sc.overrideMaterial = was; U.uSs.value = RT.depthTexture; U.uSsM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); };
  F.R = await roger(F, body, holder);
  F.yard = await yard(F); F.beats = await beats(F);
  const hips = V(), LEGS = ['LeftUpLeg', 'RightUpLeg'];
  const EY = eyes(M); sc.add(EY.root);
  const santa = t => { const D1 = ride(t), D2 = ride((t - .16 + LEN) % LEN), loose = { roll: 1.1 * (D2.roll - D1.roll) - .30 * D2.yaw, bow: 1.2 * (D2.pitch - D1.pitch), up: .13 * D2.air - .5 * (D1.y - D2.y) };
    for (const [b, r, p, s] of sat) { b.quaternion.copy(r); b.position.copy(p); if (b.name !== 'cigar') b.scale.copy(s); } for (const n of LEGS) bone(n).scale.setScalar(.001);
    const m = A.body.matrixWorld.clone().multiply(rel).multiply(new T.Matrix4().makeScale(SEAT.k, SEAT.k, SEAT.k)); m.decompose(B.root.position, B.root.quaternion, B.root.scale); B.root.updateMatrixWorld(true); hips.setFromMatrixPosition(bone('Hips').matrixWorld); B.root.position.add(at(a, SEAT.p[0], SEAT.p[1] + loose.up, SEAT.p[2])).sub(hips); B.root.updateMatrixWorld(true);
    const l = SEAT.lean + .02 * wave(t, 7) + loose.roll, z = way(V(), 0, 0, 1), x = way(V(), 1, 0, 0), y = way(V(), 0, 1, 0); for (const n of ['Spine', 'Spine1', 'Spine2']) { turn(bone(n), y.x, y.y, y.z, SEAT.turn / 3); turn(bone(n), z.x, z.y, z.z, -l / 3); turn(bone(n), x.x, x.y, x.z, (F.bow ?? .02) + loose.bow / 3); }
    const H = bone('Head'); turn(H, z.x, z.y, z.z, l * (F.up ?? .75)); turn(H, y.x, y.y, y.z, F.look ?? .10); turn(H, x.x, x.y, x.z, (F.nod ?? .05) - loose.bow);
    /* beard and hat in the wind */
    B.beard.copy(way(V(), .16 + .03 * wave(t, 29), .03 + .02 * wave(t, 41), -.20)); for (const [i, n] of ['hat_02', 'hat_03', 'hat_tip'].entries()) if (B.bones[n]) turn(B.bones[n], x.x, x.y, x.z, -.35 + .10 * wave(t, 37, i) - .55 * D2.air);
    at(a, .30, 1.12, .52); hold.reach('Right', a, way(V(), 1, .1, 0), way(V(), 0, .3, .9), way(V(), -.6, -1, -.2), 1); hold.grab('Right', 1);
    /* the left one hangs out of the window */
    const h = F.beats.hand(t), k = F.beats.m(t), L3 = (p, q) => p.map((v, i) => v + (q[i] - v) * k), OUT = F.OUT ?? [.50, -.80, .30], go = p => { hold.reach('Left', p, way(V(), ...L3(h.along, OUT)).normalize(), way(V(), ...L3(h.fingers, F.FI ?? [-.3, .3, .8])).normalize(), way(V(), ...L3(h.pole, F.PO ?? [.6, -1, -.2])), 1); hold.grab('Left', 1); hold.fist('Left', b); hold.thumb('Left', a); };
    const mouth = F.mouth = V().setFromMatrixPosition(B.bones.cigar.matrixWorld), p0 = at(V(), ...h.p); go(p0.clone()); if (k > 0) { const want = mouth.clone().addScaledVector(way(V(), ...OUT).normalize(), F.FO ?? .36), q = p0.clone().lerp(want, k).add(way(V(), .30, -.05, .16).multiplyScalar(.34 * Math.sin(k * Math.PI))); go(q); }
    cig.scale.setScalar(1.55 * SEAT.k / 1.14).multiply(V(1, 1, 1.35)); cig.position.copy(b).addScaledVector(a, .17 - .21 * k); cig.quaternion.setFromUnitVectors(V(0, 0, 1), a); cig.updateMatrixWorld(true); F.ember = V(0, 0, .125).applyMatrix4(cig.matrixWorld); EY.at(bone('Head').matrixWorld, F.beats.look(t));
  };
  F.at = t => { t = warp(((t % LEN) + LEN) % LEN); U.uT.value = t / LEN * TAU * 2 / 1.1 * 1; U.uSky.value = F.sky ?? .85; U.uLine.value = F.line ?? .8; U.uNight.value = F.night ?? 1; U.uShM.value.makeTranslation(9, 9, 9);
    const k = F.beats.shake(t), d = F.ride = ride(t), n = Math.floor(t * 15 + 1e-4), PIV = 1.12, place = (g, f, y) => { const w = (k.yaw + d.yaw) * f; g.position.set(HOME[0] + k.x + d.x * f - PIV * Math.sin(w), HOME[1] + y, HOME[2] + PIV * (1 - Math.cos(w))); g.rotation.set(0, w, 0, 'YXZ'); g.updateMatrixWorld(true); }; place(car, 1, d.hop); place(F.base, .30, d.hop * .42); A.body.position.set(0, (F.high ?? .16) + k.y + d.y, 0); A.body.rotation.set((F.rear ?? -.17) + k.pitch + d.pitch, 0, (F.tilt ?? -.085) + k.roll + d.roll, 'YXZ'); car.updateMatrixWorld(true);
    /* wheels: in front they hang in the air and are turned in, each drawing of a wheel stays for two pictures */
    for (const q in A.wheels) { const g = A.wheels[q], { v, s, i } = g.userData; g.position.y = D.R + (i ? 0 : (F.lift ?? .17) + .04 * wave(t, 31, s) + k.y * .5) - .13 * d.air; g.rotation.set(0, (s < 0 ? Math.PI : 0) + (i ? 0 : (F.steer ?? -.36) + d.steer), i ? 0 : -.06, 'YXZ'); v.forEach((w, j) => { w.visible = j === n % 3; w.rotation.x = n * 2.39; }); }
    for (const q of ['L', 'R']) { const f = A.jets[q].userData.fire, e = q === 'L' ? 1 : 4; f.userData.at(n + e); f.scale.set(1 + .05 * wave(t, 66, e), 1 + .05 * wave(t, 77, e), 1 + .12 * wave(t, 99, e) + .08 * wave(t, 143)); } A.spit.forEach((f, i) => { f.userData.at(n + i); f.scale.set(1, 1, 1 + .25 * wave(t, 121, i * 2)).multiplyScalar(f.userData.k); });
    santa(t); F.R.at(t); F.yard.at(t); F.beats.at(t); lamps(t); sc.updateMatrixWorld(true); };
  /* six lights: the two fires, the ember, three that go by with the houses */
  const lamps = t => { const P = U.uP.value, C = U.uC.value, f = 1 + .05 * wave(t, 88) + .03 * wave(t, 143, 1), set = (i, x, y, z, r, c) => { at(a, x, y, z); P[i].set(a.x, a.y, a.z, r); C[i].set(...c); }; for (const p of P) p.set(-99, 0, 0, 1);
    set(0, 2.2, 1.7, -2.6, 4.4 * f, [1.45, .78, .26]); set(1, .25, 2.55, .75, 1.15 * f, [1.30, .98, .62]); set(2, 1.75, .25, -.7, 1.7 * f, [1.5, .85, .30]); { const h = a.setFromMatrixPosition(bone('Head').matrixWorld); P[3].set(h.x + .55, h.y + .15, h.z + .95, F.key ?? 1.35); C[3].set(1.24, 1.10, .88); } set(4, .75, .55, 3.1, 1.6, [1.35, 1.08, .66]); P[5].set(F.ember.x + .1, F.ember.y + .1, F.ember.z + .1, (.55 + .5 * F.beats.draw(t)) * f); { const g = 1 + .5 * F.beats.draw(t); C[5].set(1.5 * g, .85 * g, .40 * g); } };
  const cam = new T.PerspectiveCamera(80, 1, .05, 400), eye = new T.Group(); F.cam = cam;
  F.shot = (t, w = innerWidth, h = innerHeight, v = w < h ? VIEW.t : VIEW.w) => { F.at(t); t = warp(((t % LEN) + LEN) % LEN); cam.fov = v.fov; cam.aspect = w / h; cam.updateProjectionMatrix(); const k = F.beats.lens(t); cam.position.set(v.p[0] + k.x, v.p[1] + k.y, v.p[2]).applyMatrix4(F.base.matrixWorld); if (cam.position.y < .16) cam.position.y = .16; cam.up.set(0, 1, 0); cam.lookAt(V(...v.l).applyMatrix4(F.base.matrixWorld)); cam.rotateZ(v.roll + k.roll); cam.updateMatrixWorld(true);
    shadow(r); r.setRenderTarget(null); r.autoClear = true; r.render(sc, cam); return r.domElement.toDataURL('image/png'); };
  return F;
}
