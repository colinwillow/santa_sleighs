// THE SNOW OF THE WORLD: one material for every street, field and hill. The painted ground sheet (pieces/surfaces), with what a repeated picture cannot give: long soft drifts, bare patches, packed snow and wheel ruts
// on the roads, no pattern far away. snowMat({ low }) for a mesh made with Sheet (attributes uv, surf, lit, color; position in the place's own metres). Owner: LAYOUT
// SNOW_MARKS: furrows and craters. map = a texture (r .5 = untouched, less = pressed in, more = thrown up), x, z = its middle in the place's metres, size = metres it covers. WEAPONS NICE draws it.
import { THREE, mat } from '../../_kit/kit.js'; import { where, sheetTexture } from '../../surfaces/surfaces.js';
export const SNOW_MARKS = { map: null, x: 0, z: 0, size: 48 };
export const ROAD_M = 4.76, ROAD_MID = 5;
let none = null; const mats = new Map(), blank = () => none ||= (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })();
export function snowMat({ low = false, self = .16 } = {}) { const k = low + '|' + self; if (mats.has(k)) return mats.get(k);
  const L = n => where('ground.' + n).layer + '.', m = new THREE.MeshToonMaterial({ gradientMap: mat().gradientMap, vertexColors: true }), U = { uSurf: { value: sheetTexture('ground') }, uMark: { value: blank() }, uMk: { value: new THREE.Vector4(0, 0, 48, 0) } };
  m.onBeforeRender = () => { const S = SNOW_MARKS; U.uMark.value = S.map || blank(); U.uMk.value.set(S.x, S.z, S.size, S.map ? 1 : 0); };
  m.onBeforeCompile = q => { Object.assign(q.uniforms, U);
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
      attribute float surf, lit; varying vec2 vSuv; varying float vLay, vLit, vFar; varying vec3 vSp;`).replace('#include <project_vertex>', `#include <project_vertex>
      vSuv = uv; vLay = surf; vLit = lit; vSp = position; vFar = length(mvPosition.xyz);`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uSurf; uniform sampler2D uMark; uniform vec4 uMk; varying vec2 vSuv; varying float vLay, vLit, vFar; varying vec3 vSp;
      vec3 surfAt(vec2 u, float l) { return texture(uSurf, vec3(u, l)).rgb; }
      /* long waves that never repeat in sight: -1 .. 1 */
      float drift(vec2 p) { vec2 q = p + 9. * vec2(sin(p.y * .037 + 1.), sin(p.x * .031 + 2.)); return (sin(q.x * .071 + q.y * .043) + sin(q.y * .097 - q.x * .029 + 1.7) * .7 + sin(q.x * .163 + q.y * .211) * .35) / 2.05; }`).replace('#include <map_fragment>', `
      { float lay = floor(vLay + .5); vec2 w = vSp.xz; float d = drift(w), far = smoothstep(26., 150., vFar); vec3 c;
        if (lay == ${L('powder')} || lay == ${L('trodden')}) {
          /* the picture twice, turned and at another size, changing places over the ground; far away only its mean colour */
          vec3 a = surfAt(vSuv, lay), b = surfAt(mat2(.8, -.6, .6, .8) * w / 17. + .37, ${L('powder')}); c = mix(a, b, smoothstep(-.35, .45, d + (a.b - .8) * .6)); vec3 mean = vec3(.47, .425, .82); c = mix(c, mean * (lay == ${L('trodden')} ? .84 : 1.), far * .82);
          /* drifts: moonlit backs, blue hollows */
          float e = drift(w + vec2(3.2, 1.8)) - d; c *= 1. + clamp(e * 1.7, -.13, .11) * (1. - far * .45); c *= mix(vec3(.9, .93, 1.), vec3(1.04, 1.02, 1.), smoothstep(-.7, .6, d));
          ${low ? '' : `/* wind has blown it bare here and there */ float g = smoothstep(.79, .93, drift(w * 1.9 + 71.) + (a.r - .45) * .5) * step(.5, 1. - lay); if (g > .01) c = mix(c, surfAt(w / 2.6, ${L('winterGrass')}) * .8, g * .75);`}
        } else if (lay == ${L('street')}) {
          /* a road in winter: packed snow, wheel ruts worn darker, tar only where the ruts are deepest */
          float x = vSuv.x * ${ROAD_M.toFixed(2)} - ${ROAD_MID.toFixed(1)}, s = w.x * .05 + w.y * .043, wob = .16 * sin(s * 3.1) + .09 * sin(s * 7.7 + 1.); vec3 tar = surfAt(vSuv, lay), sn = surfAt(w / 3.4, ${L('trodden')});
          float r1 = abs(abs(x + wob) - 1.05), r2 = abs(abs(x + wob * .7) - 2.75), rut = max(1. - smoothstep(.16, .52, r1), .8 * (1. - smoothstep(.16, .5, r2))), n = d * .5 + .5, wear = rut * (.45 + .55 * n) + .22 * smoothstep(.62, .95, n) + (tar.b - .16) * -1.1 + (.5 - sn.b) * .35;
          c = mix(sn * vec3(1.02, 1., 1.02), vec3(.215, .215, .42), .75 * smoothstep(.1, .55, wear)); c = mix(c, tar * 1.15, smoothstep(.5, .78, wear)); c = mix(c, vec3(.32, .3, .6), far * .55);
        } else if (lay == ${L('cobbles')}) {
          /* cobbles: trodden snow lies in the joints and in patches, thicker along the houses */
          c = surfAt(vSuv, lay); vec3 sn = surfAt(w / 3.4, ${L('trodden')}); float x = abs(vSuv.x * 2.8 - ${ROAD_MID.toFixed(1)}); float k = smoothstep(.42, .7, d * .28 + .36 + .11 * smoothstep(1., 4., x) + (sn.b - .8) * .7 + (.42 - c.b) * .5); c = mix(c * 1.1, sn, k * .9); c = mix(c, vec3(.4, .37, .66), far * .55);
        } else c = surfAt(vSuv, lay);
        if (uMk.w > .5) { vec2 u = (w - uMk.xy) / uMk.z + .5; vec2 i = min(u, 1. - u); float in1 = smoothstep(0., .04, min(i.x, i.y)); if (in1 > 0.) { float px = 1. / 256.; float h = texture2D(uMark, u).r - .5, hx = texture2D(uMark, u + vec2(px, 0.)).r - .5, hz = texture2D(uMark, u + vec2(0., px)).r - .5; float sl = clamp(((h - hx) * .8 + (h - hz) * .5) * 5., -.45, .4); c *= 1. + sl * in1; c = mix(c, c * vec3(.6, .66, .86), in1 * smoothstep(.03, .3, -h)); c = mix(c, c * 1.12, in1 * smoothstep(.04, .3, h)); } }
        diffuseColor.rgb *= c; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (${self.toFixed(3)} + vLit);`); };
  m.customProgramCacheKey = () => 'worldsnow' + k; mats.set(k, m); return m; }
