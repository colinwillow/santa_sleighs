// NOTHING HUGE IN FRONT OF THE CAMERA (Colin, Dec 26: "something giant filled the whole screen"). What stands right before the lens, or between the lens and Santa, dissolves in dots: trees, walls, furniture, cars, whatever is painted with the game's own paint, without any of them knowing about it.
// Two ways, both decided for each dot of the picture:
//   near    whatever is nearer to the lens than NEAR.gone of the way to him is not there, up to NEAR.whole it comes back in dots. The floor and, in a room, the ceiling stay
//   face    where the picture begins at a wall (cut() in camera.js), what stands out of that wall by less than NEAR.face goes with it: door frames, sills, lamps on it. Otherwise pieces of them hang in the air
//   along   a wall close beside the lens along which it looks hides nobody: it stays whole
//   window  he has been covered for a moment (C.veil in camera.js): a hole of dots in the shape of his body, as deep as he stands
// Never dissolved: people and monsters (the camera goes round those: passBy() in camera.js), what he holds, snow and road under his feet.
// It costs nothing while nothing is in the way: only then, and only for the meshes that reach into that space, the paint is exchanged for the same paint with holes, for the one picture (a paint with holes is slower on a phone).
import * as T from 'three';
import { CAM } from './camera.js';
export const NEAR = { gone: .36, whole: .58, least: 1.15, most: 3, face: .32 }, WIN = { x: .62, y: 1.18, soft: .4, gap: .55, by: 10 };
const HEAD = `uniform vec4 uCb,uCd; uniform mat4 uCw; uniform vec4 uCs;
void gone(float d){ vec2 s=gl_FragCoord.xy; if(dot(uCn.xyz,uCn.xyz)>.5){ vec3 r=(uCw*vec4((s*uCs.xy-1.)*uCs.zw*d,-d,1.)).xyz; if(dot(uCn.xyz,r)+uCn.w<${NEAR.face.toFixed(2)}&&r.y>uCb2.x+.12&&!(dot(uCo.xyz,uCo.xyz)>.5&&abs(dot(uCo.xyz,r)+uCo.w)<.16)) discard; } if(d>uCd.x) return; vec2 e=(s-uCb.xy)/uCb.zw; float a=0.;
  if(d<uCd.z||uCd.w>.01){ vec3 r=(uCw*vec4((s*uCs.xy-1.)*uCs.zw*d,-d,1.)).xyz; vec3 n=normalize(cross(dFdx(r),dFdy(r))); float flat1=smoothstep(.72,.86,abs(n.y))*step(uCb2.z,r.y), low=1.-smoothstep(uCb2.x+.10,uCb2.x+.30,r.y);
    a=(1.-smoothstep(uCd.y,uCd.z,d))*(1.-flat1)*(1.-low);
    if(dot(uCo.xyz,uCo.xyz)>.5&&abs(dot(uCo.xyz,r)+uCo.w)<.16) a=0.;
    a=max(a,uCd.w*(1.-smoothstep(1.,1.+${WIN.soft.toFixed(2)},length(e)))*(1.-low)*(1.-smoothstep(uCd.x-.35,uCd.x,d))); }
  if(a<.02) return; vec2 p=s/(6.5*uCb2.y); p=mat2(.707,-.707,.707,.707)*p; if(length(fract(p)-.5)>.74*(1.-a)) discard; }
`.replace('uniform vec4 uCs;', 'uniform vec4 uCs,uCn,uCo; uniform vec3 uCb2;');
const V = { uCb: { value: new T.Vector4(0, 0, 1, 1) }, uCd: { value: new T.Vector4(0, 0, 0, 0) }, uCw: { value: new T.Matrix4() }, uCs: { value: new T.Vector4() }, uCn: { value: new T.Vector4() }, uCo: { value: new T.Vector4() }, uCb2: { value: new T.Vector3(0, 1, 99) } }, twin = new WeakMap();
// the same paint with holes; null = a paint that is not ours or does not know how far away it is
export function holed(m) {
  if (twin.has(m)) return twin.get(m); let r = null; const f = m.fragmentShader;
  if (m.isShaderMaterial && f && /in float vD;/.test(f) && /void main\(\)\s*\{/.test(f) && !m.transparent && m.depthWrite) { const u = m.uniforms; m.uniforms = {}; r = m.clone(); m.uniforms = u; Object.assign(u, V); r.uniforms = u; r.fragmentShader = f.replace(/void main\(\)\s*\{/, HEAD + 'void main(){ gone(vD);'); r.name = m.name; }
  twin.set(m, r); return r;
}
// Where anything stands at all, in cells of CELL metres: many trees and signs have no stop in S.solids. Read once from the shapes of every thing that is placed (S.here), SLICE triangles a frame; a wrong yes only costs a little speed
const CELL = .8, SLICE = 5000, key = (x, y, z) => (x + 2048) * 4096 * 16 + (z + 2048) * 16 + Math.min(15, Math.max(0, y));
export function cells(S) {
  const done = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), p = new T.Vector3(); let job = null;
  function* read(A, own) { const R = A.root, L = []; R.updateWorldMatrix(true, true); (function go(o) { if (o.userData.packed || o.userData.alive) return; if (o.isMesh && !o.isSkinnedMesh && o.material?.side !== T.BackSide && o.geometry?.attributes.position && !o.geometry.isInstancedBufferGeometry) L.push(o); for (const k of o.children) go(k); })(R); let n = 0;
    for (const m of L) { const P = m.geometry.attributes.position, I = m.geometry.index, N = I ? I.count : P.count, M = m.matrixWorld.clone(); for (let i = 0; i + 2 < N; i += 3) { if (++n % SLICE === 0) yield; const q = j => I ? I.getX(j) : j; a.fromBufferAttribute(P, q(i)).applyMatrix4(M); b.fromBufferAttribute(P, q(i + 1)).applyMatrix4(M); c.fromBufferAttribute(P, q(i + 2)).applyMatrix4(M); const y0 = own.y + .7; if (a.y < y0 && b.y < y0 && c.y < y0) continue; const l = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), k = Math.min(24, Math.ceil(l / CELL / .8)); if (l > CELL) n += k * k >> 1;
      for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { p.copy(a).multiplyScalar(1 - (u + v) / k).addScaledVector(b, u / k).addScaledVector(c, v / k); if (p.y < y0) continue; own.set.add(key(Math.round(p.x / CELL), Math.floor((p.y - own.y) / CELL), Math.round(p.z / CELL))); } } } own.box.setFromObject(R); own.ok = true; }
  return { step() { for (const A of done.keys()) if (!S.here?.has(A)) done.delete(A); if (!job) for (const A of S.here || []) { const o = done.get(A); if (o && o.x === A.root.position.x && o.z === A.root.position.z) continue; const own = { set: new Set(), box: new T.Box3(), x: A.root.position.x, z: A.root.position.z, y: A.root.position.y, ok: false }; done.set(A, own); job = read(A, own); break; } if (job?.next().done) job = null; },
    // anything within a cell of the point?
    at(x, y, z) { for (const o of done.values()) { if (!o.ok || x < o.box.min.x - 1 || x > o.box.max.x + 1 || z < o.box.min.z - 1 || z > o.box.max.z + 1) continue; const X = Math.round(x / CELL), Y = Math.floor((y - o.y) / CELL), Z = Math.round(z / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (o.set.has(key(X + i, Y + k, Z + j))) return true; } return false; } };
}
export function clear(S, cam, face, him) {
  const G = cells(S), grid = who => { G.step(); a.setFromMatrixPosition(cam.matrixWorld); b.set(who.pos.x, who.y + 1.1, who.pos.z).sub(a); const l = b.length(); hid = false; for (const u of [.4, 1.2, 2, 2.8, 3.6, 4.4]) if (u < l - 1.3 && G.at(a.x + b.x / l * u, a.y + b.y / l * u, a.z + b.z / l * u)) { hid = true; return true; } return false; }; let hid = false, deep = 0;
  const ball = new T.Sphere(), a = new T.Vector3(), b = new T.Vector3(), v = new T.Vector3(), seg = new T.Line3(), lent = [], F = new T.Frustum(), M = new T.Matrix4(); let k = 0, on = false, P = null, list = [], wait = 0, did = false, thins = null, tw = 0; const size = new T.Vector2();
  // whoever is alive, and what he carries
  const spared = () => { const s = new Set([S.man, him, window.ARMROOT, S.sack?.root]); for (const f of S.foes || []) { const r = f.root || f.A?.root; if (r) s.add(r); } for (const h of S.hunts || []) if (h.A?.root) s.add(h.A.root); for (const B of S.scene.userData.folk || []) if (B.root) s.add(B.root); return s; };
  const gather = () => { const no = spared(); list = []; (function go(o) { if (no.has(o) || o.userData.alive || o.userData.ground || !o.visible) return; if (o.isMesh && (!o.isSkinnedMesh || o.userData.packed) && o.layers.mask && !Array.isArray(o.material)) list.push(o); for (const c of o.children) go(c); })(S.scene); };
  const reach = m => { let s = m.boundingSphere; if (!s) { const g = m.geometry; if (m.userData.packed || !m.frustumCulled) return true; if (!g.boundingSphere) g.computeBoundingSphere(); s = g.boundingSphere; } if (!s || !isFinite(s.radius) || s.radius <= 0) return true; ball.copy(s).applyMatrix4(m.matrixWorld); seg.closestPointToPoint(ball.center, true, v); return v.distanceTo(ball.center) < ball.radius + 1.4; };
  const before = S.scene.onBeforeRender, after = S.scene.onAfterRender;
  S.scene.onBeforeRender = function (r, s, c, t) { before.call(this, r, s, c, t); if (c !== cam || !P || !on || t) return; if (--wait <= 0) { gather(); wait = 12; }
    r.getDrawingBufferSize(size); const e = cam.projectionMatrix.elements, W = 1 / e[0], H = 1 / e[5]; V.uCw.value.copy(cam.matrixWorld); face?.(V.uCn.value, V.uCo.value); V.uCs.value.set(2 / size.x, 2 / size.y, W, H); a.set(P.pos.x, P.y + .92, P.pos.z).applyMatrix4(cam.matrixWorldInverse); const D = Math.max(.6, -a.z), px = size.y * .5 / H / D; V.uCb.value.set((a.x / D / W + 1) * .5 * size.x, (a.y / D / H + 1) * .5 * size.y, WIN.x * px, WIN.y * px); V.uCb2.value.set(P.pos.y, r.getPixelRatio(), CAM.small?.box?.top ? CAM.small.box.top + .3 : 99); const w0 = Math.min(NEAR.most, Math.max(NEAR.least, D * NEAR.whole)), w = w0 + Math.max(0, D - WIN.gap - w0) * deep; did = false; V.uCd.value.set(Math.max(.3, D - WIN.gap), w * (NEAR.gone / NEAR.whole + .3 * deep), Math.min(w, Math.max(.3, D - WIN.gap)), k);
    a.setFromMatrixPosition(cam.matrixWorld); b.set(P.pos.x, P.y + 1, P.pos.z); seg.set(a, b); for (const m of list) { if (!m.layers.mask || !m.visible) continue; const h = holed(m.material); if (!h || !reach(m)) continue; lent.push(m, m.material); m.material = h; did = true; } };
  S.scene.onAfterRender = function (r, s, c, t) { while (lent.length) { const x = lent.pop(); lent.pop().material = x; } after.call(this, r, s, c, t); };
  // every frame: is anything there at all? covered = how much of him is hidden (0..1, eased by the caller); lens = something solid close to it
  // did: the paint of something was exchanged for the last picture. The firs of the horizon are flat, have no stops and stand far out: asked by themselves (userData.thin = how far out they stand, horizon.js)
  const far = dt => { if ((tw -= dt) > 0) return near6; tw = .15; if (!thins) { thins = []; S.scene.traverse(o => { if (o.userData.thin) thins.push(o); }); } near6 = thins.some(o => { o.worldToLocal(a.setFromMatrixPosition(cam.matrixWorld)); return a.z < 6 - o.userData.thin && a.z > -60; }); return near6; }; let near6 = false;
  return { get on() { return on; }, get did() { return did; }, get k() { return k; }, step(who, covered, lens, dt, room) { P = who; /* a place's first shot (title/first.js): no holes */ if (NEAR.off) { k = deep = 0; on = did = hid = false; return; } { const g = grid(who), f = far(dt); lens = lens || g || f; if (hid && !room) covered = 1; deep += ((hid && !room ? 1 : 0) - deep) * (1 - Math.exp(-WIN.by * dt)); if (deep < .02 && !hid) deep = 0; } k += (covered - k) * (1 - Math.exp(-WIN.by * dt)); if (k < .02 && !covered) k = 0; on = k > 0 || deep > 0 || lens; if (!on) { wait = 0; did = false; } } };
}
