// THE AIMING DEVICE: a round green screen out of a submarine. The street from above, he in the middle, always looking up. Good houses are round and green, naughty ones a red cross that beats; the sweep wakes them. What is locked wears a square that clicks shut.
import * as T from 'three';
import { U, COMMON } from '../../pieces/corner/look.js';
import { AT } from './sleigh.js';
import { MOST } from './numbers.js';
const N = MOST;
export function radar(body) {
  const u = { uB2: { value: Array.from({ length: N }, () => new T.Vector4()) }, uSw: { value: 0 }, uLk: { value: new T.Vector4(0, 0, 0, 0) }, uRd: { value: new T.Vector2() }, uBad: { value: 0 } };
  const m = new T.Mesh(new T.CircleGeometry(AT.screen, 30), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...u }, vertexShader: 'out vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: COMMON + `in vec2 q; out vec4 o; uniform vec4 uB2[${N}]; uniform vec4 uLk; uniform vec2 uRd; uniform float uSw,uBad;
float ln(float d,float w){ return 1.-st(w,abs(d)); }
void main(){ vec2 p=q+vec2(uBad*(texture(uNo,vec2(q.y*.8,uT*1.7)).g-.5)*.5,0.); float r=length(p), a=atan(p.x,p.y); vec4 n=texture(uNo,p*.5+.1); vec3 c=mix(vec3(.030,.150,.075),vec3(.055,.240,.110),st(.5,n.g*.6+(1.-r)*.4));
 float g=max(max(ln(p.x,.012),ln(p.y,.012)),max(max(ln(r-.33,.010),ln(r-.66,.010)),ln(r-.95,.012))); c=mix(c,vec3(.14,.46,.20),g*.8);
 // the road he follows
 { float w=abs(p.x*uRd.x+p.y*uRd.y+uLk.w); c=mix(c,vec3(.16,.50,.24),(1.-st(.10,w))*.38); }
 float s=mod(uSw-a,6.2832); float f=1.-s/1.25; if(f>0.) c+=vec3(.10,.62,.22)*floor(f*5.)/5.*.75; c=mix(c,vec3(.62,1.,.60),(1.-st(.035,s))*.9);
 for(int i=0;i<${N};i++){ vec4 b=uB2[i]; if(b.w<=0.) continue; vec2 d=p-b.xy; float l=length(d), k=b.w; if(b.z>.5){ float e=1.-st(.105*k,l); c=mix(c,vec3(.55,1.,.45),e); c=mix(c,vec3(.03,.14,.06),1.-st(.045,l)); } else { vec2 h=abs(vec2(d.x+d.y,d.x-d.y))*.707; float e=1.-st(.036,min(h.x,h.y)); e*=1.-st(.125*k,max(h.x,h.y)); c=mix(c,vec3(1.,.28,.16),e); } }
 if(uLk.z>0.){ vec2 d=abs(p-uLk.xy); float z=mix(.40,.185,uLk.z), e=max(d.x,d.y); float f2=(1.-st(.020,abs(e-z)))*st(z*.42,min(d.x,d.y)); c=mix(c,vec3(1.,.96,.70),f2); }
 vec2 w=abs(p)-vec2(.055,.075); if(p.y>-.1&&abs(p.x)<.075*(1.-(p.y+.1)/.24)&&p.y<.14) c=vec3(.86,1.,.74);
 // the glass: scratched, a pale shine, dark towards the rim
 c*=1.-.55*smoothstep(.80,1.,r); c=mix(c,vec3(.75,.95,.80),st(.70,texture(uNo,vec2(p.x+p.y,p.x-p.y)*vec2(.12,.9)).g)*.16); c=mix(c,vec3(.80,.95,.85),(1.-st(.12,abs(length(p-vec2(.35,-.30))-1.12)))*step(0.,p.y)*step(p.x,.1)*.16); o=vec4(paper(c),1.); }` }));
  m.position.set(...AT.radar); m.rotation.set(AT.tilt, Math.PI, 0, 'YXZ'); m.updateMatrix(); m.translateX(.075); m.translateY(.02); m.translateZ(.018); body.add(m); let ping = 0;
  return { m, u, bad: 0, step(dt, J, H, lock, snd) { const R = 62, c = Math.cos(J.yaw), s = Math.sin(J.yaw), was = u.uSw.value; u.uSw.value = (was + dt * 3.1) % 6.2832; u.uRd.value.set(-c, s); u.uLk.value.w = J.pos.x / R; const T0 = U.uT.value; u.uBad.value = this.bad = Math.max(0, this.bad - dt * 1.4);
    for (let i = H.length; i < N; i++) u.uB2.value[i].w = 0;
    H.forEach((h, i) => { const b = u.uB2.value[i], dx = h.x - J.pos.x, dz = h.z - J.pos.z; let X = -(c * dx - s * dz) / R, Y = (s * dx + c * dz) / R; const l = Math.hypot(X, Y), far = l > .86; if (far) { X *= .86 / l; Y *= .86 / l; } const a = (Math.atan2(X, Y) + 6.2832) % 6.2832, hit = was <= a && u.uSw.value > a; if (hit && !h.done) { h.blip = 1; if (snd && l < 1.2) snd.go('blip', .05 + .05 * (1 - Math.min(1, l)), h.nice ? 1.25 : .8); } h.blip = Math.max(0, (h.blip || 0) - dt * 1.1); b.set(X, Y, h.nice, h.done ? 0 : (far ? .62 : .92) + h.blip * .5 + (h.nice ? 0 : .12 * Math.sin(T0 * 9))); if (lock.h === h) u.uLk.value.set(X, Y, lock.k, u.uLk.value.w); }); if (!lock.h) u.uLk.value.z = 0; } };
}
