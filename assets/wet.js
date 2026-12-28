// Light on the wet road, one shared piece. Each lamp, letter or lit window gets one narrow column of thin flat strokes, straight down towards whoever looks, as in images/feedback/push/assets/diner_out.jpg.
//   const W = wet(parent, [{ at: [x, z], h: [low, high], w, c, k }, ...])     at and h: where the light is, in the parent's axes and metres above the road; w = half its width; c = colour; k = how strong
//   W.set(i, 0..1)   how brightly light i burns now
// Two triangles a light and one draw for all of them. The shader finds the camera by itself; nothing to call per frame. Whatever lies higher than the road (snow, kerbs, cars) covers it, the road's own slush breaks it.
import * as T from 'three';
import { COMMON, U } from '../pieces/corner/look.js';
export const RED = 0xd23a26, GOLD = 0xc2852f;
// s = 1 / (1 - how far along from the foot of the lamp to the foot of the camera). On the screen s is a straight ruler downwards, and a lamp h high stands on its head at s = 1 + h / (height of the camera)
const V = `in vec4 aA; in vec4 aB; in vec4 aC; out vec3 vP; out float vD; flat out vec4 vA,vR,vL; uniform float uY;
void main(){ vec3 A=(modelMatrix*vec4(aA.x,0.,aA.y,1.)).xyz; float c=max(.4,cameraPosition.y-uY), m=aB.y; vec2 d=cameraPosition.xz-A.xz; float D=max(.5,length(d)); d/=D; float s0=max(1.03,1.+(aA.z-m)/c), s1=max(s0+.05,1.+(aA.w+m)/c), s=mix(s0,s1,position.y), f=1.-1./s;
  vec2 p=A.xz+d*D*f+vec2(-d.y,d.x)*position.x*aB.x*1.5/s; vP=vec3(p.x,uY,p.y); vA=vec4(A.xz,d); vR=vec4(s0,s1,D,c); vL=vec4(aC.rgb,aB.z); vec4 q=viewMatrix*vec4(vP,1.); vD=-q.z; gl_Position=projectionMatrix*q; if(aB.z<.02) gl_Position=vec4(2.,2.,2.,1.); }`.replace('aB.x*1.5', 'aB.x*1.4');
const F = COMMON + `in vec3 vP; in float vD; flat in vec4 vA,vR,vL; uniform float uW; out vec4 o;
float h1(float n){ return fract(sin(n*12.9898+vA.x*3.1+vA.y*7.7)*43758.5453); }
float bar(float a,float x,float w){ return clamp((a-abs(x))/w+.5,0.,1.); }
void main(){ vec2 p=vP.xz, q=p-vA.xy; float s=1./max(.02,1.-dot(q,vA.zw)/vR.z), x=dot(q,vec2(-vA.w,vA.z))*s, t=(s-vR.x)/(vR.y-vR.x);
  // rows of strokes: one row is .075 m of the mirrored picture; each stroke is wavy, has its own length, place and thickness
  float g=(texture(uNo,vec2(x*.55,s*.31)+vA.xy*.13).g-.5), v=s*vR.w/.095+g*.7, n=floor(v), y=fract(v)-.5, near=smoothstep(.45,1.,t), far=smoothstep(.22,0.,t), r1=h1(n), r2=h1(n+31.), r3=h1(n+67.);
  float w=uW*(1.-.45*r2)*(1.-.35*near-.3*far), px=max(fwidth(v),1e-4), wx=max(fwidth(x),1e-4), on=step(.16+.34*near+.3*far,r1);
  float thick=mix(.30,.17,r3)*(1.-.3*near), k=on*bar(thick,y,px)*bar(w,x+(r3-.5)*uW*.55,wx*1.2); k=mix(k,.34*bar(uW*.8,x,wx*2.),smoothstep(.5,1.1,px));
  // a dim bed under the strokes, so they hang together
  float bed=.27*smoothstep(uW*1.05,uW*.25,abs(x)); float a=1.25*max(k,bed)*smoothstep(0.,.20,t)*smoothstep(1.,.62,t);
//SLUSH
  // the road's slush, as in pieces/corner/look.js: where it lies there is no mirror
  float A=texture(uNo,p*vec2(.21,.052)+.13).g, b=texture(uNo,p*vec2(.62,.17)).g, c3=texture(uNo,p*vec2(1.7,.6)).g, x0=p.x+(texture(uNo,vec2(.3,p.y*.035)).r-.5)*.5; vec2 T0=vec2((x0+1.08)/.36,(x0-.72)/.40);
  float tr=.72*exp(-T0.x*T0.x)+.80*exp(-T0.y*T0.y)+.60*exp(-pow((x0+.32)/.15,2.))*(.4+.6*smoothstep(-9.,-4.,p.y))+.52*exp(-pow((x0+2.35)/.24,2.)), sl=tr+(b-.5)*.55+(c3-.5)*.3+(A-.5)*.35+smoothstep(.3,.0,min(p.x+3.12,1.95-p.x))*.35; a*=1.-.85*st(.50,sl);
//END
  a*=vL.w*mix(.55,1.,him(vP)); a=min(a,1.); if(a<.01) discard; vec3 c=mix(vL.rgb,vL.rgb*1.18+.02,step(.62,r2)*(1.-near)); o=vec4(paper(fog(c,vD,.5)),a); }`;
let mat;
// indoors (assets/roomlook.js): no slush, but a varnished floor with wet patches (the same patches as in assets/houses/roomlight.js); o.y = how high the floor lies; o.hole = a piece of floor that can go away
const ROOM = `  if(!roomed(vP)) discard;
  { float m1=texture(uNo,p*.115+.31).r, m2=texture(uNo,p*vec2(.31,.23)+.4).g, m3=texture(uNo,p*1.3).g, wt=st(.49,m1*.55+m2*.33+m3*.12); a*=mix(.62*st(.36,m3*.6+m2*.4),1.,wt); if(uHo.x<uHo.y&&p.x>uHo.x&&p.x<uHo.y&&p.y>uHo.z&&p.y<uHo.w) discard; }
`;
export function wet(parent, L, o = {}) {
  const g = new T.InstancedBufferGeometry(), A = (n, s) => new T.InstancedBufferAttribute(new Float32Array(L.flatMap(n)), s), c = new T.Color(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = L.length;
  // aA: x, z, lowest, highest · aB: half width, how far ripples pull it out up and down, brightness · aC: colour as painted
  g.setAttribute('aA', A(l => [l.at[0], l.at[1], l.h[0], l.h[1]], 4)); const B = A(l => [l.w, l.pull ?? .55 + (l.h[1] - l.h[0]) * .75, l.k ?? 1, 0], 4); B.setUsage(T.DynamicDrawUsage); g.setAttribute('aB', B); g.setAttribute('aC', A(l => { const n = l.c; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; }, 4));
  mat ||= new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uY: { value: .014 } }, vertexShader: V.replace('flat out vec4 vA', 'out float vW; flat out vec4 vA').replace('vA=vec4(A.xz,d);', 'vW=aB.x; vA=vec4(A.xz,d);'), fragmentShader: F.replace('uniform float uW;', 'in float vW;').replace('void main(){ vec2 p', 'void main(){ float uW=vW; vec2 p'), transparent: true, depthWrite: false, side: T.DoubleSide });
  let own = mat; const hole = { value: new T.Vector4(1, 0, 0, 0) }; if (o.room) { own = mat.clone(); own.uniforms = { ...U, uY: { value: o.y ?? .038 }, uHo: hole }; own.fragmentShader = mat.fragmentShader.replace(/\/\/SLUSH[^]*\/\/END\n/, ROOM).replace('in float vW;', 'in float vW; uniform vec4 uHo;'); }
  const m = new T.Mesh(g, own); m.frustumCulled = false; m.renderOrder = 3; m.userData.noShadow = true; m.name = 'wet'; parent.add(m);
  return { mesh: m, set(i, k) { const v = k * (L[i].k ?? 1); if (Math.abs(B.array[i * 4 + 2] - v) > .01) { B.array[i * 4 + 2] = v; B.needsUpdate = true; } },
    at(i, x, z) { const A = g.attributes.aA; if (i < 0 || A.getX(i) === x && A.getY(i) === z) return; A.setXY(i, x, z); A.needsUpdate = true; }, hole(on) { const h = o.hole; if (h) on ? hole.value.set(...h) : hole.value.set(1, 0, 0, 0); } };
}
