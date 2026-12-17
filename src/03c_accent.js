// ---------------------------------------------------------------- THE ACCENT LAYER (build 466, his: "our player looks SO good with these paint splats and the
// parts of her that glow... I don't want to just splat it everywhere, but little bits of buildings, pads, enemies, the ground: certain things need
// general OVERLAYS. You could have a certain SET you pull from... accent glows, parts dim, parts glowing"). ONE shader chunk chained onto a family's
// material (zero extra draws). A 1K atlas of 16 stencils (tools/accent_atlas.py -> textures/accent_atlas.webp: R = 12 painted patches / drips / daubs /
// chevrons / stripes / panel number / paint ring, G = 4 glow marks: ring, strip, panel lights, corner bracket). On each fragment's dominant plane
// (world space for the city, OBJECT space for enemies so the paint rides on them) a hashed grid picks at most ONE splat per cell, rotated / scaled /
// jittered: one atlas read (textureGrad, derivatives taken before the branch). RESTRAINT: a big cluster noise leaves plain zones plain, walls take
// more than tops, the bottom ~3 m (bases) more than high up. Most splats are albedo paint (her pale pink / cyan / magenta / gold); a few per family
// are EMISSIVE marks that pulse softly and brighten at night / DREAM, kept under the bloom threshold.
// ACCENT[family] = { d: density, s: splat cell (m), g: glow share, p: pulse, cols: 4 paint colours, gc: glow colour, obj: object space }.
// Perf panel: ACCENTS ON / OFF, ACCENT DENSITY x0.5 / x1 / x1.5.
const ACCENT = {
  block: { d: .5, s: 1.5, g: .14, p: .3, cols: [0xf5b6d2, 0x8fe9ff, 0xff4fae, 0xffc45e], gc: 0x3fe6ff },
  pj:    { d: .42, s: 1.6, g: .18, p: .3, cols: [0xf5b6d2, 0xd7c8ff, 0xff4fae, 0x8fe9ff], gc: 0xff52c8 },
  set:   { d: .55, s: 1.2, g: .16, p: .35, cols: [0xf5b6d2, 0x8fe9ff, 0xffc45e, 0xff4fae], gc: 0x3fe6ff },
  /* (build 470) enemies: OBJECT space (the paint rides on them, sized in world metres), denser, more glow -- her look on the other side */
  robot: { d: .75, s: .55, g: .28, p: .45, cols: [0xf5b6d2, 0xff4fae, 0x8fe9ff, 0xffc45e], gc: 0x3fe6ff, obj: 1 },
  wasp:  { d: .7, s: .32, g: .3, p: .55, cols: [0xf5b6d2, 0xffc45e, 0xff4fae, 0xd7c8ff], gc: 0xff52c8, obj: 1 },
  flyer: { d: .7, s: .45, g: .3, p: .5, cols: [0xf5b6d2, 0x8fe9ff, 0xff4fae, 0xffc45e], gc: 0x3fe6ff, obj: 1 },
  centi: { d: .6, s: .38, g: .25, p: .5, cols: [0xf5b6d2, 0xff4fae, 0xffc45e, 0x8fe9ff], gc: 0xff52c8, obj: 1 },
  hive:  { d: .65, s: .7, g: .3, p: .5, cols: [0xf5b6d2, 0xffc45e, 0xff4fae, 0x8fe9ff], gc: 0xffb03a },
  /* props + pads: sparse, mostly paint */
  prop:  { d: .55, s: .6, g: .12, p: .3, cols: [0xf5b6d2, 0x8fe9ff, 0xffc45e, 0xff4fae], gc: 0x3fe6ff, obj: 1 },
  crate: { d: .5, s: .6, g: .15, p: .3, cols: [0xf5b6d2, 0x8fe9ff, 0xffc45e, 0xff4fae], gc: 0x3fe6ff },   /* instanced cells: world space, or every crate would wear the same splat */
  /* (build 472) the GROUND, very sparse: the odd faded paint daub, chevron or stencilled number on the floor, and a rare glowing floor ring / panel light */
  ground: { d: .14, s: 2.4, g: .3, p: .35, cols: [0xf5b6d2, 0x8fe9ff, 0xffc45e, 0xd7c8ff], gc: 0x3fe6ff, gk: .7 },
  walk:   { d: .14, s: 1.6, g: .2, p: .3, cols: [0xf5b6d2, 0x8fe9ff, 0xffc45e, 0xff4fae], gc: 0xff52c8, gk: .7 },
  pad:   { d: .6, s: .8, g: .3, p: .4, cols: [0xf5b6d2, 0x8fe9ff, 0xff4fae, 0xffc45e], gc: 0x3fe6ff, obj: 1 },
};
const ACC = { on: true, k: 1, ks: [.5, 1, 1.5] }; try { ACC.on = localStorage.getItem('santa.acc') !== '0'; const k = +localStorage.getItem('santa.acck'); if (ACC.ks.includes(k)) ACC.k = k; } catch (e) {}
const ACCTEX = new THREE.TextureLoader().load('./textures/accent_atlas.webp'); ACCTEX.anisotropy = 4;   /* masks: linear (no sRGB) */
const ACCU = { uAcOn: { value: ACC.on ? 1 : 0 }, uAcK: { value: ACC.k }, uAcN: { value: 0 }, uAcTex: { value: ACCTEX } };
const ACCVS = `
  { vec4 acP = vec4(transformed, 1.); vec3 acNo = objectNormal;
    #ifdef USE_INSTANCING
      acP = instanceMatrix * acP; acNo = mat3(instanceMatrix) * acNo;
    #endif
    vAcW = uAc0.w < 0. ? transformed * length(modelMatrix[0].xyz) : (modelMatrix * acP).xyz;   /* object space: the paint rides on it, in world metres */ vAcN = uAc0.w < 0. ? objectNormal : mat3(modelMatrix) * acNo; }`;
const ACCFS = `
  vec3 acGlow = vec3(0.);
  if (uAcOn > .5) { vec3 an = abs(normalize(vAcN)); vec2 q; float ax;
    if (an.y > an.x && an.y > an.z) { q = vAcW.xz; ax = 1.; } else if (an.x > an.z) { q = vAcW.zy; ax = 2.; } else { q = vAcW.xy; ax = 3.; }
    float S = uAc1.x; vec2 qs = q / S, qx = dFdx(qs), qy = dFdy(qs), c = floor(qs), f = qs - c;
    float h = acH(c + ax * 17.31), h2 = acH(c + 3.7 + ax), h3 = acH(c + 9.1 - ax), h4 = acH(c * 1.7 + 5.5), h5 = acH(c * 2.3 - 1.9);
    float obj = step(uAc0.w, -.5), clus = acN(qs * .27 + ax * 3.1) * .7 + acN(qs * .61 - ax) * .3; clus = mix(clus, .45 + clus * .5, obj);   /* a small body is not left all-plain by one cluster */
    float wallK = 1. - smoothstep(.6, .95, an.y) * .8, baseK = 1. + 1.3 * (1. - smoothstep(.3, 2.8, vAcW.y)) * (1. - obj);
    float want = uAc0.x * uAcK * smoothstep(.38, .72, clus) * wallK * baseK;
    if (h < want) { bool g = h2 < uAc0.y; float idx = g ? 12. + floor(h3 * 4.) : floor(h3 * 12.), a = h4 * 6.2832, sc = .72 + h5 * .45;
      mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); vec2 u = R * ((f - .5 - (vec2(h3, h4) - .5) * .22) / sc) + .5;
      if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec2 cell = vec2(mod(idx, 4.), 3. - floor(idx / 4.));
        vec2 adx = R * qx / (sc * 4.), ady = R * qy / (sc * 4.); vec4 t = textureLod(uAcTex, (cell + u) / 4., max(.5 * log2(max(dot(adx, adx), dot(ady, ady)) * 1048576.), 0.));   /* (build 487) explicit mip, like the ground */
        if (g) { float pu = 1. - uAc0.z + uAc0.z * (.5 + .5 * sin(uAcT * 2.2 + h * 40.)); acGlow = uAcG * t.g * pu * (.35 + .65 * uAcN);
          diffuseColor.rgb = mix(diffuseColor.rgb, uAcG * .35, t.g * .7); }
        else { vec3 pc = h5 < .45 ? uAcC0 : h5 < .7 ? uAcC1 : h5 < .88 ? uAcC2 : uAcC3; float L = dot(diffuseColor.rgb, vec3(.3, .55, .15));
          diffuseColor.rgb = mix(diffuseColor.rgb, pc * (.55 + .7 * clamp(L * 1.6, 0., 1.)), t.r * .88); } } } }
  totalEmissiveRadiance += acGlow;
`;
const ACCHEAD = `uniform float uAcOn, uAcK, uAcN, uAcT; uniform sampler2D uAcTex; uniform vec4 uAc0, uAc1; uniform vec3 uAcC0, uAcC1, uAcC2, uAcC3, uAcG; varying vec3 vAcW; varying vec3 vAcN;
float acH(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float acN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acH(i), acH(i + vec2(1., 0.)), f.x), mix(acH(i + vec2(0., 1.)), acH(i + 1.), f.x), f.y); }
`;
function accentPatch(m, fam) { const A = ACCENT[fam]; if (!A || !m || !m.isMaterial || m.userData.acP || m.userData.noAccent || m.isShaderMaterial || m.isMeshBasicMaterial) return; m.userData.acP = fam;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, C = A.cols.map(c => new THREE.Color(c));
  const U = { uAc0: { value: new THREE.Vector4(A.d, A.g, A.p, A.obj ? -1 : 1) }, uAc1: { value: new THREE.Vector4(A.s, 0, 0, 0) }, uAcG: { value: new THREE.Color(A.gc).multiplyScalar(A.gk || .9) },
    uAcC0: { value: C[0] }, uAcC1: { value: C[1] }, uAcC2: { value: C[2] }, uAcC3: { value: C[3] } };
  m.userData.acU = U;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r);
    if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <emissivemap_fragment>') < 0) return;
    Object.assign(sh.uniforms, ACCU, U); sh.uniforms.uAcT = GLOWU.uGT;
    sh.vertexShader = 'uniform vec4 uAc0; varying vec3 vAcW; varying vec3 vAcN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + ACCVS);
    sh.fragmentShader = ACCHEAD + sh.fragmentShader.replace('#include <emissivemap_fragment>', ACCFS + '\n#include <emissivemap_fragment>'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|ac1'; }; m.needsUpdate = true; }
// which families get it (build 1: the city's blocks + the set pieces). A sweep, like the warp's: before the warm-up, then every second for new ones.
function accentSweep(all) { accentPatch(cellMat, 'block');
  for (const b of STATIC) if (b.m && b.m.material && !b.hw) accentPatch(b.m.material, 'block');   /* (build 533) the unbreakable static pieces too */
  for (const k in FAM) { const M = FAM[k]; if (!M || !M.material) continue; for (const m of [].concat(M.material)) accentPatch(m, k.startsWith('pj') ? 'pj' : k.startsWith('crate') ? null : 'block'); }
  SL.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh) for (const m of [].concat(o.material)) accentPatch(m, 'set'); });
  ground.material.userData.noAccent = 1;   /* (build 481) NEVER the ground: its program already binds ~14 textures (paint 5, warp 4, gi 2, env, map) + the shadow maps -- one more broke the 16-unit limit on iPhones, the program failed to link and the ground VANISHED (build 477: flat navy + the warp sheet's full lattice) */
  for (const w in STREETM) accentPatch(STREETM[w].walk, 'walk');
  if (!all) return;   /* the later parts (04 enemies, 05 props / hive / centipede) are not declared yet at load: reading them would be a TDZ blank page */
  /* (build 470) the enemies (every kind sits in golems), the hives, the props, the sky pads */
  const deep = (root, fam) => root && root.traverse && root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) accentPatch(m, fam); });
  if (typeof golems !== 'undefined') for (const G of golems) { if (!G) continue;   /* (no once-flag: a mech's skin can arrive later; each material is guarded instead) */
    if (G.centi) { if (typeof cenShellMat !== 'undefined') accentPatch(cenShellMat, 'centi'); continue; }
    deep(G.m || (G.flyer && (G.flyer.root || G.flyer.g)) || (G.robot && G.robot.root), G.wasp ? 'wasp' : G.flyer ? 'flyer' : 'robot'); }
  if (typeof HVM !== 'undefined') for (const k in HVM) accentPatch(HVM[k], 'hive');
  if (typeof barrelMat !== 'undefined') { accentPatch(barrelMat, 'prop'); for (const m of CRATEMAT) accentPatch(m, 'crate'); }
  if (typeof SKYM !== 'undefined') for (const k in SKYM) accentPatch(SKYM[k], 'pad'); }
accentSweep(false); setTimeout(() => accentSweep(true), 0); setInterval(() => accentSweep(true), 1000);
setInterval(() => { ACCU.uAcN.value = Math.max(TIME.f, TIME.e * .6); }, 200);
function accSet(on, k) { if (on !== undefined) ACC.on = on; if (k !== undefined) ACC.k = k; ACCU.uAcOn.value = ACC.on ? 1 : 0; ACCU.uAcK.value = ACC.k;
  try { localStorage.setItem('santa.acc', ACC.on ? '1' : '0'); localStorage.setItem('santa.acck', ACC.k); } catch (e) {} if (accSet.lbl) accSet.lbl(); }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), d = document.createElement('button');
  accSet.lbl = () => { b.textContent = 'ACCENTS ' + (ACC.on ? 'ON' : 'OFF'); d.textContent = 'ACCENT DENSITY x' + ACC.k; }; accSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); accSet(!ACC.on); });
  d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); accSet(undefined, ACC.ks[(ACC.ks.indexOf(ACC.k) + 1) % ACC.ks.length]); });
  row.appendChild(b); row.appendChild(d); }, 0);
if (window.JAX) window.JAX.acc = { ACCENT, ACC, accSet, accentPatch };
