// Small life of the Santa with the cigar (three.py gave it and his two bottles a bone each): it wobbles when he grumbles, a thin line of smoke climbs from its tip, and while he drinks it slides into the corner of his mouth.
//   life.bottle(): one of the two bottles on his belt is used, gone for BACK seconds. life.drinks = true while something else is at his lips (the swigs in milk/ and sit/ are seen without being told).
import * as T from 'three';
import { U, COMMON } from '../look.js';
const TIP = [.117, -.046, .185], GRUMBLE = { every: [3.5, 8], long: 1.1, hz: 5.5, up: .16, side: .10 }, CORNER = { yaw: .75, down: .12, x: .035, z: -.012 }, BACK = 9;
const SMOKE = { n: 16, every: .085, up: .42, wind: .10, curl: .07, wide: [.006, .026] };
export function life(B, M, scene, drink) {
  const cig = B.bones.cigar, bot = [B.bones.bottle_1, B.bones.bottle_2].filter(Boolean); if (!cig) return null;
  const q0 = cig.quaternion.clone(), p0 = cig.position.clone(), head = cig.parent, inHead = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), v = new T.Vector3(), gone = bot.map(() => 0), full = bot.map(b => b.scale.clone()); inHead.copy(q0);
  const fume = smoke(scene), line = fume.line, tip = new T.Vector3();
  let t = 0, next = 2.5, mood = 0, corner = 0, eye = null; const seen = () => { if (!eye) return false; const x = eye.position.x - M.P.pos.x, z = eye.position.z - M.P.pos.z; return Math.sin(M.P.yaw) * x + Math.cos(M.P.yaw) * z > 0; }; const L = { drinks: false, line, grumble() { mood = GRUMBLE.long; }, bottle() { const i = gone.findIndex(x => x <= 0); if (i < 0) return false; gone[i] = BACK; return true; },
    // take(cam): the next one off his belt, always. Both gone: the one that has been gone longest is there again, under his hand. It comes back only when the camera does not see his front
    take(cam) { eye = cam; let i = gone.findIndex(x => x <= 0); if (i < 0) i = gone.indexOf(Math.min(...gone)); gone[i] = BACK; return bot[i]; },
    step(dt) { t += dt; if ((next -= dt) < 0) { mood = GRUMBLE.long; next = GRUMBLE.every[0] + Math.random() * (GRUMBLE.every[1] - GRUMBLE.every[0]); } mood = Math.max(0, mood - dt);
      let sip = L.drinks || (drink && drink.at > .2 && drink.at < 4.6); for (const a of M.sits || []) if (a.glass && a.getEffectiveWeight() > .3 && a.at > .05 && a.at < .82) sip = true; corner += ((sip ? 1 : 0) - corner) * (1 - Math.exp(-(sip ? 9 : 5) * dt));
      const k = Math.sin(Math.PI * Math.min(1, mood / GRUMBLE.long)), a = t * GRUMBLE.hz * 2 * Math.PI; e.set(-k * GRUMBLE.up * Math.sin(a) + CORNER.down * corner + .025 * Math.sin(t * 1.7), CORNER.yaw * corner + k * GRUMBLE.side * Math.sin(a * .5 + 1), 0); cig.quaternion.copy(inHead).multiply(q.setFromEuler(e)); cig.position.copy(p0).add(v.set(CORNER.x, 0, CORNER.z).multiplyScalar(corner).applyQuaternion(inHead));
      bot.forEach((b, i) => { gone[i] = Math.max(gone[i] > .3 && seen() ? .3 : 0, gone[i] - dt); const s = gone[i] > .25 ? 1e-4 : 1 - gone[i] / .25; b.scale.copy(full[i]).multiplyScalar(Math.max(1e-4, s * (1 + .5 * Math.sin(Math.PI * s) * (gone[i] > 0 ? 1 : 0)))); }); cig.updateWorldMatrix(true, false);
      fume.step(dt, tip.fromArray(TIP).applyMatrix4(cig.matrixWorld), B.root.visible && B.skin.visible); } };
  return L;
}
// a thin line of smoke from something that glows: step(dt, where its tip is, seen at all)
export function smoke(scene, wide = SMOKE.wide) {
  const N = SMOKE.n, pts = Array.from({ length: N }, () => ({ p: new T.Vector3(), age: 0, s: 0 })), pos = new Float32Array(N * 6), side = new Float32Array(N * 2), age = new Float32Array(N * 2), g = new T.BufferGeometry(), idx = []; for (let i = 0; i < N; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; age[i * 2] = age[i * 2 + 1] = i / (N - 1); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  const P = new T.BufferAttribute(pos, 3), D = new T.BufferAttribute(new Float32Array(N * 6), 3); g.setAttribute('position', P); g.setAttribute('dir', D); g.setAttribute('side', new T.BufferAttribute(side, 1)); g.setAttribute('age', new T.BufferAttribute(age, 1)); g.setIndex(idx);
  const line = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U }, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `in vec3 dir; in float side,age; out float vA,vS,vD; void main(){ vec4 q=viewMatrix*vec4(position,1.); vec3 d=mat3(viewMatrix)*dir; vec2 n=normalize(vec2(-d.y,d.x)+1e-5); q.xy+=n*side*mix(${wide[0]},${wide[1]},age); vA=age; vS=side; vD=-q.z; gl_Position=projectionMatrix*q; }`, fragmentShader: COMMON + 'in float vA,vS,vD; out vec4 o; void main(){ float a=.62*(1.-smoothstep(.45,1.,vA)); if(a<.02) discard; o=vec4(paper(fog(vec3(.70,.76,.70),vD,0.)),a); }' })); line.frustumCulled = false; line.renderOrder = 11; line.userData.noShadow = 1; line.userData.at = pts[0].p; scene.add(line);
  let t = 0, born = 0, live = false;
  return { line, step(dt, tip, on = true) { t += dt; line.visible = on; if (!on) { live = false; return; }
      // the smoke: points born at the tip, climbing, bent by the air; he walks out from under it
      if (!live || pts[0].p.distanceTo(tip) > 1.5) { live = true; for (const [i, x] of pts.entries()) { x.p.copy(tip); x.p.y += i * SMOKE.up * SMOKE.every; x.age = i * SMOKE.every; x.s = t; } } born += dt; while (born > SMOKE.every) { born -= SMOKE.every; const x = pts.pop(); x.p.copy(tip); x.age = 0; x.s = t * 1.9; pts.unshift(x); }
      for (const x of pts) { x.age += dt; x.p.y += SMOKE.up * dt * Math.min(1, .4 + x.age); x.p.x += (SMOKE.wind + SMOKE.curl * Math.sin(x.s * 2.3 + x.age * 5) * Math.min(1, x.age * 2)) * dt; x.p.z += SMOKE.curl * Math.cos(x.s * 1.7 + x.age * 4) * Math.min(1, x.age * 2) * dt; } pts[0].p.copy(tip); pts[0].age = 0; line.userData.at = pts[0].p;
      for (let i = 0; i < N; i++) { const x = pts[i].p, y = pts[Math.min(N - 1, i + 1)].p, z = pts[Math.max(0, i - 1)].p; for (let j = 0; j < 2; j++) { P.setXYZ(i * 2 + j, x.x, x.y, x.z); D.setXYZ(i * 2 + j, y.x - z.x, y.y - z.y, y.z - z.z); } } P.needsUpdate = D.needsUpdate = true; } };
}
