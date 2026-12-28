// ?milk=1: Santa carries a milk bottle in his right hand and drinks from it as if it were whiskey, whenever he has stood still for a moment. His legs, hips and back play on as they do without it; right arm, neck and head come from the clip (bake.py).
import * as T from 'three';
import { U, COMMON } from '../../look.js';
import { bottleGrip } from './grip.js';
import { drinker } from '../drink.js';
// what it looks like is said there, for every milk bottle in the game
import { SHAPE, CAP, HAND, level } from '../../../../assets/milkbottle.js';
// first: seconds of standing before the first swig, again: until the next. on, off: how fast the arm goes over into the clip and back out when he walks off
const SWIG = { first: 1.6, again: 7, on: .35, off: .16 };
// where the clip thinks the bottle is, in the hand's own metres: palm, which way its neck points, how far below the opening. What his hand really does with it: grip.js; neck, belly: how high up the bottle the middle of the fist is
export const GRIP = { at: [.02, .115, -.08], neck: [-1, .1, .12], under: .105, size: HAND, hang: .238, belly: .086 };
// the bottle alone, its foot at 0: { bottle, profile, top (its opening), cap(on), full(0..1) }. Whoever puts it into his hand: bottleGrip in grip.js (hurt.js does)
export function flask(B) {
  const R = l => new T.LatheGeometry(l.map(p => new T.Vector2(...p)), 12), geo = R(SHAPE), lid = R(CAP);
  const V = 'out vec3 vO; out vec3 vN; out vec3 vP; uniform vec4 uKey; out float vL; void main(){ vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vL=dot(vN,uKey.xyz); gl_Position=projectionMatrix*viewMatrix*w; }';
  // milk up to uFull, clear glass over it (grey, with streaks of light, as on the two at his belt), over .236 the cap
  const uni = { ...U, uKey: { value: B.key }, uGold: { value: 0 }, uFull: { value: level(.85) } }, glass = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: V, fragmentShader: COMMON + `in vec3 vO,vN,vP; in float vL; uniform float uGold,uFull,uCap; out vec4 o; void main(){ float h=vO.y, an=atan(vO.x,vO.z), lit=smoothstep(.02,.10,vL); vec3 c;
    if(uCap>.5) c=mix(vec3(.40,.15,.09),vec3(.66,.29,.17),lit)*(h>.262?1.12:1.); else { c=mix(vec3(.72,.67,.55),vec3(.95,.90,.77),lit); vec3 g=mix(vec3(.40,.42,.37),vec3(.66,.67,.60),lit); if(h>uFull) c=g; else if(h>uFull-.005) c*=.86; c=mix(c,c*vec3(1.12,.74,.26),uGold);
      float s1=abs(abs(an-.5)-1.5707), s2=abs(abs(an-.02)-1.5707); if(h>.022&&h<.186&&(s1<.15||s2<.05&&h>.07&&h<.15)||h>.198&&h<.222&&s1<.22) c=mix(c,vec3(.98,.96,.88),.8);
      vec3 E=normalize(cameraPosition-vP); c=mix(c,c*.72,step(dot(normalize(vN),E),.34)*step(uFull,h)); } o=vec4(paper(c),1.); }` }), top = glass.clone(); glass.uniforms = { ...uni, uCap: { value: 0 } }; top.uniforms = { ...uni, uCap: { value: 1 } };
  const line = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, side: T.BackSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*.007,1.); }', fragmentShader: COMMON + 'out vec4 o; void main(){ o=vec4(paper(vec3(.082,.094,.06)),1.); }' });
  const bottle = new T.Group(), caps = []; for (const [g, m] of [[geo, glass], [geo, line], [lid, top], [lid, line]]) { const x = new T.Mesh(g, m); x.frustumCulled = false; x.scale.setScalar(GRIP.size); bottle.add(x); if (g === lid) caps.push(x); }
  const z = GRIP.size; return { bottle, gold: uni.uGold, cap(on) { for (const x of caps) x.visible = !!on; }, full(k) { uni.uFull.value = level(k); }, top: .240 * z, profile: SHAPE.slice(1).map(p => [p[0] * z, p[1] * z]) };
}
export async function milk(B) {
  const J = await (await fetch(new URL(`./${B.W.own || ''}swig.json`, import.meta.url))).json(), bones = J.bones.map(n => B.bones[n]), finger = J.bones.map(n => /Hand(Thumb|Index|Middle|Ring|Pinky)/.test(n)), N = J.q.length, a = new T.Quaternion(), b = new T.Quaternion(), hand = B.bones.mixamorig_RightHand;
  const { bottle, top, profile, gold, cap, full } = flask(B), dir = new T.Vector3(...GRIP.neck).normalize(), base = { q: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir), p: new T.Vector3(...GRIP.at).addScaledVector(dir, GRIP.under - top) };
  const DR = drinker(B), fist = bottleGrip(B, bottle, { profile, top, neck: GRIP.hang, belly: GRIP.belly, base }), ramp = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x); let lifted = 0;
  // in normal play (index.js) `calm` lets him drink only when drink() is called (drunk.js does, every other time he has stood long), `done` is what it does to him; without them it is the story's quick rhythm
  let w = 0, t = 0, still = 0, next = SWIG.first, on = false, quick = 0;
  const M = { bottle, fist, cap, full, holds: true, profile, get at() { return on ? t : -1; }, drink() { still = next; M.asked = true; }, stop() { on = false; still = 0; next = SWIG.again; M.asked = false; quick = .2; }, gold(on) { gold.value = on ? 1 : 0; }, step(dt, P) { const quiet = Math.hypot(P.vel.x, P.vel.z) < .15 && Math.abs(P.vel.y) < .1 && !P.flip && !globalThis.READER?.on && !B.led; still = quiet ? still + dt : 0; if (!quiet) { on = false; next = SWIG.first; M.asked = false; } if (!on && w === 0 && (M.calm ? M.asked : still >= next)) { M.asked = false; on = true; t = 0; } if (on) { t += dt; if (t >= (N - 1) / J.fps - SWIG.on) { on = false; still = 0; next = SWIG.again; M.done?.(); } } else if (w > 0) t = Math.min(t + dt, (N - 1) / J.fps); w = Math.max(0, Math.min(1, w + dt / (on ? SWIG.on : quiet && (quick -= dt) <= 0 ? -SWIG.on : -SWIG.off)));
    const f = Math.min(N - 1.001, t * J.fps), i = Math.floor(f), k = f - i, e = w * w * (3 - 2 * w); bones.forEach((x, j) => { const u = finger[j] && !B.led ? 1 : e; if (!x || !u || /(Head|Neck)$/.test(x.name)) return; a.fromArray(J.q[i][j]).slerp(b.fromArray(J.q[i + 1][j]), k); x.quaternion.slerp(a, u); }); B.root.updateMatrixWorld(true); lifted = e * ramp((t - .1) / .8) * ramp((4.9 - t) / .8); if (M.holds && bottle.visible && bottle.parent === hand) { cap(lifted < .06); fist.G.dt = dt; DR.head(lifted); fist.step(lifted, 1, 1, DR.lips('Right')); } } };
  return M;
}
