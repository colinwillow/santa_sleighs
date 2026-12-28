// OUT IN THE COUNTRY, whoever has made the page: the back country's own page (country.js) and the town's way out (pieces/town/outside.js) both use this.
//   const X = roam(S, A, L, H, cam, snd);  A = area.js, L = view.js
//   X.solid(x, z)   S.solids holds only what is near;  X.add(solid) one more;  X.fresh() = look again;  X.clear() = nothing of it is in the list any more
//   X.snowFor(k)    what a car asks its snow: how high, how deep, tyre tracks.  X.R hills under a car, X.EYE the camera at the wheel, X.RU what makes it fast
//   X.on = () => true while it counts; X.me = the car he drives { J, D, C, high, long }, X.act = the last car he drove (its J). Santa's step and the camera's go through here whatever cars are loaded later
import * as T from 'three';
import { pool } from '../cars/fly/shots.js';
import { hills } from './hills.js';
import { chase } from './chase.js';
import { rush } from './rush.js';
// solid: so far round him things stop him, again: metres until it looks again; tracks: how many prints of tyres, the oldest go first
export const ROAM = { solid: 46, again: 9, tracks: 420 };
export function roam(S, A, L, H, cam, snd) {
  const { P, C, M } = H, X = { me: null, act: null, on: () => true }, own = new Set(), G = X.G = 24, grid = X.grid = new Map(), key = X.key = (a, b) => a * 4096 + b; let sx = 1e9, sz = 1e9;
  const add = X.add = s => { const k = key(Math.floor(s.x / G), Math.floor(s.z / G)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }; L.solids.forEach(add); X.fresh = () => { sx = 1e9; };
  X.clear = () => { for (let i = S.solids.length; i--;) if (own.has(S.solids[i])) S.solids.splice(i, 1); own.clear(); };
  X.solid = (x, z) => { if (Math.hypot(x - sx, z - sz) < ROAM.again) return; sx = x; sz = z; X.clear(); const R = Math.ceil(ROAM.solid / G), a0 = Math.floor(x / G), b0 = Math.floor(z / G); for (let a = a0 - R; a <= a0 + R; a++) for (let b = b0 - R; b <= b0 + R; b++) for (const s of grid.get(key(a, b)) || []) { own.add(s); S.solids.push(s); } };
  // tyre tracks
  const N = ROAM.tracks, marks = X.marks = pool(S, new T.PlaneGeometry(.2, .46).rotateX(-Math.PI / 2), N, 3), last = [], m4 = new T.Matrix4(), qt = new T.Quaternion(), qy = new T.Quaternion(), one = new T.Vector3(), at = new T.Vector3(), up = new T.Vector3(0, 1, 0), nor = new T.Vector3(); { const c = new T.Color(.17, .26, .235); for (let i = 0; i < N; i++) marks.setColorAt(i, c); } let mi = 0, wi = 0;
  const mark = (get, x, z) => { const k = wi++ % 4, o = last[k] ||= { x: 1e3, z: 0 }, dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .55) return; const mx = x - dx / 2, mz = z - dz / 2, y = get(mx, mz); o.x = x; o.z = z; if (l > 3) return; nor.set(get(mx - .5, mz) - get(mx + .5, mz), 1, get(mx, mz - .5) - get(mx, mz + .5)).normalize(); qt.setFromUnitVectors(up, nor).multiply(qy.setFromAxisAngle(up, Math.atan2(dx, dz))); marks.setMatrixAt(mi = (mi + 1) % N, m4.compose(at.set(mx, y, mz).addScaledVector(nor, .045 + (mi % 7) * .0008), qt, one.set(1, 1, l / .46 * 1.06))); marks.instanceMatrix.needsUpdate = true; marks.visible = true; };
  X.snowFor = me => { const o = {}, get = (x, z) => A.at(x, z, (me.J ? me.J.pos.y : 1e9) + .5, o).y; return { ground: get, at: (x, z) => { get(x, z); return o.ice ? 0 : o.r ? o.out > 0 ? .3 : .04 : .16; }, off: (x, z) => o.ice ? 0 : Math.max(0, A.off(x, z)) + 1.2, step() { }, pile() { }, blade: () => 0, show() { }, mark(x, z, yaw, a, b, d) { if (d === .19 || d > .11 || me.J !== X.act || R.air > .03) return; get(x, z); if (!o.ice) mark(get, x, z); } }; };
  // his step and the camera's: move1, place1 = what the last car or weapon put there
  const R = X.R = hills(A, snd), EYE = X.EYE = chase(A, S, cam); X.RU = rush(S, A);  const was = { x: 0, y: 0, z: 0, v: 0 };
  const move = (move1, dt) => { const me = X.me; if (!me) return move1(dt); const p = me.J.pos; was.x = p.x; was.y = p.y; was.z = p.z; was.v = me.J.v; const w0 = me.J.wheel; if (!me.J.air) me.J.wheel = w0 * R.wheel(me.J); move1(dt); me.J.wheel = w0; R.move(me.J, me.C, dt, was); p.y = me.J.pos.y; if (me.J.state === 'drive') { P.pos.copy(p); P.y = p.y; } }, place = (place1, p, dt) => { const me = X.me; EYE.save(); place1(p, dt); R.look(cam, me?.J || null, dt, !!me && me.J.state !== 'out'); EYE.place(me, R, dt); };
  // whoever hangs himself in between (a weapon, a car, a fall) keeps what was there and calls it from his own: ours counts once, the outermost, and is never wrapped twice
  const slot = (o, k, f) => { let at = o[k], deep = false; const ours = new WeakMap(), plain = new WeakMap(), wrap = m => { let w = ours.get(m); if (!w) { w = (...a) => { if (deep || !X.on()) return m(...a); deep = true; try { return f(m, ...a); } finally { deep = false; } }; ours.set(m, w); plain.set(w, m); } return w; }; Object.defineProperty(o, k, { configurable: true, get: () => X.on() ? wrap(at) : at, set: m => { at = plain.get(m) || m; } }); }; slot(M, 'move', move); slot(C, 'place', place);
  return X;
}
