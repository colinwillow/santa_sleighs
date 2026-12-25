// He carries two weapons. With a third in his fists the one he held lands beside him in the snow and stays there. It is his again when he takes it: hand button (assets/use.js), or sliding through it, as in Cyanide (05g_loot.js LOAD). Walking over it does nothing.
import * as T from 'three';
import { use } from '../use.js';
export const CARRY = { two: 2, fall: 13, up: 2.6, out: 1.5, reach: 1.25, slide: 1.6, high: 1.6, hold: .4, deep: .05 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function carry(S, H, F, snd, { got, own, wear, full }) {
  const P = H.P, lies = [], box = new T.Box3();
  // only what is seen of it counts: no outline, nothing hidden, not the packed copy
  function extent(W) { const v = V(); box.makeEmpty(); const go = o => { if (!o.visible) return; const a = o.isMesh && !o.userData.packed && !o.geometry.isInstancedBufferGeometry && o.material.side !== T.BackSide && o.geometry.attributes.aK && o.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); o.children.forEach(go); }; go(W); if (box.isEmpty()) box.setFromObject(W); }
  // k leaves his hand: its body itself goes out into the street. A hand gun has two bodies, one for each hand: G = which, main false = he still has one of them
  function lay(k, G = got[k], main = true) { const W = G.A.root, par = W.parent, L = { k, G, par, p: W.position.clone(), q: W.quaternion.clone(), s: W.scale.clone(), v: V(), v2: V(), t: 0, down: false }, s = par.getWorldScale(V()).x * L.s.x; W.getWorldPosition(L.v); G.on(false); W.visible = true; G.A.got.worn?.(false, G.A.parts); if (main) own.delete(k); S.scene.add(W); W.userData.unread = 1; W.visible = true; W.scale.setScalar(s); const y = P.yaw - 1.1; W.rotation.set(0, P.yaw + 1.9, G.A.got.flat ? 0 : 1.35, 'YXZ'); W.position.copy(L.v); L.v.set(Math.sin(y) * CARRY.out, CARRY.up, Math.cos(y) * CARRY.out); W.updateMatrixWorld(true); extent(W); L.low = box.min.y - W.position.y; L.mid = box.getCenter(V()).sub(W.position); L.use = eye(L); lies.push(L); return L; }
  const eye = L => use({ at: () => L.v2.copy(L.G.A.root.position).add(L.mid), r: CARRY.reach, icon: L.k, hold: CARRY.hold, edge: L.G.A.root, when: () => L.down && !full?.(L.k), go: () => take(L) });
  // he takes it; if he cannot just now, it stays exactly as it lies
  function take(L) { if (full?.(L.k)) return false; const o = L.G.A.root, w = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; if (lift(L)) return true; o.position.copy(w.p); o.quaternion.copy(w.q); o.scale.copy(w.s); return false; }
  // the body that lies there is the other hand's: they change places (one that lies too), or this one goes back and the right one is taken
  function change(L, G) { const a = L.G.A.root, b = G.A.root, o = lies.find(x => x.G === G && x !== L); if (o) { const p = a.position.clone(), q = a.quaternion.clone(); a.position.copy(b.position); a.quaternion.copy(b.quaternion); b.position.copy(p); b.quaternion.copy(q); for (const k of ['G', 'par', 'p', 'q', 's']) [L[k], o[k]] = [o[k], L[k]]; o.use.off(); o.use = eye(o); return; }
    const W = b, par = b.parent; L.par.add(a); a.position.copy(L.p); a.quaternion.copy(L.q); a.scale.copy(L.s); L.G = G; L.par = par; L.p = W.position.clone(); L.q = W.quaternion.clone(); L.s = W.scale.clone(); }
  // the body that lies there is wanted in his hand, he has another one of the same kind free: they change places
  function trade(L, G) { const a = L.G.A.root, b = G.A.root, p = a.position.clone(), q = a.quaternion.clone(), s = a.scale.clone(), was = L.G; change(L, G); S.scene.add(b); b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); b.visible = true; b.userData.unread = 1; L.use.off(); L.use = eye(L); return was; }
  const back = L => { const W = L.G.A.root; L.par.add(W); W.position.copy(L.p); W.quaternion.copy(L.q); W.scale.copy(L.s); }, claim = L => { back(L); lies.splice(lies.indexOf(L), 1); L.use.off(); };
  function lift(L) { const W = L.G.A.root, n = lies.indexOf(L); back(L); lies.splice(n, 1); if (wear(L.k)) { L.use.off(); snd.go('snap', .5, .8); return true; } lies.splice(n, 0, L); S.scene.add(W); return false; }
  function step(dt) { if (!(P.slideT > 0)) S.slid = false; for (const L of [...lies]) { const o = L.G.A.root, p = o.position; L.t += dt; if (!L.down) { L.v.y -= CARRY.fall * dt; const l = Math.hypot(L.v.x, L.v.z); if (l > .01 && F.W.ray(p, V(L.v.x / l, 0, L.v.z / l), l * dt + .5)) L.v.x = L.v.z = 0; p.addScaledVector(L.v, dt); const g = S.ground(p.x + L.mid.x, p.z + L.mid.z) - L.low - CARRY.deep; if (p.y < g && L.v.y < 0) { p.y = g; L.down = true; snd.go('snow', .6, .8); F.spray(V(p.x + L.mid.x, g + L.low + .1, p.z + L.mid.z), 9, [F.cols.WHITE], .06, 1.8, null, 1.6); } }
    }
    // one with every slide: the nearest
    if (P.slideT > 0 && !S.slid) { let b = null, bd = CARRY.slide; for (const L of lies) { const p = L.G.A.root.position, d = Math.hypot(p.x + L.mid.x - P.pos.x, p.z + L.mid.z - P.pos.z); if (L.down && !full?.(L.k) && d < bd && Math.abs(p.y - P.y) < CARRY.high) { bd = d; b = L; } } if (b && take(b)) S.slid = true; } }
  return { lies, lay, take, trade, claim, step };
}
