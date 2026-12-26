// ?milk=1: Santa carries a milk bottle in his right hand and drinks from it as if it were whiskey, whenever he has stood still for a moment. His legs, hips and back play on as they do without it; right arm, neck and head come from the clip (bake.py).
import * as T from 'three';
import { U, COMMON } from '../../look.js';
import { bottleGrip } from './grip.js';
// first: seconds of standing before the first swig, again: until the next. on, off: how fast the arm goes over into the clip and back out when he walks off
const SWIG = { first: 1.6, again: 7, on: .35, off: .16 };
// where the clip thinks the bottle is, in the hand's own metres: palm, which way its neck points, how far below the opening. What his hand really does with it: grip.js; neck, belly: how high up the bottle the middle of the fist is
export const GRIP = { at: [.02, .115, -.08], neck: [-1, .1, .12], under: .105, size: 1.55, hang: .283, belly: .085 };
// the bottle: half thickness, height. A long neck, 4.7 cm across once it is GRIP.size as large: all his fingers find room
export const SHAPE = [[0, 0], [.047, 0], [.052, .008], [.052, .078], [.047, .097], [.030, .116], [.0175, .130], [.0152, .148], [.0152, .224], [.0195, .228], [.0195, .243], [.014, .246], [0, .246]];
// the bottle alone, its foot at 0: { bottle, profile, top }. Whoever puts it into his hand: bottleGrip in grip.js (hurt.js does)
export function flask(B) {
  const R = SHAPE.map(p => new T.Vector2(...p)), geo = new T.LatheGeometry(R, 14);
  const V = 'out vec3 vO; out vec3 vN; out vec3 vP; uniform vec4 uKey; out float vL; void main(){ vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vL=dot(vN,uKey.xyz); gl_Position=projectionMatrix*viewMatrix*w; }';
  const uni = { ...U, uKey: { value: B.key }, uGold: { value: 0 } }, glass = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: V, fragmentShader: COMMON + `in vec3 vO,vN,vP; in float vL; uniform float uGold; out vec4 o; void main(){ float h=vO.y, an=atan(vO.x,vO.z), lit=smoothstep(.02,.10,vL); vec3 c=mix(vec3(.60,.62,.54),vec3(.90,.85,.72),lit); if(h>.126) c=mix(vec3(.20,.34,.32),vec3(.40,.55,.50),lit); if(h>.226) c=mix(vec3(.36,.10,.08),vec3(.66,.20,.14),lit); vec2 q=vec2(an*.05,h-.050); float sp=min(min(length(q*vec2(1.,1.3)-vec2(.02,.028))-.016,length(q-vec2(-.03,-.02))-.019),min(length(q-vec2(.055,-.022))-.015,length(vec2(abs(q.x)-.135,q.y-.012))-.022)); c=mix(c,vec3(.10,.11,.09),step(sp,0.)); c=mix(c,c*vec3(1.12,.74,.26),uGold*step(h,.226)); vec3 E=normalize(cameraPosition-vP); c=mix(c,vec3(.95,.93,.84),step(.90,dot(normalize(vN),normalize(E+vec3(-.5,.35,0.))))*step(h,.22)*.8); o=vec4(paper(c),1.); }` });
  const line = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, side: T.BackSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*.007,1.); }', fragmentShader: COMMON + 'out vec4 o; void main(){ o=vec4(paper(vec3(.082,.094,.06)),1.); }' });
  const bottle = new T.Group(); for (const m of [glass, line]) { const x = new T.Mesh(geo, m); x.frustumCulled = false; x.scale.setScalar(GRIP.size); bottle.add(x); }
  const z = GRIP.size; return { bottle, gold: uni.uGold, top: .246 * z, profile: SHAPE.slice(1).map(p => [p[0] * z, p[1] * z]) };
}
export async function milk(B) {
  const J = await (await fetch(new URL(`./${B.W.own || ''}swig.json`, import.meta.url))).json(), bones = J.bones.map(n => B.bones[n]), finger = J.bones.map(n => /Hand(Thumb|Index|Middle|Ring|Pinky)/.test(n)), N = J.q.length, a = new T.Quaternion(), b = new T.Quaternion(), hand = B.bones.mixamorig_RightHand;
  const { bottle, top, profile, gold } = flask(B), dir = new T.Vector3(...GRIP.neck).normalize(), base = { q: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir), p: new T.Vector3(...GRIP.at).addScaledVector(dir, GRIP.under - top) };
  const fist = bottleGrip(B, bottle, { profile, top, neck: GRIP.hang, belly: GRIP.belly, base }), ramp = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x); let lifted = 0;
  // in normal play (index.js) `calm` lets him drink only when drink() is called (drunk.js does, every other time he has stood long), `done` is what it does to him; without them it is the story's quick rhythm
  let w = 0, t = 0, still = 0, next = SWIG.first, on = false, quick = 0;
  const M = { bottle, fist, holds: true, profile, get at() { return on ? t : -1; }, drink() { still = next; M.asked = true; }, stop() { on = false; still = 0; next = SWIG.again; M.asked = false; quick = .2; }, gold(on) { gold.value = on ? 1 : 0; }, step(dt, P) { const quiet = Math.hypot(P.vel.x, P.vel.z) < .15 && Math.abs(P.vel.y) < .1 && !P.flip && !globalThis.READER?.on && !B.led; still = quiet ? still + dt : 0; if (!quiet) { on = false; next = SWIG.first; M.asked = false; } if (!on && w === 0 && (M.calm ? M.asked : still >= next)) { M.asked = false; on = true; t = 0; } if (on) { t += dt; if (t >= (N - 1) / J.fps - SWIG.on) { on = false; still = 0; next = SWIG.again; M.done?.(); } } else if (w > 0) t = Math.min(t + dt, (N - 1) / J.fps); w = Math.max(0, Math.min(1, w + dt / (on ? SWIG.on : quiet && (quick -= dt) <= 0 ? -SWIG.on : -SWIG.off)));
    const f = Math.min(N - 1.001, t * J.fps), i = Math.floor(f), k = f - i, e = w * w * (3 - 2 * w); bones.forEach((x, j) => { const u = finger[j] && !B.led ? 1 : e; if (!x || !u) return; a.fromArray(J.q[i][j]).slerp(b.fromArray(J.q[i + 1][j]), k); x.quaternion.slerp(a, u); }); B.root.updateMatrixWorld(true); lifted = e * ramp((t - .1) / .8) * ramp((4.9 - t) / .8); if (M.holds && bottle.visible && bottle.parent === hand) { fist.G.dt = dt; fist.step(lifted); } } };
  return M;
}
