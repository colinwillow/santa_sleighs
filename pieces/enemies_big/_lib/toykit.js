// TOY KIT: bodies for the game's own small enemies, built with the rig's shapes but handed over as plain named meshes (the game flaps them, cuts them and throws them about itself).
// One material, on the big enemies' paint sheet. The swatch and its brightness ride in the uv (hundreds), because the game's merges keep only position, normal and uv.
import { THREE, Rig } from './rig.js';
import { tex } from '../../_kit/kit.js';
export const MINT = 16, AMBER = 17;

const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 165, 230, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
/* the paint, put on a material (a clone loses it: call it again) */
export function paint(m) { if (m.userData.toyPaint && m.onBeforeCompile.toy) return m; m.userData.toyPaint = 1; m.userData.noAccent = 1; m.userData.glowP = 1; const f = m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 toyP, toyL = vec3(0.); { float c = floor(vMapUv.x / 100.), b = floor(vMapUv.y / 100.) * .1; vec2 g = vMapUv - vec2(c, floor(vMapUv.y / 100.)) * 100. - 50., f = abs(fract(g * .5) * 2. - 1.);
      if (c > 15.5) { toyP = c > 16.5 ? vec3(1., .55, .16) : vec3(.03, .72, .27); toyL = toyP * 1.15; } else { if (c == 10.) { bool r = fract(g.x + g.y) < .5; c = r ? 1. : 9.; }
        vec2 u = (vec2(mod(c, 4.), 3. - floor(c / 4.)) + (8. + f * 240.) / 256.) * .25; toyP = b * textureGrad(map, u, dFdx(g) * .234, dFdy(g) * .234).rgb; toyL = toyP * .3; } diffuseColor.rgb *= toyP; if (!gl_FrontFacing) diffuseColor.rgb *= .35; }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = totalEmissiveRadiance * (.35 + toyP) + toyL;'); };
  f.toy = 1; m.customProgramCacheKey = () => 'toyflier'; return m; }
let MAT = null; export const mat = () => MAT ||= paint(new THREE.MeshToonMaterial({ gradientMap: RAMP, map: tex(new URL('./sheet.webp', import.meta.url).href), side: THREE.DoubleSide }));

/* pieces are drawn with the rig's shapes; here each becomes a plain geometry of its own, about its pivot */
export function shop() { const rig = new Rig(31), G = {}; return { part(name, f) { const n0 = rig.nv, i0 = rig.i.length, P = rig.part(name); f(P); const n = rig.nv - n0, g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const k = n0 + i, l = Math.max(rig.c[k * 3], rig.c[k * 3 + 1], rig.c[k * 3 + 2]); uv[i * 2] = rig.t[k * 3] + rig.t[k * 3 + 2] * 100 + 50; uv[i * 2 + 1] = rig.t[k * 3 + 1] + Math.round(Math.min(4, l) * 10) * 100 + 50; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rig.p.slice(n0 * 3)), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rig.n.slice(n0 * 3)), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(rig.i.slice(i0).map(v => v - n0)); return G[name] = g; }, G }; }
export const node = (o, name, at = [0, 0, 0]) => { o.name = name; o.position.set(...at); return o; };

