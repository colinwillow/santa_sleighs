// DRAWN PUFFS FOR EVERYBODY: the sheet of his cigar's smoke (PUFF in fx.js), always facing the camera, no line, no polygons. Whoever moves smoke, soot, steam or powder himself takes one of these instead of a lump of triangles.
//   const m = puffs(n, [r, g, b])   an InstancedMesh, used like any other: setMatrixAt (place, and its first axis = how wide it is, half), setColorAt. m.age[i] = 0..1 how old each is (it breaks up into dots towards the end), then m.aged()
//   const c = card([r, g, b], r, seed)   one by itself, to hang on a part of a model: it grows and goes with that part. c.userData.age = 0..1
import * as T from 'three';
import { U, COMMON } from '../../pieces/corner/look.js';
import { TONES, SHEET } from '../../pieces/corner/santa/smoke.js';
import { PUFF, HAS } from './fx.js';
const quad = () => [new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), [0, 1, 2, 0, 2, 3]];
const VERT = many => `${many ? 'in float aAge;' : 'uniform vec4 uOne; uniform vec3 uTone;'} out vec2 vQ; flat out vec4 vA; flat out vec3 vC; out float vD; void main(){ mat4 m=modelMatrix${many ? '*instanceMatrix' : ''}; float s=${many ? 'float(gl_InstanceID)*1.713+.4' : 'uOne.y'}, r=length(m[0].xyz)*${many ? '1.12' : 'uOne.z*1.12'}; vec4 q=viewMatrix*vec4(m[3].xyz,1.); r*=sqrt(smoothstep(.15,.7,-q.z)); vQ=position.xy; q.xy+=position.xy*r; vD=-q.z; vA=vec4(${many ? 'aAge' : 'uOne.x'},s,s,0.); vC=${many ? 'instanceColor' : 'uTone'}; gl_Position=projectionMatrix*q; if(r<.0015) gl_Position=vec4(2.,2.,2.,1.); }`;
const FRAG = COMMON + TONES + PUFF + 'in vec2 vQ; flat in vec4 vA; flat in vec3 vC; in float vD; out vec4 o; void main(){ float s=puff(vQ,vA); if(s<0.) discard; vec3 c=vC*mix(SHADE,vec3(1.),s); if(max(vC.r,max(vC.g,vC.b))-min(vC.r,min(vC.g,vC.b))<.17) c=daySmoke(c); o=vec4(paper(fog(c,vD,0.)),1.); }';
const dress = m => { m.frustumCulled = false; m.userData.noShadow = 1; m.onBeforeRender = () => { HAS.value = SHEET.value ? 1 : 0; if (m.userData.one) m.userData.one.x = m.userData.age; }; return m; };
export function puffs(n, c = [1, 1, 1]) {
  const g = new T.BufferGeometry(), [p, ix] = quad(), age = new T.InstancedBufferAttribute(new Float32Array(n).fill(.3), 1); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('aAge', age);
  const m = dress(new T.InstancedMesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uSheet: SHEET, uHas: HAS }, defines: { USE_INSTANCING_COLOR: '' }, vertexShader: VERT(true), fragmentShader: FRAG }), n));
  m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); for (let i = 0; i < n; i++) m.instanceColor.array.set(c, i * 3); m.instanceMatrix.array.fill(0); m.age = age.array; m.aged = () => { age.needsUpdate = true; }; return m;
}
export function card(c = [1, 1, 1], r = 1, seed = 0) {
  const g = new T.BufferGeometry(), [p, ix] = quad(), one = new T.Vector4(.3, seed * 2.3 + .7, r, 0); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(ix);
  const m = dress(new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uSheet: SHEET, uHas: HAS, uOne: { value: one }, uTone: { value: new T.Vector3(...c) } }, vertexShader: VERT(false), fragmentShader: FRAG }))); m.userData.one = one; m.userData.age = .3; return m;
}
// the same for a part of a model that has nothing else in it: made the first time it is asked for, then its age is set
export const cardOn = (o, age, c, r, i = 0) => { const k = o.userData.card ||= o.add(card(c, r, i)).children.at(-1); k.userData.age = age; return k; };
