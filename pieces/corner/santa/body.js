// Santa's body in the drawn look: flat tones, the street's lamp and teal shadow, ink round him, a teal rim. Three draws: him, his ink, his shadow.
// Another Santa: make.mjs + bake.py with his file, then a row in WHO. Nothing else here knows who he is.
import * as T from 'three';
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';
import { U, COMMON, LAMP } from '../look.js';
export const WHO = { santa: { file: './santa.glb', map: './santa.webp', hat: ['hat_01', 'hat_02', 'hat_03', 'hat_tip'], ink: .011 } };
const SK = `#include <skinning_pars_vertex>\n`, POS = `vec3 transformed=position, objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vec3 wn=normalize(mat3(modelMatrix)*objectNormal);`;
const VS = SK + `out vec3 vP,vN; out vec2 vU; out float vD; void main(){ ${POS} vP=w.xyz; vN=wn; vU=uv; vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; }`;
const FS = COMMON + `uniform sampler2D uMap; uniform vec4 uKey; uniform float projMatY; in vec3 vP,vN; in vec2 vU; in float vD; out vec4 o;
void main(){
  vec3 a=texture(uMap,vU).rgb, N=normalize(vN), V=normalize(cameraPosition-vP), L=normalize(uKey.xyz*.75+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*.55+normalize(V+vec3(0,.001,0))*.5); if(!gl_FrontFacing) N=-N;
  float red=st(.22,a.r-a.g)*st(.3,a.r-a.b), dark=1.-st(.25,a.r), nl=dot(N,L), sh=nl>-.1?shade(vP,N,.5)*him(vP+N*.03):1., lit=st(.20,nl)*sh;
  vec3 c=mix(a*vec3(.56,.585,.53),a,lit), H=normalize(L+V); c=mix(c,min(a*1.3+vec3(.13,.10,.08),1.),lit*st(.955,dot(N,H))*max(red,dark));
  for(int i=0;i<6;i++){ vec3 r=uP[i].xyz-vP; float d=length(r); float f=st(.05,dot(N,r/d))*(st(d,uP[i].w)*.5+st(d,uP[i].w*.8)*.5); c=max(c,mix(c,a*uC[i],f)); }
  vec3 Nv=mat3(viewMatrix)*N, Vv=mat3(viewMatrix)*V; float nv=max(dot(N,V),0.), px=nv/max(fwidth(nv),1e-4), wd=clamp(.020*projMatY*uPx.y*.5/vD,1.6*uPx.z,9.*uPx.z); c=mix(c,vec3(.29,.80,.73),clamp(wd-px+.5,0.,1.)*st(.70,1.-nv)*step(2.2,fwidth(nv)*projMatY*uPx.y*.5/vD)*st(.35,dot(Nv,normalize(vec3(-.86,.42,-.3)))));
  o=vec4(paper(fog(c,vD,0.)),1.); }`;
const HV = SK + `uniform vec3 uPx; uniform float uInk; out float vD; void main(){ ${POS} vec4 q=viewMatrix*w; vec3 n=mat3(viewMatrix)*wn; vD=-q.z; float k=clamp(uInk*projectionMatrix[1][1]*uPx.y*.5/max(vD,.1),.8*uPx.z,3.2*uPx.z); vec4 p=projectionMatrix*q; p.xy+=normalize(n.xy+1e-5)*k/uPx.xy*2.*p.w; p.z+=.0004*p.w; gl_Position=p; }`;
const HF = COMMON + `in float vD; out vec4 o; void main(){ o=vec4(fog(vec3(.082,.094,.06),vD*1.3,0.),1.); }`;
const at = u => new URL(u, import.meta.url).href;
export async function body(scene, who = 'santa') {
  const W = WHO[who], [g, img] = await Promise.all([new GLTFLoader().loadAsync(at(W.file)), new Promise((k, x) => { const i = new Image(); i.onload = () => k(i); i.onerror = x; i.src = at(W.map); })]);
  const map = new T.Texture(img); map.flipY = false; map.minFilter = T.LinearMipmapLinearFilter; map.anisotropy = 4; map.type = T.UnsignedShort5551Type; map.needsUpdate = true;
  const uni = { ...U, uMap: { value: map }, uKey: { value: new T.Vector4(0, 1, 0, 0) }, uInk: { value: W.ink }, projMatY: { value: 2 } }, mk = (v, f, x) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: v, fragmentShader: f, ...x });
  const root = new T.Group(), model = g.scene; root.add(model); scene.add(root); let skin; model.traverse(o => { if (o.isSkinnedMesh) skin = o; }); skin.material = mk(VS, FS, {}); skin.frustumCulled = false; skin.renderOrder = -1; skin.onBeforeRender = (r, s, c) => { uni.projMatY.value = c.projectionMatrix.elements[5]; skin.material.uniformsNeedUpdate = true; };
  const twin = (geo, m) => { const s = new T.SkinnedMesh(geo, m); s.bind(skin.skeleton, skin.bindMatrix); s.frustumCulled = false; return s; };
  const ink = twin(skin.geometry, mk(HV, HF, { side: T.BackSide })); ink.renderOrder = -1; skin.parent.add(ink);
  // his shadow: a small map of its own, straight from the lamp, moving with him
  const rt = new T.WebGLRenderTarget(512, 512, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: Object.assign(new T.DepthTexture(512, 512, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) });
  const sc = new T.Scene(), sun = new T.OrthographicCamera(-1.7, 1.7, 1.7, -1.7, .1, 14), cast = twin(skin.geometry, new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })); cast.matrixAutoUpdate = false; sc.add(cast); sc.matrixWorldAutoUpdate = false;
  const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; }); const mid = new T.Vector3(), dir = new T.Vector3();
  return { root, model, skin, bones, clips: g.animations, W, key: uni.uKey.value,
    shadow(r) { mid.setFromMatrixPosition(root.matrixWorld); mid.y += .8; dir.set(LAMP.x - mid.x, 8.5, Math.max(-5, Math.min(5, LAMP.z - mid.z))).normalize(); sun.position.copy(mid).addScaledVector(dir, 6); sun.up.set(0, 0, 1); sun.lookAt(mid); sun.updateMatrixWorld();
      uni.uKey.value.set(dir.x, dir.y * .62, dir.z, 0).normalize(); cast.matrixWorld.copy(skin.matrixWorld); cast.bindMatrixInverse.copy(skin.bindMatrixInverse); if (!root.visible) { U.uSsM.value.multiplyScalar(0); return; }
      r.setRenderTarget(rt); r.clear(); r.render(sc, sun); r.setRenderTarget(null); U.uSs.value = rt.depthTexture; U.uSsM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); } };
}
