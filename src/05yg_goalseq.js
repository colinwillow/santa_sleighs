// ---------------------------------------------------------------- (1763) THE GOAL SEQUENCE (ball arena) -- Colin: "the goal moment is very underwhelming".
// Rocket League beats, all here (05y keeps three one-line hooks: arnGoal -> gsGoal, arnTick -> gsTick, arnRLCam -> the scorer cam's boom):
//  1. GOAL: the BALL EXPLODES where it crossed (a GOALFX variant, big) and everyone in / near that goal is BLASTED outward (player on skates or on foot, bots)
//  2. the PAUSE (GS.pause s, free play -- boost, flip, show off): .4 s of SLOW-MO on the explosion, the camera pulled out round the scorer (a slow orbit), a big
//     GOAL! banner with the scorer's name + the new score, the GOAL STINGER (audio/goal_stinger.mp3 if present -- swappable; else a synth: a drum hit + a rising saw)
//  3. the RESET: a quick fade, everyone back on the kickoff spots, the ball on the centre spot, 3-2-1-GO (big numbers + beeps; the sticks held until GO)
//  4. SCOREBOARDS: two big BILLBOARDS on the side walls at the halfway line (team colours, the score, the match clock; glowing) + a compact HUD one, top centre
//  5. GOALFX: a table of explosion variants (NOVA = the stylized sphere burst, RING = a shockwave ring + confetti blocks, PILLAR = a vertical pillar + fireworks);
//     add a row to add one; GS.fx picks (perf GOAL EFFECT; a player cosmetic later)
// Perf GOAL SEQUENCE: FULL (default) / QUICK (the old 2.4 s burst + respawn). Debug: JAX.goalseq.score(side), .GS
var GS = { mode: (() => { try { return localStorage.getItem('santa.goalseq') || 'FULL'; } catch (e) { return 'FULL'; } })(), fx: (() => { try { return localStorage.getItem('santa.goalfx') || 'NOVA'; } catch (e) { return 'NOVA'; } })(),
  pause: 3.4, fade: .28, count: 3, slowT: .4, slowK: .25, blastR: 15, blastV: 19, blastUp: 9, ph: 'play', t: 0, camK: 0, clock: 0, bb: null, hud: null, el: null, last: -1, side: 0, stingBuf: null, stingTried: false };
const GOALFX = {
  NOVA: (p, side) => { if (typeof styNade !== 'function') return; styNade(p.clone(), null, 6.5); setTimeout(() => styNade(p.clone().add(new THREE.Vector3(0, 1.5, 0)), null, 4), 160); try { ringFx(p, { kind: 'shock', r: 9, T: .6 }); } catch (e) {} },
  RING: (p, side) => { const tint = side ? [1, .35, .8] : [.35, .95, 1]; try { ringFx(p, { kind: 'shock', r: 14, T: .7, tint, sparks: 24 }); ringFx(p.clone().add(new THREE.Vector3(0, 1, 0)), { kind: 'shock', r: 8, T: .5, tint }); } catch (e) {}
    for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, u = 6 + Math.random() * 14; try { spark(p.clone(), new THREE.Vector3(Math.cos(a) * u, 6 + Math.random() * 12, Math.sin(a) * u), 1.6 + Math.random(), .16 + Math.random() * .12, 8, i % 2 ? (side ? [2.4, .5, 1.6] : [.5, 2.2, 2.6]) : [2.6, 2.2, .7], { drag: 1.2 }); } catch (e) { break; } } },
  PILLAR: (p, side) => { const col = side ? [2.6, .5, 1.8] : [.5, 2.3, 2.7]; for (let i = 0; i < 40; i++) { try { spark(p.clone().add(new THREE.Vector3((Math.random() - .5) * 1.2, 0, (Math.random() - .5) * 1.2)), new THREE.Vector3((Math.random() - .5) * 2, 18 + Math.random() * 14, (Math.random() - .5) * 2), 1.2 + Math.random() * .6, .22, 8, col, { drag: .6 }); } catch (e) { break; } }
    for (let k = 0; k < 4; k++) setTimeout(() => { const q = p.clone().add(new THREE.Vector3((Math.random() - .5) * 6, 10 + Math.random() * 8, (Math.random() - .5) * 6)); try { ringFx(q, { kind: 'shock', r: 4, T: .45, tint: [1.4, 1.2, .5] }); } catch (e) {}
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, b = Math.random() * 3.14; try { spark(q.clone(), new THREE.Vector3(Math.cos(a) * Math.sin(b) * 9, Math.cos(b) * 9, Math.sin(a) * Math.sin(b) * 9), 1 + Math.random() * .5, .14, 8, k % 2 ? col : [2.7, 2.3, .8], { drag: 1.5 }); } catch (e) { break; } } }, 250 + k * 220);
    try { if (typeof styNade === 'function') styNade(p.clone(), null, 3); } catch (e) {} } };
function gsOn() { return GS.mode === 'FULL' && typeof ARN !== 'undefined' && ARN && ARN.on && ARN.built; }
function gsName() { try { const d = (typeof CHARS_ALL !== 'undefined' && CHARS_ALL ? CHARS_ALL : CHARS).find(c => c.id === charId); return d ? d.name : 'YOU'; } catch (e) { return 'YOU'; } }
// 1. the goal (05y arnGoal calls this after the score went up; true = the sequence owns the beat)
function gsGoal(side, g, at) { if (!gsOn()) return false; const p = ARN.pos.clone(); GS.side = side; GS.ph = 'goal'; GS.t = 0; ARN.goalT = GS.pause + 1;
  try { (GOALFX[GS.fx] || GOALFX.NOVA)(p, side); } catch (e) { console.warn('goal fx', e); }
  SLOW.t = Math.max(SLOW.t, GS.slowT); SLOW.k = GS.slowK; shake = Math.max(shake, .7); HST.t = Math.max(HST.t, .06);
  const P = player, d = _gsA.copy(P.pos).sub(p); d.y = 0; const dist = d.length();
  if (dist < GS.blastR) { const k = 1 - dist / GS.blastR * .6; if (d.lengthSq() < 1e-4) d.set(-Math.sign(g ? g.fx : 1) || 1, 0, 0); d.normalize();
    if (P.sk) { P.sk.v.addScaledVector(d, GS.blastV * k); P.sk.v.y = Math.max(P.sk.v.y, GS.blastUp * k); P.sk.gnd = false; P.sk.air = 0; } else { P.vel.addScaledVector(d, GS.blastV * k); P.vel.y = Math.max(P.vel.y, GS.blastUp * k); P.grounded = false; } }
  try { if (typeof BOT !== 'undefined' && BOT.list) for (const B of BOT.list) { if (!B.pos || !B.vel) continue; const e = _gsB.copy(B.pos).sub(p); e.y = 0; const l = e.length(); if (l > GS.blastR) continue; e.normalize(); B.vel.addScaledVector(e, GS.blastV * (1 - l / GS.blastR * .6)); B.vel.y = Math.max(B.vel.y, GS.blastUp); } } catch (e) {}
  gsSting(); gsBanner(true); return true; }
const _gsA = new THREE.Vector3(), _gsB = new THREE.Vector3();
// the per-frame beat (05y arnTick calls it first, every frame the arena runs)
function gsTick(dt) { if (!(typeof ARN !== 'undefined' && ARN && ARN.on && ARN.built)) { gsHud(false); return; } try { ballModelTick(); } catch (e) {} try { gburTick(dt); } catch (e) {} gsBillboards(); gsHud(true);
  if (GS.ph === 'play' || GS.ph === 'goal') GS.clock += dt; if ((GS.bbT = (GS.bbT || 0) - dt) <= 0) { GS.bbT = .5; gsBoardDraw(); }
  if (GS.ph === 'play') { GS.camK = Math.max(0, GS.camK - dt * 2); return; }
  GS.t += dt;
  if (GS.ph === 'goal') { GS.camK = Math.min(1, GS.camK + dt * 2.5); try { camYaw += .35 * GS.camK * dt; } catch (e) {} /* the slow orbit round the scorer */ if (GS.t > GS.pause - GS.fade) gsFade(Math.min(1, (GS.t - (GS.pause - GS.fade)) / GS.fade)); if (GS.t >= GS.pause) gsReset(); }
  else if (GS.ph === 'count') { GS.camK = Math.max(0, GS.camK - dt * 3); gsFade(Math.max(0, 1 - GS.t / .35)); ARN.pos.set(ARN.c.x, ARN.R, ARN.c.z); ARN.prev.copy(ARN.pos); ARN.vel.set(0, 0, 0);
    const n = Math.ceil(GS.count - GS.t); if (n !== GS.last) { GS.last = n; if (n > 0) { gsBig(String(n), '#bff8ff'); try { sfxSet('ping', .45, 1.0, 1.05); } catch (e) {} } else { gsBig('GO!', '#ffe14a'); try { sfxSet('ping', .55, 1.6, 1.7); if (typeof sfxReadyGo === 'function') {} } catch (e) {} } }
    if (GS.t >= GS.count) { GS.ph = 'play'; setTimeout(() => gsBig(null), 600); } } }
// 3. the reset: everyone on the kickoff spots, the ball on the centre spot, 3-2-1-GO
function gsReset() { GS.ph = 'count'; GS.t = 0; GS.last = -1; gsBanner(false); ARN.goalT = 0; arnSpawn(true); ARN.pos.set(ARN.c.x, ARN.R, ARN.c.z); ARN.vel.set(0, 0, 0);
  const P = player, kx = ARN.c.x - Math.min(16, ARN.ax * .45); P.pos.set(kx, .02, ARN.c.z); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.kd = null; P.aflip = null;
  if (P.sk) { const S = P.sk; S.v.set(0, 0, 0); S.gnd = true; S.bq = null; S.H.set(1, 0, 0); S.stance = 1; S.djLoop = false; S.djT = 0; }
  try { camYaw = Math.PI / 2; if (typeof ARNCAM !== 'undefined') ARNCAM.yaw = camYaw; } catch (e) {}
  P.readyT = GS.count;   /* the sticks held until GO (10) */
  try { if (typeof BOT !== 'undefined' && BOT.list) BOT.list.forEach((B, i) => { if (!B.pos) return; B.pos.set(ARN.c.x + Math.min(16, ARN.ax * .45), .02, ARN.c.z + (i - (BOT.list.length - 1) / 2) * 4); if (B.vel) B.vel.set(0, 0, 0); }); } catch (e) {} }
// the scorer cam: 05y arnRLCam reads GS.camK (the boom out + up, a slow orbit)
function gsCamBoom() { return GS.camK; }
// ---- the DOM: the banner, the big countdown numbers, the fade, the HUD board
function gsEl() { if (GS.el) return GS.el; const st = document.createElement('style'); st.textContent = `
  #gsban{position:fixed;left:50%;top:34%;transform:translate(-50%,-50%) scale(.6);opacity:0;z-index:60;pointer-events:none;text-align:center;font-family:system-ui,sans-serif;transition:transform .28s cubic-bezier(.2,1.6,.4,1),opacity .2s}
  #gsban.on{opacity:1;transform:translate(-50%,-50%) scale(1)} #gsban b{display:block;font:900 64px/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;-webkit-text-stroke:2px rgba(0,0,0,.55);text-shadow:0 0 18px var(--gc),0 0 40px var(--gc)}
  #gsban i{display:block;margin-top:8px;font:800 16px/1.2 system-ui,sans-serif;font-style:normal;letter-spacing:.22em;color:var(--gc)} #gsban s{display:block;margin-top:6px;font:900 26px/1 system-ui,sans-serif;text-decoration:none;color:#fff}
  #gsbig{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:61;pointer-events:none;font:900 120px/1 system-ui,sans-serif;color:#bff8ff;-webkit-text-stroke:3px rgba(0,0,0,.5);text-shadow:0 0 26px rgba(40,220,255,.8);opacity:0}
  #gsbig.pop{animation:gspop .55s ease-out forwards} @keyframes gspop{0%{opacity:0;transform:translate(-50%,-50%) scale(1.8)}25%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:.85;transform:translate(-50%,-50%) scale(.92)}}
  #gsfade{position:fixed;inset:0;background:#06040c;opacity:0;z-index:59;pointer-events:none}
  #gshud{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);transform:translateX(-50%);z-index:31;pointer-events:none;display:none;align-items:stretch;gap:0;font:900 15px/1 system-ui,sans-serif;border:1px solid rgba(255,255,255,.28);border-radius:7px;overflow:hidden;background:rgba(10,8,18,.55)}
  #gshud span{padding:5px 10px;min-width:22px;text-align:center} #gshud .a{color:#062a33;background:#5ff0ff} #gshud .b{color:#3a0a26;background:#ff5ac0} #gshud .c{color:#ffd9a8;font-size:12px;letter-spacing:.08em;align-self:center}
  body.selecting #gshud,body.film #gshud{display:none!important}`; document.head.appendChild(st);
  const ban = document.createElement('div'); ban.id = 'gsban'; ban.innerHTML = '<b>GOAL!</b><i></i><s></s>'; const big = document.createElement('div'); big.id = 'gsbig'; const fd = document.createElement('div'); fd.id = 'gsfade';
  const hud = document.createElement('div'); hud.id = 'gshud'; hud.innerHTML = '<span class="a">0</span><span class="c">0:00</span><span class="b">0</span>'; document.body.append(ban, big, fd, hud); return GS.el = { ban, big, fd, hud }; }
function gsBanner(on) { const E = gsEl(); if (!on) { E.ban.classList.remove('on'); return; } const c = GS.side ? '#ff5ac0' : '#5ff0ff'; E.ban.style.setProperty('--gc', c); E.ban.querySelector('i').textContent = gsName().toUpperCase() + ' SCORES';
  E.ban.querySelector('s').innerHTML = `<span style="color:#5ff0ff">${ARN.score[0]}</span> : <span style="color:#ff5ac0">${ARN.score[1]}</span>`; E.ban.classList.add('on'); }
function gsBig(txt, col) { const E = gsEl(); if (!txt) { E.big.classList.remove('pop'); E.big.style.opacity = 0; return; } E.big.textContent = txt; E.big.style.color = col; E.big.classList.remove('pop'); void E.big.offsetWidth; E.big.classList.add('pop'); }
function gsFade(k) { gsEl().fd.style.opacity = k; }
function gsClock() { const s = Math.floor(GS.clock); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function gsHud(on) { if (!GS.el && !on) return; const E = gsEl(); E.hud.style.display = on && GS.mode === 'FULL' ? 'flex' : 'none'; if (!on) return; const [a, b] = ARN.score, k = a + ':' + b + ':' + gsClock(); if (E.hud.dataset.k === k) return; E.hud.dataset.k = k;
  E.hud.children[0].textContent = a; E.hud.children[1].textContent = gsClock(); E.hud.children[2].textContent = b; }
// ---- the BILLBOARDS: two on the side walls at the halfway line, facing in (one canvas, glowing: toneMapped off, the bloom takes the bright colours)
function gsBillboards() { if (GS.bb || !ARN.g) return; const cv = document.createElement('canvas'); cv.width = 640; cv.height = 200; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(15, 4.7), y = Math.min(ARN.H - 4, Math.max(ARN.rc + 4, 10));
  const A = new THREE.Mesh(geo, m), B = new THREE.Mesh(geo, m); A.position.set(ARN.c.x, y, ARN.c.z - (ARN.az - .2)); B.position.set(ARN.c.x, y, ARN.c.z + (ARN.az - .2)); B.rotation.y = Math.PI; A.userData.noLook = B.userData.noLook = true;
  ARN.g.add(A, B); GS.bb = { cv, t, A, B }; gsBoardDraw(); }
function gsBoardDraw() { if (!GS.bb) return; const x = GS.bb.cv.getContext('2d'), [a, b] = ARN.score, W = 640, H = 200; x.clearRect(0, 0, W, H);
  x.fillStyle = 'rgba(8,6,16,.86)'; x.fillRect(6, 6, W - 12, H - 12); x.strokeStyle = 'rgba(160,240,255,.9)'; x.lineWidth = 4; x.strokeRect(8, 8, W - 16, H - 16);
  x.fillStyle = '#5ff0ff'; x.fillRect(22, 30, 210, 140); x.fillStyle = '#ff5ac0'; x.fillRect(W - 232, 30, 210, 140);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 112px system-ui, sans-serif'; x.fillStyle = '#062a33'; x.fillText(String(a), 127, 104); x.fillStyle = '#3a0a26'; x.fillText(String(b), W - 127, 104);
  x.fillStyle = '#ffe2b8'; x.font = '900 56px system-ui, sans-serif'; x.fillText(gsClock(), W / 2, 86); x.font = '800 22px system-ui, sans-serif'; x.fillStyle = 'rgba(255,226,184,.75)'; x.fillText(GS.ph === 'goal' ? 'GOAL!' : 'BALL ARENA', W / 2, 140); GS.bb.t.needsUpdate = true; }
// ---- 6. the GOAL STINGER: audio/goal_stinger.mp3 if it is there (Colin's Suno track drops in), else a synth (a drum hit + a rising saw)
function gsSting() { try { if (typeof audio === 'function') audio(); if (!AC) return; const out = MASTER || AC.destination; if (typeof sfxGoalBoom === 'function' && sfxGoalBoom()) return; /* (1805) GOAL SOUND: BOOM (06) */
  if (!GS.stingTried) { GS.stingTried = true; fetch('audio/goal_stinger.mp3?v=' + (typeof BUILD !== 'undefined' ? BUILD : 0)).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && AC.decodeAudioData(b)).then(buf => { if (buf) GS.stingBuf = buf; }).catch(() => {}); }
  if (GS.stingBuf && !(typeof REC !== 'undefined' && REC.on)) { /* (2026) a music stinger: not in RECORD MODE */ const s = AC.createBufferSource(); s.buffer = GS.stingBuf; const g = AC.createGain(); g.gain.value = .9; s.connect(g).connect(out); s.start(); return; }
  const t = AC.currentTime, kick = AC.createOscillator(), kg = AC.createGain(); kick.type = 'sine'; kick.frequency.setValueAtTime(150, t); kick.frequency.exponentialRampToValueAtTime(42, t + .35); kg.gain.setValueAtTime(1, t); kg.gain.exponentialRampToValueAtTime(.001, t + .5); kick.connect(kg).connect(out); kick.start(t); kick.stop(t + .55);
  const n = AC.createBufferSource(), nb = AC.createBuffer(1, AC.sampleRate * .3, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; n.buffer = nb; const ng = AC.createGain(); ng.gain.value = .5; const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; n.connect(hp).connect(ng).connect(out); n.start(t);
  for (const [f0, det] of [[220, 0], [330, 7]]) { const o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.detune.value = det; o.frequency.setValueAtTime(f0, t + .05); o.frequency.exponentialRampToValueAtTime(f0 * 4, t + .9); lp.type = 'lowpass'; lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(5000, t + .9);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .12); g.gain.setValueAtTime(.22, t + .8); g.gain.exponentialRampToValueAtTime(.0001, t + 1.3); o.connect(lp).connect(g).connect(out); o.start(t + .05); o.stop(t + 1.35); } } catch (e) {} }
// ---- the switches + debug
setTimeout(() => { if (window.JAX) window.JAX.goalseq = { GS, GOALFX, score: side => { if (typeof arnGoal === 'function') arnGoal(side ?? 0); } }; }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GOAL SEQUENCE: ' + (GS.mode === 'FULL' ? 'FULL (blast, slow-mo, scorer cam, banner, reset + 3-2-1, boards)' : 'QUICK (the old burst + respawn)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GS.mode = GS.mode === 'FULL' ? 'QUICK' : 'FULL'; try { localStorage.setItem('santa.goalseq', GS.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'GOAL EFFECT: ' + GS.fx + ' (' + Object.keys(GOALFX).join(' / ') + ')'; lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const K = Object.keys(GOALFX); GS.fx = K[(K.indexOf(GS.fx) + 1) % K.length]; try { localStorage.setItem('santa.goalfx', GS.fx); } catch (er) {} lc(); }); perfRow('PLAYER & MOVES', c); }, 0);
// ---------------------------------------------------------------- (1799) BALL MODEL: OURS (default, the drawn cube-sphere) / TEXTURED (Colin's models/props/ball.glb, compressed:
// models/props/ball_1k.glb = his 2048 JPEG at 1024 (882 KB -> 166 KB; 1136 tris), + its KTX2 copy ball_1k.k2.glb for TEXTURES: KTX2). Our ball mesh stays the parent (the
// physics, the roll, the dark outline shell, the hit FX anchor): TEXTURED stops it drawing (its material only) and his model rides it as a child -- recentred (his pivot
// is at the base) and scaled to the gameplay diameter; the hit flash is copied onto it as an emissive pulse. Live switch, his original GLB kept.
/* (Colin, Dec 13: "I haven't really seen my custom ball in the ball arena yet") TEXTURED is the default now; new key so everyone starts on his ball */
var BALLM = { mode: (() => { try { return localStorage.getItem('santa.ballmodel2') || 'TEXTURED'; } catch (e) { return 'TEXTURED'; } })(), url: './models/props/ball_1k.glb', g: null, mats: [], loading: false };
function ballModelTick() { if (typeof ARN === 'undefined' || !ARN || !ARN.ball) return; const m = ARN.ball, tex = BALLM.mode === 'TEXTURED';
  if (tex && !BALLM.g && !BALLM.loading && typeof gltfLoader !== 'undefined') { BALLM.loading = true;
    gltfLoader.load(BALLM.url + '?v=' + (typeof BUILD !== 'undefined' ? BUILD : 0), gl => { const s = gl.scene, bb = new THREE.Box3().setFromObject(s), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), k = 2 * ARN.R0 / Math.max(sz.x, sz.y, sz.z);
      const g = new THREE.Group(); s.position.copy(c).multiplyScalar(-1); g.add(s); g.scale.setScalar(k); s.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.noLook = true; if (o.material) { o.material.emissive = o.material.emissive || new THREE.Color(0); if (o.material.map && !o.material.emissiveMap) { o.material.emissiveMap = o.material.map; o.material.needsUpdate = true; } BALLM.mats.push(o.material); } } });
      m.add(g); BALLM.g = g; BALLM.loading = false; try { renderer.compile(g, camera, scene); } catch (e) {} }, undefined, e => { console.warn('ball model', e); BALLM.loading = false; }); }
  m.material.visible = !tex || !BALLM.g; if (BALLM.g) BALLM.g.visible = tex;
  if (tex && BALLM.mats.length) { const f = Math.min(1, ARN.flash || 0), nt = (m.material.uniforms && m.material.uniforms.uNight) ? m.material.uniforms.uNight.value : 0, e = .1 + .5 * nt; for (const mt of BALLM.mats) mt.emissive.setRGB(e + f * .9, e + f * .85, e + f); } }   /* its own texture glows a little (more at night, like ours: the night rim), + the hit flash */
setTimeout(() => { if (window.JAX) window.JAX.ballm = BALLM; }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'BALL MODEL: ' + (BALLM.mode === 'OURS' ? 'OURS (the drawn cube-sphere)' : "TEXTURED (Colin's ball.glb, 1K)"); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BALLM.mode = BALLM.mode === 'OURS' ? 'TEXTURED' : 'OURS'; try { localStorage.setItem('santa.ballmodel2', BALLM.mode); } catch (er) {} l(); }); perfRow('CAMERA', b); }, 0);
// ---------------------------------------------------------------- (1810) GOAL BURST -- Colin: "build the goal's frame out of the game's real dynamic cubes ... when a goal is scored the frame
// BLOWS APART ... then it rebuilds before the kickoff". Each goal's frame (the two posts, the crossbar, the back top edge and the two top side edges of the mouth) is ONE
// instanced set of hazard cubes (yellow / black, 1 draw for both goals; 05y's static striped posts + crossbar are skipped while this is on). On a goal that goal's cubes go
// and each throws a debris chunk through the game's own debris (03 spawnDebris: its pool, MAXDEB, Rapier when on) -- outward from where the ball went in, faster + extra
// chips on the ball's side (directional) -- with a BOOM; they regrow (bottom up, staggered) for the reset / kickoff. Perf GOAL BURST: ON (default) / OFF (reloads: the frame is built once)
var GBURST = { on: (() => { try { return localStorage.getItem('santa.goalburst') !== 'OFF'; } catch (e) { return true; } })(), mesh: null, cubes: [], regrowAt: [0, 0], M: new THREE.Matrix4(), Q: new THREE.Quaternion(), V: new THREE.Vector3(), S: new THREE.Vector3() };
function gburBuild() { if (!GBURST.on || GBURST.mesh || !ARN.built || !ARN.g) return; const c = ARN.c, ax = ARN.ax, gw = ARN.gw, gh = ARN.gh, gd = ARN.gd, L = [];
  for (const s of [-1, 1]) { const gi = s < 0 ? 1 : 0, x0 = c.x + s * (ax - .1);
    for (const sz of [-1, 1]) for (let y = 0; y < gh; y += 1) L.push([gi, x0, y + .5, c.z + sz * (gw + .35), .7, .98, .7, y % 2, y]);
    const nz = Math.max(6, Math.round(2 * gw / .8)); for (let k = 0; k < nz; k++) { const z = -gw + (k + .5) * (2 * gw / nz); L.push([gi, x0, gh + .45, c.z + z, .7, .9, 2 * gw / nz - .04, k % 2, gh + 1]); L.push([gi, c.x + s * (ax + gd - .2), gh + .45, c.z + z, .5, .7, 2 * gw / nz - .04, (k + 1) % 2, gh + 2]); }
    const nx = Math.max(3, Math.round(gd / .8)); for (const sz of [-1, 1]) for (let k = 0; k < nx; k++) L.push([gi, c.x + s * (ax + (k + .5) * gd / nx), gh + .45, c.z + sz * (gw + .35), gd / nx - .04, .7, .5, k % 2, gh + 2 + k * .2]); }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .55, metalness: .25 }), L.length); m.castShadow = true; m.receiveShadow = true; m.userData.noLook = true;
  const ca = new THREE.Color(0xe0b020), cb = new THREE.Color(0x1c1b22);
  L.forEach((r, i) => { const [gi, x, y, z, w, h, d, alt, ord] = r; GBURST.cubes.push({ gi, p: new THREE.Vector3(x, y, z), s: new THREE.Vector3(w, h, d), alt, ord, k: 1, gone: false, col: alt ? 0x1c1b22 : 0xe0b020 }); m.setColorAt(i, alt ? cb : ca); gburSet(m, i); });
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ARN.g.add(m); GBURST.mesh = m; ARN.draws++; ARN.tris += L.length * 12; try { renderer.compile(m, camera, scene); } catch (e) {} }
function gburSet(m, i) { const C = GBURST.cubes[i], k = C.k; GBURST.S.copy(C.s).multiplyScalar(k); GBURST.M.compose(C.p, GBURST.Q, GBURST.S.lengthSq() > 0 ? GBURST.S : GBURST.V.set(1e-4, 1e-4, 1e-4)); m.setMatrixAt(i, GBURST.M); }
function gbBurst(g) { if (!GBURST.mesh || !g) return; const gi = g.x > 0 ? 0 : 1, bp = ARN.pos, m = GBURST.mesh; let n = 0;
  GBURST.cubes.forEach((C, i) => { if (C.gi !== gi || C.gone) return; const d = _gsA.copy(C.p).sub(bp), dist = Math.max(.5, d.length()); d.normalize(); d.y = Math.abs(d.y) * .5 + .45; d.normalize();
    const sp = 9 + 16 * Math.exp(-dist / 6), sz = Math.min(.9, Math.max(.35, Math.cbrt(C.s.x * C.s.y * C.s.z)));
    try { spawnDebris(C.p.x, C.p.y, C.p.z, d.x * sp + (Math.random() - .5) * 3, d.y * sp + Math.random() * 3, d.z * sp + (Math.random() - .5) * 3, C.col, sz, 3 + Math.random() * 1.5, 9); n++;
      if (dist < 6) spawnDebris(C.p.x, C.p.y, C.p.z, d.x * sp * 1.2, d.y * sp + 4, d.z * sp * 1.2, C.col, sz * .55, 2.4, 12); } catch (e) {}
    C.gone = true; C.k = 0; gburSet(m, i); });
  m.instanceMatrix.needsUpdate = true; GBURST.regrowAt[gi] = (typeof clock !== 'undefined' ? clock : 0) + (GS.mode === 'FULL' ? GS.pause + .45 : 2.2);   /* (FULL: in the countdown, after the fade: seen) */ GBURST.last = { gi, n };
  try { sfxSet('boom', .9, .75, .85); } catch (e) {} shake = Math.max(shake, .6); }
function gburTick(dt) { if (!GBURST.on) return; gburBuild(); if (!GBURST.mesh) return; const m = GBURST.mesh, now = typeof clock !== 'undefined' ? clock : 0; let dirty = false;
  GBURST.cubes.forEach((C, i) => { if (!C.gone) return; const t0 = GBURST.regrowAt[C.gi]; if (!t0 || now < t0) return; const t = now - t0 - C.ord * .045; if (t <= 0) return; const u = Math.min(1, t / .25); C.k = u < 1 ? 1 - (1 - u) ** 3 : 1; if (u >= 1) C.gone = false; gburSet(m, i); dirty = true; });
  if (dirty) m.instanceMatrix.needsUpdate = true; }
setTimeout(() => { if (window.JAX) window.JAX.gburst = GBURST; }, 0);
arnLater(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'GOAL BURST: ' + (GBURST.on ? 'ON (the goal frame is cubes that blow apart, then rebuild)' : 'OFF') + ' -- reloads';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.goalburst', GBURST.on ? 'OFF' : 'ON'); } catch (er) {} location.reload(); }); perfRow('PLAYER & MOVES', b); }, 0);
