// A hole in a street that has none: a flat disc that looks down. Every point of it follows your eye to the wall, the rungs, or whoever is down there. One draw.
import * as T from 'three';
import { U } from '../../pieces/corner/look.js';
const V = `out vec3 vP; out vec3 vE; void main(){ vP=position; vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const F = `in vec3 vP; in vec3 vE; out vec4 o; uniform float uT,uR,uUp,uLook,uBlink; uniform sampler2D uNo;
float ns(vec2 p){ return texture(uNo,p).g-.5; }
void main(){ vec3 d=normalize(vP-vE), p=vec3(vP.x,0.,vP.z); float D=3.2;
  // the wall: from inside a round pipe
  float a=dot(d.xz,d.xz)+1e-5, b=dot(p.xz,d.xz), c=dot(p.xz,p.xz)-uR*uR, t=(-b+sqrt(max(b*b-a*c,0.)))/a, y=t*d.y; vec3 h=p+d*t, col;
  if(y<-D){ t=-D/d.y; h=p+d*t; y=-D; col=mix(vec3(.10,.13,.10),vec3(.45,.29,.10),smoothstep(.34,.02,length(h.xz-vec2(.05,.1))+ns(h.xz*2.)*.2)); }
  else { float g=atan(h.z,h.x)/6.28318; float row=floor(-y/.17), u=g*14.+mod(row,2.)*.5; vec2 f=vec2(fract(u),fract(-y/.17)); float k=fract(sin(floor(u)*17.3+row*7.1)*91.7); col=mix(vec3(.34,.31,.25),vec3(.42,.36,.27),step(.6,k)); col=mix(col,vec3(.24,.27,.23),step(.83,k)); col*=1.-.25*step(.25,ns(vec2(g*4.,y*.6))*2.); if(min(f.x,1.-f.x)<.05+ns(h.xy)*.05||min(f.y,1.-f.y)<.09+ns(h.zy)*.08) col=vec3(.09,.10,.07);
    // light from the street reaches down one stone or two, then it is dark; far below somebody has a lamp
    float l=-y+ns(vec2(g*9.,y))*.5; col*=l<.32?1.05:l<.8?.62:l<1.5?.34:.17; col=mix(col,vec3(.42,.26,.09),smoothstep(1.7,3.1,l)*.75); }
  // rungs at the back wall
  float tz=(-uR*.80-p.z)/d.z; if(d.z<0.&&tz>0.&&tz<t){ vec3 q=p+d*tz; float m=fract(-q.y/.34), v=abs(m-.5); if(abs(q.x)<.15&&v<.075){ col=v>.05?vec3(.07,.08,.055):mix(vec3(.55,.46,.32),vec3(.15,.13,.10),smoothstep(.0,1.7,-q.y)); t=tz; } }
  // whoever lives there: only a shadow with a woolly hat on, and its eyes
  if(uUp>.01){ float hy=mix(-2.6,-.62,uUp), th=hy/d.y; if(th>0.&&th<t+.5){ vec2 q=(p+d*th).xz-vec2(.0,.06); float e=ns(q*1.3)*.03, r=length(q*vec2(1.,1.08)); if(r<.205+e) col=vec3(.055,.06,.045); if(r<.19+e) col=vec3(.075,.095,.075); if(r<.195+e&&q.y<-.045){ col=q.y>-.09?vec3(.78,.73,.58):vec3(.52,.17,.13); if(abs(q.y+.045)<.008||abs(q.y+.09)<.007) col=vec3(.05); } if(length(q-vec2(.03,-.2))<.06+e*2.) col=vec3(.06); if(length(q-vec2(.03,-.2))<.052+e*2.) col=vec3(.84,.79,.63);
      vec2 k=vec2(abs(q.x)-.058,q.y-.02); if(length(k*vec2(1.,1.25/max(uBlink,.05)))<.044) col=vec3(.06,.06,.04); if(length(k*vec2(1.,1.25/max(uBlink,.05)))<.036) col=vec3(.98,.80,.30); vec2 z=vec2(q.x-sign(q.x)*.058-uLook*.012,q.y-.014); if(length(z)<.014&&uBlink>.4) col=vec3(.05); } }
  o=vec4(col*(.94+.12*texture(uNo,gl_FragCoord.xy/512.).r),1.); }`;
// lies in the xz plane of g at height y
export function shaft(g, r, y) { const c = new T.CircleGeometry(r, 28); c.rotateX(-Math.PI / 2); const m = new T.Mesh(c, new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: V, fragmentShader: F, uniforms: { uT: U.uT, uNo: U.uNo, uR: { value: r }, uUp: { value: 0 }, uLook: { value: 0 }, uBlink: { value: 1 } } })); m.position.y = y; m.userData.noShadow = 1; g.add(m); return m.material.uniforms; }
