// ================================================================ SNOWC ON EVERYTHING (lane C, Santa Slays; his, Dec 17: "make it look like a snowy world on top of
// the city we built: snowy buildings, snow in the air, mountains in the background"). No new geometry: ONE patch to three's shared shader chunks, so every lit
// MeshStandard surface in the game (city blocks, the kit buildings, streets, props, the ground) takes a WORLD-UP SNOWC MASK in its own draw:
//   * CAPS: a face turned up (world normal . up past SNOWC.cap) goes snow-white -- roofs, ledges, block tops, sills, the tops of crates and barrels; a slope
//     gets less, a wall none. The edge is broken by world-space noise so a cap reads drifted, not cut.
//   * DRIFTS: at street level (below SNOWC.groundY) the cover is patchy instead -- big wind-blown drifts (two noise octaves) with the ground between.
//   * Snow is matte (roughness up, metalness down); emissive is left alone, so neon strips and lit windows still glow through it.
// Skinned meshes (the heroes, the elves, the snowmen) never take it, nor anything a character carries (snowcSweep marks those materials NOSNOW).
// The constants are baked into the chunk at load (no uniforms: the patch reaches materials it never sees). Perf LOOK: SNOWC ON / OFF (santa.snow), reload.
// This part must sit right after 00_core in PARTS.txt: the chunks are patched before any program compiles.
/* (the look, Dec 24) the numbers a LOOK preset may change live: plain Float32Arrays, because three clones a material's uniforms but keeps a typed array by reference, so every material reads these same ones.
   p = [frost on open ground, drift from, drift to, packed on the roads], c = the snow's colour + how calm it is (0 = drifts, slush and ruts as they were, 1 = one even blanket) */
const SNOWU = { p: null, c: null };
const SNOWC = { on: (() => { try { return localStorage.getItem('santa.snow') !== '0'; } catch (e) { return true; } })(),
  cap: [.42, .78],        /* world-up of the face: no snow below the first, full cover past the second */
  edge: .32,              /* how far the noise breaks the cap edge (in up units) */
  groundY: .45, groundBand: .9, /* below groundY = street level: drifts, faded in over groundBand metres */
  drift: [.38, .62], driftScale: .16, /* drift coverage: noise thresholds (lower = more snow) and the drift size (1 / m) */
  col: [.92, .95, 1.0],    /* snow albedo (linear): a cold white; the night's lavender + the neon tint it */
  lift: .05,              /* a faint moonlit glow on the snow (emissive), so it still reads white in the dark streets */
  frost: .42,             /* the open ground (the grid plaza): this much frost everywhere, + the drifts */
  packed: .5,             /* the roads: packed snow this thick, + slush */
  glint: .012,            /* share of snow texels (4 cm cells) that sparkle */
  rough: .78, sweep: 3000, marked: 0 };
if (SNOWC.on) { const C = THREE.ShaderChunk, f = v => (+v).toFixed(4);
  SNOWU.p = new Float32Array([SNOWC.frost, SNOWC.drift[0], SNOWC.drift[1], SNOWC.packed]); SNOWU.c = new Float32Array([...SNOWC.col, 0]);
  for (const k of ['standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, { uSnP: { value: SNOWU.p }, uSnC: { value: SNOWU.c } });
  /* declarations: both stages (STANDARD = MeshStandard / MeshPhysical only) */
  C.common += `
#ifdef STANDARD
varying vec3 vSnW; varying float vSnK; uniform highp vec4 uSnP, uSnC;
float snH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float snN(vec2 p) { vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q);
  return mix(mix(snH(i), snH(i + vec2(1., 0.)), q.x), mix(snH(i + vec2(0., 1.)), snH(i + vec2(1., 1.)), q.x), q.y); }
#endif
`;
  /* vertex: the world position (batched / instanced included) and whether this draw takes snow at all */
  C.project_vertex += `
#ifdef STANDARD
{ vec4 snP = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    snP = batchingMatrix * snP;
  #endif
  #ifdef USE_INSTANCING
    snP = instanceMatrix * snP;
  #endif
  vSnW = (modelMatrix * snP).xyz; vSnK = 1.0;
  #if defined(USE_SKINNING) || defined(NOSNOW)
    vSnK = 0.0;
  #endif
}
#endif
`;
  /* fragment: after the normal is final (normal maps included), before the lights read diffuseColor / roughness */
  C.normal_fragment_maps += `
#ifdef STANDARD
float snS0 = 0.0; vec3 snC0 = vec3(0.0); float snGl0 = 0.0, snUp0 = 0.0;
vec3 snWN = vSnK > .5 ? normalize((vec4(normal, 0.0) * viewMatrix).xyz) : vec3(0.0);
if (vSnK > .5 && snWN.y > ${f(SNOWC.cap[0] - SNOWC.edge * .5)}) {   /* (b196, cost) walls + undersides can't hold snow: they skip all of it (no noise) */
  float snA = snN(vSnW.xz * 2.1);   /* (b196) one octave (was two) */
  float snCap = smoothstep(${f(SNOWC.cap[0])}, ${f(SNOWC.cap[1])}, snWN.y + (snA - .5) * ${f(SNOWC.edge)});
  float snG = 1.0 - smoothstep(${f(SNOWC.groundY)}, ${f(SNOWC.groundY + SNOWC.groundBand)}, vSnW.y);
  float snD = snG > .001 ? snN(vSnW.xz * ${f(SNOWC.driftScale)} + snA * 1.6) * .75 + snA * .25 : 0.0;   /* (b196) one noise, warped by snA (was a nested pair), and only at street level */
  float snS = snCap * mix(1.0, smoothstep(uSnP.y, uSnP.z, snD), snG);
  vec3 snC = uSnC.rgb * (.94 + .12 * snA); float snGl = 1.0;
  #ifdef SNOW_GROUND
    snS = max(snS, snCap * min(1., uSnP.x + .22 * snA));   /* the open ground: a FROST film everywhere, the drifts heaped on it */
    snC = mix(mix(vec3(.74, .8, .96), snC, uSnC.a * .7), snC, smoothstep(.45, .8, snS));
  #endif
  #ifdef SNOW_STREET
    float snSl = smoothstep(.5, .74, snN(vSnW.xz * .3 + 3.1) * .7 + snA * .3);   /* PACKED snow on the roads, with dark slush where the traffic churned it */
    snS = max(snS * .55, snCap * min(1., uSnP.w + .18 * snA)); snSl *= 1. - .75 * uSnC.a; snC = mix(vec3(.66, .68, .82) * mix(vec3(1.), uSnC.rgb, uSnC.a), vec3(.3, .3, .42), snSl) * (.92 + .16 * snA); snGl = .25;
    #ifdef SNOW_RUTS
    { float rx = vSU.x * SNOW_RUTS, wob = (snN(vec2(vSU.y * 4.2, 1.7)) - .5) * .3, ln = SNOW_RUTS * .25;   /* the road's own across / along (vSU: x 0..1 across, y in 6 m): two tyre RUTS per lane; the painted look (uSnC.a = 1) makes them the thin tracks of sled runners with a raised edge */ float ro = mix(.8, .4, uSnC.a), sf = fwidth(rx) * uSnC.a;
      float dr = min(min(abs(rx - ln + ro + wob), abs(rx - ln - ro + wob)), min(abs(rx - 3. * ln + ro + wob), abs(rx - 3. * ln - ro + wob)));
      float rut = (1. - smoothstep(mix(.16, .05, uSnC.a), mix(.34, .12, uSnC.a) + sf, dr)) * snCap, ridge = uSnC.a * smoothstep(.1, .16, dr) * (1. - smoothstep(.18, .3, dr)) * snCap, kerb = (1. - smoothstep(.35, 1.2, min(rx, SNOW_RUTS - rx) + (snA - .5) * .4)) * snCap;   /* + snow heaped along the kerbs */
      snC = mix(snC, mix(vec3(.2, .2, .3), vec3(.24, .26, .5), uSnC.a), rut * .8); snC = mix(snC, vec3(.8, .84, 1.), ridge * .6); snS = max(snS, rut * .8); snC = mix(snC, mix(vec3(.86, .89, 1.), uSnC.rgb, uSnC.a), kerb); snS = max(snS, kerb); }
    #endif
  #endif
  snS0 = snS; snC0 = snC; snGl0 = snGl; snUp0 = snWN.y;   /* applied in lights_physical_fragment, AFTER every later paint (the grid warp's dark board on the roads ...) */
  roughnessFactor = mix(roughnessFactor, ${f(SNOWC.rough)}, snS); metalnessFactor = mix(metalnessFactor, 0.0, snS);
}
#endif
`;
  /* the snow goes on LAST, just before the lights read the material: whatever paint ran after the normals (03b's neon board darkens the roads to near-black)
     is snowed over; emissive added there (his grid lines, the neon lanes) still glows through */
  C.lights_physical_fragment = `
#ifdef STANDARD
if (snS0 > .001) { diffuseColor.rgb = mix(diffuseColor.rgb, snC0, snS0);
  totalEmissiveRadiance += vec3(.80, .86, 1.0) * ${f(SNOWC.lift)} * snS0;
  totalEmissiveRadiance += vec3(.9, .95, 1.0) * step(${f(1 - SNOWC.glint)}, snH(floor(vSnW.xz * 23.) + floor(vSnW.y * 23.) * 7.1)) * smoothstep(.6, .9, snS0) * snUp0 * .5 * snGl0; }   /* sparkles */
#endif
` + C.lights_physical_fragment; }
/* what a character carries (a gun on a hand mount, the milk jug, a hat prop) is not snowed on: every few seconds, any scene root holding a skinned mesh has its
   other meshes' materials marked NOSNOW (a define: one recompile each, once) */
function snowcSweep() { if (!SNOWC.on || typeof scene === 'undefined') return;
  for (const R of scene.children) { let sk = false; R.traverse(o => { if (o.isSkinnedMesh) sk = true; }); if (!sk) continue;
    R.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.isMeshStandardMaterial || (m.defines && 'NOSNOW' in m.defines)) continue; m.defines = Object.assign({}, m.defines, { NOSNOW: '' }); m.needsUpdate = true; SNOWC.marked++; } }); } }
/* the GROUND + the ROADS take their own snow (defines on their materials, set once each; a road material made later is caught by the next sweep) */
function snowcMark() { if (!SNOWC.on) return; const mk = (m, k) => { if (!m || !m.isMeshStandardMaterial || (m.defines && k in m.defines)) return; m.defines = Object.assign({}, m.defines, { [k]: '' }); m.needsUpdate = true; SNOWC.marked++; };
  try { mk(ground.material, 'SNOW_GROUND'); } catch (e) {}
  try { for (const k in STREETM) { const R = STREETM[k].road; mk(R, 'SNOW_STREET'); mk(STREETM[k].flat, 'SNOW_STREET');
    if (R && R.defines && !('SNOW_RUTS' in R.defines) && +k > 0) { R.defines.SNOW_RUTS = (+k).toFixed(2); R.needsUpdate = true; } } } catch (e) {} }   /* the road material knows its width (STREETM's key): its ruts sit in its lanes */
setTimeout(snowcMark, 0); setInterval(() => { snowcMark(); snowcSweep(); }, SNOWC.sweep);
setTimeout(() => { if (window.JAX) window.JAX.SNOWC = SNOWC; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SNOWC: ' + (SNOWC.on ? 'ON (caps on every up face, drifts on the street)' : 'OFF') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNOWC.on = !SNOWC.on; l(); try { localStorage.setItem('santa.snow', SNOWC.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
