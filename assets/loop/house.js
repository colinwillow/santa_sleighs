// THE DARK HOUSE. The only one on the street without a light; behind a window somebody has a torch and waits. It lights up window by window, then the strings, then the lamp on the pole, and somebody small cheers.
//   const D = await house(S);  D.step(dt, P);  D.light() = seconds it takes;  D.lamp();  D.at = middle of the door, D.foot = the ground before it, D.out = away from it
import * as T from 'three';
import { make, place } from '../kit.js';
import { asleep, given } from '../houses/given.js';
import { addSounds, say } from '../sound.js';
import { U } from '../../pieces/corner/look.js';
import { shine } from '../weapons/loot.js';
import { HOUSE, DOOR } from './plan.js';
addSounds('loop', { one: { cheer: 'dv_cheer_1', knock: ['st_wood_1', 'st_wood_2'], drop: ['st_bag_1', 'st_bag_2', 'st_bag_3'], creak: ['hm_creak_1', 'hm_creak_2'], shut: 'ca_shut', switch: 'hm_switch' } });
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export async function house(S) {
  const [A, F] = await Promise.all([make('houses/' + HOUSE.id), make('houses/' + HOUSE.id + '_far')]), y = S.ground(HOUSE.x, HOUSE.z + 4); asleep(A); asleep(F); place(S, A, HOUSE.x, HOUSE.z, HOUSE.yaw, { y }); F.root.position.copy(A.root.position); F.root.rotation.copy(A.root.rotation); F.root.visible = false; F.root.traverse(m => { m.userData.noShadow = true; }); S.scene.add(F.root); A.root.updateMatrixWorld(true);
  const at = V(...A.spots.door.at).applyMatrix4(A.root.matrixWorld), out = V(Math.sin(HOUSE.yaw), 0, Math.cos(HOUSE.yaw)), foot = at.clone().addScaledVector(out, DOOR.stand); foot.y = S.ground(foot.x, foot.z);
  const glow = (r, c) => { const m = new T.Mesh(new T.CircleGeometry(r, 24), shine(`float f=max(0.,1.-d/${r.toFixed(2)}); f=f*f; gl_FragColor=vec4(vec3(${c})*f*k,1.);`)); m.renderOrder = 4; m.userData.noShadow = true; m.visible = false; S.scene.add(m); return m; };
  const torch = glow(.85, '1.,.80,.42'), win = A.parts.small ? A.parts.small.getWorldPosition(V()).addScaledVector(out, .16) : at.clone().add(V(-1.6, .9, .3)), lampAt = V(-33, 4.75, -11.2), halo = glow(1.1, '1.,.86,.55'), pool = glow(4.2, '1.,.72,.34'); pool.rotation.x = -Math.PI / 2; pool.position.set(lampAt.x, S.ground(lampAt.x, lampAt.z) + .05, lampAt.z); let t = 0, lit = -1, slot = -1, lamp = -1, far = null, shook = 0;
  return { A, F, at, out, foot, win, get lit() { return lit >= 0; },
    light() { lit = 0; given(F, { now: true }); return given(A); }, cheer() { say(A.parts.small || A.root, 'cheer', 1.2); }, lamp() { lamp = 0; slot = U.uP.value.findIndex(p => p.x < -90); if (slot >= 0) U.uC.value[slot].set(1.25, .98, .62); say(A.root, 'switch', 1, .8); }, knock() { shook = 1; say(A.parts.door, 'knock', 1.3, .7); A.hit?.('shake'); }, say: (n, v, r) => say(A.parts.door, n, v, r),
    step(dt, P, cam) { t += dt; const d = Math.hypot(P.x - at.x, P.z - at.z), f = d > HOUSE.near + (far ? -1 : 1); if (f !== far) { far = f; A.root.visible = !f; F.root.visible = f; } if (S.shut) { A.root.visible = F.root.visible = torch.visible = halo.visible = pool.visible = false; far = null; return; } A.step(dt, t); F.step(dt, t); if (S.heavy) S.heavy.loopHouse = [HOUSE.x, HOUSE.z, 5, far ? 4000 : 19500, far ? 4 : 7];
      // the torch: three short ones, then a long look round, again and again until somebody comes
      const c = t % 5.2, on = lit < 0 && d < 60 && (c < 1.8 ? Math.sin(c * 10.5) > -.2 : c < 4.3); torch.visible = on; if (on) { torch.position.copy(win); if (c > 1.8) { torch.position.x += Math.sin((c - 1.8) * 2.6) * .34; torch.position.y += Math.sin((c - 1.8) * 4.1) * .10; } torch.quaternion.copy(cam.quaternion); torch.material.uniforms.k.value = .95; }
      if (lit >= 0) lit += dt; if (lamp >= 0) { lamp += dt; const u = lamp < .07 ? .8 : lamp < .19 ? .08 : lamp < .25 ? .9 : lamp < .42 ? .15 : Math.min(1, .6 + (lamp - .42) * 1.2); halo.visible = pool.visible = d < 50; halo.position.copy(lampAt); halo.quaternion.copy(cam.quaternion); halo.material.uniforms.k.value = .6 * u; pool.material.uniforms.k.value = .34 * u; if (slot >= 0) U.uP.value[slot].set(lampAt.x, lampAt.y, lampAt.z, 8.5 * u + .001); } } };
}
