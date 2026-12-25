// He carries two weapons. With a third in his fists the one he held lands beside him in the snow and stays there; walked over again it is his again, and the other one lies there.
import * as T from 'three';
export const CARRY = { two: 2, fall: 13, up: 2.6, out: 1.5, reach: .85, away: 1.7, deep: .05 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function carry(S, H, F, snd, { got, own, wear }) {
  const P = H.P, lies = [], box = new T.Box3();
  // only what is seen of it counts: no outline, nothing hidden, not the packed copy
  function extent(W) { const v = V(); box.makeEmpty(); const go = o => { if (!o.visible) return; const a = o.isMesh && !o.userData.packed && !o.geometry.isInstancedBufferGeometry && o.material.side !== T.BackSide && o.geometry.attributes.aK && o.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); o.children.forEach(go); }; go(W); if (box.isEmpty()) box.setFromObject(W); }
  // k leaves his hand: its body itself goes out into the street
  function lay(k) { const G = got[k], W = G.A.root, par = W.parent, L = { k, G, par, p: W.position.clone(), q: W.quaternion.clone(), s: W.scale.clone(), v: V(), t: 0, down: false, left: false }, s = par.getWorldScale(V()).x * L.s.x; W.getWorldPosition(L.v); G.on(false); own.delete(k); S.scene.add(W); W.userData.unread = 1; W.visible = true; W.scale.setScalar(s); const y = P.yaw - 1.1; W.rotation.set(0, P.yaw + 1.9, 1.35, 'YXZ'); W.position.copy(L.v); L.v.set(Math.sin(y) * CARRY.out, CARRY.up, Math.cos(y) * CARRY.out); W.updateMatrixWorld(true); extent(W); L.low = box.min.y - W.position.y; L.mid = box.getCenter(V()).sub(W.position); lies.push(L); return L; }
  function lift(L) { const W = L.G.A.root; if (!own.has(L.k)) own.add(L.k); L.par.add(W); W.position.copy(L.p); W.quaternion.copy(L.q); W.scale.copy(L.s); if (wear(L.k)) { lies.splice(lies.indexOf(L), 1); snd.go('snap', .5, .8); return true; } own.delete(L.k); S.scene.add(W); return false; }
  function step(dt) { for (const L of [...lies]) { const o = L.G.A.root, p = o.position; L.t += dt; if (!L.down) { L.v.y -= CARRY.fall * dt; const l = Math.hypot(L.v.x, L.v.z); if (l > .01 && F.W.ray(p, V(L.v.x / l, 0, L.v.z / l), l * dt + .5)) L.v.x = L.v.z = 0; p.addScaledVector(L.v, dt); const g = S.ground(p.x + L.mid.x, p.z + L.mid.z) - L.low - CARRY.deep; if (p.y < g && L.v.y < 0) { p.y = g; L.down = true; snd.go('snow', .6, .8); F.spray(V(p.x + L.mid.x, g + L.low + .1, p.z + L.mid.z), 9, [F.cols.WHITE], .06, 1.8, null, 1.6); } }
      const D = Math.hypot(p.x + L.mid.x - P.pos.x, p.z + L.mid.z - P.pos.z); if (D > CARRY.away) L.left = true; else if (L.left && L.down && D < CARRY.reach && Math.abs(P.y - p.y) < 1.4) { const w = { p: p.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; if (!lift(L)) { p.copy(w.p); o.quaternion.copy(w.q); o.scale.copy(w.s); } } } }
  return { lies, lay, step };
}
