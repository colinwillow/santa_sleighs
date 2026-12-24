// THE KORAJIN LOOK, ported as JAX's base render (his, Nov 29: "I want this look to be the base starting place for rendering").
// Lifted from colinwillow/korajin index.html (r180, the same three.js):
//  - postQuad / postDraw (LOOK.md "THE STANDARD"): the scene into a half-float target, FXAA + a light sharpen, half-res BLOOM (bright pass, two blur
//    passes, capped at 4 HDR), the warm + saturation grade, a vignette, then the renderer's own ACES tonemap + output colour space.
//  - lsPatch (LIGHT STYLE: PAINTED): the painted albedo feeds the emissive (self-light), the sun's diffuse is WRAPPED, a warm FILL on every surface,
//    a roughness floor (no plastic sheen).
//  - lookPatch (THE SOFT LOOK + THE SHADER BEVEL): soft light BANDS, the shade RECOLOURED toward blue-purple (brightness kept), a rim light on the
//    edges facing away (never on floors seen edge-on), and box edges rounded in the shader (geometry tagged with aBoxC / aBoxH).
//  - CREAMY's numbers for the grade and the lights (hemi sky / ground, the warm sun, the cool fill, the aerial blue).
import * as THREE from 'three';

export const KL = { lite: true, /* the lean full-screen passes; false = as they were (A/B) */ heroShadow: true, rest: true, near: true, /* solid things near first */ msaaLow: true, bloomDiv: 2, /* (heat pass) the bloom chain's resolution: 2 = half (as before), 4 = quarter (1/16 the pixels; the blur step scales so the glow keeps its size) */
  // CREAMY (korajin): bloomK .32 / bloomT 1.05, vig .5, sat 1.18, warm (1.035, 1, .965), ACES at exposure 1, sharpen .28
  bloomK: .42, bloomT: 1.0, vig: .5, sat: 1.18, warm: new THREE.Vector3(1.035, 1.0, .965), sharpen: .28, exposure: 1.0,
  shade: { sky: 0xb4cbff, gnd: 0x7d8aa0, sun: 0xffdcae, fill: 0x9fc0ff }, fogCol: 0xbcd4ec,
  on: true, aa: 'FXAA', // (build 100) AA: OFF / FXAA / MSAA (4x multisampled scene target, WebGL2) / MSAA+FXAA
};

/* A LIGHT THAT GIVES NOTHING HERE COSTS NOTHING (Dec 24): three works out every light for every pixel, also the ones at 0 (the three of the title stage, the flash) and lamps out of
   reach. One compare each instead; the light COUNT stays the same, so nothing is compiled anew. Same picture */
{ const C = THREE.ShaderChunk, a = 'RE_Direct( directLight,'; C.lights_fragment_begin = C.lights_fragment_begin.split(a).join('if ( directLight.color.r + directLight.color.g + directLight.color.b > 1e-5 ) ' + a);
  /* gShade: how much of the sun gets here (1 = all, 0 = in a shadow), for whoever adds light of its own later in the same shader (12zy self-light): #ifdef SHADED */
  const d = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', e = C.lights_fragment_begin.indexOf(d);
  if (e > 0) { const f = C.lights_fragment_begin.indexOf(';', e); C.lights_fragment_begin = '\n#define SHADED\nfloat gShade = 1.0, gShd = 1.0;\n' + C.lights_fragment_begin.slice(0, e) + C.lights_fragment_begin.slice(e, f).replace('directLight.color *=', 'gShd =') + '; directLight.color *= gShd; gShade *= gShd' + C.lights_fragment_begin.slice(f); } }

// ---------------------------------------------------------------- the material patches (one chained onBeforeCompile)
export const LSU = { uLsOn: { value: 1 }, uLsK: { value: .42 }, uLsWrap: { value: .6 }, uLsRough: { value: .85 }, uLsRimK: { value: 0 },
  uLsRimC: { value: new THREE.Color(1, .82, .62) }, uLsFill: { value: new THREE.Color(.16, .1, .07) }, uLsBand: { value: 0 },
  uSpec: { value: 0 },
  uLsBandN: { value: 3 }, uLsBandE: { value: .15 } }; /* (FILTER > TOON) the N.L bands' count + edge half-width were 3 / .15 baked in: uniforms now (same defaults), so TOON never recompiles */ // JAX: the specular that survives (grazing-angle fresnel read as a WHITE FRINGE on every silhouette -- his 'white sheen')
export const LOOKU = { uLkLook: { value: 1 }, uLkBands: { value: 4 }, uLkBandK: { value: .3 }, uLkBandLo: { value: 0 } /* (TOON) the bottom band's floor: 0 = as before (black under 1/bands) */, uLkEdge: { value: .16 }, uLkTint: { value: new THREE.Color(.36, .26, .7) },
  uLkTintK: { value: .85 }, uLkBev: { value: .16 }, uLkBevOn: { value: 1 }, uLkRimK: { value: 0 }, uLkRimP: { value: 2.6 }, uLkRimC: { value: new THREE.Color(1, .9, .78) } };
/* ATMOSPHERIC FOG (05zj_atmos.js drives it; perf LOOK > ATMOS FOG: AUTO / OFF / CHEAP / HIGH): inside kPatch's fog step, so every lit standard material
   (blocks, props, heroes) gets it in its OWN pass -- no new pass, no depth texture. uAfMode 0 = skipped, 1 = CHEAP: analytic exponential HEIGHT fog along the
   view ray x one drifting 2-D noise at the surface; 2 = HIGH: + a 6-step march through drifting 3-D noise VOLUMES (dithered start, no banding) and a forward-
   scatter glow toward the sun / moon (the 'shaft' read, without occlusion). Uniforms only: switching never recompiles. Unlit neon (MeshBasic) is not
   fogged by this, so it still glows through the gloom. */
export const AFU = { uAfMode: { value: 0 }, uAfK: { value: .03 }, uAfH: { value: 2.6 }, uAfB: { value: 0 }, uAfT: { value: 0 }, uAfWind: { value: new THREE.Vector2(.6, .25) },
  uAfCol: { value: new THREE.Color(.16, .13, .26) }, uAfSun: { value: new THREE.Vector3(0, 1, 0) }, uAfSunC: { value: new THREE.Color(.5, .38, .55) }, uAfMax: { value: .82 }, uAfNz: { value: .9 } };
KL.afu = AFU;
const AFFS = `
  #ifdef USE_FOG
  if (uAfMode > 0.5) { vec3 afD = vAfW - cameraPosition; float afL = length(afD); vec3 afR = afD / max(afL, 1e-4);
    float afY0 = cameraPosition.y - uAfB, afDy = afR.y / uAfH, afI;
    afI = uAfK * exp(-max(afY0, 0.0) / uAfH) * (abs(afDy) > 1e-4 ? (1.0 - exp(-afDy * afL)) / afDy : afL);
    vec2 afQ = vAfW.xz * 0.045 + uAfWind * uAfT * 0.02; float afN = afN2(afQ) * 0.65 + afN2(afQ * 2.3 + 7.1) * 0.35;
    afI *= mix(1.0, 0.35 + 1.3 * afN, uAfNz);
    if (uAfMode > 1.5) { float st = min(afL, 60.0) / 6.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), acc = 0.0;
      for (int i = 0; i < 6; i++) { vec3 p = cameraPosition + afR * (st * (float(i) + j)); float h = exp(-max(p.y - uAfB, 0.0) / (uAfH * 1.6));
        vec3 q = p * 0.07 + vec3(uAfWind.x, 0.05, uAfWind.y) * uAfT * 0.03; float n = afN3(q) * 0.6 + afN3(q * 2.1 + 3.7) * 0.4; acc += h * smoothstep(0.42, 0.85, n); }
      afI += acc * st * uAfK * 2.2; }
    float afA = min(1.0 - exp(-afI), uAfMax);
    vec3 afC = uAfCol + uAfSunC * pow(max(dot(afR, uAfSun), 0.0), 6.0) * (uAfMode > 1.5 ? 1.0 : 0.5);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, afC, afA); }
  #endif
`;
const AFHEAD = `uniform float uAfMode, uAfK, uAfH, uAfB, uAfT, uAfMax, uAfNz; uniform vec2 uAfWind; uniform vec3 uAfCol, uAfSun, uAfSunC; varying vec3 vAfW;
float afH1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float afN2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(afH1(i), afH1(i + vec2(1, 0)), f.x), mix(afH1(i + vec2(0, 1)), afH1(i + vec2(1, 1)), f.x), f.y); }
float afH3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float afN3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(afH3(i), afH3(i + vec3(1, 0, 0)), f.x), mix(afH3(i + vec3(0, 1, 0)), afH3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(afH3(i + vec3(0, 0, 1)), afH3(i + vec3(1, 0, 1)), f.x), mix(afH3(i + vec3(0, 1, 1)), afH3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const LOOKFS = `
  { float L0 = dot(outgoingLight, vec3(.299, .587, .114)); float bb = L0 * uLkBands, fb = fract(bb), sb = smoothstep(.5 - uLkEdge, .5 + uLkEdge, fb), Lb = max((floor(bb) + sb) / uLkBands, L0 * uLkBandLo);
    float Lf = mix(L0, Lb, uLkBandK); vec3 lk = outgoingLight * (Lf / max(L0, 1e-3));
    float shd = 1.0 - smoothstep(.05, .75, Lf); vec3 tc = uLkTint / max(dot(uLkTint, vec3(.299, .587, .114)), 1e-3); lk = mix(lk, lk * tc, clamp(shd * uLkTintK, 0.0, 1.0));
    vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float rim = pow(1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), uLkRimP) * uLkRimK * (1.0 - smoothstep(.35, .85, dot(geometryNormal, upV)));
    lk += rim * mix(vec3(1.0), diffuseColor.rgb, .5) * uLkRimC * (.35 + .65 * Lf);
    outgoingLight = mix(outgoingLight, lk, uLkLook); }
`;
// every lit standard material: PAINTED + SOFT (+ BEVEL when its geometry is tagged). `m.userData.noLook` opts out.
export function kPatch(m) {
  if (!m || !m.isMeshStandardMaterial || m.userData.kP || m.userData.noLook) return;
  m.userData.kP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    let F = sh.fragmentShader;
    if (F.indexOf('#include <lights_physical_pars_fragment>') < 0 || F.indexOf('#include <opaque_fragment>') < 0) return;
    Object.assign(sh.uniforms, LSU, LOOKU, AFU);
    // PAINTED (lsPatch)
    F = F.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
        'float dotNLw = mix( dotNL, saturate( ( dot( geometryNormal, directLight.direction ) + uLsWrap ) / ( 1.0 + uLsWrap ) ), uLsOn ); float lsQ = dotNLw * uLsBandN; dotNLw = mix( dotNLw, ( floor( lsQ ) + smoothstep( .5 - uLsBandE, .5 + uLsBandE, fract( lsQ ) ) ) / uLsBandN, uLsBand ); vec3 irradiance = dotNLw * directLight.color;'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( roughnessFactor, max( roughnessFactor, uLsRough ), uLsOn );')
      .replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= mix(1.0, uSpec, uLsOn); reflectedLight.indirectSpecular *= mix(1.0, uSpec, uLsOn);\n#include <aomap_fragment>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uLsK * uLsOn;')
      .replace('#include <opaque_fragment>', `{ float lsRim = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );
    outgoingLight += uLsOn * ( uLsFill * diffuseColor.rgb + uLsRimK * lsRim * uLsRimC * ( .4 + .6 * diffuseColor.rgb ) ); }
` + LOOKFS + '#include <opaque_fragment>');
    // THE SHADER BEVEL (lookPatch m1978): only geometry carrying aBoxC / aBoxH (bevTag) rounds; everything else reads zeros = no bevel
    if (sh.vertexShader.indexOf('#include <begin_vertex>') >= 0 && F.indexOf('#include <normal_fragment_maps>') >= 0) {
      sh.vertexShader = 'attribute vec3 aBoxC; attribute vec3 aBoxH; varying vec3 vBevQ; varying vec3 vBevH; varying mat3 vBevNM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBevQ = position - aBoxC; vBevH = aBoxH; vBevNM = normalMatrix;');
      F = 'varying vec3 vBevQ; varying vec3 vBevH; varying mat3 vBevNM;\n' + F.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (vBevH.x > 0.0 && uLkBevOn * uLkLook > 0.001 && all(lessThan(abs(vBevQ), vBevH + 0.03))) { float br = min(uLkBev, min(vBevH.x, min(vBevH.y, vBevH.z)) * .9); vec3 inr = clamp(vBevQ, -(vBevH - br), vBevH - br); vec3 nr = vBevQ - inr; float nl = length(nr); if (nl > 1e-5) { vec3 nv = normalize(vBevNM * (nr / nl)); if (dot(nv, normal) > -0.2) normal = normalize(mix(normal, nv, uLkBevOn * uLkLook)); } }');
    }
    if (F.indexOf('#include <fog_fragment>') >= 0 && sh.vertexShader.indexOf('#include <fog_vertex>') >= 0) {   /* ATMOSPHERIC FOG: the world position from mvPosition (every vertex path has it) */
      sh.vertexShader = 'varying vec3 vAfW;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vAfW = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);');
      F = AFHEAD + F.replace('#include <fog_fragment>', '#include <fog_fragment>\n' + AFFS); }
    sh.fragmentShader = 'uniform float uSpec, uLsOn, uLsK, uLsWrap, uLsRough, uLsRimK, uLsBand, uLsBandN, uLsBandE; uniform vec3 uLsRimC, uLsFill;\nuniform float uLkLook, uLkBands, uLkBandK, uLkBandLo, uLkEdge, uLkTintK, uLkRimK, uLkRimP, uLkBev, uLkBevOn; uniform vec3 uLkTint, uLkRimC;\n' + F;
  };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|klook4'; };
  m.needsUpdate = true;
}
export function kSweep(root) { root.traverse(o => { const ms = o.material; if (!ms) return; (Array.isArray(ms) ? ms : [ms]).forEach(kPatch); }); }
// (the RIM, uLkRimK, is OFF as in Korajin's own default: on silhouettes it sparkled as a white dotted line -- his white_rim note)
// the bevel tag: a box geometry's centre + half-size on every vertex (from its CURRENT bounds)
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function bevTag(g) {
  const n = g.attributes.position.count, C = new Float32Array(n * 3), H = new Float32Array(n * 3);
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(_a), h = g.boundingBox.getSize(_b).multiplyScalar(.5);
  for (let i = 0; i < n; i++) { C[i * 3] = c.x; C[i * 3 + 1] = c.y; C[i * 3 + 2] = c.z; H[i * 3] = h.x; H[i * 3 + 1] = h.y; H[i * 3 + 2] = h.z; }
  g.setAttribute('aBoxC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aBoxH', new THREE.BufferAttribute(H, 3)); return g;
}

// ---------------------------------------------------------------- the post pass (korajin postQuad / postDraw, the STANDARD subset)
let Q = null;
function postQuad(R) {
  if (Q) return Q;
  const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const m = new THREE.ShaderMaterial({
    uniforms: { tD: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uFx: { value: 1 }, uSh: { value: 0 }, uBk: { value: 0 }, uVig: { value: 0 },
      uAsp: { value: 1 }, uWarm: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uExp: { value: 1 }, uWp: { value: new THREE.Vector4(.5, .5, 0, 0) },
      uWn: { value: 0 }, uCG: { value: 0 }, uCon: { value: 1 }, uCSat: { value: 1 }, uCVig: { value: 0 }, uCMul: { value: new THREE.Vector3(1, 1, 1) }, uLGG: { value: new THREE.Vector3(0, 1, 1) }, uTM: { value: 4 }, uTE: { value: 1 }, tZ: { value: null }, tZw: { value: null }, tFx: { value: null }, uFxM: { value: 0 }, uInk: { value: 0 }, uInkB: { value: 1 }, uNF: { value: new THREE.Vector2(.1, 700) }, uHb: { value: new THREE.Vector4(-1, -1, 2, 2) }, tW: { value: null }, uPN: { value: 0 }, uDith: { value: 1 }, uDS: { value: .1 }, uOut: { value: 0 }, uPal: { value: Array.from({ length: 64 }, () => new THREE.Vector3()) }, uWc: { value: new THREE.Vector3() }, uWa: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uWb: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } }, /* GRID WARP LOCAL (src/03b_warp.js, KL.wsrc) */
    depthTest: false, depthWrite: false, vertexShader: VS,
    fragmentShader: `uniform sampler2D tD, tB; uniform vec2 uPx; uniform float uFx, uSh, uBk, uVig, uAsp, uSat, uExp; uniform vec3 uWarm; uniform vec4 uWp; uniform float uWn; uniform vec3 uWc; uniform vec4 uWa[8], uWb[8]; varying vec2 vUv;
      #ifdef HI
      uniform sampler2D tW; uniform vec4 uHb;
      #endif
      #ifdef FT
      /* (FILTER) the composite into the filter's LDR target: three applies its tone map + sRGB only when drawing to the SCREEN, so they are inlined here
         (the renderer's own curve: uTM 4 = ACES, 7 = NEUTRAL (the select screen's CLEAN), else none) */
      uniform float uTM, uTE;
      vec3 ftRRT(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 ftTM(vec3 c) { if (uTM > 3.5 && uTM < 4.5) { const mat3 Mi = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
          const mat3 Mo = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602)); c *= uTE / 0.6; c = Mo * ftRRT(Mi * c); return clamp(c, 0.0, 1.0); }
        if (uTM > 6.5 && uTM < 7.5) { c *= uTE; float x = min(c.r, min(c.g, c.b)); float of = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= of; float pk = max(c.r, max(c.g, c.b)); if (pk < 0.76) return clamp(c, 0.0, 1.0);
          float d = 0.24, np = 1.0 - d * d / (pk + d - 0.76); c *= np / pk; float g = 1.0 - 1.0 / (0.15 * (pk - np) + 1.0); return clamp(mix(c, vec3(np), g), 0.0, 1.0); }
        return clamp(c * uTE, 0.0, 1.0); }
      vec3 ftOE(vec3 c) { return mix(pow(max(c, 0.0), vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
      #endif
      #ifdef FPX
      /* (FILTER > PIXEL) this composite already runs at the LOW res: the outline + palette are done here, once per big pixel, not per screen pixel */
      uniform sampler2D tZ; uniform vec2 uNF; uniform float uPN, uDith, uDS, uOut; uniform vec3 uPal[64];
      float iz(vec2 u) { float d = texture2D(tZ, u).r; return (uNF.y - d * (uNF.y - uNF.x)) / (uNF.x * uNF.y); }
      float by2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
      float by4(vec2 a) { return by2(0.5 * a) * 0.25 + by2(a); }
      vec3 fpx(vec3 c) {
        if (uOut > 0.5) { float i0 = iz(vUv), il = iz(vUv - vec2(uPx.x, 0.0)), ir = iz(vUv + vec2(uPx.x, 0.0)), id = iz(vUv - vec2(0.0, uPx.y)), iu = iz(vUv + vec2(0.0, uPx.y));
          float ex = abs(il + ir - 2.0 * i0), ey = abs(id + iu - 2.0 * i0), e = max(ex, ey) / max(i0, 1e-6);
          bool near = (ex >= ey) ? (i0 >= 0.5 * (il + ir)) : (i0 >= 0.5 * (id + iu));
          if (e > 0.12 && near) c = mix(c, vec3(0.035, 0.025, 0.09), 0.82); }
        if (uPN > 0.5) { if (uDith > 0.5) c += (by4(gl_FragCoord.xy) - 0.5) * uDS;
          vec3 b = uPal[0]; float bd = 1e9; for (int i = 0; i < 64; i++) { if (float(i) >= uPN) break; vec3 d = c - uPal[i]; float dd = dot(d * d, vec3(0.30, 0.52, 0.18)); if (dd < bd) { bd = dd; b = uPal[i]; } } c = b; }
        return c; }
      #endif
      #ifdef INK
      /* the INK (FILTER > TOON), drawn right here at the end of the grade: no pass and no full-size buffer of its own. Inverse depth is linear across any plane, so its
         laplacian is ~0 on flat faces and large at a silhouette or a crease. Marked on the NEARER side, uInk px wide, as a dark tint of the colour under it.
         INK2: his hi-res depth is only filled inside HIS BOX, so the world's own depth is read with it (min) */
      uniform sampler2D tZ, tFx; uniform vec2 uNF; uniform float uInk, uFxM, uInkB;
      #ifdef INK2
      uniform sampler2D tZw;
      #ifdef LITE
      /* inside his box his own depth already holds the world's; outside it only the world's counts: one read, not two */
      float iz2(vec2 u) { return u.x > uHb.x && u.y > uHb.y && u.x < uHb.z && u.y < uHb.w ? texture2D(tZ, u).r : texture2D(tZw, u).r; }
      #define IZ(u) ((uNF.y - iz2(u) * (uNF.y - uNF.x)) / (uNF.x * uNF.y))
      #else
      #define IZ(u) ((uNF.y - min(texture2D(tZ, u).r, texture2D(tZw, u).r) * (uNF.y - uNF.x)) / (uNF.x * uNF.y))
      #endif
      #else
      #define IZ(u) ((uNF.y - texture2D(tZ, u).r * (uNF.y - uNF.x)) / (uNF.x * uNF.y))
      #endif
      vec3 ink(vec2 uv, vec3 c) { vec2 t = uInk * uPx;
        float i0 = IZ(uv), il = IZ(uv - vec2(t.x, 0.0)), ir = IZ(uv + vec2(t.x, 0.0)), id = IZ(uv - vec2(0.0, t.y)), iu = IZ(uv + vec2(0.0, t.y));
        float ex = abs(il + ir - 2.0 * i0), ey = abs(id + iu - 2.0 * i0), e = max(ex, ey) / max(i0, 1e-6);
        bool near = (ex >= ey) ? (i0 >= 0.5 * (il + ir)) : (i0 >= 0.5 * (id + iu));
        float k = smoothstep(0.035, 0.1, e) * (near ? 1.0 : 0.0) * (1.0 - smoothstep(60.0, 160.0, 1.0 / max(i0, 1e-6)));   /* fades out in the far distance */
        if (uFxM > 0.5) { vec4 fm = texture2D(tFx, uv); float cov = max(fm.a, max(fm.r, max(fm.g, fm.b)) * 1.6); k *= 1. - smoothstep(0.04, 0.22, cov); }   /* (Dec 17, his 'x-ray': the ground's outline drawn THROUGH fire / puffs) no ink under a visible transparent pixel: the fx layer's own coverage */
        return mix(c, c * vec3(0.16, 0.1, 0.3) + vec3(0.02, 0.012, 0.05), k); }
      #endif
      /* COLOUR (KL.cg, perf COLOUR): a grade in DISPLAY space, after the tone map + sRGB, so its numbers mean what they look like. uCG 0 = skipped (the default:
         every value at neutral). Contrast about mid-grey, saturation, temperature / tint (a channel multiply), then lift / gamma / gain. */
      uniform float uCG, uCon, uCSat, uCVig; uniform vec3 uCMul, uLGG;
      vec3 cGrade(vec3 c) { c = clamp(c * uCMul, 0.0, 1.0); c = (c - 0.45) * uCon + 0.45; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uCSat);
        c = clamp(c, 0.0, 1.0); c = uLGG.z * (c + uLGG.x * (1.0 - c)); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / max(uLGG.y, 0.05)));
        if (uCVig > 0.0) { vec2 q = (vUv - 0.5) * vec2(uAsp, 1.0) * (1.1 / length(vec2(uAsp, 1.0))); c *= mix(1.0, smoothstep(1.0, 0.2, length(q) * 1.2), uCVig); } return c; }
      float L(vec3 c) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return sqrt(l / (1.0 + l)); }
      vec3 nzC(vec3 c) { return clamp((any(isnan(c)) || any(isinf(c))) ? vec3(0.0) : c, vec3(0.0), vec3(64.0)); }   /* (build 512) the clamp too: iOS fast-math can compile isnan() away, and max / min still drop a NaN */
      #ifdef LITE
      /* (Dec 24, the whole-screen passes were a third of the frame) min / max alone drop a NaN, but only with the constant FIRST: max(0, NaN) is 0, max(NaN, 0) may stay NaN. HI: outside HIS BOX the picture is read straight from the world's own target, so the merge only draws the box */
      #ifdef HI
      vec3 T(vec2 u) { bool b = u.x > uHb.x && u.y > uHb.y && u.x < uHb.z && u.y < uHb.w; return min(vec3(64.0), max(vec3(0.0), b ? texture2D(tD, u).rgb : texture2D(tW, u).rgb)); }
      #else
      vec3 T(vec2 u) { return min(vec3(64.0), max(vec3(0.0), texture2D(tD, u).rgb)); }
      #endif
      #else
      vec3 T(vec2 u) { return nzC(texture2D(tD, u).rgb); }
      #endif   /* every scene tap guarded: one NaN pixel (FXAA / sharpen neighbours) smeared a 3 px BLACK blot, a row of them a black line */
      void main() { vec3 cM = T(vUv); vec3 c = cM;
        if (uFx > 0.5) { vec3 cNW = T(vUv + vec2(-1., -1.) * uPx), cNE = T(vUv + vec2(1., -1.) * uPx), cSW = T(vUv + vec2(-1., 1.) * uPx), cSE = T(vUv + vec2(1., 1.) * uPx);
          float lNW = L(cNW), lNE = L(cNE), lSW = L(cSW), lSE = L(cSE), lM = L(cM), lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
          #ifdef LITE
          if (lMax - lMin > max(0.025, lMax * 0.06)) {   /* no edge here: nothing to smooth, four reads saved on most of the screen */
          #endif
          vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE)); float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0), rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
          dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uPx;
          vec3 cA = 0.5 * (T(vUv + dir * (1.0 / 3.0 - 0.5)) + T(vUv + dir * (2.0 / 3.0 - 0.5))), cB = cA * 0.5 + 0.25 * (T(vUv - dir * 0.5) + T(vUv + dir * 0.5));
          float lB = L(cB); c = (lB < lMin || lB > lMax) ? cA : cB;
          #ifdef LITE
          }
          #endif
          if (uSh > 0.0) { float edge = clamp((lMax - lMin) * 4.0, 0.0, 1.0); c = max(c + clamp(cM - 0.25 * (cNW + cNE + cSW + cSE), -0.12, 0.12) * uSh * (1.0 - edge), c * 0.75); } }
        else if (uSh > 0.0) { vec3 s4 = T(vUv + vec2(-1., -1.) * uPx) + T(vUv + vec2(1., -1.) * uPx) + T(vUv + vec2(-1., 1.) * uPx) + T(vUv + vec2(1., 1.) * uPx);
          c = max(c + clamp(cM - 0.25 * s4, -0.12, 0.12) * uSh, c * 0.75); }   /* (build 233, his: "rings... somehow there's an outline being drawn"): a thin HDR-bright line (the sky's neon rings, x2.2) made cM - its neighbours hugely NEGATIVE beside it, so the sharpen crushed those pixels to BLACK -- dashed black rings. The difference is clamped and a pixel can never drop below 75% of itself */   // (build 100) the sharpen without FXAA (AA OFF / MSAA)
        if (uWp.z > 0.002) { vec2 dq = (vUv - uWp.xy) * vec2(uAsp, 1.0); float d = length(dq), x = (d - uWp.w) * 14.0, w = exp(-x * x) * uWp.z;   /* (build 248) the COMBO ripple (05g, KL.warp): a ring pushing outward, split red / blue */
          if (w > 0.002) { vec2 o = dq / max(d, 1e-4) / vec2(uAsp, 1.0) * w * 0.012; c = vec3(T(vUv + o * 1.7).r, T(vUv + o).g, T(vUv + o * 0.3).b) * (1.0 + w * 0.18); } }
        if (uWn > 0.5) { vec2 ap = vec2(uAsp, 1.0), p = vUv * ap, off = vec2(0.0), offC = vec2(0.0);   /* GRID WARP LOCAL (03b, KL.wsrc): tracers part the air round their path, impacts / blasts throw a ring */
          for (int i = 0; i < 8; i++) { if (float(i) >= uWn) break; vec4 A = uWa[i], B = uWb[i]; vec2 a = A.xy * ap;
            if (B.z < 0.5) { vec2 ab = A.zw * ap - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-7), 0.0, 1.0); vec2 q = p - a - ab * t; float d = length(q), x = d / B.x; vec2 o1 = q / max(d, 1e-5) * x * exp(-x * x) * B.y * (0.25 + 0.75 * t); off += o1; offC += o1; }
            else { vec2 q = p - a; float d = length(q), x = (d - B.w) / B.x; float pr = exp(-x * x); off += q / max(d, 1e-5) * pr * B.y; offC += q / max(d, 1e-5) * pr * A.z; } }   /* A.z: the ring's colour split, its own strength (03b, build 597) */
          offC *= mix(1.0, smoothstep(0.08, 0.34, length((vUv - uWc.xy) * ap)), uWc.z);   /* (build 511) during a slide the colour split clears round her */
          float m = length(off); if (m > 1e-4 || length(offC) > 1e-4) { off /= ap; offC /= ap; c = vec3(T(vUv - off - offC * 0.3).r, T(vUv - off).g, T(vUv - off + offC * 0.3).b) * (1.0 + min(m * 25.0, 0.3)); } }
        if (uBk > 0.0) c += texture2D(tB, vUv).rgb * uBk;
        c *= uWarm; if (uSat != 1.0) { float sl = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(sl), c, uSat), 0.0); }
        if (uVig > 0.0) { vec2 q = (vUv - 0.5) * vec2(uAsp, 1.0); q *= 1.1 / length(vec2(uAsp, 1.0)); /* (his, 497: 'in widescreen it is so dark on the sides') the falloff is scaled by the screen DIAGONAL, so landscape matches portrait (unchanged at a phone's portrait aspect) */ c *= mix(1.0, smoothstep(1.05, 0.25, length(q) * 1.15), uVig); }
        c *= uExp;
        gl_FragColor = vec4(c, 1.0);
        #ifdef FT
        gl_FragColor.rgb = ftTM(gl_FragColor.rgb); gl_FragColor.rgb = ftOE(gl_FragColor.rgb);
        if (uCG > 0.5) gl_FragColor.rgb = cGrade(gl_FragColor.rgb);
        #ifdef FPX
        gl_FragColor.rgb = fpx(gl_FragColor.rgb);
        #endif
        #ifdef INK
        if (uInk > 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, ink(vUv, gl_FragColor.rgb), uInkB);
        #endif
        #else
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        if (uCG > 0.5) gl_FragColor.rgb = cGrade(gl_FragColor.rgb);
        #endif
      }` });
  // (heat pass) uOff > 0 (the quarter-res bloom): four bilinear taps, each thresholded, averaged -- every full-res pixel of the 4 x 4 block counts, so a
  // 1-pixel neon line still blooms evenly (one tap made it dotted)
  const bp = new THREE.ShaderMaterial({ uniforms: { tD: { value: null }, uT: { value: 1 }, uOff: { value: new THREE.Vector2() }, tW: { value: null }, uHb: { value: new THREE.Vector4(-1, -1, 2, 2) } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS,
    fragmentShader: 'uniform sampler2D tD; uniform float uT; uniform vec2 uOff; varying vec2 vUv; \n#ifdef HI\nuniform sampler2D tW; uniform vec4 uHb;\n#endif\nvec3 br(vec2 u) { vec3 c;\n#ifdef HI\nbool b = u.x > uHb.x && u.y > uHb.y && u.x < uHb.z && u.y < uHb.w; c = b ? texture2D(tD, u).rgb : texture2D(tW, u).rgb;\n#else\nc = texture2D(tD, u).rgb;\n#endif\nif (any(isnan(c)) || any(isinf(c))) c = vec3(0.0); c = clamp(c, vec3(0.0), vec3(6e4)); float l = max(c.r, max(c.g, c.b)); float k = clamp((l - uT * 0.6) / (uT * 0.8), 0.0, 1.0); return min(c * k * k, vec3(4.0)); } void main() { vec3 c; if (uOff.x > 0.0) c = (br(vUv + uOff) + br(vUv - uOff) + br(vUv + vec2(uOff.x, -uOff.y)) + br(vUv + vec2(-uOff.x, uOff.y))) * 0.25; else c = br(vUv); gl_FragColor = vec4(c, 1.0); }' });
  const bl = new THREE.ShaderMaterial({ uniforms: { tD: { value: null }, uDir: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS,
    fragmentShader: 'uniform sampler2D tD; uniform vec2 uDir; varying vec2 vUv; void main() { vec3 c = texture2D(tD, vUv).rgb * 0.2270; c += (texture2D(tD, vUv + uDir * 1.3846).rgb + texture2D(tD, vUv - uDir * 1.3846).rgb) * 0.3162; c += (texture2D(tD, vUv + uDir * 3.2308).rgb + texture2D(tD, vUv - uDir * 3.2308).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }' });
  const s = new THREE.Scene(), me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.frustumCulled = false; s.add(me);
  Q = { s, me, m, bp, bl, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), rt: null, B: [], sz: new THREE.Vector2(), hb: new THREE.Vector4(-1, -1, 2, 2) };
  return Q;
}
/* (1636, his phone at the lowest auto resolution: everything soft, the HTML HUD sharp) PLAYER HI-RES: KL.hiK < 1 (set by 10 PLAYER HI-RES) = the canvas stays at
   its native size and only the WORLD renders at hiK of it; HER layer (KL.heroLayer: her root, every gun / arm / fx on her) is drawn at full size into her
   own target over the world's depth (upsampled, so walls in front still hide her), merged, and the bloom + grade + warps run on the merged image (so the
   post applies to her exactly as to the world). */
/* the scene drawn AGAIN in the same frame (his layer, the see-through things over him, the ink's mask): nothing has moved since the first draw, so three does not
   walk the whole scene (5000 things, hidden ones too) working out every place anew */
function drawAgain(R, S, cam) { const a = S.matrixWorldAutoUpdate; S.matrixWorldAutoUpdate = false; try { R.render(S, cam); } finally { S.matrixWorldAutoUpdate = a; } }
function hiPass(R, S, cam, q, W, H, hf, ms) { const k = KL.hiK, Wl = Math.max(1, Math.round(W * k)), Hl = Math.max(1, Math.round(H * k)), L = KL.heroLayer;
  const mk = (w, h, depth, dt) => { const t = new THREE.WebGLRenderTarget(w, h, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: depth, stencilBuffer: depth }); if (dt) { t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.format = THREE.DepthStencilFormat; t.depthTexture.type = THREE.UnsignedInt248Type; } return t; };
  if (!q.wr || q.wr.width !== Wl || q.wr.height !== Hl) { if (q.wr) { q.wr.depthTexture && q.wr.depthTexture.dispose(); q.wr.dispose(); } q.wr = mk(Wl, Hl, true, true); }
  if (!q.hr || q.hr.width !== W || q.hr.height !== H) { if (q.hr) { q.hr.depthTexture && q.hr.depthTexture.dispose(); q.hr.dispose(); } q.hr = mk(W, H, true, true); }
  const fx = !!KL.fxLayer; if (fx && (!q.tr || q.tr.width !== Wl || q.tr.height !== Hl)) { if (q.tr) q.tr.dispose(); q.tr = mk(Wl, Hl, true, false); }
  if (!q.rt || !q.rtHi || q.rt.width !== W || q.rt.height !== H) { if (q.rt) q.rt.dispose(); q.rt = mk(W, H, false, false); q.rtHi = 1; }   /* the MERGED image the post reads */
  if (!q.dz) { q.dz = new THREE.ShaderMaterial({ uniforms: { tZ: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tZ; varying vec2 vUv; void main() { gl_FragDepth = texture2D(tZ, vUv).r; gl_FragColor = vec4(0.0); }', depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, colorWrite: false, toneMapped: false });
    q.zm = new THREE.ShaderMaterial({ uniforms: { tZ: { value: null }, tZh: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tZ; uniform sampler2D tZh; varying vec2 vUv; void main() { gl_FragDepth = min(texture2D(tZ, vUv).r, texture2D(tZh, vUv).r); gl_FragColor = vec4(0.0); }', depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, colorWrite: false, toneMapped: false });
    /* (1645) the world's TRANSPARENT fx in front of her (KL.fxLayer: smoke, flashes, rain, sparks): drawn again, low res, against min(world, her) depth --
       only what is in front of her survives -- and laid over HER pixels only (everywhere else the world image already has them) */
    q.mg = new THREE.ShaderMaterial({ uniforms: { tW: { value: null }, tH: { value: null }, tT: { value: null }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tW; uniform sampler2D tH; uniform sampler2D tT; uniform float uT; varying vec2 vUv; void main() { vec4 h = texture2D(tH, vUv); float a = clamp(h.a, 0.0, 1.0); vec3 o = texture2D(tW, vUv).rgb * (1.0 - a) + h.rgb; if (uT > 0.5 && a > 0.0) { vec4 t = texture2D(tT, vUv); o = mix(o, o * (1.0 - clamp(t.a, 0.0, 1.0)) + t.rgb, a); } gl_FragColor = vec4(o, 1.0); }', depthTest: false, depthWrite: false, toneMapped: false }); }
  const mask = cam.layers.mask, ac = R.autoClear, bg = S.background, sau = R.shadowMap.autoUpdate, cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha();
  /* (1994, his 1993 city fight at 12-25 fps, lookRender the top system) HER BOX: KL.heroBox = her layer's screen rect (NDC x0, y0, x1, y1; 10 hiresTick, her
     roots' bounds + a margin). Every pixel the merge takes from her target or the fx target lies inside it, so: her depth blit + her draw are SCISSORED to it
     (the full-res depth copy was a whole-screen pass), and the fx-over-her pass renders only that rect -- a view offset on the camera, so three's frustum cull
     drops every transparent thing that is not over her (it re-drew every smoke puff / flash / glow on screen, 40-60 draws in a fight). Same pixels inside
     the rect; outside it both targets stay cleared (alpha 0 = the merge keeps the world). Perf LOOK: PLAYER HI-RES BOX CROP (KL.boxCrop). */
  const hb = KL.boxCrop && KL.heroBox && cam.isPerspectiveCamera ? KL.heroBox : null, bx = (w, h) => { const x0 = Math.max(0, Math.floor((hb[0] + 1) * .5 * w)), y0 = Math.max(0, Math.floor((hb[1] + 1) * .5 * h)), x1 = Math.min(w, Math.ceil((hb[2] + 1) * .5 * w)), y1 = Math.min(h, Math.ceil((hb[3] + 1) * .5 * h)); return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)]; };
  const hbOn = (t, r) => { t.scissor.set(r[0], r[1], r[2], r[3]); t.scissorTest = true; R.setRenderTarget(t); }, hbOff = t => { t.scissorTest = false; t.viewport.set(0, 0, t.width, t.height); t.scissor.set(0, 0, t.width, t.height); };
  let vo = false; KL.boxStat = hb ? 1 : 0;
  try { cam.layers.disable(L); R.setRenderTarget(q.wr); R.render(S, cam);                       /* 1. the world, low res, without her */
    R.setRenderTarget(q.hr); R.setClearColor(0x000000, 0); R.clear(true, true, true);            /* 2. her target: clear, then the world's depth upsampled in */
    if (hb && !(KL.boxDbg & 1)) hbOn(q.hr, bx(W, H));
    q.dz.uniforms.tZ.value = q.wr.depthTexture; q.me.material = q.dz; R.render(q.s, q.cam);
    cam.layers.set(L); R.autoClear = false; S.background = null; R.shadowMap.autoUpdate = false; drawAgain(R, S, cam);   /* 3. her, full res, depth-tested against it */
    if (hb) { hbOff(q.hr); R.setRenderTarget(q.hr); }
    if (fx) { R.setRenderTarget(q.tr); R.autoClear = ac; R.setClearColor(0x000000, 0); R.clear(true, true, true); const r = hb && !(KL.boxDbg & 2) ? bx(Wl, Hl) : null; if (r) hbOn(q.tr, r);
      q.zm.uniforms.tZ.value = q.wr.depthTexture; q.zm.uniforms.tZh.value = q.hr.depthTexture; q.me.material = q.zm; R.render(q.s, q.cam);
      if (r) { q.tr.viewport.set(r[0], r[1], r[2], r[3]); R.setRenderTarget(q.tr); const V = cam.view, en = !!(V && V.enabled), b = en ? { ...V } : { fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }; vo = en ? { ...V } : 1;   /* inside the view window already set (the play lens shift) */
        cam.view = { enabled: true, fullWidth: b.fullWidth, fullHeight: b.fullHeight, offsetX: b.offsetX + r[0] / Wl * b.width, offsetY: b.offsetY + (Hl - r[1] - r[3]) / Hl * b.height, width: r[2] / Wl * b.width, height: r[3] / Hl * b.height }; cam.updateProjectionMatrix(); }
      cam.layers.set(KL.fxLayer); R.autoClear = false; if (KL.fxPre) KL.fxPre(); try { drawAgain(R, S, cam); } finally { if (KL.fxPost) KL.fxPost(); } }   /* (1758) fxPre: additive fx add colour but no ALPHA here (alpha = cover: it dimmed her behind a glow) */   /* 3b. the transparent fx in front of her, low res */
  } finally { cam.layers.mask = mask; R.autoClear = ac; S.background = bg; R.shadowMap.autoUpdate = sau; R.setClearColor(cc, ca); if (vo) { if (vo === 1) { cam.view.enabled = false; } else cam.view = vo; cam.updateProjectionMatrix(); } if (hb) { hbOff(q.hr); if (q.tr) hbOff(q.tr); } }
  q.mg.uniforms.tW.value = q.wr.texture; q.mg.uniforms.tH.value = q.hr.texture; q.mg.uniforms.uT.value = fx ? 1 : 0; q.mg.uniforms.tT.value = fx ? q.tr.texture : q.wr.texture; q.me.material = q.mg;
  /* 4. merged: only his box. The rest of the screen is the world as it is, and the grade + the bloom read that straight from its own target (uHb) */
  const r4 = KL.lite && hb ? bx(W, H) : null, m1 = (v, n) => (v <= 0 ? -1 : (v + 1) / n), m2 = (v, n) => (v >= n ? 2 : (v - 1) / n); if (r4) q.hb.set(m1(r4[0], W), m1(r4[1], H), m2(r4[0] + r4[2], W), m2(r4[1] + r4[3], H)); else q.hb.set(-1, -1, 2, 2);
  R.setRenderTarget(q.rt); if (r4) { R.clear(true, false, false); hbOn(q.rt, r4); const a0 = R.autoClear; R.autoClear = false; try { R.render(q.s, q.cam); } finally { R.autoClear = a0; hbOff(q.rt); } } else R.render(q.s, q.cam); }
/* FILTER (KL.flt, perf LOOK > FILTER: OFF / PIXEL / TOON; 05zh_filter.js owns the switches). TOON is no pass of its own: its ink is the last lines of the
   composite (INK above), straight to the screen. Only PIXEL still needs one: it renders the WHOLE pipeline at 1/PIXEL SIZE into q.ft and upscales it nearest, with a
   palette and outlines, the camera snapped to the low-res grid (STABLE). The old-TV look (CRT) is gone for good (Colin, Dec 24). */
function fltMat() { return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    uniforms: { tC: { value: null }, uLo: { value: new THREE.Vector2(1, 1) }, uPx: { value: 3 }, uOff: { value: new THREE.Vector2() } },
    fragmentShader: 'uniform sampler2D tC; uniform vec2 uLo, uOff; uniform float uPx; varying vec2 vUv; void main() { vec2 lp = floor(gl_FragCoord.xy / uPx + uOff); gl_FragColor = vec4(texture2D(tC, (lp + 0.5) / uLo).rgb, 1.0); }' }); }
/* the palettes (sRGB): ramps of the game's look -- violet-navy shade, cyan, magenta, neutrals, warm skin / brick, orange-yellow, a little green */
const FLT_R = [['07050f', '1b1636', '2e2b5e', '4b3f8f', '7a6fc0', 'b4a9ec'], ['0c2a3c', '155a7a', '1d9bd1', '2de2ff', '8cf2ff'], ['2a0a2a', '7a1d6e', 'b8248c', 'e0309f', 'ff8ad8'],
  ['3a3a4a', '5d5d78', '8a8aa8', 'c0c0d4', 'ffffff'], ['3d1f1a', '7a3e2a', 'b8743f', 'd9b38c', 'f2dcc0'], ['c84a2a', 'ff8a3d', 'ffe066'], ['1f4a3a', '3e8a5a', '8fd07a']];
const FLT_P16 = ['07050f', '1b1636', '2e2b5e', '4b3f8f', '155a7a', '1d9bd1', '2de2ff', 'b8f6ff', 'ffffff', '7a1d6e', 'e0309f', 'ff8ad8', '8f5450', 'e0aa88', 'ff8a3d', 'ffe066'];   /* 8f5450 + e0aa88: her skin in shade + light (a grey had taken the slot and turned her violet at night) */
function fltPal(n) { const h = x => [parseInt(x.slice(0, 2), 16) / 255, parseInt(x.slice(2, 4), 16) / 255, parseInt(x.slice(4, 6), 16) / 255];
  if (n === 16) return FLT_P16.map(h); const R = FLT_R.map(r => r.map(h)), P = [].concat(...R); if (n === 32) return P.slice(0, 32);
  const out = R.map(r => r.slice()); let k = 0; while (out.reduce((a, r) => a + r.length, 0) < 64) { const r = out[k % out.length], R0 = R[k % R.length]; const j = (Math.floor(k / out.length) % Math.max(1, R0.length - 1));
    const a = R0[j], b = R0[Math.min(j + 1, R0.length - 1)]; r.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); k++; } return [].concat(...out).slice(0, 64); }
/* INK FX MASK (TOON ink on only): every world object drawing a TRANSPARENT / no-depth / additive material (fire sheets, puffs, sparks, glass, holograms)
   joins layer 6 (the hero hi-res fx layer: the same rule as 10 hiresTick, swept here every 30 frames so it works on the plain path too; sky domes and
   other huge things -- radius > 60 m -- left out or they would mask everything); that layer is drawn again at HALF res into q.fm over the world's own
   depth (copied in), so only what is IN FRONT survives, and the ink is skipped wherever it covers. One extra pass of just those objects. */
const INKFX = { L: 6, t: 0, on: true, every: 3, f: 0 };   /* every: the mask is drawn anew every 3rd frame, at a quarter of the size: it is soft, and it was a third draw of every see-through thing (about 34 draws) in every frame */
KL.inkfx = INKFX;
function inkFxMat(m) { return !!m && m.visible !== false && (m.transparent || m.depthWrite === false || (m.blending !== undefined && m.blending !== THREE.NormalBlending && m.blending !== THREE.NoBlending)); }
function inkMask(R, S, cam, q, W, H, hi) { const L = INKFX.L;
  if ((INKFX.t -= 1) <= 0) { INKFX.t = 30; S.traverse(o => { if (!o.material || o.userData.noInkMask || !o.layers.isEnabled(0)) return; const g = o.geometry; if (g && !o.isSprite) { if (!g.boundingSphere) try { g.computeBoundingSphere(); } catch (e) { return; }
      const r = g.boundingSphere ? g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) : 0; if (r > 60 || !isFinite(r)) return; }
    if (Array.isArray(o.material) ? o.material.some(inkFxMat) : inkFxMat(o.material)) o.layers.enable(L); }); }
  const w = Math.max(1, W >> 2), h = Math.max(1, H >> 2);
  if (!q.fm || q.fm.width !== w || q.fm.height !== h) { if (q.fm) q.fm.dispose(); q.fm = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false }); }
  if (!q.idz) q.idz = new THREE.ShaderMaterial({ uniforms: { tZ: { value: null }, tZh: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D tZ; uniform sampler2D tZh; varying vec2 vUv; void main() { gl_FragDepth = min(texture2D(tZ, vUv).r, texture2D(tZh, vUv).r); gl_FragColor = vec4(0.0); }', depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, colorWrite: false, toneMapped: false });
  const zA = hi ? q.wr && q.wr.depthTexture : q.rt.depthTexture, zB = hi ? q.hr && q.hr.depthTexture : zA; if (!zA) { q.fmOn = false; return; }
  const mask = cam.layers.mask, ac = R.autoClear, bg = S.background, sau = R.shadowMap.autoUpdate, cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), fog = S.fog;
  try { R.setRenderTarget(q.fm); R.setClearColor(0x000000, 0); R.clear(true, true, false); q.idz.uniforms.tZ.value = zA; q.idz.uniforms.tZh.value = zB; q.me.material = q.idz; R.render(q.s, q.cam);
    cam.layers.set(L); R.autoClear = false; S.background = null; R.shadowMap.autoUpdate = false; drawAgain(R, S, cam); q.fmOn = true; }
  finally { cam.layers.mask = mask; R.autoClear = ac; S.background = bg; R.shadowMap.autoUpdate = sau; R.setClearColor(cc, ca); S.fog = fog; } }
function fltPass(R, q, F, prevT, W, H) { if (!q.fl) q.fl = fltMat(); const m = q.fl, U = m.uniforms; U.tC.value = q.ft.texture; U.uLo.value.set(W, H); U.uPx.value = F.px; U.uOff.value.set(F.off ? F.off[0] : 0, F.off ? F.off[1] : 0);
  q.me.material = m; R.setRenderTarget(prevT); R.render(q.s, q.cam); }
/* NEAR THINGS FIRST (Dec 24): three sorts solid things by material before distance, so the ground and the far walls were worked out and then painted over. Now by distance, in steps of 4 m so that
   things of one material still go together; what is huge (the ground, the far hills) goes last. Same picture */
const nearKey = i => { const o = i.object, g = o.geometry; let b = o.userData.big; if (b === undefined) { const c = g && g.boundingSphere; b = c ? (c.radius * o.matrixWorld.getMaxScaleOnAxis() > 60 ? 1 : 0) : 0; if (c) o.userData.big = b; } return b ? 1e6 : i.z; };
function nearFirst(a, b) { if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder; if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  const za = Math.floor(nearKey(a) / 4), zb = Math.floor(nearKey(b) / 4); return za - zb || a.material.id - b.material.id || a.z - b.z || a.id - b.id; }

/* HIS SHADOW (Dec 24): three only puts in the shadow map what the CAMERA can see, and in the sharp mode the world is drawn with his layer off, so he cast none. His layer is on
   for the shadow map alone */
function heroShade(R) { const M = R.shadowMap, r0 = M.render; M.render = function (l, s, c) { const m = c.layers.mask; if (KL.heroShadow && KL.heroLayer && KL.hiK > 0) c.layers.enable(KL.heroLayer); try { return r0.call(this, l, s, c); } finally { c.layers.mask = m; } }; }

/* THE WEAPONS IN THE SACK (Dec 24): a dozen weapon models wait hidden in the scene with ~100 bones each, and three worked out the place of every bone every frame, seen or not. A hidden
   one rests now; the frame it is shown it is worked out whole */
const _rest = Object.getPrototypeOf(THREE.Scene.prototype).updateMatrixWorld; let restN = 0;
function restView(f) { if (!this.visible) { this.userData.rested = true; return; } if (this.userData.rested) { this.userData.rested = false; f = true; } _rest.call(this, f); }
function restSweep(S) { if (!KL.rest || (restN++ % 90)) return; for (const o of S.children) if (/ view$/.test(o.name) && !Object.prototype.hasOwnProperty.call(o, 'updateMatrixWorld')) o.updateMatrixWorld = restView; }

export function postDraw(R, S, cam) {
  restSweep(S); const q = postQuad(R); if (!q.shd) { q.shd = 1; heroShade(R); } if (q.near !== KL.near) { q.near = KL.near; R.setOpaqueSort(KL.near ? nearFirst : null); }
  /* (FILTER) debug bench: KL.fltBench = { n } runs the WHOLE post (scene, bloom, composite, filter) n more times, synced by a 1-px readPixels at both ends;
     the ms per run lands in .ms (its cost includes what PIXEL saves by drawing the scene small) */
  if (KL.fltBench && !q.inB) { const B = KL.fltBench, g = R.getContext(), px = new Uint8Array(4), pt = R.getRenderTarget(); KL.fltBench = null; q.inB = 1;
    try { R.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < (B.n || 10); i++) postDraw(R, S, cam);
      R.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); B.ms = (performance.now() - t0) / (B.n || 10); } finally { q.inB = 0; R.setRenderTarget(pt); } } R.getDrawingBufferSize(q.sz); const ex = R.extensions, hf = ex.has('EXT_color_buffer_half_float') || ex.has('EXT_color_buffer_float');
  const F = KL.flt && KL.flt.mode !== 'OFF' ? KL.flt : null, PX = !!F && F.mode === 'PIXEL', Wd = q.sz.x, Hd = q.sz.y, W = PX ? Math.ceil(Wd / F.px) : Wd, H = PX ? Math.ceil(Hd / F.px) : Hd;
  const TN = !!F && F.mode === 'TOON', tz = TN && !!F.tOut && R.capabilities.isWebGL2;   /* (FILTER > TOON) the ink reads the scene's depth: a depth texture, no MSAA (FXAA stands in) */
  const wz = ((PX && !!F.outl) || tz) && R.capabilities.isWebGL2; /* (FILTER) PIXEL renders everything at 1/px; OUTLINES want the scene's depth as a texture */
  /* (optimization pass) MSAA AT LOW RES: below a 1.0 pixel ratio (RES AUTO sinking toward its floor = the GPU can't keep up) the scene target takes 2
     samples, not 4 (KL.msaaLow, default on; perf panel MSAA AT LOW RES 2x / 4x) */
  const ms = !PX && !tz && (KL.aa === 'MSAA' || KL.aa === 'MSAA+FXAA') && R.capabilities.isWebGL2 ? Math.min(KL.msaaMax || 4, KL.msaaLow && R.getPixelRatio() < .999 ? 2 : 4) : 0;
  const mk = (w, h, depth, smp = 0) => new THREE.WebGLRenderTarget(w, h, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: depth, stencilBuffer: depth, samples: smp }); // (stencil: the x-ray, build 127)
  const hi = !PX && KL.hiK > 0 && KL.hiK < .999 && KL.heroLayer && R.capabilities.isWebGL2;
  if (!hi && (!q.rt || q.rtHi || q.rt.width !== W || q.rt.height !== H || q.rt.samples !== ms || !!q.rt.depthTexture !== wz)) { if (q.rt) { q.rt.depthTexture && q.rt.depthTexture.dispose(); q.rt.dispose(); } q.rt = mk(W, H, true, ms); q.rtHi = 0;
    if (wz) { q.rt.depthTexture = new THREE.DepthTexture(W, H); q.rt.depthTexture.format = THREE.DepthStencilFormat; q.rt.depthTexture.type = THREE.UnsignedInt248Type; } }
  if (PX && (!q.ft || q.ft.width !== W || q.ft.height !== H)) { if (q.ft) q.ft.dispose(); q.ft = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); }
  if (!PX && q.ft) { q.ft.dispose(); q.ft = null; }
  const bd = KL.bloomDiv === 4 ? 2 : 1, bw = W >> bd, bh = H >> bd; /* bloom target size */
  if (!q.B.length || q.B[0].width !== bw || q.B[0].height !== bh) { for (const b of q.B) b.dispose(); q.B = [mk(bw, bh, false), mk(bw, bh, false)]; }
  const prevT = R.getRenderTarget();
  /* (FILTER) PIXEL > STABLE: the camera snapped to the low-res grid in its own plane for the scene render, the remainder (in low px) shifts the upscale */
  let snp = null; if (PX && F.stable && cam.isPerspectiveCamera && !cam.parent) { cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, P = cam.position;
    const s = 2 * Math.max(1, Math.round((F.focus || 8) * 2) / 2) * Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1) / H;
    const pr = P.x * e[0] + P.y * e[1] + P.z * e[2], pu = P.x * e[4] + P.y * e[5] + P.z * e[6], dr = pr - Math.round(pr / s) * s, du = pu - Math.round(pu / s) * s;
    snp = P.clone(); P.x -= e[0] * dr + e[4] * du; P.y -= e[1] * dr + e[5] * du; P.z -= e[2] * dr + e[6] * du; F.off = [dr / s, du / s]; } else if (F) F.off = null;
  const lm = cam.layers.mask; if (PX && KL.heroLayer && KL.hiK > 0) cam.layers.enable(KL.heroLayer);   /* (FILTER) PIXEL draws her in the one low-res pass: her layer joins the camera */
  try { if (hi) hiPass(R, S, cam, q, W, H, hf, ms); else { R.setRenderTarget(q.rt); R.render(S, cam); } }
  finally { cam.layers.mask = lm; if (snp) { cam.position.copy(snp); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } }
  /* (frame-rate pass, his AA A/B: MSAA 56 fps, OFF 40, FXAA 39-52) the MSAA path ends with three's resolve, which INVALIDATES the multisample depth +
     stencil -- on a tile GPU they are never written out. The plain (OFF / FXAA) target kept its depth + stencil, so every frame the GPU stored a full-
     screen depth-stencil buffer nobody reads again. Nothing after this samples it (bloom + composite read the colour only): drop it the same way. */
  if (!hi && !ms && !wz && R.capabilities.isWebGL2) { const gl = R.getContext(); R.setRenderTarget(q.rt); try { gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_STENCIL_ATTACHMENT]); } catch (e) {} }
  // BLOOM: half-res bright pass, then a horizontal and a vertical blur
  const HI = hi && KL.lite; if (!!q.bpHi !== !!HI) { q.bpHi = HI; q.bp.defines = HI ? { HI: 1 } : {}; q.bp.needsUpdate = true; } if (HI) for (const u of [q.bp.uniforms, q.m.uniforms]) { u.tW.value = q.wr.texture; u.uHb.value.copy(q.hb); }
  q.me.material = q.bp; q.bp.uniforms.tD.value = q.rt.texture; q.bp.uniforms.uT.value = KL.bloomT; q.bp.uniforms.uOff.value.set(bd === 2 ? 1 / W : 0, bd === 2 ? 1 / H : 0); R.setRenderTarget(q.B[0]); R.render(q.s, q.cam);
  q.me.material = q.bl; q.bl.uniforms.tD.value = q.B[0].texture; q.bl.uniforms.uDir.value.set(1 / (W >> 1), 0); /* the same step in screen space at either size */ R.setRenderTarget(q.B[1]); R.render(q.s, q.cam);
  q.bl.uniforms.tD.value = q.B[1].texture; q.bl.uniforms.uDir.value.set(0, 1 / (H >> 1)); R.setRenderTarget(q.B[0]); R.render(q.s, q.cam);
  // the composite, to the screen (the renderer's ACES + sRGB apply here)
  const U = q.m.uniforms; q.me.material = q.m;
  U.tD.value = q.rt.texture; U.tB.value = q.B[0].texture; U.uPx.value.set(1 / W, 1 / H); U.uFx.value = KL.aa === 'FXAA' || KL.aa === 'MSAA+FXAA' ? 1 : 0; U.uSh.value = KL.sharpen; U.uBk.value = KL.bloomK;
  { const G = KL.cg; const on = !!G && (G.exp !== 0 || G.con !== 1 || G.sat !== 1 || G.temp !== 0 || G.tint !== 0 || G.lift !== 0 || G.gamma !== 1 || G.gain !== 1 || G.vig !== 0); U.uCG.value = on ? 1 : 0;   /* COLOUR (05zi) */
    if (on) { U.uCon.value = G.con; U.uCSat.value = G.sat; U.uCMul.value.set(1 + .12 * G.temp, 1 - .1 * G.tint, 1 - .12 * G.temp); U.uLGG.value.set(G.lift, G.gamma, G.gain); U.uCVig.value = G.vig; } }
  U.uVig.value = KL.vig; U.uAsp.value = W / Math.max(1, H); U.uWarm.value.copy(KL.warm); U.uSat.value = KL.sat; U.uExp.value = KL.exposure * (KL.cg && KL.cg.exp ? Math.pow(2, KL.cg.exp) : 1); if (KL.warp) { U.uWp.value.copy(KL.warp); U.uWp.value.z *= KL.wscr != null ? KL.wscr : 1; } else U.uWp.value.z = 0;   /* the combo ripple follows SCREEN WARP (03b) */
  { const S = KL.wsrc; U.uWn.value = S ? S.n : 0; if (S && S.c) U.uWc.value.copy(S.c); else U.uWc.value.z = 0; if (S) for (let i = 0; i < S.n; i++) { U.uWa.value[i].copy(S.a[i]); U.uWb.value[i].copy(S.b[i]); } } /* GRID WARP LOCAL (03b) */
  const ik2 = tz && hi, fd = (!F ? '' : PX ? 'FT+FPX' : tz ? ik2 ? 'FT+INK2' : 'FT+INK' : 'FT') + (KL.lite ? '+L' : '') + (HI ? '+H' : ''); if ((q.fd || '') !== fd) { q.fd = fd; q.m.defines = !F ? {} : PX ? { FT: 1, FPX: 1 } : tz ? ik2 ? { FT: 1, INK: 1, INK2: 1 } : { FT: 1, INK: 1 } : { FT: 1 }; if (KL.lite) q.m.defines.LITE = 1; if (HI) q.m.defines.HI = 1; q.m.needsUpdate = true; }
  if (PX) { U.uOut.value = F.outl && q.rt.depthTexture ? 1 : 0; U.tZ.value = q.rt.depthTexture || null; U.uNF.value.set(cam.near, cam.far);
    const n = F.pal | 0; if (n !== q.fpn) { q.fpn = n; if (n) fltPal(n).forEach((c, i) => U.uPal.value[i].set(c[0], c[1], c[2])); } U.uPN.value = n; U.uDith.value = F.dith ? 1 : 0; U.uDS.value = n === 16 ? .12 : n === 32 ? .09 : .07; }
  if (F) { U.uTM.value = R.toneMapping; U.uTE.value = R.toneMappingExposure; if (PX) U.uFx.value = 0; if (tz && KL.aa !== 'OFF') U.uFx.value = 1; if (!tz || !INKFX.on) q.fmOn = false; else if (!q.fm || (INKFX.f = (INKFX.f + 1) % INKFX.every) === 0) { const pt = R.getRenderTarget(); try { inkMask(R, S, cam, q, W, H, hi); } catch (e) { q.fmOn = false; } R.setRenderTarget(pt); q.me.material = q.m; } if (tz) { U.tZ.value = hi ? q.hr.depthTexture : q.rt.depthTexture; U.tZw.value = hi ? q.wr.depthTexture : null; U.uFxM.value = q.fmOn ? 1 : 0; U.tFx.value = q.fmOn ? q.fm.texture : null;
      U.uInk.value = (F.tW || 1) * Math.max(1, Math.round(R.getPixelRatio() * .75)); U.uInkB.value = F.blend != null ? Math.min(1, Math.max(0, F.blend)) : 1; U.uNF.value.set(cam.near, cam.far); }
    if (PX) { R.setRenderTarget(q.ft); R.render(q.s, q.cam); fltPass(R, q, F, prevT, W, H); return; } }
  R.setRenderTarget(prevT); R.render(q.s, q.cam);
}
