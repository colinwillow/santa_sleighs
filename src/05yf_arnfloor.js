// ---------------------------------------------------------------- ARENA FLOOR DETAIL (Colin, Dec 12: "those surface detail painting things from Hazard City ... the little
// things, pink and blue, ground details ... put some stuff like that into the ball arena, the ground is just kind of plain"). The city's family is THE ACCENT LAYER (03c:
// textures/accent_atlas.webp, 4 x 4 stencils -- R = 12 painted patches / drips / daubs / chevrons / stripes / panel numbers / paint rings, G = 4 glow marks: ring, strip,
// panel lights, corner bracket -- in her pale pink / cyan / magenta / gold). Here they are DECALS laid flat on the breakable pitch (05y ABK), ONE instanced draw:
//   * scattered painted stencils (clustered, plain zones left plain), a few glowing marks, small cyan / pink SEAM LIGHTS on the 2 m tile seams, wear scuffs;
//   * painted PITCH MARKINGS under the neon lines (05y pitchLines): a worn paint band under the halfway line, a painted ring under the centre circle, the goal boxes
//     outlined + faintly hatched, each half in its team colour (cyan left, pink right), and a glowing centre mark.
// They FOLLOW THE CUBES: a 120 x 64 float texture of the column tops (ABK.h, re-uploaded while columns move) is read per fragment -- over a broken / sunken / rising
// cube the decal is cut away exactly, and comes back when the column clicks home. Muted by day (paint, not light), the glow marks lift at night; kept low in alpha
// so the ball + the players still pop. Own block: does not touch 05y. +1 draw. Perf LOOK: ARENA FLOOR DETAIL ON / OFF (santa.arenafd). Debug: JAX.arenafd.
const AFD = { on: (() => { try { return localStorage.getItem('santa.arenafd') !== '0'; } catch (e) { return true; } })(), mesh: null, tex: null, n: 0, seed: 7, dirtyT: 0 };
function afdRnd(s) { let x = s >>> 0; return () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function afdBuild() { if (AFD.mesh || typeof ABK === 'undefined' || typeof ARN === 'undefined' || !ARN.built) return;
  const HX = ABK.HX, HZ = ABK.HZ, R = afdRnd(AFD.seed), L = [];   /* each: x, z, rot, sx, sz, kind, cell, alpha, r, g, b, glow */
  const CY = [.55, .9, 1.], PK = [1., .45, .78], PALE = [.96, .72, .84], GOLD = [1., .78, .37], team = x => x < 0 ? CY : PK;
  const add = (x, z, rot, sx, sz, kind, cell, a, c, glow = 0) => L.push([x, z, rot, sx, sz, kind, cell, a, c[0], c[1], c[2], glow]);
  /* PITCH MARKINGS (painted, under the neon lines: halfway x = 0, the centre circle r 7, the spot, goal boxes |x| 24..30 / |z| <= 10) */
  add(-.0, 0, 0, .7, HZ * 2 - 1.6, 1, 0, .34, PALE);                                             /* the halfway band */
  add(0, 0, 0, 16.6, 16.6, 2, 0, .3, PALE);                                                       /* the centre ring (r ~7, a worn band) */
  add(0, 0, 0, 3.4, 3.4, 0, 12, .55, GOLD, 1);                                                    /* the centre mark: a glow ring */
  for (const s of [-1, 1]) { const c = team(s);
    add(s * 24, 0, 0, .55, 20.4, 1, 0, .32, c); add(s * 27, -10, Math.PI / 2, .55, 6.4, 1, 0, .32, c); add(s * 27, 10, Math.PI / 2, .55, 6.4, 1, 0, .32, c);   /* the box outline */
    add(s * 27, 0, 0, 6, 20, 3, 0, .1, c);                                                        /* its faint hatch */
    add(s * 21.5, 0, s > 0 ? Math.PI : 0, 2.6, 2.6, 0, 7, .4, c);                                 /* a big painted chevron pointing at the goal */
    for (const z of [-6.5, 6.5]) add(s * 26.8, z, 0, 1.2, 1.2, 0, 13, .5, c, 1); }                /* glow strips at the box mouth */
  /* SCATTER: clustered stencils (a coarse noise leaves plain zones plain), mostly paint, some glow; off the centre circle + the box lines */
  const clump = (x, z) => .5 + .25 * Math.sin(x * .21 + 1.3) * Math.cos(z * .27 - .4) + .25 * Math.sin((x + z) * .11 + 2.1);
  let tries = 0; while (L.length < 140 && tries++ < 4000) { const x = (R() * 2 - 1) * (HX - 1.5), z = (R() * 2 - 1) * (HZ - 1.5);
    if (R() > clump(x, z) * 1.15) continue; if (Math.abs(Math.hypot(x, z) - 7) < 1.2 || Math.abs(x) < .9) continue; if (Math.abs(Math.abs(x) - 24) < .9 && Math.abs(z) < 11) continue;
    const glow = R() < .16, cell = glow ? 12 + Math.floor(R() * 4) : Math.floor(R() * 12), s = glow ? .7 + R() * .7 : .9 + R() * 1.4;
    const c = glow ? (R() < .5 ? CY : PK) : [PALE, CY, PK, GOLD][Math.floor(R() * 4)];
    add(x, z, R() * 6.2832, s, s, 0, cell, glow ? .55 : .26 + R() * .2, x * (c === CY ? 1 : -1) < 0 && R() < .5 ? team(x) : c, glow ? 1 : 0); }
  /* SEAM LIGHTS: short glow strips on the 2 m tile seams, in the half's colour */
  for (let k = 0; k < 34; k++) { const ax = R() < .5, x = ax ? Math.round((R() * 2 - 1) * (HX - 2) / 2) * 2 : (R() * 2 - 1) * (HX - 2), z = ax ? (R() * 2 - 1) * (HZ - 2) : Math.round((R() * 2 - 1) * (HZ - 2) / 2) * 2;
    if (Math.abs(x) < 1 && Math.abs(z) < 8) continue; add(x, z, ax ? 0 : Math.PI / 2, .5, 1.1 + R() * .9, 4, 0, .5, team(x), 1); }
  /* WEAR: dark soft scuffs */
  for (let k = 0; k < 26; k++) add((R() * 2 - 1) * (HX - 2), (R() * 2 - 1) * (HZ - 2), R() * 6.28, 1.2 + R() * 2.2, .7 + R() * 1.4, 5, 0, .22, [.05, .04, .08]);
  const n = L.length, pl = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), g = new THREE.InstancedBufferGeometry(); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4);
  L.forEach((q, i) => { A.set([q[0], q[1], q[2], q[3]], i * 4); B.set([q[4], q[5], q[6], q[7]], i * 4); C.set([q[8], q[9], q[10], q[11]], i * 4); });
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = n;
  const H = new THREE.DataTexture(new Float32Array(ABK.NI * ABK.NJ), ABK.NJ, ABK.NI, THREE.RedFormat, THREE.FloatType); H.needsUpdate = true; AFD.tex = H;
  const U = { uAt: { value: typeof ACCTEX !== 'undefined' ? ACCTEX : null }, uH: { value: H }, uHOn: { value: 1 }, uO: { value: new THREE.Vector4(ARN.c.x, ARN.c.z, ABK.HX, ABK.HZ) }, uG: { value: new THREE.Vector3(ABK.S, ABK.NI, ABK.NJ) }, uN: { value: 0 }, uT: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iA, iB, iC; uniform vec4 uO; varying vec2 vUv, vW; varying vec4 vB, vC;
      void main() { vUv = uv; vB = iB; vC = iC; vec2 l = position.xz * vec2(iA.w, iB.x); float c = cos(iA.z), s = sin(iA.z); vec2 w = uO.xy + iA.xy + vec2(c * l.x - s * l.y, s * l.x + c * l.y); vW = w;
        gl_Position = projectionMatrix * viewMatrix * vec4(w.x, .012, w.y, 1.); }`,
    fragmentShader: `uniform sampler2D uAt, uH; uniform float uHOn, uN, uT; uniform vec4 uO; uniform vec3 uG; varying vec2 vUv, vW; varying vec4 vB, vC;
      float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        /* the cube under this fragment: gone / sunk / rising -> no paint here */
        vec2 q = (vW - uO.xy + uO.zw) / uG.x; if (q.x < 0. || q.y < 0. || q.x >= uG.y || q.y >= uG.z) discard;
        if (uHOn > .5) { float h = texture2D(uH, (vec2(floor(q.y), floor(q.x)) + .5) / vec2(uG.z, uG.y)).r; if (abs(h) > .01) discard; }
        float k = vB.y, a = 0., gl = vC.w; vec2 u = vUv; float wear = vn(vW * 2.3) * .6 + vn(vW * 7.) * .4;
        if (k < .5) { float cell = vB.z; vec2 cc = vec2(mod(cell, 4.), 3. - floor(cell / 4.)); vec4 t = texture2D(uAt, (cc + u) / 4.); a = cell >= 12. ? t.g : t.r; }
        else if (k < 1.5) { float d = abs(u.x - .5) * 2.; a = 1. - smoothstep(.55, .95, d + (wear - .5) * .35); }                     /* a worn painted stripe */
        else if (k < 2.5) { float r = length(u - .5) * 2.; a = 1. - smoothstep(.04, .075, abs(r - .86) + (wear - .5) * .03); }      /* a worn painted ring */
        else if (k < 3.5) { float st = fract((vW.x + vW.y) * .9); a = smoothstep(.0, .08, st) * (1. - smoothstep(.32, .4, st)); a *= smoothstep(0., .04, min(min(u.x, 1. - u.x), min(u.y, 1. - u.y))); }   /* hatch */
        else if (k < 4.5) { vec2 d = abs(u - .5) * 2.; a = (1. - smoothstep(.35, .9, d.x)) * (1. - smoothstep(.75, 1., d.y)) * (.75 + .25 * sin(uT * 2.4 + vW.x * .7 + vW.y)); }   /* a seam light */
        else { float r = length((u - .5) * 2.); a = (1. - smoothstep(.2, 1., r)) * vn(vW * 3.1); }                                  /* a scuff */
        a *= vB.w * (k < 4.5 && k > .5 ? (.75 + .5 * wear) : 1.); if (a < .01) discard;
        vec3 col = vC.rgb;
        if (gl > .5) { col *= (.5 + 1.1 * uN); gl_FragColor = vec4(col * a, 0.); }                                                  /* glow: additive, lifts at night */
        else { col *= mix(.62, .42, uN); gl_FragColor = vec4(col * a, a); } }` });                                                     /* paint: muted, a touch darker at night */
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 1; me.userData.noLook = 1; me.visible = false; scene.add(me); AFD.mesh = me; AFD.n = n; AFD.U = U; }
function afdTick(dt) { const want = AFD.on && typeof ARN !== 'undefined' && ARN.on && ARN.built && !selecting;
  if (!want) { if (AFD.mesh) AFD.mesh.visible = false; return; } if (!AFD.mesh) { afdBuild(); if (!AFD.mesh) return; }
  AFD.mesh.visible = true; AFD.U.uN.value = typeof TIME !== 'undefined' ? TIME.f : 0; AFD.U.uT.value += dt; AFD.U.uO.value.set(ARN.c.x, ARN.c.z, ABK.HX, ABK.HZ);
  const live = !!(ABK.on && ABK.h); AFD.U.uHOn.value = live ? 1 : 0; if (!live) return;
  if (ABK.h.length !== AFD.tex.image.data.length) { AFD.tex.dispose(); AFD.tex = new THREE.DataTexture(new Float32Array(ABK.h.length), ABK.NJ, ABK.NI, THREE.RedFormat, THREE.FloatType); AFD.U.uH.value = AFD.tex; AFD.U.uG.value.set(ABK.S, ABK.NI, ABK.NJ); AFD.dirtyT = 0; }   /* ARENA CUBE SIZE changed the grid */
  if (ABK.act.size || (AFD.dirtyT -= dt) <= 0) { AFD.tex.image.data.set(ABK.h); AFD.tex.needsUpdate = true; AFD.dirtyT = .5; } }   /* while columns move (+ a slow refresh) */   /* while columns move (+ a slow refresh) */
update = (up => function (dt) { const r = up.apply(this, arguments); try { afdTick(dt); } catch (e) { if (!AFD.err) { AFD.err = 1; console.warn('arena floor detail', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.arenafd = AFD; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ARENA FLOOR DETAIL: ' + (AFD.on ? 'ON (painted stencils, seam lights, painted pitch markings; +1 draw)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AFD.on = !AFD.on; try { localStorage.setItem('santa.arenafd', AFD.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
// ---------------------------------------------------------------- VERT TEXTURE (Colin, Dec 13: "the curved vert walls look plain and under-textured -- a painted texture to
// match the floor: panel seams, bolts, scuffs + grind marks where the ball / skates hit, faint hazard / number stencils, subtle colour variation"). The bowl's own
// material (05y arnBowlPatch, NOT edited: wrapped here) gets one more layer on its SOLID pixels only (below the glass lip + the top band -- the 1823 square grid,
// its rims and impact ripples are untouched): his hand-painted deck PLATING (textures/ground/plating.webp, 1K, rivets + cyan seams -- the city ground's own GTEX.plate,
// already loaded: no new texture) on the bowl's swept UVs (3 m plates, the panel grid), taken as a value / tint detail so the arena's colours stay; GRIND MARKS
// (streaky dark scrapes with bright edges, thickest low on the curve where the ball + the skates ride); soft SCUFFS; and sparse faint STENCILS from the accent
// atlas (numbers / chevrons / hazard stripes, her pale pink + cyan). One branch on a uniform: no draws, no new program per switch. Perf LOOK: VERT TEXTURE ON / OFF.
const AVT = { on: (() => { try { return localStorage.getItem('santa.vertTex') !== '0'; } catch (e) { return true; } })(), U: { uVk: { value: 1 } } }; AVT.U.uVk.value = AVT.on ? 1 : 0;
if (typeof arnBowlPatch === 'function') arnBowlPatch = (bp => function (m, arc) { const r = bp.apply(this, arguments); try { const ob = m.onBeforeCompile, ck = m.customProgramCacheKey;
    const yLim = typeof ARNSTAD !== 'undefined' && ARNSTAD.on ? ARNSTAD.y0 : 1e4, yB = ARN.H - ARN.rc, yC = ARN.H - ARN.rc + (typeof ARNSTAD !== 'undefined' && ARNSTAD.band ? ARNSTAD.band : 0);
    m.onBeforeCompile = (sh, rr) => { ob(sh, rr); sh.uniforms.uVk = AVT.U.uVk; sh.uniforms.uVt = { value: typeof GTEX !== 'undefined' ? GTEX.plate : null }; sh.uniforms.uVa = { value: typeof ACCTEX !== 'undefined' ? ACCTEX : null };
      sh.fragmentShader = 'uniform float uVk; uniform sampler2D uVt, uVa;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>', `
      if (uVk > .5 && (vFdW.y < ${(yLim - .03).toFixed(2)} || (vFdW.y > ${yB.toFixed(2)} && vFdW.y < ${yC.toFixed(2)}))) {
        vec2 vp = vU / 12.;   /* the plating: 4 x 4 plates per tile = 3 m plates on the panel grid */
        vec3 pt = texture2D(uVt, vp).rgb; float pl = dot(pt, vec3(.3, .59, .11)), cyn = clamp((pt.b - pt.r) * 2.2, 0., 1.);
        diffuseColor.rgb *= mix(1., clamp(pl * 3.1, .55, 1.35), .8); diffuseColor.rgb = mix(diffuseColor.rgb, pt * 1.9, .18); diffuseColor.rgb += vec3(.3, .8, 1.) * cyn * .1;
        float av = fract(sin(dot(floor(vU * .9), vec2(7.13, 3.71))) * 917.3), nz = fract(sin(dot(floor(vU * vec2(.35, 7.)), vec2(12.99, 78.23))) * 43758.5);
        /* GRIND MARKS: streaks along the curve (long in vU.x), thickest low on it */
        float low = 1. - smoothstep(${(arc * .35).toFixed(2)}, ${(arc * 1.05).toFixed(2)}, vU.y), gx = vU.x * .22, gy = vU.y * 9.;
        float s = fract(sin(dot(vec2(floor(gx), floor(gy)), vec2(41.3, 289.1))) * 2713.7), sf = fract(gx), sv = fract(gy);
        float streak = step(.62, s) * smoothstep(0., .25, sf) * (1. - smoothstep(.55, 1., sf)) * (1. - smoothstep(.15, .5, abs(sv - .5)));
        diffuseColor.rgb *= 1. - streak * low * .42; diffuseColor.rgb += vec3(.9, .85, 1.) * streak * low * smoothstep(.3, .5, abs(sv - .5)) * .12;
        /* SCUFFS: soft dark blotches */
        float sc = fract(sin(dot(floor(vU * .45), vec2(3.7, 17.3))) * 1931.1); vec2 sq = fract(vU * .45) - .5; diffuseColor.rgb *= 1. - step(.72, sc) * (1. - smoothstep(.1, .45, length(sq))) * .25;
        /* STENCILS: sparse, faint (accent atlas paint cells: numbers / chevrons / stripes) */
        vec2 cq = vU / 4.5, ci = floor(cq); float hs = fract(sin(dot(ci, vec2(27.1, 61.7))) * 3913.1);
        if (hs > .8 && vU.y > .7) { float idx = floor(fract(hs * 13.7) * 12.); vec2 u = (fract(cq) - .5) / .62 + .5;
          if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec2 cc = vec2(mod(idx, 4.), 3. - floor(idx / 4.)); float t = texture2D(uVa, (cc + u) / 4.).r;
            diffuseColor.rgb = mix(diffuseColor.rgb, fract(hs * 7.1) > .5 ? vec3(.95, .7, .85) : vec3(.55, .9, 1.), t * .38); } }
        diffuseColor.rgb *= .94 + av * .12; }
      #include <normal_fragment_begin>`); };
    m.customProgramCacheKey = () => (ck ? ck() : '') + 'V'; } catch (e) { console.warn('vert texture', e); } return r; })(arnBowlPatch);
setTimeout(() => { if (window.JAX) window.JAX.vertTex = AVT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'VERT TEXTURE: ' + (AVT.on ? 'ON (painted plating, grind marks, scuffs, stencils on the bowl walls)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AVT.on = !AVT.on; AVT.U.uVk.value = AVT.on ? 1 : 0; try { localStorage.setItem('santa.vertTex', AVT.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
