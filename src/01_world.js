// ---------------------------------------------------------------- PAINTED TEXTURES (his Korajin library: textures/*.webp, hand-painted, 1024 px)
const texL = new THREE.TextureLoader();
function painted(name, rx = 1, ry = rx) { const t = texL.load('./textures/' + name + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
// ---------------------------------------------------------------- THE PAINTED GROUND (build 332, his: "re-texture the ground -- painted, actual
// intriguing -- pads, some grass, some dirt, some cement, or metal plating, something more ON BRAND"). Four hand-painted 1K seamless textures
// (gpt-image-2, textures/ground/*: worn deck PLATING with rivets + cyan seams, cracked painted CONCRETE slabs, CYBER-TURF with neon flecks, packed
// DIRT + rubble) laid by ROLE in one shader on the one ground plane, in WORLD xz (nothing stretches, the plane following her never swims):
//   a generated chunk's LOT (what groundPatch used to paste as a flat-colour octagon) is written into GLOT, a 16 x 16 wrap-around map of chunk ->
//   floor kind + half size; the shader reads its chunk's texel: city lots (asphalt floors) = PLATING with a concrete rim, paving = CONCRETE pads,
//   ruins / outposts = DIRT with turf tufts, forest = TURF with dirt paths; round a lot, near the streets, a CONCRETE apron. The hand-built home
//   (no lot) is TURF with wandering DIRT, and on an 8 m grid the odd CONCRETE pad / PLATING pad (painted outline). Edges are noise-wobbled blends.
// Cost: the layer weights first, then a texture read only where a layer shows (textureGrad, derivatives taken before the branch): one read on most
// pixels, two on a blend edge. No new lights. The plating's cyan seams + the turf's flecks glow a touch (emissive from the paint itself).
// GROUND PAINT on the perf panel: ON / OFF (OFF = turf only, one read -- the perf fallback). The warp (03b) patches this material like before.
const GPAINT = { on: true, scale: { plate: 8, cem: 6, turf: 3.5, dirt: 5 } }; try { GPAINT.on = localStorage.getItem('santa.gpaint') !== '0'; } catch (e) {}
const GTEX = { plate: painted('ground/plating'), cem: painted('ground/concrete'), turf: painted('ground/turf'), dirt: painted('ground/dirt') };
const GLOT = { N: 16, data: new Uint8Array(16 * 16 * 4) };
/* (build 486) no texture of its own any more: glotSet copies it into GMAC's 16 extra rows (one texture unit freed on the ground -- iOS allows 16) */
const GLOTK = { asphalt: 1, paving: 2, sand: 3, dirt: 3, moss: 4 };
function glotSet(cx, cz, kind, hx = 0, hz = 0, seed = 0) { const N = GLOT.N, i = (((cx % N) + N) % N + (((cz % N) + N) % N) * N) * 4;
  GLOT.data[i] = kind; GLOT.data[i + 1] = Math.round(clamp(hx / 16, 0, 1) * 255); GLOT.data[i + 2] = Math.round(clamp(hz / 16, 0, 1) * 255); GLOT.data[i + 3] = seed;
  if (GMAC.tex) { const ci = ((cx % N) + N) % N, cj = ((cz % N) + N) % N, o = ((GMAC.N + cj) * GMAC.N + ci) * 4; for (let k = 0; k < 4; k++) GMAC.d[o + k] = GLOT.data[i + k]; GMAC.tex.needsUpdate = true; } }
// GROUND VARIETY (build 425, his: "can we add VARIATION? plots of dirt or cement, variations in pattern / colour... MARBLING... more grey dirt / dust...
// the SCATTER, the IRREGULAR PATHS"): the big-scale fields are BAKED once into GMAC, a 256 x 256 tileable map over 512 m (2 m a texel; linear
// filtering keeps every contour smooth), so the shader pays ONE extra read for all of them instead of a dozen noise calls:
//   R = the macro zone field (3 octaves: cooler / deeper violet / greyer patches across tens of metres), G = the PATH field (domain-warped: its .5
//   contour winds through the world as packed-dirt / worn-concrete paths), B = the MARBLE field (domain-warped, banded in the shader), A = dust / damp.
// The scatter (rubble, scrap, tufts, crystals) reads the same fields in JS (gmac), so it clusters on paths, patch edges and dust.
const GMAC = { N: 256, M: 512, d: null };
{ const N = GMAC.N, d = GMAC.d = new Uint8Array(N * (N + 16) * 4);   /* (build 486) + 16 rows: the GLOT lot map, read with texelFetch */
  const hh = (i, j, s) => { const x = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); };
  const pn = (x, y, P, s) => { const i = Math.floor(x), j = Math.floor(y); let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);   /* periodic value noise: lattice P per tile */
    const m = k => ((k % P) + P) % P, a = hh(m(i), m(j), s), b = hh(m(i + 1), m(j), s), c = hh(m(i), m(j + 1), s), e = hh(m(i + 1), m(j + 1), s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy; };
  const fb = (u, v, P, s, o = 3) => { let t = 0, w = .5, n = 0; for (let k = 0; k < o; k++) { t += pn(u * P * (1 << k), v * P * (1 << k), P * (1 << k), s + k) * w; n += w; w *= .5; } return t / n; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, o = (j * N + i) * 4;
    const r = fb(u, v, 16, 1);
    const wx = fb(u, v, 8, 11, 2) - .5, wy = fb(u, v, 8, 17, 2) - .5, g = fb(u + wx * .13, v + wy * .13, 12, 23, 2);
    const mx = fb(u, v, 10, 31, 2) - .5, my = fb(u, v, 10, 37, 2) - .5, b = fb(u + mx * .15, v + my * .15, 10, 41, 2);
    const a = fb(u, v, 24, 53, 3);
    const st = x => Math.max(0, Math.min(255, Math.round((.5 + (x - .5) * 1.9) * 255)));   /* contrast-stretched (fbm bunches round .5) */
    d[o] = st(r); d[o + 1] = Math.round(g * 255); d[o + 2] = Math.round(b * 255); d[o + 3] = st(a); } }
GMAC.tex = new THREE.DataTexture(GMAC.d, GMAC.N, GMAC.N + 16); GMAC.tex.wrapS = THREE.RepeatWrapping; GMAC.tex.wrapT = THREE.ClampToEdgeWrapping; GMAC.tex.magFilter = GMAC.tex.minFilter = THREE.LinearFilter; GMAC.tex.needsUpdate = true;
function gmac(x, z, c) { const N = GMAC.N, fx = ((x / GMAC.M * N - .5) % N + N) % N, fz = ((z / GMAC.M * N - .5) % N + N) % N, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;   /* the same bilinear read as the shader */
  const at = (a, b) => GMAC.d[(((b % N) * N) + (a % N)) * 4 + c] / 255; return (at(i, j) * (1 - tx) + at(i + 1, j) * tx) * (1 - tz) + (at(i, j + 1) * (1 - tx) + at(i + 1, j + 1) * tx) * tz; }
const GVAR = { on: true }; try { GVAR.on = localStorage.getItem('santa.gvar') !== '0'; } catch (e) {}
const GU = { uGOn: { value: GPAINT.on ? 1 : 0 }, uGP: { value: GTEX.plate }, uGC: { value: GTEX.cem }, uGD: { value: GTEX.dirt }, uGM: { value: GMAC.tex }, uGV: { value: GVAR.on ? 1 : 0 }, uGLod: { value: 1 }, uGFx: { value: 1 }, uGN: { value: 1 } };
const GROUNDFS = `
  vec3 gGlow = vec3(0.);
  { vec2 p = vGW, dpx = dFdx(p), dpy = dFdy(p);
    float nA = gNoise(p * .11) * .65 + gNoise(p * .37 + 7.3) * .35, nB = gNoise(p * .05 + 3.1);
    vec4 M; vec2 gG;   /* (build 493) GMAC read EXACT: a hand bilinear of 4 texelFetches in full float + the path field's gradient straight from those texels (per metre). The old path (hardware filter + screen dFdx of the 8-bit field) stair-stepped on phone GPUs (low-precision filter weights): the derivative flickered 0 / spike per pixel and lit stray path / scuff pixels along the field's contours -- his 'dither in contour bands' */
    if (uGFx > .5) { vec2 mt = p / 2. - .5, mi = floor(mt), mf = mt - mi; ivec2 j0 = ivec2(int(mod(mi.x, 256.)), int(mod(mi.y, 256.))), j1 = ivec2(int(mod(mi.x + 1., 256.)), int(mod(mi.y + 1., 256.)));
      vec4 ta = texelFetch(uGM, j0, 0), tb = texelFetch(uGM, ivec2(j1.x, j0.y), 0), tc = texelFetch(uGM, ivec2(j0.x, j1.y), 0), td = texelFetch(uGM, j1, 0);
      M = mix(mix(ta, tb, mf.x), mix(tc, td, mf.x), mf.y); gG = vec2(mix(tb.g - ta.g, td.g - tc.g, mf.y), mix(tc.g - ta.g, td.g - tb.g, mf.x)) / 2.; }
    else { M = texture2D(uGM, vec2(p.x / 512., clamp(fract(p.y / 512.) * 256., .5, 255.5) / 272.)); gG = vec2(-1.); }
    float fray = gNoise(mat2(.8, -.6, .6, .8) * p * 1.1) * .6 + gNoise(mat2(.6, .8, -.8, .6) * p * 2.7 + 5.) * .4 - .5, fv = uGV * uGOn;   /* GMAC: the baked big-scale fields; fray: the fine ragged edge */
    float wD = smoothstep(.56, .68, nA) * (1. - smoothstep(.0, .15, nB - .7)), wC = 0., wP = 0., outl = 0., open = 1., pathK = 0., scuff = 0., dec = 0.; vec3 decC = vec3(0.);
    if (uGOn > .5) {
      vec2 cc = floor(p / 32. + .5), lc = p - cc * 32.; vec4 lot = texelFetch(uGM, ivec2(int(mod(cc.x, 16.)), 256 + int(mod(cc.y, 16.))), 0);   /* the lot map lives in GMAC's last 16 rows (build 486) */ float kind = floor(lot.r * 255. + .5);
      if (kind < .5) {   /* HOME: pads on an 8 m grid */
        vec2 cel = floor(p / 8.), q = p - cel * 8. - 4.; float h = gHash(cel), hs = gHash(cel + 17.3);
        vec2 hx = h < .2 ? vec2(2.5 + floor(hs * 2.) * .5, 2.5 + floor(fract(hs * 7.) * 2.) * .5) : h < .3 ? vec2(2.) : vec2(-1.);
        float sd = max(abs(q.x) - hx.x, abs(q.y) - hx.y), fw = (length(dpx) + length(dpy)) * .5 + .02;   /* (derivatives from before the branch) */
        float pad = hx.x > 0. ? 1. - smoothstep(-fw, fw, sd) : 0.; outl = hx.x > 0. ? (1. - smoothstep(0., .12 + fw, abs(sd + .06))) * .55 : 0.;
        if (h < .2) wC = pad; else wP = pad; open = 1. - pad;
        if (hs > .5 && pad > 0.) { float band = smoothstep(-.95, -.85, sd) * (1. - smoothstep(-.35, -.25, sd)), st = step(.5, fract((q.x + q.y) * .8));   /* a painted HAZARD band inside some pads */
          dec = band * st * pad * fv * (.65 + .35 * smoothstep(-.2, .2, fray)); decC = hs > .75 ? vec3(1., .22, .7) : vec3(.15, .9, 1.); }
      } else {
        vec2 hl = vec2(lot.g, lot.b) * 16., qq = abs(lc) - hl; float sd = length(max(qq, 0.)) + min(max(qq.x, qq.y), 0.) + (nA - .5) * 3.;
        float inLot = 1. - smoothstep(-.8, .8, sd), edgeD = min(16. - abs(lc.x), 16. - abs(lc.y));
        float apron = (1. - smoothstep(6., 7.5, edgeD + (nB - .5) * 2.)) * (1. - inLot);
        open = kind < 2.5 ? (1. - inLot) * (1. - apron) : 1. - apron;
        if (kind < 1.5) { float rim = smoothstep(-2.4, -1.6, sd); wP = inLot * (1. - rim); wC = max(apron, inLot * rim); wD *= .35;
          vec2 cel = floor(p / 8.), q = p - cel * 8. - 4.; float h = gHash(cel + 41.7), fw = (length(dpx) + length(dpy)) * .5 + .02;   /* city lot variety on an 8 m grid: a CONCRETE pad, or a pocket of torn-up plating (rubble) */
          if (h < .14) { float sq = max(abs(q.x), abs(q.y)) - 3.; float pad = 1. - smoothstep(-fw, fw, sq); wC = max(wC, pad * wP); outl = (1. - smoothstep(0., .12 + fw, abs(sq + .06))) * .5 * wP; wP *= 1. - pad; }
          else if (h < .24) { float r = length(q) + (gNoise(p * .8) - .5) * 2.6; float torn = 1. - smoothstep(2.2, 3., r); wD = max(wD, torn * wP); wP *= 1. - torn; } }
        else if (kind < 2.5) { wC = max(inLot, apron); wD *= .5; }
        else if (kind < 3.5) { wD = max(wD, inLot * (1. - smoothstep(.62, .74, nA * .7 + gNoise(p * .9) * .3))); wC = apron; }
        else { wD = max(wD * .5, inLot * (1. - smoothstep(.04, .09, abs(gNoise(p * .06 + 9.) - .5))) * .85); wC = apron; } } }   /* forest: turf, winding dirt paths */
    else wD = 0.;
    if (fv > .5) {   /* VARIETY on the open ground: winding PATHS (the GMAC.g .5 contour, frayed), their scuffed borders, worn CEMENT plots */
      vec2 sg = vec2(dFdx(M.g), dFdy(M.g)); float det = dpx.x * dpy.y - dpx.y * dpy.x;   /* (old path, GROUND FIELD HW) */   /* the field's WORLD gradient (screen gradient through the inverse Jacobian), so the path width is in metres */
      float gw = gG.x > -.5 ? length(gG) : abs(det) > 1e-9 ? length(vec2(dpy.y * sg.x - dpx.y * sg.y, -dpy.x * sg.x + dpx.x * sg.y) / det) : .01;
      float dm = abs(M.g - .5) / max(gw, .004) + fray * 1.1;   /* metres from the path's centre line, frayed */
      float plateau = smoothstep(.003, .006, gw);   /* where the field lies flat there is no line to follow: no path (it used to spread into a clearing) */
      pathK = (1. - smoothstep(1., 1.5, dm)) * open * plateau; scuff = (1. - smoothstep(1.5, 2.8, dm)) * open * plateau * (1. - pathK);
      float cz = smoothstep(.6, .66, M.r + fray * .1);   /* a path runs packed dirt, turning worn concrete in places */
      wD = max(wD, max(pathK * (1. - cz), scuff * smoothstep(.45, .75, gNoise(p * .7 + 2.)) * .75)); wC = max(wC, pathK * cz * .9);
      float plot = smoothstep(.75, .78, gNoise(p * .085 + 31.) + fray * .14) * open * (1. - pathK); wC = max(wC, plot * .92); outl = max(outl, plot * (1. - smoothstep(.0, .5, abs(gNoise(p * .085 + 31.) + fray * .14 - .765) * 30.)) * .3); }
    float vT = (1. - wD) * (1. - wC) * (1. - wP), vD = wD * (1. - wC) * (1. - wP), vC = wC * (1. - wP);
    vec3 col = vec3(0.), tg = vec3(0.);
    float k = fv > .5 ? smoothstep(.42, .58, gNoise(p * .07 + 3.7)) : 0.;   /* ANTI-TILING: the turf read twice in different frames (rotated, rescaled, offset), blended by noise -- one read except on the blend */
    if (vT * (1. - k) > .003) { vec4 t = gTex(map, p / ${GPAINT.scale.turf.toFixed(1)}, dpx / ${GPAINT.scale.turf.toFixed(1)}, dpy / ${GPAINT.scale.turf.toFixed(1)}); col += t.rgb * vT * (1. - k); tg += t.rgb * smoothstep(.6, .95, max(t.r, max(t.g, t.b))) * vT * (1. - k); }
    if (vT * k > .003) { mat2 R = mat2(.8, -.6, .6, .8); vec4 t = gTex(map, R * p / (${GPAINT.scale.turf.toFixed(1)} * .87) + .37, R * dpx / (${GPAINT.scale.turf.toFixed(1)} * .87), R * dpy / (${GPAINT.scale.turf.toFixed(1)} * .87)); col += t.rgb * vT * k; tg += t.rgb * smoothstep(.6, .95, max(t.r, max(t.g, t.b))) * vT * k; }
    if (vT > .003) { vec3 tc = col / max(vT, .001); col = mix(vec3(dot(tc, vec3(.3, .5, .2))), tc, .62) * vec3(.62, .78, .8) * vT; }   /* the turf calmed: less saturated, deeper teal */
    if (vD > .003) col += gTex(uGD, p / ${GPAINT.scale.dirt.toFixed(1)}, dpx / ${GPAINT.scale.dirt.toFixed(1)}, dpy / ${GPAINT.scale.dirt.toFixed(1)}).rgb * vD;
    if (vC > .003) col += gTex(uGC, p / ${GPAINT.scale.cem.toFixed(1)}, dpx / ${GPAINT.scale.cem.toFixed(1)}, dpy / ${GPAINT.scale.cem.toFixed(1)}).rgb * .82 * vC;
    if (wP > .003) { vec4 t = gTex(uGP, p / ${GPAINT.scale.plate.toFixed(1)}, dpx / ${GPAINT.scale.plate.toFixed(1)}, dpy / ${GPAINT.scale.plate.toFixed(1)}); col += t.rgb * mix(.72, 1.15, gHash(floor(p * .5) + 5.1)) * wP;   /* each 2 m panel its own wear */
      gGlow += vec3(.2, .9, 1.2) * smoothstep(.12, .35, (t.g + t.b) * .5 - t.r) * (.75 + .25 * sin(uGT * 1.6 + p.x * .2 + p.y * .13)) * wP * .9; }
    col *= (.82 + .3 * nB) * (1. - outl);   /* a big soft value wash (painterly), and the pads' painted outline */
    float dust = 0.;
    if (fv > .5) {   /* MACRO COLOUR across tens of metres: cooler zones, deeper violet zones, grey DUST drifts, dark DAMP patches, a rare MARBLED swirl */
      float z = M.r + fray * .06; vec3 lum = vec3(dot(col, vec3(.3, .5, .2)));
      col = mix(col, col * vec3(.7, 1.08, 1.25), smoothstep(.58, .82, z));
      col = mix(col, col * vec3(1.35, .72, 1.4), smoothstep(.42, .18, z));
      dust = smoothstep(.73, .88, M.a + fray * .16) * open * (1. - wP);
      col = mix(col, lum * vec3(1.05, 1.03, 1.12) * 1.6 + vec3(.04, .035, .05), dust * .55);
      col = mix(col, vec3(dot(col, vec3(.33))) * vec3(1.5, 1.32, 1.6) + vec3(.07, .055, .08), pathK * .9);   /* a PATH reads as packed, trodden, lighter */
      float damp = smoothstep(.3, .14, M.a + fray * .12) * open; col *= 1. - damp * .38; col = mix(col, col * vec3(.9, .85, 1.15), damp * .5);
      float mz = smoothstep(.66, .76, gNoise(p * .012 + 17.)) * open * (1. - pathK), mv = 1. - smoothstep(.0, .4, abs(fract(M.b * 7. + fray * .04) - .5) * 2.);
      col = mix(col, col * vec3(1.5, .82, 1.6) + vec3(.045, .01, .065), mv * mz * .75); gGlow += vec3(.55, .1, .7) * mv * mz * .05;
      col *= 1. - scuff * .42;
      col = mix(col, decC * .55, dec * .85); gGlow += decC * dec * .08; }
    gGlow += tg * .55 * (1. - dust * .85) * (1. - pathK);   /* the turf's flecks glow -- dimmed under dust, gone on a path */
    diffuseColor.rgb *= col; }
`;const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2, WORLD * 2), new THREE.MeshStandardMaterial({ map: GTEX.turf, roughness: .92, metalness: .05 }));
ground.material.onBeforeCompile = sh => { Object.assign(sh.uniforms, GU); sh.uniforms.uGT = GLOWU.uGT; sh.uniforms.uWet = WETU.uWet; sh.uniforms.uUGH = UGU.uUGH; /* (958) the manhole holes (01b) */
  sh.vertexShader = 'varying vec2 vGW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vGW = (modelMatrix * vec4(transformed, 1.)).xz;');
  sh.fragmentShader = `varying vec2 vGW; uniform float uGOn, uGT, uGV, uWet, uGN; uniform sampler2D uGP, uGC, uGD, uGM;
float gHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gHash(i), gHash(i + vec2(1., 0.)), f.x), mix(gHash(i + vec2(0., 1.)), gHash(i + 1.), f.x), f.y); }
uniform float uGLod, uGFx;   /* (build 488) the ground's texture reads: an EXPLICIT mip (textureLod, from the pre-branch derivatives; every 1K paint) -- textureGrad aliased on his phone (a pixel dither in contour rings round her); GRAD = the old path, for A/B */
vec4 gTex(sampler2D s, vec2 uv, vec2 dx, vec2 dy) { if (uGLod > .5) return textureLod(s, uv, max(.5 * log2(max(dot(dx, dx), dot(dy, dy)) * 1048576.), 0.)); return textureGrad(s, uv, dx, dy); }
` + UGHFS + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (ugHoleHit(vGW)) discard;').replace('#include <map_fragment>', GROUNDFS).replace('#include <roughnessmap_fragment>', WETROUGH).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += gGlow * uGN * (.35 + .65 * uGOn);'); };
ground.material.customProgramCacheKey = () => 'gpaint6';
function gpaintSet(on) { GPAINT.on = on; GU.uGOn.value = on ? 1 : 0; try { localStorage.setItem('santa.gpaint', on ? '1' : '0'); } catch (e) {} if (gpaintSet.lbl) gpaintSet.lbl(); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'); gpaintSet.lbl = () => b.textContent = 'GROUND PAINT ' + (GPAINT.on ? 'ON' : 'OFF'); gpaintSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); gpaintSet(!GPAINT.on); }); row.appendChild(b);
  const v = document.createElement('button'); gvarSet.lbl = () => v.textContent = 'GROUND VARIETY ' + (GVAR.on ? 'ON' : 'OFF'); gvarSet.lbl();
  v.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); gvarSet(!GVAR.on); }); row.appendChild(v);
  const lb = document.createElement('button'), ll = () => lb.textContent = 'GROUND MIPS ' + (GU.uGLod.value ? 'LOD' : 'GRAD'); ll();   /* (build 489) A/B: the old textureGrad path */
  lb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GU.uGLod.value = GU.uGLod.value ? 0 : 1; ll(); }); row.appendChild(lb);
  const fb = document.createElement('button'), fl = () => fb.textContent = 'GROUND FIELD ' + (GU.uGFx.value ? 'EXACT' : 'HW');   /* (build 493) A/B: the old hardware-filtered field + screen derivatives */ fl();
  fb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GU.uGFx.value = GU.uGFx.value ? 0 : 1; fl(); }); row.appendChild(fb); }, 0);
function gvarSet(on) { GVAR.on = on; GU.uGV.value = on ? 1 : 0; try { localStorage.setItem('santa.gvar', on ? '1' : '0'); } catch (e) {} if (gvarSet.lbl) gvarSet.lbl(); if (typeof gscatSync === 'function') gscatSync(); }
const CITY0 = HOMEW ? new THREE.Group() : scene;
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; CITY0.add(ground);
/* (his, 737: "this big light spot... making it render rough and flat" -- a flat lighter rectangle on the road, straight edges across the curve) the hub
   avenues lie 2 cm above this ground plane: at street distances a phone's depth buffer can't hold them apart and the plain ground showed THROUGH the
   road in triangle-shaped patches. The ground is now drawn pushed back in depth (polygon offset), so anything lying on it -- roads, decals, pads -- wins */
for (const m of [].concat(ground.material)) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; }

const STATIC = []; // unbreakable boxes {min, max} (+ surf: what her feet hear on its top, build 807 -- 05_props surfAt)
/* NEAR BOXES (speed, Dec 24, vehicles worker): every "is there something solid here" used to walk through the whole of STATIC, and a street has thousands of boxes: a third to a half of a
   frame. Now the boxes lie in 2 m squares by x and z and a question looks only at its own squares.
     sgAt(x, z)              the boxes that can hold a point of that column    sgBox(x0, z0, x1, z1)   those that can touch that area
   Both give a list in STATIC's own order that holds every box that could match (and a few more): the caller tests min / max as before, so the answer is the same, first hit included.
   STATIC stays an ordinary list: push and splice are caught here. Whoever rewrites it by hand (STATIC[i] = ..., STATIC.length = ...) calls sgDirty(); whoever shifts a box sideways in place
   calls sgMoved(box) (up and down needs nothing: heights are always read live). sgSweep looks once a frame for boxes moved without a word; .5 m of slack lies round each box.
   Switch: perf PERFORMANCE "NEAR BOXES", santa.grid = OFF: every question gets the whole STATIC again. JAX.grid.SGRID.chk = 1: every live question is also asked the old way and differences counted (SGRID.bad). */
const SGRID = { on: (() => { try { return localStorage.getItem('santa.grid') !== 'OFF'; } catch (e) { return true; } })(), c: 2, pad: .5, wide: 144, cells: new Map(), rec: new Map(), dup: new Set(), big: [], bigB: [], bigV: 0, dirty: true, n: 0, seq: 0, st: 0, ring: [], ri: 0, chk: 0, asked: 0, bad: 0, why: [], built: 0, moved: 0 };
for (let i = 0; i < 16; i++) SGRID.ring.push([]);
const sgKey = (i, k) => (i & 0xffff) << 16 | (k & 0xffff);
function sgPut(r) { const b = r.b, p = SGRID.pad, c = SGRID.c; r.x0 = b.min.x - p; r.x1 = b.max.x + p; r.z0 = b.min.z - p; r.z1 = b.max.z + p; const i0 = Math.floor(r.x0 / c), i1 = Math.floor(r.x1 / c), k0 = Math.floor(r.z0 / c), k1 = Math.floor(r.z1 / c), n = (i1 - i0 + 1) * (k1 - k0 + 1);
  if (!(n <= SGRID.wide)) { r.L = null; SGRID.big.push(r); SGRID.bigV++; return; }
  r.L = []; for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const K = sgKey(i, k); let C = SGRID.cells.get(K); if (!C) SGRID.cells.set(K, C = { L: [], A: null, v: 0 }); C.L.push(r); C.A = null; r.L.push(C); } }
function sgOut(r) { if (r.L) for (const C of r.L) { const i = C.L.indexOf(r); if (i >= 0) C.L.splice(i, 1); C.A = null; } else { const i = SGRID.big.indexOf(r); if (i >= 0) SGRID.big.splice(i, 1); SGRID.bigV++; } }
function sgAdd(b) { if (SGRID.rec.has(b)) { SGRID.dirty = true; return; } const r = { b, q: ++SGRID.seq, s: 0, x0: 0, x1: 0, z0: 0, z1: 0, L: null }; SGRID.rec.set(b, r); sgPut(r); }
function sgDel(b) { const r = SGRID.rec.get(b); if (!r || SGRID.dup.has(b)) { SGRID.dirty = true; return; } SGRID.rec.delete(b); sgOut(r); }
function sgDirty() { SGRID.dirty = true; }
function sgMoved(b) { if (SGRID.dirty) return; const r = SGRID.rec.get(b); if (!r) return; const m = b.min, M = b.max; if (m.x >= r.x0 && m.z >= r.z0 && M.x <= r.x1 && M.z <= r.z1) return; if (SGRID.dup.has(b)) { SGRID.dirty = true; return; } sgOut(r); sgPut(r); }
function sgBuild() { SGRID.cells.clear(); SGRID.rec.clear(); SGRID.dup.clear(); SGRID.big.length = 0; SGRID.bigV++; SGRID.seq = 0; for (const b of STATIC) { const had = SGRID.rec.has(b), r = { b, q: ++SGRID.seq, s: 0, x0: 0, x1: 0, z0: 0, z1: 0, L: null }; if (had) SGRID.dup.add(b); else SGRID.rec.set(b, r); sgPut(r); } SGRID.n = STATIC.length; SGRID.dirty = false; SGRID.built++; }
const sgRead = () => { if (SGRID.dirty || SGRID.n !== STATIC.length) sgBuild(); };
const sgOrder = (a, b) => a.q - b.q;
function sgAt(x, z) { if (!SGRID.on) return STATIC; if (SGRID.dirty || SGRID.n !== STATIC.length) sgBuild(); const C = SGRID.cells.get(sgKey(Math.floor(x / SGRID.c), Math.floor(z / SGRID.c))); let A;
  if (!C) { if (SGRID.bigB.v !== SGRID.bigV) { SGRID.bigB = SGRID.big.slice().sort(sgOrder).map(r => r.b); SGRID.bigB.v = SGRID.bigV; } A = SGRID.bigB; } else { if (!C.A || C.v !== SGRID.bigV) { C.A = C.L.concat(SGRID.big).sort(sgOrder).map(r => r.b); C.v = SGRID.bigV; } A = C.A; } if (SGRID.chk) sgCheck(A, x, z, x, z); return A; }
function sgBox(x0, z0, x1, z1) { if (!SGRID.on) return STATIC; const c = SGRID.c, i0 = Math.floor(x0 / c), i1 = Math.floor(x1 / c), k0 = Math.floor(z0 / c), k1 = Math.floor(z1 / c); if (i0 === i1 && k0 === k1) { if (!SGRID.chk) return sgAt(x0, z0); } if (!((i1 - i0 + 1) * (k1 - k0 + 1) <= 900)) return STATIC;
  sgRead(); const A = SGRID.ring[SGRID.ri = SGRID.ri + 1 & 15], s = ++SGRID.st; A.length = 0; let last = 0, up = true; for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const C = SGRID.cells.get(sgKey(i, k)); if (C) for (const r of C.L) if (r.s !== s) { r.s = s; A.push(r); if (r.q < last) up = false; last = r.q; } } for (const r of SGRID.big) { A.push(r); if (r.q < last) up = false; last = r.q; }
  if (!up) A.sort(sgOrder); for (let i = 0; i < A.length; i++) A[i] = A[i].b; if (SGRID.chk) sgCheck(A, x0, z0, x1, z1); return A; }
/* the old way beside the new: the boxes of the whole list that touch this place, and the same out of the short list, one by one */
function sgCheck(A, x0, z0, x1, z1) { SGRID.asked++; const t = b => b.max.x >= x0 && b.min.x <= x1 && b.max.z >= z0 && b.min.z <= z1, a = A.filter(t), o = STATIC.filter(t); if (a.length === o.length && a.every((b, i) => b === o[i])) return; SGRID.bad++; if (SGRID.why.length < 8) SGRID.why.push([x0, z0, x1, z1, a.length, o.length, String(new Error().stack).split('\n').slice(2, 6).map(l => l.trim().split(' ')[1]).join(' < ')]); }
/* once a frame */
function sgSweep() { if (!SGRID.on) return; sgRead(); let m = null; for (const r of SGRID.rec.values()) { const a = r.b.min, b = r.b.max; if (a.x < r.x0 || a.z < r.z0 || b.x > r.x1 || b.z > r.z1) (m || (m = [])).push(r.b); } if (m) { SGRID.moved += m.length; m.forEach(sgMoved); } }
Object.defineProperty(STATIC, 'push', { value(...L) { const ok = !SGRID.dirty && SGRID.n === this.length; for (const b of L) { Array.prototype.push.call(this, b); if (ok && !SGRID.dirty) sgAdd(b); } if (ok) SGRID.n = this.length; return this.length; } });
Object.defineProperty(STATIC, 'splice', { value(...a) { const ok = !SGRID.dirty && SGRID.n === this.length, out = Array.prototype.splice.apply(this, a); if (ok && a.length <= 2) { for (const b of out) if (!SGRID.dirty) sgDel(b); SGRID.n = this.length; } else SGRID.dirty = true; return out; } });
setTimeout(() => { update = (f => function () { sgSweep(); return f.apply(this, arguments); })(update); if (window.JAX) window.JAX.grid = { SG: SGRID, STATIC, sgAt, sgBox, overlaps, groundUnder, solidAt, floorBelow, smcCast, wxTop, surfAt, barrels, on: v => { SGRID.on = !!v; sgDirty(); } }; if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'NEAR BOXES: ' + (SGRID.on ? 'ON (walls and floors: only the boxes near the question)' : 'OFF (the old way: all boxes, every time)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SGRID.on = !SGRID.on; sgDirty(); l(); try { localStorage.setItem('santa.grid', SGRID.on ? 'ON' : 'OFF'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
const SURFM = []; // (build 807) the street meshes her step probe ray-casts (road = asphalt, sidewalk / kerb = concrete)
const concreteTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8d8a83'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rand(60, 200)},${rand(60, 190)},${rand(60, 180)},.12)`; g.fillRect(rand(0, w), rand(0, h), rand(1, 6), rand(1, 6)); }
  g.strokeStyle = 'rgba(40,36,30,.35)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
});
concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping;
const staticGroup = new THREE.Group(); CITY0.add(staticGroup);
/* what the old city puts into the world while the game loads goes nowhere in ours */
let CUR = null; // the chunk being generated: everything made while it is set belongs to it and unloads with it
function addStatic(cx, cy, cz, sx, sy, sz, color = 0xb0aaa0, kind = 'stone') {
  /* (build 533, his: "these untextured blocks... no accent stuff, no painted stuff, no tinting, no smudges") the unbreakable STATIC pieces (boulders, parkour pillars,
     the hive perches, the crane towers) wear the hand-painted set: concrete (rocks: the rubble dirt) tiled at its real size, a lighter tint so the paint reads,
     and the accent layer (03c's sweep patches every STATIC material -- calling it from here would be a TDZ read at load). Still unbreakable: cover / climbs by design */
  const tex = (kind === 'rock' ? GTEX.dirt : GTEX.cem).clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, Math.max(sx, sz) / 3), Math.max(1, sy / 3));
  const tint = new THREE.Color(color).lerp(new THREE.Color(0xffffff), .45);
  const m = new THREE.Mesh(bevTag(new THREE.BoxGeometry(sx, sy, sz)), new THREE.MeshStandardMaterial({ color: tint, map: tex, roughness: .85 }));
  m.position.set(cx, cy, cz); m.castShadow = m.receiveShadow = true; staticGroup.add(m);
  const b = { min: new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2), m };
  STATIC.push(b); if (CUR) CUR.statics.push(b);
}
// (build 607, THE PLUS: his "think of this game from the stance of four players... one of four start spots... the ring platform in the centre is the
// focal point") the old sandbox's parkour statics (the stepped jump tower + summit, its bridges, the hop pads, the cover blocks) are retired: the HUB
// is authored now -- a centre dais under the arrival platform, four avenues (the plus), a loop road between the arms. HUB holds its numbers.
const HUB = { x: 0, z: 0, R: 10.5, ave: 110, aveIn: 11, loopR: 55, pads: 13.5, pull: 10 }; // (build 619) pull: the N + E arms come 10 m in (the plaza's edge -> an arm ~34 m, like the Gate's)
// SLICE 1, THE ARCH GATE (slice_arch.js, built from kit.js): its skin is merged meshes, its colliders plain boxes in STATIC (no mesh)
const SL = buildSlice(); CITY0.add(SL.group);
SL.hubPads = [];
{ const T = SL.tick; SL.tick = (t, dt) => { T(t, dt); for (const g of SL.hubPads) kitTick(g, t, dt); padInst(); slMirror(); }; }
/* (optimization pass) THE GATE'S PROPS AS INSTANCES: the slice's live pieces (8 crates, 2 stacks, 2 tanks, 6 banners, 3 lanterns, 2 vents, 2 glass pipes)
   were ~75 draws, one per part per piece. Pieces of the same kit + scale share one InstancedMesh per part; every frame each instance copies its source
   mesh's WORLD matrix (so the ticks' swings, a hit's shake, a fall all show) and a hidden piece / part (smashed, regrowing) leaves the list. The sources
   stay in the scene on a layer no camera draws (layer 31), so their own .visible is still the game's. A kit whose ticks DEFORM vertices (a waving
   banner) is found by the geometry's version changing and goes back to its own meshes for good. */
const SLM = { kits: null, _m: new THREE.Matrix4() };
function slMirror() { if (SLM.kits === null) { SLM.kits = []; const live = SL.group.children.find(c => c.isGroup); if (!live) return; const by = new Map();
    for (const g of live.children) { const k = g.userData.kit; if (!k) continue; const key = k + '|' + g.scale.toArray().join(); (by.get(key) || by.set(key, []).get(key)).push(g); }
    for (const [key, G] of by) { if (G.length < 2) continue; const parts = G.map(g => { const a = []; g.traverse(c => { if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material)) a.push(c); }); return a; });
      const n0 = parts[0].length; if (!n0 || parts.some(a => a.length !== n0 || a.some((c, j) => c.material !== parts[0][j].material || c.geometry.attributes.position.count !== parts[0][j].geometry.attributes.position.count))) continue;
      const K = { key, G, parts, ver: parts.map(a => a.map(c => c.geometry.attributes.position.version)), ms: parts[0].map(c => { const m = new THREE.InstancedMesh(c.geometry, c.material, G.length); m.castShadow = c.castShadow; m.receiveShadow = c.receiveShadow; m.count = 0; m.name = 'slm ' + key; scene.add(m); return m; }) };
      for (const a of parts) for (const c of a) c.layers.set(31);
      SLM.kits.push(K); } }
  for (const K of SLM.kits) { if (K.off) continue; const cnt = K.ms.map(() => 0);
    for (let i = 0; i < K.G.length; i++) { const g = K.G[i]; let vis = true; for (let o = g; o; o = o.parent) if (!o.visible) { vis = false; break; } if (!vis || !g.parent) continue;
      g.updateMatrixWorld(true); const a = K.parts[i];
      for (let j = 0; j < a.length; j++) { const c = a[j]; if (c.geometry.attributes.position.version !== K.ver[i][j]) { slmOff(K); break; } if (!c.visible) continue; K.ms[j].setMatrixAt(cnt[j]++, c.matrixWorld); }
      if (K.off) break; }
    if (K.off) continue;
    K.ms.forEach((m, j) => { m.count = cnt[j]; m.instanceMatrix.needsUpdate = true; if (!m.userData.bs && cnt[j]) { m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.userData.bs = 1; } }); } }
function slmOff(K) { K.off = true; for (const m of K.ms) { scene.remove(m); m.dispose(); } for (const a of K.parts) for (const c of a) c.layers.set(0); }
/* (optimization pass) THE HUB PADS DRAWN AS INSTANCES: 8 jump pads x 6 meshes (base, 2 bars, plate, 2 chevrons) were ~44 draws from the spawn view. Every
   pad is the same kit piece and its chevrons pulse off the shared clock, so each PART is one InstancedMesh over all the pads (5-6 draws for the lot). The
   pads keep their groups (ticked, hidden by HUBDEP, their colliders) -- only their own meshes stop drawing; a hidden pad leaves the instance list. */
const PADI = { ms: null, parts: null, _m: new THREE.Matrix4() };
function padInst() { const L = SL.hubPads; if (!L || !L.length) return;
  if (PADI.ms && PADI.parts.length !== L.length) { for (const m of PADI.ms) { scene.remove(m); m.dispose(); } for (const a of PADI.parts) for (const c of a) c.visible = true; PADI.ms = null; } /* (build 767) a pad added later (?sb=shaft): rebuild the instances */
  if (!PADI.ms) { PADI.parts = L.map(g => { const a = []; g.traverse(c => { if (c.isMesh) a.push(c); }); return a; }); const n0 = PADI.parts[0].length;
    if (PADI.parts.some(a => a.length !== n0 || a.some(c => !L.includes(c.parent)))) { PADI.ms = []; return; }   /* (parts must sit straight in the pad's group) */
    PADI.ms = PADI.parts[0].map(c => { const m = new THREE.InstancedMesh(c.geometry, c.material, L.length); m.castShadow = c.castShadow; m.receiveShadow = c.receiveShadow; m.count = 0; scene.add(m); return m; });
    for (const a of PADI.parts) for (const c of a) c.visible = false; PADI.bs = false; }
  if (!PADI.ms.length) return; let n = 0;
  for (let i = 0; i < L.length; i++) { const g = L[i]; if (!g.visible || !g.parent) continue; g.updateMatrixWorld();
    const a = PADI.parts[i]; for (let j = 0; j < a.length; j++) { const c = a[j]; c.updateMatrix(); PADI._m.multiplyMatrices(g.matrixWorld, c.matrix); PADI.ms[j].setMatrixAt(n, PADI._m); } n++; }
  for (const m of PADI.ms) { m.count = n; m.instanceMatrix.needsUpdate = true; if (!PADI.bs && n) { m.computeBoundingSphere(); m.boundingSphere.radius += 1; } } PADI.bs = PADI.bs || n > 0; }
// TOWER ROOF PROPS (build 88, his modular sheet): a satellite dish and an antenna mast with a blinking magenta tip on the tower's deck (y 8).
// Static set dressing (not cells yet). Lights would recompile every shader: the tip is an unlit HDR mesh that blinks by colour only.
const ROOFP = { tip: null };
{ const met = new THREE.MeshStandardMaterial({ color: 0x8a8796, roughness: .5, metalness: .4 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3844, roughness: .6, metalness: .3 });
  const yel = new THREE.MeshStandardMaterial({ color: 0xd9a01e, roughness: .6 }), G = new THREE.Group(); G.position.set(0, 8, -22.5 + SLICE.dz);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; G.add(m); return m; };
  // the dish: a yellow base block, a short post, a tilted bowl with a feed arm
  add(new THREE.BoxGeometry(.5, .25, .5), yel, -.85, .125, .85); add(new THREE.CylinderGeometry(.05, .07, .55, 8), dark, -.85, .5, .85);
  const bowl = add(new THREE.SphereGeometry(.42, 16, 6, 0, Math.PI * 2, 0, Math.PI * .38), met, -.85, .85, .85, -2.2, .6, 0); bowl.material = met.clone(); bowl.material.side = THREE.DoubleSide;
  add(new THREE.CylinderGeometry(.015, .015, .45, 5), dark, -.85 - .12, 1.0, .85 - .1, .9, .6, 0);
  // the mast: a lattice of three thin legs + rungs, a magenta tip
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(new THREE.CylinderGeometry(.018, .025, 2.2, 5), dark, .9 + Math.cos(a) * .1, 1.1, -.9 + Math.sin(a) * .1); }
  for (let y = .4; y < 2.1; y += .45) add(new THREE.TorusGeometry(.11, .012, 4, 10), dark, .9, y, -.9, Math.PI / 2);
  add(new THREE.CylinderGeometry(.01, .01, .6, 4), met, .9, 2.5, -.9);
  ROOFP.tip = add(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .5, 2.2), toneMapped: false }), .9, 2.82, -.9);
  add(new THREE.BoxGeometry(.4, .2, .4), yel, .9, .1, -.9);
  CITY0.add(G); }
// PIPES & CONDUITS (build 89, his sheet images/reference/pj_pipes.png, NEON TECH style): a pipe RUN is a list of points; straight legs with
// rounded elbows (one TubeGeometry along a path), gold collars at every joint and every ~1.2 m, a magenta glow window along each straight
// leg (on the side away from the wall), dark wall brackets, and a REACTOR CANISTER where it starts. Merged per material: 4 draws a run.
function pipeRun(pts, o = {}) {
  const r = o.r || .14, out = o.out || new THREE.Vector3(1, 0, 0), V = (a) => new THREE.Vector3(...a), P = pts.map(V), path = new THREE.CurvePath();
  const rr = r * 2.2; let prev = P[0].clone();
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = b.clone().sub(a).normalize();
    if (i < P.length - 1) { const d2 = P[i + 1].clone().sub(b).normalize(), e0 = b.clone().addScaledVector(d, -rr), e1 = b.clone().addScaledVector(d2, rr);
      path.add(new THREE.LineCurve3(prev, e0)); path.add(new THREE.QuadraticBezierCurve3(e0, b.clone(), e1)); prev = e1; }
    else path.add(new THREE.LineCurve3(prev, b.clone()));
  }
  const body = [new THREE.TubeGeometry(path, Math.max(24, Math.round(path.getLength() * 14)), r, 12, false)], gold = [], glow = [], dark = [];
  const along = (geo, a, b, t) => { const d = b.clone().sub(a), L = d.length(); geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo.translate(...a.clone().lerp(b, t).toArray()); return geo; };
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = a.distanceTo(b), d = b.clone().sub(a).normalize(), n = Math.max(2, Math.round(L / 1.2) + 1);
    for (let k = 0; k < n; k++) { const t = (k / (n - 1)) * (L - rr * 2.4) / L + rr * 1.2 / L; gold.push(along(new THREE.CylinderGeometry(r * 1.32, r * 1.32, .11, 14), a, b, t)); }
    if (L > 1) { const side = out.clone().sub(d.clone().multiplyScalar(out.dot(d))).normalize(); if (side.lengthSq() > .5) {
      const g = along(new THREE.BoxGeometry(.055, L - rr * 3.2, .055), a, b, .5); g.translate(...side.multiplyScalar(r * .97).toArray()); glow.push(g); } }
    if (o.wall && Math.abs(d.y) > .9) for (let y = 1; y < L; y += 1.5) { const p = a.clone().lerp(b, y / L), g = new THREE.BoxGeometry(...(Math.abs(o.wall.x) > .5 ? [o.gap, .08, .14] : [.14, .08, o.gap]));
      g.translate(p.x + o.wall.x * o.gap / 2, p.y, p.z + o.wall.z * o.gap / 2); dark.push(g); }
  }
  const G = new THREE.Group(), add = (list, mat) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g).map(g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; })), mat); m.castShadow = mat !== PIPEMAT.glow; G.add(m); };
  if (o.can) { const c = V(o.can), h = 1.1; // the reactor canister: gold caps, a glowing core behind three dark ribs
    for (const y of [.09, h - .09]) { const g = new THREE.CylinderGeometry(.36, .38, .18, 16); g.translate(c.x, c.y + y, c.z); gold.push(g); }
    const core = new THREE.CylinderGeometry(.27, .27, h - .3, 16); core.translate(c.x, c.y + h / 2, c.z); glow.push(core);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5, g = new THREE.BoxGeometry(.07, h - .3, .07); g.translate(c.x + Math.cos(a) * .29, c.y + h / 2, c.z + Math.sin(a) * .29); dark.push(g); }
    const ring = new THREE.CylinderGeometry(.33, .33, .08, 16); ring.translate(c.x, c.y + h / 2, c.z); gold.push(ring); }
  add(body, PIPEMAT.body); add(gold, PIPEMAT.gold); add(glow, PIPEMAT.glow); add(dark, PIPEMAT.dark); return G;
}
const PIPEMAT = { body: new THREE.MeshStandardMaterial({ color: 0x6a3f8c, roughness: .45, metalness: .35 }), gold: new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .45, metalness: .55 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2c2a33, roughness: .7, metalness: .2 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .45, 1.9), toneMapped: false }) };
// OUTPOST CAPS (build 90): chunky chamfered caps on the outpost's corner pillars -- grey at the foot and mid height, yellow under the roof
// rim -- standing proud of the cells (static set dressing, one merged draw per colour; cbox = the kit's chamfered box).
{ const grey = [], yel = [], cap = (x, y, z, Y) => { const g = cbox(.62, .42, .62, .07).clone(); g.translate(x, y, z + SLICE.dz); (Y ? yel : grey).push(g.index ? g.toNonIndexed() : g); };
  for (const [x, z] of [[-11.5, -23.5], [-5.5, -23.5], [-11.5, -17.5], [-5.5, -17.5]]) { const X = x - Math.sign(x + 8.5) * .25, Z = z - Math.sign(z + 20.5) * .25;   // the corner, caps poking out .06
    cap(X, .25, Z, 0); cap(X, 1.75, Z, 0); cap(X, 3.3, Z, 1); }
  for (const [x, z] of [[-8.5, -20.5], [-5.5, -20.5], [-8.5, -17.5], [-5.5, -17.5]]) { const X = x - Math.sign(x + 7) * .25, Z = z - Math.sign(z + 19) * .25; cap(X, 4.25, Z, 0); cap(X, 6.3, Z, 1); }
  const clean = l => l.map(g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; });
  for (const [l, m] of [[grey, new THREE.MeshStandardMaterial({ color: 0x8a8696, roughness: .55, metalness: .25 })], [yel, PIPEMAT.gold]]) { const me = new THREE.Mesh(mergeGeometries(clean(l)), m); me.castShadow = me.receiveShadow = true; scene.add(me); } }
// the tower's conduit: from a reactor canister on the ground at its right side, up the +x face, across, and into the roof band
CITY0.add(pipeRun([[2.45, 1.1, -21.75 + SLICE.dz], [2.45, 1.9, -21.75 + SLICE.dz], [1.72, 1.9, -21.75 + SLICE.dz], [1.72, 6.5, -21.75 + SLICE.dz], [1.72, 6.5, -23.2 + SLICE.dz], [1.72, 7.35, -23.2 + SLICE.dz], [1.45, 7.35, -23.2 + SLICE.dz]],
  { r: .14, out: new THREE.Vector3(1, 0, 0), wall: new THREE.Vector3(-1, 0, 0), gap: .22, can: [2.45, 0, -21.75 + SLICE.dz] }));
for (const c of SL.colliders) STATIC.push({ min: new THREE.Vector3(c[0], c[1], c[2]), max: new THREE.Vector3(c[3], c[4], c[5]), m: null, surf: c[6] }); /* (build 807) the kit piece's surface */
// LOOT CRATES (build 116, his: "crates that don't break... they look like they'd break -- loot boxes, power-ups"): every kit crate / crate stack in the
// slice is its own prop with its own collider; a shot, a blow, a blast or the slam SMASHES it into planks with a crack and it drops a POWER ORB
const PROPS = SL.breakables.map(B => { const st = { min: new THREE.Vector3(B.box[0], B.box[1], B.box[2]), max: new THREE.Vector3(B.box[3], B.box[4], B.box[5]), m: null, surf: B.surf || 'wood' }; STATIC.push(st);
  return { g: B.g, st, hp: B.id === 'crates' ? 3 : 2, id: B.id, alive: true, c: st.min.clone().add(st.max).multiplyScalar(.5), home: B.g.position.clone() }; });
// (build 379, his: "the ARCH, and some of the bricks and blocks next to it, don't break"): every other set piece of the slice joins PROPS too, kind 'set' --
// its own hit box, its colliders (in STATIC while standing), stone debris in its colour, no loot; it regrows like a crate
const SETP = []; for (const S of SL.sets) { const v = b => ({ min: new THREE.Vector3(b[0], b[1], b[2]), max: new THREE.Vector3(b[3], b[4], b[5]), m: null }), st = v(S.box), cols = S.cols.map(v);
  for (const b of cols) { b.set = 1; if (S.surf) b.surf = S.surf; STATIC.push(b); } const big = (S.box[3] - S.box[0]) * (S.box[4] - S.box[1]) * (S.box[5] - S.box[2]) > 1.2;
  SETP.push({ g: S.g, st, cols, hold: S.hold, hp: big ? 3 : 2, hp0: big ? 3 : 2, /* (build 382, his: 'I kept shooting it and nothing happened'): a stone breaks in 2-3 shots */ id: S.id, kind: 'set', dcol: S.col, alive: true, c: st.min.clone().add(st.max).multiplyScalar(.5), home: new THREE.Vector3() }); }
for (const R of SETP) { if (R.hold) R.holdBy = R.hold.map(i => SETP[i]); PROPS.push(R); } // (build 383) the arch's support chain, resolved to its props
PROPS.forEach((R, i) => { R.nsid = 'p' + i; }); // (CO-OP step 2, docs/COOP.md) a STABLE net id per slice prop, fixed at boot: the co-op crate events name this, never a PROPS index (the LOOT TEST ring splices PROPS; its crates get no id and stay local)
// (build 603) the arch is cells now (slice_arch 'gateA'): its LANTERN hangs from the keystone course -- once those blocks are gone it drops (02 collapse)
const ARCHL = SETP.find(R => R.id === 'lantern' && Math.abs(R.c.z + 40) < .5 && Math.abs(R.c.x) < .3) || null;
function archLantern() { hubDeps(); if (!ARCHL || !ARCHL.alive) return; for (const i of [-1, 0]) for (const k of [-81, -80]) if (cells.get(key(i, 5, k))) return; smashProp(ARCHL, null, true); }
console.log('[slice] arch gate', SL.tris, 'tris,', SL.draws, 'merged draws,', SL.colliders.length, 'colliders');

// ---------------------------------------------------------------- STREETS (build 157, his: "procedurally generate paths... a retro synthwave
// street, urban, and rural / natural" -- the synthwave street first). DATA FIRST: STREETS rows = a centreline (x, z points) + widths; streetBuild
// is a pure function of a row. Per row: a Catmull-Rom centreline sampled every .5 m ->
//   ROAD: painted asphalt (textures/asphalt.webp) + NEON markings drawn in its shader: cyan edge lines, a dashed magenta centre line, a soft
//         violet sheen; SIDEWALKS: painted lavender slabs (textures/sidewalk.webp) raised SW.h on both sides, a KERB face, a cyan glow strip on the
//         kerb lip; NEON LAMPS every `lampEvery` m, alternating sides (dark post + arm + a glowing tube + a soft glow decal on the slabs -- NO
//         lights: a light-count change recompiles every shader). Textures from gpt-image-2 (tools/street_tex_prompt.json). Everything merges per
//         material (a handful of draws per street).
const SW = { h: .09 };
/* (1530) FLAT MAT FIX, read here too: the street kit is built at load, before FMF (below) exists */
var FMREADY = false; const FMDEFER = []; /* (1538) see fmGeoMesh */
function FMF_MODE() { try { const v = localStorage.getItem('santa.flatmat'); return v === '0' ? 'off' : v === 'block' ? 'block' : 'tex'; } catch (e) { return 'tex'; } }
function FMF0() { try { return localStorage.getItem('santa.flatmat') !== '0'; } catch (e) { return true; } }
let STPOLE_ = null; function STPOLE(postG, armG) { return STPOLE_ || (STPOLE_ = { post: fmCyl(postG, .075, 4.2), arm: fmLocalBox(.08, .08, 1.3) }); }   /* (1538) the street lamp's pole (uv in metres round + up) and arm */
function kerbUV(g, k) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * k); return g; } /* a strip's across-uv (0..1) in the same 4-6 m tiles as its length */
const STREETS = []; // (build 610) the old neon_ave (the slice's spawn round to the sandbox) is retired: the Gate's way in is the S avenue now
// (build 607) THE PLUS: four avenues from the dais's foot out to the hub's edge (N +z, E +x, S -z, W -x), and the LOOP between the arms -- four arcs at
// HUB.loopR that stop at the avenues' outer sidewalk edges. (build 610) The S avenue is in two runs: the hub to the Gate's tower front, and from behind its entry plaza out to the edge.
STREETS.push({ id: 'ave_n', pts: [[HUB.x, HUB.z + HUB.aveIn], [HUB.x, HUB.z + 57 - HUB.pull]], road: 6, side: 2.4, lampEvery: 11 },   /* (build 613) up to the Spire's front */
  { id: 'ave_n2', pts: [[HUB.x, HUB.z + 82 - HUB.pull], [HUB.x, HUB.z + HUB.ave]], road: 6, side: 2.4, lampEvery: 11 });
STREETS.push({ id: 'ave_e', pts: [[HUB.x + HUB.aveIn, HUB.z], [HUB.x + 60 - HUB.pull, HUB.z]], road: 6, side: 2.4, lampEvery: 11 },   /* (build 616) up to the Sump's rim tunnel */
  { id: 'ave_e2', pts: [[HUB.x + 96 - HUB.pull, HUB.z], [HUB.x + HUB.ave, HUB.z]], road: 6, side: 2.4, lampEvery: 11 });
for (const [dx, dz, id] of [[-1, 0, 'ave_w']])
  STREETS.push({ id, pts: [[HUB.x + dx * HUB.aveIn, HUB.z + dz * HUB.aveIn], [HUB.x + dx * HUB.ave, HUB.z + dz * HUB.ave]], road: 6, side: 2.4, lampEvery: 11 });
STREETS.push({ id: 'ave_s', pts: [[HUB.x, HUB.z - HUB.aveIn], [SLICE.x, -19 + SLICE.dz]], road: 6, side: 2.4, lampEvery: 11 },        /* up to the tower's foot */
  { id: 'ave_s2', pts: [[SLICE.x, -47 + SLICE.dz], [HUB.x, HUB.z - HUB.ave]], road: 6, side: 2.4, lampEvery: 11 });                      /* from behind the entry plaza */
// (build 619) the LOOP road is gone: the quadrants' own city street grid (along x / z = +-16, +-48, +-80) links the arms now
const STREETTEX = { asphalt: painted('asphalt'), walk: painted('sidewalk') };
// (build 160) the builder is split: streetGeo(S, acc) adds a street's pieces (world-space geometry) to per-material lists, streetMeshes(acc,
// width, centre) merges each list into ONE mesh -- so a chunk's whole street grid costs the same few draws as one street.
// GRITTY ASPHALT (build 427, his: "the ROAD texture has the roughness of a machine, not broken up at all -- more GRITTY, like actual asphalt"): painted
// on top of the asphalt map, in road-local metres (q): macro value drift so it never repeats, aggregate grain (light / dark stones), PATCHED repairs
// (darker rectangles, a seam round each), long branching CRACKS + ALLIGATOR patches, OIL stains between the wheel tracks, TYRE-WORN tracks (darker,
// smoother), and the roughness follows (worn / oily = smoother, cracked = rougher). The neon lines keep their glow; their paint edges go ragged.
const GRITH = `uniform float uWet;
float aH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float aN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(aH(i), aH(i + vec2(1., 0.)), f.x), mix(aH(i + vec2(0., 1.)), aH(i + 1.), f.x), f.y); }
`;
const gritFS = (qx, qy, lanes) => `
  float aWear = 0., aOil = 0., aCrk = 0.;
  { vec2 q = vec2(${qx}, ${qy}); vec3 c = diffuseColor.rgb;
    c *= .82 + .34 * (aN(q * vec2(.15, .05)) * .6 + aN(q * .4 + 3.) * .4);
    float g1 = aH(floor(q * 22.)), g2 = aH(floor(q * 9.) + 7.), gf = fwidth(q.x) + fwidth(q.y), k1 = 1. - smoothstep(.02, .045, gf), k2 = 1. - smoothstep(.05, .11, gf);   /* (build 489) the grain fades once a stone is smaller than a pixel -- it aliased into speckle + moire */
    c *= 1. + (step(.93, g1) * .5 + (g1 - .5) * .14) * k1 - step(.9, g2) * .2 * k2;
    ${lanes ? `float lw = ${lanes}, lx = mod(q.x, lw) - lw * .5; aWear = smoothstep(.42, .14, abs(abs(lx) - .8)); c *= 1. - aWear * .16;` : 'float lx = 9.;'}
    vec2 pz = vec2(2.4, 5.), pc = floor(q / pz); if (aH(pc + 13.) < .12) { vec2 pq = q - (pc + .5) * pz, hs = vec2(.5 + aH(pc + 1.) * .6, .9 + aH(pc + 2.) * 1.3);
      float sd = max(abs(pq.x) - hs.x, abs(pq.y) - hs.y); c = mix(c, c * vec3(.76, .75, .82), 1. - smoothstep(-.02, .02, sd)); c *= 1. - (1. - smoothstep(.0, .035, abs(sd))) * .3; }
    float cr = 1. - smoothstep(.0, .011, abs(aN(q * vec2(.35, .12) + 5.) + aN(q * 1.1) * .25 - .62));
    float cr2 = (1. - smoothstep(.0, .01, abs(aN(q * .7 + 11.) * 1.2 + aN(q * 2.3) * .1 - .65))) * smoothstep(.62, .72, aN(q * .1 + 2.));
    vec2 af = abs(fract(q * 2.2 + aN(q * 3.) * .5) - .5); float al = smoothstep(.44, .49, max(af.x, af.y)) * smoothstep(.74, .8, aN(q * .18 + 21.));
    aCrk = max(cr * .5, max(cr2 * .45, al * .4)); c *= 1. - aCrk;
    aOil = smoothstep(.62, .8, aN(q * vec2(.9, .35) + 31.)) * smoothstep(.7, .2, abs(lx)); c = mix(c, c * vec3(.5, .47, .6), aOil * .65);
    diffuseColor.rgb = c; }
`;
const GRITROUGH = '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + .28 - aWear * .3 - aOil * .35 + aCrk * .15, .18, 1.);\n  roughnessFactor = mix(roughnessFactor, .14, uWet * .8); diffuseColor.rgb *= 1. - .18 * uWet;';
// (weather) WET: rain drops the roughness toward a slick (the env + the neon reflect), a touch darker; WETU.uWet eases in / dries off (10b)
// (build 543, his 538: "why is the ground so reflective, shouldn't it be rough?") the open ground's roughness is NOISY at three scales (concrete
// blotches, dirt grain, pitting -- procedural, no samplers) so the sun breaks into a scattered sheen; WET only slicks the low PUDDLE patches, the rest
// stays >= .55 and just darkens. (Was: the whole surface pulled to ~.37 = a mirror pool of sun under her.)
const WETROUGH = `#include <roughnessmap_fragment>
  { vec2 q = vGW; float blot = gNoise(q * .33), grain = gNoise(q * 2.7), pit = gNoise(q * 6.3 + 1.7);
    roughnessFactor = clamp(.72 + .2 * blot + .1 * grain + .1 * smoothstep(.62, .8, pit), .6, 1.);   /* dry: rough, never smooth (avg ~.86) */
    float pud = smoothstep(.6, .74, gNoise(q * .085 + 3.1) * .7 + gNoise(q * .31 + 9.7) * .3) * (.75 + .25 * grain);   /* puddles in the low patches (~15-20 %) */
    roughnessFactor = mix(roughnessFactor, mix(max(.55, roughnessFactor - .25), .16 + .12 * grain, pud), uWet);
    diffuseColor.rgb *= 1. - uWet * (.22 + .3 * pud); }`;
const STREETM = {};
/* (the look, Dec 24) the street's own light, as uniforms so a LOOK preset (12zz_look) can change it live: the lines along the kerb, the dash in the middle, the road's self tint, the pool under a lamp, and the ground's glow */
const RDU = { uRdE: { value: new THREE.Vector3(.32, 2.4, 3.52) }, uRdD: { value: new THREE.Vector3(3.6, .45, 2.4) }, uRdT: { value: new THREE.Vector3(.1225, .0525, .21) }, uRdG: { value: new THREE.Vector3(.9, .35, 1.) } };
function gritFlat(m) { m.onBeforeCompile = sh => { sh.uniforms.uWet = WETU.uWet; sh.vertexShader = 'varying vec2 vAW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vAW = (modelMatrix * vec4(transformed, 1.)).xz;');
  sh.fragmentShader = 'varying vec2 vAW;\n' + GRITH + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + gritFS('vAW.x', 'vAW.y', 0)).replace('#include <roughnessmap_fragment>', GRITROUGH)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(.35, .15, .6) * .35;'); }; /* (build 807) the same self-tint as the road (neonroad2) */
  m.customProgramCacheKey = () => 'gritflat2'; return m; }
// ---- (Colin, 1297) SHOOT OUT THE STREET LIGHTS: "you can shoot out lights ... one shot and then not targetable after you've shot them out". Every street
// lamp HEAD (the glowing tube: a capsule round it; never the pole) is in SLAMP's 8 m grid; bulletHit (09) asks slampShot first, so ANY bullet that meets one
// pops it: a glass pop + a spark shower from the head + a crackle, its tube goes dark and the glow decal under it off, a dying flicker for ~1 s, then dark
// for good and out of the grid (never eats a shot again). No auto-aim / lock ever looks at lamps (they are not in aimCands). PERF: no draws, no lights,
// no recompiles -- the street's merged tube + glow meshes carry a per-vertex aDead (0 = lit; a missing attribute reads 0), set once per pop on that lamp's
// vertex range; the 4 plaza lamps (05 addLamp) swap to a dead glass material and leave the night-light pool's list (its light COUNT never changes).
// A level reload rebuilds the streets: lamps come back. Perf LOOK: SHOOTABLE LIGHTS.
const SLAMP = { on: (() => { try { return localStorage.getItem('santa.slamp') !== '0'; } catch (e) { return true; } })(), map: new Map(), n: 0, pops: 0, live: [], sweepT: 3, r: .3 };
const _slpA = new THREE.Vector3(), _slpB = new THREE.Vector3();
function slampKey(x, z) { return Math.floor(x / 8) * 4099 + Math.floor(z / 8); }
function slampAdd(L) { L.dead = false; const ks = new Set(); for (const p of [L.a, L.b]) for (const dx of [-.5, .5]) for (const dz of [-.5, .5]) ks.add(slampKey(p.x + dx, p.z + dz));
  for (const k of ks) { let a = SLAMP.map.get(k); if (!a) SLAMP.map.set(k, a = []); a.push(L); } L.keys = [...ks]; SLAMP.n++; return L; }
function slampDrop(L) { for (const k of L.keys) { const a = SLAMP.map.get(k); if (!a) continue; const i = a.indexOf(L); if (i >= 0) a.splice(i, 1); if (!a.length) SLAMP.map.delete(k); } SLAMP.n--; }
function slampInScene(o) { while (o && o !== scene) o = o.parent; return !!o; }
function slampSegD2(p, a, b) { _slpA.subVectors(b, a); const t = clamp(_slpB.subVectors(p, a).dot(_slpA) / Math.max(1e-6, _slpA.lengthSq()), 0, 1); return _slpB.copy(a).addScaledVector(_slpA, t).distanceToSquared(p); }
function slampShot(p) { if (!SLAMP.on || !SLAMP.n) return null; const a = SLAMP.map.get(slampKey(p.x, p.z)); if (!a) return null;
  for (let i = a.length - 1; i >= 0; i--) { const L = a[i]; if (L.dead || slampSegD2(p, L.a, L.b) > (L.r || SLAMP.r) ** 2) continue;
    if (!slampInScene(L.obj)) { L.dead = true; slampDrop(L); continue; } slampPop(L, p); return L; } return null; }
function slampSet(L, v) { if (L.glass) { L.glass.material = v > .5 ? slampDeadGlass() : lampGlassMat; return; }
  for (const [m, s, n] of L.ranges) { const at = m.geometry.getAttribute('aDead'); if (!at) continue; at.array.fill(v, s, s + n); at.needsUpdate = true; } }
function slampDeadGlass() { return SLAMP.dg || (SLAMP.dg = new THREE.MeshStandardMaterial({ color: 0x2a2630, emissive: 0x000000, roughness: .3, metalness: .2 })); }
function slampPop(L, hitP) { L.dead = true; slampDrop(L); SLAMP.pops++; L.fl = 1.1; SLAMP.live.push(L); slampSet(L, 1);
  if (L.lamp) { const i = LAMPS.indexOf(L.lamp); if (i >= 0) LAMPS.splice(i, 1); }   /* a plaza lamp: out of the night-light pool's list (the pool keeps its count) */
  const c = _slpA.copy(L.a).lerp(L.b, .5).clone();
  try { for (let q = 0; q < 22; q++) spark(c.clone().add(new THREE.Vector3(rand(-.3, .3), rand(-.1, .05), rand(-.3, .3))), new THREE.Vector3(rand(-1.8, 1.8), rand(-2, 1.2), rand(-1.8, 1.8)), rand(.7, 1.3), rand(.07, .15), Math.floor(rand(0, 4)), facE(q % 3 ? [2.4, 1.6, .6] : [1.2, 2.2, 2.6]), { drag: 1.2 }); } catch (e) {}
  try { for (let q = 0; q < 8; q++) spark(c.clone(), new THREE.Vector3(rand(-1, 1), rand(1, 3), rand(-1, 1)), rand(.3, .5), rand(.12, .2), 0, facE([2.6, 2.6, 2.8]), { drag: 3 }); } catch (e) {}   /* the glass: a bright pop */
  try { puff(c.clone(), new THREE.Vector3(0, .6, 0), .9, .25, 1, facH(0x8a86a0), facH(0x2c2a3a), false, .35, 1.5, .5); } catch (e) {}
  try { const d = camera.position.distanceTo(c), k = clamp(1.4 - d / 30, .15, 1); sfxSet('imp_glass', .55 * k, 1.15, 1.35); setTimeout(() => { try { (LASERFIX.on ? sfxSparkX(.3 * k) : sfxSet('plasma', .16 * k, 2.1, 2.5)); } catch (e) {} }, 70); } catch (e) {} }
function slampTick(dt) { if ((SLAMP.sweepT -= dt) < 0) { SLAMP.sweepT = 3; const seen = new Set(); for (const a of SLAMP.map.values()) for (const L of a) seen.add(L); for (const L of seen) if (!slampInScene(L.obj)) { L.dead = true; slampDrop(L); } }   /* chunks that left: out of the grid */
  for (let i = SLAMP.live.length - 1; i >= 0; i--) { const L = SLAMP.live[i]; L.fl -= dt; if (L.fl <= 0) { slampSet(L, 1); SLAMP.live.splice(i, 1); continue; }
    if ((L.ft = (L.ft || 0) - dt) <= 0) { L.ft = rand(.04, .12); slampSet(L, Math.random() < .3 * L.fl ? rand(.2, .6) : 1); }   /* the dead bulb's last flickers */
    if (Math.random() < dt * 6 * L.fl) try { spark(_slpA.copy(L.a).lerp(L.b, Math.random()).clone(), new THREE.Vector3(rand(-.4, .4), rand(-.5, .3), rand(-.4, .4)), rand(.6, 1.2), rand(.05, .09), 0, facE([2.4, 1.5, .5]), { drag: 2 }); } catch (e) {} } }   /* a couple of drifting sparks */
function slampPatch(m) { m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aDead; varying float vDead;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDead = aDead;');
    sh.fragmentShader = 'varying float vDead;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 1. - .93 * vDead;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'slamp1'; return m; }
setTimeout(() => { if (window.JAX) window.JAX.slamp = { S: SLAMP, near: (p, k = 1) => { const seen = new Set(); for (const a of SLAMP.map.values()) for (const L of a) if (!L.dead && slampInScene(L.obj)) seen.add(L); return [...seen].sort((x, y) => x.a.distanceTo(p) - y.a.distanceTo(p)).slice(0, k); }, shot: slampShot }; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SHOOTABLE LIGHTS (street lamps pop on a hit): ' + (SLAMP.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLAMP.on = !SLAMP.on; try { localStorage.setItem('santa.slamp', SLAMP.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
function streetMats(w) { if (STREETM[w]) return STREETM[w];
  const roadM = new THREE.MeshStandardMaterial({ map: STREETTEX.asphalt, roughness: .55, metalness: .15 });
  roadM.onBeforeCompile = sh => { sh.uniforms.uGT = GLOWU.uGT; sh.uniforms.uWet = WETU.uWet; sh.uniforms.uUGH = UGU.uUGH; Object.assign(sh.uniforms, RDU); /* (958) the manhole holes (01b) */
    sh.vertexShader = 'varying vec2 vSU; varying vec2 vUGW;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vSU = uv;').replace('#include <project_vertex>', '#include <project_vertex>\n vUGW = (modelMatrix * vec4(transformed, 1.)).xz;');
    sh.fragmentShader = 'varying vec2 vSU; varying vec2 vUGW; uniform float uGT; uniform vec3 uRdE, uRdD, uRdT;\n' + UGHFS + GRITH + 'float stL(float d, float w) { float f = max(fwidth(d), 1e-4), w2 = max(w, f * .85); return (1. - smoothstep(w2 - f * .5, w2 + f * .5, d)) * (w / w2); }\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (ugHoleHit(vUGW)) discard;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + gritFS('vSU.x * ' + w.toFixed(1), 'vSU.y * 6.', (w / 2).toFixed(2))).replace('#include <roughnessmap_fragment>', GRITROUGH).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float w = ${w.toFixed(1)}, x = vSU.x * w; vec2 lq = vec2(x, vSU.y * 6.); float rag = (aN(lq * vec2(9., 4.)) - .5) * .022 + (aN(lq * vec2(23., 11.)) - .5) * .012;   /* (build 427) the paint's edge goes ragged; the core stays bright */
        float edge = stL(abs(x - .35) + rag, .07) + stL(abs(x - (w - .35)) + rag, .07); /* (build 162) anti-aliased, pre-filtered (see pjL) */
        float dash = step(fract(vSU.y * 2.), .55) * stL(abs(x - w * .5) + rag, .055); /* v is in 6 m units: a 3 m dash period */
        float pulse = .8 + .2 * sin(uGT * 2. - vSU.y * .9);
        totalEmissiveRadiance += uRdE * edge * pulse + uRdD * dash;
        totalEmissiveRadiance += diffuseColor.rgb * uRdT; }`); };
  roadM.customProgramCacheKey = () => 'neonroad4' + w;
  return (STREETM[w] = { road: roadM, walk: new THREE.MeshStandardMaterial({ map: STREETTEX.walk, roughness: .8 }),
    kerb: FMF0() ? new THREE.MeshStandardMaterial({ map: GTEX.cem, color: 0x7a7094, roughness: .85, side: THREE.DoubleSide }) /* (1530) FLAT MAT FIX: the parapet's painted concrete (its program), uv in real metres */ : new THREE.MeshStandardMaterial({ color: 0x3a3450, roughness: .6, metalness: .2, side: THREE.DoubleSide }),
    lip: new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.6, 2.3), toneMapped: false }),
    flat: gritFlat(new THREE.MeshStandardMaterial({ map: STREETTEX.asphalt, roughness: .55, metalness: .15 })), /* (build 807) no flat violet emissive: the road's own tint, below */ // node asphalt: no markings (build 427: gritty, in world metres)
    para: new THREE.MeshStandardMaterial({ map: GTEX.cem, color: 0xc4bcd4, roughness: .85, side: THREE.DoubleSide }), paraLow: new THREE.MeshStandardMaterial({ map: GTEX.cem, color: 0x6a6280, roughness: .95, side: THREE.DoubleSide }),
    zebra: new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, 1.6, 2), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    edge: new THREE.MeshBasicMaterial({ color: new THREE.Color(.32, 2.4, 3.5), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), dash: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, .45, 2.4), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), /* (build 495) the road markings carried through the kit pieces */
    post: new THREE.MeshStandardMaterial({ color: 0x1c1a26, roughness: .4, metalness: .7 }),
    tubeP: slampPatch(new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .5, 2.2), toneMapped: false })), tubeC: slampPatch(new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 3), toneMapped: false })),
    glow: new THREE.ShaderMaterial({ uniforms: { uRdG: RDU.uRdG }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'attribute float aDead; varying float vDead; varying vec2 vU; void main() { vU = uv; vDead = aDead; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec3 uRdG; varying vec2 vU; varying float vDead; void main() { float r = length(vU - .5) * 2.; gl_FragColor = vec4(uRdG * exp(-r * r * 4.) * .45 * (1. - smoothstep(.85, 1., r)) * (1. - vDead), 1.); }' }) }); }   /* (1297) aDead: a shot-out lamp's glow off (SLAMP) */
function streetGeo(S, acc) {
  for (const k of ['road', 'walk', 'kerb', 'lip', 'post', 'tubeP', 'tubeC', 'glow', 'para', 'paraLow']) acc[k] = acc[k] || []; acc.lampRec = acc.lampRec || []; /* (1297) SLAMP: each lamp's head + its tube / glow index */
  const curve = new THREE.CatmullRomCurve3(S.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = curve.getLength(), n = Math.max(2, Math.ceil(L / .5));
  const P = [], N = []; for (let i = 0; i <= n; i++) { const u = i / n, p = curve.getPointAt(u), t = curve.getTangentAt(u); P.push(p); N.push(new THREE.Vector3(-t.z, 0, t.x)); }
  const hf = S.hf || (() => 0); // (build 166) a height profile along the street: ramps + raised decks
  const strip = (a, b, ya, yb, vScale) => { const pos = [], uv = [], idx = []; let d = 0;
    for (let i = 0; i <= n; i++) { if (i) d += P[i].distanceTo(P[i - 1]); const pa = P[i].clone().addScaledVector(N[i], a), pb = P[i].clone().addScaledVector(N[i], b);
      const hy = hf(i / n); pos.push(pa.x, ya + hy, pa.z, pb.x, yb + hy, pb.z); uv.push(0, d / vScale, 1, d / vScale);
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (ya === yb && g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); } return g.toNonIndexed(); };
  const W = S.road / 2;
  const ry = S.y ?? .02; acc.road.push(strip(-W, W, ry, ry, 6));
  for (const s of [-1, 1]) { const a = s * W, b = s * (W + S.side); acc.walk.push(strip(Math.min(a, b), Math.max(a, b), SW.h, SW.h, S.side * 2));
    acc.kerb.push(FMF0() ? kerbUV(strip(a, a, ry, SW.h, 4), (SW.h - ry) / 4) : strip(a, a, ry, SW.h, 4)); const l1 = s * (W + .02), l2 = s * (W + .09); acc.lip.push(strip(Math.min(l1, l2), Math.max(l1, l2), SW.h + .004, SW.h + .004, 4)); }
  if (S.raised) { const E = W + S.side; // (build 166) RAISED: a barrier wall + fascia on both outer edges, the underside, PILLARS where it is high
    for (const s2 of [-1, 1]) { const b0 = SW.h, PR = [[E - .42, b0], [E - .36, b0 + .1], [E - .26, b0 + .3], [E - .19, b0 + .92], [E - .15, b0 + .99], [E - .03, b0 + .99], [E, b0 + .94], [E, ry - .5]];   /* (build 427) a real PARAPET: a Jersey profile (foot lip, slope, steep face, chamfered cap, outer fascia) in the painted concrete, its foot grimy, a cyan strip on the cap */
      for (let q = 0; q < PR.length - 1; q++) { const g = strip(s2 * PR[q][0], s2 * PR[q + 1][0], PR[q][1], PR[q + 1][1], 3), fw = Math.hypot(PR[q + 1][0] - PR[q][0], PR[q + 1][1] - PR[q][1]) / 3, uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * fw + q * .13);   /* the face's true width in texture units (3 m a tile), so the paint is not squeezed */
        acc[q < 2 ? 'paraLow' : 'para'].push(g); }
      const l1 = s2 * (E - .14), l2 = s2 * (E - .1); acc.lip.push(strip(Math.min(l1, l2), Math.max(l1, l2), b0 + .995, b0 + .995, 4)); }
    acc.kerb.push(FMF0() ? kerbUV(strip(-E, E, ry - .5, ry - .5, 6), 2 * E / 6) : strip(-E, E, ry - .5, ry - .5, 6));
    for (let d = 4; d < L - 1; d += 8) { const u = d / L, h = hf(u); if (h < 1.2) continue; const p = curve.getPointAt(u), pg = new THREE.BoxGeometry(.9, h - .5, .9); pg.translate(p.x, (h - .5) / 2, p.z);
      if (FMF0()) (acc.pjBox = acc.pjBox || []).push([p.x - .45, 0, p.z - .45, p.x + .45, h - .5, p.z + .45]); else acc.post.push(pg); } } /* (1530) FLAT MAT FIX: the skyway PILLARS painted (streetMeshes) */
  const postG = new THREE.CylinderGeometry(.06, .09, 4.2, 8), armG = new THREE.BoxGeometry(.08, .08, 1.3), tubeG = new THREE.CylinderGeometry(.05, .05, 1.1, 8);
  let side = 1, k = 0;
  for (let d = S.lampEvery * .5; d < L - 2; d += S.lampEvery, side = -side, k++) { const u = d / L, p = curve.getPointAt(u), t = curve.getTangentAt(u), nn = new THREE.Vector3(-t.z, 0, t.x).multiplyScalar(side);
    const base = p.clone().addScaledVector(nn, W + S.side - .45), yaw = Math.atan2(-nn.x, -nn.z); base.y += hf(u);
    const m4 = (g, x, y, z, rx = 0) => { const o = new THREE.Object3D(); o.position.copy(base); o.rotation.y = yaw; o.updateMatrix(); const l = new THREE.Matrix4().makeTranslation(x, y, z); if (rx) l.multiply(new THREE.Matrix4().makeRotationX(rx)); return g.clone().applyMatrix4(o.matrix.clone().multiply(l)); };
    if (FMF0()) { const U = STPOLE(postG, armG); (acc.pjPost = acc.pjPost || []).push(m4(U.post, 0, SW.h + 2.1, 0), m4(U.arm, 0, SW.h + 4.15, .6)); }   /* (1538) FLAT MAT FIX: the pole + arm painted (the head / tube / glow untouched: SLAMP) */
    else acc.post.push(m4(postG, 0, SW.h + 2.1, 0), m4(armG, 0, SW.h + 4.15, .6));
    const tk = k % 2 ? 'tubeC' : 'tubeP'; acc[tk].push(m4(tubeG, 0, SW.h + 4.05, .75, Math.PI / 2));
    const gl = new THREE.PlaneGeometry(3.2, 3.2); gl.rotateX(-Math.PI / 2); acc.glow.push(m4(gl, 0, SW.h + .012, 1.1));
    { const o = new THREE.Object3D(); o.position.copy(base); o.rotation.y = yaw; o.updateMatrix(); acc.lampRec.push({ a: new THREE.Vector3(0, SW.h + 4.05, .2).applyMatrix4(o.matrix), b: new THREE.Vector3(0, SW.h + 4.05, 1.3).applyMatrix4(o.matrix), tk, ti: acc[tk].length - 1, gi: acc.glow.length - 1 }); } }
  return acc; }
function streetMeshes(acc, w, cx = 0, cz = 0) { const M = streetMats(w), out = [];
  /* ...and the street's own layers: the road stays as it is, every layer drawn ON it (sidewalk, lane lines, the neon lane glow, decals) is pulled toward
     the camera in depth -- they sat .6-1.2 cm above it, close enough to fight on a phone */
  if (!M._po) { M._po = 1; for (const k in M) { const m = M[k]; if (!m || !m.isMaterial || k === 'road') continue; const over = m.transparent || m.isMeshBasicMaterial || m.isShaderMaterial; m.polygonOffset = true; m.polygonOffsetFactor = over ? -2 : -1; m.polygonOffsetUnits = over ? -4 : -2; } }
  const byK = {};
  for (const k in acc) { if (k === 'lampRec' || k === 'pjBox' || k === 'pjPost' || !acc[k].length) continue; const cnt = []; const geo = mergeGeometries(acc[k].map(g => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a); cnt.push(g.attributes.position.count); return g; }));
    if (k === 'tubeP' || k === 'tubeC' || k === 'glow') { geo.setAttribute('aDead', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1)); const off = [0]; for (const c of cnt) off.push(off[off.length - 1] + c); byK[k] = { off }; }
    geo.translate(-cx, 0, -cz); const m = new THREE.Mesh(geo, M[k]); m.position.set(cx, 0, cz); m.receiveShadow = k !== 'glow'; m.castShadow = k === 'post'; out.push(m);
    if (byK[k]) byK[k].m = m;
    const sf = { road: 'asphalt', walk: 'concrete', kerb: 'concrete' }[k]; if (sf) { m.userData.surf = sf; SURFM.push(m); } } /* (build 807) her step probe casts down onto these */
  const fmOut = make => { if (FMREADY) { out.push(make()); return; } const grp = new THREE.Group(); grp.userData.fmf = -1; FMDEFER.push(() => grp.add(make())); out.push(grp); };   /* (1538) at load: a group the painted draw joins once it exists */
  if (acc.pjBox && acc.pjBox.length) { const B = acc.pjBox; fmOut(() => { const m = fmMesh(B, 6, [.62, .58, .74], 'concrete'); m.geometry.translate(-cx, 0, -cz); m.position.set(cx, 0, cz); m.geometry.computeBoundingSphere(); if (m.isInstancedMesh) m.computeBoundingSphere(); return m; }); }
  if (acc.pjPost && acc.pjPost.length) { const geo = mergeGeometries(acc.pjPost); geo.translate(-cx, 0, -cz); geo.computeBoundingSphere(); fmOut(() => { const m = fmGeoMesh(geo, 6, [.34, .32, .42], 'metal'); m.position.set(cx, 0, cz); if (m.isInstancedMesh) m.computeBoundingSphere(); return m; }); }   /* (1538) the lamp POLES: the pillar style (a collar every 2 m), dark metal */   /* (1530) the skyway pillars: the city's pillar style (a collar every 2 m); not a lay-in layer (no material swap) */
  for (const R of acc.lampRec || []) { const T = byK[R.tk], G = byK.glow; if (!T || !T.m) continue; const rg = [[T.m, T.off[R.ti], T.off[R.ti + 1] - T.off[R.ti]]]; if (G && G.m) rg.push([G.m, G.off[R.gi], G.off[R.gi + 1] - G.off[R.gi]]); slampAdd({ a: R.a, b: R.b, ranges: rg, obj: T.m }); }   /* (1297) SLAMP */
  return out; }
function streetBuild(S) { /* the old city's avenues, not in our world: they were never seen there, but his feet and steps still asked them */ if (HOMEW) return new THREE.Group(); const G = new THREE.Group(); G.name = 'street_' + S.id; for (const m of streetMeshes(streetGeo(S, {}), S.road)) G.add(m); CITY0.add(G); return G; }
// THE STREET KIT (build 163, his: "where two streets come together it's a cluster -- design a street kit: T joint, + joint, curves... every spot is
// one of a few designed pieces, so it works perfectly"). The city street grid runs on the CHUNK EDGES; its NODES are the chunk corners. Each node
// reads which of its 4 arms exist (N S E W) and lays exactly one KIT piece for that mask -- CAP (1 arm), STRAIGHT (2 opposite), CORNER (2 adjacent),
// TEE (3), CROSS (4) -- and every SEGMENT stops short of the nodes by the node's half size. A node piece is a 3 x 3 layout over its square:
// the centre is road, each side's middle band is road if that arm exists else sidewalk, the four corners are always sidewalk; kerb faces + the
// glowing lip run along every road / sidewalk border, and CROSSWALKS (glowing stripes) sit on every arm of a TEE or CROSS. Segments join the node
// bands edge to edge (same widths, same heights), so there is never an overlap, a gap or the ground showing through.
const GRID = { road: 5, side: 1.6, lampEvery: 14, y: .04 };
// (build 200, his: "much more urban -- sky towers, sky bridges, verticality; stone / grass / mud / wood are not really the vibe, a little is fine"):
// themes are picked by WEIGHT -- the city themes dominate, nature is the rare exception. One function, so the chunk builder and the street grid agree.
const THEME_W = { megablock: 4, megaplex: 4, megaport: 3, industrial: 2.5, outpost: .5, town: .4, ruins: .25, forest: .2 };
/* (2002, docs/CITY_DISTRICTS.md slice 3) DISTRICT TYPES: a district is a RECIPE over the existing builders, one per 5 x 5-chunk cell (the landmark grid's cell, 160 m):
   theme weights (x THEME_W), the cityBlock height profile (h: the megaPlan options), how many of a chunk's slots stay EMPTY (room to ride), ground golems per chunk
   (ground), the jump kit's + the rails' density (jk / gr, x their own), and the hive kinds' weights (hive) + its landmark's kind (lm). The cells round the spawn are
   always WORKS (today's city: the first look unchanged); two neighbouring cells are never the same district (one re-roll). A SEAM chunk (a neighbour across its
   cell edge is another district) mixes both districts' theme weights 50 / 50 and takes the lower height profile; streets never break. Perf PERFORMANCE: DISTRICTS
   (next load; OFF = today's single mix). Its own cell size here: the streets are laid at load, before the landmark grid's const exists. */
const DIST = { on: (() => { try { return localStorage.getItem('santa.districts') !== '0'; } catch (e) { return true; } })(), cell: 5, w: { WORKS: 3, SKATE: 2, FLYER: 2, SKYLINE: 2 }, memo: new Map() };
const DISTRICTS = {
  WORKS: { tw: null, h: null, empty: 0, ground: 1, jk: 1, gr: 1, hive: null, lm: null },
  SKATE: { tw: { megablock: 1, megaplex: 1.2, megaport: 1.2, industrial: .5, outpost: .3, town: .3, ruins: .1, forest: .1 }, h: { small: { box: 2, minT: 1, maxT: 2, towerP: .05, towerUp: [1, 2] }, big: { box: 3, minT: 1, maxT: 2, towerP: .05, towerUp: [1, 2] } }, empty: .4, ground: .6, jk: 3, gr: 2, hive: { flyer: .5, wasp: .3, golem: 1.4 }, lm: null },
  FLYER: { tw: { megablock: 1, megaplex: 1, megaport: 1.5, industrial: .6, outpost: .2, town: .2, ruins: .1, forest: .1 }, h: { small: { box: 2, minT: 2, maxT: 4, towerP: .2, towerUp: [1, 3] }, big: { box: 3, minT: 2, maxT: 4, towerP: .2, towerUp: [1, 3] } }, empty: .15, ground: .5, jk: 1, gr: 1.5, hive: { flyer: 3, wasp: 1.2, golem: .4 }, lm: 'flyer' },
  SKYLINE: { tw: { megablock: 1.5, megaplex: 1.5, megaport: .6, industrial: .3, outpost: .05, town: .05, ruins: .05, forest: .05 }, h: { small: { box: 3, minT: 4, maxT: 7, towerP: .7, towerUp: [4, 7] }, big: { box: 3, minT: 4, maxT: 7, towerP: .75, towerUp: [4, 7] } }, empty: 0, ground: 1, jk: .3, gr: 1, hive: { flyer: .6, wasp: 2, golem: 1 }, lm: null } };
function distCell(LX, LZ) { const k = LX + ',' + LZ; let d = DIST.memo.get(k); if (d) return d;
  if (!DIST.on || (LX >= -1 && LX <= 0 && LZ >= -1 && LZ <= 0)) d = 'WORKS';   /* the arrival: today's city */
  else { const pick = (a, b, salt) => { const R = rng(a * 31 + 7331 + salt, b * 17 - 7331), ks = Object.keys(DIST.w); let t = 0; for (const q of ks) t += DIST.w[q]; let r = R() * t; for (const q of ks) { r -= DIST.w[q]; if (r <= 0) return q; } return ks[0]; };
    /* no two neighbours alike, guaranteed: an EVEN cell (LX + LZ even) takes its weighted pick; an ODD cell picks among the districts none of its four (even)
       neighbours took -- evens never touch each other, so nothing chains */
    const even = (a, b) => (a >= -1 && a <= 0 && b >= -1 && b <= 0) ? 'WORKS' : pick(a, b, 0);
    if (((LX + LZ) & 1) === 0) d = even(LX, LZ);
    else { const ban = new Set([even(LX - 1, LZ), even(LX + 1, LZ), even(LX, LZ - 1), even(LX, LZ + 1)]), ks = Object.keys(DIST.w).filter(q => !ban.has(q)), R = rng(LX * 31 + 7331, LZ * 17 - 7331, 202);
      if (!ks.length) d = pick(LX, LZ, 0); else { let t = 0; for (const q of ks) t += DIST.w[q]; let r = R() * t; d = ks[ks.length - 1]; for (const q of ks) { r -= DIST.w[q]; if (r <= 0) { d = q; break; } } } } }
  DIST.memo.set(k, d); return d; }
function distOf(cx, cz) { return distCell(Math.floor(cx / DIST.cell), Math.floor(cz / DIST.cell)); }
function distR(cx, cz) { return DISTRICTS[distOf(cx, cz)]; }
/* the seam: the district across this chunk's cell edge, if it differs (else null) */
function distSeam(cx, cz) { const d = distOf(cx, cz); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = distOf(cx + a, cz + b); if (e !== d) return e; } return null; }
function distTW(cx, cz) { const D = distR(cx, cz), sm = distSeam(cx, cz), E = sm ? DISTRICTS[sm] : null; if (!D.tw && !(E && E.tw)) return THEME_W;
  const o = {}; for (const k in THEME_W) { const a = THEME_W[k] * (D.tw ? D.tw[k] ?? 1 : 1), b = E ? THEME_W[k] * (E.tw ? E.tw[k] ?? 1 : 1) : a; o[k] = (a + b) / 2; } return o; }
/* the height profile: a seam takes the LOWER of the two */
function distH(cx, cz) { const D = distR(cx, cz), sm = distSeam(cx, cz); if (!sm) return D.h; const E = DISTRICTS[sm], lo = h => h ? h.big.maxT : 6; return lo(E.h) < lo(D.h) ? E.h : D.h; }
function themePick(R, W = THEME_W) { const ks = Object.keys(THEMES); let t = 0; for (const k of ks) t += W[k] ?? 1; let r = R() * t; for (const k of ks) { r -= W[k] ?? 1; if (r <= 0) return k; } return ks[ks.length - 1]; }
function themeOf(cx, cz) { return themePick(rng(cx, cz), distTW(cx, cz)); }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { DIST, DISTRICTS, distOf }); if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DISTRICTS: ' + (DIST.on ? 'ON (WORKS / SKATE YARD / FLYER NEST / SKYLINE by 160 m cell; here: ' + (typeof player !== 'undefined' ? distOf(Math.round(player.pos.x / CH.size), Math.round(player.pos.z / CH.size)) : '?') + ')' : 'OFF (today\'s single city mix)') + ' -- next load'; l(); setInterval(l, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DIST.on = !DIST.on; l(); try { localStorage.setItem('santa.districts', DIST.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (build 619, his: "the world is now so spread apart, with all this DEAD ZONE between regions... it feels really dead") THE PLUS keeps only its CROSS
// authored -- the centre chunk and the chunk-wide strips the avenues + arms run down (cx 0 or cz 0, out to CH.home); the four QUADRANTS between them
// are the ordinary generated city again, as dense as anywhere, their street grid edging the avenue strips (x / z = +-16)
const hubStrip = (cx, cz) => (cx === 0 || cz === 0) && Math.max(Math.abs(cx), Math.abs(cz)) <= CH.home;
const cityAt = (a, b) => !!THEMES[themeOf(a, b)].mega && !hubStrip(a, b) && Math.max(Math.abs(a), Math.abs(b)) > 0;
function kitQuad(acc, k, xa, za, xb, zb, y, uvS = 0) { const g = new THREE.PlaneGeometry(Math.abs(xb - xa), Math.abs(zb - za)); g.rotateX(-Math.PI / 2); g.translate((xa + xb) / 2, y, (za + zb) / 2);
  if (uvS) { const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / uvS, pa.getZ(i) / uvS); } (acc[k] = acc[k] || []).push(g.toNonIndexed()); }
function kitKerb(acc, x0, z0, x1, z1, out) { // a kerb face from (x0,z0) to (x1,z1) facing `out` (the road side), + its glowing lip on top
  const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, SW.h - GRID.y); g.rotateY(Math.atan2(out[0], out[1])); g.translate((x0 + x1) / 2, (SW.h + GRID.y) / 2, (z0 + z1) / 2); if (FMF0()) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / 4, u.getY(i) * (SW.h - GRID.y) / 4); } (acc.kerb = acc.kerb || []).push(g.toNonIndexed());
  const lw = .07, lx = out[0] * -lw / 2, lz = out[1] * -lw / 2; kitQuad(acc, 'lip', Math.min(x0, x1) + lx - (out[0] ? lw / 2 : 0), Math.min(z0, z1) + lz - (out[1] ? lw / 2 : 0), Math.max(x0, x1) + lx + (out[0] ? lw / 2 : 0), Math.max(z0, z1) + lz + (out[1] ? lw / 2 : 0), SW.h + .004); }
// (build 164) the CORNER piece is a real CURVE: the road sweeps round a quarter ANNULUS (inner radius = the sidewalk width, outer = sidewalk +
// road) centred on the inside corner, so it meets both arms' edges exactly; the outside sidewalk is the square minus the big quarter disc, the
// inside one a small quarter disc; curved kerbs + lips follow both arcs. Designed once for N+E, turned for the other three.
function kitCorner(acc, X, Z, m) {
  const r = GRID.road / 2, sd = GRID.side, H = r + sd, R1 = sd, R2 = sd + GRID.road, rot = m.N && m.E ? 0 : m.E && m.S ? 1 : m.S && m.W ? 2 : 3, th = rot * Math.PI / 2;
  const put = (g, k) => { g.rotateY(th); g.translate(X, 0, Z); (acc[k] = acc[k] || []).push(g.index ? g.toNonIndexed() : g); };
  const flat = (shape, y, k, uvS) => { const g = new THREE.ShapeGeometry(shape, 16); g.rotateX(Math.PI / 2); g.translate(0, y, 0); // shape (x, z) -> world (x, y, z)
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + X) / uvS, (pa.getZ(i) + Z) / uvS); put(g, k); };
  const cx = H, cz = H; // the inside corner (local, arms N +z and E +x)
  // (build 807, his: "this little elbow of the street is still discoloured compared to the street attached to it on either end"): the curve was the
  // node asphalt ('flat': a flat violet emissive ~6x the road's own tint) -- now it IS the road: the same material, its uvs laid the road's way
  // (u across the 5 m width, v = arc length in 6 m units), so the colour, the grit, the neon edge lines and the dashed centre come from one shader.
  { const NA = 24, P = [], U = [], v = (r, b) => [cx + Math.cos(b) * r, GRID.y, cz + Math.sin(b) * r], Lm = (R1 + R2) / 2;
    for (let q = 0; q < NA; q++) { const b0 = Math.PI + q / NA * Math.PI / 2, b1 = Math.PI + (q + 1) / NA * Math.PI / 2, s0 = (b0 - Math.PI) * Lm / 6, s1 = (b1 - Math.PI) * Lm / 6;
      const A = v(R1, b0), B = v(R2, b0), C = v(R2, b1), D = v(R1, b1); P.push(...A, ...C, ...B, ...A, ...D, ...C); U.push(0, s0, 1, s1, 1, s0, 0, s0, 0, s1, 1, s1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const a = g.attributes.position.array, u = g.attributes.uv.array; for (let i = 0; i < a.length / 3; i += 3) { for (let j = 0; j < 3; j++) { const t = a[(i + 1) * 3 + j]; a[(i + 1) * 3 + j] = a[(i + 2) * 3 + j]; a[(i + 2) * 3 + j] = t; } for (let j = 0; j < 2; j++) { const t = u[(i + 1) * 2 + j]; u[(i + 1) * 2 + j] = u[(i + 2) * 2 + j]; u[(i + 2) * 2 + j] = t; } } g.computeVertexNormals(); }
    put(g, 'road'); }
  const out = new THREE.Shape(); out.moveTo(-H, -H); out.lineTo(H, -H); out.lineTo(H, cz - R2); out.absarc(cx, cz, R2, Math.PI * 1.5, Math.PI, true); out.lineTo(-H, H); out.lineTo(-H, -H); flat(out, SW.h, 'walk', sd * 2);
  const ins = new THREE.Shape(); ins.moveTo(cx, cz); ins.lineTo(cx - R1, cz); ins.absarc(cx, cz, R1, Math.PI, Math.PI * 1.5, false); ins.lineTo(cx, cz); flat(ins, SW.h, 'walk', sd * 2);
  // (build 495, his: "the road just got covered up with some random cement patch"): the curve was bare asphalt -- the street's neon EDGE lines and
  // its magenta centre DASH stopped dead where it began, so it read as a slab laid over the road. Now they run on round the curve.
  const arcStrip = (k, R0, w, a0, a1, segs) => { const P = []; for (let q = 0; q < segs; q++) { const b0 = a0 + (a1 - a0) * q / segs, b1 = a0 + (a1 - a0) * (q + 1) / segs, ri = R0 - w / 2, ro = R0 + w / 2;
      const v = (r, b) => [cx + Math.cos(b) * r, GRID.y + .006, cz + Math.sin(b) * r]; const A = v(ri, b0), B = v(ro, b0), C = v(ro, b1), D = v(ri, b1); P.push(...A, ...C, ...B, ...A, ...D, ...C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } g.computeVertexNormals(); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); put(g, k); };
  void arcStrip; // (build 807) the road shader draws the curve's edge lines + dashes now

  for (const [R0, face] of [[R2, -1], [R1, 1]]) for (let q = 0; q < 12; q++) { const a0 = Math.PI + q / 12 * Math.PI / 2, a1 = Math.PI + (q + 1) / 12 * Math.PI / 2;
    const x0 = cx + Math.cos(a0) * R0, z0 = cz + Math.sin(a0) * R0, x1 = cx + Math.cos(a1) * R0, z1 = cz + Math.sin(a1) * R0, L = Math.hypot(x1 - x0, z1 - z0), am = (a0 + a1) / 2;
    const nx = Math.cos(am) * face, nz = Math.sin(am) * face; // the face looks at the road
    const k = new THREE.PlaneGeometry(L, SW.h - GRID.y); k.rotateY(Math.atan2(nx, nz)); k.translate((x0 + x1) / 2, (SW.h + GRID.y) / 2, (z0 + z1) / 2); put(k, 'kerb');
    const lw = .07, lp = new THREE.PlaneGeometry(L, lw); lp.rotateX(-Math.PI / 2); lp.rotateY(Math.atan2(nx, nz)); lp.translate((x0 + x1) / 2 - nx * lw / 2, SW.h + .004, (z0 + z1) / 2 - nz * lw / 2); put(lp, 'lip'); }
}
function kitNode(acc, X, Z, m) { // m = { N, S, E, W } arms
  { const n = (m.N ? 1 : 0) + (m.S ? 1 : 0) + (m.E ? 1 : 0) + (m.W ? 1 : 0); if (n === 2 && !((m.N && m.S) || (m.E && m.W))) { kitCorner(acc, X, Z, m); return 'CORNER'; } }
  const r = GRID.road / 2, H = r + GRID.side, y = GRID.y, band = (lo, hi) => [lo, hi];
  const xs = [[X - H, X - r], [X - r, X + r], [X + r, X + H]], zs = [[Z - H, Z - r], [Z - r, Z + r], [Z + r, Z + H]];
  const road = (a, b) => (a === 1 && b === 1) || (a === 1 && b === 2 && m.N) || (a === 1 && b === 0 && m.S) || (a === 2 && b === 1 && m.E) || (a === 0 && b === 1 && m.W);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const [xa, xb] = xs[a], [za, zb] = zs[b];
    if (road(a, b)) kitQuad(acc, 'flat', xa, za, xb, zb, y, 6); else { kitQuad(acc, 'walk', xa, za, xb, zb, SW.h, GRID.side * 2);
      // kerbs on the sides of this sidewalk square that touch road
      if (a < 2 && road(a + 1, b)) kitKerb(acc, xb, za, xb, zb, [1, 0]); if (a > 0 && road(a - 1, b)) kitKerb(acc, xa, za, xa, zb, [-1, 0]);
      if (b < 2 && road(a, b + 1)) kitKerb(acc, xa, zb, xb, zb, [0, 1]); if (b > 0 && road(a, b - 1)) kitKerb(acc, xa, za, xb, za, [0, -1]); } }
  const n = (m.N ? 1 : 0) + (m.S ? 1 : 0) + (m.E ? 1 : 0) + (m.W ? 1 : 0);
  if (n === 2 && ((m.N && m.S) || (m.E && m.W))) { const ys = y + .006; // (build 495) a STRAIGHT node carries the street's edge lines + dash straight through
    if (m.N) { for (const s2 of [-1, 1]) kitQuad(acc, 'edge', X + s2 * (r - .35) - .05, Z - H, X + s2 * (r - .35) + .05, Z + H, ys); for (let d = -H; d + 1.65 <= H; d += 3) kitQuad(acc, 'dash', X - .045, Z + d, X + .045, Z + d + 1.65, ys); }
    else { for (const s2 of [-1, 1]) kitQuad(acc, 'edge', X - H, Z + s2 * (r - .35) - .05, X + H, Z + s2 * (r - .35) + .05, ys); for (let d = -H; d + 1.65 <= H; d += 3) kitQuad(acc, 'dash', X + d, Z - .045, X + d + 1.65, Z + .045, ys); } }
  if (n >= 3) { // CROSSWALKS: stripes across every arm, just outside the centre square
    const stripe = (cx, cz, along) => { for (let q = -2; q <= 2; q++) { const o = q * .9; along === 'x' ? kitQuad(acc, 'zebra', cx + o - .25, cz - .7, cx + o + .25, cz + .7, y + .006) : kitQuad(acc, 'zebra', cx - .7, cz + o - .25, cx + .7, cz + o + .25, y + .006); } };
    if (m.N) stripe(X, Z + r + .9, 'x'); if (m.S) stripe(X, Z - r - .9, 'x'); if (m.E) stripe(X + r + .9, Z, 'z'); if (m.W) stripe(X - r - .9, Z, 'z'); }
  return ['', 'CAP', n === 2 && ((m.N && m.S) || (m.E && m.W)) ? 'STRAIGHT' : 'CORNER', 'TEE', 'CROSS'][n]; }
setTimeout(() => { if (window.JAX) window.JAX.streetKit = { kitNode, streetMeshes, GRID }; }, 0); // (debug) build a kit piece headless
// HIGHWAYS (build 166, his: "the topology changes and the streets follow -- ramps and highways"). Some east-west grid ROWS are SKYWAYS: their
// segments rise HW.h m on pillars and pass OVER the north-south streets. A run of skyway segments RAMPS up from grade at its first segment and
// down at its last (a lone segment stays at grade); the deck crosses each node on a bridge square. Under a skyway the ground node has no east /
// west arms, so the cross streets just run beneath. Collision: deck boxes, the ramp as .5 m steps (each rise < her step), barrier walls.
const HW = { h: 6, p: .4 };
const hwRow = cz => Math.abs(cz) > CH.home + 1 && hash01(((cz * 7919) % 100003 + 100003) % 100003 + .5) < HW.p;
const segE = (cx, cz) => cityAt(cx, cz) || cityAt(cx, cz - 1); // the x-segment on chunk (cx, cz)'s south edge exists
function hwKind(cx, cz) { if (!segE(cx, cz)) return null; if (!hwRow(cz)) return 'grade'; const L = segE(cx - 1, cz), R = segE(cx + 1, cz);
  return L && R ? 'deck' : L ? 'down' : R ? 'up' : 'grade'; } // 'up' rises west -> east, 'down' falls west -> east
function hwStatic(ch, minx, miny, minz, maxx, maxy, maxz) { const st = { min: new THREE.Vector3(minx, miny, minz), max: new THREE.Vector3(maxx, maxy, maxz), m: null, hw: 1, surf: 'asphalt' }; STATIC.push(st); (ch.hw = ch.hw || []).push(st); }
/* (2013, docs/CITY_DISTRICTS.md slice 4) CURVED STREETS -- "a more complex city grid, not a perfect grid". The junctions stay where they are (the chunk
   corners: every street still meets, across chunks + cells, by construction); each AT-GRADE road between two junctions BENDS sideways (a seeded S or C, up to
   CURV.A m -- small enough that the straight centre line stays inside the bent road + pavement, so the tunnels / manholes under it stay under the street).
   Only in a non-WORKS district (the spawn's streets stay today's), a road bends if either chunk it borders is one. Blocks never land on a bent road or its
   pavement (addCell's mask while the chunk builds); the jump kit and the street rails keep to straight roads. Perf PERFORMANCE: STREETS (next load). */
const CURV = { on: (() => { try { return localStorage.getItem('santa.curved') !== '0'; } catch (e) { return true; } })(), A: 3, p: .55, pSkate: .35, mask: null, nBent: 0 };
function curvBent(ca, za, cb, zb) { if (!CURV.on || !DIST.on) return false; const da = distOf(ca, za), db = distOf(cb, zb); if (da === 'WORKS' && db === 'WORKS') return false;
  const p = da === 'SKATE' || db === 'SKATE' ? CURV.pSkate : CURV.p; return hash01((ca * 7919 + za * 104729 + cb * 31 + zb * 17) * .00731 + .5) < p; }   /* a seeded roll per road: straight stretches stay (the jump kit's), more of them in a SKATE YARD */
/* the west road of chunk (cx, cz) (z-running, x = x0) and its south road (x-running, z = z0): their points, bent or straight */
function curvSeg(cx, cz, axis) { const cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2, H = GRID.road / 2 + GRID.side;
  const a0 = axis === 'W' ? z0 + H : x0 + H, a1 = axis === 'W' ? z0 + cs - H : x0 + cs - H, bent = axis === 'W' ? curvBent(cx, cz, cx - 1, cz) : curvBent(cx, cz, cx, cz - 1);
  const P = (a, o) => axis === 'W' ? [x0 + o, a] : [a, z0 + o]; if (!bent) return { pts: [P(a0, 0), P(a1, 0)], bent: false };
  const h = hash01((cx * 92821 + cz * 68917 + (axis === 'W' ? 3 : 7)) * .0137), sh = h < .5 ? 0 : 1, amp = CURV.A * (.55 + .45 * hash01(h * 977 + 1.3)) * (hash01(h * 311 + 2.1) < .5 ? -1 : 1);
  const pts = []; for (let q = 0; q <= 6; q++) { const u = q / 6, o = amp * (sh ? Math.sin(u * Math.PI * 2) * .85 : Math.sin(u * Math.PI)); pts.push(P(a0 + (a1 - a0) * u, o)); } return { pts, bent: true }; }
/* the mask for a chunk being built: the bent roads on its four edges (its own W + S, its east neighbour's W, its north neighbour's S) */
function curvMaskFor(cx, cz) { if (!CURV.on || !DIST.on) return null; const L = []; for (const [a, b, ax] of [[cx, cz, 'W'], [cx, cz, 'S'], [cx + 1, cz, 'W'], [cx, cz + 1, 'S']]) { const S = curvSeg(a, b, ax); if (S.bent) L.push(S.pts); } return L.length ? L : null; }
function curvMasked(x, z) { const R = GRID.road / 2 + GRID.side + .35, R2 = R * R; for (const pts of CURV.mask) for (let q = 0; q < pts.length - 1; q++) { const [ax, az] = pts[q], [bx, bz] = pts[q + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, ex = ax + dx * t - x, ez = az + dz * t - z; if (ex * ex + ez * ez < R2) return true; } return false; }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { CURV, curvSeg }); if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'STREETS: ' + (CURV.on ? 'CURVED (roads bend between the junctions, outside the WORKS district; ' + CURV.nBent + ' bent so far)' : 'GRID (every road straight)') + ' -- next load'; l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CURV.on = !CURV.on; l(); try { localStorage.setItem('santa.curved', CURV.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function streetGrid(cx, cz) { const cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2, acc = {}, H = GRID.road / 2 + GRID.side; let n = 0;
  const kE = hwKind(cx, cz), kW = hwKind(cx - 1, cz), hwN = (k, end) => k === 'grade' || (k === 'up' && end === 'lo') || (k === 'down' && end === 'hi');
  // ground arms: E / W only where that segment meets this node AT GRADE (a ramp's low end, or a grade road)
  const arms = { N: cityAt(cx, cz) || cityAt(cx - 1, cz), S: cityAt(cx, cz - 1) || cityAt(cx - 1, cz - 1), E: !!kE && hwN(kE, 'lo'), W: !!kW && hwN(kW, 'hi') };
  const ch = CUR, y0 = GRID.y, Hh = HW.h;
  const seg = pts => streetGeo({ pts, road: GRID.road, side: GRID.side, lampEvery: GRID.lampEvery, y: GRID.y }, acc);
  if (arms.N) { const C = curvSeg(cx, cz, 'W'); seg(C.pts); if (C.bent) CURV.nBent++; n++; }  // this chunk owns its WEST edge (the node's north arm) ...
  if (kE) { // ... and its SOUTH edge, each trimmed to the nodes; on a skyway row it is a ramp or a deck
    const xa = x0 + H, xb = x0 + cs - H, len = xb - xa, W2 = GRID.road / 2 + GRID.side;
    const hf = kE === 'deck' ? () => Hh : kE === 'up' ? u => Hh * u : kE === 'down' ? u => Hh * (1 - u) : null;
    const Cs = !hf ? curvSeg(cx, cz, 'S') : null; if (Cs && Cs.bent) CURV.nBent++; streetGeo({ pts: Cs ? Cs.pts : [[xa, z0], [xb, z0]], road: GRID.road, side: GRID.side, lampEvery: GRID.lampEvery, y: GRID.y, hf, raised: !!hf }, acc); n++;
    if (hf) { // collision: the deck / the ramp's steps, and the barrier walls
      const steps = kE === 'deck' ? 1 : Math.ceil(len / .5);
      for (let q = 0; q < steps; q++) { const u0 = q / steps, u1 = (q + 1) / steps, top = y0 + hf(kE === 'up' ? u1 : u0) + (kE === 'deck' ? 0 : 0);
        const yy = kE === 'deck' ? y0 + Hh : y0 + Math.max(hf(u0), hf(u1)); if (yy < .15) continue;
        hwStatic(ch, xa + len * u0, yy - .5, z0 - W2, xa + len * u1, yy, z0 + W2); }
      for (const s2 of [-1, 1]) hwStatic(ch, xa, (kE === 'deck' ? Hh : 0) + y0 - .5, z0 + s2 * W2 - (s2 > 0 ? .25 : 0), xb, y0 + Hh + .9 + SW.h, z0 + s2 * W2 + (s2 < 0 ? .25 : 0)); } }
  // the BRIDGE SQUARE carrying a skyway over this node (both its east + west segments are raised up to here)
  if (kE && kW && kE !== 'grade' && kW !== 'grade' && !hwN(kE, 'lo') && !hwN(kW, 'hi')) {
    streetGeo({ pts: [[x0 - H, z0], [x0 + H, z0]], road: GRID.road, side: GRID.side, lampEvery: 999, y: GRID.y, hf: () => Hh, raised: true }, acc);
    hwStatic(ch, x0 - H, y0 + Hh - .5, z0 - H, x0 + H, y0 + Hh, z0 + H);
    for (const s2 of [-1, 1]) hwStatic(ch, x0 - H, y0 + Hh - .5, z0 + s2 * H - (s2 > 0 ? .25 : 0), x0 + H, y0 + Hh + .9 + SW.h, z0 + s2 * H + (s2 < 0 ? .25 : 0)); }
  let piece = ''; if (arms.N || arms.S || arms.E || arms.W) { piece = kitNode(acc, x0, z0, arms); n++; }
  if (!n) return 0; for (const m of streetMeshes(acc, GRID.road, cx * cs, cz * cs)) { if (m.userData.fmf == null) m.userData.street = 1; scene.add(m); CUR.decor.push(m); } /* (build 489) a street LAYS ITSELF in (02_mega layStreets) */ return piece || n; }
for (const S of STREETS) streetBuild(S);
// ---------------------------------------------------------------- breakable voxels
const CELL = 0.5;
const MAXCELLS = 22000;
const cellGeo = bevTag(new THREE.BoxGeometry(CELL * 0.985, CELL * 0.985, CELL * 0.985)); // shader-bevelled edges (look.js)
const cellMat = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0 });
const GRAIN = { tex: painted('grain'), scale: .5, k: .7 }; GRAIN.tex.colorSpace = THREE.NoColorSpace; // data, not colour: mean grey .5 stays .5
function grainPatch(m) { // world-space triplanar (blocks are axis-aligned: the face's axis picks the plane), instancing included
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.uniforms.uGrain = { value: GRAIN.tex }; sh.uniforms.uGrainS = { value: GRAIN.scale }; sh.uniforms.uGrainK = { value: GRAIN.k };
    sh.vertexShader = 'varying vec3 vGW; varying vec3 vGN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 gp = vec4(transformed, 1.0); vec3 gn = objectNormal;
      #ifdef USE_INSTANCING
        gp = instanceMatrix * gp; gn = mat3(instanceMatrix) * gn;
      #endif
      vGW = (modelMatrix * gp).xyz; vGN = gn;`);
    sh.fragmentShader = 'uniform sampler2D uGrain; uniform float uGrainS, uGrainK; varying vec3 vGW; varying vec3 vGN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(normalize(vGN)); vec2 tuv = an.x > .5 ? vGW.zy : an.y > .5 ? vGW.xz : vGW.xy;
        float gr = texture2D(uGrain, tuv * uGrainS).r; diffuseColor.rgb *= mix(1.0, gr * 2.0, uGrainK); }`); };
  m.customProgramCacheKey = () => 'grain1';
}
// PAINTED BLOCKS (build 155, his: "the brown pillars and tan blocks look untextured -- keep how each kind is different, but every one goes from
// unpainted to painted, like the building we painted"): the flat-coloured 'base' cells sample a hand-painted NEUTRAL GREY atlas
// (textures/block_atlas.webp, gpt-image-2, prompt in tools/block_atlas_prompt.json: smooth carved stone | small bricks / cracked rock | riveted
// metal) and keep their own colour on top. The tile is picked from the block's COLOUR, so one structure stays one style and the kinds stay
// apart: saturated reds = BRICK, dark warm browns = ROCK, light tans / pale = STONE, dull greys + cool darks = METAL.
const BLOCKTEX = painted('gingerbread/ginger_block_atlas'); BLOCKTEX.wrapS = BLOCKTEX.wrapT = THREE.ClampToEdgeWrapping; BLOCKTEX.anisotropy = 4;
/* (SANTA b106) GINGERBREAD BLOCKS (lane C, docs/GINGERBREAD_BLOCKS.md): the atlas + its glow; BLOCKTEX above is lane C's gingerbread drop-in (was Cyanide's block_atlas) */
const GINTEX = painted('gingerbread/ginger_atlas'); GINTEX.wrapS = GINTEX.wrapT = THREE.ClampToEdgeWrapping; GINTEX.anisotropy = 4;
const GINGLOW = painted('gingerbread/ginger_glow'); GINGLOW.wrapS = GINGLOW.wrapT = THREE.ClampToEdgeWrapping;
function blockPaint(M, key) { const prev = M.onBeforeCompile; /* (build 185) a function now: the falling DEBRIS gets the same painted blocks */
  M.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uBlk = { value: BLOCKTEX };
    sh.vertexShader = 'varying vec2 vBU; varying float vBT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vBU = uv; vBT = 0.;
      #ifdef USE_INSTANCING_COLOR
        { vec3 c = instanceColor; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx > 0. ? (mx - mn) / mx : 0.;
          bool warm = c.r >= c.b; vBT = (sat > .55 && c.r > c.g * 1.6 && warm) ? 1. : (warm && sat > .2 && mx < .5) ? 2. : (sat < .2 && mx < .55) || (!warm && mx < .45) ? 3. : 0.; }
      #endif`);
    sh.fragmentShader = 'uniform sampler2D uBlk; varying vec2 vBU; varying float vBT;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 o = vec2(mod(vBT, 2.), 1. - floor(vBT / 2.)) * .5; vec3 t = texture2D(uBlk, o + .008 + clamp(vBU, 0., 1.) * .484).rgb;
        diffuseColor.rgb *= mix(vec3(1.), t, .9); }`); };
  M.customProgramCacheKey = () => key; }
blockPaint(cellMat, 'blockpaint1'); cellRot(cellMat);
const cellMesh = new THREE.InstancedMesh(cellGeo, cellMat, 1); cellMesh.count = 0; // the family's TEMPLATE (geometry + material); the drawn meshes are its SHARDS
// CELL FAMILIES (build 63): the old flat-coloured bricks are family 'base' (cellMesh, coloured per instance); the KIT's bricks are families
// of their own -- the kit's chamfered painted .5 m cell, one instanced mesh (one draw) per family. A cell remembers its family; blasts,
// collapse, debris, the rebuild rain all treat every family alike.
const FAM = { base: cellMesh }; cellMesh.userData.by = [];
// PER-CHUNK SHARDS (frame-rate pass, his: "draws and tris seem to be dragging"): a family used to be ONE instanced mesh holding every loaded
// cell with frustumCulled = false -- all ~21k cells (~260k tris) drew every frame, even the chunks behind her. Now each family is split per
// 32 m chunk square (SHARD.size): one instanced mesh per family per square, its bounding sphere grown as cells land (plus the drop-in
// height), so a square off screen or outside the shadow box is skipped. Shards start small and double when full (an upload is the
// whole buffer, so small buffers are cheaper too). FAM keeps each family's template: famMesh(name) still gives its geometry + material.
const SHARD = { size: 32, cap0: 256, fall: 27, farK: 1.1 };
const SHARDS = new Map(); // 'fam|cx|cz' -> InstancedMesh
const _sv = new THREE.Vector3();
/* BLOCK FACES: EXPOSED (frame-rate pass, his versus match heating the phone; Colin: "we need to do both"). A drawn cell was a whole 12-tri box, but a visible cell
   shows on average 1.9 of its 6 faces (its neighbours hide the rest) -- most of the city's ~200k block tris were faces pressed against other blocks. Now every
   box-shaped family draws FACES: one instance per exposed face, a quad cut from the family's own bevel-tagged box (same material, uv, bevel attributes, paint),
   turned into place by the instance matrix. A cell keeps the faces with no neighbour; adding / removing a block re-faces it and its 6 neighbours (a fully
   buried cell simply has none). The drop-in pose (c.pm: its spin / shrink / fall) and a colour override (c.cc, the centipede's dimming) live on the cell, so a face made later lands in
   step. Crates (their own geometry) stay whole cells. Read at load. Perf PERFORMANCE: BLOCK FACES: EXPOSED / ALL (santa.bfaces). */
const BFACE = { on: (() => { try { return localStorage.getItem('santa.bfaces') !== 'all'; } catch (e) { return true; } })(), geo: new WeakMap(), faces: 0 };
const FROT = [[0, Math.PI / 2, 0], [0, -Math.PI / 2, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0], [0, 0, 0], [0, Math.PI, 0]].map(e => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...e)));   /* +Z quad -> +X, -X, +Y, -Y, +Z, -Z (NB6 order) */
function bfaceGeo(g) { if (!BFACE.on || !g || !g.index || g.attributes.position.count !== 24 || g.groups.length !== 6) return null; let q = BFACE.geo.get(g); if (q) return q;
  q = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k]; q.setAttribute(k, new THREE.BufferAttribute(a.array.slice(16 * a.itemSize, 20 * a.itemSize), a.itemSize)); }   /* BoxGeometry face 4 = +Z: verts 16-19 */
  q.setIndex(Array.from(g.index.array.slice(24, 30), i => i - 16)); q.computeBoundingSphere(); q.userData.bface = 1; BFACE.geo.set(g, q); return q; }
function shardMake(T, cap) { const fg = T.userData && T.userData.fm ? T.geometry : bfaceGeo(T.geometry); const m = new THREE.InstancedMesh(fg || T.geometry, T.material, cap); m.userData.fm = !!fg; if (fg) m.userData.fb = []; m.count = 0; m.castShadow = m.receiveShadow = true; m.visible = false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.userData.by = []; return m; }
/* PJ MERGE (draw cuts, his phone at ~215 draws, GPU-bound): the ten painted block styles pj0..pj9 were ten families = up to ten instanced draws per 32 m square
   (~35 of a street view's draws). They are ONE program already (uStyle a uniform), so they now share one shard per square: the style rides in each instance's
   colour (blue + 10 x (style + 1); the kit tint is <= 1, so it decodes cleanly) and the merged material (pjMatI) reads it per instance -- same paint, same
   jitter, ~1 draw a square instead of ~7. Cells keep their own family (debris, rapier pieces, the crate mix read it). Read at load.
   Perf PERFORMANCE: BLOCK STYLES (santa.pjm). */
const PJM = { on: (() => { try { return localStorage.getItem('santa.pjm') !== '0'; } catch (e) { return true; } })() };
const shardFam = f => PJM.on && f.startsWith('pj') ? 'pjall' : f;
const pjStyleOf = f => PJM.on && f.startsWith('pj') ? +f.slice(2) : -1;
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'BLOCK STYLES: ' + (PJM.on ? 'MERGED (1 draw per square)' : 'SPLIT (1 draw per style)') + ' -- reload';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PJM.on = !PJM.on; try { localStorage.setItem('santa.pjm', PJM.on ? '1' : '0'); } catch (er) {} b.textContent = 'BLOCK STYLES: ' + (PJM.on ? 'MERGED' : 'SPLIT') + ' -- reload to apply'; }); perfRow('PERFORMANCE', b); }, 0);
// ON THE CUBE PLANET (05e, ?zone=cube) a cell's shard is its FACE (the dominant axis from the cube's centre), not its x/z square -- the top and the bottom
// face no longer share one mesh, so a face out of view is skipped and the face on the far side of the cube is hidden (shardFaces, every frame)
function shardFace(c) { let Z = null; try { Z = CZ.on ? CZ : null; } catch (e) { return -1; } if (!Z) return -1;
  const x = (c.i + .5) * CELL - Z.c.x, y = (c.j + .5) * CELL - Z.c.y, z = (c.k + .5) * CELL - Z.c.z, ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  if (Math.max(ax, ay, az) > Z.h + 16) return -1; return ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : (z > 0 ? 4 : 5); }
const SHFN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function shardOf(c) { const sf = shardFam(c.fam), f = shardFace(c), cx = Math.round((c.i + .5) * CELL / SHARD.size), cz = Math.round((c.k + .5) * CELL / SHARD.size), K = sf + '|' + (f >= 0 ? 'face' + f : cx + '|' + cz);
  let M = SHARDS.get(K); if (!M) { M = shardMake(famMesh(sf), SHARD.cap0); M.userData.box = new THREE.Box3(); M.boundingSphere = new THREE.Sphere(); M.userData.sk = K; M.userData.face = f; SHARDS.set(K, M); scene.add(M); }
  return M; }
// the face on the FAR side: the camera more than SHARD.farK x the half-size beyond the cube's centre, away from that face's side -> the whole face is
// behind the cube body (its blocks are a few metres tall, the cube 40 m), so its shards are not drawn (frustum culling would still pass them)
const _shc = new THREE.Vector3();
function shardFaces(cam) { let Z = null; try { Z = CZ.on && CZ.built ? CZ : null; } catch (e) { return; } if (!Z) return; _shc.copy(cam.position).sub(Z.c);
  for (const M of SHARDS.values()) { const f = M.userData.face; if (f === undefined || f < 0) continue; const n = SHFN[f], d = _shc.x * n[0] + _shc.y * n[1] + _shc.z * n[2];
    M.visible = M.count > 0 && d > -Z.h * SHARD.farK; } }
function shardGrow(M, cap) { const N = shardMake(M, Math.min(cap, M.instanceMatrix.count * 2)); if (N.instanceMatrix.count <= M.instanceMatrix.count) { N.dispose(); return null; }
  N.instanceMatrix.array.set(M.instanceMatrix.array); N.instanceColor.array.set(M.instanceColor.array); N.count = M.count; N.visible = M.visible;
  N.userData.by = M.userData.by; N.userData.fb = M.userData.fb; N.userData.fm = M.userData.fm; N.userData.box = M.userData.box; N.userData.sk = M.userData.sk; N.boundingSphere = M.boundingSphere; N.userData.face = M.userData.face;
  for (const c of N.userData.by) if (c) c.m = N;
  N.userData.cs0 = M.userData.cs0; N.castShadow = M.castShadow; scene.remove(M); M.dispose(); scene.add(N); SHARDS.set(N.userData.sk, N); return N; }
/* (2003) SHARD FREE: a square's block shard stayed in the scene for good once its chunk unloaded -- empty (count 0, hidden) but holding its instance buffers
   (matrices + colours at its grown capacity): headless, 75 s at 25 m/s left ~110 more shards than a fresh load at the stop. Swept every 2 s: a square shard
   empty for SHFREE.ms is taken out and freed (InstancedMesh.dispose: its GPU buffers); a cell landing there later makes a new one (shardOf), as on any
   new square. The cube's face shards are kept. Perf PERFORMANCE: SHARD FREE. */
const SHFREE = { on: (() => { try { return localStorage.getItem('santa.shfree') !== '0'; } catch (e) { return true; } })(), ms: 3000, n: 0 };
setInterval(() => { if (!SHFREE.on) return; const now = performance.now(); for (const [K, M] of SHARDS) { if (M.count > 0 || M.userData.face >= 0) { M.userData.emptyT = 0; continue; }
    if (!M.userData.emptyT) { M.userData.emptyT = now; continue; } if (now - M.userData.emptyT < SHFREE.ms) continue; scene.remove(M); M.dispose(); SHARDS.delete(K); SHFREE.n++; } }, 2000);
setTimeout(() => { if (window.JAX) window.JAX.SHFREE = SHFREE; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SHARD FREE: ' + (SHFREE.on ? 'ON (empty block shards of unloaded squares freed: ' + SHFREE.n + ' so far)' : 'OFF'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHFREE.on = !SHFREE.on; l(); try { localStorage.setItem('santa.shfree', SHFREE.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
/* SHARD FIT (frame-rate pass, his versus match heating the phone): a shard's box grows as cells land, padded SHARD.fall (27 m) up for the drop-in, and never
   shrank -- every square's sphere stayed ~30 m tall, so a square barely touching the view (or the fog limit) drew ALL its cells: in a street view only ~1.2k
   of ~12k drawn cells were on screen and inside the fog. Once a shard has had no new cell for SHFIT.quiet ms (the drop-in / rebuild rain is over: a tall block lands within ~7 s) its box is
   re-fitted to its own cells (+ a cell); a new cell pads it again until the next fit. Swept once a second. Perf PERFORMANCE: SHARD FIT ON / OFF (santa.shfit). */
const SHFIT = { on: (() => { try { return localStorage.getItem('santa.shfit') !== '0'; } catch (e) { return true; } })(), quiet: 10000, n: 0 };
function shardFit(M) { const b = M.userData.box, by = M.userData.by; b.makeEmpty(); for (let i = 0; i < M.count; i++) { const c = by[i]; if (!c) continue; b.expandByPoint(_sv.set(c.i * CELL - CELL, c.j * CELL - CELL, c.k * CELL - CELL)); b.expandByPoint(_sv.set((c.i + 2) * CELL, (c.j + 2) * CELL, (c.k + 2) * CELL)); }
  if (!b.isEmpty()) b.getBoundingSphere(M.boundingSphere); M.userData.loose = 0; SHFIT.n++; }
setInterval(() => { if (!SHFIT.on) return; const now = performance.now(); for (const M of SHARDS.values()) if (M.userData.loose && M.count && !(M.userData.face >= 0) && now - (M.userData.fallT || 0) > SHFIT.quiet) shardFit(M); }, 1000);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SHARD FIT: ' + (SHFIT.on ? 'ON (city blocks culled by their real bounds)' : 'OFF (padded bounds)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHFIT.on = !SHFIT.on; lb(); try { localStorage.setItem('santa.shfit', SHFIT.on ? '1' : '0'); } catch (er) {}
    if (!SHFIT.on) for (const M of SHARDS.values()) { if (M.userData.face >= 0 || !M.count) continue; const bx = M.userData.box; bx.max.y += SHARD.fall; bx.getBoundingSphere(M.boundingSphere); M.userData.loose = 1; } }); perfRow('PERFORMANCE', b); }, 0);
// ---------------------------------------------------------------- GLOW CRATES (build 86, his four: images/reference/cyber_blocks_4.png)
// One .5 m cell = one crate, built as GEOMETRY, no texture mapping: a dark metal body, eight chunky corner caps standing proud of it, and
// the glow as LINES -- thin flat strips 2 mm off the faces (2 tris each) in an unlit HDR material. Four designs from his sheet:
// A magenta rim + X on top, cyan side strips | B cyan edge bars on top, cyan triangle on the sides | C cyan ring on top, magenta band,
// yellow caps | D cyan diamond on top, a glass panel on the sides, magenta lights. ~CRATE.p of each kit structure's cells are crates,
// picked by the cell's hash (stable through a rebuild). Two draws per design (body + lines); ~150 tris a crate.
const CRATE = { p: 0, glow: 2.6, body: 0x3d3a46, cap: 0x8e8a99, yel: 0xd9a01e };
function crateGeo(v) {
  const h = CELL * .4925, body = [], C = new THREE.Color();
  const box = (cx, cy, cz, sx, sy, sz, col) => { const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); g.translate(cx, cy, cz); C.setHex(col);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); body.push(g); };
  box(0, 0, 0, h * 1.86, h * 1.86, h * 1.86, CRATE.body);
  const cs = h * .5, co = h - cs / 2 + h * .03, capC = v >= 2 ? CRATE.yel : CRATE.cap;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) box(x * co, y * co, z * co, cs, cs, cs, capC);
  const faces = [[[0, 1, 0], [1, 0, 0], [0, 0, -1], 'top'], [[0, -1, 0], [1, 0, 0], [0, 0, 1], 'top'],
    [[1, 0, 0], [0, 0, -1], [0, 1, 0], 'side'], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], 'side'], [[0, 0, 1], [1, 0, 0], [0, 1, 0], 'side'], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], 'side']];
  const MG = [1, .2, .8], CY = [.25, .95, 1], pos = [], col = [];
  const pt = (f, u, w) => { const [n, t, b] = f, d = h * .935 + .002; return [n[0] * d + (t[0] * u + b[0] * w) * h, n[1] * d + (t[1] * u + b[1] * w) * h, n[2] * d + (t[2] * u + b[2] * w) * h]; };
  const line = (f, u0, w0, u1, w1, wd, c) => { const du = u1 - u0, dw = w1 - w0, L = Math.hypot(du, dw) || 1, pu = -dw / L * wd / 2, pw = du / L * wd / 2;
    const a = pt(f, u0 + pu, w0 + pw), b = pt(f, u1 + pu, w1 + pw), cc = pt(f, u1 - pu, w1 - pw), d = pt(f, u0 - pu, w0 - pw);
    pos.push(...a, ...d, ...b, ...b, ...d, ...cc); for (let i = 0; i < 6; i++) col.push(...c); };
  const rect = (f, r, wd, c) => { line(f, -r, -r, r, -r, wd, c); line(f, r, -r, r, r, wd, c); line(f, r, r, -r, r, wd, c); line(f, -r, r, -r, -r, wd, c); };
  const panel = (f, u0, w0, u1, w1, c) => { const a = pt(f, u0, w0), b = pt(f, u1, w0), cc = pt(f, u1, w1), d = pt(f, u0, w1); pos.push(...a, ...b, ...cc, ...a, ...cc, ...d); for (let i = 0; i < 6; i++) col.push(...c); };
  for (const f of faces) {
    if (f[3] === 'top') {
      if (v === 0) { rect(f, .66, .09, MG); line(f, -.38, -.38, .38, .38, .13, MG); line(f, -.38, .38, .38, -.38, .13, MG); }
      if (v === 1) { line(f, -.4, .78, .4, .78, .1, CY); line(f, -.4, -.78, .4, -.78, .1, CY); line(f, .78, -.4, .78, .4, .1, CY); line(f, -.78, -.4, -.78, .4, .1, CY); }
      if (v === 2) { for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.283, a1 = (i + 1) / 10 * 6.283; line(f, Math.cos(a0) * .42, Math.sin(a0) * .42, Math.cos(a1) * .42, Math.sin(a1) * .42, .12, CY); } }
      if (v === 3) { line(f, 0, .45, .45, 0, .09, CY); line(f, .45, 0, 0, -.45, .09, CY); line(f, 0, -.45, -.45, 0, .09, CY); line(f, -.45, 0, 0, .45, .09, CY); }
    } else {
      if (v === 0) { line(f, -.8, -.42, -.8, .42, .08, CY); line(f, .8, -.42, .8, .42, .08, CY); line(f, -.42, -.8, .42, -.8, .08, MG); }
      if (v === 1) { line(f, -.38, .28, .38, .28, .09, CY); line(f, .38, .28, 0, -.38, .09, CY); line(f, 0, -.38, -.38, .28, .09, CY); line(f, -.8, -.2, -.8, .2, .1, MG); line(f, .8, -.2, .8, .2, .1, MG); }
      if (v === 2) { line(f, -.6, .3, .6, .3, .12, MG); for (const w of [-.25, -.45]) line(f, -.45, w, .45, w, .07, [.3, .3, .38]); }
      if (v === 3) { panel(f, -.6, -.6, .6, .6, [.12, .55, .65]); rect(f, .6, .05, CY); }
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); lg.computeVertexNormals();
  const bg = mergeGeometries(body); bg.computeVertexNormals();
  return mergeGeometries([bg, lg], true); // group 0 = body, group 1 = the glow lines
}
const CRATEMAT = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 }),
  new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(CRATE.glow, CRATE.glow, CRATE.glow), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })];
const KITCELL = bevTag(new THREE.BoxGeometry(CELL * .985, CELL * .985, CELL * .985));
// ---------------------------------------------------------------- PJ BLOCK STYLES (build 87, his MODULAR BUILDING SYSTEM sheet). A structure
// is built BY ROLE from a few block styles, each painted per .5 m cell in the shader (the cell's own 0..1 face uv: nothing stretches,
// every pattern tiles into its neighbour -- a pillar's strip runs unbroken up the column, a trim band runs unbroken along a wall):
// 0 BASIC bolted grey stone (unlit) | 1 PILLAR cyan light strip, grey collar every 2 m, yellow top | 2 TRIM magenta neon band |
// 3 ROOF yellow painted course | 4 GLASS cyan glass, frame + mullion | 5 FOUNDATION dark heavy stone. One program for all six (uStyle).
const PJ = { glow: 2.4 };
const PJCZ = { value: new THREE.Vector4(0, 0, 0, 0) }; // (build 236) the cube planet (05e: centre, half size): its blocks paint 'up' as their face's normal. w = 0: off (the flat world, unchanged)
/* (SANTA b106) lane C's ginPaint, copied from tools/ginger_glsl.js (its source of truth: re-copy when lane C changes it) */
const GIN = {
  inset: 16 / 512,
  /* PJ style -> atlas tile on a SIDE face. 0-10 are Cyanide's styles, 11-15 are new Santa styles ('pj11'...'pj15' families) */
  side: [0, 7, 6, 5, 11, 10, 15, 8, 9, 7, 7, 4, 13, 0, 14, 12],
  /* ... and on a TOP face: 12 snow, 14 sugar-dusted cookie, 4 crumb */
  top: [12, 12, 12, 12, 14, 12, 12, 12, 12, 12, 12, 4, 12, 14, 14, 12],
  /* style 0 (the plain wall) dresses a share of its cells: iced panel, swirl, snowflake (the rest plain cookie). Per-cell hash, stable */
  iced: .07, swirl: .06, flake: .06,
  toast: .22,   /* toasted mottling: world-space noise (continuous across cells), +- share of the colour */
  cell: .07,    /* per-cell brightness jitter */
  glow: .75,    /* glow texel scale (pjMat multiplies by PJ.glow, 2.4, on top) */
  k: 1.0,       /* albedo scale: lane A tunes it to the city's light (PJ grey was ~.25) */
};
const ginF = v => (+v).toFixed(4);   /* (one game module: a short top-level name would clash) */
const GINCODE = `
uniform sampler2D uGin; uniform sampler2D uGinG;
const float GIN_SIDE[16] = float[16](${GIN.side.map(ginF).join(', ')});
const float GIN_TOP[16] = float[16](${GIN.top.map(ginF).join(', ')});
float ginH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float ginN(vec3 p) { vec3 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q);
  return mix(mix(mix(ginH(i), ginH(i + vec3(1,0,0)), q.x), mix(ginH(i + vec3(0,1,0)), ginH(i + vec3(1,1,0)), q.x), q.y),
             mix(mix(ginH(i + vec3(0,0,1)), ginH(i + vec3(1,0,1)), q.x), mix(ginH(i + vec3(0,1,1)), ginH(i + vec3(1,1,1)), q.x), q.y), q.z); }
/* the cell this fragment's face belongs to: floor of the .5 m grid, but an axis that does not change across the face (the face's own
   plane, or a voxel's cell centre) is nudged first, so a face lying exactly on a grid plane never flickers between two cells */
vec3 ginCell(vec3 W) { vec3 a = W * 2., fw = fwidth(a); return floor(a + .25 * step(fw, vec3(1e-4))); }
void ginPaint(float st, vec2 u, float top, vec3 W, inout vec3 c, out vec3 g) {
  int s = int(clamp(floor(st + .5), 0., 15.)); vec3 cid = ginCell(W); float h = ginH(cid + 17.31);
  float t = top > .5 ? GIN_TOP[s] : GIN_SIDE[s];
  if (top < .5 && (s == 0)) t = h < ${ginF(GIN.iced)} ? 1. : h < ${ginF(GIN.iced + GIN.swirl)} ? 2. : h < ${ginF(GIN.iced + GIN.swirl + GIN.flake)} ? 3. : 0.;
  vec2 o = vec2(mod(t, 4.), 3. - floor(t / 4.)), uu = clamp(u, 0., 1.);
  vec2 uv = (o + ${ginF(GIN.inset)} + uu * ${ginF(1 - 2 * GIN.inset)}) * .25;
  /* mip from the CONTINUOUS uv: a greedy voxel quad wraps u with fract(), so drop the jumps of ~1 before scaling */
  vec2 dx = dFdx(u), dy = dFdy(u); dx -= floor(dx + .5); dy -= floor(dy + .5); dx *= ${ginF((1 - 2 * GIN.inset) * .25)}; dy *= ${ginF((1 - 2 * GIN.inset) * .25)};
  c = textureGrad(uGin, uv, dx, dy).rgb;
  g = textureGrad(uGinG, uv, dx, dy).rgb * ${ginF(GIN.glow)};
  bool cookie = t < .5 || (t > .5 && t < 3.5) || t > 13.5 || (t > 12.5 && t < 13.5 && u.y < .62) || t > 9.5 && t < 10.5;
  if (cookie) c *= 1. + ${ginF(GIN.toast)} * (ginN(W * 1.7) * 2. - 1.) * .6 + ${ginF(GIN.cell)} * (h * 2. - 1.);
  c *= ${ginF(GIN.k)};
}`;
const PJCODE = GINCODE + `
float pjH(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float pjN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(pjH(i), pjH(i + vec3(1,0,0)), f.x), mix(pjH(i + vec3(0,1,0)), pjH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pjH(i + vec3(0,0,1)), pjH(i + vec3(1,0,1)), f.x), mix(pjH(i + vec3(0,1,1)), pjH(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* (build 162, his: "the thin glowing lines turn into crawling dashes as the camera moves") an ANTI-ALIASED, PRE-FILTERED line: d = distance from
   the line's centre, w = its half width (both in face uv). Its edge is smoothed over exactly one screen pixel (fwidth), and a line thinner than
   ~1 pixel is WIDENED to a pixel but DIMMED by the same factor -- so far-off strips stay a steady soft line instead of breaking into dashes. */
float pjL(float d, float w) { float f = max(fwidth(d), 1e-4), w2 = max(w, f * .85); return (1. - smoothstep(w2 - f * .5, w2 + f * .5, d)) * (w / w2); }
void pjPaint(float st, vec2 u, float top, vec3 W, inout vec3 c, out vec3 g) {
  ginPaint(st, u, top, W, c, g); return;
  g = vec3(0.); vec2 q = abs(u - .5); float e = .5 - max(q.x, q.y), wear = texture2D(uPJGrain, u * .5 + fract(floor(W * 2.).xy * .37 + floor(W * 2.).z * .61)).r;   // (build 91: one texture read, was 16 sin-hashes)
  vec3 grey = vec3(.25, .24, .29) * (.85 + .25 * wear), yel = vec3(.85, .56, .1) * (.8 + .3 * wear), CY = vec3(.2, .95, 1.), MG = vec3(1., .18, .75);
  c = st > 4.5 && st < 5.5 ? grey * .62 : grey;
  if (top < .5) {
    if (st > .5 && st < 1.5) { float r = pjL(abs(u.x - .5), .16), s = pjL(abs(u.x - .5), .075), col = step(fract(W.y * .5 + .02), .25);
      c = mix(c, c * .32, r * (1. - col)); g = CY * s * (1. - col); c = mix(c, CY * .6, s * (1. - col)); c = mix(c, grey * 1.25, col * step(.06, e)); }
    else if (st > 9.5) { float d = fract((u.x + u.y + W.x + W.z + W.y) * 1.5); c = mix(vec3(.13, .12, .15), yel, step(.5, d)); c = mix(c, c * .6, 1. - step(.08, e)); }   // HAZARD: diagonal yellow / black, tiling into its neighbours
    else if (st > 8.5) { float r = pjL(abs(u.x - .5), .17), s = pjL(abs(u.x - .5), .08); c = mix(c, c * .3, r); g = MG * s; c = mix(c, MG * .6, s); }   // NEON frame: a vertical magenta strip
    else if (st > 7.5) { float r = step(.1, e); c = mix(c, c * .45, r);                                       // TECH: a recessed panel, a little screen + status lights
      float scr = step(abs(u.x - .42), .2) * step(abs(u.y - .6), .13); c = mix(c, vec3(.05, .12, .16), scr); g = CY * scr * (.25 + .2 * step(.5, fract(u.y * 12. + uGT * .5)));
      vec2 l = vec2(abs(u.x - .76), abs(u.y - .66)); float ld = step(l.x, .05) * step(l.y, .04); g += MG * ld * (.6 + .4 * step(.5, fract(uGT * .7 + W.y))); c = mix(c, MG * .5, ld);
      float l2 = step(abs(u.x - .76), .05) * step(abs(u.y - .5), .04); g += CY * l2 * .7; }
    else if (st > 6.5) { float r = step(.1, e); c = mix(c, c * .3, r); float sl = step(.5, fract(u.y * 6.)) * step(.13, e);   // VENT: dark grille slats
      c = mix(c, grey * .8, sl); }
    else if (st > 5.5) { float col = step(fract(W.y * .5 + .02), .25); c = grey * mix(1.15, 1.35, col); }   // pillar body, a collar every 2 m
    else if (st > 1.5 && st < 2.5) { float r = pjL(abs(u.y - .5), .17), s = pjL(abs(u.y - .5), .08); c = mix(c, c * .3, r); g = MG * s; c = mix(c, MG * .6, s); }
    else if (st > 2.5 && st < 3.5) { c = mix(yel, yel * .55, step(u.y, .14)); c = mix(c, grey, step(.72, wear) * .7); }
    else if (st > 3.5 && st < 4.5) { float fr = step(.1, e), mul = pjL(abs(u.x - .5), .025); vec3 gl = vec3(.06, .3, .36);
      c = mix(c * .8, gl, fr * (1. - mul)); g = CY * fr * (1. - mul) * (.35 + .25 * smoothstep(.2, .5, u.y) + .3 * pjL(abs(u.x - u.y + .1), .03)); }
  } else {
    if (st > .5 && st < 1.5 || st > 2.5 && st < 3.5 || st > 5.5) c = mix(c, yel, step(.08, e));
    c = mix(c, c * 1.12, step(.06, e) * (1. - step(.12, e)));
  }
  c *= mix(.45, 1., smoothstep(.0, .035, e)); c += vec3(.06) * smoothstep(.03, .045, e) * (1. - smoothstep(.06, .08, e));   // grout + bevel highlight
  float rv = length(q - .39); c = mix(c, grey * 1.6, (1. - smoothstep(.022, .03, rv)) * (step(st, 3.5) + step(6.5, st)) * (1. - top * step(.5, st)));   // rivets
}`;
function pjMat(style) {
  const m = new THREE.MeshStandardMaterial({ roughness: .72, metalness: .12 });
  m.onBeforeCompile = sh => { sh.uniforms.uStyle = { value: style }; sh.uniforms.uGT = GLOWU.uGT; sh.uniforms.uPJGrain = { value: GRAIN.tex }; sh.uniforms.uGin = { value: GINTEX }; sh.uniforms.uGinG = { value: GINGLOW }; sh.uniforms.uCZ = PJCZ;
    sh.vertexShader = 'uniform vec4 uCZ; varying vec2 vPU; varying float vPT; varying vec3 vPW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPU = uv; vPT = objectNormal.y > .5 ? 1. : 0.; vec4 pw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        pw = instanceMatrix * pw;
      #endif
      vPW = (modelMatrix * pw).xyz;
      if (uCZ.w > 0.) { vec3 d = vPW - uCZ.xyz, a = abs(d); if (max(a.x, max(a.y, a.z)) < uCZ.w + 14.) {   /* (build 236) ON THE CUBE PLANET: up = the face this cell stands on */
        vec3 U = a.x >= a.y && a.x >= a.z ? vec3(sign(d.x), 0., 0.) : a.y >= a.z ? vec3(0., sign(d.y), 0.) : vec3(0., 0., sign(d.z));
        float nu = dot(objectNormal, U); vPT = nu > .5 ? 1. : 0.;
        if (abs(nu) < .5) { vec3 Hh = cross(U, objectNormal); vPU = vec2(dot(position, Hh), dot(position, U)) / ${(CELL * .985).toFixed(4)} + .5; }   /* a side: across, up the face */
        vPW = vec3(vPW.x + vPW.z, dot(d, U) - uCZ.w, vPW.y); } }   /* .y = the height over the face (the collars); the rest only seeds the wear */`);
    sh.fragmentShader = 'uniform float uStyle; uniform float uGT; uniform sampler2D uPJGrain; varying vec2 vPU; varying float vPT; varying vec3 vPW;\n' + PJCODE + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pjG; { vec3 pc; pjPaint(uStyle, fract(vPU), vPT, vPW, pc, pjG); diffuseColor.rgb *= pc; }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += pjG * ${PJ.glow.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'pj1'; return m;
}
function pjMatI() { // PJ MERGE: pjMat with the style read per INSTANCE (instanceColor.b = tint + 10 x (style + 1)); a colour without it falls back to uStyle
  const m = pjMat(0), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { prev(sh, r);
    sh.vertexShader = 'varying float vPSt;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vPSt = -1.;
      #ifdef USE_INSTANCING_COLOR
        if (instanceColor.b > 9.5) { vPSt = floor(instanceColor.b / 10.) - 1.; vColor.b *= (instanceColor.b - 10. * (vPSt + 1.)) / instanceColor.b; }
      #endif`);
    sh.fragmentShader = 'varying float vPSt;\n' + sh.fragmentShader.replace('pjPaint(uStyle, fract(vPU), vPT, vPW, pc, pjG);', 'pjPaint(vPSt >= 0. ? vPSt : uStyle, fract(vPU), vPT, vPW, pc, pjG);'); };
  m.customProgramCacheKey = () => 'pjI1'; return m; }
/* FLAT MAT FIX (1525, the texture pass; Colin: "the base structure that hive is sitting on, and the stairs: it's just a plain colour. There shouldn't be many
   things in the game that are just a square with no texture on it"). A builder's plain boxes (one flat MeshStandardMaterial each) become ONE draw painted
   with the city's own PJ block styles -- the SAME program as the city's merged block shards (pjMatI: an instanced mesh of 1, its style + tint in the
   instance colour), so no new shader. UVs are BOX-PROJECTED IN WORLD SPACE: one uv unit = one .5 m cell (the pj paint takes fract(uv)), so a 6 m plinth
   reads as 12 bolted cells across like the buildings beside it, and the seams run on across neighbouring boxes. Each box keeps its own shader bevel (bevTag).
   Audit: node tools/flatmat.mjs. Perf DEBUG: FLAT MAT FIX: ON / OFF (santa.flatmat, reload). */
/* (1549) Colin: "I just mean TEXTURED... a metal pole has a metal texture, a wood post has a wood texture". THREE MODES now: TEXTURED (default) = each piece's
   TRUE MATERIAL -- metal (textures/mat_metal.webp, baked by tools/mat_tex.py), concrete (ground/concrete), riveted plate (ground/plating) -- on plain
   textured MeshStandard materials that all share ONE program (only the map + colour differ), uv in world metres as before; BLOCK PAINT = the 1525-1538
   city block-cell paint; OFF = the old flat colours. santa.flatmat: 'tex' (or unset / '1') | 'block' | '0'. */
const FMF = { mode: FMF_MODE() }; FMF.on = FMF.mode !== 'off'; FMF.tex = FMF.mode === 'tex';
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), M = { tex: 'TEXTURED (real materials: metal, concrete)', block: 'BLOCK PAINT (the city block cells)', off: 'OFF (the old flat colours)' }, lb = () => b.textContent = 'FLAT MAT FIX: ' + M[FMF.mode] + ' -- reload'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FMF.mode = { tex: 'block', block: 'off', off: 'tex' }[FMF.mode]; try { localStorage.setItem('santa.flatmat', { tex: 'tex', block: 'block', off: '0' }[FMF.mode]); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
// boxes: [x0, y0, z0, x1, y1, z1] in WORLD metres (axis-aligned) -> one geometry, uv = world / .5 (CELL; a literal: the street kit calls this at load, before CELL exists) on each face's plane, each box bevel-tagged
function fmBoxGeo(boxes) { const L = [];
  for (const [x0, y0, z0, x1, y1, z1] of boxes) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); bevTag(g);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i);
      if (Math.abs(nx) > .5) U.setXY(i, z * Math.sign(-nx) / .5, y / .5); else if (Math.abs(ny) > .5) U.setXY(i, x / .5, z / .5); else U.setXY(i, x * Math.sign(N.getZ(i)) / .5, y / .5); }
    L.push(g); }
  const m = mergeGeometries(L); for (const g of L) g.dispose(); m.computeBoundingSphere(); m.userData.own = 1; return m; }
// style: a PJ style (0 bolted grey stone, 2 magenta trim band, 3 yellow painted course, 5 dark foundation, 6 pillar body, 7 vent, 8 tech, 10 hazard); tint: rgb, each <= ~3
function fmMesh(boxes, style, tint = [1, 1, 1], fam) { if (FMF.tex && fam) return fmTexMesh(fmBoxGeo(boxes), fam, style); const m = new THREE.InstancedMesh(fmBoxGeo(boxes), famMesh('pjall').material, 1); m.setMatrixAt(0, new THREE.Matrix4());
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array([tint[0], tint[1], tint[2] + 10 * (style + 1)]), 3); m.castShadow = m.receiveShadow = true; m.userData.fmf = style;
  m.computeBoundingSphere(); return m; }
// one box CENTRED on its own origin (sx x sy x sz metres): a drop-in for a scaled unit box (position / rotation / fling keep working; scale stays 1)
function fmBox(sx, sy, sz, style, tint, fam) { return fmMesh([[-sx / 2, -sy / 2, -sz / 2, sx / 2, sy / 2, sz / 2]], style, tint, fam); }
// re-tint an fmMesh (a wreck going dark), keeping its style
// any merged geometry whose uv is already in CELL units (fmUV / fmBoxGeo) -> the same painted instanced draw
function fmGeoMesh(geo, style, tint = [1, 1, 1], fam) { if (FMF.tex && fam) return fmTexMesh(geo, fam, style); const m = new THREE.InstancedMesh(geo, famMesh('pjall').material, 1); m.setMatrixAt(0, new THREE.Matrix4());
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array([tint[0], tint[1], tint[2] + 10 * (style + 1)]), 3); m.castShadow = m.receiveShadow = true; m.userData.fmf = style; m.computeBoundingSphere(); return m; }
// a pole / cone / any primitive: its 0..1 uv stretched to metres (su across, sv along), only position / normal / uv kept (so the pieces merge)
function fmUV(g, su, sv) { g = g.index ? g.toNonIndexed() : g.clone(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * su / .5, u.getY(i) * sv / .5);
  for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a); return g; }
// a CylinderGeometry / ConeGeometry (radius r, height h): the side's uv round + up in metres, the caps' (radial 0..1 over the diameter) at 2r -- groups 0 side, 1-2 caps
function fmCyl(g0, r, h) { const g = fmUV(g0, 1, 1), u = g.attributes.uv, G = g.groups.length ? g.groups : [{ start: 0, count: u.count }];
  G.forEach((q, gi) => { const su = gi ? 2 * r : 2 * Math.PI * r, sv = gi ? 2 * r : h; for (let i = q.start; i < q.start + q.count; i++) u.setXY(i, u.getX(i) * su / .5, u.getY(i) * sv / .5); }); g.clearGroups(); return g; }
function fmLocalBox(sx, sy, sz) { const g = fmBoxGeo([[-sx / 2, -sy / 2, -sz / 2, sx / 2, sy / 2, sz / 2]]); return fmUV(g, .5, .5); }   /* uv already in cells; bevel tags dropped (merges with poles) */
// (1538) the street kit is built at LOAD, before this part of the file has run: its painted pieces wait in FMDEFER until here
// (1549) TEXTURED: one MeshStandard per material family, all one program (map + colour + roughness / metalness are uniforms); a family's map is a
// clone of the shared texture (same image, one upload) with its own repeat: uv is in .5 m cells, rep = cells per tile (metal 2 m, concrete / plate 4 m)
const FMTEX = { D: { metal: { t: 'metal', rep: 4, c: 0xffffff, r: .55, m: .3 }, concrete: { t: 'cem', rep: 8, c: 0xa59cb8, r: .92, m: 0 }, concreteLid: { t: 'cem', rep: 8, c: 0xbab2cc, r: .9, m: 0 },
  plate: { t: 'plate', rep: 8, c: 0xd8d0e8, r: .5, m: .5 }, nosing: { t: 'metal', rep: 4, c: 0xffffff, lin: [2.6, 1.75, .35], r: .5, m: .2 }, dead: { t: 'metal', rep: 4, c: 0x3a3440, r: .8, m: .3 } }, M: {}, T: {} };
function fmTexMat(fam) { if (FMTEX.M[fam]) return FMTEX.M[fam]; const D = FMTEX.D[fam] || FMTEX.D.metal;
  let T = FMTEX.T[D.t + D.rep]; if (!T) { if (D.t === 'metal') T = painted('mat_metal', 1 / D.rep); /* its own load: the repeat set up front */
    else { const src = GTEX[D.t]; T = src.clone(); T.repeat.set(1 / D.rep, 1 / D.rep); /* same image (one source); flagged for upload once that image has loaded */
      const up = () => { if (src.image && src.image.width) T.needsUpdate = true; else setTimeout(up, 250); }; up(); }
    FMTEX.T[D.t + D.rep] = T; }
  const M = FMTEX.M[fam] = new THREE.MeshStandardMaterial({ map: T, color: D.c, roughness: D.r, metalness: D.m }); if (D.lin) M.color.setRGB(...D.lin); /* (a bright accent: linear, over 1) */ return M; }
function fmTexMesh(geo, fam, style) { const m = new THREE.Mesh(geo, fmTexMat(fam)); m.castShadow = m.receiveShadow = true; m.userData.fmf = style; m.userData.fmTex = fam; geo.computeBoundingSphere(); return m; }
FMREADY = true; for (const f of FMDEFER.splice(0)) { try { f(); } catch (e) { console.warn('fmdefer', e); } }
function fmTint(m, tint) { if (m.userData.fmTex) { m.material = fmTexMat(Math.max(...tint) < .3 ? 'dead' : m.userData.fmTex); return; } const a = m.instanceColor; if (!a || m.userData.fmf == null) return; a.setXYZ(0, tint[0], tint[1], tint[2] + 10 * (m.userData.fmf + 1)); a.needsUpdate = true; }
function famMesh(name) {
  if (FAM[name]) return FAM[name];
  /* the family TEMPLATES: geometry + material only (capacity 1, never in the scene); the drawn meshes are the per-chunk SHARDS (shardOf) */
  if (name === 'pjall') { const m = new THREE.InstancedMesh(KITCELL, pjMatI(), 1); m.count = 0; m.userData.by = []; return FAM[name] = m; }
  if (name.startsWith('pj')) { const m = new THREE.InstancedMesh(KITCELL, pjMat(+name.slice(2)), 1); m.count = 0; m.userData.by = []; return FAM[name] = m; }
  if (name.startsWith('crate')) { const m = new THREE.InstancedMesh(crateGeo(+name[5]), CRATEMAT, 1); m.count = 0; m.userData.by = []; return FAM[name] = m; }
  const M = kitMats(), mat = { stone: M.stone, moss: M.stoneMoss, tile: M.tile, orange: M.orange }[name] || M.stone;
  glowPatch(mat, { cells: 1 }); cellRot(mat);
  const m = new THREE.InstancedMesh(KITCELL, mat, 1); m.count = 0; m.userData.by = []; return FAM[name] = m; // 12 tris; the edges round in the look shader (bevTag), like the old bricks
}
// ---------------------------------------------------------------- GLOW ACCENTS (his, build 70: "what made Korajin look nice at evening and
// night was glowing materials... ~20% of each thing has an intentional part that glows"). glowPatch reads a material's OWN painted colour:
// what is saturated CYAN / TEAL (bright enough) or very bright MAGENTA becomes emissive -- her gem lights, the guns' light strips -- so the
// glow sits exactly on the painted details. Kit cells (instanced) also get a glowing inset slit on ~GLOW.cellP of them.
const GLOWU = { uGT: { value: 0 } };
// (build 708, his: the heroes' neon PAINT 'looks cool in game but on the title it reads a little messy'): the pink-band glow (glowPatch kP) and HERO PAINT's blotches
// scale by uHPaint -- perf LOOK HERO PAINT: OFF (default) / ON, uniforms only. Paint jobs become a CUSTOMIZE feature later.
const HPAINT = { uHPaint: { value: (() => { try { return localStorage.getItem('santa.heropaint') === '1' ? 1 : 0; } catch (e) { return 0; } })() } };
const GLOW = { cellK: 0 };
// THE BLOCK LOOK (build 86, his on 85: "so messy... everything is the same... build the crate with lines that glow"). Plain kit cells
// keep their own painted families with darker grout at each cell's edges; the glow lives on GLOW CRATES (CRATE below): real little
// crates -- body, chunky corner caps, glowing LINE geometry -- mixed into the structures as a family of their own.
const GLOWPAT = '';
// QUARTER TURNS (build 204, his: "randomize by 90 degrees the mapping of textures to those blocks -- not true randomness but various rotations"):
// every face of every painted block cell turns its texture 0 / 90 / 180 / 270 degrees, picked by a hash of the cell + the face, so a wall of the
// same painted block stops repeating. Stable (the same cell always turns the same way, through a rebuild). Applied LAST in the patch chain:
// the face uv every patch reads (map, the atlas tile, the glow edge) becomes cUv. Not on the PJ neon styles: their trim bands must run unbroken.
function cellRot(m) { if (!m || m.userData.rotP) return; m.userData.rotP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `vec2 cUv = vec2(uv);
      #ifdef USE_INSTANCING
      { vec3 cc = floor(instanceMatrix[3].xyz * 2.) + normal * 3.17; float h = fract(sin(dot(cc, vec3(12.9898, 78.233, 37.719))) * 43758.5453); float q = floor(h * 4.);
        cUv -= .5; cUv = q < 1. ? cUv : q < 2. ? vec2(-cUv.y, cUv.x) : q < 3. ? -cUv : vec2(cUv.y, -cUv.x); cUv += .5; }
      #endif
      ` + THREE.ShaderChunk.uv_vertex.replace(/\buv\b|\b\w*MAP_UV\b/g, 'cUv')).replace(/= uv;/g, '= cUv;'); };
  m.customProgramCacheKey = () => (pk ? pk.call(m) : '') + '|rot1'; }
/* (Dec 10, his, at night on 1530: "my little helper robot, his actual colour texture, not just his glowing paint, is not glowing as much as my character,
   and the enemies ... the illuminated parts should always be brighter, but they should still have a subtle illumination to the texture map as well")
   ENEMY SELF-LIT: the HEROES' own albedo self-illumination (04 HLU.uHLum: her texture x HLUM.lum, brighter at night) as a shared default for every
   enemy (their glowPatch, o.self) + the helper robot (05w), x ESL.k (perf LOOK: ENEMY SELF-LIT on / off + level). One uniform, inside the patch each of
   them already has: no new shader program per enemy (the variant changes, the count does not). Their glow keys stay brighter on top. */
const ESL = { on: (() => { try { return localStorage.getItem('santa.esl') !== '0'; } catch (e) { return true; } })(), k: (() => { try { return +localStorage.getItem('santa.eslk') || 1.25; } catch (e) { return 1.25; } })() };
const ESLU = { uELum: { get value() { return ESL.on && typeof HLU !== 'undefined' ? ESL.k * HLU.uHLum.value : 0; } } };
/* (Dec 10, his: "the VEHICLES need a subtle glow" -- the bike, the jet) VEHICLE SELF-LIT: the same term, its own switch (glowPatch o.self = 'veh'); the same shader code, so their programs are shared too */
const VSL = { on: (() => { try { return localStorage.getItem('santa.vsl') !== '0'; } catch (e) { return true; } })() };
const VESLU = { uELum: { get value() { return VSL.on && typeof HLU !== 'undefined' ? ESL.k * HLU.uHLum.value : 0; } } };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ENEMY SELF-LIT: ' + (ESL.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ESL.on = !ESL.on; try { localStorage.setItem('santa.esl', ESL.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b);
  { const v = document.createElement('button'), lv = () => v.textContent = 'VEHICLE SELF-LIT: ' + (VSL.on ? 'ON' : 'OFF'); lv(); v.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VSL.on = !VSL.on; try { localStorage.setItem('santa.vsl', VSL.on ? '1' : '0'); } catch (er) {} lv(); }); perfRow('LOOK', v); }
  if (typeof perfStep === 'function') perfStep('ENEMY SELF-LIT LEVEL (x the hero\'s)', () => ESL.k, v => { ESL.k = v; try { localStorage.setItem('santa.eslk', v); } catch (e) {} }, .05, 0, 3, v => 'x' + (+v).toFixed(2)); }, 0);
function glowPatch(m, o) {
  if (!m || m.userData.glowP) return; m.userData.glowP = 1;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  const key = `g|${o.kC || 0}|${o.vC || 0}|${o.kM || 0}|${o.vM || 0}|${o.kP || 0}|${o.cells ? 1 : 0}|${o.pulse ? 1 : 0}${o.self ? '|esl' : ''}${o.kW ? '|w' + o.kW : ''}${o.kR ? '|r' + o.kR : ''}`;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, GLOWU, o.kP ? HPAINT : {}); if (o.pulse) sh.uniforms.uGlowPulse = o.pulse; if (o.self) Object.assign(sh.uniforms, o.self === 'veh' ? VESLU : ESLU);
    if (o.cells) sh.vertexShader = 'varying vec2 vGUv; varying float vGSeed; varying float vGTop;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vGUv = uv; vGSeed = -2.; vGTop = 0.; // -2 = not a block cell (the slice's merged set pieces share the material)
      #ifdef USE_INSTANCING
        vGSeed = 0.;
      #endif`);
    sh.fragmentShader = 'uniform float uGT;' + (o.kP && !/uniform float uHPaint\b/.test(sh.fragmentShader) ? 'uniform float uHPaint;' : '') + (o.pulse ? 'uniform float uGlowPulse;' : '') + (o.cells ? 'varying vec2 vGUv; varying float vGSeed; varying float vGTop;' + GLOWPAT : '') + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${o.cells ? `vec3 gGlow = vec3(0.); if (vGSeed > -1.5) { float e = min(min(vGUv.x, 1. - vGUv.x), min(vGUv.y, 1. - vGUv.y)); diffuseColor.rgb *= .72 + .28 * smoothstep(.0, .08, e); }` : ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 s = pow(max(diffuseColor.rgb, vec3(0.)), vec3(.4545)); float mx = max(s.r, max(s.g, s.b)), mn = min(s.r, min(s.g, s.b)), sat = (mx - mn) / max(mx, 1e-3);
        float cy = smoothstep(.5, .7, sat) * smoothstep(${(o.vC || .7).toFixed(2)} - .08, ${(o.vC || .7).toFixed(2)} + .04, mx) * step(s.r, .62 * max(s.g, s.b));
        float mg = smoothstep(.5, .7, sat) * smoothstep(${(o.vM || .9).toFixed(2)} - .05, ${(o.vM || .9).toFixed(2)} + .04, mx) * step(s.g, .55 * min(s.r, s.b));
        totalEmissiveRadiance += diffuseColor.rgb * (cy * ${(o.kC || 0).toFixed(2)}${o.pulse ? ' * uGlowPulse' : ''} + mg * ${(o.kM || 0).toFixed(2)});
        ${o.kW ? `totalEmissiveRadiance += diffuseColor.rgb * smoothstep(.8, .94, mx) * (1. - smoothstep(.1, .24, sat)) * ${o.kW.toFixed(2)};   /* a WHITE key: lenses / lamps */` : ''}
        ${o.kR ? `totalEmissiveRadiance += diffuseColor.rgb * smoothstep(.55, .7, sat) * smoothstep(.55, .7, mx) * step(max(s.g, s.b), .45 * s.r) * ${o.kR.toFixed(2)};   /* a RED key: tail lights */` : ''}
        ${o.kP ? `{ float d = mx - mn, hue = d < 1e-4 ? 0. : (mx == s.r ? mod((s.g - s.b) / d, 6.) : mx == s.g ? (s.b - s.r) / d + 2. : (s.r - s.g) / d + 4.) * 60.;
          float band = smoothstep(262., 280., hue) * (1. - smoothstep(330., 342., hue)) * smoothstep(.22, .38, sat) * smoothstep(.28, .45, mx);   // pink / magenta / violet: armour, not skin
          totalEmissiveRadiance += diffuseColor.rgb * band * ${o.kP.toFixed(2)} * uHPaint; }` : ''} }
      ${o.cells ? `totalEmissiveRadiance += gGlow * ${GLOW.cellK.toFixed(2)};` : ''}`);
    if (o.self) sh.fragmentShader = 'uniform float uELum;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uELum; /* ENEMY SELF-LIT: the hero\'s albedo self-light */\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + key; }; m.needsUpdate = true;
}
/* debris / rain colour per family. (SANTA b106) the pj kit cells are WHITE: the gingerbread atlas is true colour (a tint would muddy the cookie) */
const FAMCOL = { stone: 0x5b5162, moss: 0x5f6a3c, tile: 0xb59fa3, orange: 0xe0961c, crate0: 0x6a5f7a, crate1: 0x6a5f7a, crate2: 0x6a5f7a, crate3: 0x6a5f7a, pj0: 0xffffff, pj1: 0xffffff, pj2: 0xffffff, pj3: 0xffffff, pj4: 0xffffff, pj5: 0xffffff, pj6: 0xffffff, pj7: 0xffffff, pj8: 0xffffff, pj9: 0xffffff, pj10: 0xffffff, pj11: 0xffffff, pj12: 0xffffff, pj13: 0xffffff, pj14: 0xffffff, pj15: 0xffffff };
/* (1389, his context loss firing the heavy MG into an explosion) cellsDirty() re-uploaded EVERY city shard's whole instance buffer -- measured 30 shards, 8.7 MB --
   on each call (31 call sites: every blast / melee / slam carve), so explosive rounds pushed tens of MB a second to the GPU. Every shard change already flags its
   own buffer (show / hide / face add / face free / tint); only cellPose (the drop-in pose, the centipede) wrote without a flag -- it now marks its shard in SHDIRTY,
   and cellsDirty() uploads only those. Perf PERFORMANCE: SHARD UPLOAD: CHANGED / ALL (santa.shardall). */
const SHDIRTY = new Set(), SHUP = { all: (() => { try { return localStorage.getItem('santa.shardall') === '1'; } catch (e) { return false; } })(), n: 0 };
function cellsDirty() { if (SHUP.all) { for (const M of SHARDS.values()) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; } return; }
  for (const M of SHDIRTY) { M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; SHUP.n++; } SHDIRTY.clear(); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SHARD UPLOAD: ' + (SHUP.all ? 'ALL (old: every shard on each blast, ~9 MB)' : 'CHANGED ONLY'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHUP.all = !SHUP.all; lb(); try { localStorage.setItem('santa.shardall', SHUP.all ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
const cells = new Map();        // key -> cell
const byIndex = [];             // instance index -> cell
const structs = new Map();      // structure id -> Set(key)
const key = (i, j, k) => ((i + 32768) * 4096 + j) * 65536 + (k + 32768); // +-16 km of cells
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
let nextSid = 1;
// ---------------------------------------------------------------- SELF-REBUILD: a structure left alone for REB.delay seconds has
// its missing bricks rain back down from the sky, lowest course first, each landing exactly in its old slot.
const ORIG = new Map();      // key -> the brick as the level was built
const SIDHIT = new Map();    // structure id -> clock time of its last hit
const rebuildQ = new Map();  // structure id -> bricks still to drop, lowest first
const inFlight = new Set();  // keys of bricks falling right now
const rain = [];             // { c, t }
let recording = false, clock = 0;
const ANCHSID = new Set(); // structures whose cells are held where they are: a hit takes ONE block, the rest stay
const REB = { delay: 6, rate: 22, fall: .45, height: .3 }; /* (build 456, his: 'I can see it FROZEN in the air above where it's going to land'): no more rain from 16 m -- a brick MATERIALISES in its slot (02_mega: a cyan scan shell, it grows up out of its slot) and settles .3 m */

function staticTopAt(x, z) { // top of an unbreakable box under (x, z), else 0
  let top = 0;
  for (const b of sgAt(x, z)) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) top = Math.max(top, b.max.y);
  return top;
}
function addCell(i, j, k, color, sid, fam = 'base') {
  if (recording && CURV.mask && curvMasked((i + .5) * CELL, (k + .5) * CELL)) return;   /* (2013) CURVED STREETS: no block on a bent road or its pavement */
  const K = key(i, j, k);
  if (recording) { ORIG.set(K, { i, j, k, K, color, sid, fam }); if (CUR) CUR.keys.push(K); }
  if (fam !== 'base' && !fam.startsWith('crate') && hash01((K * 7 + 13) % 1000003) < CRATE.p) fam = 'crate' + Math.floor(hash01(K % 99991) * 4); // the glow crates, mixed in
  const M = famMesh(fam), cap = fam === 'base' ? MAXCELLS : fam.startsWith('crate') ? 3000 : 14000;
  if (cells.has(K) || M.count >= cap) return;
  const x = (i + .5) * CELL, y = (j + .5) * CELL, z = (k + .5) * CELL;
  const anchored = j === 0 || ANCHSID.has(sid) || Math.abs(staticTopAt(x, z) - j * CELL) < 1e-3;   /* (build 701) ANCHSID: a floating structure held in the air */
  const c = { i, j, k, K, idx: -1, color, sid, anchored, fam, m: M };
  cells.set(K, c); showCell(c);
  if (!structs.has(sid)) structs.set(sid, new Set());
  structs.get(sid).add(K);
  if (!recording) { cullCell(c); for (const [a, b, d] of NB6) { const n = cells.get(key(i + a, j + b, k + d)); if (n) cullCell(n); } } // a rebuilt block may bury its neighbours
}
// BURIED BLOCKS (build 92, PERF: ~126k of the frame's triangles were cell faces nobody can see). A cell with a neighbour on all six sides is
// taken OUT of its instanced mesh (idx -1): it still exists -- collision, structure, blasts all read the cells map -- it is just not drawn.
// The moment a neighbour goes (removeCell), every buried neighbour is put back. Culled after the level builds and after a chunk lands.
const REMOVED = []; // cells removed since the last collapse check (build 95)
const NB6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CULL = { on: true, hidden: 0 };
function showCell(c) {
  if (c.idx >= 0) return; let M = c.m = shardOf(c); const cap = (c.fam === 'base' ? MAXCELLS : c.fam.startsWith('crate') ? 3000 : 14000) * (M.userData.fm ? 3 : 1);
  if (!M.userData.fm && M.count >= M.instanceMatrix.count && !(M = c.m = shardGrow(M, cap))) { c.m = shardOf(c); return; }
  { const x = (c.i + .5) * CELL, y = (c.j + .5) * CELL, z = (c.k + .5) * CELL, b = M.userData.box; if (!b.containsPoint(_sv.set(x, y, z))) { // the square's bounds: cell + drop-in height
      b.expandByPoint(_sv.set(x - CELL, y - CELL, z - CELL)); b.expandByPoint(_sv.set(x + CELL, y + CELL + (M.userData.face >= 0 ? 0 : SHARD.fall), z + CELL)); b.getBoundingSphere(M.boundingSphere); } }
  M.visible = true; M.userData.fallT = performance.now(); M.userData.loose = 1; /* SHARD FIT: padded for the drop-in until the sweep re-fits it */
  if (M.userData.fm) { c.idx = 0; c.fs = c.fs || [-1, -1, -1, -1, -1, -1]; if (!recording) cellFaces(c); return; }   /* BLOCK FACES: its exposed faces only (while a chunk / the level records, faced in one pass after: cellFacesKeys) */
  const idx = c.idx = M.count++; M.userData.by[idx] = c; if (M === cellMesh) byIndex[idx] = c;
  _m.makeTranslation((c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL); M.setMatrixAt(idx, _m);
  cellColor(c, _c); // kit cells: the painted look, a little value jitter (+ the PJ MERGE style)
  M.setColorAt(idx, _c); M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}
function hideCell(c) {
  if (c.idx < 0) return; if (c.fs && c.m && c.m.userData.fm) { for (let f = 0; f < 6; f++) if (c.fs[f] >= 0) faceFree(c, f); c.idx = -1; return; }
  const M = c.m || cellMesh, by = M.userData.by, last = M.count - 1;
  if (c.idx !== last) {
    const o = by[last];
    M.getMatrixAt(last, _m); M.setMatrixAt(c.idx, _m);
    M.getColorAt(last, _c); M.setColorAt(c.idx, _c);
    o.idx = c.idx; by[c.idx] = o; if (M === cellMesh) byIndex[c.idx] = o;
  }
  by[last] = undefined; if (M === cellMesh) byIndex[last] = undefined; M.count = last; c.idx = -1; if (!last) M.visible = false;
  M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}
function cullCell(c) { if (c.idx < 0) return; if (c.fs && c.m && c.m.userData.fm) { cellFaces(c); return; } if (!CULL.on) return; for (const [a, b, d] of NB6) if (!cells.has(key(c.i + a, c.j + b, c.k + d))) return; hideCell(c); }
// ---- BLOCK FACES: a cell's face slots (see BFACE)
function cellColor(c, out) { if (c.cc) out.copy(c.cc); else if (c.fam === 'base') out.setHex(c.color); else { const v = .86 + hash01(c.K % 100003) * .14; out.setRGB(v, v * (.97 + hash01(c.K % 9973) * .03), v); }
  const st = pjStyleOf(c.fam); if (st >= 0) out.b = Math.min(out.b, 9.99) + 10 * (st + 1); return out; }   /* PJ MERGE: the style rides in blue */
const _fM = new THREE.Matrix4();
function faceMat(c, f, out) { return c.pm ? out.multiplyMatrices(c.pm, FROT[f]) : out.makeTranslation((c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL).multiply(FROT[f]); }
function faceAdd(c, f) { let M = c.m = shardOf(c); /* the CURRENT shard: a cell with no face slots is not in its shard's list, so a grow never re-pointed its c.m */ if (M.count >= M.instanceMatrix.count) { const cap = (c.fam === 'base' ? MAXCELLS : 14000) * 3; const N = shardGrow(M, cap); if (!N) return; M = c.m = N; /* (this cell is not in the list yet: point it at the new shard too) */ }
  const s = M.count++; M.userData.by[s] = c; M.userData.fb[s] = f; c.fs[f] = s; M.setMatrixAt(s, faceMat(c, f, _fM)); M.setColorAt(s, cellColor(c, _c)); M.visible = true; BFACE.faces++;
  M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
function faceFree(c, f) { const M = c.m, by = M.userData.by, fb = M.userData.fb, s = c.fs[f], last = M.count - 1; if (s < 0) return;
  if (s !== last) { const o = by[last], of = fb[last]; M.getMatrixAt(last, _fM); M.setMatrixAt(s, _fM); M.getColorAt(last, _c); M.setColorAt(s, _c); by[s] = o; fb[s] = of; o.fs[of] = s; }
  by[last] = undefined; fb[last] = undefined; M.count = last; c.fs[f] = -1; BFACE.faces--; if (!last) M.visible = false; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
function cellFaces(c) { if (c.idx < 0 || !c.fs) return; for (let f = 0; f < 6; f++) { const d = NB6[f], want = !cells.has(key(c.i + d[0], c.j + d[1], c.k + d[2])); if (want && c.fs[f] < 0) faceAdd(c, f); else if (!want && c.fs[f] >= 0) faceFree(c, f); } }
/* the drop-in pose / a colour, for every slot the cell has (02 appear, 05f centipede) */
function cellPose(c, m4) { if (m4) (c.pm || (c.pm = new THREE.Matrix4())).copy(m4); else c.pm = null; if (c.idx < 0) return; if (c.m) SHDIRTY.add(c.m); if (c.fs && c.m.userData.fm) { for (let f = 0; f < 6; f++) if (c.fs[f] >= 0) c.m.setMatrixAt(c.fs[f], faceMat(c, f, _fM)); } else c.m.setMatrixAt(c.idx, m4 || _fM.makeTranslation((c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL)); }
function cellTint(c, col) { c.cc = col ? (c.cc || new THREE.Color()).copy(col) : null; if (c.idx < 0) return; const M = c.m; SHDIRTY.add(M); cellColor(c, _c); if (c.fs && M.userData.fm) { for (let f = 0; f < 6; f++) if (c.fs[f] >= 0) M.setColorAt(c.fs[f], _c); } else M.setColorAt(c.idx, _c); if (M.instanceColor) M.instanceColor.needsUpdate = true; }
/* a neighbour lost: buried -> drawn again; drawn with faces -> its face toward the hole */
function cellFacesKeys(keys) { const seen = new Set(keys); for (const K of keys) { const c = cells.get(K); if (!c || c.idx < 0 || !c.fs) continue; cellFaces(c);
    for (const d of NB6) { const nk = key(c.i + d[0], c.j + d[1], c.k + d[2]); if (seen.has(nk)) continue; seen.add(nk); const n = cells.get(nk); if (n && n.idx >= 0 && n.fs) cellFaces(n); } } }   /* + the cells round it (a finished chunk's faces pressed against this one go) */
function cellUncover(n) { if (n.idx < 0) showCell(n); else if (n.fs && n.m && n.m.userData.fm) cellFaces(n); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); let want = BFACE.on; const lb = () => b.textContent = 'BLOCK FACES: ' + (want ? 'EXPOSED (only faces nothing covers)' : 'ALL (whole boxes)') + (want !== BFACE.on ? ' (reload to apply)' : ''); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); want = !want; lb(); try { localStorage.setItem('santa.bfaces', want ? 'exposed' : 'all'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function cullKeys(keys) { for (const K of keys) { const c = cells.get(K); if (c) cullCell(c); } }
function removeCell(c) {
  hideCell(c); if (REMOVED.length < 4000) REMOVED.push([c.i, c.j, c.k]);
  cells.delete(c.K); structs.get(c.sid)?.delete(c.K);
  for (const [a, b, d] of NB6) { const n = cells.get(key(c.i + a, c.j + b, c.k + d)); if (n) cellUncover(n); } // uncovered: drawn again (BLOCK FACES: or its face toward the hole)
}
const cellAt = (x, y, z) => GF.local ? gravCellAt(x, y, z) : (cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))) || voxAt(x, y, z)); /* (build 248) || the voxel sandbox (02b) */
const jitter = (hex, amt = .07) => { _c.setHex(hex); _c.offsetHSL(rand(-.01, .01), rand(-amt, amt) * .5, rand(-amt, amt)); return _c.getHex(); };

// builders take world metres (snapped to the cell grid)
const g = x => Math.round(x / CELL);
function buildBox(x0, y0, z0, w, h, d, colorFn, { hollow = false, door = null, windows = false, roof = true, sid = 0 } = {}) {
  if (!sid) { sid = nextSid++; if (CUR) CUR.sids.push(sid); }
  const I = g(x0), J = g(y0), K = g(z0), W = g(w), H = g(h), D = g(d);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let k = 0; k < D; k++) {
    const edge = i === 0 || k === 0 || i === W - 1 || k === D - 1;
    const top = j === H - 1;
    if (hollow && !edge && !(roof && top)) continue;
    if (door && k === 0 && Math.abs(i - W / 2 + .5) < door.w / 2 && j < door.h) continue;
    if (windows && edge && !top && j % 6 >= 2 && j % 6 <= 3 && ((i % 4 === 2 && (k === 0 || k === D - 1)) || (k % 4 === 2 && (i === 0 || i === W - 1)))) continue;
    addCell(I + i, J + j, K + k, colorFn(i, j, k), sid);
  }
}
const brick = (i, j, k) => jitter(((i + k + (j & 1)) % 2) ? 0xa8513c : 0x9a4634, .06);
const concrete = () => jitter(0xb8b2a6, .05);
const wood = (i, j) => jitter(j % 2 ? 0x8a5a32 : 0x7b4f2b, .05);
const stone = () => jitter(0x8f8c86, .08);
const glassy = (i, j) => jitter(j % 4 === 0 ? 0x6b7f8f : 0xd9d2c2, .04);

const barrels = [];
const barrelGeo = new THREE.CylinderGeometry(.42, .42, 1.1, 14);
const barrelMat = new THREE.MeshStandardMaterial({ color: 0xc2311f, roughness: .55, metalness: .3 });
const barrelBand = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: .5 });
// (build 576) THE RED BARREL MODEL (05i_barrel): NEW = his destructible barrel_red, drawn INSTANCED (one draw for all) and blown into its 30 pieces;
// OLD = this cylinder + band. The group below stays every barrel's holder (b.pos = its centre); it joins the scene only for OLD (or until the model loads).
const BRL = { mode: (() => { try { return localStorage.getItem('santa.barrel') === 'old' ? 'old' : 'new'; } catch (e) { return 'new'; } })(), ready: false };
function addBarrel(x, z, y = 0) {
  const m = new THREE.Group();
  const body = new THREE.Mesh(barrelGeo, barrelMat); body.castShadow = body.receiveShadow = true; body.userData.shKeep = 1; m.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .12, 14), barrelBand); band.position.y = .2; m.add(band);
  m.position.set(x, y + .55, z); if (!(BRL.ready && BRL.mode === 'new')) scene.add(m);
  const b = { m, pos: m.position, alive: true, fuse: -1, ry: Math.random() * 6.283 }; barrels.push(b); if (CUR) CUR.barrels.push(b);
}

// ---------------------------------------------------------------- THE PLUS, N ARM: THE SPIRE (build 613, his: "a higher-up spot... every placement gets
// a height decision"). Three tiers of breakable cells on the N avenue's end, ~60-80 m out: a PILLARED DECK at 6 m (a colonnade under it: cover),
// a windowed TOWER to 12 m (its roof the SNIPER DECK, a parapet facing the hub), the SPIRE to 18 m under a NEON CROWN (the landmark you see down the
// avenue from the dais). Routes up: a cantilevered STAIR up the deck's east side, jump pads (ground -> deck edge, deck -> tower roof, roof -> spire
// top), and the walls to wall-run. Pads + the crown sit on cells: HUBDEP hides them (and drops a pad's collider) once the cells under them are gone,
// and brings them back when the blocks regrow -- nothing floats.
const HUBDEP = [], HUBPADS = [];
function hubPad(x, y, z, to) { const g = kitBuild('pad'); g.position.set(x, y, z); g.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); scene.add(g);
  const pd = { x0: x - .5, x1: x + .5, z0: z - .5, z1: z + .5, top: y + .22, to: to ? [to[0], to[1], to[2]] : null }, st = { min: new THREE.Vector3(x - .5, y, z - .5), max: new THREE.Vector3(x + .5, y + .22, z + .5), m: null, surf: 'metal' };
  SL.pads.push(pd); STATIC.push(st); (SL.hubPads || (SL.hubPads = [])).push(g);
  if (y > .1) HUBDEP.push({ g, pd, st, on: true, keys: [key(Math.floor(x / CELL), Math.floor((y - .25) / CELL), Math.floor(z / CELL)), key(Math.floor((x - .5) / CELL), Math.floor((y - .25) / CELL), Math.floor(z / CELL))] }); }
function hubDeps() { for (const D of HUBDEP) { const on = D.keys.some(K => cells.has(K)); if (on === D.on) continue; D.on = on; D.g.visible = on;
    if (D.pd) D.pd.off = !on; if (D.st) { const i = STATIC.indexOf(D.st); if (on && i < 0) STATIC.push(D.st); else if (!on && i >= 0) STATIC.splice(i, 1); } } }
let hubBuilt = false, sumpBuilt = false;
// ---------------------------------------------------------------- THE PLUS, E ARM: THE SUMP (build 616, his: "a lower spot"). The ground is one plane
// at y 0 (every system stands on it), so the pit is made the other way round: a 4 m TERRACE RIM (unbreakable ground mass, painted) rings a plaza at
// grade -- from the rim you look DOWN into it, in it you're 4 m under everyone on the rim. A glowing NEON POOL in the middle under a LIGHT COLUMN (the
// landmark down the E avenue); the avenue runs in through a TUNNEL in the rim's west side and out the east; cantilevered STAIRS down the inner walls;
// breakable cover in the plaza, a breakable parapet (gaps to shoot through) along the rim's inner lip, a conduit + reactor canister on the north wall.
function hubSump() { const X = HUB.x - HUB.pull, Z = HUB.z, x0 = 61, x1 = 95, z0 = -16, z1 = 16, i0 = 69, i1 = 87, k0 = -9, k1 = 9, H = 4;
  const box = (ax, ay, az, bx, by, bz, sid, famAt) => { for (let x = ax; x < bx - 1e-6; x += CELL) for (let y = ay; y < by - 1e-6; y += CELL) for (let z = az; z < bz - 1e-6; z += CELL) {
    const f = famAt(x - ax, y - ay, z - az); if (f) addCell(Math.floor((X + x + .01) / CELL), Math.floor((y + .01) / CELL), Math.floor((Z + z + .01) / CELL), FAMCOL[f] ?? 0x5b5162, sid, f); } };
  if (!sumpBuilt) { sumpBuilt = true; const C = 0x5a4f70, S = (ax, ay, az, bx, by, bz) => addStatic(X + (ax + bx) / 2, (ay + by) / 2, Z + (az + bz) / 2, bx - ax, by - ay, bz - az, C);
    S(x0, 0, k1, x1, H, z1); S(x0, 0, z0, x1, H, k0);                                     // the north + south banks
    S(x0, 0, k0, i0, H, -3); S(x0, 0, 3, i0, H, k1); S(x0, 3, -3, i0, H, 3);                // the west bank, its tunnel (6 x 3 m) under a roof
    S(i1, 0, k0, x1, H, -3); S(i1, 0, 3, x1, H, k1); S(i1, 3, -3, x1, H, 3);                // the east bank, the same
    // the NEON POOL (8 x 8 m, a skin on the plaza floor) + its LIGHT COLUMN (additive, unlit; it reads through the haze from the hub)
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.5, 1.7), transparent: true, opacity: .75, toneMapped: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(X + 78, .03, Z); scene.add(pool);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.2, 44, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(.15, .9, 1.1), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    col.position.set(X + 78, 22, Z); col.userData.noLook = true; scene.add(col);
    // NEON TRIMS: a cyan strip on the rim's inner lip, a magenta one at the foot of the inner walls, cyan on the tunnel mouths (unlit HDR, one merged draw each)
    { const cy = [], mg = [], strip = (L, ax, y, z, alongX, list) => { const g = new THREE.BoxGeometry(alongX ? L : .08, .07, alongX ? .08 : L); g.translate(X + ax, y, Z + z); list.push(g); };
      for (const [z, s] of [[k1 - .05, 1], [k0 + .05, -1]]) { strip(i1 - i0, (i0 + i1) / 2, H + .02, z, true, cy); strip(i1 - i0, (i0 + i1) / 2, .12, z - s * .02, true, mg); }
      for (const [x, s] of [[i0 + .05, 1], [i1 - .05, -1]]) { strip(k1 - k0, x, H + .02, 0, false, cy); strip(k1 - k0, x - s * .02, .12, 0, false, mg); }
      for (const x of [x0 - .05, i0 + .05, i1 - .05, x1 + .05]) strip(6, x, 3, 0, false, cy);
      for (const [list, c] of [[cy, new THREE.Color(.35, 2.2, 2.5)], [mg, new THREE.Color(2.4, .35, 1.9)]]) { const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.userData.noLook = true; scene.add(m); } }
    scene.add(pipeRun([[X + 71, 1.1, Z + 8.7], [X + 71, 3.1, Z + 8.7], [X + 85, 3.1, Z + 8.7], [X + 85, 1.2, Z + 8.7]], { r: .16, out: new THREE.Vector3(0, 0, -1), wall: new THREE.Vector3(0, 0, 1), gap: .3, can: [X + 71, 0, Z + 8.7] })); }
  const cover = nextSid++, kerb = nextSid++, para = nextSid++, st = nextSid++;
  // the pool's kerb (one cell, teal) and the plaza's cover: four 2 m blocks, a metre high, off the pool's corners
  box(73.5, 0, -4.5, 82.5, .5, 4.5, kerb, (x, y, z) => x < .5 || z < .5 || x > 8.4 || z > 8.4 ? 'pj4' : null);
  for (const [cx, cz, w, d] of [[71, -6.5, 2, 1], [84, 6, 2, 1], [71.5, 5, 1, 2], [84.5, -7, 1, 2]]) box(cx, 0, cz, cx + w, 1, cz + d, cover, (x, y) => y >= .5 ? 'pj3' : 'pj5');
  // the rim's inner parapet: a metre of breakable cover on the lip, a gap every 3 m (and where the stairs come up)
  for (const [ax, az, bx, bz] of [[i0, k1, i1, k1 + .5], [i0, k0 - .5, i1, k0], [i0 - .5, k0, i0, k1], [i1, k0, i1 + .5, k1]])
    box(ax, H, az, bx, H + 1, bz, para, (x, y, z) => { const t = (bx - ax > 1 ? ax + x : az + z); if (((t % 3) + 3) % 3 < .75) return null; if (bx - ax > 1 && ax + x > 76.5 && ax + x < 80.5) return null; if (Math.abs(az + z) < 3.5 && bx - ax <= 1) return null; return y >= .5 ? 'pj3' : 'pj7'; });
  // the STAIRS: eight treads down each long inner wall (north: rising east, south: rising west), each overlapping the next by a cell
  for (let k = 0; k < 8; k++) { box(70 + k, k * .5, k1 - 1.5, 71.5 + k, k * .5 + .5, k1, st, () => k % 3 === 2 ? 'pj3' : 'pj6'); box(86 - k - 1.5, k * .5, k0, 86 - k, k * .5 + .5, k0 + 1.5, st, () => k % 3 === 2 ? 'pj3' : 'pj6'); }
}
function hubSpire() { const Z = HUB.z - HUB.pull, X = HUB.x;
  const box = (x0, y0, z0, x1, y1, z1, sid, famAt) => { for (let x = x0; x < x1 - 1e-6; x += CELL) for (let y = y0; y < y1 - 1e-6; y += CELL) for (let z = z0; z < z1 - 1e-6; z += CELL) {
    const f = famAt(x - x0, y - y0, z - z0, x1 - x0, y1 - y0, z1 - z0); if (f) addCell(Math.floor((X + x + .01) / CELL), Math.floor((y + .01) / CELL), Math.floor((Z + z + .01) / CELL), FAMCOL[f] ?? 0x5b5162, sid, f); } };
  const deck = nextSid++, tower = nextSid++, spire = nextSid++, E = .26;
  // THE DECK: pillars (1 x 1 m) under a one-cell slab at 5.5-6 m, gold-trimmed edges, a low gold parapet along its hub-facing lip (gaps for the pads)
  for (const px of [-12, -6.5, -.5, 5.5, 11]) for (const pz of [62, 67.5, 73, 79]) box(px, 0, pz, px + 1, 5.5, pz + 1, deck, () => 'pj5');
  box(-12, 5.5, 62, 12, 6, 80, deck, (x, y, z, w, h, d) => x < E || z < E || x > w - E - .5 || z > d - E - .5 ? 'pj3' : 'pj7');
  box(-12, 6, 62, 12, 6.5, 62.5, deck, x => Math.abs(x - 4) < 1.5 || Math.abs(x - 20) < 1.5 ? null : 'pj3');
  // the STAIR: twelve one-cell treads up the deck's east side, each overlapping the next by a cell (a cantilevered chain off the ground and the slab)
  for (let k = 0; k < 11; k++) box(12, k * .5, 64 + k, 13.5, k * .5 + .5, 65.5 + k, deck, () => k % 3 === 2 ? 'pj3' : 'pj6');
  // THE TOWER: a hollow shell 12 x 12 m on the deck, window bands, a door to the hub; its roof (11.5-12 m) the sniper deck, a parapet on its south lip
  box(-6, 6, 68, 6, 11.5, 80, tower, (x, y, z, w, h, d) => { const edge = x < E || z < E || x > w - E - .5 || z > d - E - .5; if (!edge) return null;
    if (z < E && Math.abs(x - w / 2 + .25) < 1.5 && y < 2.5) return null;   /* the door */
    const along = z < E || z > d - E - .5 ? x : z, band = y % 3; if (band >= 1 && band < 2 && Math.floor(along / .5) % 4 >= 1 && Math.floor(along / .5) % 4 <= 2) return null;   /* windows */
    return band < .5 ? 'pj3' : 'pj1'; });
  box(-6, 11.5, 68, 6, 12, 80, tower, () => 'pj6');
  box(-6, 12, 68, 6, 12.5, 68.5, tower, x => Math.floor(x / .5) % 3 === 1 ? null : 'pj3');
  // THE SPIRE: 6 x 6 m to 18 m, teal, gold courses every 2 m, a roof slab for the crown
  box(-3, 12, 72, 3, 17.5, 78, spire, (x, y, z, w, h, d) => { const edge = x < E || z < E || x > w - E - .5 || z > d - E - .5; return edge ? (y % 2 < .5 ? 'pj3' : 'pj4') : null; });
  box(-3, 17.5, 72, 3, 18, 78, spire, () => 'pj6');
  if (hubBuilt) return; hubBuilt = true;   /* the pads + crown are made once; buildLevel re-runs only the cells */
  // AIMED pads (10_update): straight up past the next top, then across onto the spot
  hubPad(X - 8, 0, Z + 59.8, [X - 8, 6, Z + 64.5]); hubPad(X + 8, 0, Z + 59.8, [X + 8, 6, Z + 64.5]);   // ground -> the deck (through the parapet's gaps)
  hubPad(X + 9, 6, Z + 74, [X + 3.5, 12, Z + 74.5]);                                                    // the deck -> the tower roof (the sniper deck)
  hubPad(X - 4.6, 12, Z + 70, [X, 18, Z + 75]);                                                          // the roof -> the spire top, under the crown
  // (build 668, his: 'I would remove it') THE CROWN (neon rings, fins, a mast with a glow-ball tip) is gone: it looked interactive and did nothing
}
function buildLevel() {
  // clear
  cells.clear(); structs.clear(); byIndex.length = 0; for (const M of SHARDS.values()) { M.count = 0; M.userData.by.length = 0; if (M.userData.fb) M.userData.fb.length = 0; M.visible = false; M.userData.box.makeEmpty(); } nextSid = 1;
  ORIG.clear(); SIDHIT.clear(); rebuildQ.clear(); inFlight.clear(); rain.length = 0; recording = true;
  for (const b of barrels) scene.remove(b.m); barrels.length = 0;
  for (const ch of [...chunks.values()]) unloadChunk(ch); chunks.clear();
  if (HOMEW) { recording = false; if (!buildLevel.n) { buildLevel.n = 1; STATIC.length = 0; SL.pads.length = 0; } for (const G of [...golems]) removeGolem(G); cellsDirty(); return; }
  // (build 607) the old sandbox's toys (the brick house, the collapse tower, the tunnel wall, the crate stacks, the stone bridge, the office block,
  // the keep, the pillar row) are retired: THE PLUS's centre. THE DAIS: a 1 m disc of breakable cells (HUB.R) under the arrival platform -- a tiled top
  // with a gold rim, carried on a stone ring (hollow inside: blast through the floor and you drop half a metre), a half-metre step at each avenue's mouth
  { const sid = nextSid++, R = HUB.R, n = Math.ceil(R / CELL) + 2, ci = Math.floor(HUB.x / CELL), ck = Math.floor(HUB.z / CELL);
    for (let i = -n; i < n; i++) for (let k = -n; k < n; k++) { const x = (i + .5) * CELL, z = (k + .5) * CELL, r = Math.hypot(x, z);
      const mouth = Math.min(Math.abs(x), Math.abs(z)) < 1.6 && r > R && r < R + .55;   /* the steps up, where each avenue meets it */
      if (mouth) { addCell(ci + i, 0, ck + k, FAMCOL.orange, sid, 'orange'); continue; }
      if (r > R) continue; const edge = r > R - .55;
      if (r > R - 1.6) addCell(ci + i, 0, ck + k, FAMCOL.stone, sid, 'stone');
      addCell(ci + i, 1, ck + k, FAMCOL[edge ? 'orange' : 'tile'], sid, edge ? 'orange' : 'tile'); } }
  hubSpire(); hubSump();
  // SLICE 1's breakable stone (slice_arch.js SL.cells: the gate walls, the tier's upper metre, the tower's shell), one structure each
  { const sidOf = {}; for (const [i, j, k, fam, grp] of SL.cells) { const sid = sidOf[grp] || (sidOf[grp] = nextSid++); addCell(i, j, k, FAMCOL[fam], sid, fam); } }
  cubeZoneBuild(); puzzleBuild(); /* the puzzle kit's stages (05h) */ // (build 229) ?zone=cube: the cube planet's blocks (05e), recorded so they regrow
  recording = false; cullKeys([...cells.keys()]);
  cellsDirty();
  // barrels
  for (const [x, z] of [[15, -6.5], [15.8, -7.3], [-6.5, 15], [-15, 6.8], [6.8, -15.2]]) addBarrel(HUB.x + x, HUB.z + z);   /* (build 607) round the plaza */
  addBarrel(6, -27.6 + SLICE.dz, 2); // on the slice's tier
  for (const G of [...golems]) removeGolem(G);
  for (const [x, z] of GOLEM_HOME) { if (quietAt(x, z)) continue; const G = addGolem(x, z, 0); G.home = [x, z]; }
  for (const L of [...LAMPS]) if (L.home) removeLamp(L);
  for (const [x, z] of LAMP_HOME) addLamp(x, z).home = 1;
}

// ================================================================ ENDLESS WORLD
// The hand-built sandbox is HOME (chunks -1..1 each way, never unloaded). Everything else is 32 m chunks generated from a seed as he
// gets near them (one per frame, so no hitch) and unloaded once far behind; a chunk is the same every time it comes back.
const CH = { size: 32, load: 52, unload: 80, home: 3, seed: 1337 }; // (build 607) home 1 -> 3: THE PLUS hub is authored out to +-112 m; the generator fills beyond
const chunks = new Map(); // "cx,cz" -> chunk
/* (1943, Colin's procedural-gen reference: 'a bigger LANDMARK grid') LANDMARK GRID: a 5 x 5-chunk cell holds at most ONE big set piece (today: a hive sector
   -- pipe-base beacon / flyer base / walker base, hiveChunk's own kind roll), on ONE chunk near the cell's centre (seeded +-1 jitter: always the same one there).
   That chunk is built EARLY (staged, within LMG.ahead m of her, leaning along her velocity: beyond the fog, never inside view) and kept until LMG.keep m behind
   her, so a set piece never pops into view; ~2-4 exist at once. lmCell / lmSpot are the lookup to extend (districts later). Perf PERFORMANCE: LANDMARK GRID
   ON / OLD (santa.lmgrid, next load; OLD = the per-chunk hive roll) */
const LMG = { on: (() => { try { return localStorage.getItem('santa.lmgrid') !== 'OLD'; } catch (e) { return true; } })(), cell: 5, ahead: 160, keep: 200, built: [], kind: () => 'hive' };
setTimeout(() => { if (window.JAX) window.JAX.LMG = LMG; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LANDMARK GRID: ' + (LMG.on ? 'ON (one set piece per ' + LMG.cell + 'x' + LMG.cell + ' chunks, built ' + LMG.ahead + ' m ahead)' : 'OLD (per-chunk roll)') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LMG.on = !LMG.on; try { localStorage.setItem('santa.lmgrid', LMG.on ? 'ON' : 'OLD'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
function lmCell(cx, cz) { return [Math.floor(cx / LMG.cell), Math.floor(cz / LMG.cell)]; }
function lmSpot(LX, LZ) { const R = rng(LX, LZ, 9001), h = Math.floor(LMG.cell / 2), j = () => Math.floor(R() * 3) - 1; return [LX * LMG.cell + h + j(), LZ * LMG.cell + h + j()]; }
function lmIs(cx, cz) { if (!LMG.on) return false; const [LX, LZ] = lmCell(cx, cz), s = lmSpot(LX, LZ); return s[0] === cx && s[1] === cz; }
function rng(cx, cz, salt = 0) { // mulberry32 seeded by the chunk
  let a = (Math.imul(cx | 0, 73856093) ^ Math.imul(cz | 0, 19349663) ^ Math.imul(CH.seed + salt, 83492791)) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pickOf = (R, arr) => arr[Math.floor(R() * arr.length)];
const between = (R, a, b) => a + R() * (b - a);
function updateChunks() { if (HOMEW) return;
  if ((updateChunks.t = (updateChunks.t || 0) + 1) % 30 === 0) hubDeps();   /* (build 613) the hub's pads / crown follow their cells (a regrow brings them back) */
  const P = player, cs = CH.size;
  const pcx = Math.round(P.pos.x / cs), pcz = Math.round(P.pos.z / cs);
  // unload far ones
  /* (1545, the stress run's 427 / 433 ms "Chunks" frames: a jet / bike / teleport left 5-9 chunks behind and ALL unloaded in one frame, 28-90 ms each, then
     a new one built) at most ONE unload a frame, and a frame that unloaded builds nothing: a far chunk lingering a few frames costs nothing */
  const stg = typeof CHSTG !== 'undefined' && CHSTG.on && !selecting;
  if (stg && CHSTG.ug) { const t0 = performance.now(); try { do { if (CHSTG.ug.next().done) { CHSTG.ug = null; break; } } while (performance.now() - t0 < CHSTG.ms); } catch (e) { console.warn('chunk unload staged', e); CHSTG.ug = null; } return; } /* (1927) an unload in progress: its next cells */
  if (stg && CHSTG.g) { /* (1925) the chunk being built: its next stages, within the frame's budget */ const t0 = performance.now(); CHSTG.live = true;
    try { do { const r = CHSTG.g.next(); if (r.done) { CHSTG.g = null; CHSTG.ch = null; CHSTG.n++; break; } } while (performance.now() - t0 < CHSTG.ms); } catch (e) { console.warn('chunk staged', e); CHSTG.g = null; CHSTG.ch = null; try { recording = false; CUR = null; } catch (er) {} } finally { CHSTG.live = false; }
    return; }
  for (const [k, ch] of chunks) if (Math.hypot(ch.cx * cs - P.pos.x, ch.cz * cs - P.pos.z) > CH.unload && !(ch.keepT > performance.now()) && !(LMG.on && lmIs(ch.cx, ch.cz) && Math.hypot(ch.cx * cs - P.pos.x, ch.cz * cs - P.pos.z) < LMG.keep)) { /* (1938) a prebuilt chunk is held; (1943) a landmark is kept to LMG.keep m */ const t0 = performance.now(); if (stg) { chunks.delete(k); CHSTG.ug = unloadChunkG(ch); try { do { if (CHSTG.ug.next().done) { CHSTG.ug = null; break; } } while (performance.now() - t0 < CHSTG.ms); } catch (e) { CHSTG.ug = null; } return; } unloadChunk(ch); chunks.delete(k); if (typeof GENT !== 'undefined') { GENT.unl.push([Math.round(performance.now()), k, Math.round(performance.now() - t0)]); if (GENT.unl.length > 40) GENT.unl.shift(); } return; }
  // load the nearest missing one
  let best = null, bd = 1e9; const la = stg ? Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 40) * cs : 0, hv = Math.hypot(P.vel.x, P.vel.z) || 1, ax = P.pos.x + P.vel.x / hv * la, az = P.pos.z + P.vel.z / hv * la; /* (1925) LOOK-AHEAD: at speed the pick leans toward where she is going */
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const cx = pcx + dx, cz = pcz + dz;
    if (hubStrip(cx, cz)) continue;   /* (build 619) only the plus's cross is authored */
    if (typeof FRX !== 'undefined' && FRX.on && frxSkip(cx, cz)) continue;   /* (lane G, 12n FRACTURE) the lot is the houses' */
       /* (12h TERRITORY) only the map's plus is generated */
    if (chunks.has(cx + ',' + cz)) continue;
    const d = Math.hypot(cx * cs - P.pos.x, cz * cs - P.pos.z), dl = Math.hypot(cx * cs - ax, cz * cs - az);
    if (d < CH.load && dl < bd) { bd = dl; best = [cx, cz]; }
  }
  if (LMG.on && !(best && bd < cs)) { /* (1943) a landmark ahead, built early (unless the ground under her is missing) */ const [LX, LZ] = lmCell(pcx, pcz); let lb = null, ld = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const sp = lmSpot(LX + a, LZ + b); if ((chunks.has(sp[0] + ',' + sp[1]) || hubStrip(sp[0], sp[1]))) continue; const d = Math.hypot(sp[0] * cs - P.pos.x, sp[1] * cs - P.pos.z), dl = Math.hypot(sp[0] * cs - ax, sp[1] * cs - az);
      if (d < LMG.ahead && dl < ld) { ld = dl; lb = sp; } }
    if (lb) { best = lb; LMG.built.push([Math.round(performance.now()), lb[0] + ',' + lb[1], Math.round(Math.hypot(lb[0] * cs - P.pos.x, lb[1] * cs - P.pos.z))]); if (LMG.built.length > 40) LMG.built.shift(); } }
  if (best) { if (stg) { CHSTG.g = genChunkG(best[0], best[1]); const t0 = performance.now(); CHSTG.live = true; try { do { const r = CHSTG.g.next(); if (r.done) { CHSTG.g = null; CHSTG.n++; break; } CHSTG.ch = r.value === 1 ? chunks.get(best[0] + ',' + best[1]) : null; } while (performance.now() - t0 < CHSTG.ms); } catch (e) { console.warn('chunk staged', e); CHSTG.g = null; try { recording = false; CUR = null; } catch (er) {} } finally { CHSTG.live = false; } }
    else genChunk(best[0], best[1]); }
}
function unloadChunk(ch) { const g = unloadChunkG(ch); while (!g.next().done); }
/* (2003, his: "skate fast through the city and then settle ... things are loading loading loading and then some things are never unloading") CHUNK FREE: a hive
   sector's hubs / beacon / walker base + plinth / flyer base, a chunk's sky blocks, jet pickups and loot left their GEOMETRIES + TEXTURES on the GPU when the chunk
   unloaded (scene.remove only): headless, 75 s at 25 m/s, +180 geometries / +34 textures over a fresh load at the stop. Now, at the end of each unload, the
   top-level objects it removed that one of those builders made give back every geometry / texture no object still in the scene uses -- and never one made at
   module load (the shared kit tables: HWG.box & co. keep their GPU copy, no re-upload churn). Perf PERFORMANCE: CHUNK FREE. */
const CFREE = { on: (() => { try { return localStorage.getItem('santa.cfree') !== '0'; } catch (e) { return true; } })(), g0: 0, t0: 0, geo: 0, tex: 0, by: /addJetPickup|lootDrop/ };
function chunkFree(before) { const gone = []; for (const o of before) if (!o.parent && CFREE.by.test(o.userData._by || '')) gone.push(o); if (!gone.length) return;
  const G = new Set(), T = new Set(), mt = m => { for (const k of ['map', 'emissiveMap', 'normalMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k] && m[k].isTexture) T.add(m[k]); };
  for (const r of gone) r.traverse(o => { if (o.isSkinnedMesh) return; if (o.geometry && o.geometry.id > CFREE.g0) G.add(o.geometry); for (const m of [].concat(o.material || [])) if (m) mt(m); });
  for (const t of [...T]) if (t.id <= CFREE.t0) T.delete(t); if (!G.size && !T.size) return;
  scene.traverse(o => { if (o.geometry) G.delete(o.geometry); for (const m of [].concat(o.material || [])) if (m) for (const k of ['map', 'emissiveMap', 'normalMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) T.delete(m[k]); });
  for (const g of G) { g.dispose(); CFREE.geo++; } for (const t of T) { t.dispose(); CFREE.tex++; } }
setTimeout(() => { if (window.JAX) window.JAX.CFREE = CFREE; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CHUNK FREE: ' + (CFREE.on ? 'ON (unloaded hive / sky / pickup pieces give back their GPU geometry + textures: ' + CFREE.geo + ' / ' + CFREE.tex + ' so far)' : 'OFF'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CFREE.on = !CFREE.on; l(); try { localStorage.setItem('santa.cfree', CFREE.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
/* (1927) CHUNK UNLOAD STAGED: the cells come out in batches of 150 a step (his 28-90 ms unload frames); in play updateChunks advances it within CHSTG.ms */
function* unloadChunkG(ch) { if (typeof CHSTG !== 'undefined' && CHSTG.g && CHSTG.ch === ch) { CHSTG.g = null; CHSTG.ch = null; try { recording = false; CUR = null; } catch (e) {} } /* (1925) a chunk unloaded mid-build: its build stops */ try { gbUnload(ch); } catch (e) {} /* GUN BEACONS (05k) */ try { grUnload(ch); } catch (e) {} /* (968) its grind rails (07c) */
  { let n = 0; for (const K of ch.keys) { const c = cells.get(K); if (c) removeCell(c); ORIG.delete(K); inFlight.delete(K); if (++n % 150 === 0) yield 1; } }
  REMOVED.length = 0; // (an unloaded chunk is not a collapse)
  const frBefore = CFREE.on ? new Set(scene.children) : null;   /* (2003) CHUNK FREE: what this unload takes out of the scene (no yield from here to the end) */
  for (const sid of ch.sids) { structs.delete(sid); SIDHIT.delete(sid); rebuildQ.delete(sid); }
  for (const b of ch.statics) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); staticGroup.remove(b.m); b.m.geometry.dispose(); b.m.material.map?.dispose(); b.m.material.dispose(); }
  for (const b of ch.barrels) { b.alive = false; scene.remove(b.m); const i = barrels.indexOf(b); if (i >= 0) barrels.splice(i, 1); }
  for (const G of ch.golems) removeGolem(G);
  for (const J of ch.pickups) { scene.remove(J.m); scene.remove(J.ring); try { skelFree(J.m); } catch (e) {} /* (2007) its skinned jetpack's BONE TEXTURE (an 8x8 data texture each: +36 after one run) */ const i = jetPickups.indexOf(J); if (i >= 0) jetPickups.splice(i, 1); }
  for (const m of ch.decor) { scene.remove(m); m.geometry?.dispose(); }
  if (ch.lot) glotSet(ch.lot[0], ch.lot[1], 0); // (build 332) its painted lot goes with it
  
  for (const st of ch.hw || []) { const i = STATIC.indexOf(st); if (i >= 0) STATIC.splice(i, 1); } // (build 166) the skyway colliders
  for (const L of ch.lamps || []) removeLamp(L);
  if (frBefore) try { chunkFree(frBefore); } catch (e) { console.warn('chunk free', e); }
  cellsDirty();
}

// ground patches give each theme its own floor (sand, asphalt, dirt, moss)
function patchTex(base, specks) {
  const t = canvasTex(256, 256, (g2, w, h) => {
    g2.fillStyle = base; g2.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g2.fillStyle = pickOf(Math.random, specks); const sz = rand(1, 5); g2.globalAlpha = rand(.2, .6); g2.fillRect(rand(0, w), rand(0, h), sz, sz * rand(.4, 1.3)); }
    g2.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t;
}
const PATCH = {
  sand: new THREE.MeshStandardMaterial({ map: patchTex('#c9b07a', ['#b39a62', '#ddc48e', '#a88d58']), roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ map: patchTex('#55534f', ['#45433f', '#6a6762', '#3a3835']), roughness: .95 }),
  dirt: new THREE.MeshStandardMaterial({ map: patchTex('#7a6244', ['#6a5338', '#8c7350', '#5c4830']), roughness: 1 }),
  moss: new THREE.MeshStandardMaterial({ map: patchTex('#4f6e38', ['#3f5c2c', '#5f8044', '#6b7a3a']), roughness: 1 }),
  paving: new THREE.MeshStandardMaterial({ map: patchTex('#8f8a80', ['#7c776e', '#a39e94', '#6e6a62']), roughness: .95 }),
};
for (const k in PATCH) { const m = PATCH[k]; m.userData.gk = k; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
function groundPatch(x, z, w, d, mat, R) { // (build 332) the lot is painted by the ground shader now: write it into GLOT (same R() draws as the old octagon, so a chunk is unchanged)
  for (let i = 0; i < 10; i++) R();
  const cs = CH.size, cx = Math.round(x / cs), cz = Math.round(z / cs); glotSet(cx, cz, GLOTK[mat.userData.gk] || 1, w / 2, d / 2); if (CUR) CUR.lot = [cx, cz];
}

// ---------------- palettes for the new pieces
const plaster = () => jitter(pickOf(Math.random, [0xd8cdb4, 0xcfc2a4]), .04);
const roofTile = (i, j, k) => jitter((i + k) % 2 ? 0x8c3b2a : 0x7a3224, .05);
const sandstone = (i, j) => jitter(j % 2 ? 0xc9a36a : 0xbd955c, .05);
const leaf = () => jitter(pickOf(Math.random, [0x4c7a32, 0x5a8a3a, 0x3f6a2a]), .08);
const bark = () => jitter(0x5e4128, .06);
const sandbag = () => jitter(0xb8a275, .07);
const steelC = () => jitter(0x7d8288, .05);
const rust = () => jitter(0x8a4a2a, .08);
const containerCol = hex => (i, j, k) => jitter((i + k) % 2 ? hex : new THREE.Color(hex).multiplyScalar(.82).getHex(), .03);
const C2 = CELL; // shorthand: one cell in metres
function cellSphere(cx, cy, cz, r, colorFn, sid, squash = 1) {
  const I0 = g(cx - r), I1 = g(cx + r), J0 = Math.max(0, g(cy - r * squash)), J1 = g(cy + r * squash), K0 = g(cz - r), K1 = g(cz + r);
  for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) for (let k = K0; k <= K1; k++) {
    const dx = (i + .5) * C2 - cx, dy = ((j + .5) * C2 - cy) / squash, dz = (k + .5) * C2 - cz;
    if (dx * dx + dy * dy + dz * dz <= r * r) addCell(i, j, k, colorFn(i, j, k), sid);
  }
}
function newSid() { const sid = nextSid++; CUR.sids.push(sid); return sid; }

// ---------------- the pieces (x, z = the centre of an 8 m slot; R = the chunk's seeded random)

// ---------------------------------------------------------------- GROUND SCATTER (build 426, his: "people who design environments well: the ground, the
// SCATTER, the plants..."): four instanced meshes round her -- RUBBLE pebbles, SCRAP bits, cyber-grass TUFTS, glowing CRYSTAL clusters -- placed on a
// 2 m world grid by hash (the same spot always gets the same thing) and thinned / thickened by the ground's own fields (gmac): pebbles + scrap
// gather on paths' scuffed borders and in dust, tufts along patch / path edges, crystals in rare clusters. Never on lots, pads, streets, blocks or
// statics. Rebuilt only when she has moved 4 m (a few hundred hash checks), faded out by distance (22..30 m). 4 draws, no shadows, no lights.
// Follows GROUND VARIETY ON / OFF.
const GSCAT = { R: 30, RB: 35, step: 2, at: null, max: { peb: 740, scrap: 230, tuft: 900 }, n: {},
  /* (build 534, his: "they just POP in... can we have them FADE in -- GROWING out of the ground... put it on a slider, or AUTO") every piece GROWS out of the ground in the vertex shader:
     a distance band (fully up inside R-9, sunk at R-1, a little overshoot on the way) + density thinning (a per-piece priority aGsP: the smallest first, the far ones before the
     near); placement reaches RB = R+5 so nothing is ever added where it shows. DENSITY: AUTO / 100 / 75 / 50 / 25 / OFF (perf panel), eased slowly -- the ground breathes.
     AUTO rides RES AUTO's controller (10_update dresTick): the scatter sheds BEFORE the resolution drops, and the resolution comes back first */
  modes: ['AUTO', 1, .75, .5, .25, 0], mode: 'AUTO', autoK: 1, den: 0, U: { uGsP: { value: new THREE.Vector3() }, uGsR: { value: 30 }, uGsD: { value: 0 } } };
try { const v = localStorage.getItem('santa.gscat2'); if (v !== null) GSCAT.mode = v === 'AUTO' ? 'AUTO' : +v; } catch (e) {}
const f32 = Math.fround;
function gHashJS(x, y) { let a = f32(x * .1031), b = f32(y * .1031), c = f32(x * .1031); a -= Math.floor(a); b -= Math.floor(b); c -= Math.floor(c);   /* the shader's gHash in float32, so the pads agree */
  const d = f32(f32(f32(a * f32(b + 33.33)) + f32(b * f32(c + 33.33))) + f32(c * f32(a + 33.33))); a = f32(a + d); b = f32(b + d); c = f32(c + d);
  const r = f32(f32(a + b) * c); return r - Math.floor(r); }
function gHome(x, z) { const cx = Math.floor(x / 8), cz = Math.floor(z / 8), h = gHashJS(cx, cz); if (h >= .3) return false;   /* on a home pad? */
  const hs = gHashJS(cx + 17.3, cz + 17.3), qx = x - cx * 8 - 4, qz = z - cz * 8 - 4, hx = h < .2 ? 2.5 + Math.floor(hs * 2) * .5 : 2, hz = h < .2 ? 2.5 + Math.floor((hs * 7 % 1) * 2) * .5 : 2;
  return Math.abs(qx) < hx + .3 && Math.abs(qz) < hz + .3; }
function gLotAt(x, z) { const cs = 32, cx = Math.round(x / cs), cz = Math.round(z / cs), N = GLOT.N, i = (((cx % N) + N) % N + (((cz % N) + N) % N) * N) * 4, k = GLOT.data[i];
  if (!k) return 0; const lx = x - cx * cs, lz = z - cz * cs, e = Math.min(16 - Math.abs(lx), 16 - Math.abs(lz));
  if (e < 7.5) return -1;   /* the street / apron band of a generated chunk */
  return (Math.abs(lx) < GLOT.data[i + 1] / 255 * 16 + .5 && Math.abs(lz) < GLOT.data[i + 2] / 255 * 16 + .5 && k <= 2) ? -1 : k; }
/* a clump of snow with a few dry stalks through it (Dec 24; it was a spiky teal tuft, and neon crystals stood between them) */
function tuftGeo() { const put = (g, a, b) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) C.push(...(P.getY(i) > .3 ? b : a)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  const heap = new THREE.SphereGeometry(.34, 7, 2, 0, 6.2832, 0, 1.57); heap.scale(1, .34, .8); const L = [put(heap, [.72, .82, 1.02], [.72, .82, 1.02])];
  for (let i = 0; i < 4; i++) { const h = .3 + (i % 3) * .1, g = new THREE.ConeGeometry(.026, h, 3, 1, true); g.translate(0, h / 2, 0); g.rotateZ((i - 1.5) * .3); g.rotateY(i * 1.7); g.translate(Math.cos(i * 2.4) * .07, .06, Math.sin(i * 2.4) * .07); L.push(put(g, [1.15, .66, .3], [1.5, 1.05, .6])); }
  const g = mergeGeometries(L); g.computeVertexNormals(); return g; }
function gScatMk() { if (GSCAT.mk) return; GSCAT.mk = 1; const ms = [];
  const peb = new THREE.IcosahedronGeometry(1, 0); peb.scale(1, .55, 1);
  const scrap = new THREE.BoxGeometry(1, .12, .35);
  const tuft = tuftGeo();
  const M = { peb: new THREE.MeshStandardMaterial({ color: 0x8a7f9e, roughness: .8, flatShading: true }),
    scrap: new THREE.MeshStandardMaterial({ color: 0x6a4a52, roughness: .55, metalness: .6, flatShading: true }),
    tuft: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: .9, flatShading: true }) };
  GSCAT.M = M;
  for (const k in M) { const prev = M[k].onBeforeCompile; M[k].onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, GSCAT.U);
      sh.vertexShader = 'attribute float aGsP; uniform vec3 uGsP; uniform float uGsR, uGsD;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip = instanceMatrix[3].xyz; float d = length(ip.xz - uGsP.xz), kd = 1. - smoothstep(uGsR - 9., uGsR - 1., d);   /* GROW: the distance band */
        float den = uGsD * (1.12 - .3 * d / uGsR), kp = 1. - smoothstep(den - .07, den + .01, aGsP);   /* thinning: the smallest + farthest pieces go first */
        float k = clamp(kd * kp, 0., 1.), ko = k * (1. + .22 * sin(3.14159 * k));   /* a little overshoot as it rises */
        transformed *= max(ko, 1e-4); transformed.y -= (1. - k) * .3; }`); };
    M[k].customProgramCacheKey = () => 'gsgrow1' + k; }
  for (const [k, g] of [['peb', peb], ['scrap', scrap], ['tuft', tuft]]) { g.setAttribute('aGsP', new THREE.InstancedBufferAttribute(new Float32Array(GSCAT.max[k]), 1));
    const m = new THREE.InstancedMesh(g, M[k], GSCAT.max[k]); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.name = 'gscat_' + k;
    if (k !== 'peb') m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(GSCAT.max[k] * 3), 3);
    if (typeof wsCutPatch === 'function') wsCutPatch(M[k]); scene.add(m); GSCAT[k] = m; } }
const _gsO = new THREE.Object3D(), _gsC = new THREE.Color();
function gscatBuild(px, pz) { gScatMk(); const S = GSCAT, st = S.step, R = S.RB, n = { peb: 0, scrap: 0, tuft: 0 };
  const put = (k, x, y, z, s, sy, ry, rx = 0, col = null, pr = .5) => { if (n[k] >= S.max[k]) return; _gsO.position.set(x, y, z); _gsO.rotation.set(rx, ry, 0); _gsO.scale.set(s, sy, s); _gsO.updateMatrix(); S[k].setMatrixAt(n[k], _gsO.matrix); if (col) S[k].setColorAt(n[k], col); S[k].geometry.attributes.aGsP.array[n[k]] = pr; n[k]++; };
  const blocked = (x, z) => gHome(x, z) || (typeof arnFloor === 'function' && arnFloor(x, z, 1) !== null) /* (05y) none on the arena's pitch */ || cells.has(key(Math.floor(x / CELL), 0, Math.floor(z / CELL))) || STATIC.some(b => b.min.y < .6 && x > b.min.x - .2 && x < b.max.x + .2 && z > b.min.z - .2 && z < b.max.z + .2)
    || STREETS.some(S2 => S2.pts.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 7));
  const x0 = Math.floor((px - R) / st) * st, z0 = Math.floor((pz - R) / st) * st;
  for (let gx = x0; gx <= px + R; gx += st) for (let gz = z0; gz <= pz + R; gz += st) {
    const h1 = hash01(gx * 1.37 + gz * 7.91), h2 = hash01(gx * 3.11 - gz * 1.73 + 9.2), x = gx + h1 * st, z = gz + h2 * st, d = Math.hypot(x - px, z - pz); if (d > R) continue;
    const fade = 1;   /* (build 534) the distance fade lives in the shader now (it grows) */
    const lot = gLotAt(x, z); if (lot < 0) continue;
    const g = gmac(x, z, 1), gw = Math.hypot(gmac(x + .5, z, 1) - gmac(x - .5, z, 1), gmac(x, z + .5, 1) - gmac(x, z - .5, 1)), dm = Math.abs(g - .5) / Math.max(gw, .004), onPath = gw > .004 && dm < 1.2, border = gw > .004 && dm > 1.2 && dm < 3.2;
    const dust = Math.max(0, Math.min(1, (gmac(x, z, 3) - .7) / .14)), zone = gmac(x, z, 0), h3 = hash01(gx * 5.3 + gz * 2.9 + 1.7), h4 = hash01(gx * 0.71 + gz * 4.3 + 3.3);
    if (onPath && h3 > .25) continue;   /* a path stays mostly clear */
    if (blocked(x, z)) continue;
    const pPeb = .1 + (border ? .4 : 0) + dust * .3 + (lot === 3 ? .3 : 0), pScrap = .015 + (border ? .08 : 0) + (lot === 1 ? .1 : 0), pTuft = lot === 1 ? 0 : .08 + (border ? .3 : 0) + (dust > .05 && dust < .6 ? .35 : 0) + (lot === 4 ? .25 : 0);
    if (h3 < pPeb) for (let q = 0, c = 1 + Math.floor(h4 * 3); q < c; q++) { const a = (h4 * 9 + q * 2.1) * 6.28, r = q * .35, hs = hash01(gx + gz * 3 + q), s = (.1 + hs * .22) * fade; put('peb', x + Math.cos(a) * r, s * .25, z + Math.sin(a) * r, s, s, a, 0, null, .5 * hash01(gx * 7 + q) + .5 * (1 - hs)); }
    if (h4 < pScrap) { _gsC.setHSL(.95 + h1 * .1, .3, .42 + h2 * .18); const s = (.35 + h2 * .4) * fade; put('scrap', x + .6, .04, z - .4, s, s, h1 * 6.28, (h3 - .5) * .3, _gsC, .3 + .5 * h3); }
    const h5 = hash01(gx * 2.17 + gz * 0.37 + 5.5);
    if (h5 < pTuft) for (let q = 0, c = 1 + Math.floor(hash01(gx - gz + 2.2) * 3); q < c; q++) { const a = (h5 * 17 + q * 2.4) * 6.28, r = .3 + q * .4, s = (.7 + hash01(gx * 2 + q) * .7) * fade;
      _gsC.setScalar(.88 + h2 * .14); put('tuft', x + Math.cos(a) * r, 0, z + Math.sin(a) * r, s, s * (.8 + h2 * .6), a, 0, _gsC, .15 + .6 * hash01(gx * 3 + gz + q * 5) + (q ? .2 : 0)); } }
  for (const k in n) { S[k].count = n[k]; S[k].instanceMatrix.needsUpdate = true; if (S[k].instanceColor) S[k].instanceColor.needsUpdate = true; S[k].geometry.attributes.aGsP.needsUpdate = true; } S.n = n; S.at = [px, pz]; }
function gscatSync() { const on = GVAR.on && GPAINT.on; if (!GSCAT.mk && !on) return; gScatMk(); if (on) GSCAT.at = null; }
function gscatTarget() { return !(GVAR.on && GPAINT.on) ? 0 : GSCAT.mode === 'AUTO' ? GSCAT.autoK : GSCAT.mode; }
/* (build 534) AUTO, called from RES AUTO's controller: shed a step of scatter before the resolution drops (true = handled); grow back only once the resolution is full */
function gscatShed() { if (GSCAT.mode !== 'AUTO' || GSCAT.autoK <= 0 || !(GVAR.on && GPAINT.on)) return false; GSCAT.autoK = Math.max(0, +(GSCAT.autoK - .25).toFixed(2)); return true; }
function gscatGrow() { if (GSCAT.mode === 'AUTO' && GSCAT.autoK < 1) GSCAT.autoK = Math.min(1, +(GSCAT.autoK + .25).toFixed(2)); }
if (!HOMEW) setInterval(() => { if (!GSCAT.mk || typeof player === 'undefined') return; const tg = gscatTarget(); GSCAT.den += (tg - GSCAT.den) * .06;   /* ~1.5 s to settle: the ground breathes */
  if (Math.abs(tg - GSCAT.den) < .002) GSCAT.den = tg; GSCAT.U.uGsD.value = GSCAT.den * 1.05; GSCAT.U.uGsP.value.copy(player.pos); GSCAT.U.uGsR.value = GSCAT.R;
  const vis = GSCAT.den > .004 && ground.visible; for (const k of ['peb', 'scrap', 'tuft']) GSCAT[k].visible = vis; if (gscatSet.lbl) gscatSet.lbl(); }, 50);
function gscatSet(m) { GSCAT.mode = m; try { localStorage.setItem('santa.gscat2', String(m)); } catch (e) {} if (gscatSet.lbl) gscatSet.lbl(); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button');
  gscatSet.lbl = () => { const t = 'GROUND SCATTER ' + (GSCAT.mode === 'AUTO' ? 'AUTO ' + Math.round(GSCAT.autoK * 100) + '%' : GSCAT.mode ? Math.round(GSCAT.mode * 100) + '%' : 'OFF'); if (b.textContent !== t) b.textContent = t; }; gscatSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = GSCAT.modes; gscatSet(M[(M.indexOf(GSCAT.mode) + 1) % M.length]); }); row.appendChild(b); }, 0);
if (!HOMEW) setInterval(() => { if (!GVAR.on || !GPAINT.on || typeof player === 'undefined' || !ground.visible) return; const P = player.pos; if (Math.abs(P.y) > 40) return;
  if (!GSCAT.at || Math.hypot(P.x - GSCAT.at[0], P.z - GSCAT.at[1]) > 4) { gscatSync(); gscatBuild(P.x, P.z); } }, 250);
