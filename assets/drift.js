// SNOW THAT CAME OFF STAYS OFF (Colin, Dec 25: "all the snow just pops back into the car.. dumb"). For every asset, by itself, out of kit.js.
// An action that loses snow used to jump back to its beginning when it was over, snow and all. Now what was thrown off is gone and what fell lies where it fell, also after he went away and came back.
// Only when nobody has been near for DRIFT.wait seconds does it snow in again: the heaps sink, then the snow grows on the thing, over DRIFT.grow seconds. Nothing ever jumps.
// Which parts: made of snow (mat: 'snow') and called snow.. load.. cap.. (they come off) or heap.. pile.. ground.. (they lie there). A whole action that is not to go back at all says lasts: true (cars/buried.js, the snow on the roofs);
// again(g, parts) = how it grows back, g 0..1; without it the way below.
import * as T from 'three'; import { EAR } from './sound.js';
export const DRIFT = { near: 34, wait: 240, grow: 100, melt: .4 };
const OFF = /^(snow|load|cap)(?!ball|man)/, LIE = /^(heap|pile|ground)/, memory = new Map(), alive = new Set(), v = new T.Vector3(), now = () => performance.now() / 1000;
const vol = g => g.visible ? Math.abs(g.scale.x * g.scale.y * g.scale.z) : 0, take = g => ({ v: g.visible, p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), n: vol(g) }), give = (g, o) => { g.visible = o.v; g.position.copy(o.p); g.quaternion.copy(o.q); g.scale.copy(o.s); };
const soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
let clock = 0; const run = () => { clock ||= setInterval(() => { if (!alive.size) { clearInterval(clock); clock = 0; return; } if (!document.hidden) for (const D of alive) D.tick(); }, 200); };
// D = the plan of kit.js (parts, acts, kids), check = tells pack.js that numbers in a part have changed
export function drift(A, D, check) {
  const G = []; (function walk(d, pre) { for (const p of d.P.list.values()) if (p.mat === 'snow' && (OFF.test(p.name) || LIE.test(p.name)) && d.parts[p.name]) G.push({ n: pre + p.name, g: d.parts[p.name], lie: LIE.test(p.name) }); for (const k in d.kids) walk(d.kids[k], pre + k + '.'); })(D, '');
  const lasts = Object.keys(A.acts).filter(k => A.acts[k].lasts); if (!G.length && !lasts.length) return null;
  const st = A.state, held = new Map(); let near = 0, g = 0, fast = 0, key = null; for (const o of G) { o.home = take(o.g); o.c = null; }
  // it grows from the middle of its own foot, not from the ground under the thing
  const foot = o => { if (o.c) return o.c; const b = new T.Box3(), q = new T.Box3(); for (const m of o.g.children) { if (!m.geometry) continue; m.geometry.computeBoundingBox(); if (m.geometry.boundingBox && !m.geometry.isInstancedBufferGeometry) b.union(q.copy(m.geometry.boundingBox)); } return o.c = b.isEmpty() ? new T.Vector3() : b.getCenter(new T.Vector3()).setY(b.min.y); };
  const sized = (o, k) => { give(o.g, o.home); if (!o.home.v) return; k = Math.max(.02, k); o.g.scale.multiplyScalar(k); o.g.position.add(v.copy(foot(o)).multiply(o.home.s).applyQuaternion(o.home.q).multiplyScalar(1 - k)); };
  const bare = () => held.size > 0 || lasts.some(k => st[k].to === 1);
  const note = () => { if (key) { if (bare()) memory.set(key, { near, g, acts: lasts.filter(k => st[k].to === 1), held: [...held].map(([o, s]) => [o.n, s]) }); else memory.delete(key); } };
  const hold = () => { for (const [o, s] of held) give(o.g, s); }, start = () => { near = now(); g = 0; fast = 0; alive.add(self); run(); note(); };
  // g: 0 = bare .. 1 = as it was
  function show() {
    const m = soft(g / DRIFT.melt), s = Math.max(0, (g - DRIFT.melt) / (1 - DRIFT.melt)); A.thin = s;
    for (const k of lasts) if (st[k].to === 1) { if (A.acts[k].again) A.acts[k].again(g, D.parts); else { A.acts[k].move?.(s ? 0 : 1, D.parts, 0); for (const o of G) if (o.lie && !s) o.g.scale.y *= Math.max(.02, 1 - m); else if (!o.lie && s) sized(o, s); } }
    for (const [o, h] of held) { give(o.g, h); if (o.lie) { o.g.scale.lerpVectors(h.s, o.home.v ? o.home.s : v.set(h.s.x, .02, h.s.z), m); if (!o.home.v && m >= 1) o.g.visible = false; } else if (h.v && !s) o.g.scale.y = h.s.y * Math.max(.02, 1 - m); else if (s) sized(o, s); }
    check();
  }
  const self = {
    get bare() { return bare(); },
    before: () => G.map(o => take(o.g)),
    // back = an action has just gone back towards its beginning (or jumped there)
    after(was, back) { let more = false; if (back) G.forEach((o, i) => { if (held.has(o)) return; const a = was[i], n = vol(o.g); if (o.lie ? a.n > n * 1.1 + 1e-3 : (a.n < 1e-3 && n > 1e-3) || (a.n > 1e-3 && n > 1e-3 && a.p.distanceTo(o.g.position) > .25)) { held.set(o, a); more = true; } }); if (more) start(); if (held.size) hold(); },
    done() { start(); },
    // put back by hand (the inventory, the placing tool): it grows, only quicker
    back() { if (!bare()) return; g = Math.max(g, .01); fast = 4; alive.add(self); run(); },
    tick() { if (!bare()) { alive.delete(self); return; } const t = now(), far = !EAR.at || A.root.getWorldPosition(v).distanceTo(EAR.at) > DRIFT.near; if (!far && !fast) { near = t; return; } if (!fast && t - near < DRIFT.wait) return; g = Math.min(1, g + .2 / (fast || DRIFT.grow)); show(); if (g >= 1) { held.clear(); for (const k of lasts) { st[k].k = st[k].to = 0; A.acts[k].move?.(0, D.parts, 0); } for (const o of G) give(o.g, o.home); check(); A.thin = 1; g = fast = 0; alive.delete(self); } note(); },
    // a thing that is made anew when he comes back finds itself as he left it
    at(k) { key = k; const m = memory.get(k); if (!m) return; near = m.near; const t = now(); g = m.g || 0; if (t - near > DRIFT.wait) g = Math.min(1, Math.max(g, (t - near - DRIFT.wait) / DRIFT.grow)); if (g >= 1) { memory.delete(k); return; } for (const a of m.acts) { st[a].k = st[a].to = 1; A.acts[a].move?.(1, D.parts, 0); } for (const [n, s] of m.held) { const o = G.find(o => o.n === n); if (o) held.set(o, s); } hold(); if (g) show(); check(); alive.add(self); run(); },
    off() { if (key) note(); alive.delete(self); }
  };
  A.thin = 1; return self;
}
// is something bare that would stand there? (the light far picture still has its snow)
export const bareAt = key => memory.has(key), spot = (id, x, z) => `${id}@${x.toFixed(1)},${z.toFixed(1)}`;
