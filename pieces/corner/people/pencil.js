// The elf's second pencil, for his hand (the one behind his ear is part of him): between thumb and first finger, its end over his knuckles
import * as T from 'three';
import { U, COMMON } from '../look.js';
export function pencil(scene, B) {
  const g = new T.Group(), bit = (r0, r1, l, z, c) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, l, 6).rotateX(Math.PI / 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uCol: { value: new T.Vector3(...c) } }, vertexShader: 'out float vD; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); vD=-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: COMMON + 'uniform vec3 uCol; in float vD; out vec4 o; void main(){ o=vec4(paper(fog(uCol,vD,0.)),1.); }' })); m.position.z = z; m.userData.noShadow = 1; g.add(m); }; bit(.0095, .0095, .13, -.045, [.80, .52, .14]); bit(.002, .0095, .03, .035, [.88, .72, .48]); bit(.0095, .0095, .02, -.12, [.72, .24, .18]);
  const h = n => B['mixamorig_RightHand' + n], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); g.visible = false; scene.add(g);
  return on => { g.visible = on; if (!on) return; h('Thumb3').getWorldPosition(a); h('Index3').getWorldPosition(b); h('Index1').getWorldPosition(c); a.add(b).multiplyScalar(.5); g.position.copy(a); g.lookAt(a.multiplyScalar(2).sub(c)); };
}
