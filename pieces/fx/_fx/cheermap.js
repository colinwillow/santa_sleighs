// CHEER ON A MAP: the same painted cheer and gloom as cheer.js, for a whole street with any number of lights that hold a circle each. Cheaper per pixel. How to: docs/areas/fx.md
//   const ch = cheermap({ half: [30, 17] });   ch.on(street, { pane: HOUSE });   const l = ch.light(x, z, 6);   l.off();   ch.gloom(x, z);   every frame: ch.tick(dt)        ch.at(x, y, z).k = 1 where it is cheerful, ch.share = how much of the place is lit
// The lights are worked out on a small grid (one cell per 75 cm) on the processor, and only when something moves; a pixel looks it up once instead of measuring every circle. Red: metres to the edge. Green: how fast the edge runs. Blue: lamp light on the snow.
import { THREE } from '../../_kit/kit.js';
const FAR = 10;
const GLSL = `uniform sampler2D uCmT; uniform vec4 uCmB, uCmG, uCmW;
float cmH(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cmN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(cmH(i), cmH(i + e.yxx), f.x), mix(cmH(i + e.xyx), cmH(i + e.yyx), f.x), f.y), mix(mix(cmH(i + e.xxy), cmH(i + e.yxy), f.x), mix(cmH(i + e.xyy), cmH(i + e.yyy), f.x), f.y), f.z); }
void cmGrade(inout vec3 c, vec3 p, float glass) {
  vec2 q = p.xz - uCmB.xy; vec4 t = texture2D(uCmT, q / uCmB.zw * .5 + .5); t.b -= max(0., p.y - .3) * .6; float outside = length(max(abs(q) - uCmB.zw + .6, 0.)), up = max(0., p.y) * .3, F = min((t.r - .5) * ${(FAR * 2).toFixed(1)}, ${FAR.toFixed(1)} - .1) - outside, win = uCmW.z - distance(p.xz, uCmW.xy), move = t.g;
  if (win > F) { F = win; move = 1.; } float g = uCmG.z > 0. ? abs(uCmG.z - distance(p.xz, uCmG.xy)) : 99.; F -= F < 9. ? up : 0.;
  if (F > 4.5 && t.b < .02 && g > 2.) { c *= vec3(1.08, 1.04, 1.); return; }
  float n1 = cmN(p * .85), n2 = CM_FINE, rough = (n1 - .5) * 1.5 + (n2 - .5) * .7; F += rough; float near = abs(F), l = dot(c, vec3(.25, .6, .15)); bool pane = glass > .5;
  if (F < 0.) { vec3 dead = mix(vec3(l), c, .2) * vec3(.42, .45, .6); float soot = n1 * .7 + n2 * .3; if (soot > .56) dead *= .74; if (soot > .66) dead *= .72;
    if (pane) { float f = abs(cmN(vec3(p.x + p.y, p.y - p.x, p.z) * vec3(5., 11., 7.)) - .5); dead = f < .06 ? vec3(.34, .4, .58) : f < .15 ? vec3(.11, .14, .27) : vec3(.022, .03, .075); } c = dead; }
  else { c *= vec3(1.08, 1.04, 1.); if (t.b > .02) { float w = 1. - t.b + (n2 - .5) * .16 + (n1 - .5) * .2; if (w < .5) c *= vec3(1.75, 1.02, .3); else if (w < .95) c *= vec3(1.4, .98, .55); }
    if (near < .1 + n2 * .25) c = mix(vec3(.75, .36, .08), vec3(1.7, .9, .16), move); else if (near < .6) c = c * mix(vec3(1.3, 1.1, .8), vec3(2.3, 1.7, .9), move) + vec3(.34, .15, .02) * move; else if (near < 1.3) c *= mix(vec3(1.), vec3(1.6, 1.3, .95), move); }
  if (g < 1.6) { float r = uCmG.z - distance(p.xz, uCmG.xy) + rough; if (r > -.12 && r < .14 + n2 * .14) c = vec3(.10, .95, .45); else if (r > 0. && r < .5 + n2 * .9) c = c * vec3(.06, .08, .09); } }
`;
/* half: [x, z] half the size in metres about `at`. frame: only the middle part that counts for `share` */
export function cheermap({ half = [30, 20], at: mid = [0, 0], cell = .75, frame = half, quality = 'HIGH' } = {}) {
  const NX = Math.ceil(half[0] * 2 / cell), NZ = Math.ceil(half[1] * 2 / cell), F = new Float32Array(NX * NZ).fill(-FAR), px = new Uint8Array(NX * NZ * 4), T = new THREE.DataTexture(px, NX, NZ); T.magFilter = T.minFilter = THREE.LinearFilter;
  const u = { uCmT: { value: T }, uCmB: { value: new THREE.Vector4(mid[0], mid[1], NX * cell / 2, NZ * cell / 2) }, uCmG: { value: new THREE.Vector4(0, 0, 0, 0) }, uCmW: { value: new THREE.Vector4(0, 0, -99, 0) } }, L = [], done = [], heard = [], out = { k: 0, d: 0 }, X0 = mid[0] - NX * cell / 2, Z0 = mid[1] - NZ * cell / 2; let dirty = true, share = 0, pulse = null;
  const write = () => { let n = 0, all = 0; for (let j = 0, i = 0; j < NZ; j++) for (let k = 0; k < NX; k++, i++) { const x = X0 + (k + .5) * cell, z = Z0 + (j + .5) * cell; let f = -FAR, m = 0, w = 0; for (let s = 0; s < L.length; s++) { const o = L[s], dx = x - o.x, dz = z - o.z, d2 = dx * dx + dz * dz, R = o.r + FAR; if (d2 > R * R) continue; const d = Math.sqrt(d2), g = o.r - d; if (g > f) { f = g; m = o.move; } if (o.lamp && o.r > 1) w = Math.max(w, 1 - d / (o.lamp * Math.min(1, o.r / 3))); }
      F[i] = f; const e = i * 4; px[e] = Math.max(0, Math.min(255, (f / FAR * .5 + .5) * 255)); px[e + 1] = m * 255; px[e + 2] = Math.max(0, w) * 255; px[e + 3] = 255; if (Math.abs(x - mid[0]) < frame[0] && Math.abs(z - mid[1]) < frame[1]) { all++; if (f > 0) n++; } } share = n / all; T.needsUpdate = true; dirty = false; };
  const api = { uniforms: u, lights: L, get share() { return u.uCmW.value.z > 60 ? 1 : share; }, get level() { return 0; }, get pulse() { return pulse; }, grid: { F, NX, NZ },
    /* a light that holds `reach` metres. It runs out farther first (the wave), then settles. lamp: radius of the warm pool on the snow */
    light(x, z, reach, { lamp = 0, speed = 9, wave = 1.4 } = {}) { const l = { x, z, reach, lamp, r: 0, move: 1, over: wave, speed, dent: 0, gone: false, off() { l.gone = true; }, press(k = .5, t = 2.5) { l.push = k; l.dent = t; } }; L.push(l); return l; },
    /* a ring of gloom that runs through everything; onPass(light) as it goes by one */
    gloom(x, z, { speed = 9, reach = 70, onPass = null } = {}) { pulse = { x, z, r: .5, speed, reach, onPass, seen: new Set() }; },
    /* the last wave: everything */
    win(x, z) { u.uCmW.value.set(x, z, .1, 0); },
    clear() { L.length = 0; pulse = null; u.uCmW.value.z = -99; u.uCmG.value.z = 0; dirty = true; },
    at(x, y, z) { const w = u.uCmW.value, i = Math.min(NX - 1, Math.max(0, (x - X0) / cell | 0)), j = Math.min(NZ - 1, Math.max(0, (z - Z0) / cell | 0)); let f = F[j * NX + i]; if (w.z > 0) f = Math.max(f, w.z - Math.hypot(x - w.x, z - w.y)); out.k = f > 0 ? 1 : 0; out.d = Math.abs(f); return out; },
    on(root, { pane = '0.' } = {}) { const names = pane.match(/\bv[A-Z]\w*/g) || []; root.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!(m.isMeshStandardMaterial || m.isMeshToonMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) || done.some(q => q.m === m)) continue; const was = m.onBeforeCompile, key = m.customProgramCacheKey; done.push({ m, was, key });
        m.onBeforeCompile = function (s, r) { was.call(this, s, r); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('void main() {', '#define CM_FINE ' + (quality === 'LOW' ? '.5' : 'cmN(p * vec3(3.1, 4.3, 3.1) + 5.)') + '\n' + GLSL + '\nvoid main() {').replace('#include <tonemapping_fragment>', 'cmGrade(gl_FragColor.rgb, cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz, ' + (names.every(v => s.fragmentShader.includes(v)) ? pane : '0.') + ');\n#include <tonemapping_fragment>'); }; const name = key.call(m); m.customProgramCacheKey = () => name + 'cheermap' + quality + pane; m.needsUpdate = true; } }); return api; },
    off() { for (const { m, was, key } of done) { m.onBeforeCompile = was; m.customProgramCacheKey = key; m.needsUpdate = true; } done.length = 0; },
    each(f) { heard.push(f); },
    tick(dt) { if (pulse) { const p = pulse; p.r += p.speed * dt; for (const l of L) if (!p.seen.has(l) && Math.hypot(l.x - p.x, l.z - p.z) < p.r) { p.seen.add(l); if (p.onPass) p.onPass(l); } if (p.r > p.reach) pulse = null; u.uCmG.value.set(p.x, p.z, pulse ? p.r : 0, 0); }
      for (let i = L.length; i--;) { const l = L[i]; l.dent = Math.max(0, l.dent - dt); const to = l.gone ? 0 : l.reach * (l.dent > 0 ? l.push : l.over), v = l.gone ? 14 : l.r < to ? (l.over > 1 ? l.speed : 3) : l.dent > 0 ? 9 : 2.5, was = l.r; l.r += Math.max(-v * dt, Math.min(v * dt, to - l.r)); if (l.over > 1 && l.r >= to) l.over = 1; const m = l.move; l.move = l.r > was && l.over > 1 ? 1 : Math.max(.12, l.move - dt * 1.2); if (l.r !== was || m !== l.move) dirty = true; if (l.gone && l.r <= 0) L.splice(i, 1); }
      if (u.uCmW.value.z > 0) u.uCmW.value.z += 13 * dt; if (dirty) write(); for (const h of heard) h(dt); }, dispose() { api.off(); T.dispose(); } }; api.tick(0); return api; }
