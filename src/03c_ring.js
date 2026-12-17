// ---------------------------------------------------------------- RING FX (build 449, his: "there are a bunch of RINGS that are just two-dimensional
// flat plain-colour rings, like when an enemy drops something ... either custom rings made from images, or build more interesting ones with code").
// ONE ring shader for the whole game (RFX.mat): a soft hot inner edge fading out behind, a noise-broken / turbulent thickness, a chromatic edge (cyan
// leading, magenta trailing, white-hot where they meet), a slight wobble + flicker, an ease-out expansion, and at the end it breaks up into dashes (plus
// real sparks from ringFx). Painted: the intensity is stepped into soft bands. Kinds (aKind):
//   0 SHOCK  -- fast, thick -> thin, for blasts / landings / slams / splashes          ringFx(p, { kind: 'shock', r, T, normal, tint })
//   1 PULSE  -- slow, soft, looping: 3 offset rings drifting out (beacons, markers)       RFX.single('pulse') -> set .u = phase each frame
//   2 IMPACT -- tiny + quick, with a 4-point flash, for hits / pickups                    ringFx(p, { kind: 'impact', r })
//   3 MARK   -- a steady ring with rotating broken dashes (telegraphs, reticles, pads)    RFX.single('mark') -> .u = intensity
// One-shot rings come from ONE InstancedMesh pool (RFX.pool, one draw); persistent ones are RFX.single(kind) = a 1-instance InstancedMesh sharing the
// same material, built in the XY plane like a RingGeometry of outer radius 1 (so it drops in where a flat ring mesh was, transforms and all).
// Debug: JAX.ring = { fx(kind), RFX }.
const RFX = { N: 64, live: [], kinds: { shock: 0, pulse: 1, impact: 2, mark: 3 } };
RFX.mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: `attribute float aU; attribute float aSeed; attribute float aKind; attribute float aA; attribute vec3 aTint; varying vec2 vP; varying float vU, vSeed, vKind, vA; varying vec3 vTint;
    void main() { vP = position.xy; vU = aU; vSeed = aSeed; vKind = aKind; vA = aA; vTint = aTint; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float uT; varying vec2 vP; varying float vU, vSeed, vKind, vA; varying vec3 vTint;
    float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float an(float a, float fq, float t) { vec2 c = vec2(cos(a), sin(a)) * fq; return vn(c + vec2(vSeed * 7.1, t)) * .65 + vn(c * 2.3 + vec2(t * 1.7, vSeed * 3.3)) * .35; } /* noise round the ring: wraps */
    float band(float r, float R, float w) { float d = (r - R) / max(w, 1e-3); return d > 0. ? exp(-d * d * 5.) : exp(d * 2.6) * .5 + exp(-d * d * 5.) * .5; } /* sharp outside, a soft fading wake inside */
    void main() { float r = length(vP), a = atan(vP.y, vP.x), u = clamp(vU, 0., 1.), k = 0.; vec3 c = vec3(0.);
      vec3 CY = vec3(.25, 1.9, 2.4), MG = vec3(2.2, .35, 1.8), WH = vec3(2.6, 2.5, 2.4);
      float n = an(a, 3., uT * 1.3 + u * 2.), n2 = an(a, 9., uT * 2. - u * 3.);
      r += (n - .5) * .045 + sin(a * 7. + vSeed * 9. + uT * 14.) * .008;  /* wobble */
      if (vKind < .5 || (vKind > 1.5 && vKind < 2.5)) { /* SHOCK / IMPACT */
        bool imp = vKind > 1.5; float e = 1. - pow(1. - u, imp ? 2. : 3.);
        float R = mix(imp ? .06 : .14, .9, e), w = mix(imp ? .24 : .15, .025, u) * (.55 + .9 * n2);
        float lead = band(r, R + .035, w * .8), core = band(r, R, w), trail = band(r, R - .04, w * 1.1);
        c = CY * lead + MG * trail * .9 + WH * pow(core, 3.) * .8; k = max(max(lead, trail), core);
        float fade = pow(1. - u, imp ? 1.8 : 1.3); c *= fade;
        if (u > .5) { float cut = smoothstep(.5, 1., u); c *= step(cut * .85, an(a, 14., vSeed * 5.)); } /* breaks into dashes at the end */
        if (imp) { float sp = pow(abs(cos(a * 2. + vSeed * 6.)), 60.) * smoothstep(.95, .0, r) * (1. - u) * 2.2; c += WH * sp; } }
      else if (vKind < 1.5) { /* PULSE: 3 offset rings drifting out */
        for (int i = 0; i < 3; i++) { float ui = fract(u + float(i) / 3.); float R = mix(.25, .95, ui), w = .07 * (.6 + .8 * n2);
          float b = band(r, R, w) * sin(3.1416 * ui); c += mix(CY, MG, ui) * b * .8 + WH * pow(band(r, R, w * .5), 4.) * sin(3.1416 * ui) * .5; } }
      else { /* MARK: steady, with rotating broken dashes */
        float R = .9, w = .045 * (.7 + .6 * n2), b = band(r, R, w), dash = smoothstep(.35, .6, fract(a / 6.2832 * 16. + uT * .35 + vSeed));
        float inner = band(r, .78, .02) * smoothstep(.3, .7, n) * .7;
        c = (mix(MG, CY, .5 + .5 * sin(a * 2. + uT * 2.)) * b * (.45 + .55 * dash) + WH * pow(b, 4.) * .6 + CY * inner) * (.6 + .4 * u); }
      float L = max(c.r, max(c.g, c.b)); c *= (floor(L * 4. + .5) / 4. + L) / (2. * max(L, 1e-3)); /* painted: half-way to 4 soft bands */
      c *= vTint * vA * (.92 + .08 * sin(uT * 37. + vSeed * 20.)); /* flicker */
      if (r > 1.) c = vec3(0.);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` });
RFX.matTop = RFX.mat.clone(); RFX.matTop.uniforms = RFX.mat.uniforms; RFX.matTop.depthTest = false; /* for HUD-ish reticles drawn over the world */
function rfxGeo(n, ground) { const g = new THREE.PlaneGeometry(2, 2); if (ground) g.rotateX(-Math.PI / 2);
  for (const [k, s] of [['aU', 1], ['aSeed', 1], ['aKind', 1], ['aA', 1], ['aTint', 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s).fill(s === 3 || k === 'aA' ? 1 : 0), s));
  return g; }
RFX.pool = new THREE.InstancedMesh(rfxGeo(RFX.N), RFX.mat, RFX.N); RFX.pool.frustumCulled = false; RFX.pool.count = 1; RFX.pool.renderOrder = 6;
RFX.pool.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -200, 0)); scene.add(RFX.pool); /* one far below at boot: compiles with the level */
// a persistent ring: a 1-instance mesh in the XY plane (outer radius 1, like RingGeometry(.., 1)); ground: baked flat (XZ). Set .u / .a / tint per frame.
RFX.single = (kind = 'mark', o = {}) => { const g = rfxGeo(1, !!o.ground), m = new THREE.InstancedMesh(g, o.top ? RFX.matTop : RFX.mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false;
  const A = g.attributes; A.aKind.array[0] = RFX.kinds[kind] ?? 3; A.aSeed.array[0] = Math.random(); if (o.tint) A.aTint.array.set(o.tint);
  Object.defineProperty(m, 'u', { get: () => A.aU.array[0], set: v => { A.aU.array[0] = v; A.aU.needsUpdate = true; } });
  Object.defineProperty(m, 'a', { get: () => A.aA.array[0], set: v => { A.aA.array[0] = v; A.aA.needsUpdate = true; } });
  m.tint = (r, gg, b) => { A.aTint.array[0] = r; A.aTint.array[1] = gg; A.aTint.array[2] = b; A.aTint.needsUpdate = true; }; return m; };
const _rfQ = new THREE.Quaternion(), _rfZ = new THREE.Vector3(0, 0, 1), _rfM = new THREE.Matrix4(), _rfS = new THREE.Vector3();
// a one-shot ring at p: kind 'shock' | 'impact' | 'pulse'; r = final radius (m); T = life (s); normal = the ring's axis (null: faces the camera);
// tint = [r, g, b] multiplier; sparks = how many shaped sparks it throws off as it dissolves
function ringFx(p, o = {}) { if (RFX.live.length >= RFX.N - 1) RFX.live.shift();
  const kind = o.kind || 'shock', R = { p: p.clone(), kind: RFX.kinds[kind] ?? 0, r: o.r || 1, T: o.T || (kind === 'impact' ? .22 : kind === 'pulse' ? 1.2 : .45), t: 0, n: o.normal ? o.normal.clone().normalize() : null,
    tint: o.tint || [1, 1, 1], seed: Math.random(), sp: o.sparks ?? (kind === 'shock' ? 10 : 0), a: o.a ?? 1 }; RFX.live.push(R); return R; }
function ringTick(dt) { RFX.mat.uniforms.uT.value = clock; const P = RFX.pool, A = P.geometry.attributes; let n = 0;
  for (let i = RFX.live.length - 1; i >= 0; i--) { const R = RFX.live[i]; R.t += dt; const u = R.t / R.T;
    if (R.sp && !R.spDone && u > .55) { R.spDone = true; const ax = R.n || _rfS.copy(camera.position).sub(R.p).normalize(), t1 = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(ax, t1);
      const rr = R.r * .8; for (let q = 0; q < R.sp; q++) { const a = (q + Math.random() * .5) / R.sp * 6.283, d = t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a));
        spark(R.p.clone().addScaledVector(d, rr), d.multiplyScalar(rand(1.5, 3.5) * R.r), rand(.18, .3), rand(.08, .14), 8 + (q % 4), q % 2 ? [.4, 1.9, 2.4] : [2.2, .5, 1.8], { drag: 3 }); } }
    if (u >= 1) { RFX.live.splice(i, 1); continue; } }
  for (const R of RFX.live) { if (n >= RFX.N) break; if (R.n) _rfQ.setFromUnitVectors(_rfZ, R.n); else _rfQ.copy(camera.quaternion);
    P.setMatrixAt(n, _rfM.compose(R.p, _rfQ, _rfS.setScalar(R.r))); A.aU.array[n] = R.t / R.T; A.aSeed.array[n] = R.seed; A.aKind.array[n] = R.kind; A.aA.array[n] = R.a; A.aTint.array.set(R.tint, n * 3); n++; }
  if (n === 0 && clock < 6) { P.setMatrixAt(0, _rfM.makeTranslation(0, -200, 0)); n = 1; }
  P.count = n; P.instanceMatrix.needsUpdate = true; for (const k of ['aU', 'aSeed', 'aKind', 'aA', 'aTint']) A[k].needsUpdate = true; }
setTimeout(() => { if (window.JAX) window.JAX.ring = { RFX, fx: (kind = 'shock', r = 1.5) => { const P = window.JAX.player.pos; return ringFx(P.clone().setY(P.y + 1.2), { kind, r }); } }; }, 0);
