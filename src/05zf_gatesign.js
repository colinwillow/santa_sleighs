// ---------------------------------------------------------------- THE JUMP GATE SIGN (Colin's art: images/ui/signs/jump_gate.webp, 1024 x 512 with alpha; the original in
// images/reference/signs/). A big neon sign ABOVE the portal ring, readable from the hub courtyard and from the title stage on jack-in, tilted a little down
// toward the player; ALIVE, not a sticker:
//   * a thin real BACKBOARD (dark riveted box behind the art's own board, 3 cm clear of it: the z-fight lesson), two BRACKETS + CABLES up to the ceiling rig;
//   * the neon TUBES glow: an emissive mask read off the art in the shader (the hot pink / cyan tube pixels: bright + saturated), driven past 1 so the look's
//     bloom takes it, with a mains HUM flicker; the half-dead 'A' of NOW BOARDING stutters off + on now and then (a small buzz-click when it does);
//   * a soft pink / cyan SPILL on the floor below (one additive decal, shaped, no ball);
//   * ARMED (a destination pad latched, CON.arm): the arrow PULSES down toward the portal in time with the gate flood and NOW BOARDING blinks brighter;
//   * a faint NEON BUZZ near it (synth: 120 Hz + harmonics, low-passed, by distance).
// Day + night: the art's own board is lit by the hall's level, the tubes by themselves. Cost: 3 draws (art, board + brackets + cables, spill), +2 programs.
// Perf HUB: JUMP GATE SIGN ON / OFF (santa.gateSign, live).
const GSIGN = { on: (() => { try { return localStorage.getItem('santa.gateSign') !== 'OFF'; } catch (e) { return true; } })(), g: null, W: 9.6, U: { uT: { value: 0 }, uArm: { value: 0 }, uA: { value: 1 }, uDay: { value: 0 }, uMap: { value: null } },
  aOff: 0, aNext: 4, hum: null, built: false };
function jgsBuild() { const c = CON.c, s = CON.s, G = new THREE.Group(); G.name = 'jump gate sign'; GSIGN.g = G;
  const gz = c.z - CONGATE.r * s, W = GSIGN.W, H = W / 2, cy = CONGATE.cy + CONGATE.ri + .35 - H / 3 + H * .5;   /* (Colin on 1941: "bring it DOWN more, fine if it covers the ring -- it is cyberpunk") a third of its height lower again: it sits over the ring top + the hole rim */
  /* (Colin on 1933: "drawn so high and obstructed by everything else") ON THE GATE'S FACE: its bottom edge just over the portal hole's top, 2.4 m in front of the
     ring (clear of it), so it sits UNDER the mega dest screen's line from the courtyard + the stage; tipped down ~7 deg */
  const P = new THREE.Group(); P.position.set(c.x, cy, gz + 2.0); P.rotation.x = .12; G.add(P);
  const tex = new THREE.TextureLoader().load('./images/ui/signs/jump_gate.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; GSIGN.U.uMap.value = tex;
  const art = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ uniforms: GSIGN.U, transparent: false, alphaTest: .5, side: THREE.FrontSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uMap; uniform float uT, uArm, uA, uDay; varying vec2 vUv;
      float h1(float n) { return fract(sin(n * 91.7) * 43758.5); }
      float box(vec2 p, vec4 r) { return step(r.x, p.x) * step(p.x, r.y) * step(r.z, p.y) * step(p.y, r.w); }
      void main() { vec4 t = texture2D(uMap, vUv); if (t.a < .5) discard; vec3 c = t.rgb; vec2 px = vec2(vUv.x * 1024., (1. - vUv.y) * 512.);
        float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-3);
        float pink = smoothstep(.55, .85, c.r) * smoothstep(.35, .6, c.b) * step(c.g, .55), cyan = smoothstep(.5, .8, c.g) * smoothstep(.5, .8, c.b) * step(c.r, .6);
        float tube = clamp((pink + cyan) * smoothstep(.45, .7, sat) * smoothstep(.55, .85, mx), 0., 1.);
        float hum = .93 + .05 * sin(uT * 120.) + .03 * step(.97, h1(floor(uT * 9.)));   /* the mains hum + a rare dip */
        float nb = box(px, vec4(175., 875., 280., 352.)), aL = box(px, vec4(535., 596., 280., 352.)), ar = box(px, vec4(430., 590., 352., 505.));
        float k = 2.6 * hum;
        k *= mix(1., uA, aL);   /* the half-dead A */
        k *= 1. + nb * uArm * (.35 + .65 * step(.5, fract(uT * 1.6)));   /* armed: NOW BOARDING blinks brighter */
        float ap = fract(uT * 1.25 - (px.y - 352.) / 153. * .9); k *= 1. + ar * uArm * 1.6 * smoothstep(.0, .25, ap) * (1. - smoothstep(.25, .6, ap));   /* armed: a pulse runs DOWN the arrow */
        vec3 lit = c * mix(.42, .85, uDay);   /* the board itself: the hall's level */
        gl_FragColor = vec4(lit * (1. - tube * .6) + c * tube * k, 1.); }` }));
  art.renderOrder = 2; P.add(art);
  /* the backboard (3 cm behind the art: no z-fight), brackets, two cables up to the ceiling rig -- in the hall material */
  const L = [], bx = (w, h, d, x, y, z, col, glow = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(rafAttr(g, col, glow)); };
  bx(W * .9, H * .62, .22, 0, .02 * H, -.14, 0x1e1a24); bx(W * .6, .18, .3, 0, H * .33, -.18, 0x2e2a34);
  for (const sd of [-1, 1]) { bx(.24, .24, 1.3, sd * W * .36, H * .2, -.85, 0x3a3644); bx(.5, .5, .1, sd * W * .36, H * .2, -1.5, 0x2a2630); bx(.06, .06, .06, sd * W * .36, H * .2, -.24, 0xff3fb8, 1.2); }
  const bg = mergeGeometries(L); L.forEach(q => q.dispose()); const board = new THREE.Mesh(bg, CON.hall.material); P.add(board);
  P.updateMatrixWorld(true); const CL = [];
  for (const sd of [-1, 1]) { const a = new THREE.Vector3(sd * W * .4, H * .3, -.2).applyMatrix4(P.matrixWorld), b = new THREE.Vector3(a.x + sd * .4, 28.3, a.z - .6), m = a.clone().lerp(b, .5).add(new THREE.Vector3(0, 0, -.15));
    CL.push(rafAttr(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b]), 10, .035, 5, false), 0x1c1a20)); CL.push(rafAttr(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a.clone().add(new THREE.Vector3(.12, 0, 0)), m.clone().add(new THREE.Vector3(.12, 0, 0)), b.clone().add(new THREE.Vector3(.12, 0, 0))]), 10, .02, 5, false), 0x3a2a40)); }
  const cg = mergeGeometries(CL); CL.forEach(q => q.dispose()); const cab = new THREE.Mesh(cg, CON.hall.material); G.add(cab);
  /* the SPILL: a soft pink-over-cyan decal on the floor in front of the gate, shaped like a pool spread from the sign (additive) */
  const sg = new THREE.PlaneGeometry(W * 1.25, 9).rotateX(-Math.PI / 2); sg.translate(c.x, .03, gz + 5.2);
  const spill = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: GSIGN.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT, uArm, uDay; varying vec2 vUv; void main() { vec2 p = vUv - .5; float f = pow(clamp(1. - length(p * vec2(1.6, 1.8)) * 1.6, 0., 1.), 1.6) * smoothstep(-.5, .2, p.y), hum = .95 + .05 * sin(uT * 120.);\n      vec3 col = mix(vec3(.25, .9, 1.), vec3(1., .25, .72), smoothstep(-.2, .35, p.y)); float k = f * (.16 + .1 * uArm * (.5 + .5 * sin(uT * 7.85))) * hum * (1. - .5 * uDay); gl_FragColor = vec4(col * k, k); }' }));
  spill.renderOrder = 3; spill.frustumCulled = false; G.add(spill);
  GSIGN.P = P; GSIGN.pos = new THREE.Vector3().setFromMatrixPosition(P.matrixWorld); G.visible = GSIGN.on; CON.g.add(G); GSIGN.built = true; }
/* the buzz: a quiet synth hum by distance (no sample needed), and a short buzz-click on the A's stutter */
function jgsHum(d) { try { if (typeof AC === 'undefined' || !AC || AC.state !== 'running') return; const H = GSIGN.hum || (GSIGN.hum = (() => { const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
      o1.type = 'sawtooth'; o1.frequency.value = 120; o2.type = 'square'; o2.frequency.value = 240.5; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(OUT()); o1.start(); o2.start(); return { g }; })());
    const v = GSIGN.on && CON.on && CON.st === 'hall' ? Math.max(0, 1 - d / 26) * .018 : 0; H.g.gain.setTargetAtTime(v, AC.currentTime, .25); } catch (e) {} }
function jgsClick(d) { try { if (typeof conTone !== 'function') return; const v = Math.max(0, 1 - d / 30); if (v < .05) return; conTone('square', 180, 90, .05, .05 * v, 2500); setTimeout(() => conTone('sawtooth', 120, 118, .07, .035 * v, 1200), 40); } catch (e) {} }
function jgsTick(dt) { if (!GSIGN.built) { if (CON.built && CON.hall && typeof CONGATE !== 'undefined') try { jgsBuild(); } catch (e) { GSIGN.built = true; console.warn('gate sign', e); } return; } if (!GSIGN.g) return;
  const U = GSIGN.U; U.uT.value += dt; const m = typeof TIME !== 'undefined' ? TIME.mode : 'DREAM'; U.uDay.value += ((m === 'DAY' ? 1 : m === 'EVENING' ? .45 : 0) - U.uDay.value) * Math.min(1, dt * 2);
  U.uArm.value += ((CON.arm ? 1 : 0) - U.uArm.value) * Math.min(1, dt * 5);
  const d = typeof player !== 'undefined' ? player.pos.distanceTo(GSIGN.pos) : 99;
  /* the A: mostly on; now and then a stutter (a few off / on flicks), a click with each drop */
  if (GSIGN.aOff > 0) { GSIGN.aOff -= dt; const was = U.uA.value; U.uA.value = Math.random() < .5 ? .05 : .8; if (was > .5 && U.uA.value < .5 && GSIGN.on) jgsClick(d); if (GSIGN.aOff <= 0) U.uA.value = 1; }
  else if ((GSIGN.aNext -= dt) <= 0) { GSIGN.aOff = .25 + Math.random() * .6; GSIGN.aNext = 3 + Math.random() * 7; }
  jgsHum(d); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (typeof CON !== 'undefined' && CON.on) jgsTick(Math.min(.1, dt || 0)); } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.gateSign = GSIGN; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'JUMP GATE SIGN: ' + (GSIGN.on ? 'ON (neon over the portal: glow, hum, the flickering A, armed pulse)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GSIGN.on = !GSIGN.on; if (GSIGN.g) GSIGN.g.visible = GSIGN.on; try { localStorage.setItem('santa.gateSign', GSIGN.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('HUB', b); }, 0);
