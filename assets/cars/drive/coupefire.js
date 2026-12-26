// THE SMOKE AND THE LIGHT OF HIS COUPE: the balls of weapons/fx.js (cloud), painted like the smoke of his cigar (smoke() in santa/life.js): no line round it, the edge crumbles away, they break up with age, and the side that looks at the flames is warm; and two of the street's painted lamps that go along with the car: warm behind it while the boosters burn, warm on the snow before it while its headlights are on.
//   const F = coupefire(S);  F.C.ball({...})  F.step(dt, { fire: Vector3 where the flames are, tail: Vector3, power 0..1, head: Vector3, lit 0..1, ground })
import * as T from 'three';
import { cloud } from '../../weapons/fx.js';
import { U, COMMON } from '../../../pieces/corner/look.js';
export const LIGHT = { tail: [.92, .78, .34], reach: [3.6, 7.4], head: [.84, .78, .46], far: 3.3 };
const VERT = `uniform vec3 uFire; in vec4 ball; in vec4 data; in vec3 tint; out vec2 vQ; flat out vec4 vA; flat out vec3 vC, vF; out float vD; void main(){ vec4 q=viewMatrix*vec4(ball.xyz,1.); float d=-q.z, r=ball.w*sqrt(smoothstep(.5,1.5,d)); vec3 f=(viewMatrix*vec4(uFire,1.)).xyz-q.xyz; float l=length(f); vF=vec3(f.xy/max(length(f.xy),.01),1.-smoothstep(.5,2.6,l)); q.xy+=position.xy*r*1.1; vQ=position.xy*1.1; vA=data; vC=tint; vD=d; gl_Position=projectionMatrix*q; if(d<.3||r<.002) gl_Position=vec4(2.,2.,2.,1.); }`;
const FRAG = COMMON + `in vec2 vQ; flat in vec4 vA; flat in vec3 vC, vF; in float vD; out vec4 o; uniform float uOn;
void main(){ float l=length(vQ), a=atan(vQ.y,vQ.x)+vA.y, e=.78+.16*abs(sin(a*2.5+vA.z))+.06*abs(sin(a*4.+vA.z*3.)); if(l>e) discard; float g=texture(uNo,vQ*.16+vA.zz*.37).g, u=vA.x;
 // the rim crumbles, more the older it is; an old one goes to pieces from its shadow side
 float rim=smoothstep(.70-.45*u,1.,l/e); if(g<rim*.62+smoothstep(.45,1.,u)*.52) discard;
 float n=texture(uNo,vQ*.05+vA.z*.37).g-.5, up=(vQ.y-vQ.x*.35)/e+n*.4+.08*sin(a*5.), t=smoothstep(-.30,-.20,up), h=smoothstep(.28,.38,up);
 vec3 c=mix(vC*vec3(.62,.66,.68),vC*vec3(.82,.84,.82),t); c=mix(c,vC,h); float w=smoothstep(.02,.16,dot(vQ/e,vF.xy)+n*.5-.15)*vF.z*uOn; c=mix(c,vec3(1.06,.74,.40),w*.72); o=vec4(paper(fog(c,vD,0.)),1.); }`;
export function coupefire(S) {
  const C = cloud(S), lamps = [null, null], P4 = U.uP.value, C4 = U.uC.value; let t = 0;
  const own = { uFire: { value: new T.Vector3() }, uOn: { value: 0 } }; C.body.material = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...own }, vertexShader: VERT, fragmentShader: FRAG }); C.line.layers.mask = 0;
  // a lamp nobody uses, else one of the last is borrowed and given back
  const lamp = (i, on, at, reach, c, k) => { let l = lamps[i]; if (!on) { if (l) { P4[l.n].copy(l.p); C4[l.n].copy(l.c); lamps[i] = null; } return; } if (!l) { let n = P4.findIndex((q, j) => q.x < -90 && !lamps.some(o => o?.n === j)); if (n < 0) for (let j = P4.length - 1; j >= 0 && n < 0; j--) if (!lamps.some(o => o?.n === j)) n = j; l = lamps[i] = { n, p: P4[n].clone(), c: C4[n].clone() }; } P4[l.n].set(at.x, at.y, at.z, Math.max(.01, reach)); C4[l.n].set(c[0] * k, c[1] * k, c[2] * k); };
  return { C, lamps, step(dt, o) { t += dt; own.uFire.value.copy(o.fire); own.uOn.value = o.power; const k = o.power, fl = .88 + .12 * Math.sin(t * 37) * Math.sin(t * 23); if (o.tail.y < o.ground + .5) o.tail.y = o.ground + .5; lamp(0, k > .05, o.tail, (LIGHT.reach[0] + (LIGHT.reach[1] - LIGHT.reach[0]) * k) * fl, LIGHT.tail, 1); lamp(1, o.lit > .05, o.head, LIGHT.far * o.lit, LIGHT.head, 1); C.step(dt); } };
}
