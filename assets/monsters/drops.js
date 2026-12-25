// What a long fight lives on: now and then a beaten one leaves a bottle of the good milk (assets/weapons/milk.js golden: it bursts wider and hurts). It hops out, stands in a warm light; he walks through it and it flies to his belt.
// const D = drops(S, H, cam); D.leave(at, dir); D.step(dt)
import * as T from 'three';
import { make } from '../kit.js';
import { shine } from '../weapons/loot.js'; import { got } from '../got.js';
export const GOOD = { size: 1.7, bottles: 2, reach: 1.1, most: 3, stay: 25, fly: .28, up: 4.6, out: 1.6, fall: 16 };
export async function drops(S, H) {
  const P = H.P, live = [], pool = [], disc = new T.CircleGeometry(1, 24), hip = new T.Vector3(), one = async () => { const A = await make('weapons/milk'), L = new T.Mesh(disc, shine('float f=max(0.,1.-d); f=f*f*(3.-2.*f); gl_FragColor=vec4(vec3(1.,.72,.24)*f*k*.75,1.);')); L.rotation.x = -Math.PI / 2; L.userData.noShadow = 1; L.renderOrder = 3; A.root.traverse(m => { m.userData.noShadow = true; }); A.root.scale.setScalar(GOOD.size); return { A, L, p: new T.Vector3(), v: new T.Vector3(), from: new T.Vector3() }; };
  for (let i = 0; i < GOOD.most; i++) pool.push(await one());
  const away = D => { live.splice(live.indexOf(D), 1); S.scene.remove(D.A.root, D.L); pool.push(D); };
  return { live, leave(at, dir) { const D = pool.pop(); if (!D) return false; const a = Math.atan2(dir.x, dir.z) + Math.random() - .5; D.p.set(at.x, S.ground(at.x, at.z) + .4, at.z); D.v.set(Math.sin(a) * GOOD.out, GOOD.up, Math.cos(a) * GOOD.out); D.t = D.got = 0; D.yaw = Math.random() * 6; D.A.root.scale.setScalar(GOOD.size); S.scene.add(D.A.root, D.L); live.push(D); return true; },
    step(dt) { for (const D of [...live]) { D.t += dt; const g = S.ground(D.p.x, D.p.z), r = D.A.root;
      if (D.got) { D.got += dt; const u = Math.min(1, D.got / GOOD.fly), e = u * u; hip.set(P.pos.x, P.pos.y + .85, P.pos.z); D.p.lerpVectors(D.from, hip, e); D.p.y += Math.sin(u * Math.PI) * .5; r.scale.setScalar(GOOD.size * (1 - .5 * e)); r.position.copy(D.p); r.rotation.y += dt * 16; D.L.material.uniforms.k.value = 1 - u; if (u >= 1) { away(D); window.MILK?.golden(GOOD.bottles); } continue; }
      D.v.y -= GOOD.fall * dt; D.p.addScaledVector(D.v, dt); if (D.p.y < g) { if (D.v.y < -2) got('glass', { root: D.A.root, vol: Math.min(1.2, -D.v.y * .2), rate: .9 }); D.p.y = g; D.v.y = D.v.y < -2 ? -D.v.y * .35 : 0; D.v.x *= .4; D.v.z *= .4; } D.yaw += dt * (D.v.y ? 5 : .9); r.position.copy(D.p); r.rotation.set(0, D.yaw, Math.sin(D.t * 9) * .12 * Math.exp(-1.5 * (D.t % 2.4))); D.L.position.set(D.p.x, g + .03, D.p.z);
      const last = Math.min(1, (GOOD.stay - D.t) / 1.5); D.L.material.uniforms.k.value = Math.min(1, D.t * 3) * (.85 + .15 * Math.sin(D.t * 2.4)) * Math.max(0, last); if (last < 1) r.scale.setScalar(GOOD.size * Math.max(.01, last)); if (last <= 0) { away(D); continue; }
      if (D.t > .4 && !S.down && Math.hypot(P.pos.x - D.p.x, P.pos.z - D.p.z) < GOOD.reach && Math.abs(P.pos.y - g) < 1.4) { D.got = 1e-3; D.from.copy(D.p); got('up'); } } } };
}
