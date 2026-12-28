// Glass, lit enamel, bulbs and the painted glow. One draw for everything that can be lit, one for the glow; every letter has its own number uL[i] from 0 (off) to 1.
import * as T from 'three';
import { U, COMMON } from '../look.js';
// ?loose=1, the film's last picture: red letters with a nearly white core on a dark board, dead glass darker still, so that they read as well as the yellow ones
export const LOOSE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('loose');
export const MAX = 32, uL = { value: new Float32Array(MAX).fill(1) };
const VS = `precision highp float; in vec4 aL; out vec3 vP,vN,vQ; out vec2 vU; flat out vec4 vL; out float vD; uniform float uL[${MAX}]; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vQ=position; vN=mat3(modelMatrix)*normal; vU=uv; vL=vec4(uL[int(aL.x+.5)],aL.yzw); vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; }`;
// kinds: 0 glass tube, 1 enamel letter face, 2 its side, 3 bulb, 4 moon face
const FS = COMMON + `uniform sampler2D uSign; in vec3 vP,vN,vQ; in vec2 vU; flat in vec4 vL; in float vD; out vec4 o;
void main(){ float v=vL.x,k=vL.y,y=vL.z; vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c; float on=smoothstep(.02,.35,v), nv=dot(N,V); vec4 n=texture(uNo,vQ.xy*.31+.2); float j=texture(uNo,vQ.xy*1.3).g;
  vec3 hot=mix(vec3(1.,.84,.66),vec3(1.,.985,.80),y), mid=mix(vec3(1.,.31,.17),vec3(1.,.77,.16),y), rim=mix(vec3(.50,.055,.05),vec3(.56,.31,.03),y);
  if(k<.5||(k>2.5&&k<3.5)){ float b=k>1.?.10:0.; vec3 g=mix(vec3(.13,.15,.145),vec3(.36,.39,.375),st(.42,nv)); vec3 h=normalize(vec3(-.45,.72,.55)); g=mix(g,vec3(.70,.75,.70),st(.93,dot(N,h))); g=mix(g,vec3(.19,.215,.21),st(.45,dot(N,-h))); g*=mix(1.,.72,st(.60,n.r)); g=mix(g,vec3(.80,.86,.80),st(.965,dot(N,normalize(V+vec3(-.28,.42,0.)))));
    vec3 l=mix(rim,mid,st(.36,nv)); l=mix(l,hot,st(mix(.90,.80,y)-b,nv)); l*=mix(.55,1.,v); c=mix(g,l,on); }
  else if(k<1.5){ float s=st(.60,n.g+(j-.5)*.2), r=st(.87,n.r+(j-.5)*.3); vec3 a=vec3(.60,.435,.12), l=mix(vec3(1.,.745,.17),vec3(.93,.63,.11),s); c=mix(a*vec3(.60,.62,.60),l*mix(.6,1.,v),on); c=mix(c,mix(vec3(.21,.15,.09),vec3(.50,.26,.07),on),r); }
  else if(k<2.5){ c=mix(vec3(.17,.145,.085),vec3(.42,.26,.05)*mix(.6,1.,v),on); if(N.y>.35) c*=1.35; }
  else { vec4 t=texture(uSign,vU); if(t.a<.5) discard; c=t.rgb; float e=st(.62,texture(uNo,vQ.xy*.5+.6).r*.35+abs(vU.x-.30)*1.05); c=mix(c*vec3(.52,.58,.56),c*mix(vec3(.98,1.06,1.5),vec3(.80,.78,.95),e)*mix(.62,1.,v),on); }
  o=vec4(paper(fog(c,mix(vD,min(vD,14.),clamp(on,0.,1.)*uDusk),on)),1.); }`;
// the glow is painted: three flat steps with torn edges, laid on the board round each tube and a little in the air
const GF = COMMON + `uniform sampler2D uSdf; in vec3 vP,vN,vQ; in vec2 vU; flat in vec4 vL; in float vD; out vec4 o;
void main(){ float d=texture(uSdf,vU).r, n=(texture(uNo,vQ.xy*.55).g-.5)*.16+(texture(uNo,vQ.xy*2.1).g-.5)*.07, a=1.-d+n*(d+.15); float g=mix(.20,.28,vL.z)*st(.80,a)+.13*st(.58,a)+.08*st(.32,a); g*=st(.06,1.-d); vec3 c=mix(vec3(.92,.17,.10),vec3(.86,.55,.10),vL.z); o=vec4(c*g*vL.x*vL.w,1.); }`;
const FL = LOOSE ? FS.replace('hot=mix(vec3(1.,.84,.66)', 'hot=mix(vec3(1.,.93,.89)').replace('mix(.90,.80,y)-b', 'mix(.70,.80,y)-b').replace('c=mix(g,l,on); }', 'c=mix(g*.62,l,on); }') : FS;
export class Neon {
  constructor() { this.p = []; this.n = []; this.u = []; this.l = []; this.h = { p: [], u: [], l: [] }; this.cells = []; this.m = new T.Matrix4(); }
  v(P, N, u, l) { const a = new T.Vector3(...P).applyMatrix4(this.m), b = new T.Vector3(...N).transformDirection(this.m); this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.u.push(...u); this.l.push(...l); }
  // glass along a closed or open flat line L, at height z, radius r
  tube(L, z, r, i, y, closed = true, seg = 4) {
    const n = L.length, R = L.map((p, k) => { const a = closed || k ? L[(k + n - 1) % n] : p, b = closed || k < n - 1 ? L[(k + 1) % n] : p, q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / q, ny = -(b[0] - a[0]) / q; return Array.from({ length: seg + 1 }, (_, j) => { const t = (-28 + 236 * j / seg) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [[p[0] + nx * c * r, p[1] + ny * c * r, z + s * r], [nx * c, ny * c, s]]; }); });
    const l = [i, 0, y, 0]; for (let k = 0; k < (closed ? n : n - 1); k++) { const A = R[k], B = R[(k + 1) % n]; for (let j = 0; j < seg; j++) for (const q of [A[j], B[j], A[j + 1], A[j + 1], B[j], B[j + 1]]) this.v(q[0], q[1], [0, 0], l); }
  }
  // enamel letter: flat face with holes, sides down to the board
  body(Ls, area, z0, z1, i, inner) {
    const out = Ls.filter(L => area(L) > 0), holes = Ls.filter(L => area(L) < 0), pth = L => new T.Path(L.map(p => new T.Vector2(...p)));
    for (const L of out) { const s = new T.Shape(L.map(p => new T.Vector2(...p))); s.holes = holes.map(pth); const g = new T.ShapeGeometry(s).toNonIndexed(), P = g.attributes.position; for (let k = 0; k < P.count; k++) this.v([P.getX(k), P.getY(k), z1], [0, 0, 1], [inner(P.getX(k), P.getY(k)), 0], [i, 1, 1, 0]); }
    for (const L of Ls) for (let k = 0; k < L.length; k++) { const a = L[k], b = L[(k + 1) % L.length], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N = [(b[1] - a[1]) / q, -(b[0] - a[0]) / q, 0]; for (const [p, z] of [[a, z0], [b, z0], [a, z1], [a, z1], [b, z0], [b, z1]]) this.v([...p, z], N, [0, 0], [i, 2, 1, 0]); }
  }
  bulb(x, y, z, r, i, seg = 8) { const at = (a, b) => { const s = Math.sin(b), N = [Math.cos(a) * s, Math.sin(a) * s, Math.cos(b)]; return [[x + N[0] * r, y + N[1] * r, z + N[2] * r], N]; }; for (let k = 0; k < seg; k++) for (let j = 0; j < 3; j++) { const a = k / seg * 6.2832, b = (k + 1) / seg * 6.2832, c = j / 3 * 1.6, d = (j + 1) / 3 * 1.6; for (const q of [at(a, c), at(a, d), at(b, c), at(b, c), at(a, d), at(b, d)]) this.v(q[0], q[1], [0, 0], [i, 3, 1, 0]); } }
  sheet(L, z, uv, i) { const g = new T.ShapeGeometry(new T.Shape(L.map(p => new T.Vector2(...p)))).toNonIndexed(), P = g.attributes.position; for (let k = 0; k < P.count; k++) this.v([P.getX(k), P.getY(k), z], [0, 0, 1], uv(P.getX(k), P.getY(k)), [i, 4, 1, 0]); }
  // glow round something whose distance is f, over box (local metres), reaching `far` metres
  glow(f, box, far, z, i, y, k = 1) { const c = this.cells.length, q = [(c % 6) / 6, (c / 6 | 0) / 6], e = .5 / 384, [x0, y0, x1, y1] = box, data = []; for (let b = 0; b < 64; b++) for (let a = 0; a < 64; a++) data.push(Math.max(0, Math.min(255, 255 * f(x0 + (x1 - x0) * a / 63, y0 + (y1 - y0) * b / 63) / far))); this.cells.push(data);
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const p = new T.Vector3(x0 + (x1 - x0) * s, y0 + (y1 - y0) * t, z).applyMatrix4(this.m); this.h.p.push(p.x, p.y, p.z); this.h.u.push(q[0] + e + s * (1 / 6 - 2 * e), q[1] + e + t * (1 / 6 - 2 * e)); this.h.l.push(i, 0, y, k); } }
  meshes(tex) {
    const D = new Uint8Array(384 * 384).fill(255); this.cells.forEach((d, c) => { for (let b = 0; b < 64; b++) for (let a = 0; a < 64; a++) D[((c / 6 | 0) * 64 + b) * 384 + (c % 6) * 64 + a] = d[b * 64 + a]; }); const S = new T.DataTexture(D, 384, 384, T.RedFormat); S.minFilter = S.magFilter = T.LinearFilter; S.needsUpdate = true;
    const uni = { ...U, uL, uSign: { value: tex }, uSdf: { value: S } }, mk = (f, x) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, vertexShader: VS.replace('precision highp float;', ''), fragmentShader: f, side: T.DoubleSide, ...x }), geo = (p, n, u, l) => { const g = new T.BufferGeometry(), A = (a, s) => new T.BufferAttribute(new Float32Array(a), s); g.setAttribute('position', A(p, 3)); g.setAttribute('normal', A(n, 3)); g.setAttribute('uv', A(u, 2)); g.setAttribute('aL', A(l, 4)); return g; };
    const a = new T.Mesh(geo(this.p, this.n, this.u, this.l), mk(FL)), b = new T.Mesh(geo(this.h.p, this.h.p.map((_, i) => i % 3 === 2 ? 1 : 0), this.h.u, this.h.l), mk(GF, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
    a.userData.noShadow = b.userData.noShadow = a.userData.neon = b.userData.neon = 1; b.renderOrder = 4; this.p = this.n = this.u = this.l = null; return [a, b];
  }
}
