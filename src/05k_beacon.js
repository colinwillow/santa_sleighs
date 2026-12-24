// ---------------------------------------------------------------- GUN BEACONS (his: "I don't ever really see guns throughout the map ... I pretty much just
// use my pistol ... We need INTENTIONAL drop points: a gun on top of a building, little BEACONS that hold guns, guns in a building ... I want to FIND guns when
// I'm running around destroying the bases ... certain items near the parts of the level they make easier ... put it on a switch").
// A BEACON = a small pedestal (a real collider, so the gun RESTS on it) + a holo cradle ring + a shaped LIGHT COLUMN up into the sky (reads at night), and
// on it a WORLD GUN (05g worldGun: the hold / slide pickup, the gold rim, the floating-gun rules -- all as before). Taken -> it respawns GB.respawn s later,
// re-rolled. Placed per generated chunk (gunBeaconChunk, right after the hive roll, seeded on the chunk): ROOF (the superstructure's top deck: rewards the
// climb), STREET (a corner of a street chunk), INSIDE (the superstructure's ground floor, when its middle is open), HIVE (1-2 in a base's approach, the
// launchers weighted up), + a JETPACK at the foot of a tall superstructure. Weighted gun per beacon (GB.w), deterministic per seed, re-rolled on respawn.
// Enemies that die drop a gun now and then (GUN DROPS). Cheap: the pedestals / cradles / beams are 3 InstancedMeshes; beacons past GB.sleep m don't update.
// Perf: GUN BEACONS ON / OFF, BEACON DENSITY, GUN DROPS, BEACON RESPAWN s. Minimap: a small gold mark per live beacon. Debug: JAX.gb.
const GB = { on: true, density: 1, dropP: .12, respawn: 45, sleep: 60, N: 96, list: [], byChunk: new Map(),
  w: { mg: 3, rifle_auto: 3, rifle: 3, shotgun: 3, uzi: 3, arc: 3, pistol: 2, rpg: 2, homing: 1 }, /* (dual by pickup) no separate 'dual': a pistol, which becomes the second gun */ wHive: { rpg: 4, homing: 3, mg: 2, rifle_auto: 1 }, seen: new WeakSet(), stats: {} };
try { const g = k => localStorage.getItem('santa.gb.' + k); if (g('on') === '0') GB.on = false; for (const k of ['density', 'dropP', 'respawn']) { const v = g(k); if (v !== null && +v >= 0) GB[k] = +v; } } catch (e) {}
{ const ped = new THREE.CylinderGeometry(.34, .42, .9, 8).translate(0, .45, 0) /* the OLD solid plinth: PLINTH SOLID only */, cra = new THREE.TorusGeometry(.38, .03, 6, 28).rotateX(Math.PI / 2), beam = new THREE.CylinderGeometry(.16, .26, 16, 12, 1, true).translate(0, 8, 0);
  const pedM = new THREE.MeshStandardMaterial({ color: 0x2c2e3a, roughness: .5, metalness: .55, emissive: 0x1a1020 }), craM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, .45), toneMapped: false });
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying float vY; varying vec3 vN, vV; void main() { vY = position.y / 16.; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; varying float vY; varying vec3 vN, vV; void main() { float edge = pow(abs(dot(normalize(vN), vV)), 1.5); /* bright in the middle of the column, soft at its sides */
      float fade = pow(1. - vY, 1.6) * smoothstep(0., .04, vY); float band = .75 + .25 * sin(vY * 40. - uT * 4.);
      vec3 c = mix(vec3(1.9, 1.35, .45), vec3(1.2, .5, 1.6), vY); gl_FragColor = vec4(c * edge * fade * band * .55, 1.);
      #include <colorspace_fragment>
    }` });
  GB.mesh = {}; for (const [k, g, m] of [['ped', ped, pedM], ['cra', cra, craM], ['beam', beam, beamM]]) { const I = new THREE.InstancedMesh(g, m, GB.N); I.count = 0; I.frustumCulled = false; I.castShadow = k === 'ped'; scene.add(I); GB.mesh[k] = I; }
  GB.beamM = beamM; }
// ---- (847) THE HOLO PLINTH (his, on 843: "guns on little PLINTHS ... hard to walk over" -> "HOLOGRAM graphical LASER plinths that you can walk through and
// they do cool stuff, some interesting dynamically designed system"). Pure light, zero collision: run straight through it and the gun is yours.
//   BASE: a ground-projected scan ring -- crisp laser lines in the gun's RARITY colour: a hairline ring, a segmented ring turning one way, a tick ring the
//     other, a dashed inner ring; a faint ground wash under it (its night light: a decal, no real light). LINES: N vertical lasers rise from it to the frame.
//   CAGE: the gun floats at hip height in a slowly turning wireframe box with faint scanlines; a SCAN PLANE sweeps up and down through it ("being printed").
//   REACTS: inside GB.near m the lasers LEAN toward her, the cage UNFOLDS (grows, brightens) and a glass label pops in over it: the gun's name + rarity.
//   TAKE: the light SHATTERS into line fragments that whip into her, a chime, and the base collapses in a scanline wipe and fades (instant, at full run).
//   RARITY (GB.tier per gun): COMMON / RARE / EPIC / LEGENDARY -- more lasers, faster turning, its colour; EPIC + LEGENDARY add a thin laser into the sky
//   (the legendary's tall, seen from GB.skyFar m). Perf: all instanced, shared materials, beacons past GB.sleep m (or behind the camera) aren't drawn.
//   Perf LOOT: PLINTH HOLO / NONE (the gun just lies on the floor) / SOLID (the old pedestal + collider).
GB.plinth = (() => { try { return localStorage.getItem('santa.gb.plinth') || 'holo'; } catch (e) { return 'holo'; } })();
GB.hip = .78; GB.near = 4; GB.skyFar = 160;
GB.tier = { pistol: 0, uzi: 0, arc: 1, rifle: 1, shotgun: 1, rifle_auto: 1, mg: 2, rpg: 2, homing: 3 };
GB.tierName = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
GB.tierCol = [[1.5, 1.2, .8], [.45, 1.6, .5], [2.1, .4, .25], [2.3, 1.45, .35]];   /* cream, green, red, gold (they were cyan, blue, violet) */
GB.tierCss = ['#ffe9c4', '#7fe08a', '#ff7a66', '#ffc23a'];
GB.gunName = { pistol: 'PISTOL', uzi: 'UZI', arc: 'ARC GUN', ink: 'INK JET', rifle: 'RIFLE', rifle_auto: 'AUTO RIFLE', shotgun: 'SHOTGUN', mg: 'MINIGUN', rpg: 'RPG', homing: 'SEEKER' };
{ const head = `attribute vec3 aC; attribute vec4 aK; attribute vec2 aL; varying vec3 vC; varying vec4 vK; varying vec3 vP, vW; varying vec2 vU; uniform float uT;`;
  const lnF = `float ln(float x, float w) { float f = max(fwidth(x), 1e-4); return 1. - smoothstep(w, w + f * 1.5, abs(x)); }`;
  const mk = (vs, fs, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side, toneMapped: false, uniforms: { uT: GB.uT || (GB.uT = { value: 0 }) },
    vertexShader: head + vs, fragmentShader: `uniform float uT; varying vec3 vC; varying vec4 vK; varying vec3 vP, vW; varying vec2 vU; ${lnF}\n` + fs + `\n#include <colorspace_fragment>\n}` });
  /* aK = (unfold 0..1, collapse 0..1, tier, phase); aL = lean (world xz, m at the top); aC = colour (dimmed while it waits to respawn) */
  const base = mk(`void main() { vC = aC; vK = aK; vP = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    /* (Dec 24) A RING OF FAIRY LIGHTS on the snow (it was laser rings): bulbs on a thin cord, two warm ones in the rarity's colour, then one red or green; a soft warm pool under it */
    `void main() { float c = vK.y, u = vK.x, tier = vK.z; float r = length(vP.xz) / max(.08, 1. - c * .9); if (r > 1.45) discard; float a = atan(vP.z, vP.x + 1e-5) / 6.2832 + .5;
  float N = 15. + floor(tier + .5) * 3., q = a * N + vK.w, id = mod(floor(q), N), R = .86 + .035 * sin(a * 6.2832 * 5. + vK.w * 9.); vec2 d = vec2((fract(q) - .5) / N * 6.2832 * R, r - R);
  float k = mod(id, 3.); vec3 col = k < 1.5 ? mix(vec3(2.2, 1.35, .5), vC * 1.3, .6) : mod(id, 2.) < .5 ? vec3(2.1, .22, .12) : vec3(.25, 1.5, .35);
  float tw = .7 + .3 * sin(uT * 2.2 + id * 2.4 + vK.w * 20.), b = 1. - smoothstep(.028, .046, length(d)), g = exp(-dot(d, d) * 150.) * .4;
  vec3 v = (col * (b * 1.5 + g) + vec3(.9, .8, .6) * b * .5) * tw * (.75 + .25 * u) + vec3(1., .62, .26) * exp(-r * r * 2.6) * (.1 + .07 * u); gl_FragColor = vec4(v * (1. - c) * smoothstep(.3, 1.1, max(vC.r, vC.g)), 1.);`);
  const lines = mk(`void main() { vC = aC; vK = aK; vP = position; vec3 q = position; float h = q.y; q.xz *= mix(.72, 1., aK.x); vec4 w = modelMatrix * instanceMatrix * vec4(q, 1.); w.xz += aL * h * h; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `void main() { float c = vK.y, u = vK.x, tier = vK.z, h = vP.y; float N = 3. + tier, a = atan(vP.z, vP.x + 1e-5) / 6.2832; float f = fract(a * N + uT * (.03 + .03 * tier) + vK.w), d = min(f, 1. - f);
  float fw = max(N * length(fwidth(vP.xz)) / 3.1416, 1e-4), line = 1. - smoothstep(fw * .7, fw * 1.7, d);
  float sb = ln(h - fract(uT * .45 + vK.w), .01), top = ln(h - .985, .004);
  float v = line * (.9 - .45 * h) * (1. + sb * 3.) + top * (.4 + .6 * u) * .9; v *= (.45 + .55 * u) * (1. - c) * (1. - smoothstep(.9, 1.05, h));
  gl_FragColor = vec4(vC * v, 1.);`);
  const cage = mk(`varying float vSw; void main() { vC = aC; vK = aK; vU = uv; vP = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vec4 o = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
  vSw = o.y + .23 * sin(uT * 1.7 + aK.w * 6.2832); gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying float vSw; void main() { float c = vK.y, u = vK.x; float e = min(min(vU.x, 1. - vU.x), min(vU.y, 1. - vU.y)), fw = max(fwidth(e), 1e-4); float edge = 1. - smoothstep(fw * .8, fw * 2., e);
  float cor = step(min(max(vU.x, 1. - vU.x), max(vU.y, 1. - vU.y)), .86) > .5 ? 0. : edge; float sl = .07 * step(.55, fract(vW.y * 42. - uT * 1.5));
  float band = ln(vW.y - vSw, .004); float v = edge * .75 + cor * .8 + sl + band * 1.4; v *= (.35 + .65 * u) * (1. - c); gl_FragColor = vec4(vC * v, 1.);`);
  const plane = mk(`void main() { vC = aC; vK = aK; vU = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `void main() { float c = vK.y, u = vK.x; float e = min(min(vU.x, 1. - vU.x), min(vU.y, 1. - vU.y)), fw = max(fwidth(e), 1e-4); float edge = 1. - smoothstep(fw * .8, fw * 2., e);
  float grid = (ln(fract(vU.x * 8.) - .5, .02) + ln(fract(vU.y * 5.) - .5, .03)) * .12; float v = (edge * 1.1 + .06 + grid) * (.4 + .6 * u) * (1. - c); gl_FragColor = vec4(vC * v, 1.);`);
  const sky = mk(`void main() { vC = aC; vK = aK; vP = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `void main() { float h = vU.y, v = pow(1. - h, 2.2) * smoothstep(0., .03, h) * (.85 + .15 * sin(uT * 1.3 + vK.w * 9.)) * (1. - vK.y); gl_FragColor = vec4(mix(vC, vec3(1.7, 1.1, .45), .5) * v * .75, 1.);`);
  const shard = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: `attribute vec3 aC; varying vec3 vC; void main() { vC = aC; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.);\n#include <colorspace_fragment>\n}` });
  const G = { base: new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(0, .02, 0), lines: new THREE.CylinderGeometry(.5, .5, 1, 40, 1, true).translate(0, .5, 0), cage: new THREE.BoxGeometry(1, 1, 1),
    plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sky: new THREE.CylinderGeometry(.03, .045, 1, 6, 1, true).translate(0, .5, 0), shard: new THREE.BoxGeometry(.012, .012, 1) };
  GB.holo = {}; for (const [k, m] of [['base', base], ['lines', lines], ['cage', cage], ['plane', plane], ['sky', sky]]) { const I = new THREE.InstancedMesh(G[k], m, GB.N); I.count = 0; I.frustumCulled = false; I.renderOrder = 3;
    for (const [a, n] of [['aC', 3], ['aK', 4], ['aL', 2]]) I.geometry.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(GB.N * n), n)); scene.add(I); GB.holo[k] = I; }
  const SH = new THREE.InstancedMesh(G.shard, shard, 96); SH.count = 0; SH.frustumCulled = false; SH.geometry.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3)); scene.add(SH);
  GB.shards = { I: SH, list: [] }; }
/* the glass label: one, over the nearest unfolded beacon */
GB.lab = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;padding:5px 10px 6px;border-radius:10px;background:rgba(12,16,26,.5);border:1px solid rgba(255,255,255,.28);box-shadow:0 2px 12px rgba(0,0,0,.35);font:900 13px/1.05 system-ui,sans-serif;color:#fff;text-align:center;letter-spacing:.06em;white-space:nowrap';
  d.innerHTML = '<div class="n"></div><div class="r" style="font:800 9px/1.2 system-ui,sans-serif;letter-spacing:.18em;margin-top:2px"></div><div class="h" style="display:none;margin-top:5px;padding-top:4px;border-top:1px solid rgba(255,255,255,.2);font:800 9px/1.2 system-ui,sans-serif;letter-spacing:.12em;color:rgba(255,255,255,.85)"><span style="display:inline-block;width:11px;height:11px;border-radius:50%;border:2px solid #fff;box-sizing:border-box;vertical-align:-2px;margin-right:4px;background:radial-gradient(circle,#fff 0 30%,transparent 34%)"></span><span class="ht">HOLD &#8595; &middot; OR SLIDE</span></div>'; document.body.appendChild(d); return d; })();
function gbShatter(B) { const T = GB.tier[B.gun] || 0, c = GB.tierCol[T], S = GB.shards; for (let k = 0; k < 14 + T * 6; k++) { const a = Math.random() * 6.283, h = Math.random() * 1.1, r = k < 8 ? .5 : .3;
    S.list.push({ p: new THREE.Vector3(B.p.x + Math.cos(a) * r, B.p.y + h, B.p.z + Math.sin(a) * r), v: new THREE.Vector3(Math.cos(a) * 3, 2 + Math.random() * 3, Math.sin(a) * 3), t: 0, T: .28 + Math.random() * .18, L: .18 + Math.random() * .3, c }); }
  B.c = .001; GB.lab.style.display = 'none'; GB.labB = null; sfxSet('powerup', .45, 1.45, 1.6); sfxSet('ui', .5, 1.6, 1.75);
  ringFx(_gbP.copy(B.p).setY(B.p.y + .05), { kind: 'shock', r: 1.1, normal: new THREE.Vector3(0, 1, 0), tint: c }); }
const _gbV = new THREE.Vector3(), _gbF = new THREE.Vector3();
function gbShardTick(dt) { const S = GB.shards, I = S.I; let n = 0; const P = player.pos; _gbV.set(P.x, P.y + 1, P.z);
  for (let i = S.list.length - 1; i >= 0; i--) { const F = S.list[i]; F.t += dt; const u = F.t / F.T; if (u >= 1 || n >= 96) { S.list.splice(i, 1); continue; }
    _gbF.subVectors(_gbV, F.p); const d = _gbF.length(); F.v.lerp(_gbF.multiplyScalar(Math.max(14, d * 30) / Math.max(d, .01)), Math.min(1, dt * (6 + 30 * u))); F.p.addScaledVector(F.v, dt);
    _gbQ.setFromUnitVectors(_gbS.set(0, 0, 1), _gbF.copy(F.v).normalize()); _gbM.compose(F.p, _gbQ, _gbS.set(1, 1, F.L * (1 - u * .6))); I.setMatrixAt(n, _gbM);
    const k = 1 - u * u; I.geometry.attributes.aC.setXYZ(n, F.c[0] * k, F.c[1] * k, F.c[2] * k); n++; }
  I.count = n; if (n) { I.instanceMatrix.needsUpdate = true; I.geometry.attributes.aC.needsUpdate = true; } }
function gbHoloTick(dt) { GB.uT.value = clock; const H = GB.holo, P = player.pos, cam = camera.position; let n = 0, ns = 0, best = null, bd = GB.near;
  const camF = _gbF.set(0, 0, -1).applyQuaternion(camera.quaternion).clone();
  for (const B of GB.list) { const dx = P.x - B.p.x, dz = P.z - B.p.z, d = Math.hypot(dx, dz), T = GB.tier[B.gun] || 0, col = GB.tierCol[T];
    const live = !!B.D, near = live && d < GB.near && Math.abs(P.y - B.p.y) < 3; B.u = damp(B.u || 0, near ? 1 : 0, 5, dt); if (B.c > 0) { B.c += dt * 2.2; if (B.c >= 1) B.c = 0; }
    if (near && d < bd) { bd = d; best = B; }
    _gbV.set(B.p.x - cam.x, 0, B.p.z - cam.z); const cd = Math.hypot(_gbV.x, _gbV.z), behind = _gbV.x * camF.x + _gbV.z * camF.z < -3;
    if (T >= 2 && live && cd < GB.skyFar && ns < GB.N) { _gbM.compose(B.p, _gbQ.identity(), _gbS.set(1, T === 3 ? 60 : 14, 1)); H.sky.setMatrixAt(ns, _gbM); H.sky.geometry.attributes.aC.setXYZ(ns, col[0], col[1], col[2]); H.sky.geometry.attributes.aK.setXYZW(ns, 0, 0, T, B.spin); ns++; }
    if (cd > GB.sleep || behind || n >= GB.N) continue;
    const dim = live || B.c > 0 ? 1 : .22, k = B.c || 0, u = live ? B.u : 0, lean = near ? (1 - d / GB.near) * .45 * B.u : 0;
    const set = (I, M) => { I.setMatrixAt(n, M); I.geometry.attributes.aC.setXYZ(n, col[0] * dim, col[1] * dim, col[2] * dim); I.geometry.attributes.aK.setXYZW(n, u, k, T, B.spin * .1 % 1); I.geometry.attributes.aL.setXY(n, d > .01 ? dx / d * lean : 0, d > .01 ? dz / d * lean : 0); };
    _gbM.compose(B.p, _gbQ.identity(), _gbS.set(1, 1, 1)); set(H.base, _gbM);
    const vis = live || B.c > 0, cy = B.p.y + GB.hip + .08, sc = .55 + .45 * u;
    _gbM.compose(B.p, _gbQ.identity(), _gbS.set(vis ? .9 : 0, vis ? cy - B.p.y + .32 : 0, vis ? .9 : 0)); set(H.lines, _gbM);
    _gbQ.setFromAxisAngle(_gbS.set(0, 1, 0), B.spin * .35); _gbM.compose(_gbP.set(B.p.x, cy, B.p.z), _gbQ, _gbS.set(vis ? .95 * sc : 0, vis ? .5 * sc : 0, vis ? .5 * sc : 0)); set(H.cage, _gbM);
    _gbM.compose(_gbP.set(B.p.x, cy + .23 * Math.sin(clock * 1.7 + (B.spin * .1 % 1) * 6.2832), B.p.z), _gbQ, _gbS.set(vis ? .95 * sc : 0, 1, vis ? .5 * sc : 0)); set(H.plane, _gbM); n++; }
  for (const k of ['base', 'lines', 'cage', 'plane']) { const I = H[k]; I.count = n; upN(I.instanceMatrix, n); for (const a of ['aC', 'aK', 'aL']) upN(I.geometry.attributes[a], n); }
  H.sky.count = ns; if (ns) { upN(H.sky.instanceMatrix, ns); upN(H.sky.geometry.attributes.aC, ns); upN(H.sky.geometry.attributes.aK, ns); }
  /* the label */ const L = GB.lab; if (best && best.u > .35) { if (GB.labB !== best || L.style.display === 'none') { GB.labB = best; const T = GB.tier[best.gun] || 0; L.querySelector('.n').textContent = GB.gunName[best.gun] || best.gun.toUpperCase();
      const r = L.querySelector('.r'); r.textContent = GB.tierName[T]; r.style.color = GB.tierCss[T]; L.style.borderColor = GB.tierCss[T] + '99'; L.style.display = 'block';
      L.animate([{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1.08', offset: .6 }, { opacity: 1, scale: '1' }], { duration: 260, easing: 'ease-out' }); }
    _gbV.set(best.p.x, best.p.y + GB.hip + .95, best.p.z).project(camera); if (_gbV.z < 1) { let lx = (_gbV.x + 1) / 2 * innerWidth, ly = (1 - _gbV.y) / 2 * innerHeight; if (typeof hudClear === 'function') { if (!L._w || GB.labB !== L._b) { L._w = L.offsetWidth || 90; L._h = L.offsetHeight || 40; L._b = GB.labB; } [lx, ly] = hudClear(lx, ly, L._w, L._h); } /* (05s) never on a HUD button */ L.style.transform = 'translate(' + lx.toFixed(0) + 'px,' + ly.toFixed(0) + 'px) translate(-50%,-100%)'; } }
  else if (L.style.display !== 'none') { L.style.display = 'none'; GB.labB = null; }
  if (best && L.style.display !== 'none') { const h = L.querySelector('.h'), inR = !!(best.D && LOAD.near === best.D); { const ht = h.querySelector('.ht'), w = TPS.pad ? 'HOLD X \u00b7 OR SLIDE' : 'HOLD \u2193 \u00b7 OR SLIDE'; if (ht && ht.textContent !== w) ht.textContent = w; } /* (build 864) the pad's own button when a gamepad is live */ if ((h.style.display !== 'none') !== inR) { h.style.display = inR ? 'block' : 'none'; if (inR) h.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); } } /* (853) the hold hint, when it's the one in reach */
  gbShardTick(dt); }
const _gbM = new THREE.Matrix4(), _gbQ = new THREE.Quaternion(), _gbS = new THREE.Vector3(), _gbP = new THREE.Vector3();
function gbPick(R, w) { let s = 0; for (const k in w) s += w[k]; let r = R() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; }
function gbAdd(ch, x, y, z, kind, R, w = GB.w) { const sid = 'g' + ch.cx + ',' + ch.cz + ':' + (ch.gbn = (ch.gbn || 0) + 1); /* (CO-OP step 2) a STABLE net id: chunk + the n-th try in it (counted before the cap, so it matches on every phone) */ if (!GB.on || GB.list.length >= GB.N) return null;
  const B = { sid, ch, kind, p: new THREE.Vector3(x, y, z), gun: gbPick(R, w), D: null, t: 0, spin: R() * 6.28 };
  B.col = null; /* (844) no collider: slide through it (853: no run-over take -- hold or slide) */
  GB.list.push(B); (GB.byChunk.get(ch) || GB.byChunk.set(ch, []).get(ch)).push(B); GB.stats[kind] = (GB.stats[kind] || 0) + 1; gbSpawn(B); return B; }
function gbSpawn(B) { try { B.D = worldGun(B.gun, new THREE.Vector3(B.p.x, B.p.y + (GB.plinth === 'solid' ? 1.35 : GB.plinth === 'holo' ? GB.hip + .3 : .45), B.p.z)); B.D.v.set(0, 0, 0); B.D.beacon = B; } catch (e) { console.warn('beacon gun', e); B.D = null; } }
/* the chunk's roll (02 genChunk, after hiveChunk): seeded on the chunk, scaled by BEACON DENSITY */
function gunBeaconChunk(ch) { if (!GB.on || (typeof CZ !== 'undefined' && CZ.on)) return; const R = rng(ch.cx, ch.cz, 911), cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, k = GB.density;
  const clearAt = (x, y, z) => { const i = Math.floor(x / CELL), kk = Math.floor(z / CELL); for (let j = Math.floor((y + .3) / CELL); j <= Math.floor((y + 2.2) / CELL); j++) if (cells.has(key(i, j, kk))) return false;
    for (const b of sgBox(x - .5, z - .5, x + .5, z + .5)) if (x > b.min.x - .5 && x < b.max.x + .5 && z > b.min.z - .5 && z < b.max.z + .5 && y + 1.5 > b.min.y && y < b.max.y) return false; return true; };
  const floorAt = (x, z, from = 80) => lootFloor(x, from, z);
  const M = ch.mega;
  if (M && M.top && R() < .55 * k) { const y = floorAt(M.top.x, M.top.z); if (y > 3 && clearAt(M.top.x, y, M.top.z)) gbAdd(ch, M.top.x + .6, y, M.top.z + .6, 'roof', R);
    if (y > 12 && R() < .5 * k) { const was = CUR; CUR = ch; try { addJetPickup(M.top.x + 4, M.top.z - 4); GB.stats.jet = (GB.stats.jet || 0) + 1; } catch (e) {} CUR = was; } } /* a TALL one: a jetpack at its foot */
  if (M && R() < .35 * k) { const mx = M.x ?? M.top?.x, mz = M.z ?? M.top?.z; if (mx != null) { const y = floorAt(mx, mz, 2.2); if (y < 1.2 && clearAt(mx, y, mz)) gbAdd(ch, mx, y, mz, 'inside', R); } }
  if (ch.streets && R() < .5 * k) { const c = [[x0 + 2.6, z0 + 2.6], [x0 + cs - 2.6, z0 + 2.6], [x0 + 2.6, z0 + cs - 2.6], [x0 + cs - 2.6, z0 + cs - 2.6]][Math.floor(R() * 4)], y = floorAt(c[0], c[1], 3);
    if (clearAt(c[0], y, c[1])) gbAdd(ch, c[0], y, c[1], 'street', R); }
  else if (!ch.streets && R() < .3 * k) { for (let t = 0; t < 6; t++) { const x = x0 + 4 + R() * (cs - 8), z = z0 + 4 + R() * (cs - 8), y = floorAt(x, z, 3); if (y < 1 && clearAt(x, y, z)) { gbAdd(ch, x, y, z, 'plaza', R); break; } } }
  const S = ch.hive; if (S && S.c) { const n = 1 + (R() < .5 * k ? 1 : 0); for (let q = 0; q < n; q++) { /* its approach: toward the chunk's middle */
      const cx = ch.cx * cs, cz = ch.cz * cs, a = Math.atan2(cz - S.c.z, cx - S.c.x) + (q ? .9 : -.5), r = 9 + R() * 4, x = S.c.x + Math.cos(a) * r, z = S.c.z + Math.sin(a) * r, y = floorAt(x, z, 3);
      if (clearAt(x, y, z)) gbAdd(ch, x, y, z, 'hive', R, GB.wHive); } } }
function gbUnload(ch) { const L = GB.byChunk.get(ch); if (!L) return; GB.byChunk.delete(ch);
  for (const B of L) { const i = GB.list.indexOf(B); if (i >= 0) GB.list.splice(i, 1); const j = STATIC.indexOf(B.col); if (j >= 0) STATIC.splice(j, 1);
    if (B.D) { const d = drops.indexOf(B.D); if (d >= 0) { drops.splice(d, 1); scene.remove(B.D.m); } }
    if (B.crate) { try { lcrRemove(B.crate); } catch (e) {} B.crate = null; } } }   /* (2003) its LOOT CRATE (05s) went with it -- it stayed: +170 crate scenes after 75 s of skating */
let gbClock = 0;
function gbTick(dt) { GB.beamM.uniforms.uT.value = clock; const P = player.pos, I = GB.mesh; let n = 0; gbClock -= dt; const upd = gbClock <= 0; if (upd) gbClock = .25;
  for (const B of GB.list) { const far = Math.hypot(B.p.x - P.x, B.p.z - P.z) > GB.sleep;
    if (B.D && !drops.includes(B.D)) { B.D = null; B.t = GB.respawn; netGbTaken(B); /* ONLINE CO-OP: first touch wins -- gone on every phone (11_net) */ if (GB.plinth === 'holo' && !far) gbShatter(B); } /* taken: the timer runs (holo: it shatters into her) */
    const solid = GB.plinth === 'solid'; if (solid && !B.col) { B.col = { min: new THREE.Vector3(B.p.x - .38, B.p.y, B.p.z - .38), max: new THREE.Vector3(B.p.x + .38, B.p.y + .9, B.p.z + .38), m: null }; STATIC.push(B.col); }
    else if (!solid && B.col) { const j = STATIC.indexOf(B.col); if (j >= 0) STATIC.splice(j, 1); B.col = null; }
    if (B.D && !B.D.pull && drops.includes(B.D)) { const D = B.D; D.hold = true; if (GB.plinth === 'holo') { D.rest = true; D.floor = B.p.y + GB.hip; D.v.set(0, 0, 0); D.m.position.x = B.p.x; D.m.position.z = B.p.z; } else D.hold = false; }
    if (!B.D && B.t > 0) { B.t -= dt; if (B.t <= 0) { B.gun = gbPick(Math.random, B.kind === 'hive' ? GB.wHive : GB.w); gbSpawn(B); if (!far) { sfxSet('powerup', .2, 1.4, 1.5); ringFx(_gbP.copy(B.p).setY(B.p.y + 1.2), { kind: 'shock', r: .9, normal: new THREE.Vector3(0, 1, 0), sparks: 6 }); } } }
    if (n >= GB.N) continue; B.spin += dt * (far ? 0 : .8); if (!solid) continue; /* the old solid plinth meshes: SOLID only */
    _gbM.compose(B.p, _gbQ.identity(), _gbS.set(1, 1, 1)); I.ped.setMatrixAt(n, _gbM);
    _gbM.compose(_gbP.set(B.p.x, B.p.y + .12 + Math.sin(clock * 2 + B.spin) * .03, B.p.z), _gbQ.setFromAxisAngle(_gbS.set(0, 1, 0), B.spin), _gbS.setScalar(B.D ? 1 : .6)); I.cra.setMatrixAt(n, _gbM);
    _gbM.compose(_gbP.set(B.p.x, B.p.y + .05, B.p.z), _gbQ.identity(), _gbS.setScalar(far || !B.D ? (far ? 1 : .35) : 1)); I.beam.setMatrixAt(n, _gbM); n++; }
  for (const k in I) { I[k].count = n; if (upd || n < 8) upN(I[k].instanceMatrix, n); }
  if (GB.plinth === 'holo') gbHoloTick(dt); else { for (const k in GB.holo) GB.holo[k].count = 0; GB.lab.style.display = 'none'; gbShardTick(dt); } }
/* (GUN DROPS) an enemy that dies drops a gun now and then */
function gbKills() { if (!GB.on || GB.dropP <= 0) return; for (const G of golems) { if (G.alive || GB.seen.has(G)) continue; GB.seen.add(G); if (Math.random() < GB.dropP && G.pos) { try { const D = worldGun(gbPick(Math.random, GB.w), G.pos.clone().setY(G.pos.y + 1)); D.v.set(Math.random() - .5, 4, Math.random() - .5); } catch (e) {} } }
  for (const G of golems) if (G.alive && GB.seen.has(G)) GB.seen.delete(G); }
/* the minimap (11b mapMarks): a small gold diamond per live beacon in view */
function gbMapMarks(g, X, Y, Cx, Cy, Rp, sc) { for (const B of GB.list) { if (!B.D) continue; const x = X(B.p.x, B.p.z), y = Y(B.p.x, B.p.z); if (Rp && Math.hypot(x - Cx, y - Cy) > Rp - 3) continue; const r = 2.6 * sc;
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = '#ffd36a'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.75)'; g.stroke(); } }
setTimeout(() => { const q = window.__gbq || []; window.__gbq = null; for (const ch of q) try { if (chunks.get(ch.cx + ',' + ch.cz) === ch) gunBeaconChunk(ch); } catch (e) { console.warn('gun beacons', e); } }, 0); /* the chunks made at load */
setTimeout(() => {
  const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'GUN BEACONS: ' + (GB.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GB.on = !GB.on; try { localStorage.setItem('santa.gb.on', GB.on ? '1' : '0'); } catch (er) {} lb(); if (!GB.on) for (const ch of [...GB.byChunk.keys()]) gbUnload(ch); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'PLINTH: ' + GB.plinth.toUpperCase(); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = ['holo', 'none', 'solid']; GB.plinth = M[(M.indexOf(GB.plinth) + 1) % 3]; try { localStorage.setItem('santa.gb.plinth', GB.plinth); } catch (er) {} lb();
      for (const B of GB.list) if (B.D) { B.D.hold = false; B.D.rest = false; } sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  for (const [lab, k, lo, hi, st] of [['BEACON DENSITY', 'density', 0, 3, .25], ['GUN DROPS', 'dropP', 0, 1, .05], ['BEACON RESPAWN s', 'respawn', 5, 180, 5]]) if (row) {
    const L = document.createElement('label'); L.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font:700 11px system-ui;color:#fff;padding:4px 6px';
    const t = document.createElement('span'), r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = st; r.value = GB[k]; r.style.width = '90px'; const lt = () => t.textContent = lab + ' ' + GB[k]; lt();
    for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    r.addEventListener('input', () => { GB[k] = +r.value; lt(); try { localStorage.setItem('santa.gb.' + k, r.value); } catch (e) {} }); L.append(t, r); row.insertBefore(L, row.firstChild); }
  if (window.JAX) window.JAX.gb = { GB, floor: (x, z, from = 80) => lootFloor(x, from, z), add: (gun, x, y, z) => { const B = gbAdd(null, x, y, z, 'test', Math.random); if (B && gun) { const d = drops.indexOf(B.D); if (d >= 0) { drops.splice(d, 1); scene.remove(B.D.m); } B.gun = gun; gbSpawn(B); } return B; }, stats: () => ({ ...GB.stats, live: GB.list.length, chunks: GB.byChunk.size }), list: () => GB.list.map(B => ({ kind: B.kind, gun: B.gun, p: B.p.toArray().map(v => +v.toFixed(1)), has: !!B.D })) };
}, 0);
