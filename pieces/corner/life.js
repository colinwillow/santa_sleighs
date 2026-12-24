// Small life: falling snow, factory smoke. Both are points: two draws, nothing on the processor.
import * as T from 'three';
import { U } from './look.js';
const pts = (n, f, v, fr, x) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(f(i), i * 4); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aD', new T.BufferAttribute(a, 4)); const m = new T.Points(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: v, fragmentShader: fr, ...x })); m.frustumCulled = false; m.userData.noShadow = 1; return m; };
export function life() {
  const r = Math.random;
  const snow = pts(620, () => [r(), r(), r(), r()], `in vec4 aD; uniform float uT; uniform vec3 uPx; out float vA;
    void main(){ vec3 b=vec3(16.,9.,18.); vec3 p=aD.xyz*b; p.y-=uT*(.55+.5*aD.w); p.x+=sin(uT*.7+aD.w*40.)*.35+uT*.22; p.z+=sin(uT*.5+aD.x*30.)*.25; vec3 o=vec3(cameraPosition.x,cameraPosition.y+2.6,cameraPosition.z); p=mod(p-o+b*.5,b)+o-b*.5;
    vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float s=(.018+.022*aD.w)*projectionMatrix[1][1]*uPx.y*.5/max(-q.z,.3); vA=step(.02,p.y)*step(.8,-q.z); gl_PointSize=clamp(s,1.6*uPx.z,9.*uPx.z)*vA; }`,
    `in float vA; out vec4 o; void main(){ if(length(gl_PointCoord-.5)>.48||vA<.5) discard; o=vec4(.80,.82,.72,1.); }`);
  const smoke = pts(26, i => [i / 26, r(), r(), r()], `in vec4 aD; uniform float uT; uniform vec3 uPx; out float vF;
    void main(){ float t=fract(aD.x+uT*.018); vec3 p=vec3(-11.8+t*30.+sin(t*9.+aD.y*3.)*1.6, 26.+t*26.+(aD.z-.5)*4.*t, -172.); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; vF=t; gl_PointSize=(2.4+9.*sqrt(t)*(.6+.6*aD.w))*(1.-t*t*.75)*projectionMatrix[1][1]*uPx.y*.5/max(-q.z,1.); }`,
    `in float vF; out vec4 o; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); if(d>.48) discard; o=vec4(mix(vec3(.40,.515,.44),vec3(.25,.40,.35),vF*vF)*(c.x+c.y>.2?.88:1.),1.); }`);
  // pale air round the tube lamps
  const LP = [[-4.66, 3.5, -7, 2.2], [1.55, 5.75, -10.2, 3.2], [.6, 5.3, -20.1, 2.8], [1.0, 5.1, -41.6, 3], [1.7, 5.2, 5.9, 2.8]], glow = pts(LP.length, i => LP[i], `in vec4 aD; uniform vec3 uPx; void main(){ vec4 q=viewMatrix*vec4(aD.xyz,1.); gl_Position=projectionMatrix*q; gl_PointSize=q.z>-1.?0.:min(aD.w*projectionMatrix[1][1]*uPx.y*.5/-q.z,500.); }`,
    `out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; o=vec4(.72,.90,.74,.20*(1.-d)*(1.-d)); }`, { transparent: true, depthWrite: false });
  glow.renderOrder = 5; smoke.renderOrder = -1; snow.renderOrder = 4; return [snow, smoke, glow];
}
