// Underpaint 2: open a GLB / FBX / OBJ, paint its reference pictures through onto the texture, save. Nothing leaves the device. Notes: paint/README.md
import * as T from 'three';
import { glbPatch } from './glb.js';
const $ = i => document.getElementById(i), view = $('view');
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true }); R.autoClear = false;
const DPR = Math.min(devicePixelRatio || 1, 2), FAR = 20, RH = 2.2; R.setPixelRatio(DPR);
const say = (t, ms = 2800) => { const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => m.classList.remove('on'), ms); };
const V3 = T.Vector3, u = value => ({ value });
addEventListener('error', e => say('Something went wrong: ' + e.message, 8000)); addEventListener('unhandledrejection', e => say('Something went wrong: ' + (e.reason?.message || e.reason), 8000));

/* ---- state ---- */
const S = { tool: 'picture', size: 60, hard: .5, opac: 1, pS: true, pO: false, color: '#c23b2e', mirror: false, through: false, finger: Math.min(screen.width, screen.height) < 600, move: false, tip: null, over: .45, only: true, less: false, pin: false };
const SIDES = [['front', 'Front', 0], ['left', 'Left', Math.PI / 2], ['right', 'Right', -Math.PI / 2], ['back', 'Back', Math.PI], ['free', 'Any', 0]];
const pics = {}; let slot = null, frontYaw = 0;
const model = { name: 'model', kind: '', root: null, buf: null, mat: null, flipY: false, texName: '', group: [], clips: [], alpha: false };
let ink = [], rest = [];

/* ---- camera: always without perspective, like a drawing ---- */
const cam = new T.OrthographicCamera(-1, 1, 1, -1, .01, FAR), C = { yaw: .5, pit: .15, t: new V3(), half: 1.5 };
const axes = (yaw, pit) => { const d = new V3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)), r = new V3(Math.cos(yaw), 0, -Math.sin(yaw)); return { d, r, u: new V3().crossVectors(d, r) }; };
let W = 1, H = 1;
function aim(c, a, t, hw, hh) { c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.position.copy(t).addScaledVector(a.d, FAR / 2); c.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a.r, a.u, a.d)); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
const see = () => aim(cam, axes(C.yaw, C.pit), C.t, C.half * W / H, C.half);
function home() { C.t.set(0, 0, 0); C.half = 1.35 * Math.max(1, H / W); }

/* ---- passes ---- */
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), quadS = new T.Scene(); quad.frustumCulled = false; quadS.add(quad);
const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: T.NoBlending });
const run = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(quadS, flat); };
const wipe = (to, c, a) => { R.setRenderTarget(to); R.setClearColor(c, a); R.clear(); };
const mCopy = pass('uniform sampler2D a; varying vec2 v; void main(){ gl_FragColor = texture2D(a, v); }', { a: u(null) });
const mFill = pass('uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }', { c: u(new V3()) });
const mComp = pass('uniform sampler2D a, s, g; uniform float e; varying vec2 v; void main(){ vec4 b = texture2D(a, v), k = texture2D(s, v); gl_FragColor = vec4(mix(b.rgb, e > .5 ? texture2D(g, v).rgb : k.rgb, k.a), 1.); }', { a: u(null), s: u(null), g: u(null), e: u(0) });
const mIn = pass('uniform sampler2D a, i; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(a, v).rgb, step(.5, texture2D(i, v).r)); }', { a: u(null), i: u(null) });
const mGrow = pass(`uniform sampler2D a; uniform float t; varying vec2 v; void main(){ vec4 c = texture2D(a, v); if(c.a < .5){ vec3 s = vec3(0.); float n = 0.;
  for(int x = -1; x <= 1; x++) for(int y = -1; y <= 1; y++){ vec4 k = texture2D(a, v + vec2(float(x), float(y)) * t); if(k.a > .5){ s += k.rgb; n += 1.; } } if(n > 0.) c = vec4(s / n, 1.); } gl_FragColor = c; }`, { a: u(null), t: u(0) });
const mOut = pass('uniform sampler2D a, o; varying vec2 v; void main(){ vec4 c = texture2D(a, v); gl_FragColor = vec4(c.a > .5 ? c.rgb : texture2D(o, v).rgb, 1.); }', { a: u(null), o: u(null) });

/* ---- texture layers: base = painted so far, orig = as opened, show = with the running stroke ---- */
let N = 2048, L = {};
const rt = (n, near, mip) => { const t = new T.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: near ? T.NearestFilter : mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: near ? T.NearestFilter : T.LinearFilter, generateMipmaps: !!mip }); if (mip) t.texture.anisotropy = 4; return t; };
function layers(n) { for (const k in L) L[k].dispose(); N = n; L = { base: rt(n), orig: rt(n), stroke: rt(n), show: rt(n, 0, 1), isle: rt(n, 1), a: rt(n, 1), b: rt(n, 1) }; uShow.value = L.show.texture; }
const copy = (t, to) => { mCopy.uniforms.a.value = t; run(mCopy, to); };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

/* ---- how the model is drawn: the raw texture colors, with a soft light on request ---- */
const uShow = u(null), uLit = u(0), uSel = u(0); // uSel 1 = selected is orange, 2 = not selected is darker
const skin = (map, col) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { m: map, l: uLit, z: uSel, c: u(new V3(...col)) },
  vertexShader: 'attribute float sel; varying float e; varying vec2 v; varying vec3 n; void main(){ e = sel; v = uv; n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D m; uniform float l, z; uniform vec3 c; varying float e; varying vec2 v; varying vec3 n; void main(){ vec3 k = ${map.value || map === uShow ? 'texture2D(m, v).rgb' : 'c'}; vec3 q = normalize(n); if(!gl_FrontFacing) q = -q; float d = .42 + .75 * max(dot(q, normalize(vec3(-.45, .6, .65))), 0.); k *= mix(1., d, l); if(z > 1.5) k *= e > .5 ? 1. : .38; else if(z > .5 && e > .5) k = mix(k, vec3(1., .56, .1), .55); gl_FragColor = vec4(k, 1.); }` });
const inkMat = skin(uShow, [1, 1, 1]);
const depthMat = new T.ShaderMaterial({ side: T.DoubleSide, blending: T.NoBlending, vertexShader: `varying float d; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); d = -p.z / ${FAR}.; gl_Position = projectionMatrix * p; }`, fragmentShader: '#include <packing>\nvarying float d; void main(){ gl_FragColor = packDepthToRGBA(clamp(d, 0., .999)); }' });
const isleMat = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: 'void main(){ gl_Position = vec4(uv * 2. - 1., 0., 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });
const scene = new T.Scene(), uvS = new T.Scene(), near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
const depth = new T.WebGLRenderTarget(4, 4, near), refDepth = new T.WebGLRenderTarget(2048, 2048, near), shot = new T.WebGLRenderTarget(4, 4), mask = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
const refCam = new T.OrthographicCamera(-1, 1, 1, -1, .01, FAR);
function drawDepth(c, to) { wipe(to, 0xffffff, 1); scene.overrideMaterial = depthMat; R.render(scene, c); scene.overrideMaterial = null; }

/* ---- the brush: dabs go into a screen mask, the mask is thrown onto the texture through the camera ---- */
const MAX = 600, dabG = new T.BufferGeometry(), dP = new Float32Array(MAX * 12), dQ = new Float32Array(MAX * 8), dA = new Float32Array(MAX * 12);
{ const ix = []; for (let i = 0; i < MAX; i++) { const k = i * 4; ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } dabG.setIndex(ix); dabG.setAttribute('position', new T.BufferAttribute(dP, 3)); dabG.setAttribute('q', new T.BufferAttribute(dQ, 2)); dabG.setAttribute('a', new T.BufferAttribute(dA, 3)); }
const dabM = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { t: u(null), k: u(0) },
  vertexShader: 'attribute vec2 q; attribute vec3 a; varying vec2 w; varying vec3 b; void main(){ w = q; b = a; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D t; uniform float k; varying vec2 w; varying vec3 b; void main(){ float m; if(k > .5){ if(max(abs(w.x), abs(w.y)) > 1.) discard; m = texture2D(t, w * .5 + .5).r; } else { float d = length(w) * b.x; m = 1. - smoothstep(b.x * min(b.y, .97), b.x + .7, d); } gl_FragColor = vec4(m * b.z); }` });
const dabS = new T.Scene(); { const m = new T.Mesh(dabG, dabM); m.frustumCulled = false; dabS.add(m); }
const P = { cp: u(new V3()), cd: u(new V3()), cr: u(new V3()), cu: u(new V3()), hf: u(new T.Vector2()), zd: u(depth.texture), mk: u(mask.texture), sc: u(shot.texture), mode: u(0), full: u(0), thr: u(0), mir: u(0), op: u(1), col: u(new V3()), off: u(new T.Vector2()), bl: u(new T.Vector2()),
  rd: u(new V3()), rr: u(new V3()), ru: u(new V3()), rz: u(refDepth.texture), pt: u(null), pc: u(new T.Vector2()), ps: u(new T.Vector2(1, 1)), pr: u(0), only: u(0), pin: u(0) };
const throwM = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: P,
  vertexShader: 'attribute float sel; varying float e; varying vec3 p; varying vec3 n; void main(){ e = sel; p = position; n = normal; gl_Position = vec4(uv * 2. - 1., 0., 1.); }',
  fragmentShader: `#include <packing>
uniform vec3 cp, cd, cr, cu, col, rd, rr, ru; uniform vec2 hf, off, bl, pc, ps; uniform sampler2D zd, mk, sc, rz, pt; uniform float full, thr, mir, op, pr, only, pin; uniform int mode; varying float e; varying vec3 p; varying vec3 n;
vec4 hit(vec3 w, vec3 m){
  vec2 s = vec2(dot(w - cp, cr), dot(w - cp, cu)) / hf * .5 + .5; float k = 1.; vec3 c = col;
  if(full < .5){
    if(s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return vec4(0.);
    k = texture2D(mk, s).r; if(k < .003) return vec4(0.);
    if(thr < .5){ float f = dot(m, cd); k *= smoothstep(.02, .16, f); if(dot(cp - w, cd) / ${FAR}. > unpackRGBAToDepth(texture2D(zd, s)) + (.006 + .02 * (1. - f)) / ${FAR}.) return vec4(0.); }
  }
  if(mode == 1){
    vec2 g = vec2(dot(w, rr), dot(w, ru));
    if(thr < .5 && (pin < .5 || full > .5)){ float f = dot(m, rd); k *= full > .5 ? smoothstep(.25, .6, f) : smoothstep(.04, .25, f); if((${FAR / 2}. - dot(w, rd)) / ${FAR}. > unpackRGBAToDepth(texture2D(rz, g / ${2 * RH} + .5)) + (.008 + .025 * (1. - f)) / ${FAR}.) return vec4(0.); }
    vec2 d = g - pc; float a = cos(pr), b = sin(pr); d = vec2(a * d.x + b * d.y, -b * d.x + a * d.y) / ps + .5;
    if(d.x < 0. || d.y < 0. || d.x > 1. || d.y > 1.) return vec4(0.);
    vec4 t = texture2D(pt, vec2(d.x, 1. - d.y)); c = t.rgb; k *= t.a;
  } else if(mode == 2){ vec4 t = texture2D(sc, s + off); c = t.rgb; k *= step(.5, t.a); }
  else if(mode == 3){ vec4 t = vec4(0.); for(int x = -3; x <= 3; x++) for(int y = -3; y <= 3; y++){ vec2 o = vec2(float(x), float(y)) / 3.; vec4 q = texture2D(sc, s + o * bl); t += vec4(q.rgb * q.a, q.a) * exp(-1.6 * dot(o, o)); } if(t.a < .01) return vec4(0.); c = t.rgb / t.a; }
  return vec4(c, k);
}
void main(){ if(only > .5 && e < .5){ gl_FragColor = vec4(0.); return; } vec3 m = normalize(n); vec4 r = hit(p, m); if(mir > .5){ vec4 q = hit(vec3(-p.x, p.yz), vec3(-m.x, m.yz)); if(q.a > r.a) r = q; } r.a *= op; gl_FragColor = r; }` });

/* ---- the picture hanging in front of the model ---- */
const ovU = { t: u(null), o: u(.45) }, ov = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: ovU, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D t; uniform float o; varying vec2 v; void main(){ vec4 c = texture2D(t, vec2(v.x, 1. - v.y)); gl_FragColor = vec4(c.rgb, c.a * o); }' })), ovS = new T.Scene(); ov.frustumCulled = false; ovS.add(ov);
const cur = () => pics[slot] || null;
const picAxes = p => p.key === 'free' ? axes(p.yaw, p.pit) : axes(frontYaw + SIDES.find(s => s[0] === p.key)[2], 0);

// pinned: flat on the screen while the model turns behind it. scr = middle and height in shares of the screen's height. It is locked there: turning, panning and zooming move only the model
const pinned = p => S.pin && !!p, onAxes = (v, a) => [v.dot(a.r), v.dot(a.u)];
function putOn(p) { const a = axes(C.yaw, C.pit), [x, y] = onAxes(C.t, a), k = 2 * C.half; p.scr = { x: (p.x - x) / k, y: (p.y - y) / k, h: p.h / k, fit: p.h / k }; }
function pose(p) { if (!pinned(p)) return { a: picAxes(p), x: p.x, y: p.y, h: p.h }; if (!p.scr) putOn(p); const a = axes(C.yaw, C.pit), [x, y] = onAxes(C.t, a), k = 2 * C.half; return { a, x: x + p.scr.x * k, y: y + p.scr.y * k, h: p.scr.h * k }; }
const growPic = (p, k) => { if (pinned(p)) p.scr.h *= k; else p.h *= k; };

/* ---- undo ---- */
const back = [], fwd = []; const buttons = () => { $('undo').disabled = !back.length; $('redo').disabled = !fwd.length; };
const forget = () => { for (const a of [back, fwd]) { a.forEach(t => t.dispose()); a.length = 0; } buttons(); };
function keep() { const t = rt(N); copy(L.base.texture, t); add(t); }
function add(t) { back.push(t); const max = Math.max(4, Math.min(24, 2.4e8 / (N * N * 4))); while (back.filter(k => !k.was).length > max || back.length > 200) back.shift().dispose(); fwd.forEach(t => t.dispose()); fwd.length = 0; buttons(); }
const oldSel = was => ({ was, dispose() {} });
const step = (a, b) => { if (!a.length || K || G.run) return; if (a[a.length - 1].was) { b.push(oldSel(G.sel)); G.sel = a.pop().was; showSel(); return buttons(); } b.push(L.base); L.base = a.pop(); copy(L.base.texture, L.show); buttons(); };
const undo = () => step(back, fwd), redo = () => step(fwd, back);

/* ---- a stroke ---- */
let K = null; const MODE = { color: 0, picture: 1, clone: 2, blend: 3, erase: 4 };
function setup(tool) {
  see(); const a = axes(C.yaw, C.pit); P.cp.value.copy(cam.position); P.cd.value.copy(a.d); P.cr.value.copy(a.r); P.cu.value.copy(a.u); P.hf.value.set(C.half * W / H, C.half);
  P.mode.value = MODE[tool]; P.full.value = 0; P.thr.value = +S.through; P.mir.value = +S.mirror; P.op.value = S.opac; P.only.value = +(S.only && G.sum > 0); P.col.value.set(...rgb(S.color));
  const p = cur(); if (tool === 'picture' && p) { const o = pose(p), x = o.a; P.pin.value = +pinned(p); P.rd.value.copy(x.d); P.rr.value.copy(x.r); P.ru.value.copy(x.u); P.pt.value = p.tex; P.pc.value.set(o.x, o.y); P.ps.value.set(o.h * p.asp * p.wide, o.h); P.pr.value = p.rot; aim(refCam, x, new V3(), RH, RH); drawDepth(refCam, refDepth); }
}
// some browsers call a tablet pen a mouse: a real mouse only ever says 0, .5 or 1
const isPen = e => e.pointerType === 'pen' || e.pointerType === 'mouse' && e.pressure > 0 && e.pressure !== .5 && e.pressure !== 1;
const pen = e => isPen(e) ? Math.max(.02, e.pressure) : 1;
function overModel(q) { see(); drawDepth(cam, depth); const b = new Uint8Array(4); R.readRenderTargetPixels(depth, Math.floor(q.x * DPR), Math.floor((H - q.y) * DPR), 1, 1, b); return !(b[0] === 255 && b[1] === 255 && b[2] === 255 && b[3] === 255); }
function start(q, e) {
  setup(S.tool);
  if (S.tool === 'clone' || S.tool === 'blend') { const l = uLit.value, z = uSel.value; uLit.value = uSel.value = 0; wipe(shot, 0, 0); R.render(scene, cam); uLit.value = l; uSel.value = z; }
  if (S.tool === 'clone') { const s = onScreen(source); P.off.value.set((s.x - q.x) / W, -(s.y - q.y) / H); }
  if (S.tool === 'blend') { const r = Math.max(2, S.size * .16); P.bl.value.set(r / W, r / H); }
  wipe(mask, 0, 0); K = { tool: S.tool, at: { ...q }, s: { ...q }, p: pen(e), left: 0, dabs: [], id: e.pointerId }; dab(q.x, q.y, K.p);
}
function dab(x, y, p) { K.dabs.push([x, y, Math.max(.5, S.size / 2 * (S.pS ? .12 + .88 * p : 1)), S.pO ? p : 1]); }
function go(q, p) {
  K.s.x += (q.x - K.s.x) * .6; K.s.y += (q.y - K.s.y) * .6; const a = K.at, dx = K.s.x - a.x, dy = K.s.y - a.y, d = Math.hypot(dx, dy); if (d < .01) return;
  const r = S.size / 2 * (S.pS ? .12 + .88 * p : 1), gap = Math.max(.75, r * (S.tip ? .35 : .12)); let t = gap - K.left;
  for (; t <= d; t += gap) dab(a.x + dx * t / d, a.y + dy * t / d, K.p + (p - K.p) * t / d);
  K.left = d - (t - gap); K.at = { x: K.s.x, y: K.s.y }; K.p = p;
}
function flush() {
  if (!K || !K.dabs.length) return; dabM.uniforms.k.value = S.tip ? 1 : 0; dabM.uniforms.t.value = S.tip;
  while (K.dabs.length) { const part = K.dabs.splice(0, MAX); part.forEach(([x, y, r, o], i) => { const k = S.tip ? 1.42 : (r + 1) / r, w = S.tip ? Math.random() * 6.283 : 0, c = Math.cos(w), s = Math.sin(w), z = S.tip ? r * 1.15 : r;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], j) => { const n = i * 4 + j; dP[n * 3] = (x + a * k * z) / W * 2 - 1; dP[n * 3 + 1] = 1 - (y - b * k * z) / H * 2; dQ[n * 2] = (a * c - b * s) * k; dQ[n * 2 + 1] = (a * s + b * c) * k; dA.set([r * DPR, S.hard, o], n * 3); }); });
    for (const n of ['position', 'q', 'a']) dabG.attributes[n].needsUpdate = true; dabG.setDrawRange(0, part.length * 6); R.setRenderTarget(mask); R.render(dabS, flat); }
  splash(K.tool);
}
function splash(tool) { wipe(L.stroke, 0, 0); uvS.overrideMaterial = throwM; R.render(uvS, flat); Object.assign(mComp.uniforms, { a: u(L.base.texture), s: u(L.stroke.texture), g: u(L.orig.texture), e: u(tool === 'erase' ? 1 : 0) }); mComp.uniformsNeedUpdate = true; run(mComp, L.show); }
function settle() { // colors grow a little past the edges of the uv pieces, so no seams show
  keep(); mIn.uniforms.a.value = L.show.texture; mIn.uniforms.i.value = L.isle.texture; run(mIn, L.a); let a = L.a, b = L.b; mGrow.uniforms.t.value = 1 / N;
  for (let i = 0; i < 8; i++) { mGrow.uniforms.a.value = a.texture; run(mGrow, b); [a, b] = [b, a]; } mOut.uniforms.a.value = a.texture; mOut.uniforms.o.value = L.show.texture; run(mOut, L.base); copy(L.base.texture, L.show);
}
const end = () => { if (!K) return; flush(); K = null; settle(); }, cancel = () => { if (K) { K = null; copy(L.base.texture, L.show); } if (G.run) selEnd(false); };
function whole() { const p = cur(); if (!p || !ink.length) return; setup('picture'); P.full.value = 1; splash('picture'); settle(); P.full.value = 0; say('The whole picture is on the model. Undo takes it off again.'); }

/* ---- reading a spot on the model ---- */
const ray = new T.Raycaster(); let source = null;
const spot = q => { see(); ray.setFromCamera(new T.Vector2(q.x / W * 2 - 1, 1 - q.y / H * 2), cam); return ray.intersectObjects(ink, false)[0] || null; };
const onScreen = w => { const v = w.clone().project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
function pick(q) { const h = spot(q); if (!h?.uv) return; const b = new Uint8Array(4), f = v => Math.min(N - 1, Math.max(0, Math.floor(v * N))); R.readRenderTargetPixels(L.base, f(h.uv.x), f(h.uv.y), 1, 1, b); color('#' + [b[0], b[1], b[2]].map(v => v.toString(16).padStart(2, '0')).join('')); }
function setSource(q) { const h = spot(q); if (!h) return say('Tap a spot on the model'); source = h.point.clone(); say('Now paint: it copies from there'); }

/* ---- selecting polygons: a brush over the model; painting can stay inside them ---- */
const G = { n: 0, sel: new Uint8Array(0), sum: 0, geo: [], pos: null, mid: null, nor: null, run: null }, idT = new T.WebGLRenderTarget(4, 4, near);
const idMat = new T.ShaderMaterial({ side: T.DoubleSide, blending: T.NoBlending, vertexShader: 'attribute float nr; flat varying float k; void main(){ k = nr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'flat varying float k; void main(){ gl_FragColor = vec4(mod(k, 256.), mod(floor(k / 256.), 256.), floor(k / 65536.), 255.) / 255.; }' });
function polygons() { // every polygon has its number and its own three corners
  let n = 0; G.geo = ink.map(m => { const g = m.geometry, c = g.attributes.position.count, s = n; n += c / 3 | 0; const nr = new Float32Array(c); for (let i = 0; i < c; i++) nr[i] = s + (i / 3 | 0) + 1; g.setAttribute('nr', new T.BufferAttribute(nr, 1)); g.setAttribute('sel', new T.BufferAttribute(new Float32Array(c), 1)); return { g, s, c: c / 3 | 0 }; });
  Object.assign(G, { n, sum: 0, run: null, sel: new Uint8Array(n), pos: new Float32Array(n * 9), mid: new Float32Array(n * 3), nor: new Float32Array(n * 3) }); const a = new V3(), b = new V3(), c = new V3();
  for (const o of G.geo) G.pos.set(o.g.attributes.position.array.subarray(0, o.c * 9), o.s * 9);
  for (let i = 0; i < n; i++) { a.fromArray(G.pos, i * 9); b.fromArray(G.pos, i * 9 + 3); c.fromArray(G.pos, i * 9 + 6); for (let k = 0; k < 3; k++) G.mid[i * 3 + k] = (G.pos[i * 9 + k] + G.pos[i * 9 + 3 + k] + G.pos[i * 9 + 6 + k]) / 3; b.sub(a).cross(c.sub(a)).normalize().toArray(G.nor, i * 3); }
  showSel();
}
function showSel() { let sum = 0; for (const o of G.geo) { const s = o.g.attributes.sel; for (let i = 0; i < o.c; i++) { const v = G.sel[o.s + i]; sum += v; s.array[i * 3] = s.array[i * 3 + 1] = s.array[i * 3 + 2] = v; } s.needsUpdate = true; } G.sum = sum; tint(); $('count').textContent = sum ? sum.toLocaleString('en-US') + ' polygons selected' : 'Nothing selected, so you paint everywhere'; }
const tint = () => { uSel.value = !G.sum ? 0 : S.tool === 'select' ? 1 : S.only ? 2 : 0; };
function selStart(q, e) {
  see(); const w = Math.ceil(W), h = Math.ceil(H), px = new Uint8Array(w * h * 4); idT.setSize(w, h); wipe(idT, 0, 0); scene.overrideMaterial = idMat; R.render(scene, cam); scene.overrideMaterial = null; R.readRenderTargetPixels(idT, 0, 0, w, h, px);
  const at = (x, y) => { x |= 0; y = h - 1 - (y | 0); if (x < 0 || y < 0 || x >= w || y >= h) return -1; const i = (y * w + x) * 4; return px[i] + px[i + 1] * 256 + px[i + 2] * 65536 - 1; };
  // small polygons can slip between the pixels, so their middles count too: where they are on the screen, and whether something stands in front
  const { r, u: up, d } = axes(C.yaw, C.pit), M = G.mid, Z = G.nor, k = H / (2 * C.half), sides = S.mirror ? [1, -1] : [1], xy = sides.map(m => { const o = new Float32Array(G.n * 2).fill(-1e6);
    for (let i = 0; i < G.n; i++) { const x = M[i * 3] * m, y = M[i * 3 + 1], z = M[i * 3 + 2], sx = W / 2 + ((x - C.t.x) * r.x + (y - C.t.y) * r.y + (z - C.t.z) * r.z) * k, sy = H / 2 - ((x - C.t.x) * up.x + (y - C.t.y) * up.y + (z - C.t.z) * up.z) * k;
      if (!S.through) { if (Z[i * 3] * m * d.x + Z[i * 3 + 1] * d.y + Z[i * 3 + 2] * d.z <= 0) continue; const f = at(sx, sy); if (f < 0) continue; if (f !== i) { const nd = Z[f * 3] * d.x + Z[f * 3 + 1] * d.y + Z[f * 3 + 2] * d.z, ax = M[f * 3] - x, ay = M[f * 3 + 1] - y, az = M[f * 3 + 2] - z, front = Math.abs(nd) > .08 ? (Z[f * 3] * ax + Z[f * 3 + 1] * ay + Z[f * 3 + 2] * az) / nd : ax * d.x + ay * d.y + az * d.z; if (front > .012) continue; } }
      o[i * 2] = sx; o[i * 2 + 1] = sy; } return o; });
  G.run = { id: e.pointerId, v: S.less || e.ctrlKey || e.metaKey ? 0 : 1, was: G.sel.slice(), q, at, xy }; selDab(q);
}
function selDab(q) { const { at, xy, v } = G.run, R0 = Math.max(1, S.size / 2), R2 = R0 * R0; if (!S.through) for (let y = Math.floor(-R0); y <= R0; y++) for (let x = Math.floor(-R0); x <= R0; x++) if (x * x + y * y <= R2) { const i = at(q.x + x, q.y + y); if (i >= 0 && i < G.n) G.sel[i] = v; } for (const o of xy) for (let i = 0; i < G.n; i++) { const x = o[i * 2] - q.x, y = o[i * 2 + 1] - q.y; if (x * x + y * y <= R2) G.sel[i] = v; } }
function selGo(q) { const g = G.run, dx = q.x - g.q.x, dy = q.y - g.q.y, n = Math.min(12, Math.ceil(Math.hypot(dx, dy) / Math.max(3, S.size * .3))), o = g.q; for (let i = 1; i <= n; i++) selDab({ x: o.x + dx * i / n, y: o.y + dy * i / n }); g.q = q; showSel(); }
function selEnd(keepIt) { const g = G.run; if (!g) return; G.run = null; if (keepIt) add(oldSel(g.was)); else G.sel = g.was; showSel(); }
const selAll = f => { if (!G.n || G.run) return; const was = G.sel; G.sel = was.map(f); add(oldSel(was)); showSel(); };

/* ---- fingers, pen, mouse ---- */
const fingers = new Map(); let drag = null, tap = null, penOn = false, penSeen = false;
// hold a key and drag: space or 1 moves, Alt or Z or 2 zooms, Shift or R or 3 turns
const HOLD = { ' ': 'slide', alt: 'zoom', shift: 'turn', 1: 'slide', 2: 'zoom', z: 'zoom', 3: 'turn', r: 'turn' }, held = []; const nav = () => held.length ? HOLD[held[held.length - 1]] : null, hand = () => { view.style.cursor = { slide: 'grab', zoom: 'ns-resize', turn: 'move' }[nav()] || ''; };
const steer = (how, dx, dy, o) => how === 'slide' ? slide(dx, dy) : how === 'zoom' ? zoom(Math.exp((dy - dx) * .006), o) : turn(dx, dy);
const at = e => { const b = view.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
// turning goes round the spot last worked on (or what is in the middle) once one is close, so it stays in sight
let touched = null, pivot = null; const inView = w => { const q = onScreen(w); return q.x > 0 && q.y > 0 && q.x < W && q.y < H; };
const grab = () => { see(); pivot = C.half > 1.1 ? null : touched && inView(touched) ? touched : spot({ x: W / 2, y: H / 2 })?.point || null; };
const turn = (dx, dy) => { const o = axes(C.yaw, C.pit), v = pivot && C.t.clone().sub(pivot), k = v && [v.dot(o.r), v.dot(o.u), v.dot(o.d)]; C.yaw -= dx * .008; C.pit = Math.max(-1.55, Math.min(1.55, C.pit + dy * .008)); if (k) { const n = axes(C.yaw, C.pit); C.t.copy(pivot).addScaledVector(n.r, k[0]).addScaledVector(n.u, k[1]).addScaledVector(n.d, k[2]); } };
const slide = (dx, dy) => { const a = axes(C.yaw, C.pit), k = 2 * C.half / H; C.t.addScaledVector(a.r, -dx * k).addScaledVector(a.u, dy * k); };
const zoom = (f, q) => { const h = Math.max(.03, Math.min(6, C.half * f)); f = h / C.half; slide((W / 2 - q.x) * (1 - f), (H / 2 - q.y) * (1 - f)); C.half = h; }; // the point under q stays under q
const movePic = (dx, dy) => { const p = cur(), k = 2 * C.half / H; if (pinned(p)) { pose(p); p.scr.x += dx / H; p.scr.y -= dy / H; return; } p.x += dx * k; p.y -= dy * k; };
const canPaint = () => { if (!ink.length) return false; if (S.tool === 'picture' && !cur()) { say('Load a picture first, then paint it through'); return false; } return true; };
view.addEventListener('contextmenu', e => e.preventDefault());
view.addEventListener('pointerdown', e => {
  const q = at(e); e.preventDefault(); try { view.setPointerCapture(e.pointerId); } catch {} document.activeElement?.blur?.();
  if (e.pointerType === 'touch') {
    if (penOn) return; if (!fingers.size) tap = { t: performance.now(), n: 0, far: 0 }; fingers.set(e.pointerId, q); if (tap) tap.n = Math.max(tap.n, fingers.size);
    if (fingers.size > 1) { cancel(); drag = null; return; } if (!S.finger) { drag = { how: S.move && cur() ? 'pic' : 'turn', q, id: e.pointerId }; return; }
  } else if (e.pointerType === 'pen') { penOn = true; cancel(); fingers.clear(); }
  if (isPen(e) && !penSeen) { penSeen = true; say('Pen found, pressure works'); }
  grab(); const n = nav() || (e.altKey ? 'zoom' : e.shiftKey ? 'turn' : null); if (n) { drag = { how: n, q, o: q, id: e.pointerId }; return; }
  if (keyed) keyed.used = true;
  if (S.move && cur() && e.button === 0) { drag = { how: 'pic', q, id: e.pointerId }; return; }
  if (e.button === 1 || e.button === 2) { drag = { how: 'slide', q, id: e.pointerId }; return; }
  if (e.button !== 0 && e.pointerType !== 'pen') return;
  if (!overModel(q)) { drag = { how: e.metaKey || e.ctrlKey ? 'zoom' : 'turn', q, o: q, id: e.pointerId }; return; }
  touched = spot(q)?.point || touched;
  if (S.tool === 'select') { selStart(q, e); return showSel(); }
  if (S.tool === 'pick') { pick(q); if (!keyed) toolBack(); return; }
  if (S.tool === 'clone' && (!source || e.ctrlKey || e.metaKey)) return setSource(q);
  if (canPaint()) start(q, e);
});
view.addEventListener('pointermove', e => {
  const q = at(e); ring(q, e);
  if (e.pointerType === 'touch' && fingers.has(e.pointerId)) {
    const old = fingers.get(e.pointerId); if (tap) tap.far += Math.hypot(q.x - old.x, q.y - old.y);
    if (fingers.size > 1) { const o = [...fingers].find(([i]) => i !== e.pointerId)[1], m0 = { x: (old.x + o.x) / 2, y: (old.y + o.y) / 2 }, m1 = { x: (q.x + o.x) / 2, y: (q.y + o.y) / 2 }, d0 = Math.hypot(old.x - o.x, old.y - o.y) || 1, d1 = Math.hypot(q.x - o.x, q.y - o.y) || 1;
      if (S.move && cur()) { const p = cur(); movePic(m1.x - m0.x, m1.y - m0.y); growPic(p, d1 / d0); p.rot -= Math.atan2(q.y - o.y, q.x - o.x) - Math.atan2(old.y - o.y, old.x - o.x); p.rot = Math.atan2(Math.sin(p.rot), Math.cos(p.rot)); picSliders(); } else { slide(m1.x - m0.x, m1.y - m0.y); zoom(d0 / d1, m1); }
      fingers.set(e.pointerId, q); return; }
    fingers.set(e.pointerId, q);
  }
  if (drag && drag.id === e.pointerId) { const dx = q.x - drag.q.x, dy = q.y - drag.q.y; drag.q = q; if (drag.how === 'pic') movePic(dx, dy); else steer(drag.how, dx, dy, drag.o); return; }
  if (G.run && G.run.id === e.pointerId) return selGo(q);
  if (K && K.id === e.pointerId) { const all = e.getCoalescedEvents?.() || []; for (const k of all.length ? all : [e]) go(at(k), pen(k)); }
});
function up(e) {
  if (e.pointerType === 'pen') penOn = false; if (G.run && G.run.id === e.pointerId) selEnd(e.type !== 'pointercancel'); if (K && K.id === e.pointerId) { if (e.type === 'pointercancel') cancel(); else { const q = at(e); K.s = { ...q }; go(q, K.p); end(); } } if (drag && drag.id === e.pointerId) drag = null;
  if (fingers.delete(e.pointerId)) { if (fingers.size === 1) { const [id, q] = [...fingers][0]; drag = S.finger ? null : { how: S.move && cur() ? 'pic' : 'turn', q, id }; } if (!fingers.size && tap) { if (e.type === 'pointerup' && tap.far < 14 && performance.now() - tap.t < 320) { if (tap.n === 2) undo(); else if (tap.n === 3) redo(); } tap = null; } }
}
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', () => { $('cur').hidden = true; });
view.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012)); if (S.move && cur()) { growPic(cur(), 1 / f); picSliders(); } else zoom(f, at(e)); }, { passive: false });
function ring(q, e) { const c = $('cur'); c.hidden = e.pointerType === 'touch' && !S.finger || S.move; const d = S.tool === 'pick' ? 10 : S.size * (S.pS && K && isPen(e) ? .12 + .88 * pen(e) : 1); c.style.width = c.style.height = d + 'px'; c.style.left = q.x + 'px'; c.style.top = q.y + 'px'; }

/* ---- opening a model ---- */
const world = m => { // the mesh as it stands in the file, bones included, as plain points
  const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, sk = m.isSkinnedMesh && m.skeleton && g.attributes.skinIndex ? m.skeleton : null, P2 = new Float32Array(p.count * 3), N2 = new Float32Array(p.count * 3), v = new V3(), w = new V3(), o = new V3(), on = new V3(), M = sk ? sk.bones.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).multiply(m.bindMatrix)) : null, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, get = ['getX', 'getY', 'getZ', 'getW'], nm = new T.Matrix3().getNormalMatrix(m.matrixWorld);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n ? w.fromBufferAttribute(n, i) : w.set(0, 0, 0);
    if (sk) { let s = 0; o.set(0, 0, 0); on.set(0, 0, 0); for (const f of get) { const k = sw[f](i), b = M[si[f](i)]; if (!k || !b) continue; s += k; o.addScaledVector(v.clone().applyMatrix4(b), k); on.addScaledVector(w.clone().transformDirection(b), k); } if (s) { v.copy(o).divideScalar(s); w.copy(on); } else v.applyMatrix4(m.matrixWorld); } else { v.applyMatrix4(m.matrixWorld); w.applyMatrix3(nm); }
    w.normalize(); v.toArray(P2, i * 3); w.toArray(N2, i * 3); }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P2, 3)); r.setAttribute('normal', new T.BufferAttribute(N2, 3)); if (g.attributes.uv) r.setAttribute('uv', g.attributes.uv); if (g.index) r.setIndex(g.index); if (!n) r.computeVertexNormals(); return r;
};
function setModel(root, info) {
  root.updateMatrixWorld(true); const found = []; root.traverse(o => { if (o.isMesh) found.push(o); }); if (!found.length) return say('There is no model in this file', 5000);
  scene.clear(); uvS.clear(); for (const m of [...ink, ...rest]) m.geometry.dispose(); ink = []; rest = []; source = null; touched = pivot = null;
  Object.assign(model, { kind: '', buf: null, texName: '', clips: [], mat: undefined }, info, { root });
  const first = m => Array.isArray(m.material) ? m.material[0] : m.material, img = m => first(m)?.map?.image || null, sum = new Map(); // the picture that covers most of the model is the one to paint
  for (const m of found) if (m.geometry.attributes.uv) sum.set(img(m), (sum.get(img(m)) || 0) + m.geometry.attributes.position.count + (img(m) ? 1e9 : 0));
  if (!sum.size) return say('This model has no UVs, so it cannot carry a texture. Unwrap it first.', 7000);
  const pic = [...sum].sort((a, b) => b[1] - a[1])[0][0], box = new T.Box3(), made = found.map(m => { let g = world(m); if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); box.union(g.boundingBox); return [m, g]; });
  const sz = box.getSize(new V3()), ct = box.getCenter(new V3()), k = 2.2 / Math.max(sz.x, sz.y, sz.z, 1e-6); if (Math.abs(ct.x) < sz.x * .15) ct.x = 0; model.high = Math.max(sz.x, sz.y, sz.z); model.group = [];
  for (const [m, g] of made) { g.translate(-ct.x, -ct.y, -ct.z); g.scale(k, k, k); g.computeBoundingSphere(); const mine = g.attributes.uv && img(m) === pic; let mat = inkMat; if (!mine) { let t = img(m) && new T.Texture(img(m)); if (t) { t.flipY = info.flipY; t.needsUpdate = true; } mat = skin(u(t || null), [.45, .47, .5]); } const o = new T.Mesh(g, mat); o.frustumCulled = false; scene.add(o); (mine ? ink : rest).push(o); if (mine) { model.group.push(m); const c = new T.Mesh(g, isleMat); c.frustumCulled = false; uvS.add(c); } }
  const mt = first(model.group[0]); model.mat = info.where?.(mt); model.alpha = !!mt && (mt.transparent || mt.alphaTest > 0);
  forget(); polygons(); if (pic) paper(pic); else { layers(2048); mFill.uniforms.c.value.set(.62, .63, .65); run(mFill, L.orig); isles(); again(); }
  frontYaw = 0; C.yaw = .5; C.pit = .15; home(); for (const p of Object.values(pics)) fitPic(p); $('name').textContent = model.name + (rest.length && sum.size > 1 ? ' (biggest texture)' : ''); $('glb').textContent = 'Save GLB';
  say(pic ? `${N} px texture. ${sum.size > 1 ? 'This model has several textures; you are painting the biggest one.' : 'Ready.'}` : 'No texture found in the file. Add it with "Use another texture", or paint on gray.', 5000);
}
function paper(img) { const n = Math.min(4096, R.capabilities.maxTextureSize, Math.max(512, 2 ** Math.round(Math.log2(Math.max(img.width, img.height) || 2048)))), t = new T.Texture(img); t.flipY = model.flipY; t.needsUpdate = true; layers(n); copy(t, L.orig); t.dispose(); isles(); again(); }
const isles = () => { wipe(L.isle, 0, 0); uvS.overrideMaterial = isleMat; R.render(uvS, flat); }, again = () => { copy(L.orig.texture, L.base); copy(L.orig.texture, L.show); };
const picture = f => new Promise((ok, no) => { const i = new Image(), h = URL.createObjectURL(f); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(h), 1000); }; i.onerror = () => no(new Error('could not read ' + f.name)); i.src = h; });
const MODELS = /\.(glb|gltf|fbx|obj)$/i, PICS = /\.(png|jpe?g|webp|bmp|gif|tiff?|heic|avif)$/i, side = n => /front/i.test(n) ? 'front' : /left/i.test(n) ? 'left' : /right/i.test(n) ? 'right' : /back|rear/i.test(n) ? 'back' : null;
async function open(files) {
  files = [...files]; const m = files.find(f => MODELS.test(f.name)), im = files.filter(f => PICS.test(f.name) || f.type.startsWith('image/')); if (!m) return im.length ? addPics(im) : files.length ? say('Pick a GLB, FBX or OBJ file') : 0;
  say('Opening ' + m.name + ' …', 60000); await new Promise(r => setTimeout(r, 30)); const ext = m.name.split('.').pop().toLowerCase(), name = m.name.replace(/\.[^.]+$/, ''), buf = await m.arrayBuffer();
  try {
    if (ext === 'glb' || ext === 'gltf') { const [{ GLTFLoader }, { DRACOLoader }, { MeshoptDecoder }] = await Promise.all([import('./lib/GLTFLoader.js'), import('../vendor/DRACOLoader.js'), import('./lib/meshopt_decoder.module.js')]); const l = new GLTFLoader(); l.setDRACOLoader(new DRACOLoader().setDecoderPath('../vendor/draco/')); l.setMeshoptDecoder(MeshoptDecoder); const g = await l.parseAsync(buf.slice(0), ''); setModel(g.scene, { name, kind: ext, buf: ext === 'glb' ? buf : null, flipY: false, clips: g.animations, where: x => g.parser.associations.get(x)?.materials }); }
    else if (ext === 'fbx') { const { FBXLoader } = await import('./lib/FBXLoader.js'), man = new T.LoadingManager(); let busy = 0, done; const wait = new Promise(r => { done = r; }); man.onStart = () => { busy = 1; }; man.onLoad = () => done(); const g = new FBXLoader(man).parse(buf, './none/'); if (busy) await Promise.race([wait, new Promise(r => setTimeout(r, 8000))]); g.traverse(o => { if (o.isMesh) for (const x of [].concat(o.material)) if (x?.map && !x.map.image?.width) x.map = null; }); setModel(g, { name, kind: 'fbx', flipY: true, clips: g.animations || [] }); }
    else { const { OBJLoader } = await import('./lib/OBJLoader.js'); setModel(new OBJLoader().parse(new TextDecoder().decode(buf)), { name, kind: 'obj', flipY: true }); }
  } catch (e) { console.error(e); return say('This file would not open: ' + (e.message || e), 8000); }
  const refs = im.filter(f => side(f.name)), tex = im.filter(f => !side(f.name) && !/normal|rough|metal|_orm|height|occl/i.test(f.name)); if (tex.length) await useTexture(tex.find(f => /base|diff|albedo|color/i.test(f.name)) || tex[0]); if (refs.length) await addPics(refs);
}
async function useTexture(f) { if (!f || !ink.length) return; const i = await picture(f); forget(); paper(i); model.texName = f.name.replace(/\.[^.]+$/, ''); say(`Texture loaded, ${N} px`); }

/* ---- reference pictures ---- */
async function addPics(files, to) {
  const free = ['front', 'left', 'right', 'back', 'free']; let last = null;
  for (const f of files) { const k = to || side(f.name) || free.find(s => !pics[s] && ![...files].some(x => side(x.name) === s)) || 'free'; try { pics[k]?.tex.dispose(); pics[k] = await readPic(f, k); fitPic(pics[k]); last = last && last !== 'back' && k !== 'front' ? last : k; } catch (e) { say(e.message, 5000); } to = null; }
  if (last) { choose(last); tool('picture'); }
}
async function readPic(f, key) {
  const i = await picture(f), k = Math.min(1, 2048 / Math.max(i.width, i.height)), w = Math.max(1, Math.round(i.width * k)), h = Math.max(1, Math.round(i.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, w, h); const px = new Uint8Array(g.getImageData(0, 0, w, h).data.buffer), own = new Uint8Array(w * h); for (let j = 0; j < own.length; j++) own[j] = px[j * 4 + 3];
  const p = { key, w, h0: h, asp: w / h, px, own, x: 0, y: 0, h: 2, fit: 2, wide: 1, rot: 0, yaw: C.yaw, pit: C.pit, cut: true }; const { alpha, box } = cutOut(px, own, w, h); p.clean = alpha; p.box = box; for (let j = 0; j < alpha.length; j++) px[j * 4 + 3] = alpha[j];
  p.tex = new T.DataTexture(px, w, h); p.tex.minFilter = p.tex.magFilter = T.LinearFilter; p.tex.needsUpdate = true; const s = document.createElement('canvas'), z = 120 / Math.max(w, h); s.width = Math.max(1, w * z); s.height = Math.max(1, h * z); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); p.thumb = s.toDataURL(); return p;
}
function cutOut(px, own, w, h) { // the plain background goes from the edge inward; white fur inside stays
  const n = w * h, a = new Uint8Array(n).fill(255); let clear = 0; for (let i = 0; i < n; i++) if (own[i] < 20) clear++;
  if (clear > n * .02) a.set(own); else { const cs = [0, w - 1, n - w, n - 1], bg = [0, 1, 2].map(c => cs.map(i => px[i * 4 + c]).sort((x, y) => x - y)).map(v => (v[1] + v[2]) / 2), like = i => Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2])) < 20, st = new Int32Array(n); let sp = 0, gone = 0; const add = i => { if (a[i] && like(i)) { a[i] = 0; gone++; st[sp++] = i; } };
    for (let x = 0; x < w; x++) { add(x); add(n - w + x); } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); } while (sp) { const i = st[--sp], x = i % w; if (x) add(i - 1); if (x < w - 1) add(i + 1); if (i >= w) add(i - w); if (i < n - w) add(i + w); }
    if (gone < n * .03 || gone > n * .985) a.fill(255); else for (let t = 0; t < 2; t++) { const b = a.slice(); for (let i = w; i < n - w; i++) if (b[i] && (!b[i - 1] || !b[i + 1] || !b[i - w] || !b[i + w])) a[i] = 0; } }
  const row = new Uint32Array(h), col = new Uint32Array(w); for (let i = 0; i < n; i++) if (a[i] > 60) { row[(i / w) | 0]++; col[i % w]++; } const ends = (v, m) => { let s = 0, e = v.length - 1; while (s < e && v[s] < m) s++; while (e > s && v[e] < m) e--; return [s, e + 1]; }, [t, b] = ends(row, Math.max(1, w * .004)), [l, r] = ends(col, Math.max(1, h * .004)); return { alpha: a, box: [l / w, t / h, r / w, b / h] };
}
function fitPic(p) { // head to feet of the picture onto head to feet of the model
  if (!ink.length) return; const a = picAxes(p), v = new V3(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const m of [...ink, ...rest]) { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const x = v.dot(a.r), y = v.dot(a.u); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const [l, t, r, b] = p.box; p.h = p.fit = (y1 - y0) / Math.max(.02, b - t); p.wide = 1; p.rot = 0; p.scr = null; p.x = (x0 + x1) / 2 - ((l + r) / 2 - .5) * p.h * p.asp; p.y = (y0 + y1) / 2 + ((t + b) / 2 - .5) * p.h; if (p.key === slot) picSliders();
}
function look(p) { if (p.key === 'free') { C.yaw = p.yaw; C.pit = p.pit; } else { C.yaw = frontYaw + SIDES.find(s => s[0] === p.key)[2]; C.pit = 0; } home(); }
function choose(k) { slot = k; if (S.pin) { if (!pics[k].scr) putOn(pics[k]); } else look(pics[k]); showSlots(); picSliders(); }
function showSlots() { $('slots').replaceChildren(...SIDES.map(([k, n]) => { const b = document.createElement('button'), s = document.createElement('span'); s.textContent = n; b.append(s); if (pics[k]) b.style.backgroundImage = `url(${pics[k].thumb})`; b.setAttribute('aria-pressed', k === slot); b.onclick = () => pics[k] ? choose(k) : ask('fOne', f => addPics([f[0]], k)); return b; })); $('pic').hidden = !cur(); $('pic').style.display = cur() ? 'grid' : 'none'; if (cur()) press('cut', cur().cut); }
function picSliders() { const p = cur(); if (!p) return; if (pinned(p)) pose(p); for (const [i, v] of [['psize', (pinned(p) ? p.scr.h / p.scr.fit : p.h / p.fit) * 100], ['pwide', p.wide * 100], ['prot', p.rot * 180 / Math.PI]]) { $(i).value = v; $(i).nextElementSibling.textContent = Math.round(v); } }

/* ---- saving ---- */
function canvas() {
  const b = new Uint8Array(N * N * 4), c = document.createElement('canvas'), row = N * 4; R.readRenderTargetPixels(L.base, 0, 0, N, N, b); if (model.alpha) { const o = new Uint8Array(N * N * 4); R.readRenderTargetPixels(L.orig, 0, 0, N, N, o); for (let i = 3; i < b.length; i += 4) b[i] = o[i]; }
  c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N); for (let y = 0; y < N; y++) { const s = (model.flipY ? N - 1 - y : y) * row; d.data.set(b.subarray(s, s + row), y * row); } g.putImageData(d, 0, 0); return c;
}
const pngOf = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('the picture could not be written')), 'image/png'));
function give(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say('Saved ' + name, 4000); }
async function saveTexture() { if (ink.length) { say('Saving …', 30000); give(await pngOf(canvas()), (model.texName || model.name + '_texture') + '.png'); } }
async function saveGLB() {
  if (!ink.length) return; say('Saving …', 60000); await new Promise(r => setTimeout(r, 30)); const c = canvas(), name = model.name.replace(/_painted$/, '') + '_painted.glb';
  if (model.buf) return give(new Blob([glbPatch(model.buf, model.mat, new Uint8Array(await (await pngOf(c)).arrayBuffer()))], { type: 'model/gltf-binary' }), name); // same file, only the picture is new: bones and animations stay
  const { GLTFExporter } = await import('./lib/GLTFExporter.js'), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.flipY = model.flipY; const mat = new T.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }), old = model.group.map(m => m.material), k = model.kind === 'fbx' && model.high > 20 ? .01 : 1; model.group.forEach(m => { m.material = Array.isArray(m.material) ? m.material.map(() => mat) : mat; }); model.root.scale.multiplyScalar(k); model.root.updateMatrixWorld(true);
  try { give(new Blob([await new GLTFExporter().parseAsync(model.root, { binary: true, onlyVisible: false, animations: model.clips })], { type: 'model/gltf-binary' }), name); } finally { model.group.forEach((m, i) => { m.material = old[i]; }); model.root.scale.multiplyScalar(1 / k); model.root.updateMatrixWorld(true); }
}

/* ---- buttons ---- */
const press = (i, v) => $(i).setAttribute('aria-pressed', !!v), ask = (i, f) => { const n = $(i); n.value = ''; n.onchange = () => n.files.length && f(n.files); n.click(); };
const TOOLS = [['picture', 'Picture', 'M4 5h16v11H4zM4 13l4-4 4 4 3-3 5 5M12 16v4'], ['color', 'Color', 'M14 4l6 6-8 8-6-6zM6 12c-3 1-2 5-4 7 4 1 7 0 8-3'], ['clone', 'Clone', 'M9 3h6l-1 6h3v4H7V9h3zM5 17h14v3H5z'], ['blend', 'Blend', 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14a3 3 0 0 0 3 3'], ['erase', 'Original', 'M4 12a8 8 0 1 0 3-6M4 4v4h4'], ['select', 'Select', 'M12 3l8 5v8l-8 5-8-5V8zM12 3v9M4 8l8 4 8-4'], ['pick', 'Pick', 'M14 6l4 4M16 4l4 4-3 3-4-4zM14 9l-9 9-1 3 3-1 9-9']];
// the same key or button again goes back to the tool before; the picker only visits and never becomes "the tool before"
let last = null, from = null, keyed = null;
const toolBack = () => { const t = S.tool === 'pick' ? from : last; if (t) tool(t); }, tap2 = t => t === S.tool ? toolBack() : tool(t);
function tool(t) { if (t !== S.tool) { if (t === 'pick') from = S.tool; else if (S.tool !== 'pick') last = S.tool; else if (t !== from) last = from; } S.tool = t; $('selbox').hidden = t !== 'select' && !G.sum; $('selbox').style.display = $('selbox').hidden ? 'none' : 'grid'; tint(); for (const b of $('tools').children) b.setAttribute('aria-pressed', b.dataset.t === t); $('newsrc').hidden = t !== 'clone'; if (S.move) { S.move = false; press('move', false); } if (t === 'clone' && !source) say('Tap the clean spot you want to copy from'); }
$('tools').innerHTML = TOOLS.map(([k, n, d]) => `<button data-t="${k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}</button>`).join(''); for (const b of $('tools').children) b.onclick = () => tap2(b.dataset.t);
const range = (i, f) => { const r = $(i), o = r.nextElementSibling, g = () => { o.textContent = r.value; f(+r.value); }; r.addEventListener('input', g); g(); };
range('size', v => { S.size = v; }); range('hard', v => { S.hard = v / 100; }); range('opac', v => { S.opac = v / 100; }); range('over', v => { S.over = v / 100; }); range('psize', v => { const p = cur(); if (!p) return; if (pinned(p)) { pose(p); p.scr.h = p.scr.fit * v / 100; } else p.h = p.fit * v / 100; }); range('pwide', v => { const p = cur(); if (p) p.wide = v / 100; }); range('prot', v => { const p = cur(); if (p) p.rot = v * Math.PI / 180; });
for (const i of ['pS', 'pO', 'mirror', 'through', 'finger']) { press(i, S[i]); $(i).onclick = () => { S[i] = !S[i]; press(i, S[i]); }; }
for (const [i, k] of [['only', 'only'], ['less', 'less']]) { press(i, S[k]); $(i).onclick = () => { S[k] = !S[k]; press(i, S[k]); tint(); }; } $('none').onclick = () => selAll(() => 0); $('invert').onclick = () => selAll(v => 1 - v);
const pinIt = on => { if (!cur()) return say('Load a picture first'); S.pin = on; press('pin', on); if (on) { if (!cur().scr) putOn(cur()); if (S.tool !== 'picture') tool('picture'); say('The picture is locked to the screen. Move the model behind it, then paint through.', 5000); } picSliders(); };
$('pin').onclick = () => pinIt(!S.pin);
const moving = on => { if (on && !cur()) return; S.move = on; press('move', on); };
$('move').onclick = () => { moving(!S.move); if (S.move) { if (!S.pin) look(cur()); say('Drag the picture. Two fingers or the wheel change its size.'); } };
$('fit').onclick = () => { if (cur()) { fitPic(cur()); if (S.pin) { putOn(cur()); picSliders(); } else look(cur()); } }; $('whole').onclick = whole;
$('cut').onclick = () => { const p = cur(); p.cut = !p.cut; const a = p.cut ? p.clean : p.own; for (let i = 0; i < a.length; i++) p.px[i * 4 + 3] = a[i]; p.tex.needsUpdate = true; press('cut', p.cut); };
$('swap').onclick = () => { const a = pics.left, b = pics.right; delete pics.left; delete pics.right; if (b) { pics.left = b; b.key = 'left'; fitPic(b); } if (a) { pics.right = a; a.key = 'right'; fitPic(a); } if ((slot === 'left' || slot === 'right') && !pics[slot]) slot = slot === 'left' ? 'right' : 'left'; if (cur()) choose(slot); };
$('front').onclick = () => { frontYaw = Math.round(C.yaw / (Math.PI / 2)) * Math.PI / 2; for (const p of Object.values(pics)) if (p.key !== 'free') fitPic(p); C.yaw = frontYaw; C.pit = 0; home(); say('This is the front now. The other sides follow.'); };
$('change').onclick = () => { const k = slot; ask('fOne', f => addPics([f[0]], k)); }; $('four').onclick = () => ask('fPics', f => addPics(f));
$('open').onclick = () => ask('fModel', open); $('tex').onclick = () => ask('fTex', f => useTexture(f[0])); $('undo').onclick = undo; $('redo').onclick = redo; $('home').onclick = home; $('png').onclick = saveTexture; $('glb').onclick = saveGLB; $('newsrc').onclick = () => { source = null; say('Tap the clean spot you want to copy from'); };
$('lit').onclick = () => { uLit.value = 1 - uLit.value; press('lit', uLit.value); };
const used = ['#c23b2e', '#e9d6b4', '#d99a73', '#7a4a2f', '#2f4f46', '#6f8f86', '#1d1b1a', '#f3efe6'];
function color(c, quiet) { S.color = c; $('color').value = c; if (quiet) return; const i = used.indexOf(c); if (i >= 0) used.splice(i, 1); used.unshift(c); used.length = Math.min(used.length, 12); $('sw').replaceChildren(...used.map(h => { const b = document.createElement('button'); b.style.background = h; b.setAttribute('aria-label', 'Use ' + h); b.onclick = () => { S.color = h; $('color').value = h; if (S.tool !== 'color') tool('color'); }; return b; })); }
$('color').oninput = e => color(e.target.value, true); $('color').onchange = e => { color(e.target.value); tool('color'); };

/* ---- brush tips ---- */
const tips = []; const tipFrom = c => { const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; return { t, pic: c.toDataURL() }; };
const drawTip = f => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); f(g); return tipFrom(c); };
const spray = (g, n, r0, r1, spread) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.random() ** spread * 58, v = 90 + Math.random() * 165 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r0 + Math.random() * (r1 - r0), 0, 6.283); g.fill(); } };
tips.push({ t: null, pic: drawTip(g => { const k = g.createRadialGradient(64, 64, 10, 64, 64, 58); k.addColorStop(0, '#fff'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }).pic }, drawTip(g => spray(g, 900, .8, 2.6, .5)), drawTip(g => spray(g, 70, 1, 7, .7)), drawTip(g => { for (let i = 0; i < 46; i++) { const y = 14 + Math.random() * 100, w = Math.sqrt(Math.max(0, 3364 - (y - 64) ** 2)), v = 80 + Math.random() * 175 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(64 - w * Math.random(), y); g.lineTo(64 + w * Math.random(), y); g.stroke(); } }), drawTip(g => { g.filter = 'blur(5px)'; spray(g, 60, 5, 12, .6); }));
function showTips() { $('tips').replaceChildren(...tips.map((k, i) => { const b = document.createElement('button'); b.style.backgroundImage = `url(${k.pic})`; b.setAttribute('aria-pressed', S.tip === k.t); b.setAttribute('aria-label', 'Brush tip ' + (i + 1)); b.onclick = () => { S.tip = k.t; showTips(); }; return b; }), Object.assign(document.createElement('button'), { textContent: '+', ariaLabel: 'Load your own alpha', onclick: () => ask('fTip', async f => { const i = await picture(f[0]), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }), z = 256 / Math.max(i.width, i.height); g.drawImage(i, 128 - i.width * z / 2, 128 - i.height * z / 2, i.width * z, i.height * z); const d = g.getImageData(0, 0, 256, 256), p = d.data; let holes = 0; for (let j = 3; j < p.length; j += 4) if (p[j] < 20) holes++; const cutout = holes > 65536 * (1 - i.width * i.height * z * z / 65536) + 1300; for (let j = 0; j < p.length; j += 4) { const v = cutout ? p[j + 3] : (p[j] * .3 + p[j + 1] * .59 + p[j + 2] * .11) * p[j + 3] / 255; p[j] = p[j + 1] = p[j + 2] = v; p[j + 3] = 255; } g.putImageData(d, 0, 0); const k = tipFrom(c); tips.push(k); S.tip = k.t; showTips(); }) })); }

addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); return e.shiftKey ? redo() : undo(); } if (e.metaKey || e.ctrlKey || e.target.matches('input:not([type=range]):not([type=color]):not([type=checkbox]),textarea')) return; if (HOLD[k]) { e.preventDefault(); document.activeElement?.blur?.(); if (!held.includes(k)) held.push(k); return hand(); } if (k === 't' && !e.repeat) pinIt(!S.pin); if (k === 'v' && !e.repeat && cur()) { moving(!S.move); keyed = { k, move: true, used: false }; return; }
 if (e.repeat && !k.startsWith('[') && k !== ']') return; const t = { p: 'picture', b: 'color', c: 'clone', u: 'blend', e: 'erase', i: 'pick', s: 'select' }[k]; if (t) { const was = S.tool, old = last; tap2(t); keyed = t !== was ? { k, was, old, used: false } : null; } if (k === 'f') home(); if (k === '[' || k === ']') { const n = $('size'); n.value = Math.round(+n.value * (k === ']' ? 1.15 : .87) + (k === ']' ? 1 : 0)); n.dispatchEvent(new Event('input')); } }); addEventListener('keyup', e => { if (keyed && keyed.k === e.key.toLowerCase()) { const h = keyed; keyed = null; if (h.move) { if (h.used) moving(false); } else if (h.used) { tool(h.was); last = h.old; } } const i = held.indexOf(e.key.toLowerCase()); if (i >= 0) { held.splice(i, 1); e.preventDefault(); hand(); } }); addEventListener('blur', () => { keyed = null; held.length = 0; hand(); });
// the handles on the picture: move, size, rotate round its own middle
const mid = p => ({ x: W / 2 + p.scr.x * H, y: H / 2 - p.scr.y * H });
function handles() { const p = cur(), on = pinned(p) && p.scr && !K && S.tool === 'picture', g = $('giz'); g.hidden = !on; if (!on) return; const m = mid(p), w = g.offsetWidth / 2 + 8; g.style.left = Math.max(w, Math.min(W - w, m.x)) + 'px'; g.style.top = Math.max(8, Math.min(H - g.offsetHeight - 66, m.y + p.scr.h * H / 2 + 8)) + 'px'; }
for (const b of $('giz').children) { let l = null; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); l = at(e); }); b.addEventListener('pointermove', e => { e.stopPropagation(); const p = cur(); if (!l || !pinned(p)) return; const q = at(e), dx = q.x - l.x, dy = q.y - l.y; if (b.dataset.g === 'move') movePic(dx, dy); else if (b.dataset.g === 'size') p.scr.h = Math.max(.03, Math.min(12, p.scr.h * Math.exp((dx - dy) * .005))); else { const m = mid(p), d = Math.atan2(q.y - m.y, q.x - m.x) - Math.atan2(l.y - m.y, l.x - m.x); p.rot -= d; p.rot = Math.atan2(Math.sin(p.rot), Math.cos(p.rot)); } l = q; picSliders(); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { l = null; }); }
// the three buttons in the corner: put the pen (or finger) on one and drag
for (const b of $('nav').children) { let l = null; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); l = { x: e.clientX, y: e.clientY }; grab(); l.o = touched && inView(touched) ? onScreen(touched) : { x: W / 2, y: H / 2 }; }); b.addEventListener('pointermove', e => { e.stopPropagation(); if (!l) return; steer(b.dataset.n, e.clientX - l.x, e.clientY - l.y, l.o); l.x = e.clientX; l.y = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { l = null; }); }
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); open(e.dataTransfer.files); });
addEventListener('beforeunload', e => { if (back.length) e.preventDefault(); });

/* ---- every frame ---- */
function size() { const b = view.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height); cancel(); R.setSize(W, H, false); const w = Math.floor(W * DPR), h = Math.floor(H * DPR); for (const t of [depth, shot, mask]) t.setSize(w, h); }
layers(1024); new ResizeObserver(size).observe(view); size(); showSlots(); showTips(); color('#c23b2e'); tool('picture'); home();
{ const g = new T.Group(), m = new T.Mesh(new T.TorusKnotGeometry(.7, .26, 220, 32)); g.add(m); setModel(g, { name: 'Practice shape', kind: 'obj', flipY: true }); say('Open your model: GLB, FBX or OBJ. You can pick its texture and pictures at the same time.', 9000); }
R.setAnimationLoop(() => {
  flush(); see(); R.setRenderTarget(null); R.setClearColor(0, 0); R.clear(); R.render(scene, cam);
  handles(); const p = cur(); if (p && !K && (S.tool === 'picture' || S.move)) { const o = pose(p), a = o.a; if (a.d.dot(axes(C.yaw, C.pit).d) > .995) { ovU.t.value = p.tex; ovU.o.value = S.over; ov.position.set(0, 0, 0).addScaledVector(a.r, o.x).addScaledVector(a.u, o.y); ov.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a.r, a.u, a.d)).multiply(new T.Quaternion().setFromAxisAngle(new V3(0, 0, 1), p.rot)); ov.scale.set(o.h * p.asp * p.wide, o.h, 1); R.render(ovS, cam); } }
  const s = $('src'); s.hidden = S.tool !== 'clone' || !source; if (!s.hidden) { const q = onScreen(source); s.style.left = q.x + 'px'; s.style.top = q.y + 'px'; }
});
