// LIGHT FOR WHOEVER WALKS IN. A place adds no scene light (that would recompile every material in the game); instead it returns light(model), which teaches the
// model's own materials the place's lamps, a soft fill and a warm rim. Needs only three.js, so any place can use it:
//   import { placeLight } from '../../interiors/_lib/actorlight.js';
//   return { root, light: placeLight(root, { lamps: [{ at: [2, 3, 1], color: 0xffb060, k: 2, r: 3 }], up: 0xb0a0d8, down: 0x7c6cac }), ... };
//   the game: const undo = piece.light(model);  ... when the model leaves: undo();
import * as THREE from 'three';
/* the pierced night-light (THE STAR ROOM): stars(direction from the lamp, distance) = 0..1; needs uT and uStar */
export const STAR_GLSL = `float star(vec2 p, float r){ const vec2 a = vec2(.809017, -.587785), b = vec2(-.809017, -.587785); p.x = abs(p.x); p -= 2.0 * max(dot(a, p), 0.0) * a; p -= 2.0 * max(dot(b, p), 0.0) * b; p.x = abs(p.x); p.y -= r; vec2 q = .45 * vec2(-b.y, b.x) - vec2(0.0, 1.0); float h = clamp(dot(p, q) / dot(q, q), 0.0, r); return length(p - q * h) * sign(p.y * q.x - p.x * q.y); }
    float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float stars(vec3 d, float dist){ float el = asin(clamp(d.y, -1.0, 1.0)) / .3, row = floor(el), ce = cos((row + .5) * .3), n = max(3.0, floor(ce * 17.0)), dir = mod(row, 2.0) < .5 ? 1.0 : -.6, az = (atan(d.z, d.x) + uStar.y * dir) / 6.28318 * n, col = mod(floor(az), n); vec2 k = vec2(col, row), f = vec2(fract(az) - .5, fract(el) - .5) * vec2(6.28318 / n * ce, .3); float h = hs(k + 3.1); if (h < .24) return 0.0; f += (vec2(hs(k + 7.7), hs(k + 1.3)) - .5) * .07; f += sin(uT * 31.0 + h * 40.0) * .012 * uStar.z; float an = (h - .5) * 1.6 + sin(uT * .6 + h * 9.0) * .2, r = .055 + .045 * hs(k + 5.5); f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f; float so = .004;
      float v = h > .84 ? max(length(f) - r * 1.1, r * .92 - length(f - vec2(r * .55, r * .2))) : star(f, r); return smoothstep(so, -so, v); }`;
/* CHARACTERS. The room adds no scene light, so whoever walks in must be given its light: actorLight(model, uniforms) teaches the model's own materials the
   fire, the lamps, the hall light, a soft warm fill and a warm rim (so nobody goes black from behind). Returns undo(); undo.soot(0..1) blackens him in patches (he came down a chimney). Costs one shader build per material, once. */
export function actorLight(obj, u, { fill = .42, rim = 1 } = {}) { const done = [], K = ['uFire', 'uFireHi', 'uFireR', 'uFlick', 'uUp', 'uDown', 'uLp', 'uLc', 'uDoor', 'uDoorP', 'uDoorC', 'uRoomInv'], soot = { value: 0 }, st = !!(u.uStar && u.uStar.value.x > 0); if (st) K.push('uStar', 'uStarC', 'uT');
  obj.traverse(o => { if (!o.isMesh || o.name === 'ink') return; for (const m of [].concat(o.material)) { if (!m.isMeshStandardMaterial && !m.isMeshToonMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial || done.some(d => d.m === m)) continue; const was = m.onBeforeCompile, key = m.customProgramCacheKey; done.push({ m, was, key });
    m.onBeforeCompile = function (s, r) { was.call(this, s, r); for (const k of K) s.uniforms[k] = u[k]; s.uniforms.uSoot = soot; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uRoomInv; varying vec3 vRoomP;').replace('#include <project_vertex>', '#include <project_vertex>\nvRoomP = (uRoomInv * modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uFire, uFireHi, uUp, uDown, uLc[6], uDoorP, uDoorC; uniform vec4 uLp[6], uDoor; uniform float uFireR, uFlick, uSoot; uniform mat4 uRoomInv; varying vec3 vRoomP;${st ? '\n      uniform vec4 uStar; uniform vec3 uStarC; uniform float uT;\n' + STAR_GLSL : ''}`).replace('#include <opaque_fragment>', `{ vec3 rn = normalize(mat3(uRoomInv) * inverseTransformDirection(normal, viewMatrix)), d = uFire + vec3(0.0, .5, 0.0) - vRoomP; float l = length(d), a = 1.0 / (1.0 + l * l / (uFireR * uFireR)); d /= l; float nf = dot(rn, d); vec3 warm = uFireHi * a * a * uFlick;
        vec3 li = mix(uDown, uUp, rn.y * .5 + .5) * ${fill.toFixed(2)} + warm * smoothstep(-.15, .9, nf) * .2; vec3 near = warm * .45;
        for (int i = 0; i < 6; i++) { vec3 q = uLp[i].xyz - vRoomP; float e = length(q), w = 1.0 / (1.0 + e * e / (uLp[i].w * uLp[i].w)) * smoothstep(uLp[i].w * 3.2, uLp[i].w * 1.4, e); li += uLc[i] * w * clamp(dot(rn, q / e) * .6 + .4, 0.0, 1.0) * .5; near += uLc[i] * w * .35; }
        if (uDoorC.r > .01) { vec3 r = vRoomP - uDoorP; float s = (uDoor.z - uDoorP.z) / min(r.z, -.01), x = uDoorP.x + r.x * s; float w = step(uDoor.x, x) * step(x, uDoor.y); li += uDoorC * w * clamp(dot(rn, -normalize(r)), 0.0, 1.0) * .6; near += uDoorC * w * .3; }
        ${st ? 'li += uStarC * stars(-d, l) * clamp(nf * 1.6 + .3, 0.0, 1.0) * uStar.x * .5;' : ''}
        float fr = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); fr = smoothstep(.52, .86, fr) * (.45 + .55 * smoothstep(-.4, .6, nf + rn.y * .3));
        outgoingLight += diffuseColor.rgb * li + (diffuseColor.rgb * .55 + .16) * fr * (near + vec3(.95, .52, .24)) * ${rim.toFixed(2)};
        #ifdef USE_MAP
        if (uSoot > .01) { vec2 q = vMapUv * 9.0; float b = sin(q.x * 2.1 + sin(q.y * 1.7) * 1.6) * sin(q.y * 2.3 + sin(q.x * 1.3) * 1.9) * .5 + .5; outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.055))) + vec3(.012, .008, .016), smoothstep(1.02 - uSoot * .85, 1.2 - uSoot * .85, b) * .9); }
        #endif
      }
      #include <opaque_fragment>`); };
    m.customProgramCacheKey = function () { return key.call(this) + '|room' + fill + rim + st; }; m.needsUpdate = true; } });
  const undo = () => { for (const { m, was, key } of done) { m.onBeforeCompile = was; m.customProgramCacheKey = key; m.needsUpdate = true; } }; undo.soot = k => { soot.value = k; }; return undo; }

/* the same for a street or a yard: up to six lamps in root's space (k = strength, r = reach in metres), up / down = the fill from above and below, fill / rim = how much of each.
   lamps may move or change: placeLight(...).lamp(i, hex, k) and .move(i, [x, y, z]) */
export function placeLight(root, { lamps = [], up = 0xb0a0d8, down = 0x7c6cac, fill = .42, rim = 1 } = {}) { const c = h => new THREE.Color(h), L = Array.from({ length: 6 }, (_, i) => lamps[i]);
  const u = { uFire: { value: new THREE.Vector3(0, 2, 0) }, uFireHi: { value: c(0) }, uFireR: { value: 1 }, uFlick: { value: 1 }, uUp: { value: c(up) }, uDown: { value: c(down) }, uLp: { value: L.map(l => l ? new THREE.Vector4(...l.at, l.r ?? 3) : new THREE.Vector4(0, -99, 0, 1)) }, uLc: { value: L.map(l => l ? c(l.color).multiplyScalar(l.k ?? 1) : c(0)) }, uDoor: { value: new THREE.Vector4(0, 0, 99, 2.3) }, uDoorP: { value: new THREE.Vector3() }, uDoorC: { value: c(0) }, uRoomInv: { value: new THREE.Matrix4() } };
  const light = model => { root.updateWorldMatrix(true, false); u.uRoomInv.value.copy(root.matrixWorld).invert(); return actorLight(model, u, { fill, rim }); }; light.lamp = (i, hex, k) => { u.uLc.value[i].set(hex).multiplyScalar(k); }; light.move = (i, at) => { u.uLp.value[i].x = at[0]; u.uLp.value[i].y = at[1]; u.uLp.value[i].z = at[2]; }; return light; }
