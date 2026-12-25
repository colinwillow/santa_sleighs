// DRAWN BITS IN THE AIR: sparks, confetti, paper streamers, smoke, broken glass, flashes; and what stays on the ground. Used by bang.js and cream.js.
// Every bit is a flat piece the graphics chip moves by itself from the moment it is thrown (where from, how fast, how much the air holds it), so a hundred cost what one costs. One draw for all of them.
//   const X = fx(S, W);  X.add(kind, { p, v, wait, life, size, c, drag, g, long, spin, floor });  X.sent() once after a lot of them;  X.light(at, reach, color, time);  X.step(dt)
//   const o = floor(S, W, look)  something flat that lies on whatever ground there is:  o.put(at, size, life)
import * as T from 'three';
import { U, COMMON } from '../../pieces/corner/look.js';
export const KIND = { spark: 0, paper: 1, ribbon: 2, puff: 3, fire: 4, shard: 5, flash: 6, ring: 7, star: 8, blob: 9, string: 10 };
const MOST = 2600, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const VS = `precision highp float; in vec4 a0,a1,a2,a4; in vec4 a3; uniform float uNow; out vec2 q; flat out vec4 vK; flat out vec3 vC; out float vD; flat out float vF; out vec3 vP;
void main(){ float t=uNow-a0.w, L=a1.w, l=t/L; q=position.xy; vC=a3.rgb; vK=vec4(a2.x,l,a2.z,t); vF=1.; if(t<0.||l>=1.||L<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float k=a2.w, e=exp(-k*t), kind=a2.x, sd=a2.z, size=a2.y; vec3 fall=vec3(0.,-a4.x/k,0.), p=a0.xyz+fall*t+(a1.xyz-fall)*(1.-e)/k, v=fall+(a1.xyz-fall)*e; float down=0.; if(p.y<a3.w){ p.y=a3.w; down=1.; }
 vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]), Z=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]), w; float a=sd*6.283+a4.z*t, c=cos(a), s=sin(a);
 if(kind<.5||kind>8.5){ vec3 d=v-Z*dot(v,Z); float n=length(d), sp=length(v); d=n>.01?d/n:Y; vec3 x=cross(d,Z); float ln=kind<.5?size*(1.+a4.y*sp)*(1.-l*l):size*(1.+min(a4.y*sp,3.2)); float wd=kind<.5?size*(1.-l*l*.7):size*(kind>9.5?.42:1.)*(1.-.5*l*l*l); if(kind>8.5) ln*=1.-.5*l*l*l; w=p+x*q.x*wd+d*q.y*ln; vF=ln/max(wd,1e-4); }
 else if((kind>.5&&kind<2.5)||(kind>4.5&&kind<5.5)){ // paper and glass turn over in the air and lie flat on the ground
  float b=sd*41.+t*a4.z*.73*(1.-down); if(down>.5){ c=cos(sd*6.283); s=sin(sd*6.283); } vec3 x=vec3(c,0.,s), y=down>.5?vec3(-s,.0,c):vec3(-s*sin(b),cos(b),c*sin(b)), n=cross(x,y); if(down<.5) p.xz+=vec2(sin(t*2.1+sd*40.),cos(t*1.7+sd*70.))*.16*min(1.,t)*step(kind,2.5); vF=dot(n,normalize(cameraPosition-p)); float z=min(1.,(1.-l)*6.); if(kind>1.5&&kind<2.5){ x=normalize(cross(vec3(0.,1.,0.),cameraPosition-p)); y=normalize(vec3(sin(t*1.3+sd*20.)*.35,1.,cos(t*1.1+sd*9.)*.2)); if(down>.5){ x=vec3(c,0.,s); y=vec3(-s,0.,c); } vF=1.; } w=p+(x*q.x+y*q.y*a4.y)*size*z; if(down>.5) w.y+=.012+.01*sd; }
 else { float g=kind>5.5&&kind<7.5?(kind<6.5?1.-.25*l:sqrt(l)):kind>7.5?sin(3.1416*l)*(.6+.4*sin(t*31.+sd*50.)):(.45+.55*(1.-exp(-t*a4.y))); vec2 r=vec2(c*q.x-s*q.y,s*q.x+c*q.y); if(kind>2.5&&kind<4.5) r=q; w=p+(R*r.x+Y*r.y)*size*g; }
 vP=w; vec4 z=viewMatrix*vec4(w,1.); if(p.y<=a3.w+.001) z.xyz*=1.-.03/max(length(z.xyz),.3); vD=-z.z; gl_Position=projectionMatrix*z; }`;
const FS = COMMON + `in vec2 q; flat in vec4 vK; flat in vec3 vC; in float vD; flat in float vF; in vec3 vP; out vec4 o; uniform vec4 uKey;
float h1(float x){ return fract(sin(x)*437.5453); }
void main(){ float k=vK.x, l=vK.y, sd=vK.z, t=vK.w; const vec3 I=vec3(.082,.094,.06); vec3 c=vC; float f=.35, w=max(fwidth(q.x),1e-4);
 if(k<.5){ float y=q.y*.5+.5, r=abs(q.x)-(.18+.82*y)*sqrt(max(0.,1.-pow(abs(q.y),6.))); if(r>0.) discard; c=r>-.30&&w<.35?vC*.42:mix(vC,vec3(1.12,1.04,.82),st(.80,y-abs(q.x)*.5)); f=0.; }
 else if(k<1.5){ float e=max(abs(q.x),abs(q.y)); c=(vF>0.?vC:vC*.62+vec3(.06)); if(sd>.72&&fract(q.x*1.2+q.y*.8+.2)<.36) c=vec3(.92,.86,.70); if(e>1.-.17&&w<.3) c=I*1.4; }
 else if(k<2.5){ float x=.55*sin(q.y*7.5+sd*20.+t*2.2), s=cos(q.y*7.5+sd*20.+t*2.2), d=abs(q.x-x)-.30; if(d>0.) discard; c=s>0.?vC:vC*.55; if(d>-.09-w*.4&&w<.35) c=I*1.3; }
 else if(k<4.5){ // a cloud drawn with a pen: a few round lobes, lit from one side, eaten up from inside
  float d=length(q)-.60; vec2 b=vec2(0.); float m=9.; for(int i=0;i<6;i++){ float a=float(i)*1.047+sd*9., r=.24+.12*h1(sd*31.+float(i)); vec2 z=q-vec2(cos(a),sin(a))*(.42+.10*h1(float(i)*7.+sd*17.)); float e=length(z)-r; if(e<m){ m=e; b=z/r; } d=min(d,e); }
  float n=texture(uNo,q*.21+sd*3.1).g, n2=texture(uNo,q*.5+sd*1.7+l*.05).r, gone=smoothstep(.45,1.,l)*1.15; if(d>0.||n*.6+n2*.5<gone) discard; vec2 L=normalize(q*.75+b*.45*step(m,0.)+1e-4); float lit=dot(L,vec2(-.42,.9))*min(1.,length(q)*1.5)+.25+(n-.5)*.5;
  if(k<3.5) c=mix(vC*vec3(.42,.52,.50),vC,st(.12,lit)); else { float h=l*1.5+length(q)*.55+(n-.5)*.9; c=h<.42?vec3(1.15,1.05,.74):h<.72?vec3(1.05,.66,.20):h<1.02?vec3(.80,.27,.10):mix(vec3(.15,.14,.115),vec3(.40,.35,.28),st(.12,lit)); f=.1; } c=mix(c,I,clamp((d+.055+w*.8)/w,0.,1.)*st(-.2,-w)); }
 else if(k<5.5){ vec2 z=q; float a=.5+.45*h1(sd*9.), e=max(max(-z.y-.7,z.y*.75+z.x*(.8+a)-.55),z.y*.7-z.x*(1.5-a)-.5); if(e>0.) discard; c=vF>.2?vC*1.15+.12*step(.5,fract(sd*7.+t*3.)):vC*.6; if(e>-.14&&w<.35) c=I*1.2; }
 else if(k<6.5){ float a=atan(q.y,q.x)+3.1416, d=length(q), s=a*1.9099, i=floor(s), u=abs(fract(s)-.5)*2., n=.62+.38*h1(i*3.7+sd*60.), e=d-mix(n,.36,u)*(1.-.25*l), z=d/mix(n,.36,u); if(e>.05) discard; c=e>.0?I:z>.78?vec3(.85,.40,.12):z>.5?vec3(1.02,.76,.28):vec3(1.15,1.08,.86); f=0.; }
 else if(k<7.5){ float a=atan(q.y,q.x), d=length(q), n=texture(uNo,vec2(a*.32+sd,.3)).g, e=abs(d-.90+.05*n)-(.075*(1.-l)+.012)*smoothstep(.30+.5*l,.5+.5*l,n+.12); if(e>0.) discard; c=vC; f=0.; }
 else if(k<8.5){ float e=pow(abs(q.x),.55)+pow(abs(q.y),.55)-.95; if(e>0.) discard; c=e<-.35?vec3(1.15,1.08,.86):vC; f=0.; }
 // milk in the air: fat and round, pearl in front, a soft shadow below, a pen line round it. A string is the same, thin in the middle
 else { float y=q.y*vF, h=vF-1., d; if(k<9.5){ float r=1.-.62*smoothstep(-.1,-1.,q.y)*min(1.,h); d=length(vec2(q.x,max(0.,abs(y)-max(0.,h))))-r; } else { float a=abs(q.y); d=abs(q.x)-(.42+.55*smoothstep(.45,.85,a))*sqrt(max(0.,1.-pow(a,8.))); }
  if(d>0.) discard; float s=dot(vP-vec3(0.),vec3(0.)); float lit=-q.x*.55+(k<9.5?q.y*.6:0.)+.25; c=lit>.05?vec3(.97,.94,.84):vec3(.74,.77,.70); if(lit>.62&&d<-.3) c=vec3(1.08,1.06,.98); c*=vC; if(d>-.15-w*.3&&w<.4) c=I*1.6; }
 o=vec4(paper(fog(c,vD,1.-f)),1.); }`;
export function fx(S) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 1;
  const A = [0, 1, 2, 3, 4].map(i => { const a = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('a' + i, a); return a; }), uni = { ...U, uNow: { value: 1 }, uKey: { value: new T.Vector4(0, 1, 0, 0) } }, m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide }));
  m.frustumCulled = false; m.userData.noShadow = 1; m.renderOrder = 3; S.scene.add(m); let i = 0, n = 0, end = 0, from = 1e9, to = -1; const lamps = [];
  const X = { m, uni, get now() { return uni.uNow.value; }, get count() { return n; },
    add(kind, o) { const j = i * 4, L = o.life ?? 1, t = uni.uNow.value + (o.wait || 0), c = o.c || [1, 1, 1], [a, b, d, e, f] = A.map(x => x.array); a[j] = o.p.x; a[j + 1] = o.p.y; a[j + 2] = o.p.z; a[j + 3] = t; b[j] = o.v?.x || 0; b[j + 1] = o.v?.y || 0; b[j + 2] = o.v?.z || 0; b[j + 3] = L; d[j] = KIND[kind]; d[j + 1] = o.size; d[j + 2] = o.seed ?? Math.random(); d[j + 3] = o.drag ?? 1; e[j] = c[0]; e[j + 1] = c[1]; e[j + 2] = c[2]; e[j + 3] = o.floor ?? -99; f[j] = o.g ?? 0; f[j + 1] = o.long ?? 1; f[j + 2] = o.spin ?? 0; from = Math.min(from, i); to = Math.max(to, i); end = Math.max(end, t + L); i = (i + 1) % MOST; n = Math.min(MOST, Math.max(n, i || MOST)); },
    sent() { if (to < 0) return; for (const a of A) { a.addUpdateRange(from * 4, (to - from + 1) * 4); a.needsUpdate = true; } from = 1e9; to = -1; g.instanceCount = n; },
    // a painted light for a moment: one of the street's lamps that is not needed. time: [[second, strength], ...]
    light(at, reach, c, time) { let k = U.uP.value.findIndex(p => p.x < -90); if (k < 0) { const mine = lamps.find(l => l.reach <= reach); if (!mine) return; k = mine.k; lamps.splice(lamps.indexOf(mine), 1); } lamps.push({ k, at: V().copy(at), reach, c, time, t: 0 }); U.uP.value[k].set(at.x, at.y, at.z, .001); },
    step(dt) { uni.uNow.value += dt; if (n && uni.uNow.value > end) { n = i = 0; g.instanceCount = 1; } X.sent();
      for (let j = lamps.length - 1; j >= 0; j--) { const l = lamps[j]; l.t += dt; const Z = l.time; let a = 0; for (let q = 1; q < Z.length; q++) if (l.t < Z[q][0]) { const [t0, v0] = Z[q - 1], [t1, v1] = Z[q]; a = v0 + (v1 - v0) * (l.t - t0) / (t1 - t0); break; } if (l.t >= Z[Z.length - 1][0]) { U.uP.value[l.k].set(-99, 0, 0, 1); lamps.splice(j, 1); continue; } U.uP.value[l.k].set(l.at.x, l.at.y, l.at.z, Math.max(.001, l.reach * Math.sqrt(a))); U.uC.value[l.k].set(l.c[0] * a, l.c[1] * a, l.c[2] * a); } } };
  return X;
}
// flat on the ground: a disc of rings laid over the street and the snow as they are drawn. frag = its picture: q = -1..1 across, t = seconds, l = 0..1 of its life, sd = its own number; it sets c and may discard. rise = how thick it lies in the middle, in metres
const RINGS = 6, SEGS = 26;
export function floor(S, W, { most = 4, frag, grow = 'min(1.,.5+t*3.)', rise = 0, lit = 1, step = .65 }) {
  const list = [], N = 1 + RINGS * SEGS, ix = []; for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEGS; s++) { const a = r ? 1 + (r - 1) * SEGS + s : 0, b = r ? 1 + (r - 1) * SEGS + (s + 1) % SEGS : 0, c = 1 + r * SEGS + s, d = 1 + r * SEGS + (s + 1) % SEGS; ix.push(a, d, c); if (r) ix.push(a, b, d); }
  const uni0 = { uNow: { value: 0 } }, down = V(0, -1, 0), p = V();
  const mat = one => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...uni0, uO: one }, vertexShader: `precision highp float; in vec2 a; out vec2 q; out vec3 vP; out float vD; uniform float uNow; uniform vec4 uO; void main(){ float t=uNow-uO.x, g=${grow}; q=a/max(g,.05); vec3 p=position; p.y+=.014+${rise.toFixed(3)}*max(0.,1.-dot(q,q)); vP=p; vec4 v=viewMatrix*vec4(p,1.); v.xyz*=1.-.05/max(length(v.xyz),.3); vD=-v.z; gl_Position=projectionMatrix*v; if(t<0.||t>uO.y) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: COMMON + `in vec2 q; in vec3 vP; in float vD; out vec4 o; uniform float uNow; uniform vec4 uO; float h1(float x){ return fract(sin(x)*437.5453); }
void main(){ float t=uNow-uO.x, l=t/uO.y, sd=uO.z, d=length(q), a=atan(q.y,q.x), w=max(fwidth(d),1e-4); vec3 c=vec3(1.); const vec3 I=vec3(.082,.094,.06); if(d>1.) discard;
${frag}
 float s=mix(.62,1.,shade(vP,vec3(0.,1.,0.),.5))*mix(.7,1.,him(vP)); o=vec4(paper(fog(c*mix(1.,s,${lit.toFixed(2)}),vD,0.)),1.); }` });
  for (let i = 0; i < most; i++) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('a', new T.BufferAttribute(new Float32Array(N * 2), 2)); g.setIndex(ix); const one = { value: new T.Vector4(-1e6, 1, 0, 0) }, m = new T.Mesh(g, mat(one)); m.frustumCulled = false; m.userData.noShadow = 1; m.renderOrder = 2; m.visible = i === 0; S.scene.add(m); list.push({ m, one, p: V(), size: 0, end: 0, first: i === 0 }); }
  let i = 0, warm = 0; return { list, get now() { return uni0.uNow.value; }, put(at, size, life) { const O = list[i]; i = (i + 1) % most; const P = O.m.geometry.attributes.position, Q = O.m.geometry.attributes.a, y0 = at.y; let last = y0;
      for (let k = 0; k < N; k++) { const r = k ? 1 + (k - 1) / SEGS | 0 : 0, a = ((k - 1) % SEGS) / SEGS * 6.2832 + r * .12, x = k ? Math.cos(a) * r / RINGS : 0, z = k ? Math.sin(a) * r / RINGS : 0; p.set(at.x + x * size, y0 + .7, at.z + z * size); const h = W.ray(p, down, 2.2); let y = h && h.n.y > .4 && Math.abs(h.p.y - y0) < step ? h.p.y : S.ground(p.x, p.z); if (Math.abs(y - y0) > .7) y = last; last = y; P.setXYZ(k, p.x, y, p.z); Q.setXY(k, x, z); }
      P.needsUpdate = Q.needsUpdate = true; O.p.copy(at); O.size = size; O.end = uni0.uNow.value + life; O.one.value.set(uni0.uNow.value, life, Math.random(), size); O.m.visible = true; return O; },
    step(dt) { uni0.uNow.value += dt; warm++; for (const O of list) if (O.m.visible && uni0.uNow.value > O.end && warm > 3) O.m.visible = false; } };
}
