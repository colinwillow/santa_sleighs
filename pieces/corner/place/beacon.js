// From far away the diner's sign is the brightest thing in the town: its red light hangs in the snowy air. A soft disc in hard steps like everything painted here, wider and stronger the further off, gone when Santa stands before it.
import * as T from 'three';
import { U } from '../look.js';
export function beacon(scene, x, y, z) {
  const k = { value: 0 }, m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uK: k, uNo: U.uNo, uT: U.uT }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform float uK,uT; uniform sampler2D uNo; void main(){ float g=texture2D(uNo,u*.35+vec2(0.,uT*.006)).g-.5, r=length(u*vec2(1.,1.15))+g*.10; float a=smoothstep(1.,.86,r)*.11+smoothstep(.72,.62,r)*.20+smoothstep(.42,.36,r)*.34; if(length(u)>.99) discard; gl_FragColor=vec4(vec3(.95,.30,.17)*a*uK,1.); }' }));
  m.position.set(x, y, z); m.renderOrder = 4; m.userData.noShadow = 1; m.userData.town = true; m.visible = false; scene.add(m);
  return { m, x, z, step(p, cam) { const d = p ? Math.hypot(p.x - x, p.z - z) : 0; k.value = Math.min(1, Math.max(0, (d - 9) / 20)); m.visible = !!cam && k.value > .01; if (!m.visible) return; m.scale.setScalar(3.2 + Math.min(90, d) * .085); m.quaternion.copy(cam.quaternion); m.position.set(x, y, z).lerp(cam.position, 1.3 / (d + 1)); }, end() { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } };
}
