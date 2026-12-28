// HOW THE GAME RUNS (pause button, the page with the pulse; docs/areas/god.md): a small overlay to leave on while playing, and switches that leave out one thing at a time, to find what costs so much.
//   perf(S, H) -> { on, setOn(v), more, read(), OFF, flip(id), DENSE, dense, setDense(k), reset(), any }
// Megabytes come from assets/vitals.js (VITALS), nothing is counted twice. While the overlay is off and every switch as usual, nothing of this hangs in the game: hook() only happens at the first use.
import * as T from 'three';
import { U } from '../../pieces/corner/look.js';
// span: seconds the average and the worst second look back; often: times a second the overlay is written anew; look: seconds between two looks for what the switches leave out; far: metres from him on, for the houses
export const PERF = { span: 60, often: 2, look: .5, far: 28 };
export const PARTS = [['snow', 'Snow'], ['fine', 'Snow detail'], ['outline', 'Outline'], ['shadow', 'Shadows'], ['far', 'Far houses'], ['people', 'People'], ['fx', 'Smoke, effects']], DENSE = [[0, 'Auto'], [1, '1'], [1.5, '1.5'], [9, 'Full']];
const KEY = 'santa.dev.perf', SNOW = new Set(['snow', 'bank', 'hem', 'furrow']);
export function perf(S, H) {
  let st = { on: false, more: false, off: [], dense: 0 }; try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const OFF = new Set(st.off), r = window.CORNER?.r, SH = window.SHARP, P = H.P; let hooked = false;
  // --- the clock. One picture = from SH.tick (the loop begins) to the end of SH.draw; whatever r.render takes in between is drawing, the rest of it is script. `rest` in the overlay = the picture's whole time without these two: waiting for the graphics chip or the screen, and work beside the loop (loading, building). What the graphics chip itself needs no browser on a phone tells
  const m = { ms: 0, js: 0, gl: 0, secs: [], long: 0, progs: 0, late: [], calls: 0, tris: 0 }; let t0 = 0, gl = 0, n = 0, sum = 0, js = 0, dr = 0, top = 0, since = 0;
  const zero = () => { m.secs.length = m.late.length = 0; m.progs = 0; t0 = n = sum = js = dr = top = since = 0; };
  function begin(ms) {
    if (t0) { m.calls = r.info.render.calls; m.tris = r.info.render.triangles; const had = r.info.programs?.length || 0; if (m.progs && had > m.progs) { m.late.push({ n: had - m.progs, ms: gl, at: performance.now() }); if (m.late.length > 30) m.late.shift(); } m.progs = had;
      if (ms < 3000) { n++; sum += ms; js += t0; dr += gl; top = Math.max(top, ms); } if (sum >= 1000) { m.ms = sum / n; m.js = js / n; m.gl = dr / n; m.secs.push([n * 1000 / sum, top]); if (m.secs.length > PERF.span) m.secs.shift(); n = sum = js = dr = top = 0; } }
    gl = 0; t0 = 0; since = performance.now(); }
  // --- what is left out. Looked for anew now and then, taken out right before the picture and put back right after it: nobody else in the game notices
  let list = [], groups = [], seen = 0; const flat = o => o.material.polygonOffset || o.material.blending === T.CustomBlending && o.material.blendSrc === T.ZeroFactor, v = new T.Vector3(), gone = new T.Matrix4().set(0, 0, 0, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1);
  // a building that stands for itself (club, shops): by where it stands; what stands at 0, 0, 0 has its places in its points
  const away = o => { v.setFromMatrixPosition(o.matrixWorld); return v.lengthSq() > .01 && Math.hypot(v.x - P.pos.x, v.z - P.pos.z) > PERF.far + 8; };
  const body = o => { let y = false; o.traverse(c => { if (c.isSkinnedMesh && c.name === 'body') y = true; }); return y; };
  function find() {
    list = []; groups = []; const me = H.B.root, has = k => OFF.has(k);
    if (has('far')) { for (const g of window.PLACE?.TN?.G.values() || []) { let d = 1e9; for (const t of g.items) d = Math.min(d, Math.hypot(t.X - P.pos.x, t.Z - P.pos.z) - (t.r || 0)); if (d > PERF.far) groups.push(g.root); } if (S.far) groups.push(S.far); }
    const walk = o => { if (o !== S.scene) { if (has('snow') && SNOW.has(o.name)) { groups.push(o); return; } if (has('far') && (o.name === 'horizon' || o.name && o.isGroup && !o.userData.sharp && away(o))) { groups.push(o); return; } if (has('people') && o !== me && o.userData.sharp && body(o)) { groups.push(o); return; } }
      const a = o.material; if (a && !Array.isArray(a)) { const g = o.geometry, ink = g.attributes.aA || o.name === 'ink' || a.side === T.BackSide && o.isMesh && g.type !== 'SphereGeometry', fall = o.isPoints && !a.transparent && o.parent === S.scene;
        if (has('outline') && ink || has('snow') && fall || has('shadow') && o.name === 'flat' || has('fx') && !ink && !fall && o.name !== 'flat' && (o.isPoints || o.isInstancedMesh && o.parent === S.scene || a.transparent && !a.depthWrite && !a.stencilWrite && !flat(o))) list.push(o); }
      for (const c of o.children) walk(c); }; walk(S.scene); }
  const put = [], hid = []; let sun = null;
  function out() { const now = performance.now(); if (now - seen > PERF.look * 1000) { seen = now; find(); }
    for (const o of list) { put.push(o, o.layers.mask); o.layers.mask = 0; } for (const o of groups) if (o.visible) { hid.push(o); o.visible = false; }
    if (OFF.has('shadow')) { sun = U.uShM.value.clone(); U.uShM.value.copy(gone); U.uSsM.value.multiplyScalar(0); } }
  function back() { for (let i = 0; i < put.length; i += 2) put[i].layers.mask = put[i + 1]; for (const o of hid) o.visible = true; put.length = hid.length = 0; if (sun) { U.uShM.value.copy(sun); sun = null; } }
  function hook() { if (hooked || !r || !SH) return; hooked = true; const tick = SH.tick, draw = SH.draw, render = r.render; let deep = 0, drawing = false;
    SH.tick = ms => { if (st.on) begin(ms); if (!st.dense) tick(ms); };
    // his own moving shadow is a picture of its own in every frame (santa/body.js): without shadows it is not made at all
    r.render = function (s, c) { const to = r.getRenderTarget(); if (!drawing && s !== S.scene && OFF.has('shadow') && to?.depthTexture && to.depthTexture === U.uSs.value) return; if (!st.on || deep) return render.call(r, s, c); const a = performance.now(); deep++; try { return render.call(r, s, c); } finally { deep--; gl += performance.now() - a; } };
    SH.draw = (s, c) => { if (st.dense && Math.abs(SH.step - want()) > .01) dense(); const any = OFF.size > 0; if (any) out(); drawing = true; try { draw(s, c); } finally { drawing = false; if (any) back(); } if (st.on && since) t0 = Math.max(.001, performance.now() - since - gl); }; }
  // --- how dense the picture is: a step held, or by itself as always (sharp.js)
  const want = () => SH.steps.reduce((b, s) => Math.abs(s - st.dense) < Math.abs(b - st.dense) ? s : b, SH.steps[0]), dense = () => { SH.set(st.dense || 9); SH.changed?.(); };
  // --- the overlay: glass, small, top left under the buttons. A tap = more or less
  let box = null, clock = 0; const MB = x => x == null ? '-' : x < 10 ? x.toFixed(1) : Math.round(x), mean = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  // everything that hangs in the scene, seen or not: each costs script in every picture
  const count = () => { let k = 0; const go = o => { k++; for (const c of o.children) go(c); }; go(S.scene); return k; };
  function read() { const V = window.VITALS, M = performance.memory, I = r?.info, s = m.secs, L = m.late, l = L[L.length - 1]; if (!st.on && I) { m.calls = I.render.calls; m.tris = I.render.triangles; }
    return { fps: s.length ? Math.round(s[s.length - 1][0]) : null, avg: s.length ? Math.round(mean(s, x => x[0])) : null, worst: s.length ? Math.round(Math.min(...s.map(x => x[0]))) : null, long: s.length ? Math.round(Math.max(...s.map(x => x[1]))) : null, ms: m.ms, js: m.js, gl: m.gl, calls: m.calls, tris: m.tris,
      tex: V?.tex, peak: V?.peak, buf: V ? V.buf + V.rb : null, snd: V?.audio, heap: M ? M.usedJSHeapSize / 1048576 : null, objs: st.more || !st.on ? count() : null, up: performance.now() / 1000, progs: I?.programs?.length || 0, late: L.reduce((a, x) => a + x.n, 0), last: l ? { n: l.n, ms: Math.round(l.ms), ago: Math.round((performance.now() - l.at) / 1000) } : null, step: SH?.step }; }
  const f1 = x => x ? x.toFixed(1) : '-', rows = d => [['fps', `${d.fps ?? '-'}   avg ${d.avg ?? '-'}   worst ${d.worst ?? '-'}`], ['ms', `${f1(d.ms)}   script ${f1(d.js)}   draw ${f1(d.gl)}   rest ${f1(Math.max(0, d.ms - d.js - d.gl))}`], ['', `longest ${d.long ?? '-'}   up ${d.up / 60 | 0}:${String(d.up % 60 | 0).padStart(2, '0')}`], ['scene', `${d.calls} draws   ${Math.round(d.tris / 1000)}k tris   x${+(d.step || 0).toFixed(2)}`], ['', `${d.objs ?? '-'} objects`], ['MB', `pictures ${MB(d.tex)} (top ${MB(d.peak)})   buffers ${MB(d.buf)}`], ['', `sounds ${MB(d.snd)}   heap ${MB(d.heap)}`], ['shaders', `${d.progs}   while playing ${d.late}${d.last ? `   last ${d.last.ms} ms, ${d.last.ago} s ago` : ''}`]];
  function write() { const d = read(), k = OFF.size || st.dense ? '  *' : ''; box.textContent = st.more ? rows(d).map(([a, b]) => a.padEnd(8) + b).join('\n') + (k ? '\noff     ' + ([...OFF].join(', ') || '-') + (st.dense ? '   density ' + st.dense : '') : '') : `${d.fps ?? '-'} fps  ${f1(d.ms)} ms\n${d.calls} draws  ${Math.round(d.tris / 1000)}k\n${MB(d.tex)} MB${k}`; }
  function show() { const e = document.getElementById('mn'); if (st.on && !box && e) { box = document.createElement('button'); box.id = 'dev-perf'; box.setAttribute('aria-label', 'performance'); box.tabIndex = -1; box.pick = () => { st.more = !st.more; keep(); write(); };
      const c = document.createElement('style'); c.textContent = '#mn #dev-perf{position:fixed;z-index:6;left:max(12px,env(safe-area-inset-left));top:calc(env(safe-area-inset-top) + 68px);padding:7px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(10,22,19,.55);color:#fff;font:600 11px/1.5 ui-monospace,Menlo,monospace;white-space:pre;text-align:left;max-width:calc(100vw - 24px);overflow:hidden}#mn:has(.on) #dev-perf{display:none}html:has(#dev-perf) #fps{display:none!important}@media (orientation:landscape){#mn #dev-perf{left:calc(max(12px,env(safe-area-inset-left)) + 112px);top:calc(env(safe-area-inset-top) + 10px)}}@media (max-width:480px){#mn #dev-perf{font-size:10px}}'; box.append(''); document.head.append(c); box.css = c; e.append(box); }
    if (!st.on && box) { box.css.remove(); box.remove(); box = null; } clearInterval(clock); if (st.on && box) { write(); clock = setInterval(() => { if (!document.hidden) write(); }, 1000 / PERF.often); } }
  if (st.on || OFF.size || st.dense) { hook(); show(); if (st.dense) dense(); }
  return { PARTS, DENSE, OFF, read, rows, get on() { return st.on; }, setOn(x) { st.on = !!x; keep(); zero(); if (x) hook(); show(); }, flip(id) { OFF.has(id) ? OFF.delete(id) : OFF.add(id); st.off = [...OFF]; U.uRich.value = OFF.has('fine') ? 0 : 1; keep(); seen = 0; zero(); hook(); }, get dense() { return st.dense; }, setDense(k) { st.dense = k; keep(); zero(); hook(); dense(); }, reset() { OFF.clear(); U.uRich.value = 1; st.off = []; const d = st.dense; st.dense = 0; keep(); zero(); if (d) dense(); }, get any() { return OFF.size > 0 || !!st.dense; } };
}
