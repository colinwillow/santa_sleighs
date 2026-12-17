// ---------------------------------------------------------------- SKATE SPEED STREAKS (build 1673, Colin: anime-style motion lines when she skates fast; subtle). Reads the skates
// (05z, not edited): P.sk (on the blades), P.sk.boostK (the eased boost), her velocity, and the FOOT bones (the wheels ride under Foot -> ToeBase). Two parts, ONE mesh / ONE draw:
//  * WHEEL STREAKS: each skate's point (Foot..ToeBase midpoint, at the floor) into a ring buffer (SKS.N samples, a SKS.life s trail); a thin FLAT ribbon on the floor behind each
//    wheel, cyan with a white core at the wheel, fading along its age.
//  * SPEED LINES: SKS.L thin lines on a ring round her (radius 1.6-3.2 m, heights .2-2.3 m), laid along her velocity and streaming backward past her, faint; none in the column
//    she stands in (the ring starts outside her), never over her body.
// Strength k = smoothstep(SKS.v0, SKS.v1, speed): nothing below ~8 m/s; the boost brightens it (x SKS.boost). Additive, no texture, no glow ball. Fixed buffers, a draw range.
// Perf LOOK: SKATE STREAKS ON / OFF (santa.skstreak). Debug: JAX.skstreak.
const SKS = { mode: (() => { try { const v = localStorage.getItem('santa.skstreak2'); return v === '0' ? 'off' : v === 'proc' || v === 'both' ? v : 'sheet'; } catch (e) { return 'sheet'; } })(), N: 22, life: .34, w: .035, v0: 8, v1: 17, boost: 1.8, L: 14, k: 0,
  s: [[], []], wi: [0, 0], n: [0, 0], bones: null, lines: [], speedLines: (() => { try { return localStorage.getItem('santa.sklines') === '1'; } catch (e) { return false; } })() }; SKS.on = SKS.mode !== 'off';
// (1720, Colin: the streaks read long, skinny, detached and cheap) SKATE MARKS: SKIDS (default: a soft darkening on the surface under each wheel line, only when
// she works the wheels) / STREAKS (the 1673-1697 streaks) / OFF -- santa.skmarks; SKATE HAND TRAILS ON / OFF (santa.skhands). See SKID MARKS + HAND TRAILS below.
const SKM = { marks: (() => { try { const v = localStorage.getItem('santa.skmarks'); return v === 'streak' || v === 'off' ? v : 'skid'; } catch (e) { return 'skid'; } })(),
  hands: (() => { try { return localStorage.getItem('santa.skhands') !== '0'; } catch (e) { return true; } })() };
for (const S of SKS.s) for (let i = 0; i < SKS.N; i++) S.push({ t: -9, p: new THREE.Vector3() });
for (let i = 0; i < SKS.L; i++) SKS.lines.push({ a: Math.random() * 6.283, r: 1.6 + Math.random() * 1.6, h: .2 + Math.random() * 2.1, len: 1.2 + Math.random() * 1.8, ph: Math.random(), sp: .8 + Math.random() * .6 });
{ const QW = (SKS.N - 1) * 2 + SKS.L, V = QW * 4, pos = new Float32Array(V * 3), col = new Float32Array(V * 4), idx = [];
  for (let q = 0; q < QW; q++) { const a = q * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('aC', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  G.setIndex(idx); G.setDrawRange(0, 0); SKS.Q = QW;
  SKS.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'attribute vec4 aC; varying vec4 vC; void main() { vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, clamp(vC.a, 0., 1.)); }' });
  SKS.mesh = new THREE.Mesh(G, SKS.mat); SKS.mesh.frustumCulled = false; SKS.mesh.renderOrder = 7; SKS.mesh.userData.noLook = 1; scene.add(SKS.mesh); }
const _skzA = new THREE.Vector3(), _skzB = new THREE.Vector3(), _skzS = new THREE.Vector3(), _skzV = new THREE.Vector3(), _skzU = new THREE.Vector3(0, 1, 0), _skzR = new THREE.Vector3();
function sksBones() { if (typeof model === 'undefined' || !model) return null; if (SKS.bones && SKS.bones.m === model) return SKS.bones; const f = re => { let b = null; model.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  return SKS.bones = { m: model, f: [f(/LeftFoot$/), f(/RightFoot$/)], t: [f(/LeftToeBase$/), f(/RightToeBase$/)], h: [f(/LeftHand$/), f(/RightHand$/)] }; }
function sksTick(dt) { const P = player, G = SKS.mesh.geometry; let c = 0;
  const sk = SKS.on && P.sk && !P.kd && !selecting, v = sk ? Math.hypot(P.vel.x, P.vel.z) : 0, bk = sk ? (P.sk.boostK || 0) : 0;
  const kT = sk ? THREE.MathUtils.smoothstep(v, SKS.v0, SKS.v1) * (1 + (SKS.boost - 1) * bk) : 0; SKS.k += (kT - SKS.k) * (1 - Math.exp(-dt * 8)); const k = SKS.k;
  const B = sk ? sksBones() : null, gy = P.pos.y + .025;
  if (B && k > .02) for (let s = 0; s < 2; s++) { const fb = B.f[s], tb = B.t[s]; if (!fb) continue; fb.getWorldPosition(_skzA); if (tb) { tb.getWorldPosition(_skzB); _skzA.lerp(_skzB, .5); }
    if (_skzA.y - P.pos.y > .35) continue; /* a foot off the floor (a jump / a kick) leaves no line */ const S = SKS.s[s][SKS.wi[s]]; S.t = clock; S.p.set(_skzA.x, gy, _skzA.z); SKS.wi[s] = (SKS.wi[s] + 1) % SKS.N; SKS.n[s] = Math.min(SKS.N, SKS.n[s] + 1); }
  if (k <= .02) { G.setDrawRange(0, 0); SKS.n = [0, 0]; return; }
  const pa = G.attributes.position.array, ca = G.attributes.aC.array, put = (p, r, g, b, a) => { pa.set([p.x, p.y, p.z], c * 3); ca.set([r, g, b, a], c * 4); c++; };
  /* the wheel streaks: flat ribbons on the floor (PROCEDURAL / BOTH) */
  if ((SKS.mode === 'proc' || SKS.mode === 'both') && SKM.marks === 'streak') for (let s = 0; s < 2; s++) { const n = SKS.n[s]; while (SKS.n[s] && clock - SKS.s[s][(SKS.wi[s] - SKS.n[s] + SKS.N) % SKS.N].t > SKS.life) SKS.n[s]--; const m = SKS.n[s];
    for (let i = 0; i < m - 1; i++) { const A = SKS.s[s][(SKS.wi[s] - m + i + SKS.N) % SKS.N], Bq = SKS.s[s][(SKS.wi[s] - m + i + 1 + SKS.N) % SKS.N];
      _skzV.subVectors(Bq.p, A.p); if (_skzV.lengthSq() < 1e-6) continue; _skzS.crossVectors(_skzV, _skzU).normalize();
      const ua = 1 - (clock - A.t) / SKS.life, ub = 1 - (clock - Bq.t) / SKS.life, wa = SKS.w * (.4 + .6 * ua), wb = SKS.w * (.4 + .6 * ub);
      const ca0 = [.35 + .9 * ua * ua, 1.6 + .6 * ua * ua, 2.2], cb0 = [.35 + .9 * ub * ub, 1.6 + .6 * ub * ub, 2.2], aa = ua * ua * k * .6, ab = ub * ub * k * .6;
      put(_skzB.copy(A.p).addScaledVector(_skzS, wa), ...ca0, aa); put(_skzB.copy(A.p).addScaledVector(_skzS, -wa), ...ca0, aa);
      put(_skzB.copy(Bq.p).addScaledVector(_skzS, wb), ...cb0, ab); put(_skzB.copy(Bq.p).addScaledVector(_skzS, -wb), ...cb0, ab); } }
  /* the speed lines: thin streaks on a ring round her, along -velocity, streaming back */
  _skzV.set(P.vel.x, 0, P.vel.z); const vl = _skzV.length(); if (vl > .5 && SKS.speedLines) { /* (1697: OFF by default -- thin hard lines at phone scale) */ _skzV.divideScalar(vl); _skzR.crossVectors(_skzV, _skzU).normalize();
    const camF = camera.getWorldDirection(_skzA).clone();
    for (const Ln of SKS.lines) { const f = ((clock * Ln.sp * (vl / 10) + Ln.ph) % 1), along = 3.2 - f * 7.5, side = Math.cos(Ln.a) * Ln.r, up = Ln.h;
      const p0 = _skzB.set(P.pos.x, P.pos.y + up, P.pos.z).addScaledVector(_skzR, side).addScaledVector(_skzV, along); const fade = Math.sin(f * Math.PI) * k * .32 * (Math.abs(side) > 1.4 ? 1 : 0);
      if (fade <= .002) continue; const tail = p0.clone().addScaledVector(_skzV, -Ln.len * (.6 + .4 * k)), wd = .02, n = _skzS.crossVectors(_skzV, camF).normalize().multiplyScalar(wd);
      put(p0.clone().add(n), 1.4, 2.2, 2.6, fade); put(p0.clone().sub(n), 1.4, 2.2, 2.6, fade); put(tail.clone().add(n), .4, 1.2, 2, 0); put(tail.clone().sub(n), .4, 1.2, 2, 0); } }
  G.attributes.position.needsUpdate = true; G.attributes.aC.needsUpdate = true; G.setDrawRange(0, (c / 4) * 6); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { sksTick(dt); } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX) { window.JAX.skstreak = SKS; setTimeout(() => { SKS.SKID = SKID; SKS.HTR = HTR; }, 0); } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), M = { sheet: 'SHEET (his painted streaks + jet + sparks)', proc: 'PROCEDURAL (the 1673 ribbons)', both: 'BOTH', off: 'OFF' }, lb = () => b.textContent = 'SKATE STREAKS: ' + M[SKS.mode]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKS.mode = { sheet: 'proc', proc: 'both', both: 'off', off: 'sheet' }[SKS.mode]; SKS.on = SKS.mode !== 'off'; lb(); try { localStorage.setItem('santa.skstreak2', SKS.mode === 'off' ? '0' : SKS.mode); } catch (er) {} }); perfRow('LOOK', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'SKATE SPEED LINES: ' + (SKS.speedLines ? 'ON' : 'OFF'); lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKS.speedLines = !SKS.speedLines; lc(); try { localStorage.setItem('santa.sklines', SKS.speedLines ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', c); }, 0);

// ---------------------------------------------------------------- (1676) HIS SKATE FX SHEETS (images/reference/skate_fx -> tools/skfx_prep.py -> images/fx/skate_*.webp: the grid lines cropped, every cell's last
// 12% faded to its border so no flame shows a straight cut edge, power-of-two atlases). Additive (black = nothing). ONE shader, three pooled meshes (one per sheet), each drawn
// only while live. Each effect is a small state machine over his rows: BUILD (row 1) -> LOOP (rows 2-3) -> FADE / CUT-OFF (row 4).
//  * STREAKS (SKATE STREAKS: SHEET / BOTH): a quad flat on the floor at each wheel, trailing back along -velocity, longer with speed, its strength k (as above).
//  * JET (his 4x4 C sheet, the drawn nozzle masked; 05z's BOOSTFX.draw hook: the heel nozzles + the thrust dir, every frame while boosting): replaces the placeholder heel flames; turned about the thrust axis to face the camera.
//  * SPARKS: a burst off the trailing foot on a hard CARVE (her heading turning fast at speed) and while she BRAKES (P.sk.braked), sprayed backward.
const SKX = { fps: 26, sheets: {}, jet: { seen: -9, on: false, t: 0, ph: 'off', H: [new THREE.Vector3(), new THREE.Vector3()], d: new THREE.Vector3(0, 0, 1), n: 0 },
  st: [{ ph: 'off', t: 0 }, { ph: 'off', t: 0 }], sp: [], spCd: 0, yaw0: null, jetSize: 1.1, sparkSize: 1.3, flat: .2, soft: 3 /* the streak's blur radius (texels of the 1024 sheet): softens his crisp line art on the floor at phone DPR (magnified, so mip bias alone can't) */ };
try { const a = parseFloat(localStorage.getItem('santa.skjetsize')), b = parseFloat(localStorage.getItem('santa.sksparksize')); if (a > 0) SKX.jetSize = a; if (b > 0) SKX.sparkSize = b; const c = parseFloat(localStorage.getItem('santa.sksoft')), f = parseFloat(localStorage.getItem('santa.skflat')); if (c >= 0) SKX.soft = c; if (f > 0) SKX.flat = f; } catch (e) {}
// perf LOOK sliders: SKATE JET SIZE / SKATE SPARK SIZE (metres, the quad's width)
setTimeout(() => { if (window.JAX) window.JAX.skx = SKX; if (typeof perfRow !== 'function') return; for (const [n, k, key] of [['SKATE JET SIZE', 'jetSize', 'santa.skjetsize'], ['SKATE SPARK SIZE', 'sparkSize', 'santa.sksparksize'], ['SKATE STREAK SOFT', 'soft', 'santa.sksoft'], ['SKATE STREAK WIDTH', 'flat', 'santa.skflat']]) {
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
  const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = k === 'soft' ? 0 : k === 'flat' ? .05 : .4; i.max = k === 'soft' ? 6 : k === 'flat' ? .6 : 3; i.step = k === 'flat' ? .01 : .05; i.value = SKX[k]; i.style.flex = '1';
  const lb = () => t.textContent = n + ' ' + (+SKX[k]).toFixed(2) + (k === 'soft' || k === 'flat' ? '' : ' m'); lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
  i.addEventListener('input', () => { SKX[k] = +i.value; lb(); if (k === 'soft' && SKX.sheets.streak) SKX.sheets.streak.m.material.uniforms.uBias.value = SKX[k]; try { localStorage.setItem(key, String(SKX[k])); } catch (e) {} }); r.append(t, i); perfRow('LOOK', r); } }, 0);
{ const VS = 'attribute float aA; varying vec2 vU; varying float vA; void main() { vU = uv; vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    FS = 'uniform sampler2D uMap; uniform float uBias; varying vec2 vU; varying float vA; void main() { vec2 o = vec2(uBias / 1024.); vec3 c = texture2D(uMap, vU).rgb * .36 + (texture2D(uMap, vU + o).rgb + texture2D(uMap, vU - o).rgb + texture2D(uMap, vU + vec2(o.x, -o.y)).rgb + texture2D(uMap, vU + vec2(-o.x, o.y)).rgb) * .16; gl_FragColor = vec4(c * vA * 1.35, 1.); }' /* uBias: a 5-tap blur radius in texels (the streak's SOFT; 0 for the jet + sparks = the plain sample) */, L = new THREE.TextureLoader();
  for (const [k, url, cols, rows, asp, N] of [['streak', 'skate_streaks', 8, 4, 1, 2], ['jet', 'skate_jet', 4, 4, .667, 4], ['spark', 'skate_sparks', 4, 4, .667, 6]]) {
    const t = L.load('./images/fx/' + url + '.webp?v=' + BUILD); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (k === 'streak') { try { t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); } catch (e) {} } /* flat on the floor at a grazing angle: anisotropic + mipped, no shimmer */
    const G = new THREE.BufferGeometry(), V = N * 4, idx = []; for (let q = 0; q < N; q++) { const a = q * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V * 2), 2).setUsage(THREE.DynamicDrawUsage));
    G.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(V), 1).setUsage(THREE.DynamicDrawUsage)); G.setIndex(idx); G.setDrawRange(0, 0);
    const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: { uMap: { value: t }, uBias: { value: k === 'streak' ? SKX.soft : 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, polygonOffset: k === 'streak', polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    m.frustumCulled = false; m.renderOrder = 7; m.userData.noLook = 1; scene.add(m); SKX.sheets[k] = { m, cols, rows, asp, N, q: 0 }; } }
const _sxJ1 = new THREE.Vector3(), _sxJ2 = new THREE.Vector3(), _sxA = new THREE.Vector3(), _sxB = new THREE.Vector3(), _sxC = new THREE.Vector3(), _sxX = new THREE.Vector3(), _sxY = new THREE.Vector3(), _sxU = new THREE.Vector3(0, 1, 0);
// one quad: its art origin (ou, ov: 0..1 across the cell, v from the bottom) at o; X = the art's +x in the world (length w), Y = its +y (height h)
function skxQuad(S, o, X, Y, w, h, ou, ov, frame, a) { if (S.q >= S.N || a <= .003) return; const G = S.m.geometry, P = G.attributes.position.array, U = G.attributes.uv.array, A = G.attributes.aA.array, f = Math.max(0, Math.min(S.cols * S.rows - 1, frame | 0));
  const c = f % S.cols, r = Math.floor(f / S.cols), q = S.q++;
  for (let i = 0; i < 4; i++) { const u = i & 1, v = i >> 1; _sxA.copy(o).addScaledVector(X, (u - ou) * w).addScaledVector(Y, (v - ov) * h); P.set([_sxA.x, _sxA.y, _sxA.z], (q * 4 + i) * 3);
    U.set([(c + u) / S.cols, 1 - (r + 1 - v) / S.rows], (q * 4 + i) * 2); A[q * 4 + i] = a; } }
// a phase clock over his rows: build (0-7) -> loop (8-23) -> fade (24-31); returns the frame, or -1 when done
function skxPhase(Z, want, dt, R = [8, 24, 32]) { /* R: build ends, loop ends, fade ends (frames) */ if (want) { if (Z.ph === 'off' || Z.ph === 'fade') { Z.ph = 'build'; Z.t = 0; } } else if (Z.ph === 'build' || Z.ph === 'loop') { Z.ph = 'fade'; Z.t = 0; }
  Z.t += dt * SKX.fps; if (Z.ph === 'build' && Z.t >= R[0]) { Z.ph = 'loop'; Z.t = 0; } if (Z.ph === 'fade' && Z.t >= R[2] - R[1]) { Z.ph = 'off'; }
  return Z.ph === 'build' ? Z.t : Z.ph === 'loop' ? R[0] + (Z.t % (R[1] - R[0])) : Z.ph === 'fade' ? R[1] + Z.t : -1; }
// the camera-facing side of an axis X (for the jet + the sparks: billboarded about their own axis), leaning up
function skxSide(X, out) { out.crossVectors(X, camera.getWorldDirection(_sxC)); if (out.lengthSq() < 1e-6) out.set(0, 1, 0); out.normalize(); if (out.y < 0) out.negate(); return out; }
if (typeof BOOSTFX !== 'undefined') BOOSTFX.draw = (h, d, k, dt) => { if (SKS.mode === 'off') return; const J = SKX.jet; if (J.seenF !== clock) { J.seenF = clock; J.n = 0; } if (J.n < 2) { (J.D = J.D || [new THREE.Vector3(), new THREE.Vector3()])[J.n].copy(d); J.H[J.n++].copy(h); } J.d.copy(d); J.seen = clock; };   /* (1966) + each heel's own axis (05z BLADE JET ANCHOR) */
function skxTick(dt) { for (const k in SKX.sheets) SKX.sheets[k].q = 0; const P = player, sk = SKS.on && P.sk && !P.kd && !selecting, sheetOn = SKS.mode === 'sheet' || SKS.mode === 'both';
  const v = sk ? Math.hypot(P.vel.x, P.vel.z) : 0, k = SKS.k, B = sk ? sksBones() : null;
  _sxX.set(-P.vel.x, 0, -P.vel.z); if (_sxX.lengthSq() > 1e-4) _sxX.normalize(); else _sxX.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); const side = _sxY.crossVectors(_sxU, _sxX).normalize();
  /* STREAKS: at each wheel, flat on the floor */
  for (let s = 0; s < 2; s++) { const fr = skxPhase(SKX.st[s], sheetOn && SKM.marks === 'streak' && sk && k > .25 && B && B.f[s], dt); if (fr < 0 || !B || !B.f[s]) continue;
    B.f[s].getWorldPosition(_sxA); if (B.t[s]) { B.t[s].getWorldPosition(_sxB); _sxA.lerp(_sxB, .5); } if (_sxA.y - P.pos.y > .35) continue; _sxA.y = P.pos.y + .045; /* lifted off the floor (+ polygonOffset): no z-fight */
    const L = .9 + .07 * v; /* (1697, Colin: "hard lines, jagged") his art is a SIDE-view swoosh: laid flat, its height fans sideways into a jagged chevron. Squash its height to a thin
       trail (SKX.flat x L), fan each foot OUTWARD (the left mirrored), blurred (SKX.soft) */ const Yf = _sxJ2.copy(side).multiplyScalar(s === 0 ? -1 : 1);
    skxQuad(SKX.sheets.streak, _sxA, _sxX, Yf, L, L * SKX.flat, .04, .3, fr, Math.min(1.05, .35 + .45 * k)); }
  /* JET: from the 05z hook (the heels + the thrust), ignition / loop / cut-off */
  { const J = SKX.jet, on = sk && clock - J.seen < .1, fr = skxPhase(J, on, dt, [4, 12, 16]); /* his 4x4 C: 1 ignition + 2-4 grow, 5-12 loop, 13-16 sputter */ if (fr >= 0) { _sxC.copy(J.d).negate(); _sxC.lengthSq() > 1e-6 ? _sxC.normalize() : _sxC.copy(_sxX); /* foreshortening: from the chase camera the thrust axis points nearly into the lens (seen at a shallow angle th), so a fixed-length flame collapses
       to a stub. Stretch it along the thrust by 1 / sin(th) (capped 2.6x), the way the long floor streaks read, and tilt it up a touch so it clears the floor. */
      const anc = typeof SKJA !== 'undefined' && SKJA.on && J.D;
      for (let i = 0; i < Math.max(1, J.n); i++) { /* a crossed pair about the thrust axis: the camera-facing one + its 90-degree twin (reads from above / the side) */
      if (anc) { _sxC.copy(J.D[i]).negate(); _sxC.lengthSq() > 1e-6 ? _sxC.normalize() : _sxC.copy(_sxX); }   /* (1966) each heel along its own nozzle; no floor tilt (it is the nozzle's real axis: flips, walls) */
      const V = camera.getWorldDirection(_sxY), X = _sxB.copy(_sxC); if (!anc) X.y += .12; X.normalize(); const sn = Math.sqrt(Math.max(0, 1 - X.dot(V) ** 2)), w = Math.min(2.6, 1 / Math.max(.385, sn));
      const Y = skxSide(X, _sxJ1), Z = _sxJ2.crossVectors(X, Y).normalize(), L = SKX.jetSize * w, H = SKX.jetSize * .667;
        skxQuad(SKX.sheets.jet, J.H[i], X, Y, L, H, .085, .5, fr, 1.15); skxQuad(SKX.sheets.jet, J.H[i], X, Z, L, H, .085, .5, fr, .6); } } }
  /* SPARKS: a hard carve (her heading turning fast at speed) or the brake, off the trailing foot, sprayed back */
  { const hd = Math.atan2(P.vel.x, P.vel.z); let turn = 0; if (SKX.yaw0 !== null && dt > 0) { let d = hd - SKX.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d)); turn = Math.abs(d) / dt; } SKX.yaw0 = v > 1 ? hd : null;
    const carve = sk && v > 7 && turn * v > 14, brake = sk && P.sk.braked && v > 3; SKX.spCd -= dt;
    /* T-STOP (1688): 05z's BLADES.tstopFx = the DRAGGED right skate's world point + strength k -- the sparks come off that skate, sprayed back, sized by k (replaces the foot-picked brake spray while it plays) */
    const TS = sk && sheetOn && typeof BLADES !== 'undefined' && BLADES.tstopFx && BLADES.tstopFx.k > .05 ? BLADES.tstopFx : null;
    if (TS && SKX.spCd <= 0) { SKX.spCd = .1 + .08 * (1 - TS.k); if (SKX.sp.length >= 6) SKX.sp.shift(); SKX.sp.push({ p: new THREE.Vector3(TS.x, P.pos.y + .03, TS.z), t: 0, X: _sxX.clone(), a: .6 + .5 * TS.k, s: .55 + .6 * TS.k }); }
    else if ((carve || brake) && !TS && SKX.spCd <= 0 && B && B.f[0] && B.f[1] && sheetOn) { SKX.spCd = .22; const pa = B.f[0].getWorldPosition(new THREE.Vector3()), pb = B.f[1].getWorldPosition(new THREE.Vector3());
      const back = pa.clone().sub(pb).dot(_sxX) > 0 ? pa : pb; back.y = P.pos.y + .03; if (SKX.sp.length >= 6) SKX.sp.shift(); SKX.sp.push({ p: back, t: 0, X: _sxX.clone(), a: brake ? 1 : .8 }); }
    for (let i = SKX.sp.length - 1; i >= 0; i--) { const E = SKX.sp[i]; E.t += dt * SKX.fps; if (E.t >= 16) { SKX.sp.splice(i, 1); continue; } const Y = skxSide(E.X, new THREE.Vector3()); const sz = SKX.sparkSize * (E.s || 1); skxQuad(SKX.sheets.spark, E.p, E.X, Y, sz, sz * .667, .05, .1, E.t, E.a); } }
  for (const k2 in SKX.sheets) { const S = SKX.sheets[k2], G = S.m.geometry; G.setDrawRange(0, S.q * 6); if (S.q) { G.attributes.position.needsUpdate = G.attributes.uv.needsUpdate = G.attributes.aA.needsUpdate = true; } } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { skxTick(dt); } catch (e) {} return r; })(update);

// ---------------------------------------------------------------- SKID MARKS + HAND TRAILS (1720, Colin: "long and skinny", "they don't attach", "cheap streaks")
// SKIDS: under each skate's wheel line (Foot..ToeBase midpoint, projected onto the surface under it -- 04 hsurfAt: the bowl / a wall / a ramp / the floor, its normal),
// a soft darkening ribbon (3 verts across: clear edge, dark centre, clear edge), laid while she WORKS the wheels -- a hard carve (lateral accel), the brake / the T-stop
// (05z tstopFx), a landing, a hard push -- strength SKID.I, none in a straight glide; each point fades over SKID.life s. The newest point rides the wheels (it starts AT
// the contact, not behind). Pooled: SKID.M points per skate, ONE mesh / ONE draw, normal blending (black, alpha <= SKID.a), polygonOffset, lifted SKID.lift on the normal.
// HAND TRAILS: each hand's last HTR.life s as a camera-facing ribbon, tapered to nothing, additive and faint (x smoothstep(HTR.v0, HTR.v1, speed)); ONE mesh / ONE draw
// on SKS's own material (the streaks' program: nothing new compiles). No glow balls.
const SKID = { ny: .72, M: 150, life: 1.3, w: .06, edge: .035, a: (() => { try { const v = parseFloat(localStorage.getItem('santa.skidA')); return v >= 0 ? v : .62; } catch (e) { return .62; } })(), lift: .012, step: .09, I: 0, land: 0, v0: null, gnd: true, pts: [[], []] };
const HTR = { life: .25, w: .045, a: .26, v0: 6, v1: 12, pts: [[], []] };
const _skdA = new THREE.Vector3(), _skdB = new THREE.Vector3(), _skdP = new THREE.Vector3(), _skdN = new THREE.Vector3(), _skdS = new THREE.Vector3(), _skdD = new THREE.Vector3(), _skdC = new THREE.Vector3();
function skdMesh(Q, mat) { const V = Q * 4, idx = []; for (let q = 0; q < Q; q++) { const a = q * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(V * 4), 4).setUsage(THREE.DynamicDrawUsage));
  G.setIndex(idx); G.setDrawRange(0, 0); const m = new THREE.Mesh(G, mat); m.frustumCulled = false; m.userData.noLook = 1; scene.add(m); return m; }
SKID.mesh = skdMesh(SKID.M * 2 * 2, new THREE.ShaderMaterial({ vertexShader: SKS.mat.vertexShader, fragmentShader: SKS.mat.fragmentShader, transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); SKID.mesh.renderOrder = 2;   /* (the same source as SKS.mat: the same program) */
HTR.mesh = skdMesh(2 * 24, SKS.mat); HTR.mesh.renderOrder = 7;
function skdTick(dt) { const P = player, S = P.sk, on = SKM.marks === 'skid' && S && !P.kd && !selecting, B = (on || SKM.hands) && S ? sksBones() : null;
  /* how hard she works the wheels: carve (lateral accel = turn rate x speed), brake / T-stop, landing, push */
  const v = S ? S.v : P.vel, sp = v.length(); let carve = 0, push = 0;
  if (SKID.v0 && dt > 0 && sp > 1 && SKID.v0.lengthSq() > 1) { const ang = SKID.v0.angleTo(v); carve = THREE.MathUtils.smoothstep(ang / dt * sp, 9, 26); push = THREE.MathUtils.smoothstep((sp - SKID.v0.length()) / dt, 7, 20); }
  (SKID.v0 || (SKID.v0 = new THREE.Vector3())).copy(v);
  const gnd = !!(S && S.gnd); if (gnd && !SKID.gnd) SKID.land = Math.min(1, .45 + Math.abs(SKID.vy || 0) / 8); SKID.gnd = gnd; SKID.vy = P.vel.y; SKID.land = Math.max(0, SKID.land - dt / .3);
  const TS = typeof BLADES !== 'undefined' && BLADES.tstopFx ? BLADES.tstopFx.k : 0, brake = S && S.braked && sp > 2 ? .75 : 0;
  SKID.I = gnd ? Math.max(carve, push * .8, brake, TS, SKID.land) : 0;
  const now = clock; let c = 0; const G = SKID.mesh.geometry, pa = G.attributes.position.array, ca = G.attributes.aC.array, put = (p, a) => { pa.set([p.x, p.y, p.z], c * 3); ca.set([.015, .01, .03, a], c * 4); c++; };
  for (let k = 0; k < 2; k++) { const L = SKID.pts[k]; while (L.length && now - L[0].t > SKID.life) L.shift();
    let contact = false; if (on && B && B.f[k] && SKID.I > .03) { B.f[k].getWorldPosition(_skdA); if (B.t[k]) { B.t[k].getWorldPosition(_skdB); _skdA.lerp(_skdB, .5); }
      const h = typeof hsurfAt === 'function' ? hsurfAt(_skdA, _skdP, _skdN) : (_skdP.set(_skdA.x, P.pos.y, _skdA.z), _skdN.set(0, 1, 0), _skdA.y - P.pos.y); contact = h < .38 && _skdN.y > SKID.ny; } /* (Dec 12, his 'black dotted lines hanging in the air' in the arena: skids laid up the BOWL WALLS / the dome, seen through its glass, read as dark dashed arcs in mid-air) only a floor-like surface takes a skid */
    if (contact) { const I = SKID.I * (k === 1 && TS > 0 ? 1 : TS > 0 ? .55 : 1), last = L[L.length - 1], live = last && last.live;
      if (live && L.length > 1 && last.p.distanceTo(L[L.length - 2].p) < SKID.step) { last.p.copy(_skdP); last.n.copy(_skdN); last.t = now; last.a = Math.max(last.a, I); }
      else { if (live) last.live = false; if (L.length >= SKID.M) L.shift(); L.push({ p: _skdP.clone(), n: _skdN.clone(), t: now, a: I, live: true, brk: !live }); } }
    else if (L.length) L[L.length - 1].live = false;
    for (let i = 0; i + 1 < L.length; i++) { const A = L[i], Bp = L[i + 1]; if (Bp.brk) continue; _skdD.subVectors(Bp.p, A.p); if (_skdD.lengthSq() < 1e-6) continue;
      const fa = A.a * SKID.a * (1 - (now - A.t) / SKID.life), fb = Bp.a * SKID.a * (1 - (now - Bp.t) / SKID.life); if (fa < .004 && fb < .004) continue;
      _skdS.crossVectors(_skdD, A.n).normalize(); const w0 = SKID.w, w1 = SKID.w + SKID.edge;
      const lA = _skdB.copy(A.p).addScaledVector(A.n, SKID.lift), lB = _skdC.copy(Bp.p).addScaledVector(Bp.n, SKID.lift);
      for (const sg of [1, -1]) { put(_skdA.copy(lA).addScaledVector(_skdS, sg * w1), 0); put(_skdA.copy(lA).addScaledVector(_skdS, sg * w0 * .55), fa); put(_skdA.copy(lB).addScaledVector(_skdS, sg * w1), 0); put(_skdA.copy(lB).addScaledVector(_skdS, sg * w0 * .55), fb); } } }
  G.setDrawRange(0, (c / 4) * 6); if (c) { G.attributes.position.needsUpdate = G.attributes.aC.needsUpdate = true; }
  /* HAND TRAILS */
  const H = HTR.mesh.geometry, hp = H.attributes.position.array, hc = H.attributes.aC.array; let n = 0; const hk = SKM.hands && S && !P.kd && !selecting && B && B.h ? THREE.MathUtils.smoothstep(Math.hypot(P.vel.x, P.vel.y, P.vel.z), HTR.v0, HTR.v1) : 0;
  const cf = camera.getWorldDirection(_skdC), hput = (p, r, g, b, a) => { hp.set([p.x, p.y, p.z], n * 3); hc.set([r, g, b, a], n * 4); n++; };
  for (let k = 0; k < 2; k++) { const L = HTR.pts[k]; while (L.length && now - L[0].t > HTR.life) L.shift(); if (hk <= .01 || !B.h[k]) { L.length = 0; continue; }
    B.h[k].getWorldPosition(_skdA); const lst = L[L.length - 1]; if (!lst || lst.p.distanceToSquared(_skdA) > .0009) { if (L.length >= 24) L.shift(); L.push({ p: _skdA.clone(), t: now }); } else lst.t = now;
    for (let i = 0; i + 1 < L.length && n < 2 * 24 * 4 - 4; i++) { const A = L[i], Bp = L[i + 1]; _skdD.subVectors(Bp.p, A.p); if (_skdD.lengthSq() < 1e-7) continue; _skdS.crossVectors(_skdD, cf).normalize();
      const ua = Math.max(0, 1 - (now - A.t) / HTR.life), ub = Math.max(0, 1 - (now - Bp.t) / HTR.life), aa = HTR.a * hk * ua * ua, ab = HTR.a * hk * ub * ub;
      hput(_skdB.copy(A.p).addScaledVector(_skdS, HTR.w * ua), .55, 1.1, 1.4, aa); hput(_skdB.copy(A.p).addScaledVector(_skdS, -HTR.w * ua), .55, 1.1, 1.4, aa);
      hput(_skdB.copy(Bp.p).addScaledVector(_skdS, HTR.w * ub), .7, 1.2, 1.5, ab); hput(_skdB.copy(Bp.p).addScaledVector(_skdS, -HTR.w * ub), .7, 1.2, 1.5, ab); } }
  H.setDrawRange(0, (n / 4) * 6); if (n) { H.attributes.position.needsUpdate = H.attributes.aC.needsUpdate = true; } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { skdTick(dt); } catch (e) { if (!SKID.err) { SKID.err = 1; console.warn('skid', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.skid = { SKID, HTR, SKM }; if (typeof perfRow !== 'function') return;
  const M = { skid: 'SKIDS (a soft darkening under the wheels, when she works them)', streak: 'STREAKS (the old painted streaks)', off: 'OFF' }, b = document.createElement('button'), lb = () => b.textContent = 'SKATE MARKS: ' + M[SKM.marks]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKM.marks = { skid: 'streak', streak: 'off', off: 'skid' }[SKM.marks]; lb(); try { localStorage.setItem('santa.skmarks', SKM.marks); } catch (er) {} }); perfRow('LOOK', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'SKATE HAND TRAILS: ' + (SKM.hands ? 'ON' : 'OFF'); lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKM.hands = !SKM.hands; lc(); try { localStorage.setItem('santa.skhands', SKM.hands ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', c);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
  const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = 0; i.max = 1; i.step = .02; i.value = SKID.a; i.style.flex = '1';
  const lt = () => t.textContent = 'SKATE SKID DARK ' + (+SKID.a).toFixed(2); lt(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
  i.addEventListener('input', () => { SKID.a = +i.value; lt(); try { localStorage.setItem('santa.skidA', String(SKID.a)); } catch (e) {} }); r.append(t, i); perfRow('LOOK', r); }, 0);
