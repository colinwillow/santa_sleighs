// ================================================================ THE BACKDROP: everything beyond the town. By night (dream, night) LAYOUT's painted sky with its two ranges of snow mountains; by day and
// evening the snowy range and the clouds. Under both: a fog-coloured floor and wall, so the land never ends in an edge. (Dec 24, Colin: the old neon city, rings, ships, squids and monoliths are gone.)
const CYB = { y0: -14, t: 0 };
const CYBU = { uFog: MTNU.uFog, uNight: MTNU.uNight, uEve: MTNU.uEve, uT: { value: 0 } };
function cybRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// ---------------------------------------------------------------- THE PAINTED NIGHT (pieces/layout/roads/sky.js: stars, moon, clouds, northern lights, two ranges, a line of firs; two draws, no picture file). It lies over the
// old sky picture and its dome; peaks and clouds step aside while it is up. Not on the planets (GF.local) or behind the title. moon = its direction, atan2(x, z); high = how far up.
const NSKY = { S: null, busy: false, on: false, tries: 0, fog: 0x2f2f6c, moon: 1.63, high: .56, from: .5 };
async function nskLoad() { NSKY.busy = true; try { const F = await import(new URL('./pieces/layout/roads/sky.js', location.href).href); const S = F.nightSky(scene, { moon: NSKY.moon, high: NSKY.high, fog: NSKY.fog, low: PCS.q === 'LOW' }), m = S.mesh;
    m.visible = false; m.userData.noLook = true; m.material.toneMapped = false; NSKY.S = S; } catch (e) { console.warn('night sky', e); if (++NSKY.tries < 4) setTimeout(() => NSKY.busy = false, 8000); } }
function nskTick(dt) { const want = TIME.f > NSKY.from && !GF.local && !selecting; if (want && !NSKY.S && !NSKY.busy) nskLoad(); NSKY.on = want && !!NSKY.S; /* the old sky picture under it is not painted meanwhile */ if (NSKY.on && scene.background) { NSKY.bg = scene.background; scene.background = null; } else if (!NSKY.on && NSKY.bg) { if (!scene.background) scene.background = NSKY.bg; NSKY.bg = null; } if (!NSKY.S) return; NSKY.S.mesh.visible = NSKY.on; if (NSKY.on) { nightG.visible = false; NSKY.S.tick(dt); } }

// ---------------------------------------------------------------- CLOUD CARDS (build 504, his: "I thought we could use these just as images"): his painted
// cloud sheet (images/sky/clouds_magenta.webp, 2000x667, one atlas) as upright camera-facing CARDS in three drifting depth layers, composed with the
// sky (gaps where the moon shows): BIG cumulus far out near the horizon, MEDIUM / SMALL higher up, the
// soft MIST clouds low at the foot of the backdrop. One InstancedBufferGeometry (one draw), premultiplied alpha (no dark fringes), unfogged but
// lightly hazed; tinted by the time of day, cooled from the sheet's magenta to a snowy blue-white. By day only: the painted night has its own. Perf panel LOOK: CLOUDS NORMAL / DENSE / SPARSE / OFF.
const CLD = { W: 2000, H: 667, par: [.012, .03, .05], parMax: [5, 10, 14], spin: [.0035, .006, .0025], mode: (() => { try { const v = localStorage.getItem('santa.clouds'); return ['NORMAL', 'DENSE', 'SPARSE', 'OFF'].includes(v) ? v : 'NORMAL'; } catch (e) { return 'NORMAL'; } })(),
  // atlas rects [x0, y0, x1, y1] (px, measured from the sheet's alpha): big cumulus, medium, the small one, the mist
  R: { B1: [16, 8, 908, 316], B2: [548, 224, 1460, 480], B3: [1256, 60, 1984, 296], M1: [772, 16, 1048, 116], M2: [1012, 40, 1384, 172], M3: [56, 320, 504, 456], M4: [1496, 316, 1940, 424],
       S1: [564, 68, 708, 112], F1: [20, 440, 800, 664], F2: [790, 504, 1240, 646], F3: [1252, 416, 1988, 664] },
  // [rect, bearing, dist, y (centre), width m, layer] -- priority order: the first ones stay on SPARSE
  list: [['B1', -.3, 330, 46, 190, 0], ['B3', 1.05, 325, 52, 170, 0], ['F1', .55, 215, 9, 120, 2], ['M2', -1.0, 260, 120, 80, 1], ['B2', 2.35, 320, 44, 200, 0], ['F3', -1.6, 215, 8, 125, 2],
         ['M1', .2, 255, 150, 54, 1], ['M3', 1.75, 262, 108, 72, 1], ['B1', -2.25, 328, 50, 185, 0], ['F2', 2.0, 212, 7, 90, 2], ['M4', -2.8, 258, 128, 66, 1], ['S1', -.65, 250, 168, 32, 1],
         ['B3', 3.0, 322, 48, 175, 0], ['F1', -2.6, 214, 9, 115, 2], ['M2', 2.85, 262, 136, 76, 1], ['F2', -.9, 210, 6, 85, 2], ['S1', 1.35, 252, 160, 30, 1], ['M3', -1.95, 260, 100, 70, 1]] };
for (const c of CLD.list) if (c[5] === 0) { c[2] = 605; c[3] += 40; c[4] *= 1.6; }   /* the big cumulus stand far behind the peaks' feet, in front of the fog wall */
CLD.n = { DENSE: CLD.list.length, NORMAL: 13, SPARSE: 7, OFF: 0 };
const cldU = { uMap: { value: null }, uT: CYBU.uT, uFog: MTNU.uFog, uNight: MTNU.uNight, uEve: MTNU.uEve, uOff0: { value: new THREE.Vector3() }, uOff1: { value: new THREE.Vector3() }, uOff2: { value: new THREE.Vector3() }, uStorm: WETU.uStorm, uFlash: WETU.uFlash };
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
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uNight, uEve, uStorm, uFlash; varying vec2 vU; varying float vHz, vB, vX, vWY;
      void main() { vec4 t = texture2D(uMap, vU); t.rgb = mix(t.rgb, dot(t.rgb, vec3(.4, .4, .2)) * mix(vec3(1.75, 1.75, 2.1), vec3(.78, .8, 1.3), uNight), .88); t.a *= smoothstep(0., .22, vB) * smoothstep(0., 10., vWY) * smoothstep(0., .1, vX) * smoothstep(1., .9, vX);   /* + both sides fade (a card's atlas rect could cut a cloud straight) */   /* + gone before the street: from above, the ground cut their low edge straight */ if (t.a < .004) discard;   /* (horizon follow-up) a soft bottom: no flat-cut cloud base from above */
        vec3 tint = mix(mix(vec3(1.), vec3(1.06, .86, .92), uEve), vec3(.8, .72, 1.05), uNight);
        vec3 c = mix(t.rgb * tint * (1. + .3 * uNight), uFog, vHz * (1. - .6 * uNight));   // a little haze by day
        c = c * (1. - .5 * uStorm) + (t.rgb * .6 + vec3(.5, .45, .8)) * uFlash * 1.3;   // (weather) a storm darkens them, the lightning lights them from inside
        gl_FragColor = vec4(c * t.a, t.a);   // premultiplied: no dark fringe
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = -2; m.visible = CLD.mode !== 'OFF'; scene.add(m); return m; })();
new THREE.TextureLoader().load('./images/sky/clouds_magenta.webp?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; cldU.uMap.value = t; });
function cldTick() { cldMesh.visible = CLD.mode !== 'OFF' && !!cldU.uMap.value && !NSKY.on; if (!cldMesh.visible) return;
  [cldU.uOff0, cldU.uOff1, cldU.uOff2].forEach((u, i) => { const s = CLD.par[i], cl = CLD.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
    u.value.set(camera.position.x + ox, 0, camera.position.z + oz); }); }
setTimeout(() => { const b = document.createElement('button'), lbl = () => { b.textContent = 'CLOUDS: ' + CLD.mode + ' (tap = next)'; }; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = ['NORMAL', 'DENSE', 'SPARSE', 'OFF']; CLD.mode = M[(M.indexOf(CLD.mode) + 1) % M.length];
    try { localStorage.setItem('santa.clouds', CLD.mode); } catch (e) {} cldMesh.geometry.instanceCount = CLD.n[CLD.mode]; cldMesh.visible = CLD.mode !== 'OFF'; lbl(); });
  perfRow('LOOK', b); }, 0);
// THE FOG WALL (horizon follow-up, Dec 10: "from altitude the ground reads as a big curved HUMP -- the floor disc's edge arcs across the frame"): a finite disc
// seen from above always draws its rim as a curve. So past the floor's rim the world is a fog-coloured WALL ringing the camera at 640 m (inside the night dome,
// outside everything else), from far below up to EYE LEVEL, fading over its last ~2 degrees: whatever height she flies, the ground ends in the fog at the
// true horizon -- a level line -- and the rim never shows. Depth-writing, drawn first of the backdrop (the dome's low stars stay behind it). 1 draw.
const HZW = { m: null, floor: null, mist: null, street: .8 };
{ const g = new THREE.CylinderGeometry(640, 640, 1, 96, 1, true); g.translate(0, -.5, 0);   /* top at 0 (moved to her eye), scaled down 700 m */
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
{ // THE FLOOR: an annulus under the ground square (y a hair below it), fog-coloured, a faint hazed sprawl of dark blocks and lamps
    const g = new THREE.RingGeometry(118, 600, 96, 6); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: { ...CYBU },
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uFog; uniform float uNight; varying vec3 vW;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() { float d = length(vW.xz - cameraPosition.xz); vec2 cl = floor(vW.xz / 22.);   /* + street-light speckle, at night */
          float blk = step(.42, h1(cl)) * (.35 + .65 * h1(cl + 3.)), k = smoothstep(290., 370., d) * (1. - smoothstep(440., 580., d)) * .6;   /* (from past the streamed city's own ground, ~290 m: no seam where it ends) */
          vec3 c = mix(uFog, uFog * .62 + vec3(.01, .008, .02), blk * k * .55);
          { vec2 p = vW.xz;
            vec2 q = p / 11.5, f = fract(q) - .5; float lt = step(.83, h1(floor(q) + 9.)) * (1. - smoothstep(.06, .06 + fwidth(q.x) * 1.5, length(f)));   // street-light speckle
            float far = smoothstep(290., 380., d), nt = uNight;
            c += (vec3(1., .66, .34) * lt * (.7 + .5 * h1(floor(q) + 3.))) * far * (.12 + .88 * nt); }
          gl_FragColor = vec4(c, 1.);   /* (no tone mapping: the ground's own fog is mixed after it -- matching it, no seam at the ground square) */
          #include <colorspace_fragment>
        }` }));
  m.frustumCulled = false; m.renderOrder = -3; m.userData.noLook = true; scene.add(m); HZW.floor = m; }
// from the jetpack EVERYTHING below is past it -- the real city, the floor, the wall all went the bright fog colour. As she climbs (20 -> 90 m) the fog
// eases toward a DARK violet (mid violet by day, near-black blue at night), so the ground under the horizon reads as a night city floor and the skyline
// cards (their own shading, unfogged) stand out against it. At street level nothing changes. Called after the time of day (00 timeTick).
const _hzF = new THREE.Color();
function hznFog() { if (HOMEW) { scene.fog.color.setHex(HOME.haze); return; } try { snowFogTint(); } catch (e) {} const cy = camera.position.y, k = Math.max(HZW.street, Math.min(1, Math.max(0, (cy - 20) / 70)));   /* (Colin, 1505 street: the fogged ground at the street's end read as a PALE band) part-dark at street level too */
  const n = TIME.f; _hzF.copy(scene.fog.color).multiplyScalar(.46 - .2 * n); _hzF.r *= .95; _hzF.g *= .82; _hzF.b *= 1.04; scene.fog.color.lerp(_hzF, k * k * (3 - 2 * k)); }
if (HOMEW) { HZW.m.visible = HZW.floor.visible = farG.visible = false; }   /* our land goes on by itself (12paa) */
function hznTick() { if (HOMEW) return; const cy = camera.position.y, ka = Math.min(1, Math.max(0, (cy - 30) / 60)), top = -8 + (cy + 8) * ka;   /* (street) the wall's top stays BELOW the street until she climbs; at 90 m+ it's at her eye */
  HZW.m.position.set(camera.position.x, top + .02, camera.position.z); HZW.m.material.uniforms.uEye.value = top; HZW.m.material.uniforms.uKA.value = ka; HZW.floor.position.set(camera.position.x, -.35, camera.position.z);
  const k = 1 - Math.min(1, Math.max(0, (cy - 25) / 70)); if (!HZW.mist) { HZW.mist = []; farG.traverse(o => { const u = o.material && o.material.uniforms && o.material.uniforms.uA; if (u) HZW.mist.push([u, u.value]); }); }
  for (const [u, a] of HZW.mist) u.value = a * (.25 + .75 * k) * .35; }   /* the mist rings at the backdrop's feet: faint, and thinner as she climbs (from high up they drew rings) */
/* once a frame, from 00_core farTick: the far land, the weather, the Christmas lights */
function cybTick(dt) { CYB.t += dt; CYBU.uT.value = CYB.t; try { nskTick(dt); } catch (e) {} try { snpTick(); } catch (e) {} if (typeof xlTick === 'function') try { xlTick(dt); } catch (e) {} cldTick(); hznTick(); if (WX.tick) WX.tick(dt); if (WX.gtick) WX.gtick(dt); }
setTimeout(() => { if (window.JAX) window.JAX.nsky = NSKY; }, 0);
// ================================================================ THE SNOWY RANGE + THE COLD FOG (SANTA b147, lane C; his, Dec 17: "mountains in the background ... similar
// to the original (v1) but much better"). A ring of jagged SNOW PEAKS far beyond the city (SNP.r .. r + depth, under the camera's 700 m far plane), behind
// everything: one merged mesh, one draw. Each column of the ring is a slope from its foot up to a ridged crest (sharp peaks from folded sines, gullies down
// the faces); the shader caps it with snow above a broken snowline and on every gentle slope, dark violet rock in the steep faces and gullies, moonlit from the
// upper left, the feet melting into the fog like the other layers. Calm parallax (it rides the camera, a little lag).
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
    fragmentShader: `uniform vec3 uFog; uniform float uNight, uEve, uT, uY0, uSnowY; varying vec3 vN, vW;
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
        c = mix(c, uFog, .14 + .08 * uNight);
        c = mix(c, uFog, hz);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = -2.5; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; m.visible = SNP.on; scene.add(m); SNP.m = m; SNP.tris = idx.length / 3; }
try { snpBuild(); } catch (e) { console.warn('snow peaks', e); }
function snpTick() { const m = SNP.m; if (!m) return; m.visible = SNP.on && !NSKY.on; if (!m.visible) return;
  let ox = -camera.position.x * SNP.par, oz = -camera.position.z * SNP.par; const d = Math.hypot(ox, oz); if (d > SNP.parMax) { ox *= SNP.parMax / d; oz *= SNP.parMax / d; }
  m.position.set(camera.position.x + ox, 0, camera.position.z + oz); }
const _snF = new THREE.Color(), _snD = new THREE.Color(SNP.fogDay), _snN = new THREE.Color(SNP.fogNight);
function snowFogTint() { if (!SNP.fogK) return; _snF.copy(_snD).lerp(_snN, TIME.f); scene.fog.color.lerp(_snF, SNP.fogK); }
setTimeout(() => { if (window.JAX) window.JAX.SNP = SNP; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SNOW PEAKS: ' + (SNP.on ? 'ON (the snowy range, 1 draw, ' + Math.round((SNP.tris || 0) / 1000) + 'k tris)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNP.on = !SNP.on; l(); try { localStorage.setItem('santa.snowpeaks', SNP.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
