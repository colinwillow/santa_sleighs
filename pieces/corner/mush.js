// SNOW THAT GIVES WAY (docs/areas/mush.md). Round Santa lies a picture of the snow's height, WIN metres wide. Boots, a sliding body, a slam press into it and push the snow out to the sides; every frame the picture lets steep snow slide back a little; after a while it fills up again.
// The flat snow inside the window is not drawn by the street any more but by one finer piece of ground that takes its height, its walls and its paint from that picture. S.ground (where one walks) is never touched: he is only drawn SINK lower.
//   const M = mush(S, r, H);  M.step(dt) after H.step.  window.MUSH = M
//   M.press({ x, z, yaw, w, l, deep, rim, wet })   one shape for this frame: w, l = half its width and length (metres), yaw = the way it points, deep = metres down, rim = metres of heap round it THIS frame (0 while something only stands there)
//   M.slam(pos, k)   M.on   M.set(on)   M.has(x, z) = does it carry this spot
import * as T from 'three';
import { U, COMMON } from './look.js';
import { trial } from './menu.js';
export const MUSH = { win: 16, px: 512, base: 20, basePx: 512,
  // metres: how far he sinks, how deep a boot presses
  sink: .085, deep: .10,
  // slope: how steep snow may stand (metres up per metre); flow: how fast it slides, 0 .. .24 (four neighbours at a time); high: no heap above this
  slope: 1.25, flow: .21, high: .15,
  // settle: seconds until a hole of 10 cm is full again; tick: so often a little of that; awake: seconds the picture is worked on after the last press
  settle: 100, tick: .5, awake: 1.4,
  // the drawn ground: metres between two points near him, how many of these to each side, then so many wider ones out to the edge; back: that far towards the camera lies its middle
  // cell = 3 points of the picture, and the window moves two cells at a time: so the drawn points always lie on the same spots of the ground. Otherwise all dents ripple like water while he walks (Colin, Dec 25)
  cell: .09375, fine: 28, wide: 9, back: .9 };
const BOOT = { w: .125, l: .215 }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// --- the shapes that press
const PV = `in vec4 s0,s1; uniform vec2 uMC; uniform float uW; out vec2 q; out vec2 vW; flat out vec4 vS; flat out vec2 vL; void main(){ vec2 h=s0.zw+.22; q=position.xy*h; float c=cos(s1.x),n=sin(s1.x); vW=s0.xy+vec2(q.x*c+q.y*n,-q.x*n+q.y*c); vS=s1; vL=s0.zw; gl_Position=vec4((vW-uMC)/uW*2.,0.,1.); }`;
const PF = `precision highp float; uniform sampler2D uNo; in vec2 q; in vec2 vW; flat in vec4 vS; flat in vec2 vL; out vec4 o;
void main(){ float n=texture(uNo,vW*.9).g-.5, m=texture(uNo,vW*.31+.4).g-.5; vec2 p=q; float w=vL.x; if(vL.y>vL.x*1.2) w*=1.-.16*smoothstep(.1,-.6,q.y/vL.y)+.05*sin(q.y*9.); vec2 d2=abs(p)-vec2(w,vL.y)+min(w,vL.y)*.9; float r=min(w,vL.y)*.9, d=length(max(d2,0.))+min(max(d2.x,d2.y),0.)-r; d+=n*.05+m*.03;
 float a=smoothstep(.012,-.018,d); float b=exp(-pow((d-.055)/.05,2.))*(.55+1.8*clamp(n+.45,0.,1.)); o=vec4(-vS.y*a+vS.z*b*(1.-a),vS.w*max(a,b*.7),0.,a); }`;
// --- one step of the snow by itself: it goes along with the window, slides where it is too steep, sinks together
const QV = `out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const SF = `precision highp float; uniform sampler2D uH,uNo; uniform vec2 uGo,uMC; uniform float uW,uS,uK,uTop,uFill,uOdd; in vec2 u; out vec4 o;
void main(){ vec2 v=u+uGo; if(min(v.x,v.y)<0.||max(v.x,v.y)>1.){ o=vec4(0.); return; } vec4 h=texture(uH,v); float e=1./float(textureSize(uH,0).x); vec2 w=uMC+(u-.5)*uW; float n=texture(uNo,w*.8).g, s=uS*(.55+.9*n), f=0.,g=0.;
 // four neighbours a frame: straight ones and slanting ones take turns
 vec2 a=uOdd>.5?vec2(1.,1.):vec2(1.,0.); float l=uOdd>.5?1.414:1.; for(int i=0;i<4;i++){ vec2 k=a; a=vec2(-a.y,a.x);  vec4 t=texture(uH,clamp(v+k*e,vec2(e*.5),vec2(1.-e*.5))); float d=t.r-h.r, x=sign(d)*max(abs(d)-s*l,0.)/l; f+=x; g+=max(x,0.)*(t.g-h.g); }
 h.r+=f*uK; h.g+=g*uK*8.; if(h.r>uTop) h.r=mix(h.r,uTop,.25); h.r*=1.-uFill; h.r-=clamp(h.r,-uFill*.02,uFill*.02); h.g=clamp(h.g-uFill*.35,0.,1.); o=vec4(h.rg,0.,1.); }`;
// --- the paint of the ground from above: rgb, and its height + 1 (0 = no snow here)
const BV = `in vec4 color; out vec3 c; out vec3 n; out float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); c=color.rgb; n=normal; y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`;
const BF = `precision highp float; uniform float uTopY; in vec3 c; in vec3 n; in float y; out vec4 o; void main(){ if(y>uTopY||y<.03||abs(normalize(n).y)<.84) discard; o=vec4(c,1.+y); }`;
// --- the ground he sees
const COM = `float hs(float a,float x){ return smoothstep(a-.025,a+.025,x); }
uniform sampler2D uH,uB; uniform vec2 uMC,uBC; uniform float uW,uBW,uFlat;
float hgt(vec2 w){ vec2 u=(w-uMC)/uW+.5; vec2 e=abs(u-.5); float k=smoothstep(.5,.40,max(e.x,e.y)); return textureLod(uH,u,0.).r*k; }
vec4 paint(vec2 w){ return texelFetch(uB,ivec2(clamp((w-uBC)/uBW+.5,0.,.9999)*float(textureSize(uB,0).x)),0); }
float thick(vec2 w){ vec2 b=(w-uBC)/uBW+.5; vec2 e=vec2(.22/uBW,0.); float a=0.; vec4 t; t=textureLod(uB,b+e,0.); a+=min(t.a,1.)*smoothstep(.34,.62,max(t.g,t.r*.8)); t=textureLod(uB,b-e,0.); a+=min(t.a,1.)*smoothstep(.34,.62,max(t.g,t.r*.8)); t=textureLod(uB,b+e.yx,0.); a+=min(t.a,1.)*smoothstep(.34,.62,max(t.g,t.r*.8)); t=textureLod(uB,b-e.yx,0.); a+=min(t.a,1.)*smoothstep(.34,.62,max(t.g,t.r*.8)); return a*.25; }
// on a low mound the hole goes just as far down as beside it: he ploughs through
float bend(float h,float t,float y){ return h<0.?h*mix(.12,1.,smoothstep(.35,1.,t))*clamp((y+.04)/.1,1.,3.4):h*mix(.5,1.,t); }`;
const GV = COM + `out vec3 vP; out float vD; out float vY; void main(){ vec2 w=uMC+position.xz; vec4 b=paint(w); float y=b.a>.5?b.a-1.:0.; vY=y; float near=1.-smoothstep(1.8,2.6,max(abs(position.x),abs(position.z-${MUSH.back.toFixed(2)}))); y+=bend(hgt(w),thick(w),y)*near*(1.-uFlat); vP=vec3(w.x,y,w.y); vec4 q=viewMatrix*vec4(vP,1.); vD=-q.z; gl_Position=projectionMatrix*q; }`;
// cut out of the street's own picture of snow (look.js FS), so that light, shadow and paint stay the same: only the ground's slope and its colour come from here
const own = fs => { const a = fs.indexOf('void main(){'), head = fs.slice(0, a).replace(/flat in vec4 vK;/, '').replace(/in vec3 vP,vN,vCol; in vec2 vU;/, 'in vec3 vP; in float vY;'); let b = fs.slice(a);
  const cut = (x, y) => { if (!b.includes(x)) throw new Error('mush: the street\'s shader has changed: ' + x.slice(0, 40)); b = b.replace(x, () => y); };
  cut('void main(){', `void snow(vec2 w0,vec4 bp,vec4 h4,bool bare,bool worked){ vec4 vK=vec4(61.,0.,0.,0.); float churn=h4.g;
  float h0=0.,hh=0.,gr=0.,g2=0.,steep=0.,floor0=0.,deep0=0.,wall=0.; vec2 sl=vec2(0.);
  if(worked){ gr=textureLod(uNo,w0*1.15,0.).g-.5; g2=textureLod(uNo,w0*2.7+.3,0.).g-.5; float y0=bare?.06:bp.a-1., th=thick(w0); h0=bend(hgt(w0),th,y0);
    // on the bare road only what spilled over lies about, as slush with a torn edge
    if(bare&&h0<.016+gr*.02) discard;
    float e0=uW/512.*1.25; sl=vec2(bend(hgt(w0+vec2(e0,0.)),th,y0)-bend(hgt(w0-vec2(e0,0.)),th,y0),bend(hgt(w0+vec2(0.,e0)),th,y0)-bend(hgt(w0-vec2(0.,e0)),th,y0))/(2.*e0); steep=length(sl);
    // the churned snow is lumpy: the noise pushes the edges of the paint about, so that no edge runs smooth
    hh=h0+(gr*.024+g2*.014)*churn; floor0=smoothstep(.030,.038,-hh); deep0=smoothstep(.058,.066,-hh); wall=smoothstep(.56,.68,steep+gr*.5)*smoothstep(.004,.03,abs(h0)); }
  float pxh=max(fwidth(hh),1e-4); vec3 vCol=bare?vec3(.804,.765,.651):bp.rgb; vec3 vN=normalize(vec3(-sl.x,1.,-sl.y)); vec2 vU=vec2(vP.x*.6+vP.z*.22,vY*1.2+vP.x*.1);`);
  cut('float k=vK.x', 'float k=61.'); cut('a*=texture(uTiles,vec3(vU,k)).rgb', 'a*=1.');
  // floor: wet and teal, darker in the deepest; walls turned to the lens lie in shade; ink where the edge breaks off
  cut('for(int i=0;i<6;i++){', `if(worked){ vec3 wet=vec3(.40,.515,.465), dk=vec3(.205,.31,.285), ink=vec3(.082,.094,.06); float br=textureLod(uNo,w0*vec2(.42,.36),0.).g-.5; vec3 f=mix(wet,dk,deep0*hs(-.03,br+gr*.10)); f=mix(f,vec3(.56,.655,.58),hs(.10,br*-1.+gr*.12)*.8); f=mix(f,vec3(.60,.69,.61),hs(.33,gr+g2*.25)); f*=mix(.62,1.,sh*hm); c=mix(c,f,floor0*(1.-wall*.6));
    c=mix(c,mix(dk,wet,.45)*mix(.7,1.,sh*hm),wall*hs(-.012,-hh)*(1.-floor0)*step(0.,1.)); float px=pxh, line=1.-smoothstep(.7,1.5,abs(hh+.024)/px); c=mix(c,ink,line*hs(.42,steep)*step(steep*0.+.35,churn+.01)*(.55+.45*hs(.45,gr+.5)));
    // the heap round it: its far side catches the light, its foot gets a thin torn line
    float foot=1.-smoothstep(.6,1.4,abs(hh-.020)/px); c=mix(c,vec3(.34,.505,.455)*mix(.75,1.,hm),foot*hs(.16,steep)*hs(.50,gr+.5+.12)*hs(.0,hh)); if(bare) c=mix(c,ink,(1.-smoothstep(1.,2.2,(h0-.016-gr*.02)/px))*.85); }
  for(int i=0;i<6;i++){`);
  // most of the ground is untouched: it costs hardly more than the street's own snow
  return head + COM + b + ` void main(){ vec2 w0=vP.xz; vec4 bp=paint(w0), h4=textureLod(uH,(w0-uMC)/uW+.5,0.); bool bare=bp.a<.5, worked=h4.g>.004||abs(h4.r)>.0008; if(bare&&!worked) discard; else snow(w0,bp,h4,bare,worked); }`; };
export function mush(S, r, H) {
  const gl = r.getContext(), can = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')) && gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 3, solid = S.mats?.solid; if (!can || !solid) return null;
  const Q = MUSH, tex = Q.win / Q.px, mk = (n, near) => { const t = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: !!near, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); t.texture.colorSpace = T.NoColorSpace; return t; };
  let A = mk(Q.px), B = mk(Q.px); const base = mk(Q.basePx, 1), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), C = new T.Vector2(1e6, 1e6), BC = new T.Vector2(1e6, 1e6), go = new T.Vector2();
  const own1 = { uH: { value: A.texture }, uB: { value: base.texture }, uMC: { value: C }, uBC: { value: BC }, uW: { value: Q.win }, uBW: { value: Q.base }, uFlat: { value: 0 }, uMOn: { value: 0 }, uTopY: { value: 2 } }, uni = { ...U, ...own1 };
  // the sliding
  const simM = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: QV, fragmentShader: SF, uniforms: { uH: { value: null }, uNo: U.uNo, uGo: { value: go }, uMC: { value: C }, uW: { value: Q.win }, uS: { value: Q.slope * tex }, uK: { value: Q.flow }, uTop: { value: Q.high }, uFill: { value: 0 }, uOdd: { value: 0 } } }), simS = new T.Scene(), tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const full = new T.Mesh(tri, simM); full.frustumCulled = false; simS.add(full);
  // the pressing
  const MOST = 96, pg = new T.InstancedBufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); const s0 = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), s1 = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); s0.setUsage(T.DynamicDrawUsage); s1.setUsage(T.DynamicDrawUsage); pg.setAttribute('s0', s0); pg.setAttribute('s1', s1); pg.instanceCount = 0;
  const pm = new T.Mesh(pg, new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: PV, fragmentShader: PF, uniforms: { uMC: { value: C }, uW: { value: Q.win }, uNo: U.uNo }, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation })); pm.frustumCulled = false; const pressS = new T.Scene(); pressS.add(pm);
  // the street's own flat snow: the same as ever, but not inside the window
  const bare = m => { const u = m.uniforms; m.uniforms = {}; const c = m.clone(); m.uniforms = u; return c; }, landM = bare(solid); landM.uniforms = uni; landM.fragmentShader = solid.fragmentShader.replace('void main(){', 'void snow(){') + ` uniform vec2 uMC; uniform float uW,uMOn,uTopY; void main(){ vec2 m0=abs(vP.xz-uMC); if(uMOn>.5&&vP.y<uTopY&&vP.y>.03&&abs(normalize(vN).y)>.84&&max(m0.x,m0.y)<uW*.5-.04) discard; else snow(); }`;
  const lowM = bare(landM); lowM.uniforms = { ...uni, uTopY: { value: .32 } };
  const baseM = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: BV, fragmentShader: BF, uniforms: { uTopY: own1.uTopY }, side: T.DoubleSide, blending: T.NoBlending }), baseL = baseM.clone(), baseS = new T.Scene(), top = new T.OrthographicCamera(Q.base / 2, -Q.base / 2, Q.base / 2, -Q.base / 2, 0, 12); top.up.set(0, 0, 1); baseS.matrixWorldAutoUpdate = false; baseL.uniforms = { uTopY: { value: .32 } };
  // which pieces are ground: wide and low, with the street's paint on them
  let ground = [], count = -1; function find() { for (const m of ground) if (m.material === landM || m.material === lowM) m.material = solid; ground = []; baseS.clear(); S.scene.updateMatrixWorld(); S.scene.traverse(m => { const a = m.geometry?.attributes; if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !a?.aK || m.material !== solid) return; const g = m.geometry; g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox; if (b.max.x - b.min.x < 10 || b.max.y - b.min.y > 1.4 || b.min.y > .2 || a.aK.array[0] < 50) return; let snow = 0; for (let i = 0; i < a.aK.count; i += 50) if (a.aK.array[i * 4] >> 1 === 30) snow++; if (snow * 50 < a.aK.count * .5) return; ground.push(m); const low = g.attributes.position.count > 12000; m.material = low ? lowM : landM; const c = new T.Mesh(g, low ? baseL : baseM); c.matrixAutoUpdate = false; c.matrixWorld.copy(m.matrixWorld); c.matrix.copy(m.matrixWorld); baseS.add(c); }); count = S.scene.children.length; }
  // the drawn piece
  const mesh = (() => { const n = Q.fine, L = []; for (let i = -n; i <= n; i++) L.push(i * Q.cell); const e0 = n * Q.cell, X = side => { const out = []; const e1 = Q.win / 2 - (side || 0), c = Q.wide, m = e1 - e0; for (let i = 1; i <= c; i++) { const u = i / c; out.push(e0 + m * (u * .28 + u * u * .72)); } return out; }, xs = [...X(0).map(x => -x).reverse(), ...L, ...X(0)], zs = [...X(-Q.back).map(x => Q.back - x).reverse(), ...L.map(z => z + Q.back), ...X(Q.back).map(x => Q.back + x)], w = xs.length, p = [], ix = []; for (const z of zs) for (const x of xs) p.push(x, 0, z);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; (i + j) & 1 ? ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1) : ix.push(a, a + w, a + w + 1, a, a + w + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: GV, fragmentShader: own(solid.fragmentShader) })); m.name = 'mush'; m.frustumCulled = false; m.userData.noShadow = 1; m.renderOrder = -1; m.visible = false; S.scene.add(m); return m; })();
  const P = H.P, list = [], feet = [0, 1].map(() => ({ on: false, t: 0, x: 0, z: 0 })); let on = false, awake = 0, tick = 0, sunk = 0, far = 0, air = false, clean = true, cost = { sims: 0, bases: 0 };
  const quiet = f => { const t = r.getRenderTarget(), ac = r.autoClear, au = r.shadowMap.autoUpdate, inf = r.info.autoReset; r.info.autoReset = false; r.autoClear = false; f(); r.autoClear = ac; r.info.autoReset = inf; r.setRenderTarget(t); };
  const cc = new T.Color(); function rebase(x, z) { cost.bases++; const g = Q.base / Q.basePx * 16; /* whole points here too, or the paint jumps */ BC.set(Math.round(x / g) * g, Math.round(z / g) * g); if (count !== S.scene.children.length && !ground.length) find(); top.position.set(BC.x, 8, BC.y); top.lookAt(BC.x, 0, BC.y); top.updateMatrixWorld(); quiet(() => { r.getClearColor(cc); const a = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(base); r.clear(); r.render(baseS, top); r.setClearColor(cc, a); }); }
  const snowy = (x, z) => S.ground(x, z) > .035, press = o => { if (list.length < MOST) list.push(o); };
  function boots(dt) {
    const sp = Math.hypot(P.vel.x, P.vel.z), d = H.M.step.down(P.phase, H.M.W), fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), here = P.grounded && !P.on, low = here && (P.slideT > 0 || P.rollT > 0 || P.frollT > .5);
    feet.forEach((F, s) => { const now = here && !low && !P.over && d[s]; if (!now) { F.on = false; return; } const f = H.M.step.foot(s), x = f.x - fx * .07, z = f.z - fz * .07; if (!F.on) { F.on = true; F.t = 0; F.x = x; F.z = z; } const was = F.t; F.t = Math.min(1, F.t + dt / .07); const m = Math.hypot(x - F.x, z - F.z), fresh = F.t - was; if (!fresh && m < .012) return; F.x = x; F.z = z; if (snowy(x, z)) press({ x, z, yaw: P.yaw, ...BOOT, deep: Q.deep * (.5 + .5 * F.t), rim: fresh * (.05 + .004 * sp) + Math.min(.05, m * .22), wet: 1 }); });
    if (low && sp > 1.5) { far += sp * dt; const n = Math.min(6, Math.floor(far / .12)); if (n) { const yaw = Math.atan2(P.vel.x, P.vel.z); for (let i = 0; i < n; i++) { const b = (far - (i + 1) * .12) / sp, x = P.pos.x - P.vel.x * b, z = P.pos.z - P.vel.z * b; if (snowy(x, z)) press({ x, z, yaw, w: P.slideT > 0 ? .33 : .3, l: .22, deep: Q.deep * 1.1, rim: .022, wet: 1 }); } far -= n * .12; } } else far = 0;
    if (!P.grounded) air = true; else if (air) { air = false; if (snowy(P.pos.x, P.pos.z)) { const k = clamp((P.landed || 4) / 14, .25, 1); press({ x: P.pos.x, z: P.pos.z, yaw: P.yaw, w: .34 + .1 * k, l: .34 + .1 * k, deep: Q.deep, rim: .07 + .06 * k, wet: 1 }); } } }
  function sim(dt, x, z) {
    // the window moves in whole points of the picture (6 = two cells of the drawn ground, because its diagonals take turns), so nothing in it gets blurred
    const c2 = Q.cell * 2, X = Math.round(x / c2) * c2, Z = Math.round(z / c2) * c2; if (Math.abs(X - C.x) > Q.win || Math.abs(Z - C.y) > Q.win) { go.set(9, 9); clean = true; } else go.set((X - C.x) / Q.win, (Z - C.y) / Q.win); const moved = go.x || go.y; if (list.length) { awake = Q.awake; clean = false; } awake -= dt; tick += dt; const fill = tick > Q.tick; if (!(list.length || (awake > 0) || (moved && !clean) || (fill && !clean) || go.x === 9)) { C.set(X, Z); return; } C.set(X, Z); simM.uniforms.uK.value = awake > 0 ? Q.flow : 0; /* walking alone does not set old snow sliding again */ simM.uniforms.uFill.value = fill ? tick / Q.settle * 1.6 : 0; if (fill) tick = 0;
    list.forEach((o, i) => { s0.setXYZW(i, o.x, o.z, o.w, o.l); s1.setXYZW(i, o.yaw || 0, o.deep, o.rim, o.wet ?? 1); }); pg.instanceCount = list.length; if (list.length) { s0.clearUpdateRanges(); s1.clearUpdateRanges(); s0.addUpdateRange(0, list.length * 4); s1.addUpdateRange(0, list.length * 4); s0.needsUpdate = s1.needsUpdate = true; } cost.sims++; simM.uniforms.uOdd.value = cost.sims & 1;
    simM.uniforms.uH.value = A.texture; quiet(() => { r.setRenderTarget(B); r.render(simS, flat); if (list.length) r.render(pressS, flat); }); [A, B] = [B, A]; own1.uH.value = A.texture; list.length = 0; }
  const M = window.MUSH = { get on() { return on; }, press, cost, mesh, uni: own1, has: (x, z) => on && Math.max(Math.abs(x - C.x), Math.abs(z - C.y)) < Q.win / 2 - .5 && snowy(x, z),
    set(v) { on = !!v; own1.uMOn.value = +on; mesh.visible = on; if (on && !ground.length) find(); clean = true; C.set(1e6, 1e6); BC.set(1e6, 1e6); if (!on) sunk = 0; }, get flat() { return own1.uFlat.value; }, set flat(v) { own1.uFlat.value = +v; },
    slam(p, k) { /* the middle may lie in a bare wheel track: snow close by is enough */ if (![[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]].some(([a, b]) => M.has(p.x + a, p.z + b))) return false; const w = .8 + .55 * k; press({ x: p.x, z: p.z, yaw: 0, w, l: w, deep: .13 + .02 * k, rim: .15, wet: 1 }); press({ x: p.x, z: p.z, yaw: .7, w: w * 1.12, l: w * 1.12, deep: 0, rim: .08, wet: 1 }); press({ x: p.x, z: p.z, yaw: 0, w, l: w, deep: .13 + .02 * k, rim: 0, wet: 1 }); return true; },
    step(dt) { if (!on) return; const x = P.pos.x, z = P.pos.z; if (Math.abs(x - BC.x) > 1.4 || Math.abs(z - BC.y) > 1.4) rebase(x, z); if (dt > 0) boots(dt); mesh.position.set(0, 0, 0); sim(dt, x, z);
      const want = P.grounded && !P.on && snowy(x, z) ? Q.sink : P.grounded ? 0 : sunk * .8; sunk += (want - sunk) * (1 - Math.exp(-18 * dt)); if (sunk > .002) { H.B.root.position.y -= sunk; H.B.root.updateMatrixWorld(true); } } };
  let keep = true; try { keep = localStorage.getItem('santa.mush') !== '0'; } catch { /* private window */ }
  M.set(keep);
  // the pause menu's place for trying things: a boot in snow; off = the boot stands on flat snow
  trial('snow that gives way', g => (M.on ? g.area('M12 58 C20 44 34 47 42 42 C54 34 76 38 86 52 C92 64 82 76 66 77 C48 82 22 78 14 70 Z', g.SNOW) + g.area('M28 60 C34 50 48 54 56 50 C68 46 78 54 74 62 C66 70 54 66 46 69 C36 72 26 68 28 60 Z', '#3f6158', 3.4) + g.area('M42 16 L62 16 L62 40 C74 44 76 52 72 60 L42 60 Z', '#7a4a2a') : g.area('M14 66 C30 60 70 60 86 66 C88 76 72 80 50 80 C28 80 12 76 14 66 Z', g.SNOW) + g.area('M42 20 L62 20 L62 44 C74 48 76 56 72 64 L42 64 Z', '#7a4a2a')), () => { M.set(!M.on); try { localStorage.setItem('santa.mush', M.on ? '1' : '0'); } catch { /* private window */ } });
  return M;
}
