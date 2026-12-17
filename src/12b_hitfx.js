// ---------------------------------------------------------------- HIT FEEDBACK (his: "We need a better way to know if you're HITTING somebody. An AI character was fighting me
// and I can't tell if I'm hitting it or not. There needs to be a HIT REACTION, a SOUND, and a VISUAL. How do other games do it? Do they light up, flinch, flash?")
// The shooter's toolkit, through ONE path: onHit(target, dmg, dir, kind, at, { mine, killed }) -- called by the bot hurt (12 botHurt), the enemy hit feel
// (09 enemyHitFx, her bullets) and the online puppet hit (11 netHit + a KO back). target = { type: 'bot' | 'puppet' | 'enemy', ref }.
//  * ON THE TARGET (everyone's view): a bright MESH FLASH where it landed (09's EHIT slots -- one shared uniform set, nothing recompiles per hit; the heroes'
//    materials get the EHIT term once, at load), a FLINCH (a bot's chest + head kicked away from the blow, springing back), and on big hits (the blade, a blast,
//    2+ damage) a STAGGER: a short hit-react that cuts its kick and holds its trigger. Sparks at the point (12 botHurt).
//  * FOR THE SHOOTER (mine only): a HIT MARKER -- an X at the point it landed (at the crosshair while aiming over the shoulder) for ~.12 s, bigger + red on a
//    KILL; a HIT SOUND -- a crisp synthesized tick over a body thump (a metal ping on robots / enemies), a deeper two-note confirm on a kill, capped to one
//    per 45 ms; DAMAGE NUMBERS -- small, rising, fading, the hits on one target in a quick burst ADD UP into one number, a kill's number big and gold.
//  * The bots' HP BAR sits above the name, thin, and drops with a trailing white DAMAGE CHUNK that catches up a beat later.
// Perf panel: HIT MARKER ON / OFF, DMG NUMBERS ON / OFF (remembered).
const HFX = { marker: true, nums: true, tick: 0, list: [], pool: [], max: 12, rise: 1.1, life: .8, merge: .3 };
try { HFX.marker = localStorage.getItem('santa.hitmark') !== '0'; HFX.nums = localStorage.getItem('santa.dmgnum') !== '0'; } catch (e) {}
const hfxLayer = document.createElement('div'); hfxLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden'; document.body.appendChild(hfxLayer);
const hfxMark = document.createElement('div'); hfxMark.style.cssText = 'position:absolute;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;opacity:0;will-change:transform,opacity';
for (const r of [45, 135, 225, 315]) { const b = document.createElement('div'); b.style.cssText = `position:absolute;left:12px;top:0;width:2.5px;height:8px;border-radius:1px;background:#fff;box-shadow:0 0 3px rgba(0,0,0,.9);transform-origin:1.25px 13px;transform:rotate(${r}deg)`; hfxMark.appendChild(b); }
hfxLayer.appendChild(hfxMark); HFX.mk = { t: 0, d: .12, kill: false, x: 0, y: 0 };
const _hfxV = new THREE.Vector3();
function hfxScreen(p, out) { _hfxV.copy(p).project(camera); if (_hfxV.z > 1 || Math.abs(_hfxV.x) > 1.05 || Math.abs(_hfxV.y) > 1.05) return false; out.x = (_hfxV.x * .5 + .5) * innerWidth; out.y = (-_hfxV.y * .5 + .5) * innerHeight; return true; }
// the target's EHIT stand-in (09 enemyHitFx follows .pos while .alive)
function hfxG(T) { const r = T.ref; if (T.type === 'enemy') return r;
  if (!r._hfxG) r._hfxG = T.type === 'bot' ? { pos: r.pos, h: 1.8, get alive() { return !r.down; } } : { get pos() { return r.model ? r.model.position : _hfxV.set(0, -999, 0); }, h: 1.8, alive: true };
  return r._hfxG; }
function onHit(T, dmg, dir, kind, at, o = {}) { const mine = !!o.mine, killed = !!o.killed, r = T.ref;
  if (!at) { const b = T.type === 'bot' ? r.pos : T.type === 'puppet' && r.model ? r.model.position : r.pos; at = b ? b.clone().setY(b.y + 1.1) : null; }
  if (T.type !== 'enemy' && at) { try { enemyHitFx(hfxG(T), Math.max(1, dmg), dir, at, killed && mine, { blast: true }); } catch (e) {} }   /* the mesh flash (+ a kill's beat when it is mine) */
  if (T.type === 'puppet' && r.model) { const l = Math.hypot(dir.x, dir.z) || 1, k = Math.min(1.2, .5 + dmg * .25) * (kind === 'bullet' ? 1 : 1.7); r.flX = (r.flX || 0) + dir.x / l * k; r.flZ = (r.flZ || 0) + dir.z / l * k; }
  if (T.type === 'bot') { const l = Math.hypot(dir.x, dir.z) || 1, k = Math.min(1, .35 + dmg * .22) * (kind === 'bullet' ? 1 : 1.6);
    r.flX = (r.flX || 0) + dir.x / l * k; r.flZ = (r.flZ || 0) + dir.z / l * k;
    if (!killed && !r.kd) { const fwd = (dir.x * Math.sin(r.yaw) + dir.z * Math.cos(r.yaw)) / l, fromBack = fwd > .35;   /* pushed along its facing = hit from behind */
      const heavy = kind === 'blast' || dmg >= 4 || (kind === 'melee' && dmg >= 3), big = heavy || kind !== 'bullet' || dmg >= 2, moving = Math.hypot(r.vel.x, r.vel.z) > 1.5 && r.grounded;
      r.hitN = (r.hitN || 0) + 1; const hh = r.hitN % 2 ? 'hithead1' : 'hithead2';
      if (heavy) { r.kd = { ph: 'fly', back: !fromBack, t: 0 }; r.vel.y = Math.max(r.vel.y, 6); r.grounded = false; r.melHit = 0; }   /* KNOCKED DOWN: flies, lands, gets up (her own clips) */
      else if (big) { r.stagT = .42; r.melHit = 0; r.fireCd = Math.max(r.fireCd || 0, .35); botOnce(r, !fromBack && r.A.hitback ? 'hitback' : hh, .45); }   /* a full-body react */
      else botOnce(r, hh, .4, moving); } }   /* a small hit: the head-snap -- on the upper body while it runs, whole while it stands */
  if (!mine || !at) return;
  hitSound(T.type === 'enemy' ? 'metal' : 'body', killed);
  if (HFX.marker) { const M = HFX.mk, xh = document.getElementById('xhair'); M.t = killed ? .3 : M.kill && M.t > 0 ? M.t : .12; M.d = M.t; M.kill = killed || (M.kill && M.t > .12);
    if (xh && xh.classList.contains('on')) { M.x = innerWidth / 2; M.y = innerHeight / 2; } else if (!hfxScreen(at, M)) { M.x = innerWidth / 2; M.y = innerHeight / 2; } }
  if (HFX.nums && dmg > 0) hfxNum(r, at, dmg, killed); }
// a kill told back later (online: the victim's phone decides its KO)
function hitKill() { onHit({ type: 'puppet', ref: {} }, 0, _hfxV.set(0, 0, 1), 'bullet', camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10)), { mine: true, killed: true }); }
// ---- the sound (build 446, his: no procedural / synth sounds): ALL RECORDED (06 SNDS, audio/AUDIO.md) -- the HIT MARKER tick (a crisp click + a small
// metal tink + a touch of weight), over a BODY thud (players / bots) or a METAL ping off the shared bullet-impact set (robots / enemies); a kill adds the
// KILL CONFIRM (a blade shing + a bell glint over a low thump). One per 45 ms (the voice cap), a little pan + pitch jitter.
function hitSound(mat, killed) { const now = performance.now(); if (now - HFX.tick < 45) return; HFX.tick = now; if (typeof AC === 'undefined' || !AC) return;
  sfxPick('hm_tick', killed ? .55 : .5, .97, 1.06, .08);
  if (mat === 'metal') sfxPick('bh_metal', killed ? .45 : .32, 1.05, 1.25, .15); else sfxPick('hm_body', killed ? .6 : .42, .95, 1.08, .15);
  if (killed) sfxPick('hm_kill', .75, .98, 1.03, .1); }
// ---- damage numbers: pooled spans, projected every frame; a quick burst on one target adds up into one number
function hfxNum(ref, at, dmg, killed) { let N = HFX.list.find(n => n.ref === ref && n.t < HFX.merge && !n.killed);
  if (!N) { if (HFX.list.length >= HFX.max) { const old = HFX.list.shift(); old.el.style.opacity = 0; HFX.pool.push(old.el); }
    const el = HFX.pool.pop() || (() => { const s = document.createElement('div'); s.style.cssText = 'position:absolute;left:0;top:0;font:800 15px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000;white-space:nowrap;will-change:transform,opacity'; hfxLayer.appendChild(s); return s; })();
    N = { el, ref, p: at.clone(), dmg: 0, t: 0, ox: rand(-14, 14) }; HFX.list.push(N); }
  N.dmg += dmg; N.t = 0; N.pop = 1; N.killed = killed; N.p.copy(at);
  const v = N.dmg, txt = v >= 10 || Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1); N.el.textContent = txt;
  N.el.style.color = killed ? '#ffd34a' : v >= 3 ? '#ffe08a' : '#ffffff'; N.el.style.fontSize = (killed ? 24 : Math.min(22, 14 + v * 1.5)) + 'px'; }
const _hfxS = { x: 0, y: 0 };
function hfxTick(dt) { try { pfbTick(dt); } catch (e) { BOT.err = 'pfb ' + e.message; } /* her side (below) */ try { armTick(); } catch (e) { BOT.err = 'armor ' + e.message; } /* HERO ARMOR (below) */ try { vsaTick(); } catch (e) {} try { sppTick(); } catch (e) {} /* VERSUS AIM ASSIST: who is mid-dodge (12) */
  if (NET.on) for (const id in NET.peers) { const P = NET.peers[id]; if (P.model && (P.flX || P.flZ)) hfxPupFlinch(P, dt); }
  const M = HFX.mk; if (M.t > 0) { M.t -= dt; const u = Math.max(0, M.t / M.d), s = (M.kill ? 1.45 : 1) * (1 + .35 * u);
    hfxMark.style.opacity = Math.min(1, u * 2.2); hfxMark.style.transform = `translate(${M.x}px,${M.y}px) scale(${s})`;
    if (hfxMark._k !== M.kill) { hfxMark._k = M.kill; for (const b of hfxMark.children) b.style.background = M.kill ? '#ff3a4a' : '#fff'; } } else if (hfxMark.style.opacity !== '0') hfxMark.style.opacity = 0;
  for (let i = HFX.list.length - 1; i >= 0; i--) { const N = HFX.list[i]; N.t += dt; N.pop = Math.max(0, (N.pop || 0) - dt * 7);
    if (N.t > HFX.life || selecting) { N.el.style.opacity = 0; HFX.pool.push(N.el); HFX.list.splice(i, 1); continue; }
    _hfxV.copy(N.p); _hfxV.y += .35 + N.t * HFX.rise; if (!hfxScreen(_hfxV, _hfxS)) { N.el.style.opacity = 0; continue; }
    N.el.style.opacity = Math.min(1, (HFX.life - N.t) / .25); N.el.style.transform = `translate(${_hfxS.x + N.ox}px,${_hfxS.y}px) translate(-50%,-50%) scale(${1 + .45 * N.pop})`; } }
// ---- a bot's flinch: its chest + head kicked away from the blow (after its aim turn, 12 botAnim), springing back
function hfxFlinch(B, dt) { const fx = B.flX || 0, fz = B.flZ || 0; if (Math.abs(fx) + Math.abs(fz) < .005) return; const k = Math.exp(-11 * dt); B.flX = fx * k; B.flZ = fz * k;
  const ax = _hfxV.set(fz, 0, -fx); const a = Math.hypot(fx, fz); ax.divideScalar(a || 1); const ang = -Math.min(.6, a * .32); /* tipped back, away from the hit */
  if (B.bones.Spine2) botTurn(B.bones.Spine2, ax, ang * .6); if (B.bones.Head) botTurn(B.bones.Head, ax, ang * .5); }
// a remote player's predicted react: their chest + head kicked back from my hit, on top of the pose 11 netDraw just set (no pile-up: it is absolute each frame)
function hfxPupFlinch(P, dt) { const fx = P.flX, fz = P.flZ, k = Math.exp(-9 * dt); P.flX = fx * k; P.flZ = fz * k; if (Math.abs(fx) + Math.abs(fz) < .01) { P.flX = P.flZ = 0; return; }
  const a = Math.hypot(fx, fz), ax = new THREE.Vector3(fz / a, 0, -fx / a), ang = -Math.min(.75, a * .4); P.model.updateMatrixWorld(true);
  if (P.spine2) botTurn(P.spine2, ax, ang * .65); if (P.head) botTurn(P.head, ax, ang * .5); }
// ---- the heroes' materials take 09's EHIT term (the mesh flash on bots + puppets: their clones share these materials) -- once each, as they load
function hfxPatch() { for (const id in RECS) { const R = RECS[id]; if (R._hfx) continue; R._hfx = 1; R.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) ehitPatch(m); }); } }
setInterval(hfxPatch, 1000);

// ---------------------------------------------------------------- HER SIDE (his: "It needs to be OBVIOUS that you're getting shot: she needs to make NOISES, and the screen...
// I kept thinking the game reset; I was actually dying without noticing. After you die there should be a reset that says READY... GO.")
// Watched, not hooked: every new hit on her (P.hitN -- so a hit shows even in GOD mode, where it does no damage) and every drop of her HP.
//  * A HIT: a hurt GRUNT (5 recorded variants, one per .5 s at most), a red VIGNETTE pulse at the screen edges, a red ARC toward whoever hit her (a bot /
//    player that says where it is -- P.hitFrom -- else the way the blow pushed her), a small camera shake, the HP bar SHAKES (green -> amber -> red).
//  * LOW (25% or less): a HEARTBEAT (06 sfxLowHp), the picture drains of colour, the edges breathe red.
//  * DOWN: a dramatic beat -- slow motion (~.45 s at .3x), a groan, the screen dims, a centred K.O. card.
//  * BACK UP: READY... GO! (06 sfxReadyGo, GO! on its hit); control returns on GO (P.readyT holds the sticks, 10 update).
const PFB = { seen: null, hp: null, wasDown: false, voiceT: 0, beatT: 0, low: 0, pvx: 0, pvz: 0, arcs: [], cardT: 0, phase: '' };
const pfbLayer = document.createElement('div'); pfbLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden'; document.body.appendChild(pfbLayer); /* (477 fix) just over the 3D view, UNDER the HUD (4-6): the HUD is never dimmed */
const pfbDesat = document.createElement('div'); pfbDesat.style.cssText = 'position:absolute;inset:0;opacity:0;-webkit-backdrop-filter:saturate(.3);backdrop-filter:saturate(.3);-webkit-mask-image:radial-gradient(ellipse at center, transparent 58%, #000 100%);mask-image:radial-gradient(ellipse at center, transparent 58%, #000 100%)'; pfbLayer.appendChild(pfbDesat); /* (477) only the EDGES lose colour (a masked backdrop filter -- a phone without it shows nothing, never a grey sheet: the old mix-blend layer drew as a flat grey veil on iOS) */
const pfbVig = document.createElement('div'); pfbVig.style.cssText = 'position:absolute;inset:0;box-shadow:inset 0 0 min(7vw,7vh) min(2.2vw,2.2vh) rgba(255,16,48,.85);opacity:0'; pfbLayer.appendChild(pfbVig); /* (477) a THIN red edge (~10% in from each side), nothing over the middle */
const pfbDim = document.createElement('div'); pfbDim.style.cssText = 'position:absolute;inset:0;background:#05000a;opacity:0;transition:opacity .5s'; pfbLayer.appendChild(pfbDim);
for (let i = 0; i < 3; i++) { const a = document.createElement('div'); a.style.cssText = 'position:absolute;left:50%;top:50%;width:min(62vw,62vh);height:min(62vw,62vh);border-radius:50%;border-top:7px solid rgba(255,40,60,.95);filter:drop-shadow(0 0 6px rgba(255,0,40,.9));opacity:0;will-change:transform,opacity';
  pfbLayer.appendChild(a); PFB.arcs.push({ el: a, t: 0, ang: 0 }); }
/* (K, Colin on READY / GO: 'a little too big') ~60% of the old size (min(10vw, 55px) from min(17vw, 92px)), up at 24vh: clear of the centre of action */ const pfbCard = document.createElement('div'); pfbCard.id = 'pfbcard'; pfbCard.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 24vh);z-index:40;pointer-events:none;font:900 min(10vw,55px)/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;opacity:0;white-space:nowrap;will-change:transform,opacity';
document.body.appendChild(pfbCard);
function pfbCardShow(txt, col, glow) { const img = typeof bannerImg === 'function' ? bannerImg(txt.replace(/[^A-Za-z]/g, '')) : null; /* (760) its WORD as an image when images/ui/banner_<ko|ready|go>.webp exists */ if (img) pfbCard.innerHTML = `<img src="${img}" alt="${txt}" style="height:min(10vw,55px);width:auto;display:block">`; else pfbCard.textContent = txt; pfbCard.style.color = col; pfbCard.style.textShadow = `0 0 18px ${glow}, 0 0 4px #000, 0 3px 0 rgba(0,0,0,.6)`; PFB.cardT = 0; }
function pfbHurt(P, dmg) { const now = performance.now();
  sfxHurt(Math.max(1, dmg)); /* her grunt: the sound session's hurt set (06, build 449; it throttles itself) */
  PFB.vig = Math.min(.9, .6 + dmg * .1); shake = Math.max(shake, .1 + Math.min(.15, dmg * .04));
  try { hpEl.animate([{ transform: 'translateX(-50%)' }, { transform: 'translateX(calc(-50% - 5px))' }, { transform: 'translateX(calc(-50% + 5px))' }, { transform: 'translateX(calc(-50% - 3px))' }, { transform: 'translateX(-50%)' }], { duration: 260 }); } catch (e) {}
  // where it came from: the shooter (bots / players say), else against the push the blow gave her
  let fx = 0, fz = 0; if (P.hitFrom && now - (P.hitFromT || 0) < 400) { fx = P.hitFrom.x - P.pos.x; fz = P.hitFrom.z - P.pos.z; }
  else { fx = -(P.vel.x - PFB.pvx); fz = -(P.vel.z - PFB.pvz); if (Math.hypot(fx, fz) < 1) return; }
  camera.getWorldDirection(_hfxV); const cf = Math.atan2(_hfxV.x, _hfxV.z), hf = Math.atan2(fx, fz), ang = -(hf - cf);   /* 0 = in front (the top of the screen) */
  const A = PFB.arcs.reduce((a, b) => a.t < b.t ? a : b); A.t = 1; A.ang = ang; }
function pfbDeath() { try { sndStopFire('ko'); } catch (e) {} SLOW.t = .45; sfxDown(); /* the groan + the fall, stops the heartbeat (06) */ PFB.lowOn = false; pfbDim.style.opacity = .5; PFB.phase = 'ko'; pfbCardShow('K.O.', '#ffffff', 'rgba(255,30,60,.95)'); }
function pfbRespawn(P) { pfbDim.style.opacity = 0; if (typeof hubHere === 'function' && hubHere() && HUBG.on) { sfxReadyGo(); P.readyT = 0; PFB.phase = ''; return; } /* (1783) the HUB: no READY... GO (card, sting, voice) -- the hub greeting (06) */ sfxReadyGo(); /* the READY... GO! sting (06): GO! lands on its hit at HURTSND.goAt */
  P.readyT = HURTSND.goAt; PFB.phase = 'ready'; PFB.readyAt = performance.now(); pfbCardShow('READY...', '#bff8ff', 'rgba(40,220,255,.9)'); }
function pfbTick(dt) { const P = player, now = performance.now();
  if (selecting) { if (PFB.phase) { PFB.phase = ''; pfbCard.style.opacity = 0; pfbDim.style.opacity = 0; } pfbVig.style.opacity = 0; pfbDesat.style.opacity = 0; PFB.seen = null; return; }
  const n = P.hitN || 0; if (PFB.seen == null) PFB.seen = n; const hp = P.hp ?? HP.max;
  if (n > PFB.seen && !P.down && !((P.shBlockedN || 0) >= n) && !(typeof shWouldBlock === 'function' && shWouldBlock(P))) pfbHurt(P, Math.max(0, (PFB.hp ?? hp) - hp)); PFB.seen = n; /* (12e HOLD SHIELD) a blocked hit: no grunt / vignette / arc / shake */
  const isDown = P.down > 0; if (isDown && !PFB.wasDown) pfbDeath(); if (!isDown && PFB.wasDown) pfbRespawn(P); PFB.wasDown = isDown;
  PFB.hp = hp; PFB.pvx = P.vel.x; PFB.pvz = P.vel.z;
  // READY... GO!
  if (P.readyT > 0) { P.readyT -= dt; if (P.readyT <= 0 && PFB.phase === 'ready') { PFB.phase = 'go'; pfbCardShow('GO!', '#ffe14a', 'rgba(255,170,0,.95)'); } }
  if (PFB.phase) { PFB.cardT += dt; const u = PFB.cardT, life = PFB.phase === 'go' ? .7 : PFB.phase === 'ko' ? 99 : 9, inK = Math.min(1, u / .12);
    const s = (PFB.phase === 'go' ? 1 + .6 * Math.max(0, .15 - u) * 6 : 1.35 - .35 * inK);
    pfbCard.style.opacity = Math.min(inK, Math.max(0, (life - u) / .25)); pfbCard.style.transform = `translate(-50%,-50%) scale(${s})`;
    if (PFB.phase === 'go' && u > life) { PFB.phase = ''; pfbCard.style.opacity = 0; } }
  // the vignette pulse, the arcs, LOW health (heartbeat + the colour drains + the edges breathe)
  const low = !isDown && hp > 0 && hp <= HP.max * .2; /* (477) 20% or less */ PFB.low = damp(PFB.low, low ? 1 : 0, 3, dt);
  { /* the heartbeat (06 sfxLowHp): on with k = closeness to death, off when she climbs out; sfxDown stops it at the K.O. */ const k = clamp(1 - hp / (HP.max * .25), 0, 1); if (low && (!PFB.lowOn || Math.abs(k - (PFB.lowK ?? -1)) > .05)) { sfxLowHp(true, k); PFB.lowK = k; } if (!low && PFB.lowOn && !isDown) sfxLowHp(false); PFB.lowOn = low; }
  if (low) { PFB.beatT -= dt; if (PFB.beatT <= 0) { PFB.beatT = .82; PFB.vig = Math.max(PFB.vig || 0, .55); /* the edge pulses WITH the heartbeat */ } }
  PFB.vig = Math.max(0, (PFB.vig || 0) - dt * 5); pfbVig.style.opacity = Math.min(1, PFB.vig + PFB.low * .2 + (isDown ? .6 : 0)).toFixed(3); /* a hit: up, gone in ~.15-.2 s */
  pfbDesat.style.opacity = (PFB.low * .8).toFixed(3);
  for (const A of PFB.arcs) { if (A.t <= 0) { if (A.el.style.opacity !== '0') A.el.style.opacity = 0; continue; } A.t = Math.max(0, A.t - dt * 1.3);
    A.el.style.opacity = Math.min(1, A.t * 1.6); A.el.style.transform = `translate(-50%,-50%) rotate(${A.ang}rad) scale(${1 + (1 - A.t) * .08})`; } }

// ---- THE PERF PANEL (last)
{ const row = document.querySelector('#perf .prow');
  if (row) for (const [k, key, name] of [['marker', 'santa.hitmark', 'HIT MARKER'], ['nums', 'santa.dmgnum', 'DMG NUMBERS']]) { const b = document.createElement('button'); const lbl = () => b.textContent = name + ' ' + (HFX[k] ? 'ON' : 'OFF'); lbl(); row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HFX[k] = !HFX[k]; try { localStorage.setItem(key, HFX[k] ? '1' : '0'); } catch (er) {} lbl(); }); } }
if (window.JAX) Object.assign(window.JAX, { HFX, onHit });
// ---------------------------------------------------------------- HERO ARMOR (Colin, Dec 6: "hard to tell if you're even hitting them... uneventful, not nearly as fun as
// blowing up the robots" -> "HERO ARMOR: each hit a loud THUD, armor pieces actually break off and land on the ground, kickback, impact sound + sparks").
// Every hero body -- hers, every puppet (teammate / opponent), every bot -- wears ARM.n PLATES (chest, back, both shoulders, both thighs, both shins), dark
// metal, fixed to its bones (placed once from the body's own proportions, then they move with the bones). How many show follows the body's HEALTH:
// ceil(hp / max * n). Health is already streamed (her pose, the bots' states), so every phone pops the same plates with no new message: a plate that goes
// BREAKS OFF -- the plate itself tumbles to the ground as a chunk of its own size, with shards, sparks and a heavy metal THUD (louder near you) and a
// small camera kick. Any health drop without a plate going still thuds + sparks on the body. A respawn (full health) puts them all back. They burst with
// the body on a death (11 netBodyBurst takes every gear mesh). Hidden on the title. Perf PLAYER & MOVES: HERO ARMOR ON / OFF, ARMOR PLATES (n).
// (Colin, after 1013: "the plates aren't what I meant -- armour that's PART of each character's skin, coming off as pieces", for the hero rebuild as base mesh +
// armour pieces later) -> the PLATES are OFF by default (the switch stays, for testing), but the HIT FEEL stays for every hero: each health drop thuds, sparks,
// and throws CHUNKS OFF THE BODY in that hero's OWN colours (sampled once from its skin's textures: armHue), so they read as bits of THEIR armour.
const ARM = { on: (() => { try { return localStorage.getItem('santa.armor2') === '1'; } catch (e) { return false; } })(), n: 8, mat: null, geo: null, chunks: (() => { try { return localStorage.getItem('santa.armchunk') !== '0'; } catch (e) { return true; } })() };
try { const v = +localStorage.getItem('santa.armorn'); if (v >= 2 && v <= 8) ARM.n = v; } catch (e) {}
// the PLATE: a rounded slab with bevelled edges (unit size), gunmetal faces + a thin neon TRIM on its rim (the extrude's side group) -- armour, not a box
function armMat() { return ARM.mat || (ARM.mat = [new THREE.MeshStandardMaterial({ color: 0x4a5060, metalness: .85, roughness: .32, emissive: 0x0a0610 }), new THREE.MeshStandardMaterial({ color: 0xff4fc8, emissive: 0xff2aa8, emissiveIntensity: .9, metalness: .3, roughness: .4 })]); }
function armGeo() { if (ARM.geo) return ARM.geo; const r = .22, sh = new THREE.Shape(); sh.moveTo(-.5 + r, -.5); sh.lineTo(.5 - r, -.5); sh.quadraticCurveTo(.5, -.5, .5, -.5 + r); sh.lineTo(.5, .5 - r); sh.quadraticCurveTo(.5, .5, .5 - r, .5); sh.lineTo(-.5 + r, .5); sh.quadraticCurveTo(-.5, .5, -.5, .5 - r); sh.lineTo(-.5, -.5 + r); sh.quadraticCurveTo(-.5, -.5, -.5 + r, -.5);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .55, bevelEnabled: true, bevelThickness: .22, bevelSize: .1, bevelSegments: 2, curveSegments: 4 }); g.center(); g.computeBoundingBox(); const bb = g.boundingBox; g.scale(1 / (bb.max.x - bb.min.x), 1 / (bb.max.y - bb.min.y), 1 / (bb.max.z - bb.min.z)); return ARM.geo = g; }
function armBone(root, re) { let b = null; root.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; }
// build the plates on a body (its current pose -- an idle / run stance is fine)
function armBuild(root) { if (root.userData.arm) return root.userData.arm; const A = root.userData.arm = { plates: [], ok: false }; root.updateMatrixWorld(true);
  const B = n => armBone(root, n), hips = B(/Hips$/), sp = B(/Spine2$/), la = B(/LeftArm$/), ra = B(/RightArm$/), lu = B(/LeftUpLeg$/), ru = B(/RightUpLeg$/), ll = B(/LeftLeg$/), rl = B(/RightLeg$/), lf = B(/LeftFoot$/), rf = B(/RightFoot$/);
  if (!hips || !sp) return A; const W = o => o.getWorldPosition(new THREE.Vector3()), H = W(hips), S = W(sp), T = Math.max(.12, H.distanceTo(S)), q = root.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q).setY(0).normalize(), side = new THREE.Vector3(1, 0, 0).applyQuaternion(q).setY(0).normalize(), up = new THREE.Vector3(0, 1, 0);
  // THE BODY'S OWN SURFACE: the posed skin's vertices (a sample), so a plate sits ON this hero's chest / back / thigh, whatever its build
  const V = []; { const _v = new THREE.Vector3(); root.traverse(o => { if (!o.isSkinnedMesh || !o.visible || o.userData.xray || o.userData.shl || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 2500));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, _v); V.push(_v.clone().applyMatrix4(o.matrixWorld)); } }); }
  const surf = (c, dir, r) => { let best = 0; const _d = new THREE.Vector3(); for (const v of V) { _d.subVectors(v, c); const t = _d.dot(dir); if (t <= 0) continue; const lat = _d.addScaledVector(dir, -t).length(); if (lat < r && t > best) best = t; } return best; };
  const onSkin = (c, dir, r, d, cap = 1.2) => c.clone().addScaledVector(dir, (V.length ? Math.min(surf(c, dir, r), T * cap) : T * .4) + d * T * .5);     /* the surface + half the plate's thickness */
  const mk = (bone, at, w, h, d) => { if (!bone) return; const m = new THREE.Mesh(armGeo(), armMat()); m.scale.set(w * T, h * T, d * T); m.position.copy(at); m.quaternion.copy(q); m.castShadow = true; m.userData.armor = 1; m.frustumCulled = false; scene.add(m); m.updateMatrixWorld(true); bone.attach(m); A.plates.push({ m, on: true }); };
  const back = fwd.clone().negate(), cS = S.clone().addScaledVector(up, -.12 * T);
  mk(sp, onSkin(cS, fwd, .22 * T, .12), .95, .62, .12);      /* chest */
  mk(sp, onSkin(cS, back, .22 * T, .12), .9, .66, .12);      /* back */
  for (const b of [la, ra]) if (b) mk(b, onSkin(W(b), up, .12 * T, .18, .32), .5, .2, .52);     /* shoulders: on top of the joint */
  for (const [a, b] of [[lu, ll], [ru, rl]]) if (a && b) mk(a, onSkin(W(a).lerp(W(b), .5), fwd, .12 * T, .14), .42, .66, .14);    /* thighs */
  for (const [a, b] of [[ll, lf], [rl, rf]]) if (a && b) mk(a, onSkin(W(a).lerp(W(b), .45), fwd, .1 * T, .12), .34, .6, .12);     /* shins */
  const ord = A.plates.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } A.ord = ord; A.ok = A.plates.length > 0; A.T = T; return A; }
function armStrip(root) { const L = []; root.traverse(o => { if (o.userData && o.userData.armor) L.push(o); }); for (const o of L) o.removeFromParent(); delete root.userData.arm; }     /* a clone of a body carries none of its plates */
// the plates a body should show for this health: plates go in its own (shuffled) order, come back on a refill
function armHp(root, hp, max, show) { if (!root) return; const ud = root.userData; if (ud.hpSeen == null) ud.hpSeen = hp;
  const A = ARM.on && show ? armBuild(root) : ud.arm; let broke = false;
  if (A && A.ok) { const n = Math.min(ARM.n, A.plates.length), keep = ARM.on ? Math.ceil(clamp(hp / Math.max(1, max), 0, 1) * n) : 0;
    for (let k = 0; k < A.ord.length; k++) { const Pl = A.plates[A.ord[k]], want = k < keep && show;
      if (Pl.on && !want) { Pl.on = false; Pl.m.visible = false; if (show && hp < ud.hpSeen && hp > 0) { armBreak(Pl.m, A.T); broke = true; } }
      else if (!Pl.on && want) { Pl.on = true; Pl.m.visible = true; } } }
  if (show && hp < ud.hpSeen && hp > 0) { const T = A && A.T || .27; armThud(root, T, broke); if (ARM.chunks) armChunks(root, T, ud.hpSeen - hp); } ud.hpSeen = hp; }
// THE HERO'S OWN COLOURS: its skin's base colour textures, sampled once (8 x 8 each), the most coloured few kept (a plain material: its colour)
function armHue(root) { if (root.userData.hue) return root.userData.hue; if (!root.userData.hueQ) { root.userData.hueQ = 1; setTimeout(() => { try { armHueNow(root); } catch (e) { root.userData.hue = [0x8a8a96, 0x4a4e5c]; } }, 400); } return [0x8a8a96, 0x5a5e6c, 0x3a3e4c]; } /* (E) the texture sampling (a GPU readback) never runs on the hit frame */
function armHueNow(root) { const C = []; const cv = document.createElement('canvas'); cv.width = cv.height = 8; const g = cv.getContext('2d', { willReadFrequently: true });
  root.traverse(o => { if (!o.isSkinnedMesh || o.userData.xray || o.userData.shl) return; for (const m of [].concat(o.material)) { if (!m) continue; const img = m.map && m.map.image;
      if (img && (img.width || img.videoWidth)) { try { g.clearRect(0, 0, 8, 8); g.drawImage(img, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) C.push([d[i], d[i + 1], d[i + 2]]); } catch (e) {} }
      else if (m.color) { const c = m.color; C.push([c.r * 255, c.g * 255, c.b * 255]); } } });
  const sat = c => Math.max(...c) - Math.min(...c) + Math.max(...c) * .25; C.sort((a, b) => sat(b) - sat(a)); const out = []; for (const c of C) { if (out.length >= 5) break; if (out.every(o => Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) + Math.abs(o[2] - c[2]) > 90)) out.push(c); }
  return root.userData.hue = out.length ? out.map(c => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2])) : [0x8a8a96, 0x4a4e5c]; }
// the CHUNKS: from points on its skin, off the side away from the shot's camera, in its colours (more on a bigger hit)
const _armV = new THREE.Vector3();
function armChunks(root, T, dmg) { const src = []; root.traverse(o => { if (o.isSkinnedMesh && o.visible && !o.userData.xray && !o.userData.shl && o.geometry && o.geometry.attributes.position) src.push(o); }); if (!src.length) return;
  const hue = armHue(root), c = root.getWorldPosition(new THREE.Vector3()); c.y += T * 3; const away = c.clone().sub(camera.position).setY(0).normalize(), n = clamp(3 + Math.round(dmg * 1.5), 3, 9);
  for (let q = 0; q < n; q++) { const m = src[Math.floor(Math.random() * src.length)]; m.getVertexPosition(Math.floor(Math.random() * m.geometry.attributes.position.count), _armV); _armV.applyMatrix4(m.matrixWorld);
    const out = _armV.clone().sub(c).setY(0).normalize().multiplyScalar(.6).add(away).normalize();
    spawnDebris(_armV.x, _armV.y, _armV.z, out.x * rand(2.5, 5), rand(2.5, 6), out.z * rand(2.5, 5), hue[Math.floor(Math.random() * hue.length)], Math.max(.05, T * rand(.12, .26)), rand(1.6, 2.6), 13); } }
const _armP = new THREE.Vector3(), _armS = new THREE.Vector3();
function armBreak(m, T) { m.getWorldPosition(_armP); m.getWorldScale(_armS); const out = _armP.clone().sub(camera.position).setY(0).normalize().multiplyScalar(-1);     /* off the side facing the shooter's camera, toward... away from it */
  spawnDebris(_armP.x, _armP.y, _armP.z, -out.x * rand(2, 4) + rand(-1.5, 1.5), rand(3, 6), -out.z * rand(2, 4) + rand(-1.5, 1.5), 0x2c2f3a, Math.max(_armS.x, _armS.y) * .8, rand(2.5, 3.5), 12);     /* THE PLATE ITSELF, tumbling down */
  for (let q = 0; q < 5; q++) spawnDebris(_armP.x, _armP.y, _armP.z, rand(-3, 3), rand(2, 5), rand(-3, 3), q % 2 ? 0x4a4e5c : 0x1e2028, Math.max(.04, T * rand(.08, .16)), rand(1.4, 2.4), 14);
  for (let q = 0; q < 14; q++) spark(_armP.clone(), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.25, .5), rand(.2, .35), 8 + (q % 4), [2.6, 1.6, .6], { drag: 2.2 }); }
function armThud(root, T, broke) { root.getWorldPosition(_armP); _armP.y += T * 3; const d = _armP.distanceTo(camera.position), v = clamp(1 - d / 45, .15, 1);
  for (let q = 0; q < (broke ? 6 : 9); q++) spark(_armP.clone().add(new THREE.Vector3(rand(-.2, .2), rand(-.3, .3), rand(-.2, .2))), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.2, .4), rand(.15, .3), 8 + (q % 4), [2.4, 1.8, 1], { drag: 2.5 });
  sfxSet('imp_metal', (broke ? .85 : .6) * v, .55, .7); if (typeof sfxThud === 'function') sfxThud(); if (broke) { sfxSet('slam', .45 * v, .9, 1.05); if (d < 25) shake = Math.max(shake, .06); } }
// every frame: hers, every puppet's, every bot's
function armTick() { const show = !selecting;
  if (model) { armHp(model, player.hp ?? HP.max, HP.max, show && !NET.koHid); }
  if (NET.on) for (const id in NET.peers) { const P = NET.peers[id]; if (P.model && P.hp != null) armHp(P.model, P.hp, HP.max, P.model.visible); }
  if (typeof BOT !== 'undefined') for (const B of BOT.list) if (B.m) armHp(B.m, B.hp, HP.max, B.root.visible && !B.down); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'HERO ARMOR PLATES: ' + (ARM.on ? 'ON (test: plates break off as health drops)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARM.on = !ARM.on; lb(); try { localStorage.setItem('santa.armor2', ARM.on ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'HIT CHUNKS: ' + (ARM.chunks ? 'ON (bits of their armour fly off on every hit)' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARM.chunks = !ARM.chunks; lc(); try { localStorage.setItem('santa.armchunk', ARM.chunks ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', c); }
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = 2; inp.max = 8; inp.step = 1; inp.value = ARM.n; inp.style.flex = '1'; const l = () => t.textContent = 'ARMOR PLATES ' + ARM.n; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { ARM.n = +inp.value; l(); try { localStorage.setItem('santa.armorn', ARM.n); } catch (er) {} }); r.append(t, inp); perfRow('PLAYER & MOVES', r); }, 0);
if (window.JAX) window.JAX.armor = { ARM, dbg: () => { const A = model && model.userData.arm; if (!A) return null; const h = model.getWorldPosition(new THREE.Vector3()); return { T: A.T, p: A.plates.map(p => { const w = p.m.getWorldPosition(new THREE.Vector3()), s = p.m.getWorldScale(new THREE.Vector3()); return [w.x - h.x, w.y - h.y, w.z - h.z, s.x, s.y, s.z, p.m.visible, p.m.parent && p.m.parent.name].map(v => typeof v === 'number' ? +v.toFixed(2) : v); }) }; }, info: () => { const f = r => r && r.userData.arm ? r.userData.arm.plates.filter(p => p.on).length + '/' + r.userData.arm.plates.length : '-'; return { me: f(model), bots: (typeof BOT !== 'undefined' ? BOT.list : []).map(B => f(B.m)) }; } };
// ---------------------------------------------------------------- KILL CALLOUTS (Colin, Dec 6: "it's not evident to me when I kill somebody... I think it says 'dropped'" -- that was the
// COMBO tally (09d), there was no kill notice at all). A kill of a HERO (another player in versus, a bot) by her now SLAMS a word onto the screen -- a scale-punch
// in from big + blurred, a chromatic pink / cyan edge, a shake + a beat of hit-stop -- with the victim under it, a KILL STING (a sub drop + a metal clang + a
// crack), the ANNOUNCER saying it, then her own HERO LINE (06 VOICES[..].kill: CYAN "Yeah!" / "Too slow." / "Lights out.", one set per voice profile).
// THE SET (one per kill, the first that applies): FIRST BLOOD (her first kill this session) > REVENGE (the one who last took her down) > MULTI KILL (4+ inside
// KF.win s) / TRIPLE KILL / DOUBLE KILL > KILLING SPREE (5 and 10 without going down) > SHATTERED (any other kill: they shatter, 11 netBodyBurst).
// Voices: audio/ann_* (the announcer: a deep public-domain Piper voice, pitched down, compressed, a short slap echo) + audio/kv_* (CREDITS.txt). One callout
// at a time (a newer one replaces it), the announcer at most once per .7 s, the hero line ~1 s later. Perf AUDIO: ANNOUNCER, HERO KILL LINES, CALLOUT VOLUME.
const KF = { on: true, ann: true, hero: true, vol: 1, stop: 0, win: 4.5, total: 0, streak: 0, multi: 0, multiT: 0, lastKiller: null, annT: 0, el: null };
try { const o = JSON.parse(localStorage.getItem('santa.kf') || 'null'); if (o) { if (o.ann != null) KF.ann = !!o.ann; if (o.hero != null) KF.hero = !!o.hero; if (o.vol >= 0 && o.vol <= 2) KF.vol = +o.vol; if (o.on != null) KF.on = !!o.on; if (o.stop >= 0 && o.stop <= 60) KF.stop = +o.stop; } } catch (e) {}
const KFW = { first: ['FIRST BLOOD', 'ann_first', '#ff3a4a'], revenge: ['REVENGE', 'ann_revenge', '#ffb43a'], multi: ['MULTI KILL', 'ann_multi', '#ff4fc8'], triple: ['TRIPLE KILL', 'ann_triple', '#ff4fc8'],
  double: ['DOUBLE KILL', 'ann_double', '#5affe0'], spree: ['KILLING SPREE', 'ann_spree', '#ffe23a'], shatter: ['SHATTERED', 'ann_shatter', '#ffffff'] };
function kfKill(name, key) { try { celeKill(); } catch (e) {} /* (12c) her KILL CELEBRATION */ if (!KF.on) return; const now = performance.now(); KF.multi = now - KF.multiT < KF.win * 1000 ? KF.multi + 1 : 1; KF.multiT = now; KF.streak++; KF.total++;
  let k = 'shatter'; if (KF.total === 1) k = 'first'; else if (key != null && key === KF.lastKiller) { k = 'revenge'; KF.lastKiller = null; } else if (KF.multi >= 4) k = 'multi'; else if (KF.multi === 3) k = 'triple'; else if (KF.multi === 2) k = 'double'; else if (KF.streak === 5 || KF.streak === 10) k = 'spree';
  const [word, snd, col] = KFW[k]; kfSlam(word, (name || 'THEM').toUpperCase(), col, k !== 'shatter'); kfSting(k !== 'shatter');
  if (KF.ann && now - KF.annT > 700) { KF.annT = now; setTimeout(() => { try { if (!annPlay(snd.slice(4), .95 * KF.vol)) { sfxSet(snd, .95 * KF.vol, .99, 1.01); VO.annEnd = AC.currentTime + 1.1; } } catch (e) {} }, 110); /* (VO) ElevenLabs first; annEnd: the hero waits for it */ }
  if (KF.hero) { const st = KF.streak; setTimeout(() => { try { heroBark({ k, streak: st }, .9 * KF.vol); } catch (e) {} }, KF.ann ? 260 : 120); } /* (BARKS, docs/VOICE_LINES.md 6) a tiered bark, never over the announcer */
  try { window.dispatchEvent(new CustomEvent('cy:score', { detail: { id: 'kill_' + k, mode: NET.on && NET.vs ? 'versus' : 'bots', victim: name || '', streak: KF.streak, multi: KF.multi, t: Date.now() } })); } catch (e) {} }
function kfDeath(killerKey) { KF.streak = 0; KF.multi = 0; if (killerKey != null) KF.lastKiller = killerKey; }
// (Colin on 1017: "the black slash blocks my view"; "something froze it for a minute") -> NO slab: the word alone, a heavy dark outline + a pink / cyan bevel edge,
// in the UPPER THIRD (off the centre of action, never over the target), short (1.1 s / 1.4 s big). No blur filter (an animated blur over big text is costly on
// phones). The HIT-STOP is off by default: perf KILL HITSTOP (0-60 ms) -- it also drives the shatter's beat (11 NETKO.beat).
function kfSlam(word, sub, col, big) { let el = KF.el; if (!el) { el = KF.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 13vh);transform:translateX(-50%);z-index:40;pointer-events:none;text-align:center;white-space:nowrap;display:none;will-change:transform,opacity';
    el.innerHTML = '<div class="w" style="font:900 italic clamp(26px,7.5vw,56px)/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;-webkit-text-stroke:2px rgba(8,0,12,.9);paint-order:stroke fill;padding:2px 8px"></div><div class="s" style="margin-top:4px;font:900 clamp(10px,2.6vw,14px)/1 system-ui,sans-serif;letter-spacing:.24em;color:#fff;-webkit-text-stroke:1px rgba(8,0,12,.85);paint-order:stroke fill"></div>'; document.body.appendChild(el); KF.w = el.querySelector('.w'); KF.s = el.querySelector('.s'); }
  KF.w.textContent = word; KF.s.textContent = sub; KF.w.style.color = col; KF.w.style.textShadow = '-2px 0 #ff2aa8, 2px 0 #36e8ff, 0 3px 0 rgba(8,0,12,.85)'; el.style.display = selecting ? 'none' : 'block';
  if (KF.anim) KF.anim.cancel(); if (KF.anim2) KF.anim2.cancel(); const T = big ? 1400 : 1100;
  KF.anim = KF.w.animate([{ transform: 'scale(2.4) rotate(-5deg)', opacity: 0 }, { transform: 'scale(.9) rotate(0deg)', opacity: 1, offset: .1 }, { transform: 'scale(1.06)', offset: .17 }, { transform: 'scale(1)', offset: .24 }, { transform: 'scale(1)', opacity: 1, offset: .78 }, { transform: 'translateY(-12px) scale(1.03)', opacity: 0 }], { duration: T, easing: 'ease-out' });
  KF.anim2 = KF.s.animate([{ opacity: 0 }, { opacity: 0, offset: .12 }, { opacity: .95, offset: .22 }, { opacity: .95, offset: .78 }, { opacity: 0 }], { duration: T });
  KF.anim.onfinish = () => { el.style.display = 'none'; }; shake = Math.max(shake, big ? .3 : .2); if (KF.stop > 0 && typeof HST !== 'undefined') HST.t = Math.max(HST.t, KF.stop / 1000); haptic(big ? 50 : 30); }
// THE KILL STING: a sub drop under it, a crack of noise, the metal clang (synth + the existing set: no file to load)
function kfSting(big) { if (typeof AC === 'undefined' || !AC) return; try { const t = AC.currentTime, v = .55 * KF.vol, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(36, t + .6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * (big ? 1.2 : .9), t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g); g.connect(OUT()); o.start(t); o.stop(t + .75);
    const n = Math.floor(AC.sampleRate * .14), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g2 = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = .8; g2.gain.value = v * .7; s.connect(f); f.connect(g2); g2.connect(OUT()); s.start(t);
    sfxSet('clang', .5 * KF.vol, .55, .62); if (big) sfxSet('slam', .55 * KF.vol, .7, .78); } catch (e) {} }
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.kf', JSON.stringify({ on: KF.on, ann: KF.ann, hero: KF.hero, vol: KF.vol, stop: KF.stop })); } catch (e) {} };
  for (const [k, on, off] of [['on', 'KILL CALLOUTS ON (the word slams in)', 'KILL CALLOUTS OFF'], ['ann', 'ANNOUNCER ON', 'ANNOUNCER OFF'], ['hero', 'HERO KILL LINES ON', 'HERO KILL LINES OFF']]) { const b = document.createElement('button'), lb = () => b.textContent = KF[k] ? on : off; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); KF[k] = !KF[k]; lb(); save(); }); perfRow('AUDIO', b); }
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = 0; inp.max = 2; inp.step = .1; inp.value = KF.vol; inp.style.flex = '1'; const l = () => t.textContent = 'CALLOUT VOLUME ' + KF.vol.toFixed(1); l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { KF.vol = +inp.value; l(); save(); }); r.append(t, inp); perfRow('AUDIO', r);
  { const r2 = document.createElement('label'); Object.assign(r2.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t2 = document.createElement('span'), i2 = document.createElement('input'); t2.style.minWidth = '118px';
    i2.type = 'range'; i2.min = 0; i2.max = 60; i2.step = 5; i2.value = KF.stop; i2.style.flex = '1'; const l2 = () => t2.textContent = 'KILL HITSTOP ' + (KF.stop ? KF.stop + ' ms' : 'OFF'); l2(); for (const ev of ['pointerdown', 'touchstart']) i2.addEventListener(ev, e => e.stopPropagation());
    i2.addEventListener('input', () => { KF.stop = +i2.value; l2(); save(); }); r2.append(t2, i2); perfRow('PLAYER & MOVES', r2); }
  if (window.JAX) window.JAX.kf = { KF, kill: (n = 'VEX', k = null) => kfKill(n, k), death: k => kfDeath(k), hold: (ms = 450) => { for (const A of [KF.anim, KF.anim2, KF.anim3]) if (A) { A.pause(); A.currentTime = ms; } } }; }, 0);

// (E) the callout voices are DECODED AHEAD (once the audio context exists), not on the first kill
(function kfPre() { try { voLoad('ann'); } catch (e) {} const L = ['ann_shatter', 'ann_double', 'ann_triple', 'ann_multi', 'ann_spree', 'ann_revenge', 'ann_first', 'kv_cy', 'kv_pe', 'kv_ye', 'kv_qt', 'kv_xm', 'kv_br'];
  const go = () => { if (typeof AC === 'undefined' || !AC || typeof sndGet !== 'function') return false; let all = true; for (const k of L) for (const n of (SNDS[k] || [])) if (!(typeof sndWarm === 'function' ? sndWarm(n) : sndGet(n))) all = false; return all; };
  const T = setInterval(() => { try { if (go()) clearInterval(T); } catch (e) {} }, 1500); })();
