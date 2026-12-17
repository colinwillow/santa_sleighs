// ---------------------------------------------------------------- HUB MOOD LIGHTING (Colin: "the hub reads too evenly lit ... warehouse contrast: pools of light
// and real dark corners, Caravaggio-ish, about half the room in shadow"). All fake, no real lights:
//   THE SHADOW HALF: the hall + floor shaders (05za conMoodApply) scale the hemisphere / sun / env light by a world-space mask: the +x half of the room (past
//     5-15 m from the centre), the outer ring by the wall and everything high fall to ~16%; the gate, the pads, the arrival lane and the centre keep their light.
//     The analytic pools (gate, pads, wall fixtures) and the small lights below still add on top, so the dark half reads as pools + shadow, not flat grey.
//   THE CUBES (the loose ones she keeps running into): each gets ONE detail on one side: an LED strip (pink, a few breathing / slow-blinking) or a small status
//     panel (orange, a couple cyan) that glows; the 8 nearest the camera each light a little of the floor / cube near them.
//   FOUR DARK SPOTS, one moving thing each: a WIRE BUNDLE dropped from the rafters that SPARKS now and then (a short spark burst, a flash + flicker on the floor
//     and the bundle, a crackle); a FLUORESCENT TUBE hung on chains that flickers (stutter episodes); a wall VENT with a fan turning behind its slats, its light
//     spilling out in bands across the floor; a SCREEN behind a grate, its rows of text scrolling, a faint cyan glow.
// Cost: the hardware is one merged mesh on the hall's own material (no new program), the cube details one instanced mesh on the loose cubes' material (no new
// program), the glows one additive shader mesh, the sparks one LineSegments (+2 programs, built + compiled with the hall). Perf LOOK: HUB MOOD LIGHTING ON / OFF
// (santa.hubMood, live: the mask, the details + the spots).
const HMOOD = { on: (() => { try { return localStorage.getItem('santa.hubMood') !== 'OFF'; } catch (e) { return true; } })(), g: null, det: null, cubes: [], fx: null, spk: null,
  U: { uT: { value: 0 }, uTube: { value: 1 }, uSpk: { value: 0 }, uOn: { value: 1 } }, SU: { uSt: { value: 9 }, uO: { value: new THREE.Vector3() } }, spots: {}, tube: { v: 1, ep: 0, next: 3 },
  spark: { t: 9, next: 2.5 }, tris: 0, draws: 0, t: 0, last: 0 };
const _hmM = new THREE.Matrix4(), _hmM2 = new THREE.Matrix4(), _hmV = new THREE.Vector3(), _hmV2 = new THREE.Vector3(), _hmC = new THREE.Color(), _hmQ = new THREE.Quaternion();
function hmdBuild() { const c = CON.c, s = CON.s, mat = CON.hall.material, G = new THREE.Group(); G.name = 'hub mood'; HMOOD.g = G; const L = [], F = [];
  const P = (x, y, z) => new THREE.Vector3(c.x + x, y, c.z + z), rng = conRng(77);
  const GR = 0x4a4652, DK = 0x16131c, CB = 0x1c1922, PK = 0xff3fb8, OR = 0xff8a2a, CY = 0x3fe8ff, BR = 0xb8862a;
  /* a box in a local frame (M: x along, y up, z out), into the static list (hall material) or the fx list (kind k) */
  const box = (M, w, h, d, x, y, z, col, glow = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); g.applyMatrix4(M); L.push(rafAttr(g, col, glow)); };
  const fxq = (M, w, h, x, y, z, k, rx = 0) => { const g = new THREE.PlaneGeometry(w, h); if (rx) g.rotateX(rx); g.translate(x, y, z); g.applyMatrix4(M); const n = g.attributes.position.count; g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.deleteAttribute('normal'); F.push(g); };
  const tube = (pts, r, col, glow = 0) => L.push(rafAttr(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(6, pts.length * 4), r, 5, false), col, glow));
  /* a local frame on the wall at angle a, height y: z = out of the wall toward the centre */
  const rc = new THREE.Raycaster(), wallAt = (a, y) => { const d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); rc.set(P(0, y, 0), d); rc.far = 90; const H = rc.intersectObjects([CON.hall], false)[0], r = H ? H.distance - .06 : CON.R * s - .5;
    const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(-d.z, 0, d.x), new THREE.Vector3(0, 1, 0), d.clone().negate()); M.setPosition(P(d.x * r, y, d.z * r)); return M; };
  // 1) THE WIRE BUNDLE: three cables + a lit pink lead dropped from the truss chord to ~3.4 m, a clamp, frayed ends (the sparks come off the tips)
  { const a = .95, r = 17 * s, x = Math.sin(a) * r, z = Math.cos(a) * r, tip = P(x + .25, 3.35, z + .1);
    for (let k = 0; k < 4; k++) { const ox = (k % 2 - .5) * .12, oz = (k > 1 ? .06 : -.06), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = 28.3 + (3.6 - 28.3) * t; pts.push(P(x + ox + Math.sin(t * 3.1) * .25 * t + .25 * t * t, y, z + oz + Math.sin(t * 2.3 + k) * .12 * t)); }
      tube(pts, k === 3 ? .03 : .055, k === 3 ? 0x6a2a50 : CB, 0); }
    const cl = new THREE.Matrix4().makeTranslation(tip.x, 4.1, tip.z); box(cl, .3, .32, .26, 0, 0, 0, GR); box(cl, .34, .05, .3, 0, .12, 0, BR);
    for (let k = 0; k < 6; k++) { const ang = k / 6 * Math.PI * 2, sp = .1 + rng() * .08; tube([tip.clone().add(_hmV.set(0, .3, 0)), tip.clone().add(_hmV.set(Math.cos(ang) * sp * .5, 0, Math.sin(ang) * sp * .5)), tip.clone().add(_hmV.set(Math.cos(ang) * sp, -.12 - rng() * .1, Math.sin(ang) * sp))], .012, k % 3 ? 0xc87a3a : CB); }
    HMOOD.spots.wire = tip; HMOOD.SU.uO.value.copy(tip); }
  // 2) THE FLUORESCENT TUBE: a housing on two long chains from the truss, the tube under it (fx kind 1, flickering)
  { const a = 1.75, r = 23 * s, M = new THREE.Matrix4().makeRotationY(a).setPosition(P(Math.sin(a) * r, 6.6, Math.cos(a) * r));
    box(M, 2.5, .1, .24, 0, .06, 0, GR); box(M, 2.5, .03, .3, 0, 0, 0, 0x5a5660);
    for (const sx of [-1.05, 1.05]) { const g = new THREE.CylinderGeometry(.014, .014, 28.3 - 6.7, 4); g.translate(sx, (28.3 - 6.7) / 2 + .1, 0); g.applyMatrix4(M); L.push(rafAttr(g, 0x6a6672)); }
    { const g = new THREE.CylinderGeometry(.05, .05, 2.3, 8, 1, true).rotateZ(Math.PI / 2); g.translate(0, -.07, 0); g.applyMatrix4(M); const n = g.attributes.position.count; g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.deleteAttribute('normal'); F.push(g); }
    HMOOD.spots.tube = new THREE.Vector3().setFromMatrixPosition(M).add(_hmV.set(0, -.5, 0)); }
  /* (1875 CIRCLE layout: .4 looks out through the garage doorway) the screen's angle is PICKED: on the dark half, a main-wall hit (not a doorway), as far as
     possible from every mural (their matrices) and the other spots */
  const pickWall = (a0, a1, y, avoid) => { const mu = []; try { const Pm = CONPLQ.mesh, Mm = new THREE.Matrix4(), v = new THREE.Vector3(); if (Pm) for (let i = 0; i < Pm.count; i++) { Pm.getMatrixAt(i, Mm); v.setFromMatrixPosition(Mm); mu.push(Math.atan2(v.x - c.x, v.z - c.z)); } } catch (e) {}
    let best = (a0 + a1) / 2, bs = -1; for (let a = a0; a <= a1; a += .01) { rc.set(P(0, y, 0), _hmV.set(Math.sin(a), 0, Math.cos(a))); rc.far = 90; const H = rc.intersectObjects([CON.hall], false)[0]; if (!H || H.distance > CON.R * s + 2.5) continue;
      let d = 9; for (const m of mu.concat(avoid)) d = Math.min(d, Math.abs(Math.atan2(Math.sin(a - m), Math.cos(a - m)))); if (d > bs) { bs = d; best = a; } } (HMOOD.picks = HMOOD.picks || []).push([+best.toFixed(2), +bs.toFixed(2)]); return best; };
  // 3) THE VENT: low on the wall, a frame + angled slats, the fan glow behind (fx 2), its light spilling out over the floor in bands (fx 3)
  { HMOOD.ventA = pickWall(1.9, 2.95, 1.0, [1.75]); const M = wallAt(HMOOD.ventA, 1.0); box(M, 2.2, .14, .2, 0, .62, .05, GR); box(M, 2.2, .14, .2, 0, -.62, .05, GR); for (const sx of [-1.04, 1.04]) box(M, .14, 1.38, .2, sx, 0, .05, GR);
    box(M, 2.0, 1.1, .1, 0, 0, -.12, DK); for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(1.96, .05, .2).rotateX(.6); g.translate(0, -.45 + k * .18, .06); g.applyMatrix4(M); L.push(rafAttr(g, 0x3a3640)); }
    fxq(M, 1.96, 1.08, 0, 0, -.06, 2); fxq(M, 2.4, 4.2, 0, -.98, 2.1, 3, -Math.PI / 2);
    HMOOD.spots.vent = new THREE.Vector3(0, -.3, 1.3).applyMatrix4(M); }
  // 4) THE SCREEN BEHIND A GRATE: a dark housing, the screen (fx 4), a steel grate of bars in front
  { const M = wallAt(pickWall(.72, 1.7, 1.55, [HMOOD.ventA, .95]), 1.55); box(M, 1.8, 1.2, .16, 0, 0, -.02, DK); box(M, 1.9, .08, .22, 0, .62, .02, GR); box(M, 1.9, .08, .22, 0, -.62, .02, GR);
    fxq(M, 1.55, .95, 0, 0, .07, 4); for (let k = 0; k < 11; k++) box(M, .025, 1.18, .025, -.75 + k * .15, 0, .16, 0x5a5662); for (const y of [-.36, 0, .36]) box(M, 1.6, .025, .025, 0, y, .18, 0x5a5662);
    HMOOD.spots.screen = new THREE.Vector3(0, 0, .9).applyMatrix4(M); }
  const sg = mergeGeometries(L); L.forEach(g => g.dispose()); const sm = new THREE.Mesh(sg, mat); sm.frustumCulled = false; G.add(sm); HMOOD.tris += sg.attributes.position.count / 3; HMOOD.draws++;
  const fg = mergeGeometries(F); F.forEach(g => g.dispose());
  const fx = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: HMOOD.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'attribute float aK; varying vec2 vUv; varying float vK; void main() { vUv = uv; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uTube, uOn; varying vec2 vUv; varying float vK; float h1(float n) { return fract(sin(n * 91.7) * 43758.5); }
      void main() { vec3 col = vec3(0.); vec3 OR = vec3(1., .42, .12), CYN = vec3(.25, .9, 1.);
        if (vK < 1.5) col = vec3(1., .9, .97) * 2.4 * uTube;
        else if (vK < 2.5) { vec2 p = (vUv - .5) * vec2(1.8, 1.); float an = atan(p.y, p.x), r = length(p), bl = smoothstep(-.2, .5, sin(3. * an - uT * 5.)); col = OR * (.3 + 1.5 * bl) * smoothstep(.75, .1, r) * 1.3; }
        else if (vK < 3.5) { float out_ = 1. - vUv.y, band = smoothstep(.15, .6, sin(out_ * 30.) * .5 + .5), fall = pow(max(1. - out_, 0.), 2.2) * pow(max(sin(3.1416 * vUv.x), 0.), .8), fl = .85 + .15 * sin(uT * 15.);
          col = OR * .5 * fall * band * fl; }
        else { float y = vUv.y * 16. + uT * .7, row = floor(y), fr = fract(y), len = .15 + .75 * h1(row), on = step(.3, fr) * step(fr, .72) * step(.06, vUv.x) * step(vUv.x, len) * step(.25, h1(row + 7.));
          float cur = step(.5, fract(uT * 1.6)) * step(len, vUv.x) * step(vUv.x, len + .04) * step(.3, fr) * step(fr, .72) * step(.25, h1(row + 7.));
          col = CYN * (.12 + .8 * max(on, cur)) * (.85 + .15 * sin(vUv.y * 260.)) * smoothstep(0., .06, min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y))); }
        gl_FragColor = vec4(col * uOn, 1.); }` }));
  fx.frustumCulled = false; fx.renderOrder = 5; G.add(fx); HMOOD.fx = fx; HMOOD.tris += fg.attributes.position.count / 3; HMOOD.draws++;
  // the sparks: 40 streaks off the wire tip, all in the shader (t since the burst, gravity, a floor bounce)
  { const N = 40, pos = new Float32Array(N * 6), V = new Float32Array(N * 6), E = new Float32Array(N * 2), D = new Float32Array(N * 2), Lf = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const an = rng() * Math.PI * 2, sp = 1.2 + rng() * 3.2, up = rng() * 2.2 - .4, l = .3 + rng() * .55, dl = rng() * .12;
      for (let e = 0; e < 2; e++) { V.set([Math.cos(an) * sp, up, Math.sin(an) * sp], (i * 2 + e) * 3); E[i * 2 + e] = e; D[i * 2 + e] = dl; Lf[i * 2 + e] = l; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aV', new THREE.BufferAttribute(V, 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 1)); g.setAttribute('aD', new THREE.BufferAttribute(D, 1)); g.setAttribute('aL', new THREE.BufferAttribute(Lf, 1));
    const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: HMOOD.SU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
      vertexShader: `attribute vec3 aV; attribute float aE, aD, aL; uniform float uSt; uniform vec3 uO; varying float vA;
        void main() { float dl = aD, life = aL, t = max(uSt - dl - (1. - aE) * .035, 0.); vec3 p = uO + aV * t + vec3(0., -4.9, 0.) * t * t;
          if (p.y < .03) p.y = .03 + abs(p.y - .03) * .25; vA = (uSt > dl && t < life) ? 1. - t / life : 0.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying float vA; void main() { if (vA <= 0.) discard; gl_FragColor = vec4(mix(vec3(1., .45, .1), vec3(1., .95, .8), vA * vA) * vA * 2.5, 1.); }' }));
    m.frustumCulled = false; m.renderOrder = 6; G.add(m); HMOOD.spk = m; HMOOD.draws++; }
  // THE CUBE DETAILS: one per loose cube, on one side face (local unit-cube space: the cube's own matrix carries its size + spin)
  { const n = CONL.list.length, g = rafAttr(new THREE.BoxGeometry(1, 1, 1), 0xffffff, .42), m = new THREE.InstancedMesh(g, CONL.mesh.material, n);
    for (let i = 0; i < n; i++) { const strip = i % 7 !== 2 && i % 7 !== 5, col = strip ? PK : (i % 3 === 0 ? CY : OR), Ry = new THREE.Matrix4().makeRotationY((Math.floor(rng() * 4)) * Math.PI / 2);
      const T = strip ? new THREE.Matrix4().compose(_hmV.set(0, -.3 + rng() * .1, .506), _hmQ.identity(), _hmV2.set(.84, .045, .02)) : new THREE.Matrix4().compose(_hmV.set(.2, .2, .506), _hmQ.identity(), _hmV2.set(.24, .16, .02));
      HMOOD.cubes.push({ L: CONL.list[i], m: Ry.multiply(T), col: new THREE.Color(col), strip, blink: strip ? (rng() < .35 ? 2.4 + rng() * 2.5 : 0) : 1.1 + rng() * 1.4, ph: rng() * 7, off: new THREE.Vector3(0, -.3, .9).applyMatrix4(Ry) }); m.setColorAt(i, _hmC.setHex(col)); }
    m.frustumCulled = false; G.add(m); HMOOD.det = m; HMOOD.tris += n * 12; HMOOD.draws++; }
  HMOOD.tris = Math.round(HMOOD.tris); G.visible = HMOOD.on; CON.g.add(G); hmdApply(); }
function hmdApply() { const c = CON.c; CONU.uMood.value.set(HMOOD.on ? 1 : 0, c.x, c.z, 0); if (HMOOD.g && HMOOD.g !== 1) HMOOD.g.visible = HMOOD.on; if (!HMOOD.on) for (const v of CONU.uMSc.value) v.setRGB(0, 0, 0); }
/* a crackle: a burst of short band-passed noise ticks, louder the closer she is */
function hmdCrackle(vol) { try { if (vol < .02 || typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const ac = AC, o = OUT(), t0 = ac.currentTime;
    if (!HMOOD.nb) { const b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; HMOOD.nb = b; }
    for (let j = 0; j < 16; j++) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), at = t0 + Math.pow(Math.random(), 1.5) * .4; s.buffer = HMOOD.nb; f.type = 'bandpass'; f.Q.value = 5;
      f.frequency.setValueAtTime(3800 + Math.random() * 2600, at); g.gain.setValueAtTime(.12 * vol * (1 - j / 20), at); g.gain.exponentialRampToValueAtTime(.0001, at + .02 + Math.random() * .04); s.connect(f); f.connect(g); g.connect(o); s.start(at, Math.random() * .4, .07); } } catch (e) {} }
function hmdTick() { if (!HMOOD.g) { if (CON.built && CON.hall && CONL.mesh && CONU.uMood) try { hmdBuild(); } catch (e) { HMOOD.g = 1; console.warn('hub mood', e); } return; } if (HMOOD.g === 1 || !HMOOD.on) return;
  const now = performance.now() / 1000, dt = HMOOD.last ? Math.min(.1, now - HMOOD.last) : 0; HMOOD.last = now; const t = HMOOD.t += dt, U = HMOOD.U; U.uT.value = t;
  // the tube: on, with stutter episodes (rapid on/off) every few seconds, now and then a longer dark
  const T = HMOOD.tube; T.next -= dt; if (T.next <= 0 && T.ep <= 0) { T.ep = .35 + Math.random() * .9; T.next = 3 + Math.random() * 6; }
  if (T.ep > 0) { T.ep -= dt; T.v = Math.random() < .45 ? .08 : (Math.random() < .5 ? .6 : 1); if (T.ep <= 0) T.v = 1; } else T.v = 1 - .03 * Math.sin(t * 50); U.uTube.value = T.v;
  // the wire: a burst every few seconds (sometimes a double), a flash that flickers out, a crackle
  const S = HMOOD.spark; S.t += dt; S.next -= dt; if (S.next <= 0) { S.t = 0; S.next = Math.random() < .25 ? .35 : 2.5 + Math.random() * 5; const d = player.pos.distanceTo(HMOOD.spots.wire); hmdCrackle(Math.max(0, 1 - d / 40)); }
  if (HMOOD.hold != null) { S.t = HMOOD.hold; S.next = 9; } HMOOD.SU.uSt.value = S.t; const fl = S.t < .5 ? (1 - S.t / .5) * (Math.random() < .6 ? 1 : .25) : 0; U.uSpk.value = fl;
  // the cube details: follow each cube (its matrix x the detail's), blink / breathe
  const m = HMOOD.det, cm = CONL.mesh, Cs = [];
  for (let i = 0; i < HMOOD.cubes.length; i++) { const D = HMOOD.cubes[i]; cm.getMatrixAt(i, _hmM); m.setMatrixAt(i, _hmM2.multiplyMatrices(_hmM, D.m));
    const b = D.strip ? (D.blink ? (Math.sin(t * 6.283 / D.blink + D.ph) > -.3 ? 1 : .12) : .85 + .15 * Math.sin(t * 1.3 + D.ph)) : (.55 + .45 * Math.pow(.5 + .5 * Math.sin(t * 6.283 / D.blink + D.ph), 3));
    D.b = b; m.setColorAt(i, _hmC.copy(D.col).multiplyScalar(b)); D.w = (D.w || new THREE.Vector3()).copy(D.off).applyMatrix4(_hmM); Cs.push(D); }
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  // the small fake lights: the four spots + the 8 cube details nearest the camera
  const Pp = CONU.uMSp.value, Pc = CONU.uMSc.value, SP = HMOOD.spots; let k = 0;
  const put = (p, R, r, g, b, I) => { if (k > 11) return; Pp[k].set(p.x, p.y, p.z, R); Pc[k].setRGB(r * I, g * I, b * I); k++; };
  put(_hmV.copy(SP.wire).setY(2.2), 6, 1, .55, .22, 3.2 * fl); put(SP.tube, 8, .9, .82, 1, 1.5 * T.v); put(SP.vent, 4.5, 1, .38, .1, 1.1 * (.85 + .15 * Math.sin(t * 15))); put(SP.screen, 3.2, .15, .65, 1, .55);
  const cp = camera.position; Cs.sort((a, b) => a.w.distanceToSquared(cp) - b.w.distanceToSquared(cp));
  for (const D of Cs) { if (k > 11) break; const C = D.col; put(D.w, 2.2 * D.L.sz, C.r, C.g, C.b, .5 * D.b); }
  for (; k < 12; k++) { Pp[k].set(0, -999, 0, 1); Pc[k].setRGB(0, 0, 0); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (typeof CON !== 'undefined' && CON.on) hmdTick(); } catch (e) {} return r; })(update);
/* (debug) the photo cam on a spot: wire / tube / vent / screen, from d m out toward the centre */
HMOOD.cam = (k, d = 6, h = 1.7, lat = 1.2) => { const p = HMOOD.spots[k], c = CON.c; if (!p) return null; const dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz); CON.camOv = [p.x - c.x + dx / l * d + dz / l * lat, h, p.z - c.z + dz / l * d - dx / l * lat, p.x - c.x, Math.max(1, p.y - .3), p.z - c.z, 62]; return p.toArray(); };
setTimeout(() => { if (window.JAX) window.JAX.mood = HMOOD; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HUB MOOD LIGHTING: ' + (HMOOD.on ? 'ON (shadow half, cube LEDs, spark / tube / vent / screen)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HMOOD.on = !HMOOD.on; if (CONU.uMood) hmdApply(); try { localStorage.setItem('santa.hubMood', HMOOD.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
