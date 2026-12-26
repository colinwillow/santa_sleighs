// HOME BY CAR. In the field beside his garage hangs a bedsheet with a tunnel painted on it (assets/cars/homeward.js). He drives into it: the cloth whips over the lens, and then he drives IN the painting, for as long as the hall below needs to wake up. Then the shutter there goes up (assets/workshop/bay.js, arrive). His car stands in front of the sheet again when he comes up by the lamp.
//   const HW = await homeward(S, H, cam, { LI, car, idle }); HW.step(dt) every frame in the street
import * as T from 'three';
import { make, place } from '../../assets/kit.js';
import { GAP } from '../../assets/cars/homeward.js';
import { NEAR } from '../corner/santa/clear.js';
import { TUNNEL } from './plan.js';
// early: from here on the painting is made, near: the hall, once he turns towards it; wide: how far beside the middle still counts; nose: from the car's middle to its bumper; least: seconds in the painting; fast: how fast it goes in there; back: where the car stands afterwards, from the sheet
const TRY = { early: 34, near: 15, wide: 1.9, nose: 2.6, least: 1.9, fast: 8.5, back: 6.2, flap: .42 };
export async function homeward(S, H, cam, { LI, car, idle, begin }) {
  const { x: X, z: Z } = TUNNEL, D = car.D, J = D.J, A = await make('cars', 'tunnel'), v = new T.Vector3(); place(S, A, X, Z, 0); const cloth = A.parts.cloth; let IN = null, asked = null, t = 0, run = 0, clock = 0, flap = 0, flapV = 0;
  const fetch = () => asked ||= make('cars', 'tunnel', { inside: 1 }).then(a => { a.root.traverse(m => { m.frustumCulled = false; m.userData.noShadow = true; }); IN = a; }).catch(e => console.warn('home', e));
  // ?at=tunnel: the car stands on the road before the sheet, he beside its door
  if (begin) { J.pos.set(X, J.pos.y, Z - 10.4); J.yaw = J.face = 0; J.pos.y = car.snow.ground(J.pos.x, J.pos.z); D.A.root.position.copy(J.pos); D.A.root.rotation.set(0, 0, 0); H.P.pos.set(X + 2.6, 0, J.pos.z - .9); H.P.y = H.P.pos.y = S.ground(H.P.pos.x, H.P.pos.z); H.P.yaw = -Math.PI / 2; H.C.face(Math.PI + .25); H.C.snap(H.P); }
  function go() {
    t = run = 0; NEAR.off = true; J.pos.set(X, J.pos.y, Z); S.scene.add(IN.root); D.snd.go('flap', 1, .7); D.snd.go('snow', .8, .7); window.FX?.shake?.(.35);
    const ok = LI.roll({ keep: [D.A.root, IN.root], ok: () => t > TRY.least,
      step(dt) { t += dt; const s = dt > 1e-4 ? 1 - Math.exp(-6 * dt) : 0; D.hold.x = 0; D.hold.y = -.8; J.yaw += Math.atan2(Math.sin(-J.yaw), Math.cos(J.yaw)) * s; J.steer *= 1 - s; J.v += (TRY.fast - J.v) * s * .6; run += J.v * dt; J.pos.x = X; J.pos.z = Z; H.C.face(Math.PI); IN.root.position.set(X, J.pos.y, Z); IN.root.rotation.set(0, 0, 0); IN.parts.tube.position.z = -(run % (GAP * 2)); const d = IN.parts.drape; d.position.set(0, D.A.root.position.y - J.pos.y, 0); d.rotation.copy(D.A.root.rotation);
        /* low behind the bumper, the arches pass on all sides */ cam.position.set(X + .35 * Math.sin(t * 1.3), J.pos.y + 1.95 + .03 * Math.sin(run * 3), Z - 6.6); H.C.lens(innerWidth, innerHeight); cam.fov = innerWidth > innerHeight ? 42 : 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(X, J.pos.y + 1.55, Z + 6); const f = IN.parts.flap, k = t / TRY.flap; f.visible = k < 1; if (f.visible) { cam.updateMatrixWorld(); v.set(.10 * Math.sin(t * 31), 2.1 * k * k, -.72).applyMatrix4(cam.matrixWorld); f.position.copy(IN.root.worldToLocal(v)); f.quaternion.copy(cam.quaternion); f.rotateX(-1.1 * k * k); } },
      done() { D.hold.x = D.hold.y = undefined; NEAR.off = false; IN.root.removeFromParent(); D.park(X, Z - TRY.back, Math.PI); H.C.lens(innerWidth, innerHeight); },
      hall() { window.SHOP.all.bay.bay.arrive(); } });
    if (!ok) { NEAR.off = false; IN.root.removeFromParent(); }
  }
  return { A, get IN() { return IN; }, go, step(dt) { clock += dt; const on = D.riding() && J.state === 'drive', far = Math.hypot(J.pos.x - X, J.pos.z - Z); flapV += (-38 * flap - 2.4 * flapV + .7 * Math.sin(clock * 1.1) + .35 * Math.sin(clock * 2.7)) * dt; flap += flapV * dt; cloth.rotation.x = flap;
    if (!on) return; if (far < TRY.early) { fetch(); /* the hall only when he turns in: driving past costs nothing */ if (idle() && far < TRY.near && Math.cos(J.yaw) > .4 && J.pos.z < Z) LI.load(); } if (!IN || !idle() || J.v < .5 || Math.cos(J.yaw) < .6 || J.pos.z > Z || Math.abs(J.pos.x + Math.sin(J.yaw) * TRY.nose - X) > TRY.wide || J.pos.z + Math.cos(J.yaw) * TRY.nose < Z - .15) return; go(); } };
}
