// SNOW UNDER FEET: footprints, sled and wheel tracks, craters, on ANY ground, in one draw. How to: docs/areas/fx.md
//   const snow = tracks(scene, { height: (x, z) => y });   const walk = snow.follow(player, { kind: 'boot' });   snow.burst(pos, dir, 1);   every frame: snow.tick(dt)
// Each mark is one flat quad that sees INTO the snow: the shader looks through the hole at a floor `deep` metres below, so it has walls that shift as the camera moves. It only multiplies what is under it
// (half grey = nothing), so it fits every ground, light and time of day. Ageing happens in the shader: nothing is written while a mark just lies there, and it closes from its edges, it never fades.
import { THREE } from '../../_kit/kit.js';
export const MARK = { boot: 0, paw: 1, hoof: 2, sled: 3, crater: 4, wheel: 5, drag: 6 };
const VS = `attribute vec4 aP, aD, aT; attribute vec3 aN; uniform float uT, uFill; uniform vec3 uSun; varying vec2 vM; varying vec3 vE, vS; varying vec4 vK; varying float vOld;
#include <fog_pars_vertex>
void main() { float old = (uT - aT.x) / aT.y; vOld = old; vK = vec4(aD.w, aT.z, aT.w, aD.z);
  vec3 n = normalize(aN), f = normalize(vec3(aD.x, 0., aD.y) - n * dot(vec3(aD.x, 0., aD.y), n)), r = cross(n, f); vec2 h = vec2(aP.w, aD.z); vM = position.xy * h;
  vec3 p = aP.xyz + r * vM.x + f * vM.y; vec4 w = modelMatrix * vec4(p, 1.); vec3 e = cameraPosition - w.xyz; mat3 M = mat3(modelMatrix); vec3 R = normalize(M * r), F = normalize(M * f), N = normalize(M * n);
  vE = vec3(dot(e, R), dot(e, F), dot(e, N)); vS = vec3(dot(uSun, R), dot(uSun, F), dot(uSun, N)); vec4 mvPosition = viewMatrix * w; float far = max(.6, length(mvPosition.xyz)); mvPosition.xyz *= 1. - min(.3, ((aD.w > 3.5 && aD.w < 4.5 ? .26 : .05) + .02 * (1. - old)) / far) - .0008; gl_Position = projectionMatrix * mvPosition; if (old >= 1. || old < 0.) gl_Position = vec4(2., 2., 2., 1.);
  #include <fog_vertex>
}`;
const FS = `varying vec2 vM; varying vec3 vE, vS; varying vec4 vK; varying float vOld;
#include <common>
#include <fog_pars_fragment>
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float el(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.) * min(r.x, r.y); }
float shape(vec2 p) { float k = vK.x, s = vK.y, id = vK.z; vec2 q = p / s;
  if (k < .5) { q.x -= .012 * sign(id - .5); float d = min(el(q - vec2(0., .075), vec2(.062, .092)), el(q + vec2(0., .1), vec2(.05, .056))); return min(d, max(abs(q.x) - .042, abs(q.y + .02) - .08)) * s; }
  if (k < 1.5) { float d = el(q + vec2(0., .05), vec2(.085, .07)); for (int i = 0; i < 4; i++) { float a = (float(i) - 1.5) * .5; d = min(d, el(q - vec2(sin(a) * .13, cos(a) * .13 - .02), vec2(.03, .042))); } return d * s; }
  if (k < 2.5) { float d = el(vec2(abs(q.x) - .042, q.y), vec2(.036, .085)); return d * s; }
  if (k < 3.5) return abs(abs(p.x) - s) - .045;
  if (k < 4.5) { float a = atan(p.y, p.x); return length(p) - s * (1. + .13 * sin(a * 3. + id * 20.) + .08 * sin(a * 7. - id * 31.) + .05 * sin(a * 13. + id * 9.)); }
  if (k < 5.5) return abs(abs(p.x) - s) - .09;
  return abs(p.x) - s * (.8 + .35 * ns(vec2(p.y * 3., id * 40.))); }
void main() { float k = vK.x, old = vOld, deep = k > 3.5 && k < 4.5 ? .3 * vK.y : k < .5 ? .11 * vK.y : k > 5.5 ? .05 : .07; vec2 w = vM; float rag = (ns(w * 34. + vK.z * 50.) - .5) * .022 + (ns(w * 11. + vK.z * 20.) - .5) * (k > 3.5 ? .05 : .018);
  float shut = old * old, reach = k > 3.5 && k < 4.5 ? vK.y : k < 2.5 ? .09 * vK.y : .07, grow = shut * (reach + .03) + rag * (1. + old), d = shape(w) + grow, D = deep * (1. - shut * .85), lip = (k > 3.5 && k < 4.5 ? .34 * vK.y : k > 5.5 ? .05 : .055) * (1. - .9 * old); float c = .5, px = length(fwidth(w));
  vec2 e = vec2(.006, 0.), g = normalize(vec2(shape(w + e.xy) - shape(w - e.xy), shape(w + e.yx) - shape(w - e.yx)) + 1e-5), sun = normalize(vS.xy + 1e-4);
  if (d < 0.) { vec2 to = w - vE.xy / max(.15, vE.z) * D; float b = shape(to) + grow; 
    if (b < -.004) { float lit = shape(to + sun * D * .9) + grow; c = lit > 0. ? .27 : .385; if (k > 4.5 && k < 5.5 && fract(to.y * 5. + vK.z) < .38) c += .07; if (k > 3.5 && k < 4.5 && ns(to * 9. + vK.z * 9.) > .66) c += .06; }
    else { vec2 m = w; for (int i = 0; i < 4; i++) { vec2 q = mix(m, to, .5); if (shape(q) + grow < 0.) m = q; else to = q; } vec2 gw = normalize(vec2(shape(m + e.xy) - shape(m - e.xy), shape(m + e.yx) - shape(m - e.yx)) + 1e-5); c = dot(-gw, sun) > .15 ? .47 : dot(-gw, sun) > -.45 ? .33 : .235; }
    if (d > -.009 && px < .012) c = min(c, .24); }
  else { float o = d - rag * 2.2, far = lip * (.65 + .7 * ns(w * 8. + vK.z * 70.)); if (o < far) { float s = dot(g, sun); bool top = o < far * .45; c = top ? (s < -.25 + .5 * (ns(w * 13. + vK.z * 30.) - .5) ? (k > 3.5 && k < 4.5 ? .56 : .5) : .59) : s < -.05 ? .42 : .5; if (px > .014 && !top) c = .5; } else if (k > 3.5 && k < 4.5) { float a = atan(w.y, w.x); float ray = ns(vec2(a * 5. + vK.z * 60., 1.)); if (d < vK.y * (.35 + ray * .75) && ray > .55 && ns(w * 14.) > .35) c = .56; } }
  if (k > 2.5 && k < 3.5 || k > 4.5) { if (abs(w.y) > vK.w - .012 - .02 * ns(w * 20.)) discard; }
  if (abs(c - .5) < .002) discard;
  #ifdef USE_FOG
    c = mix(c, .5, smoothstep(fogNear, fogFar, vFogDepth));
  #endif
  float dk = max(0., .5 - c); gl_FragColor = vec4(vec3(c) + dk * vec3(-.14, -.1, .42), 1.); }`;
/* max: marks alive at once, the oldest gives way. life: seconds until a footprint has filled (craters 1.6 x). height: the ground (default: the y you give). sun: where the light comes from */
export function tracks(scene, { max = 420, life = 45, height = null, sun = [-.6, .7, .4], quality = 'HIGH' } = {}) {
  if (quality === 'LOW') { max = Math.min(max, 180); life *= .7; } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const mk = n => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage), P = mk(4), D = mk(4), T = mk(4), N = mk(3); for (const [n, a] of [['aP', P], ['aD', D], ['aT', T], ['aN', N]]) g.setAttribute(n, a); g.instanceCount = max; T.array.fill(-1e6);
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: { value: 0 }, uSun: { value: new THREE.Vector3(...sun).normalize() } }, fog: true, transparent: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const ALL = [P, D, T, N], mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'tracks'; mesh.raycast = () => {}; scene.add(mesh); let at = 0, n = 0, low = max, high = -1; const F = [], v = new THREE.Vector3(), Y = (x, y, z) => height ? height(x, z) : y;
  function put(kind, x, y, z, dx, dz, size, half, long, last) { const i = max - 1 - at, e = .22, yy = Y(x, y, z), l = Math.hypot(dx, dz) || 1; P.setXYZW(i, x, yy, z, half); D.setXYZW(i, dx / l, dz / l, long, kind); T.setXYZW(i, m.uniforms.uT.value, last, size, (at * .618) % 1); if (height) { const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), q = Math.hypot(a, 2 * e, b); N.setXYZ(i, a / q, 2 * e / q, b / q); } else N.setXYZ(i, 0, 1, 0);
    low = Math.min(low, i); high = Math.max(high, i); if (++at >= max) at = 0; n = Math.min(max, n + 1); }
  const api = { mesh, get count() { return n; },
    /* one print. side: -1 left, 1 right. size 1 = Santa's boot (32 cm) */
    step(x, y, z, dx, dz, { kind = 'boot', size = 1, side = 1 } = {}) { const k = MARK[kind] ?? 0; put(k, x, y, z, dx, dz, size * (k === 0 ? 1 : 1), .2 * size, .27 * size, life); if (k === 0) T.setW(max - (at || max), side > 0 ? .7 + at % 7 * .04 : .1 + at % 7 * .04); },
    /* a piece of track from a to b. wide: half the distance between the two runners */
    line(ax, ay, az, bx, by, bz, { kind = 'sled', wide = .3 } = {}) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < .02) return; put(MARK[kind], (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, dx, dz, wide, wide + .22, l / 2 + .07, life); },
    /* a crater (it swallows older ones it touches). pos: Vector3 or [x, y, z]; power 1 = a snowball bomb, 1.2 m wide */
    burst(pos, dir, power = 1) { const x = pos.x ?? pos[0], y = pos.y ?? pos[1], z = pos.z ?? pos[2], r = .6 * Math.sqrt(power); for (let i = 0; i < max; i++) if (D.array[i * 4 + 3] === 4 && T.array[i * 4] > -1e5 && Math.hypot(P.array[i * 4] - x, P.array[i * 4 + 2] - z) < r + T.array[i * 4 + 2] * .7) { T.array[i * 4] = -1e6; low = Math.min(low, i); high = Math.max(high, i); } put(4, x, y, z, 1, .3, r, r * 2, r * 2, life * 1.6); },
    /* object: anything with a position (or matrixWorld). on(): false while it is in the air. off() stops */
    follow(object, { kind = 'boot', size = 1, stride = .78, gap = .13, wide = .3, on = null } = {}) { const f = { object, kind, size, stride, gap, wide, on, x: NaN, y: 0, z: 0, side: 1, off() { const i = F.indexOf(f); if (i >= 0) F.splice(i, 1); } }; F.push(f); return f; },
    clear() { T.array.fill(-1e6); low = 0; high = max - 1; n = at = 0; for (const f of F) f.x = NaN; }, tick(dt) { m.uniforms.uT.value += dt;
      for (const f of F) { const o = f.object; if (o.getWorldPosition) { o.updateWorldMatrix(true, false); v.setFromMatrixPosition(o.matrixWorld); mesh.worldToLocal(v); } else v.set(o.x, o.y, o.z); if (f.on && !f.on()) { f.x = NaN; continue; } if (!(f.x === f.x)) { f.x = v.x; f.y = v.y; f.z = v.z; continue; } const dx = v.x - f.x, dz = v.z - f.z, d = Math.hypot(dx, dz), line = MARK[f.kind] >= 3, need = line ? .42 : f.stride * .5 * f.size; if (d > 4) { f.x = v.x; f.y = v.y; f.z = v.z; continue; } if (d < need) continue;
        if (line) api.line(f.x, f.y, f.z, v.x, v.y, v.z, f); else { const s = f.side = -f.side, g2 = f.gap * f.size * s / d; api.step(v.x - dz * g2, v.y, v.z + dx * g2, dx, dz, f); } f.x = v.x; f.y = v.y; f.z = v.z; }
      if (high >= low) { for (const a of ALL) { a.addUpdateRange(low * a.itemSize, (high - low + 1) * a.itemSize); a.needsUpdate = true; } low = max; high = -1; } },
    dispose() { scene.remove(mesh); g.dispose(); m.dispose(); } }; return api; }
