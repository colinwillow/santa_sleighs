// KIT MOTION: spring, breaker, puffs. Everything here is exported by kit.js too: import from there. Doc: docs/areas/kit.md
import * as THREE from 'three';
import { rng, clamp } from './kit.js';

/* ---- a spring: s.x runs to s.to and wobbles there. const w = spring({ stiff: 160, damp: 8 }); w.kick(4); tick: w.tick(dt); root.rotation.z = w.x. Same motion at any frame rate */
export function spring({ stiff = 160, damp = 9, x = 0, to = x } = {}) { let left = 0; return { x, v: 0, to, kick(v) { this.v += v; }, tick(dt) { left = Math.min(left + dt, .1); while (left >= 1 / 240) { left -= 1 / 240; this.v += ((this.to - this.x) * stiff - this.v * damp) / 240; this.x += this.v / 240; } return this.x; }, get still() { return Math.abs(this.v) < .002 && Math.abs(this.x - this.to) < .001; } }; }

/* ---- breaking: named parts fly off, bounce, settle flat, sink. const br = breaker(root, { arm, head, lid }); hit: br.blow(point, dir, 1) or br.blow(point, dir, 1, ['arm']); tick: br.tick(dt); br.reset() puts all back.
   A part = any Object3D under root. br.gone(name) = it has left; br.busy = something still moves. floor = ground height in root's space; stay = seconds before sinking (0 = lie for ever) */
export function breaker(root, parts, { floor = 0, gravity = 14, bounce = .34, stay = 2.5, seed = 11, onLand = null } = {}) {
  const R = rng(seed), P = Object.entries(parts).filter(e => e[1]).map(([name, o]) => ({ name, o, home: o.parent, pos: o.position.clone(), quat: o.quaternion.clone(), scale: o.scale.clone(), vis: o.visible, on: false })), v = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), box = new THREE.Box3(), bb = new THREE.Box3();
  /* how far the part reaches below its own origin when turned by its quaternion: eight box corners */
  const under = p => { let y = 1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? p.max.x : p.min.x, i & 2 ? p.max.y : p.min.y, i & 4 ? p.max.z : p.min.z).applyQuaternion(p.o.quaternion); y = Math.min(y, v.y); } return y; };
  /* the nearest way to lie flat: its own axis closest to up goes exactly up */
  const flat = p => { let best = -1, a = new THREE.Vector3(); for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]]) { v.set(x, y, z).applyQuaternion(p.o.quaternion); const h = v.y + .25 * (Math.abs(x) * p.thin[0] + Math.abs(y) * p.thin[1] + Math.abs(z) * p.thin[2]); if (h > best) { best = h; a.copy(v); } } return new THREE.Quaternion().setFromUnitVectors(a, v.set(0, 1, 0)).multiply(p.o.quaternion); };
  function free(p, from, dir, power) { root.updateWorldMatrix(true, true); box.makeEmpty(); const inv = new THREE.Matrix4().copy(p.o.matrixWorld).invert(); p.o.traverse(c => { if (c.geometry && c.name !== 'ink') { c.geometry.boundingBox || c.geometry.computeBoundingBox(); box.union(bb.copy(c.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, c.matrixWorld))); } }); if (box.isEmpty()) box.set(v.set(-.05, -.05, -.05).clone(), new THREE.Vector3(.05, .05, .05));
    root.attach(p.o); p.min = box.min.clone().multiply(p.o.scale); p.max = box.max.clone().multiply(p.o.scale); const s = p.max.clone().sub(p.min), big = Math.max(s.x, s.y, s.z) || 1; p.thin = [1 - s.x / big, 1 - s.y / big, 1 - s.z / big]; p.on = true; p.t = 0; p.lie = 0; p.rest = null; p.high = s.y;
    const mid = p.min.clone().add(p.max).multiplyScalar(.5).applyQuaternion(p.o.quaternion).add(p.o.position), away = mid.sub(from); away.y = Math.max(0, away.y); if (away.lengthSq() < 1e-6) away.set(R() - .5, .2, R() - .5); away.normalize();
    p.v = away.multiplyScalar(1.6 + R() * 1.4).addScaledVector(dir, 1.4 + R()).multiplyScalar(power); p.v.y += (2.2 + R() * 1.8) * Math.sqrt(power); p.w = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar((5 + R() * 7) * Math.sqrt(power)); }
  return { get busy() { return P.some(p => p.on && p.o.visible && !(p.rest && p.lie > .4 && !stay)); }, gone: n => !!P.find(p => p.name === n && p.on), names: P.map(p => p.name),
    blow(point, dir = new THREE.Vector3(), power = 1, names = null) { const d = new THREE.Vector3().copy(dir), f = new THREE.Vector3().copy(point); for (const p of P) if (!p.on && (!names || names.includes(p.name))) free(p, f, d, power); },
    tick(dt) { for (const p of P) { if (!p.on || !p.o.visible) continue; p.t += dt;
        if (p.rest) { p.lie += dt; const k = Math.exp(-14 * dt); p.o.quaternion.slerp(p.rest, 1 - k); p.o.position.y = floor - under(p); if (stay && p.lie > stay) { const s = (p.lie - stay) / 1.2; p.o.position.y -= s * s * (p.tall ??= Math.max(p.max.x - p.min.x, p.max.y - p.min.y, p.max.z - p.min.z)); if (s > 1) p.o.visible = false; } continue; }
        p.v.y -= gravity * dt; p.o.position.addScaledVector(p.v, dt); const a = p.w.length(); if (a > 1e-4) p.o.quaternion.premultiply(q.setFromAxisAngle(v.copy(p.w).divideScalar(a), a * dt));
        const low = p.o.position.y + under(p); if (low < floor && p.v.y < 0) { p.o.position.y += floor - low; const hard = -p.v.y; p.v.y = hard * bounce; p.v.x *= .62; p.v.z *= .62; p.w.multiplyScalar(.55); if (onLand && hard > 1) onLand(p.name, p.o.position, hard); if (hard < 1.3 || p.t > 6) p.rest = flat(p); } } },
    reset() { for (const p of P) if (p.on) { p.home.add(p.o); p.o.position.copy(p.pos); p.o.quaternion.copy(p.quat); p.o.scale.copy(p.scale); p.o.visible = p.vis; p.on = false; } } }; }

/* ---- PUFFS: snow, sparks, coal smoke in ONE draw. Flat painted blobs with a hard edge that are eaten away as they age, no see-through sorting, no glow discs.
   const fx = puffs(); root.add(fx.root); fx.snow([0, 1, 0], 14); fx.spark([0, 1, 0], [0, 0, 1], 12); fx.smoke([0, 2, 0]); tick: fx.tick(dt). max = most at once, the oldest gives way. k = size and speed for big or tiny things */
const VS = `attribute vec4 pA; attribute vec4 pB; attribute vec3 pC; varying vec2 vU; varying vec4 vB; varying vec3 vC;
#include <fog_pars_vertex>
void main() { vU = position.xy; vB = pB; vC = pC; vec4 mvPosition = modelViewMatrix * vec4(pA.xyz, 1.); float s = length(modelMatrix[0].xyz) * pA.w; vec2 e = position.xy;
  if (pB.x > .5 && pB.x < 1.5) { e = vec2(e.x * .16, e.y * pB.w); }
  float c = cos(pB.z), n = sin(pB.z); mvPosition.xy += vec2(c * e.x - n * e.y, n * e.x + c * e.y) * s; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FS = `varying vec2 vU; varying vec4 vB; varying vec3 vC;
#include <common>
#include <fog_pars_fragment>
void main() { float d = length(vU), a = atan(vU.y, vU.x), old = vB.y; vec3 c = vC;
  if (vB.x > .5 && vB.x < 1.5) { if (abs(vU.x) > (1. - abs(vU.y)) * 1.1) discard; c = mix(vC, vec3(1.6, 1.4, 1.), step(abs(vU.x), .35 * (1. - abs(vU.y)))); }
  else { float r = .8 + .1 * sin(a * 3. + vB.w * 9.) + .08 * sin(a * 5. - vB.w * 17.); if (d > r) discard;
    float hole = .5 + .25 * sin(vU.x * 5. + vB.w * 31.) + .25 * sin(vU.y * 6. - vB.w * 23. + vU.x * 2.); if (hole < (old - .45) * 1.9 - (1. - d) * .25) discard;
    c *= vU.y + vU.x * .35 > -.12 + .12 * sin(vU.x * 7. + vB.w * 9.) ? 1. : .68; if (d > r - .09) c *= .8; }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
let puffMat = null;
export function puffs({ max = 64, k = 1, seed = 21, floor = null } = {}) {
  /* the shapes stand upright on the screen: sparks turn along their flight, the rest roll slowly */
  puffMat ??= new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), fog: true, side: THREE.DoubleSide });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const mk = n => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage), A = mk(4), B = mk(4), D = mk(3); g.setAttribute('pA', A); g.setAttribute('pB', B); g.setAttribute('pC', D); g.instanceCount = 0;
  const root = new THREE.Mesh(g, puffMat), R = rng(seed), live = [], c = new THREE.Color(), arr = p => p.isVector3 ? p.toArray() : p, view = new THREE.Matrix4(), w = new THREE.Vector3(); root.frustumCulled = false; root.name = 'puffs'; root.raycast = () => {};
  root.onBeforeRender = (r, s, cam) => { view.multiplyMatrices(cam.matrixWorldInverse, root.matrixWorld); let any = 0; live.forEach((p, i) => { if (p.kind === 1) { w.set(p.vx, p.vy, p.vz).transformDirection(view); B.setZ(i, Math.atan2(-w.x, w.y)); any = 1; } }); if (any) B.needsUpdate = true; };
  const add = o => { if (live.length >= max) live.shift(); live.push(o); }, dirs = d => { const a = arr(d), l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const f = { root, get count() { return live.length; }, clear() { live.length = 0; f.tick(0); },
    snow(at, n = 12, { dir = [0, 1, 0], hex = 0xdfe6ff, size = .07, speed = 1.6 } = {}) { const a = arr(at), d = dirs(dir); for (let i = 0; i < n; i++) { const s = speed * k * (.4 + R()); add({ kind: 0, x: a[0], y: a[1], z: a[2], vx: d[0] * s + (R() - .5) * 1.8 * k, vy: d[1] * s + R() * .9 * k, vz: d[2] * s + (R() - .5) * 1.8 * k, g: 5 * k, drag: 1.6, s0: size * k * (.5 + R()), s1: size * k * .5, life: .5 + R() * .5, t: 0, rot: R() * 6, spin: R() * 4 - 2, id: R(), hex }); } },
    spark(at, dir = [0, 1, 0], n = 10, { hex = 0xffb347, size = .05, speed = 4.5, spread = .9 } = {}) { const a = arr(at), d = dirs(dir); for (let i = 0; i < n; i++) { const s = speed * k * (.45 + R() * .8); add({ kind: 1, x: a[0], y: a[1], z: a[2], vx: (d[0] + (R() - .5) * spread * 2) * s, vy: (d[1] + (R() - .3) * spread * 1.6) * s, vz: (d[2] + (R() - .5) * spread * 2) * s, g: 9 * k, drag: 1.2, s0: size * k * (.7 + R() * .7), s1: size * k * .15, life: .22 + R() * .35, t: 0, rot: 0, spin: 0, id: 1.1 + R() * .9, hex }); } },
    smoke(at, n = 1, { dir = [0, 1, 0], hex = 0x5b5474, size = .12, speed = .7 } = {}) { const a = arr(at), d = dirs(dir); for (let i = 0; i < n; i++) { const s = speed * k * (.7 + R() * .6); add({ kind: 2, x: a[0] + (R() - .5) * size * k * .5, y: a[1], z: a[2] + (R() - .5) * size * k * .5, vx: d[0] * s, vy: d[1] * s, vz: d[2] * s, g: -.35 * k, drag: .7, s0: size * k * .55, s1: size * k * (1.7 + R() * .8), life: 1.3 + R() * .9, t: 0, rot: R() * 6, spin: R() - .5, id: R(), hex }); } },
    tick(dt) { for (let i = live.length - 1; i >= 0; i--) { const p = live[i]; p.t += dt; if (p.t >= p.life) { live.splice(i, 1); continue; } const q = Math.exp(-p.drag * dt); p.vx *= q; p.vz *= q; p.vy = p.vy * q - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (floor !== null && p.y < floor && p.kind < 2) { p.y = floor; p.vy = Math.abs(p.vy) * .3; } p.rot += p.spin * dt; }
      live.forEach((p, i) => { const u = clamp(p.t / p.life), e = 1 - (1 - u) * (1 - u); A.setXYZW(i, p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * (p.kind === 2 ? e : u)); B.setXYZW(i, p.kind, u, p.rot, p.id); c.set(p.hex); D.setXYZ(i, c.r, c.g, c.b); }); g.instanceCount = live.length; root.visible = live.length > 0; A.needsUpdate = B.needsUpdate = D.needsUpdate = true; } };
  root.visible = false; return f; }
