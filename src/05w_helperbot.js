// ---------------------------------------------------------------- THE HELPER ROBOT, rig + look pass (his model models/powerups/helper_robot_01.fbx + his reference
// sheet images/feedback/colin_helper_robot_refsheet.webp). DESIGNED IN ISOLATION, DEV only (?sb=robot, or perf HELPER ROBOT (DEV): ON = 3 m in front
// of her) -- it FOLLOWS her since Dec 9 (hbFollow; ?sb=robot&still = parked), nothing more yet (dock / carry / tasks / the summon are undecided). It is NOT the helper drone (12c) and replaces nothing.
//   THE ASSET: models/powerups/helper_robot_01.glb, converted from his FBX (tools: the FBX parts baked + merged): ONE SkinnedMesh, one material, one draw,
//   3354 tris, a RIGID rig of 21 bones -- root (the thruster) > body > head (split off the body chunk: the small box with the camera-eye lens) + its eye,
//   antenna (split off too: it sways), arm_/fore_/hand_/fing_{L,R}_0..2 at the FBX pivots, + per hand the two prop bones weapon_{L,R} and prop_{L,R} (rig
//   rule). L = the robot's left (+x, facing +z = its screen). Its texture: his 1024 atlas on top of a 1024 x 1280 map; the strip under it is the FACE (a
//   quad on the screen glass, part of the same mesh): hbFaceDraw paints it -- FACE: HAPPY (his ^ ^) / NEUTRAL / ALERT (perf), swappable at run time.
//   THE GLOW: the cyan bits (screen, eye, canisters, thruster ring, antenna tube) glow: an emissive mask made from the map's cyan pixels, brighter at night.
//   THE HEAD LIGHT (faked since Dec 9: a real SpotLight recompiled every lit material): the cone + a lit ground pool, turning with the head; a faint visible beam (a cone, additive, fading); a
//   switch (HEAD LIGHT: ON / OFF -- off = intensity 0, no recompile). THE THRUSTER: a heat shimmer (the freighter's crossed-plane shader) + a soft cyan ring
//   of light on the ground under it, never a glow ball. THE IDLE: a calm hover bob + sway, the arms hanging and floating with a lag, the forearms swinging,
//   the claws opening / closing a little, the head looking around now and then, the antenna lagging the bob.
const HB = { on: /[?&]sb=robot\b/.test(location.search) || (() => { try { return localStorage.getItem('santa.hbdev') === '1'; } catch (e) { return false; } })(), file: 'models/powerups/helper_robot_01.glb',
  light: (() => { try { return localStorage.getItem('santa.hblight') !== '0'; } catch (e) { return true; } })(), face: (() => { try { return localStorage.getItem('santa.hbface') || 'happy'; } catch (e) { return 'happy'; } })(),
  faces: null, g: null, loading: false, t: 0, bones: {}, rest: {}, look: { y: 0, p: 0, ty: 0, tp: 0, t: 1.5 }, err: 0, hover: 1.35, selfK: 1.6, eslU: { get value() { return ESLU.uELum.value * HB.selfK; } }, pre: true, sum: false, dock: false, foldT: 0, glowGain: (() => { try { return +localStorage.getItem('santa.hbglow') || 2.2; } catch (e) { return 2.2; } })(), rimK: .5, rimU: { value: .5 }, scale: (() => { try { return +localStorage.getItem('santa.hbscale') || .78; } catch (e) { return .78; } })(), follow: !/[?&]still\b/.test(location.search), fol: { sx: .62, back: .4, up: .85, K: 4.2, C: 2.9 }, ready: false, warm: 0, pose: { armY: .18, armZ: .38, foreY: .22, foreZ: 1.12 }, pinkK: .4, glowDay: .8, glowNight: 2.6 };
/* (Dec 9, his: "generic symbols like alert, searching, warning ... on his face") the faces: HAPPY (his ^ ^), NEUTRAL, TALKING (equaliser bars), EXCITED (^ ^
   chevrons), ALERT (!), SEARCHING (a turning reticle), THINKING (three dots in turn), DIRECTING (>>> marching), WARNING (a pink triangle !), SURPRISED (O o).
   Animated ones (t = seconds) are redrawn ~10 x a second, the strip only. */
const HB_FACES = ['hint_xray', 'happy', 'neutral', 'talking', 'excited', 'alert', 'searching', 'curious', 'thinking', 'directing', 'warning', 'surprised', 'scared', 'dazed'], HB_ANIM = new Set(['talking', 'searching', 'thinking', 'directing', 'warning', 'scared', 'dazed', 'alert']);
/* (Dec 10, his: "HINTS") THE HINT KINDS: an icon (drawn on both screens) + find(her) -> the nearest thing it points at { p, o } or null. More kinds later
   (jetpack, grapple, danger, this-way arrow ...): add a row. XRAY: things only the X-RAY goggles show -- a blown base's buried cache (05d S.cache: the
   'basement' object) -- within HBH.r m of her, hidden from the camera (a block on the line), the goggles off. */
const _hbGP = typeof Path2D !== 'undefined' ? new Path2D('M3 9.5c0-1.4 1.1-2.5 2.5-2.5h13c1.4 0 2.5 1.1 2.5 2.5V13c0 2-1.6 3.5-3.6 3.5h-1.6c-1.2 0-2.2-.7-2.7-1.8l-.4-.9c-.3-.6-1.1-.6-1.4 0l-.4.9c-.5 1.1-1.5 1.8-2.7 1.8H6.6C4.6 16.5 3 15 3 13z') : null;
const HB_HINTS = {
  xray: { beep: 'curious', draw: (g, cx, cy, W) => { if (!_hbGP) return; const k = W * .022; g.save(); g.translate(cx - 12 * k, cy - 12.5 * k); g.scale(k, k); g.fill(_hbGP); g.fillStyle = '#05070c'; g.beginPath(); g.arc(7.6, 11.8, 2.1, 0, 6.283); g.arc(16.4, 11.8, 2.1, 0, 6.283); g.fill(); g.restore(); },
    find: P => { if (typeof HIVE === 'undefined' || (typeof GOG !== 'undefined' && GOG.on)) return null; let best = null, bd = HBH.r * HBH.r;
      for (const S of HIVE.live) { const c = S.cache; if (!c || !c.parent || HBH.used.has(c)) continue; const d = (c.position.x - P.pos.x) ** 2 + (c.position.z - P.pos.z) ** 2; if (d > bd) continue;
        if ((HBH.seen.get(c) ?? -99) > HB.t - HBH.again) continue; if (hbOccl(_hbB.copy(c.position).setY(c.position.y + .5)) < 0) continue; bd = d; best = c; }
      return best ? { p: best.position, o: best } : null; } } };
function hbFaceDraw(g, x0, y0, W, H, kind, t = 0) { g.save(); g.translate(x0, y0); g.fillStyle = '#05070c'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(60,240,255,.05)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
  const warn = kind === 'warning', red = warn || kind === 'alert', C = red ? '#ff3048' : '#46f4ff',   /* (pass 3: ALERT + WARNING are RED) */ cx = W / 2, cy = H / 2, ex = W * .22, ey = H * .44, lw = H * .085; g.strokeStyle = C; g.fillStyle = C; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = C; g.shadowBlur = H * .12;
  const arcEye = s => { g.beginPath(); g.arc(cx + s * ex, ey + H * .1, H * .16, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); };
  const bang = (h, y) => { g.beginPath(); g.moveTo(cx, y - h * .5); g.lineTo(cx, y + h * .2); g.stroke(); g.beginPath(); g.arc(cx, y + h * .45, lw * .62, 0, Math.PI * 2); g.fill(); };
  if (kind === 'happy') { arcEye(-1); arcEye(1); g.lineWidth = lw * .7; g.beginPath(); g.arc(cx, cy + H * .14, H * .07, Math.PI * .15, Math.PI * .85); g.stroke(); }
  else if (kind === 'surprised') { for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, H * .13, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx + s * ex, ey, H * .045, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = lw * .7; g.beginPath(); g.arc(cx, cy + H * .24, H * .055, 0, Math.PI * 2); g.stroke(); }
  else if (kind === 'excited') { for (const s of [-1, 1]) { const x = cx + s * ex, w = H * .17; g.beginPath(); g.moveTo(x - w, ey + w * .55); g.lineTo(x, ey - w * .45); g.lineTo(x + w, ey + w * .55); g.stroke(); } }
  else if (kind === 'talking') { const n = 7, bw = W * .045, gap = W * .022, x0b = cx - (n * bw + (n - 1) * gap) / 2; g.shadowBlur = H * .08;
    for (let k = 0; k < n; k++) { const v = .25 + .75 * Math.abs(Math.sin(t * 7.3 + k * 1.9) * Math.sin(t * 3.1 + k * .7)), h = H * .55 * v * (1 - Math.abs(k - (n - 1) / 2) / n * .9); g.fillRect(x0b + k * (bw + gap), cy + H * .2 - h, bw, h); } }
  else if (kind === 'alert') { g.globalAlpha = .75 + .25 * Math.sin(t * 10); bang(H * .62, cy - H * .06); g.globalAlpha = 1; }
  else if (kind === 'scared') { const j = Math.sin(t * 37) * H * .012; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex + j, ey, H * .15, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx + s * ex + j * 2, ey + H * .03, H * .035, 0, Math.PI * 2); g.fill(); }
    g.lineWidth = lw * .6; g.beginPath(); for (let k = 0; k <= 8; k++) { const x = cx - W * .13 + k * W * .26 / 8, y = cy + H * .25 + (k % 2 ? -1 : 1) * H * .035; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  else if (kind === 'dazed') { g.lineWidth = lw * .55; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * ex, ey); g.rotate(t * 5 * s); g.beginPath(); for (let a = 0; a < 12; a += .3) { const r = a * H * .013; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); g.restore(); }
    g.beginPath(); g.arc(cx, cy + H * .24, H * .06, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  else if (kind.startsWith('hint_')) { const HK = HB_HINTS[kind.slice(5)]; g.globalAlpha = .75 + .25 * Math.sin(t * 8); if (HK && HK.draw) HK.draw(g, cx, cy, W); g.globalAlpha = 1; }
  else if (kind === 'curious') { g.beginPath(); g.arc(cx - ex, ey, H * .1, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(cx + ex, ey - H * .03, H * .15, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx + ex, ey - H * .03, H * .05, 0, Math.PI * 2); g.fill();
    g.lineWidth = lw * .7; g.beginPath(); g.arc(cx + W * .36, cy - H * .2, H * .09, Math.PI * 1.05, Math.PI * 2.35); g.lineTo(cx + W * .36, cy - H * .02); g.stroke(); g.beginPath(); g.arc(cx + W * .36, cy + H * .1, lw * .45, 0, Math.PI * 2); g.fill(); }
  else if (kind === 'searching') { const r = H * .26; g.lineWidth = lw * .75; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx, cy, lw * .5, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(t * 1.6); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * .55); g.lineTo(0, -r * 1.32); g.stroke(); } g.restore(); }
  else if (kind === 'thinking') { for (let k = -1; k <= 1; k++) { const on = Math.floor(t * 3) % 3 === k + 1; g.globalAlpha = on ? 1 : .35; g.beginPath(); g.arc(cx + k * W * .12, cy + (on ? -H * .04 : 0), H * .055, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
  else if (kind === 'directing') { const w = H * .13, s0 = (t * 1.8) % 1; for (let k = 0; k < 3; k++) { const ph = (k + s0) / 3, x = cx - W * .2 + ph * W * .4; g.globalAlpha = Math.sin(ph * Math.PI); g.beginPath(); g.moveTo(x - w * .5, cy - w); g.lineTo(x + w * .5, cy); g.lineTo(x - w * .5, cy + w); g.stroke(); } g.globalAlpha = 1; }
  else if (warn) { const r = H * .36, blink = .7 + .3 * Math.sin(t * 6); g.globalAlpha = blink; g.lineWidth = lw * .8; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * 1.1, cy + r * .78); g.lineTo(cx - r * 1.1, cy + r * .78); g.closePath(); g.stroke(); g.lineWidth = lw * .7; bang(r * .8, cy + r * .1); g.globalAlpha = 1; }
  else { for (const s of [-1, 1]) { const w = H * .26, h = H * .16; g.beginPath(); g.roundRect(cx + s * ex - w / 2, ey - h / 2, w, h, h / 2); g.fill(); }
    g.lineWidth = lw * .7; g.beginPath(); g.moveTo(cx - H * .09, cy + H * .2); g.lineTo(cx + H * .09, cy + H * .2); g.stroke(); }
  g.restore(); }
/* (Dec 9, his "load hitches") THE FACE: a small 512 x 250 canvas, copied into the map's + the glow map's face strip on the GPU (copyTextureToTexture: one
   sub-upload of the strip, not a 1024 x 1280 re-upload). Drawn only when the face changes; the animated faces at ~8 Hz. The glow mask itself is baked into
   the GLB (was a 1.3 M-pixel loop at run time). */
function hbFaceStrip(t) { if (!HB.ready || !HB.mat || !HB.mat.map) return; const k = HB.mat.map.image.width / 1024;   /* (the game's loader can scale the map down: 1024 -> 819 here -- the strip scales with it, or the copy overruns the texture = a GL error, no face) */
  if (!HB.fcv || HB.fcK !== k) { HB.fcK = k; HB.fcv = document.createElement('canvas'); HB.fcv.width = Math.round(512 * k); HB.fcv.height = Math.min(Math.round(250 * k), HB.mat.map.image.height - Math.round(1027 * k)); HB.fct = new THREE.CanvasTexture(HB.fcv); HB.fct.flipY = false; HB.fcAt = new THREE.Vector2(0, Math.round(1027 * k)); }
  hbFaceDraw(HB.fcv.getContext('2d'), 0, 0, HB.fcv.width, HB.fcv.height, HB.face, t || 0); const at = HB.fcAt;
  try { renderer.copyTextureToTexture(HB.fct, HB.mat.map, null, at); if (HB.mat.emissiveMap) renderer.copyTextureToTexture(HB.fct, HB.mat.emissiveMap, null, at); } catch (e) { HB.err++; } }
/* THE HEAD LIGHT, faked (was a real SpotLight: adding it changed the scene's light count = EVERY lit material recompiled, 68 programs in one frame): the
   visible cone from the eye + a lit pool on the ground where the cone lands (an additive soft ellipse, stretched along the beam). No light, no recompile. */
/* his glow keys, in the heroes' format (07 HERO_GLOW): the cyan lights (screen glyphs, eye, canisters, thruster ring, antenna tube) like CYANIDE's, the
   bright pink accents softer, and RED (the ALERT / WARNING glyphs) */
const HB_GLOW = [{ hue: [160, 168, 200, 208], sat: [.4, .55], val: [.45, .65], k: 2.6, pulse: .3 }, { hue: [300, 308, 335, 342], sat: [.5, .65], val: [.75, .9], k: .9, pulse: .25 },
  { hue: [343, 348, 359.5, 361], sat: [.6, .7], val: [.8, .9], k: 2.4, pulse: 0 }];
function hbGlowTex(stops) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
function hbBuild() { if (HB.g || HB.loading) return; HB.loading = true; HB.tLoad = performance.now();
  gltfLoader.load(HB.file + '?v=' + BUILD, gl => { const root = HB.g = new THREE.Group(); root.name = 'helper robot'; const sc = gl.scene; root.add(sc);
    sc.traverse(o => { if (o.isSkinnedMesh) { HB.mesh = o; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; HB.mat = o.material; } if (o.isBone) { HB.bones[o.name] = o; HB.rest[o.name] = { p: o.position.clone(), q: o.quaternion.clone() }; } });
    HB.mat.roughness = .55; HB.mat.metalness = .25;
    /* (Dec 9, his: "the glow should work EXACTLY like the heroes' glow") THE HEROES' GLOW (07 heroGlowPatch): colour keys read off his own texture in the
       shader, x the heroes' night ramp (HGU: TIME.f) + their pulse clock, the same bloom response -- not the baked mask any more (dropped) */
    if (HB.mat.emissiveMap) { HB.mat.emissiveMap.dispose(); HB.mat.emissiveMap = null; } HB.mat.emissive.setRGB(0, 0, 0);
    try { heroGlowPatch(HB.mat, HB_GLOW); HB.hg = HB.mat.userData.hgU; } catch (e) { HB.err++; }
    /* (Dec 9, his screenshot: hard to read on dark blocks) a faint cyan FRESNEL RIM on top, x the heroes' night ramp (uHGNight) */
    { const M = HB.mat, prev = M.onBeforeCompile, pk = M.customProgramCacheKey; M.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.uHBRim = HB.rimU; sh.uniforms.uELum = HB.eslU;   /* (+ ENEMY SELF-LIT, 01: the heroes' albedo self-light, on his whole texture) */
        sh.fragmentShader = 'uniform float uHBRim; uniform float uELum;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uELum;\n#include <opaque_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(.25, .85, 1.) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * uHBRim * uHGNight;'); };
      M.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|hbrim2'; }; M.needsUpdate = true; }
    const eye = HB.bones.eye;
    /* (Dec 10, HINTS) THE BACK SCREEN: the face strip again on the back of his body (his own material + the strip's UVs, mirrored so it reads from behind:
       the same canvas, no new texture), in a tan frame; + a thin cyan RIM round each screen that pulses while he hints. Bind frame: the body bone at (0, .45, 0). */
    { const bd = HB.bones.body, cy = .5665 - .45, ring = (ow, oh, iw, ih) => { const sh = new THREE.Shape(); sh.moveTo(-ow / 2, -oh / 2); sh.lineTo(ow / 2, -oh / 2); sh.lineTo(ow / 2, oh / 2); sh.lineTo(-ow / 2, oh / 2); sh.closePath();
        const ho = new THREE.Path(); ho.moveTo(-iw / 2, -ih / 2); ho.lineTo(-iw / 2, ih / 2); ho.lineTo(iw / 2, ih / 2); ho.lineTo(iw / 2, -ih / 2); ho.closePath(); sh.holes.push(ho); return new THREE.ShapeGeometry(sh); };
      const sg = new THREE.PlaneGeometry(.32, .157).rotateY(Math.PI), uv = sg.attributes.uv, v0 = 1027 / 1280, v1 = 1277 / 1280; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .5, v1 + (v0 - v1) * uv.getY(i));
      HB.back = new THREE.Mesh(sg, HB.mat); HB.back.position.set(.01, cy, -.205); bd.add(HB.back);
      const fr = new THREE.Mesh(ring(.37, .205, .318, .155).rotateY(Math.PI), new THREE.MeshStandardMaterial({ color: 0xd8924a, roughness: .6, metalness: .2 })); fr.position.set(.01, cy, -.207); bd.add(fr);
      HB.rimMat = new THREE.MeshBasicMaterial({ color: 0x46f4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      HB.rims = [new THREE.Mesh(ring(.405, .24, .37, .205), HB.rimMat), new THREE.Mesh(ring(.405, .24, .37, .205), HB.rimMat)]; HB.rims[0].position.set(.01, cy, .2); HB.rims[1].position.set(.01, cy, -.211);
      for (const r of HB.rims) { r.renderOrder = 6; bd.add(r); } }
    { const L = 3.2, geo = new THREE.ConeGeometry(L * Math.tan(.38), L, 24, 1, true); geo.translate(0, -L / 2, 0); geo.rotateX(-Math.PI / 2 - Math.atan2(1.7, 3.2)); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
        uniforms: { uK: { value: .12 } }, vertexShader: 'varying float vD; void main(){ vD = clamp(length(position) / 3.2, 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform float uK; varying float vD; void main(){ float a = uK * (1. - vD) * (1. - vD) * smoothstep(0., .08, vD); gl_FragColor = vec4(vec3(.55, .95, 1.) * a, a); }' });
      HB.beam = new THREE.Mesh(geo, mat); HB.beam.position.set(0, 0, .02); HB.beam.renderOrder = 5; eye.add(HB.beam); HB.aim = new THREE.Object3D(); HB.aim.position.set(0, -1.7, 3.2); eye.add(HB.aim); }
    HB.shim = []; if (typeof SFJ_FS !== 'undefined') { const pl = new THREE.PlaneGeometry(.42, .9); pl.translate(0, -.45, 0); for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(pl, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(.4, .85, 1) } }, vertexShader: SFJ_VS, fragmentShader: SFJ_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
        m.position.y = -.04; m.rotation.y = k * Math.PI / 2 + .3; m.renderOrder = 4; HB.bones.root.add(m); HB.shim.push(m); } }
    const decal = (tex, w) => new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    HB.pool = decal(hbGlowTex([[0, 'rgba(120,240,255,0)'], [.35, 'rgba(120,240,255,.55)'], [.6, 'rgba(80,200,255,.22)'], [1, 'rgba(60,160,255,0)']]), 1.3);
    HB.lit = decal(hbGlowTex([[0, 'rgba(225,252,255,.85)'], [.45, 'rgba(170,240,255,.38)'], [1, 'rgba(120,220,255,0)']]), 1);
    for (const s of ['L', 'R']) { const hp = HB.bones['hand_' + s].getWorldPosition(new THREE.Vector3()), ds = [0, 1, 2].map(i => HB.bones['fing_' + s + '_' + i].getWorldPosition(new THREE.Vector3()).sub(hp)), avg = ds.reduce((a, b) => a.clone().add(b), new THREE.Vector3()).normalize();
      ds.forEach((d, i) => { const ax = new THREE.Vector3().crossVectors(d, avg); if (ax.lengthSq() < 1e-8) ax.set(0, 0, 1); HB.bones['fing_' + s + '_' + i].userData.ax = ax.normalize(); }); }
    hbPBBuild();
    HB.loading = false; HB.warm = 1; HB.tParsed = performance.now(); }, undefined, e => { HB.loading = false; HB.err++; console.warn('helper robot', e); }); }
/* the pre-warm, one step a frame, hidden (not in the scene yet): the map, the glow map, then every program (async: KHR_parallel_shader_compile where
   the device has it); only then is it added. Steps it took are timed (HB.warmLog). */
function hbWarmStep() { const t0 = performance.now(), M = HB.mat, step = HB.warm;
  if (step === 1) { if (M.map) renderer.initTexture(M.map); HB.warm = 2; }
  else if (step === 2) { if (M.emissiveMap) renderer.initTexture(M.emissiveMap); HB.warm = 3; }
  else if (step === 3) { HB.warm = 4; const G = new THREE.Group(); G.add(HB.pool, HB.lit); if (HBPB.cone) G.add(HBPB.cone, HBPB.spot, HBPB.dummy); HB.g.add(G);
    const done = () => { HB.g.remove(G); GFROOT.add(HB.pool, HB.lit); if (HBPB.cone) { GFROOT.add(HBPB.cone, HBPB.spot); HBPB.cone.visible = HBPB.spot.visible = false; } GFROOT.add(HB.g);   /* (Dec 13, his CUBE ZONE: "he stays incorrectly rotated") under the gravity field's view node, like her body: he lives in HER local frame (Y = her up) */ HB.ready = true; HB.warm = 9; hbFaceStrip(HB.t); hbLight(); if (HB.on && !HB.ext) hbPlace(); HB.tReady = performance.now(); };
    (renderer.compileAsync ? renderer.compileAsync(HB.g, camera, scene) : Promise.resolve(renderer.compile(HB.g, camera, scene))).then(done, done); }
  (HB.warmLog = HB.warmLog || []).push([step, +(performance.now() - t0).toFixed(1)]); }
function hbPlace() { if (!HB.g || !player) return; const P = player; let best = null;   /* (on its own: the nearest clear, flat 3 m patch round her -- not against a wall / in crates) */
  for (let r = 3; r <= 24 && !best; r += 1.5) for (let a = 0; a < 6.283; a += .3) { const x = P.pos.x + Math.sin(P.yaw + a) * r, z = P.pos.z + Math.cos(P.yaw + a) * r, gy = floorBelow(x, z, P.pos.y + 3); let ok = Math.abs(gy - P.pos.y) < 1.2;
    for (let dx = -1.5; dx <= 1.5 && ok; dx += .75) for (let dz = -1.5; dz <= 1.5 && ok; dz += .75) { if (Math.abs(floorBelow(x + dx, z + dz, gy + 3) - gy) > .15) ok = false; for (const h of [.6, 1.4, 2.4]) if (wSolid(_hbV.set(x + dx, gy + h, z + dz))) ok = false; }
    if (ok) { best = { x, z, gy }; break; } }
  if (!best) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); best = { x: P.pos.x + fx * 3, z: P.pos.z + fz * 3 }; best.gy = groundUnder(best.x, best.z, P.pos.y + 2); }
  HB.home = new THREE.Vector3(best.x, best.gy + HB.hover, best.z); HB.yaw = Math.atan2(P.pos.x - best.x, P.pos.z - best.z); }
function hbLight() { if (!HB.beam) return; HB.beam.visible = HB.light; HB.lit.visible = HB.light; }
const _hbQ = new THREE.Quaternion(), _hbE = new THREE.Euler(), _hbV = new THREE.Vector3();
function hbRot(name, x, y, z) { const b = HB.bones[name], r = HB.rest[name]; if (!b) return; b.quaternion.copy(r.q).multiply(_hbQ.setFromEuler(_hbE.set(x, y, z))); }
/* HB.ext = { home, dy, vis, yaw } -- another system drives where it is (the 05x summon puck): it shows + idles there, whatever HB.on says */
/* (Dec 9, his "he doesn't follow") THE FOLLOW (HB.on, HB.follow): beside her in the camera's frame at her shoulder height (HB.fol: sx / back / up), on
   the side with room (flips when a wall is there; over her shoulder when both are blocked), pulled by a damped spring like the drone's CLOSE leash
   (HB.fol.K / C), facing where she is going (her heading when she moves, her when she stands); the head looks at the nearest robot within 18 m, else her.
   Nothing more yet: no combat, no tasks. */
const _hbT = new THREE.Vector3(), _hbW = new THREE.Vector3();
/* the first solid cell on the camera's line to p (its distance from the camera), or -1: clear */
const _hbO = new THREE.Vector3();
function hbOccl(p) { const c = camera.position, d = c.distanceTo(p); for (let t = .8; t < d - .3; t += .35) { _hbO.subVectors(p, c).multiplyScalar(t / d).add(c); if (wSolid(_hbO)) return t; } return -1; }
function hbFollow(dt) { const P = player, F = HB.fol; if (!HB.home || !HB.vel) { HB.vel = new THREE.Vector3(); hbPlace(); if (!HB.home) return; }
  /* (Dec 9, 1453 on his phone: "he doesn't follow me, he doesn't do anything") 1.5 m beside + 1.6 m behind her is OFF SCREEN in portrait (her camera
     shows ~1.4 m either side of her): the spot is now placed IN THE CAMERA'S FRAME like the drone's CLOSE leash -- F.sx of the screen's half-width to
     one side, F.back m nearer the camera than her, at her shoulder height (F.up) -- so he is always in view beside her */
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let side = HB.side || -1; camera.updateMatrixWorld();
  const dep = Math.max(2, camera.position.distanceTo(_hbW.set(P.pos.x, P.pos.y + 1.2, P.pos.z)) - F.back), tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect;
  const hc = _hbW.set(P.pos.x, P.pos.y + 1.2, P.pos.z).applyMatrix4(camera.matrixWorldInverse), hx0 = hc.z < -.1 ? hc.x * dep / -hc.z : 0;   /* (her own place on screen: the camera does not centre her) */
  const wt = HB.t, wsx = F.sx + .16 * Math.sin(wt * .29), wdp = dep - .35 + .35 * Math.sin(wt * .21 + 1), wup = F.up + .18 * Math.sin(wt * .37 + 2);   /* (pass 3: he WANDERS a little round his spot) */
  const spot = sd => { _hbT.set(clamp(hx0 + wsx * sd * th * dep, -.68 * th * dep, .68 * th * dep), 0, -wdp).applyMatrix4(camera.matrixWorld); _hbT.y = P.pos.y + wup; return _hbT; }, clear = v => !wSolid(_hbW.set(v.x, v.y, v.z)) && !wSolid(_hbW.set(v.x, v.y + .45, v.z)) && !wSolid(_hbW.set((v.x + P.pos.x) / 2, v.y + .2, (v.z + P.pos.z) / 2));   /* (his body's own height: a probe under him hit the floor tiles = 'blocked' everywhere) */
  if (!clear(spot(side))) { if (clear(spot(-side))) side = -side; else { _hbW.subVectors(camera.position, P.pos).setY(0).normalize(); _hbT.set(P.pos.x + _hbW.x * .9, P.pos.y + 2, P.pos.z + _hbW.z * .9); } }   /* (no room either side: over her shoulder on the CAMERA side, never behind her) */ else spot(side); HB.side = side;
  if (HBH.active && HBH.active.pb && !HB.dock) { const Ap = HBH.active.p; _hbW.set(Ap.x - P.pos.x, 0, Ap.z - P.pos.z); const dl = Math.hypot(_hbW.x, _hbW.z) || 1; _hbW.multiplyScalar(1 / dl); const k = Math.min(dl * .45, 6), sd = HB.side || 1;
    _hbT.set(P.pos.x + _hbW.x * k - _hbW.z * .9 * sd, Math.max(P.pos.y, HBH.active.top ?? Ap.y) + 2.3, P.pos.z + _hbW.z * k + _hbW.x * .9 * sd); }   /* (point beam: between her + it, a little to one side, up high) */
  else if (HBH.active && !HB.dock) { const c = camera.position; _hbW.subVectors(c, P.pos); const dc = Math.hypot(_hbW.x, _hbW.z) || 1; _hbW.multiplyScalar(1 / dc);
    const rx = _hbW.z, rz = -_hbW.x, sd = HB.side || 1, k = Math.min(1.9, dc * .42); _hbT.set(P.pos.x + _hbW.x * k + rx * .95 * sd, P.pos.y + 1.35, P.pos.z + _hbW.z * k + rz * .95 * sd); }   /* (the hint spot: between her + the camera, to one side) */
  if (HB.dock) { _hbW.subVectors(camera.position, P.pos).setY(0).normalize(); _hbT.set(P.pos.x - _hbW.x * .3, P.pos.y + 1.25, P.pos.z - _hbW.z * .3); }   /* (recall: to her back) */
  if (HBM.insp && !HB.dock) { const I = HBM.insp; if ((I.t -= dt) <= 0 || (I.o.alive === false)) HBM.insp = null; else _hbT.set(HBM.ip.x, HBM.ip.y + 1.25, HBM.ip.z); }   /* (inspecting: hovering over it) */
  _hbT.y = Math.max(_hbT.y, groundUnder(_hbT.x, _hbT.z, _hbT.y + 1) + .45);
  if (!HB.dock) { const dO = hbOccl(_hbT); if (dO >= 0) { _hbW.subVectors(_hbT, camera.position).normalize(); _hbT.copy(camera.position).addScaledVector(_hbW, Math.max(1.2, dO - .8)); } }   /* (Dec 9, his screenshot: never INSIDE / BEHIND a block: pulled along the camera ray to in front of it) */
  if (HB.home.distanceTo(_hbT) > 14) { HB.home.copy(_hbT); HB.vel.set(0, 0, 0); }   /* (left behind: a warp, a respawn) */
  /* (pass 3, his: "looser and lazier ... trails and catches up") a soft spring; off screen > .5 s = pulled back in, harder */
  _hbA.copy(HB.home).project(camera); HBM.offT = (Math.abs(_hbA.x) > .95 || Math.abs(_hbA.y) > .95 || _hbA.z > 1 || hbOccl(HB.home) >= 0) ? (HBM.offT || 0) + dt : 0; const K = HB.dock ? 26 : HBH.active ? F.K * 2.6 : HBM.offT > .5 ? F.K * 3 : F.K,   /* (a hint: he gets there promptly) */ Cd = HBM.dazedT > 0 ? F.C * .6 : F.C;
  _hbC.copy(HB.home); HB.vel.addScaledVector(_hbW.subVectors(_hbT, HB.home), (HBM.dazedT > 0 ? .3 : 1) * K * dt).multiplyScalar(Math.max(0, 1 - Cd * dt)); HB.home.addScaledVector(HB.vel, dt);
  HB.home.addScaledVector(HBM.kv, dt); HBM.kv.multiplyScalar(Math.exp(-2.4 * dt));   /* (a knock: he is shoved, it bleeds off) */
  // her body bumps him
  { const dx = HB.home.x - P.pos.x, dz = HB.home.z - P.pos.z, dh = Math.hypot(dx, dz), r = .45 + .45 * HB.scale; if (dh < r && HB.home.y > P.pos.y - .2 && HB.home.y < P.pos.y + 2) { const k = (r - dh) / Math.max(dh, .05); HB.home.x += dx * k; HB.home.z += dz * k; HBM.kv.x += dx / Math.max(dh, .05) * 1.5; HBM.kv.z += dz / Math.max(dh, .05) * 1.5; if (HBM.face !== 'scared') { HBM.hitBeep = true; hbMood('surprised', 2, .8, true); HBM.hitBeep = false; } } }
  // the world stops him: no flying into a wall (back to where he was, the push bounced off)
  if (wSolid(_hbW.set(HB.home.x, HB.home.y + .2, HB.home.z)) || wSolid(_hbW.set(HB.home.x, HB.home.y + .8 * HB.scale, HB.home.z))) { HB.home.copy(_hbC); HB.vel.multiplyScalar(-.2); if (HBM.kv.lengthSq() > 1) { HBM.kv.multiplyScalar(-.35); HBM.spin.x += rand(-2, 2); try { sfxSet('imp_metal', .3, 1.2, 1.4); } catch (e) {} } }
  { const g = groundUnder(HB.home.x, HB.home.z, HB.home.y + .5) + .35; if (HB.home.y < g) { HB.home.y = g; if (HB.vel.y < 0) HB.vel.y = 0; if (HBM.kv.y < 0) HBM.kv.y *= -.3; } }
  const sp = Math.hypot(P.vel.x, P.vel.z), want = HBH.active ? (HBH.active.pb ? Math.atan2(HBH.active.p.x - HB.home.x, HBH.active.p.z - HB.home.z) : Math.atan2(P.pos.x - HB.home.x, P.pos.z - HB.home.z)) : HBM.hasP && HBM.face === 'alert' ? Math.atan2(HBM.ptgt.x - HB.home.x, HBM.ptgt.z - HB.home.z) : HBM.insp ? Math.atan2(HBM.ip.x - HB.home.x, HBM.ip.z - HB.home.z) : sp > 1.2 ? Math.atan2(P.vel.x, P.vel.z) : Math.atan2(P.pos.x - HB.home.x, P.pos.z - HB.home.z); let dy = want - HB.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); HB.yaw += dy * Math.min(1, dt * 3.2);
  // the head's target: the nearest standing robot in 18 m, else her head
  const tg = HBH.active ? (HBH.active.pb ? HBH.active.p : null) : HBM.hasP ? HBM.ptgt : null; if (tg) _hbW.copy(tg); else if (HBM.insp) _hbW.set(HBM.ip.x + Math.sin(HB.t * 2.2) * .5, HBM.ip.y, HBM.ip.z + Math.cos(HB.t * 1.7) * .4); else _hbW.set(P.pos.x, P.pos.y + 1.5, P.pos.z);   /* (inspecting: the head light SCANS it) */ const hx = _hbW.x - HB.home.x, hz = _hbW.z - HB.home.z, hy = _hbW.y - (HB.home.y + .5);
  let ly = Math.atan2(hx, hz) - HB.yaw; ly = Math.atan2(Math.sin(ly), Math.cos(ly)); HB.look.ty = clamp(ly, -1.2, 1.2); HB.look.tp = clamp(-Math.atan2(hy, Math.hypot(hx, hz)), -.5, .4); HB.look.t = 1; HB.lookAt = tg ? 'robot' : 'her'; }
/* ================= PASS 3 (Dec 9, his: "more ALIVE and interactive, still a non-combatant") =================
   MOOD: a reaction system. Events (a blast near him / her, a hit on him, a kill, a pickup, she lands a shot) ask for a face with a priority + a hold;
   between events a STATE face is read every .25 s: robots / enemies near -> ALERT (red, the arm points at the nearest); inspecting a crate / pickup ->
   CURIOUS; she has stood still a while -> THINKING; else HAPPY / NEUTRAL. A face holds at least HBM.minHold s (no flicker); a higher priority cuts in.
   GESTURES: every face has an arm / head pose (procedural, the rigid rig), chased by damped springs that overshoot a little (HBM.k / c): alert = arms
   up, claws open (or one arm POINTING at the enemy); scared = arms pulled in, cowering; happy = a wave; excited = a claw clap; curious = a head tilt +
   a claw reaching; thinking = a claw to the chin; surprised = arms flung out; dazed = limp, the head lolling.
   BEEPS: a short synth chirp per face change (R2-ish, small), made ONCE into the sound table (06 SND / SNDS, played by sfxSet), HBM.beepGap s apart.
   HITS: her bullets, the bots' bullets (bulletHit), her melee, every blast (explode) -- sparks, a knock (he tumbles, spins, rights himself on his thruster),
   SCARED + a beep; a hard one = DAZED for HBM.dazed s. No death. Enemies do not target him (he is in no target list).
   THE WORLD: he will not fly into a wall (it stops him); a blast shoves him; she can bump him; now and then he drifts over to a crate / barrel / pickup
   near her, hovers over it and scans it with his head light (CURIOUS). Every vector below is preallocated: nothing is allocated per frame. */
const HBM = { face: 'happy', pri: 0, until: 0, since: -9, minHold: .9, beepGap: 3, beepT: 0, k: 120, c: 14, dazed: 2.2, stT: 0, idleT: 0, nE: 0, insp: null, inspCd: 4, auto: true, kv: new THREE.Vector3(), spin: new THREE.Vector3(), tilt: new THREE.Vector3(), dazedT: 0, ptgt: new THREE.Vector3(), hasP: false, gx: new Float32Array(15), gv: new Float32Array(15), gt: new Float32Array(15), hitN: 0 };
const _hbA = new THREE.Vector3(), _hbB = new THREE.Vector3(), _hbC = new THREE.Vector3();
function hbMood(face, pri, hold, beep = false) { const now = HB.t; if (!HBM.auto) return; if (face === HBM.face) { HBM.until = Math.max(HBM.until, now + hold); HBM.pri = Math.max(HBM.pri, pri); return; }
  if (now < HBM.until && pri <= HBM.pri) return; if (now < HBM.since + HBM.minHold && pri <= HBM.pri + 1) return;
  HBM.face = face; HBM.pri = pri; HBM.until = now + hold; HBM.since = now; HB.face = face; hbFaceStrip(now); if (beep) hbBeep(face); }   /* (Dec 9, his: 'too many beeps'): a beep only on an EVENT's face, never an ambient one */
function hbEvent(kind, p, k = 1) { if (!HB.ready || !HB.g || !HB.g.visible) return;
  if (kind === 'pickup') hbMood('excited', 3, 1.6, true); else if (kind === 'kill') hbMood('happy', 3, 1.5, true); else if (kind === 'hit') { HBM.hitBeep = true; hbMood(k > 1.5 ? 'dazed' : 'scared', 4, k > 1.5 ? HBM.dazed : 1.4, true); HBM.hitBeep = false; }
  else if (kind === 'blast') { const d = p ? p.distanceTo(HB.g.position) : 99; if (d < 6) hbMood('scared', 4, 1.5); else if (d < 22) hbMood('surprised', 3, 1.1); } }
// ---- the beeps: made once (a tiny additive synth into a buffer), played through the sound table
const HB_BEEPS = { alert: [[1400, 2100, .06, 1], [0, 0, .03], [1500, 2300, .07, 1]], scared: [[1700, 700, .14, 2, 38], [900, 500, .1, 2, 30]], happy: [[900, 1300, .05], [1300, 1700, .05], [1100, 1900, .08, 0, 18]],
  excited: [[1000, 1600, .04], [1600, 1200, .04], [1300, 2200, .07, 0, 24]], curious: [[700, 900, .07], [900, 1500, .12, 0, 9]], surprised: [[600, 2400, .11, 1]], dazed: [[1200, 400, .35, 2, 7]], thinking: [[800, 760, .06], [0, 0, .04], [820, 860, .06]], searching: [[1000, 1400, .06], [1400, 1000, .06]],
  whirr: [[210, 520, .26, 2, 26]], whirrDn: [[520, 200, .24, 2, 26]], click: [[2600, 1700, .012, 1], [0, 0, .018], [3100, 2200, .01, 1]] };   /* (the hand summon's servo whirr + stage clicks) */
function hbSfx(name, v, a, b) { try { if (hbBeepBuf(name)) sfxSet('hb_' + name, v, a, b); } catch (e) {} }
function hbBeepBuf(name) { if (typeof AC === 'undefined' || !AC || typeof SND === 'undefined') return false; const key = 'hb_' + name; if (SND[key]) return true; const segs = HB_BEEPS[name]; if (!segs) return false;
  const sr = AC.sampleRate, n = Math.ceil(sr * (segs.reduce((a, q) => a + q[2], 0) + .03)), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0); let i0 = 0, ph = 0;
  for (const [f0, f1, dur, wav = 0, vib = 0] of segs) { const m = Math.floor(dur * sr); for (let i = 0; i < m && i0 + i < n; i++) { const u = i / m, f = f0 + (f1 - f0) * u + (vib ? Math.sin(i / sr * vib * 6.283) * f0 * .12 : 0); ph += f / sr;
      const env = Math.min(1, i / (sr * .004)) * Math.min(1, (m - i) / (sr * .012)), x = ph % 1, w = wav === 1 ? (x < .5 ? 1 : -1) * .55 : wav === 2 ? (2 * x - 1) * .6 : Math.sin(ph * 6.283); d[i0 + i] = f0 ? w * env * .5 : 0; } i0 += m; }
  SND[key] = b; SNDS[key] = [key]; return true; }
function hbBeep(name) { if (name.startsWith('hint_')) name = (HB_HINTS[name.slice(5)] || {}).beep || 'curious'; const last = (HBM.lastB = HBM.lastB || {})[name] ?? -99; if (!HBM.hitBeep && (HB.t - HBM.beepT < HBM.beepGap || HB.t - last < 8)) return; HBM.lastB[name] = HB.t; const nm = HB_BEEPS[name] ? name : null; if (!nm) return; try { if (hbBeepBuf(nm)) { HBM.beepT = HB.t; sfxSet('hb_' + nm, .28, .96, 1.05); } } catch (e) {} }
// ---- hits
function hbBody(out) { return out.set(HB.g.position.x, HB.g.position.y + .55 * HB.scale, HB.g.position.z); }
function hbHit(dir, k, p) { if (!HB.ready || !HB.g.visible) return; const S = HBM; HBM.hitN++;
  S.kv.addScaledVector(_hbC.copy(dir).setY(Math.max(dir.y, 0) + .25).normalize(), 2.2 * k); S.spin.x += rand(-4, 4) * k; S.spin.z += rand(-4, 4) * k; S.spin.y += rand(-3, 3) * k;
  if (p) for (let q = 0; q < 6; q++) spark(p, _hbA.set(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.15, .3), rand(.2, .4), q, [2, 1.4, .6], { drag: 3 });
  try { sfxSet('imp_metal', .45, 1.1, 1.3); } catch (e) {} if (k > 1.5) S.dazedT = HBM.dazed; hbEvent('hit', p, k); }
function hbShot(p, dir) { if (!HB.ready || !HB.g || !HB.g.visible) return false; const r = .5 * HB.scale; if (hbBody(_hbB).distanceToSquared(p) > r * r) return false; hbHit(dir, .7, p); return true; }
function hbMelee(p, push) { if (!HB.ready || !HB.g || !HB.g.visible) return false; const r = .7 * HB.scale; if (hbBody(_hbB).distanceToSquared(p) > r * r) return false; hbHit(push && push.lengthSq() > 0 ? _hbA.copy(push).normalize() : _hbA.set(0, 0, 1), 1.6, p); return true; }
function hbBlast(p, R) { if (!HB.ready || !HB.g || !HB.g.visible) return; const d = hbBody(_hbB).distanceTo(p); if (d < R + 1.2) hbHit(_hbA.subVectors(_hbB, p).normalize(), clamp(2.4 - d / (R + 1.2) * 1.6, .6, 2.4), null); else hbEvent('blast', p); }
// ---- the gestures: 15 targets [aLy aLz fLy fLz hL oL  aRy aRz fRy fRz hR oR  headRoll headPitch bodyDy], springs to them
const _hbGL = new Float32Array(6), _hbGR = new Float32Array(6);
const hbG6 = (o, a, b, c, d, e, f) => { o[0] = a; o[1] = b; o[2] = c; o[3] = d; o[4] = e; o[5] = f; };
/* (Dec 10, his: "his RIGHT arm keeps turning BACKWARDS" -- TOP PRIORITY) A REAL ARM MODEL, not angle tweaks. The arm bones rest along +-x (identity frames,
   he faces +z). The ELBOW is a HINGE on the forearm's local Y (= upper-arm direction x forward): Y is the ONLY axis that bends the forearm FORWARD. The old
   poses mostly used the forearm's local Z -- a sideways bend in his front plane -- which at rest left the forearm hanging straight down / in, and big Z
   bends (scared, thinking, dazed ...) + the drift swung it past vertical, so the hand went behind the elbow = 'backwards'. NOW every arm is 6 numbers:
     [ swing (shoulder forward), down (shoulder droop), flex (ELBOW, forward only), twist (forearm about its own axis), hand, open ]
   each HARD-CLAMPED to HB_ARM.lim after the springs + the drift (so nothing can drive it past them), applied the same way to both arms with one side sign:
   shoulder = Euler(0, sg*swing, sg*down); elbow = Ry(sg*flex) * Rx(sg*twist) (twist about the forearm's own axis); hand = Rz(sg*hand).
   REST = his sheet: the upper arm a little DOWN / OUT / FORWARD, the elbow bent ~80 deg (its point back + out), the forearms + claws pointing FORWARD. */
const HB_ARM = { rest: [.3, .85, 1.35, 0, 0, .35], lim: [[-.05, 1.25], [.2, 1.3], [.15, 2.1], [-.4, .4], [-.4, .4], [0, 1]] };
function hbGestureTargets(face, t, out) { const L = _hbGL, R = _hbGR, A = HB_ARM.rest; let roll = 0, pitch = 0, dy = 0;
  // rest + the idle drift (asymmetric, two speeds per side; the ELBOWS do most of it; the claws fidget)
  hbG6(L, A[0] + .05 * Math.sin(t * .53), A[1] + .05 * Math.sin(t * .41 + 1), A[2] + .15 * Math.sin(t * .77 + .4), .1 * Math.sin(t * .63), .06 * Math.sin(t * 1.3), .35 + .2 * Math.sin(t * 1.7) * Math.sin(t * .6));
  hbG6(R, A[0] + .05 * Math.sin(t * .47 + 2), A[1] + .05 * Math.sin(t * .37 + 3), A[2] + .15 * Math.sin(t * .69 + 2.2), .1 * Math.sin(t * .58 + 1.4), .06 * Math.sin(t * 1.1 + 1), .35 + .2 * Math.sin(t * 1.9 + 1) * Math.sin(t * .5 + 2));
  if (face === 'alert' || face === 'warning' || face === 'directing' || face.startsWith('hint_')) { if (HBM.hasP) { const loc = HB.g.worldToLocal(_hbC.copy(HBM.ptgt)), toL = loc.x >= 0, yaw = Math.atan2(loc.x, loc.z);
      hbG6(toL ? L : R, clamp(1.25 - Math.abs(yaw) * .6, .2, 1.2), .35, .35, 0, 0, .15); hbG6(toL ? R : L, .45, .7, 1.9, 0, 0, .8); }   /* (one arm POINTS, elbow a little bent; the other claw up) */
    else { hbG6(L, .55, .6, 1.95, 0, 0, .9); hbG6(R, .55, .6, 1.95, 0, 0, .9); } pitch = -.06; }
  else if (face === 'scared') { hbG6(L, .75, 1.05, 2.05, .2, .2, 0); hbG6(R, .75, 1.05, 2.05, .2, .2, 0); pitch = .28; dy = -.1; roll = Math.sin(t * 31) * .03; }
  else if (face === 'happy') hbG6(R, .45, .25, 1.55 + .35 * Math.sin(t * 10), 0, 0, .7);   /* (a wave: the forearm swings on its hinge) */
  else if (face === 'excited') { const c = Math.sin(t * 15); hbG6(L, .75, .75, 1.35 + .25 * c, .25 * c, 0, .5 + .5 * c); hbG6(R, .75, .75, 1.35 + .25 * c, .25 * c, 0, .5 + .5 * c); dy = Math.abs(Math.sin(t * 7)) * .05; }
  else if (face === 'curious' || face === 'searching') { roll = .26; hbG6(R, .85, .55, .65, 0, 0, .55 + .3 * Math.sin(t * 3.4)); pitch = .1; }
  else if (face === 'thinking') { roll = .12; hbG6(R, .6, .95, 2.05, .2, 0, .1); }
  else if (face === 'surprised') { hbG6(L, .25, .45, .8, 0, 0, 1); hbG6(R, .25, .45, .8, 0, 0, 1); dy = .08; pitch = -.1; }
  else if (face === 'dazed') { hbG6(L, .12, 1.15, .55, 0, 0, .2); hbG6(R, .12, 1.15, .55, 0, 0, .2); roll = Math.sin(t * 2.6) * .3; pitch = .18 + Math.sin(t * 1.9) * .08; dy = -.07; }
  for (let i = 0; i < 6; i++) { out[i] = L[i]; out[6 + i] = R[i]; } out[12] = roll; out[13] = pitch; out[14] = dy; }
const _hbQ2 = new THREE.Quaternion();
function hbGestureStep(dt) { const X = HBM.gx, V = HBM.gv, T = HBM.gt; hbGestureTargets(HB.face, HB.t, T); const h = Math.min(dt, 1 / 30);
  for (let i = 0; i < 15; i++) { V[i] += (HBM.k * (T[i] - X[i]) - HBM.c * V[i]) * h; X[i] += V[i] * h; } }
/* (Dec 10, his: "his little flashlight should turn into a high-beam spotlight and he should shine it on things to point at them ... the thing buried under the
   hive ... it's just not very apparent that he's trying to signal it") THE POINT BEAM (HBPB, switch ROBOT POINT BEAM): with a hint target he flies BETWEEN
   HER AND IT, faces it, and his head light SNAPS into a narrow bright HIGH BEAM: ONE cone mesh from his eye to it (soft falloff, a soft edge, dust motes
   drifting in it), ONE hot-spot decal on the real surface over it (a slow pulse), and the thing itself drawn through the ground as an X-RAY TWIN in the
   goggles' own material (10c xrMat) -- only while he points. It flicks off / on twice to get her attention, then holds; until she puts the goggles on,
   walks there, or HBPB.hold s pass, then eases back to the soft flashlight. Everything built + compiled hidden at spawn (the pre-warm). No light, no ball. */
const HBPB = { on: (() => { try { return localStorage.getItem('santa.hbpb') !== '0'; } catch (e) { return true; } })(), hold: 20, near: 3, k: 0, cone: null, spot: null, twin: null, xm: null, fade: 0 };
function hbPBBuild() { if (HBPB.cone) return;
  const geo = new THREE.CylinderGeometry(.05, .5, 1, 28, 1, true).translate(0, -.5, 0);
  HBPB.cone = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying float vY; varying vec2 vU; varying vec3 vN, vV; void main(){ vY = -position.y; vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uA, uT; varying float vY; varying vec2 vU; varying vec3 vN, vV; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }' +
      ' void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); float a = uA * 1.15 * (1. - vY * .5) * (.25 + .75 * e) * smoothstep(0., .04, vY);' +
      ' vec2 q = vec2(vU.x * 46., vY * 16. - uT * .7 + sin(vU.x * 40. + uT) * .3); float m = step(.94, h(floor(q))) * smoothstep(.45, .0, length(fract(q) - .5)) * e; a += uA * m * 1.6;' +
      ' gl_FragColor = vec4(vec3(.85, .98, 1.) * a * 1.6, a); }' }));
  HBPB.cone.renderOrder = 6; HBPB.cone.frustumCulled = false;
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(235,252,255,.95)'); gr.addColorStop(.35, 'rgba(160,240,255,.55)'); gr.addColorStop(.62, 'rgba(90,220,255,.18)'); gr.addColorStop(.8, 'rgba(90,220,255,.38)'); gr.addColorStop(.86, 'rgba(90,220,255,.0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    HBPB.spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 })); HBPB.spot.renderOrder = 5; }
  try { if (typeof xrMat === 'function') { HBPB.xm = xrMat(typeof GOGC !== 'undefined' ? GOGC.pick : [.2, .9, 1.05], 0); HBPB.xm.uniforms = Object.assign({}, HBPB.xm.uniforms, { uK: { value: 0 } }); } } catch (e) { HBPB.xm = null; }
  HBPB.dummy = new THREE.Mesh(new THREE.BoxGeometry(.01, .01, .01), HBPB.xm || HBPB.spot.material); }
/* the x-ray twin of the thing (its own meshes, the goggles' x-ray material, through the ground) -- made when he starts pointing, dropped after */
function hbPBTwin(o) { if (!HBPB.xm || !o || !o.traverse) return null; const g = new THREE.Group(); g.matrixAutoUpdate = false; const L = [];
  o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh || !m.geometry) return; const t = new THREE.Mesh(m.geometry, HBPB.xm); t.matrixAutoUpdate = false; t.frustumCulled = false; t.renderOrder = 7; t.userData.src = m; g.add(t); L.push(t); });
  if (!L.length) return null; scene.add(g); return g; }
/* the top of the solid column over a buried thing (block cells: groundUnder only knows the street + static boxes) -- the beam + the spot go THERE */
function hbColTop(x, z, y0, top) { let y = groundUnder(x, z, top); for (let h = top; h > y0 - .5; h -= .25) if (wSolid(_pbA.set(x, h, z))) { let t = h; while (t < h + .3 && wSolid(_pbA.set(x, t + .05, z))) t += .05; return Math.max(y, t + .05); } return y; }
function hbPBDrop() { if (HBPB.twin) { scene.remove(HBPB.twin); HBPB.twin = null; } }
const _pbA = new THREE.Vector3(), _pbB = new THREE.Vector3(), _pbY = new THREE.Vector3(0, -1, 0);
function hbPBTick(dt) { const A = HBH.active, B = HB.bones, pointing = !!(A && A.pb);
  if (pointing) { A.bt += dt; const u = A.bt, flick = u < .12 ? u / .12 : (u > .32 && u < .44) || (u > .62 && u < .74) ? .05 : 1; HBPB.k = flick; HBPB.fade = 1; }   /* (snap, flick-flick, hold) */
  else { HBPB.fade = Math.max(0, HBPB.fade - dt / .6); HBPB.k = HBPB.fade; if (HBPB.k <= 0) hbPBDrop(); }
  const on = HBPB.k > .001 && HBPB.tgt; HBPB.cone.visible = HBPB.spot.visible = !!on; if (HB.beam) HB.beam.visible = HB.light && !on; if (!on) return;
  const E = B.eye.getWorldPosition(_pbA), T = HBPB.tgt, d = _pbB.subVectors(T, E), len = d.length(); HBPB.cone.position.copy(E); HBPB.cone.quaternion.setFromUnitVectors(_pbY, d.multiplyScalar(1 / Math.max(len, 1e-3))); HBPB.cone.scale.set(Math.max(.8, len * .2), len, Math.max(.8, len * .2));
  HBPB.cone.material.uniforms.uA.value = HBPB.k; HBPB.cone.material.uniforms.uT.value = HB.t;
  const gy = T.y - .04, pul = 1 + .12 * Math.sin(HB.t * 2.2); HBPB.spot.position.set(T.x, gy + .04, T.z); HBPB.spot.scale.set(3 * pul, 1, 3 * pul); HBPB.spot.material.opacity = Math.min(1, HBPB.k * (.85 + .3 * Math.sin(HB.t * 2.2)));
  if (HB.lit) HB.lit.visible = false;
  if (HBPB.twin) { for (const t of HBPB.twin.children) { t.userData.src.updateWorldMatrix(true, false); t.matrix.copy(t.userData.src.matrixWorld); t.matrixWorld.copy(t.matrix); } if (HBPB.xm) HBPB.xm.uniforms.uK.value = HBPB.k; } }
// ---- THE HINTS: he flies BETWEEN her and the camera (off to one side, never over her), turns to face HER, shows the icon on both screens (the BACK one
// faces the camera), the screen RIMS pulse cyan, a beep (an event); he points at it; holds HBH.hold s or until she puts the goggles on (= USED: that
// thing is never hinted again), then back to following. The same thing again only after HBH.again s. Switch: ROBOT HINTS.
const HBH = { on: (() => { try { return localStorage.getItem('santa.hbhint') !== '0'; } catch (e) { return true; } })(), r: 25, hold: 3, again: 30, active: null, scanT: 0, seen: new Map(), used: new Set(), n: 0 };
function hbHintTick(dt) { if (GF.kind !== 'flat') { HBH.active = null; return; } const A = HBH.active;
  if (A) { A.t -= dt; const gog = typeof GOG !== 'undefined' && GOG.on; if (gog) HBH.used.add(A.o); const there = A.pb && Math.hypot(player.pos.x - A.p.x, player.pos.z - A.p.z) < HBPB.near; if (there) HBH.used.add(A.o); if (A.pb) HBPB.tgt.set(A.p.x, A.top, A.p.z);
    if (A.t <= 0 || gog || there || !A.o.parent) { HBH.active = null; HBM.until = 0; HBM.pri = 0; return; }
    HBM.ptgt.copy(A.p); HBM.hasP = true; HB.face = 'hint_' + A.kind; HBM.face = HB.face; HBM.until = HB.t + .5; HBM.pri = 6; return; }
  if (!HBH.on || HB.dock || HBM.dazedT > 0 || (HBH.scanT -= dt) > 0) return; HBH.scanT = .5;
  for (const k in HB_HINTS) { const f = HB_HINTS[k].find(player); if (!f) continue; const pb = HBPB.on && !!HBPB.cone; HBH.active = { kind: k, p: f.p, o: f.o, t: pb ? HBPB.hold : HBH.hold, pb, bt: 0 };
    if (pb) { hbPBDrop(); HBH.active.top = hbColTop(f.p.x, f.p.z, f.p.y, f.p.y + 12); HBPB.tgt = (HBPB.tv = HBPB.tv || new THREE.Vector3()).set(f.p.x, HBH.active.top, f.p.z); HBPB.twin = hbPBTwin(f.o); } HBH.seen.set(f.o, HB.t); HBH.n++; HBM.insp = null;
    HBM.since = -9; HBM.until = 0; HBM.pri = 0; hbMood('hint_' + k, 6, HBH.hold, true); return; } }
// ---- the state face (every .25 s) + the inspect drift
function hbState(dt) { const P = player; if (HBM.dazedT > 0 || HBH.active) return; let nE = 0, best = 15 * 15; HBM.hasP = false;
  for (const G of golems) { if (!G.alive) continue; const gp = hbLoc(G.pos, _hbB), d = gp.distanceToSquared(HB.home); if (d < 30 * 30) nE++; if (d < best) { best = d; HBM.ptgt.set(gp.x, gp.y + 1, gp.z); HBM.hasP = true; } }
  if (typeof BOT !== 'undefined' && BOT.list) for (const B of BOT.list) { if (B.down) continue; const bp = hbLoc(B.pos, _hbB), d = bp.distanceToSquared(HB.home); if (d < 30 * 30) nE++; if (d < best) { best = d; HBM.ptgt.set(bp.x, bp.y + 1.1, bp.z); HBM.hasP = true; } }
  if (nE < HBM.nE) hbEvent('kill'); HBM.nE = nE;
  const mv = Math.hypot(P.vel.x, P.vel.z) > .6 || !P.grounded; HBM.idleT = mv ? 0 : HBM.idleT + .25;
  if (HBM.hasP) { hbMood('alert', 2, .8, true); HBM.insp = null; return; }   /* (beeps on the ONSET only: hbMood beeps on a change) */
  if (HBM.insp) { hbMood('curious', 1, .6, true); return; }
  if (HBM.idleT > 3.5) hbMood('thinking', 1, .6); else hbMood(HBM.idleT > 1.5 ? 'neutral' : 'happy', 0, .5);
  // the inspect: a crate / barrel / pickup near her, on screen, not one he looked at last
  if ((HBM.inspCd -= .25) <= 0 && !mv && GF.kind === 'flat') {   /* (the inspect / hints / point beam read world props: the flat world only) */ HBM.inspCd = rand(6, 10); let pick = null, pd = 7 * 7;
    const tryP = (x, y, z, o) => { if (o === HBM.lastInsp) return; const d = (x - P.pos.x) ** 2 + (z - P.pos.z) ** 2; if (d > pd || d < 1) return; _hbA.set(x, y, z).project(camera); if (Math.abs(_hbA.x) > .8 || Math.abs(_hbA.y) > .8 || _hbA.z > 1 || y - P.pos.y > 2.5 || hbOccl(_hbB.set(x, y + 1.2, z)) >= 0) return; pd = d; pick = o; HBM.ip = HBM.ip || new THREE.Vector3(); HBM.ip.set(x, y, z); };
    for (const R of PROPS) if (R.alive && R.c) tryP(R.c.x, R.c.y, R.c.z, R); for (const b of barrels) if (b.alive) tryP(b.pos.x, b.pos.y, b.pos.z, b); if (typeof drops !== 'undefined') for (const d of drops) tryP(d.m.position.x, d.m.position.y, d.m.position.z, d);
    if (pick) { HBM.insp = { o: pick, t: rand(2.6, 3.6) }; HBM.lastInsp = pick; } } }
/* (Dec 9) THE SUMMON (his: "a HUD button above the X-RAY goggles: press = she throws the summon puck, it unfolds, he rises out, then he follows; press again
   = he flies back to her, docks on her back and folds away"). HB.sum = summoned (the normal way now; the DEV switch HB.on stays for testing). He is
   loaded + pre-warmed at spawn, hidden (HB.pre), so the first press never hitches. The recall: HB.dock -- he flies to her back (a stiff spring), then a
   quick FOLD (arms in, he shrinks into her pack, a flash + clank) -- a simple version; the transform gets refined later. */
function hbSummoned(at) { HB.sum = true; HB.dock = false; HB.foldT = 0; if (at) { HB.home = at.clone(); } HB.vel = new THREE.Vector3(); hbMood('happy', 3, 1.4, true); hbSumUI(); }
function hbRecall() { if (!HB.sum || HB.dock) return; HB.dock = true; HB.foldT = 0; HBM.insp = null; hbSumUI(); try { sfxSet('ui', .5, .9, 1); } catch (e) {} }
function hbSumPress() { if (selecting) return; if (typeof PK !== 'undefined' && PK.play) return; if (HB.sum) { hbRecall(); return; } if (HB.on) return;   /* (the DEV switch has him out already) */
  if (typeof pkSummon === 'function' && pkSummon()) { hbSumUI(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (e) {} } }
function hbSumUI() { const b = document.getElementById('hbsum'); if (!b) return; const out = HBS.st === 'out' || HBS.st === 'sit' || HB.on; b.classList.toggle('on', out); b.classList.toggle('busy', hbBusy()); b.classList.toggle('sit', HBS.st === 'sit'); }
/* (Dec 12, his: "the helper button does NOTHING when tapped") THE HELPER BUTTON, redone. (The old tap threw the summon puck -- 3 s, often out of view: it
   read as nothing happening.) HBS: his state -- 'stowed' (no AI, no draws) / 'out' (following) / 'sit' (holding a spot) + the sequences:
   AWAY  stow1 fly to her side + down to the ground -> stow2 FOLD (arms tuck, body tilts down, shrinks to a puck, a blink, a soft fold) -> stow3 the puck
         zips into her (a puff) -> stowed.
   BACK  dep1 a puck pops out of her onto the ground -> dep2 UNFOLD (grows back with a little overshoot, arms out, tilts up) -> out, he rises into follow.
   TAP = away / back. HOLD = an icon fan round the button (slide + let go): BACKPACK (away / back), SIT TIGHT (hold here), ATTACK / PICK UP / DRIVE (greyed:
   placeholders, a shake). Remembered out / stowed between rounds (santa.hbout). */
const HBS = { st: (() => { try { return localStorage.getItem('santa.hbout') === '1' ? 'restore' : 'stowed'; } catch (e) { return 'stowed'; } })(), t: 0, k: 1, sitP: null, sitAfter: false,
  T: { s1: 1.4, s2: .65, s3: .3, d1: .38, d2: .75 }, a: new THREE.Vector3(), b: new THREE.Vector3() };
const hbBusy = () => /^(stow|dep)\d$/.test(HBS.st);   /* (stow1..3 / dep1..2 -- NOT 'stowed') */
function hbSave(out) { try { localStorage.setItem('santa.hbout', out ? '1' : '0'); } catch (e) {} }
function hbSide(out, y) { const P = player; _hbW.subVectors(camera.position, P.pos).setY(0); const d = _hbW.length() || 1; _hbW.multiplyScalar(1 / d); const sd = HB.side || 1;   /* beside her, the camera side a little */
  return out.set(P.pos.x + _hbW.z * 1.05 * sd + _hbW.x * .35, y, P.pos.z - _hbW.x * 1.05 * sd + _hbW.z * .35); }
function hbStow() { if (hbBusy() || HBS.st === 'stowed' || !HB.g) return; HBS.hand = HBS.mode === 'HAND'; if (HBS.hand) { HBA.tgt = 1; hbSfx('whirr', .3, .95, 1.05); } HBS.st = 'stow1'; HBS.t = 0; HBS.sitP = null; HBS.sitAfter = false; HBM.insp = null; if (typeof HBH !== 'undefined') HBH.active = null; HB.dock = false; HB.foldT = 0;
  try { sfxSet('ui', .45, .85, .9); } catch (e) {} hbSumUI(); }
function hbDeploy(sit) { if (hbBusy() || HBS.st !== 'stowed' || !HB.ready || !player) return; HBS.sitAfter = !!sit; HB.sum = true; HB.dock = false; HB.foldT = 0; HB.vel = new THREE.Vector3(); HBS.st = 'dep1'; HBS.t = 0; HBS.k = .2;
  HBS.a.set(player.pos.x, player.pos.y + 1.1, player.pos.z); HB.home = HBS.a.clone(); hbSide(HBS.b, 0); HBS.b.y = groundUnder(HBS.b.x, HBS.b.z, player.pos.y + 2) + .14; HB.yaw = player.yaw; hbSave(true);
  try { sfxSet('ui', .5, 1.15, 1.25); } catch (e) {} hbSumUI();
  HBS.hand = HBS.mode === 'HAND'; if (HBS.hand) { HBS.st = 'dep0'; HBS.k = .001; HBA.tgt = 1; HB.home.copy(HBA.palm); HB.yaw = player.yaw + Math.PI; hbSfx('whirr', .3, .95, 1.05); } }
/* (Dec 12, his "tap doesn't put him away") the old DEV switch (santa.hbdev, remembered) kept him out whatever the button did: the button owns him now --
   a DEV-out robot is adopted as a summoned one ('out'), so a tap / the backpack folds him away like any other time */
function hbAdopt() { if (!HB.on) return; HB.on = false; try { localStorage.setItem('santa.hbdev', '0'); } catch (e) {} if (HBS.st === 'stowed' || HBS.st === 'restore') { HBS.st = 'out'; HB.sum = true; } HBS.k = 1; }
try { if (localStorage.getItem('santa.hbdev') === '1' && !/[?&]sb=robot\b/.test(location.search)) { localStorage.setItem('santa.hbdev', '0'); hbSave(true); HB.on = false; HBS.st = 'restore'; } } catch (e) {}
function hbTap() { if (HB.on) { hbAdopt(); if (!HB.g || !HB.home) return; } if (HBS.st === 'restore') { HBS.st = 'stowed'; hbSave(false); hbSumUI(); return; } if (hbBusy()) return; if (HBS.st === 'stowed') hbDeploy(false); else hbStow(); }
function hbSitTight() { if (HB.on) hbAdopt(); if (hbBusy()) return; if (HBS.st === 'stowed') { hbDeploy(true); return; } if (HBS.st === 'sit') { HBS.st = 'out'; HBS.sitP = null; } else { HBS.st = 'sit'; HBS.sitP = HB.home.clone(); } hbMood('happy', 3, 1, true); hbSumUI(); }
const _ease = u => u * u * (3 - 2 * u);
/* the sequences: true while one owns his place (no follow) */
/* (Dec 12, his: "she should hold out her free hand -- whichever one isn't holding the gun -- in front of her, and that's where the robot transforms itself and then
   flies away from. When you put it away, same thing in reverse") THE HAND SUMMON (HELPER SUMMON: HAND, the default; OLD = the side-of-her fold of 1754).
   HBA = a posed layer on her FREE arm (not the gun hand: handBone()'s side; else the LEFT), after the clips + the aim layers (10_update, after the reload
   anim): two-bone IK (07b wrLimb) puts the hand in front of her chest (HBP, in her own arm lengths -- every hero), fingers forward, then the hand rolls so
   the PALM faces up. ~0.4 s up, held while he is at it, ~0.3 s down; the legs + the gun arm keep their clips (she can run + shoot). On a bike / the jet
   no arm: a palm point in front of her chest stands in.
   SUMMON: dep0 the hand comes up -> dep1 he blinks in, folded, ON the palm -> dep2 he unfolds in three clicked stages (not a scale pop), pinned to the
   palm -> dep3 the hand drops, he lifts off to his follow spot.  DISMISS: stow1 the hand comes up, he flies to it -> stow2 he folds in three stages at the
   palm -> stow3 a small cyan / pink blink-out at the palm (sparks, no balls / discs), the hand drops. */
const HBA = { k: 0, tgt: 0, side: 'Left', palm: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), live: false, err: 0 };
const HBP = { fwd: .74, out: -.06, up: -.2, pole: { down: 1, out: .7, back: .2 }, fing: { inn: .2, up: .1 }, tilt: .3 };
HBS.mode = (() => { try { return localStorage.getItem('santa.hbsum2') === 'OLD' ? 'OLD' : 'HAND'; } catch (e) { return 'HAND'; } })();
const _hbaA = new THREE.Vector3(), _hbaC = new THREE.Vector3(), _hbaH = new THREE.Vector3(), _hbaS = new THREE.Vector3(), _hbaO = new THREE.Vector3(), _hbaF = new THREE.Vector3(), _hbaT = new THREE.Vector3(), _hbaP = new THREE.Vector3(),
  _hbaI = new THREE.Vector3(), _hbaK = new THREE.Vector3(), _hbaM = new THREE.Vector3(), _hbaN = new THREE.Vector3(), _hbaQ = new THREE.Quaternion(), _hbaW = new THREE.Quaternion(), _hbaUp = new THREE.Vector3(0, 1, 0), _hbaUw = new THREE.Vector3();
function hbArmBones() { const rc = RECS[charId]; if (!rc) return null; if (rc.hbaB !== undefined) return rc.hbaB; const B = {};
  rc.scene.traverse(o => { if (!o.isBone) return; const m = /(Spine2|(Left|Right)(Arm|ForeArm|Hand|HandMiddle1|HandIndex1|HandPinky1))$/.exec(o.name); if (m && !B[m[1]]) B[m[1]] = o; });
  return rc.hbaB = B.Spine2 && ['Left', 'Right'].every(s => B[s + 'Arm'] && B[s + 'ForeArm'] && B[s + 'Hand'] && B[s + 'HandMiddle1']) ? B : null; }
function hbArmPose(dt) { if (!player) return; dt *= HBS.slow || 1; const P = player; HBA.k = HBA.tgt ? Math.min(1, HBA.k + dt / .4) : Math.max(0, HBA.k - dt / .3); HBA.live = false;
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), veh = (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof JETV !== 'undefined' && JETV.ride), B = !veh && !selecting && model ? hbArmBones() : null;
  if (!B) { HBA.palm.set(P.pos.x + fx * .55, P.pos.y + 1.2, P.pos.z + fz * .55); HBA.n.set(0, 1, 0); return; }
  { const hb = typeof handBone === 'function' && handBone(); HBA.side = hb && /left/i.test(hb.name) ? 'Right' : 'Left'; }
  const s = HBA.side, up = B[s + 'Arm'], mid = B[s + 'ForeArm'], hand = B[s + 'Hand'], m1 = B[s + 'HandMiddle1'], e = HBA.k * HBA.k * (3 - 2 * HBA.k);
  if (e > .001) { model.updateMatrixWorld(true); up.getWorldPosition(_hbaA); mid.getWorldPosition(_hbaC); hand.getWorldPosition(_hbaH); const L = _hbaA.distanceTo(_hbaC) + _hbaC.distanceTo(_hbaH);
    B.Spine2.getWorldPosition(_hbaS); _hbaO.copy(_hbaA).sub(_hbaS); _wrIkD(_hbaUw.set(0, 1, 0), _hbaUp); _hbaO.addScaledVector(_hbaUp, -_hbaO.dot(_hbaUp)).normalize(); _wrIkD(_hbaF.set(fx, 0, fz), _hbaF); _wrIkD(_hbaUw.set(0, 1, 0), _hbaUp);   /* (her local frame -> the world: the bones are posed in the world) */
    _hbaT.copy(_hbaA).addScaledVector(_hbaF, HBP.fwd * L).addScaledVector(_hbaO, HBP.out * L).addScaledVector(_hbaUp, HBP.up * L);
    _hbaP.set(0, -HBP.pole.down, 0).addScaledVector(_hbaO, HBP.pole.out).addScaledVector(_hbaF, -HBP.pole.back).normalize();
    wrLimb(up, mid, hand, _hbaT, _hbaP, e);
    wrAim(hand, m1, _hbaP.copy(_hbaF).addScaledVector(_hbaO, -HBP.fing.inn).addScaledVector(_hbaUp, HBP.fing.up).normalize(), e);
    const ix = B[s + 'HandIndex1'], pk = B[s + 'HandPinky1'];   /* the roll: the palm's normal (left: -(index - pinky) x fingers) turned to face up (+ a little forward) */
    if (ix && pk) { ix.getWorldPosition(_hbaI); pk.getWorldPosition(_hbaK); hand.getWorldPosition(_hbaH); m1.getWorldPosition(_hbaM); const ax = _hbaM.sub(_hbaH).normalize();
      _hbaN.copy(_hbaI.sub(_hbaK)).cross(ax).multiplyScalar(s === 'Left' ? -1 : 1); _hbaN.addScaledVector(ax, -_hbaN.dot(ax)).normalize();
      _hbaT.copy(_hbaUp).addScaledVector(_hbaF, HBP.tilt); _hbaT.addScaledVector(ax, -_hbaT.dot(ax)).normalize();
      const ang = Math.atan2(_hbaK.copy(_hbaN).cross(_hbaT).dot(ax), _hbaN.dot(_hbaT)); _hbaQ.setFromAxisAngle(ax, ang * e);
      hand.getWorldQuaternion(_hbaW); const pq = hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); hand.quaternion.copy(pq.multiply(_hbaQ.multiply(_hbaW))); hand.updateMatrixWorld(true); } }
  hand.getWorldPosition(_hbaH); m1.getWorldPosition(_hbaM); const ix = B[s + 'HandIndex1'], pk = B[s + 'HandPinky1'];
  if (ix && pk) { ix.getWorldPosition(_hbaI); pk.getWorldPosition(_hbaK); const ax = _hbaC.subVectors(_hbaM, _hbaH).normalize(); HBA.n.copy(_hbaI.sub(_hbaK)).cross(ax).multiplyScalar(s === 'Left' ? -1 : 1).normalize(); } else HBA.n.set(0, 1, 0);
  HBA.palm.copy(_hbaH).lerp(_hbaM, .55).addScaledVector(HBA.n, .03); HBA.live = e > .9;
  if (GF.kind !== 'flat' && !GF.pose) { GFROOT.updateWorldMatrix(true, false); GFROOT.worldToLocal(HBA.palm); HBA.n.applyQuaternion(_hbaW.setFromRotationMatrix(GFROOT.matrixWorld).invert()); }   /* (the world -> her frame, where he lives) */
  if (HBA.n.y < .3) HBA.n.lerp(_hbaUw.set(0, 1, 0), .5).normalize(); }   /* (a palm that is not up yet: he sits ON it, never under) */
/* his spot over the palm at fold k (.2 folded .. 1 open): sitting on it folded, a little out in front of it opened (he never stands in her) */
function hbPalmSpot(out, k) { const u = Math.max(0, Math.min(1, (k - .2) / .8)); return out.copy(HBA.palm).addScaledVector(HBA.n, .01 + .05 * u).add(_hbW.set(Math.sin(player.yaw), 0, Math.cos(player.yaw)).multiplyScalar(.26 * u)); }
/* three mechanical stages, each a quick snap with a click: the fold (dir -1) or the unfold (+1) at u in 0..1 -> k */
function hbStages(u, dir) { const n = 3, i = Math.min(n - 1, Math.floor(u * n)), v = Math.min(1, (u * n - i) / .55), c1 = 1.7, sn = v >= 1 ? 1 : 1 + (c1 + 1) * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
  if (HBS.stg !== i) { HBS.stg = i; hbSfx('click', .32, .9 + .1 * i, 1 + .1 * i); } const f = (i + sn) / n; return dir > 0 ? .2 + .8 * f : 1 - .8 * f; }
function hbSeqHand(dt) { const P = player, T = HBS.HT; HB.yaw = damp(HB.yaw, P.yaw + Math.PI, 6, dt); HBS.palm = true;
  if (HBS.st === 'dep0') { HBS.k = .001; HB.home.copy(HBA.palm); HB.flick = 0; if (HBS.t > T.d0 && (HBA.live || HBS.t > T.d0 + .3)) { HBS.st = 'dep1'; HBS.t = 0; HBS.stg = -1; hbSfx('click', .35, 1.2, 1.3); hbBlink(HBA.palm, 6); } return true; }
  if (HBS.st === 'dep1') { const u = Math.min(1, HBS.t / T.d1); HBS.k = .001 + .199 * _ease(u); HBM.tilt.x = .55; hbPalmSpot(HB.home, HBS.k); HB.flick = Math.sin(HBS.t * 40) > 0 ? 1.8 : 0;
    if (u >= 1) { HBS.st = 'dep2'; HBS.t = 0; HBS.stg = -1; HB.flick = 0; } return true; }
  if (HBS.st === 'dep2') { const u = Math.min(1, HBS.t / T.d2); HBS.k = hbStages(u, 1); HBM.tilt.x = .55 * (1 - (HBS.k - .2) / .8); hbPalmSpot(HB.home, HBS.k);
    if (u >= 1) { HBS.st = 'dep3'; HBS.t = 0; HBS.k = 1; HBA.tgt = 0; HBS.a.copy(HB.home); hbSfx('whirrDn', .25, 1.1, 1.2); } return true; }
  if (HBS.st === 'dep3') { HBS.palm = false; const u = Math.min(1, HBS.t / T.d3), e = _ease(u); hbSide(HBS.b, P.pos.y + 1.35); HB.home.lerpVectors(HBS.a, HBS.b, e); HB.home.y += Math.sin(u * Math.PI) * .3; HBM.tilt.set(0, 0, 0);
    HB.yaw = damp(HB.yaw, P.yaw, 4 * u, dt);
    if (u >= 1) { HBS.st = HBS.sitAfter ? 'sit' : 'out'; if (HBS.sitAfter) HBS.sitP = HB.home.clone(); HBS.sitAfter = false; HBS.hand = false; HB.vel = new THREE.Vector3(); hbMood('happy', 3, 1.4, true); hbSumUI(); } return true; }
  if (HBS.st === 'stow1') { HBS.palm = false; HBA.tgt = 1; hbPalmSpot(HBS.b, 1); const d = HB.home.distanceTo(HBS.b); HB.home.lerp(HBS.b, 1 - Math.exp(-(HBA.live ? 9 : 5) * dt));
    if ((HBA.live && d < .06) || HBS.t > T.s1) { HBS.st = 'stow2'; HBS.t = 0; HBS.stg = -1; HBM.spin.set(0, 0, 0); } return true; }
  if (HBS.st === 'stow2') { if (HBS.pin != null) HBS.t = HBS.pin * T.s2; const u = Math.min(1, HBS.t / T.s2); HBS.k = hbStages(u, -1); HBM.tilt.x = .55 * (1 - (HBS.k - .2) / .8); HBM.spin.set(0, 0, 0); hbPalmSpot(HB.home, HBS.k);
    if (u >= 1) { HBS.st = 'stow3'; HBS.t = 0; hbSfx('whirrDn', .3, 1.3, 1.4); } return true; }
  if (HBS.st === 'stow3') { const u = Math.min(1, HBS.t / T.s3); HBS.k = .2 * (1 - u * u) + .001; hbPalmSpot(HB.home, .2); HB.flick = Math.sin(HBS.t * 46) > 0 ? 2 : 0;
    if (u >= 1) { hbBlink(HBA.palm, 10); HBA.tgt = 0; HBS.hand = false; HBS.palm = false; HB.flick = 0;
      HB.sum = false; HBS.st = 'stowed'; HBS.k = 1; HBM.tilt.set(0, 0, 0); HB.home = null; HB.vel = null; HB.g.visible = false; HB.pool.visible = false; HB.lit.visible = false; hbSave(false); hbSumUI(); hbSfx('click', .3, .7, .75); }
    return true; }
  return false; }
HBS.HT = { d0: .38, d1: .22, d2: .95, d3: .6, s1: 1.8, s2: .95, s3: .32 };
/* the blink at the palm: a few tiny cyan + pink sparks (no ball, no disc) */
function hbBlink(p, n) { for (let q = 0; q < n; q++) hbSpark(p, _hbA.set(rand(-1, 1), rand(.2, 1.4), rand(-1, 1)), rand(.12, .26), rand(.04, .08), q, q % 2 ? [2, .5, 1.5] : [.5, 1.7, 2.1], { drag: 4 }); }
function hbSeqTick(dt) { const P = player, T = HBS.T; dt *= HBS.slow || 1; /* (debug: a slowed sequence for frame strips) */ HBS.t += dt; if (HBS.hand) return hbSeqHand(dt); HBS.palm = false;
  if (HBS.st === 'stow1') { hbSide(HBS.b, 0); HBS.b.y = groundUnder(HBS.b.x, HBS.b.z, P.pos.y + 2) + .3; HB.home.lerp(HBS.b, 1 - Math.exp(-7 * dt)); HB.yaw = damp(HB.yaw, P.yaw, 5, dt);
    if (HB.home.distanceTo(HBS.b) < .2 || HBS.t > T.s1) { HBS.st = 'stow2'; HBS.t = 0; HBS.a.copy(HB.home); try { sfxSet('clang', .25, 1.6, 1.8); } catch (e) {} } return true; }
  if (HBS.st === 'stow2') { if (HBS.pin != null) HBS.t = HBS.pin * T.s2; /* (debug: hold the fold for a frame) */ const u = Math.min(1, HBS.t / T.s2), e = _ease(u); HB.home.y = HBS.a.y - .16 * e; HBS.k = 1 - .8 * e; HBM.tilt.x = .55 * e; HBM.spin.set(0, 0, 0); HB.flick = u > .5 && Math.sin(HBS.t * 34) > 0 ? 1.6 : 0;
    if (u >= 1) { HBS.st = 'stow3'; HBS.t = 0; HBS.a.copy(HB.home); try { sfxSet('ui', .4, .7, .75); } catch (e) {} } return true; }
  if (HBS.st === 'stow3') { const u = Math.min(1, HBS.t / T.s3), e = u * u; HB.home.lerpVectors(HBS.a, _hbT.set(P.pos.x, P.pos.y + 1.05, P.pos.z), e); HB.home.y += Math.sin(u * Math.PI) * .25; HBS.k = .2 * (1 - e * .9); HB.flick = 0;
    if (u >= 1) { const c = new THREE.Vector3(P.pos.x, P.pos.y + 1.05, P.pos.z); for (let q = 0; q < 10; q++) hbSpark(c, _hbA.set(rand(-2, 2), rand(0, 2.5), rand(-2, 2)), rand(.1, .22), rand(.2, .4), q, [.5, 1.6, 2], { drag: 3 });
      HB.sum = false; HBS.st = 'stowed'; HBS.k = 1; HBM.tilt.set(0, 0, 0); HB.home = null; HB.vel = null; HB.g.visible = false; HB.pool.visible = false; HB.lit.visible = false; hbSave(false); hbSumUI(); try { sfxSet('ui', .35, 1.4, 1.5); } catch (e) {} }
    return true; }
  if (HBS.st === 'dep1') { const u = Math.min(1, HBS.t / T.d1); HB.home.lerpVectors(HBS.a, HBS.b, u); HB.home.y += Math.sin(u * Math.PI) * .55; HBS.k = .2; HBM.tilt.x = .55; HB.flick = Math.sin(HBS.t * 34) > 0 ? 1.6 : 0;
    if (u >= 1) { HBS.st = 'dep2'; HBS.t = 0; HBS.a.copy(HB.home); try { sfxSet('clang', .25, 1.3, 1.45); } catch (e) {} } return true; }
  if (HBS.st === 'dep2') { const u = Math.min(1, HBS.t / T.d2), c1 = 1.5, e = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); HBS.k = .2 + .8 * e; HBM.tilt.x = .55 * (1 - _ease(u)); HB.home.y = HBS.a.y + .5 * _ease(u); HB.flick = 0;
    if (u >= 1) { HBS.k = 1; HBM.tilt.set(0, 0, 0); HBS.st = HBS.sitAfter ? 'sit' : 'out'; if (HBS.sitAfter) HBS.sitP = HB.home.clone(); HBS.sitAfter = false; HB.vel = new THREE.Vector3(); hbMood('happy', 3, 1.4, true); hbSumUI(); } return true; }
  return false; }
/* (Dec 13) THE GRAVITY FRAME: hbTick runs in her LOCAL frame (10_update: before gravOut, GF.local on), so every 'up' in here (his hover, follow,
   facing, the fold, the palm) is HER up -- on any cube face, blended round an edge by the field's own frame. When her frame turns (a face / an edge:
   GF.Qd, GF.hs) her local coordinates are re-expressed, so his stored points are carried across the same way (old local -> world -> new local). */
const hbLoc = (v, out) => GF.local ? gfL(v, out) : out.copy(v);   /* a world point -> her frame */
const hbWld = (v, out) => GF.local ? gfW(v, out) : out.copy(v);   /* her frame -> the world (sparks live in the world) */
const _hbGQ = new THREE.Quaternion(), _hbGQi = new THREE.Quaternion(), _hbGC = new THREE.Vector3(); let _hbGH = null;
function hbFrameCarry() { if (GF.kind === 'flat') { _hbGH = null; return; } const h = gfH(), c = gfC();
  if (_hbGH !== null && (Math.abs(_hbGQ.dot(GF.Qd)) < 1 - 1e-9 || Math.abs(h - _hbGH) > 1e-6 || !_hbGC.equals(c))) { _hbGQi.copy(GF.Qd).invert();
    const mv = v => { if (!v) return; v.y += _hbGH; v.applyQuaternion(_hbGQ).add(_hbGC); gfL(v, v); }, dv = v => { if (v) v.applyQuaternion(_hbGQ).applyQuaternion(_hbGQi); };
    mv(HB.home); mv(HBS.sitP); if (hbBusy()) { mv(HBS.a); mv(HBS.b); } dv(HB.vel); }
  _hbGQ.copy(GF.Qd); _hbGH = h; _hbGC.copy(c); }
function hbSpark(p, v, a, b, c, col, o) { try { spark(hbWld(p, new THREE.Vector3()), GF.local ? v.clone().applyQuaternion(GF.Qd) : v, a, b, c, col, o); } catch (e) {} }
function hbTick(dt) { hbFrameCarry(); const X = HB.ext; if (HBS.st === 'restore' && HB.ready && player && !selecting) { HBS.st = 'stowed'; hbDeploy(false); }   /* (remembered: out last round) */
  if (!HB.on && !X && !HB.sum) { if (!HB.g) { if (HB.pre && model && player && !selecting) hbBuild(); return; } if (!HB.ready) { if (HB.warm > 0 && HB.warm < 4) hbWarmStep(); return; }   /* (the pre-warm, hidden) */
    HB.g.visible = false; if (HB.pool) { HB.pool.visible = false; HB.lit.visible = false; } return; } if (selecting) return;
  if (!HB.g) { if (model && player) hbBuild(); return; } if (!HB.ready) { if (HB.warm > 0 && HB.warm < 4) hbWarmStep(); return; }
  const t = (HB.t += dt); if (X) { HB.home = X.home; HB.yaw = X.yaw ?? HB.yaw; } else if (hbBusy() && hbSeqTick(dt)) {} else if (HBS.st === 'sit' && HBS.sitP) { HB.home.lerp(HBS.sitP, 1 - Math.exp(-4 * dt)); HB.yaw = damp(HB.yaw, Math.atan2(player.pos.x - HB.home.x, player.pos.z - HB.home.z), 3, dt); } else if (HB.follow) hbFollow(dt); else if (!HB.home) hbPlace(); if (!HB.home) return;
  const vis = X ? X.vis !== false : true; HB.g.visible = vis; HB.pool.visible = vis; HB.lit.visible = vis && HB.light; if (!vis) return;
  // (pass 3) the mood (her / the world, 4 x a second), the dazed timer, the knock's tumble (a damped spring back upright on his thruster), the gestures
  if (HB.dock) { const d = HB.home.distanceTo(_hbA.set(player.pos.x, player.pos.y + 1.25, player.pos.z)); if (d < .9 || HB.foldT > 0) HB.foldT += dt / .42; HB.face = 'happy';
    if (HB.foldT >= 1) { HB.sum = false; HB.dock = false; HB.foldT = 0; HB.home = null; HB.vel = null; HB.g.visible = false; HB.pool.visible = false; HB.lit.visible = false; try { sfxSet('clang', .45, 1.2, 1.35); } catch (e) {} hbSumUI(); return; } }
  { const f = HB.foldT, e = f * f * (3 - 2 * f); HB.g.scale.setScalar(HB.scale * (1 - .92 * e) * HBS.k); } if (!X) hbHintTick(dt); if (HBPB.cone) hbPBTick(dt); if (!X && (HBM.stT -= dt) <= 0) { HBM.stT = .25; hbState(dt); } if (HBM.dazedT > 0) HBM.dazedT -= dt;
  if (!HBM.init) { HBM.init = true; hbGestureTargets(HB.face, t, HBM.gx); } if (HB.dock || HBS.st === 'dep0' || HBS.st === 'stow2' || HBS.st === 'stow3' || HBS.st === 'dep1' || (HBS.st === 'dep2' && HBS.t < HBS.T.d2 * .45)) HB.face = 'scared'; hbGestureStep(dt);   /* (the fold: arms + claws tucked in) */ const GX = HBM.gx;   /* (the fold: the cower pose = arms + claws pulled in) */
  { const S = HBM.spin, T = HBM.tilt; S.x += (-38 * T.x - 5 * S.x) * Math.min(dt, .05); S.z += (-38 * T.z - 5 * S.z) * Math.min(dt, .05); T.x += S.x * dt; T.z += S.z * dt; HB.yaw += S.y * dt; S.y *= Math.exp(-2 * dt); }
  // the hover: a bob + a lazy sway, facing its yaw
  HBS.bobK = damp(HBS.bobK ?? 1, HBS.palm ? 0 : 1, 6, dt); const bob = Math.sin(t * 1.6) * .07 * HBS.bobK, B = HB.bones; HB.g.position.set(HB.home.x, HB.home.y + bob + (X ? X.dy || 0 : 0) + GX[14], HB.home.z); HB.g.rotation.set(Math.sin(t * .9 + 1) * .04 + HBM.tilt.x, HB.yaw + Math.sin(t * .37) * .12, Math.sin(t * .7) * .05 + HBM.tilt.z);
  /* (Dec 9 fix, his: "forearms bend the wrong way") the arm bones rest along +-x with identity frames, the robot faces +z: a +y turn swings +x toward -z,
     so for the L arm (+x, sg -1) FORWARD is a -y turn = sg * (+); it was sg * (-) = the elbows bent backward. (1453's pose still read wrong on his phone: the upper arm hung 60 deg and the forearm swung forward.) NOW HIS SHEET'S POSE: the upper arm OUT with a small droop, the forearm hanging DOWN from the elbow (+ a little forward), the claws under it. The
     forearm's pivot is now the ELBOW (the GLB rebuilt: his FBX forearm origin sat at its wrist end, so it swung off the upper arm). */
  // the arms: hang (the T-pose's arms down), float with a lag behind the bob; the forearms forward + in; the claws open / close
  for (const s of ['L', 'R']) { const sg = s === 'L' ? -1 : 1, lag = Math.sin(t * 1.6 - .7 + (s === 'L' ? 0 : .4)) * .09, o = s === 'L' ? 0 : 6;   /* (pass 3: the gesture springs drive them; the base = his sheet's pose) */
    const Lm = HB_ARM.lim, sw = clamp(GX[o], Lm[0][0], Lm[0][1]), dn = clamp(GX[o + 1] + lag * .4, Lm[1][0], Lm[1][1]), fl = clamp(GX[o + 2] + lag * .5, Lm[2][0], Lm[2][1]), tw = clamp(GX[o + 3], Lm[3][0], Lm[3][1]);
    hbRot('arm_' + s, 0, sg * sw, sg * dn);   /* the shoulder: droop + forward swing, both clamped (a front / side cone) */
    { const b = B['fore_' + s]; b.quaternion.copy(HB.rest[b.name].q).multiply(_hbQ.setFromAxisAngle(_hbV.set(0, 1, 0), sg * fl)).multiply(_hbQ2.setFromAxisAngle(_hbV.set(1, 0, 0), sg * tw)); }   /* the ELBOW: a hinge on its own Y, forward only (0.15..2.1 rad); then the forearm's twist about its own X */ hbRot('hand_' + s, 0, 0, sg * clamp(GX[o + 4], HB_ARM.lim[4][0], HB_ARM.lim[4][1]));
    const open = clamp(GX[o + 5], 0, 1) * .6; for (let i = 0; i < 3; i++) { const f = B['fing_' + s + '_' + i], r = HB.rest[f.name]; f.quaternion.copy(r.q).multiply(_hbQ.setFromAxisAngle(f.userData.ax, -open + .2)); } }
  // the head: looks around now and then (eased) -- or, following, at a robot / her; the antenna lags the bob
  const L = HB.look; if ((L.t -= dt) <= 0) { L.t = rand(2.2, 5); L.ty = Math.random() < .3 ? 0 : rand(-.9, .9); L.tp = rand(-.25, .18); }
  L.y = damp(L.y, L.ty, 3.2, dt); L.p = damp(L.p, L.tp, 3.2, dt); hbRot('head', L.p + GX[13], L.y, GX[12]); hbRot('antenna', Math.sin(t * 1.6 - 1.3) * .08, 0, Math.sin(t * 1.1 - 1.6) * .1);
  // glow: brighter at night; the shimmer + the ground ring
  /* the glow: the heroes' own (their night ramp is in the shader); here only his two live touches on its keys -- ALERT / WARNING tint the cyan key RED,
     and the 05x puck's materialise flicker (HB.flick) multiplies every key */
  if (HB.rimMat) { const on = !!HBH.active; HB.rimMat.opacity = on ? 1.3 * (.55 + .45 * Math.sin(HB.t * 9)) : 0; for (const r of HB.rims) r.visible = on; }   /* (a hint: the screen rims pulse cyan) */
  if (HB.hg) { const red = HB.face === 'alert' || HB.face === 'warning'; HBM.red = damp(HBM.red || 0, red ? 1 : 0, 6, dt); const fk = 1 + (HB.flick || 0), K = HB.hg.uHGK.value, Pp = HB.hg.uHGP.value;
    const gk = fk * HB.glowGain; K[0].set(1, .22, .28, HB_GLOW[0].k * gk); Pp[0].z = .85 * HBM.red; K[1].w = HB_GLOW[1].k * gk; K[2].w = HB_GLOW[2].k * gk; HB.rimU.value = HB.rimK; }
  for (const m of HB.shim) m.material.uniforms.uT.value = t;
  if ((HB_ANIM.has(HB.face) || HB.face.startsWith('hint_')) && (HB.faceT = (HB.faceT || 0) - dt) <= 0) { HB.faceT = .125; hbFaceStrip(t); }   /* the animated faces, ~8 Hz, the strip only */
  HB.g.updateMatrixWorld(true); const rp = B.root.getWorldPosition(_hbV); let hgt; if (typeof hsurfAt === 'function' && SURFD.on) { hgt = Math.max(.2, hsurfAt(rp, _hsfP, _hsfN)); alignDecal(HB.pool, _hsfP, _hsfN, .03); } else { const gy = groundUnder(rp.x, rp.z, rp.y); HB.pool.position.set(rp.x, gy + .03, rp.z); HB.pool.quaternion.identity(); hgt = Math.max(.2, rp.y - gy); } /* (1702) on the surface under him (the bowl / a wall) */ HB.pool.scale.setScalar(.7 + hgt * .35); HB.pool.material.opacity = clamp(1.1 - hgt * .35, .15, .9) * (.75 + .25 * Math.sin(t * 9));
  // the head light's pool: where the eye's cone meets the ground (stretched along it, fading with range)
  if (HBPB.k > .001 && HBPB.tgt) HB.lit.visible = false; else if (HB.light) { const E = B.eye.getWorldPosition(_hbT), A = HB.aim.getWorldPosition(_hbW).sub(E); let ok = A.y < -.05;
    if (ok) { let g = groundUnder(E.x, E.z, E.y), k = (g - E.y) / A.y; const hx = E.x + A.x * k, hz = E.z + A.z * k; g = groundUnder(hx, hz, E.y); k = (g - E.y) / A.y; ok = k > 0 && k < 3.2;
      if (ok) { const d = A.length() * k, hor = Math.hypot(A.x, A.z) || 1, str = clamp(A.length() / Math.max(.2, -A.y), 1, 2.6); if (typeof hsurfN === 'function' && SURFD.on) alignDecal(HB.lit, _hsfP.set(E.x + A.x * k, g, E.z + A.z * k), hsurfN(E.x + A.x * k, g, E.z + A.z * k, _hsfN), .035, Math.atan2(A.x, A.z)); else { HB.lit.position.set(E.x + A.x * k, g + .035, E.z + A.z * k); HB.lit.rotation.set(0, Math.atan2(A.x, A.z), 0); }
        const w = .55 + d * .32; HB.lit.scale.set(w, 1, w * str); HB.lit.material.opacity = clamp(1.25 - d * .16, .2, 1) * (.75 + .25 * (TIME.f || 0)); } }
    HB.lit.visible = ok; } }
// ---- THE SUMMON BUTTON: in the left column, directly above the X-RAY goggles (05s PEZ places it in every layout; its style follows that column)
{ const b = document.createElement('div'); b.id = 'hbsum'; b.setAttribute('aria-label', 'summon robot');
  b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="10" rx="2.5"/><rect x="10.6" y="3" width="2.8" height="4" rx="1"/><circle cx="12" cy="2.6" r="1.4"/><path d="M8.6 12.6c.8-1.2 1.8-1.2 2.4 0M13 12.6c.8-1.2 1.8-1.2 2.4 0" fill="none" stroke="#0b1220" stroke-width="1.5" stroke-linecap="round"/><path d="M3 10v4M21 10v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 19h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  Object.assign(b.style, { position: 'fixed', left: 'calc(env(safe-area-inset-left) + 14px)', bottom: 'calc(env(safe-area-inset-bottom) + 34%)', zIndex: 6, width: '48px', height: '40px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'rgba(10,14,10,.22)', border: '1px solid rgba(255,255,255,.22)', touchAction: 'none', opacity: 'var(--hudop, .85)', color: 'rgba(255,255,255,.6)', boxShadow: '0 2px 0 rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12)' });
  const st = document.createElement('style'); st.textContent = '#hbsum svg { width: 24px; height: 24px; fill: rgba(255,255,255,.6); } #hbsum.on { background: rgba(54,244,255,.28) !important; border-color: rgba(54,244,255,.8) !important; color: #bff; } #hbsum.on svg { fill: #bff; } #hbsum.busy { opacity: .45 !important; } body.selecting #hbsum { display: none !important; }'
    + ' body.lhud #hbsum { width: 50px !important; height: 50px !important; border-radius: 25px !important; border: 1px solid rgba(255,255,255,.3) !important; } body.pezland #hbsum { width: 40px !important; height: 34px !important; border-radius: 17px !important; } body.pezland #hbsum svg { width: 20px; height: 20px; }';
  document.head.appendChild(st); document.body.appendChild(b);
  /* TAP (released before HM.hold s, not slid off) = away / back; HOLD = the icon fan (05g's pistol-type fan: a fill ring, chips round it toward the
     screen centre, slide onto one + let go; let go on nothing = cancel) */
  const HM = { hold: .4, move: 16, p: null, open: false, sel: null, chips: [] };
  const IC = { pack: '<path d="M8 6V4.5a4 4 0 0 1 8 0V6"/><rect x="5" y="6" width="14" height="15" rx="3"/><rect x="8" y="12" width="8" height="5" rx="1.2" fill="#0b1220"/>',
    sit: '<path d="M12 2a6 6 0 0 1 6 6c0 4.6-6 12-6 12S6 12.6 6 8a6 6 0 0 1 6-6z"/><circle cx="12" cy="8" r="2.3" fill="#0b1220"/><rect x="5" y="21" width="14" height="1.8" rx=".9"/>',
    attack: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.2"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" stroke="currentColor" stroke-width="2"/>',
    pick: '<path d="M7 3v8l-3 4v5h5v-4l3-3 3 3v4h5v-5l-3-4V3h-3v7h-4V3z"/>',
    drive: '<rect x="2.5" y="8" width="19" height="10" rx="5"/><circle cx="7.5" cy="13" r="1.6" fill="#0b1220"/><circle cx="16.5" cy="11.3" r="1.2" fill="#0b1220"/><circle cx="18.6" cy="13.6" r="1.2" fill="#0b1220"/>' };
  const KINDS = [['pack', 1], ['sit', 1], ['attack', 0], ['pick', 0], ['drive', 0]];
  const ring = document.createElement('div'); ring.style.cssText = 'position:fixed;z-index:40;pointer-events:none;display:none;width:60px;height:60px';
  ring.innerHTML = '<svg width="60" height="60" viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle class="f" cx="30" cy="30" r="26" fill="none" stroke="#36f4ff" stroke-width="4" stroke-linecap="round" stroke-dasharray="163.4" stroke-dashoffset="163.4" transform="rotate(-90 30 30)"/></svg>';
  document.body.appendChild(ring); const rf = ring.querySelector('.f');
  const menu = document.createElement('div'); menu.id = 'hbmenu'; menu.style.cssText = 'position:fixed;inset:0;z-index:41;pointer-events:none;display:none'; document.body.appendChild(menu);
  for (const [k, live] of KINDS) { const c = document.createElement('div'); c.dataset.k = k; c.dataset.live = live;
    c.style.cssText = 'position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .08s;'
      + (live ? 'background:rgba(10,14,22,.92);border:2px solid #36f4ff;color:#bff;' : 'background:rgba(20,20,26,.8);border:2px solid rgba(255,255,255,.22);color:rgba(255,255,255,.3);');
    c.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">' + IC[k] + '</svg>'; menu.appendChild(c); HM.chips.push(c); }
  const close = () => { HM.p = null; HM.open = false; HM.sel = null; ring.style.display = 'none'; menu.style.display = 'none'; };
  /* (Dec 12, his frame: the fan spilled over the core bar + the jet) the fan opens UPWARD into clear space: an arc above the button, leaning toward the
     screen's middle; a chip that would sit on any other HUD control (or off screen) steps further out along its ray (up to 3x), never over a button */
  const busyAt = (x, y) => { for (const [ox, oy] of [[0, 0], [-26, -26], [26, -26], [-26, 26], [26, 26]]) for (const el of document.elementsFromPoint(x + ox, y + oy)) {
      if (el === b || b.contains(el) || el === document.body || el === document.documentElement || el.tagName === 'CANVAS') continue; const r = el.getBoundingClientRect();
      if (r.width * r.height > innerWidth * innerHeight * .3) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; return el; } return null; };
  function openMenu() { HM.open = true; ring.style.display = 'none'; const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, n = HM.chips.length;
    const lean = Math.max(-.45, Math.min(.45, (innerWidth / 2 - cx) / innerWidth * 1.6)), a0 = -Math.PI / 2 + lean, R0 = 150, step = .4;   /* (chips ~60 px apart: never on each other) */ HM.hits = [];
    HM.chips.forEach((c, i) => { const a = a0 + (i - (n - 1) / 2) * step; let x, y, R = R0;
      for (; R <= R0 * 2.2; R += 14) { x = cx + Math.cos(a) * R; y = cy + Math.sin(a) * R; if (x < 34 || x > innerWidth - 34 || y < 34) { x = Math.min(innerWidth - 34, Math.max(34, x)); y = Math.max(34, y); }
        const hit = busyAt(x, y); if (!hit) break; if (R + 14 > R0 * 2.2) HM.hits.push(c.dataset.k + ':' + (hit.id || hit.className || hit.tagName)); }
      c.style.left = x + 'px'; c.style.top = y + 'px'; const on = (c.dataset.k === 'sit' && HBS.st === 'sit') || (c.dataset.k === 'pack' && HBS.st === 'stowed'); c.style.transform = 'scale(1)'; c.style.boxShadow = on ? '0 0 0 3px rgba(54,244,255,.35)' : 'none'; });
    menu.style.display = ''; try { sfxSet('ui', .6, 1.3, 1.4); } catch (e) {} try { haptic(12); } catch (e) {} }
  function hover(x, y) { let best = null, bd = 42 * 42; for (const c of HM.chips) { const dx = parseFloat(c.style.left) - x, dy = parseFloat(c.style.top) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = c; } }
    if (best !== HM.sel) { if (HM.sel) HM.sel.style.transform = 'scale(1)'; HM.sel = best; if (best) { best.style.transform = 'scale(1.22)'; try { sfxSet('ui', .45, 1.1, 1.2); } catch (e) {} } } }
  function pick(c) { const k = c.dataset.k; if (c.dataset.live !== '1') { c.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 260 }); try { sfxSet('ui', .4, .6, .65); } catch (e) {} return false; }
    if (k === 'pack') hbTap(); else if (k === 'sit') hbSitTight(); return true; }
  HB.menu = { HM, open: () => { HM.p = { id: -1, x: 0, y: 0, t0: 0 }; openMenu(); }, pick: k => { const c = HM.chips.find(c => c.dataset.k === k); const r = c ? pick(c) : false; close(); return r; }, close, chips: HM.chips };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HM.dn = (HM.dn || 0) + 1; try { audio(); } catch (er) {} HM.p = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now() }; HM.open = false;
    const r = b.getBoundingClientRect(); ring.style.left = (r.left + r.width / 2 - 30) + 'px'; ring.style.top = (r.top + r.height / 2 - 30) + 'px'; rf.setAttribute('stroke-dashoffset', '163.4'); ring.style.display = '';
    const tick = () => { const P = HM.p; if (!P || HM.open) return; const u = (performance.now() - P.t0) / 1000 / HM.hold; rf.setAttribute('stroke-dashoffset', (163.4 * (1 - Math.min(1, u))).toFixed(1)); if (u >= 1) openMenu(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
  addEventListener('pointermove', e => { const P = HM.p; if (!P || e.pointerId !== P.id) return; if (HM.open) { hover(e.clientX, e.clientY); return; } if (Math.hypot(e.clientX - P.x, e.clientY - P.y) > HM.move) close(); }, true);
  const up = e => { HM.up = (HM.up || 0) + 1; const P = HM.p; if (!P || e.pointerId !== P.id) { HM.miss = (HM.miss || 0) + 1; return; } if (HM.open && !HM.sel && e.timeStamp - P.t0 < HM.hold * 1000) HM.open = false;   /* (released before the hold time: a TAP, even if a slow frame opened the fan first) */
    if (HM.open) { e.preventDefault(); hover(e.clientX, e.clientY); const s = HM.sel; close(); if (s) pick(s); else try { sfxSet('ui', .4, .8, .85); } catch (er) {} } else { close(); HM.lastTap = performance.now(); hbTap(); } };
  addEventListener('pointerup', up, true);
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (!HM.open && performance.now() - (HM.lastTap || 0) > 450) { HM.clk = (HM.clk || 0) + 1; hbTap(); } });   /* (a fallback: a tap whose press was lost still lands) */ addEventListener('pointercancel', e => { if (HM.p && e.pointerId === HM.p.id) close(); }, true);
  for (const ev of ['touchstart', 'touchmove', 'touchend']) b.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  b.addEventListener('touchend', e => { const P = HM.p; if (!P || (HM.open && (HM.sel || e.timeStamp - P.t0 >= HM.hold * 1000))) return; const t = e.changedTouches[0]; if (t && Math.hypot(t.clientX - P.x, t.clientY - P.y) > HM.move) return; HM.te = (HM.te || 0) + 1; close(); HM.lastTap = performance.now(); hbTap(); }, { passive: false });   /* (a backup: the pointerup can be eaten) */
  setTimeout(() => { if (typeof PEZ !== 'undefined' && PEZ.add) PEZ.add('hbsum', () => typeof selecting === 'undefined' || !selecting); }, 0); }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('HELPER SUMMON', () => HBS.mode === 'HAND' ? 'HAND (from her free hand)' : 'OLD (folds beside her)', () => { HBS.mode = HBS.mode === 'HAND' ? 'OLD' : 'HAND'; try { localStorage.setItem('santa.hbsum2', HBS.mode); } catch (e) {} });
  row('HELPER ROBOT (DEV: follows her)', () => HB.on ? 'ON' : 'OFF', () => { HB.on = !HB.on; try { localStorage.setItem('santa.hbdev', HB.on ? '1' : '0'); } catch (e) {} HB.home = null; });
  row('ROBOT HEAD LIGHT', () => HB.light ? 'ON (spot + beam)' : 'OFF', () => { HB.light = !HB.light; try { localStorage.setItem('santa.hblight', HB.light ? '1' : '0'); } catch (e) {} hbLight(); });
  row('ROBOT FACE', () => HBM.auto ? 'AUTO (reacts)' : HB.face.toUpperCase(), () => { if (HBM.auto) { HBM.auto = false; HB.face = HB_FACES[0]; } else { const i = HB_FACES.indexOf(HB.face) + 1; if (i >= HB_FACES.length) HBM.auto = true; else HB.face = HB_FACES[i]; } hbFaceStrip(HB.t); });
  row('ROBOT POINT BEAM', () => HBPB.on ? 'ON (high beam + x-ray outline)' : 'OFF', () => { HBPB.on = !HBPB.on; try { localStorage.setItem('santa.hbpb', HBPB.on ? '1' : '0'); } catch (e) {} });
  row('ROBOT HINTS', () => HBH.on ? 'ON (x-ray: hidden caches near her)' : 'OFF', () => { HBH.on = !HBH.on; try { localStorage.setItem('santa.hbhint', HBH.on ? '1' : '0'); } catch (e) {} if (!HBH.on) HBH.active = null; });
  if (typeof perfStep === 'function') perfStep('ROBOT GLOW GAIN (x his keys: match hers)', () => HB.glowGain, v => { HB.glowGain = v; try { localStorage.setItem('santa.hbglow', v); } catch (e) {} }, .1, .5, 5, v => 'x' + (+v).toFixed(1));
  if (typeof perfStep === 'function') perfStep('HELPER ROBOT SCALE', () => HB.scale, v => { HB.scale = v; try { localStorage.setItem('santa.hbscale', v); } catch (e) {} }, .02, .5, 1.3, v => (+v).toFixed(2) + 'x'); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.hb = { HB, face: f => { HB.face = f; hbFaceStrip(HB.t); }, faces: HB_FACES, light: on => { HB.light = !!on; hbLight(); }, place: () => hbPlace(), look: (y, p) => { HB.look.ty = y; HB.look.tp = p; HB.look.t = 99; }, follow: on => { HB.follow = !!on; if (!on) HB.home = null; }, summon: () => hbSumPress(), tap: () => hbTap(), sit: () => hbSitTight(), HBS, HBH, hint: (k = 'xray', p) => { HBH.active = { kind: k, p: p || HB.home.clone(), o: { parent: 1 }, t: 6 }; hbMood('hint_' + k, 7, 6, true); }, HBM, mood: (f, p = 5, h = 3) => hbMood(f, p, h), hit: (k = 1) => hbHit(new THREE.Vector3(1, 0, 0), k, HB.g.position.clone().setY(HB.g.position.y + .5)) }; }, 0);
