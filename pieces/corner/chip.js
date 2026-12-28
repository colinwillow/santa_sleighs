// WHAT IS ON THE GRAPHICS CHIP (Dec 28: his iPhone closed the page on Main Street, 145 MB of shapes were up there and nothing ever came down; three.js keeps every shape it has drawn once until somebody says dispose).
// Here a shape goes down again when it has not been drawn for a while and does not stand near him. Its numbers stay in ordinary memory, so nothing is lost: broken stays broken, and three.js sends it up again by itself when it is drawn.
// What he comes near to goes up beforehand, a slice a frame, so that no picture has to carry it.
//   const CH = chip(S, r, P);   CH.step(dt) once a frame before the picture;   CH.keep(root, () => metres) = a thing that may not hang in the scene yet (a room behind a shut door): up from `up` metres on, down from `down` on;   CHIP.on = false: off
import * as T from 'three';
import { VITALS } from '../../assets/vitals.js';
// up, down: metres from him to its edge; idle: seconds not drawn, then it goes if it is far or nobody wears that form any more (near things in the form they have stay), out: the same for what does not hang in the scene at all; every: seconds between two looks; slice: MB sent up beforehand in one frame; small: a shape below so many bytes is not worth it
// want: so many MB may stay up there although nobody looks: only above that something goes, what does not hang in the scene first, then what has not been seen for longest. Everything at once would have to come back in one picture when he turns round
export const CHIP = { want: 52, on: new URLSearchParams(globalThis.location?.search).get('chip') !== '0', up: 20, down: 26, idle: 3, out: 1, every: .5, slice: .5, small: 2048 };
export function chip(S, r, P) {
  const known = new WeakMap(), list = new Set(), kept = new Map(), c = new T.Vector3(); let now = 0, t = 0, drop = null, queue = []; const stat = { down: 0, up: 0 };
  const each = (g, f) => { for (const k in g.attributes) f(g.attributes[k]); if (g.index) f(g.index); }, weigh = g => { let n = 0; each(g, a => { n += (a.data?.array || a.array)?.byteLength || 0; }); return n; };
  const note = (g, o) => { let e = known.get(g); if (!e) { known.set(g, e = { g: new WeakRef(g), o: null, m: null, t: 0, up: true, n: weigh(g) }); if (e.n >= CHIP.small) list.add(e); } return e; };
  const R = r.renderBufferDirect; r.renderBufferDirect = function (cam, s, g, m, o, q) { if (s !== own) { const e = known.get(g) || note(g, o); e.t = now; e.up = true; if (e.m !== o) { e.m = o; e.o = new WeakRef(o); } } return R.call(r, cam, s, g, m, o, q); };
  // a little scene of its own: what is put in there goes up, all its numbers, without a point being drawn
  const own = new T.Scene(), eye = new T.OrthographicCamera(), aside = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), it = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial()); it.frustumCulled = false; own.add(it); own.matrixWorldAutoUpdate = false;
  const lift = g => { const a = g.drawRange.start, b = g.drawRange.count, was = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate; it.geometry = g; g.setDrawRange(0, 0); r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(aside); try { r.render(own, eye); } finally { r.setRenderTarget(was); r.autoClear = auto; r.shadowMap.autoUpdate = sh; g.setDrawRange(a, b); it.geometry = none; } };
  // three's own way of letting go, without telling anybody else who listens (assets/use.js would think the thing is gone for good)
  const none = it.geometry; none.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); lift(none); drop = none._listeners?.dispose?.[0];
  const in5 = o => { if (!o) return false; for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === S.scene) return true; } return false; };
  const dist = (g, o) => { const s = g.boundingSphere; if (!s || !(s.radius > 0) || !isFinite(s.radius)) { c.setFromMatrixPosition(o.matrixWorld); return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) - 3; } c.copy(s.center).applyMatrix4(o.matrixWorld); return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) - s.radius * o.matrixWorld.getMaxScaleOnAxis(); };
  function look() {
    // two shapes may share numbers (a short form is often another list of corners into the same points): they come down together or not at all
    const at = new Map(), idle = []; for (const e of list) { const g = e.g.deref(); if (!g) { list.delete(e); continue; } if (e.up) each(g, a => { const l = at.get(a); if (l) l.push(e); else at.set(a, [e]); }); }
    const near = new Set(); for (const [root, far] of kept) { const d = far(); root.traverse(m => { if (!m.isMesh) return; const e = known.get(m.geometry); if (!e || e.n < CHIP.small) return; if (d < CHIP.down) near.add(e); if (d < CHIP.up && !e.up) queue.push(e); }); }
    const stays = e => { if (e.stay !== now) { e.stay = now; e.keep = true; const age = now - e.t; if (age < CHIP.out || near.has(e)) return true; const g = e.g.deref(), o = e.o?.deref(), hangs = in5(o); e.keep = age < CHIP.idle && hangs || !!o && o.geometry === g && hangs && dist(g, o) < CHIP.down; } return e.keep; };
    for (const e of list) { const g = e.g.deref(); if (!g) continue; if (!e.up) { const o = e.o?.deref(); if (o && o.geometry === g && in5(o) && dist(g, o) < CHIP.up && !queue.includes(e)) queue.push(e); continue; } if (stays(e)) continue;
      const all = new Set([e]), walk = [e]; let ok = true; while (walk.length && ok) { const q = walk.pop().g.deref(); if (q) each(q, a => { for (const x of at.get(a) || []) if (!all.has(x)) { all.add(x); walk.push(x); if (!stays(x)) continue; ok = false; } }); } if (ok) idle.push(all); }
    const age = all => { let a = 1e9; for (const e of all) a = Math.min(a, now - e.t + (in5(e.o?.deref()) ? 0 : 1e6)); return a; }; if (VITALS.buf <= CHIP.want) return; idle.sort((a, b) => (b.age ??= age(b)) - (a.age ??= age(a)));
    for (const all of idle) { if (VITALS.buf <= CHIP.want) break; for (const e of all) { const g = e.g.deref(); if (!g || !e.up) continue; e.up = false; if (!g._listeners?.dispose?.includes(drop)) continue; /* its owner has let go of it already */ drop({ target: g }); stat.down += e.n; } }
  }
  return { stat, keep(root, far) { kept.set(root, far); }, free(root) { kept.delete(root); }, get waits() { return queue.length; }, step(dt) {
    now += dt; if (!CHIP.on || !drop) return; if ((t -= dt) <= 0) { t = CHIP.every; look(); }
    let n = 0; while (queue.length && n < CHIP.slice * 1048576) { const e = queue.shift(), g = e.g.deref(); if (!g || e.up) continue; lift(g); e.up = true; e.t = now; n += e.n; stat.up += e.n; } } };
}
