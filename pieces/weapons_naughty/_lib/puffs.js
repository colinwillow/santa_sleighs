// NAUGHTY WEAPONS, shared: painted fire, smoke, steam, sparks and chips in ONE draw. Hard edges, no blending: every puff is drawn as three cut-out layers (dark rim behind,
// body, pale heart in front) pushed apart in depth only, so many puffs melt into one flame with one outline. Lives in world space: the weapon can swing, the smoke stays.
import { THREE, rng } from '../../_kit/kit.js';
export const FIRE = 0, SMOKE = 1, STEAM = 2, SPARK = 3, EMBER = 4, CHIP = 5, GLASS = 6, PAPER = 7;
const VS = `attribute vec3 iPos, iAx; attribute vec4 iA; varying vec2 vP; varying vec4 vI; varying vec3 vC; varying float vL;
vec3 pick(float k, float L) {
  if (k < .5) return L < .5 ? vec3(.0, .10, .075) : L < 1.5 ? vec3(.05, .62, .27) : vec3(.62, 1.7, .95);
  if (k < 1.5) return L < .5 ? vec3(.012, .009, .025) : L < 1.5 ? vec3(.055, .042, .085) : vec3(.12, .10, .17);
  if (k < 2.5) return L < .5 ? vec3(.07, .09, .22) : L < 1.5 ? vec3(.38, .43, .70) : vec3(.80, .86, 1.05);
  if (k < 3.5) return L < .5 ? vec3(.0, .10, .06) : L < 1.5 ? vec3(.12, 1.0, .45) : vec3(.9, 1.9, 1.2);
  if (k < 4.5) return L < .5 ? vec3(.16, .02, .0) : L < 1.5 ? vec3(1.3, .36, .05) : vec3(2., 1.2, .4);
  if (k < 5.5) return L < .5 ? vec3(.006, .005, .012) : L < 1.5 ? vec3(.035, .03, .06) : vec3(.13, .12, .24);
  if (k < 6.5) return L < .5 ? vec3(.03, .05, .12) : L < 1.5 ? vec3(.45, .62, .8) : vec3(1.3, 1.4, 1.5);
  return L < .5 ? vec3(.05, .0, .01) : L < 1.5 ? vec3(.42, .02, .03) : vec3(.85, .72, .55); }
void main() { vL = position.z; vI = iA; vP = position.xy * 1.35; vec4 v = viewMatrix * vec4(iPos, 1.); vec2 a = (viewMatrix * vec4(iAx, 0.)).xy; float l = length(a), s = 1. + l; vec2 d = vec2(0., 1.);
  if (l > .02) d = a / l; else if (iA.w > 4.5) { float r = iA.z * 6.3 + iA.y * 9.; d = vec2(sin(r), cos(r)); }
  v.xy += (d * vP.y * s + vec2(d.y, -d.x) * vP.x / sqrt(s)) * iA.x; gl_Position = projectionMatrix * v; vec4 q = projectionMatrix * vec4(0., 0., min(-.02, v.z + (vL - 1.) * (iA.x * (vL < .5 ? 1.5 : .7) + .01)), 1.); gl_Position.z = q.z / q.w * gl_Position.w; vC = pick(iA.w, vL); }`;
const FS = `varying vec2 vP; varying vec4 vI; varying vec3 vC; varying float vL;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
void main() { vec2 p = vP; float k = vI.w, t = vI.y, d;
  if (k < .5) { p.x *= 1. + .55 * max(0., p.y); d = length(p) + (n(p * vec2(2.6, 1.7) + vec2(vI.z * 37., vI.z * 11. - t * 5.)) - .5) * (.55 + t * .9) + t * t * t * .75; if (vL > 1.5) d += .42 + t * .5; }
  else if (k < 2.5) { if (vL > 1.5) p -= vec2(-.16, .3); d = length(p) + (n(p * 1.9 + vI.z * 41.) - .5) * .62 + smoothstep(.45, 1., t) * 1.1; if (vL > 1.5) d += .42; }
  else if (k < 4.5) { d = length(p) + t * t * .6; if (vL > 1.5) d += .45; }
  else { float a = atan(p.x, p.y) + vI.z * 6.; d = length(p) * (1. + .22 * cos(a * 3.) + .12 * sin(a * 2. + 1.)) * 1.25 + smoothstep(.8, 1., t); if (vL > 1.5) d += .35 + .4 * p.x; }
  if (d > (vL < .5 ? 1.13 : .95)) discard; gl_FragColor = vec4(vC, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* local = true: positions are in the space of what the mesh hangs in (a base module that stands somewhere); default: the world (hand-held things) */
let shared = null, sharedLocal = null;
export class Puffs {
  constructor(max = 56, local = false) { this.max = max; this.p = []; this.r = rng(99); const g = this.g = new THREE.InstancedBufferGeometry(), v = [], ix = []; for (let L = 0; L < 3; L++) { const o = L * 4; v.push(-1, -1, L, 1, -1, L, 1, 1, L, -1, 1, L); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix);
    for (const [n, s] of [['iPos', 3], ['iAx', 3], ['iA', 4]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0;
    const mk = vs => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: FS, side: THREE.DoubleSide }); if (local) sharedLocal = sharedLocal || mk(VS.replaceAll('(viewMatrix', '(modelViewMatrix').replaceAll('= viewMatrix', '= modelViewMatrix')); else shared = shared || mk(VS); this.mesh = new THREE.Mesh(g, local ? sharedLocal : shared); this.mesh.frustumCulled = false; this.mesh.raycast = () => {}; this.mesh.visible = false; }
  /* o: size (metres, radius at birth), grow (radius at death), life, drag, up (m/s2), long (stretch along the flight), floor (stops there) */
  emit(kind, at, vel, o = {}) { const { size = .05, grow = size, life = .5, drag = 1.5, up = 0, long = 0, floor = null, spread = 0 } = o, r = this.r, s = () => (r() - .5) * 2 * spread; if (this.p.length >= this.max) this.p.shift(); this.p.push({ kind, x: at.x, y: at.y, z: at.z, vx: vel.x + s(), vy: vel.y + s(), vz: vel.z + s(), size: size * (.8 + r() * .4), grow: grow * (.8 + r() * .4), life: life * (.75 + r() * .5), t: 0, drag, up, long, floor, seed: r() }); }
  tick(dt) { const P = this.p, g = this.g, A = g.attributes.iPos.array, X = g.attributes.iAx.array, I = g.attributes.iA.array; let n = 0;
    for (let i = 0; i < P.length; i++) { const q = P[i]; q.t += dt; if (q.t >= q.life) continue; const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k + q.up * dt; q.vz *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.floor !== null && q.y < q.floor) { q.y = q.floor; q.vy *= -.35; q.vx *= .6; q.vz *= .6; }
      const u = q.t / q.life, s = q.size + (q.grow - q.size) * (1 - (1 - u) * (1 - u)), v = Math.hypot(q.vx, q.vy, q.vz) || 1, l = q.long * Math.min(1, v / 2) / v; A.set([q.x, q.y, q.z], n * 3); X.set([q.vx * l, q.vy * l, q.vz * l], n * 3); I.set([s, u, q.seed, q.kind], n * 4); P[n++] = q; }
    P.length = n; g.instanceCount = n; this.mesh.visible = n > 0; for (const a of ['iPos', 'iAx', 'iA']) g.attributes[a].needsUpdate = true; }
  dispose() { this.g.dispose(); }
}
