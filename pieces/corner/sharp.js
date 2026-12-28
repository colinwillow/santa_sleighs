// How sharp the picture is, by itself. Too slow for a second: the WORLD is drawn a step smaller and laid over the screen; Santa, whoever he fights and everything see-through in front of them are drawn on top of it at full sharpness, against the world's depth. Fast again for a while: a step back up.
// At the top step nothing of this happens: one picture straight to the screen, as ever. ?sharp=1.5 holds one step, ?sharp=0 = always the top one; ?sharp=all or 1.5all = as on a phone that cannot do the trick, everything together.
// Who stays sharp: root.userData.sharp = 1 (people, monsters, the sack, the parked sleigh): the nearest SHARP.many of those that are in view and nearer than SHARP.near metres. 2 = always (Santa, the sleigh while he sits in it). Nothing else to do for new things, but smoke, trails and the like whose points are written straight into the world: mesh.userData.at = a point in the middle of it, kept up to date.
import * as T from 'three';
import { U } from './look.js';
import { LOOK, room } from './strips.js';
export const SHARP = {
  steps: [2, 1.75, 1.5, 1.25, 1], near: 9, many: 3,
  // slow = longer than this per frame on average (ms), fine = shorter than this; look = seconds measured each time; wait = seconds it must run fine before a step up is tried, doubled each time that was too early, halved when it held
  slow: 19.6, fine: 17.6, look: 1, wait: 6, most: 180,
  // the smallest picture has to bring this much (share of the frame time). If not, it is not the pixels (a phone that saves power shows 30 a second whatever one does): back to where it was, and quiet for this many seconds, twice as long each time
  gain: .1, quiet: 60,
  // laying it over: how much of the crispness lost is given back; how far the thinnest ink line and the paper's grain shrink with the picture (1 = all the way, 0 = not at all, then lines get fat)
  crisp: .3, ink: .6 }; window.SHC = SHARP;
const KEY = 'santa.sharp', ASK = new URLSearchParams(location.search).get('sharp'), ALL = /all/.test(ASK || ''), FIX = ASK === null || ASK === 'all' ? null : parseFloat(ASK);
export function sharp(r, q) {
  const PX = U.uPx.value, full = new T.Vector3(), low = new T.Vector3(), size = new T.Vector2(1, 1); let d = 1, L = [1], i = 0, rt = null, good = ALL ? false : null;
  const quad = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lay = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { tC: { value: null }, tZ: { value: null }, uE: { value: new T.Vector3() } }, depthFunc: T.AlwaysDepth, vertexShader: 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'precision highp float; uniform sampler2D tC; uniform highp sampler2D tZ; uniform vec3 uE; in vec2 u; out vec4 o; void main(){ vec3 c=texture(tC,u).rgb, n=texture(tC,u+vec2(0.,uE.y)).rgb, s=texture(tC,u-vec2(0.,uE.y)).rgb, e=texture(tC,u+vec2(uE.x,0.)).rgb, w=texture(tC,u-vec2(uE.x,0.)).rgb; o=vec4(clamp(c+(c*4.-n-s-e-w)*uE.z,min(c,min(min(n,s),min(e,w))),max(c,max(max(n,s),max(e,w)))),1.); gl_FragDepth=texture(tZ,u).r; }' }), sheet = new T.Mesh(new T.PlaneGeometry(2, 2), lay); sheet.frustumCulled = false; quad.add(sheet);
  const target = (w, h) => { const z = new T.DepthTexture(w, h, T.UnsignedInt248Type); z.format = T.DepthStencilFormat; z.minFilter = z.magFilter = T.NearestFilter; return new T.WebGLRenderTarget(w, h, { samples: 4, stencilBuffer: true, depthTexture: z, generateMipmaps: false }); }, drop = t => { t.depthTexture.dispose(); t.dispose(); };
  // does this phone hand over the depth of a smoothed picture? Asked once: a plate at depth 1/4, read back. If not, everything gets smaller together
  function able() { if (good !== null) return good; const a = target(8, 8), b = new T.WebGLRenderTarget(8, 8, { depthBuffer: false }), s = new T.Scene(), mk = (f, u = {}, x = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: 'void main(){ gl_Position=vec4(position.xy,-.5,1.); }', fragmentShader: 'precision highp float; out vec4 o; ' + f, ...x }), m = new T.Mesh(sheet.geometry, mk('void main(){ o=vec4(1.); }')), p = new Uint8Array(4), was = r.getRenderTarget(); m.frustumCulled = false; s.add(m);
    try { r.setRenderTarget(a); r.clear(); r.render(s, eye); const one = m.material; m.material = mk('uniform highp sampler2D z; void main(){ o=vec4(texture(z,vec2(.5)).r); }', { z: { value: a.depthTexture } }, { depthTest: false }); r.setRenderTarget(b); r.clear(); r.render(s, eye); { const gl = r.getContext(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } r.readRenderTargetPixels(b, 4, 4, 1, 1, p); good = Math.abs(p[0] - 64) < 4; one.dispose(); m.material.dispose(); } catch (e) { good = false; } r.setRenderTarget(was); drop(a); b.dispose(); return good; }
  // --- drawing
  const list = [], keep = [], hero = [], some = [], v = new T.Vector3(), look = new T.Vector3(); const TOP = 1 << 20;
  // everything that is drawn on top gets a mark for the length of one frame. Blots and shadows on the ground stay with the world: they lie too close to it to be tested against a smaller picture's depth
  const flat = m => m.transparent && (m.polygonOffset || m.blending === T.CustomBlending && m.blendSrc === T.ZeroFactor);
  // where a see-through thing really is. Points written straight into the world leave the mesh itself at 0,0,0: such a mesh says it (userData.at = a point), else its first point or first copy is taken
  const where = (o, v) => { if (o.userData.at) return v.copy(o.userData.at); v.setFromMatrixPosition(o.matrixWorld); if (!o.frustumCulled && v.lengthSq() < 1e-6) { const p = o.geometry.attributes.position; if (o.isInstancedMesh) { const a = o.instanceMatrix.array; v.set(a[12], a[13], a[14]); } else if (p) v.fromBufferAttribute(p, 0); } return v; };
  // the same for a whole thing (his sack): root.userData.at
  const rp = new T.Vector3(), root = o => o.userData.at || rp.setFromMatrixPosition(o.matrixWorld);
  function mark(scene, cam) { list.length = keep.length = hero.length = some.length = 0; const loose = []; cam.getWorldDirection(look);
    // s: 0 the world, 1 sharp, -1 asked for it but was not among the nearest
    const walk = (o, s) => { if (!o.visible) return; const k = s ? 0 : o.userData.sharp; if (k > 1) { hero.push(o); s = 1; } else if (k) { v.copy(root(o)).sub(cam.position); const n = v.length(); if (n < SHARP.near && v.dot(look) > -1.5) { some.push([n, o]); return; } }
      const m = o.material; if (m && o.layers.mask) { if (o.isPoints || s > 0 && !flat(m)) list.push(o); else if (m.transparent && !flat(m) && !m.stencilWrite) loose.push(o); } for (const c of o.children) walk(c, s); }; walk(scene, 0);
      some.sort((a, b) => a[0] - b[0]).forEach(([, o], n) => { if (n < SHARP.many) hero.push(o); walk(o, n < SHARP.many ? 1 : -1); });
      for (const o of loose) { where(o, v); const n = v.distanceTo(cam.position); for (const h of hero) { if (root(h).distanceTo(v) < 3 || n < 1.5) { list.push(o); break; } } } for (const o of list) { keep.push(o.layers.mask); o.layers.mask = TOP; } }
  // the first scene a page draws is its world: from it a phone knows which painted sheets are near (strips.js)
  function draw(scene, cam) { if (!LOOK.scene) { LOOK.scene = scene; LOOK.cam = cam; } const k = L[i]; r.info.reset(); if (k >= d || !able()) { r.render(scene, cam); return; }
    const w = Math.max(1, Math.round(size.x * k)), h = Math.max(1, Math.round(size.y * k)); if (!rt || rt.width !== w || rt.height !== h) { if (rt) drop(rt); room(w * h * 8 / 1048576); rt = target(w, h); lay.uniforms.tC.value = rt.texture; lay.uniforms.tZ.value = rt.depthTexture; lay.uniforms.uE.value.set(1 / w, 1 / h, SHARP.crisp); }
    const lm = cam.layers.mask, ac = r.autoClear, au = scene.matrixWorldAutoUpdate; full.copy(PX); scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; mark(scene, cam);
    try { low.set(w, h, full.z * (k / d) ** SHARP.ink); PX.copy(low); r.setRenderTarget(rt); r.render(scene, cam); PX.copy(full); r.setRenderTarget(null); r.autoClear = false; r.clear(); r.render(quad, eye); cam.layers.mask = TOP; r.render(scene, cam); }
    finally { r.setRenderTarget(null); PX.copy(full); cam.layers.mask = lm; r.autoClear = ac; scene.matrixWorldAutoUpdate = au; list.forEach((o, n) => { o.layers.mask = keep[n]; }); } }
  // --- the size of the window; without the depth trick the screen itself gets the step
  function fit(w, h, dpr) { d = dpr; size.set(w, h); const was = L[i]; L = [d, ...SHARP.steps.filter(s => s < d - .01)]; const want = FIX !== null ? +FIX || 9 : was === 1 && L.length > 1 && !seen ? saved() : was; i = L.reduce((b, s, n) => Math.abs(s - want) < Math.abs(L[b] - want) ? n : b, 0); }
  const saved = () => { if (q.has('shot')) return 9; try { return +localStorage.getItem(KEY) || 9; } catch (e) { return 9; } }; let seen = false;
  r.info.autoReset = false;
  // --- the clock: frames come in, the step comes out
  let t = 0, n = 0, sum = 0, worst = 0, calm = 0, rest = 2, wait = SHARP.wait, up = 0, from = 0, base = 0, dull = 0, quiet = SHARP.quiet; const log = [];
  const go = (j, why) => { i = Math.max(0, Math.min(L.length - 1, j)); seen = true; calm = 0; rest = .3; log.push([+(performance.now() / 1000).toFixed(1), L[i], why]); if (log.length > 40) log.shift(); try { localStorage.setItem(KEY, L[i]); } catch (e) {} A.changed?.(); };
  function tick(ms) { if (FIX !== null || L.length < 2 || document.hidden) return; if (ms > 250) { t = n = sum = worst = 0; return; } if (rest > 0) { rest -= ms / 1000; return; }
    // one hitch is not a slow second: the longest frame does not count
    t += ms / 1000; n++; sum += ms; worst = Math.max(worst, ms); if (t < SHARP.look || n < 8) return; const avg = (sum - worst) / (n - 1); t = n = sum = worst = 0; if (up > 0 && (up -= SHARP.look) <= 0) up = -1;
    if (avg > SHARP.slow) { calm = 0;
      if (up > 0) { wait = Math.min(SHARP.most, wait * 2); up = 0; go(i + 1, 'too early'); base = 0; dull = 0; return; }
      // a screen shows 60 or 30 a second, hardly anything between: whether smaller helps is only known at the bottom
      if (!base) { base = avg; from = i; } if (i < L.length - 1) { go(i + 1, 'slow'); return; }
      if (!dull) { dull = 1; if (from < i && avg > base * (1 - SHARP.gain)) { go(from, 'not the pixels'); rest = quiet; quiet = Math.min(900, quiet * 2); base = dull = 0; } } return; }
    base = dull = 0; if (up < 0) { up = 0; wait = Math.max(SHARP.wait, wait / 2); } if (avg > SHARP.fine) { calm = 0; return; } calm += SHARP.look; if (i > 0 && calm >= wait) { up = 5; go(i - 1, 'fine'); } }
  able(); const A = { draw, fit, tick, log, able, get step() { return L[i]; }, get top() { return d; }, get steps() { return L; }, set(k) { i = L.reduce((b, s, n) => Math.abs(s - k) < Math.abs(L[b] - k) ? n : b, 0); }, get whole() { return !able(); }, heroes: () => hero.length,
    // for a look at the phone: step and size of the world's picture, frames a second now / slowest second of the last ten / longest frame of the last ten seconds, triangles and draws of a frame, how often it changed; below, the last changes
    panel(still) { const b = document.createElement('div'), s = []; b.id = 'sharp'; b.style.cssText = 'position:fixed;z-index:6;right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));font:600 13px/1.35 ui-monospace,monospace;color:#f1ead2;background:#15180fb8;padding:6px 9px;border-radius:6px;pointer-events:none;white-space:pre;text-align:right'; document.body.append(b); let c = 0, m = 0, t0 = performance.now(), l = t0;
      (function f(now) { requestAnimationFrame(f); c++; m = Math.max(m, now - l); l = now; if (now - t0 < 1000) return; if (!still?.()) { s.push([Math.round(c * 1000 / (now - t0)), Math.round(m)]); if (s.length > 10) s.shift(); } c = m = 0; t0 = now; if (!s.length) return; const R = r.info.render, k = L[i];
        b.textContent = `sharp ${k} of ${+d.toFixed(2)}${able() ? '' : ' (all)'}  ${Math.round(size.x * k)}x${Math.round(size.y * k)}\n${s.at(-1)[0]} fps  slowest ${Math.min(...s.map(x => x[0]))}  longest ${Math.max(...s.map(x => x[1]))} ms\n${Math.round(R.triangles / 1000)}k triangles  ${R.calls} draws\n${window.SCREEN?.on ? 'screen +' + SCREEN.gap : 'screen'} ${innerWidth}x${innerHeight} of ${screen.width}x${screen.height}\n${log.length} changes` + log.slice(-3).map(x => `\n${x[0]} s  ${x[1]}  ${x[2]}`).join(''); })(l); } }; return window.SHARP = A;
}
