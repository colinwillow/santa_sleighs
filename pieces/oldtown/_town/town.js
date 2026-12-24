// OLD TOWN's own building kit: one painted sheet, one material, baked string light. Shared by every place in pieces/oldtown/. Units: metres.
// A place is a few big merged meshes. Light from bulbs is BAKED per vertex into channels (4 strings, always-on, wake-up), and switched by uniforms: no real lamps.
import { THREE, rng, tex } from '../../_kit/kit.js';
export const SHEET = new URL('./sheet.webp', import.meta.url).href;

/* tile number, metres one tile covers, which way its grain runs in the picture (0 = across, 1 = up) */
export const T = { plank: [0, 1.1, 0], red: [1, 1.2, 0], green: [2, 1.2, 0], plaster: [3, 2.6, 0], brick: [4, 1.5, 0], cobble: [5, 2.1, 0], shingle: [6, 1.5, 0], iron: [7, 1.1, 0],
  trod: [8, 2.2, 0], snow: [9, 3, 0], canvas: [10, 1.1, 1], brass: [11, 1.2, 0], window: [12, 1, 0], door: [13, 1, 0], logs: [14, 1.1, 0], bare: [15, 1, 1], plain: [16, 1.2, 0], cloth: [17, 1, 0] };

/* ---- noise for lumps and drifts */
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }

/* ---- the material. Uniforms are per place (two places can be lit differently) */
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const NOISE = /* glsl */`
float tH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float tN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(tH(i), tH(i + vec2(1., 0.)), f.x), mix(tH(i + vec2(0., 1.)), tH(i + vec2(1., 1.)), f.x), f.y); }`;
/* how much of the moving light falls on a point (place space) with normal n */
const BEAM = 'uniform vec4 uBeam, uBeamD; uniform vec3 uBox[16]; uniform float uCross;\nfloat beamAt(vec3 P, vec3 n){ vec3 tb = uBeam.xyz - P; float dl = length(tb), cs = dot(-tb / dl, uBeamD.xyz), bm = smoothstep(uBeamD.w - .004, uBeamD.w + .013, cs) * uBeam.w; if (bm < .001) return 0.; vec3 iv = 1. / (tb + 1e-5);' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `{ vec3 a = (uBox[${i * 2}] - P) * iv, b = (uBox[${i * 2 + 1}] - P) * iv, lo = min(a, b), hi = max(a, b); float n0 = max(max(lo.x, lo.y), lo.z), f0 = min(min(hi.x, hi.y), hi.z); if (f0 > max(n0, .012) && n0 < .9) bm = 0.; }`).join('') + `
 vec3 pv = -tb / dl - uBeamD.xyz * cs; vec3 rt = normalize(cross(uBeamD.xyz, vec3(0., 1., 0.))), up = cross(rt, uBeamD.xyz); float ed = sqrt(1. - uBeamD.w * uBeamD.w); bm *= mix(1., .62 + .38 * smoothstep(.03, .09, min(abs(dot(pv, rt)), abs(dot(pv, up))) / ed), uCross);
 return bm * (.25 + 1.5 * smoothstep(0., .5, max(0., dot(n, tb / dl)))); }`;
export function townLook({ amber = 0xffb066, beam = false } = {}) {
  const u = { uSheet: { value: tex(SHEET) }, uLit: { value: new THREE.Vector4() }, uFill: { value: new THREE.Vector4() }, uBase: { value: 1 }, uWake: { value: 0 }, uFlame: { value: 0 }, uAmber: { value: new THREE.Color(amber) }, uInk: { value: 1 }, uDead: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uT: { value: 0 }, uTone: { value: new THREE.Color(1, 1, 1) } };
  /* beam: ONE moving light with sharp shadows from 8 boxes. uBeam xyz + strength, uBeamD direction + cosine of its half angle. uBox: min, max, min, max ... */
  if (beam) { u.uBeam = { value: new THREE.Vector4() }; u.uBeamD = { value: new THREE.Vector4(0, 0, 1, .97) }; u.uBox = { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, -99, 0)) }; u.uCross = { value: beam === 'lamp' ? 0 : 1 }; }
  const m = new THREE.MeshToonMaterial({ gradientMap: RAMP });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform mat4 uInv; attribute vec4 aC, aT, aL; varying vec4 vC, vT, vL; varying vec3 vWP, vWN, vLP; varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = aC; vT = aT; vL = aL; vU = uv; vLP = position; vWP = (uInv * modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(uInv) * mat3(modelMatrix) * objectNormal;');
    s.fragmentShader = `uniform sampler2D uSheet; uniform vec4 uLit; uniform float uBase, uWake, uDead; uniform vec3 uAmber, uTone; ${beam ? BEAM : ''} varying vec4 vC, vT, vL; varying vec3 vWP, vWN, vLP; varying vec2 vU; ${NOISE}
vec3 tile(float n, vec2 u){ vec2 q = 1. - abs(mod(u, 2.) - 1.); q = .035 + q * .93; return texture2D(uSheet, vec2((mod(n, 4.) + q.x) * .25, 1. - (floor(n * .25) + 1. - q.y) * .25)).rgb; }
` + s.fragmentShader.replace('#include <color_fragment>', `
 float tn = floor(vT.x * 255. + .5), nz = tN(vLP.xz * 2.3 + vLP.y * 1.7) * .62 + tN(vLP.xz * 7.1 - vLP.y * 3.) * .38;
 vec3 tx; if (tn > 16.5) { vec2 w = sin(vU * 70.); tx = vec3(.52 + .3 * smoothstep(.25, .7, tN(vec2(vU.x * 7. + tN(vU * 2.) * 1.5, vU.y * 1.3))) + .018 * w.x * w.y); } else if (tn > 15.5) { float q = dot(tile(15., vU), vec3(.36, .4, .24)); tx = vec3(.42 + 1.15 * q); float ch = smoothstep(.70, .73, tN(vU * 5.3) * .6 + tN(vU * 13.) * .4); tx = mix(tx, vec3(.62, .5, .42) * (.5 + q), ch * .75); } else tx = tile(tn, vU);
 vec3 wn = normalize(vWN); float sn = vT.y * smoothstep(.35, .8, wn.y); sn = smoothstep(.44, .56, sn + (nz - .5) * .62);
 tx *= vC.rgb * 2.; vec3 sc = tile(9., vLP.xz * .31); sc = mix(vec3(dot(sc, vec3(.4, .4, .2))), sc, .62) * 1.06; tx = pow(tx, vec3(.88)) * 1.22; tx = mix(tx, sc, sn);
 float li = dot(vL, uLit) + vT.w * uBase + vC.a * uWake; float win = vT.z;
 diffuseColor.rgb = win > .5 ? tx * mix(vec3(.16, .2, .42), vec3(.4), clamp(li, 0., 1.)) : tx;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (!beam ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * uAmber * beamAt(vWP, normalize(vWN));') + `
 { float k = li * 1.5 / (1. + li * .75); k = mix(k, floor(k * 3.2 + nz * .9) / 3.2, .55); totalEmissiveRadiance += win > .5 ? tx * tx * uTone * min(li, 1.) * 2.2 : diffuseColor.rgb * (vec3(.17, .165, .21) + uAmber * k); }`)
      .replace('#include <opaque_fragment>', '{ float gr = dot(outgoingLight, vec3(.3, .55, .15)); outgoingLight = mix(outgoingLight, gr * vec3(.5, .68, 1.12), uDead * .8 * (1. - clamp(li * 2.2, 0., 1.))); }\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'town7' + !!beam;
  const ink = new THREE.MeshBasicMaterial({ color: 0x0d0b18, side: THREE.BackSide });
  ink.onBeforeCompile = s => { s.uniforms.uInk = u.uInk; s.vertexShader = 'attribute vec4 aI; uniform float uInk;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; { float dd = length((modelViewMatrix * vec4(position, 1.)).xyz); transformed += aI.xyz * clamp(dd * .0021, .008, .034) * uInk; }'); };
  ink.customProgramCacheKey = () => 'townink';
  /* bulbs + flames: aB = (string mask xyzw), aP = (phase along the string, kind: 0 bulb 1 flame, seed) */
  const bulb = new THREE.MeshBasicMaterial({ vertexColors: true });
  bulb.onBeforeCompile = s => { s.uniforms.uFill = u.uFill; s.uniforms.uFlame = u.uFlame; s.uniforms.uT = u.uT;
    s.vertexShader = 'attribute vec4 aB; attribute vec4 aP; uniform vec4 uFill; uniform float uFlame, uT; varying float vOn, vF;\n' + s.vertexShader.replace('#include <begin_vertex>', `
 vec3 transformed = position; { vF = clamp(normalize(normalMatrix * normal).z, 0., 1.); float f = dot(aB, uFill) * 1.04; vOn = step(aP.x + .02, f); if (aP.y > .5) { vOn = step(aP.x * .96 + .02, uFlame); float up = position.y - aP.w * 16.;
 transformed.y += (vOn - 1.) * up * .92; transformed.x += up * vOn * .16 * sin(uT * 7. + aP.z * 40.); transformed.z += up * vOn * .14 * sin(uT * 9. + aP.z * 71.); transformed.y += up * vOn * .12 * sin(uT * 11. + aP.z * 90.); } }`);
    s.fragmentShader = 'varying float vOn, vF;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(.012, .016, .035) + vColor * (.012 + .03 * vF) + smoothstep(.94, .98, vF) * vec3(.07, .08, .13), vColor * mix(.85, 1.7, vF) + pow(vF, 5.) * .55, vOn);'); };
  bulb.customProgramCacheKey = () => 'townbulb4';
  return { u, m, ink, bulb, dispose() { m.dispose(); ink.dispose(); bulb.dispose(); } }; }

/* CHARACTERS. The lamps here are baked into the place, so whoever walks in must be given their light once: const undo = piece.light(model); undo() when they leave.
   A coarse 3D grid of the same lamps (one cell 1.2 m, built at the first call) is read a hand's breadth in front of the skin, so the lit side faces the lamp. Same strings, same switches, same moving light. */
export function townActor(look, lights, w, d, h = 9) { let A = null, B = null; const u = look.u, beam = !!u.uBeam;
  const bake = () => { const nx = Math.ceil(w / 1.2) + 1, ny = Math.ceil(h / 1.2) + 1, nz = Math.ceil(d / 1.2) + 1, a = new Uint8Array(nx * ny * nz * 4), b = new Uint8Array(nx * ny * nz * 4); let o = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 4) { const x = (i + .5) / nx * w - w / 2, y = (j + .5) / ny * h, z = (k + .5) / nz * d - d / 2, s = [0, 0, 0, 0, 0, 0]; for (const l of lights) { const D = Math.hypot(l.p[0] - x, l.p[1] - y, l.p[2] - z), r = l.r || 7; if (D < r) s[l.ch === 'base' ? 4 : l.ch === 'wake' ? 5 : l.ch] += (l.k || 1) * (1 - D / r) ** 2 * .8; } for (let c = 0; c < 4; c++) a[o + c] = Math.min(1, s[c]) * 255; b[o] = Math.min(1, s[4]) * 255; b[o + 1] = Math.min(1, s[5]) * 255; }
    [A, B] = [a, b].map(q => { const t = new THREE.Data3DTexture(q, nx, ny, nz); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { value: t }; }); };
  const light = model => { if (!A) bake(); const done = []; model.traverse(o => { if (!o.isMesh || o.name === 'ink') return; for (const m of [].concat(o.material)) { if (!(m.isMeshStandardMaterial || m.isMeshToonMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) || done.some(q => q.m === m)) continue; const was = m.onBeforeCompile, key = m.customProgramCacheKey; done.push({ m, was, key });
    m.onBeforeCompile = function (s, r) { was.call(this, s, r); for (const k of ['uLit', 'uBase', 'uWake', 'uDead', 'uAmber', 'uInv', ...(beam ? ['uBeam', 'uBeamD', 'uBox', 'uCross'] : [])]) s.uniforms[k] = u[k]; s.uniforms.uGA = A; s.uniforms.uGB = B; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; varying vec3 vPL;').replace('#include <project_vertex>', '#include <project_vertex>\nvPL = (uInv * modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler3D uGA, uGB; uniform vec4 uLit; uniform float uBase, uWake, uDead; uniform vec3 uAmber; uniform mat4 uInv; varying vec3 vPL; ${beam ? BEAM : ''}`).replace('#include <opaque_fragment>', `{ vec3 tn = normalize(mat3(uInv) * inverseTransformDirection(normal, viewMatrix)), g = (vPL + tn * .75) / vec3(${w.toFixed(1)}, ${h.toFixed(1)}, ${d.toFixed(1)}) + vec3(.5, 0., .5); float li = dot(texture(uGA, g), uLit) + dot(texture(uGB, g).rg, vec2(uBase, uWake)), k = li * 1.5 / (1. + li * .75), bm = ${beam ? 'beamAt(vPL, tn)' : '0.'};
 float fr = smoothstep(.55, .88, 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.)); outgoingLight += diffuseColor.rgb * (vec3(.10, .10, .16) + uAmber * (k * .8 + bm)) + (diffuseColor.rgb * .5 + .14) * fr * (uAmber * k * .8 + vec3(.2, .25, .5));
 float gr = dot(outgoingLight, vec3(.3, .55, .15)); outgoingLight = mix(outgoingLight, gr * vec3(.6, .74, 1.1), uDead * .45 * (1. - clamp(li * 2.2, 0., 1.))); }
#include <opaque_fragment>`); };
    m.customProgramCacheKey = function () { return key.call(this) + '|town' + beam + w + d + h; }; m.needsUpdate = true; } });
    return () => { for (const { m, was, key } of done) { m.onBeforeCompile = was; m.customProgramCacheKey = key; m.needsUpdate = true; } done.length = 0; }; };
  return { light, dispose() { if (A) { A.value.dispose(); B.value.dispose(); } } }; }
/* the place may stand anywhere and turned: its own meshes and visitors both think in place space */
export const settleIn = (look, root, mesh) => { const f = () => { look.u.uInv.value.copy(root.matrixWorld).invert(); }; mesh.onBeforeRender = f; };

/* ---- shapes */
/* a piece of a drift: h(x, z) over a rectangle, closed all round, so it can lie, burst and tumble. Neighbours share h, so no seam shows */
export function heapGeo(x0, x1, z0, z1, h, cell = .35, low = -.04) { const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), P = [], N = [], X = i => x0 + (x1 - x0) * i / nx, Z = k => z0 + (z1 - z0) * k / nz, e = .12, put = (x, y, z, n) => { P.push(x, y, z); if (n) N.push(...n); else { const a = h(x - e, z) - h(x + e, z), c = h(x, z - e) - h(x, z + e), l = Math.hypot(a, 2 * e, c); N.push(a / l, 2 * e / l, c / l); } }, T = (i, k) => put(X(i), Math.max(low, h(X(i), Z(k))), Z(k));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { if (Math.max(h(X(i), Z(k)), h(X(i + 1), Z(k)), h(X(i), Z(k + 1)), h(X(i + 1), Z(k + 1))) <= low) continue; T(i, k); T(i, k + 1); T(i + 1, k + 1); T(i, k); T(i + 1, k + 1); T(i + 1, k); }
  const wall = (ax, az, bx, bz, n) => { const ya = Math.max(low, h(ax, az)), yb = Math.max(low, h(bx, bz)); if (ya <= low && yb <= low) return; put(ax, low, az, n); put(bx, low, bz, n); put(bx, yb, bz, n); put(ax, low, az, n); put(bx, yb, bz, n); put(ax, ya, az, n); }; for (let i = 0; i < nx; i++) { wall(X(i), z1, X(i + 1), z1, [0, 0, 1]); wall(X(i + 1), z0, X(i), z0, [0, 0, -1]); } for (let k = 0; k < nz; k++) { wall(x1, Z(k + 1), x1, Z(k), [1, 0, 0]); wall(x0, Z(k), x0, Z(k + 1), [-1, 0, 0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); return g; }
/* a chamfered box whose corners are a little off: c = chamfer, j = how crooked */
export function boxGeo(w, h, d, c = 0, j = 0, R = Math.random) {
  const P = [], H = [w / 2, h / 2, d / 2], at = (sx, sy, sz, ax) => { const o = J[(sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)], s = [sx, sy, sz]; return s.map((v, i) => v * (H[i] - (i === ax ? 0 : c)) + o[i]); };
  const J = []; for (let i = 0; i < 8; i++) J.push(H.map(v => (R() - .5) * 2 * Math.min(j, v * .5)));
  const tri = (a, b, e) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = [a[0] + b[0] + e[0], a[1] + b[1] + e[1], a[2] + b[2] + e[2]];
    n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? P.push(...a, ...b, ...e) : P.push(...a, ...e, ...b); };
  const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); }, S = [-1, 1];
  for (const s of S) { quad(at(s, -1, -1, 0), at(s, 1, -1, 0), at(s, 1, 1, 0), at(s, -1, 1, 0)); quad(at(-1, s, -1, 1), at(1, s, -1, 1), at(1, s, 1, 1), at(-1, s, 1, 1)); quad(at(-1, -1, s, 2), at(1, -1, s, 2), at(1, 1, s, 2), at(-1, 1, s, 2)); }
  if (c > 0) for (const s of S) for (const t of S) { quad(at(-1, s, t, 1), at(1, s, t, 1), at(1, s, t, 2), at(-1, s, t, 2)); quad(at(s, -1, t, 0), at(s, 1, t, 0), at(s, 1, t, 2), at(s, -1, t, 2)); quad(at(s, t, -1, 0), at(s, t, 1, 0), at(s, t, 1, 1), at(s, t, -1, 1)); for (const q of S) tri(at(s, t, q, 0), at(s, t, q, 1), at(s, t, q, 2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); return g; }
/* a pillow of snow lying on a w x d board, top at about h, its rim hanging over and down */
export function snowGeo(w, d, h = .22, { cell = .45, over = .1, drop = .16, seed = 1, front = 1 } = {}) {
  const nx = Math.max(2, Math.round(w / cell)), nz = Math.max(2, Math.round(d / cell)), g = new THREE.PlaneGeometry(1, 1, nx + 2, nz + 2).rotateX(-Math.PI / 2), p = g.attributes.position, X = nx + 3;
  for (let i = 0; i < p.count; i++) { const a = i % X, b = Math.floor(i / X), rim = a === 0 || b === 0 || a === nx + 2 || b === nz + 2, fx = Math.min(1, Math.max(0, (a - 1) / nx)), fz = Math.min(1, Math.max(0, (b - 1) / nz)), n = noise(fx * w * 1.3 + seed * 17.3, fz * d * 1.3 + seed * 5.1), e = Math.min(fx, 1 - fx) * w, f = Math.min(fz, 1 - fz) * d, ed = Math.min(1, Math.min(e, f) / .35);
    const ov = over * (.4 + 1.2 * noise(fx * w * 2.1 + seed * 3, fz * d * 2.1 + 9)); let x = (fx - .5) * (w + 2 * ov), z = (fz - .5) * (d + 2 * ov), y = h * (.45 + .4 * Math.sqrt(ed) + .5 * (n - .4) * ed);
    if (rim) { y = -drop * (.35 + 1.5 * Math.pow(noise(fx * w * 1.25 + seed * 11, fz * d * 1.25 + seed), 2)) * (b === nz + 2 ? front * 1.35 : 1); } p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g; }
export function cutGeo(pts, t = .12, b = .025) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: t - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -t / 2 + b); return g; }
export function starGeo(R, r = R * .45, d = R * .22, n = 5) { const P = [], pt = i => { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q, 0]; }; for (let i = 0; i < 2 * n; i++) { P.push(...pt(i), ...pt(i + 1), 0, 0, d, ...pt(i + 1), ...pt(i), 0, 0, -d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); return g; }
export const SHAPES = {
  horse: [[.45, 1], [.52, 1.25], [.78, 1.16], [.88, 1.28], [.64, 1.55], [.56, 1.74], [.46, 1.62], [.26, 1.46], [.13, 1.13], [-.2, 1.05], [-.45, 1.1], [-.74, 1.02], [-.88, .58], [-.68, .72], [-.6, .8], [-.6, .55], [-.74, .3], [-.68, 0], [-.48, 0], [-.48, .28], [-.34, .55], [.1, .55], [.2, .5], [.2, .25], [.3, 0], [.5, 0], [.42, .28], [.5, .55], [.52, .8]],
  goose: [[-.66, .66], [-.3, .56], [0, .62], [.14, .78], [.1, 1.06], [.18, 1.26], [.33, 1.26], [.56, 1.1], [.36, 1.06], [.31, .86], [.43, .6], [.38, .34], [.15, .17], [-.2, .19], [-.45, .38]],
  tree: [[0, 1.9], [.3, 1.38], [.16, 1.4], [.46, .88], [.26, .92], [.64, .3], [.1, .34], [.1, 0], [-.1, 0], [-.1, .34], [-.64, .3], [-.26, .92], [-.46, .88], [-.16, 1.4], [-.3, 1.38]],
  mitten: [[-.3, 0], [.32, 0], [.34, .3], [.6, .42], [.66, .66], [.5, .74], [.36, .62], [.36, .95], [.22, 1.16], [0, 1.22], [-.22, 1.14], [-.36, .9], [-.36, .3]],
  heart: [[0, 0], [.34, .3], [.58, .62], [.6, .88], [.44, 1.06], [.2, 1.05], [0, .88], [-.2, 1.05], [-.44, 1.06], [-.6, .88], [-.58, .62], [-.34, .3]] };

/* ---- the builder: frames nest, parts can move later (movable: true), everything ends up in one mesh */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export const TRS = (at = [0, 0, 0], rot = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Town {
  constructor(seed = 1) { this.R = rng(seed); this.L = []; this.n = 0; this.F = [new THREE.Matrix4()]; this.parts = []; this.cur = null; this.def = {}; }
  in(at, rot, s) { this.F.push(this.F[this.F.length - 1].clone().multiply(TRS(at, rot, s))); return this; }
  out() { this.F.pop(); return this; }
  part(name, pivot = null, data = {}) { this.end(); const p = { name, a: this.n, b: this.n, frame: this.F[this.F.length - 1].clone(), pivot: null, m: new THREE.Matrix4(), ...data }; if (pivot) p.pivot = new THREE.Vector3(...pivot).applyMatrix4(p.frame); this.parts.push(p); this.cur = p; return p; }
  end() { if (this.cur) this.cur.b = this.n; this.cur = null; return this; }
  add(geo, tile, o = {}) { o = { ...this.def, ...o }; const t = T[tile]; let g = geo.index ? geo.toNonIndexed() : geo; const p = g.attributes.position, nn = g.attributes.normal, N = p.count, M = this.F[this.F.length - 1].clone().multiply(TRS(o.at, o.rot)), nm = new THREE.Matrix3().getNormalMatrix(M), sc = o.scale ? (Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale]) : [1, 1, 1];
    const pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), uv = new Float32Array(N * 2), col = new Uint8Array(N * 4), at = new Uint8Array(N * 4); const c = new THREE.Color(o.tint ?? 0xffffff), k = o.dim ?? 1, me = (o.uv || 1) / t[1], off = o.fit ? [0, 0] : [this.R() * 2, this.R() * 2]; let w = 0;
    let ax = 0; { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { const q = p.getComponent(i, a) * sc[a]; lo[a] = Math.min(lo[a], q); hi[a] = Math.max(hi[a], q); } const z = [0, 1, 2].map(a => hi[a] - lo[a]); ax = o.grain ?? (z[0] >= z[1] && z[0] >= z[2] ? 0 : z[1] >= z[2] ? 1 : 2); this._lo = lo; this._z = z; }
    const cut = o.cut && new THREE.Vector3(...o.cut);
    for (let i = 0; i < N; i += 3) { let fx = 0, fy = 0, fz = 0; for (let q = 0; q < 3; q++) { fx += nn.getX(i + q) / sc[0]; fy += nn.getY(i + q) / sc[1]; fz += nn.getZ(i + q) / sc[2]; }
      if (cut) { _v.set(fx, fy, fz).applyMatrix3(nm).normalize(); if (_v.dot(cut) > .5) continue; }
      const d = Math.abs(fx) >= Math.abs(fy) && Math.abs(fx) >= Math.abs(fz) ? 0 : Math.abs(fy) >= Math.abs(fz) ? 1 : 2, others = [0, 1, 2].filter(a => a !== d); let along = others.includes(ax) ? ax : d === 0 && o.grain === 0 ? 2 : others[0]; const across = others.find(a => a !== along);
      for (let q = 0; q < 3; q++) { const j = i + q, l = [p.getX(j) * sc[0], p.getY(j) * sc[1], p.getZ(j) * sc[2]]; _v.set(l[0], l[1], l[2]).applyMatrix4(M); pos[w * 3] = _v.x; pos[w * 3 + 1] = _v.y; pos[w * 3 + 2] = _v.z; const wy = _v.y;
        _v.set(nn.getX(j) / sc[0], nn.getY(j) / sc[1], nn.getZ(j) / sc[2]).applyMatrix3(nm).normalize(); nor[w * 4] = _v.x * 127; nor[w * 4 + 1] = _v.y * 127; nor[w * 4 + 2] = _v.z * 127;
        if (o.fit) { uv[w * 2] = (l[0] - this._lo[0]) / this._z[0]; uv[w * 2 + 1] = (l[1] - this._lo[1]) / this._z[1]; } else { const A = l[along] * me + off[0], B = l[across] * me + off[1]; uv[w * 2] = t[2] ? B : A; uv[w * 2 + 1] = t[2] ? A : B; }
        const ao = o.ao === 0 ? 1 : .62 + .38 * Math.min(1, Math.max(0, wy / .9)), f = 127.5 * k * ao; col[w * 4] = Math.min(255, c.r * f); col[w * 4 + 1] = Math.min(255, c.g * f); col[w * 4 + 2] = Math.min(255, c.b * f); col[w * 4 + 3] = (o.wake || 0) * 255;
        at[w * 4] = t[0]; at[w * 4 + 1] = Math.min(1, o.snow ?? .8) * 255; at[w * 4 + 2] = o.lit ? 255 : 0; at[w * 4 + 3] = (o.base || 0) * 255; w++; } }
    this.L.push({ pos: pos.subarray(0, w * 3), nor: nor.subarray(0, w * 4), uv: uv.subarray(0, w * 2), col: col.subarray(0, w * 4), at: at.subarray(0, w * 4), w }); this.n += w; return this; }
  box(w, h, d, tile, o = {}) { const m = Math.min(w, h, d); return this.add(boxGeo(w, h, d, o.c ?? (m < .11 ? 0 : Math.min(.035, m * .16)), o.j ?? Math.min(.018, m * .1), this.R), tile, o); }
  /* a house body: only its front and its two sides */
  wall(w, h, d, tile, o = {}) { const g = new THREE.BufferGeometry(), a = w / 2, b = h / 2, c = d / 2, q = (A, B, C, D) => [...A, ...B, ...C, ...A, ...C, ...D]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...q([-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]), ...q([a, -b, c], [a, -b, -c], [a, b, -c], [a, b, c]), ...q([-a, -b, -c], [-a, -b, c], [-a, b, c], [-a, b, -c])]), 3)); g.computeVertexNormals(); return this.add(g, tile, o); }
  cyl(r0, r1, h, tile, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 12, 1, !!o.open), tile, { grain: 1, ...o }); }
  ball(r, tile, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 10, o.rows ?? 7), tile, o); }
  ring(r, t, tile, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.rows ?? 6, o.seg ?? 18, o.arc ?? Math.PI * 2), tile, o); }
  lathe(pts, tile, o = {}) { if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.seg ?? 12), tile, { grain: 1, ...o }); }
  tube(pts, r, tile, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.seg ?? 12, r, o.sides ?? 5), tile, o); }
  snow(w, d, h, o = {}) { return this.add(snowGeo(w, d, h, { seed: this.R() * 50, ...o }), 'snow', { snow: 1, ao: 0, dim: 1.08, ...o }); }
  /* a beam from a to b (frame space) */
  beam(a, b, w, d, tile, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), l = D.length(); _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); _e.setFromQuaternion(_q); return this.box(w, l, d, tile, { ...o, at: A.add(B).multiplyScalar(.5).toArray(), rot: [_e.x, _e.y, _e.z] }); }
  /* lights: [{ p: [x,y,z], ch: 0..3 | 'base' | 'wake', k, r }]; solids: boxes that throw shadows on the ground (only where o.shade) */
  mesh(look, lights = [], { ink = true, shadow = true, flat = false, shade = null } = {}) { this.end(); const N = this.n, j = (k, C, s) => { const a = new C(N * s); let o = 0; for (const l of this.L) { a.set(l[k], o); o += l.w * s; } return a; };
    const pos = j('pos', Float32Array, 3), nor = j('nor', Int8Array, 4), col = j('col', Uint8Array, 4), at = j('at', Uint8Array, 4), aL = new Uint8Array(N * 4), g = new THREE.BufferGeometry();
    for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], nx = nor[i * 4] / 127, ny = nor[i * 4 + 1] / 127, nz = nor[i * 4 + 2] / 127, s = [0, 0, 0, 0]; let b = 0, wk = 0;
      for (const l of lights) { const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz, r = l.r || 7; if (d2 > r * r) continue; const d = Math.sqrt(d2) || .01, f = 1 - d / r; let q = (l.k || 1) * f * f * (flat ? .62 : Math.max(0, .3 + .7 * (dx * nx + dy * ny + dz * nz) / d)); if (q < .004) continue; if (shade && blocked(x, y + .06, z, l.p, shade)) q *= .22; if (l.ch === 'base') b += q; else if (l.ch === 'wake') wk += q; else s[l.ch] += q; }
      for (let c = 0; c < 4; c++) aL[i * 4 + c] = Math.min(1, s[c]) * 255; if (!at[i * 4 + 2]) { at[i * 4 + 3] = Math.min(255, at[i * 4 + 3] + b * 255); col[i * 4 + 3] = Math.min(255, col[i * 4 + 3] + wk * 255); } }
    const A = (n, a, s, norm) => { const q = new THREE.BufferAttribute(a, s, norm); g.setAttribute(n, q); return q; }; A('position', pos, 3); A('normal', nor, 4, true); A('uv', j('uv', Float32Array, 2), 2); A('aC', col, 4, true); A('aT', at, 4, true); A('aL', aL, 4, true); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, look.m); o.castShadow = o.receiveShadow = shadow; if (ink) { const I = new Int8Array(N * 4), S = new Map(), K = new Int32Array(N); let n = 0; const sums = []; for (let i = 0; i < N; i++) { const k = Math.round(pos[i * 3] * 500) + ',' + Math.round(pos[i * 3 + 1] * 500) + ',' + Math.round(pos[i * 3 + 2] * 500); let id = S.get(k); if (id === undefined) { S.set(k, id = n++); sums.push([0, 0, 0]); } K[i] = id; const v = sums[id]; v[0] += nor[i * 4]; v[1] += nor[i * 4 + 1]; v[2] += nor[i * 4 + 2]; } for (let i = 0; i < N; i++) { const v = sums[K[i]], l = Math.hypot(...v) || 1; for (let a = 0; a < 3; a++) I[i * 4 + a] = v[a] / l * 127; } A('aI', I, 4, true);
      const q = new THREE.Mesh(g, look.ink); q.name = 'ink'; q.raycast = () => {}; q.frustumCulled = o.frustumCulled; o.add(q); }
    this.L = null; o.userData.town = this; return o; } }
function blocked(x, y, z, p, S) { const dx = p[0] - x, dy = p[1] - y, dz = p[2] - z; for (const b of S) { let t0 = .02, t1 = .97; const lo = b.min, hi = b.max; for (let a = 0; a < 3 && t0 < t1; a++) { const o = a === 0 ? x : a === 1 ? y : z, d = a === 0 ? dx : a === 1 ? dy : dz; if (Math.abs(d) < 1e-6) { if (o < lo[a] || o > hi[a]) t1 = -1; continue; } let u = (lo[a] - o) / d, v = (hi[a] - o) / d; if (u > v) { const w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v; } if (t0 < t1) return true; } return false; }

/* ---- parts that move: only the changed ranges are rewritten and sent. part.m is a matrix in place space (applied after the frame it was built in) */
export class Movers {
  constructor(mesh) { this.mesh = mesh; const g = mesh.geometry; this.g = g; this.P = g.attributes.position.array.slice(); this.N = g.attributes.normal.array.slice(); this.I = g.attributes.aI && g.attributes.aI.array.slice(); for (const k of ['position', 'normal', 'aI']) if (g.attributes[k]) g.attributes[k].setUsage(THREE.DynamicDrawUsage); this.parts = mesh.userData.town.parts; this.by = Object.fromEntries(this.parts.map(p => [p.name, p])); mesh.frustumCulled = false; for (const c of mesh.children) c.frustumCulled = false;
    for (const p of this.parts) { const b = new THREE.Box3(); for (let i = p.a; i < p.b; i++) b.expandByPoint(_v.fromArray(this.P, i * 3)); p.box = b; p.mid = b.getCenter(new THREE.Vector3()); p.half = b.getSize(new THREE.Vector3()).multiplyScalar(.5); if (!p.pivot) p.pivot = p.mid.clone(); } }
  /* turn / shift a part about its pivot; rotation given in the frame it was built in */
  pose(name, { at = [0, 0, 0], rot = [0, 0, 0], q = null } = {}) { const p = this.by[name], fq = new THREE.Quaternion().setFromRotationMatrix(p.frame), r = q || fq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))).multiply(fq.clone().invert()); const t = q ? _v.set(...at) : _v.set(...at).applyQuaternion(fq); p.m.compose(t.clone().add(p.pivot), r, _s).multiply(_m.makeTranslation(-p.pivot.x, -p.pivot.y, -p.pivot.z)); p.dirty = true; return p; }
  flush() { const A = this.g.attributes; let any = false; for (const p of this.parts) { if (!p.dirty) continue; p.dirty = false; any = true; const e = p.m.elements, X = A.position.array, Y = A.normal.array, Z = A.aI && A.aI.array;
      for (let i = p.a; i < p.b; i++) { const a = i * 3, x = this.P[a], y = this.P[a + 1], z = this.P[a + 2]; X[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; X[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; X[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; const b = i * 4; for (const [s, d] of Z ? [[this.N, Y], [this.I, Z]] : [[this.N, Y]]) { const u = s[b], v = s[b + 1], w = s[b + 2]; d[b] = e[0] * u + e[4] * v + e[8] * w; d[b + 1] = e[1] * u + e[5] * v + e[9] * w; d[b + 2] = e[2] * u + e[6] * v + e[10] * w; } }
      A.position.addUpdateRange(p.a * 3, (p.b - p.a) * 3); A.normal.addUpdateRange(p.a * 4, (p.b - p.a) * 4); if (A.aI) A.aI.addUpdateRange(p.a * 4, (p.b - p.a) * 4); }
    if (any) for (const k of ['position', 'normal', 'aI']) if (A[k]) A[k].needsUpdate = true; } }

/* ---- bulbs on wires, and flames */
export const HUES = [0xffb347, 0xff4a35, 0x58c86a, 0xffe2a0];
export class Bulbs { constructor() { this.g = []; }
  one(p, ch, phase, hex, s = 1, tilt = [0, 0, 0]) { const g = new THREE.SphereGeometry(.078 * s, 9, 7); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (.078 * s), k = y > 0 ? 1 - .3 * y * y : 1; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } } g.scale(1, 1.5, 1); g.translate(0, -.15 * s, 0); return this.put(g, p, ch, phase, hex, tilt, 0); }
  flame(p, phase, s = 1) { const g = new THREE.LatheGeometry([[0, 0], [.1, .08], [.115, .17], [.06, .32], [0, .48]].map(q => new THREE.Vector2(q[0] * s, q[1] * s)), 7); return this.put(g, p, -1, phase, 0xffb050, [0, 0, 0], 1); }
  put(g, p, ch, phase, hex, tilt, kind) { g = g.toNonIndexed(); g.applyMatrix4(TRS(p, tilt)); const n = g.attributes.position.count, c = new THREE.Color(hex), C = new Float32Array(n * 3), B = new Uint8Array(n * 4), P = new Float32Array(n * 4), sd = (this.g.length * .618) % 1; for (let i = 0; i < n; i++) { C.set([c.r, c.g, c.b], i * 3); if (ch >= 0) B[i * 4 + ch] = 255; P.set([phase, kind, sd, p[1] / 16], i * 4); } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aB', new THREE.BufferAttribute(B, 4, true)); g.setAttribute('aP', new THREE.BufferAttribute(P, 4)); this.g.push(g); return this; }
  mesh(look, merge) { const g = merge(this.g); g.computeBoundingSphere(); const m = new THREE.Mesh(g, look.bulb); m.frustumCulled = false; this.g = null; return m; } }
/* one sagging span from a to b: wire into town t, bulbs into b, returns light positions */
export function hang(t, bulbs, a, b, { ch = 0, sag = .9, gap = .85, p0 = 0, p1 = 1, size = 1.25, hue = 0 } = {}) { const at = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - sag * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / gap)), W = []; for (let i = 0; i <= 8; i++) W.push(at(i / 8)); t.tube(W, .022, 'plain', { seg: 10, sides: 3, tint: 0x2a2028, snow: 0, ao: 0 });
  for (let i = 0; i < n; i++) { const f = (i + .5) / n, q = at(f); t.cyl(.045 * size, .045 * size, .1, 'plain', { at: [q[0], q[1] - .04, q[2]], seg: 5, tint: 0x3a2c30, snow: 0, ao: 0 }); bulbs.one(q, ch, p0 + (p1 - p0) * f, HUES[(i + hue) % 4], size, [((i * 7) % 5 - 2) * .06, 0, ((i * 3) % 5 - 2) * .07]); }
  const out = [], k = Math.max(1, Math.round(L / 2.6)); for (let i = 0; i < k; i++) { const q = at((i + .5) / k); out.push({ p: [q[0], q[1] - .25, q[2]], ch, k: 1.05, r: 8.2 }); } return out; }

/* ---- puffs of snow and splinters: one instanced draw, driven by dt */
export class Bits { constructor(n = 90) { const g = new THREE.OctahedronGeometry(1, 0); this.m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ emissive: 0x222238 }), n); this.m.frustumCulled = false; this.b = Array.from({ length: n }, () => ({ t: 9, l: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1, r: 0 })); this.i = 0; const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(0xffffff); for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, z); this.m.setColorAt(i, c); } this.R = rng(9); this.live = 0; }
  burst(p, n = 12, hex = 0xdfe6ff, pow = 2.5, size = .09) { const c = new THREE.Color(hex), R = this.R; for (let k = 0; k < n; k++) { const i = this.i++ % this.b.length, b = this.b[i]; b.t = 0; b.l = .7 + R() * .7; b.p.set(p.x + (R() - .5) * .5, p.y + (R() - .5) * .3, p.z + (R() - .5) * .5); b.v.set((R() - .5) * 2, R() * 1.3 + .2, (R() - .5) * 2).multiplyScalar(pow); b.s = size * (.5 + R()); b.r = R() * 9; this.m.setColorAt(i, c); } this.m.instanceColor.needsUpdate = true; this.live = 1.6; }
  tick(dt) { if (this.live <= 0) return; this.live -= dt; this.b.forEach((b, i) => { if (b.t > b.l) { if (b.t < 8) { b.t = 9; this.m.setMatrixAt(i, _m.makeScale(0, 0, 0)); } return; } b.t += dt; b.v.y -= 9 * dt; b.v.multiplyScalar(Math.exp(-1.2 * dt)); b.p.addScaledVector(b.v, dt); if (b.p.y < .04) { b.p.y = .04; b.v.set(0, 0, 0); } const s = b.s * Math.min(1, (b.l - b.t) * 4 + .01); this.m.setMatrixAt(i, _m.compose(b.p, _q.setFromEuler(_e.set(b.r + b.t * 5, b.r, b.t * 3)), new THREE.Vector3(Math.max(s, 0), Math.max(s, 0), Math.max(s, 0)))); }); this.m.instanceMatrix.needsUpdate = true; } }

/* ---- a chunk that falls: call on a part of a Movers; step until it sleeps */
export function drop(mv, name, vel, spin) { const p = mv.by[name]; p.fall = { x: new THREE.Vector3(), v: new THREE.Vector3(...vel), w: new THREE.Vector3(...spin), q: new THREE.Quaternion(), n: 0 }; p.pivot = p.mid.clone(); return p; }
export function fall(mv, p, dt) { const f = p.fall; if (!f || f.n > 4) return false; f.v.y -= 16 * dt; f.x.addScaledVector(f.v, dt); const w = f.w.length(); if (w > 1e-4) f.q.premultiply(_q.setFromAxisAngle(_v.copy(f.w).divideScalar(w), w * dt)); const low = (() => { let y = 0; const h = p.half; for (const [i, k] of [[0, h.x], [1, h.y], [2, h.z]]) { _v.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyQuaternion(f.q); y += Math.abs(_v.y) * k; } return y; })();
  const y = p.mid.y + f.x.y - low * .92; if (y < 0) { f.x.y -= y; if (f.v.y < 0) f.v.y *= -.28; f.v.x *= .6; f.v.z *= .6; f.w.multiplyScalar(.55); f.n++; } mv.pose(p.name, { at: f.x.toArray(), q: f.q }); return true; }
