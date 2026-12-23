// INTERIORS LIGHT: a room carries its own light, so it looks the same whatever scene it stands in and adds no scene light (a new light would recompile
// every material in the game). Per pixel: one FIRE with real shadows (a depth map drawn once in plain JS from the fire's place; the lookup sways, so
// the shadows dance), up to six small lamps, and the MOON through the window panes. Painted steps, not smooth gradients: the brushwork bends the edges.
import { THREE, S, sheet, PART_GLSL, inkMat, rng } from './core.js';
const V3 = THREE.Vector3;

/* everything the fire can see, as depth: x/z and y/z from the fire looking along +z */
const LO = [-5, -2.4], HI = [5, 3.2];
export function fireShadow(P, at, W = 768, H = 448, skip = null) {
  const buf = new Float32Array(W * H), pos = P.geo.attributes.position.array, near = .07; let nTri = 0;
  const px = [], v = [0, 0, 0].map(() => [0, 0, 0]);
  const plot = (a, b, c) => { const X = [], Y = [], I = []; for (const q of [a, b, c]) { X.push((q[0] / q[2] - LO[0]) / (HI[0] - LO[0]) * W); Y.push((q[1] / q[2] - LO[1]) / (HI[1] - LO[1]) * H); I.push(1 / q[2]); }
    const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(W - 1, Math.ceil(Math.max(...X))), y0 = Math.max(0, Math.floor(Math.min(...Y))), y1 = Math.min(H - 1, Math.ceil(Math.max(...Y))); if (x0 > x1 || y0 > y1) return;
    const A = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(A) < 1e-9) return;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w1 = ((x + .5 - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y + .5 - Y[0])) / A, w2 = ((X[1] - X[0]) * (y + .5 - Y[0]) - (x + .5 - X[0]) * (Y[1] - Y[0])) / A, w0 = 1 - w1 - w2; if (w0 < -.001 || w1 < -.001 || w2 < -.001) continue; const z = I[0] * w0 + I[1] * w1 + I[2] * w2, i = y * W + x; if (z > buf[i]) buf[i] = z; } };
  for (const p of P.parts) { if (!p.cast || !p.count || (skip && skip(p))) continue; const o = p.i * 12, m = P.mats;
    for (let t = p.start; t < p.start + p.count; t += 3) { let inn = 0; for (let k = 0; k < 3; k++) { const i = (t + k) * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2], q = v[k]; for (let r = 0; r < 3; r++) q[r] = m[o + r * 4] * x + m[o + r * 4 + 1] * y + m[o + r * 4 + 2] * z + m[o + r * 4 + 3] - at[r]; if (q[2] > near) inn++; }
      if (!inn) continue; nTri++; if (inn === 3) { plot(v[0], v[1], v[2]); continue; }
      px.length = 0; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (a[2] > near) px.push([...a]); if ((a[2] > near) !== (b[2] > near)) { const f = (near - a[2]) / (b[2] - a[2]); px.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, near]); } } for (let k = 1; k < px.length - 1; k++) plot(px[0], px[k], px[k + 1]); } }
  return { buf, W, H, nTri }; }

/* where things meet the floor: a soft dark footprint under everything lower than half a metre */
export function contact(P, box, W = 128, H = 128) { const a = new Float32Array(W * H), pos = P.geo.attributes.position.array, sx = W / (box.max[0] - box.min[0]), sz = H / (box.max[2] - box.min[2]);
  for (const p of P.parts) { if (!p.count || p.prop.name === 'shell' || p.nofoot) continue; const o = p.i * 12, m = P.mats; for (let t = p.start; t < p.start + p.count; t += 3) { let x = 0, y = 1e9, z = 0; const q = []; for (let k = 0; k < 3; k++) { const i = (t + k) * 3, X = pos[i], Y = pos[i + 1], Z = pos[i + 2], r = j => m[o + j * 4] * X + m[o + j * 4 + 1] * Y + m[o + j * 4 + 2] * Z + m[o + j * 4 + 3]; q.push([r(0), r(2)]); y = Math.min(y, r(1)); } if (y > .45) continue; const w = 1 - y / .6;
      for (const [u, v2] of [[1, 0], [0, 1], [0, 0], [.33, .33], [.5, .5], [.5, 0], [0, .5]]) { const X = q[0][0] * u + q[1][0] * v2 + q[2][0] * (1 - u - v2), Z = q[0][1] * u + q[1][1] * v2 + q[2][1] * (1 - u - v2), i = Math.floor((X - box.min[0]) * sx), j = Math.floor((Z - box.min[2]) * sz); if (i >= 0 && j >= 0 && i < W && j < H) a[j * W + i] = Math.max(a[j * W + i], w); } } }
  const b = new Float32Array(W * H); for (let pass = 0; pass < 3; pass++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -1; k <= 1; k++) s += a[y * W + Math.min(W - 1, Math.max(0, x + k))]; b[y * W + x] = s / 3; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -1; k <= 1; k++) s += b[Math.min(H - 1, Math.max(0, y + k)) * W + x]; a[y * W + x] = s / 3; } }
  return new Uint8Array(a.map(x => Math.min(255, x * 330))); }

/* L = { fire: [x, y, z], lamps: [{ at, color, k, r }] (max 6), moon: { dir, wall: x, y0, y1, z, w } | null, ambient: { up, down }, box } */
export function roomMeshes(P, L, { low = false } = {}) {
  const sh = fireShadow(P, L.fire, low ? 512 : 768, low ? 300 : 448), st = new THREE.DataTexture(sh.buf, sh.W, sh.H, THREE.RedFormat, THREE.FloatType); st.minFilter = st.magFilter = THREE.NearestFilter; st.needsUpdate = true;
  const ct = new THREE.DataTexture(contact(P, L.box), 128, 128, THREE.RedFormat); ct.minFilter = ct.magFilter = THREE.LinearFilter; ct.needsUpdate = true;
  const lp = [], lc = []; for (let i = 0; i < 6; i++) { const l = L.lamps[i]; lp.push(new THREE.Vector4(...(l ? l.at : [0, -99, 0]), l ? l.r : 1)); lc.push(l ? new THREE.Color(l.color).multiplyScalar(l.k) : new THREE.Color(0)); }
  const c = h => new THREE.Color(h), m = L.moon;
  const u = { uParts: { value: P.tex }, uSheet: { value: sheet() }, uT: { value: 0 }, uFire: { value: new V3(...L.fire) }, uFlick: { value: 1 }, uSway: { value: new V3() }, uShadow: { value: st }, uShSize: { value: new THREE.Vector2(sh.W, sh.H) }, uFoot: { value: ct }, uFireHi: { value: c(L.fireHi || 0xffbe6a).multiplyScalar(L.fireK || 3.2) }, uFireLo: { value: c(L.fireLo || 0xe07a40).multiplyScalar((L.fireK || 3.2) * .75) }, uFireR: { value: L.fireR || 5.2 },
    uUp: { value: c(L.ambient.up) }, uDown: { value: c(L.ambient.down) }, uLp: { value: lp }, uLc: { value: lc }, uMin: { value: new V3(...L.box.min) }, uMax: { value: new V3(...L.box.max) }, uHide: { value: new THREE.Vector4() }, uHideTop: { value: 0 },
    uMoonD: { value: m ? new V3(...m.dir).normalize() : new V3(1, 0, 0) }, uMoonW: { value: m ? new THREE.Vector4(m.y0, m.y1, m.z, m.w) : new THREE.Vector4() }, uMoonX: { value: m ? m.wall : -99 }, uMoonC: { value: m ? c(m.color || 0x8fa8ff).multiplyScalar(m.k ?? 1) : c(0) } };
  /* a wall between the camera and the room is not drawn (side 1..4 = +x -x +z -z, 5 = the ceiling): third-person cameras need it, and the showroom looks in from outside */
  const HIDE = `float sd = floor(aF.w * 255.0 + .5); if ((sd == 1.0 && uHide.x > .5) || (sd == 2.0 && uHide.y > .5) || (sd == 3.0 && uHide.z > .5) || (sd == 4.0 && uHide.w > .5) || (sd == 5.0 && uHideTop > .5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`;
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: PART_GLSL + `attribute vec4 color; uniform vec4 uHide; uniform float uHideTop, uT; varying vec3 vR, vN, vC, vE; varying vec2 vUv; varying vec4 vF;
    void main(){ vec4 a, b, c; partRows(a, b, c); vec4 q = vec4(position, 1.0); vec3 r = vec3(dot(a, q), dot(b, q), dot(c, q)); if (aF.z > 0.0) { r.x += sin(uT * 1.7 + r.x * 3.0 + r.y) * aF.z * .05; r.z += sin(uT * 1.3 + r.x * 2.0) * aF.z * .04; }
      vR = r; vN = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)); vC = pow(color.rgb, vec3(2.2)); vF = vec4(aF.xyz, color.a); vUv = uv; vec4 v = modelViewMatrix * vec4(r, 1.0); vE = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * v; ${HIDE} }`,
    fragmentShader: `uniform sampler2D uSheet, uShadow, uFoot; uniform vec3 uFire, uSway, uFireHi, uFireLo, uUp, uDown, uMin, uMax, uMoonD, uMoonC; uniform vec2 uShSize; uniform vec4 uMoonW, uLp[6]; uniform vec3 uLc[6]; uniform float uFlick, uFireR, uMoonX, uT; varying vec3 vR, vN, vC, vE; varying vec2 vUv; varying vec4 vF;
    float seen(ivec2 p, float z){ p = clamp(p, ivec2(0), ivec2(uShSize) - 1); return texelFetch(uShadow, p, 0).r > z ? 0.0 : 1.0; }
    float lit(vec2 t, float z){ vec2 p = (t - vec2(${LO[0].toFixed(1)}, ${LO[1].toFixed(1)})) / vec2(${(HI[0] - LO[0]).toFixed(1)}, ${(HI[1] - LO[1]).toFixed(1)}); if (p.x < .005 || p.y < .005 || p.x > .995 || p.y > .995) return 1.0; p = p * uShSize - .5; ivec2 i = ivec2(floor(p)); vec2 f = fract(p); return mix(mix(seen(i, z), seen(i + ivec2(1, 0), z), f.x), mix(seen(i + ivec2(0, 1), z), seen(i + ivec2(1, 1), z), f.x), f.y); }
    float fireSeen(vec3 p, vec3 n){ vec3 d = p + n * .05 - uFire; if (d.z < .1) return 1.0; float z = 1.0 / (d.z * .985 - .03); vec2 t = (d.xy + uSway.xy) / d.z, s = vec2(.022, .016); return (lit(t + s, z) + lit(t - s, z) + lit(t + vec2(s.x, -s.y), z) + lit(t - vec2(s.x, -s.y), z)) * .25; }
    /* painted steps: flat patches with a short soft edge */
    float steps(float v, float k){ v *= k; float f = floor(v); return (f + smoothstep(.32, .68, v - f)) / k; }
    void main(){ vec3 n = normalize(vN), tx = texture2D(uSheet, vUv).rgb, al = tx * vC; float lum = dot(tx, vec3(.33)), br = (lum - .42) * .26;
      vec3 dF = uFire + vec3(uSway.xy, 0.0) - vR; float d = length(dF); dF /= d; float nl = dot(n, dF), at = 1.0 / (1.0 + d * d / (uFireR * uFireR)) ; at *= at; float sh = fireSeen(vR, n);
      float f = clamp(nl * .82 + .18, 0.0, 1.0) * at * sh * uFlick; f = steps(clamp(f * (1.0 + br * 1.6) + br * .12, 0.0, 1.2), 5.0);
      vec3 li = mix(uDown, uUp, n.y * .5 + .5 + br * .3); float corner = min(min(vR.x - uMin.x, uMax.x - vR.x), min(vR.z - uMin.z, uMax.z - vR.z)); li *= mix(.62, 1.0, smoothstep(-.1, 1.6, corner));
      float foot = texture2D(uFoot, (vR.xz - uMin.xz) / (uMax.xz - uMin.xz)).r * smoothstep(.5, .0, vR.y); li *= 1.0 - foot * .62; 
      li += mix(uFireLo, uFireHi, clamp(f * 1.5, 0.0, 1.0)) * f * (1.0 - foot * .45);
      for (int i = 0; i < 6; i++) { vec3 q = uLp[i].xyz - vR; float e = length(q), w = clamp(dot(n, q / e) * .7 + .3, 0.0, 1.0) / (1.0 + e * e / (uLp[i].w * uLp[i].w)); w *= smoothstep(uLp[i].w * 3.2, uLp[i].w * 1.4, e); li += uLc[i] * steps(w * (1.0 + br * 2.0), 4.0) * (1.0 - foot * .4); }
      if (uMoonX > -90.0 && vR.x > uMoonX + .05) { float s = (uMoonX - vR.x) / uMoonD.x; vec3 q = vR + uMoonD * s; float wd = uMoonW.w, x = (q.z - uMoonW.z) / wd, y = (q.y - uMoonW.x) / (uMoonW.y - uMoonW.x), so = .012 + s * .0028, top = uMoonW.y - wd + sqrt(max(0.0, 1.0 - x * x)) * wd;
        float w = smoothstep(1.0 + so, 1.0 - so, abs(x)) * smoothstep(-so, so, y) * smoothstep(so * 2.0, -so * 2.0, q.y - top); w *= smoothstep(.03, .09 + so, abs(x)); float fy = abs(fract(y * 4.0 + .5) - .5) * (uMoonW.y - uMoonW.x) * .25; w *= y < .1 ? 1.0 : smoothstep(.015, .07 + so, fy); li += uMoonC * w * (clamp(dot(n, uMoonD), 0.0, 1.0) * .85 + .15) * (1.0 + br * 2.0); }
      /* what the lamps don't reach turns plum, it never goes black */
      vec3 warm = li - mix(uDown, uUp, .5) * .6; float un = 1.0 - smoothstep(.0, .55, max(warm.r, warm.b * .7)); float g = dot(al, vec3(.35, .45, .2)); al = mix(al, mix(al, vec3(.62, .5, 1.12) * (g * 1.15 + .018), .72), un); vec3 c = al * li;
      if (vF.x > 0.0) { vec3 v = normalize(vE - vR), h = normalize(v + dF); float sp = pow(max(dot(n, h), 0.0), 110.0) * at * sh * 2.2; vec3 h2 = normalize(v + normalize(vec3(-.4, .8, .4))); sp += pow(max(dot(n, h2), 0.0), 60.0) * .14; c += (vC * .6 + .4) * uFireHi * smoothstep(.18, .3, sp + br * .3) * vF.x * .5; }
      float tw = vF.y > 0.0 ? .42 + .58 * smoothstep(-.1, .25, sin(uT * (1.1 + fract(vF.y * 7.0)) + vF.y * 60.0)) : 1.0; c = mix(c, al * 2.6 * tw, vF.w);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const G = new THREE.Group(), mesh = new THREE.Mesh(P.geo, mat); mesh.frustumCulled = false; G.add(mesh); const own = [mat, st, ct];
  if (!low) { const i = inkMat(u, HIDE), k = new THREE.Mesh(P.inkGeo, i); k.frustumCulled = false; k.name = 'ink'; k.raycast = () => {}; G.add(k); own.push(i); }
  const eye = new V3(); mesh.onBeforeRender = (r, s, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); mesh.worldToLocal(eye); const e = .15, a = L.box; u.uHide.value.set(+(eye.x > a.max[0] - e), +(eye.x < a.min[0] + e), +(eye.z > a.max[2] - e), +(eye.z < a.min[2] + e)); u.uHideTop.value = +(eye.y > (L.top ? L.top(eye.x, eye.z) : a.max[1]) - e); };
  return { group: G, uniforms: u, reshade() { const n = fireShadow(P, L.fire, sh.W, sh.H); sh.buf.set(n.buf); st.needsUpdate = true; ct.image.data.set(contact(P, L.box)); ct.needsUpdate = true; }, stat: sh.nTri, dispose() { P.geo.dispose(); P.tex.dispose(); for (const x of own) x.dispose(); } }; }

/* the fire: painted flames, four flat colours with a wandering edge, on a few standing cards that turn to the camera */
const NOISE = `float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;
export function flames(list) { const n = list.length, P = [], U = [], A = [], I = []; list.forEach(([x, y, z, w, h], i) => { for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { P.push(x, y, z); U.push(a * w, b * h); A.push(i * 1.7 + .3, w); } const o = i * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex(I);
  const u = { uT: { value: 0 }, uPow: { value: 1 } }, m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec2 aQ, aS; varying vec2 vUv, vS; uniform float uPow; void main(){ vUv = uv; vS = aS; vec4 v = modelViewMatrix * vec4(position, 1.0); vec3 up = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), rt = normalize(cross(up, -normalize(v.xyz))); v.xyz += rt * aQ.x + up * aQ.y * uPow; gl_Position = projectionMatrix * v; }',
    fragmentShader: NOISE + `uniform float uT, uPow; varying vec2 vUv, vS; void main(){ float t = uT * 1.5 + vS.x * 9.0; vec2 p = vUv; float lean = (ns(vec2(t * .6, vS.x)) - .5) * .5 * p.y * p.y; p.x += lean + (ns(vec2(p.x * 2.0 + vS.x, p.y * 2.6 - t * 1.5)) - .5) * .5 * p.y; float x = abs(p.x - .5) * 2.0;
      float tongue = ns(vec2(p.x * 5.0 + vS.x * 3.0, t * 1.1 - p.y * 1.2)); float top = (.36 + .62 * tongue) * (1.0 - x * x * .9); float body = sqrt(max(0.0, 1.0 - pow(abs(p.y * 2.1 - .42), 2.0) * .42)); float f = min(top - p.y, (.92 * body - x) * .55); if (f < 0.0) discard;
      vec3 c = f < .04 ? vec3(.62, .07, .02) : f < .17 ? vec3(1.7, .36, .03) : f < .32 ? vec3(2.0, .82, .08) : vec3(2.3, 1.75, .62); gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return { mesh, u, dispose() { g.dispose(); m.dispose(); } }; }

/* the night outside a window: the painted hill far off, a moon halo and snow in three depths. The picture slides with the eye, so it sits far behind the glass */
export function nightPane(shape, w, h) { const g = new THREE.ShapeGeometry(shape, 14), u = { uSheet: { value: sheet() }, uT: { value: 0 }, uCell: { value: new THREE.Vector4(...S.picHouse) }, uWH: { value: new THREE.Vector2(w, h) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vP; varying vec3 vE; void main(){ vP = position.xy; vE = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: NOISE + `uniform sampler2D uSheet; uniform vec4 uCell; uniform vec2 uWH; uniform float uT; varying vec2 vP; varying vec3 vE; float fl(vec2 p, float s, float v, float r){ p.x += sin(uT * .5 + p.y * 1.5) * .06; p.y += uT * v; p *= s; vec2 i = floor(p); float a = h(i); vec2 o = vec2(h(i + 3.7), h(i + 9.1)) * .6 + .2; return a > .45 ? smoothstep(r, r * .6, length(fract(p) - o)) : 0.0; }
      void main(){ vec3 e = vE / max(.2, vE.z); vec2 far = vP - e.xy * .9, q = clamp((far - vec2(0.0, uWH.y * .5)) / (uWH.y * 1.25) + vec2(.5, .5), .01, .99); vec3 c = texture2D(uSheet, uCell.xy + q * uCell.zw).rgb * vec3(.75, .85, 1.35);
        float s = fl(vP - e.xy * .6, 5.0, .22, .10) * .5 + fl(vP - e.xy * .3 + 4.0, 3.4, .34, .10) * .8 + fl(vP - e.xy * .1 + 9.0, 2.2, .5, .09); c = mix(c, vec3(.86, .9, 1.0), clamp(s, 0.0, 1.0)); gl_FragColor = vec4(c * .95, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); return { mesh: new THREE.Mesh(g, m), u, dispose() { g.dispose(); m.dispose(); } }; }

/* bits in the air: sparks, soot, dust, scraps of paper. One draw, a fixed pool */
export class Bits { constructor(n = 120) { this.n = n; const g = new THREE.OctahedronGeometry(1, 0); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), n); this.mesh.frustumCulled = false; this.p = Array.from({ length: n }, () => ({ l: 0 })); this.at = 0; this.M = new THREE.Matrix4(); this.c = new THREE.Color(); this.r = rng(5); this.S = new V3(); this.Q = new THREE.Quaternion(); this.V = new V3(); for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, this.M.makeScale(0, 0, 0)); this.mesh.setColorAt(i, this.c.set(0)); } }
  put(pos, vel, { size = .02, life = 1, g = 0, drag = 1, color = 0xffaa55, k = 1, grow = 0, floor = 0 } = {}) { const i = this.at++ % this.n, b = this.p[i]; Object.assign(b, { x: pos[0], y: pos[1], z: pos[2], vx: vel[0], vy: vel[1], vz: vel[2], l: life, L: life, size, g, drag, grow, floor, sp: this.r() * 6 }); this.mesh.setColorAt(i, this.c.set(color).multiplyScalar(k)); this.mesh.instanceColor.needsUpdate = true; }
  puff(at, n, { spread = .15, v = .6, up = .5, ...o }) { const r = this.r; for (let i = 0; i < n; i++) { const a = r() * 6.28, s = r(); this.put([at[0] + Math.cos(a) * s * spread, at[1] + r() * spread * .5, at[2] + Math.sin(a) * s * spread], [Math.cos(a) * v * (.4 + r()), up * (.3 + r()), Math.sin(a) * v * (.4 + r())], { ...o, size: o.size * (.6 + r() * .8), life: o.life * (.6 + r() * .7) }); } }
  tick(dt) { let any = false; for (let i = 0; i < this.n; i++) { const b = this.p[i]; if (b.l <= 0) continue; any = true; b.l -= dt; const f = Math.exp(-b.drag * dt); b.vx *= f; b.vz *= f; b.vy = b.vy * f - b.g * dt; b.x += b.vx * dt; b.y = Math.max(b.floor, b.y + b.vy * dt); b.z += b.vz * dt; const u = Math.max(0, b.l / b.L), s = b.size * (b.grow ? (1 + b.grow * (1 - u)) * Math.min(1, u * 2.5) : Math.min(1, u * 3)); this.Q.setFromAxisAngle(this.V.set(.3, .8, .5).normalize(), b.sp + b.l * 5); this.mesh.setMatrixAt(i, this.M.compose(this.V.set(b.x, b.y, b.z), this.Q, this.S.set(s, s, s * .8))); } if (any) this.mesh.instanceMatrix.needsUpdate = true; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); } }
