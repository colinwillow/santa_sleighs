// ================================================================ THE CRATE CINEMATIC (build 1011, Colin: "needs thorough work"; it's where the fun lives)
// A crate opening on the title stage, about 6 s, a tap skips ahead once the server has answered:
//   DROP     the crate falls onto the pad in front of CYAN (thud, dust ring, a small kick); the locker UI fades; the camera drops to a low 3/4 shot
//   BUILD    it hums and shakes harder and harder, its seams leaking white light; the stage dims; a riser climbs. A slow server = it HOLDS at the
//            peak shake (never a fake near-miss: nothing changes colour until the server's answer is in)
//   REVEAL   the seams flip to the RARITY colour all at once. Bigger tiers add more: VERY RARE a light column, IMPORT a camera push-in, EXOTIC a
//            slow-motion beat + a shockwave ring, BLACK MARKET a black-out + one heartbeat first. A stinger chord per tier, pitched up by rarity
//   BURST    the lid blows off, shards fly, sparks in the rarity colour, a colour flash, haptic
//   EQUIP    a shard-comet flies from the crate to where the item goes on her (head / back / feet / hand / body), a ring pulses there and she is
//            wearing it; the camera arcs round her and the turntable spins her once; the name card slams in at the bottom
// No glow balls, no CSS filters: geometry, sparks and plain gradient overlays. Portrait + landscape: every shot is framed from her own height.
// Tunables: perf panel > COSMETICS (CINE LENGTH / SHAKE / CAMERA MOVES / TAP TO SKIP) + a TEST button per rarity (offline, fake result).
const CINE = { on: false, O: null, t: 0, ph: 'off', k: 0, cp: new THREE.Vector3(), cl: new THREE.Vector3(), g: null, el: null, key: 'santa.cine',
  tune: { len: 1, shake: 1, cam: 1, skip: 1 } };
try { Object.assign(CINE.tune, JSON.parse(localStorage.getItem(CINE.key) || '{}')); } catch (e) {}
const CINE_TIER = { stock: 0, common: 0, rare: 1, 'very rare': 2, import: 3, exotic: 4, 'black market': 5 };
const CINE_REV = [.55, .6, .8, 1.05, 1.45, 1.95]; // reveal length per tier (s, before LENGTH)
const _ciP = new THREE.Vector3(), _ciL = new THREE.Vector3(), _ciQ = new THREE.Vector3(), _ciS = new THREE.Vector3(), _ciA = new THREE.Vector3(), _ciB = new THREE.Vector3(), _ciC = new THREE.Vector3(), _ciF = new THREE.Vector3(), _ciR = new THREE.Vector3(), _ciUp = new THREE.Vector3(0, 1, 0), _ciCol = new THREE.Color();
const cineE = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// ---------------------------------------------------------------- the crate (built once, reused)
function cineCrate() { if (CINE.g) return CINE.g; const g = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x17131f, roughness: .32, metalness: .85 }), plate = new THREE.MeshStandardMaterial({ color: 0x2a2436, roughness: .45, metalness: .7 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), seam = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 1 });
  const box = (w, h, d, m, x, y, z, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  box(.5, .34, .5, dark, 0, .17, 0, body); // the body
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.06, .36, .06, plate, x * .25, .18, z * .25, body); // corner posts
  for (const s of [-1, 1]) { box(.42, .2, .012, plate, 0, .17, s * .254, body); box(.012, .2, .42, plate, s * .254, .17, 0, body); } // face plates
  const seams = []; for (const s of [-1, 1]) { seams.push(box(.44, .022, .016, seam, 0, .17, s * .262, body), box(.016, .022, .44, seam, s * .262, .17, 0, body)); } // the glowing seams round the middle
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) seams.push(box(.014, .3, .014, seam, x * .222, .17, z * .262, body), box(.014, .3, .014, seam, x * .262, .17, z * .222, body)); // corner light lines
  box(.54, .07, .54, dark, 0, .035, 0, lid); box(.3, .03, .3, plate, 0, .085, 0, lid); seams.push(box(.56, .016, .56, seam, 0, -.004, 0, lid)); // the lid + its seam
  const core = box(.12, .012, .12, glow, 0, .101, 0, lid); seams.push(core);
  lid.position.y = .345; g.add(body, lid);
  // the dust ring + the shockwave ring + the light column (flat geometry, additive)
  const add = (geo, c) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; return m; };
  const dust = add(new THREE.RingGeometry(.6, 1, 40), 0x9a8fb0); dust.rotation.x = -Math.PI / 2; const shock = add(new THREE.RingGeometry(.86, 1, 56), 0xffffff); shock.rotation.x = -Math.PI / 2;
  const col = add(new THREE.CylinderGeometry(.11, .17, 1, 24, 1, true), 0xffffff); col.position.y = .5;
  const ring = add(new THREE.RingGeometry(.8, 1, 40), 0xffffff); // the socket pulse (faces the camera)
  const comet = new THREE.Mesh(new THREE.OctahedronGeometry(.05, 0), glow.clone()); comet.visible = false;
  const shards = []; for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(rand(.05, .12), rand(.03, .08), rand(.01, .03)), i % 3 ? dark : plate); s.visible = false; shards.push({ m: s, v: new THREE.Vector3(), w: new THREE.Vector3() }); }
  const root = new THREE.Group(); root.add(g, dust, shock, col, ring, comet); for (const s of shards) root.add(s.m); root.visible = false;
  if (typeof accStencil === 'function') accStencil(root); /* counts as HER for the x-ray: her see-through ghost never shows through the crate (07d) */
  CINE.g = { root, g, body, lid, seams, core, dust, shock, col, ring, comet, shards }; return CINE.g; }

// ---------------------------------------------------------------- the overlays (dim + colour flash; plain gradients) and the tap-to-skip layer
function cineEl() { if (CINE.el) return CINE.el; const st = document.createElement('style'); st.textContent = `
#locker .lkcine { position: absolute; inset: 0; pointer-events: none; display: none; }
#locker.cine .lkcine { display: block; pointer-events: auto; }
#locker .lkcine i { position: absolute; inset: 0; opacity: 0; }
#locker .lkcine .dim { background: radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 0%, rgba(2,0,8,.55) 55%, rgba(0,0,4,.92) 100%); }
#locker .lkcine .blk { background: #000; }
#locker .lkcine .fl { background: radial-gradient(circle at 50% 58%, var(--cc, #fff) 0%, color-mix(in srgb, var(--cc, #fff) 45%, transparent) 30%, transparent 70%); mix-blend-mode: screen; }
#locker .lkcine .tier { position: absolute; left: 0; right: 0; top: 16%; text-align: center; font: 900 italic 30px/1 system-ui, sans-serif; letter-spacing: .12em; color: var(--cc, #fff); opacity: 0;
  text-shadow: 0 0 18px color-mix(in srgb, var(--cc, #fff) 70%, transparent), 0 2px 0 #000; transform: scale(.6); }
#locker .lkcine .tier.on { animation: ciTier 1.6s cubic-bezier(.2,1.5,.4,1) forwards; }
@keyframes ciTier { 0% { opacity: 0; transform: scale(1.8); letter-spacing: .5em; } 18% { opacity: 1; transform: scale(1); letter-spacing: .12em; } 80% { opacity: 1; } 100% { opacity: 0; transform: scale(1.04); } }
#locker .lkcine .skip { position: absolute; right: max(14px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); font: 800 10px/1 system-ui, sans-serif; letter-spacing: .2em; color: rgba(255,255,255,.45); }
#locker.cine > *:not(.lkcine):not(.lkcard):not(.lkdrag) { opacity: 0 !important; pointer-events: none !important; transition: opacity .3s; }
#locker.cine .lkcard { top: auto; bottom: max(9%, calc(env(safe-area-inset-bottom) + 24px)); transform: translate(-50%, 0); z-index: 3; }
#locker.cine .lkcard.on { animation: ciCard .42s cubic-bezier(.2,1.7,.4,1); }
@keyframes ciCard { 0% { opacity: 0; transform: translate(-50%, 60px) scale(1.25); } 100% { opacity: 1; transform: translate(-50%, 0) scale(1); } }
@media (orientation: landscape) { #locker.cine .lkcard { bottom: max(6%, calc(env(safe-area-inset-bottom) + 14px)); } #locker .lkcine .tier { top: 10%; font-size: 26px; } }
`; document.head.appendChild(st);
  const E = document.createElement('div'); E.className = 'lkcine'; E.innerHTML = '<i class="dim"></i><i class="blk"></i><i class="fl"></i><div class="tier"></div><div class="skip">TAP TO SKIP</div>';
  E.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cineSkip(); });
  CINE.el = { root: E, dim: E.querySelector('.dim'), blk: E.querySelector('.blk'), fl: E.querySelector('.fl'), tier: E.querySelector('.tier'), skip: E.querySelector('.skip') }; return CINE.el; }

// ---------------------------------------------------------------- the sound (WebAudio, built on the spot: riser, thud, stinger, heartbeat, crack, sparkle, chime)
const CSND = { nb: null };
function cineAC() { try { const ac = audio(); return ac && ac.state === 'running' ? ac : null; } catch (e) { return null; } }
function cineNoise(ac) { if (CSND.nb) return CSND.nb; const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return CSND.nb = b; }
function cineOsc(ac, type, f0, f1, t0, dur, vol, out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + .05); return o; }
function cineNz(ac, t0, dur, vol, f, q, type, out) { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = cineNoise(ac); s.loop = true; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q || 1;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t0); s.stop(t0 + dur + .05); return fl; }
function cineSnd(kind, a) { const ac = cineAC(); if (!ac) return; let out; try { out = OUT(); } catch (e) { return; } const t = ac.currentTime;
  if (kind === 'thud') { cineOsc(ac, 'sine', 110, 38, t, .32, .7, out); cineNz(ac, t, .12, .35, 900, .7, 'lowpass', out); cineOsc(ac, 'square', 1800, 1200, t, .03, .05, out); }
  else if (kind === 'riser') { const d = a || 2; // a saw sweep through a closing-then-opening filter, a noise wash under it, a tremolo that speeds up
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(330, t + d);
    f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + d); f.Q.value = 6; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + d * .9); g.gain.exponentialRampToValueAtTime(0.0001, t + d + .25);
    lfo.frequency.setValueAtTime(5, t); lfo.frequency.exponentialRampToValueAtTime(22, t + d); lg.gain.value = .06; lfo.connect(lg); lg.connect(g.gain); o.connect(f); f.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + d + .3); lfo.stop(t + d + .3);
    const nf = cineNz(ac, t, d + .2, .08, 400, 2, 'bandpass', out); nf.frequency.exponentialRampToValueAtTime(5000, t + d); CSND.riser = [o, lfo, g]; }
  else if (kind === 'hold') { cineOsc(ac, 'sawtooth', 330, 345, t, .5, .07, out); }
  else if (kind === 'riserStop') { const R = CSND.riser; CSND.riser = null; if (R) try { R[2].gain.cancelScheduledValues(t); R[2].gain.setValueAtTime(R[2].gain.value || .1, t); R[2].gain.exponentialRampToValueAtTime(0.0001, t + .06); } catch (e) {} }
  else if (kind === 'stinger') { const tier = a || 0, base = [196, 220, 246.9, 261.6, 293.7, 329.6][tier], ch = tier >= 4 ? [1, 1.25, 1.5, 2, 2.5, 3] : tier >= 2 ? [1, 1.26, 1.5, 2] : [1, 1.5, 2], len = .9 + tier * .25;
    for (const m of ch) { cineOsc(ac, 'triangle', base * m, base * m, t, len, .09 / Math.sqrt(ch.length) * 2, out); cineOsc(ac, 'sine', base * m * 2.003, base * m * 2.003, t + .02, len * .7, .025, out); }
    cineOsc(ac, 'sine', base / 2, base / 2, t, len, .22, out); if (tier >= 3) for (let i = 0; i < 6; i++) cineOsc(ac, 'sine', base * 4 * (1 + i * .19), base * 4 * (1 + i * .19), t + .08 * i, .35, .03, out); }
  else if (kind === 'heart') { for (const d of [0, .26]) { cineOsc(ac, 'sine', 70, 42, t + d, .22, .9, out); cineNz(ac, t + d, .06, .2, 200, .8, 'lowpass', out); } }
  else if (kind === 'crack') { cineNz(ac, t, .35, .55, 2500, .5, 'highpass', out); cineOsc(ac, 'sine', 140, 34, t, .55, .8, out); cineNz(ac, t, .5, .25, 700, .6, 'lowpass', out); }
  else if (kind === 'sparkle') { for (let i = 0; i < 9; i++) { const f = 1800 + Math.random() * 2600; cineOsc(ac, 'sine', f, f * 1.01, t + i * .06 + Math.random() * .03, .18, .035, out); } }
  else if (kind === 'chime') { cineOsc(ac, 'triangle', 1318.5, 1318.5, t, .5, .08, out); cineOsc(ac, 'triangle', 1975.5, 1975.5, t + .07, .6, .07, out); cineOsc(ac, 'square', 2600, 2400, t, .02, .03, out); }
  else if (kind === 'whoosh') { const f = cineNz(ac, t, .5, .2, 300, 1.4, 'bandpass', out); f.frequency.exponentialRampToValueAtTime(3000, t + .45); } }

// ---------------------------------------------------------------- where things are: her floor, her facing, her height, the item's socket
function cineFrame() { selRoot.getWorldPosition(_ciA); const ry = selRoot.rotation.y; _ciF.set(Math.sin(ry), 0, Math.cos(ry)); _ciR.crossVectors(_ciUp, _ciF).normalize();
  const rec = RECS[charId]; CINE.H = (rec && rec.twH ? rec.twH - .22 : 1.6) || 1.6; return _ciA; }
function cineSocket(slot, out) { const rec = RECS[charId]; let re = /Hips$/, up = 0; if (slot === 'head') { re = /Head$/; up = .14; } else if (slot === 'back') re = /Spine2$|Spine1$/; else if (slot === 'feet') re = /LeftFoot$/; else if (slot === 'weapon') re = /RightHand$/;
  if (rec) { if (!rec._ciB) rec._ciB = {}; let b = rec._ciB[re.source]; if (b === undefined) { b = null; rec.scene.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); rec._ciB[re.source] = b; }
    if (b) { b.getWorldPosition(out); out.y += up * CINE.H / 1.6; return out; } }
  selRoot.getWorldPosition(out); out.y += (CINE.H || 1.6) * .55; return out; }

// ---------------------------------------------------------------- start / skip / end
function cineStart(O) { const G = cineCrate(), E = cineEl(); if (!E.root.parentNode && LOCK.el) LOCK.el.appendChild(E.root);
  (typeof stage !== 'undefined' ? stage : scene).add(G.root); G.root.visible = true; G.g.visible = true; G.g.position.set(0, 0, 0); G.g.rotation.set(0, 0, 0); G.g.scale.setScalar(1); G.lid.position.set(0, .345, 0); G.lid.rotation.set(0, 0, 0);
  for (const s of G.shards) s.m.visible = false; for (const m of [G.dust, G.shock, G.col, G.ring]) { m.visible = false; m.material.opacity = 0; } G.comet.visible = false;
  for (const m of G.seams) m.material.color.setRGB(.25, .25, .3);
  CINE.on = true; CINE.O = O; CINE.t = 0; CINE.ph = 'drop'; CINE.rt = 0; CINE.bt = 0; CINE.et = 0; CINE.tier = 0; CINE.flags = {}; CINE.slow = 1; CINE.camK = 0; CINE.spin0 = LOCK.spin; CINE.shakeK = 0; CINE.clk = 0; CINE.holdS = 0;
  cineFrame(); CINE.cp.copy(camera.position); camera.getWorldDirection(_ciB); CINE.cl.copy(camera.position).addScaledVector(_ciB, 5);
  E.dim.style.opacity = 0; E.blk.style.opacity = 0; E.fl.style.opacity = 0; E.tier.classList.remove('on'); E.skip.style.display = CINE.tune.skip ? '' : 'none';
  if (LOCK.el) LOCK.el.classList.add('cine'); cineSnd('whoosh'); }
function cineSkip() { if (!CINE.on || !CINE.tune.skip) return; const O = CINE.O; if (!O) return;
  if ((CINE.ph === 'build' || CINE.ph === 'drop') && (O.res || O.err)) { CINE.t = 1.95; CINE.clk += .5; return; } // straight to the reveal (it still plays, short)
  if (CINE.ph === 'reveal') { CINE.rt = 99; return; } if (CINE.ph === 'equip' && !CINE.flags.card) { CINE.et = Math.max(CINE.et, 1.25); } }
function cineEnd() { if (!CINE.on) return; if (LOCK.tmp) { const t = LOCK.tmp; LOCK.tmp = null; lkRevert(t); } if (CINE.slot0) { LOCK.slot = CINE.slot0; CINE.slot0 = null; } LOCK.spin = CINE.spin0 || 0; CINE.on = false; CINE.ph = 'out'; CINE.out = 1; if (LOCK.el) LOCK.el.classList.remove('cine'); cineSnd('riserStop');
  const G = CINE.g; if (G) { G.root.visible = false; if (G.root.parent) G.root.parent.remove(G.root); } }

// ---------------------------------------------------------------- the frame tick (from the locker's lkOpenTick)
function cineTick(dt) { if (!CINE.on) return; const O = CINE.O, G = CINE.g, E = CINE.el, T = CINE.tune, L = Math.max(.4, T.len || 1); dt = Math.min(dt, .05);
  const F = cineFrame(), H = CINE.H, s = H / 1.6 * .85; G.root.position.copy(F); G.root.rotation.y = selRoot.rotation.y - (LOCK.spin - CINE.spin0); /* the crate stays put while she spins */
  const pad = _ciC.set(0, 0, .95 * s); // the crate's spot in front of her (crate-local)
  if (CINE.ph === 'drop' || CINE.ph === 'build') { CINE.t += dt / L; CINE.clk += dt / L; const ready = !!(O.res || O.err); if (CINE.t > 1.95 && !ready) CINE.t = 1.95; /* HOLD at the peak until the server answers */ const t = CINE.t, c = CINE.clk;
    // DROP: from 2.6 m up, gravity, a squash on landing
    const fallT = .42, y = t < fallT ? (1 - (t / fallT) ** 2) * 2.6 * s : 0; G.g.position.set(pad.x, y, pad.z); G.g.scale.setScalar(s);
    if (t >= fallT && !CINE.flags.land) { CINE.flags.land = 1; cineSnd('thud'); cineSnd('riser', 1.8 * L); if (typeof haptic === 'function') haptic(30); CINE.shakeK = .5; G.dust.visible = true; CINE.dustT = 0; }
    if (CINE.flags.land) { const lt = t - fallT, sq = Math.exp(-lt * 9) * Math.sin(lt * 30) * .12; G.g.scale.set(s * (1 + sq), s * (1 - sq), s * (1 + sq)); }
    if (G.dust.visible) { CINE.dustT += dt; const u = Math.min(1, CINE.dustT / .7); G.dust.position.set(pad.x, .01, pad.z); G.dust.scale.setScalar(s * (.3 + 1.4 * cineE(u))); G.dust.material.opacity = .5 * (1 - u); if (u >= 1) G.dust.visible = false; }
    // BUILD: the shake + the seams' white leak, both rising; held at the peak until the server answers
    const k = Math.min(1, cineE((t - fallT) / 1.5));
    if (CINE.flags.land) { const w = (.6 + .4 * k) * T.shake, f = 26 + 30 * k; G.g.rotation.z = Math.sin(c * f) * .07 * k * w; G.g.rotation.x = Math.sin(c * f * .83 + 1) * .05 * k * w; G.g.rotation.y = Math.sin(c * 7) * .04 * k;
      if (k > .55 && Math.sin(c * 11) > .97) G.g.position.y = .02 * s; /* little hops */
      const p = k * (.55 + .45 * Math.sin(c * (18 + 20 * k))); for (const m of G.seams) m.material.color.setRGB(.25 + 2.2 * p, .25 + 2.2 * p, .3 + 2.4 * p); G.lid.position.y = .345 + .008 * k * Math.abs(Math.sin(c * 40)); }
    E.dim.style.opacity = (.6 * cineE((t - .2) / 1.2)).toFixed(3);
    if (t >= 1.95 && !ready) { CINE.holdS -= dt; if (CINE.holdS <= 0) { CINE.holdS = .5; cineSnd('hold'); } }
    if (t >= 1.95 && ready) { if (O.err) { cineFail(); return; } cineReveal(); } }
  else if (CINE.ph === 'reveal') { CINE.rt += dt * CINE.slow / L; const r = CINE.rt, tier = CINE.tier, R = CINE.rc, dur = CINE_REV[tier];
    // the black-out beat (BLACK MARKET): dark, one heartbeat, then the colour
    const bo = tier >= 5 ? .55 : 0; E.blk.style.opacity = tier >= 5 ? (r < bo ? cineE(r / .12) * .94 : Math.max(0, .94 - (r - bo) * 5)).toFixed(3) : 0;
    if (tier >= 5 && !CINE.flags.heart && r > .05) { CINE.flags.heart = 1; cineSnd('heart'); if (typeof haptic === 'function') haptic(60); }
    const rr = r - bo; if (rr >= 0 && !CINE.flags.flip) { CINE.flags.flip = 1; cineSnd('riserStop'); cineSnd('stinger', tier); try { const rv = { common: 'rar_common', rare: 'rar_rare', 'very rare': 'rar_vrare', import: 'rar_import', exotic: 'rar_exotic', 'black market': 'rar_bm' }[O.res.rarity]; if (rv) annPlay(rv); } catch (e) {} /* (VO) the announcer names the rarity */ if (typeof haptic === 'function') haptic(20 + tier * 8); E.tier.textContent = (LKRAR[O.res.rarity] || LKRAR.common)[0]; E.tier.style.setProperty('--cc', R); E.tier.classList.remove('on'); void E.tier.offsetWidth; E.tier.classList.add('on'); CINE.shakeK = .3 + tier * .1; }
    if (rr >= 0) { const u = cineE(rr / .25), pulse = 1 + .35 * Math.sin(rr * 26) * Math.exp(-rr * 3); _ciCol.set(R); for (const m of G.seams) m.material.color.copy(_ciCol).multiplyScalar((1 + 2.4 * u) * pulse);
      const sq = Math.exp(-rr * 7) * Math.sin(rr * 24) * .14; G.g.scale.set(s * (1 + sq), s * (1 - sq), s * (1 + sq)); G.g.rotation.set(Math.sin(rr * 60) * .03 * Math.exp(-rr * 4), 0, Math.sin(rr * 50) * .04 * Math.exp(-rr * 4));
      G.g.position.set(pad.x, Math.sin(Math.min(1, rr / (dur * .9)) * Math.PI) * .12 * s * Math.min(1, tier / 2), pad.z); /* it lifts a little on the bigger tiers */
      if (tier >= 2) { G.col.visible = true; G.col.material.color.set(R); const cu = cineE(rr / .35); G.col.position.set(pad.x, H * 1.6 * cu * .5, pad.z); G.col.scale.set(s * (1 + .2 * Math.sin(rr * 9)), Math.max(.01, H * 1.6 * cu), s * (1 + .2 * Math.sin(rr * 9))); G.col.material.opacity = .32 * cu; }
      if (tier >= 4) { if (rr < .5) CINE.slow = .35; else CINE.slow = 1; if (!CINE.flags.shock && rr > .12) { CINE.flags.shock = 1; G.shock.visible = true; CINE.shT = 0; cineSnd('whoosh'); } }
      E.dim.style.opacity = (.6 + .2 * Math.min(1, tier / 4)).toFixed(3); }
    if (G.shock.visible) { CINE.shT += dt; const u = Math.min(1, CINE.shT / .9); G.shock.material.color.set(R); G.shock.position.set(pad.x, .03, pad.z); G.shock.scale.setScalar(s * (.2 + 4.5 * cineE(u))); G.shock.material.opacity = .9 * (1 - u); if (u >= 1) G.shock.visible = false; }
    if (rr >= dur) cineBurst(); }
  else if (CINE.ph === 'equip' || CINE.ph === 'card') { CINE.et += dt / L; const e = CINE.et, R = CINE.rc;
    E.fl.style.opacity = Math.max(0, .85 - e * 2.2).toFixed(3); E.dim.style.opacity = (.8 - .45 * cineE(e / .8)).toFixed(3);
    // the lid + the shards fly; the column fades
    const lv = CINE.lidV; G.lid.position.addScaledVector(lv, dt); lv.y -= 9.8 * dt; G.lid.rotation.x += dt * 9; G.lid.rotation.z += dt * 4; if (e > 1.1) G.lid.visible = false;
    for (const sh of G.shards) if (sh.m.visible) { sh.m.position.addScaledVector(sh.v, dt); sh.v.y -= 9.8 * dt; sh.m.rotation.x += sh.w.x * dt; sh.m.rotation.y += sh.w.y * dt; if (sh.m.position.y < 0) { sh.m.position.y = 0; sh.v.multiplyScalar(.4); sh.v.y = Math.abs(sh.v.y) * .3; } if (e > 1.4) sh.m.scale.multiplyScalar(1 - dt * 3); }
    if (G.col.visible) { G.col.material.opacity = Math.max(0, .5 - e * .7); if (G.col.material.opacity <= 0) G.col.visible = false; }
    G.g.scale.multiplyScalar(e > .15 ? 1 - Math.min(.9, dt * 3) : 1); if (e > 1.2) G.g.visible = false; // the empty crate sinks away
    // the shard-comet: crate -> her socket, with a spark trail; on arrival she is wearing it
    const it = CINE.it; if (it && !CINE.flags.arrive) { const u = cineE((e - .12) / .5), a = G.g.localToWorld(_ciA.set(0, .3, 0)), b = cineSocket(it.slot, _ciB);
      G.comet.visible = e > .12; if (G.comet.visible) { G.root.worldToLocal(G.comet.position.copy(a).lerp(b, u).addScaledVector(_ciUp, Math.sin(u * Math.PI) * .45 * s)); G.comet.rotation.y += dt * 12; G.comet.material.color.set(R).multiplyScalar(3);
        G.root.localToWorld(_ciC.copy(G.comet.position)); const c = new THREE.Color(R); spark(_ciC, new THREE.Vector3(rand(-.4, .4), rand(-.2, .5), rand(-.4, .4)), rand(.25, .45), rand(.06, .12), Math.floor(rand(0, 4)), [c.r * 2.4, c.g * 2.4, c.b * 2.4], { drag: 3 }); }
      if (u >= 1) { CINE.flags.arrive = 1; G.comet.visible = false; cineWear(it); cineSnd('chime'); if (typeof haptic === 'function') haptic(18); G.ring.visible = true; CINE.rgT = 0; } }
    if (G.ring.visible) { CINE.rgT += dt; const u = Math.min(1, CINE.rgT / .6), b = cineSocket(CINE.it ? CINE.it.slot : 'body', _ciB); G.root.worldToLocal(G.ring.position.copy(b)); G.ring.quaternion.copy(G.root.quaternion).invert().multiply(camera.quaternion); G.ring.material.color.set(R);
      G.ring.scale.setScalar(s * (.1 + .5 * cineE(u))); G.ring.material.opacity = 1 - u; if (u >= 1) G.ring.visible = false; }
    // the turntable: one full spin, eased
    if (CINE.flags.arrive) { CINE.spT = (CINE.spT || 0) + dt; LOCK.spin = CINE.spin0 + Math.PI * 2 * cineE(CINE.spT / 1.6); }
    if (!CINE.flags.card && (e > 1.3 || (!it && e > .6))) { CINE.flags.card = 1; CINE.ph = 'card'; cineCard(); } }
  cineShakeTick(dt); }
function cineShakeTick(dt) { CINE.shakeK = Math.max(0, (CINE.shakeK || 0) - dt * 2.2); }

function cineReveal() { const O = CINE.O; CINE.ph = 'reveal'; CINE.rt = 0; CINE.tier = CINE_TIER[O.res.rarity] ?? 1; CINE.rc = (LKRAR[O.res.rarity] || LKRAR.common)[1]; CINE.it = cosItem(O.res.item_id); CINE.slow = 1; CINE.flags.flip = 0; }
function cineBurst() { const G = CINE.g, E = CINE.el, R = CINE.rc, s = CINE.H / 1.6 * .85; CINE.ph = 'equip'; CINE.et = 0; CINE.slow = 1;
  const o = G.g.localToWorld(_ciA.set(0, .25, 0)).clone(), c = new THREE.Color(R), col = [c.r * 2.6, c.g * 2.6, c.b * 2.6];
  for (let q = 0; q < 70; q++) { const a = Math.random() * 6.283, el = Math.random() * 1.3; spark(o, new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el) + .4, Math.sin(a) * Math.cos(el)).multiplyScalar(rand(2, 6.5) * s), rand(.45, 1), rand(.12, .3) * s, Math.floor(rand(0, 4)), q % 4 ? col : [3, 3, 3], { drag: 2.4 }); }
  CINE.lidV = new THREE.Vector3(rand(-.6, .6), 4.2, rand(-.3, .9)).multiplyScalar(s);
  for (const sh of G.shards) { sh.m.visible = true; sh.m.scale.setScalar(s); G.root.worldToLocal(sh.m.position.copy(o)); const a = Math.random() * 6.283; sh.v.set(Math.cos(a) * rand(1, 3), rand(1.5, 4), Math.sin(a) * rand(1, 3)).multiplyScalar(s); sh.w.set(rand(-12, 12), rand(-12, 12), 0); }
  E.fl.style.setProperty('--cc', R); E.fl.style.opacity = .85; cineSnd('crack'); cineSnd('sparkle'); if (typeof haptic === 'function') haptic(45); CINE.shakeK = 1; }
function cineFail() { CINE.ph = 'card'; CINE.flags.card = 1; for (const m of CINE.g.seams) m.material.color.setRGB(1.5, .2, .2); cineSnd('riserStop'); lkCard({ rc: '#ff3a3a', em: 'COULD NOT OPEN', b: 'TRY AGAIN', i: String(CINE.O.err).slice(0, 60) }); }
// she wears it (a preview the locker reverts on OK unless it is hers; an FX slot plays its demo)
function cineWear(it) { COS.eq[it.slot] = it.id; cosApply(it.slot); LOCK.tmp = it.slot; if (!['head', 'back', 'feet'].includes(it.slot)) { /* FX slots, the weapon, the hit style: the locker's demo plays it on her */ CINE.slot0 = CINE.slot0 || LOCK.slot; LOCK.slot = it.slot; LOCK.t = 0; } }
function cineCard() { const O = CINE.O, r = O.res, it = CINE.it, R = LKRAR[r.rarity] || LKRAR.common, nm = it ? it.name : r.item_id;
  if (r.duplicate) lkCard({ rc: R[1], em: 'DUPLICATE', b: nm, i: R[0] + ' · you have it already · +' + r.scrap + ' SCRAP' });
  else if (r.blueprint_id) lkCard({ rc: R[1], em: 'BLUEPRINT', b: nm, i: R[0] + ' · ' + String(r.series || '').toUpperCase() + ' SERIES · build it with SCRAP', item: it, bp: r.blueprint_id });
  else { if (!r.test && it) try { ACCT.owned.add(it.id); } catch (e) {} /* a direct drop: hers now (the server already wrote it; the next sync agrees) */
  lkCard({ rc: R[1], em: r.test ? 'TEST DROP' : 'NEW ITEM', b: nm, i: R[0] + (r.test ? ' · cinematic test (not kept)' : ' · it\'s yours'), item: it, owned: !r.test }); } }

// ---------------------------------------------------------------- THE CAMERA (from 10_update, after the title camera is placed): blends into the shots
function cineCam(dt) { const want = CINE.on && CINE.tune.cam ? 1 : 0; CINE.camK = damp(CINE.camK || 0, want, want ? 3.2 : 2.6, dt); const k = cineE(CINE.camK); if (k < .002) return;
  const F = _ciQ.copy(cineFrame()), H = CINE.H, ph = CINE.ph, ry = selRoot.rotation.y - (LOCK.spin - (CINE.spin0 || 0)), f = _ciF.set(Math.sin(ry), 0, Math.cos(ry)), r = _ciR.crossVectors(_ciUp, f).normalize();
  const portrait = innerHeight >= innerWidth, back = portrait ? 1.25 : .7 /* landscape: the wider 40-degree lens + a short screen = come in closer */, P = _ciP, Lk = _ciL;
  const crate = _ciS.copy(F).addScaledVector(f, .95 * H / 1.6);
  if (ph === 'drop' || ph === 'build' || (ph === 'reveal' && CINE.tier < 3)) { // the low 3/4: the crate big in front, her behind it
    P.copy(F).addScaledVector(f, H * 2.5 * back).addScaledVector(r, H * .85).addScaledVector(_ciUp, H * .5); Lk.copy(F).addScaledVector(f, H * .4).addScaledVector(_ciUp, H * .48); }
  else if (ph === 'reveal') { // the push-in (IMPORT+)
    const u = cineE(CINE.rt / .8); P.copy(F).addScaledVector(f, H * (2.5 - .55 * u) * back).addScaledVector(r, H * (.85 - .25 * u)).addScaledVector(_ciUp, H * (.5 - .08 * u)); Lk.copy(F).addScaledVector(f, H * (.4 + .25 * u)).addScaledVector(_ciUp, H * (.48 - .12 * u)); }
  else if (CINE.on) { // EQUIP: arc ~40 degrees round her to a hero framing (head to knees)
    const u = cineE((CINE.et || 0) / 1.4), a = .55 - .7 * u, d = H * (2.1 - .25 * u) * back; P.copy(F).addScaledVector(f, Math.cos(a) * d).addScaledVector(r, Math.sin(a) * d).addScaledVector(_ciUp, H * (.62 + .1 * u));
    Lk.copy(F).addScaledVector(_ciUp, H * (portrait ? .62 : .66)); }
  else { P.copy(CINE.cp); Lk.copy(CINE.cl); } /* blending out: hold the last shot while the weight falls */
  CINE.cp.lerp(P, 1 - Math.exp(-dt * 4.5)); CINE.cl.lerp(Lk, 1 - Math.exp(-dt * 5));
  const sh = (CINE.shakeK || 0) * .03 * H * (CINE.tune.shake ?? 1);
  const baseLook = camera.getWorldDirection(_ciA).multiplyScalar(5).add(camera.position);
  camera.position.lerp(CINE.cp, k); if (sh > 0) camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(sh));
  camera.lookAt(baseLook.lerp(CINE.cl, k));
  if (camera.view && camera.view.enabled) { const W = innerWidth, Hh = innerHeight; camera.setViewOffset(W, Hh, 0, Math.round(camera.view.offsetY * (1 - k)), W, Hh); }
  camera.updateMatrixWorld(); }

// ---------------------------------------------------------------- TEST (offline): a fake result of the given rarity, no server, nothing kept
function cineTest(rarity) { if (!selecting) return; if (!LOCK.open) lockerOpen(); if (LOCK.opening) return; const pool = COS.items.filter(i => i.rarity === rarity && !i.nfs && COS.accSlots.includes(i.slot) && !/_none$/.test(i.id));
  const pool2 = pool.length ? pool : COS.items.filter(i => i.rarity === rarity && !i.nfs); const it = pool2[Math.floor(Math.random() * pool2.length)] || COS.items.find(i => i.slot === 'head' && i.id !== 'head_none');
  const O = LOCK.opening = { id: 'test', t: 0, res: null, err: null, done: false, test: true }; cineStart(O);
  setTimeout(() => { O.res = { item_id: it.id, rarity, duplicate: false, series: 'test', test: true }; }, 900); }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [k, lbl, st, lo, hi] of [['len', 'CINE LENGTH', .1, .4, 2], ['shake', 'CINE SHAKE', .1, 0, 2]]) {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = '<span style="flex:1;font-size:10px">' + lbl + '</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>';
    const val = row.querySelector('b'), draw = () => { val.textContent = CINE.tune[k].toFixed(1); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); CINE.tune[k] = clamp(Math.round((CINE.tune[k] + +b.dataset.d * st) * 10) / 10, lo, hi); try { localStorage.setItem(CINE.key, JSON.stringify(CINE.tune)); } catch (er) {} draw(); });
    perfRow('COSMETICS', row); }
  for (const [k, lbl] of [['cam', 'CINE CAMERA MOVES'], ['skip', 'CINE TAP TO SKIP']]) { const b = document.createElement('button'), draw = () => { b.textContent = lbl + ': ' + (CINE.tune[k] ? 'ON' : 'OFF'); }; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CINE.tune[k] = CINE.tune[k] ? 0 : 1; try { localStorage.setItem(CINE.key, JSON.stringify(CINE.tune)); } catch (er) {} draw(); }); perfRow('COSMETICS', b); }
  const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center'; row.innerHTML = '<span style="font-size:10px;width:100%">CINE TEST (offline, nothing kept; on the title)</span>';
  for (const r of ['rare', 'very rare', 'import', 'exotic', 'black market']) { const b = document.createElement('button'); b.textContent = LKRAR[r][0]; b.style.cssText = 'padding:3px 6px;font-size:10px;color:' + LKRAR[r][1];
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { if (typeof perfClose === 'function') perfClose(); } catch (er) {} cineTest(r); }); row.appendChild(b); }
  perfRow('COSMETICS', row); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.cine = { CINE, test: cineTest, skip: cineSkip, end: cineEnd, dbg: () => ({ k: +(CINE.camK || 0).toFixed(2), cam: camera.position.toArray().map(v => +v.toFixed(2)), cp: CINE.cp.toArray().map(v => +v.toFixed(2)), fov: camera.fov, H: CINE.H }) }; }, 0);
