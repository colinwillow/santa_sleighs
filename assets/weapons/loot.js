// What a fallen monster leaves behind: S.drop('cookie' | 'gift' | a weapon's name, { x, y, z }, dir). It hops out, lands, and fidgets until he walks into it.
// cookie = he eats it (S.onEat?.(1): for whoever keeps his health). gift = a present with the next weapon he does not have yet in it, in the order below; when he has them all it is a cookie.
import * as T from 'three';
import { make } from '../kit.js';
export const ORDER = ['gatling', 'bauble', 'snowblower', 'bell', 'crossbow', 'wreath', 'star', 'milk', 'tape'], LOOT = { reach: .85, high: 1.6, fall: 16, up: 4.4, away: 1.5, most: 10, fidget: 2.4 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
export async function loot(S, H, arm, F, snd) {
  const P = H.P, live = [], pool = { cookie: [], gift: [] }, WHAT = { cookie: ['finds/cookie', 1.25], gift: ['home/present', 1.7] }, head = H.B.bones.mixamorig_Head, mouth = V(), q = new T.Vector3(), given = new Set();
  const fresh = async k => { const A = pool[k].pop() || await make(WHAT[k][0]); A.root.scale.setScalar(WHAT[k][1]); A.root.visible = true; if (A.state.open) A.state.open.k = A.state.open.to = 0; return A; };
  for (const k in pool) { const A = await make(WHAT[k][0]); pool[k].push(A); }
  const what = kind => { if (kind === 'cookie') return ['cookie']; const free = ORDER.filter(k => !arm.own.has(k) && !given.has(k)), k = kind === 'gift' ? free[0] : free.includes(kind) ? kind : null; if (!k) return ['cookie']; given.add(k); return ['gift', k]; };
  S.drop = async (kind, pos, dir) => { const [k, gun] = what(kind), at = V(pos.x, pos.y ?? S.ground(pos.x, pos.z), pos.z), a = dir ? Math.atan2(dir.x, dir.z) + rnd(-.5, .5) : rnd(0, 6.28), D = { k, gun, p: at, v: V(Math.sin(a) * LOOT.away, LOOT.up, Math.cos(a) * LOOT.away), t: 0, down: false, squash: 0, yaw: rnd(0, 6.28), wait: rnd(.5, 1.5), eat: 0, A: await fresh(k) }; S.scene.add(D.A.root); D.A.root.position.copy(at); live.push(D); const C = live.filter(d => d.k === 'cookie' && !d.eat); if (C.length > LOOT.most) away(C[0]); };
  const away = D => { live.splice(live.indexOf(D), 1); S.scene.remove(D.A.root); pool[D.k].push(D.A); };
  function step(dt, t) {
    head.updateWorldMatrix(true, false); mouth.set(0, .06, .16).applyMatrix4(head.matrixWorld);
    for (const D of [...live]) { const o = D.A.root, s = WHAT[D.k][1]; D.t += dt;
      if (!D.down) { D.v.y -= LOOT.fall * dt; q.copy(D.v).setY(0); const l = q.length(); if (l > .01) { q.divideScalar(l); const h = F.W.ray(V(D.p.x, D.p.y + .25, D.p.z), q, l * dt + .3); if (h) D.v.x = D.v.z = 0; } D.p.addScaledVector(D.v, dt); D.yaw += dt * 5; const g = S.ground(D.p.x, D.p.z); if (D.p.y <= g && D.v.y < 0) { D.p.y = g; D.squash = 1; if (D.v.y > -2.2) D.down = true; else { D.v.y *= -.32; D.v.x *= .4; D.v.z *= .4; } snd.go('snow', .3); F.spray(D.p, 4, [F.cols.WHITE], .05, 1.4, null, 1); } }
      else if (!D.eat) { D.wait -= dt; const want = Math.atan2(P.pos.x - D.p.x, P.pos.z - D.p.z); D.yaw += Math.atan2(Math.sin(want - D.yaw), Math.cos(want - D.yaw)) * (1 - Math.exp(-3 * dt)); if (D.wait < 0) { D.wait = LOOT.fidget * rnd(.7, 1.3); D.A.hit('shake'); if (D.k === 'gift') { D.v.set(0, 1.7, 0); D.down = false; } } }
      D.squash *= Math.exp(-9 * dt); const w = 1 + .3 * D.squash, h = 1 - .35 * D.squash;
      if (!D.eat && D.t > .45 && Math.hypot(P.pos.x - D.p.x, P.pos.z - D.p.z) < LOOT.reach && Math.abs(P.y - D.p.y) < LOOT.high) { D.eat = 1e-3; D.from = D.p.clone(); if (D.k === 'gift') { D.A.act('open', 1); snd.go('pop', .5, .9); arm.give(D.gun); F.spray(V(D.p.x, D.p.y + .4, D.p.z), 26, [F.cols.RED, F.cols.CREAM, F.cols.GOLD, F.cols.GREEN], .05, 3, V(0, 1, 0), 2.6); } }
      o.rotation.y = D.yaw; o.scale.set(s * w, s * h, s * w); o.position.copy(D.p);
      if (D.eat) { D.eat += dt; if (D.k === 'gift') { const u = Math.max(0, D.eat - .9) / .25; o.scale.setScalar(s * Math.max(.01, 1 - u)); if (u >= 1) { away(D); continue; } } else {
          // up to his beard, three bites, gone
          const u = Math.min(1, D.eat / .3), e = u * u * (3 - 2 * u), n = Math.min(3, Math.floor(Math.max(0, D.eat - .3) / .16)); o.position.lerpVectors(D.from, mouth, e); o.position.y += Math.sin(u * Math.PI) * .35 - .12 * e; o.scale.setScalar(s * (1 - .45 * e) * (1 - n * .27)); o.rotation.set(-.5 * e, D.yaw * (1 - e) + (P.yaw + Math.PI) * e, 0); if (n !== (D.bites || 0)) { D.bites = n; snd.go('bite', .6); F.spray(mouth, 5, [[.62, .38, .18], [.78, .52, .26]], .025, 1.1, null, .6); if (n === 3) { away(D); o.rotation.set(0, 0, 0); S.onEat?.(1); continue; } } } }
      D.A.step(dt, t); } }
  return { step, live };
}
