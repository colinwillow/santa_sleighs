// A DOOR IS NO CUT (Colin, Dec 26: "the outside of the door frame is visible and then the next frame it's invisible ... it just seems like a jolt transition").
// blend(scene) = something big is about to appear or disappear in this step (a wall, a room, the whole street). Call it BEFORE it does. For FADE.time seconds everything whose `visible` changes, or that is put on or off the stage, goes in our dots (the same as clear.js): what is gone is still drawn and dissolves, what is new grows into the very holes the other one leaves. The lamps' light goes over in the same time.
// Nobody's `visible` is touched for longer than the one picture, so the rooms need not know about it. Turned round in the doorway: the same dots run back from where they are.
// It costs nothing while nothing changes. The paint with dots (one more shader for each paint) is made ready beforehand, one a picture, as soon as he comes near a room: ready(scene, r).
import * as T from 'three';
import { U } from '../pieces/corner/look.js';
export const FADE = { time: .35, near: 14, off: false };
const MANY = 6, K = { value: new Float32Array(MANY + 1) }, D = { value: 4 }, now = new WeakMap(), RE = /void main\(\s*\)\s*\{/;
// What goes and stands between the lens and him is quicker (the door's frame and wall first): the camera follows him through that very wall.
// code of a thing: 0 = as always, +n = it goes with wave n, -n = it comes with wave n. A part of a packed asset carries its own in a corner of its bone (pack.js)
const DOTS = v => `uniform float uDotK[${MANY + 1}]; uniform float uDotN,uDotD; ${v ? 'varying float vDot;' : ''}
void dots5(){ float c=uDotN; ${v ? 'if(abs(vDot)>.5) c=vDot;' : ''} if(abs(c)<.5) return; float k=uDotK[int(abs(c)+.5)]; if(c>0.) k=min(1.,k*mix(1.,3.2,1.-smoothstep(uDotD-.9,uDotD-.2,1./gl_FragCoord.w))); k*=.74; vec2 p=gl_FragCoord.xy/(6.5*uDotK[0]); p=mat2(.707,-.707,.707,.707)*p; float l=length(fract(p)-.5); if(c>0.?l<k:l>=k) discard; }
`;
const twins = new WeakMap();
function dotted(m, code) {
  let L = twins.get(m); if (!L) twins.set(m, L = new Map()); if (L.has(code)) return L.get(code); let r = null; const N = { value: code };
  if (m.isShaderMaterial) { if (RE.test(m.fragmentShader)) { const u = m.uniforms; m.uniforms = {}; r = m.clone(); m.uniforms = u; r.uniforms = { ...u, uDotK: K, uDotD: D, uDotN: N }; const b = 'mat4 bn=getBoneMatrix(skinIndex.x);', v = m.vertexShader.includes(b); if (v) r.vertexShader = m.vertexShader.replace(RE, 'varying float vDot; void main(){').replace(b, b + ' vDot=bn[0][3]; bn[0][3]=0.;'); r.fragmentShader = m.fragmentShader.replace(RE, () => DOTS(v) + 'void main(){ dots5();'); } }
  else if (m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial) { r = m.clone(); r.onBeforeCompile = s => { s.uniforms.uDotK = K; s.uniforms.uDotD = D; s.uniforms.uDotN = N; s.fragmentShader = s.fragmentShader.replace(RE, () => DOTS(false) + 'void main(){ dots5();'); }; r.customProgramCacheKey = () => 'dots5'; }
  if (r) r.name = m.name; L.set(code, r); return r;
}
function stage(scene) {
  const waves = Array.from({ length: MANY + 1 }, () => null), items = new Map(), last = new Map(), lent = [], shown = [], packs = new Set(), size = new T.Vector2(), at = new T.Vector3(); let on = false, mark = 0, inner = null, outer = null, seat = null, light = null, ticked = -1;
  // ---- who is there: every object's own `visible`; below something hidden nothing is asked
  const walk = f => { (function go(o) { for (const c of o.children) { if (c.isBone || c.isLight || 'pack' in c.userData) continue; f(c, o); if (c.visible) go(c); } })(scene); };
  const snap = () => { last.clear(); mark = 0; walk((o, p) => last.set(o, { v: o.visible, p, n: 0 })); };
  const wave = (k, dir) => { for (let i = 1; i <= MANY; i++) if (!waves[i]) { waves[i] = { k, dir }; return i; } return 0; };
  const later = o => { const l = o.userData.late ?? o.name === 'mush'; return typeof l === 'function' ? l() : l; };
  function diff() { mark++; const go = [], come = [], young = new Set(); walk((o, p) => { const l = last.get(o); if (!l) { /* made this very moment (a room's dark shell): it comes, too; what lies in something that comes is no news */ if (o.visible && !young.has(p)) come.push(o); young.add(o); last.set(o, { v: o.visible, p, n: mark }); return; } if (l.v !== o.visible) { (o.visible ? come : go).push(o); if (o.visible) young.add(o); } l.v = o.visible; l.p = p; l.n = mark; });
    // taken off the stage: it stood on it itself, and what it hung on is still there
    for (const [o, l] of last) if (l.n !== mark) { if (l.v && !o.parent && l.p && (l.p === scene || last.get(l.p)?.v)) go.push(o); last.delete(o); if (l.v && !o.parent) last.set(o, { v: false, p: l.p, n: mark, off: true }); else if (l.off && !o.parent) last.set(o, { ...l, n: mark }); }
    let fresh = 0; const back = new Map(), put = (o, side) => { const h = items.get(o); if (h && !h.w) { items.delete(o); return; } if (h) { /* it changes its mind halfway: a wave of the same height that runs the other way */ let w = back.get(h.w); if (w === undefined) back.set(h.w, w = wave(waves[h.w].k, -waves[h.w].dir)); if (w) h.w = w; else items.delete(o); return; } fresh ||= wave(0, 1); if (fresh) items.set(o, { w: fresh, side, p: last.get(o)?.p || o.parent }); }; for (const o of go) if (o.visible === false || !o.parent) put(o, 1); for (const o of come) if (later(o) && !items.has(o) && [...items.values()].some(h => h.side > 0)) items.set(o, { w: 0, side: -1, p: o.parent }); else put(o, -1);
    if (back.size) for (const w of back.keys()) if (![...items.values()].some(h => h.w === w)) waves[w] = null; }
  // ---- the lamps: from the light as it was painted last to the light there is now, each lamp from the nearest old one
  const NUM = ['uSky', 'uDusk', 'uAir', 'uSelf'], take = () => ({ P: U.uP.value.map(v => v.clone()), C: U.uC.value.map(v => v.clone()), N: NUM.map(n => U[n].value) }); let drawn = null, true1 = null;
  const lamps = k => { true1 = take(); const free = light.P.map((_, i) => i); U.uP.value.forEach((v, i) => { if (!free.length) return; let b = 0, d1 = 1e9; free.forEach((j, n) => { const q = light.P[j], d = Math.hypot(q.x - v.x, q.y - v.y, q.z - v.z); if (d < d1) { d1 = d; b = n; } }); const j = free.splice(b, 1)[0]; v.lerpVectors ? v.lerpVectors(light.P[j], true1.P[i], k) : 0; const c = U.uC.value[i]; c.copy(light.C[j]).lerp(true1.C[i], k); }); NUM.forEach((n, i) => { U[n].value = light.N[i] + (true1.N[i] - light.N[i]) * k; }); drawn = take(); }, lampsBack = () => { if (!true1) return; U.uP.value.forEach((v, i) => v.copy(true1.P[i])); U.uC.value.forEach((v, i) => v.copy(true1.C[i])); NUM.forEach((n, i) => { U[n].value = true1.N[i]; }); true1 = null; };
  const tick = () => { const t = U.uT.value; if (t === ticked) return; const dt = ticked < 0 ? 0 : Math.min(.1, Math.max(0, t - ticked)); ticked = t; const s = dt / FADE.time; diff();
    for (let i = 1; i <= MANY; i++) { const w = waves[i]; if (!w) continue; w.k += w.dir * s; if (w.k >= 1 && w.dir > 0 || w.k <= 0 && w.dir < 0) { waves[i] = null; for (const [o, h] of items) if (h.w === i) items.delete(o); } else K.value[i] = Math.min(1, Math.max(0, w.k)); }
    // what nobody can see at that moment (userData.late, true or asked: the depth of a room, the outer face of its wall) comes when the others have gone, so that the two worlds never cost their full price at once
    if ([...items.values()].filter(h => h.side > 0).length < 4) { let i = 0; for (const h of items.values()) if (!h.w) { i ||= wave(0, 1); h.w = i; K.value[i] = 0; } }
    if (light && (light.k += s) >= 1) light = drawn = null; if (!light && !items.size) { on = false; last.clear(); } };
  const codeOf = o => { for (let p = o; p && p !== scene; p = p.parent) { const h = items.get(p); if (h) return h.side * h.w; } return 0; };
  const smooth = x => x * x * (3 - 2 * x);
  outer = function (r, s, c, t) {
    const main = c === globalThis.CORNER?.cam; if (main && on) tick(); const go = main && on;
    if (go) { r.getDrawingBufferSize(size); if (seat) D.value = Math.max(.6, -at.copy(seat).setY(seat.y + 1).applyMatrix4(c.matrixWorldInverse).z); K.value[0] = r.getPixelRatio() * (t ? t.height / size.y : 1); packs.clear(); for (const [o, h] of items) if (!h.w) { shown.push(o, false, o.visible); o.visible = false; } else if (h.side > 0 && (!o.visible || !o.parent)) { const off = !o.parent; shown.push(o, off, o.visible); o.visible = true; if (off) { o.parent = h.p; h.p.children.push(o); } }
      for (const o of items.keys()) for (let p = o; p && p !== scene; p = p.parent) if (p.userData.bones5) { packs.add(p.userData.bones5); break; } for (const p of packs) p.dots(codeOf); if (light) lamps(smooth(Math.min(1, light.k))); }
    inner.call(this, r, s, c, t);
    if (main) { const q = CORNER.H?.P?.pos; if (q) (seat ||= new T.Vector3()).copy(q); }
    if (go) (function dress(o, code) { if (!o.visible) return; const h = items.get(o); if (h) code = h.side * h.w; if (o.material && o.layers.mask && !Array.isArray(o.material) && (code || o.userData.pack && packs.has(o.userData.pack))) { const d = dotted(o.material, code); if (d) { lent.push(o, o.material); o.material = d; } } for (const k of o.children) dress(k, code); })(scene, 0);
    else if (main && queue.length) warm(r, c);
  };
  const after = function (r, s, c, t) { while (lent.length) { const m = lent.pop(); lent.pop().material = m; } innerAfter.call(this, r, s, c, t); while (shown.length) { const v = shown.pop(), off = shown.pop(), o = shown.pop(); o.visible = v; if (off) { const L = o.parent.children, i = L.lastIndexOf(o); if (i >= 0) L.splice(i, 1); o.parent = null; } } lampsBack(); for (const p of packs) p.whole(); packs.clear(); }; let innerAfter = null;
  const hook = () => { if (scene.onBeforeRender !== outer) { inner = scene.onBeforeRender; scene.onBeforeRender = outer; } if (scene.onAfterRender !== after) { innerAfter = scene.onAfterRender; scene.onAfterRender = after; } };
  // ---- the paints with dots, ready before they are needed: first made (beside the page where the phone can), then used once for one thing in the picture with no dot missing
  const queue = [], had = new WeakSet(), kinds = new Map(); let busy = 0;
  const kind = o => { const m = o.material, k = `${o.isSkinnedMesh ? 1 : 0}${o.isInstancedMesh ? 1 : 0}${m.side}${m.blending}${+m.transparent}${+m.depthWrite}`, a = m.vertexShader || m.type, b = m.fragmentShader || ''; let A = kinds.get(a); if (!A) kinds.set(a, A = new Map()); let B = A.get(b); if (!B) A.set(b, B = new Set()); if (B.has(k)) return false; B.add(k); return true; };
  const warm = (r, cam) => { if (busy > 1) return; const q = queue[0]; if (!q.made) { q.made = 1; const d = dotted(q.o.material, 1); if (!d) { queue.shift(); return; } busy++; const m = q.o.material, kids = q.o.children; q.o.material = d; q.o.children = []; let p; try { p = r.compileAsync(q.o, cam, scene); } catch (e) { p = Promise.resolve(); } q.o.material = m; q.o.children = kids; Promise.race([p.catch(() => {}), new Promise(k => setTimeout(k, 3000))]).then(() => { busy--; q.done = 1; }); return; }
    if (q.done) { queue.shift(); K.value[1] = 0; if (q.o.visible && q.o.layers.mask) { lent.push(q.o, q.o.material); q.o.material = dotted(q.o.material, 1); } } };
  let asked = 0; return { get on() { return on; }, items, waves, get left() { return queue.length; },
    ready() { if (++asked % 60 !== 1) return; hook(); scene.traverse(o => { const m = o.material; if (!m || Array.isArray(m) || had.has(m) || !o.layers.mask) return; had.add(m); if (kind(o)) queue.push({ o }); }); },
    // whoever is put somewhere else (a scene, a start) gets the new place at once
    blend() { hook(); const q = globalThis.CORNER?.H?.P?.pos; if (!q || !seat || q.distanceToSquared(seat) > 4) { this.stop(); return; } if (!on) { snap(); ticked = -1; on = true; } light = Object.assign(drawn || take(), { k: 0 }); },
    stop() { on = false; items.clear(); waves.fill(null); last.clear(); light = drawn = null; } };
}
const top = o => { while (o.parent) o = o.parent; return o; }, of = o => { const s = top(o); if (!s.isScene) return null; if (!now.has(s)) now.set(s, stage(s)); return now.get(s); };
export const blend = o => { if (!FADE.off) of(o)?.blend(); }, ready = o => { if (!FADE.off) of(o)?.ready(); }, fading = o => of(o);
