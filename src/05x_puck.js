// ---------------------------------------------------------------- THE SUMMON PUCK (his 15-frame storyboard images/feedback/colin_portal_puck_unfold_storyboard.webp:
// "you throw the puck on the ground, it unfolds, the HELPER ROBOT comes out of it, then the puck folds back up and goes away"). DESIGNED IN ISOLATION: a DEV
// loop only (?sb=puck, or perf SUMMON PUCK (DEV LOOP): ON) -- throw, land, unfold, the robot out, fold up, leave, again. Not wired to the power-ups / HUD.
//   THE PARTS (block-built, bevelled, his palette: charcoal, tan, pink accents, cyan light): a CORE disc (the cyan triangle on top); 8 RIM SEGMENTS (tan
//   bevelled arc blocks + a pink strip) that ride out on 8 telescoping ARMS; a lit FLOOR with 3 concentric cyan rings under them; 8 PILLARS hinged at the
//   ring (4 tall, 4 short; tan + a cyan glass slot + a pink cap) that fold UP; 2 HOLO RINGS (dashed light, counter-rotating) floating above; a BEAM column
//   (open cylinder, scrolling vertical streaks, fading at the top) rising out of the centre; a cyan POOL of light on the ground. No glow ball.
//   THE MOTION: every part moves on its own pivot / track (segments slide radially, arms telescope, pillars rotate on their hinge) with an ease-out + a small
//   overshoot + settle, a clang per stage; the FOLD BACK is the same mechanics in reverse (not a scale), then the closed puck SINKS into the ground.
//   The robot (05w, via HB.ext) rises out of the beam column, the beam fades, it hovers on.
//   DRAWS: instanced per part (segments, strips, arms, pillars x 2, caps) + core + floor + rings + 2 holo + beam + pool = ~13; every material compiled
//   against the scene's lights when the puck is built (renderer.compile) -- no new program on a throw.
//   TIMING: PK.T (s per stage, scaled by perf SUMMON PUCK SPEED); unfold + robot out ~2.9 s.
const PK = { pre: true, play: false, on: /[?&]sb=puck\b/.test(location.search) || (() => { try { return localStorage.getItem('santa.pkdev') === '1'; } catch (e) { return false; } })(), speed: (() => { try { return +localStorage.getItem('santa.pkspeed') || 1; } catch (e) { return 1; } })(),
  N: 8, r0: .3, r1: .52, out: .62, built: false, t: 0, st: 'idle', err: 0, stages: [], log: [],
  T: { throw: .55, split: .22, slide: .5, lock: .18, pillars: .45, holo: .3, beam: .35, robot: .75, hold: .7, beamOff: .35, pillarsDn: .35, slideIn: .42, close: .15, sink: .45, rest: 1.2 } };
const _pkM = new THREE.Matrix4(), _pkQ = new THREE.Quaternion(), _pkV = new THREE.Vector3(), _pkS = new THREE.Vector3(1, 1, 1), _pkE = new THREE.Euler(), _pkY = new THREE.Vector3(0, 1, 0);
// eases: out-back (a small overshoot + settle), smooth
const pkBack = u => { u = Math.min(1, Math.max(0, u)); const c = 1.5; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const pkSm = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
function pkSector(r0, r1, a, h, bev) { const s = new THREE.Shape(); const n = 6; s.moveTo(Math.cos(-a / 2) * r0, Math.sin(-a / 2) * r0);
  for (let i = 0; i <= n; i++) { const t = -a / 2 + a * i / n; s.lineTo(Math.cos(t) * r1, Math.sin(t) * r1); } for (let i = n; i >= 0; i--) { const t = -a / 2 + a * i / n; s.lineTo(Math.cos(t) * r0, Math.sin(t) * r0); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); return g; }   /* in XZ, +x = its middle, y 0..h */
function pkBevBox(w, h, d, b) { const s = new THREE.Shape(); s.moveTo(-w / 2 + b, -d / 2 + b); s.lineTo(w / 2 - b, -d / 2 + b); s.lineTo(w / 2 - b, d / 2 - b); s.lineTo(-w / 2 + b, d / 2 - b); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return g; }
function pkLineTex(fn) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function pkBuild() { if (PK.built) return; PK.built = true; const G = PK.g = new THREE.Group(); G.name = 'summon puck'; const N = PK.N, A = Math.PI * 2 / N;
  const M = { char: new THREE.MeshStandardMaterial({ color: 0x2a2531, roughness: .55, metalness: .35 }), tan: new THREE.MeshStandardMaterial({ color: 0xd9965c, roughness: .6, metalness: .15 }),
    pink: new THREE.MeshStandardMaterial({ color: 0xff3aa0, emissive: 0xff2a90, emissiveIntensity: 1.6, roughness: .4 }), cyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.2, 2.6), toneMapped: false }) };
  PK.M = M; const add = (geo, mat, n) => { const m = n ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); return m; };
  // the core: a bevelled charcoal disc + the cyan triangle
  PK.core = add(new THREE.CylinderGeometry(PK.r0 - .01, PK.r0, .16, 24), M.char); PK.core.position.y = .08;
  { const tri = new THREE.Shape(), r = .13; tri.moveTo(0, -r); tri.lineTo(r * .87, r * .5); tri.lineTo(-r * .87, r * .5); tri.closePath(); const hole = new THREE.Path(), q = r * .55; hole.moveTo(0, -q); hole.lineTo(-q * .87, q * .5); hole.lineTo(q * .87, q * .5); hole.closePath(); tri.holes.push(hole);
    const g = new THREE.ShapeGeometry(tri); g.rotateX(-Math.PI / 2); PK.tri = add(g, M.cyan); PK.tri.position.y = .162; PK.tri.castShadow = false; }
  // the floor (revealed as the rim slides out): a dark plate + 3 lit rings + the beam's lit centre
  PK.floor = add(new THREE.CylinderGeometry(PK.r1 + PK.out - .05, PK.r1 + PK.out, .05, 40), M.char); PK.floor.position.y = .025;
  { const ft = pkLineTex(g => { g.clearRect(0, 0, 256, 256); g.strokeStyle = '#7ff8ff'; g.shadowColor = '#46f4ff'; g.shadowBlur = 8; for (const [r, w, dash] of [[60, 5, 0], [86, 4, 1], [112, 6, 0]]) { g.lineWidth = w; g.setLineDash(dash ? [14, 9] : [40, 10]); g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); } });
    PK.ringMat = new THREE.MeshBasicMaterial({ map: ft, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(1.4, 1.4, 1.4) });
    const g = new THREE.PlaneGeometry(2.3, 2.3); g.rotateX(-Math.PI / 2); PK.rings = add(g, PK.ringMat); PK.rings.position.y = .056; PK.rings.castShadow = false; }
  // the rim: N bevelled tan sectors (+ a pink strip on the outer face), N telescoping arms under them
  PK.seg = add(pkSector(PK.r0 + .01, PK.r1, A * .9, .17, .02), M.tan, N); PK.strip = add(pkBevBox(.05, .045, .17, .008), M.pink, N); PK.arm = add(pkBevBox(.5, .05, .07, .01), M.char, N);
  // the pillars: N, hinged at the ring's outer edge; even = tall, odd = short; a cyan slot + a pink cap
  PK.pil = add(pkBevBox(.12, 1, .09, .015), M.tan, N); PK.slot = add(pkBevBox(.035, 1, .02, .004), M.cyan, N); PK.cap = add(pkBevBox(.13, .06, .1, .012), M.pink, N); PK.slot.castShadow = false;
  // the holo rings (dashed, additive) + the beam (scrolling streaks) + the pool
  const holoMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uN: { value: 18 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT, uA, uN; varying vec2 vU; void main(){ float d = step(.35, fract(vU.x * uN)); float e = smoothstep(0., .25, vU.y) * smoothstep(1., .75, vU.y); float a = uA * (.35 + .65 * d) * e; gl_FragColor = vec4(vec3(.45, .95, 1.) * a * 1.6, a); }' });
  PK.holo = [0, 1].map(k => { const m = add(new THREE.CylinderGeometry(.62 - k * .1, .62 - k * .1, .07, 48, 1, true), holoMat()); m.castShadow = m.receiveShadow = false; m.material.uniforms.uN.value = k ? 14 : 20; return m; });
  PK.beam = add(new THREE.CylinderGeometry(.34, .4, 3, 32, 1, true).translate(0, 1.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT, uA; varying vec2 vU; float h(float x){ return fract(sin(x * 91.7) * 4375.5); } void main(){ float c = floor(vU.x * 40.); float sp = .6 + h(c) * 1.4, ph = h(c + 7.);' +
      ' float w = smoothstep(.5, .15, abs(fract(vU.x * 40.) - .5)); float s = smoothstep(.7, 1., fract(vU.y * (1.5 + h(c + 3.) * 2.) - uT * sp + ph)) * (.3 + .7 * h(c + 11.)) * w; float a = uA * (.11 + s) * (1. - smoothstep(.35, 1., vU.y)) * smoothstep(0., .04, vU.y); gl_FragColor = vec4(vec3(.25, .85, 1.) * a * 1.05, a); }' }));
  PK.beam.castShadow = PK.beam.receiveShadow = false;
  { const pt = pkLineTex(g => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 126); gr.addColorStop(0, 'rgba(140,250,255,.85)'); gr.addColorStop(.45, 'rgba(70,220,255,.35)'); gr.addColorStop(1, 'rgba(40,160,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
    const g = new THREE.PlaneGeometry(3.4, 3.4); g.rotateX(-Math.PI / 2); PK.pool = add(g, new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 })); PK.pool.castShadow = PK.pool.receiveShadow = false; PK.pool.position.y = .01; }
  scene.add(G); pkPose(0, 0, 0, 0, 0, 0);
  // pre-warm: every material compiled now, against the scene's lights (no new program on the first throw)
  try { G.position.set(player.pos.x, player.pos.y - 50, player.pos.z); G.visible = true; renderer.compile(G, camera, scene); PK.warm = true; } catch (e) { PK.warm = 'err ' + e.message; } G.visible = false; }
/* the pose: o = segment slide-out 0..1(+), lk = lock (drop + rings), p = pillars up 0..1(+), ho = holo 0..1, bm = beam 0..1, sp = the split (seams open) */
function pkPose(sp, o, lk, p, ho, bm) { const N = PK.N, A = Math.PI * 2 / N;
  for (let i = 0; i < N; i++) { const a = i * A + A / 2, ca = Math.cos(a), sa = Math.sin(a), d = sp * .03 + o * PK.out, yl = lk * -.005;
    _pkQ.setFromAxisAngle(_pkY, -a); PK.seg.setMatrixAt(i, _pkM.compose(_pkV.set(ca * d, yl, sa * d), _pkQ, _pkS));
    const rs = PK.r1 + d; PK.strip.setMatrixAt(i, _pkM.compose(_pkV.set(ca * (rs - .01), .062 + yl, sa * (rs - .01)), _pkQ, _pkS));
    const al = .1 + o * PK.out * .95, am = PK.r0 + al / 2 - .05; PK.arm.setMatrixAt(i, _pkM.compose(_pkV.set(ca * am, .005, sa * am), _pkQ, _pkS.set(al / .5, 1, 1))); _pkS.set(1, 1, 1);   /* (telescoping: its length follows the slide) */
    // pillars: hinged at the ring's outer edge, lying flat (pointing in) at 0, upright at 1; tall on even, short on odd; staggered
    const tall = i % 2 === 0, Hh = tall ? .72 : .38, pi = Math.min(1.2, Math.max(0, p * 1.25 - (i % 2) * .25)), up = pkBack(pi) * Math.PI / 2, hr = PK.r1 + PK.out * Math.min(1, o) - .14;
    const q = _pkQ.setFromAxisAngle(_pkY, -a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2 - up));   /* (the hinge: about the tangent; flat = lying along the radius, inward) */
    const base = _pkV.set(ca * hr, .17 + yl, sa * hr); _pkS.set(1, Hh, 1); PK.pil.setMatrixAt(i, _pkM.compose(base, q, _pkS));
    const off = new THREE.Vector3(.061, 0, 0).applyQuaternion(q); PK.slot.setMatrixAt(i, _pkM.compose(base.clone().add(off), q, _pkS.set(1, Hh * .8, 1)));
    const tip = new THREE.Vector3(0, Hh, 0).applyQuaternion(q); _pkS.set(1, 1, 1); PK.cap.setMatrixAt(i, _pkM.compose(base.clone().add(tip), q, _pkS));
    const vis = p > 0 || o > .7; if (!vis) { PK.pil.setMatrixAt(i, _pkM.makeScale(0, 0, 0)); PK.slot.setMatrixAt(i, _pkM.makeScale(0, 0, 0)); PK.cap.setMatrixAt(i, _pkM.makeScale(0, 0, 0)); }   /* (stowed under the rim while it is shut) */ }
  for (const m of [PK.seg, PK.strip, PK.arm, PK.pil, PK.slot, PK.cap]) m.instanceMatrix.needsUpdate = true;
  PK.ringMat.opacity = Math.min(1, lk) * .95 + Math.min(1, o) * .15; PK.floor.scale.setScalar(.35 + .65 * Math.min(1, o)); PK.floor.visible = o > .02; PK.rings.scale.setScalar(.25 + .75 * Math.min(1, o)); PK.rings.visible = o > .02;
  PK.holo.forEach((m, k) => { m.material.uniforms.uA.value = Math.max(0, Math.min(1, ho * 1.4 - k * .4)); m.position.y = 1.05 + k * .32 + (1 - pkSm(ho)) * -.3; m.visible = ho > .01; });
  PK.beam.material.uniforms.uA.value = bm; PK.beam.scale.set(1, Math.max(.001, pkSm(bm)), 1); PK.beam.visible = bm > .01; PK.pool.material.opacity = Math.min(1, lk * .35 + bm * .65); PK.pool.visible = PK.pool.material.opacity > .01; }
function pkClick(k, p0, p1) { try { sfxSet('clang', k, p0, p1); } catch (e) {} }
// the timeline: a list of [name, dur, fn(u)] rebuilt from PK.T x speed
function pkPlan() { const T = PK.T, s = 1 / Math.max(.25, PK.speed), L = [];
  const st = (n, fn, snd) => L.push({ n, d: T[n] * s, fn, snd }); const V = PK.v = { sp: 0, o: 0, lk: 0, p: 0, ho: 0, bm: 0, rob: -1, sink: 0 };
  st('throw', u => { const P = PK.from, Q = PK.at; PK.g.position.set(P.x + (Q.x - P.x) * u, P.y + (Q.y - P.y) * u + Math.sin(u * Math.PI) * 1.4, P.z + (Q.z - P.z) * u); PK.g.rotation.set(0, u * 9, 0); });
  st('split', u => { V.sp = pkBack(u); PK.g.position.y = PK.at.y + Math.max(0, Math.sin(Math.min(1, u * 2.5) * Math.PI)) * .06; }, [.32, .7, .8]);
  st('slide', u => { V.o = pkBack(u); V.sp = 1; }, [.28, 1.1, 1.25]);
  st('lock', u => { V.lk = pkBack(u); }, [.4, .55, .65]);
  st('pillars', u => { V.p = u; }, [.26, 1.4, 1.6]);
  st('holo', u => { V.ho = pkSm(u); }, [.12, 1.9, 2.1]);
  st('beam', u => { V.bm = pkSm(u); }, [.18, .8, .9]);
  st('robot', u => { V.rob = pkSm(u); });
  st('hold', u => {});
  st('beamOff', u => { V.bm = 1 - pkSm(u); V.ho = 1 - pkSm(u); });
  st('pillarsDn', u => { V.p = 1 - u; }, [.22, 1.2, 1.4]);
  st('slideIn', u => { V.o = 1 - pkBack(u); V.lk = 1 - pkSm(u); }, [.3, .9, 1]);
  st('close', u => { V.sp = 1 - pkSm(u); }, [.38, .6, .7]);
  st('sink', u => { V.sink = pkSm(u); });
  st('rest', u => {}); PK.stages = L; }
/* where it lands: the collider floor, raised to any visible surface above it (walkway tiles etc. that have no collider) — one ray per throw */
const _pkRay = new THREE.Raycaster();
function pkGround(x, z, top) { const y0 = floorBelow(x, z, top); let y = y0; try { _pkRay.camera = camera; const hits = [], dn = new THREE.Vector3(0, -1, 0);
    for (const [dx, dz] of [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]]) { _pkRay.set(new THREE.Vector3(x + dx, top + .5, z + dz), dn); _pkRay.far = top + .5 - y0 + .05;   /* (5 rays: one alone can drop down a tile seam) */
      const walk = o => { if (!o.visible || o === PK.g || o === model || (typeof HB !== 'undefined' && o === HB.g)) return; const m = o.isMesh && [].concat(o.material)[0]; if (m && !m.transparent && !o.isSkinnedMesh) { try { o.raycast(_pkRay, hits); } catch (e) {} } for (const c of o.children) walk(c); };
      walk(scene); }
    for (const h of hits) { if (!h.face || h.point.y > top) continue; const ny = h.face.normal.clone().transformDirection(h.object.matrixWorld).y; if (ny > .6 && h.point.y - y0 < .8) y = Math.max(y, h.point.y); } } catch (e) {} return y; }
function pkStart() { const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let ax = P.pos.x + fx * 3.2, az = P.pos.z + fz * 3.2;
  for (const r of [3.2, 2.4, 1.6, 1]) { ax = P.pos.x + fx * r; az = P.pos.z + fz * r; if (!wSolid(_pkV.set(ax, P.pos.y + .6, az)) && !wSolid(_pkV.set(ax, P.pos.y + 1.6, az))) break; }   /* (a clear spot ahead: never into a wall) */
  PK.from = new THREE.Vector3(P.pos.x + fx * .4, P.pos.y + 1.3, P.pos.z + fz * .4); PK.at = new THREE.Vector3(ax, pkGround(ax, az, P.pos.y + 2), az); PK.yaw = Math.atan2(P.pos.x - ax, P.pos.z - az);
  pkPlan(); PK.si = 0; PK.st = PK.stages[0].n; PK.u = 0; PK.g.visible = true; PK.cycles = (PK.cycles || 0) + 1; PK.played = []; }
/* (Dec 9) THE SUMMON (05w's HUD button): PK.play = ONE real run -- she throws it, it unfolds, he rises out of the beam and is RELEASED to follow her as
   the beam goes (HB.sum), the puck folds + sinks, done. Built + pre-warmed at spawn (PK.pre) so the first press never hitches. */
function pkSummon() { if (PK.play || !PK.built) return false; PK.play = true; PK.released = false; PK.stages = []; PK.si = 0; return true; }
function pkTick(dt) { if (!PK.on && !PK.play) { if (!PK.built && PK.pre && !selecting && player && model) { pkBuild(); return; } if (PK.g) PK.g.visible = false; if (PK.ownBot && typeof HB !== 'undefined') { HB.ext = null; HB.flick = 0; PK.ownBot = false; } return; } if (selecting || !player || !model) return;
  if (!PK.built) { pkBuild(); return; } if (!PK.stages.length || PK.si >= PK.stages.length) { if (PK.play && PK.stages.length) { PK.play = false; PK.stages = []; PK.g.visible = false; if (typeof hbSumUI === 'function') hbSumUI(); return; } pkStart(); }
  if (PK.play && PK.stages[PK.si].n === 'rest') { PK.play = false; PK.stages = []; PK.g.visible = false; if (typeof hbSumUI === 'function') hbSumUI(); return; }   /* (one run: no rest, no loop) */
  const S = PK.stages[PK.si]; PK.u += dt / S.d; const u = Math.min(1, PK.u); if (!PK.played.includes(PK.si)) { PK.played.push(PK.si); if (S.snd) pkClick(...S.snd); if (S.n === 'split') pkClick(.36, .5, .55); PK.log.push(S.n); if (PK.log.length > 20) PK.log.shift(); }
  S.fn(u); PK.st = S.n; if (PK.hold) PK.u = PK.hold.u; else if (PK.u >= 1) { PK.si++; PK.u = 0; }
  const V = PK.v; if (S.n !== 'throw') { PK.g.position.x = PK.at.x; PK.g.position.z = PK.at.z; if (S.n !== 'split') PK.g.position.y = PK.at.y - V.sink * .3; PK.g.rotation.set(0, PK.yaw, 0); }
  pkPose(V.sp, V.o, V.lk, V.p, V.ho, V.bm); PK.g.visible = !(S.n === 'rest' || (S.n === 'sink' && V.sink > .98));
  const t = (PK.tt = (PK.tt || 0) + dt); PK.beam.material.uniforms.uT.value = t; PK.holo.forEach((m, k) => { m.rotation.y = t * (k ? -1.2 : .8); m.material.uniforms.uT.value = t; }); PK.tri.material.color.setRGB(.5 + V.lk * .3, 2.2, 2.6);
  // the robot: out of the beam column (05w HB.ext), then hovering on; gone for the next cycle
  if (PK.play && !PK.released && PK.si > PK.stages.findIndex(q => q.n === 'hold')) { PK.released = true; PK.ownBot = false; if (typeof HB !== 'undefined') { HB.flick = 0; hbSummoned(HB.ext ? HB.ext.home : null); HB.ext = null; } }   /* (released: he follows her from here) */
  if (typeof HB !== 'undefined' && !(PK.play && PK.released)) { PK.ownBot = true; const r = V.rob, home = _pkV.set(PK.at.x, PK.at.y + HB.hover, PK.at.z); if (!HB.ext) HB.ext = { home: new THREE.Vector3(), dy: 0, vis: false, yaw: 0 };
    HB.ext.home.copy(home); HB.ext.yaw = PK.yaw; HB.ext.vis = r >= 0; HB.ext.dy = r < 0 ? 0 : -(1 - r) * (HB.hover + .2); HB.flick = r >= 0 && r < 1 ? (1 - r) * 3 * (Math.sin(t * 40) > 0 ? 1 : .4) : 0;   /* (a materialise flicker as it rises) */
    if (S.n === 'rest' && u > .9) HB.ext.vis = false; } }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SUMMON PUCK (DEV LOOP): ' + (PK.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PK.on = !PK.on; try { localStorage.setItem('santa.pkdev', PK.on ? '1' : '0'); } catch (er) {} PK.stages = []; l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('SUMMON PUCK SPEED (x the stage times)', () => PK.speed, v => { PK.speed = v; try { localStorage.setItem('santa.pkspeed', v); } catch (e) {} }, .1, .3, 3, v => 'x' + (+v).toFixed(1)); }, 0);
/* debug: every stage before `name` played to its end, then `name` held at u (frames for the strip) */
function pkSeek(name, u) { if (!PK.built) return false; pkStart(); const k = PK.stages.findIndex(S => S.n === name); if (k < 0) return false; for (let i = 0; i < k; i++) { PK.stages[i].fn(1); PK.played.push(i); } PK.si = k; PK.u = u; PK.hold = { u }; return true; }
setTimeout(() => { if (window.JAX) window.JAX.pk = { seek: pkSeek, run: () => { PK.hold = null; }, PK, info: () => ({ on: PK.on, st: PK.st, u: +(PK.u || 0).toFixed(2), cyc: PK.cycles, warm: PK.warm, unfold: +['split', 'slide', 'lock', 'pillars', 'holo', 'beam', 'robot'].reduce((a, n) => a + PK.T[n], 0).toFixed(2) / PK.speed, log: PK.log.slice(-6) }) }; }, 0);
