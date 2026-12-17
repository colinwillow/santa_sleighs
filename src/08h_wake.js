// ---------------------------------------------------------------- (1932) SELECT WAKE (Colin: "make the select set TRANSFORM INTO the hub when you press
// the final button, so it reads as the same place waking up"). The select screen itself stays calm; on JACK IN (~1.9 s, over her robot shot):
//  * a STEPPER-MOTOR / conveyor sound (synth: a chopped square through a resonant low-pass, the steps speeding up, a band-passed rumble under it) and the
//    title's low RIG RISES toward the hub's taller ceiling (08e's shared uLift: the chamber's own vertex shaders lift everything above the deck inside the
//    ring; the four arm mounts ride it; 0 = the hub / every other page);
//  * the SCREEN DEN behind the set (the hub's backdrop idea, 05za conBackdropDen: stacked monitors + big tilted screens, hub palette) is ALREADY THERE, dark
//    (the chamber's own kit + material: no new program for the bodies), and the screens CLICK ON one by one: a CRT line that opens, a flash, a blip each;
//  * the four ROBOT ARMS swing up + out of the way (05r arm.play reach), the deck IRIS starts opening (05r IRIS apT) with its light, the chamber's glow and
//    the floor SIGIL (08g) charge;
//  * then the jack-in goes on (navGo to the hub). Draws: +2 (bodies on the chamber's material, screens one shader). Perf TITLE: SELECT WAKE: ON / OFF.
const WAKE = { on: (() => { try { return localStorage.getItem('santa.selWake') !== 'OFF'; } catch (e) { return true; } })(), g: null, host: null, U: { uW: { value: -100 }, uT: { value: 0 } },
  t0: 0, dur: 1.9, LIFT: 2.0, ons: [], blipI: 0, arms: false, iris: false, anc: null, log: [], noise: null };
function wakeBuild() { const L = [], S = [], rng = chbRng(1932), pal = [0x3fe8ff, 0x3fe8ff, 0xff3fb8, 0xffa63a, 0x46ff7a, 0xb48cff], ons = [];
  const mon = (x, y, z, w, h, d, ry, rx, k) => { const b = chbBox(w, h, d, { s: CHT.GUN, f: CHT.DGREY }, [.04, .04, .05]); chbAt(b, x, y + h / 2, z, ry, rx); L.push(b);
    const sw = w * .86, sh = h * .8, g = new THREE.PlaneGeometry(sw, sh); g.translate(0, 0, d / 2 + .012); chbAt(g, x, y + h / 2, z, ry, rx);
    const n = g.attributes.position.count, c = new THREE.Color(pal[Math.floor(rng() * pal.length)]).convertSRGBToLinear(), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3);
    const on = .2 + Math.min(1.25, Math.hypot(x * .7, (y - 3) * .9, 0) * .16) + rng() * .35; ons.push(on);   /* the middle wakes first, then outward, jittered */
    g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(rng() * 10), 1));
    g.setAttribute('aOn', new THREE.BufferAttribute(new Float32Array(n).fill(on), 1)); S.push(g); };
  // the back stack (chamber-local z ~ -7.6, behind the pipes), columns across, up to ~8.6 m; rack posts + shelf rails
  for (let x = -6.6; x < 6.6;) { const cw = 1.05 + rng() * .9, cx = x + cw / 2; let y = .2 + rng() * .3;
    while (y < 8.2) { const h = .7 + rng() * .65; mon(cx + (rng() - .5) * .1, y, -7.6 + rng() * .25, cw * (.84 + rng() * .12), h, .45, (rng() - .5) * .16, (rng() - .5) * .08, Math.floor(rng() * 4)); y += h + .05 + rng() * .08; }
    const p = chbBox(.07, 8.8, .07, CHT.GUN, CHGL.off); chbAt(p, x + .01, 4.4, -7.2); L.push(p); x += cw + .04; }
  for (const y of [2.3, 4.7, 7.0]) { const r = chbBox(13.4, .07, .4, CHT.GUN, CHGL.off); chbAt(r, 0, y, -7.35); L.push(r); }
  // a mid layer of big screens leaning in (hub: two of them hero cards; here the radar kind)
  for (const [x, y, w, h] of [[-2.2, 4.5, 1.7, 1.05], [2.3, 4.8, 1.8, 1.1], [-1.0, 6.2, 1.5, .9], [1.15, 6.5, 1.5, .9], [-4.2, 3.0, 1.6, 1.0], [4.3, 3.2, 1.6, 1.0]]) mon(x, y, -6.1 + rng() * .3, w, h, .6, -x * .05, (y - 3.4) * .05, 3);
  const bodies = new THREE.Mesh(mergeGeometries(L), CHB.mats.hard); bodies.name = 'wake.bodies';
  const mat = new THREE.ShaderMaterial({ uniforms: WAKE.U, toneMapped: false,
    vertexShader: 'attribute vec3 aC; attribute float aK; attribute float aS; attribute float aOn; varying vec2 vU; varying vec3 vC; varying float vK; varying float vS; varying float vOn; void main() { vU = uv; vC = aC; vK = aK; vS = aS; vOn = aOn; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uW; uniform float uT; varying vec2 vU; varying vec3 vC; varying float vK; varying float vS; varying float vOn;
      float h1(float x) { return fract(sin(x * 127.1 + vS * 31.7) * 43758.5453); }
      void main() { vec2 u = vU; float t = uW - vOn, tt = uT + vS * 10.;
        vec3 off = vec3(.010, .011, .016) + vec3(.012, .014, .022) * smoothstep(.9, .1, u.y) * smoothstep(.35, .0, abs(u.x - .3 - u.y * .2));   /* dark glass, a faint sheen */
        if (t <= 0.) { gl_FragColor = vec4(off, 1.); return; }
        float open = clamp(t / .11, 0., 1.), line = step(abs(u.y - .5), .5 * open + .006);   /* the CRT: a bright line that opens to the full face */
        float on = (t < .05 ? 1. : t < .09 ? .15 : t < .13 ? .8 : t < .16 ? .25 : 1.) * line;   /* the power-on flicker */
        float c = 0.;
        if (vK < .5) { vec2 q = vec2(u.x, u.y + tt * .12); float row = floor(q.y * 14.); c = step(u.x, .08 + .8 * h1(row + floor(tt * 1.5) * 13.)) * step(.4, fract(q.y * 14.)) * (.55 + .45 * h1(row * 3.1)); }   /* code */
        else if (vK < 1.5) { float y = .5 + .28 * sin(u.x * 9. + tt * 2.) * sin(u.x * 3.1 - tt * .7); c = smoothstep(.035, 0., abs(u.y - y)) + .22 * (step(.96, fract(u.x * 8.)) + step(.94, fract(u.y * 5.))); }   /* a graph */
        else if (vK < 2.5) { float col = floor(u.x * 12.), hg = .15 + .75 * abs(sin(tt * 2.6 + col * 1.7)) * (.5 + .5 * h1(col + floor(tt * 5.))); c = step(u.y, hg) * step(.22, fract(u.x * 12.)) * (.6 + .4 * step(.5, fract(u.y * 16.))); }   /* bars */
        else { vec2 q = u - .5; q.x *= 1.6; float r = length(q), a = atan(q.y, q.x); c = smoothstep(.012, 0., abs(fract(r * 6.) - .5) * .17) * step(r, .48) * .6 + smoothstep(.3, 0., mod(a - tt * 1.7, 6.2832)) * step(r, .45) + smoothstep(.04, 0., r - .05) * 0.; }   /* radar */
        vec3 col = vC * (.12 + c * .85) * (.8 + .2 * sin(u.y * 240.)) * (1. - .55 * pow(length(u - .5) * 1.25, 3.));   /* + scanlines, vignette */
        col += vC * exp(-t * 9.) * 1.4 * line + vec3(1.) * step(abs(u.y - .5), .012) * step(t, .11) * 1.5;   /* the flash + the white line */
        gl_FragColor = vec4(mix(off, col, on), 1.); }` });
  const scr = new THREE.Mesh(mergeGeometries(S), mat); scr.name = 'wake.screens';
  const g = new THREE.Group(); g.name = 'wake'; g.add(bodies, scr); for (const m of [bodies, scr]) { m.geometry.computeBoundingSphere(); m.frustumCulled = true; }
  WAKE.ons = ons.sort((a, b) => a - b); WAKE.g = g; return g; }
// ---- the sound: a stepper motor winding up + a conveyor rumble; a blip per screen as it clicks on
function wakeNoise() { if (WAKE.noise) return WAKE.noise; const n = AC.sampleRate, b = AC.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return WAKE.noise = b; }
function wakeSnd() { try { if (!AC || (typeof IMPMUTE !== 'undefined' && IMPMUTE)) return; const t0 = AC.currentTime, out = OUT(), T = WAKE.dur - .15;
    const o = AC.createOscillator(), lp = AC.createBiquadFilter(), am = AC.createGain(), g = AC.createGain(); o.type = 'square'; o.frequency.setValueAtTime(48, t0); o.frequency.linearRampToValueAtTime(92, t0 + T);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, t0); lp.frequency.linearRampToValueAtTime(900, t0 + T); lp.Q.value = 6; am.gain.value = .2;
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.14, t0 + .06); g.gain.setValueAtTime(.14, t0 + T - .2); g.gain.exponentialRampToValueAtTime(.0001, t0 + T + .15);
    for (let t = t0; t < t0 + T;) { am.gain.setValueAtTime(1, t); am.gain.setTargetAtTime(.18, t + .004, .018); t += 1 / (7 + 11 * (t - t0) / T); }   /* the steps, 7 -> 18 a second */
    o.connect(lp); lp.connect(am); am.connect(g); g.connect(out); o.start(t0); o.stop(t0 + T + .2);
    const ns = AC.createBufferSource(), bp = AC.createBiquadFilter(), ng = AC.createGain(); ns.buffer = wakeNoise(); ns.loop = true; bp.type = 'bandpass'; bp.frequency.setValueAtTime(140, t0); bp.frequency.linearRampToValueAtTime(260, t0 + T); bp.Q.value = 1.4;
    ng.gain.setValueAtTime(.0001, t0); ng.gain.exponentialRampToValueAtTime(.22, t0 + .25); ng.gain.setValueAtTime(.22, t0 + T - .25); ng.gain.exponentialRampToValueAtTime(.0001, t0 + T + .1);
    ns.connect(bp); bp.connect(ng); ng.connect(out); ns.start(t0); ns.stop(t0 + T + .15);
    sfxSet('clang', .22, .45, .5); } catch (e) {} }
function wakeBlip(i) { try { if (!AC || (typeof IMPMUTE !== 'undefined' && IMPMUTE)) return; const t = AC.currentTime, f = 900 + (i * 397) % 1400, o = AC.createOscillator(), g = AC.createGain(); o.type = i % 3 ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .07); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.045, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
    o.connect(g); g.connect(OUT()); o.start(t); o.stop(t + .11); } catch (e) {} }
// ---- go: on the press; wakeAfter(fn) runs fn once the wake has played (a skip still waits for most of it)
function wakeGo() { if (!WAKE.on || !selecting || !WAKE.g || !WAKE.g.parent || WAKE.t0) return false; WAKE.t0 = performance.now(); WAKE.blipI = 0; WAKE.arms = WAKE.iris = false; WAKE.log = [{ ev: 'go' }]; wakeSnd(); return true; }
function wakeAfter(fn) { const left = WAKE.t0 ? WAKE.dur - (performance.now() - WAKE.t0) / 1000 : 0; if (left > .02) setTimeout(fn, left * 1000); else fn(); }
const _wkV = new THREE.Vector3();
function wakeTick() { const host = typeof CHB !== 'undefined' && CHB.live && CHB.g && CHB.g.visible && CHB.view !== 'KIT' ? CHB.g : null;
  if (!WAKE.on || !selecting || !host) { if (WAKE.g) WAKE.g.visible = false; return; }
  if (!WAKE.g) { if (!CHB.mats || typeof mergeGeometries !== 'function') return; try { wakeBuild(); } catch (e) { console.warn('[wake]', e); WAKE.on = false; return; } }
  if (WAKE.g.parent !== host) { host.add(WAKE.g); WAKE.anc = null; } WAKE.g.visible = true; WAKE.U.uT.value = (performance.now() / 1000) % 628.3185307;
  if (!WAKE.t0) return;
  const w = WAKE.fw != null ? WAKE.fw : (performance.now() - WAKE.t0) / 1000,   /* WAKE.fw: (debug) the wake's clock pinned */ ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  WAKE.U.uW.value = w;
  while (WAKE.blipI < WAKE.ons.length && WAKE.ons[WAKE.blipI] <= w) { if (WAKE.blipI < 16) wakeBlip(WAKE.blipI); WAKE.blipI++; }
  const rise = ss(.08, 1.45, w), lift = WAKE.LIFT * rise; if (CHB.U.uLift) CHB.U.uLift.value = lift;
  if (!WAKE.anc) { WAKE.anc = []; for (const n of ['L', 'R', 'BL', 'BR']) for (const p of ['chb.anchor.', 'chb.anchor.cable.']) { const a = host.getObjectByName(p + n); if (a) WAKE.anc.push([a, a.position.y]); } }
  for (const [a, y0] of WAKE.anc) a.position.y = y0 + lift;   /* the arm mounts + their hose ends ride the ring */
  if (!WAKE.arms && w > .12 && typeof ACH !== 'undefined') { WAKE.arms = true; ACH.work = false;   /* the arms swing up + out: each to a point above + outboard of its own mount, where the mount will be */
    for (const A of ACH.arms) { try { const m = A.root.parent; m.updateMatrixWorld(true); const p = m.localToWorld(_wkV.set(0, -.75, -.55)).clone(); p.y += WAKE.LIFT * host.getWorldScale(new THREE.Vector3()).y; A.steps.length = 0; A.cur = null; A.play([{ go: 'reach', p, t: .95, arc: .15 }]); } catch (e) {} } }
  if (!WAKE.iris && w > .45 && typeof ACH !== 'undefined' && ACH.iris) { WAKE.iris = true; ACH.iris.apT = .3; ACH.iris.lightT = .22; }   /* the deck iris starts opening, its light up the shaft */
  const ch = ss(.2, 1.6, w); if (CHB.U.uEm) CHB.U.uEm.value = .72 + .75 * ch; if (typeof SIGF !== 'undefined' && SIGF.K) { SIGF.pick = Math.max(SIGF.pick, ch); SIGF.K.k = 2.4 * (1 + .7 * ch); } }
(function wakeLoop() { requestAnimationFrame(wakeLoop); try { wakeTick(); } catch (e) { if (!WAKE.err) { WAKE.err = 1; console.warn('[wake]', e); } } })();
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SELECT WAKE: ' + (WAKE.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WAKE.on = !WAKE.on; try { localStorage.setItem('santa.selWake', WAKE.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b);
  if (window.JAX) JAX.wake = { WAKE, go: wakeGo }; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => { let off = false; try { off = localStorage.getItem('santa.splash') === 'OFF'; } catch (e) {} b.textContent = 'SPLASH: ' + (off ? 'OFF' : 'ON (the MAJIA sting, once per launch)'); }; l();   /* (2028) splash.js */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); let off = false; try { off = localStorage.getItem('santa.splash') === 'OFF'; localStorage.setItem('santa.splash', off ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b);
  const n = document.createElement('button'); n.textContent = 'SPLASH NOW (replay the MAJIA sting)'; n.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { window.majiaPlay && window.majiaPlay(); } catch (er) {} }); perfRow('TITLE', n); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), cur = () => { try { return localStorage.getItem('santa.splashStyle') === 'SIMPLE' ? 'SIMPLE' : 'SCENE'; } catch (e) { return 'SCENE'; } }, l = () => b.textContent = 'SPLASH STYLE: ' + (cur() === 'SCENE' ? 'SCENE (the arms draw the mark)' : 'SIMPLE (the mark fades in on black)'); l();   /* (2061) splash.js */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.splashStyle', cur() === 'SCENE' ? 'SIMPLE' : 'SCENE'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
/* (2084) SPLASH TUNE: the force field's four big knobs (localStorage santa.splTune; read by the live scene, index.html?splashscene=1, and by tools/splash_render.mjs
   renders -- the shipped clip is pre-rendered, so a change shows there after a re-render) */
setTimeout(() => { if (typeof perfRow !== 'function') return; const get = () => { try { return JSON.parse(localStorage.getItem('santa.splTune') || '{}') || {}; } catch (e) { return {}; } }, V = [.5, .75, 1, 1.25, 1.5, 2];
  for (const [k, nm] of [['curl', 'CURL NOISE'], ['vortex', 'VORTEX'], ['cohesion', 'COHESION (flocks)'], ['stagger', 'PULL STAGGER']]) { const b = document.createElement('button'), l = () => b.textContent = 'SPLASH ' + nm + ': x' + (get()[k] ?? 1); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const T = get(), c = T[k] ?? 1; T[k] = V[(V.indexOf(c) + 1) % V.length]; try { localStorage.setItem('santa.splTune', JSON.stringify(T)); } catch (er) {} l(); }); perfRow('TITLE', b); } }, 0);
