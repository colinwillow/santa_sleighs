// Somebody who lives in the street: body, clips that melt into each other, turning, walking, a dark spot under the feet. What he does with them is his own file (oldman.js, ...).
//   const p = await person(S, 'oldman', { at: [x, y, z], yaw, loops: ['cross', ...], pace: metres a second of the clip `walk` (or { walk, run }), rate: { walk: 1.3 } = a clip played faster, fast: { startle: .12 } = seconds to melt into it });
//   as: 'bernie' = the elf in somebody else's clothes, hair and build (sets.js)
//   everybody can be hit, comedy only: struck.js. p.deaf = () => true while he talks, p.dodge = he is never met
//   unroll: true = his clips have the elbows off their hinge, the rig puts that right
//   p.go(name), p.now, p.done (a clip that is not in `loops` has played to its end), p.face(yaw, dt, rate), p.walk(x, z, dt) -> true when there, p.step(dt) last
import * as T from 'three';
import { sunlit } from '../day.js';
import { U, COMMON, LAMP } from '../look.js';
import { body } from '../santa/body.js';
import { rig } from '../santa/rig.js';
import { struck, bind } from './struck.js';
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// the dark spot under somebody or something
export function shade() { const m = new T.Mesh(new T.CircleGeometry(.34, 20).rotateX(-Math.PI / 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, vertexShader: 'out vec2 q; void main(){ q=uv-.5; vec4 v=modelViewMatrix*vec4(position,1.); v.xyz*=.997; gl_Position=projectionMatrix*v; }', fragmentShader: COMMON + 'in vec2 q; out vec4 o; void main(){ float d=length(q); if(d>.49) discard; o=vec4(mix(vec3(.55,.62,.62),vec3(.78,.82,.81),step(.36,d)),1.); }' })); m.position.y = .012; m.renderOrder = 5; return m; }
export async function person(S, who, o) {
  const FADE = o.fade || .4, B = await body(S.scene, who, !!(o.as || o.plain)); if (o.as) await (await import('./sets.js')).dress(S.scene, B, o.as); o = { ...o, fast: o.fast || {}, bind: bind(B) }; const mix = new T.AnimationMixer(B.model), A = {}, w = {}, p = B.root.position, loops = new Set(o.loops); for (const c of B.clips) { const a = A[c.name] = mix.clipAction(c); a.play(); a.paused = true; w[c.name] = 0; a.setEffectiveWeight(0); }
  const len = n => A[n].getClip().duration, L = new T.Vector3(); const rate = n => o.rate?.[n] || 1, pace = n => (o.pace[n] ?? o.pace) * rate(n); let now = o.loops[0], yaw = o.yaw || 0, moved = 0; w[now] = 1; p.set(...o.at);
  const solid = { n: who, x: p.x, z: p.z, r: .24, y0: p.y, y1: p.y + 1.8 }; if (!o.alone) S.solids.push(solid); /* FOLK = everybody who is no enemy, for what flies about (weapons/snowballs.js) */ const FOLK = globalThis.FOLK ||= [];
  const spot = shade(); spot.scale.set(.95, 1, 1.1); if (B.flat) spot.visible = false; B.root.add(spot);
  const RI = rig(B), WX = B.jaw && (await import('./walter_mouth.js')).walter(B);
  const M = { who, B, A, w, mix, solid, pos: p, get now() { return now; }, get t() { return A[now].time; }, get done() { return !loops.has(now) && A[now].time >= len(now) - FADE; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, len,
    go(n) { if (n === now || !A[n]) return; now = n; if (w[n] < .02 || !loops.has(n)) A[n].time = 0; },
    face(to, dt, rate = 2.4) { const t = wrap(to - yaw), m = rate * dt; yaw += Math.max(-m, Math.min(m, t * (1 - Math.exp(-7 * dt)))); return Math.abs(t); },
    // (too = a second clip with the same steps) his feet carry him: only as fast as the walking clip is really showing, and only once he looks where he goes
    walk(x, z, dt, n = 'walk', too = '') { const ex = x - p.x, ez = z - p.z, d = Math.hypot(ex, ez); if (d < .06) return true; const to = Math.atan2(ex, ez), v = pace(n) * (w[n] + (w[too] || 0)) * Math.max(0, Math.cos(wrap(to - yaw))); M.face(to, dt, n === 'run' || n === 'flee' ? 9 : 2.4); if (Math.abs(wrap(to - yaw)) > 1.2) return false; const s = Math.min(d, v * dt); p.x += Math.sin(to) * s; p.z += Math.cos(to) * s; return false; },
    step(dt) { RI.tick(dt); let s = 0; const F = o.fast?.[now] || FADE; for (const n in w) { w[n] = Math.max(0, Math.min(1, w[n] + (n === now ? dt : -dt) / F)); s += w[n]; }
      for (const n in A) { const a = A[n]; if (w[n] > 0) a.time = loops.has(n) ? (a.time + dt * rate(n)) % len(n) : Math.min(len(n) - 1e-3, a.time + dt * rate(n)); a.setEffectiveWeight(w[n] * w[n] * (3 - 2 * w[n])); } if (s <= 0) return;
      B.whead?.undo(); mix.update(0); WX?.step(dt, w.fist || 0); B.whead?.step(dt, w); B.root.rotation.y = yaw; B.root.updateMatrixWorld(true); B.whead?.clear(RI, w); if (o.unroll) { RI.unroll('Left'); RI.unroll('Right'); } solid.x = p.x; solid.z = p.z; solid.y0 = p.y; solid.y1 = p.y + 1.8; L.set(LAMP.x - p.x, 8.5, Math.max(-5, Math.min(5, LAMP.z - p.z))).normalize(); sunlit(L); B.key.set(L.x, L.y * .62, L.z, 0).normalize(); } };
  // his mouth moves for so many seconds (walter_mouth.js; nobody else has one that opens this way)
  M.talk = s => WX?.talk(s);
  // blows, snowballs, whatever flies (struck.js)
  M.step(0); struck(S, M, o); FOLK.push(M); return M;
}
