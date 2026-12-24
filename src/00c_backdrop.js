// ================================================================ THE CYBER BACKDROP (build 431, his: "those OLD MOUNTAINS don't fit the game anymore...
// objects back there that are more ON BRAND... the giant RING (the black ring thing), CYBERTRONIC-looking things, maybe TALL black ROBOTIC BUILDINGS
// instead of the mountains... and we'd see the HDR better"). Style from the title art (images/title_bg*.webp): dark megastructures, a huge ring.
// Far + unreachable, cheap procedural silhouettes in three pinned-parallax layers (the same calm rule as the mountains):
//   0  ~180 m  squat dark ROBOTIC TOWERS / arcology blocks (setbacks, fins, masts), lit window strips + cyan / magenta seams
//   1  ~240 m  slender SPIRES, fewer, taller, with gaps between them
//   2  ~300 m  the giant RING on the horizon (tilted, an energy band running round it) + FLOATING megastructures high up against the sky
// Kept LOW overall (the sky is the show) and gappy. Each layer is one merged mesh (+ its blinking aircraft lights as points); the ring has its band.
// ~8 draws. Hazes into the fog colour at the feet, clear and dark higher up; seams and windows glow more at night. BACKDROP switch (perf panel):
// CYBER (default) / MOUNTAINS (the old mesas + ridges, 00_core).
const CYB = { par: [.07, .04, .015], parMax: [22, 14, 6], y0: -14, haze: [.08, .16, .24], t: 0 };
const cybL = [0, 1, 2].map((_, i) => { const g = new THREE.Group(); g.visible = BACKDROP === 'CYBER' || BACKDROP === 'HORIZON' || (BACKDROP === 'SKYLINE' && i === 2); /* (1262) SKYLINE keeps the far ring layer */ if (BACKDROP === 'HORIZON' && !i) g.scale.setScalar(.68); scene.add(g); return g; });   /* (build 712) HORIZON: the squat megastructures too, drawn in to ~125 m -- the MEDIUM layer's cyber tops */
const CYBU = { uFog: MTNU.uFog, uNight: MTNU.uNight, uEve: MTNU.uEve, uT: { value: 0 }, uWarm: { value: 0 } };
function cybMat(haze, H) { return new THREE.ShaderMaterial({ fog: false, uniforms: { ...CYBU, uHaze: { value: haze }, uY0: { value: CYB.y0 }, uH: { value: H } },
  vertexShader: 'attribute float aS; varying vec3 vN, vW; varying float vS; void main() { vS = aS; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uFog; uniform float uNight, uEve, uT, uHaze, uY0, uH; varying vec3 vN, vW; varying float vS;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() { vec3 n = normalize(vN);
      vec3 base = mix(mix(vec3(.1, .085, .14), vec3(.13, .08, .13), uEve), vec3(.04, .04, .08), uNight);   // dark violet steel, darker at night
      float top = max(n.y, 0.), side = 1. - abs(n.y);
      vec3 c = base * (.75 + .45 * top) + mix(vec3(.45, .35, .7), vec3(.25, .4, .8), uNight) * pow(max(side, 0.), 4.) * .12;   // a faint sky rim on the edges (build 512: max() -- on a flat roof iOS normalize() gives |n.y| a hair over 1, side < 0, pow(neg) = NaN = his BLACK SKY DASHES)
      float win = 0.; vec2 g = vec2(floor((vW.x + vW.z) * .45), floor(vW.y * .55));
      if (abs(n.y) < .5 && vS < .5) win = step(.84, h1(g)) * step(.45, fract(vW.y * .55));                 // scattered lit windows, in floors
      vec3 wc = mix(vec3(.35, .9, 1.), vec3(1., .45, .85), step(.75, h1(g + 7.)));
      float pulse = .55 + .45 * sin(uT * 1.3 + vW.y * .08 + vW.x * .02);
      vec3 sc = vS > 1.5 ? vec3(1., .25, .75) : vec3(.2, .95, 1.);
      vec3 glow = wc * win * (.25 + 1.1 * uNight) + sc * step(.5, vS) * pulse * (.5 + 1.6 * uNight);
      float h = clamp((vW.y - uY0) / uH, 0., 1.), hz = clamp(uHaze + pow(1. - h, 2.) * .55 - h * .1, 0., .9);   // fog at the feet, clear higher up
      c = mix(c, uFog, hz) + glow * (1. - hz * .75);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }); }
// ---- geometry: merged boxes, each tagged aS (0 body, 1 cyan seam, 2 magenta seam)
function cybRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function cybBox(L, w, h, d, x, y, z, s = 0) { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); g.translate(x, y, z);
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(s), 1)); L.push(g); return g; }
function cybGeo(G, s) { const q = G.index ? G.toNonIndexed() : G; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
  q.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(s), 1)); return q; }
// a ROBOTIC TOWER at bearing / dist: stacked setback blocks with side fins, seams up two faces, collars, a mast; returns its top (for a light)
function cybTower(L, R, bear, dist, H, W, lights) {
  const part = []; let y = CYB.y0, w = W, d = W * (.7 + R() * .3); const nSeg = 3 + Math.floor(R() * 3);
  for (let i = 0; i < nSeg; i++) { const sh = (H - (y - CYB.y0)) * (i === nSeg - 1 ? 1 : .35 + R() * .25);
    cybBox(part, w, sh, d, 0, y + sh / 2, 0);
    if (R() < .7) for (const sx of [-1, 1]) cybBox(part, w * .12, sh * .8, d * .5, sx * (w / 2 + w * .05), y + sh * .45, 0);   // side fins
    const sc = R() < .5 ? 1 : 2; for (const sx of [-.28, .28]) cybBox(part, .7, sh * .88, .5, sx * w, y + sh / 2, -d / 2 - .25, sc);   // seams down the face
    if (R() < .6) cybBox(part, w + 1.2, .9, d + 1.2, 0, y + sh - .45, 0, 2);   // a glowing collar at the setback
    y += sh; w *= .62 + R() * .2; d *= .62 + R() * .2; if (y > CYB.y0 + H - 2) break; }
  const mh = H * (.12 + R() * .12); cybBox(part, .9, mh, .9, 0, y + mh / 2, 0); cybBox(part, w * .9, .5, .5, 0, y + mh * .55, 0);   // the mast + a crossbar
  const x = Math.sin(bear) * dist, z = Math.cos(bear) * dist, ry = bear + Math.PI;   // the seamed face toward the city
  for (const g of part) { g.rotateY(ry); g.translate(x, 0, z); L.push(g); }
  lights.push([x, y + mh, z], [x + Math.cos(ry) * W * .45, y - 2, z - Math.sin(ry) * W * .45]); }
// blinking aircraft lights (one Points draw per layer): red, each its own phase
function cybLights(P) { const g = new THREE.BufferGeometry(), ph = new Float32Array(P.length);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); for (let i = 0; i < P.length; i++) ph[i] = Math.random(); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: CYBU.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aPh; uniform float uT; varying float vA; void main() { vA = step(.55, fract(uT * .5 + aPh)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 5.; }',
    fragmentShader: 'varying float vA; void main() { float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(vec3(1., .25, .3) * vA * 1.6 * (1. - r * 1.6), 1.); }' }));
  m.frustumCulled = false; m.renderOrder = -3; return m; }
{ const R = cybRng(4242);
  // LAYER 0: squat towers / arcology blocks, ~180 m, gaps between them
  { const L = [], lt = []; for (const [bear, H, W] of [[-.45, 52, 16], [-.12, 38, 22], [.3, 60, 14], [.85, 44, 18], [1.6, 56, 15], [2.3, 40, 20], [2.95, 62, 13], [-2.5, 48, 17], [-1.75, 58, 14], [-1.1, 36, 24]])
      cybTower(L, R, bear + (R() - .5) * .1, 172 + R() * 20, H + R() * 8, W, lt);
    const m = new THREE.Mesh(mergeGeometries(L), cybMat(CYB.haze[0], 80)); m.frustumCulled = false; m.renderOrder = -3; cybL[0].add(m, cybLights(lt)); }
  // LAYER 1: slender spires, taller and fewer, ~240 m
  { const L = [], lt = []; for (const [bear, H, W] of [[-.75, 95, 9], [.12, 118, 8], [.58, 82, 11], [1.25, 104, 9], [2.05, 90, 10], [2.7, 112, 8], [-2.15, 100, 9], [-1.4, 86, 11]])
      cybTower(L, R, bear + (R() - .5) * .12, 232 + R() * 22, H + R() * 10, W, lt);
    const m = new THREE.Mesh(mergeGeometries(L), cybMat(CYB.haze[1], 130)); m.frustumCulled = false; m.renderOrder = -3; cybL[1].add(m, cybLights(lt)); }
  // LAYER 2: THE RING on the horizon (tilted, half sunk in the haze) + its energy band, and FLOATING structures high up
  { const rb = .35, rd = 300, rx = Math.sin(rb) * rd, rz = Math.cos(rb) * rd;
    const ring = new THREE.Mesh(cybGeo(new THREE.TorusGeometry(78, 5.5, 10, 96), 0), cybMat(CYB.haze[2], 170));
    ring.position.set(rx, 38, rz); ring.rotation.set(0, rb + .25, .18); ring.frustumCulled = false; ring.renderOrder = -3;
    const band = new THREE.Mesh(new THREE.TorusGeometry(72, 1.4, 6, 128), new THREE.ShaderMaterial({ uniforms: { uT: CYBU.uT, uNight: CYBU.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uT, uNight; varying vec2 vU; void main() { float b = pow(.5 + .5 * sin(vU.x * 6.2832 * 6. - uT * .7), 6.); vec3 c = mix(vec3(.2, .95, 1.), vec3(1., .3, .8), .5 + .5 * sin(vU.x * 6.2832 * 2. + uT * .2)); gl_FragColor = vec4(c * (.25 + b) * (.45 + .9 * uNight), 1.); }' }));
    band.position.copy(ring.position); band.rotation.copy(ring.rotation); band.frustumCulled = false; band.renderOrder = -3;
    CYB.ring = ring; CYB.band = band;
    const F = [];   // floating structures: two broken ring arcs, a megaframe (a box of beams), a hovering platform with a stub tower
    for (const [bear, dist, y, r, arc, tilt] of [[1.9, 285, 118, 30, 2.3, .5], [-1.35, 290, 102, 22, 1.7, -.4]]) { const t = cybGeo(new THREE.TorusGeometry(r, 2.4, 6, 32, arc), 0);
      t.rotateX(tilt); t.rotateY(bear + Math.PI / 2); t.translate(Math.sin(bear) * dist, y, Math.cos(bear) * dist); F.push(t); }
    { const bear = -2.55, dist = 280, x0 = Math.sin(bear) * dist, z0 = Math.cos(bear) * dist, y0 = 92, s = 34, b = 1.6, part = [];
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cybBox(part, b, s, b, a * s / 2, 0, c * s / 2); cybBox(part, s, b, b, 0, a * s / 2, c * s / 2, a < 0 ? 0 : 1); cybBox(part, b, b, s, a * s / 2, c * s / 2, 0); }
      for (const g of part) { g.rotateY(bear + .4); g.rotateX(.2); g.translate(x0, y0, z0); F.push(g); } }
    { const bear = .95, dist = 275, x0 = Math.sin(bear) * dist, z0 = Math.cos(bear) * dist, part = [];
      cybBox(part, 36, 3, 22, 0, 0, 0); cybBox(part, 37, .8, 23, 0, -1.8, 0, 2); cybBox(part, 9, 16, 9, -6, 9.5, 2); cybBox(part, .6, 14, .4, -6, 9.5, -2.7, 1); cybBox(part, 6, 9, 6, 9, 6, -3);
      for (const g of part) { g.rotateY(bear + Math.PI); g.translate(x0, 84, z0); F.push(g); } }
    const fl = new THREE.Mesh(mergeGeometries(F), cybMat(.1, 200)); fl.frustumCulled = false; fl.renderOrder = -3; CYB.float = fl;
    cybL[2].add(ring, band, fl); } }
function cybTick(dt) { CYB.t += dt; CYBU.uT.value = CYB.t; try { snpTick(); } catch (e) {} if (typeof xlTick === 'function') try { xlTick(dt); } catch (e) {} /* (12zx) the Christmas lights */ cldTick(); blfTick(); sklTick(); if (WX.tick) WX.tick(dt); if (WX.gtick) WX.gtick(dt); if (BACKDROP !== 'CYBER' && BACKDROP !== 'HORIZON' && BACKDROP !== 'SKYLINE') return;
  cybL.forEach((g, i) => { const s = CYB.par[i], cl = CYB.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    g.position.set(camera.position.x + ox, 0, camera.position.z + oz); });
  if (CYB.ring) { CYB.ring.rotation.z = .18 + CYB.t * .012; /* a slow turn about its own axis (~9 min a revolution) */ CYB.band.rotation.z = CYB.ring.rotation.z; CYB.float.position.y = Math.sin(CYB.t * .12) * 3; } }

// ---------------------------------------------------------------- THE BACKDROP LIBRARY (build 474): his modelled pieces, one loader, cached --
// libLoad(name, cb) -> { geo (centred on its MEASURED bounds, the export's own node transforms baked in), size, map }; every caller of the same name
// shares one load + one geometry. First user: his broken CYBER RING (models/environment/cyber_ring.glb, 3,435 tris) replaces the procedural ring.
const LIB = new Map();
function libLoad(name, cb) { let e = LIB.get(name); if (e) { if (e.ready) cb(e); else e.q.push(cb); return; }
  LIB.set(name, e = { q: [cb], ready: false });
  gltfLoader.load((name.includes('/') ? 'models/' : 'models/environment/') + name + '.glb?v=' + BUILD,   /* (1325) a name with a folder = models/<name> */ g => { g.scene.updateMatrixWorld(true); const parts = [];
    g.scene.traverse(o => { if (o.isMesh) { const q = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); parts.push(q.index ? q.toNonIndexed() : q); if (!e.map) e.map = o.material.map; } });
    const geo = parts.length > 1 ? mergeGeometries(parts) : parts[0]; geo.computeBoundingBox(); const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3());
    geo.translate(-c.x, -c.y, -c.z); e.size = bb.getSize(new THREE.Vector3()); e.geo = geo; e.tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3; e.ready = true; e.q.forEach(f => f(e)); e.q = null; },
    undefined, err => console.warn('backdrop lib', name, err)); }
// its look in the backdrop: his texture, lit soft from the sky, darker at night with the CYAN panels of the texture glowing; fog only at the foot
function cybTexMat(map, haze, Y0, H) { return new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { ...CYBU, uMap: { value: map }, uHaze: { value: haze }, uY0: { value: Y0 }, uH: { value: H } },
  vertexShader: 'varying vec3 vN, vW; varying vec2 vU; void main() { vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uT, uHaze, uY0, uH; varying vec3 vN, vW; varying vec2 vU;
    void main() { vec3 t = texture2D(uMap, vU).rgb, n = normalize(vN);
      float lit = .55 + .45 * max(dot(n, normalize(vec3(-.3, .8, -.5))), 0.);
      vec3 c = t * lit * mix(mix(vec3(.85, .8, .95), vec3(1., .75, .85), uEve), vec3(.22, .24, .42), uNight);
      float cy = smoothstep(.08, .3, t.b - t.r) * smoothstep(.25, .55, t.g);                                       // its cyan window panels
      c += t * cy * (.3 + 2.2 * uNight) * (.8 + .2 * sin(uT * 1.1 + vW.y * .05));
      float h = clamp((vW.y - uY0) / uH, 0., 1.), hz = clamp(uHaze + pow(1. - h, 2.) * .55 - h * .1, 0., .9);
      gl_FragColor = vec4(mix(c, uFog, hz), 1.);
      #include <colorspace_fragment>
    }` }); }
setTimeout(() => { if ((BACKDROP !== 'CYBER' && BACKDROP !== 'HORIZON' && BACKDROP !== 'SKYLINE') || !CYB.ring) return; // (after the module has run: gltfLoader is declared in a later part)
  libLoad('cyber_ring', e => { const R = CYB.ring, k = 168 / Math.max(e.size.x, e.size.y);          // colossal: ~168 m across, where the procedural ring stood
    const m = new THREE.Mesh(e.geo, cybTexMat(e.map, CYB.haze[2], CYB.y0, 170)); m.scale.setScalar(k); m.position.copy(R.position); m.rotation.copy(R.rotation);
    m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; R.parent.add(m); R.visible = false; CYB.ring = m; CYB.ringModel = e;
    CYB.band.scale.setScalar(Math.min(e.size.x, e.size.y) * k * .5 * .86 / 72); }); }, 0);

// ---------------------------------------------------------------- CLOUD CARDS (build 504, his: "I thought we could use these just as images"): his painted
// cloud sheet (images/sky/clouds_magenta.webp, 2000x667, one atlas) as upright camera-facing CARDS in three drifting depth layers, composed with the
// sky (framing the ring and the skyline, gaps where the moon / nebula show): BIG cumulus far out near the horizon, MEDIUM / SMALL higher up, the
// soft MIST clouds low at the foot of the backdrop. One InstancedBufferGeometry (one draw), premultiplied alpha (no dark fringes), unfogged but
// lightly hazed; tinted by the time of day and kept magenta / violet at night with a gentle glow. Perf panel LOOK: CLOUDS NORMAL / DENSE / SPARSE / OFF.
const CLD = { W: 2000, H: 667, par: [.012, .03, .05], parMax: [5, 10, 14], spin: [.0035, .006, .0025], mode: (() => { try { const v = localStorage.getItem('santa.clouds'); return ['NORMAL', 'DENSE', 'SPARSE', 'OFF'].includes(v) ? v : 'NORMAL'; } catch (e) { return 'NORMAL'; } })(),
  // atlas rects [x0, y0, x1, y1] (px, measured from the sheet's alpha): big cumulus, medium, the small one, the mist
  R: { B1: [16, 8, 908, 316], B2: [548, 224, 1460, 480], B3: [1256, 60, 1984, 296], M1: [772, 16, 1048, 116], M2: [1012, 40, 1384, 172], M3: [56, 320, 504, 456], M4: [1496, 316, 1940, 424],
       S1: [564, 68, 708, 112], F1: [20, 440, 800, 664], F2: [790, 504, 1240, 646], F3: [1252, 416, 1988, 664] },
  // [rect, bearing, dist, y (centre), width m, layer] -- priority order: the first ones stay on SPARSE
  // (build 712, his: "we don't have any NEAR clouds -- all the clouds are behind the mountains... primary, close, medium, far"): in HORIZON, low BANKS
  // drift between the ranges (in front of the near cliffs + the mid ridges) and a few WISPS hang 45-75 m up over the city, ~80 m out (CLD.nearRows)
  list: [['B1', -.3, 330, 46, 190, 0], ['B3', 1.05, 325, 52, 170, 0], ['F1', .55, 215, 9, 120, 2], ['M2', -1.0, 260, 120, 80, 1], ['B2', 2.35, 320, 44, 200, 0], ['F3', -1.6, 215, 8, 125, 2],
         ['M1', .2, 255, 150, 54, 1], ['M3', 1.75, 262, 108, 72, 1], ['B1', -2.25, 328, 50, 185, 0], ['F2', 2.0, 212, 7, 90, 2], ['M4', -2.8, 258, 128, 66, 1], ['S1', -.65, 250, 168, 32, 1],
         ['B3', 3.0, 322, 48, 175, 0], ['F1', -2.6, 214, 9, 115, 2], ['M2', 2.85, 262, 136, 76, 1], ['F2', -.9, 210, 6, 85, 2], ['S1', 1.35, 252, 160, 30, 1], ['M3', -1.95, 260, 100, 70, 1]] };
if (BACKDROP === 'HORIZON') { const near = [['F1', .9, 168, 16, 150, 2], ['M2', -.5, 84, 58, 46, 2], ['F3', -1.25, 165, 13, 140, 2], ['S1', .4, 78, 72, 26, 2], ['F2', 2.5, 232, 24, 120, 2],
    ['M4', 2.2, 88, 50, 40, 2], ['F1', -2.3, 170, 18, 150, 2], ['M1', -2.75, 80, 64, 34, 2], ['F2', 1.6, 236, 26, 110, 2], ['M3', 1.15, 90, 46, 44, 2], ['F3', -.05, 230, 22, 130, 2]];
  CLD.list.splice(2, 0, ...near); CLD.nearN = near.length; }
if (BACKDROP === 'SKYLINE') for (const c of CLD.list) if (c[5] === 0) { c[2] = 605; c[3] += 40; c[4] *= 1.6; }   /* (horizon follow-up) the big cumulus BEHIND the far ring (they hid its towers) -- in front of the fog wall */
CLD.n = { DENSE: CLD.list.length, NORMAL: 13 + (CLD.nearN || 0), SPARSE: 7 + Math.min(4, CLD.nearN || 0), OFF: 0 };
const cldU = { uMap: { value: null }, uT: CYBU.uT, uWarm: CYBU.uWarm, uFog: MTNU.uFog, uNight: MTNU.uNight, uEve: MTNU.uEve, uOff0: { value: new THREE.Vector3() }, uOff1: { value: new THREE.Vector3() }, uOff2: { value: new THREE.Vector3() }, uStorm: WETU.uStorm, uFlash: WETU.uFlash };
const cldMesh = (() => { const P = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = P.index; g.setAttribute('position', P.attributes.position);
  const n = CLD.list.length, aP = new Float32Array(n * 4), aS = new Float32Array(n * 2), aR = new Float32Array(n * 4);
  CLD.list.forEach(([k, b, d, y, w, L], i) => { const r = CLD.R[k], h = w * (r[3] - r[1]) / (r[2] - r[0]);
    aP.set([b, d, y, L], i * 4); aS.set([w, h], i * 2); aR.set([r[0] / CLD.W, 1 - r[3] / CLD.H, r[2] / CLD.W, 1 - r[1] / CLD.H], i * 4); });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 2)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4));
  g.instanceCount = CLD.n[CLD.mode];
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: cldU, transparent: true, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aP, aR; attribute vec2 aS; uniform float uT; uniform vec3 uOff0, uOff1, uOff2; varying vec2 vU; varying float vHz, vB, vX, vWY;
      void main() { float L = aP.w, b = aP.x + uT * (L < .5 ? ${CLD.spin[0]} : L < 1.5 ? ${CLD.spin[1]} : ${CLD.spin[2]});
        vec3 c = vec3(sin(b) * aP.y, aP.z, cos(b) * aP.y) + (L < .5 ? uOff0 : L < 1.5 ? uOff1 : uOff2);
        vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));   // upright: faces the camera, stays level
        vec3 wp = c + right * position.x * aS.x + vec3(0., 1., 0.) * position.y * aS.y;
        vU = mix(aR.xy, aR.zw, position.xy + .5); vB = position.y + .5; vX = position.x + .5; vWY = wp.y; vHz = L < .5 ? .22 : L < 1.5 ? .1 : .3;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uStorm, uFlash, uWarm; varying vec2 vU; varying float vHz, vB, vX, vWY;
      void main() { vec4 t = texture2D(uMap, vU); t.rgb = mix(t.rgb, dot(t.rgb, vec3(.4, .4, .2)) * vec3(.78, .8, 1.3), uWarm * .85); t.a *= smoothstep(0., .22, vB) * smoothstep(0., 10., vWY) * smoothstep(0., .1, vX) * smoothstep(1., .9, vX);   /* + both sides fade (a card's atlas rect could cut a cloud straight) */   /* + gone before the street: from above, the ground cut their low edge straight */ if (t.a < .004) discard;   /* (horizon follow-up) a soft bottom: no flat-cut cloud base from above */
        vec3 tint = mix(mix(vec3(1.), vec3(1.06, .86, .92), uEve), vec3(.8, .72, 1.05), uNight);
        vec3 c = mix(t.rgb * tint * (1. + .3 * uNight), uFog, vHz * (1. - .6 * uNight));   // a little haze by day; at night they keep their magenta and glow
        c = c * (1. - .5 * uStorm) + (t.rgb * .6 + vec3(.5, .45, .8)) * uFlash * 1.3;   // (weather) a storm darkens them, the lightning lights them from inside
        gl_FragColor = vec4(c * t.a, t.a);   // premultiplied: no dark fringe
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = -2; m.visible = CLD.mode !== 'OFF'; scene.add(m); return m; })();
new THREE.TextureLoader().load('./images/sky/clouds_magenta.webp?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; cldU.uMap.value = t; });
function cldTick() { if (!cldMesh.visible || !cldU.uMap.value) { cldMesh.visible = CLD.mode !== 'OFF' && !!cldU.uMap.value; return; }
  [cldU.uOff0, cldU.uOff1, cldU.uOff2].forEach((u, i) => { const s = CLD.par[i], cl = CLD.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    u.value.set(camera.position.x + ox, 0, camera.position.z + oz); }); }
setTimeout(() => { const b = document.createElement('button'), lbl = () => { b.textContent = 'CLOUDS: ' + CLD.mode + ' (tap = next)'; }; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = ['NORMAL', 'DENSE', 'SPARSE', 'OFF']; CLD.mode = M[(M.indexOf(CLD.mode) + 1) % M.length];
    try { localStorage.setItem('santa.clouds', CLD.mode); } catch (e) {} cldMesh.geometry.instanceCount = CLD.n[CLD.mode]; cldMesh.visible = CLD.mode !== 'OFF'; lbl(); });
  perfRow('LOOK', b); }, 0);

// ---------------------------------------------------------------- ROCK BLUFFS (build 505, his: "here are some rock bluffs as well"): his Tripo bluff strip
// (models/environment/rock_bluffs_1k.glb: his mesh untouched, 828 tris, the 2K JPEG albedo re-encoded to a 1K webp, 929 KB -> 142 KB) as big layered rock
// ridges round the city's far edge. Two pinned-parallax rings like the rest of the backdrop (far + unreachable, so visual only, no collision):
//   0  ~145-165 m  low broken ridges in the open ground past the fog, between the city and the towers
//   1  ~222-236 m  taller bluff groups behind the towers, standing on the MIST cloud cards (they share the mist's parallax so the mist stays at their feet)
// Every piece is yawed / stretched / flipped differently so repeats don't read. One InstancedMesh (one draw); its open base (the only open edges) sits
// below the horizon. Graded in the shader: soft violet day, dark at night with the magenta crystals warm and the cyan cracks glowing, hazed at the feet.
const BLF = { par: [.085, CLD.par[2]], parMax: [26, CLD.parMax[2]] };
const blfU = { ...CYBU, uMap: { value: null }, uOff0: { value: new THREE.Vector3() }, uOff1: { value: new THREE.Vector3() } };
let blfMesh = null;
setTimeout(() => { if (BACKDROP !== 'CYBER' && BACKDROP !== 'HORIZON') return;
  libLoad('rock_bluffs_1k', e => { const R = cybRng(5150), P = [];   // [bearing, dist, width, height, depth, yaw jitter, layer]
    for (const b of [.55, -1.6, 2.0, -2.6, -.9, 1.3, -.25, 2.75]) { const n = 2 + (R() < .6), d0 = 224 + R() * 10;   // far groups: mostly on the mist bearings
      for (let i = 0; i < n; i++) { const k = i ? .55 + R() * .3 : 1; P.push([b + (i ? (i & 1 ? 1 : -1) * (.09 + R() * .1) : (R() - .5) * .05), d0 + (i ? (R() - .3) * 16 : 0), (95 + R() * 60) * k, (40 + R() * 16) * (i ? .62 + R() * .25 : 1), 30 + R() * 22, (R() - .5) * .7, 1]); } }
    for (const b of [.2, 1.0, 1.85, 2.45, -2.2, -1.25, -.6, 3.05, -2.85]) P.push([b + (R() - .5) * .15, 145 + R() * 20, 55 + R() * 45, 24 + R() * 9, 22 + R() * 14, (R() - .5) * .8, 0]);   // the near low ridges
    const g = e.geo.clone(), aL = new Float32Array(P.length);
    const mat = new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { ...blfU, uY0: { value: CYB.y0 }, uH: { value: 70 } },
      vertexShader: `attribute float aL; uniform vec3 uOff0, uOff1; varying vec3 vN, vW; varying vec2 vU; varying float vL;
        void main() { vU = uv; vL = aL; vN = normalize(mat3(instanceMatrix) * normal); vec4 w = instanceMatrix * vec4(position, 1.); w.xyz += aL < .5 ? uOff0 : uOff1;
          vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uT, uY0, uH; varying vec3 vN, vW; varying vec2 vU; varying float vL;
        void main() { vec3 t = texture2D(uMap, vU).rgb, n = normalize(vN);
          float lit = .5 + .5 * max(dot(n, normalize(vec3(-.3, .8, -.5))), 0.) + .15 * max(n.y, 0.);
          float lum = dot(t, vec3(.3, .5, .2));
          vec3 rock = mix(t, vec3(lum) * vec3(.75, .62, 1.), .35);                                                  // pull his saturated purple toward the backdrop's violet steel
          vec3 c = rock * lit * mix(mix(vec3(.62, .56, .74), vec3(.8, .55, .66), uEve), vec3(.2, .18, .36), uNight);
          float cy = smoothstep(.06, .25, t.b - t.r) * smoothstep(.2, .5, t.g);                                     // the cyan cracks
          float mg = smoothstep(.55, .85, t.r) * smoothstep(.35, .6, t.b) * (1. - cy);                               // the bright magenta crystal faces
          float pulse = .75 + .25 * sin(uT * .9 + vW.x * .03 + vW.y * .2);
          c += t * (cy * (.25 + 1.8 * uNight) * pulse + mg * (.08 + .45 * uNight));
          float h = clamp((vW.y - uY0) / uH, 0., 1.), hz = clamp((vL < .5 ? .1 : .2) + pow(1. - h, 2.) * .6 - h * .1, 0., .9);
          gl_FragColor = vec4(mix(c, uFog, hz), 1.);
          #include <colorspace_fragment>
        }` });
    const m = new THREE.InstancedMesh(g, mat, P.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    P.forEach(([b, d, w, h, dp, j, L], i) => { aL[i] = L; const flip = R() < .5 ? Math.PI : 0;
      q.setFromAxisAngle(Y, b + Math.PI / 2 + j + flip);                                       // long side roughly across the line of sight
      s.set(w / e.size.x, h / e.size.y, dp / e.size.z); p.set(Math.sin(b) * d, CYB.y0 + h * .5 - 2, Math.cos(b) * d);   // base a little under the backdrop floor
      m.setMatrixAt(i, M.compose(p, q, s)); });
    g.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 1));
    blfU.uMap.value = e.map; mat.uniforms.uMap = blfU.uMap;
    m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; scene.add(m); blfMesh = m; }); }, 0);
function blfTick() { if (!blfMesh) return; blfMesh.visible = BACKDROP === 'CYBER' || BACKDROP === 'HORIZON';
  [blfU.uOff0, blfU.uOff1].forEach((u, i) => { const s = BLF.par[i], cl = BLF.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    u.value.set(camera.position.x + ox, 0, camera.position.z + oz); }); }

// ---------------------------------------------------------------- THE SKYLINE (build 1262, his: "the big background skyline being more BLACK, OMINOUS
// CYBERPUNK: buildings, towers, generators, creatures, robotic structures"). SKYLINE: CYBER (default; 00_core SKYLINE). Three depth layers of near-BLACK
// silhouettes against the aurora sky, each ONE merged mesh + one blinking-light Points draw (6 draws, ~11k tris all told), pinned parallax like the rest:
//   0  ~190-205 m  MEGASTRUCTURE blocks (stepped slabs, wide and low) + GENERATOR STACKS (clustered cylinders banded with collars, vent caps)
//   1  ~255-275 m  MONOLITH towers: tall black slabs, a crown cut at an angle, one thin accent line up the face, masts
//   2  ~320-345 m  COLOSSI: the tallest, widest blocks + robotic GANTRY arches (two legs, a beam, braces) -- with the ring layer (cybL[2]) behind them
// Our block style: near-black steel, THIN cyan / magenta accent lines + sparse slit windows that pulse, a few red blinking lights; no glow balls. Mist rings
// at each layer's feet (00_core) + the mist cloud cards; hazed into the fog only at the feet, so the tops stand black against the sky by day and by night.
/* (1325, his: "those black buildings in the background are covering up our cool TRIPO models like the squid and the ring ... silence those black buildings for now")
   the towers are OFF by default -- perf LOOK: SKYLINE TOWERS OFF / ON (santa.skltowers, live) */
const SKL = { on: (() => { try { return localStorage.getItem('santa.skltowers') === '1'; } catch (e) { return false; } })(), par: [.06, .035, .015], parMax: [24, 15, 7], g: [0, 1, 2].map(() => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; }), tris: 0, draws: 0 };
function sklMat(haze, H) { return new THREE.ShaderMaterial({ fog: false, uniforms: { ...CYBU, uHaze: { value: haze }, uY0: { value: CYB.y0 }, uH: { value: H } },
  vertexShader: 'attribute float aS; varying vec3 vN, vW; varying float vS; void main() { vS = aS; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uFog; uniform float uNight, uEve, uT, uHaze, uY0, uH; varying vec3 vN, vW; varying float vS;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() { vec3 n = normalize(vN);
      vec3 c = mix(mix(vec3(.034, .03, .048), vec3(.045, .028, .045), uEve), vec3(.012, .012, .022), uNight);   // near-black steel
      c *= .8 + .35 * max(n.y, 0.) + .15 * max(dot(n, normalize(vec3(-.4, .3, -.6))), 0.);
      float win = 0.; vec2 g = vec2(floor((vW.x + vW.z) * .32), floor(vW.y * .38));
      if (abs(n.y) < .5 && vS < .5) win = step(.93, h1(g)) * step(.62, fract(vW.y * .38)) * step(.3, fract((vW.x + vW.z) * .32));   // sparse slit windows
      vec3 wc = mix(vec3(.3, .85, 1.), vec3(1., .4, .8), step(.7, h1(g + 3.)));
      float pulse = .55 + .45 * sin(uT * 1.1 + vW.y * .05 + vW.x * .013);
      vec3 sc = vS > 1.5 ? vec3(1., .22, .7) : vec3(.18, .9, 1.);
      vec3 glow = wc * win * (.12 + .7 * uNight) + sc * step(.5, vS) * pulse * (.45 + 1.4 * uNight);
      float h = clamp((vW.y - uY0) / uH, 0., 1.), hz = clamp(uHaze * (1. - h) + pow(1. - h, 3.) * .62, 0., .92) * mix(.8, 1., uNight);   // mist ONLY at the feet (the bottom ~70 m), black above -- by day too
      c = mix(c, uFog, hz) + glow * (1. - hz * .8);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }); }
// a piece in its own frame (face toward the city = -z), set at bearing / dist
function sklPlace(L, part, bear, dist, yaw = 0) { const x = Math.sin(bear) * dist, z = Math.cos(bear) * dist; for (const g of part) { g.rotateY(bear + Math.PI + yaw); g.translate(x, 0, z); L.push(g); } }
function sklCyl(L, r, h, x, y, z, s = 0, seg = 10) { const g = cybGeo(new THREE.CylinderGeometry(r, r, h, seg, 1), s); g.translate(x, y, z); L.push(g); return g; }
// MEGASTRUCTURE block: stepped slabs, horizontal accent lines on the face, a roof rig
function sklBlock(L, R, bear, dist, H, W, lt) { const p = []; let y = CYB.y0, w = W, d = W * (.5 + R() * .3), top = CYB.y0 + H; const n = 2 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) { const sh = i === n - 1 ? top - y : (top - y) * (.45 + R() * .2); cybBox(p, w, sh, d, (R() - .5) * W * .15, y + sh / 2, 0);
    for (let k = 1; k < 4; k++) if (R() < .55) cybBox(p, w * (.55 + R() * .35), .35, .3, 0, y + sh * k / 4, -d / 2 - .15, R() < .7 ? 1 : 2);   // thin accent lines
    y += sh; w *= .55 + R() * .2; d *= .7 + R() * .2; }
  cybBox(p, w * .3, 4 + R() * 6, w * .3, 0, y + 3, 0); sklPlace(L, p, bear, dist, (R() - .5) * .3);
  lt.push([Math.sin(bear) * dist, y + 8, Math.cos(bear) * dist]); }
// GENERATOR STACK: a cluster of banded cylinders with collars + vent caps
function sklGen(L, R, bear, dist, H, lt) { const p = [], n = 2 + Math.floor(R() * 2);
  for (let i = 0; i < n; i++) { const r = 5 + R() * 4, h = H * (.65 + R() * .35), x = (i - (n - 1) / 2) * r * 2.3;
    sklCyl(p, r, h, x, CYB.y0 + h / 2, 0); sklCyl(p, r * 1.18, 1.4, x, CYB.y0 + h - 1, 0); sklCyl(p, r * .7, 3, x, CYB.y0 + h + 1.5, 0);   // body, cap collar, vent
    for (const f of [.3, .55, .8]) if (R() < .7) sklCyl(p, r * 1.04, .45, x, CYB.y0 + h * f, 0, i % 2 ? 2 : 1, 12);   // glowing bands
    lt.push([Math.sin(bear) * dist - Math.cos(bear) * x, CYB.y0 + h + 3.5, Math.cos(bear) * dist + Math.sin(bear) * x]); }   /* local x -> world, as sklPlace turns it */
  cybBox(p, n * 12, 5, 6, 0, CYB.y0 + H * .42, 0); sklPlace(L, p, bear, dist); }   // a gantry bridge across the stacks
// MONOLITH tower: a tall black slab, a slanted crown, one thin accent line up the face, a mast
function sklMono(L, R, bear, dist, H, W, lt) { const p = [], d = W * (.45 + R() * .25), sx = R() < .5 ? -1 : 1;
  cybBox(p, W, H, d, 0, CYB.y0 + H / 2, 0);
  const cr = cybBox(p, W * 1.02, W * .9, d * 1.02, 0, CYB.y0 + H + W * .2, 0); cr.translate(0, -(CYB.y0 + H), 0); cr.rotateZ(sx * .5); cr.translate(0, CYB.y0 + H - W * .15, 0);
  cybBox(p, .45, H * .92, .3, sx * W * .28, CYB.y0 + H * .46, -d / 2 - .15, R() < .6 ? 1 : 2);
  if (R() < .5) cybBox(p, W * .8, .35, .3, 0, CYB.y0 + H * (.6 + R() * .25), -d / 2 - .15, 1);
  const mh = 10 + R() * 18; cybBox(p, .7, mh, .7, 0, CYB.y0 + H + mh / 2, 0); sklPlace(L, p, bear, dist, (R() - .5) * .25);
  lt.push([Math.sin(bear) * dist, CYB.y0 + H + mh, Math.cos(bear) * dist]); }
// GANTRY arch: a robotic structure -- two legs, a beam, braces, an accent spine
function sklArch(L, R, bear, dist, H, S, lt) { const p = [], t = 5;
  for (const sx of [-1, 1]) { cybBox(p, t, H, t * 1.4, sx * S / 2, CYB.y0 + H / 2, 0); const b = cybBox(p, t * .5, S * .5, t * .5, 0, 0, 0); b.rotateZ(sx * .78); b.translate(sx * S * .32, CYB.y0 + H - S * .16, 0); }   /* the braces */
  cybBox(p, S + t * 2, t * 1.6, t * 1.6, 0, CYB.y0 + H, 0); cybBox(p, S * .8, .4, .3, 0, CYB.y0 + H - t * .2, -t * .85, 2);
  cybBox(p, 14, 22, 12, 0, CYB.y0 + H + 11 + t * .8, 0); cybBox(p, .4, 18, .3, 0, CYB.y0 + H + 11 + t * .8, -6.2, 1);   // the head block on the beam
  sklPlace(L, p, bear, dist); lt.push([Math.sin(bear) * dist, CYB.y0 + H + 24, Math.cos(bear) * dist]); }
if (BACKDROP === 'SKYLINE') { const R = cybRng(1262), haze = [.06, .1, .15], HH = [70, 75, 80], D = [[188, 18], [255, 22], [322, 25]];
  const add = (li, L, lt) => { const g = mergeGeometries(L); const m = new THREE.Mesh(g, sklMat(haze[li], HH[li])); m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false;
    SKL.g[li].add(m, cybLights(lt.filter(Boolean))); SKL.tris += g.attributes.position.count / 3; SKL.draws += 2; };
  { const L = [], lt = []; for (let i = 0; i < 16; i++) { const b = i / 16 * 6.2832 + (R() - .5) * .22, d = D[0][0] + R() * D[0][1];
      if (R() < .38) sklGen(L, R, b, d, 34 + R() * 26, lt); else sklBlock(L, R, b, d, 28 + R() * 34, 26 + R() * 30, lt); } add(0, L, lt); }
  { const L = [], lt = []; for (let i = 0; i < 18; i++) { const b = i / 18 * 6.2832 + .17 + (R() - .5) * .2, d = D[1][0] + R() * D[1][1];
      sklMono(L, R, b, d, 85 + R() * 85, 9 + R() * 9, lt); if (R() < .35) sklMono(L, R, b + .045, d + 8, 55 + R() * 40, 7 + R() * 5, lt); } add(1, L, lt); }
  { const L = [], lt = []; for (let i = 0; i < 9; i++) { const b = i / 9 * 6.2832 + .4 + (R() - .5) * .25, d = D[2][0] + R() * D[2][1];
      if (i % 3 === 1) sklArch(L, R, b, d, 120 + R() * 50, 60 + R() * 30, lt); else sklBlock(L, R, b, d, 150 + R() * 110, 45 + R() * 30, lt); } add(2, L, lt); } }
function sklTick() { tbdTick(); hznTick(); if (BACKDROP !== 'SKYLINE') return; for (const g of SKL.g) g.visible = SKL.on; if (!SKL.on) return;
  SKL.g.forEach((g, i) => { const s = SKL.par[i], cl = SKL.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    g.position.set(camera.position.x + ox, 0, camera.position.z + oz); }); }
setTimeout(() => { if (window.JAX) window.JAX.skl = { SKL, TBD, BACKDROP, SKYLINE, TIME, setTime: typeof setTime === 'function' ? setTime : null, CYB }; }, 0);

setTimeout(() => { if (typeof perfRow !== 'function' || BACKDROP !== 'SKYLINE') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKYLINE TOWERS ' + (SKL.on ? 'ON' : 'OFF') + ' (the black blocks)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKL.on = !SKL.on; try { localStorage.setItem('santa.skltowers', SKL.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0);

// ---------------------------------------------------------------- THE TRIPO BACKDROP (build 1325, his: "I want the squid and the ring and other models like that to show
// ... do more of the other stuff; we'll make a few more so it's not all the same"). His own Tripo models laid round the horizon at varied distances + sizes,
// featured (no towers in front of them): floating machine islands with their cables hanging (ceiling_machine), floating pads (platform_machine), giant
// PORTAL gates standing on the horizon, more broken RINGS hung tilted in the sky, a dormant giant ROBOT + a MECH standing far off like landmarks, and his
// JET ships crossing the sky slowly. Each model = ONE instanced draw; pinned parallax like the rest; lit soft from the sky, its cyan / magenta bits
// glowing at night, hazed by its own distance (+ a little at the feet). Under SKYLINE: CYBER. Perf LOOK: TRIPO SKY PIECES ON / OFF (santa.tbd)
const TBD = { on: (() => { try { return localStorage.getItem('santa.tbd') !== '0'; } catch (e) { return true; } })(), par: .03, parMax: 12, g: new THREE.Group(), live: [], tris: 0, draws: 0,
  // file, [bearing, dist m, y m (centre; 'G' = standing on the horizon floor), size m (longest side), yaw, tilt x, tilt z], move ({ sp: m/s round her } for ships)
  rows: [
    /* (his: 'a thing in the sky ... looks like the top platform on the ceiling [of the select screen] ... part of it's not solid ... almost a flying saucer') the
       (1422, his: that one he did NOT mind -- the underside faces down, the cables read; restored) */
    { f: 'ceiling_machine', at: [[-.55, 262, 96, 74, .4, 0, .05], [2.62, 305, 132, 98, 2.1, 0, -.06], [1.68, 222, 72, 46, -.8, 0, .08], [-2.35, 285, 150, 60, 1.2, 0, 0]] },
    { f: 'platform_machine', skyOff: 1, at: [[.28, 204, 58, 40, .9, .06, 0], [-1.62, 244, 86, 56, -.3, -.05, .04], [3.02, 282, 108, 62, 1.9, 0, .05], [1.05, 176, 44, 28, 0, .1, 0]] },
    { f: 'portal', at: [[.92, 298, 'G', 112, Math.PI, 0, 0], [-2.18, 338, 'G', 145, Math.PI, 0, 0]] },
    { f: 'cyber_ring', at: [[-1.02, 332, 120, 125, .3, .5, .2], [2.22, 252, 92, 72, -.4, -.3, .55], [-.12, 360, 170, 150, .1, 1.2, 0]] },
    { f: './robot_01', giant: true, at: [[-2.82, 330, 'G', 150, Math.PI, 0, 0]] },
    { f: './mech_02', giant: true, at: [[1.38, 318, 'G', 128, Math.PI, 0, 0]] },
    { f: 'vehicles/jet', ship: true, at: [[0, 190, 78, 34], [3.1, 236, 104, 44]], sp: 7 } ] };
TBD.g.name = 'tripo_backdrop'; scene.add(TBD.g);
function tbdMat(map) { return new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { ...CYBU, uMap: { value: map }, uY0: { value: CYB.y0 } },
  vertexShader: 'varying vec3 vN, vW; varying vec2 vU; varying float vD; void main() { vU = uv; mat4 M = modelMatrix * instanceMatrix; vN = normalize(mat3(M) * normal); vec4 w = M * vec4(position, 1.); vW = w.xyz; vD = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uT, uY0; varying vec3 vN, vW; varying vec2 vU; varying float vD;
    void main() { vec3 t = texture2D(uMap, vU).rgb, n = normalize(vN);
      float lit = .55 + .45 * max(dot(n, normalize(vec3(-.3, .8, -.5))), 0.);
      vec3 c = t * lit * mix(mix(vec3(.9, .85, .98), vec3(1., .78, .88), uEve), vec3(.3, .3, .5), uNight);
      float l = max(t.r, max(t.g, t.b)), cy = smoothstep(.08, .3, t.b - t.r) * smoothstep(.3, .6, t.g), mg = smoothstep(.55, .85, t.r) * smoothstep(.35, .7, t.b) * step(t.g, .45);   // his cyan panels + magenta lights
      c += t * (cy + mg * .8) * (.35 + 2.1 * uNight) * (.8 + .2 * sin(uT * 1.1 + vW.y * .05 + vW.x * .02));
      float hz = clamp(.32 * sqrt(vD / 300.) + pow(1. - clamp((vW.y - uY0) / 40., 0., 1.), 3.) * .45, 0., .85) * (1. - .35 * (cy + mg));   // its own distance + the feet; its lights cut through
      gl_FragColor = vec4(mix(c, uFog, hz), 1.);
      #include <colorspace_fragment>
    }` }); }
const _tbM = new THREE.Matrix4(), _tbQ = new THREE.Quaternion(), _tbE = new THREE.Euler(), _tbP = new THREE.Vector3(), _tbS = new THREE.Vector3();
/* (1340, his: the giant ROBOT "stands out -- the wrong colours, way too massive"; the mech is tan / olive too) the GIANTS are off by default, not even loaded:
   perf LOOK: TRIPO GIANTS OFF / ON (santa.tbdgiants, next load). The rest keeps his cyan / magenta / dark palette */
TBD.giants = (() => { try { return localStorage.getItem('santa.tbdgiants') === '1'; } catch (e) { return false; } })();
setTimeout(() => { if (BACKDROP !== 'SKYLINE' || MEMSAFE.low) return; /* (1433) LOW MEMORY: no backdrop GLBs (their meshes + maps) */ for (const R of TBD.rows) if (!R.off && !(R.skyOff && SKT.on) /* (sky traffic) his ships replace the floating pads */ && (!R.giant || TBD.giants)) libLoad(R.f, e => { const k = 1 / Math.max(e.size.x, e.size.y, e.size.z), m = new THREE.InstancedMesh(e.geo, tbdMat(e.map || null), R.at.length);
    m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; const L = { R, m, k, e };
    R.at.forEach((a, i) => { if (R.ship) return; const [b, d, y, sz, yaw, tx, tz] = a, sc = sz * k, h = e.size.y * sc, yy = y === 'G' ? CYB.y0 + h / 2 - 2 : y;
      _tbP.set(Math.sin(b) * d, yy, Math.cos(b) * d); _tbE.set(tx, b + Math.PI + yaw, tz); m.setMatrixAt(i, _tbM.compose(_tbP, _tbQ.setFromEuler(_tbE), _tbS.setScalar(sc))); });
    TBD.g.add(m); TBD.live.push(L); TBD.tris += e.tris * R.at.length; TBD.draws++; try { if (typeof pickWarm === 'function') pickWarm(m); } catch (er) {} }); }, 0);
function tbdTick() { const G = TBD.g; G.visible = BACKDROP === 'SKYLINE' && TBD.on && TBD.live.length > 0; if (!G.visible) return;
  let ox = -camera.position.x * TBD.par, oz = -camera.position.z * TBD.par; const dd = Math.hypot(ox, oz); if (dd > TBD.parMax) { ox *= TBD.parMax / dd; oz *= TBD.parMax / dd; } G.position.set(camera.position.x + ox, 0, camera.position.z + oz);
  for (const L of TBD.live) { if (!L.R.ship) continue; const R = L.R, T = CYB.t;   // the ships: slow loops round the city, a gentle bank + bob
    R.at.forEach((a, i) => { const [b0, d, y, sz] = a, w = R.sp / d * (i % 2 ? -1 : 1), b = b0 + T * w, sc = sz * L.k; _tbP.set(Math.sin(b) * d, y + 4 * Math.sin(T * .3 + i * 2), Math.cos(b) * d);
      _tbE.set(.04 * Math.sin(T * .4 + i), b + (w > 0 ? Math.PI / 2 : -Math.PI / 2), (w > 0 ? -1 : 1) * .12);   /* (1340, his: 'the jets fly BACKWARDS') nose along the path (the model's nose is +z), banked INTO the turn */ L.m.setMatrixAt(i, _tbM.compose(_tbP, _tbQ.setFromEuler(_tbE), _tbS.setScalar(sc))); });
    L.m.instanceMatrix.needsUpdate = true; } }
setTimeout(() => { if (typeof perfRow !== 'function' || BACKDROP !== 'SKYLINE') return; const b = document.createElement('button'), lb = () => b.textContent = 'TRIPO SKY PIECES ' + (TBD.on ? 'ON' : 'OFF') + (TBD.draws ? ' (' + TBD.draws + ' draws, ' + Math.round(TBD.tris / 1000) + 'k tris)' : ''); lb(); setTimeout(lb, 8000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TBD.on = !TBD.on; try { localStorage.setItem('santa.tbd', TBD.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b);
  const g = document.createElement('button'), lg = () => g.textContent = 'TRIPO GIANTS (robot + mech) ' + (TBD.giants ? 'ON' : 'OFF') + ' -- next load'; lg();
  g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TBD.giants = !TBD.giants; try { localStorage.setItem('santa.tbdgiants', TBD.giants ? '1' : '0'); } catch (er) {} lg(); }); perfRow('LOOK', g);
  if (window.JAX) window.JAX.tbd = TBD; }, 0);

// ---------------------------------------------------------------- THE HORIZON BREAKERS (his, Dec 9: "the biggest thing I wanna do is break up the literal
// straight line of the horizon ... that horizon line needs to go one way or another"; he flies 100 m+ with the jet, so it must hold from the street AND
// from high up). Under SKYLINE (the default). The ruler line was the 280 m ground square (01 ground, fogged flat) ending against the sky. Now, all round 360:
//   FLOOR   a fog-coloured disc out to ~600 m under the ground square (a faint hazed city sprawl on it), so the ground never ENDS in an edge
//   CITY    ~170-215 m  an irregular skyline: blocks with setbacks, slim towers + spires, antenna clusters, tower CRANES; gaps; the darkest layer
//   MEGA    ~270-335 m  mechanical megastructures: generator stacks, monoliths, gantry arches, cooling towers, robot frames (the SKL builders + new)
//   BLUFFS  ~400-470 m  mesas: HZN.rows (his rock_bluffs model now; drop new skyline GLBs in as rows: f, n, dist, h, w, layer)
//   RIDGE   ~455 + 560 m  two continuous jagged ridges (mesa steps), the lightest: they close the floor's far edge from any height
// Darker near, lighter far (mixed toward the fog by layer); each layer's FEET melt into the fog so no layer meets the ground in a line; lit windows +
// thin cyan / magenta accents at night, the red aircraft blinkers; no glow balls. Pinned parallax like the rest. ~7 draws.
// Perf LOOK: HORIZON <layer> ON / OFF (santa.hzn.<layer>, live).
const HZN = { on: {}, g: {}, tris: 0, draws: 0, ids: ['floor', 'city', 'mega', 'bluffs', 'ridge', 'cfar', 'cmark', 'cmid', 'cnear', 'terr', 'edge'],
  terrain: (() => { try { return localStorage.getItem('santa.hzterrain') !== '0'; } catch (e) { return true; } })(), tdraws: 0, ttris: 0,
  cards: (() => { try { return localStorage.getItem('santa.hzcards') !== '0'; } catch (e) { return true; } })(), cdraws: 0, ctris: 0, cardIds: ['cfar', 'cmark', 'cmid', 'cnear'], fogStreet: .8,
  /* (follow-up) the cards RIDE UP as she climbs (this share of her height over 20 m): a far skyline stays on the horizon line from any height, sitting on the
     fog wall -- so from the jetpack she never looks DOWN on a ring of cards (a ring seen from above bows into a hump); at street level nothing moves */
  lift: { cfar: 1, cmark: .97, cmid: .97, cnear: .94 },
  par: { floor: 0, city: .06, mega: .035, bluffs: .02, ridge: .008, cfar: .006, cmark: .012, cmid: .02, cnear: .04, terr: 0, edge: .05 }, parMax: { floor: 0, city: 24, mega: 15, bluffs: 9, ridge: 5, cfar: 4, cmark: 6, cmid: 9, cnear: 14, terr: 0, edge: 18 },
  tone: { city: .14, mega: .3, bluffs: .3, ridge: [.46, .66] },   // how far toward the fog each layer sits (darker near, lighter far)
  rows: [ { f: 'rock_bluffs_1k', layer: 'bluffs', n: 16, dist: [400, 470], h: [42, 92], w: [130, 220], seed: 77 } ] };
for (const id of HZN.ids) { HZN.on[id] = (() => { try { return localStorage.getItem('santa.hzn.' + id) !== '0'; } catch (e) { return true; } })();
  const g = new THREE.Group(); g.name = 'hzn.' + id; g.visible = false; scene.add(g); HZN.g[id] = g; }
function hznMat(tone, feet) { return new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { ...CYBU, uTone: { value: tone }, uY0: { value: CYB.y0 }, uFeet: { value: feet } },
  vertexShader: 'attribute float aS; varying vec3 vN, vW; varying float vS; void main() { vS = aS; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uFog; uniform float uNight, uEve, uT, uTone, uY0, uFeet; varying vec3 vN, vW; varying float vS;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      bool rock = vS > 2.5;
      vec3 c = rock ? mix(mix(vec3(.16, .12, .22), vec3(.2, .12, .2), uEve), vec3(.05, .045, .09), uNight)
                    : mix(mix(vec3(.05, .045, .07), vec3(.06, .04, .06), uEve), vec3(.016, .016, .03), uNight);   // ridge rock / near-black steel
      c *= .78 + .3 * max(n.y, 0.) + .22 * max(dot(n, normalize(vec3(-.4, .35, -.6))), 0.);
      float win = 0.; vec2 g = vec2(floor((vW.x + vW.z) * .36), floor(vW.y * .42));
      if (abs(n.y) < .5 && vS < .5) win = step(.88, h1(g)) * step(.55, fract(vW.y * .42)) * step(.25, fract((vW.x + vW.z) * .36));   // slit windows, in floors
      vec3 wc = mix(vec3(.35, .88, 1.), vec3(1., .42, .8), step(.72, h1(g + 5.)));
      float pulse = .55 + .45 * sin(uT * 1.1 + vW.y * .05 + vW.x * .013);
      vec3 sc = vS > 1.5 ? vec3(1., .22, .7) : vec3(.18, .9, 1.);
      vec3 glow = wc * win * (.1 + .8 * uNight) + (rock ? vec3(0.) : sc * step(.5, vS) * pulse * (.4 + 1.4 * uNight));
      c = mix(c, uFog, uTone * (1. - .35 * uNight));                                                    // the layer's distance: lighter far
      float h = clamp((vW.y - uY0) / uFeet, 0., 1.), hz = pow(1. - h, 2.2);                             // the FEET melt into the fog: no ground line
      c = mix(c, uFog, hz) + glow * (1. - uTone * .6) * (1. - hz * .85);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }); }
function hznCone(L, r, h, x, y, z, s = 0, seg = 6) { const g = cybGeo(new THREE.ConeGeometry(r, h, seg, 1), s); g.translate(x, y, z); L.push(g); return g; }
// THE CITY SKYLINE: one building (or crane) at bearing / dist, face toward the city = -z
function hznBuilding(L, R, bear, dist, lt) { const p = [], y0 = CYB.y0, r = R(), H = 14 + (r < .6 ? 8 + R() * 22 : r < .92 ? 26 + R() * 22 : 46 + R() * 26), W = 9 + R() * 17, k = R();   /* above the backdrop floor (y0 -14): mostly 8-30 m over the street, a few to 85 */
  let top = y0 + H;
  if (k < .5) { let y = y0, w = W, d = W * (.55 + R() * .35); const n = 1 + Math.floor(R() * 3);   // a block with setbacks
    for (let i = 0; i < n; i++) { const sh = i === n - 1 ? top - y : (top - y) * (.5 + R() * .25); cybBox(p, w, sh, d, (R() - .5) * W * .2, y + sh / 2, 0);
      if (R() < .45) cybBox(p, w * (.5 + R() * .4), .35, .3, 0, y + sh * (.3 + R() * .6), -d / 2 - .15, R() < .7 ? 1 : 2);
      y += sh; w *= .55 + R() * .25; d *= .65 + R() * .25; }
    if (R() < .6) for (let i = 0, m = 1 + Math.floor(R() * 3); i < m; i++) { const ah = 4 + R() * 10; cybBox(p, .5, ah, .5, (R() - .5) * w, top + ah / 2, (R() - .5) * d); top = Math.max(top, y0 + H + ah); }   // antennas
    else if (R() < .5) cybBox(p, w * .5, 3 + R() * 4, d * .5, 0, top + 2.5, 0); }
  else if (k < .75) { const w = W * .55, d = w * (.7 + R() * .3); cybBox(p, w, H, d, 0, y0 + H / 2, 0);   // a slim tower + a spire
    cybBox(p, .4, H * .9, .3, w * .3 * (R() < .5 ? -1 : 1), y0 + H * .45, -d / 2 - .15, R() < .5 ? 1 : 2);
    const sp = H * (.2 + R() * .3); hznCone(p, w * .42, sp, 0, top + sp / 2, 0, 0, 4); top += sp; }
  else if (k < .9) { const w = W * .8, d = w * .7, h2 = H * (.55 + R() * .2); cybBox(p, w, h2, d, 0, y0 + h2 / 2, 0); cybBox(p, w * .6, H - h2, d * .7, w * .15, y0 + h2 + (H - h2) / 2, 0);   // a stepped pair + mast cluster
    for (let i = 0; i < 3; i++) { const ah = 5 + R() * 12; cybBox(p, .6, ah, .6, w * (.0 + .12 * i), top + ah / 2, (i - 1) * 1.5); top = Math.max(top, y0 + H + ah); }
    cybBox(p, w * .62, .3, .3, w * .15, y0 + H - 1, -d * .35 - .2, 1); }
  else { const bh = 14 + R() * 22, mh = H + 12 + R() * 14, jl = 28 + R() * 18, cj = 12 + R() * 6, sd = R() < .5 ? 1 : -1;   // a TOWER CRANE over a low block
    cybBox(p, W, bh, W * .7, 0, y0 + bh / 2, 0); const mx = W * .3 * sd; cybBox(p, 1.8, mh, 1.8, mx, y0 + mh / 2, 0);
    cybBox(p, jl, 1.3, 1.3, mx + sd * jl / 2, y0 + mh, 0); cybBox(p, cj, 1.3, 1.3, mx - sd * cj / 2, y0 + mh, 0); cybBox(p, 3.2, 3, 2.4, mx - sd * (cj - 1.5), y0 + mh - 2, 0);
    cybBox(p, 1.4, 5, 1.4, mx, y0 + mh + 2.5, 0); const cl = 10 + R() * 18; cybBox(p, .25, cl, .25, mx + sd * jl * (.45 + R() * .45), y0 + mh - cl / 2, 0); top = y0 + mh + 5; }
  sklPlace(L, p, bear, dist, (R() - .5) * .5); if (R() < .35) lt.push([Math.sin(bear) * dist, top + .5, Math.cos(bear) * dist]); return top; }
// MEGA: a cooling tower (a lathe) + a robot frame (an articulated arm on a base) -- next to the SKL generators / monoliths / gantries / blocks
function hznCool(L, R, bear, dist, H, lt) { const p = [], r = H * (.32 + R() * .1), pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(r * (1 - .38 * Math.sin(t * Math.PI * .92)) * (1 - .12 * t), CYB.y0 + t * H)); }
  p.push(cybGeo(new THREE.LatheGeometry(pts, 14), 0)); sklCyl(p, r * .64, 1.2, 0, CYB.y0 + H * .8, 0, 2, 14);
  sklPlace(L, p, bear, dist); lt.push([Math.sin(bear) * dist, CYB.y0 + H + 1, Math.cos(bear) * dist]); }
function hznArm(L, R, bear, dist, H, lt) { const p = [], b = H * .22, sd = R() < .5 ? 1 : -1;
  cybBox(p, b * 1.6, b, b * 1.4, 0, CYB.y0 + b / 2, 0); sklCyl(p, b * .5, b * .5, 0, CYB.y0 + b * 1.2, 0, 0, 10);
  const segs = [[H * .55, .35 * sd], [H * .45, -1.05 * sd], [H * .2, -1.9 * sd]]; let x = 0, y = CYB.y0 + b * 1.4, a = 0;
  for (const [l, da] of segs) { a += da; const w = b * .38; const g = cybBox(p, w, l, w, 0, 0, 0); g.translate(0, l / 2, 0); g.rotateZ(-a); g.translate(x, y, 0);
    cybBox(p, .5, l * .8, .3, 0, 0, 0, sd > 0 ? 1 : 2).translate(0, l / 2, -w / 2 - .2).rotateZ(-a).translate(x, y, 0);
    x += Math.sin(a) * l; y += Math.cos(a) * l; sklCyl(p, w * .7, w * 1.1, x, y, 0, 0, 8); }
  sklPlace(L, p, bear, dist, (R() - .5) * .8); lt.push([Math.sin(bear) * dist, y + 2, Math.cos(bear) * dist]); }
// RIDGE: a continuous jagged ring (periodic sines, so it closes) with mesa steps, leaning back as it rises (a slope seen from above)
function hznRidge(L, R, r, N, hMin, hMax, stepH) { const fr = [3, 5, 8, 13, 21, 34, 55], A = fr.map((f, i) => 1 / Math.pow(i + 1, .9)), P = fr.map(() => R() * 6.283), H = [];
  let lo = 1e9, hi = -1e9; for (let i = 0; i < N; i++) { const a = i / N * 6.2832; let v = 0; fr.forEach((f, k) => { v += A[k] * Math.sin(f * a + P[k]); }); H.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const pos = []; const top = i => { let v = (H[i % N] - lo) / (hi - lo); v = Math.pow(v, 1.35); let h = hMin + (hMax - hMin) * v;
    if (stepH) { const q = h / stepH, f = q - Math.floor(q); h = (Math.floor(q) + THREE.MathUtils.smoothstep(f, .6, .95)) * stepH; } return h; };
  for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832, h0 = top(i), h1 = top(i + 1), l0 = r + h0 * .3, l1 = r + h1 * .3;
    const B0 = [Math.sin(a0) * r, CYB.y0, Math.cos(a0) * r], B1 = [Math.sin(a1) * r, CYB.y0, Math.cos(a1) * r], T0 = [Math.sin(a0) * l0, CYB.y0 + h0, Math.cos(a0) * l0], T1 = [Math.sin(a1) * l1, CYB.y0 + h1, Math.cos(a1) * l1];
    pos.push(...B0, ...T0, ...B1, ...B1, ...T0, ...T1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(3), 1)); L.push(g); }
function hznMesh(id, L, mat, lt) { const g = mergeGeometries(L); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; m.userData.noLook = true;
  HZN.g[id].add(m); HZN.tris += g.attributes.position.count / 3; HZN.draws++; if (lt && lt.length) { HZN.g[id].add(cybLights(lt)); HZN.draws++; } return m; }
if (BACKDROP === 'SKYLINE') { const R = cybRng(1209);
  { // FLOOR: an annulus under the ground square (y a hair below it), fog-coloured, a faint hazed sprawl of dark blocks
    const g = new THREE.RingGeometry(118, 600, 96, 6); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: { ...CYBU },
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uFog; uniform float uNight; varying vec3 vW;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() { float d = length(vW.xz - cameraPosition.xz); vec2 cl = floor(vW.xz / 22.);   /* + (follow-up) road grid + street-light speckle, at night */
          float blk = step(.42, h1(cl)) * (.35 + .65 * h1(cl + 3.)), k = smoothstep(290., 370., d) * (1. - smoothstep(440., 580., d)) * .6;   /* (from past the streamed city's own ground, ~290 m: no seam where it ends) */
          vec3 c = mix(uFog, uFog * .62 + vec3(.01, .008, .02), blk * k * .55);
          { vec2 p = vW.xz; float fw = fwidth(p.x) + 1e-3, rd = min(abs(fract(p.x / 46.) - .5), abs(fract(p.y / 46.) - .5)) * 46., road = (1. - smoothstep(.7, .7 + fw * 1.5, rd)) * clamp(1.6 / fw, 0., 1.);   // a faint road grid (fades out where it would shimmer)
            vec2 q = p / 11.5, f = fract(q) - .5; float lt = step(.83, h1(floor(q) + 9.)) * (1. - smoothstep(.06, .06 + fwidth(q.x) * 1.5, length(f)));   // street-light speckle
            float far = smoothstep(290., 380., d), nt = uNight;
            c += (vec3(1., .66, .34) * lt * (.7 + .5 * h1(floor(q) + 3.)) + vec3(.25, .6, .9) * road * .07) * far * (.12 + .88 * nt); }
          gl_FragColor = vec4(c, 1.);   /* (no tone mapping: the ground's own fog is mixed after it -- matching it, no seam at the ground square) */
          #include <colorspace_fragment>
        }` }));
    m.position.y = -.35; m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; HZN.g.floor.add(m); HZN.floor = m; HZN.tris += 96 * 6 * 2; HZN.draws++; }
  { // CITY
    const L = [], lt = []; let a = R() * .1;
    while (a < 6.2832 - .03) { if (R() < .16) { a += .06 + R() * .14; continue; }   // a gap now and then
      hznBuilding(L, R, a, 168 + R() * 48, lt); if (R() < .3) hznBuilding(L, R, a + .012, 200 + R() * 18, lt);   // overlaps: a second row behind
      a += .04 + R() * .06; }
    hznMesh('city', L, hznMat(HZN.tone.city, 34), lt); }
  { // MEGA
    const L = [], lt = []; const n = 22;
    for (let i = 0; i < n; i++) { const b = i / n * 6.2832 + (R() - .5) * .16, d = 272 + R() * 62, k = R();
      if (k < .2) sklGen(L, R, b, d, 40 + R() * 30, lt); else if (k < .38) sklMono(L, R, b, d, 48 + R() * 36, 8 + R() * 7, lt);
      else if (k < .52) sklArch(L, R, b, d, 50 + R() * 35, 45 + R() * 30, lt); else if (k < .68) sklBlock(L, R, b, d, 34 + R() * 34, 34 + R() * 30, lt);
      else if (k < .84) hznCool(L, R, b, d, 45 + R() * 30, lt); else hznArm(L, R, b, d, 60 + R() * 30, lt); }
    hznMesh('mega', L, hznMat(HZN.tone.mega, 50), lt); }
  { // RIDGE: two rings, the front one darker + mesa-stepped, the back one lighter + taller
    const L0 = [], L1 = []; hznRidge(L0, R, 455, 220, 22, 112, 26); hznRidge(L1, R, 560, 256, 40, 160, 0);   /* inside the night dome (00_core nightG, r ~650): its stars must not paint over them */
    hznMesh('ridge', L0, hznMat(HZN.tone.ridge[0], 70)); hznMesh('ridge', L1, hznMat(HZN.tone.ridge[1], 90)); } }
// the GLB rows (bluffs now; new skyline models later): one instanced draw per row, round the ring, his texture graded like the Tripo sky pieces
setTimeout(() => { if (BACKDROP !== 'SKYLINE' || MEMSAFE.low) return; /* (1433) LOW MEMORY: no horizon GLB rows */ for (const W of HZN.rows) libLoad(W.f, e => { const R = cybRng(W.seed || 1), m = new THREE.InstancedMesh(e.geo, tbdMat(e.map || null), W.n);
    for (let i = 0; i < W.n; i++) { const b = i / W.n * 6.2832 + (R() - .5) * .25, d = W.dist[0] + R() * (W.dist[1] - W.dist[0]), h = W.h[0] + R() * (W.h[1] - W.h[0]), w = W.w[0] + R() * (W.w[1] - W.w[0]);
      _tbS.set(w / e.size.x, h / e.size.y, w * .35 / e.size.z); _tbP.set(Math.sin(b) * d, CYB.y0 + h * .5 - 3, Math.cos(b) * d); _tbE.set(0, b + Math.PI / 2 + (R() - .5) * .6 + (R() < .5 ? Math.PI : 0), 0);
      m.setMatrixAt(i, _tbM.compose(_tbP, _tbQ.setFromEuler(_tbE), _tbS)); }
    m.frustumCulled = false; m.renderOrder = -3; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; HZN.g[W.layer].add(m); HZN.tris += e.tris * W.n; HZN.draws++; }); }, 0);
// ---------------------------------------------------------------- THE HORIZON CARDS (his art, Dec 10: images/reference/horizon -> keyed runtime copies in
// images/horizon, alpha from luminance with the colour bled out under it so no mip level pulls black in). Layered CURVED CARDS ringing the whole map, 360:
//   FAR    ~565 m  hazy violet mountains + cathedral megatowers, rings sitting ON towers, the space-elevator spire (its base fades into the sky)
//   MARK   ~400 m  the colossal seated MECH (~295 m tall: the biggest thing on the horizon) built into a mountain -- ONE, at the bearing that opens up from the spawn (WSW, over the canal)
//   MID    ~430 m  the blocky neon city: billboards, cranes, water tanks, skybridges
//   NEAR   ~310 m  industrial: cooling towers, pylons + cables, a gantry crane, pipes, hazard blocks -- the lowest
// Each strip is tiled round its ring with VARIETY (a random window of the strip, flipped or not, scaled .85-1.2, cards overlapping and staggered in
// radius) so the repeat doesn't read. Every card's BASE sits under the street (the floor disc + the mist hide it from any height) and melts into the fog
// toward its feet; the layer is pushed toward the fog colour by its depth (farther = hazier), the bodies darken and the windows / neon lift at night.
// One draw per layer (4), textures <= 2048, no per-frame cost beyond the pinned parallax. Perf LOOK: HORIZON: CARDS / OLD (santa.hzcards) -- OLD = the
// procedural layers above (city / mega / bluffs / ridge); the floor disc stays in both.
function hzcMat(file, haze, feet) { const t = new THREE.TextureLoader().load('./images/horizon/' + file + '.webp?v=' + BUILD); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: { ...CYBU, uMap: { value: t }, uHaze: { value: haze }, uY0: { value: CYB.y0 }, uFeet: { value: feet } },
    vertexShader: 'attribute vec2 aE; attribute float aB; varying vec2 vU, vE; varying vec3 vW; varying float vB; void main() { vU = uv; vE = aE; vB = aB; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uHaze, uY0, uFeet, uWarm; varying vec2 vU, vE; varying vec3 vW; varying float vB;
      void main() { vec4 t = texture2D(uMap, vU); t.a *= smoothstep(0., .07, vE.x) * smoothstep(1., .93, vE.x) * smoothstep(1., .94, vE.y);   // every card edge that isn't art fades to nothing (sides + top; the feet go into the mist)
        if (t.a < .015) discard; vec3 c = t.rgb;
        float lum = max(c.r, max(c.g, c.b)), sat = lum - min(c.r, min(c.g, c.b)), glow = smoothstep(.42, .85, lum) * smoothstep(.12, .35, sat);   // the windows / neon / signs
        c = mix(c, mix(vec3(dot(c, vec3(.3, .5, .2))) * vec3(.62, .66, 1.15), vec3(1., .56, .2) * lum * .62, glow), uWarm);   // LOOK: PAINTED, far lamps are amber and the walls moonlit
        vec3 day = c * mix(vec3(.82, .78, .92), vec3(1., .82, .88), uEve) + glow * c * .25;
        vec3 ngt = c * .42 + glow * c * 1.9;
        c = mix(day, ngt, uNight);
        float mist = 1. - smoothstep(uY0 + vB, uY0 + vB + uFeet, vW.y);                               // the feet in the mist (from THIS card's own base: staggered feet, no one mist line)
        c = mix(c, uFog, clamp(uHaze * (1. - .5 * uNight) * (1. - .6 * glow * uNight), 0., .9));
        vec3 fd = uFog * mix(.6, .42, uNight) * vec3(.95, .84, 1.05);                                    // the feet melt into the DEEP violet the fog wall uses (never a pale band)
        gl_FragColor = vec4(mix(c, fd, mist * .92), t.a);
        #include <colorspace_fragment>
      }` }); }
// a ring of curved cards: n cards round the ring (overlapping), each a window [u0, u0 + w] of the strip (flipped or not), its height from the window's
// aspect x a scale, its base at y0
function hzcRing(R, n, aspect, y0, seed, over = 1.2, lean = .25, stag = 0) { const rnd = cybRng(seed), P = [], UV = [], E = [], BB = [], I = []; let v = 0;   /* stag: each card's base up / down by up to that (its feet never on one line) */   /* lean: the top leans back (outward) by H x lean, so a card keeps presenting as she climbs */
  for (let k = 0; k < n; k++) { const th = 6.2832 / n * over, a0 = k / n * 6.2832 + (rnd() - .5) * .08, r = R + (k % 2 ? 7 : -7) + (rnd() - .5) * 4;
    const w = .62 + rnd() * .38, u0 = rnd() * (1 - w), flip = rnd() < .5, L = r * th, H = L / (aspect * w) * (.88 + rnd() * .3), S = 18, yb = y0 + (stag ? (rnd() - .35) * stag : 0);
    for (let i = 0; i <= S; i++) { const a = a0 + th * (i / S - .5), x = Math.sin(a) * r, z = Math.cos(a) * r, u = u0 + w * (flip ? 1 - i / S : i / S), k = 1 + H * lean / r;
      P.push(x, yb, z, x * k, yb + H, z * k); UV.push(u, 0, u, 1); E.push(i / S, 0, i / S, 1); BB.push(yb - CYB.y0, yb - CYB.y0);
      if (i < S) I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); v += 2; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 2)); g.setAttribute('aB', new THREE.Float32BufferAttribute(BB, 1)); g.setIndex(I); return g; }
if (BACKDROP === 'SKYLINE') {
  const add = (id, g, mat, ro) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = ro; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; HZN.g[id].add(m); HZN.cdraws++; HZN.ctris += g.index.count / 3; HZN.cm = HZN.cm || {}; HZN.cm[id] = m; };
  add('cfar', hzcRing(560, 7, 2048 / 544, CYB.y0 - 16, 31), hzcMat('far_mountains_megastructures', .1, 30), -5);
  add('cmid', hzcRing(430, 9, 2048 / 555, CYB.y0 - 4, 47, 1.2, .25, HZN.terrain ? 26 : 0), hzcMat('mid_city_skyline', .08, 26), -4.4);
  add('cnear', hzcRing(310, 8, 2048 / 321, CYB.y0 + 4, 59, 1.2, .25, HZN.terrain ? 30 : 0), hzcMat('near_industrial', .07, 14), -4.2);
  { // THE MECH: one card at the bearing that opens up from the spawn (west-south-west, over the canal), between the city and the mountains
    const b = -1.72, r = 400, th = 1.15, L = r * th, H = L / (1536 / 985), S = 16, P = [], UV = [], E = [], I = [], k = 1 + H * .2 / r;   /* ~460 m wide, ~295 m tall: the biggest thing on the horizon */
    for (let i = 0; i <= S; i++) { const a = b + th * (i / S - .5), x = Math.sin(a) * r, z = Math.cos(a) * r; P.push(x, CYB.y0 - 12, z, x * k, CYB.y0 - 12 + H, z * k); UV.push(i / S, 0, i / S, 1); E.push(.5, 0, .5, .5); if (i < S) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 2)); g.setAttribute('aB', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); g.setIndex(I);
    add('cmark', g, hzcMat('landmark_mech', .2, 40), -4.7); } }
// ---------------------------------------------------------------- THE HORIZON TERRAIN (his, Dec 10: "our game is 100% flat everywhere and that's part of the
// issue... should we change the topology of the ground, or is there another trick to break up that straight line?"). The PLAYABLE ground stays flat; only
// what lies past the streamed city changes:
//   HILLS   a ring from ~290 m (where the streamed city's own ground ends) to 620 m: low at the city's edge, rolling up toward the horizon -- uneven crests,
//           rubble mounds, slag heaps (periodic noise round the ring, so it closes) -- one dark material in the deep violet of the fog wall, a little slope
//           shading + a few warm window specks at night; its outer part RIDES UP with her height like the cards, so from the jetpack their feet stay in it
//   EDGE    broken foreground silhouettes at the city's edge (~250-330 m): elevated highway spans on pylons, a long wall with broken sections, cranes,
//           pipe racks + tanks -- real silhouettes in front of the cards, cutting the line in different places (the block kit's boxes / cylinders, merged)
//   + the near / mid cards' feet staggered up and down (some sunk in the hills, some on top), the mist pooling at their feet
// 3 draws (hills, edge, the edge's blink lights), no per-frame cost but a lift uniform. Perf LOOK: HORIZON TERRAIN ON / OFF (santa.hzterrain, next load).
const HZT = { U: { ...CYBU, uLift: { value: 0 } } };
if (BACKDROP === 'SKYLINE' && HZN.terrain) {
  { const NA = 200, NR = 12, R0 = 285, R1 = 625, rnd = cybRng(777), fr = [2, 3, 5, 7, 11, 17, 29, 43], ph = fr.map(() => rnd() * 6.283), ph2 = fr.map(() => rnd() * 6.283);
    const hgt = (a, t) => { let n = 0, n2 = 0; fr.forEach((f, i) => { n += Math.sin(f * a + ph[i] + t * 1.7) / (1 + i * .55); n2 += Math.sin(f * a * .5 + ph2[i] - t * 2.3) / (1 + i * .8); });
      const base = t * t * (3 - 2 * t), mound = Math.max(0, Math.sin(a * 23 + ph[3]) * Math.sin(t * 9.4 + a * 3) - .45) * 34;   /* rubble mounds / slag heaps */
      const rise = Math.pow(Math.min(1, t / .55), .7);   /* up fast past the city's edge, then rolling */
      return Math.max(-3, rise * (52 + n * 40 + n2 * 22) + mound * rise * 1.6 + base * 24 + (t < .06 ? -6 + t * 100 : 0)); };
    const P = [], I = [], C = [];
    for (let j = 0; j <= NR; j++) { const t = j / NR, r = R0 + (R1 - R0) * t; for (let i = 0; i < NA; i++) { const a = i / NA * 6.2832; P.push(Math.sin(a) * r, hgt(a, t), Math.cos(a) * r); C.push(t); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: HZT.U,
      vertexShader: `attribute float aT; uniform float uLift; varying vec3 vW, vN; varying float vT;
        void main() { vT = aT; vec3 p = position; p.y += uLift * smoothstep(.25, .9, aT); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uFog; uniform float uNight; varying vec3 vW, vN; varying float vT;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() { vec3 d = uFog * mix(.6, .42, uNight) * vec3(.95, .84, 1.05);                          // the deep violet of the fog wall
          float sh = .78 + .3 * max(dot(normalize(vN), normalize(vec3(-.4, .8, -.45))), 0.);                   // a little slope shading: the hills read as forms
          float rim = pow(1. - abs(normalize(vN).y), 3.) * smoothstep(20., 70., vW.y - cameraPosition.y * .0);   // a faint lit rim on the steep crests: the hills read as SHAPES against the cards' misty feet
          vec3 c = mix(uFog, d * .62 * sh * mix(.95, .8, vT) + vec3(.35, .18, .55) * rim * .18, smoothstep(.0, .18, vT));   // darker than the feet; its inner edge in the real fog colour (no ring at the city's edge)
          vec2 q = vW.xz / 9.; float lt = step(.93, h1(floor(q))) * (1. - smoothstep(.07, .07 + fwidth(q.x) * 1.5, length(fract(q) - .5)));   // a few lit windows on the slopes
          c += vec3(1., .62, .32) * lt * (.1 + .9 * uNight) * (1. - vT * .6);
          { vec2 p = vW.xz; float fw = fwidth(p.x) + 1e-3, rd = min(abs(fract(p.x / 46.) - .5), abs(fract(p.y / 46.) - .5)) * 46., road = (1. - smoothstep(.7, .7 + fw * 1.5, rd)) * clamp(1.6 / fw, 0., 1.);   // the floor's night grid carries on over the hills
            vec2 q2 = p / 11.5; float l2 = step(.83, h1(floor(q2) + 9.)) * (1. - smoothstep(.06, .06 + fwidth(q2.x) * 1.5, length(fract(q2) - .5)));
            c += (vec3(1., .66, .34) * l2 * (.7 + .5 * h1(floor(q2) + 3.)) + vec3(.25, .6, .9) * road * .07) * smoothstep(.04, .2, vT) * (.12 + .88 * uNight); }
          c = mix(c, d, smoothstep(.75, 1., vT) * .5);                                                         // the far rim melts into the wall
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` }));
    m.frustumCulled = false; m.renderOrder = -3.5; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; HZN.g.terr.add(m); HZN.tdraws++; HZN.ttris += I.length / 3; }
  { // EDGE: highway spans on pylons, a broken wall, cranes, pipe racks + tanks -- round the city's edge, merged (one draw) + its blinkers
    const R = cybRng(4321), L = [], lt = [];
    const at = (part, b, d, yaw = 0) => sklPlace(L, part, b, d, yaw);
    for (let k = 0; k < 16; k++) { const b = k / 16 * 6.2832 + (R() - .5) * .18, d = 230 + R() * 70, kind = k % 4, p = [], y0 = CYB.y0;
      if (kind === 0) { const len = 70 + R() * 50, hh = 16 + R() * 12, n = Math.round(len / 16); cybBox(p, len, 3.2, 9, 0, y0 + hh + 14, 0); cybBox(p, len, .4, .3, 0, y0 + hh + 15.8, -4.6, 1);   // a highway span on pylons (one end broken off)
        for (let i = 0; i <= n; i++) { const x = -len / 2 + i * len / n; if (i === n && R() < .5) continue; cybBox(p, 2.2, hh + 14, 2.2, x, y0 + (hh + 14) / 2, 0); cybBox(p, 7, 1.4, 2.6, x, y0 + hh + 12, 0); }
        lt.push([Math.sin(b) * d, y0 + hh + 17, Math.cos(b) * d]); }
      else if (kind === 1) { let x = -60; while (x < 60) { const w = 8 + R() * 18, h = 8 + R() * 10; if (R() > .2) { cybBox(p, w, h, 3, x + w / 2, y0 + h / 2, 0); if (R() < .4) cybBox(p, w * .5, h * .5, 3.2, x + w * .3, y0 + h + h * .2, 0); } x += w + (R() < .3 ? 6 + R() * 10 : 0); } }   // a long wall, broken
      else if (kind === 2) { const mh = 40 + R() * 30, jl = 30 + R() * 25; cybBox(p, 2.4, mh, 2.4, 0, y0 + mh / 2, 0); cybBox(p, jl, 2, 2, jl / 2 - 6, y0 + mh, 0); cybBox(p, 10, 2, 2, -10, y0 + mh, 0); cybBox(p, 4, 4, 3, -14, y0 + mh - 2, 0); cybBox(p, .4, 16, .4, jl * .7, y0 + mh - 8, 0);   // a tower crane
        lt.push([Math.sin(b) * d, y0 + mh + 3, Math.cos(b) * d]); }
      else { for (let i = 0; i < 4; i++) { const x = -24 + i * 16; cybBox(p, 1.2, 18, 1.2, x, y0 + 9, -3); cybBox(p, 1.2, 18, 1.2, x, y0 + 9, 3); }   // a pipe rack + tanks
        for (const [py, r] of [[13, 1.1], [16, .7], [10.5, .8]]) { const c = cybGeo(new THREE.CylinderGeometry(r, r, 52, 8, 1), 0); c.rotateZ(Math.PI / 2); c.translate(0, y0 + py, 0); p.push(c); }
        for (const tx of [34, 44]) { sklCyl(p, 5, 14, tx, y0 + 7, 0); sklCyl(p, 5.3, .8, tx, y0 + 10, 0, 2, 12); } }
      for (const q of p) q.scale(1.6, 1.6, 1.6).translate(0, -CYB.y0 * .6, 0);   /* 1.6x (the base stays on the backdrop floor) */
      at(p, b, d, (R() - .5) * .6); }
    const g = mergeGeometries(L); const m = new THREE.Mesh(g, hznMat(.18, 30)); m.frustumCulled = false; m.renderOrder = -3.4; m.castShadow = m.receiveShadow = false; m.userData.noLook = true;
    HZN.g.edge.add(m, cybLights(lt)); HZN.tdraws += 2; HZN.ttris += g.attributes.position.count / 3; } }
// ---------------------------------------------------------------- SKY TRAFFIC (his sheet, Dec 10: images/reference/horizon/sky_traffic_ships.png -> six keyed
// sprites in ONE atlas, images/sky/traffic_atlas.webp: a jet, a saucer, a hauler, a freighter, a gunship, a twin-rotor drone). Slow distant traffic
// between the horizon cards and the sky: upright billboards on lanes at a few heights + depths round her, drifting across in BOTH directions (each
// sprite mirrored so its nose leads on screen), a gentle bob; the saucer HOVERS and drifts instead of crossing. Composed, never busy: 8 craft round the
// whole ring, so a couple are in view at once. Their engines / neon lift at night; hazed toward the fog by distance by day. The lanes are pure functions of
// time in the vertex shader: ONE instanced draw, no per-frame cost but a centre uniform. They replace the floating pads (platform_machine) in the sky.
// Perf LOOK: SKY TRAFFIC ON / OFF (santa.skytraffic).
const SKT = { on: (() => { try { return localStorage.getItem('santa.skytraffic') !== '0'; } catch (e) { return true; } })(),
  // atlas rects [u0, v0, u1, v1, aspect]
  A: { jet: [.002, .7256, .3311, .9961, 2.433], saucer: [.335, .6797, .6289, .9961, 1.858], hauler: [.668, .6934, .9917, .9961, 2.139], freighter: [.002, .2793, .3311, .4961, 3.036], gunship: [.335, .207, .6641, .4961, 2.277], drone: [.668, .2061, .9849, .4961, 2.185] },
  // [sprite, bearing0, dist m, height m, speed m/s (sign = direction), width m, bob m, hover]
  L: [['jet', .4, 200, 165, 20, 82, 1.5, 0], ['freighter', 2.1, 280, 150, -8, 190, 2, 0], ['hauler', 3.6, 190, 92, 10, 96, 1.6, 0], ['gunship', 5.0, 240, 128, -13, 108, 1.8, 0],
      ['drone', 1.3, 150, 72, -7, 58, 2.2, 0], ['saucer', -1.95, 220, 104, 0, 92, 3, 1], ['jet', 4.3, 270, 185, -18, 78, 1.2, 0], ['hauler', .9, 250, 110, 8, 90, 1.4, 0]],   /* (follow-up) in to 150-280 m + ~1.5x: they read on a phone; the jets fly HIGH (~40 deg up) over the hub's towers */
  U: { uMap: { value: null }, uCen: { value: new THREE.Vector3() }, uT: CYBU.uT, uFog: MTNU.uFog, uNight: MTNU.uNight, uEve: MTNU.uEve }, mesh: null };
if (BACKDROP === 'SKYLINE') { const P = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), n = SKT.L.length; g.index = P.index; g.setAttribute('position', P.attributes.position);
  const aR = new Float32Array(n * 4), aL = new Float32Array(n * 4), aM = new Float32Array(n * 4);
  SKT.L.forEach(([k, b, d, y, v, w, bob, hov], i) => { const r = SKT.A[k]; aR.set(r.slice(0, 4), i * 4); aL.set([b, d, y, v / d], i * 4); aM.set([w, w / r[4], bob, hov], i * 4); });
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 4)); g.setAttribute('aM', new THREE.InstancedBufferAttribute(aM, 4)); g.instanceCount = n;
  const m = SKT.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: SKT.U, transparent: true, depthWrite: true /* the night dome draws later: it must not paint over them */, fog: false,
    vertexShader: `attribute vec4 aR, aL, aM; uniform vec3 uCen; uniform float uT; varying vec2 vU; varying float vD;
      void main() { float ph = aL.x * 7.31, b = aM.w > .5 ? aL.x + .05 * sin(uT * .03 + ph) : aL.x + aL.w * uT;   // the saucer: a slow drift to and fro
        vec3 c = uCen + vec3(sin(b) * aL.y, aL.z + sin(uT * .55 + ph) * aM.z, cos(b) * aL.y);
        vec3 right = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
        float dir = aM.w > .5 ? cos(uT * .03 + ph) : aL.w, s = dot(vec3(cos(b), 0., -sin(b)) * sign(dir), right);   // its travel across the screen
        float u = position.x + .5; if (s > 0.) u = 1. - u;                                                         // the sprites face LEFT: mirrored to lead
        vU = mix(aR.xy, aR.zw, vec2(u, position.y + .5)); vD = aL.y;
        vec3 wp = c + right * position.x * aM.x + vec3(0., 1., 0.) * position.y * aM.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve; varying vec2 vU; varying float vD;
      void main() { vec4 t = texture2D(uMap, vU); if (t.a < .02) discard; vec3 c = t.rgb;
        float lum = max(c.r, max(c.g, c.b)), sat = lum - min(c.r, min(c.g, c.b)), glow = smoothstep(.45, .85, lum) * smoothstep(.15, .4, sat);   // thrusters / neon
        c = mix(c * mix(vec3(.86, .82, .95), vec3(1., .84, .9), uEve) + glow * c * .3, c * .38 + glow * c * 2.2, uNight);
        c = mix(c, uFog, clamp((vD - 160.) / 200. * .3, 0., .3) * (1. - .55 * uNight) * (1. - glow * uNight));
        gl_FragColor = vec4(c, t.a);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = -3.9; m.userData.noLook = true; m.visible = SKT.on; scene.add(m);
  new THREE.TextureLoader().load('./images/sky/traffic_atlas.webp?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; SKT.U.uMap.value = t; }); }
function sktTick() { const m = SKT.mesh; if (!m) return; m.visible = SKT.on && !!SKT.U.uMap.value; if (!m.visible) return;
  SKT.U.uCen.value.set(camera.position.x * .985, 0, camera.position.z * .985); }   /* centred on her (a hair of parallax) */
setTimeout(() => { if (window.JAX) window.JAX.skt = SKT; if (typeof perfRow !== 'function' || BACKDROP !== 'SKYLINE') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKY TRAFFIC ' + (SKT.on ? 'ON' : 'OFF') + ' (' + SKT.L.length + ' craft, 1 draw)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKT.on = !SKT.on; try { localStorage.setItem('santa.skytraffic', SKT.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0);
// THE FOG WALL (horizon follow-up, Dec 10: "from altitude the ground reads as a big curved HUMP -- the floor disc's edge arcs across the frame"): a finite disc
// seen from above always draws its rim as a curve. So past the floor's rim the world is a fog-coloured WALL ringing the camera at 640 m (inside the night dome,
// outside everything else), from far below up to EYE LEVEL, fading over its last ~2 degrees: whatever height she flies, the ground ends in the fog at the
// true horizon -- a level line -- and the rim never shows. Depth-writing, drawn first of the backdrop (the dome's low stars stay behind it). 1 draw.
const HZW = { m: null };
if (BACKDROP === 'SKYLINE') { const g = new THREE.CylinderGeometry(640, 640, 1, 96, 1, true); g.translate(0, -.5, 0);   /* top at 0 (moved to her eye), scaled down 700 m */
  const m = HZW.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uFog: MTNU.uFog, uNight: MTNU.uNight, uEye: { value: 0 }, uKA: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: true, fog: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uFog; uniform float uNight, uEye, uKA; varying vec3 vW;
      void main() { float e = (vW.y - uEye) / 640., a = 1. - smoothstep(-.035, .004, e); if (a < .01) discard;
        vec3 d = uFog * mix(.6, .42, uNight) * vec3(.95, .84, 1.05);   // (Colin, 1505 street: "a pale wall band") a DEEP violet near the street, never brighter than the skyline's feet;
        gl_FragColor = vec4(mix(d, uFog, uKA), a);                       // up high the fog itself is already dark (hznFog): the wall matches the floor there
        #include <colorspace_fragment>
      }` }));
  m.scale.set(1, 700, 1); m.frustumCulled = false; m.renderOrder = -10; m.userData.noLook = true; scene.add(m); }
// THE HIGH FOG (follow-up, his jet shots: "a flat, bright lavender void" under the skyline): the distance fog is what paints everything past ~110 m, and
// from the jetpack EVERYTHING below is past it -- the real city, the floor, the wall all went the bright fog colour. As she climbs (20 -> 90 m) the fog
// eases toward a DARK violet (mid violet by day, near-black blue at night), so the ground under the horizon reads as a night city floor and the skyline
// cards (their own shading, unfogged) stand out against it. At street level nothing changes. Called after the time of day (00 timeTick).
const _hzF = new THREE.Color();
function hznFog() { try { snowFogTint(); } catch (e) {} /* (SANTA b147) the cold snowy fog first, every backdrop */ if (BACKDROP !== 'SKYLINE' || !HZN.cards) return; const cy = HZN.dbgY ?? camera.position.y, k = Math.max(HZN.fogStreet, Math.min(1, Math.max(0, (cy - 20) / 70)));   /* (Colin, 1505 street: the fogged ground at the street's end read as a PALE band) part-dark at street level too */
  const n = TIME.f; _hzF.copy(scene.fog.color).multiplyScalar(.46 - .2 * n); _hzF.r *= .95; _hzF.g *= .82; _hzF.b *= 1.04; scene.fog.color.lerp(_hzF, k * k * (3 - 2 * k)); }
function hznTick() { const on = BACKDROP === 'SKYLINE'; sktTick();
  const cy = HZN.dbgY ?? camera.position.y;   /* (dbgY: a headless test's eye height) */
  HZT.U.uLift.value = Math.max(0, cy - 20) * .96;   /* the hills' outer part rides up with her, like the cards */
  const ka = Math.min(1, Math.max(0, (cy - 30) / 60));   /* (street) the wall's top stays BELOW the street (under the near cards' feet) until she climbs; at 90 m+ it's at her eye */
  if (HZW.m) { const top = -8 + (cy + 8) * ka; HZW.m.visible = on && HZN.on.floor; HZW.m.position.set(camera.position.x, top + .02, camera.position.z); HZW.m.material.uniforms.uEye.value = top; HZW.m.material.uniforms.uKA.value = ka; }
  if (on) { const k = 1 - Math.min(1, Math.max(0, (cy - 25) / 70)); if (!HZN.mist) { HZN.mist = []; farG.traverse(o => { const u = o.geometry && o.geometry.type === 'CylinderGeometry' && o.material && o.material.uniforms && o.material.uniforms.uA; if (u) HZN.mist.push([u, u.value]); }); }
    for (const [u, a] of HZN.mist) u.value = a * (.25 + .75 * k) * (HZN.cards ? .35 : 1); }   /* + under CARDS they're faint (they read as a pale band at the street's end) */   /* the mist rings at the backdrop's feet thin out as she climbs (from high up they drew rings) */
  for (const id of HZN.ids) { const card = HZN.cardIds.includes(id) /* (not id[0] === 'c': 'city' starts with a c -- 1502 showed the old towers in CARDS) */, g = HZN.g[id], v = on && HZN.on[id] && g.children.length > 0 && (id === 'floor' || (id === 'terr' || id === 'edge' ? HZN.cards && HZN.terrain : card === HZN.cards)); g.visible = v; if (!v) continue;
    const s = HZN.par[id], cl = HZN.parMax[id]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    let ly = 0; if (card) { ly = Math.max(0, cy - 20) * HZN.lift[id]; const m = HZN.cm && HZN.cm[id]; if (m) m.material.uniforms.uY0.value = CYB.y0 + ly; }
    g.position.set(camera.position.x + ox, ly, camera.position.z + oz); } }
setTimeout(() => { if (window.JAX) window.JAX.hzn = { HZN, stat: () => ({ cards: HZN.cards, draws: HZN.draws, tris: Math.round(HZN.tris), cdraws: HZN.cdraws, ctris: HZN.ctris, on: { ...HZN.on } }) };
  if (typeof perfRow === 'function' && BACKDROP === 'SKYLINE') { const b = document.createElement('button'), lb = () => b.textContent = 'HORIZON: ' + (HZN.cards ? 'CARDS (his art, ' + HZN.cdraws + ' draws)' : 'OLD (the procedural layers)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HZN.cards = !HZN.cards; try { localStorage.setItem('santa.hzcards', HZN.cards ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b);
    const t = document.createElement('button'), lt2 = () => t.textContent = 'HORIZON TERRAIN ' + (HZN.terrain ? 'ON' : 'OFF') + ' (hills + edge silhouettes, ' + HZN.tdraws + ' draws, ' + Math.round(HZN.ttris / 1000) + 'k tris) -- next load'; lt2();
    t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HZN.terrain = !HZN.terrain; try { localStorage.setItem('santa.hzterrain', HZN.terrain ? '1' : '0'); } catch (er) {} lt2(); }); perfRow('LOOK', t); }
  if (typeof perfRow !== 'function' || BACKDROP !== 'SKYLINE') return;
  for (const id of HZN.ids) { const b = document.createElement('button'), lb = () => b.textContent = 'HORIZON ' + id.toUpperCase() + ' ' + (HZN.on[id] ? 'ON' : 'OFF') + (id === 'floor' ? ' (' + HZN.draws + ' draws, ' + Math.round(HZN.tris / 1000) + 'k tris all layers)' : ''); lb(); setTimeout(lb, 8000);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HZN.on[id] = !HZN.on[id]; try { localStorage.setItem('santa.hzn.' + id, HZN.on[id] ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); } }, 0);
// ================================================================ THE SNOWY RANGE + THE COLD FOG (SANTA b147, lane C; his, Dec 17: "mountains in the background ... similar
// to the original (v1) but much better"). A ring of jagged SNOW PEAKS far beyond the city (SNP.r .. r + depth, under the camera's 700 m far plane), behind every
// backdrop mode: one merged mesh, one draw. Each column of the ring is a slope from its foot up to a ridged crest (sharp peaks from folded sines, gullies down
// the faces); the shader caps it with snow above a broken snowline and on every gentle slope, dark violet rock in the steep faces and gullies, moonlit from the
// upper left, a neon city glow on the feet at night, the feet melting into the fog like the other layers. Calm parallax (it rides the camera, a little lag).
// Drawn in the TRANSPARENT queue at renderOrder -2.5 (opaque colour, writes depth): after the night dome (-3) so its stars never paint over the peaks, and
// <= -2 so the hero pass counts it as backdrop. COLD FOG: right after 00_core sets the fog from the time of day, snowFogTint leans it toward a cold
// lavender-blue (v1's haze #8a84b8 by day / dream, a deep indigo at night), SNP.fogK of the way. Perf LOOK: SNOW PEAKS ON / OFF (santa.snowpeaks).
const SNP = { on: (() => { try { return localStorage.getItem('santa.snowpeaks') !== '0'; } catch (e) { return true; } })(), r: 455, depth: 125, n: 540, rows: 7,
  hMin: 55, hMax: 235, snowY: 70, par: .02, parMax: 8, fogK: .5, fogDay: 0x8a84b8, fogNight: 0x1c1e44, m: null };
const SNPU = { ...CYBU, uY0: { value: CYB.y0 }, uSnowY: { value: SNP.snowY } };
function snpBuild() { const R = cybRng(4507), N = SNP.n, J = SNP.rows, fr = [2, 3, 5, 7, 11, 17, 29], A = fr.map((f, i) => 1 / Math.pow(i + 1, .75)), P = fr.map(() => R() * 6.283);
  const ridge = a => { let v = 0, w = 0; fr.forEach((f, k) => { const s = 1 - Math.abs(Math.sin(f * a * .5 + P[k])); v += A[k] * s * s; w += A[k]; }); return v / w; };   /* folded sines: sharp crests, soft saddles */
  const H = [], RR = []; let lo = 1e9, hi = -1e9; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, v = ridge(a); H.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); RR.push(SNP.r + 38 * Math.sin(a * 3 + P[0]) + 22 * Math.sin(a * 7 + P[2])); }
  const pos = [], idx = [], W = J + 1;
  for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, ii = i % N, h = SNP.hMin + (SNP.hMax - SNP.hMin) * Math.pow((H[ii] - lo) / (hi - lo), 1.6), r0 = RR[ii];
    for (let j = 0; j <= J; j++) { const t = j / J, gul = Math.sin(a * 190 + t * 2.3 + P[3]) * Math.sin(a * 67 + P[4]) * 7 * t * (1 - t) * 4;   /* gullies down each face */
      const r = r0 + SNP.depth * t, y = CYB.y0 + h * Math.pow(t, .85) + gul; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) { const a = i * W + j, b = (i + 1) * W + j; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: SNPU, fog: false, side: THREE.DoubleSide, transparent: true, depthWrite: true,
    vertexShader: 'varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uFog; uniform float uNight, uEve, uT, uY0, uSnowY, uWarm; varying vec3 vN, vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(h1(i), h1(i + vec2(1, 0)), q.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), q.x), q.y); }
      void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float y = vW.y - uY0;
        float nz = n2(vW.xz * .045) * .6 + n2(vW.xz * .17 + vW.y * .05) * .4;
        float st = n2(vec2(atan(vW.x, vW.z) * 260., vW.y * .055)) * .65 + n2(vec2(atan(vW.x, vW.z) * 900., vW.y * .16)) * .35;   /* rock STRIATIONS down the faces */
        float snow = smoothstep(uSnowY - 18., uSnowY + 14., y + (nz - .5) * 60.) * smoothstep(.3, .62, n.y + (nz - .5) * .3);   /* above the snowline, on what isn't a cliff */
        snow = max(snow, smoothstep(.6, .85, n.y) * smoothstep(20., 60., y));   /* every gentle shelf holds snow lower down */
        snow *= smoothstep(.28, .55, st + n.y * .35);   /* the striations break it into streaks + bare ribs */
        vec3 rock = mix(mix(vec3(.11, .1, .19), vec3(.15, .09, .15), uEve), vec3(.03, .035, .075), uNight) * (.65 + .6 * st);
        float lit = max(dot(n, normalize(vec3(-.55, .62, -.35))), 0.);   /* moon / sun from the upper left */
        vec3 snL = mix(mix(vec3(.7, .74, .88), vec3(.84, .7, .76), uEve), vec3(.36, .42, .68), uNight), snS = mix(vec3(.34, .38, .62), vec3(.1, .12, .3), uNight);   /* lit snow / blue snow in shade */
        vec3 c = mix(rock * (.45 + .8 * lit), mix(snS, snL, smoothstep(.0, .7, lit)), snow);
        float hz = pow(1. - clamp(y / 90., 0., 1.), 2.4);   /* the feet melt into the fog */
        vec3 neon = mix(vec3(.25, .85, 1.), vec3(1., .3, .8), .5 + .5 * sin(atan(vW.x, vW.z) * 3.));
        c = mix(c, uFog, .14 + .08 * uNight) + neon * pow(1. - clamp(y / 90., 0., 1.), 3.) * .16 * uNight * (1. - uWarm);
        c = mix(c, uFog, hz);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = -2.5; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; m.visible = SNP.on; scene.add(m); SNP.m = m; SNP.tris = idx.length / 3; }
try { snpBuild(); } catch (e) { console.warn('snow peaks', e); }
function snpTick() { const m = SNP.m; if (!m) return; m.visible = SNP.on; if (!SNP.on) return;
  let ox = -camera.position.x * SNP.par, oz = -camera.position.z * SNP.par; const d = Math.hypot(ox, oz); if (d > SNP.parMax) { ox *= SNP.parMax / d; oz *= SNP.parMax / d; }
  m.position.set(camera.position.x + ox, 0, camera.position.z + oz); }
const _snF = new THREE.Color(), _snD = new THREE.Color(SNP.fogDay), _snN = new THREE.Color(SNP.fogNight);
function snowFogTint() { if (!SNP.fogK) return; _snF.copy(_snD).lerp(_snN, TIME.f); scene.fog.color.lerp(_snF, SNP.fogK); }
setTimeout(() => { if (window.JAX) window.JAX.SNP = SNP; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SNOW PEAKS: ' + (SNP.on ? 'ON (the snowy range, 1 draw, ' + Math.round((SNP.tris || 0) / 1000) + 'k tris)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNP.on = !SNP.on; l(); try { localStorage.setItem('santa.snowpeaks', SNP.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
