// ---------------------------------------------------------------- GOGGLES (build 747, his: "a little GOGGLES button under the camera button -- you press
// it and see this x-ray thing. Your whole mission is going around looking for energy sources / power sources... the glowing CYAN is the source.
// A HEAT MAP of the glowing energy sources... HOLOGRAMS of these things through buildings").
// The VIEW: no material changes, no new lights, nothing that recompiles (the 692 freeze lesson): ONE full-screen MULTIPLY quad darkens the world to a
// cool dark blue, ONE additive quad sweeps a scan band down as it comes on; ONE instanced sheet of HEAT GLOWS draws every energy source through walls
// (depthTest off, additive, pulsing): hive generators + beacons + bases (cyan, big), the cyan pickups (power orbs, cores, jet pickups, loot), live enemies
// (faint warm heat). A range (GOG.range m) fades them out with distance: a scanning tool, not a map. All three are built + compiled at boot, drawn
// only while the view is up (asleep when off). Button under the camera button (GOGGLES BUTTON on / off), T key, gamepad D-pad UP; GOGGLES RANGE.
// (build 748) THE WIRES: every generator's hidden power line to the heart it feeds (the same generator -> beacon / base links the hive loop counts on,
// 05d), routed like a buried cable: down into the ground beside the generator, along the city's STREET grid (the chunk-edge streets, x / z = 32k - 16),
// up into the beacon. One merged ribbon mesh (flat runs underground, crossed quads on the risers), through walls, energy PULSES flowing toward what it
// powers; a dead generator's line goes DARK. Rebuilt only when that set changes (a hive loads / unloads, a generator dies).
// (build 751, his: "the buildings could be a PULSE... as your pulse goes out it hits them and you see them, then they fade; then your pulse goes out again
// ... but you can ALWAYS see the light") THE ECHO-SCAN: while the goggles are up the opaque WORLD (blocks, static boxes, streets, the ground, props --
// not her, the enemies, effects or the backdrop) wears ONE shared echo material (GOGE.mat): dark, lit only where her PULSE has just passed -- a ring
// expanding from her every GOG.rate s out to the range, the surfaces it crosses flashing as cyan CONTOUR lines / a GRID / a DEPTH ramp (GOGGLES STYLE)
// and fading behind it; a sonar ping at each pulse. The swap is a material reference per mesh (restored when the goggles drop), no lights, no
// defines: its variants (plain / instanced / skinned) are compiled at boot. The heat glows + wires stay on top, always.
const GOG = { on: false, k: 0, t: 0, ease: .3, range: 120, max: 200, btn: true, n: 0, pad: false, rate: 1.8, speed: 70, style: 'CONTOUR', styles: ['CONTOUR', 'GRID', 'DEPTH'] };
try { const r = parseFloat(localStorage.getItem('santa.gogR')); if (r >= 40 && r <= 240) GOG.range = r; GOG.btn = localStorage.getItem('santa.gogBtn') !== '0';
  const p = parseFloat(localStorage.getItem('santa.gogP')); if (p >= .8 && p <= 4) GOG.rate = p; const s = localStorage.getItem('santa.gogS'); if (GOG.styles.includes(s)) GOG.style = s; } catch (e) {}
const GOGU = { uK: { value: 0 }, uT: { value: 0 }, uScan: { value: -1 }, uRange: { value: GOG.range }, uCam: { value: new THREE.Vector3() },
  uO: { value: new THREE.Vector3() }, uR: { value: -1e4 }, uFade: { value: 40 }, uStyle: { value: 0 } };
const GOGE = { mats: new Map(), hid: new Map(), sweepT: 0, last: -9, mat: new THREE.ShaderMaterial({ uniforms: GOGU, fog: false, toneMapped: false,
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vW;
    void main() {
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      wp = modelMatrix * wp; vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform vec3 uO; uniform float uR, uFade, uRange, uStyle, uT; varying vec3 vW;
    float ln(float v, float w) { float f = fract(v); return smoothstep(w, 0., min(f, 1. - f)); }
    void main() { float d = distance(vW.xz, uO.xz), ahead = d - uR;
      float front = exp(-ahead * ahead * .06), trail = ahead < 0. ? exp(ahead / uFade) : 0.;   /* uFade: ~1 s of echo behind the front */                       /* the wave front, the fading echo behind it */
      float lit = max(front, trail * .6) * (1. - smoothstep(uRange * .8, uRange, d));
      float pat;
      if (uStyle < .5) pat = max(ln(vW.y * 1., .06), ln(vW.y * .25, .03) * 1.4) + .06;                             /* CONTOUR: height lines every 1 m, bolder every 4 */
      else if (uStyle < 1.5) pat = max(max(ln(vW.x * .5, .05), ln(vW.z * .5, .05)), ln(vW.y * .5, .05)) + .05;        /* GRID: a 2 m lattice */
      else pat = (1. - clamp(d / uRange, 0., 1.)) * .35 + ln(d * .2, .04) * .8;                                       /* DEPTH: nearer = brighter, rings every 5 m */
      vec3 c = mix(vec3(.05, .62, .72), vec3(.75, 1., 1.), front * .7) * pat * lit * 1.4 + vec3(.006, .012, .022);
      gl_FragColor = vec4(c, 1.); }` }) };
GOGE.mat.color = new THREE.Color(); GOGE.mat.emissive = new THREE.Color(); GOGE.mat.emissiveIntensity = 1; GOGE.mat.map = null; GOGE.mat.userData.echo = 1;   /* stand-ins: code poking a swapped mesh's colour hits these */
const gogSkipRoots = () => [typeof model !== 'undefined' ? model : null, gogGlow, gogWire, gogTint, gogScan].filter(Boolean);
function gogSwap() { const skip = new Set(gogSkipRoots());
  scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || GOGE.mats.has(o) || !o.visible) return; const m = o.material; if (!m) return; const ms = Array.isArray(m) ? m : [m];
    if (ms.some(x => !x || x.transparent || x.isShaderMaterial || x.userData.echo || x.depthTest === false || x.blending !== THREE.NormalBlending)) return;
    for (let p = o; p; p = p.parent) { if (skip.has(p)) return; if (p.userData && p.userData.noEcho) return; }
    if (typeof golems !== 'undefined') for (let p = o; p; p = p.parent) if (p.userData && p.userData.enemy) return;
    GOGE.mats.set(o, m); o.material = Array.isArray(m) ? ms.map(() => GOGE.mat) : GOGE.mat; });
  // the big see-through world layers (the ground's neon grid sheets, glow decals, mist bands, clouds) would wash the dark echo flat: hidden while it's up
  // (their visibility only -- other code writes their uniforms every frame); the sky dome (custom-blended) stays
  scene.traverse(o => { if (!o.isMesh || GOGE.hid.has(o) || skip.has(o)) return; const m = [].concat(o.material)[0]; if (!m || !m.transparent || m.blending === THREE.CustomBlending) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere ? g.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) : 0; if (r < 60) return;
    GOGE.hid.set(o, o.visible); o.visible = false; }); }
function gogUnswap() { for (const [o, m] of GOGE.mats) if (o.material === GOGE.mat || (Array.isArray(o.material) && o.material[0] === GOGE.mat)) o.material = m; GOGE.mats.clear(); for (const [o, v] of GOGE.hid) o.visible = v; GOGE.hid.clear(); }
function gogPing() { try { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), o2 = AC.createOscillator(), g2 = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(1180, t); o.frequency.exponentialRampToValueAtTime(620, t + .5); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.11, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
  o2.type = 'triangle'; o2.frequency.setValueAtTime(590, t); o2.frequency.exponentialRampToValueAtTime(310, t + .6); g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(.05, t + .02); g2.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
  o.connect(g); o2.connect(g2); g.connect(OUT()); g2.connect(OUT()); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1.2); } catch (e) {} }
// the tint: dst * tint (multiply), clip-space quad, drawn after everything else in the world
const gogTint = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform float uK; varying vec2 vU;
    void main() { vec3 tint = vec3(.2, .34, .62); float vig = 1. - .35 * length(vU - .5);   /* cool dark blue, a soft vignette */
      gl_FragColor = vec4(mix(vec3(1.), tint * vig, uK), 1.); }` }));
const gogScan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform float uK, uScan, uT; varying vec2 vU;
    void main() { float d = abs(vU.y - uScan), band = exp(-d * d * 900.) * step(-.5, uScan);                     /* the sweep */
      float lines = (.5 + .5 * sin(vU.y * 900. + uT * 6.)) * .035 * uK;                                       /* faint scanlines while it's up */
      gl_FragColor = vec4(vec3(.25, .95, 1.) * (band * .9 + lines), 1.); }` }));
for (const m of [gogTint, gogScan]) { m.frustumCulled = false; m.visible = false; m.userData.noLook = true; scene.add(m); }
const gogWire = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aS, aOn; attribute vec3 aCol; uniform vec3 uCam; uniform float uRange; varying float vS, vOn, vF, vX; varying vec3 vCol; attribute float aX;
    void main() { vS = aS; vOn = aOn; vX = aX; vCol = aCol; vec4 w = modelMatrix * vec4(position, 1.); vF = 1. - smoothstep(uRange * .6, uRange, distance(w.xyz, uCam)); gl_Position = projectionMatrix * viewMatrix * w; }`,
  /* (build 761, his: "you can see the pulse going down the line in ONE direction, showing you which way") CHEVRONS: arrow-shaped pulses (the tip on the
     centre line, ahead of the arms) racing toward what the line powers, bright at the head, a tail fading behind; a faint steady core between them */
  fragmentShader: `uniform float uK, uT; varying float vS, vOn, vF, vX; varying vec3 vCol;
    void main() { float ax = abs(vX), core = smoothstep(.35, 0., ax) * .3;
      float ph = fract(vS * .16 - uT * 1.15 + ax * .55);                                                        /* one chevron every ~6 m, pointing + moving toward the heart */
      float head = smoothstep(.86, .97, ph) * (1. - smoothstep(.97, 1., ph)), tail = smoothstep(.45, .97, ph) * .35;
      float chev = (head * 1.9 + tail) * (1. - smoothstep(.82, 1., ax));
      vec3 live = vCol * (core + chev), dead = vec3(.1, .08, .13) * (core + .15);
      gl_FragColor = vec4(mix(dead, live, vOn) * vF * uK, 1.); }` }));
gogWire.frustumCulled = false; gogWire.visible = false; gogWire.renderOrder = 9993; gogWire.userData.noLook = true; scene.add(gogWire);
const GOGW = { sig: '', W: 1.1, depth: 1.4, grid: 32 };
// (build 761, his: "big gates or stuff you need to open... you follow the path in x-ray... long lines across the entire map... colour-coordinated") THE LINK
// TABLE: any powered thing gets a wire by registering ONE row -- gogLink(id, from, to, colour, on): from / to are [x, y, z] or functions returning one,
// on a boolean or a function (false = the line goes dark), colour one of GOGL.pal. Routed along the street grid however far apart. The hives register
// their generator -> heart lines themselves each rebuild. (No gates / puzzles yet: the plumbing only.)
const GOGL = { rows: new Map(), ver: 0, pal: { cyan: [.25, 1.5, 1.8], blue: [.3, .6, 2.1], red: [2.1, .3, .25], green: [.35, 1.9, .5], yellow: [1.9, 1.55, .3] } };
function gogLink(id, from, to, colour = 'cyan', on = true) { GOGL.rows.set(id, { from, to, colour, on }); GOGL.ver++; }
function gogUnlink(id) { if (GOGL.rows.delete(id)) GOGL.ver++; }
// one link's path: down beside the generator, along the nearest street line, across on the heart's street line, up into it
function gogRoute(a, b) { const g = GOGW.grid, line = v => Math.round((v + g / 2) / g) * g - g / 2, y = -GOGW.depth, xa = line(a.x), zb = line(b.z);
  return [[a.x, a.y, a.z], [a.x, y, a.z], [xa, y, a.z], [xa, y, zb], [b.x, y, zb], [b.x, y, b.z], [b.x, b.y, b.z]]; }
function gogHiveLinks() { if (typeof HIVE === 'undefined') return; const keep = new Set();
  for (const S of HIVE.live) { const heart = () => [S.c.x, S.c.y + (S.D.style ? 2 : 5), S.c.z];
    S.hubs.forEach((H, i) => { if (!H.b0) return; const id = 'hive:' + S.D.id + ':' + i; keep.add(id); if (!GOGL.rows.has(id)) gogLink(id, () => [H.b0.x, H.b0.y, H.b0.z], heart, 'cyan', () => H.alive); }); }
  for (const id of [...GOGL.rows.keys()]) if (id.startsWith('hive:') && !keep.has(id)) gogUnlink(id); }
const _gfv = v => typeof v === "function" ? v() : v;
function gogWires() { gogHiveLinks(); let sig = GOGL.ver + '|'; for (const R of GOGL.rows.values()) sig += _gfv(R.on) ? 1 : 0;
  if (sig === GOGW.sig) return; GOGW.sig = sig;
  const P = [], AS = [], AO = [], AX = [], AC = [], I = [], W = GOGW.W / 2;
  const quad = (p0, p1, s0, s1, on, side, col) => { const b = P.length / 3; for (const [p, s] of [[p0, s0], [p1, s1]]) for (const x of [-1, 1]) { P.push(p[0] + side[0] * x * W, p[1] + side[1] * x * W, p[2] + side[2] * x * W); AS.push(s); AO.push(on); AX.push(x); AC.push(...col); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); };
  for (const R of GOGL.rows.values()) { const a0 = _gfv(R.from), b0 = _gfv(R.to); if (!a0 || !b0) continue; const col = GOGL.pal[R.colour] || GOGL.pal.cyan, on = _gfv(R.on) ? 1 : 0;
    const pts = gogRoute({ x: a0[0], y: a0[1], z: a0[2] }, { x: b0[0], y: b0[1], z: b0[2] }); let s = 0;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L < .01) continue;
      if (Math.abs(b[1] - a[1]) > .01) { quad(a, b, s, s + L, on, [1, 0, 0], col); quad(a, b, s, s + L, on, [0, 0, 1], col); }   /* a riser: crossed quads */
      else { const dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L; quad(a, b, s, s + L, on, [-dz, 0, dx], col); }          /* a run: flat */
      s += L; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(AS, 1)); g.setAttribute('aOn', new THREE.Float32BufferAttribute(AO, 1));
  g.setAttribute('aX', new THREE.Float32BufferAttribute(AX, 1)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(AC, 3)); g.setIndex(I); gogWire.geometry.dispose(); gogWire.geometry = g; GOGW.n = I.length / 6; }
gogTint.renderOrder = 9990; gogScan.renderOrder = 9992;
// the HEAT GLOWS: billboards (world xyz + size, colour + kind), additive, through everything
const gogGlow = (() => { const N = GOG.max, P = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = P.index; g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); aP.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', aP); g.setAttribute('aC', aC); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aP, aC; uniform vec3 uCam; uniform float uRange; varying vec2 vU; varying vec4 vC; varying float vF;
      void main() { vU = uv; vC = aC; float d = distance(aP.xyz, uCam); vF = 1. - smoothstep(uRange * .6, uRange, d);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 w = aP.xyz + (right * position.x + up * position.y) * aP.w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uK, uT; varying vec2 vU; varying vec4 vC; varying float vF;
      void main() { vec2 q = abs(vU - .5) * 2.; float e = max(q.x, q.y);                                         /* (build 776, his: NO GLOW BALLS) a thin corner BRACKET, */
        if (e < .84 || e > 1. || min(q.x, q.y) < .55) discard;                                                   /* only for a target with no model to x-ray */
        float pulse = .75 + .25 * sin(uT * 3. + vC.w * 6.283);
        gl_FragColor = vec4(vC.rgb * 2.2 * pulse * vF * uK, 1.); }` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 9995; m.userData.noLook = true; scene.add(m); return m; })();
setTimeout(() => { try { for (const m of [gogTint, gogScan, gogGlow, gogWire]) { m.visible = true; renderer.compile(m, camera, scene); m.visible = false; }
  const W = new THREE.Group(), bx = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(bx, GOGE.mat, 1), pm = new THREE.Mesh(bx, GOGE.mat); W.add(im, pm); scene.add(W); renderer.compile(W, camera, scene); scene.remove(W); }
  catch (e) { console.warn('goggles warm', e); } }, 0);   /* compiled at boot: the first tap never stalls */   /* compiled at boot: the first tap never stalls */
const GOGC = { gen: [.25, 1.1, 1.3], beacon: [.3, 1.1, 1.3], pick: [.2, .9, 1.05], enemy: [1.1, .3, .2], hot: [1.6, 1.3, .5] };   /* (776) bracket colours */   /* (build 761) faint halos now: the X-RAY MODELS carry the read; (763) hot = an exposed nest heart */
const gogHidden = o => !!(o && ((o.userData && o.userData.goggleHide) || o.goggleHide));   /* (build 761) a thing can shield itself from the goggles (unused yet: everything shows) */
function gogFill() { const A = gogGlow.geometry.attributes, P = A.aP.array, C = A.aC.array, cp = camera.position, R = GOG.range; let n = 0;
  const put = (x, y, z, s, col, ph, o) => { if (n >= GOG.max || gogHidden(o) || !o || !o.userData.xrT || o.userData.xrT.length) return;   /* (776) NO BALLS: a bracket only where the x-ray has no model to draw (twins built, none came out) */
    if ((x - cp.x) ** 2 + (z - cp.z) ** 2 > R * R) return; const i = n * 4; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = s; C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; C[i + 3] = ph; n++; };
  if (typeof HIVE !== 'undefined') for (const S of HIVE.live) { let k = 0;
    for (const H of S.hubs) { k++; if (H.alive && H.c) put(H.c.x, H.c.y + 1, H.c.z, 2.4 * (H.k || 1), GOGC.gen, k * .21, H.g); }                     /* the generators */
    if (S.B && S.B.alive !== false) { const ex = !S.D.style && S.bst === 'exposed'; put(S.c.x, S.c.y + (S.D.style ? 3 : ex ? 4.4 : 7), S.c.z, S.D.style ? 6 : ex ? 10 : 5, ex ? GOGC.hot : GOGC.beacon, ex ? (GOGU.uT.value * 2.2) % 1 : .5, S.bg || S.root); }   /* the beacon / the base's heart; (763) an EXPOSED nest heart: big, hot, pulsing fast */
    if (S.cache && S.cache.parent) put(S.cache.position.x, S.cache.position.y + .5, S.cache.position.z, 2.2, GOGC.pick, .4, S.cache); }   /* (761) the buried treasure under a base: everything with energy shows */
  for (const O of typeof ORBS !== 'undefined' ? ORBS : []) if (O.g && O.g.visible) put(O.g.position.x, O.g.position.y, O.g.position.z, 1.2, GOGC.pick, .1, O.g);
  for (const C2 of typeof CORES !== 'undefined' ? CORES : []) if (C2.g && C2.g.parent) put(C2.g.position.x, C2.g.position.y, C2.g.position.z, 1.4, GOGC.pick, .3, C2.g);
  for (const J of typeof jetPickups !== 'undefined' ? jetPickups : []) if (J.m && J.m.visible) put(J.m.position.x, J.m.position.y, J.m.position.z, 1.4, GOGC.pick, .7, J.m);
  for (const D of typeof drops !== 'undefined' ? drops : []) if (D.m && D.m.parent) put(D.m.position.x, D.m.position.y, D.m.position.z, 1.2, GOGC.pick, .9, D.m);
  for (const G of typeof golems !== 'undefined' ? golems : []) if (G.alive && G.pos) put(G.pos.x, G.pos.y + 1, G.pos.z, 1.6 * (G.mech ? 1.6 : 1), GOGC.enemy, (G.pos.x * .13) % 1, G.m);
  gogGlow.geometry.instanceCount = GOG.n = n; A.aP.needsUpdate = true; A.aC.needsUpdate = true; }
// ---- X-RAY MODELS (build 761, his: "it looks like the power-ups are just glowing spheres. Can we show an x-ray version of the power-ups -- the actual
// model -- and the same for enemies"): the nearest XRC.max energy things in range get TWINS of their real meshes (the same geometry, skinned ones bound
// to the same skeleton, like her see-through-wall twin) in an x-ray material -- a fresnel rim + a faint fill, through walls, pulsing: pickups cyan,
// enemies hostile red-orange, objectives (generators, beacons / base hearts) bright cyan. Twins are made once per thing (on first sight), shown only
// while the goggles are up; the three materials (plain + skinned) are compiled at boot. (776) NO GLOW BALLS: the twins carry the glow on their own surface; a
// target with no model gets a small corner bracket instead.
const XRC = { max: 24, meshes: 90, t: 0, roots: new Set() };   /* nearest first, at most `meshes` twin draws in all */
function xrMat(c, e = 0) { const m = new THREE.ShaderMaterial({ uniforms: { uK: GOGU.uK, uT: GOGU.uT, uCol: { value: new THREE.Vector3(...c) }, uE: { value: e } }, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN, vV, vW;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vN = normalMatrix * objectNormal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uK, uT, uE; uniform vec3 uCol; varying vec3 vN, vV, vW;
    void main() { vec3 n = vN / max(length(vN), 1e-4), v = vV / max(length(vV), 1e-4); float f = clamp(1. - abs(dot(n, v)), 0., 1.), rim = f * f * 1.4;
      /* (build 776, his: "the models can glow on their own... a stylized surface-texture thing") the glow lives ON the silhouette: topographic BANDS
         climbing the surface in world height, fine SCAN lines across it, a brighter crest sweeping up -- no geometry round it */
      float h = vW.y * 3.2 - uT * 1.1, band = smoothstep(.1, 0., abs(fract(h) - .5) - .38);                    /* thin contour lines, scrolling up */
      float scan = .55 + .45 * step(.5, fract(gl_FragCoord.y * .25));                                          /* screen scanlines */
      float crest = smoothstep(.85, 1., fract(vW.y * .35 - uT * (.6 + uE * .9)));                              /* a bright front climbing it */
      float pulse = 1. + uE * (.6 + .6 * sin(uT * 5.));                                                        /* energy sources: the surface pulses */
      gl_FragColor = vec4(uCol * (rim + .06 + band * .55 + crest * .5) * scan * pulse * uK, 1.); }` });
  m.color = new THREE.Color(); m.emissive = new THREE.Color(); m.emissiveIntensity = 1; m.map = null; m.userData.xr = 1; return m; }   /* stand-ins: code flashing a model's colours hits these */
const XRM = { pick: xrMat([.3, 1.7, 2], .5), enemy: xrMat([2, .5, .28]), obj: xrMat([.6, 2.3, 2.5], 1) };   /* (776) pickups + objectives carry energy: they pulse */
function xrTwins(root, mat) { if (root.userData.xrT) return root.userData.xrT; const T = [], L = [];
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.xr && !o.userData.xray && o.geometry && o.geometry.attributes.position && o.geometry.attributes.normal) L.push(o); });
  for (const o of L) { const t = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat);
    if (o.isSkinnedMesh) { t.bind(o.skeleton, o.bindMatrix); o.parent.add(t); t.position.copy(o.position); t.quaternion.copy(o.quaternion); t.scale.copy(o.scale); } else o.add(t);
    t.userData.xr = 1; t.userData.noLook = true; t.renderOrder = 9994; t.frustumCulled = false; t.castShadow = t.receiveShadow = false; t.visible = false; t.raycast = () => {}; T.push(t); }
  root.userData.xrT = T; XRC.roots.add(root); return T; }
const _xw = new THREE.Vector3();
function xrUpdate(dt, vis) { if (!vis) { if (XRC.on) { for (const r of XRC.roots) for (const t of r.userData.xrT) t.visible = false; XRC.on = false; } return; }
  XRC.on = true; if ((XRC.t -= dt) > 0) return; XRC.t = .25; const cp = camera.position, R2 = GOG.range * GOG.range, C = [];
  const add = (root, mat) => { if (!root || !root.parent || gogHidden(root)) return; root.getWorldPosition(_xw); const d = _xw.distanceToSquared(cp); if (d < R2) C.push([d, root, mat]); };
  for (const O of typeof ORBS !== 'undefined' ? ORBS : []) if (O.g && O.g.visible) add(O.g, XRM.pick);
  for (const C2 of typeof CORES !== 'undefined' ? CORES : []) add(C2.g, XRM.pick);
  for (const J of typeof jetPickups !== 'undefined' ? jetPickups : []) if (J.m && J.m.visible) add(J.m, XRM.pick);
  for (const D of typeof drops !== 'undefined' ? drops : []) add(D.m, XRM.pick);
  for (const G of typeof golems !== 'undefined' ? golems : []) if (G.alive) add(G.m, XRM.enemy);
  if (typeof HIVE !== 'undefined') for (const S of HIVE.live) { for (const H of S.hubs) if (H.alive) add(H.g, XRM.obj); if (S.B && S.B.alive !== false) add(S.bg || S.root, XRM.obj); if (S.cache) add(S.cache, XRM.pick); }
  try { for (const B of SEC.list) if (B.ready && !B.armed) for (const m of B.segs) add(m, XRM.obj); } catch (e) {} /* (9xx) a READY sector beacon (05o) */
  C.sort((a, b) => a[0] - b[0]); const want = new Set();
  let nm = 0; for (let i = 0; i < Math.min(XRC.max, C.length); i++) { const [, root, mat] = C[i], T = xrTwins(root, mat); if (nm + T.length > XRC.meshes && want.size) break; nm += T.length; want.add(root); for (const t of T) t.visible = true; }
  XRC.draws = nm;
  for (const r of XRC.roots) if (!want.has(r)) { for (const t of r.userData.xrT) t.visible = false; if (!r.parent) XRC.roots.delete(r); }
  XRC.n = want.size; }
setTimeout(() => { try { const W = new THREE.Group(), bx = new THREE.BoxGeometry(1, 1, 1), n = bx.attributes.position.count;   /* the x-ray variants, plain + skinned, compiled at boot */
    const sg = bx.clone(); sg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); sg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 ? 0 : 1), 4));
    const bone = new THREE.Bone(); for (const m of Object.values(XRM)) { const sm = new THREE.SkinnedMesh(sg, m); sm.add(bone.clone()); sm.bind(new THREE.Skeleton([sm.children[0]])); W.add(new THREE.Mesh(bx, m), sm); }
    scene.add(W); renderer.compile(W, camera, scene); scene.remove(W); } catch (e) { console.warn('xray warm', e); } }, 0);
function gogSet(on) { if (on === GOG.on || selecting) return; GOG.on = on; GOG.t = 0; if (on) { GOGU.uScan.value = 1.05; GOGE.last = -99; GOGE.sweepT = 0; } gogBtn.classList.toggle('on', on); try { sfxSet('ui', .55, on ? .7 : .55, on ? .8 : .65); } catch (e) {} }
function gogTick(dt) { GOGU.uT.value += dt; const want = GOG.on && !selecting ? 1 : 0;
  GOG.k += (want - GOG.k) * Math.min(1, dt / GOG.ease * 2.2); if (Math.abs(want - GOG.k) < .004) GOG.k = want;
  const vis = GOG.k > 0; gogTint.visible = gogGlow.visible = gogWire.visible = vis;
  if (GOGU.uScan.value > -1) { GOGU.uScan.value -= dt * 3.2; gogScan.visible = true; if (GOGU.uScan.value < -.1) GOGU.uScan.value = -1; } else gogScan.visible = vis;
  GOGU.uK.value = GOG.k;
  if (GOG.on && GOG.k > .05) { if ((GOGE.sweepT -= dt) <= 0) { GOGE.sweepT = .5; gogSwap(); } } else if (!GOG.on && GOGE.mats.size) gogUnswap();
  if (GOG.on) for (const o of GOGE.hid.keys()) o.visible = false;   /* (kept hidden: some reassert their own visibility each frame) */
  xrUpdate(dt, vis && GOG.on);
  if (!vis) return; GOGU.uCam.value.copy(camera.position); GOGU.uRange.value = GOG.range; gogFill(); gogWires();
  // the PULSE: a new one every GOG.rate s from where she stands, its front racing out at GOG.speed m/s
  const t = GOGU.uT.value; if (GOG.on && t - GOGE.last >= GOG.rate) { GOGE.last = t; GOGU.uO.value.copy(player.pos); gogPing(); }
  GOGU.uR.value = (t - GOGE.last) * GOG.speed; GOGU.uFade.value = GOG.speed * .35; GOGU.uStyle.value = GOG.styles.indexOf(GOG.style); }
WX.gtick = gogTick;
// the button: under the camera button, the same pill
const gogBtn = document.createElement('div'); gogBtn.id = 'gog'; gogBtn.setAttribute('aria-label', 'goggles');
gogBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9.5c0-1.4 1.1-2.5 2.5-2.5h13c1.4 0 2.5 1.1 2.5 2.5V13c0 2-1.6 3.5-3.6 3.5h-1.6c-1.2 0-2.2-.7-2.7-1.8l-.4-.9c-.3-.6-1.1-.6-1.4 0l-.4.9c-.5 1.1-1.5 1.8-2.7 1.8H6.6C4.6 16.5 3 15 3 13z"/><circle cx="7.6" cy="11.8" r="2.1" fill="#0b1220"/><circle cx="16.4" cy="11.8" r="2.1" fill="#0b1220"/></svg>';
Object.assign(gogBtn.style, { position: 'fixed', left: 'calc(env(safe-area-inset-left) + 14px)', bottom: 'calc(env(safe-area-inset-bottom) + 34% - 50px)', zIndex: 6, width: '48px', height: '40px', borderRadius: '20px',
  display: GOG.btn ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,14,10,.22)', border: '1px solid rgba(255,255,255,.22)', touchAction: 'none', opacity: 'var(--hudop, .85)',
  boxShadow: '0 2px 0 rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12)' });   /* a baked shadow, no filter */
{ const st = document.createElement('style'); st.textContent = '#gog svg { width: 24px; height: 24px; fill: rgba(255,255,255,.6); } #gog.on { background: rgba(54,244,255,.28) !important; border-color: rgba(54,244,255,.8) !important; } #gog.on svg { fill: #bff; } body.selecting #gog { display: none !important; }'; document.head.appendChild(st); }
document.body.appendChild(gogBtn);
{ /* (780) his goggles badge art: pink frame off, cyan frame on */ const st = document.createElement('style');
  st.textContent = 'body.badgeart #gog { width: 54px !important; height: 54px !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; background: url(images/ui/gog_off.webp) center/contain no-repeat !important; } body.badgeart #gog.on { background: url(images/ui/gog_on.webp) center/contain no-repeat !important; } body.badgeart #gog svg { display: none; }';
  document.head.appendChild(st); const pre = new Image(); pre.src = 'images/ui/gog_on.webp'; }
{ /* (785, his: "I like the old glass icons better") SIDE BUTTONS: GLASS (default) / ART -- his badge art on the camera + goggles buttons */
  let art = false; try { art = localStorage.getItem('santa.badgeart') === '1'; } catch (e) {} document.body.classList.toggle('badgeart', art);
  setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); const lb = () => b.textContent = 'SIDE BUTTONS: ' + (art ? 'ART' : 'GLASS'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); art = !art; document.body.classList.toggle('badgeart', art); try { localStorage.setItem('santa.badgeart', art ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0); }
gogBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); gogSet(!GOG.on); });
for (const ev of ['touchstart', 'touchmove', 'touchend']) gogBtn.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !selecting) gogSet(!GOG.on); });
setInterval(() => { try { const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null; const b = !!(gp && gp.buttons[12] && gp.buttons[12].pressed);   /* D-pad UP */
  if (b && !GOG.pad) gogSet(!GOG.on); GOG.pad = b; } catch (e) {} }, 50);
// perf panel: the button + the range
setTimeout(() => { const b = document.createElement('button'), lbl = () => b.textContent = 'GOGGLES BUTTON ' + (GOG.btn ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GOG.btn = !GOG.btn; gogBtn.style.display = GOG.btn ? 'flex' : 'none'; try { localStorage.setItem('santa.gogBtn', GOG.btn ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('LOOK', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
  const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = 40; i.max = 240; i.step = 10; i.value = GOG.range; i.style.flex = '1';
  const lb = () => t.textContent = 'GOGGLES RANGE ' + GOG.range + ' m'; lb();
  for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
  i.addEventListener('input', () => { GOG.range = +i.value; lb(); try { localStorage.setItem('santa.gogR', i.value); } catch (er) {} });
  r.append(t, i); perfRow('LOOK', r);
  const r2 = document.createElement('label'); Object.assign(r2.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
  const t2 = document.createElement('span'), i2 = document.createElement('input'); t2.style.minWidth = '118px'; i2.type = 'range'; i2.min = .8; i2.max = 4; i2.step = .1; i2.value = GOG.rate; i2.style.flex = '1';
  const lb2 = () => t2.textContent = 'GOGGLES PULSE RATE ' + GOG.rate.toFixed(1) + ' s'; lb2();
  for (const ev of ['pointerdown', 'touchstart']) i2.addEventListener(ev, e => e.stopPropagation());
  i2.addEventListener('input', () => { GOG.rate = +i2.value; lb2(); try { localStorage.setItem('santa.gogP', i2.value); } catch (er) {} });
  r2.append(t2, i2); perfRow('LOOK', r2);
  const sb = document.createElement('button'), sl = () => sb.textContent = 'GOGGLES STYLE ' + GOG.style; sl();
  sb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GOG.style = GOG.styles[(GOG.styles.indexOf(GOG.style) + 1) % GOG.styles.length]; try { localStorage.setItem('santa.gogS', GOG.style); } catch (er) {} sl(); });
  perfRow('LOOK', sb); }, 0);
window.JAX && (window.JAX.gog = { GOG, GOGW, GOGE, GOGL, XRC, link: gogLink, unlink: gogUnlink, set: gogSet, glow: gogGlow, wire: gogWire, tint: gogTint });
