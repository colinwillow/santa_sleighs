// Fairy lights by the thousand: every bulb is one small painted picture that turns to you, all of them one draw; their warm haze is a second one.
import * as T from 'three';
import { COMMON, U } from '../../pieces/corner/look.js';
// where Santa stands, seen from the camera (deliver.js; w = 0: nobody asks): what hangs between him and the lens is not drawn
export const CLEAR = { value: new T.Vector4() };
const VS = haze => `in vec4 aP; in vec4 aC; in vec2 aR; out vec2 q; out vec3 vC; out float vD; flat out vec2 vR; uniform float uF,uT; uniform vec4 uClear;
float rnd(float x){ return fract(sin(x)*43758.5453); }
void main(){ vec4 v=modelViewMatrix*vec4(aP.xyz,1.); float s=aP.w*length(modelMatrix[0].xyz), l=length(v.xyz); if(uClear.w>0.){ float m=length(uClear.xyz), k=dot(v.xyz,uClear.xyz)/m; if(k<m-.25) s*=smoothstep(.55,.95,length(v.xyz-uClear.xyz/m*max(k,0.))/mix(.45,1.,clamp(k/m,0.,1.))); } v.xyz*=1.-min(${haze ? '.34' : '.05'},l*.5)/l; float a=(aR.x-.5)*1.5; q=position.xy; vec2 c=${haze ? 'q' : 'mat2(cos(a),sin(a),-sin(a),cos(a))*q*vec2(.8,1.)'}; v.xy+=c*s;
  float on=1.; if(uF>0.){ float b=uF-aR.y; on=b<0.?1.:b>1.4?0.:step(b/1.4,rnd(aR.y*91.7+aR.x*7.+floor(uT*18.)*12.9)); } if(aC.a<.5) on=0.; if(aR.x>.93&&on>0.) on=step(.25,rnd(floor(uT*(3.+aR.x*4.))+aR.x*50.));
  vR=vec2(aR.x,on); vC=aC.rgb; vD=-v.z; gl_Position=projectionMatrix*v; ${haze ? 'if(on<.5) gl_Position=vec4(2.,2.,2.,1.);' : ''} }`;
const BULB = COMMON + `in vec2 q; in vec3 vC; in float vD; flat in vec2 vR; out vec4 o;
void main(){ vec2 p=q; float w=.80-.30*smoothstep(-.1,.75,p.y); vec2 b=vec2(p.x/w,(p.y+.18)/.80); float d=length(b); bool cap=abs(p.x)<.26&&p.y>.50&&p.y<.98; if(d>1.&&!cap) discard;
  vec3 ink=vec3(.082,.094,.06), c=mix(vC*vec3(.34,.36,.42),vC,vR.y); float e=vR.y;
  if(d<=1.){ float core=st(length((p-vec2(0.,-.24))/vec2(.40,.46)),1.); c=mix(c,min(vC*1.1+vec3(.16,.16,.07)*smoothstep(.3,.8,vC.g)+vec3(.05,.03,.0),1.),core*e); c=mix(c,vec3(1.,.97,.84),st(length((p-vec2(-.20,-.02))/vec2(.13,.2)),1.)*(.25+.75*e)); c=mix(c,mix(ink,vC*.45,e*.75),st(.80,d)); } else { c=ink; e=0.; }
  o=vec4(fog(c,vD,e),1.); }`;
const HAZE = COMMON + `in vec2 q; in vec3 vC; in float vD; flat in vec2 vR; out vec4 o;
void main(){ float n=texture(uNo,q*.16+vR.x*7.).g, d=length(q)+(n-.5)*.34; float a=st(d,.92)*.05+st(d,.62)*.07+st(d,.34)*.09; if(a<.01) discard; o=vec4(mix(vC,vec3(1.,.76,.36),.55),a*exp(-max(vD-13.,0.)/90.)); }`;
// list: { p: [x, y, z], c: colour, s: size, h: haze size or 0 }; from = where the dark starts
export function bulbs(list, from, lit) {
  const F = { value: 0 }, un = { ...U, uF: F, uClear: CLEAR }, col = c => [c >> 16 & 255, c >> 8 & 255, c & 255, lit ? 255 : 0]; let far = 0;
  const make = (l, size, haze) => { const g = new T.InstancedBufferGeometry(), a = [], c = [], r = [], box = new T.Box3(), v = new T.Vector3(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); l.forEach((b, i) => { const d = Math.hypot(b.p[0] - from[0], b.p[1] - from[1], b.p[2] - from[2]); far = Math.max(far, d); a.push(...b.p, size(b)); c.push(...col(b.c)); r.push((i * .6180339 + .13) % 1, d); box.expandByPoint(v.set(...b.p)); });
    g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(new Uint8Array(c), 4, true)); g.setAttribute('aR', new T.InstancedBufferAttribute(new Float32Array(r), 2)); g.instanceCount = l.length; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += .8;
    const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: un, vertexShader: VS(haze), fragmentShader: haze ? HAZE : BULB, transparent: !!haze, depthWrite: !haze })); m.userData.noShadow = 1; m.renderOrder = haze ? 4 : 1; return m; };
  const out = [make(list, b => b.s, 0)], hz = lit ? list.filter(b => b.h) : []; if (hz.length) out.push(make(hz, b => b.h, 1)); return { meshes: out, F, far, tris: (list.length + hz.length) * 2 };
}
