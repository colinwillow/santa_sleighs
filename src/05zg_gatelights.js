// ---------------------------------------------------------------- GATE CHARGE-UP LIGHTS (Colin, Dec 13: the Construct gate should visibly POWER UP when he
// steps on a destination pad). Its own part, wired from outside: it wraps 05za conPadTick (theirs first, then GLT's) and only READS the Construct's state
// (CON.g / CON.gateF / CONGATE / CON.arm / CON_DEST / conDiveDest) -- nothing in 05za is changed.
//   * 6 LAMPS up EACH side of the ring, on its inner lip (between the hole's edge and the chevrons). A pad arms a destination (CON.arm) = they light ONE PAIR
//     at a time from the BOTTOM to the TOP (GLT.climb s in all), each with a click + a rising tone.
//   * All lit = the RING lights (a band on its face + its inner edge) and PULSES slowly (GLT.pulse s). Light spills out: a SHAPED glow on the floor in front
//     (the opening's fan, laid on the plinth / steps / hall floor as sampled -- no disc) and RAY wedges out of the opening, fading with distance.
//   * The destination's colour. PAD LOCK: the armed gate stays lit + pulsing. Disarmed (the CHARACTER pad, CON.arm null) = it powers DOWN top to bottom.
//     A new destination while lit = down to dark, then up again in the new colour. A skydive destination never charges the gate (05za: the gate stays shut).
//   * Cheap: no lights. 4 draws (the lamps: one opaque mesh, per-vertex pair index; the ring, the spill, the rays: additive), compiled at build.
//   Perf LOOK: GATE LIGHTS: ON / OFF. Debug: JAX.gate.
var GLT = { on: (() => { try { return localStorage.getItem('santa.gateLights') !== '0'; } catch (e) { return true; } })(), N: 6, climb: 1.2, pulse: 1.8,
  built: false, g: null, lit: 0, ring: 0, arm: null, col: new THREE.Color(0x36f4ff), t: 0, step: 0, u: null, pin: null };
const GLT_VS = 'varying vec2 vUv; varying float vI; attribute float aI; void main() { vUv = uv; vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
function gltMat(fs, additive) { return new THREE.ShaderMaterial({ uniforms: GLT.u, vertexShader: GLT_VS, fragmentShader: fs, transparent: !!additive, depthWrite: !additive,
  blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, toneMapped: false }); }
function gltBuild() { if (GLT.built || typeof CON === 'undefined' || !CON.built || !CON.g || !CON.gateF) return; GLT.built = true;
  const F = CON.gateF, { ri, ro, cy: Cy, plinth: ph } = CONGATE, g = GLT.g = new THREE.Group(); g.name = 'gate lights'; g.position.set(F.x, 0, F.z); CON.g.add(g);
  GLT.u = { uCol: { value: GLT.col }, uLit: { value: 0 }, uRing: { value: 0 }, uK: { value: 0 }, uT: { value: 0 } };
  // ---- the lamps: N pairs on the inner lip, angles from just over the plinth to near the top, each pulled clear of the nearest chevron
  const chev = []; for (let k = 0; k < CONGATE.chev; k++) chev.push(Math.PI / 2 + k * 2 * Math.PI / CONGATE.chev);
  const a0 = Math.asin(Math.max(-.95, (ph + .9 - Cy) / (ri + .3))), a1 = 1.36, R = ri + .32, pos = [], uv = [], ai = [], idx = [];
  const box = (cx, cy, cz, w, h, d, rz, i) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.rotateZ(rz); b.translate(cx, cy, cz); const p = b.attributes.position.array, q = b.attributes.uv.array, n = pos.length / 3;
    for (let k = 0; k < p.length; k++) pos.push(p[k]); for (let k = 0; k < q.length; k++) uv.push(q[k]); for (let k = 0; k < p.length / 3; k++) ai.push(i); };
  GLT.ang = []; for (let i = 0; i < GLT.N; i++) { let a = a0 + (a1 - a0) * i / (GLT.N - 1); for (const c of chev) { let d = Math.atan2(Math.sin(a - c), Math.cos(a - c)); if (Math.abs(d) < .1) a = c + (d < 0 ? -.1 : .1); } GLT.ang.push(a);
    for (const sd of [1, -1]) { const x = sd * R * Math.cos(a), y = Cy + R * Math.sin(a), rz = sd > 0 ? a - Math.PI / 2 : Math.PI / 2 - a; box(x, y, 1.04, .78, .42, .2, rz, i); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lg.setAttribute('aI', new THREE.Float32BufferAttribute(ai, 1));
  GLT.lamps = new THREE.Mesh(lg, gltMat('uniform vec3 uCol; uniform float uLit, uK; varying vec2 vUv; varying float vI; void main() { float on = clamp(uLit - vI, 0.0, 1.0);'
    + ' float edge = smoothstep(0.0, 0.18, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y))); vec3 off = vec3(0.07, 0.07, 0.11) + vec3(0.05) * edge; vec3 hot = uCol * (2.2 + 1.2 * uK) + vec3(0.35) * edge;'
    + ' gl_FragColor = vec4(mix(off, hot, on), 1.0); }', false)); GLT.lamps.frustumCulled = false; g.add(GLT.lamps);
  // ---- the ring: a band on the face (the purple blocks' front) + the inner edge, one additive ring strip each, brightest at its middle
  const rg = (r0, r1, z) => { const G = new THREE.RingGeometry(r0, r1, 96, 1); G.translate(0, Cy, z); return G; };
  const ringG = gltMergeG([rg(ri + .05, ro - .1, 1.04), rg(ri - .02, ri + .3, .2)]); { const P = ringG.attributes.position, n = P.count, t = new Float32Array(n), half = n / 2; for (let k = 0; k < n; k++) { const r = Math.hypot(P.getX(k), P.getY(k) - Cy), A = k < half ? [ri + .05, ro - .1] : [ri - .02, ri + .3]; t[k] = (r - A[0]) / (A[1] - A[0]); }
    ringG.setAttribute('aI', new THREE.Float32BufferAttribute(t, 1)); }   /* aI = 0 at a band's inner edge .. 1 at its outer: the light hugs the hole */
  GLT.ringM = new THREE.Mesh(ringG, gltMat('uniform vec3 uCol; uniform float uRing, uK, uT; varying vec2 vUv; varying float vI; void main() { float k = uRing * (0.3 + 0.7 * uK); float f = pow(1.0 - clamp(vI, 0.0, 1.0), 2.2);'
    + ' gl_FragColor = vec4(uCol * k * f * 0.85, 1.0); }', true)); GLT.ringM.frustumCulled = false; GLT.ringM.renderOrder = 6; g.add(GLT.ringM);
  // ---- the spill: a strip down the gate's axis laid on what is under it (plinth, steps, hall floor), its shape in the shader: the opening's width at the
  // gate fanning out + fading; streaks along it (the rays' footprints)
  { const L = 16, NZ = 80, W = ri * 2.6, pp = [], uu = [], ii = []; for (let j = 0; j <= NZ; j++) { const z = .9 + L * j / NZ; let y = 0; try { y = floorBelow(F.x, F.z + z, ph + 2) - 0; } catch (e) {} if (!isFinite(y)) y = 0; y += .07;
      for (const s of [-1, 1]) { pp.push(s * W / 2, y, z); uu.push((s + 1) / 2, j / NZ); ii.push(0); } }
    const ix = []; for (let j = 0; j < NZ; j++) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uu, 2)); sg.setAttribute('aI', new THREE.Float32BufferAttribute(ii, 1)); sg.setIndex(ix);
    GLT.spill = new THREE.Mesh(sg, gltMat('uniform vec3 uCol; uniform float uK, uT; varying vec2 vUv; void main() { float d = vUv.y; float hw = mix(0.38, 0.5, d); float x = abs(vUv.x - 0.5);'
      + ' float sh = 1.0 - smoothstep(hw * 0.55, hw, x); float fall = pow(1.0 - d, 1.6) * smoothstep(0.0, 0.04, d); float st = 0.75 + 0.25 * sin((vUv.x - 0.5) / max(0.2, 0.4 + d) * 40.0);'
      + ' gl_FragColor = vec4(uCol * uK * sh * fall * st * 1.5, 1.0); }', true)); GLT.spill.frustumCulled = false; GLT.spill.renderOrder = 6; g.add(GLT.spill); }
  // ---- the rays: wedges out of the opening -- each from an arc of the hole's edge, fanning out + forward, fading along (uv.y) and to its sides (uv.x)
  { const pp = [], uu = [], ii = [], ix = [], NR = 9; for (let k = 0; k < NR; k++) { const a = -Math.PI / 2 + (k + .5) * 2 * Math.PI / NR + .15, da = .09, len = 5 + (k % 3) * 1.8, sp = 1.12;
      const p0 = (aa, r, z) => [r * Math.cos(aa), Cy + r * Math.sin(aa), z]; const v = [p0(a - da, ri * .92, .4), p0(a + da, ri * .92, .4), p0(a - da * 1.4, ri * sp, .4 + len), p0(a + da * 1.4, ri * sp, .4 + len)];
      for (const q of v) { if (q[1] < ph + .1) q[1] = ph + .1; pp.push(...q); } uu.push(0, 0, 1, 0, 0, 1, 1, 1); ii.push(k, k, k, k); const b = k * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const rg2 = new THREE.BufferGeometry(); rg2.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); rg2.setAttribute('uv', new THREE.Float32BufferAttribute(uu, 2)); rg2.setAttribute('aI', new THREE.Float32BufferAttribute(ii, 1)); rg2.setIndex(ix);
    GLT.rays = new THREE.Mesh(rg2, gltMat('uniform vec3 uCol; uniform float uK, uT; varying vec2 vUv; varying float vI; void main() { float side = 1.0 - abs(vUv.x - 0.5) * 2.0; side = side * side;'
      + ' float along = pow(1.0 - vUv.y, 2.0); float fl = 0.7 + 0.3 * sin(uT * 0.9 + vI * 1.7); gl_FragColor = vec4(uCol * uK * side * along * fl * 0.1, 1.0); }', true)); GLT.rays.frustumCulled = false; GLT.rays.renderOrder = 6; g.add(GLT.rays); }
  gltShow(); try { renderer.compile(g, camera, scene); } catch (e) {} }
function gltMergeG(list) { const pos = [], uv = [], ix = []; let n = 0; for (const G of list) { const p = G.attributes.position.array, q = G.attributes.uv.array; for (const v of p) pos.push(v); for (const v of q) uv.push(v);
    for (const i of G.index.array) ix.push(i + n); n += p.length / 3; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(ix); return o; }
function gltShow() { if (!GLT.g) return; GLT.g.visible = GLT.on; }
function gltSnd(i, up) { try { sfxSet('ui', .38, up ? .85 + i * .13 : 1.5 - i * .1, up ? .9 + i * .13 : 1.55 - i * .1); if (up) sfxSet('clang', .12, 2.2 + i * .1, 2.3 + i * .1); } catch (e) {} }
function gltTick(dt) { if (!GLT.built) { gltBuild(); if (!GLT.built) return; } if (!GLT.on || !GLT.g.visible) return; const U = GLT.u; GLT.t += dt; U.uT.value = GLT.t;
  const D0 = CON.arm && CON_DEST.find(d => d.id === CON.arm), D = D0 && !(typeof conDiveDest === 'function' && conDiveDest(D0)) && !D0.set ? D0 : null;
  if (D && GLT.arm !== D.id) { if (GLT.lit <= 0 || !GLT.arm) { GLT.arm = D.id; GLT.col.setHex(D.col); GLT.step = 0; } }   /* a new colour only from dark */
  const want = GLT.pin != null ? GLT.pin : D && GLT.arm === D.id ? GLT.N : 0, rate = GLT.N / GLT.climb; let L = GLT.lit;
  if (GLT.pin == null) { if (L < want) { L = Math.min(want, L + dt * rate); } else if (L > want) { L = Math.max(want, L - dt * rate * 1.3); } } else L = want;
  const s = Math.floor(L + 1e-4); if (s !== GLT.step) { if (GLT.pin == null) gltSnd(Math.max(s, GLT.step) - 1, s > GLT.step); if (s === GLT.N && GLT.pin == null) { try { sfxSet('whoosh', .3, .6, .7); } catch (e) {} } GLT.step = s; }
  if (!D && L <= 0) GLT.arm = null; GLT.lit = L; U.uLit.value = Math.floor(L + 1e-4) + (L % 1 > .5 ? .5 : 0);   /* a lamp snaps on as its step lands */
  GLT.ring += ((L >= GLT.N - 1e-3 ? 1 : 0) - GLT.ring) * Math.min(1, dt * (L >= GLT.N - 1e-3 ? 3 : 6)); U.uRing.value = GLT.ring;
  const p = .5 + .5 * Math.sin(GLT.t * 2 * Math.PI / GLT.pulse); U.uK.value = GLT.ring * (.45 + .55 * p * p); }
setTimeout(() => {
  if (typeof conPadTick === 'function') conPadTick = (f => function (dt) { const r = f.apply(this, arguments); try { gltTick(dt); } catch (e) { if (!GLT.err) { GLT.err = 1; console.warn('gate lights', e); } } return r; })(conPadTick);
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'GATE LIGHTS: ' + (GLT.on ? 'ON (a pad charges the gate: lamps bottom to top, then the ring pulses + spills)' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GLT.on = !GLT.on; try { localStorage.setItem('santa.gateLights', GLT.on ? '1' : '0'); } catch (er) {} gltShow(); l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.gate = { GLT, arm: id => conArm(id), disarm: () => { CON.arm = null; }, pin: v => { GLT.pin = v; }, dests: () => CON_DEST.map(d => d.id) }; }, 0);
