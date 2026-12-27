// THE START IS A SCENE (Colin, Dec 26; docs/areas/start.md): Santa comes down the middle of the street towards us, the sack behind him, over him the sign. first.js holds the eye and the tap, this file what goes on there.
//   const W = await walk(S, H, cam);  W.at: the carriage the eye rides on;  W.step(dt) once a frame while the shot is on, W.wish() = the way he wants to go (x, z, how hard) or null;  W.leave() the tap: he goes on in the same step;  W.end(): nothing of it is left once nobody sees it
import * as T from 'three';
import { U } from '../look.js';
import { sign, AT, YAW } from './sign.js';
import { uL } from './neon.js';
// x: the middle of the road, to: where he stays at last (half a minute later; further on the porch and its people come into view and it gets too much for a phone: there he stands, smokes and looks). go: seconds he walks at a time, stand: seconds he stops and looks at us, drag: second of it in which he draws on the cigar
export const WALK = { x: -.45, to: -19.8, push: .38, go: [7, 15], stand: 5.2, drag: 1.5, look: [.55, 1.05], soft: 3.2, lag: 3 };
// the sign: from the carriage (x, y, z), turned, crooked, size. It keeps its distance to the eye like something far away: the houses go by under it, it stays. mirror: how its letters lie in the wet road (longer than they are, and further up)
export const SIGN = { at: [1.9, 3.0, -8], yaw: -.2, roll: -.03, size: 1.25, mirror: [.75, -.9] };
// its light on him and on the road, from the carriage: x, y, z, reach, colour
const LAMPS = [[-.5, 1.75, 1.25, 1.5, [1.10, 1.0, .84]], [-1.5, .1, .9, 1.7, [1.12, .55, .44]], [.95, .1, .5, 1.6, [1.12, .90, .50]], [.2, 2.6, -2.2, 1.9, [1.08, .56, .46]]];
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export async function walk(S, H, cam) {
  const { P, B, M } = H, G = await sign(S.scene), g = G.group, v = uL.value, all = G.words.flatMap(w => w.ids), base = new T.Matrix4().makeRotationY(YAW).setPosition(...AT).invert(), k = SIGN.size, turn = new T.Quaternion().setFromEuler(new T.Euler(0, SIGN.yaw, SIGN.roll)), pos = new T.Vector3(), one = new T.Vector3(k, k, k);
  g.traverse(o => { o.frustumCulled = false; }); g.matrixAutoUpdate = false; g.name = 'title sign';
  // the road mirrors it: with a material of its own, the street's other roads have no sign
  const m0 = S.road.material, m = m0.clone(); U.uTX = { value: G.road }; U.uTB = { value: new T.Vector4(0, SIGN.mirror[1], 0, SIGN.yaw) }; U.uL = uL; m.uniforms = U; m.defines = { ...m0.defines, SIGN: 1 }; m.fragmentShader = m.fragmentShader.replace('h.x*cos(uTB.w)-h.z*sin(uTB.w)', `(h.x*cos(uTB.w)-h.z*sin(uTB.w))/${k.toFixed(2)}`).replace('h.y/.5-uTB.y', `h.y/${SIGN.mirror[0].toFixed(2)}-uTB.y`); S.road.material = m;
  const lamps = LAMPS.map((_, i) => [U.uP.value[2 + i].clone(), U.uC.value[2 + i].clone()]), W = { at: new T.Vector3(), G, done: false }; let on = true, back = 0, gone = false, t = 0, wait = 0, stand = -1, n = 0, hd = 0, puffed = false; const dip = new Float32Array(32), nap = Float32Array.from({ length: 32 }, (_, i) => 2 + (i * 7.3) % 9);
  function place() { pos.set(W.at.x + SIGN.at[0], SIGN.at[1], W.at.z + SIGN.at[2]); g.matrix.compose(pos, turn, one).multiply(base); g.matrixWorldNeedsUpdate = true; U.uTB.value.x = pos.x; U.uTB.value.z = pos.z;
    LAMPS.forEach(([x, y, z, r, c], i) => { U.uP.value[2 + i].set(W.at.x + x, y, W.at.z + z, r); U.uC.value[2 + i].set(...c); }); }
  function lights(dt) { t += dt; for (const i of [...all, G.moon]) { if (dt > 0) { nap[i] -= dt; if (nap[i] < 0) { dip[i] = .35 + Math.random() * .5; nap[i] = Math.random() < .35 ? .05 + Math.random() * .12 : 4 + Math.random() * 16; } dip[i] *= Math.exp(-14 * dt); } v[i] = 1 - dip[i]; } G.bulbs.forEach((i, q) => { v[i] = (Math.floor(t * 2.6) + q) % 3 ? 1 : .28; }); }
  // where the carriage is right behind his step, as when he has walked for a while
  W.settle = () => { W.at.set(P.pos.x, 0, P.pos.z); };
  W.ride = dt => { const f = 1 - Math.exp(-WALK.lag * dt); W.at.x += (P.pos.x - W.at.x) * f; W.at.z += (P.pos.z - W.at.z) * f; if (!gone && on) place(); };
  W.wish = () => stand >= 0 ? null : [WALK.x - P.pos.x, 3.5, WALK.push];
  W.step = dt => { if (gone) return; lights(dt); if (!on) { if (!seen()) W.end(); return; }
    if (stand < 0) { wait += dt; if (wait > WALK.go[n % 2] || P.pos.z > WALK.to) { stand = 0; puffed = false; } }
    else { stand += dt; if (!puffed && stand > WALK.drag) { puffed = true; H.life?.grumble(); } if (stand > WALK.stand) { if (P.pos.z > WALK.to) { stand = 0; puffed = false; back = 2.5; } else { stand = -1; wait = 0; n++; } } } };
  // he looks at us: neck and head turn to the lens, over whatever the clip does
  const pose = M.pose, eye = new T.Vector3(); M.pose = dt => { pose(dt); if (gone) return; back = Math.max(0, back - dt); const want = on && stand > .25 && stand < WALK.stand - .5 && !back ? 1 : 0; hd += (want - hd) * (1 - Math.exp(-WALK.soft * dt)); if (hd < .004) return; const hb = B.bones.mixamorig_Head, a0 = Math.atan2(cam.position.x - P.pos.x, cam.position.z - P.pos.z) - P.yaw, a = Math.max(-WALK.look[1], Math.min(WALK.look[1], Math.atan2(Math.sin(a0), Math.cos(a0)))) * WALK.look[0] * 2 * hd; for (const [b, f] of [['Neck', .4], ['Head', .5]]) { const o = B.bones['mixamorig_' + b]; o.rotateY(a * f); o.updateMatrixWorld(true); } };
  const fr = new T.Frustum(), M4 = new T.Matrix4(), hull = new T.Box3(); const seen = () => { fr.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); hull.min.set(W.at.x - 2.6, .8, W.at.z - 11.8); hull.max.set(W.at.x + 7.3, 14.3, W.at.z - 4.4); return fr.intersectsBox(hull); };
  W.leave = () => { on = false; stand = -1; };
  // out of sight: the sign, its light and its letters in the road
  W.end = () => { if (gone) return; gone = W.done = true; M.pose = pose; S.scene.remove(g); g.traverse(o => o.geometry?.dispose()); v.fill(0); lamps.forEach(([p, c], i) => { U.uP.value[2 + i].copy(p); U.uC.value[2 + i].copy(c); }); S.road.material = m0; };
  v.fill(1); W.settle(); place(); lights(0); return W;
}
