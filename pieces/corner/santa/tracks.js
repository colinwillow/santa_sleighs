// What he leaves behind: boot prints and slide grooves in the snow, a few white steps on the road when he comes out of it, and lumps of snow flying off his boots. One draw for all of it.
import * as T from 'three';
import { U, COMMON } from '../look.js';
import { furrow } from '../furrow.js';
const N = 260, CHUNK = 90, BOX = { x0: -7, x1: 6.6, z0: -44, z1: 4, y0: -.1, y1: 1.5 }, CELL = .06;
const V = `in vec4 a0,a1,a2; uniform float uNow; out vec2 q; out vec3 vP; out float vD,vA; flat out vec3 vK; flat out vec3 vN;
void main(){ float t=uNow-a2.y, l=t/a2.w; vec3 p=a0.xyz; vec2 c=position.xy; q=c; vK=vec3(a2.z,a2.x,a1.w); vA=l; vN=vec3(0,1,0); if(a2.w<=0.||l>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec4 v; if(a2.z<.5){ p+=a1.xyz*t*(1.-.35*l); p.y-=5.2*t*t; float s=a0.w*(1.-l*l*l), r=a2.x*7.+t*9.*sign(a1.x); v=viewMatrix*vec4(p,1.); v.xy+=mat2(cos(r),-sin(r),sin(r),cos(r))*c*s; vP=p; }
  else { vec3 n=normalize(a1.xyz), f=vec3(sin(a2.x),0.,cos(a2.x)); f=normalize(f-n*dot(n,f)); vec3 s=cross(n,f); vN=n; vec2 z=a2.z>2.5?vec2(.95,1.25):vec2(.62,1.12); p+=(s*c.x*z.x+f*c.y*z.y)*a0.w; vP=p; v=viewMatrix*vec4(p,1.); v.xyz*=1.-.1/max(length(v.xyz),.3); }
  vD=-v.z; gl_Position=projectionMatrix*v; }`;
// how far from the edge of his boot, q = its box, f = which foot (1, -1): sole and heel, bent a little to the inside. The slope draws the same one
export const SOLE = `float sole(vec2 q,float f){ q=vec2(q.x*.62+f*(q.y*q.y*.10-.03),q.y*1.12); vec2 a=q-vec2(0.,.34), b=q-vec2(0.,-.66); float t=clamp(a.y/.56,-1.,1.), d1=length(vec2(a.x/(.40+.05*t),a.y/.60))-1., d2=length(vec2(b.x/.33,b.y/.31))-1.; return min(d1*.42,max(d2*.32,b.y-.24)); }`;
const F = COMMON + `in vec2 q; in vec3 vP; in float vD,vA; flat in vec3 vK; flat in vec3 vN; out vec4 o;
${SOLE}
void main(){ float k=vK.x, n=texture(uNo,q*.07+vK.y*3.1).g-.5, m=texture(uNo,vP.xz*.9).g; vec3 c; const vec3 W=vec3(.80,.77,.65), D=vec3(.34,.505,.455), I=vec3(.082,.094,.06);
  if(k<.5){ float d=length(q)+n*.5, w=fwidth(d); if(d>.82) discard; c=mix(W,D,st(.1,dot(q,vec2(.5,-.75))+n*.5)); c=mix(c,I,clamp((d-.82)/w+2.1,0.,1.)); }
  else { float d; if(k>2.5) d=length(vec2(q.x,q.y*.8))-.74; else { d=sole(q,vK.z); } float old=smoothstep(.55,1.,vA)*(m+.3); if(k>2.5) d+=n*.2+old*1.3;
    if(k<1.5){ // pressed in: a boot with a sole and a heel, dark under the edge that keeps the light off, a light lip on the other side, the tread as bars
      vec2 u=vec2(sin(vK.y),cos(vK.y)), l=uDay>.5?normalize(uSun.xz+1e-4):vec2(.55,-.83), lq=vec2(dot(l,vec2(u.y,-u.x)),dot(l,u)); d+=n*.045+old*.5; float lip=d-.13-n*.10; if(lip>0.) discard; if(d>0.&&(sole(q+lq*.13,vK.z)+n*.10>.02||old>.1)) discard;
      float in1=sole(q+lq*.17,vK.z)+n*.05, bar=step(.36,abs(fract(q.y*4.6+abs(q.x)*.7)-.5))*step(d,-.10); c=D*mix(.80,.93,st(.45,m)); c=mix(c,D*.70,bar); c=mix(c,D*.60,step(0.,in1)); if(d>0.) c=vec3(.66,.745,.665); c*=mix(.75,1.,him(vP+vec3(0.,.04,0.))); }
    else { if(d>0.) discard;
    float w=fwidth(d); if(k<1.5||k>2.5){ c=D*mix(.70,.9,st(.45,m+q.y*.12)); c=mix(c,D*.60,st(-.16,d)*st(.1,q.y+q.x*.3+n)); c*=mix(.8,1.,him(vP+vec3(0.,.04,0.))); } else { c=mix(vec3(.50,.60,.53),W,st(.42,m)); c*=mix(.6,1.,him(vP+vec3(0.,.04,0.))); } } }
  if(uDay>0.){ float l=dot(c,vec3(.3,.6,.1)); c=mix(c,l>.60?c*vec3(1.13,1.13,1.14):l*vec3(.98,1.17,1.40)+.05,uDay); }
  o=vec4(paper(fog(c,vD,0.)),1.); }`;
export function tracks(S, r, B, M) {
  // the real top of the snow, read once from above
  const nx = Math.ceil((BOX.x1 - BOX.x0) / CELL), nz = Math.ceil((BOX.z1 - BOX.z0) / CELL), px = new Uint8Array(nx * nz * 4), off = [];
  { const cam = new T.OrthographicCamera(BOX.x0, BOX.x1, -BOX.z0, -BOX.z1, 0, BOX.y1 - BOX.y0); cam.position.set(0, BOX.y1, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); const rt = new T.WebGLRenderTarget(nx, nz, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const mt = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, vertexShader: `out float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `in float y; out vec4 o; void main(){ float h=clamp((y-(${BOX.y0.toFixed(2)}))/${(BOX.y1 - BOX.y0).toFixed(2)},0.,1.)*255.; o=vec4(floor(h)/255.,fract(h),0.,1.); }` });
    S.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.visible && !(o.isMesh && o.geometry.attributes.color && !o.geometry.attributes.aA)) { o.visible = false; off.push(o); } }); const bg = r.getClearAlpha(); S.scene.overrideMaterial = mt; r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(S.scene, cam); r.setRenderTarget(null); r.setClearAlpha(bg); S.scene.overrideMaterial = null; off.forEach(o => o.visible = true); mt.dispose();
    // the heights come a few frames later, long before his first step: waiting for them held up the whole start
    r.readRenderTargetPixelsAsync(rt, 0, 0, nx, nz, px).catch(() => {}).finally(() => rt.dispose()); }
  const top = (x, z) => { const i = Math.floor((x - BOX.x0) / CELL), j = Math.floor((BOX.z1 - z) / CELL); if (i < 0 || j < 0 || i >= nx || j >= nz) return 0; const k = (j * nx + i) * 4; return px[k + 3] ? BOX.y0 + (px[k] + px[k + 1] / 255) / 255 * (BOX.y1 - BOX.y0) : 0; };
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N; const A = [0, 1, 2].map(i => { const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('a' + i, a); return a; });
  const uni = { ...U, uNow: { value: 0 } }, mesh = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: V, fragmentShader: F, side: T.DoubleSide })); mesh.frustumCulled = false; mesh.visible = false; S.scene.add(mesh);
  let now = 0, ic = 0, ip = 0, seed = 7, wet = 0, far = 0, was = [false, false], air = false, roll = false; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, set = (i, a, b, c) => { A[0].set(a, i * 4); A[1].set(b, i * 4); A[2].set(c, i * 4); for (const x of A) x.needsUpdate = true; mesh.visible = true; };
  const snowy = (x, z) => S.ground(x, z) > .035;
  const floors = [];
  // the big town reaches far beyond that picture from above: there his foot asks the drawn snow itself, once a step, so that no print lies half under it
  let land = [], seen = -9; const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0), under = (x, z) => { if (now - seen > 2) { seen = now; land = []; S.scene.traverse(o => { if (o.isMesh && o.visible && /^(snow|bank|road|kerbs)$/.test(o.name || o.parent?.name)) land.push(o); }); } const g = S.ground(x, z); ray.set(ray.ray.origin.set(x, g + 1.2, z), down); ray.far = 1.6; const h = ray.intersectObjects(land, false)[0]; return h ? { y: Math.max(g, h.point.y), n: h.face.normal } : { y: g, n: null }; };
  const mark = (x, z, yaw, kind, s, foot = 0) => { if (window.MUSH?.has(x, z)) return; if (S.hills) { const u = under(x, z), n = u.n && u.n.y > .5 ? u.n : { x: 0, y: 1, z: 0 }; set(CHUNK + ip, [x, u.y + .012, z, s], [n.x, n.y, n.z, foot], [yaw, now, kind, kind === 2 ? 7 : 16]); ip = (ip + 1) % (N - CHUNK); return; } const e = .1, f = floors.reduce((y, l) => l.floor(x, z) ?? y, null), h = f === null ? top(x, z) : Math.max(f, top(x, z)), hx = f !== null ? 0 : top(x + e, z) - top(x - e, z), hz = f !== null ? 0 : top(x, z + e) - top(x, z - e); const k = .16 / Math.max(.16, Math.hypot(hx, hz)); set(CHUNK + ip, [x, h + .012, z, s], [-hx * k, 2 * e, -hz * k, foot], [yaw, now, kind, kind === 2 ? 7 : 16]); ip = (ip + 1) % (N - CHUNK); };
  const fly = (x, y, z, n, vx, vz, up, s) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, w = .35 + rnd() * .9; set(ic, [x + Math.cos(a) * .1, y + .04, z + Math.sin(a) * .1, s * (.5 + rnd() * .8)], [vx * (.5 + rnd() * .6) + Math.cos(a) * w, up * (.5 + rnd() * .7), vz * (.5 + rnd() * .6) + Math.sin(a) * w, 0], [rnd(), now, 0, .32 + up * .12 + rnd() * .16]); ic = (ic + 1) % CHUNK; } };
  const go = dt => { now += dt; uni.uNow.value = now; const P = M.P, x = P.pos.x, z = P.pos.z, v = P.vel, sp = Math.hypot(v.x, v.z), sn = !P.on && snowy(x, z), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), d = M.step.down(P.phase, M.W); if (sn) wet = 5;
    if (P.grounded && !P.over && !P.on) d.forEach((on, s) => { if (on && !was[s] && sp > .5) { const f = M.step.foot(s), a = f.x - fx * .08, b = f.z - fz * .08, w = snowy(a, b); if (w) { mark(a, b, P.yaw + (s ? -.1 : .1), 1, .27, s ? -1 : 1); if (sp > 3) fly(a, top(a, b), b, 2 + Math.round(sp / 3), -v.x * .1, -v.z * .1, 1 + sp * .16, .045); } else if (wet > 0) { wet--; mark(a, b, P.yaw, 2, .225, s ? -1 : 1); } } }); was = d;
    // landing, dodge and slide throw more of it
    if (!P.grounded) air = true; else if (air) { air = false; if (sn) { fly(x, top(x, z), z, 12, v.x * .25, v.z * .25, 1.7, .06); mark(x, z, P.yaw, 3, .3); } else if (P.landed > 9) fly(x, .02, z, 4, v.x * .2, v.z * .2, 1.1, .035); P.landed = 0; }
    const low = P.grounded && (P.slideT > 0 || P.rollT > 0 || P.frollT > .5); if (low && sp > 2) { far += sp * dt; while (far > .26) { far -= .26; const b = Math.min(far, .5) / sp, a = x - v.x * b, c = z - v.z * b; if (P.on) continue; if (snowy(a, c)) { mark(a, c, Math.atan2(v.x, v.z), 3, .27); fly(a, top(a, c), c, 3, v.x * .3, v.z * .3, 1.9, .06); } else if (rnd() < .5) fly(a, .02, c, 1, v.x * .3, v.z * .3, 1.1, .035); } } else far = 0; };
  // for what he pulls behind him: see furrow.js
  // the prints that lie under a new floor come up on it
  const over = (x, z, r, y) => { const a = A[0].array, n = A[1].array; let hit = false; for (let i = CHUNK; i < N; i++) { const k = i * 4; if (A[2].array[k + 2] < .5 || Math.hypot(a[k] - x, a[k + 2] - z) > r) continue; a[k + 1] = y + .012; n[k] = n[k + 2] = 0; n[k + 1] = .2; hit = true; } if (hit) A[0].needsUpdate = A[1].needsUpdate = true; };
  const lay = o => { const f = furrow(S, top, { ...o, over }); floors.push(f); return f; };
  // or the short way, for his sack: H.furrow(x, z, yaw, half its width, how heavy 0..1) every 12 cm or so; one furrow for all of these, a gap of more than .45 m begins a new piece
  const sack = lay({}), at = [1e9, 0]; go.furrow = (x, z, yaw, wide = .4, deep = .6) => { if (typeof x !== 'number') return lay(x); if (Math.hypot(x - at[0], z - at[1]) > .45) sack.up(); at[0] = x; at[1] = z; sack.to(x, z, { width: wide * 2, depth: .04 + .1 * deep }); }; return go;
}
