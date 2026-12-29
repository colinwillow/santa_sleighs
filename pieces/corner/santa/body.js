// Santa's body in the drawn look: flat tones, the street's lamp and teal shadow, ink round him, a teal rim. Three draws: him, his ink, his shadow.
// Another Santa: make.mjs + bake.py with his file, then a row in WHO. Nothing else here knows who he is. ?santa=old brings back the first one.
// beard = [where it starts, its tip] in the mesh's own units, tip = the tip seen from the head bone (metres). gait = metres a cycle of his sober steps. go = his drunk steps: metres a second on his legs, the fastest they may play, where the left foot passes under him (clips.py and bake print these).
import { kick } from './kick.js';
import * as T from 'three';
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';
import { shared, glb, LOOK } from '../strips.js';
import { sunlit, sunhigh } from '../day.js';
import { U, COMMON, LAMP } from '../look.js';
import { tubed } from '../tubelook.js';
import { FIX } from './drunk.js';
import { head as newHead, NEWHEAD } from './head.js';
import { mug } from './mug.js';
import { rogerhead, RHEAD } from '../people/rogerhead.js';
// Walter is the first one (Colin, Dec 28: "I kinda liked our first Walter better ... I think we just go back to it"). ?whead=new: the head made from the other model, loaded only then
const WHEAD = typeof location !== 'undefined' && new URLSearchParams(location.search).get('whead') === 'new';
import { floorAt } from '../../../assets/monsters/path.js';
// how wide, how deep and how high his short shadow counts, as parts of how tall he is; LEAST: never narrower than this, somebody small is broad; HIGH: so many metres up it is at its smallest, which is LESS smaller
const WIDE = [.2, .15, .8], HIGH = 2, LESS = .45, LEAST = [.36, .3];
// gait: metres a step cycle, under: when the left foot passes under him, go: the same for the drunk clips (v = metres a second at normal pace), run: from which speeds he runs, both printed by clips.py
// long: his jog clip takes the longest steps, so he keeps it up to full speed
export const WHO = { santa: { file: './santa2.glb', map: './santa2.webp', hat: ['hat_01', 'hat_02', 'hat_03', 'hat_tip'], ink: .016, beard: [.40, .17], tip: [0, -.30, .26], gait: { walk: 1.05, jog: 2.7, legs_f: 2.07 }, under: { walk: .69, jog: .447 }, long: 1, go: { dwalk: { v: .67, max: 2.1, left: .456 }, drun: { v: 2.84, max: 2.1, left: .264 }, run: [1.05, 1.4], tired: { trudge: { v: 1.107, max: 2, left: .333 }, tjog: { v: 4.32, max: 1.6, left: .447 }, run: [1.5, 1.9] } }, sit: '' },
  // palm: how much thicker his gloves are than the distance from wrist to knuckles says (rig.js, milk/grip.js)
  // the round one with cigar and two bottles (three.py); own: the folder in sit/, act/ and milk/ with what was made for his body
  three: { file: './santa3.glb', map: './santa3.webp', hat: ['hat_01', 'hat_02', 'hat_03', 'hat_tip'], ink: .016, beard: [.40, .21], tip: [0, -.35, .37], gait: { walk: 1.05, jog: 2.7, legs_f: 2.07 }, under: { walk: .69, jog: .447 }, long: 1, go: { dwalk: { v: .67, max: 2.1, left: .456 }, drun: { v: 2.84, max: 2.1, left: .264 }, run: [1.05, 1.4], tired: { trudge: { v: 1.107, max: 2, left: .333 }, tjog: { v: 4.32, max: 1.6, left: .447 }, run: [1.5, 1.9] } }, sit: 'three/', own: 'three/', palm: 1.35, grip: [0, .082, -.068], thumb: [.30, .45, .40], letter: [-.085, .235, -.056] },
  mailman: { file: '../mailman/mailman.glb', map: '../mailman/mailman.webp', hat: [], ink: .015 },
  neighbour: { file: '../people/neighbour.glb', map: '../people/neighbour.webp', hat: [], ink: .015 },
  waitress: { file: '../people/waitress.glb', map: '../people/waitress.webp', hat: [], ink: .013 },
  // Colin's own model (people/gloria.py); hat, earrings, belly and seat have bones of their own (people/gloria.js)
  gloria: { file: '../people/gloria.glb', map: '../people/gloria.webp', hat: [], ink: .013 },
  // Karen, Colin's own model (people/karen.py): bones `jaw` and `specs` of her own, lens = the glass of her spectacles, a pure tint
  karen: { file: '../people/karen.glb', map: '../people/karen.webp', hat: [], ink: .013, lens: [1, .92, .68], mouths: { map: '../people/karen_mouths.webp', at: [1008 / 1792, 165 / 1792, 132 / 1792, 96 / 1792], grid: [4, 2] } },
  // her friend Pat, Colin's own model (people/pat.py): a bone `jaw` that closes the mouth she always has open; her mittens are pieces/town/pal.js
  pat: { file: '../people/pat.glb', map: '../people/pat.webp', hat: [], ink: .013 },
  // Skip Merriweather, the rival, Colin's own model (people/skip.py); brows: people/face.js with skip_face.json; mouths drawn, B.mouth(0 grin .. 8), people/mouths.js
  skip: { file: '../people/skip.glb', map: '../people/skip.webp', hat: [], ink: .013, mouths: { map: '../people/skip_mouths.webp', at: [672 / 1792, 14 / 1792, 420 / 1792, 798 / 1792], grid: [4, 2] } },
  // the lady of the gun shop, Colin's own model (people/gunlady.py); she sits and knits: assets/guns/lady.js
  gunlady: { file: '../people/gunlady.glb', map: '../people/gunlady.webp', hat: [], ink: .012 },
  // the barkeep of the North Pole, Colin's own model (people/barkeep.py), bones brow_l and brow_r; who moves him: assets/club/barkeep.js; his eight drawn mouths wait under `talk`
  barkeep: { file: '../people/barkeep.glb', map: '../people/barkeep.webp', hat: [], ink: .015, /* becomes `mouths` on the day he has a voice: 12 MB of pictures until then for nothing */ talk: { map: '../people/barkeep_mouths.webp', at: [1338 / 2048, 1704 / 2048, 149 / 2048, 323 / 2048], grid: [4, 2] } },
  elf: { file: '../people/elf.glb', map: '../people/elf.webp', hat: ['hat_01', 'hat_02', 'hat_03', 'hat_tip'], ink: .012, skull: .14 },
  // the elf with Santa's own moves, to play him: ?santa=elf. Short legs, short fast steps; sober; look: how high the camera looks at him
  play: { file: '../people/elf_moves.glb', map: '../people/elf.webp', hat: ['hat_01', 'hat_02', 'hat_03', 'hat_tip'], ink: .012, skull: .14, gait: { walk: .52, jog: 1.45, legs_f: 1.4 }, under: { walk: .672, jog: .447 }, long: 1, sit: 'elf/', own: 'elf/', grip: [0, .075, -.045], letter: [-.06, .19, -.05], look: .85, elf: 1 },
  // the reindeer, Colin's own model (people/deer.py; who moves him: assets/deer/deer.js). flat: his short shadow, half wide, half long, how high he counts, for 1 m of him; tint: B.tint, a colour over his paint, each one his own; many: a whole herd wears the same picture
  deer: { file: '../people/deer.glb', map: '../people/deer.webp', hat: [], ink: .015, flat: [.19, .33, .6], tint: 1, many: 1 },
  // the same with his eyes shut, for the one on the roof (tools/deer/lids.py)
  deer_shut: { as: 'deer', file: '../people/deer.glb', map: '../people/deer_shut.webp', hat: [], ink: .015, flat: [.19, .33, .6], tint: 1, many: 1 },
  oldman: { file: '../people/oldman.glb', map: '../people/oldman.webp', hat: [], ink: .015, jaw: 1, whead: 1 },
  old: { file: './santa.glb', arms: './santa_arms.glb', map: './santa.webp', hat: ['hat_01', 'hat_02', 'hat_03', 'hat_tip'], ink: .016, beard: [.54, .22], sit: 'old/' } };
// ?santa=2, 3, old or elf
const ASK = { 2: 'santa', 3: 'three', old: 'old', elf: 'play' }[typeof location !== 'undefined' && new URLSearchParams(location.search).getAll('santa').find(k => /^(2|3|old|elf)$/.test(k))] || 'three';
// which bone is the head and where the beard hangs are numbers, not #defines: so everybody in the street shares the same shaders and nothing stops when the next one appears
// uTwirl: x, z of the middle he turns round, and how far (radians) he is drawn out along the turn (fight.js, the whirlwind)
// uBelly: metres his belly is thrown by a gun (kick.js); aBelly = how much of it a point does
// uSmear: that way he shoots, so many metres: whatever of him looks back is drawn out behind him in strands (arcade.js); 0 = nothing
// aBeard: how much more of the beard's swing a point of the new head's beard does (head.js); nobody else has it
const SK = `in float aBelly; in float aBeard; uniform vec3 uBelly; uniform vec3 uBeard; uniform vec3 uSmear; uniform vec3 uTwirl; uniform int uHead; uniform vec2 uHang;
#include <skinning_pars_vertex>\n`, POS = `vec3 transformed=position, objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vec3 wn=normalize(mat3(modelMatrix)*objectNormal);
w.xyz+=uBelly*aBelly; w.xyz+=uBeard*(aBeard+smoothstep(uHang.x,uHang.y,position.y)*smoothstep(.1,.2,position.z)*dot(vec4(equal(ivec4(skinIndex+.5),ivec4(uHead))),skinWeight));
if(uTwirl.z!=0.){ vec3 tw=vec3(w.z-uTwirl.y,0.,uTwirl.x-w.x)*uTwirl.z; w.xyz-=tw*max(0.,-dot(wn,tw))/(length(tw)+1e-4)*(.25+.75*pow(.5+.5*sin(position.y*38.+position.x*9.),2.)); }
w.xyz-=uSmear*max(0.,-dot(wn,uSmear))/(length(uSmear)+1e-4)*(.25+.75*pow(.5+.5*sin(position.y*38.+position.x*9.),2.));
`;
// where the camera cuts a wall away (camera.js, cut) the picture begins right behind his back: an elbow or a cane that reaches further back was cut open and one looked at the inside of its ink, black.
// Whatever of him lies before that beginning is laid onto it, in its right order. Without a cut nothing is ever there (nearer than .6 m it is left alone)
const WHOLE = `{ float zn=gl_Position.z/max(gl_Position.w,1e-4); if(gl_Position.w>.6&&zn<-.998) gl_Position.z=gl_Position.w*(-1.+.002/(1.+(-.998-zn)*500.)); }`;
// gloves do not shine: their normals are half as long, that is the sign (hands are what lies far out in the mesh, arms stretched)
const VS = SK + `out vec3 vP,vN; out vec2 vU; out float vD; void main(){ ${POS} vP=w.xyz; vN=wn*(abs(position.x)>.69?.5:1.); vU=uv; vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; ${WHOLE} }`;
// uWarm: embers near his face (pipe.js): where, and how strong; 0 = none
const FS0 = COMMON + `uniform sampler2D uMap,uLit; uniform vec4 uKey,uWarm; uniform float projMatY; in vec3 vP,vN; in vec2 vU; in float vD; out vec4 o;
void main(){
  vec3 a=texture(uMap,vU).rgb, N=normalize(vN), V=normalize(cameraPosition-vP), L=normalize(uKey.xyz*.75+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*.55+normalize(V+vec3(0,.001,0))*.95); if(!gl_FrontFacing) N=-N;
  float red=st(.22,a.r-a.g)*st(.3,a.r-a.b)*step(.75,length(vN)), dark=1.-st(.25,a.r), nl=dot(N,L), sh=nl>-.1?shade(vP,N,.5)*him(vP+N*.03):1., lit=st(.13,nl)*sh;
  vec3 dk=texture(uLit,vU).rgb; if(uDay>0.) dk=mix(dk,a*vec3(.68,.74,.82),.62*uDay); vec3 c=mix(dk,a*(1.+.07*uDay),lit), H=normalize(L+V); c=mix(c,min(a*1.22+vec3(.09,.07,.05),1.),lit*st(.955,dot(N,H))*max(red,dark));
  c*=mix(vec3(1.),night(),.9)*inroom(vP);
  bool R=roomed(vP);
  for(int i=0;i<6;i++){ vec4 lp=R?uLP[i]:uP[i]; vec3 r=lp.xyz-vP; float d=length(r); float f=st(.05,dot(N,r/d))*(st(d,lp.w)*.5+st(d,lp.w*.8)*.5); c=max(c,mix(c,a*(R?uLC[i]:uC[i]),f)); }
  if(uWarm.w>0.){ vec3 r=uWarm.xyz-vP; float d=length(r); c=max(c,mix(c,a*vec3(1.12,.66,.34)+vec3(.05,.015,0.),st(-.1,dot(N,r/d))*(st(d,.25)*.35+st(d,.17)*.65)*uWarm.w)); }
  vec3 Nv=mat3(viewMatrix)*N, Vv=mat3(viewMatrix)*V; float nv=max(dot(N,V),0.), px=nv/max(fwidth(nv),1e-4), wd=clamp(.020*projMatY*uPx.y*.5/vD,1.6*uPx.z,9.*uPx.z); c=mix(c,mix(vec3(.29,.80,.73),vec3(.98,.93,.80),uDay),(1.-.35*uDay)*smoothstep(.6,1.,uLine)*clamp(wd-px+.5,0.,1.)*st(.70,1.-nv)*step(2.2,fwidth(nv)*projMatY*uPx.y*.5/vD)*st(.35,dot(Nv,normalize(vec3(-.86,.42,-.3)))));
  o=vec4(paper(fog(c,vD,0.)),1.); }`;
const HV = SK + `uniform vec3 uPx; uniform float uInk,uLine; out float vD; void main(){ ${POS} vec4 q=viewMatrix*w; vec3 n=mat3(viewMatrix)*wn; vD=-q.z; float k=clamp(uInk*uLine*projectionMatrix[1][1]*uPx.y*.5/max(vD,.1),.8*uPx.z,4.4*uLine*uPx.z); vec4 p=projectionMatrix*q; p.xy+=normalize(n.xy+1e-5)*k/uPx.xy*2.*p.w; p.z+=.0004*p.w*max(1.,projectionMatrix[3][2]*projectionMatrix[2][3]*6.25); p.z+=(p.x-projectionMatrix[0][0]*q.x-projectionMatrix[2][0]*q.z)/projectionMatrix[0][0]*projectionMatrix[0][2]+(p.y-projectionMatrix[1][1]*q.y-projectionMatrix[2][1]*q.z)/projectionMatrix[1][1]*projectionMatrix[1][2]; gl_Position=p; ${WHOLE} }`;
// What stands between him and the camera turns into a screen of dots where he is: first mark the holes, then empty them, then he is drawn as usual. Things closer than NEAR to him (snow round his boots) stay whole.
const GV = far => SK + `uniform vec3 uPx; uniform float uInk; void main(){ ${POS} vec4 q=viewMatrix*w; vec3 n=mat3(viewMatrix)*wn; float k=clamp(uInk*projectionMatrix[1][1]*uPx.y*.5/max(-q.z,.1),.8*uPx.z,4.4*uPx.z); ${far ? '' : 'q.xyz*=1.-min(.6,.35/length(q.xyz));'} vec4 p=projectionMatrix*q; p.xy+=normalize(n.xy+1e-5)*k/uPx.xy*2.*p.w; ${far ? 'p.z=p.w;' : ''} gl_Position=p; }`;
const GF = COMMON + `uniform float uGhost; out vec4 o; void main(){ vec2 p=gl_FragCoord.xy/(6.5*uPx.z); p=mat2(.707,-.707,.707,.707)*p; if(length(fract(p)-.5)<mix(.72,.27,uGhost)) discard; o=vec4(0.); }`, NF = `out vec4 o; void main(){ o=vec4(0.); }`;
// the same without bones: his hat by itself (hatoff.js)
const RIGID = `vec4 w=modelMatrix*vec4(position,1.); vec3 wn=normalize(mat3(modelMatrix)*normal);`, VR = `out vec3 vP,vN; out vec2 vU; out float vD; void main(){ ${RIGID} vP=w.xyz; vN=wn; vU=uv; vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; ${WHOLE} }`, HR = HV.replace(SK, '').replace(POS, RIGID);
const HF = COMMON + `in float vD; out vec4 o; void main(){ o=vec4(fog(vec3(.082,.094,.06),vD*1.3,0.),1.); }`;
const at = u => new URL(u, import.meta.url).href;
// a bone that is gone astray for one frame (no number, or metres away from his hips) pulls the ink round it across the whole picture as a black sheet (Colin, Dec 26, at the garage gate): for that frame it stays where it was last.
// Where it was last means on HIM, not in the world: put back at its old place in the world after he had moved (a door, a cut) it pulled his skin into a sheet metres long (measured: moved 9 m, 9.7 m of sleeve).
// For everything that hangs on his bones, his clothes too: steady(skeleton) once
const STRAY = 2.4;
export function steady(k) { if (!k || k.steady) return k; const u = k.update, hips = Math.max(0, k.bones.findIndex(b => b.name === 'mixamorig_Hips')), was = new T.Matrix4(), go = new T.Matrix4(), m = new T.Matrix4(); let live = false, n = 0, good = null; k.steady = { hits: 0, last: '' };
  k.update = function () { u.call(k); if (n !== k.bones.length) { n = k.bones.length; good = new Float32Array(n * 16); live = false; } const a = k.boneMatrices, H = k.bones[hips].matrixWorld.elements, ok = H[12] - H[12] === 0 && H[0] - H[0] === 0; let bad = 0; for (let i = 0; i < n; i++) { const e = k.bones[i].matrixWorld.elements, j = i * 16; let sum = 0; for (let q = 0; q < 16; q++) sum += a[j + q]; const x = e[12] - H[12], y = e[13] - H[13], z = e[14] - H[14]; if (ok && sum - sum === 0 && x * x + y * y + z * z < STRAY * STRAY) continue;
      if (!bad++) { if (live && ok) go.fromArray(a, hips * 16).multiply(m.copy(was).invert()); else go.identity(); } k.steady.hits++; k.steady.last = k.bones[i].name; if (live) m.fromArray(good, j).premultiply(go).toArray(a, j); else if (ok) for (let q = 0; q < 16; q++) a[j + q] = a[hips * 16 + q]; }
    if (!bad) { good.set(a.length > n * 16 ? a.subarray(0, n * 16) : a); was.fromArray(a, hips * 16); live = true; } }; return k; }
export async function body(scene, who = ASK, plain = false) {
  // the solved arms are only fetched to compare (?fix=arms, ?fix=1)
  const W = WHO[who], old = FIX.arms && W.arms ? (await new GLTFLoader().loadAsync(at(W.arms))).animations : [], /* one picture for all who wear it */ pic = f => shared(at(f), { type: T.UnsignedShort5551Type }), [g, map, glow] = await Promise.all([glb(new GLTFLoader(), at(W.file)), pic(W.map), pic(W.map.replace('.webp', '_lit.webp'))]);
  // his new head (?head=old: the one before) brings a paint of its own: points of it have their place in it from 2 on
  const NH = who === 'three' && NEWHEAD ? await newHead() : null, FS = NH ? FS0.replace('void main(){', 'uniform sampler2D uFm,uFl; void main(){ float hd=step(1.5,vU.x);').replace('texture(uMap,vU).rgb', 'mix(texture(uMap,vU).rgb,texture(uFm,vU-vec2(2.,0.)).rgb,hd)').replace('texture(uLit,vU).rgb', 'mix(texture(uLit,vU).rgb,texture(uFl,vU-vec2(2.,0.)).rgb,hd)') : W.mouths ? FS0.replace('void main(){', 'uniform sampler2D uMm,uMl; uniform vec4 uMr; uniform vec3 uMc; void main(){ vec2 mq=(vU-uMr.xy)/uMr.zw, md=1./uMc.xy; float mk=uMc.z>.5&&mq.x>0.&&mq.y>0.&&mq.x<1.&&mq.y<1.?1.:0.; float mi=uMc.z-1.; vec2 mu=(clamp(mq,vec2(.004),vec2(.996))+vec2(mod(mi,uMc.x),floor(mi/uMc.x+.001)))*md, mx=dFdx(vU)/uMr.zw*md, my=dFdy(vU)/uMr.zw*md;').replace('texture(uMap,vU).rgb', 'mix(texture(uMap,vU).rgb,textureGrad(uMm,mu,mx,my).rgb,mk)').replace('texture(uLit,vU).rgb', 'mix(texture(uLit,vU).rgb,textureGrad(uMl,mu,mx,my).rgb,mk)') : W.tint ? FS0.replace('void main(){', 'uniform vec3 uTint; void main(){').replace('texture(uMap,vU).rgb', 'texture(uMap,vU).rgb*uTint').replace('texture(uLit,vU).rgb', 'texture(uLit,vU).rgb*uTint') : FS0;
  // drawn mouths (people/mouths.js): one sheet with every mouth, laid over the piece of the paint where his mouth is; 0 = the paint itself
  const MO = W.mouths && await Promise.all([pic(W.mouths.map), pic(W.mouths.map.replace('.webp', '_lit.webp'))]);
  // two textures for everybody: his paint, and the self-illuminated one (lit.py), which is what shows where no light falls on him
  const uni = { ...U, uMap: { value: map }, uLit: { value: glow }, ...(NH ? { uFm: { value: NH.map }, uFl: { value: NH.lit } } : {}), ...(MO ? { uMm: { value: MO[0] }, uMl: { value: MO[1] }, uMr: { value: new T.Vector4(...W.mouths.at) }, uMc: { value: new T.Vector3(...W.mouths.grid, 0) } } : {}), ...(W.tint ? { uTint: { value: new T.Vector3(1, 1, 1) } } : {}), uKey: { value: new T.Vector4(0, 1, 0, 0) }, uWarm: { value: new T.Vector4() }, uInk: { value: W.ink }, projMatY: { value: 2 }, uBelly: { value: new T.Vector3() }, uBeard: { value: new T.Vector3() }, uSmear: { value: new T.Vector3() }, uTwirl: { value: new T.Vector3() }, uGhost: { value: 0 }, uHead: { value: 0 }, uHang: { value: new T.Vector2(...(W.beard || [.4, .17])) } }, mk = (v, f, x) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: v, fragmentShader: f.includes('normalize(uKey') ? tubed(f, 'body') : f, ...x });
  const root = new T.Group(), model = g.scene; root.add(model); root.userData.sharp = who === ASK ? 2 : 1; scene.add(root); let skin, ink, glass; model.traverse(o => { if (o.isSkinnedMesh) { if (o.name === 'ink') ink = o; else if (o.name === 'lenses') glass = o; else skin = o; steady(o.skeleton); } }); uni.uHead.value = skin.skeleton.bones.findIndex(b => b.name === 'mixamorig_Head'); /* a mouth that opens (people/walter_mouth.js) */ const JA = W.jaw && await import('../people/walter_mouth.js'), SH = JA ? JA.cut({ VS, FS, HV, HF }) : { VS, FS, HV, HF }; if (JA) { uni.uJaw = { value: 0 }; uni.uMad = { value: 0 }; JA.build(skin, ink, W.whead && WHEAD); } skin.material = mk(SH.VS, SH.FS); skin.frustumCulled = false; skin.renderOrder = 8; skin.onBeforeRender = (r, s, c) => { uni.projMatY.value = c.projectionMatrix.elements[5]; skin.material.uniformsNeedUpdate = true; };
    const thrown = { skin, ink }, KI = who === 'three' && ink ? kick(thrown, uni.uBelly) : null;
    // glass only takes colour away from what is behind it, so eyes stay as sharp as they are painted; far off it is not there
    if (glass) { glass.material = mk(SK + `out float vD; void main(){ ${POS} vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; ${WHOLE} }`, `in float vD; out vec4 o; void main(){ o=vec4(mix(vec3(${W.lens.map(x => x.toFixed(3))}),vec3(1.),smoothstep(4.,16.,vD)),1.); }`, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); glass.renderOrder = 10; glass.frustumCulled = false; }
    ink.material = mk(SH.HV, SH.HF, { side: T.BackSide }); ink.renderOrder = 9; ink.frustumCulled = false;
  const ghosts = [[GV(false), GF, 6, { depthFunc: T.GreaterDepth, depthWrite: false, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp }], [GV(true), NF, 7, { depthFunc: T.AlwaysDepth, stencilFunc: T.EqualStencilFunc, stencilZPass: T.ZeroStencilOp }]].map(([v, f, n, x]) => { const m = new T.SkinnedMesh(ink.geometry, mk(v, f, { colorWrite: false, stencilWrite: true, stencilRef: 1, ...x })); m.bind(ink.skeleton, ink.bindMatrix); m.frustumCulled = false; m.renderOrder = n; m.visible = false; ink.parent.add(m); m.position.copy(ink.position); m.quaternion.copy(ink.quaternion); m.scale.copy(ink.scale); return m; });
  // his shadow: a small map of its own, straight from the lamp, moving with him
  const rt = new T.WebGLRenderTarget(512, 512, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: Object.assign(new T.DepthTexture(512, 512, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) });
  const sc = new T.Scene(), sun = new T.OrthographicCamera(-1.7, 1.7, 1.7, -1.7, .1, 14), cast = new T.SkinnedMesh(ink.geometry, new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })); cast.bind(ink.skeleton, ink.bindMatrix); cast.frustumCulled = false; cast.matrixAutoUpdate = false; sc.add(cast); sc.matrixWorldAutoUpdate = false;
  // the first two pictures draw his see-through dots too, all holes, so that their shaders are ready when he first walks behind something
  let warm = 2;
  // open: a first finger bone that begins from its rest when somebody bends it without a clip (the gloves, glove.py)
  const bones = {}; model.traverse(o => { if (o.isBone) { bones[o.name] = o; o.userData.rest = o.quaternion.clone(); if (/Hand\w+0$/.test(o.parent?.name || '')) o.userData.open = o.userData.rest; } }); const mid = new T.Vector3(), dir = new T.Vector3();
  // somebody who comes while the game runs waits off the stage until his shaders are made
  if (LOOK.play) { scene.remove(root); await Promise.race([LOOK.r.compileAsync(root, new T.PerspectiveCamera(), scene).catch(() => {}), new Promise(k => setTimeout(k, 3000))]); scene.add(root); }
  // a picture may be asked for before he has taken his first step (place/index.js, the small picture of a layout): without a painted map in this slot nothing that has a shadow is drawn at all
  if (!U.uSs.value && LOOK.r) { const was = LOOK.r.getRenderTarget(); LOOK.r.setRenderTarget(rt); LOOK.r.clear(); LOOK.r.setRenderTarget(was); U.uSs.value = rt.depthTexture; }
  // the short shadow of whoever lives here, the same as everybody's (../flat.js), smaller and fainter the higher he jumps. Whoever is played has the painted one instead (shadow() below), it has his own shape and lies on every bump
  root.updateMatrixWorld(true); const head = new T.Vector3().setFromMatrixPosition(bones.mixamorig_Head?.matrixWorld || root.matrixWorld).y - root.position.y, tall = Math.max(.8, head * 1.16), wide = [0, 1].map(i => W.flat ? W.flat[i] : Math.max(LEAST[i], tall * WIDE[i])), S0 = scene.userData.flat?.S, flat = scene.userData.flat?.add({ root, round: 1, r: [...wide], h: tall * WIDE[2],
    at: f => { const p = root.position, y = root.rotation.y; f.x = p.x; f.z = p.z; f.yaw = y; f.y = floorAt(S0, p.x, p.z, p.y + .05); f.lift = Math.max(0, p.y - f.y); if (f.lift < .3) { f.y = p.y; f.lift = 0; } const k = (1 - LESS * Math.min(1, f.lift / HIGH)) * (W.flat ? root.scale.y : 1); f.r[0] = wide[0] * k; f.r[1] = wide[1] * k; f.h = (W.flat ? W.flat[2] : tall * WIDE[2]) * k; if (W.flat) { f.slope ||= [0, 0]; const e = .5, G = S0.ground; f.slope[0] = G(p.x + e, p.z) - G(p.x - e, p.z); f.slope[1] = G(p.x, p.z + e) - G(p.x, p.z - e); f.y = G(p.x, p.z); let up = 0; for (let i = 0; i < 16; i++) { const a = i * 1.178, R = f.h * (i % 2 ? 1.75 : 1), x = Math.cos(a) * R, z = Math.sin(a) * R; up = Math.max(up, G(p.x + x, p.z + z) - f.y - f.slope[0] * x - f.slope[1] * z); } f.y += Math.min(.22, up); } }, on: () => root.parent && root.visible && skin.visible && !mine && !me.aloft }); let mine = false;
  const me = { aloft: false, jaw: uni.uJaw, mad: uni.uMad, tint: uni.uTint?.value, flat, who: W.as || who, newhead: NH, kick: KI, jolt: thrown.jolt, kit: { skin, ink, glass, more: [...ghosts, cast], mk, VR, HR, FS, HF }, root, model, skin, bones, cast: sc, clips: g.animations.map(c => old.find(o => o.name === c.name) || c), W, key: uni.uKey.value, beard: uni.uBeard.value, hide(h) { skin.visible = !h; if (ink) ink.visible = !h; if (glass) glass.visible = !h; }, ghost(g) { uni.uGhost.value = g; const v = g > .02 || warm-- > 0; for (const m of ghosts) m.visible = v; },
    shadow(r) { mid.setFromMatrixPosition(root.matrixWorld); mid.y += .8; dir.set(LAMP.x - mid.x, 8.5, Math.max(-5, Math.min(5, LAMP.z - mid.z))).normalize(); sunhigh(dir); sun.position.copy(mid).addScaledVector(dir, 6); sun.up.set(0, 0, 1); sun.lookAt(mid); sun.updateMatrixWorld();
      sunlit(dir); uni.uKey.value.set(dir.x, dir.y * .62, dir.z, 0).normalize(); cast.matrixWorld.copy(ink.matrixWorld); cast.bindMatrixInverse.copy(ink.bindMatrixInverse); mine = true; if (!root.visible) { U.uSsM.value.multiplyScalar(0); return; }
      r.setRenderTarget(rt); r.clear(); r.render(sc, sun); r.setRenderTarget(null); U.uSs.value = rt.depthTexture; U.uSsM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); } };
  if (NH) me.mug = mug(me);
  // Roger has a head of his own (?rhead=old: the one before); plain: an elf who is somebody else
  if (who === 'elf' && RHEAD && !plain) me.rhead = await rogerhead(me);
  if (W.whead && WHEAD) me.whead = await (await import('../people/walterhead.js')).walterhead(me);
  // the people of the street, for afar.js
  if (who !== ASK) (scene.userData.folk ||= new Set()).add(me); return me;
}
