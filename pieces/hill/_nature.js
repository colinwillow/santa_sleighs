// THE HILL'S NATURE KIT: one painted material for everything outdoors, a builder, pines that drop their snow, rocks, drifts, dead trees, debris.
// Used by every piece in pieces/hill/; other workers can place the props from hill/pine, hill/rock ... or import Grove / Nat from here. Notes: docs/areas/hill.md
import { THREE, rng, clamp } from '../_kit/kit.js';
export const L = { snow: 0, ice: 1, rock: 2, bark: 3, needles: 4, planks: 5, metal: 6, paint: 7 };
const V3 = THREE.Vector3, TAU = Math.PI * 2;

/* ---- the painted surfaces: eight seamless tiles in ONE array texture, so any mix of them is one draw */
let artP = null; const uA = { value: null };
export function art() { return artP ??= (async () => {
  const names = Object.keys(L), N = globalThis.JAX?.MEMSAFE?.low ? 256 : 512, px = new Uint8Array(N * N * 4 * names.length), cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true });
  const im = await Promise.all(names.map(n => new Promise((k, no) => { const i = new Image(); i.onload = () => k(i); i.onerror = () => no(new Error('no tile ' + n)); i.src = new URL(`./_art/${n}.webp`, import.meta.url).href; })));
  im.forEach((i, k) => { cx.setTransform(1, 0, 0, -1, 0, N); cx.drawImage(i, 0, 0, N, N); px.set(cx.getImageData(0, 0, N, N).data, k * N * N * 4); });
  const t = new THREE.DataArrayTexture(px, N, N, names.length); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; uA.value = t; return t; })(); }

/* ---- the material. World = one per piece: its light pools (4), its glow channels (4), its clock, its place in the world */
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const VH = `attribute vec3 aC; attribute vec4 aM; attribute vec4 aN; uniform mat4 uInv; uniform float uT;
varying vec3 vC; varying vec2 vU; varying vec3 vP; varying vec3 vWN; varying float vLay; varying float vSn; varying float vGl; uniform vec4 uG;
#ifdef PINE
attribute vec4 aK; attribute vec4 aI; attribute vec2 aJ;
#endif
#ifdef BITS
attribute vec3 aTint; attribute float aLay;
#endif
`;
const PINE = `
#ifdef PINE
 { float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z, y = max(position.y, 0.); vec2 lean = vec2(sin(uT * 1.1 + ph), cos(uT * .8 + ph)) * .0016 * y * y + aJ * y * y * .02;
   if (aK.w > 0.) { float d = abs(aK.y - aI.y), first = step(aK.w, .62) + step(d, 1.6), t = (first > .5 ? aI.x : aI.z) - (aK.y < aI.y ? (aI.y - aK.y) * .07 : d * .13) - aK.w * .16;
     if (t > 0.) { vec3 rel = transformed - aK.xyz; vec2 o = normalize(aK.xz + 1e-4); float sl = min(t, .22), fl = max(t - .22, 0.), fall = 5. * fl * fl + sl * sl * 5.;
       vec3 c = aK.xyz; c.xz += o * (sl * sl * 9. + fl * .9 * step(fall, c.y)); float land = clamp((fall - c.y) * 2.5, 0., 1.); c.y = max(c.y - fall, .04);
       float a = fl * 5. * (aK.w - .4) * (1. - land); rel.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * rel.yz; rel *= mix(vec3(1.), vec3(1.25, .38, 1.25), land); transformed = c + rel; transformed.y -= max(t - 5., 0.) * .12; if (aI.w > .5 && land > .5) transformed = aK.xyz * 0.; lean *= 1. - step(.22, t); } }
   transformed.xz += lean; }
#endif
#ifdef SMOKE
 { float y = position.y; transformed.x += (sin(y * 1.7 - uT * 1.3) * .22 + sin(y * 3.4 - uT * 2.1) * .07) * min(y, 2.5) + y * .16; transformed.z += cos(y * 1.3 - uT * 1.1) * .13 * y; transformed.xz += position.xz * .5 * sin(y * 4. - uT * 2.); }
#endif
`;
const VP = `
 { vec4 hw = vec4(transformed, 1.);
#ifdef USE_INSTANCING
 hw = instanceMatrix * hw;
#endif
 vP = (uInv * modelMatrix * hw).xyz; vC = pow(aC, vec3(2.2)); vU = uv; vLay = aM.x; vSn = aM.y / 255.; float ch = aM.z; vGl = aM.w / 40. * (ch < .5 ? 0. : ch < 1.5 ? uG.x : ch < 2.5 ? uG.y : ch < 3.5 ? uG.z : uG.w);
#ifdef BITS
 vC = pow(aTint, vec3(2.2)); vLay = floor(aLay); vSn = 0.; vGl = fract(aLay) * 4.;
#endif
 }
`;
const FH = `precision highp sampler2DArray; uniform sampler2DArray uA; uniform vec4 uP[4]; uniform vec3 uPc[4]; uniform float uWet; uniform float uT;
varying vec3 vC; varying vec2 vU; varying vec3 vP; varying vec3 vWN; varying float vLay; varying float vSn; varying float vGl;
float gLum; vec3 streak = vec3(0.), warmth = vec3(0.);
#if defined(ICE) || defined(WATER)
#define NDL(n, d) 1.
#else
#define NDL(n, d) (.3 + .7 * max(dot(n, d), 0.))
#endif
vec3 pools(vec3 n) { vec3 e = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uP[i].xyz - vP; float l = length(d), a = 1. - l / max(uP[i].w, .001); if (a > 0.) { a = a * NDL(n, d / l) + (gLum - .6) * .12; e += uPc[i] * (smoothstep(.02, .07, a) * .16 + smoothstep(.2, .25, a) * .26 + smoothstep(.42, .47, a) * .5 + smoothstep(.68, .73, a) * .8); } } return e; }
`;
/* ice and open water: see-through, a drift of snow here and there, frosty rims (vSn), the warm window's streak (pool 0) lying on it towards the eye */
const SHEET = `
#if defined(ICE) || defined(WATER)
 { vec2 q = vP.xz; vec3 eye = (uInv * vec4(cameraPosition, 1.)).xyz, I = normalize(vP - eye); float fr = pow(1. - abs(I.y), 3.);
#ifdef ICE
 { vec2 hq = q - uHole.xy; float ha = atan(hq.y, hq.x); if (length(hq) < uHole.z * (1. + .09 * sin(ha * 5.) + .05 * sin(ha * 11. + 1.))) discard; }
 vec3 it = texture(uA, vec3(q * .16 + .1, 1.)).rgb; float g0 = texture(uA, vec3(q * .035 + vec2(.31, .1), 0.)).r, g1 = texture(uA, vec3(q.yx * .13, 0.)).r, dr = smoothstep(.0, .09, (g0 - .745) * 1.6 + (g1 - .7) * .28 + vC.g - .5);
 vec3 sn = texture(uA, vec3(q * .33, 0.)).rgb; float line = smoothstep(.2, .5, it.g), rim = smoothstep(.62, 1.05, vSn * .72 + g1 * .42); gLum = .3 + it.g; dr *= step(.5, normalize(vWN).y);
 diffuseColor.rgb = mix(mix(it * vec3(.72, .95, 1.), vec3(.62, .8, .95), rim), sn, dr); warmth = pools(vec3(0., 1., 0.)); { float w = clamp(max(warmth.r, warmth.g) * .9, 0., 1.); diffuseColor.rgb *= 1. - w * .8; warmth *= .35 + line * .7 + rim * .5 + gLum * .3; diffuseColor.a = 0.; } diffuseColor.a = mix(clamp(.27 + line * .4 + rim * .55 + fr * .22, 0., .96), 1., dr); warmth *= .22;
#else
 float r0 = texture(uA, vec3(q * .12 + vec2(uT * .012, -uT * .02), 0.)).r, r1 = texture(uA, vec3(q.yx * .17 - uT * .017, 0.)).r, dr = 0.; gLum = .3 + (r0 + r1 - 1.3) * 1.4; float rp = smoothstep(.02, .05, r0 - r1 + .02) * smoothstep(.12, .08, r0 - r1 + .02);
 diffuseColor.rgb = mix(vec3(.012, .06, .1), vec3(.2, .36, .5), rp * .8); warmth = pools(vec3(0., 1., 0.)) * (.75 + rp) * vec3(1.15, .5, .3); diffuseColor.rgb *= 1. - .9 * clamp(warmth.r, 0., 1.); diffuseColor.a = .3 + fr * .4 + rp * .35;
#endif
 vec3 nn = normalize(vec3((gLum - .5) * .05, 1., (gLum - .45) * .07)), rr = reflect(I, nn), wd = normalize(uP[0].xyz - vP); float al = dot(normalize(rr.xz), normalize(wd.xz)); streak = uPc[0] * smoothstep(.9915, .9985, al + (gLum - .5) * .004) * smoothstep(.42, .05, abs(rr.y - wd.y)) * (1. - dr) * .55; }
#endif
`;
export class World {
  constructor() { this.u = { uA, uT: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uG: { value: new THREE.Vector4(1, 1, 1, 1) }, uP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, .001)) }, uPc: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) }, uWet: { value: 0 }, uHole: { value: new THREE.Vector4(0, 0, -1, 0) }, uInk: { value: .035 } }; this.m = new Map(); }
  pool(i, x, y, z, r, hex, k = 1) { this.u.uP.value[i].set(x, y, z, r); this.u.uPc.value[i].set(hex).multiplyScalar(k); }
  /* light for whoever walks in (as INTERIORS does): `const undo = piece.light(model)`, undo() when they leave. Uses this place's own live lamps, so a flicker or a moving lantern reaches them too */
  light(root, fill = .3) { return obj => { root.updateWorldMatrix(true, false); this.u.uInv.value.copy(root.matrixWorld).invert(); const done = [], u = this.u;
    obj.traverse(o => { if (!o.isMesh || o.name === 'ink') return; for (const m of [].concat(o.material)) { if (!(m.isMeshStandardMaterial || m.isMeshToonMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) || done.some(d => d.m === m)) continue; const was = m.onBeforeCompile, key = m.customProgramCacheKey; done.push({ m, was, key });
      m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.uniforms.hInv = u.uInv; s.uniforms.hP = u.uP; s.uniforms.hC = u.uPc;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 hInv; varying vec3 vHp;').replace('#include <project_vertex>', '#include <project_vertex>\nvHp = (hInv * modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 hInv; uniform vec4 hP[4]; uniform vec3 hC[4]; varying vec3 vHp;').replace('#include <opaque_fragment>', `{ vec3 hn = normalize(mat3(hInv) * inverseTransformDirection(normal, viewMatrix)), li = mix(vec3(.3, .28, .5), vec3(.62, .62, .9), hn.y * .5 + .5) * ${fill.toFixed(2)}, near = vec3(0.);
          for (int i = 0; i < 4; i++) { vec3 q = hP[i].xyz - vHp; float l = length(q), a = clamp(1. - l / max(hP[i].w, .001), 0., 1.); a = smoothstep(0., .8, a); li += hC[i] * a * clamp(dot(hn, q / max(l, .01)) * .65 + .35, 0., 1.) * .8; near += hC[i] * a; }
          float fr = smoothstep(.55, .85, 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.)); outgoingLight += diffuseColor.rgb * li + (diffuseColor.rgb * .5 + .12) * fr * (near * .36 + vec3(.2, .24, .42)); }
        #include <opaque_fragment>`); };
      m.customProgramCacheKey = function () { return key.call(this) + '|hill' + fill; }; m.needsUpdate = true; } });
    return () => { for (const { m, was, key } of done) { m.onBeforeCompile = was; m.customProgramCacheKey = key; m.needsUpdate = true; } }; }; }
  tick(dt, root) { this.u.uT.value += dt; root.updateWorldMatrix(true, false); this.u.uInv.value.copy(root.matrixWorld).invert(); }
  patch(m, defs, ink) { const key = 'hill' + Object.keys(defs).join() + (ink ? 'I' : ''); m.defines = { ...(m.defines || {}), ...defs };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VH + (ink ? 'uniform float uInk;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PINE + (ink ? ' transformed += aN.xyz * aN.w * uInk;' : '')).replace('#include <project_vertex>', '#include <project_vertex>\n' + VP + (ink ? '' : '\n vWN = inverseTransformDirection(transformedNormal, viewMatrix);\n#ifdef LOCAL\n vWN = mat3(uInv) * vWN;\n#endif\n'));
      if (ink) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet; varying vec3 vP;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (uWet > .5 && vP.y < -.3) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.004, .022, .04), clamp(-vP.y * .5, 0., .9));'); return; }
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; uniform vec4 uHole;\n' + FH).replace('#include <map_fragment>', `
 { vec3 t = texture(uA, vec3(vU, floor(vLay + .5))).rgb; gLum = dot(t, vec3(.34)); diffuseColor.rgb = t * vC; if (vSn > .02) { vec3 sn = texture(uA, vec3(vP.xz * .33 + vP.y * .1, 0.)).rgb; if (vSn > .9) sn = mix(sn, texture(uA, vec3(vP.zx * .083 + .2, 0.)).rgb, .55); float k = smoothstep(0., .07, normalize(vWN).y - 1.12 + vSn * .62 + (sn.r - .66) * .55); diffuseColor.rgb = mix(diffuseColor.rgb, sn, k); } }
${SHEET}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined(ICE) || defined(WATER)\n totalEmissiveRadiance += diffuseColor.rgb * .16 + warmth + streak;\n#else\n totalEmissiveRadiance += diffuseColor.rgb * (.16 + pools(normalize(vWN)));\n#endif')
        .replace('#include <opaque_fragment>', ` if (vGl > .001) outgoingLight = vC * vGl * (.75 + .5 * gLum);
#ifdef FISH
 if (uWet > .5 && vP.y < -.12 && vGl < .001) { float up = normalize(vWN).y; outgoingLight = diffuseColor.rgb * mix(vec3(.05, .09, .13), vec3(.62, .4, .2), smoothstep(.25, .85, up)) * mix(1., .5, clamp(-vP.y / 2.9, 0., 1.)); }
#else
 if (uWet > .5 && vP.y < -.12) { float dw = clamp(-vP.y / 2.9, 0., 1.), gw = clamp(1. - length(vP.xz - uP[1].xz) / (uP[1].w * 1.25), 0., 1.); gw = (smoothstep(0., .12, gw) * .2 + smoothstep(.3, .42, gw) * .35 + smoothstep(.58, .7, gw) * .6) * uPc[1].r; outgoingLight = mix(outgoingLight, vec3(.006, .05, .075) * (1. - .85 * min(gw, 1.)) + vec3(1., .36, .04) * gw, vGl > .001 ? .08 : dw * dw * (.08 + .88 * dw)); }
#endif
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => key; return m; }
  mat(defs = {}, side = THREE.FrontSide) { const k = Object.keys(defs).join() + side; if (!this.m.has(k)) this.m.set(k, this.patch(new THREE.MeshToonMaterial({ gradientMap: RAMP, side, transparent: !!(defs.ICE || defs.WATER) }), defs)); return this.m.get(k); }
  ink(defs = {}) { const k = 'ink' + Object.keys(defs).join(); if (!this.m.has(k)) this.m.set(k, this.patch(new THREE.MeshBasicMaterial({ color: 0x0d0b18, side: THREE.BackSide }), defs, true)); return this.m.get(k); }
  dispose() { for (const m of this.m.values()) m.dispose(); } }

/* ---- the builder: like the kit's Build, but every part names its painted surface. o: { l: layer, c: tint, tile: metres per tile, snow: 0..1, ink: 0..1, glow: [channel 1..4, strength], bone, at, rot, scale, uv: 'box' | 'keep', flat, shade: (x, y, z) => 0..1 } */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _col = new THREE.Color();
export class Nat {
  constructor() { this.parts = []; this.n = 0; this.bones = []; this.base = null; }
  bone(name, at = [0, 0, 0], parent = -1) { this.bones.push({ name, at, parent }); return this.bones.length - 1; }
  add(geo, o = {}) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); const s = o.scale === undefined ? [1, 1, 1] : Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale], tile = o.tile ?? 2.4;
    if (o.flat) g.computeVertexNormals(); const P0 = g.attributes.position; let bx = null; if (o.uv !== 'keep') bx = P0.clone();
    if (bx) for (let i = 0; i < bx.count; i++) bx.setXYZ(i, bx.getX(i) * s[0], bx.getY(i) * s[1], bx.getZ(i) * s[2]);
    const uv = new Float32Array(P0.count * 2), sh = o.off ?? (this.parts.length * .37) % 1;
    if (bx) { const a = new V3(), b = new V3(), c = new V3(); for (let i = 0; i < bx.count; i += 3) { a.fromBufferAttribute(bx, i); b.fromBufferAttribute(bx, i + 1); c.fromBufferAttribute(bx, i + 2); const nn = b.clone().sub(a).cross(c.clone().sub(a)), ax = Math.abs(nn.x), ay = Math.abs(nn.y), az = Math.abs(nn.z);
      [a, b, c].forEach((p, k) => { let u, v; if (ay >= ax && ay >= az) { u = p.x; v = p.z; } else if (ax > az) { u = p.z; v = p.y; } else { u = p.x; v = p.y; } if (o.turn) [u, v] = [v, u]; uv[(i + k) * 2] = u / tile + sh; uv[(i + k) * 2 + 1] = v / tile + sh * 1.7; }); } }
    else if (g.attributes.uv) uv.set(g.attributes.uv.array);
    _m.compose(new V3(...(o.at ?? [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot ?? [0, 0, 0]))), new V3(...s)); if (o.m) _m.premultiply(o.m); g.applyMatrix4(_m); if (_m.determinant() < 0) { const p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const [A, sz] of [[p.array, 3], [nn.array, 3], [uv, 2]]) for (let k = 0; k < sz; k++) { const j = i * sz + sz + k, h = j + sz, t = A[j]; A[j] = A[h]; A[h] = t; } }
    _col.set(o.c ?? 0xffffff).convertLinearToSRGB(); const n = P0.count, col = new Uint8Array(n * 4), P = g.attributes.position; for (let i = 0; i < n; i++) { const k = o.shade ? o.shade(P.getX(i), P.getY(i), P.getZ(i)) : 1; col[i * 4] = clamp(_col.r * k) * 255; col[i * 4 + 1] = clamp(_col.g * k) * 255; col[i * 4 + 2] = clamp(_col.b * k) * 255; }
    this.parts.push({ p: P.array, n: g.attributes.normal.array, uv, col, count: n, M: [o.l ?? L.paint, (o.snow ?? 0) * 255, o.glow ? o.glow[0] : 0, o.glow ? o.glow[1] * 40 : 0], ink: (o.ink ?? 1), bone: o.bone ?? 0, k: o.k ?? null }); this.n += n; return this; }
  box(w, h, d, o = {}) { return this.add(chamfer(w, h, d, o.bevel ?? Math.min(w, h, d) * .14), { turn: false, ...o }); }
  cyl(r0, r1, h, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 9, o.rows ?? 1, !!o.open), o); }
  ball(r, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 9, o.rows ?? 6), o); }
  ring(r, t, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.rows ?? 5, o.seg ?? 14, o.arc ?? TAU), o); }
  lathe(pts, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg ?? 12), o); }
  limb(pts, o = {}) { return this.add(limb(pts, o.sides ?? 5), { uv: 'keep', ...o }); }
  geo() { const N = this.n, p = new Float32Array(N * 3), n = new Int8Array(N * 4), uv = new Float32Array(N * 2), c = new Uint8Array(N * 4), M = new Uint8Array(N * 4), A = new Int8Array(N * 4), ink = new Float32Array(N), K = this.parts.some(x => x.k) ? new Float32Array(N * 4) : null, si = this.bones.length ? new Uint8Array(N * 4) : null, sw = si ? new Uint8Array(N * 4) : null; let at = 0;
    for (const q of this.parts) { p.set(q.p, at * 3); uv.set(q.uv, at * 2); c.set(q.col, at * 4); for (let i = 0; i < q.count; i++) { const j = at + i; n[j * 4] = q.n[i * 3] * 127; n[j * 4 + 1] = q.n[i * 3 + 1] * 127; n[j * 4 + 2] = q.n[i * 3 + 2] * 127; M.set(q.M, j * 4); ink[j] = q.ink; if (K && q.k) K.set(q.k, j * 4); if (si) { si[j * 4] = q.bone; sw[j * 4] = 255; } } at += q.count; }
    weld(p, n, ink, A); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); g.setAttribute('aN', new THREE.BufferAttribute(A, 4, true));
    if (K) g.setAttribute('aK', new THREE.BufferAttribute(K, 4)); if (si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); } g.computeBoundingSphere(); g.computeBoundingBox(); this.parts = []; return g; }
  /* one draw (two with ink). With bones: a rigid SkinnedMesh, mesh.b.name = the bone */
  mesh(W, { ink = true, shadow = true, side, defs = {}, geo = this.geo() } = {}) { let m; if (this.bones.length) { m = new THREE.SkinnedMesh(geo, W.mat(defs, side)); const B = this.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; o.position.set(...b.at); return o; }); m.b = {}; this.bones.forEach((b, i) => { m.b[b.name] = B[i]; if (b.parent >= 0) { B[b.parent].add(B[i]); const q = this.bones[b.parent].at; B[i].position.set(b.at[0] - q[0], b.at[1] - q[1], b.at[2] - q[2]); } else m.add(B[i]); }); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.frustumCulled = false; if (ink) { const k = new THREE.SkinnedMesh(geo, W.ink()); k.bind(m.skeleton, m.bindMatrix); k.frustumCulled = false; k.name = 'ink'; k.raycast = () => {}; m.add(k); } }
    else { m = new THREE.Mesh(geo, W.mat(defs, side)); if (ink) { const k = new THREE.Mesh(geo, W.ink()); k.name = 'ink'; k.raycast = () => {}; m.add(k); } }
    m.castShadow = m.receiveShadow = shadow; return m; } }
/* welded normals for the ink line, on a number hash (no strings: 100k points in a blink) */
function weld(p, n, ink, out) { const N = ink.length, S = 1 << Math.ceil(Math.log2(N * 2 + 2)), key = new Int32Array(S).fill(-1), own = new Int32Array(N), sum = new Float32Array(N * 3), R = v => Math.round(v * 500);
  for (let i = 0; i < N; i++) { const x = R(p[i * 3]), y = R(p[i * 3 + 1]), z = R(p[i * 3 + 2]); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (S - 1); for (;;) { const j = key[h]; if (j < 0) { key[h] = i; own[i] = i; break; } if (R(p[j * 3]) === x && R(p[j * 3 + 1]) === y && R(p[j * 3 + 2]) === z) { own[i] = j; break; } h = (h + 1) & (S - 1); } const o = own[i] * 3; sum[o] += n[i * 4]; sum[o + 1] += n[i * 4 + 1]; sum[o + 2] += n[i * 4 + 2]; }
  for (let i = 0; i < N; i++) { const o = own[i] * 3, l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]) || 1; for (let k = 0; k < 3; k++) out[i * 4 + k] = sum[o + k] / l * 127; out[i * 4 + 3] = ink[i] * 127; } }

/* ---- shapes */
const tri = (pos, a, b, c) => pos.push(...a, ...b, ...c);
export function geoOf(pos, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
/* a convex body = planes [nx, ny, nz, d] (inside: n.p <= d), cut exactly: crisp facets, few triangles */
export function hull(planes, S = 60) { const pos = [];
  for (let i = 0; i < planes.length; i++) { const [a, b, c, d] = planes[i], n = new V3(a, b, c), u = Math.abs(b) < .9 ? new V3(0, 1, 0).cross(n).normalize() : new V3(1, 0, 0).cross(n).normalize(), v = n.clone().cross(u), o = n.clone().multiplyScalar(d); let P = [[-S, -S], [S, -S], [S, S], [-S, S]].map(([x, y]) => o.clone().addScaledVector(u, x).addScaledVector(v, y));
    for (let j = 0; j < planes.length && P.length; j++) { if (j === i) continue; const q = planes[j], D = p => p.x * q[0] + p.y * q[1] + p.z * q[2] - q[3], R = []; for (let k = 0; k < P.length; k++) { const A = P[k], B = P[(k + 1) % P.length], da = D(A), db = D(B); if (da <= 1e-6) R.push(A); if ((da < -1e-6 && db > 1e-6) || (da > 1e-6 && db < -1e-6)) R.push(A.clone().lerp(B, da / (da - db))); } P = R; }
    for (let k = 1; k + 1 < P.length; k++) tri(pos, P[0].toArray(), P[k].toArray(), P[k + 1].toArray()); }
  return geoOf(pos); }
export function chamfer(w, h, d, b) { const p = [], k = Math.SQRT1_2; for (const s of [1, -1]) p.push([s, 0, 0, w / 2], [0, s, 0, h / 2], [0, 0, s, d / 2]); if (b > 0) for (const s of [1, -1]) for (const t of [1, -1]) p.push([s * k, t * k, 0, (w / 2 + h / 2 - b) * k], [s * k, 0, t * k, (w / 2 + d / 2 - b) * k], [0, s * k, t * k, (h / 2 + d / 2 - b) * k]); return hull(p, w + h + d); }
/* a tapering crooked limb through points [x, y, z, r] */
export function limb(pts, sides = 5) { const P = pts.map(p => new V3(p[0], p[1], p[2])), R = [], pos = [], uv = [], nor = []; let up = new V3(.13, .2, 1).normalize(), len = 0;
  P.forEach((p, i) => { const t = (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize(); const a = up.clone().addScaledVector(t, -up.dot(t)).normalize(), b = t.clone().cross(a); up = a; if (i) len += p.distanceTo(P[i - 1]); R.push({ r: [...Array(sides + 1)].map((_, k) => { const w = k / sides * TAU, d = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); return [p.clone().addScaledVector(d, pts[i][3]).toArray(), d.toArray()]; }), v: len }); });
  const rep = Math.max(1, Math.round(pts[0][3] * TAU / 1.4)); for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < sides; k++) { const A = R[i], B = R[i + 1], q = [[A.r[k], k, A.v], [A.r[k + 1], k + 1, A.v], [B.r[k + 1], k + 1, B.v], [A.r[k], k, A.v], [B.r[k + 1], k + 1, B.v], [B.r[k], k, B.v]]; for (const [x, kk, v] of q) { pos.push(...x[0]); nor.push(...x[1]); uv.push(kk / sides * rep, v / 1.8); } }
  const g = geoOf(pos, uv); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }

/* ---- rocks: a chiselled block with a slab of snow on its shoulders. size = [w, h, d] */
export function rock(b, { at = [0, 0, 0], size = [1.6, 1.2, 1.3], seed = 1, yaw = 0, cap = .2, lean = .12, c = 0xb9b0c8, cuts = 9, bone } = {}) { const r = rng(seed * 977 + 5), P = [], [w, h, d] = size; P.push([0, -1, 0, h * .12]);
  const push = (x, y, z, k) => { const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; P.push([x, y, z, k * Math.sqrt((x * w / 2) ** 2 + (y * h) ** 2 * .82 + (z * d / 2) ** 2)]); };
  for (let i = 0; i < 7; i++) { const a = (i + r() * .6) / 7 * TAU; push(Math.cos(a), lean + r() * (i % 3 ? .18 : .4), Math.sin(a), .8 + r() * .2); } push((r() - .5) * .45, 1, (r() - .5) * .45, .92); for (let i = 0; i < cuts - 6; i++) { const a = r() * TAU; push(Math.cos(a), .8 + r() * .5, Math.sin(a), .92 + r() * .1); }
  b.add(hull(P, 40), { l: L.rock, c, tile: 3.1, snow: .74, at, rot: [0, yaw, 0], ink: 1, bone, shade: (x, y) => .55 + .5 * clamp((y - at[1]) / (h * .7)) });
  if (cap) { const Q = P.slice(1).map(p => [p[0], p[1], p[2], p[3] + (p[1] > .55 ? cap : .05 + cap * .12)]); const a0 = r() * TAU; for (let i = 0; i < 4; i++) { const a = a0 + i * 1.57, l = Math.hypot(.2, 1); const tl = .14 + r() * .24, l2 = Math.hypot(tl, 1); Q.push([Math.cos(a) * tl / l2, -1 / l2, Math.sin(a) * tl / l2, -h * (.62 + r() * .16) / l2]); } b.add(soften(hull(Q, 40), .55), { l: L.snow, tile: 2.6, at, rot: [0, yaw, 0], bone, ink: .7 }); }
  return b; }
/* normals pulled towards smooth: snow is round, rock is not */
export function soften(g, k) { const p = g.attributes.position, n = g.attributes.normal, S = new Map(), key = i => `${Math.round(p.getX(i) * 200)},${Math.round(p.getY(i) * 200)},${Math.round(p.getZ(i) * 200)}`; for (let i = 0; i < p.count; i++) { const v = S.get(key(i)) || new V3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); S.set(key(i), v); } const t = new V3(); for (let i = 0; i < p.count; i++) { t.copy(S.get(key(i))).normalize().multiplyScalar(k); t.x += n.getX(i) * (1 - k); t.y += n.getY(i) * (1 - k); t.z += n.getZ(i) * (1 - k); t.normalize(); n.setXYZ(i, t.x, t.y, t.z); } return g; }
/* a drift: a wind-shaped heap, steep on the lee side. size = [w, h, d] */
export function drift(b, { at = [0, 0, 0], size = [2.4, .6, 1.5], seed = 1, yaw = 0, bone } = {}) { const r = rng(seed * 31 + 9), nx = 9, nz = 7, pos = [], [w, h, d] = size, a1 = r() * 6, a2 = r() * 6, crest = .15 + r() * .2, Y = (u, v) => { const e = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v), s = v - crest * Math.cos(u * 2 + a2) * .8; return h * (Math.pow(e, 1.25) * (.72 + .28 * Math.sin(u * 3.2 + a1)) * (s > 0 ? 1 - .45 * s : 1 + .18 * s)) - .05; }, p = (i, j) => { const a = i / nx * 2 - 1, c = j / nz * 2 - 1, u = a * Math.sqrt(1 - c * c * .42), v = c * Math.sqrt(1 - a * a * .42); return [u * w / 2, Y(u, v), v * d / 2]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { tri(pos, p(i, j), p(i, j + 1), p(i + 1, j + 1)); tri(pos, p(i, j), p(i + 1, j + 1), p(i + 1, j)); } b.add(soften(geoOf(pos), 1), { l: L.snow, tile: 2.6, at, rot: [0, yaw, 0], ink: 0, bone }); return b; }
/* a dead tree: crooked limbs, snow lying along them. lean = [x, z] metres the crown hangs over */
export function deadTree(b, { at = [0, 0, 0], h = 5, seed = 1, lean = [1.2, 0], r0 = .34, forks = 3, bone, c = 0xd2bccb, snow = .8, tips = 3 } = {}) { const r = rng(seed * 71 + 3), O = { l: L.bark, c, snow, bone, at };
  const grow = (p, dir, len, rad, lvl) => { const n = lvl > 1 ? 4 : 3, pts = [[p.x, p.y, p.z, rad]], q = p.clone(), v = dir.clone(); for (let i = 1; i <= n; i++) { v.x += (r() - .5) * .95; v.z += (r() - .5) * .95; v.y += (r() - .42) * .45; v.normalize(); q.addScaledVector(v, len / n); pts.push([q.x, q.y, q.z, rad * (1 - i / n * (lvl ? .72 : .97)) + .008]);
      if (lvl && i >= (lvl === 3 ? 2 : 1)) for (let k = 0; k < (i === n ? 2 : (r() < .75 ? 1 : 0)); k++) { const a = r() * TAU, w = new V3(Math.cos(a) * 1.5, r() * .55 - .05, Math.sin(a) * 1.5).addScaledVector(v, .55).normalize(); grow(q.clone(), w, len * (.55 + r() * .2), pts[i][3] * .78, lvl - 1); } }
    b.limb(pts, { ...O, sides: lvl === 3 ? 7 : lvl === 2 ? 5 : 4, ink: lvl > 1 ? 1 : .6 }); };
  grow(new V3(0, -.2, 0), new V3(lean[0], h * .8, lean[1]).normalize(), h * .62, r0, Math.min(3, forks)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); b.limb([[0, r0 * 1.5, 0, r0 * .7], [Math.cos(a) * r0 * 1.1, r0 * .75, Math.sin(a) * r0 * 1.1, r0 * .5], [Math.cos(a + .3) * r0 * 2.2, r0 * .15, Math.sin(a + .3) * r0 * 2.2, r0 * .26], [Math.cos(a) * r0 * 3.4, -.12, Math.sin(a) * r0 * 3.4, .03]], { ...O, sides: 4 }); } return b; }
/* a small bush of red berries, straight out of the snow */
export function berries(b, { at = [0, 0, 0], h = .8, seed = 1, n = 5, bone } = {}) { const r = rng(seed * 13 + 1); for (let i = 0; i < n; i++) { const a = r() * TAU, s = h * (.7 + r() * .5), x = Math.cos(a), z = Math.sin(a), e = [x * s * .55, s, z * s * .55]; b.limb([[0, -.05, 0, .022], [x * s * .2, s * .5, z * s * .2, .016], [...e, .008]], { l: L.bark, c: 0x9a7f86, at, sides: 3, ink: .4, bone }); for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(.045 + r() * .02, 0), { l: L.paint, c: 0xd3222e, at: [at[0] + e[0] * (1 - k * .16) + (r() - .5) * .12, at[1] + e[1] * (1 - k * .14) + .03, at[2] + e[2] * (1 - k * .16) + (r() - .5) * .12], ink: .3, bone }); } return b; }

/* ---- PINES. kinds: TALL (8.6 m), BROAD (6 m), YOUNG (2.7 m), FAR (a cheap TALL for the back row) */
export const PINES = { TALL: { h: 8.6, r: 2.15, tiers: 7, n: 7, y0: 1.7, droop: .62, trunk: .27, hp: 7 }, BROAD: { h: 6, r: 2.35, tiers: 5, n: 8, y0: .8, droop: .5, trunk: .3, hp: 6 }, YOUNG: { h: 2.7, r: .95, tiers: 4, n: 6, y0: .35, droop: .36, trunk: .1, hp: 2 }, FARM: { h: 3.3, r: 1.24, tiers: 5, n: 6, y0: .34, droop: .5, trunk: .11, hp: 3, tag: true }, FAR: { h: 8.6, r: 2.1, tiers: 6, n: 5, y0: .9, droop: .62, trunk: .24, hp: 9 } };
export function pineGeo(kind, seed = 3, o = {}) { const K = PINES[kind], b = o.b || new Nat(), r = rng(seed * 101 + kind.length), far = kind === 'FAR'; if (!o.rib) b.limb([[0, -.3, 0, K.trunk * 1.25], [.04, K.h * .4, .02, K.trunk * .72], [0, K.h * .93, 0, .04]], { l: L.bark, c: 0xbfb0b8, sides: far ? 4 : 6 });
  for (let t = 0; t < K.tiers; t++) { const f = t / (K.tiers - 1), y = K.y0 + (K.h * .985 - K.y0) * Math.pow(f, .88) * .93 + K.h * .055, R = K.r * (1 - f * .8) * (.94 + r() * .12), n = Math.max(4, Math.round(K.n * (1 - f * .4))), a0 = r() * 3;
    for (let i = 0; i < n; i++) { const a = a0 + (i + (r() - .5) * .3) / n * TAU, RR = R * (.84 + r() * .3), w = R * Math.sin(Math.PI / n) * 1.3, dr = K.droop * R * (.8 + r() * .4), th = (.08 + .075 * R) * (.7 + r() * .6), ca = Math.cos(a), sa = Math.sin(a), y0 = y + (r() - .5) * .1 * R, at = (s, v, up) => [ca * s * RR - sa * v * w, y0 + .22 * R * (1 - s) - dr * s * s + up - Math.abs(v) * w * .42, sa * s * RR + ca * v * w];
      const bone = o.rib ? o.rib(t, a, y0 + .22 * R) : 0; if (K.tag && t === 1 && i === 1) { const q = at(.95, 0, -.2); b.box(.2, .3, .02, { l: L.paint, c: o.rib ? 0xb9ae9c : 0xc4303a, at: q, rot: [0, -a + 1.57, .12], ink: .3, bone }); if (!o.rib) b.box(.13, .05, .03, { l: L.paint, c: 0xffe2a0, at: q, rot: [0, -a + 1.57, .12], ink: 0, bone }); }
      const S = far ? [0, .6] : [0, .48, .8], W = far ? [.3, 1] : [.3, 1, .8], pos = [], uv = [], put = (...q) => q.forEach(([s, v, u = 0]) => { pos.push(...at(s, v, u)); uv.push(v * w * .55 + i * .31, 1 - s * RR * .5); }), quad = (A, B, C, D) => { put(A, B, C); put(A, C, D); };
      for (let k = 0; k + 1 < S.length; k++) for (const s of [-1, 1]) { const A = [S[k], 0], B = [S[k], s * W[k]], C = [S[k + 1], s * W[k + 1]], D = [S[k + 1], 0]; s > 0 ? quad(A, D, C, B) : quad(A, B, C, D); }
      const e = S.length - 1; put([S[e], 0], [1.08, 0, -.03], [S[e], W[e] * .62]); put([S[e], 0], [S[e], -W[e] * .62], [1.08, 0, -.03]); put([S[e], W[e] * .3], [.98, W[e] * .95, -.05], [S[e] * .8, W[e] * 1.08]); put([S[e], -W[e] * .3], [S[e] * .8, -W[e] * 1.08], [.98, -W[e] * .95, -.05]);
      b.add(geoOf(pos, uv), { bone, l: L.needles, uv: 'keep', ink: .8, c: far ? 0xa8b4c4 : 0xe8f4ec, shade: (x, yy, z) => .42 + .62 * clamp(Math.hypot(x, z) / RR) });
      { const T = far ? [.04, .84] : [.03, .46, .86], tw = far ? [.26, .6] : [.2, .62, .4], ps = [], q = (s, v, u) => at(s, v, u), Q = (A, B, C, D) => { tri(ps, A, B, C); tri(ps, A, C, D); }, wob = r() * .3;
        for (let k = 0; k + 1 < T.length; k++) { const s0 = T[k], s1 = T[k + 1], w0 = tw[k], w1 = tw[k + 1], h0 = th * (k ? 1.15 : .7), h1 = th * (k + 2 === T.length ? .8 : 1.15); Q(q(s0, 0, h0), q(s1, 0, h1), q(s1, w1 * .62, h1 * .85), q(s0, w0 * .62, h0 * .85)); Q(q(s0, -w0 * .62, h0 * .85), q(s1, -w1 * .62, h1 * .85), q(s1, 0, h1), q(s0, 0, h0)); Q(q(s0, w0 * .62, h0 * .85), q(s1, w1 * .62, h1 * .85), q(s1, w1, -.02), q(s0, w0, -.02)); Q(q(s0, -w0, -.02), q(s1, -w1, -.02), q(s1, -w1 * .62, h1 * .85), q(s0, -w0 * .62, h0 * .85)); }
        const z = T.length - 1, s1 = T[z], w1 = tw[z], h1 = th * .8, N = [q(s1 + .12, wob * w1, -.03), q(s1 + .04, w1 * .5, -.03)]; tri(ps, q(s1, 0, h1), N[0], q(s1, w1 * .62, h1 * .85)); tri(ps, q(s1, w1 * .62, h1 * .85), N[0], q(s1, w1, -.02)); tri(ps, q(s1, 0, h1), q(s1, -w1 * .62, h1 * .85), N[0]); tri(ps, q(s1, -w1 * .62, h1 * .85), q(s1, -w1, -.02), N[0]);
        b.add(soften(geoOf(ps), .7), { bone, l: L.snow, tile: 2.2, ink: .55, c: far ? 0xb2b4d4 : 0xffffff, shade: (x, yy, z) => .8 + .2 * clamp(1.25 - Math.hypot(x, z) / RR), k: [...at(.5, 0, 0), .02 + r() * .97] }); } } }
  const y = K.h; b.add(new THREE.ConeGeometry(K.r * .24, K.h * .15, 6), { l: L.needles, bone: o.top ?? 0, tile: 1, at: [0, y - K.h * .05, 0], c: 0xe8f4ec, ink: .8 }); b.add(new THREE.ConeGeometry(K.r * .19, K.h * .11, 6), { l: L.snow, bone: o.top ?? 0, tile: 1, at: [0, y - .01, 0], k: [0, y, 0, .5], ink: .5 });
  return o.b ? b : b.geo(); }
/* many pines, one draw per kind (two with ink). list: [{ kind, x, y, z, s, yaw }]. hit() shakes them, drops their snow, fells them; fallen(tree) is called when one lands */
const pineCache = new Map(), OY = new V3(0, 1, 0);
export class Grove { constructor(W, list, { ink = true, shadow = true, inkOn = ['BROAD', 'YOUNG'] } = {}) { this.W = W; this.root = new THREE.Group(); this.t = list.map(p => ({ s: 1, yaw: 0, y: 0, ...p, hp: PINES[p.kind].hp * (p.s ?? 1), t1: -1, h1: 0, t2: -1, wx: 0, wz: 0, vx: 0, vz: 0, fall: 0, fv: 0, dx: 1, dz: 0, down: false, live: false })); this.k = {}; this.fallen = null; this.M = new THREE.Matrix4(); this.sets = [];
    for (const kind of new Set(list.map(p => p.kind))) { const T = this.t.filter(p => p.kind === kind); if (!pineCache.has(kind)) pineCache.set(kind, pineGeo(kind)); const src = pineCache.get(kind), g = new THREE.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.boundingSphere = src.boundingSphere; const I = new THREE.InstancedBufferAttribute(new Float32Array(T.length * 4).fill(-1), 4), J = new THREE.InstancedBufferAttribute(new Float32Array(T.length * 2), 2); g.setAttribute('aI', I); g.setAttribute('aJ', J);
      const m = new THREE.InstancedMesh(g, W.mat({ PINE: 1 }, THREE.DoubleSide), T.length); m.castShadow = m.receiveShadow = shadow && kind !== 'FAR'; let k = null; if (ink && inkOn.includes(kind)) { k = new THREE.InstancedMesh(g, W.ink({ PINE: 1 }), T.length); k.instanceMatrix = m.instanceMatrix; k.raycast = () => {}; k.name = 'ink'; k.frustumCulled = false; } const set = { m, k, I, J, T }; T.forEach((p, i) => { p.set = set; p.i = i; this.place(p); }); m.computeBoundingSphere(); m.boundingSphere.radius += 3; this.root.add(m); if (k) this.root.add(k); this.sets.push(set); } }
  place(p) { const q = new THREE.Quaternion().setFromAxisAngle(OY, p.yaw); if (p.fall) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(p.dz, 0, -p.dx), p.fall)); this.M.compose(new V3(p.x, p.y, p.z), q, new V3(p.s, p.s, p.s)); p.set.m.setMatrixAt(p.i, this.M); p.set.m.instanceMatrix.needsUpdate = true; }
  shake(p, h, dx, dz, power) { p.live = true; h /= p.s; if (p.t1 < 0) { p.t1 = 0; p.h1 = h; if (power >= 3) p.t2 = -.25; } else if (p.t2 < 0 && p.t1 > .25) p.t2 = 0; p.vx += dx * power * 1.6; p.vz += dz * power * 1.6; p.hp -= power; if (p.hp <= 0 && !p.down) { p.down = true; p.fv = .25; const l = Math.hypot(dx, dz) || 1; p.dx = dx / l; p.dz = dz / l; } }
  /* the first tree a shot from `point` along `dir` meets within `reach`; null = none */
  aim(point, dir, reach = 1) { let best = null, bt = 1e9; for (const p of this.t) { if (p.down) continue; const K = PINES[p.kind], fx = p.x - point.x, fz = p.z - point.z, d2 = dir.x * dir.x + dir.z * dir.z, t = d2 > 1e-6 ? clamp((fx * dir.x + fz * dir.z) / d2, 0, reach) : 0, y = point.y + dir.y * t - p.y, h = y / p.s, R = h < K.y0 * .8 ? K.trunk + .12 : K.r * .62 * Math.max(0, 1 - (h - K.y0) / (K.h - K.y0)); if (h < 0 || h > K.h) continue; if (Math.hypot(point.x + dir.x * t - p.x, point.z + dir.z * t - p.z) < R * p.s && t < bt) { bt = t; best = p; } } return best && { tree: best, t: bt, y: point.y + dir.y * bt - best.y }; }
  hit(point, dir, power = 1, reach = 1) { const a = this.aim(point, dir, reach); if (a) this.shake(a.tree, a.y, dir.x, dir.z, power); return a; }
  blast(x, z, r, power = 3) { for (const p of this.t) { const d = Math.hypot(p.x - x, p.z - z); if (d < r) this.shake(p, 2, (p.x - x) / (d || 1), (p.z - z) / (d || 1), power * (1 - d / r) + .3); } }
  tick(dt) { for (const p of this.t) { if (!p.live) continue; const S = p.set; if (p.t1 >= 0) p.t1 += dt; if (p.t2 > -1) p.t2 += dt; p.vx += (-p.wx * 60 - p.vx * 3.2) * dt; p.vz += (-p.wz * 60 - p.vz * 3.2) * dt; p.wx += p.vx * dt; p.wz += p.vz * dt;
      if (p.down && p.fall < 1.5) { p.fv += Math.sin(p.fall + .06) * 2.6 / Math.sqrt(p.s) * dt; p.fall += p.fv * dt; const lie = p.lie ?? 1.44; if (p.fall >= lie) { p.fall = lie; if (p.fv > .5) { if (!p.landed) { p.landed = true; if (p.t2 < 0) p.t2 = 0; if (this.fallen) this.fallen(p); } p.fv *= -.22; } else p.fall = 1.5001; } this.place(p); }
      S.I.setXYZW(p.i, p.t1, p.h1, Math.max(p.t2, -1), p.down ? 1 : 0); S.J.setXY(p.i, p.wx, p.wz); S.I.needsUpdate = S.J.needsUpdate = true; if (p.t1 > 30 && (p.t2 < 0 || p.t2 > 30) && Math.abs(p.vx) + Math.abs(p.vz) < .001) p.live = false; } }
  reset() { for (const p of this.t) { p.hp = PINES[p.kind].hp * p.s; p.t1 = p.t2 = -1; p.wx = p.wz = p.vx = p.vz = p.fall = p.fv = 0; p.down = p.landed = false; p.live = true; this.place(p); } }
  solids() { return this.t.filter(p => !p.down).map(p => { const r = PINES[p.kind].trunk * p.s + .08; return { min: [p.x - r, p.y, p.z - r], max: [p.x + r, p.y + PINES[p.kind].h * p.s * .8, p.z + r], tree: p }; }); }
  dispose() { for (const s of this.sets) s.m.dispose(); } }

/* ---- debris: one draw for every chip of ice, snow, wood, coal, spark. floor(x, z) = where it lands */
export class Bits { constructor(W, n = 90, floor = () => 0) { const b = new Nat(); b.add(hull([[1, .2, 0, .5], [-1, .1, .3, .45], [0, 1, .2, .4], [.1, -1, 0, .4], [.2, 0, 1, .5], [0, .3, -1, .42], [.7, .7, .2, .5]].map(([x, y, z, d]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d]; }), 9), { tile: 7, ink: .6 }); const g = b.geo(); this.T = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.Y = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aTint', this.T); g.setAttribute('aLay', this.Y); this.m = new THREE.InstancedMesh(g, W.mat({ BITS: 1 }), n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.count = 0; this.n = n; this.p = []; this.floor = floor; this.r = rng(77); }
  /* a handful at (x, y, z): { n, l, c, glow, v: speed, up, size, spread, dir: [x, z], life, g } */
  burst(x, y, z, { n = 8, l = L.ice, c = 0xffffff, glow = 0, v = 3, up = 3, size = .16, spread = .3, dir = [0, 0], life = 2.4, g = 11, flat = 1 } = {}) { const r = this.r; for (let i = 0; i < n; i++) { if (this.p.length >= this.n) this.p.shift(); const a = r() * TAU, s = v * (.35 + r() * .8); this.p.push({ x: x + (r() - .5) * spread, y: y + (r() - .5) * spread * .5, z: z + (r() - .5) * spread, vx: Math.cos(a) * s + dir[0], vy: up * (.45 + r() * .75), vz: Math.sin(a) * s + dir[1], rx: r() * 6, ry: r() * 6, wx: (r() - .5) * 14, wy: (r() - .5) * 14, s: size * (.55 + r() * .9), flat, t: 0, life: life * (.7 + r() * .6), l: l + Math.min(.9, glow / 4), c: _col.set(c).convertLinearToSRGB().toArray(), g }); } }
  tick(dt) { const o = Bits.o ??= new THREE.Object3D(); for (const p of this.p) { p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = this.floor(p.x, p.z) + p.s * .3 * p.flat; if (p.y < f && p.vy < 0) { p.y = f; p.vy *= -.3; const k = Math.exp(-9 * dt); p.vx *= .55 * k; p.vz *= .55 * k; p.wx *= .4; p.wy *= .4; if (Math.abs(p.vy) < .5) { p.vy = 0; p.wx = p.wy = 0; } } p.rx += p.wx * dt; p.ry += p.wy * dt; if (p.t > p.life) p.y -= (p.t - p.life) * .5 * dt * 4; }
    this.p = this.p.filter(p => p.t < p.life + 1.1); this.p.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, 0); o.scale.set(p.s, p.s * p.flat, p.s); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.T.setXYZ(i, ...p.c); this.Y.setX(i, p.l); }); this.m.count = this.p.length; if (this.p.length) this.m.instanceMatrix.needsUpdate = this.T.needsUpdate = this.Y.needsUpdate = true; } }

/* ---- the ground: a snow sheet over height(x, z). skip(x, z) leaves a cell out; tint(x, z, y) => [layer, hex, snow] */
export function ground(W, { x0, x1, z0, z1, cell = .6, height, tint = null, skip = null }) { const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), cx = (x1 - x0) / nx, cz = (z1 - z0) / nz, N = (nx + 1) * (nz + 1), H = new Float32Array(N), p = new Float32Array(N * 3), n = new Int8Array(N * 4), uv = new Float32Array(N * 2), c = new Uint8Array(N * 4), M = new Uint8Array(N * 4), A = new Int8Array(N * 4), idx = [], at = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cx, z = z0 + j * cz, k = at(i, j), y = H[k] = height(x, z); p.set([x, y, z], k * 3); const e = cell * .5, gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); n.set([-gx / l * 127, 127 / l, -gz / l * 127, 0], k * 4); uv.set([x / 3.4, z / 3.4], k * 2); const [lay, hex, sn] = tint ? tint(x, z, y, 1 / l) : [L.snow, 0xffffff, 0]; _col.set(hex).convertLinearToSRGB(); c.set([_col.r * 255, _col.g * 255, _col.b * 255, 0], k * 4); M.set([lay, sn * 255, 0, 0], k * 4); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (skip && skip(x0 + (i + .5) * cx, z0 + (j + .5) * cz)) continue; const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); Math.abs(H[a] - H[e]) < Math.abs(H[b] - H[d]) ? idx.push(a, d, e, a, e, b) : idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); g.setAttribute('aN', new THREE.BufferAttribute(A, 4, true)); g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, W.mat()); m.receiveShadow = true; return m; }
/* value noise for snow shapes */
export const noise = (() => { const h = (x, z) => { let t = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; t = Math.imul(t ^ t >>> 13, 1274126177); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; return (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }; })();

/* a thick quilt of snow for a roof or a deck, lying in its own x-z plane, hanging over the +z and the x edges in lumps. size = [w, d], th = thickness */
export function quilt(b, { size = [4, 3], th = .28, seed = 1, hang = .18, m = null, at, rot, bone, nx = 10, nz = 5, back = false } = {}) { const r = rng(seed * 57 + 1), [w, d] = size, pos = [], ox = seed * 3.7, Y = (i, j) => th * (.72 + .55 * noise(i * .7 + ox, j * .8)) * (i === 0 || i === nx || j === nz || (back && j === 0) ? .62 : 1), P = (i, j) => { const e = i === 0 ? -1 : i === nx ? 1 : 0, f = j === nz ? 1 : back && j === 0 ? -1 : 0; return [(i / nx - .5) * w + e * .05, Y(i, j), (j / nz - .5) * d + f * .05]; }, E = [...Array(Math.max(64, 4 * (nx + nz)))].map(() => hang * (.25 + r() * 1.1));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { tri(pos, P(i, j), P(i, j + 1), P(i + 1, j + 1)); tri(pos, P(i, j), P(i + 1, j + 1), P(i + 1, j)); }
  const wall = (A, B, ea, eb) => { const a = [A[0], -ea, A[2]], c = [B[0], -eb, B[2]]; tri(pos, A, a, c); tri(pos, A, c, B); }; for (let i = 0; i < nx; i++) { wall(P(i, nz), P(i + 1, nz), E[i], E[i + 1]); if (back) wall(P(i + 1, 0), P(i, 0), E[i + 41], E[i + 40]); } for (let j = 0; j < nz; j++) { wall(P(nx, j + 1), P(nx, j), j + 1 === nz ? E[nx] : E[20 + j + 1], E[20 + j]); wall(P(0, j), P(0, j + 1), E[30 + j], j + 1 === nz ? E[0] : E[30 + j + 1]); }
  b.add(soften(geoOf(pos), .6), { l: L.snow, tile: 2.4, m, at, rot, bone, ink: .8 }); return b; }
/* icicles along a line from a to b (points), n of them */
export function icicles(b, { a, z, n = 7, len = .4, seed = 1, bone, m } = {}) { const r = rng(seed * 19 + 2); for (let i = 0; i < n; i++) { const f = (i + .2 + r() * .6) / n, h = len * (.35 + r() * .9); b.add(new THREE.ConeGeometry(.035 + h * .06, h, 4), { l: L.paint, c: 0xb9d8f2, at: [a[0] + (z[0] - a[0]) * f, a[1] + (z[1] - a[1]) * f - h / 2, a[2] + (z[2] - a[2]) * f], rot: [Math.PI, 0, 0], ink: .4, bone, m }); } return b; }
/* chimney smoke: one curling lilac ribbon, moved in the shader */
export function smoke(W, { h = 3.4, r = .26, c = 0xb9b2e6 } = {}) { const b = new Nat(), P = []; for (let i = 0; i <= 12; i++) { const f = i / 12; P.push([0, f * h, 0, r * Math.sin(Math.PI * Math.pow(f, .55)) * (1 - f * .35) + .012]); } b.limb(P, { l: L.paint, c, sides: 6, ink: 0 }); const m = new THREE.Mesh(b.geo(), W.mat({ SMOKE: 1 })); m.frustumCulled = false; return m; }


/* prints and stains on the ground: one draw, a ring buffer. put(x, y, z, yaw, w, l) */
export class Marks { constructor(W, n = 120, c = 0x8389c4) { const b = new Nat(); b.add(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), { tile: 9, ink: 0 }); const g = b.geo(), t = new Float32Array(n * 3), k = new THREE.Color(c).convertLinearToSRGB(); for (let i = 0; i < n; i++) t.set([k.r, k.g, k.b], i * 3); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(t, 3)); g.setAttribute('aLay', new THREE.InstancedBufferAttribute(new Float32Array(n).fill(L.paint), 1)); this.m = new THREE.InstancedMesh(g, W.mat({ BITS: 1 }), n); this.m.frustumCulled = false; this.m.receiveShadow = true; this.m.count = 0; this.i = 0; this.n = n; this.o = new THREE.Object3D(); }
  put(x, y, z, yaw = 0, w = .1, l = .16) { const o = this.o; o.position.set(x, y + .02, z); o.rotation.set(0, yaw, 0); o.scale.set(w, 1, l); o.updateMatrix(); this.m.setMatrixAt(this.i, o.matrix); this.i = (this.i + 1) % this.n; this.m.count = Math.max(this.m.count, this.i || this.n); this.m.instanceMatrix.needsUpdate = true; } clear() { this.m.count = this.i = 0; } }
