// ---------------------------------------------------------------- CHARACTER SELECT (the first screen)
let selecting = true;
/* (2035, for the Construct worker's hub platform-swap) THE TITLE POSE OUTSIDE THE TITLE: TPOSE.ext (heroTitleMode) makes the hero's select-screen look run in
   play -- animate's title branches (the select dance + its layers, the gun down), the post-mixer chain (heroTitlePose), her scale + floor (heroTitleGround)
   and the hero-change swarm (heroSwap) -- anchored on TPOSE.root / TPOSE.scene instead of selRoot / stage. tposeOn() is what those read instead of selecting. */
const TPOSE = { ext: false, root: null, scene: null, swap: null };
function tposeOn() { return selecting || TPOSE.ext; }
function tAnc() { return (TPOSE.ext && TPOSE.root) || selRoot; }
function tScn() { return (TPOSE.ext && TPOSE.scene) || stage; }
function tRec() { return TPOSE.ext ? TPOSE.rec || RECS[charId] : RECS[selVarId()]; }
const SEL = { yaw: -.5, turn: .45 }; try { const v = parseFloat(localStorage.getItem('santa.tturn')); if (isFinite(v)) SEL.turn = v; } catch (e) {} /* (build 734, his: "they're facing 45 deg to the LEFT, closed off -- turn them the OTHER way, open to the camera"): turn flipped -.2 -> +.45 rad (~26 deg the other way); perf LOOK > TITLE TURN */ // (build 411) turn: radians off facing the camera (~11 deg, for shape; yaw is no longer used on the title) // (build 83: the OTHER way -- the launcher off to her far side, her face toward the camera) // (build 79: 50 deg -- his RPG pose aimed it 24 deg off the camera, "pointed at the camera, can't really see her") // radians: turned toward his left, so his right shoulder (the launcher) comes round to the camera and the tube runs across the frame
const selEl = document.getElementById('select'), selName = document.getElementById('selname');
for (const id of ['selprev', 'selnext']) { const b = document.getElementById(id); if (b) b.addEventListener('pointerdown', () => { if (document.body.classList.contains('artarrows')) { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 140); } }, true); } /* (1234) the art arrows' press beat */
let selIdx = 0;
// (1129, his art: seven framed NAME-CARD banners, images/ui/heroes/<id>.webp, 1200x400) the hero's NAME CARD stands in for the name text on Choose Your Fighter:
// whatever sets #selname's text (the wheel's detent, the load, the picker), the card for that name shows in its place; a hero with no card (or GRIM: no hero
// yet) keeps the text. The text stays in the DOM (the menus mirror it). Perf LOOK: NAME CARDS ART / TEXT (santa.ncard)
const NCARD = { ids: ['santa', 'elf_red', 'elf_brown' /* (SANTA b135) lane C's 1200 x 400 name cards (images/ui/heroes/) */], art: (() => { try { return localStorage.getItem('santa.ncard') !== 'TEXT'; } catch (e) { return true; } })(), img: null, cur: null, ok: {}, file: { hero_new: 'grim' } };
function ncardSync() { const nm = (selName.textContent || '').replace(/\u2026|\.\.\.$/g, '').trim(), def = CHARS.find(c => c.name === nm), id = def && NCARD.ids.includes(def.id) && NCARD.ok[def.id] !== false ? def.id : null, on = !!(NCARD.art && id);
  if (!NCARD.img) { const im = new Image(); im.id = 'selcard'; im.alt = ''; im.decoding = 'async'; im.draggable = false; selName.parentNode.insertBefore(im, selName); NCARD.img = im; }
  if (on && NCARD.cur !== id) { const want = id; NCARD.img.onerror = () => { NCARD.ok[want] = false; ncardSync(); }; NCARD.img.src = './images/ui/heroes/' + ((NCARD.file || {})[id] || id) + '.webp?v=' + BUILD; NCARD.img.alt = nm; NCARD.cur = id; }
  document.body.classList.toggle('namecard', on); }
try { new MutationObserver(() => ncardSync()).observe(selName, { childList: true, characterData: true, subtree: true }); setTimeout(ncardSync, 0); for (const id of NCARD.ids) { const im = new Image(); im.src = './images/ui/heroes/' + ((NCARD.file || {})[id] || id) + '.webp?v=' + BUILD; } } catch (e) {}
/* (SANTA b105) once: a pick saved before Santa joined the roster is forgotten, so he is the first thing Colin sees */
try { if (!localStorage.getItem('santa.roster2')) { localStorage.setItem('santa.roster2', '1'); localStorage.removeItem('santa.char'); } } catch (e) {}
try { const MOVED = { cyanb: 'santa', cyan: 'santa', cyber2: 'santa', cyber3: 'santa', jax: 'santa', gillie: 'santa' }; /* (SANTA b109) heroes out of the roster -> SANTA */ let saved = localStorage.getItem('santa.char'); if (HVAR.lead[saved] && HVAR.lead[saved] !== saved) { localStorage.setItem('santa.var.' + HVAR.lead[saved], saved); saved = HVAR.lead[saved]; } /* (1579) a saved VARIANT: its hero's card, that variant chosen */ if (MOVED[saved]) { saved = MOVED[saved]; localStorage.setItem('santa.char', saved); } const i = CHARS.findIndex(c => c.id === saved); if (i >= 0) selIdx = i; } catch (e) {}
function selShow(i) {
  setTimeout(() => { try { voLoad(voKey()); } catch (e) {} }, 0); /* (1075) her lines start loading the moment she is shown */
  selIdx = (i + CHARS.length) % CHARS.length; const def = hvarCur(CHARS[selIdx]); /* (1579) the hero's chosen VARIANT */ setTimeout(heroPreload, 600); /* (860) the neighbours, so browsing stays snappy */
  try { if (HEROMEM.freeStep) { clearTimeout(TW.freeT); TW.freeT = setTimeout(heroTitleFree, 2500); } } catch (e) {} /* (1382, his: scrolled through ALL the heroes on Choose Your Baddie and the page reset) heroTitleFree ran only when the WHEEL landed (twLand): stepping through heroes any other way kept every one viewed. Now every settle frees the heroes off the wheel (her + neighbours + clip sources stay). Perf: HERO FREE ON STEP */
  if (RECS[def.id]) useChar(def.id);
  else { selName.textContent = CHARS[selIdx].name + '…'; loadChar(def).then(r => { try { heroWarm(r); } catch (e) {} if (hvarCur(CHARS[selIdx]) === def) useChar(def.id); }).catch(e => console.warn('hero load failed', def.id, e && e.message)); }
  if (typeof TW !== 'undefined' && !TW.landing && TW.pods) twSync(); // (880) a pick from elsewhere: the wheel faces it
}
// (1093) HOLD TO START (perf DEBUG: HOLD TO START 1.1 s / 0.8 / 1.5 / TAP)
const HOLDS = { on: (() => { try { const v = localStorage.getItem('santa.holdstart'); return !!v && v !== 'TAP'; } catch (e) { return false; } })(), /* (his: tabled -- TAP is the default again; HOLD stays on the switch for the iOS app + haptics) */ t: (() => { try { const v = +localStorage.getItem('santa.holdstart'); return v > 0 ? v : 1.1; } catch (e) { return 1.1; } })(), hum: null };
function holdHum(c, st) { try { if (st === 'off' || st === 'burst' || st === 'gone') { if (HOLDS.hum) { const H = HOLDS.hum; H.g.gain.setTargetAtTime(0, AC.currentTime, .05); setTimeout(() => { try { H.o.stop(); H.o2.stop(); } catch (e) {} }, 300); HOLDS.hum = null; } return; }
    if (!AC || AC.state !== 'running') return; if (!HOLDS.hum && c > .01) { const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o2.type = 'sine'; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(OUT()); o.start(); o2.start(); HOLDS.hum = { o, o2, f, g }; }
    const H = HOLDS.hum; if (!H) return; const t = AC.currentTime; H.o.frequency.setTargetAtTime(110 + c * 330, t, .03); H.o2.frequency.setTargetAtTime(220 + c * 660, t, .03); H.f.frequency.setTargetAtTime(500 + c * 3500, t, .05); H.g.gain.setTargetAtTime(c * .07, t, .04); } catch (e) {} } /* the charge hum, rising with the charge (joins once audio runs) */
for (const [id, d] of [['selprev', -1], ['selnext', 1]]) document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); selStep(d); });
// (880) one hero step: the WHEEL turns one detent (its tinks) when it is on, else the old swap
function selStep(d) { if (typeof TW !== 'undefined' && TW.on && TW.pods) twStep(d); else { selShow(selIdx + d); try { sfxSet('ui', .3, 1.2, 1.3); } catch (e) {} } }
// (build 364) START on the title opens the PLAY menu (MM, below); a scripted press (JAX.play(), the test tools) still goes straight in
document.getElementById('selplay').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); if (e.isTrusted || e.mmShot) mmOpen('main'); else selGo(); });
// (1122, his: "ONLINE -> 1v1 -> into the game: she's supposed to shoot the little robot, and she doesn't anymore") EVERY launch from the title goes through the FINAL SHOT:
// selGo(after) = selConfirm (she aims + shoots the robot, it blows up, ~0.7 s) THEN selGoNow + after(). Story, ROBUGS, every online path (quick match found, room START,
// PLAY NOW), anything that calls selGo. Skipped only by a sandbox's go=1 autoGo (selGo.direct) and when the title isn't up
function selGo(after) { if (!model || !selecting) return; try { sndHushLoops('mode press'); } catch (e) {} /* (1675) the title's loops faded on the audio clock at the PRESS (06) */ if (selGo.direct || TW.finalDone || !(typeof TGA !== 'undefined' && TGA.on)) { selGoNow(); if (typeof after === 'function') try { after(); } catch (e) {} return; }
  if (TW.confirming) return; selConfirm(() => { TW.finalDone = true; try { selGoNow(); if (typeof after === 'function') after(); } finally { TW.finalDone = false; } }); }
function selGoNow() { // into the world (PLAY STORY, and every online path once it has its room)
  if (!model || !selecting) return; try { twRevealEnd(); TW.rv.pend = false; } catch (e) {} try { tswEnd(); } catch (e) {} /* (MOUSSA build) and ENDS the title SWARM: its dissolve (TSW.D, on every hero material) stayed at 0 when play began mid-form (a sandbox's go=1, a quick START) -- tswTick only runs on the title, so the hero played fully discarded: INVISIBLE in game */ /* (894) leaving the title ENDS the hero-wheel reveal: its scan plane (TW.clip, on her materials) froze mid-scan when play began inside the 1 s reveal (a sandbox's &go=1 enters 350 ms after load; a quick PLAY after a turn) -- she played clipped away above her feet: INVISIBLE */ mmClose(true); if (model) { model.visible = true; model.position.set(0, 0, 0); model.scale.setScalar(1); const L = SELG.legs[charId]; if (L && L.set && L.hips.position.equals(L.set)) L.hips.position.copy(L.was); if (L) L.set = null; } /* (build 411) the title's feet-on-the-pad lift is the stage's alone; (493) so is its per-hero scale */
  if (typeof TGA !== 'undefined') TGA.st = tgaRest(); /* (856) her title gun back at rest (926: in hand by default) */
  selecting = false; /* (1060) her catchphrase moved to the hero-select pick (selVoice): not said again on the loading screen */ setWeapon(0); document.body.classList.remove('selecting'); // into the world with the PISTOL drawn player.yaw = 0;
  root.add(model); GFROOT.add(launcher); // off the stage, into the world
  portalArrive(); // (build 206) she steps out of the start portal
  try { MEMSAFE.mark('start:' + (NET.on || (typeof NETQ !== 'undefined' && NETQ.find) ? 'online' : 'story')); { /* (1425, his STORY crash loop on 1424: 'A problem repeatedly occurred') 'ok' only once she has been IN PLAY 10 s -- the play loader runs past 10 s on a phone,
     so a crash late in the load used to count as clean and the next boot did NOT fall back to LOW: a loop. Now any death from START to spawn + 10 s -> LOW next boot */
    let k = 0; const iv = setInterval(() => { try { if (selecting) { clearInterval(iv); return; } if (typeof WARMUP !== 'undefined' && WARMUP.hold) { k = 0; return; } if (++k >= 10) { clearInterval(iv); MEMSAFE.mark('ok'); } } catch (e) { clearInterval(iv); } }, 1000); } setTimeout(() => { if (!selecting) MEMSAFE.clean(); }, 120000); } catch (e) {} /* (971) the crash watch over START + the world's warm */
  try { titleFree(); heroFree(); } catch (e) { console.warn('title free', e); } /* (971) the PEAK at START: the title's own scenery + every hero she isn't wearing are DISPOSED before the world uploads + compiles (heroFree used to wait 4 s, i.e. after the warm) */
  try { PLOAD.pick = typeof selVarId === 'function' && CHARS[selIdx] ? selVarId() : charId; } catch (e) {} /* (1588, his: 'Cyan's card first, then Havoc's') the PICKED hero, even while her model is still loading and the stage shows the last one */
  playLoad(); /* (his: 'maybe we need a second loading screen') the PLAY LOADER covers the screen while every program play needs compiles (10) */ /* (frame-rate pass) the enemies / pickups that spawned behind the select screen compile now, in the step-in, not on their first frame in play (10 warmAll) */
  setTimeout(heroFree, 4000); /* (860) heroes nobody is wearing let go once play is under way */
  cubeZoneEnter(); voxEnter(); /* (build 248) ?sb=voxel (02b) */ // (build 229) ?zone=cube: onto the cube planet instead, the gravity field turned CUBE (05e)
}
document.body.classList.add('selecting');
loadChar(hvarCur(CHARS[selIdx])).then(r => { try { heroWarm(r); } catch (e) {} return r; }).then(async () => { /* (933) the boot waits for HER only: 932 also loaded both neighbours in parallel here and on his phone the texture decodes failed ('promise: Decoding failed', stuck on the loading screen) -- the neighbours come later, one at a time (heroPreload) */ /* (932, his: "pre-warm on the loading screen + preload the characters") her neighbours on the wheel load, parse + warm behind the loading screen */
  selShow(selIdx); if (TWARM.async) { try { await warmTitleAsync(); } catch (e) { warmTitle(); } } else warmTitle(); /* (1207) the shaders compile through compileAsync (KHR_parallel_shader_compile where the GPU has it): the loader keeps breathing */ /* (946) the title's warm only: the play world's textures upload at START (playLoad), not behind the title */ { const L = document.getElementById('load'); window.LOADDONE = true; const go = () => { L.classList.add('out'); setTimeout(() => L.remove(), 500); };
    /* (build 754, his: "when it's done loading there's a START button -- that way you can cue the music on that click; right now on the main screen you click and it doesn't make a noise"):
       the loaded screen waits for a tap on TAP TO START (the tap unlocks audio + starts the music, then fades into the title). Perf DEBUG: LOAD SCREEN START: TAP / AUTO (santa.loadtap); automation (webdriver) skips it */
    let tap = true; try { tap = localStorage.getItem('santa.loadtap') !== '0'; } catch (e) {} if (navigator.webdriver && !/[?&]tapstart/.test(location.search)) tap = false;
    /* (874, his: 'you click SANDBOX, pick a sandbox, and it takes you back to the start screen ... then you have to click PLAY STORY'): a sandbox launch (&go=1, 10 sbOpen) skips the tap AND the title: straight into play with the saved hero; the flag leaves the URL */
    const autoGo = /[?&]go=1\b/.test(location.search); if (autoGo) { tap = false; try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]go=1\b/, '').replace(/^&/, '?') + location.hash); } catch (e) {} }
    /* (build 769, his: "not lined up -- you press start, the whole thing moves up, you have to press it again, and the animation doesn't play in the right spot... only one tap"):
       ONE fixed box: PRESS (blinking) above a canvas the size of one flipbook frame, showing frame 0 (pulsing); ONE tap anywhere on the screen plays frames 0..15
       IN THAT SAME canvas (nothing is swapped, nothing moves), then the screen fades into the title. ?tapstart forces it under automation (for a check) */
    const FLIPS = { fps: 24, img: new Image() }; FLIPS.img.src = './images/ui/start_flip.webp?v=' + BUILD;
    if (autoGo) { selGo.direct = true; setTimeout(() => { selGo.direct = false; }, 20000); const tryGo = n => { if (selecting && model) selGo(); if (selecting && n < 80) setTimeout(() => tryGo(n + 1), 150); else go(); }; setTimeout(() => tryGo(0), 200); } /* (899) into play FIRST (its loader covers the screen), then the boot screen goes: the title never shows; retried until play has really begun */ else if (!tap) setTimeout(go, 350);
    else if (window.EMB && window.EMB.on) { /* (932) THE EMBLEM: loaded -> LOCK IN (PRESS START); one tap anywhere / A / START -> the keystone UNLOCK, then into the title */
      /* (936, his: 'satisfying, tactile clicks / ticks / metal locking into place, never a big metal bang'): the emblem's ticks = the UI tick, rising; the lock = a soft gun-latch click; the unlock = the rifle's latch, quiet */
      window.EMB.sfx = (k, i) => { try { if (k === 'tick') sfxSet('ui', .26, 1.05 + (i || 0) * .06, 1.08 + (i || 0) * .06); else if (k === 'latch') { sfxSet('eq_pistol', .32, 1.05, 1.12); sfxSet('ui', .3, .7, .74); } else if (k === 'unlatch') sfxSet('eq_rifle', .26, 1.1, 1.18); } catch (er) {} };
      window.EMB.lock(); let pressed = false, fired = false;
      /* (968) FINGER DOWN = the emblem opens (held = keeps opening / charging); RELEASE = the keystone burst, then the title. The pad / keys: a quick press + release */
      const down = e => { if (pressed) return; pressed = true; if (e && e.cancelable) e.preventDefault();
        try { audio(); } catch (er) {} try { if (typeof MUSIC !== 'undefined' && MUSIC.on && !MUSIC.started) musicStart(); } catch (er) {} window.EMB.press(); };
      /* (1093, his: "press and HOLD to charge it ... let go and it retracts; hold long enough, it glows, CLICKS and moves on") HOLD TO START: holding charges the emblem over
         HOLDS.t s; letting go early springs it back (and re-arms); full = the click + a haptic tick + the burst, then the title. The pad / keys: a press charges too (fire). TAP = the old tap */
      const hold = HOLDS.on; window.EMB.holdT = hold ? HOLDS.t : 0; window.EMB.onFull = () => { fired = true; holdHum(0, 'off'); go(); }; window.EMB.onCharge = (c, st) => holdHum(c, st);
      const up = e => { if (!pressed || fired) return; if (e && e.cancelable) e.preventDefault(); if (hold) { pressed = false; window.EMB.letGo(); return; } fired = true; window.EMB.release(go); };
      const fire = () => { down(); if (!hold) setTimeout(up, 320); };
      setTimeout(() => { L.style.pointerEvents = 'auto'; L.addEventListener('pointerdown', down); L.addEventListener('touchstart', down, { passive: false });
        for (const ev of ['pointerup', 'pointercancel', 'touchend', 'touchcancel']) L.addEventListener(ev, up); window.__lstartFire = fire; startPadHint(L, () => fired || pressed); }, 600); }
    else setTimeout(() => { const bar = document.getElementById('lbar'); if (bar) bar.style.transition = 'opacity .3s', bar.style.opacity = '0';
      const st = document.createElement('style'); st.textContent = `#lstart { position: absolute; left: 50%; top: 52%; transform: translateX(-50%); width: min(86vw, 560px); pointer-events: none; }
        #lstart img { display: block; width: 58%; height: auto; margin: 0 auto 2%; animation: lpressB 1.1s steps(1, end) infinite; } @keyframes lpressB { 50% { opacity: .15; } }
        #lstart canvas { display: block; width: 100%; height: auto; } #lstart canvas.idle { animation: lstartP 1.8s ease-in-out infinite; } @keyframes lstartP { 50% { opacity: .72; } }`;
      document.head.appendChild(st);
      const box = document.createElement('div'); box.id = 'lstart'; const pr = document.createElement('img'); pr.src = './images/ui/press_loaded.webp?v=' + BUILD; pr.alt = 'PRESS';
      const cv = document.createElement('canvas'); cv.className = 'idle'; box.appendChild(pr); box.appendChild(cv); L.appendChild(box); const g = cv.getContext('2d');
      const I = FLIPS.img; let cw = 0, ch = 0;
      const frame = f => { if (!cw) return; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(I, (f % 4) * cw, Math.floor(f / 4) * ch, cw, ch, 0, 0, cv.width, cv.height); };
      const ready = () => { cw = I.naturalWidth / 4; ch = I.naturalHeight / 4; const k = Math.min(3, (window.devicePixelRatio || 1) * box.clientWidth / cw); cv.width = Math.round(cw * k); cv.height = Math.round(ch * k); frame(0); };
      if (I.complete && I.naturalWidth) ready(); else I.addEventListener('load', ready, { once: true });
      let fired = false; const fire = e => { if (fired) return; fired = true; if (e) { e.preventDefault(); e.stopPropagation(); }
        try { audio(); } catch (er) {} try { if (typeof MUSIC !== 'undefined' && MUSIC.on && !MUSIC.started) musicStart(); } catch (er) {} try { sfxSure('cv_big', .75, .98, 1.02); sfxSure('ui', .5, 1.05, 1.15); } catch (er) {} /* (build 832, his: 'when you press start it needs to make a noise -- coins, a cash register, something satisfying') the volts payout cha-ching, waiting for its decode */
        pr.style.animation = 'none'; pr.style.transition = 'opacity .2s'; pr.style.opacity = '0'; cv.className = '';
        if (!cw) { go(); return; } const t0 = performance.now();
        (function step(now) { const f = Math.floor((now - t0) / 1000 * FLIPS.fps); if (f >= 16) { setTimeout(go, 90); return; } frame(f); requestAnimationFrame(step); })(t0); };
      L.style.pointerEvents = 'auto'; L.addEventListener('pointerdown', fire); L.addEventListener('touchstart', fire, { passive: false }); window.__lstartFire = fire;
      startPadHint(L, () => fired); }, 350); }
  heroPreload(); /* (860) only the neighbours now (HERO PRELOAD), not the whole roster: every hero kept resident cost ~22 MB of GPU texture each (206 MB at 859) */
}, err => { document.getElementById('lmsg').textContent = 'could not load ' + CHARS[selIdx].name + ': ' + (err.message || err); });

// THE AIR FLIP starts IN THE AIR: Mixamo's "Running Forward Flip" spends .33 s on the ground winding up; measured (tools/flipscan.py)
// the feet leave at .36 s and he is upright again by .90 s. Played from takeoff at 1.4x the whole spin is ~.39 s. Its hips are also
// flattened (stripRoot(clip, true)): the clip lifts them .85 m, which on top of the real jump read as floating.
const FLIP = { from: .36, to: .9, speed: 1.4 }; FLIP.dur = (FLIP.to - FLIP.from) / FLIP.speed;
// IN THE AIR (his, build 29: "he's just doing a pose"): a jump is under a second of air, and .45 s of it was the take-off clip, so
// the 3.6 s Floating loop never got going. Now the take-off clip is a flash and the loop plays fast enough to read as motion.
const AIR = { jumpFor: .12, floatSpeed: 1.0 }; // her Floating clips at their own pace (it was 1.8 -- once they ran at all)
// lean: radians per (m/s^2) of acceleration along his facing, a constant forward lean at full run, bank per (rad/s x speed) of turning
const LEAN = { acc: .006, run: .06, bank: .07, max: .2, rate: 8, dip: .012, dipMax: .16 };
// THE THROW (Mixamo "Throw", measured with tools/throwscan.py): the hand winds back and up to .70 s, is fastest (the release) at
// ~.86 s, and is through by 1.15 s. Cocked = played up to `cock` and held; the throw plays from there at `speed`; the grenade leaves
// the hand at `rel`.
const THROW = { cock: .70, rel: .86, done: 1.15, speed: 1.35, windup: 1.6 };
THROW.end = (THROW.done - THROW.cock) / THROW.speed; THROW.relT = (THROW.rel - THROW.cock) / THROW.speed;
const LOCO = { on0: .015, on1: .06, minMove: .2 }; // moveW ramps fully on between on0..on1 of top speed; the slowest move is minMove x RUN (~1.4 m/s, a walk)
// (build 769) THE DANCE + VICTORY JIGS (his: "when you kill certain things -- you destroy a base, the words come on screen -- we'll have them do a little dance,
// a quick little jig. Maybe a few jigs"). JIGS: slices of his dance clips (07 DANCE), one picked at random per big-kill banner (05d hiveToast / coreBlow call
// jigCue). Picked from dance_01 by measured motion (summed bone turn speed over 1.6 s windows, the top non-overlapping ones). A new Mixamo jig = one more row
// ({ clip, from, to }; clip = an act name). She jigs only grounded, standing, with no enemy within JIG.safeR m; ANY input (move / shoot / aim / jump / roll)
// cuts it with a quick blend (JIG.cut). DANCEB: the title dance's blend in / out (damp rate) and its rate (07 DANCE.song / bpm: on the song's beat).
const JIGS = [{ clip: 'dance', from: 2.5, to: 4.1 }, { clip: 'dance', from: 7.4, to: 9.0 }, { clip: 'dance', from: 12.8, to: 14.4 }, { clip: 'dance', from: 10.4, to: 12.0 }];
const JIG = { on: (() => { try { return localStorage.getItem('santa.jig') !== 'OFF'; } catch (e) { return true; } })(), cur: null, want: null, wait: 2.5, safeR: 6, cut: 16, inR: 9, outR: 7, last: -1, cutT: 0, n: 0 };
const DANCEB = { blend: 4.5, rate: () => DANCE.song / DANCE.bpm };
const DANCEN = new Set(['dance', 'groove', 'happy']); /* every whole-body dance act (no gun hold, the dance blend) */
/* (Colin, Dec 11) THE IDLE BOOGIE + THE BOOMBOX: standing still with no input for IDLED.delay s she starts a subtle boogie (Happy Idle, 'happy'); within
   IDLED.boomR m of a BOOMBOX for IDLED.boomDelay s she dances her own dance ('groove', her select dance). Any input (move / shoot / aim / jump / roll / melee /
   throw), a hit, leaving the ground or an enemy within JIG.safeR cuts it at once (the jig's quick blend). Perf PLAYER & MOVES: IDLE DANCE ON / OFF +
   IDLE DANCE DELAY (santa.idledance, santa.idledelay); SELECT DANCES: PER HERO / ONE (santa.seldance). */
const IDLED = { on: (() => { try { return localStorage.getItem('santa.idledance2') === 'ON'; } catch (e) { return false; } })(), delay: (() => { try { const v = +localStorage.getItem('santa.idledelay'); return v >= 3 && v <= 60 ? v : 12; } catch (e) { return 12; } })(),
  boomDelay: 2, boomR: 3.2, inR: 3.5, t: 0, bt: 0, cur: null, n: 0 };
function idleDanceTick(dt, speed01, rc) { const P = player; if (!IDLED.on || !rc || !model) { IDLED.cur = null; IDLED.t = IDLED.bt = 0; return null; }
  const busy = !P.grounded || P.kd || P.hitT > 0 || (P.hrdT > 0) || jigInput(speed01) || input.slide || input.rkHold || (typeof weapon === 'function' && weapon() === 'grenade' && typeof QN !== 'undefined' && QN.held) || jigThreat();
  if (busy) { if (IDLED.cur) JIG.cutT = .35; IDLED.t = IDLED.bt = 0; IDLED.cur = null; return null; }
  IDLED.t += dt; const nb = boomNear(P); IDLED.bt = nb ? IDLED.bt + dt : 0;
  if (IDLED.t > IDLED.delay * .5) ensureDanceAct(rc, 'happy', 'happy'); if (nb) ensureDanceAct(rc, 'groove', heroDance(rc.def.id));
  const want = nb && IDLED.bt > IDLED.boomDelay && act.groove ? 'groove' : IDLED.t > IDLED.delay && act.happy ? 'happy' : null; if (want && want !== IDLED.cur) IDLED.n++; IDLED.cur = want; return want; }
/* THE BOOMBOX: her own deployable one (05s BBG: N / the MUSIC button -- thrown, unfolded, playing): within IDLED.boomR m of it while it is OPEN */
function boomNear(P) { if (typeof BBG === 'undefined' || !(BBG.st === 'open' || BBG.st === 'unfold')) return null; const b = BBG.b; return Math.hypot(b.x - P.pos.x, b.z - P.pos.z) < IDLED.boomR && Math.abs(b.y - P.pos.y) < 1.5 ? b : null; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'IDLE DANCE: ' + (IDLED.on ? 'ON (after ' + IDLED.delay + ' s still; by a boombox after ' + IDLED.boomDelay + ' s)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); IDLED.on = !IDLED.on; try { localStorage.setItem('santa.idledance2', IDLED.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('IDLE DANCE DELAY', () => IDLED.delay, x => { IDLED.delay = x; l(); try { localStorage.setItem('santa.idledelay', String(x)); } catch (e) {} }, 1, 3, 60, x => x + ' s');
  const b2 = document.createElement('button'), l2 = () => b2.textContent = 'SELECT DANCES: ' + (SELDANCE.per ? 'PER HERO (each her own)' : 'ONE (everyone the same)'); l2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELDANCE.per = !SELDANCE.per; try { localStorage.setItem('santa.seldance', SELDANCE.per ? 'PER' : 'ONE'); } catch (er) {} l2(); }); perfRow('PLAYER & MOVES', b2);
  const rebuild = () => { for (const id in RECS) if (RECS[id].danceKey) RECS[id].danceKey.groove = null; };
  const bP = document.createElement('button'), lP = () => bP.textContent = 'SELECT DANCE POOL: ' + (SELDANCE.pool === 'TWO' ? 'TWO (HAVOC\'s groove / the original, alternating)' : 'ALL (the per-hero variety)'); lP();
  bP.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELDANCE.pool = SELDANCE.pool === 'TWO' ? 'ALL' : 'TWO'; try { localStorage.setItem('santa.seldpool', SELDANCE.pool); } catch (er) {} lP(); }); perfRow('PLAYER & MOVES', bP);
  const bU = document.createElement('button'), lU = () => bU.textContent = 'SELECT GUN ARM: ' + (!GUNUP.on ? 'CLIP (the dance\'s own arm)' : GUNUP.pose === 'HIGH' ? 'HIGH (1772: the arm up tall)' : 'UP (007: upper arm 45 down + out, forearm up)'); lU();
  bU.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!GUNUP.on) { GUNUP.on = true; GUNUP.pose = 'UP'; } else if (GUNUP.pose === 'UP') GUNUP.pose = 'HIGH'; else GUNUP.on = false; try { localStorage.setItem('santa.gunup', GUNUP.on ? 'UP' : 'CLIP'); localStorage.setItem('santa.gunpose', GUNUP.pose); } catch (er) {} rebuild(); lU(); }); perfRow('PLAYER & MOVES', bU);
  const bG = document.createElement('button'), lG = () => bG.textContent = 'SELECT DANCE GUN CLEAR: ' + (DGUN.on ? 'ON (baked: the gun arm eases out where it would pass into her)' : 'OFF'); lG();
  bG.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DGUN.on = !DGUN.on; try { localStorage.setItem('santa.dgun3', DGUN.on ? '1' : '0'); } catch (er) {} rebuild(); lG(); }); perfRow('PLAYER & MOVES', bG);
  if (typeof perfStep === 'function') { perfStep('DANCE AMOUNT (select dances: swing about the take\'s mean)', () => DAMT.k, x => { DAMT.k = Math.round(x * 100) / 100; try { localStorage.setItem('santa.damt', String(DAMT.k)); } catch (e) {} for (const id in RECS) if (RECS[id].danceKey) RECS[id].danceKey.groove = null; }, .1, .2, 1, x => Math.round(x * 100) + ' %');
    perfStep('DANCE SPEED (x each take\'s own: shuffle .75, pump .85, bounce .9)', () => DSPD.k, x => { DSPD.k = Math.round(x * 100) / 100; try { localStorage.setItem('santa.dspd', String(DSPD.k)); } catch (e) {} }, .05, .3, 1.2, x => x.toFixed(2) + 'x'); }
  const b3 = document.createElement('button'), l3 = () => b3.textContent = 'SELECT DANCE FEET: ' + (DFEET.on ? 'PLANTED (both flat at her rest stance, hips + knees dance)' : 'FREE (the take\'s own feet, the old plant)'); l3();
  b3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DFEET.on = !DFEET.on; try { localStorage.setItem('santa.dfeet', DFEET.on ? 'PLANTED' : 'FREE'); } catch (er) {} l3(); }); perfRow('PLAYER & MOVES', b3);
  const b5 = document.createElement('button'), l5 = () => b5.textContent = 'DANCE GUN CLEAR: ' + (GCLR.on ? 'ON (experimental: the gun arm / wrist turn out off her body)' : 'OFF (the dance\'s own arm)'); l5();
  b5.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GCLR.on = !GCLR.on; try { localStorage.setItem('santa.gclr2', GCLR.on ? '1' : '0'); } catch (er) {} l5(); }); perfRow('PLAYER & MOVES', b5);
  const b6 = document.createElement('button'), l6 = () => b6.textContent = 'DANCE HEAD LEVEL: ' + (DHEAD.on ? 'ON (no title head lift over any dance; groove: upward pitch x .35)' : 'OFF (the old: +30 deg title lift over the select dances)'); l6();
  b6.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DHEAD.on = !DHEAD.on; try { localStorage.setItem('santa.dhead', DHEAD.on ? '1' : '0'); } catch (er) {} for (const id in RECS) if (RECS[id].danceKey) RECS[id].danceKey.groove = null; l6(); }); perfRow('PLAYER & MOVES', b6);
  const b4 = document.createElement('button'), l4 = () => b4.textContent = 'DANCE GUN ARM: ' + (DARM.on ? 'DANCE (no hold while she dances; the gun rides in her hand)' : 'HOLD (the old raised hold over the dance)'); l4();
  b4.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DARM.on = !DARM.on; try { localStorage.setItem('santa.darm', DARM.on ? 'DANCE' : 'HOLD'); } catch (er) {} l4(); }); perfRow('LOOK', b4);
  if (window.JAX) Object.assign(window.JAX, { IDLED, SELDANCE, DANCES, DAMT, DSPD, DFEET, DARM, GCLR, DHEAD, DGUN, GUNUP, ensureDanceAct: (n, k) => ensureDanceAct(RECS[charId], n, k) }); }, 0);
function jigCue(why) { if (!JIG.on || selecting) return; JIG.want = clock; JIG.why = why; }
function jigThreat() { const P = player, r2 = JIG.safeR * JIG.safeR, near = p => p && (p.x - P.pos.x) ** 2 + (p.y - P.pos.y) ** 2 + (p.z - P.pos.z) ** 2 < r2;
  const lists = [typeof golems !== 'undefined' && golems, typeof robots !== 'undefined' && robots, typeof wasps !== 'undefined' && wasps];
  for (const L of lists) if (L) for (const e of L) if (e && e.alive !== false && !(e.dead) && near(e.pos || (e.g && e.g.position) || (e.mesh && e.mesh.position))) return true;
  if (typeof centis !== 'undefined') for (const C of centis) if (C.alive && C.trail && C.trail[0] && near(C.trail[0].p)) return true;
  return false; }
function jigInput(speed01) { const P = player; return speed01 > .12 || input.move.lengthSq() > .02 || input.firing || input.aiming || P.aimNow || input.jump || input.roll || input.swing || P.rollT > 0 || P.swingT < SWING.dur || !!P.mel || P.throwT < THROW.end || (typeof QN !== 'undefined' && QN.held); }
// per frame, from animate: starts a cued jig when it is safe, ends it on input / danger / its last frame; returns the jig playing (or null)
function jigTick(dt, speed01) { const P = player;
  if (JIG.cutT > 0) JIG.cutT -= dt;
  if (JIG.want != null && !JIG.cur) { if (!JIG.on || clock - JIG.want > JIG.wait || selecting) JIG.want = null;
    else if (P.grounded && !P.kd && !jigInput(speed01) && !jigThreat()) { const ok = JIGS.filter(j => act[j.clip]); if (ok.length) { let i = Math.floor(Math.random() * ok.length); if (ok.length > 1 && i === JIG.last) i = (i + 1) % ok.length; JIG.last = i; JIG.cur = Object.assign({ t: 0 }, ok[i]); JIG.n++; if (typeof sfxVoiceTaunt === 'function') sfxVoiceTaunt(); /* (870) the hero's taunt */ } JIG.want = null; } }
  if (JIG.cur) { const J = JIG.cur; J.t += dt; const stop = !JIG.on || selecting || !P.grounded || P.kd || P.hitT > 0 || jigInput(speed01) || jigThreat();
    if (stop || J.from + J.t * DANCEB.rate() >= J.to) { JIG.cutT = stop ? .35 : 0; JIG.cur = null; } }
  return JIG.cur; }
const BLEND = { flipOut: 15, base: 9, move: 13, land: 11, froll: 16, getup: 13, tuck: 16, seamIdle: .6, seamLoop: .1 };
const COMBAT = { hold: 1.4 };
// (build 59: no idle layer under his poses -- the rifle-pack aiming idle has a quick ~11 cm shift in it, the title-screen "hitch"; standing in
// his pose she BREATHES instead: a slow chest rise, POSE.breath rad at POSE.breathT s, fading out as she speeds up)
const POSTURE = { back: .14, head: .5 }; const _ID = new THREE.Quaternion();
/* (LGADD, Colin on Bunny's minigun: "it goes from straight to pointing LEFT, like a 90 deg turn") a LONG GUN (rifle / auto / MG / shotgun) on the rifle pose takes
   the run's additive motion WITHOUT the arms (07 rec.addL): measured on Bunny + MG, running forward firing straight, the gun swung 40-60 deg per stride and
   80-107 deg in a strafe blend. Perf PLAYER & MOVES: LONG GUN ARM SWAY OFF (gun on aim) / ON (the old swing). */
const LGADD = { on: (() => { try { return localStorage.getItem('santa.lgadd') !== '0'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'LONG GUN ARM SWAY ' + (LGADD.on ? 'OFF (gun on aim)' : 'ON (old swing)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LGADD.on = !LGADD.on; try { localStorage.setItem('santa.lgadd', LGADD.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }, 0);
const POSE = { add: .55, breath: .012, breathT: 3.6, addPistol: ['p_run', 'p_runb', 'p_strl', 'p_strr'], addRpg: ['run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr'] }; // seconds he keeps his aim facing after letting go of the aim
// the air DOWN SHOT: stick held down for `wait` ms; its own small kick up, then the blast below does the rest
const SLING = { at: .35, keep: .2, wait: 130, min: 3, max: 18, mode: 'sling' }; // mode (MENU > BOMB AIM, build 109): 'sling' = opposite the pull, 'direct' = where the thumb points
try { const v = localStorage.getItem('santa.sling'); if (v === 'direct') SLING.mode = v; } catch (e) {}
const DOWN = { wait: 110, cd: .5, kick: 1.2, pose: .35, launch: 1.1 }; // toned down (his, build 47: 'way too high')
// KNOCKDOWN: Mixamo "Getting Up From Back" lies still until 2.9 s and stands by 6.0 s; "Getting Up From Stomach" lies until 1.9 s and
// stands by 6.0 s (tools/lyscan.py); the back clip's head points behind him, the stomach clip's ahead (tools/headdir.py) -- which is
// exactly how a head-first flight lands. Played from the lying frame at `speed`.
const KD = { flatT: .3, tiltMax: 1.9, lift: 7, hip: .95, backFrom: 2.9, bellyFrom: 1.9, to: 6.0, speed: 1.7 };
KD.backDur = (KD.to - KD.backFrom) / KD.speed; KD.bellyDur = (KD.to - KD.bellyFrom) / KD.speed;
function kdW() { const d = RECS[charId] && RECS[charId].def.kd; return d || { backFrom: KD.backFrom, backTo: KD.to, bellyFrom: KD.bellyFrom, bellyTo: KD.to, speed: KD.speed }; }
// SPEED TIERS (her Mixamo set: walk -> jog -> run): the forward leg weight is shared out by speed; stride lengths are metres per cycle
const TIER = { walkTo: [.22, .42], runFrom: [.62, .85], len: { walk: 1.45, jog: 2.5, run: 3.4 } };
const SLIDE = { from: .3, speed: 1.15, dur: 1.05, v: 9, minSpeed: .55 }; // Running Slide: the run-in trimmed, the slide + recovery kept
const FROLL = { from: 0, speed: 1.3, dur: 1.04, at: -13, hurry: .7 }; // (his, build 58: it cut in mid-roll -- the clip's roll begins AT touchdown: hips pitched 65 deg by .3 s, 130 by .45 s, where it used to start)            // Falling To Roll: from touchdown; a landing faster than `at` m/s
const IDLE2 = { after: 10 };                                            // standing still this long -> her second idle
let runPhase = 0;
const STRIDE = { len: 3.1 }; // metres per full run cycle (two steps) at his size
function animate(dt, moveLocal, speed01) {
  if (!mixer) return;
  const lo = {}, up = {};
  const P = player;
  let over = null, overT = -1; // -1 = the state runs on its own clock (build 70: it was 0, which FROZE the air float + the knockdown flights on frame 0)
  const kw = kdW();
  if (P.kd) { if (P.kd.ph === 'fly') over = act.float_back ? (P.kd.back ? 'float_back' : 'float_belly') : 'float'; else { over = P.kd.back ? 'up_back' : 'up_belly'; overT = (P.kd.back ? kw.backFrom : kw.bellyFrom) + P.kd.t * kw.speed; } }
  else if (P.slideT > 0 && P.grounded) { over = act.slide ? 'slide' : 'roll'; overT = act.slide ? (SLT.on ? SLT.from : SLIDE.from) + (SLIDE.dur - P.slideT) * SLIDE.speed /* (the plasma slide: straight into the kick) */ : (SLIDE.dur - P.slideT) * 1.6; }
  else if (P.slam && !P.grounded && act.slam) { over = 'slam'; overT = SLAM.imp * Math.min(1, P.slam.t / P.slam.T); } // wind-up + drive, the blow at touchdown
  else if (P.slamAfter > 0 && act.slam) { over = 'slam'; overT = SLAM.imp + (SLAM.after - P.slamAfter) * SLAM.afterRate; } // the follow-through
  else if (P.slam && !P.grounded && act.chop) { over = 'chop'; overT = SWING.from; } // (no slam clip: the pickaxe raised overhead)
  else if (P.mel && act[P.mel.clip]) { over = P.mel.clip; overT = (P.mel.span0 || 0) * P.mel.len + P.mel.u * P.mel.len * (P.mel.span || 1); }
  else if (P.aflip && act.tuck && !P.aflip.fast) { over = P.aflip.settle && act.flip_open ? 'flip_open' : 'tuck'; overT = 0; }
  else if (P.frollT > 0 && P.grounded && act.fallroll) { over = 'fallroll'; overT = FROLL.from + (FROLL.dur - P.frollT) * FROLL.speed; }
  else if (P.hitT > 0 && act.hithead1 && P.grounded && !(typeof shWouldBlock === 'function' && shWouldBlock(P))) { over = P.hitN % 2 ? 'hithead2' : 'hithead1'; overT = .1 + (.55 - P.hitT) * 1.3; }
  else if (P.swingT < SWING.dur) { over = P.swingN % 2 ? 'sweep' : 'chop'; overT = SWING.from + P.swingT * SWING.speed; }
  else if (P.rollT > 0) { over = 'roll'; overT = (ROLLT - P.rollT) * 2.4; }
  else if (!P.grounded && P.flipT < FLIP.dur) { over = 'flip'; overT = FLIP.from + P.flipT * FLIP.speed; }
  else if (!P.sk && !P.grounded && P.jumpT < AIR.jumpFor) { over = 'jump'; overT = P.jumpT + .05; }
  else if (!P.sk && !P.grounded && P.air > .12 && !P.wr) over = 'float'; /* (build 256) on a wall she RUNS (07b_wallrun) */
  else if (!P.sk && P.landT < .22 && speed01 < .3) { over = 'land'; overT = P.landT + .25; }
  // (build: the AIRBORNE RULE) off the ground the base layer is ALWAYS an air clip -- never the idle / run / stand (a slide's recovery, a short hop, a step off)
  if (!over && !P.sk && !P.grounded && !P.wr && (P.air > .04 || P.vel.y > 1)) { over = P.jumpT < AIR.jumpFor ? 'jump' : 'float'; if (over === 'jump') overT = P.jumpT + .05; }
  // (769) THE DANCE: the title's (TITLE POSE DANCE), or a victory jig's slice -- whole body, no gun hold
  const jig = tposeOn() ? null : jigTick(dt, speed01);
  const rcD = RECS[charId]; if (tposeOn() && rcD && SELDANCE.per && tqDance()) ensureDanceAct(rcD, 'groove', heroDance(rcD.def.id)); /* (MORE DANCES) her own select dance, loaded once */
  const idleD = tposeOn() || jig ? null : idleDanceTick(dt, speed01, rcD);
  if (!over && act.dance && tposeOn() && tqDance()) over = SELDANCE.per && act.groove ? 'groove' : 'dance';
  else if (!over && jig && act[jig.clip]) { over = jig.clip; overT = jig.from + jig.t * DANCEB.rate(); }
  else if (!over && idleD && act[idleD]) over = idleD; /* (MORE DANCES) the idle boogie / the boombox */
  // the RPG / grenade hold owns the upper body unless a whole-body move (swing, roll, flip) is playing; in the air it only does while
  // he is aiming or has just shot
  const shooting = P.aimNow || input.firing || P.fireCd > -.4 || P.downT > 0; /* (build 849, his: "wearing the JETPACK, shooting the ROCKET LAUNCHER downward, she doesn't BEND DOWN when you're aiming"): a held DOWN aim (09 relDown keeps P.downT up) is shooting too -- in the air past .12 s the clip is 'float', which only takes the gun hold (so 09 aimChest / aimDown's bend) while shooting */
  const nade = weapon() === 'grenade' || nadeQuick(); /* (RB quick grenade from any weapon: the throw clip too) */
  const swapping = P.swapT < SWAP.half * 2 && !P.kd;
  const pis1 = !!ONEHAND[weapon()] /* (build 824) the UZI is held as the pistol; (906) any one-handed gun (09 ONEHAND) */, oneHand = RECS[charId] && pisOneHandOn(RECS[charId].def) && pis1; /* (build 645) ROBOTHEAD: the single pistol held like the duals' right gun -- plain clips, the right arm raised by code (09 pisOneHandTick) */
  const pis = n => pis1 && !oneHand && act.p_idle && PISMAP[n] || n; // the pistol's own upper body where she has it (DUAL: the plain clips -- arms down, code raises them)
  const idle2 = !over && act.idle2 && P.stillT > IDLE2.after && weapon() === 'grenade'; // (his: with a gun out the second idle swung the RPG / pistol about -- it waits for empty hands)
  // the PISTOL is only raised while shooting (his: "if you're not shooting she should just be running with my run animations"), then for
  // COMBAT.hold after the last shot; the RPG rides the shoulder all the time
  const pisDown = isPis() && !(P.aimNow || input.firing || P.downT > 0 || (P.shotT != null && clock - P.shotT < AIMUP.hold) /* (612) a touch shot: raised for its aim */ || (tposeOn() && !tqIdle())); /* (629) TITLE POSE IDLE: her own idle, the gun down */ /* (build 493) on the title EVERY hero stands in the upright ready stance (CYANIDE's own idle hunched + bowed her head: the 'looking down' look); the cursor aims it (titleAim) */ // (his, build 58: the moment the thumb leaves the right stick she runs free)
  const bare = weapon() === 'none'; /* (build 474, his: "she goes unarmed, but she's running around in a RIFLE POSE ... she should be running around UNARMED"): no gun = no hold, the plain runs */
  const holdUp = !DANCEN.has(over) && !P.kd && !swapping && !nade && !bare && !idle2 && !pisDown && !(MELCLIPS.includes(over) || over === 'slam' || over === 'tuck' || over === 'flip_open' || over === 'chop' || over === 'sweep' || over === 'roll' || over === 'flip' || over === 'slide' || over === 'fallroll' || over === 'hithead1' || over === 'hithead2') && (P.grounded || shooting || over === 'jump' || over === 'land');
  /* (05z) ON BLADES: his move brain's weight table (girlAnimMoves r159) is the base layer -- a move above (melee, a hit, a slide) still wins */
  const skT = !over && (P.sk || (typeof cskOn === 'function' && cskOn() && P.grounded && P.skc && SKFD.k > .6)) && act.sk_idle_normal && typeof skBrain === 'function' ? skBrain(P, dt, act) : null; /* (1744) + the city skates on the ground */
  if (over) lo[over] = 1;
  else if (skT) Object.assign(lo, skT.T);
  else {
    // 8-way around the facing: the plain leg runs carry the legs
    // (his, build 59: "the walk is crooked at low speed... the feet aren't really moving and the body just floats") -- the legs used to be
    // weighted by speed (an idle + walk half-blend = a shuffle); now they are FULLY on the moment she moves (moveW) and the stride is
    // paced by distance. Not aiming she faces where she goes, so the legs are pure forward (the turn lag used to blend in a strafe).
    const strafing = P.aimNow || input.firing || P.combatT > 0 || QN.held || (P.throwT < THROW.end + .2 && P.throwYaw != null); /* (build 470) the throw strafes too */
    const ang = strafing ? Math.atan2(moveLocal.x, moveLocal.y) : 0; // 0 = forward, +90 = his left
    const moveW = THREE.MathUtils.smoothstep(speed01, LOCO.on0, LOCO.on1);
    let f = ((ang / (Math.PI / 4)) % 8 + 8) % 8; const a0 = Math.floor(f) % 8, a1 = (a0 + 1) % 8; f -= Math.floor(f);
    for (const [sec, w] of [[RUNS[a0], (1 - f) * moveW], [RUNS[a1], f * moveW]]) for (const [k, m] of Object.entries(LEGMIX[sec])) lo[k] = (lo[k] || 0) + w * m;
    lo[nade || bare || pisDown || (RECS[charId] && RECS[charId].def.ownIdle) ? 'calm' : 'idle'] = 1 - moveW; // GRENADE out (or her own idle): a plain stand, not the rifle stance
    if (act.walk && act.jog && lo.legs_f) { // forward legs: walk -> jog -> run by speed
      const wf = lo.legs_f, a = THREE.MathUtils.smoothstep(speed01, TIER.walkTo[0], TIER.walkTo[1]), b = THREE.MathUtils.smoothstep(speed01, TIER.runFrom[0], TIER.runFrom[1]);
      lo.walk = wf * (1 - a); lo.jog = wf * a * (1 - b); lo.legs_f = wf * b; }
    if (idle2) { for (const k in lo) lo[k] = 0; lo.idle2 = 1; }
    if (holdUp) { up[pis(RUNS[a0])] = (1 - f) * moveW; up[pis(RUNS[a1])] = (up[pis(RUNS[a1])] || 0) + f * moveW; up[pis('idle')] = (up[pis('idle')] || 0) + 1 - moveW; }
  }
  if (over && holdUp) { // the legs do the move, the arms keep the launcher
    if (over === 'jump' || over === 'land') up[pis(over)] = 1; else up[pis('idle')] = 1;
  }
  if (skT && holdUp && (shooting || P.aimNow || !BLADES.armsFree)) up[pis('idle')] = 1; /* (Colin on 1625, CYAN: 'the pose is wrong' -- her pistol's raised hold sat over the skating body: arm up at her head, chest twisted) BLADES ARMS FREE (default): the gun's upper body only while she aims / shoots; else his skating arms */ /* on blades with a gun up: the skating legs, the gun's upper body */
  if (!holdUp) Object.assign(up, lo); // whole body together
  /* (Colin on 1666: "a very plain and simple straightforward idle, arms at your sides, like you're standing there like a normal human being") ON SKATES, calm (standing /
     coasting, no aim / fire): ONE writer for the WHOLE body -- BLADES.idleClip (the game's own plain idle), upper + lower; the skate idles' stance (a 75 deg shoulder
     twist, 13 deg forward lean, the crossed / behind-back arms) are only the VARIATIONS mode's */
    let skIdle = false; if (skT && skT.calm && !skT.vari && !over && BLADES.idleMode !== 'BACK' && !shooting && !P.aimNow && act[BLADES.idleClip]) { skIdle = true; const ic = BLADES.idleClip; /* (1680) one plain idle for every weapon */ /* (a long gun: the plain idle shoulders it -- idle2 hangs it at her side) */ for (const k in up) up[k] = 0; for (const k in lo) lo[k] = 0; const sp = BLADES.idleSplit && act[BLADES.idleUp] && act[BLADES.idleLo]; up[sp ? BLADES.idleUp : ic] = 1; lo[sp ? BLADES.idleLo : ic] = 1; } /* (05z SKATE IDLE SPLIT) hips + legs: the skate stance; spine up: the plain idle */   /* (+ HIS GUN POSE stays off it below: it was the 'rifle' stance + the lean) */
  // GRENADE: holding the stick up = the arm comes up and back and HOLDS (Throw's wind-up); letting go = the throw plays through
  const throwing = P.throwT < THROW.end, cocked = (nade && (nadeShown || throwing) || QN.held || (QN.thr && throwing)) && over !== 'roll' && over !== 'flip'; // (build 416) the grenade button's hold = the wind-up held, its release = the throw through, whatever gun she carries
  P.cockT = cocked ? Math.min(THROW.cock, (P.cockT || 0) + dt * THROW.windup) : 0;
  if (cocked && !TH2.on) { for (const k in up) up[k] = 0; up.throw = 1; } /* (09c THROW ANIM NEW: her body plays on, the throw is laid over it) */
  if (swapping && !P.swapPis && over !== 'roll' && over !== 'flip') { for (const k in up) up[k] = 0; up.swap = 1; }
  // HIS POSE owns the gun hold: standing, the whole stance (legs too); moving, the upper body only, the clip's motion laid on as ADDITIVE
  const rc = RECS[charId], pk = !skIdle && holdUp && rc && rc.poses && (weapon() === 'dual' ? null : isPis() ? !oneHand && rc.poses.pistol && 'pose_pistol' : isTube() ? rc.poses.rpg && 'pose_rpg' : isLong() ? rc.poses.rifle && 'pose_rifle' : null);
  const addT = {};
  if (pk && !cocked && !(swapping && !P.swapPis)) {
    for (const k in up) if (up[k] > 0) { if (rc.add[k]) addT[k] = (addT[k] || 0) + up[k] * POSE.add; up[k] = 0; }
    up[pk] = 1;
    if (!over) { const st = (lo.calm || 0) + (lo.idle || 0); lo.calm = lo.idle = 0; lo[pk] = (lo[pk] || 0) + st; }
  }
  P.posed = !!pk; P.posedRpg = pk === 'pose_rpg';
  P.skIdle = skIdle; /* (05z SKST: the plain-stand pass) */
  P.holdUp = holdUp && !skIdle; /* (1667) the skate idle: the gun down at her side, no arm IK raising it */
  if (typeof gatUpper === 'function') gatUpper(P, up, over); /* (Santa, 09k) the Gatling's baked hip carry owns the upper layer while it is out */
  // smooth each layer's weights, then normalise each to one (a zero sum would show the bind pose)
  // BLENDS (his, build 54: "none of the animations are blending... every animation should blend the end of its sequence into the next"):
  // the rates were 24-45 (a ~.05-.1 s near-cut); now every change is a crossfade of ~.2-.3 s (damp rate k: ~95% at 3/k s). Entering a
  // fast move (roll, swing, flip, hit) is a touch quicker so it still answers the thumb; the get-ups stay quick (the body is already lying)
  const rate = over === 'tuck' || over === 'flip_open' ? BLEND.tuck : over === 'up_back' || over === 'up_belly' ? BLEND.getup : over === 'roll' || over === 'chop' || over === 'sweep' || over === 'flip' || over === 'slide' || MELCLIPS.includes(over) ? (P.mel && P.mel.sm ? SMASH.blend : BLEND.move)
    : over === 'fallroll' ? BLEND.froll : over === 'land' || over && over.startsWith('hithead') ? BLEND.land : BLEND.base;
  if (P.slideJump && (P.grounded || P.jumpT > .2)) P.slideJump = false; const rateJ = P.slideJump ? 26 : (over === 'jump' || over === 'float') && P.jumpT < .25 && P.jumps === 1 ? 16 : 0; /* (614) the takeoff: run -> jump in ~.15 s, not a smear */ /* slide -> jump: a ~.1 s crossfade */
  let sl = 0, su = 0; if (P.melOut) { P.melOut.t -= dt; if (P.melOut.t <= 0 || P.mel) P.melOut = null; }
  const rateD = DANCEN.has(over) ? (jig ? JIG.inR : over === idleD ? IDLED.inR : DANCEB.blend) : JIG.cutT > 0 ? JIG.cut : [...DANCEN].some(n => W[n] && W[n].lo > .02) ? (tposeOn() ? DANCEB.blend : JIG.outR) : 0; /* (769) the dance eases in / out; a cut jig leaves fast */
  if (P.flipOutT > 0) P.flipOutT -= dt; const rateF = P.flipOutT > 0 ? BLEND.flipOut : 0; /* (his) out of a finished air flip: tuck -> the live air pose in ~.2 s */
  const rateX = skT ? Math.LN2 / (skT.snap ? SKB.snap : SKB.blend) /* (05z) his blend: half-life .055 s, .035 on a hard landing */ : rateD || Math.max(rateJ, rateF, P.melOut && !over ? Math.max(rate, P.melOut.k) : rate); /* EARLY EXIT: a quick crossfade out of a cut strike */
  for (const n in act) { W[n].lo = damp(W[n].lo, lo[n] || 0, rateX, dt); W[n].up = damp(W[n].up, up[n] || 0, rateX, dt); sl += W[n].lo; su += W[n].up; }
  // ONE STRIDE CYCLE PER STRIDE.LEN METRES travelled (build 25: it was ~4 cycles/s whatever the speed, so Standard Run's .73 s cycle
  // played at ~3x: tiny frantic steps -- "walking is stubby"). At a standstill the phase still drifts slowly so a start is not frozen.
  { const a = THREE.MathUtils.smoothstep(speed01, TIER.walkTo[0], TIER.walkTo[1]), b = THREE.MathUtils.smoothstep(speed01, TIER.runFrom[0], TIER.runFrom[1]);
    const len = act.walk ? TIER.len.walk * (1 - a) + (TIER.len.jog * (1 - b) + TIER.len.run * b) * a : STRIDE.len;
    const sk = typeof FSPR !== 'undefined' && FSPR.feel.STRIDE && P.grounded ? fsprK() : 0; /* (07b SPRINT STRIDE) her real speed over a longer stride */
    runPhase = (runPhase + dt * (speed01 > LOCO.on0 ? (sk > .01 ? Math.max(speed01 * RUN, Math.hypot(P.vel.x, P.vel.z)) / (len * (1 + FSPR.stride * sk)) : speed01 * RUN / len) : .6)) % 1; }
  for (const n in act) {
    const A = act[n], d = A.lo.getClip().duration;
    A.lo.setEffectiveWeight(sl > 1e-4 ? W[n].lo / sl : (n === 'idle' ? 1 : 0));
    A.up.setEffectiveWeight(su > 1e-4 ? W[n].up / su : (n === 'idle' ? 1 : 0));
    let t = A.lo.time;
    if (RUNS.includes(n) || PRUNS.includes(n) || n.startsWith('legs_') || n === 'walk' || n === 'jog') t = runPhase * d;
    else if (skT && n.startsWith('sk_')) t = skClipT(P, n, d, W[n].lo, lo[n] || 0, dt); /* (05z) his clip clock */
    else if (n === over && overT >= 0) t = Math.min(d - 1e-3, overT);
    // the gun idles (the breathing layer under his poses, and the title screen) PING-PONG with eased turns -- no wrap, so no wrap hitch
    // (his, build 58: "still a hitch on the title screen"; measured 11 mm/frame jumps on each wrap even after the loop crossfade)
    else if (n === 'dance') t = (t + dt * DANCEB.rate()) % d;
    else if (n === 'groove' || n === 'happy') t = (t + dt * (n === 'groove' ? danceSpeed(rc && rc.danceKey ? rc.danceKey.groove : '') : 1)) % d; /* (MORE DANCES) at their own tempo */ /* (769) the title dance: on its own clock, at the song's tempo (a jig sets its slice above) */
    else if (n === 'idle' || n === 'p_idle') t = d * (.5 - .5 * Math.cos(Math.PI * clock / d));
    else if (n === 'calm' || n === 'idle2' || n === 'gat_idle' || n === 'gat_fire') t = (t + dt) % d; /* (Santa) the Gatling hold clips loop */
    else if (rc && rc.loopPose && rc.loopPose[n]) t = (t + dt) % d; /* (build 660) his own stance clips loop */
    else if (n === 'swap') t = P.swapT < SWAP.half ? SWAP.from + P.swapT * SWAP.speed : Math.max(SWAP.from, SWAP.peak - (P.swapT - SWAP.half) * SWAP.speed);
    else if (n === 'throw') t = P.throwT < THROW.end ? THROW.cock + P.throwT * THROW.speed : Math.min(P.cockT || 0, THROW.cock);
    else if (n === 'float' || n === 'float_back' || n === 'float_belly') t = (t + dt * AIR.floatSpeed) % d;
    A.lo.time = A.up.time = t;
  }
  if (rc && rc.spineRest) for (const [b, q, p] of rc.spineRest) { b.quaternion.copy(q); b.position.copy(p); } // last frame's CLIP pose (see loadChar)
  { const useL = pk === 'pose_rifle' && LGADD.on && rc && rc.addL; /* (LGADD) a long gun's run motion comes from the arm-free copy: the gun stays on her aim */
    if (rc && rc.add) for (const n in rc.add) { rc.addW[n] = damp(rc.addW[n], useL && rc.addL[n] ? 0 : addT[n] || 0, rate, dt); const a = rc.add[n]; a.setEffectiveWeight(rc.addW[n]); if (act[n]) a.time = act[n].up.time; }
    if (rc && rc.addL) for (const n in rc.addL) { rc.addLW[n] = damp(rc.addLW[n], useL ? addT[n] || 0 : 0, rate, dt); const a = rc.addL[n]; a.setEffectiveWeight(rc.addLW[n]); if (act[n]) a.time = act[n].up.time; } }
  if (rc && rc.wRoll) rc.wR.quaternion.copy(rc.wRoll.pre); // the clip value, un-rolled (a bone with no track would otherwise spin)
  mixer.update(0);
  if (rc && rc.wRoll) { rc.wRoll.pre.copy(rc.wR.quaternion); rc.wR.quaternion.multiply(rc.wRoll.q); }
  if (rc && rc.spineRest) for (const e of rc.spineRest) { e[1].copy(e[0].quaternion); e[2].copy(e[0].position); } // remember the clip pose, before any procedural edit
  if (window.__melProbe) try { window.__melProbe('mix', rc); } catch (e) {} /* (1649) tools/melbody.mjs: the pose right after the mixer (before the procedural layers) */
  if (rc && rc.wFix) { rc.wR.quaternion.copy(rc.wFix.q); rc.wR.position.copy(rc.wFix.p); }
  // (build 634, his: "for those pistol aims, just tilt his head up so he's looking straight"): her gun clips bow the head to sight down the barrel -- on ROBOTHEAD's
  // deep TV head that put the head box over the gun. With a gun up, his neck + head ease toward their rest (level, straight ahead) by def.aimHead
  if (rc && rc.def.aimHead && rc.headRest) { P.aimHeadK = damp(P.aimHeadK || 0, holdUp && !tposeOn() ? 1 : 0, 10, dt); if (P.aimHeadK > .001) for (const [b, q] of rc.headRest) b.quaternion.slerp(q, rc.def.aimHead * P.aimHeadK); }
  if (P.posed && rc && rc.spine && spine2) { const br = Math.sin(clock * 2 * Math.PI / POSE.breathT) * POSE.breath * (1 - speed01);
    rc.spine.rotateX(br * .4); spine2.rotateX(br * .6); rc.spine.updateMatrixWorld(true); }
  // POSTURE (build 93, his: "when she runs she bends over a little... the torso and head just bob instead of staying up"): with a gun pose
  // over the run, the run's additive layer tips her chest forward. Lean the spine BACK by POSTURE.back x speed (split over Spine / Spine1,
  // about her right axis), then take POSTURE.head of the head's remaining tilt off vertical out (pitch + roll only, so it still nods a little).
  if (rc && rc.spine && rc.spine1 && P.posed) {
    P.postK = damp(P.postK || 0, speed01, 6, dt); const ax = _a.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
    if (P.postK > .01) for (const b of [rc.spine, rc.spine1]) { _dq.setFromAxisAngle(ax, POSTURE.back * P.postK / 2); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); }
    if (rc.head && P.postK > .01) { rc.head.getWorldQuaternion(_wq); const up = _b.set(0, 1, 0).applyQuaternion(_wq);
      _dq.setFromUnitVectors(up, _up); _dq.slerp(_ID, 1 - POSTURE.head * P.postK); rc.head.parent.getWorldQuaternion(_pq);
      rc.head.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); rc.head.updateMatrixWorld(true); }
  }
  // CHEST TO THE AIM (build 33): Mixamo's "running strafe" clips turn the HIPS ~77 deg into the run, and the rifle torso only takes part
  // of that back -- so strafing left his chest faced left. Measure the hips' turn off his facing (smoothed, so the run's own sway
  // stays) and twist the spine back by it while the launcher is held up.
  const rec = RECS[charId];
  if (rec && rec.spine && rec.upL && rec.upR) {
    model.updateMatrixWorld(true);
    rec.upL.getWorldPosition(_a); rec.upR.getWorldPosition(_b); _a.sub(_b);
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); // his left is (fz, -fx)
    const th = Math.atan2(-(_a.x * fx + _a.z * fz), _a.x * fz - _a.z * fx);
    P.hipYaw = damp(P.hipYaw || 0, holdUp ? clamp(th, -1.4, 1.4) : 0, 10, dt); if (!isFinite(P.hipYaw)) P.hipYaw = 0;
    if (Math.abs(P.hipYaw) > .01) {
      _dq.setFromAxisAngle(_up, -P.hipYaw);
      rec.spine.getWorldQuaternion(_wq); rec.spine.parent.getWorldQuaternion(_pq);
      rec.spine.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq)));
      rec.spine.updateMatrixWorld(true);
    }
  }
  if (rec && rec.rib) ribbonSim(rec, dt);
}
const _up = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- MENU NAVIGATION: GAMEPAD + KEYS (build 208, his: "on desktop I can't press
// START or change menus at all with the gamepad"). One focus highlight walks the title and the settings card:
//   TITLE: up / down = character picker -> START -> menu row; left / right = change character (on the picker) or walk the menu row;
//          A / Enter = press; START = play from anywhere on the title; LB / RB (or Q / E) = previous / next character
//   SETTINGS CARD (title SETTINGS, or START / Esc in the game): up / down = rows, left / right = the row's options (the volume slider slides),
//          A / Enter = pick, B / Esc / START = close
// Polled on its own frame loop with its own button memory, so the game's pad reading (readPad) is untouched; while the card is open
// the game ignores the pad (menuOpen()).
const MNAV = { prev: [], focus: null, rep: 0, dir: '', card: document.getElementById('settings') };
// ---------------------------------------------------------------- (872) THE PAUSE MENU (his on 869: "there's no button in the menu to quit back to the home screen ... we need
// normal menu buttons: settings, quit, anything else in a normal video game menu"). The in-game MENU (the top HUD's tab, START, Esc) opens it; the game PAUSES
// under it (the world's update + her cloth / ribbons skipped, the sound ducked to a quarter). RESUME / RESTART (the sandbox rebuilt, her back at the portal,
// full health; a confirm) / OPTIONS (the settings card on top; closing it comes back here) / CHARACTER (heroes are picked on the title: it asks, then quits to
// it) / CONTROLS (a reference card) / QUIT TO TITLE (a confirm -- there are no saves -- then back to the hero select WITHOUT a reload: the world rebuilt,
// the HUD away, her on the title stage). Gamepad / keys: the menu navigator (d-pad / stick, A pick, B back, START resume).
const PAUSE = { on: false };
const PMENU = { el: document.createElement('div'), sub: '' };
PMENU.el.id = 'pause';
{ const st = document.createElement('style'); st.textContent = '#pause { position: fixed; inset: 0; z-index: 12; display: none; align-items: center; justify-content: center; background: rgba(6,8,16,.5); }'
  + ' #pause.on { display: flex; } #pause .card { width: min(86vw, 340px); padding: 14px 16px 16px; background: rgba(18,22,34,.82); border: 1px solid rgba(255,255,255,.34); border-radius: 16px; color: #fff;'
  + ' box-shadow: inset 0 1px 0 rgba(255,255,255,.18); max-height: calc(100dvh - 16px); overflow-y: auto; }'
  + ' #pause .hd { display: flex; justify-content: space-between; align-items: center; font: 900 italic 20px system-ui, sans-serif; letter-spacing: .24em; color: #eaf6ff; margin-bottom: 8px; }'
  + ' #pause .hd button { width: 34px; height: 34px; border-radius: 17px; border: 1px solid rgba(255,255,255,.3); background: rgba(255,255,255,.06); color: #fff; font: 700 20px/1 system-ui; }'
  + ' #pause .r { padding: 4px 0; } #pause .r button { width: 100%; padding: 13px 10px; border-radius: 11px; border: 1px solid rgba(255,255,255,.26); background: rgba(255,255,255,.07); color: #f2f8ff;'
  + ' font: 800 14px system-ui, sans-serif; letter-spacing: .16em; text-align: center; } #pause .r button.warn { border-color: rgba(255,110,130,.6); color: #ffd6dc; }'
  + ' #pause .r button.gpf, #pause .hd button.gpf { background: rgba(120,220,255,.24); border-color: #9ff0ff; } #pause .txt { font: 600 12px/1.55 system-ui, sans-serif; color: #dfe9f5; padding: 4px 2px 8px; }'
  + ' #pause .txt b { color: #fff; } #pause .two { display: flex; gap: 8px; } #pause .two button { flex: 1; }'
  + ' body.selecting #pause { display: none !important; }'
  /* (1598, desktop pass 4: PAUSE) a desktop (html.dk) sizes the card from --dk; the pad focus is a real ring (outline + glow, no filter); paused = the READY / GO card hidden (it drew over PAUSED) */
  + ' html.dk #pause .card { width: min(86vw, calc(340px * var(--dk))); padding: calc(14px * var(--dk)) calc(16px * var(--dk)) calc(16px * var(--dk)); border-radius: calc(16px * var(--dk)); }'
  + ' html.dk #pause .hd { font-size: calc(20px * var(--dk)); margin-bottom: calc(8px * var(--dk)); } html.dk #pause .hd button { width: calc(34px * var(--dk)); height: calc(34px * var(--dk)); border-radius: calc(17px * var(--dk)); font-size: calc(20px * var(--dk)); }'
  + ' html.dk #pause .r { padding: calc(4px * var(--dk)) 0; } html.dk #pause .r button { padding: calc(13px * var(--dk)) 10px; border-radius: calc(11px * var(--dk)); font-size: calc(14px * var(--dk)); } html.dk #pause .txt { font-size: calc(12px * var(--dk)); }'
  + ' #pause .r button.gpf, #pause .hd button.gpf { outline: 3px solid #fff; outline-offset: 2px; box-shadow: 0 0 16px #36f4ff, 0 0 5px #ff3ad2; color: #fff; }'
  + ' html.dk #settings .card { width: min(92vw, calc(420px * var(--dk))); font-size: calc(14px * var(--dk)); }'
  + ' body.paused #pfbcard, body.paused #fpschip, body.paused #treschip { visibility: hidden !important; }' /* (1600) the FPS / MEM debug readouts hide while paused too */
  /* (1599) a PHONE in landscape (short window): the card fits the safe-area height without scrolling -- tighter header + rows */
  + ' @media (orientation: landscape) and (max-height: 500px) { #pause .card { max-height: calc(100dvh - 10px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); padding: 8px 14px 10px; }'
  + ' #pause .hd { font-size: 16px; margin-bottom: 2px; } #pause .hd button { width: 30px; height: 30px; } #pause .r { padding: 2px 0; } #pause .r button { padding: 9px 10px; font-size: 13px; } }';
  document.head.appendChild(st); document.body.appendChild(PMENU.el); }
function pmBtn(lbl, fn, cls) { const r = document.createElement('div'); r.className = 'r'; const b = document.createElement('button'); b.textContent = lbl; if (cls) b.className = cls;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} fn(); }); r.appendChild(b); return r; }
function pmShow(sub) { PMENU.sub = sub === 'main' ? '' : sub; const c = document.createElement('div'); c.className = 'card';
  const hd = document.createElement('div'); hd.className = 'hd'; hd.innerHTML = '<span></span><button aria-label="close">&times;</button>'; hd.firstChild.textContent = { '': 'PAUSED', restart: 'RESTART?', quit: 'QUIT?', hero: 'CHARACTER', controls: 'CONTROLS' }[PMENU.sub];
  hd.lastChild.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (PMENU.sub) pmShow('main'); else pmClose(); }); c.appendChild(hd);
  const txt = h => { const d = document.createElement('div'); d.className = 'txt'; d.innerHTML = h; c.appendChild(d); };
  const two = (a, b) => { const r = document.createElement('div'); r.className = 'r two'; for (const x of [a, b]) r.appendChild(x.firstChild); c.appendChild(r); };
  if (!PMENU.sub) { c.appendChild(pmBtn('RESUME', pmClose)); c.appendChild(pmBtn('RESTART', () => pmShow('restart'))); c.appendChild(pmBtn('OPTIONS', pmOptions));
    { const rec = RECS[charId], S = rec && rec.def.skins; if (S && S.length > 1) { /* (1318) her SKIN, switchable in play: ◀ NAME ▶ */ const r = document.createElement('div'); r.className = 'r two';
        const lab = () => 'SKIN: ' + S[rec.skin || 0].name + '  (' + ((rec.skin || 0) + 1) + '/' + S.length + ')';
        const mk = (t, d) => { const b = document.createElement('button'); b.textContent = t; if (d) b.style.flex = '0 0 54px'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); let i = rec.skin || 0;
          for (let k = 0; k < S.length; k++) { i = (i + (d || 1) + S.length) % S.length; if (skinOwned(S[i])) break; } skinSet(charId, i); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} mid.textContent = lab(); }); return b; };
        const mid = mk('', 0); mid.textContent = lab(); r.append(mk('\u25C0', -1), mid, mk('\u25B6', 1)); c.appendChild(r); } }
    if (typeof hubBackUrl === 'function' && hubBackUrl()) c.appendChild(pmBtn('BACK TO HUB', () => { try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} (typeof conDemat === 'function' ? conDemat : navGo)(hubBackUrl()); }));   /* (WAVE) the level dematerialises first */   /* (hub) a destination reached through the Construct goes back there */
    c.appendChild(pmBtn('CHARACTER', () => pmShow('hero'))); c.appendChild(pmBtn('CONTROLS', () => pmShow('controls'))); c.appendChild(pmBtn('QUIT TO TITLE', () => pmShow('quit'), 'warn')); }
  else if (PMENU.sub === 'restart') { txt('Start the sandbox over? The world is rebuilt, enemies reset, and you go back to the portal with full health.'); two(pmBtn('RESTART', pmRestart, 'warn'), pmBtn('CANCEL', () => pmShow('main'))); }
  else if (PMENU.sub === 'quit') { txt('Quit to the title? There are no saves yet, so this run is lost.'); two(pmBtn('QUIT', pmQuit, 'warn'), pmBtn('CANCEL', () => pmShow('main'))); }
  else if (PMENU.sub === 'hero') { txt('Heroes are picked on the title screen. Go there now? This run is lost.'); two(pmBtn('TO TITLE', pmQuit, 'warn'), pmBtn('CANCEL', () => pmShow('main'))); }
  else if (PMENU.sub === 'controls') { txt('<b>TOUCH</b> &nbsp;left thumb: move · right thumb: aim + fire (drag), tap: jump, swipe up: jet, swipe down: slam / dodge · hold still on a gun: pick it up · '
      + 'weapon row: switch · bomb button: grenade (hold to aim) · MENU: this menu<br><b>GAMEPAD</b> &nbsp;left stick: move · right stick: look · RT: shoot · LT: aim · A: jump (hold: jet) · B: melee (air + down: slam) · X: pick up / interact (hold; EMP when a missile is near) · '
      + 'Y: next weapon · L3: dodge · R3: slide · LB: sprint · RB: grenade · d-pad: weapons · START: this menu<br><b>KEYS</b> &nbsp;W A S D: move · mouse: look · click: shoot · Space: jump · Shift / Q: dodge · F: melee · G: grenade · 1-7 / E: weapons · Esc: this menu');
    c.appendChild(pmBtn('BACK', () => pmShow('main'))); }
  PMENU.el.textContent = ''; PMENU.el.appendChild(c); if (document.body.classList.contains('gpnav')) mnavCardOpen(); }
function pmDuck(on) { try { if (MASTER) MASTER.gain.value = on ? VOL * .25 : VOL; } catch (e) {} }
function pmOpen() { if (selecting || PMENU.el.classList.contains('on')) return; PAUSE.on = true; try { sndStopFire('pause'); } catch (e) {} pmDuck(true); pmShow('main'); PMENU.el.classList.add('on'); document.body.classList.add('paused'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
function pmClose() { PMENU.el.classList.remove('on'); document.body.classList.remove('paused'); MNAV.card.classList.remove('on'); PMENU.sub = ''; PAUSE.on = false; pmDuck(false); mnavSet(null); try { sfxSet('ui', .45, .9, 1); } catch (e) {} }
function pmOptions() { const set = MNAV.card; try { document.querySelector('#selmenu [data-m=settings]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } catch (e) { set.classList.add('on'); } if (document.body.classList.contains('gpnav')) mnavCardOpen(); }
function pmGpuSet(root, G, T, K) { root.traverse(o => { if (o.geometry) G.add(o.geometry); if (K && o.skeleton) K.add(o.skeleton); /* (879) skinned clones: each Skeleton owns a float bone texture */ for (const m of o.material ? [].concat(o.material) : []) for (const q in m) if (m[q] && m[q].isTexture) T.add(m[q]); }); }
function pmReset() { const G0 = new Set(), T0 = new Set(), K0 = new Set(); pmGpuSet(scene, G0, T0, K0); /* (872) what REBUILD drops (lamps / crystals / foes are removed, never disposed) is freed */
  try { buildLevel(); } catch (e) { console.warn('pause: rebuild', e); }
  setTimeout(() => { const G1 = new Set(), T1 = new Set(), K1 = new Set(); pmGpuSet(scene, G1, T1, K1); if (model) pmGpuSet(model, G1, T1, K1); pmGpuSet(stage, G1, T1, K1); for (const id in RECS) pmGpuSet(RECS[id].scene, G1, T1, K1);
    for (const k of K0) if (!K1.has(k)) k.dispose(); /* (879) the +9 textures per round trip: the rebuilt foes' skeletons (a bone texture each) were never let go */
    for (const g of G0) if (!G1.has(g)) g.dispose(); for (const t of T0) if (!T1.has(t)) t.dispose(); /* a pooled one that comes back just uploads again */ }, 50); const P = player; P.hp = HP.max; if (P.vel) P.vel.set(0, 0, 0); try { hpDraw(); } catch (e) {} try { gpReset('pause'); } catch (e) {}
  try { if (typeof MG !== 'undefined' && MG.sndOn) { mgSnd('stop'); MG.sndOn = false; } } catch (e) {} try { for (const g of grenades.splice(0)) if (g.m) scene.remove(g.m); } catch (e) {} }
function pmRestart() { pmClose(); pmReset(); try { portalArrive(); } catch (e) {} }
function pmQuit() { if (typeof sbTitleUrl === 'function' && sbTitleUrl()) { navGo(sbTitleUrl()); return; } /* (874) from a SANDBOX: its world is built at boot -- the plain page is the title */ pmClose(); pmReset(); try { if (NET.on && typeof netLeave === 'function') netLeave(); } catch (e) {}
  selecting = true; document.body.classList.add('selecting'); try { titleLeave(); } catch (e) {}
  if (model) { model.removeFromParent(); model.position.set(0, 0, 0); model.visible = true; } useChar(charId); /* back on the title stage (useChar parents to selRoot while selecting) */
  try { heroPreload(); } catch (e) {} mnavSet(null); PMENU.quits = (PMENU.quits || 0) + 1; }
setTimeout(() => { const m = document.getElementById('menu'); if (m) m.addEventListener('pointerdown', e => { if (selecting) return; e.stopImmediatePropagation(); e.preventDefault(); try { audio(); sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} pmOpen(); }, true);
  document.getElementById('setclose').addEventListener('pointerdown', () => { if (PMENU.el.classList.contains('on') && document.body.classList.contains('gpnav')) setTimeout(mnavCardOpen, 0); });
  if (window.JAX) Object.assign(window.JAX, { pmOpen, pmClose, pmQuit, pmRestart, PAUSE }); }, 0);
function menuOpen() { return MNAV.card.classList.contains('on') || PMENU.el.classList.contains('on'); }
function mnavCardEl() { return MNAV.card.classList.contains('on') ? MNAV.card : PMENU.el; } /* (872) the SETTINGS card over the PAUSE card when both are up */
/* (1594, desktop pass 2: the title) with a GAMEPAD connected the START screen says how: the caption under the emblem reads "Ⓐ START" (the pad's A / START / B already
   fire it, 862) -- the one control on this screen, so the hint is its focus. Gone the moment START is pressed */
function startPadHint(L, done) { const msg = L.querySelector('#lmsg'); if (!msg) return; const iv = setInterval(() => { if (!L.isConnected || done()) { clearInterval(iv); msg.textContent = ''; msg.classList.remove('padhint'); return; }
  let pad = false; try { pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(p => p && p.connected); } catch (er) {} const t = pad ? '\u24B6  START' : ''; if (msg.textContent !== t) msg.textContent = t; msg.classList.toggle('padhint', pad); }, 300); }
function loadUp() { const L = document.getElementById('load'); return !!L && !L.classList.contains('out'); } // (862) the load / TAP TO START screen is still over the title
function mnavPress(el) { if (el) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }
function mnavSet(el) { if (MNAV.focus === el) return; if (MNAV.focus) MNAV.focus.classList.remove('gpf'); MNAV.focus = el; if (el) el.classList.add('gpf'); }
function mnavTitle() { return [[document.querySelector('#select .row')], [document.getElementById('selplay')], [...document.querySelectorAll('#selmenu button')]]; }
function mnavCard() { const c = mnavCardEl(); return [[c.querySelector('.hd button')], ...[...c.querySelectorAll('.r')].filter(r => r.offsetParent !== null).map(r => [...r.querySelectorAll('button, input')]).filter(r => r.length)]; }
function mnavFind(rows, el) { for (let r = 0; r < rows.length; r++) { const c = rows[r].indexOf(el); if (c >= 0) return [r, c]; } return null; }
function mnavCardOpen() { const rows = mnavCard(); const r = rows[1] || rows[0]; mnavSet(r.find(b => b.classList.contains('on')) || r[0]); }
function mnavStart() { if (!selecting) return; mmOpen('main'); } // (build 364) START opens the PLAY menu
/* (1595, desktop pass 3) the HERO CHOICE by pad: three stops -- HERO (left / right = the next hero), SKIN (left / right = the skin arrows; only when she has
   more than one), SELECT (default) -- up / down between them, each with its focus ring (index: body[data-fpad]); A / START = SELECT from any stop */
const FPAD = { row: 'go' };
function fpadAct(a) { const L = CHARS[selIdx] ? hvarList(CHARS[selIdx].id) : [], rows = ['hero'].concat(L.length > 1 ? ['skin'] : []).concat(['go']); if (!rows.includes(FPAD.row)) FPAD.row = 'go';
  const set = r => { FPAD.row = r; document.body.dataset.fpad = r; }; set(FPAD.row);
  if (a === 'up' || a === 'down') { const i = rows.indexOf(FPAD.row), j = Math.max(0, Math.min(rows.length - 1, i + (a === 'down' ? 1 : -1))); if (j !== i) { set(rows[j]); try { sfxSet('ui', .25, 1.3, 1.4); } catch (e) {} } return true; }
  if ((a === 'left' || a === 'right') && FPAD.row === 'skin') { const b = document.querySelector('#selskin button[data-d="' + (a === 'right' ? 1 : -1) + '"]'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; }
  return false; }
function mnavAct(a) { // a: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'start' | 'lb' | 'rb'
  document.body.classList.add('gpnav');
  if (menuOpen()) {
    const rows = mnavCard(); let at = mnavFind(rows, MNAV.focus); if (!at) { mnavCardOpen(); at = mnavFind(rows, MNAV.focus); if (a !== 'ok') return; }
    const [r, c] = at, el = rows[r][c];
    if (a === 'back' || a === 'start') { if (mnavCardEl() === PMENU.el) { if (PMENU.sub && a === 'back') pmShow('main'); else pmClose(); return; } MNAV.card.classList.remove('on'); sfxSet('ui', .5, .9, 1); if (PMENU.el.classList.contains('on')) { mnavCardOpen(); return; } mnavSet(selecting ? document.getElementById('selmenu').querySelector('[data-m=settings]') : null); return; }
    if (a === 'ok') { if (el.tagName !== 'INPUT') mnavPress(el); return; }
    if (a === 'up' || a === 'down') { const nr = (r + (a === 'down' ? 1 : -1) + rows.length) % rows.length, row = rows[nr]; mnavSet(row.find(b => b.classList.contains('on')) || row[Math.min(c, row.length - 1)]); sfxSet('ui', .25, 1.3, 1.4); return; }
    if (el.tagName === 'INPUT') { el.value = clamp(+el.value + (a === 'right' ? 1 : -1) * +el.step, +el.min, +el.max); el.dispatchEvent(new Event('input')); return; }
    if (a === 'left' || a === 'right') { const row = rows[r]; mnavSet(row[(c + (a === 'right' ? 1 : -1) + row.length) % row.length]); sfxSet('ui', .25, 1.3, 1.4); }
    return;
  }
  if (!selecting) { if (a === 'start') { pmOpen(); mnavCardOpen(); } return; } // in the game: START opens the PAUSE menu (872)
  if (MM.at) { mmNav(a); return; } // (build 364) the PLAY menu's screens
  if (FLOW.steps && FLOW.step === 'fighter') { if (fpadAct(a)) return; if (a === 'ok' || a === 'start') { flowSelect(); return; } if (a === 'left' || a === 'right') { audio(); selStep(a === 'right' ? 1 : -1); return; } }
  if (RING.on && a !== 'lb' && a !== 'rb' && rmenuAct(a)) return; /* (989) the RING menu takes the pad / keys on the title */
  if (a === 'start') { menuShot(document.getElementById('selplay'), () => mnavStart()); return; }
  if (a === 'lb' || a === 'rb') { audio(); selStep(a === 'rb' ? 1 : -1); return; }
  const rows = mnavTitle(); let at = mnavFind(rows, MNAV.focus);
  if (!at) { mnavSet(rows[1][0]); return; } // the first touch only shows the highlight, on START
  const [r, c] = at;
  if (a === 'ok') { if (r === 1) menuShot(rows[1][0], () => mnavStart()); else if (r === 2) { const b = rows[2][c]; menuShot(b, () => { mnavPress(b); if (menuOpen()) mnavCardOpen(); }); } else { audio(); selStep(1); } return; }
  if (a === 'up' || a === 'down') { const nr = clamp(r + (a === 'down' ? 1 : -1), 0, 2); if (nr !== r) { mnavSet(rows[nr][0]); sfxSet('ui', .25, 1.3, 1.4); } return; }
  if (r === 0) { audio(); selStep(a === 'right' ? 1 : -1); return; }
  if (r === 2) { const n = rows[2].length; mnavSet(rows[2][(c + (a === 'right' ? 1 : -1) + n) % n]); sfxSet('ui', .25, 1.3, 1.4); }
}
(function mnavPoll() {
  requestAnimationFrame(mnavPoll);
  const pads0 = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const p of pads0) if (p && p.connected) { g = p; break; }
  if (!g) return;
  const was = MNAV.prev, now = []; for (let i = 0; i < g.buttons.length; i++) now[i] = !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)); MNAV.prev = now;
  // (862, his: "with the gamepad, START or A doesn't advance ... you can hear her jumping around ... the game had already started, even though it was showing the
  // title screen"): the LOAD screen's TAP TO START (754) took only a tap, so his presses went to the title's menus UNDER it -- START -> the PLAY menu -> A = PLAY
  // STORY: the game started behind the load screen. While it is up, the pad (A / START / B) is ITS tap and nothing else
  if (loadUp()) { if ((now[0] && !was[0]) || (now[9] && !was[9]) || (now[1] && !was[1])) { if (window.__lstartFire) window.__lstartFire(); } return; }
  if (!selecting && !menuOpen()) { if (now[9] && !was[9]) mnavAct('start'); return; } // playing: only START is ours
  const hit = i => now[i] && !was[i];
  if (hit(0)) mnavAct('ok'); if (hit(1)) mnavAct('back'); if (hit(9)) mnavAct('start'); if (hit(4)) mnavAct('lb'); if (hit(5)) mnavAct('rb');
  // direction: the d-pad (12-15) or the left stick, with a held-key repeat
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const dir = now[12] || ay < -.55 ? 'up' : now[13] || ay > .55 ? 'down' : now[14] || ax < -.55 ? 'left' : now[15] || ax > .55 ? 'right' : '';
  const t = performance.now();
  if (dir !== MNAV.dir) { MNAV.dir = dir; if (dir) { mnavAct(dir); MNAV.rep = t + 380; } }
  else if (dir && t > MNAV.rep) { mnavAct(dir); MNAV.rep = t + 150; }
})();
addEventListener('keydown', e => {
  if (e.target && e.target.id === 'mmcode') { if (e.code === 'Enter') { e.preventDefault(); mmJoin(); } else if (e.code === 'Escape') { e.preventDefault(); mmBack(); } return; } // typing a room code
  if (loadUp()) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (window.__lstartFire) window.__lstartFire(); } return; } /* (862) the load screen first: Enter / Space are its tap */
  if (!selecting && !menuOpen()) { if (e.code === 'Escape' && !document.pointerLockElement) mnavAct('start'); return; } // playing: Esc (once the mouse is free) opens the menu card
  const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'lb', KeyE: 'rb' }[e.code];
  if (!k) return; e.preventDefault(); mnavAct(k);
});
addEventListener('pointerdown', e => { if (e.pointerType && e.isTrusted) document.body.classList.remove('gpnav'); }, true); // a touch / click puts the highlight away
// (build 291) iOS: a focused form control (the settings VOLUME slider) can scroll the locked page and leave the fixed HUD's touch areas off
// from where they are drawn -- let go of the focus after every touch and keep the page at 0,0
addEventListener('pointerup', () => { const a = document.activeElement; if (a && a !== document.body && ((a.tagName === 'INPUT' && a.type === 'range') || a.tagName === 'BUTTON')) a.blur(); if (scrollX || scrollY) scrollTo(0, 0); }, true);
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (scrollX || scrollY) scrollTo(0, 0); });

// ---------------------------------------------------------------- THE PLAY MENU (build 364, his: "start making menus, with things grayed out if we don't have
// them yet ... click through quickly, like ROCKET LEAGUE: just 2v2 or 3v3 ... no entering codes: start game -> if there's a game with people in it,
// it puts you in, otherwise a new game with AI ... but you still want to be able to custom-join with friends"). START on the title opens it:
//   PLAY: PLAY STORY (today's game) · ONLINE · SURVIVAL · CHARACTER · OPTIONS
//   ONLINE: QUICK PLAY 1v1 / 2v2 / 3v3 / FREE-FOR-ALL (one tap = 11_net's netQuick: an open match or a new one, bots fill in) · PRIVATE MATCH
//           (HOST: a mode -> the room code + SHARE INVITE LINK; JOIN: type the code) · CO-OP (HOST CO-OP free roam / JOIN; QUICK CO-OP + WAVES SOON)
//   ROBUGS (his waves mode -- CoD calls theirs Zombies, ours is ROBUGS; 05p): SOLO (live) / ONLINE 2-4
//   CHARACTER: the hero picker + HERO HUE (SOON)
// Big tiles (dark glass, neon edge), BACK on every screen, grayed tiles say SOON and go nowhere. The pad / keys walk it (mmNav: the nearest
// tile in the pushed direction; A = press, B = back, LB / RB = hero). Title -> playing: START, PLAY STORY = 2 taps; START, ONLINE, 2v2 = 3.
const MM = { at: null, hist: [], el: document.getElementById('mm'), body: null, tt: null, st: null, code: '', ci: 0, mo: null, t0: 0, tick: 0 };
MM.body = MM.el.querySelector('.mmbody'); MM.tt = MM.el.querySelector('.mmtt'); MM.st = MM.el.querySelector('.mmst');
const MMIC = { play: 'M8 5.5v13l10.5-6.5z', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 12h17M12 3c2.6 2.6 3.6 5.6 3.6 9s-1 6.4-3.6 9M12 3C9.4 5.6 8.4 8.6 8.4 12s1 6.4 3.6 9',
  skull: 'M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.4 1.2 4.1 2.8 5.1V19h9.4v-3.4c1.6-1 2.8-2.7 2.8-5.1 0-4-3.1-7-7.5-7zM9 11.2a1.4 1.4 0 1 0 0 .1M15 11.2a1.4 1.4 0 1 0 0 .1M10.5 19v-2.2M13.5 19v-2.2',
  user: 'M12 4a3.8 3.8 0 1 0 0 7.6A3.8 3.8 0 0 0 12 4zM4.5 20c.6-3.8 3.8-6.2 7.5-6.2s6.9 2.4 7.5 6.2', gear: 'M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2',
  door: 'M5 21V4h10v17M15 6h4v15M11 12.5h.1', plus: 'M12 5v14M5 12h14', team: 'M8 6.5a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM16.5 7.5a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM2.8 19c.5-3 2.6-4.9 5.2-4.9s4.7 1.9 5.2 4.9M13.6 15c2.6-.6 5.4.7 6.2 4' };
const MMODES = [['1v1', '1v1', 'one on one'], ['2v2', '2v2', 'teams of two'], ['3v3', '3v3', 'teams of three'], ['ffa4', 'FREE-FOR-ALL', 'four players, all against all', 1]];
const MMS = {
  main: { t: 'PLAY', tiles: [{ l: 'PLAY', s: 'the town: drop in from the sky', ic: 'play', wide: 1, hot: 1, f: () => qdGo('story') } /* (SANTA b101) was JACK IN = the Construct hub (cut) */,
    { l: 'QUICK PLAY', s: 'shortcut: drop straight into a world', ic: 'play', go: 'quick' } /* (1830, Colin: QUICK PLAY TRAPDOOR -- was PLAY STORY: selGo() straight in) */, { l: 'ONLINE', s: 'quick play · friends', ic: 'globe', go: 'online' },
    { l: 'CHARACTER', s: 'pick your hero', ic: 'user', go: 'char' }, { l: 'OPTIONS', s: 'controls · sound · look', ic: 'gear', f: () => mmOptions() }] },
  online: { t: 'ONLINE', sub: 'QUICK PLAY: an open match, or a new one with bots', tiles: [...MMODES.map(([mo, l, s, sm]) => ({ l, s, sm, big: 1, f: () => mmQuick(mo) })),
    { l: 'PRIVATE MATCH', s: 'host or join friends', ic: 'lock', go: 'private' }, { l: 'CO-OP', s: 'the city together, 2 - 4', ic: 'team', go: 'coop' }] },
  /* (CO-OP build step 1, docs/COOP.md: his "do we have a co-op mode online?") the host-run co-op (11_net STAGE 3: the host runs the enemies, hives and crates) from the
     menu: HOST = a co-op room (its code + the invite link `?match=CODE&mode=coop`), JOIN = the same code screen as a private match (the joiner takes the host's mode). */
  coop: { t: 'CO-OP', sub: 'the open city with friends -- the host runs the enemies', tiles: [{ l: 'HOST CO-OP', s: 'free roam · share the invite', ic: 'plus', wide: 1, hot: 1, f: () => mmHost('coop') },
    { l: 'JOIN', s: 'type a friend\'s code', ic: 'door', go: 'join' }, { l: 'QUICK CO-OP', s: 'an open co-op room, or a new one', ic: 'globe', f: () => mmQuick('coop') }] },
  private: { t: 'PRIVATE MATCH', tiles: [{ l: 'HOST', s: 'pick a mode, share the invite', ic: 'plus', go: 'host' }, { l: 'JOIN', s: 'type a friend\'s code', ic: 'door', go: 'join' }] },
  host: { t: 'HOST A MATCH', sub: 'pick the mode', tiles: MMODES.map(([mo, l, s, sm]) => ({ l, s, sm, big: 1, f: () => mmHost(mo) })) },
  robugs: { t: 'ROBUGS', sub: 'the robugs pour out of the hive: hold the beacon', tiles: [{ l: 'SOLO', s: 'just you', ic: 'user', wide: 1, hot: 1, f: () => mmRobugs() }, { l: 'ONLINE', s: '2 - 4 players · share the invite', ic: 'team', f: () => mmHostRb() }] },
  char: { t: 'CHARACTER' }, room: { t: 'YOUR ROOM' }, join: { t: 'JOIN A FRIEND' }, finding: { t: 'ONLINE' } };
/* (1723, his: "the panels are big squares that just swing away -- I want an Iron Man suit / FUI feel") MENU FOLD, pass 1: a panel that goes FOLDS AWAY -- its own
   picture cut into 2-3 hinged strips (live clones of it) that rotate shut onto each other toward the middle seam, then the folded bar retracts; a panel that comes
   UNFOLDS out of a seam -- a thin bar opens across the middle, slides out to full width, then pops open in steps (a 3-part reveal), cyan / magenta seam lines riding
   its edges with tick-mark rows and hinge ticks, a tactile click per fold. ~.3 s each, never blocking input. No filters / shadows. Perf LOOK: MENU FOLD (santa.mfold) */
const MFOLD = { on: (() => { try { return localStorage.getItem('santa.mfold') !== 'OLD'; } catch (e) { return true; } })(), dur: 300 };
setTimeout(() => { if (window.JAX) JAX.mmOpen = mmOpen; /* debug */ if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MENU FOLD: ' + (MFOLD.on ? 'UNFOLD (FUI folds)' : 'OLD'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MFOLD.on = !MFOLD.on; try { localStorage.setItem('santa.mfold', MFOLD.on ? 'UNFOLD' : 'OLD'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
{ const st = document.createElement('style'); st.textContent = `.mfwrap { position: fixed; pointer-events: none; z-index: 2147482000; perspective: 900px; }
  .mfstrip { position: absolute; left: 0; width: 100%; overflow: hidden; backface-visibility: hidden; }
  .mfstrip > .mfclone { position: absolute; left: 0; margin: 0 !important; transform: none !important; animation: none !important; transition: none !important; }
  .mfseam { position: absolute; left: 0; width: 100%; height: 3px; background: linear-gradient(90deg, rgba(54,244,255,0), #36f4ff 12%, #ff3ad2 50%, #36f4ff 88%, rgba(54,244,255,0)); }
  .mfticks { position: absolute; left: 6%; width: 88%; height: 5px; background: repeating-linear-gradient(90deg, rgba(160,250,255,.85) 0 1px, transparent 1px 9px); }
  .mfhinge { position: absolute; width: 10px; height: 10px; border: 2px solid #ff3ad2; border-radius: 2px; }`; document.head.appendChild(st); }
function mfClick(k) { try { if (typeof tsfx === 'function') tsfx(k % 2 ? 'latch' : 'rclick'); } catch (e) {} }
function mfDecor(wrap, w, h, edges) { const L = []; for (const y of edges) { const a = document.createElement('div'); a.className = 'mfseam'; a.style.top = (y - 1) + 'px'; wrap.appendChild(a); const t = document.createElement('div'); t.className = 'mfticks'; t.style.top = (y + 3) + 'px'; wrap.appendChild(t);
    for (const x of [-6, w - 4]) { const hg = document.createElement('div'); hg.className = 'mfhinge'; hg.style.left = x + 'px'; hg.style.top = (y - 5) + 'px'; wrap.appendChild(hg); } L.push(a, t); } return L; }
/* FOLD AWAY: call BEFORE the panel is hidden / redrawn (it clones what it shows now) */
function mfFoldOut(el) { if (!MFOLD.on || !el || !el.isConnected) return; const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20 || getComputedStyle(el).display === 'none') return;
  const n = r.height > 260 ? 3 : 2, h = r.height / n, wrap = document.createElement('div'); wrap.className = 'mfwrap'; Object.assign(wrap.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const strips = []; for (let i = 0; i < n; i++) { const sd = document.createElement('div'); sd.className = 'mfstrip'; sd.style.top = (i * h) + 'px'; sd.style.height = (h + .5) + 'px';
    const c = el.cloneNode(true); c.classList.add('mfclone'); Object.assign(c.style, { top: (-i * h) + 'px', width: r.width + 'px', height: r.height + 'px', display: getComputedStyle(el).display, position: 'absolute', left: '0px', right: 'auto', bottom: 'auto' });
    /* keep ids + a bare shell of each ancestor so '#sandboxes .card'-style rules still hit the clone (the clones sit after the originals, so getElementById still finds the real ones) */
    let node = c; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const sh = a.cloneNode(false); sh.classList.add('on'); Object.assign(sh.style, { display: 'block', position: 'static', background: 'none', border: '0', padding: '0', margin: '0', width: 'auto', height: 'auto', transform: 'none', opacity: '1', animation: 'none' }); sh.appendChild(node); node = sh; }
    sd.appendChild(node); wrap.appendChild(sd); strips.push(sd); }
  const deco = mfDecor(wrap, r.width, r.height, Array.from({ length: n - 1 }, (_, i) => (i + 1) * h)); document.body.appendChild(wrap);
  const mid = r.height / 2, D = MFOLD.dur;
  strips.forEach((sd, i) => { const cy = i * h + h / 2, up = cy < mid, ori = up ? 'bottom' : 'top'; sd.style.transformOrigin = '50% ' + (up ? '100%' : '0%');
    if (n === 3 && i === 1) { sd.style.transformOrigin = '50% 50%'; sd.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(1)', offset: .45 }, { transform: 'scaleY(.07)' }], { duration: D * .7, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }); return; } /* the spine stays, then crushes to a bar */
    sd.animate([{ transform: 'translateY(0) rotateX(0deg)', opacity: 1 }, { transform: 'translateY(' + (n === 3 ? 0 : (mid - cy) * .9) + 'px) rotateX(' + (up ? -96 : 96) + 'deg)', opacity: .7 }], { duration: D * .5, delay: i * 30, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
    setTimeout(() => mfClick(i), i * 35 + D * .45); });
  for (const d of deco) d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D * .5, fill: 'forwards' });
  const fin = wrap.animate([{ transform: 'scaleX(1)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .65 }, { transform: 'scaleX(.03)', opacity: 0 }], { duration: D, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' });
  fin.onfinish = () => wrap.remove(); const kill = () => { if (fin.playState === 'paused') setTimeout(kill, 500); else wrap.remove(); }; setTimeout(kill, D * 3); }
/* UNFOLD: call right AFTER the panel is shown / redrawn */
function mfUnfold(el) { if (!MFOLD.on || !el || !el.isConnected) return; const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return; const D = MFOLD.dur, H = r.height;
  try { el.getAnimations().forEach(a => { if (a.id === 'mfu') a.cancel(); }); } catch (e) {}
  const a = el.animate([{ clipPath: 'inset(49.5% 50% 49.5% 50%)' }, { clipPath: 'inset(49.5% 0% 49.5% 0%)', offset: .3 }, { clipPath: 'inset(33% 0% 33% 0%)', offset: .5 }, { clipPath: 'inset(33% 0% 33% 0%)', offset: .6 }, { clipPath: 'inset(0% 0% 0% 0%)' }], { duration: D, easing: 'cubic-bezier(.2,.7,.25,1)' }); a.id = 'mfu';
  const wrap = document.createElement('div'); wrap.className = 'mfwrap'; Object.assign(wrap.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: H + 'px' });
  for (const [k, y0, y1, y2] of [[0, H * .495, H * .33, 0], [1, H * .505, H * .67, H]]) { const s = document.createElement('div'); s.className = 'mfseam'; wrap.appendChild(s); const t = document.createElement('div'); t.className = 'mfticks'; wrap.appendChild(t);
    const ty = v => (k ? v + 3 : v - 8);
    s.animate([{ top: y0 + 'px', transform: 'scaleX(0)' }, { top: y0 + 'px', transform: 'scaleX(1)', offset: .3 }, { top: y1 + 'px', transform: 'scaleX(1)', offset: .5 }, { top: y1 + 'px', offset: .6 }, { top: y2 + 'px', transform: 'scaleX(1)', opacity: 1, offset: .92 }, { top: y2 + 'px', opacity: 0 }], { duration: D * 1.15, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'forwards' });
    t.animate([{ top: ty(y0) + 'px', opacity: 0 }, { top: ty(y0) + 'px', opacity: 1, offset: .3 }, { top: ty(y1) + 'px', offset: .5 }, { top: ty(y1) + 'px', offset: .6 }, { top: ty(y2) + 'px', opacity: .9, offset: .92 }, { top: ty(y2) + 'px', opacity: 0 }], { duration: D * 1.15, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'forwards' });
    for (const x of [-6, r.width - 4]) { const hg = document.createElement('div'); hg.className = 'mfhinge'; wrap.appendChild(hg); hg.style.left = x + 'px'; hg.animate([{ top: (y0 - 5) + 'px', opacity: 0 }, { top: (y1 - 5) + 'px', opacity: 1, offset: .5 }, { top: (y2 - 5) + 'px', opacity: 1, offset: .9 }, { top: (y2 - 5) + 'px', opacity: 0 }], { duration: D * 1.15, fill: 'forwards' }); } }
  document.body.appendChild(wrap); setTimeout(() => wrap.remove(), D * 1.15 + 60); [0, D * .3, D * .6].forEach((t, i) => setTimeout(() => mfClick(i + 1), t)); }
function mmToast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(MM.toastT); MM.toastT = setTimeout(() => el.classList.remove('on'), 1500); }
function mmSvg(k) { return k ? '<svg viewBox="0 0 24 24"><path d="' + MMIC[k] + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''; }
function mmBtn(cls, html, f) { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); f(); }); return b; }
function mmOpen(at, back) { if (!selecting) return; const pane = document.getElementById('mm'); if (!MM.at) { MM.hist = []; document.body.classList.add('mm'); sfxSet('ui', .5, 1.1, 1.2); } else { if (!back && at !== MM.at) MM.hist.push(MM.at); if (at !== MM.at) mfFoldOut(pane); } /* (1723) the old screen folds away */
  MM.at = at; mmDraw(); mfUnfold(pane); } /* the new one unfolds out of its seam */
function mmClose(silent) { if (!MM.at) return; mfFoldOut(document.getElementById('mm')); /* (1723) */ MM.at = null; MM.hist = []; document.body.classList.remove('mm'); if (!silent) sfxSet('ui', .5, .9, 1); if (selecting) mnavSet(document.getElementById('selplay')); }
function mmBack() { if (MM.at === 'finding') { if (NETQ.find) netQmCancel(); netLeave(); } if (MM.at === 'room' || (MM.at === 'finding' && MM.mo === 'join')) netLeave(); // leaving a search / a room ends it
  sfxSet('ui', .4, .9, 1); const p = MM.hist.pop(); if (p) mmOpen(p, true); else mmClose(); }
function mmDraw() { const S = MMS[MM.at], B = MM.body; B.innerHTML = ''; B.className = 'mmbody mm-' + MM.at; MM.tt.textContent = S.t; MM.st.textContent = S.sub || '';
  if (S.tiles) for (const T of S.tiles) { const b = mmBtn('tile' + (T.wide ? ' wide' : '') + (T.big ? ' big' : '') + (T.sm ? ' sm' : '') + (T.hot ? ' hot' : '') + (T.soon ? ' soon' : ''),
      mmSvg(T.ic) + '<b>' + T.l + '</b>' + (T.s ? '<i>' + T.s + '</i>' : '') + (T.soon ? '<em>SOON</em>' : ''),
      () => { if (T.soon) { mmToast(T.l + ': SOON'); sfxSet('ui', .3, .7, .75); return; } sfxSet('ui', .5, 1.1, 1.2); if (T.go) mmOpen(T.go); else T.f(); }); B.appendChild(b); }
  if (MM.at === 'char') { const r = document.createElement('div'); r.className = 'mmpick';
    r.append(mmBtn('arrow', '&#9664;', () => selStep(-1)), Object.assign(document.createElement('b'), { id: 'mmname' }), mmBtn('arrow', '&#9654;', () => selStep(1))); B.appendChild(r);
    B.appendChild(mmBtn('tile soon wide', mmSvg('gear') + '<b>HERO HUE</b><i>your colours</i><em>SOON</em>', () => mmToast('HERO HUE: SOON')));
    B.appendChild(mmBtn('tile hot wide', '<b>DONE</b>', () => mmBack())); }
  if (MM.at === 'room') { const c = MM.code, link = mmLink(c, MM.mo);
    B.innerHTML = '<div class="mmcode"><i>ROOM CODE</i><b>' + c + '</b><i>' + (MM.mo === 'coop' ? ['', 'CO-OP · FREE ROAM'] : MM.mo === 'robugs' ? ['', 'ROBUGS · CO-OP'] : MMODES.find(m => m[0] === MM.mo) || [, MM.mo])[1] + ' · <span id="mmwho">just you so far</span></i></div>';
    B.appendChild(mmBtn('tile wide', mmSvg('link') + '<b>SHARE INVITE LINK</b><i>' + link.replace(/^https?:\/\//, '') + '</i>', () => mmShare(c, link)));
    B.appendChild(mmBtn('tile hot wide', mmSvg('play') + (MM.mo === 'coop' || MM.mo === 'robugs' ? '<b>START</b><i>friends can join any time</i>' : '<b>START MATCH</b><i>friends can still join</i>'), () => MM.mo === 'robugs' ? mmRobugs() : selGo())); }
  if (MM.at === 'join') { MM.ci = Math.min(MM.ci, 3);
    const w = document.createElement('div'); w.className = 'mmslots tile wide'; w.innerHTML = '<div class="slots">' + [0, 1, 2, 3].map(i => '<span data-i="' + i + '"></span>').join('') + '</div>'
      + '<input id="mmcode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text"><i>type the 4 letters your friend shares</i>';
    B.appendChild(w); const inp = w.querySelector('input'); inp.value = MM.code;
    inp.addEventListener('input', () => { MM.code = inp.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); inp.value = MM.code; MM.ci = Math.min(MM.code.length, 3); mmSlots(); });
    w.addEventListener('pointerdown', e => { e.stopPropagation(); setTimeout(() => inp.focus(), 0); });
    B.appendChild(mmBtn('tile hot wide', mmSvg('door') + '<b>JOIN</b>', () => mmJoin())); mmSlots();
    if (!document.body.classList.contains('gpnav')) try { inp.focus({ preventScroll: true }); } catch (e) {} } // a touch / click: the keyboard comes straight up
  if (MM.at === 'finding') { B.innerHTML = '<div class="mmfind"><div class="spin"></div><b id="mmfst">' + (MM.mo === 'join' ? 'JOINING ' + MM.code : 'FINDING A MATCH') + '</b><i id="mmfsub"></i></div>';
    B.appendChild(mmBtn('tile wide', '<b>CANCEL</b>', () => mmBack())); }
  if (document.body.classList.contains('gpnav') || MNAV.focus) { const f = MM.el.querySelector('.tile.hot:not(.soon)') || MM.el.querySelector('.tile:not(.soon)') || MM.el.querySelector('.mmback'); mnavSet(f); } }
function mmSlots() { const sp = MM.el.querySelectorAll('.mmslots span'); sp.forEach((el, i) => { el.textContent = MM.code[i] || ''; el.classList.toggle('cur', i === MM.ci && MNAV.focus && MNAV.focus.classList.contains('mmslots')); }); }
function mmLink(c, mo) { return location.origin + location.pathname + '?match=' + c + '&mode=' + (mo === 'robugs' ? 'coop' : mo); }
function mmShare(c, link) { const t = 'Play SANTA SLAYS with me -- room ' + c; if (navigator.share) navigator.share({ title: 'SANTA SLAYS', text: t, url: link }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => mmToast('INVITE LINK COPIED'), () => mmToast('ROOM ' + c)); else mmToast('ROOM ' + c); }
function mmOptions() { const b = document.querySelector('#selmenu [data-m=settings]'); if (b) mnavPress(b); if (menuOpen()) mnavCardOpen(); }
// ONLINE: QUICK PLAY = 11_net's quick match for that mode; we wait here (status from netStatus(), cancellable) until it has a room, then go in.
// After a few seconds a PLAY NOW appears: in, and the search carries on in the game (its status chip).
function mmQuick(mo) { if (typeof netQuick !== 'function') { mmToast('ONLINE IS NOT READY'); return; } MM.mo = mo; MM.t0 = performance.now(); netQuick(mo); mmOpen('finding'); }
function mmRobugs() { if (typeof rbgStart !== 'function') { mmToast('ROBUGS IS NOT READY'); return; } selGo(() => setTimeout(() => { try { rbgStart(); } catch (e) {} }, 0)); } // (05p) PLAY > ROBUGS > SOLO
function mmHostRb() { netMode('coop', false); const c = netCode(); netJoin(c, 1); MM.code = (NET.room || c).replace(/^SS-/, ''); MM.mo = 'robugs'; mmOpen('room'); } // (05p) ROBUGS online: a co-op room whose host starts the run on START
function mmHost(mo) { netMode(mo, false); const c = netCode(); netJoin(c, 1); MM.code = (NET.room || c).replace(/^SS-/, ''); MM.mo = mo; mmOpen('room'); }
function mmJoin() { if (MM.code.length < 4) { mmToast('THE CODE IS 4 LETTERS'); return; } const i = document.getElementById('mmcode'); if (i) i.blur();
  netJoin(MM.code, 0); MM.mo = 'join'; MM.t0 = performance.now(); mmOpen('finding'); }
function mmTick() { // the live bits: the search status, the room's head count, going in once connected
  if (!MM.at || !selecting) return;
  if (MM.at === 'finding') { const st = (typeof netStatus === 'function' ? netStatus() : '') || '', sub = document.getElementById('mmfsub'), el = performance.now() - MM.t0;
    if (sub) { const line = st.split('\n')[0].replace(/^ · /, ''); if (sub.textContent !== line) sub.textContent = line; }
    if (!NETQ.find && NET.on && NET.myId != null) { selGo(); return; } // in a room: go
    if (el > 6000 && !MM.body.querySelector('.now')) { const b = mmBtn('tile hot wide now', mmSvg('play') + '<b>PLAY NOW</b><i>the search carries on in the game</i>', () => selGo()); MM.body.insertBefore(b, MM.body.lastChild); } }
  if (MM.at === 'room') { const w = document.getElementById('mmwho'); if (w) { const n = NET.myId == null ? -1 : Object.keys(NET.peers).length + 1, t = n < 0 ? 'opening the room...' : n === 1 ? 'just you so far' : n + ' players in'; if (w.textContent !== t) w.textContent = t; } }
  if (MM.at === 'char') { const n = document.getElementById('mmname'); if (n && n.textContent !== selName.textContent) n.textContent = selName.textContent; } }
(function mmLoop() { requestAnimationFrame(mmLoop); try { mmTick(); } catch (e) {} })();
MM.el.querySelector('.mmback').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); mmBack(); });
// PAD / KEYS on the menu: the nearest focusable in the pushed direction (a grid of tiles reads naturally); the code slots take up / down as letters
function mmFocusables() { return [...MM.el.querySelectorAll('.mmback, .mmbody button, .mmslots')].filter(e => e.offsetParent); }
function mmNav(a) {
  const L = mmFocusables(); let f = MNAV.focus; if (!L.includes(f)) f = null;
  if (a === 'back') { mmBack(); return; }
  if (a === 'lb' || a === 'rb') { audio(); selStep(a === 'rb' ? 1 : -1); return; }
  if (!f) { mnavSet(MM.el.querySelector('.tile.hot:not(.soon)') || L.find(e => !e.classList.contains('mmback')) || L[0]); return; }
  if (a === 'ok' || a === 'start') { if (f.classList.contains('mmslots')) { const j = MM.el.querySelector('.mmbody .tile.hot'); if (MM.code.length === 4 && j) mnavSet(j); else MM.ci = Math.min(3, MM.ci + 1); mmSlots(); return; } if (f.classList.contains('tile') && !f.dataset.noshot) menuShot(f, () => mnavPress(f)); else mnavPress(f); return; }
  if (f.classList.contains('mmslots')) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (a === 'up' || a === 'down') { const cur = MM.code[MM.ci] || (a === 'up' ? 'Z' : 'B'); let k = A.indexOf(cur); k = ((k < 0 ? 0 : k) + (a === 'up' ? -1 : 1) + A.length) % A.length;
      const ch = MM.code.padEnd(MM.ci, 'A').split(''); ch[MM.ci] = A[k]; MM.code = ch.join('').slice(0, 4); const inp = document.getElementById('mmcode'); if (inp) inp.value = MM.code; mmSlots(); sfxSet('ui', .25, 1.3, 1.4); return; }
    if (a === 'left' && MM.ci > 0) { MM.ci--; mmSlots(); return; } if (a === 'right' && MM.ci < 3) { MM.ci++; mmSlots(); return; } }
  const r0 = f.getBoundingClientRect(), x0 = r0.left + r0.width / 2, y0 = r0.top + r0.height / 2; let best = null, bs = 1e9;
  for (const e of L) { if (e === f) continue; const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - x0, dy = r.top + r.height / 2 - y0;
    const v = a === 'up' || a === 'down', p = a === 'up' ? -dy : a === 'down' ? dy : a === 'left' ? -dx : dx;   /* q: the side gap between the boxes (0 when they overlap across) */
    const q = v ? Math.max(0, r.left - r0.right, r0.left - r.right) : Math.max(0, r.top - r0.bottom, r0.top - r.bottom);
    if (p < 6) continue; const sc = p + q * 2.2; if (sc < bs) { bs = sc; best = e; } }
  if (best) { mnavSet(best); mmSlots(); sfxSet('ui', .25, 1.3, 1.4); } }

// ---------------------------------------------------------------- FEET ON THE PAD (build 411, his: "the CYANIDE SUIT is DOWN (sunk) on the start screen ... they all
// need to look like they're actually STANDING on it"). Every frame on the title her SOLE -- the lowest foot / toe bone, less that hero's sole depth
// under it -- is put on the stage floor (selRoot's y), whatever the hero, the clip or the rest offsets do. The sole depth is measured ONCE per hero
// from the posed skinned mesh itself (three r180 skins every vertex for the box), so a hero whose bones and mesh disagree still lands right.
const SELG = { k: {}, bones: {}, y: 0, at: '', s: {}, hipRef: .97, legs: {}, footTol: .02 }; // (build 493) s: each hero's title scale -- hips SELG.hipRef m over her soles (CYANIDE stood ~7% taller than the others)
// (build 502, his: "her back foot is floating ... only the main one"): measured -- CYANIDE's own hand-posed stance lifts her back foot (toe 19 cm, ankle 31 cm
// up; every other hero has both toes ~5 cm). selGround stood her lowest foot on the pad, so the other HOVERED. On the title each leg whose toe is above the
// lower toe by more than SELG.footTol is PLANTED: a two-bone IK (UpLeg -> Leg -> Foot) brings the ankle down by the excess, the foot keeps its world angle.
const _lk = { h: new THREE.Vector3(), k: new THREE.Vector3(), a: new THREE.Vector3(), t: new THREE.Vector3(), q: new THREE.Quaternion(), fq: new THREE.Quaternion(), pq: new THREE.Quaternion(), u: new THREE.Vector3(), w: new THREE.Vector3() };
function setWorldQ(b, wq) { b.parent.getWorldQuaternion(_lk.pq); b.quaternion.copy(_lk.pq.invert().multiply(wq)); b.updateMatrixWorld(true); }
function legIK(up, kn, ft, drop) { const K = _lk; up.getWorldPosition(K.h); kn.getWorldPosition(K.k); ft.getWorldPosition(K.a); ft.getWorldQuaternion(K.fq);
  K.t.copy(K.a); K.t.y -= drop; const A = K.h.distanceTo(K.k), B = K.k.distanceTo(K.a), C = clamp(K.h.distanceTo(K.t), Math.abs(A - B) + 1e-4, A + B - 1e-4);
  // 1) the knee: the hip-knee-ankle angle that gives the reach C
  const cur = K.u.subVectors(K.h, K.k).normalize().angleTo(K.w.subVectors(K.a, K.k).normalize()), want = Math.acos(clamp((A * A + B * B - C * C) / (2 * A * B), -1, 1));
  const ax = new THREE.Vector3().crossVectors(K.u, K.w); if (ax.lengthSq() > 1e-8) { ax.normalize(); kn.getWorldQuaternion(K.q); setWorldQ(kn, new THREE.Quaternion().setFromAxisAngle(ax, want - cur).multiply(K.q)); }
  // 2) the hip: swing the leg so the ankle lands on the target
  ft.getWorldPosition(K.a); const q = new THREE.Quaternion().setFromUnitVectors(K.u.subVectors(K.a, K.h).normalize(), K.w.subVectors(K.t, K.h).normalize());
  up.getWorldQuaternion(K.q); setWorldQ(up, q.multiply(K.q)); setWorldQ(ft, K.fq); } // the foot keeps its angle
function plantFeet() { if (tartActive()) return; /* (532) her painting stands in for her */ const L = (SELG.legs[charId] && SELG.legs[charId].root === model && SELG.legs[charId]) || (SELG.legs[charId] = (() => { const by = {}; let hips = null; model.traverse(o => { if (o.isBone) { if (!hips && /Hips$/.test(o.name)) hips = o; const m = o.name.match(/(Left|Right)(UpLeg|Leg|Foot|ToeBase)$/); if (m) (by[m[1]] = by[m[1]] || {})[m[2]] = o; } });
    const g = ['Left', 'Right'].map(s => by[s]).filter(g => g && g.UpLeg && g.Leg && g.Foot && g.ToeBase); g.hips = hips; g.root = model; return g; })()); if (L.length !== 2 || !L.hips) return;
  if (L.set && L.hips.position.equals(L.set)) L.hips.position.copy(L.was); L.set = null; // (502) the clip does not rewrite the hips' position: undo last frame's drop first, or it compounds
  model.updateMatrixWorld(true); const v = new THREE.Vector3(), ty = L.map(g => g.ToeBase.getWorldPosition(v).y), lo = Math.min(...ty), hi = ty[0] > ty[1] ? 0 : 1, ex = ty[hi] - lo;
  if (ex <= SELG.footTol) { SELG.ikDbg = { ok: 1, before: ty.map(x => +x.toFixed(3)) }; return; }
  const anc = L.map(g => g.Foot.getWorldPosition(new THREE.Vector3())); anc[hi].y -= ex; // the ankle targets: the low one stays, the high one comes down
  // the hips come down until the raised leg can reach (its own length, 99.5 %)
  const G = L[hi], h = G.UpLeg.getWorldPosition(new THREE.Vector3()), len = (h.distanceTo(G.Leg.getWorldPosition(v)) + G.Leg.getWorldPosition(v).distanceTo(G.Foot.getWorldPosition(new THREE.Vector3()))) * .995;
  const dx = Math.hypot(h.x - anc[hi].x, h.z - anc[hi].z), dyNow = h.y - anc[hi].y, dyMax = Math.sqrt(Math.max(0, len * len - dx * dx)), drop = Math.max(0, dyNow - dyMax);
  if (drop > 0) { L.was = L.hips.position.clone(); const hp = L.hips.getWorldPosition(new THREE.Vector3()); hp.y -= drop; L.hips.parent.worldToLocal(hp); L.hips.position.copy(hp); L.set = hp.clone(); L.hips.updateMatrixWorld(true); }
  L.forEach((g, i) => { g.Foot.updateMatrixWorld(true); const a = g.Foot.getWorldPosition(new THREE.Vector3()); legIK(g.UpLeg, g.Leg, g.Foot, a.y - anc[i].y); });
  model.updateMatrixWorld(true); SELG.ikDbg = { drop: +drop.toFixed(3), before: ty.map(x => +x.toFixed(3)), after: L.map(g => +g.ToeBase.getWorldPosition(v).y.toFixed(3)) }; }
function selGround() { if (!model || !selecting) return; heroTitleGround(selRoot.getWorldPosition(new THREE.Vector3()).y + (() => { try { const K = SIGF.on && SIGF.K; return K && K.dish && K.mesh.visible ? K.mesh.position.y - selRoot.getWorldPosition(new THREE.Vector3()).y + K.top : 0; } catch (e) { return 0; } })(), selRoot); }   /* (1975) she stands ON the sigil's stepped dish (08g) */
/* (2035) her title SCALE + her soles on the floor at world height floorW (the title: selRoot's deck; the hub: its stage) -- writes model.scale + model.position.y
   (x / z zeroed on a hero change), relative to her parent; the contact shadow under her joins shadowRoot */
function heroTitleGround(floorW, shadowRoot) { if (!model || !tposeOn()) return; try { if (QDROP.ph === 'fall') return; } catch (e) {} /* (1830) the trapdoor drop moves her */ const id = charId; let L = SELG.bones[id];
  if (!L) { L = SELG.bones[id] = []; model.traverse(o => { if (o.isBone && /foot|toe/i.test(o.name)) L.push(o); }); }
  if (SELG.at !== id) { if (SELG.prevModel && SELG.prevModel !== model) SELG.prevModel.scale.setScalar(1); SELG.prevModel = model; SELG.at = id; model.position.set(0, 0, 0); SELG.y = null; }
  const sc = SELG.s[id] || 1; model.scale.setScalar(sc); const y0 = model.position.y; model.position.y = 0; model.updateMatrixWorld(true);
  if (SELG.k[id] == null) { let m0 = Infinity, mg = Infinity; const bx = new THREE.Box3(), w = new THREE.Vector3(); for (const b of L) m0 = Math.min(m0, b.getWorldPosition(w).y); // (502) her sole depth from her OWN pose, before the plant
    model.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.computeBoundingBox(); bx.copy(o.boundingBox).applyMatrix4(o.matrixWorld); mg = Math.min(mg, bx.min.y); } }); SELG.k[id] = isFinite(m0) && isFinite(mg) ? m0 - mg : 0; }
  const dW = DFEET.on ? selDanceW() : 0; if (dW < .01) plantFeet(); // (502) both feet down, then her lowest foot is put on the pad -- (DANCE FEET) not while she dances: the lock below owns her legs
  let mb = Infinity; const v = new THREE.Vector3(); for (const b of L) mb = Math.min(mb, b.getWorldPosition(v).y);
  if (SELG.k[id] == null) { let mg = Infinity; const bx = new THREE.Box3(); // the posed mesh's lowest point, once
    model.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.computeBoundingBox(); bx.copy(o.boundingBox).applyMatrix4(o.matrixWorld); mg = Math.min(mg, bx.min.y); } });
    SELG.k[id] = isFinite(mb) && isFinite(mg) ? mb - mg : 0; }
  const floor = floorW, sole = isFinite(mb) ? mb - SELG.k[id] * sc : floor, want = floor - sole;
  if (!SELG.s[id] && isFinite(mb)) { let hip = null; model.traverse(o => { if (!hip && o.isBone && /hips$/i.test(o.name)) hip = o; }); // once per hero, at scale 1: her hips over her soles -> her title scale
    if (hip) SELG.s[id] = clamp(SELG.hipRef / Math.max(.3, hip.getWorldPosition(new THREE.Vector3()).y - sole), .85, 1.15); }
  if (!SELG.shadow) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(8,0,16,.85)'); gr.addColorStop(.55, 'rgba(8,0,16,.4)'); gr.addColorStop(1, 'rgba(8,0,16,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; // (build 419) a soft CONTACT SHADOW on the floor under her feet: flat, so it foreshortens with the deck
    const m = SELG.shadow = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 2; (shadowRoot || selRoot).add(m); } if (shadowRoot && SELG.shadow.parent !== shadowRoot) shadowRoot.add(SELG.shadow);
  if (typeof PLANT !== 'undefined' && PLANT.on) { const ffn = TPOSE.ext && !selecting ? (() => floorW) : selFloorAt; /* (2040, the hub: a FLAT floor at floorW -- selFloorAt rays the TITLE stage's meshes, she sank half her height) */ model.position.y = 0; model.updateMatrixWorld(true); const sh = plantFeetNow(ffn, 1); if (dW > .01) { const R = dfeetRest(); if (R) { const wp = model.getWorldPosition(new THREE.Vector3()), fl = ffn(wp.x, wp.z, wp.y), yl = model.position.y + (fl - wp.y) - R.sole * model.scale.y; model.position.y += (yl - model.position.y) * dW; model.updateMatrixWorld(true); } } SELG.y = model.position.y; SELG.last = { id, lift: +sh.toFixed(3), plant: PLANT.dbg }; return; }   /* (07b IDLE FEET PLANT) her real soles onto the stage's own floor mesh */
  SELG.y = SELG.y == null ? want : SELG.y + (want - SELG.y) * .35; model.position.y = isFinite(SELG.y) ? SELG.y : y0; SELG.last = { id, lift: +want.toFixed(3), k: +SELG.k[id].toFixed(3) }; }
/* (Colin on 1644: "a foot-flattening / ground algorithm fights dances that lift a foot: feet turn sideways, twitch ... for the select screen, feet PLANTED
   always") DANCE FEET. Measured on 1644: each foot slid 18-26 cm and turned up to 70 deg over 10 s of a select dance -- the take's steps, the old toe IK
   (plantFeet) dragging a lifted foot down by its toe, the plant IK, and the title's hip turn (tgaFace) swinging both legs about the hips. ONE rule now, one
   writer, LAST (after the title gun arm + its hip turn): while she dances on the select stage both feet are LOCKED flat at her REST stance (her own rest pose:
   the ankles where they rest, the soles flat, toes forward, turned only by the title facing), a two-bone IK per leg; the hips + knees take the dance (the
   hips come down if a leg cannot reach). Her body height is set once from her rest soles onto the stage floor (no per-frame plant bob). Eased in / out with
   the dance's own weight. Perf PLAYER & MOVES: SELECT DANCE FEET: PLANTED / FREE (santa.dfeet). */
const DFEET = { on: (() => { try { return localStorage.getItem('santa.dfeet') !== 'FREE'; } catch (e) { return true; } })(), R: {}, dbg: null };
function selDanceW() { const rc = RECS[charId]; if (!rc || !rc.W || !tposeOn() || rc.scene !== model) return 0; let w = 0; for (const n of DANCEN) if (rc.W[n]) w = Math.max(w, rc.W[n].lo || 0); return clamp(w, 0, 1); }
function dfeetRest() { const rc = RECS[charId]; if (!rc || !rc.restLocal || rc.scene !== model) return null; const R0 = DFEET.R[charId]; if (R0 && R0.root === model) return R0.ok ? R0 : null;
  const R = DFEET.R[charId] = { root: model, ok: false }, by = {}; let hips = null; model.traverse(o => { if (!o.isBone) return; if (!hips && /Hips$/.test(o.name)) hips = o; const m = o.name.match(/(Left|Right)(UpLeg|Leg|Foot|ToeBase)$/); if (m && !(by[m[1]] && by[m[1]][m[2]])) (by[m[1]] = by[m[1]] || {})[m[2]] = o; });
  if (!hips || !['Left', 'Right'].every(sd => by[sd] && by[sd].UpLeg && by[sd].Leg && by[sd].Foot)) return null;
  const keep = rc.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]); for (const [b, q, p] of rc.restLocal) { b.quaternion.copy(q); b.position.copy(p); } model.updateMatrixWorld(true);
  try { const mq = model.getWorldQuaternion(new THREE.Quaternion()).invert(), D = typeof hlfData === 'function' ? hlfData() : null; let sole = Infinity;
    R.legs = ['Left', 'Right'].map(sd => { const g = by[sd]; return { g, a: model.worldToLocal(g.Foot.getWorldPosition(new THREE.Vector3())), fq: mq.clone().multiply(g.Foot.getWorldQuaternion(new THREE.Quaternion())), tq: g.ToeBase ? g.ToeBase.quaternion.clone() : null }; });
    if (D && D.Left && D.Right) for (const sd of ['Left', 'Right']) { const lo = plantLow(D[sd]); if (lo.at) sole = Math.min(sole, model.worldToLocal(lo.at.clone()).y); }
    if (!isFinite(sole)) sole = Math.min(...R.legs.map(L => L.a.y)) - .08; R.sole = sole; R.hips = hips; R.ok = true; }
  finally { rc.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); model.updateMatrixWorld(true); }
  return R; }
/* (Colin on 1647, HAVOC's groove: "at some point the pistol intersects her body") GUN CLEAR. Measured: with the hold off (DANCE ARM) the gun rides her
   hanging hand, and over her dance its mesh sat 0.1 - 1 cm from her skin on EVERY frame (thigh 46 %, hips + belly 41 %, her other forearm) -- in her, by eye.
   Every frame she dances on the title with the gun in hand: ~90 points of the gun's mesh against ~1400 of her own skin vertices (hips / spine / legs / skirt
   / the other upper arm: not the gun arm, the other hand + forearm or the head), each with its skinned normal; a point closer than GCLR.gap (2.5 cm) along it is
   in. The worst point is then moved out along its normal by the depth (up to 6 passes): a point out on the barrel (> 8 cm from the wrist) by a turn of
   the WRIST (capped GCLR.maxH deg -- the barrel hung down into her thigh, and the shoulder cannot swing a barrel out of a thigh), else the arm from the
   shoulder (capped GCLR.max deg). Only her skin within the gun's reach is tested (a few dozen points); eased in FAST (GCLR.rise) and out slowly (GCLR.fall) so it never pops, and the gun is re-seated in the hand. Every hero, any dance.
   Perf PLAYER & MOVES: DANCE GUN CLEAR ON / OFF (santa.gclr). GCLR.dbg: depth before / after, deg. */
const GCLR = { on: (() => { try { return localStorage.getItem('santa.gclr2') === '1'; } catch (e) { return false; } })(), /* (Colin on 1673: HAVOC's 'gun arm is tweaking all over the place') OFF by default (a new key, so his phone gets OFF): the passes did not converge on her thigh and jumped between fixes frame to frame */ gap: .025, max: 35, maxH: 60, rise: 30, fall: 5, Q: new THREE.Quaternion(), QH: new THREE.Quaternion(), B: {}, dbg: null };
function gclrBody(side) { const key = charId + side, c = GCLR.B[key]; if (c && c.root === model) return c; const pts = [], other = side === 'Left' ? 'Right' : 'Left'; const gunArm = new RegExp(side + '(Arm|ForeArm|Hand)|' + other + '(ForeArm|Hand)'), skip = /Head|Neck|HeadTop|weapon|Eye/i; /* the other hand + forearm too: a gun touching her other hand is not 'in her body', and chasing it threw the arm out */
  model.traverse(o => { if (!o.isSkinnedMesh || !o.visible || !o.geometry.attributes.skinIndex) return; const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 5000));
    for (let i = 0; i < n; i += st) { let wb = 0, ib = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > wb) { wb = w; ib = si.getComponent(i, k); } } const b = o.skeleton.bones[ib]; if (!b || gunArm.test(b.name) || skip.test(b.name)) continue;
      if (!o.geometry.attributes.normal) continue; pts.push({ o, i, b, bi: ib }); } });
  const r = { root: model, pts: pts.length > 1400 ? pts.filter((_, i) => i % Math.ceil(pts.length / 1400) === 0) : pts }; return GCLR.B[key] = r; }
const _gcl = { v: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), n: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Quaternion(), M: new THREE.Matrix4() };
function gclrPts(g) { if (!g.userData.gcl) { const L = []; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 40)); for (let i = 0; i < P.count; i += st) L.push(new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } });
    g.userData.gcl = L.length > 90 ? L.filter((_, i) => i % Math.ceil(L.length / 90) === 0) : L; } return g.userData.gcl; }
function gclrSkin(body) { const out = [], M = new Map(); for (const p of body) { const o = p.o; let m = M.get(o); if (!m) { M.set(o, m = new Map()); o.userData.gclW = o.matrixWorld.clone().multiply(o.bindMatrixInverse); }
    let T = m.get(p.bi); if (!T) { T = new THREE.Matrix4().fromArray(o.skeleton.boneMatrices, p.bi * 16).multiply(o.bindMatrix).premultiply(o.userData.gclW); m.set(p.bi, T); }
    const v = o.getVertexPosition(p.i, new THREE.Vector3()).applyMatrix4(o.matrixWorld), n = new THREE.Vector3().fromBufferAttribute(o.geometry.attributes.normal, p.i).transformDirection(T); out.push([v, n, p.b.name]); } return out; }   /* her skin points this frame + their SKINNED normals (the dominant bone's turn) */
function gclrDepth(G, BP, out) { let worst = 0; for (const [v, n, bn] of BP) for (const q of G) { const d = _gcl.v.subVectors(q, v); if (d.lengthSq() > .0064) continue; const s = d.dot(n), lat = d.addScaledVector(n, -s).length(); if (lat > .02) continue; const dep = GCLR.gap - s; if (dep > worst) { worst = dep; out.p = q; out.n = n; out.bn = bn; } }
  return worst; }
function gunClear(dt) { const g = TGA.gun; if (!GCLR.on || !g || !g.visible || !tgaDancing() || TGA.toss || TGA.st !== 'held' || TGA.k > .05 || tartActive()) { GCLR.Q.identity(); GCLR.QH.identity(); GCLR.dbg = null; return; }
  const B = tgaBones(TGA.side); if (!B) return; const body = gclrBody(TGA.side), L = gclrPts(g); if (!body.pts.length || !L.length) return;
  model.updateMatrixWorld(true); model.traverse(o => { if (o.isSkinnedMesh) o.skeleton.update(); });
  const seat = () => { if (gripWorld(TGA.side, _gcl.M)) { g.matrix.copy(_gcl.M); g.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true); } }, G = () => L.map(p => p.clone().applyMatrix4(g.matrixWorld));
  const turnW = (b, q) => { b.getWorldQuaternion(_gcl.w); b.parent.getWorldQuaternion(_gcl.q); b.quaternion.copy(_gcl.q.invert().multiply(q.clone().multiply(_gcl.w))); b.updateMatrixWorld(true); };
  seat(); const arm0 = B.arm.quaternion.clone(), hand0 = B.hand.quaternion.clone(), aw0 = B.arm.getWorldQuaternion(new THREE.Quaternion()), hit = {};
  // her skin near the gun only (its reach this frame + the arm's swing): a few dozen points, not the whole body
  const G0 = G(), gc = G0.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / G0.length), gr = Math.max(...G0.map(p => p.distanceTo(gc))) + .25;
  const BP = gclrSkin(body.pts.filter(p => p.o.getVertexPosition(p.i, _gcl.v).applyMatrix4(p.o.matrixWorld).distanceToSquared(gc) < gr * gr));
  const d0 = gclrDepth(G0, BP, hit); let d = d0; const its = [[+(d * 100).toFixed(1), hit.bn]];
  for (let it = 0; it < 6 && d > .002; it++) { B.hand.getWorldPosition(_gcl.a); const far = hit.p.distanceTo(_gcl.a) > .08, piv = far ? _gcl.a.clone() : B.arm.getWorldPosition(new THREE.Vector3()), r = hit.p.clone().sub(piv), ax = new THREE.Vector3().crossVectors(r, hit.n); if (ax.lengthSq() < 1e-10) break; ax.normalize();
    const ang = Math.min((d + .005) / Math.max(.06, r.length()), far ? .5 : .3); turnW(far ? B.hand : B.arm, new THREE.Quaternion().setFromAxisAngle(ax, ang)); if (!far) B.hand.updateMatrixWorld(true); seat(); d = gclrDepth(G(), BP, hit); its.push([+(d * 100).toFixed(1), hit.bn, far ? 'wrist' : 'arm']); }
  const angOf = q => 2 * Math.acos(clamp(Math.abs(q.w), 0, 1)), cap = (q, deg) => { const lim = deg * Math.PI / 180, an = angOf(q); if (an > lim) q.slerp(new THREE.Quaternion(), 1 - lim / an); return q; };
  const need = cap(B.arm.getWorldQuaternion(new THREE.Quaternion()).multiply(aw0.clone().invert()), GCLR.max), needH = cap(hand0.clone().invert().multiply(B.hand.quaternion), GCLR.maxH); /* the arm: a world turn at the shoulder; the wrist: a local turn in the hand */
  GCLR.Q.slerp(need, 1 - Math.exp(-dt * (angOf(need) > angOf(GCLR.Q) ? GCLR.rise : GCLR.fall))); GCLR.QH.slerp(needH, 1 - Math.exp(-dt * (angOf(needH) > angOf(GCLR.QH) ? GCLR.rise : GCLR.fall)));
  B.arm.quaternion.copy(arm0); B.arm.updateMatrixWorld(true); turnW(B.arm, GCLR.Q); B.hand.quaternion.copy(hand0).multiply(GCLR.QH); B.hand.updateMatrixWorld(true); seat();
  GCLR.dbg = { in: +(d0 * 100).toFixed(1), left: +(d * 100).toFixed(1), deg: +(angOf(GCLR.Q) * 57.3).toFixed(1), wrist: +(angOf(GCLR.QH) * 57.3).toFixed(1), near: BP.length, its }; }
const _df = { h: new THREE.Vector3(), k: new THREE.Vector3(), a: new THREE.Vector3(), t: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), fq: new THREE.Quaternion(), mq: new THREE.Quaternion(), yq: new THREE.Quaternion(), Y: new THREE.Vector3(0, 1, 0) };
function dfeetLock() { const w = DFEET.on ? selDanceW() : 0; if (w < .01 || !model || tartActive()) { DFEET.dbg = null; return; } const R = dfeetRest(); if (!R) return; const K = _df; model.updateMatrixWorld(true);
  K.yq.setFromAxisAngle(K.Y, (TGA.fEff || 0) * Math.PI / 180); model.getWorldQuaternion(K.mq);
  const T = R.legs.map(L => model.localToWorld(L.a.clone().applyQuaternion(K.yq))), FQ = R.legs.map(L => K.mq.clone().multiply(K.yq).multiply(L.fq));
  // the hips come down until both legs reach their locked ankles (99.5 % of the leg), eased with the dance
  let drop = 0; R.legs.forEach((L, i) => { const g = L.g, h = g.UpLeg.getWorldPosition(new THREE.Vector3()), len = (h.distanceTo(g.Leg.getWorldPosition(K.k)) + K.k.distanceTo(g.Foot.getWorldPosition(K.a))) * .995, t = K.a.copy(K.a).lerp(T[i], w);
    const dx = Math.hypot(h.x - t.x, h.z - t.z), dy = h.y - t.y, dyMax = Math.sqrt(Math.max(0, len * len - dx * dx)); drop = Math.max(drop, dy - dyMax); });
  if (drop > 0) { const hp = R.hips.getWorldPosition(new THREE.Vector3()); hp.y -= drop; R.hips.parent.worldToLocal(hp); R.hips.position.copy(hp); R.hips.updateMatrixWorld(true); }
  const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(K.mq), out = [];
  R.legs.forEach((L, i) => { const g = L.g; g.Foot.getWorldQuaternion(K.fq); const fq0 = K.fq.clone(); g.UpLeg.getWorldPosition(K.h); g.Leg.getWorldPosition(K.k); g.Foot.getWorldPosition(K.a); const t = K.t.copy(K.a).lerp(T[i], w);
    const A = K.h.distanceTo(K.k), B = K.k.distanceTo(K.a), C = clamp(K.h.distanceTo(t), Math.abs(A - B) + 1e-4, A + B - 1e-4);
    K.u.subVectors(K.h, K.k).normalize(); K.v.subVectors(K.a, K.k).normalize(); const cur = K.u.angleTo(K.v), want = Math.acos(clamp((A * A + B * B - C * C) / (2 * A * B), -1, 1));
    const ax = new THREE.Vector3().crossVectors(K.u, K.v); if (ax.lengthSq() < 1e-8) ax.crossVectors(fw, K.Y); ax.normalize(); g.Leg.getWorldQuaternion(K.q); setWorldQ(g.Leg, new THREE.Quaternion().setFromAxisAngle(ax, want - cur).multiply(K.q));
    g.Foot.getWorldPosition(K.a); g.UpLeg.getWorldQuaternion(K.q); setWorldQ(g.UpLeg, new THREE.Quaternion().setFromUnitVectors(K.u.subVectors(K.a, K.h).normalize(), K.v.subVectors(t, K.h).normalize()).multiply(K.q));
    setWorldQ(g.Foot, fq0.slerp(FQ[i], w)); if (L.tq && g.ToeBase) { g.ToeBase.quaternion.slerp(L.tq, w); g.ToeBase.updateMatrixWorld(true); }
    out.push(+(g.Foot.getWorldPosition(K.a).distanceTo(T[i]) * 100).toFixed(1)); });
  model.updateMatrixWorld(true); DFEET.dbg = { w: +w.toFixed(2), drop: +(drop * 100).toFixed(1), miss: out }; }
/* the select stage's floor under a point: a ray down onto the stage's own large opaque meshes (its floor / pad), not hers, not a prop; refreshed every
   ~.5 s per foot (the stage holds still); none found: the stage root's height */
const _sflR = new THREE.Raycaster(), _sflO = new THREE.Vector3(), _sflD = new THREE.Vector3(0, -1, 0), SFLOOR = { cand: null, t: 0, cache: new Map() };
function selFloorAt(x, z, y, noSig) { const now = performance.now(); if (!SFLOOR.cand || now - SFLOOR.t > 2000) { SFLOOR.t = now; SFLOOR.cache.clear(); const hers = new Set(); model.traverse(o => hers.add(o)); SFLOOR.cand = [];
    scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || hers.has(o) || !o.visible || !o.geometry) return; const m = o.material; if (!m || m.transparent || m.depthWrite === false || Array.isArray(m)) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * o.getWorldScale(_sflO).x > .5) SFLOOR.cand.push(o); }); }
  if (noSig) { _sflR.camera = camera; _sflR.set(_sflO.set(x, y + .3, z), _sflD); _sflR.far = 1.5; let fy = selRoot.getWorldPosition(_sflO).y; try { const h = _sflR.intersectObjects(SFLOOR.cand.filter(o => !o.userData.sigDish), false)[0]; if (h) fy = h.point.y; } catch (e) {} return fy; }   /* (1975) the deck under the sigil's dish (08g) */
  const key = Math.round(x * 50) + ',' + Math.round(z * 50), c = SFLOOR.cache.get(key); if (c && now - c.t < 500) return c.y;
  _sflR.camera = camera; _sflR.set(_sflO.set(x, y + .3, z), _sflD); _sflR.far = 1.5; let fy = selRoot.getWorldPosition(_sflO).y; try { const h = _sflR.intersectObjects(SFLOOR.cand, false)[0]; if (h) fy = h.point.y; } catch (e) {}
  SFLOOR.cache.set(key, { y: fy, t: now }); if (SFLOOR.cache.size > 64) SFLOOR.cache.clear(); return fy; }
window.SELG = SELG; // (debug: the last lift per hero)

// ---------------------------------------------------------------- THE TOP HUD STACK (build 429, his: "the UI in the upper middle and upper right is overlapping ... nothing
// should be overlapping with the bars"). One slot each: top-left = BUILD, top-right = MENU / REBUILD, and ONE centred stack for the rest -- the HEALTH
// bar, then POWER + VOLTS on one line, then a ZONE row (cube switches, the combo, later the match score / timers), never on the bars. Portrait: the stack
// sits under the BUILD / MENU row (a phone is too narrow for both on one line); wide: between them. The time-of-day pill leaves the play HUD
// (OPTIONS > TIME has it). Each part keeps its own show / hide / kick code: it is re-parented into the stack, in a holder that cancels its
// translateX(-50%) so its own scale kicks still work.
const HUDT = { el: null, line: null, zone: null };
function hudHold(elm, parent) { if (!elm) return; if (elm.parentNode && elm.parentNode.dataset && elm.parentNode.dataset.hw) { if (elm.parentNode.parentNode !== parent) parent.appendChild(elm.parentNode); return; }
  const w = document.createElement('div'); w.dataset.hw = '1'; w.style.cssText = 'transform:translateX(50%);display:flex;justify-content:flex-start';
  elm.style.position = 'relative'; elm.style.left = '0'; elm.style.top = '0'; elm.style.right = 'auto'; elm.style.bottom = 'auto'; elm.style.margin = '0';
  parent.appendChild(w); w.appendChild(elm); }
function hudLayout() { if (!HUDT.el) { const d = t => Object.assign(document.createElement('div'), { id: t });
    HUDT.el = d('hudtop'); HUDT.line = d('hudline'); HUDT.zone = d('hudzone'); document.body.appendChild(HUDT.el); }
  const E = HUDT.el; if (hpEl.parentNode !== hudStack) hudPlace(hpEl, 'health'); if (powEl.parentNode !== hudStack) hudPlace(powEl, 'power'); if (voltsEl.parentNode !== hudStack) hudPlace(voltsEl, 'volts'); // (495) they live in his top-left stack
  hudStack.style.display = selecting ? 'none' : 'block';
  if (HUDT.zone.parentNode !== E) E.appendChild(HUDT.zone); hudHold(comboEl, HUDT.zone); if (typeof CZ !== 'undefined' && CZ.count) hudHold(CZ.count, HUDT.zone);
  E.style.display = selecting ? 'none' : 'flex'; }
(function hudLoop() { requestAnimationFrame(hudLoop); try { hudLayout(); } catch (e) {} })();

// ---------------------------------------------------------------- THE TITLE AIM + MENU SHOTS (build 436, his: "when you move your cursor around on the title, why not have her
// literally POINT HER GUN AT THE CURSOR, and when you click a menu button, she SHOOTS the menu button")
//   AIM: the pointer (mouse; on touch the last touch, for TAIM.touchHold s) is cast onto a plane TAIM.depth m in front of her; she turns to it (a cone of
//   TAIM.yawMax off facing the camera), leans her chest up / down to it (TAIM.pitchMax), and raises her pistol (08 animate: pisDown off) -- all damped
//   (TAIM.rate), and back to her idle when the pointer leaves.
//   SHOTS: a press on START, the menu row or a PLAY-menu tile is held: she snaps her aim at it, a muzzle flash + tracer + her pistol's shot, the button
//   jolts, sparks and throws shards (bigger for START), then the press goes through MSHOT.delay s later. Pad presses too. OPTIONS > MENU SHOTS ON / OFF.
const TAIM = { has: false, x: 0, y: 0, t: 0, touch: false, k: 0, up: false, yaw: 0, pitch: 0, depth: 2.4, yawMax: 1.05, rootK: .35, rate: 7, touchHold: 3, force: null, tgt: new THREE.Vector3(), tgtS: new THREE.Vector3(), err: 0, dbg: null };
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; TAIM.has = true; TAIM.touch = false; TAIM.x = e.clientX; TAIM.y = e.clientY; TAIM.t = performance.now(); }, { passive: true });
addEventListener('pointerdown', e => { TAIM.has = true; TAIM.touch = e.pointerType !== 'mouse'; TAIM.x = e.clientX; TAIM.y = e.clientY; TAIM.t = performance.now(); }, { capture: true, passive: true });
document.addEventListener('mouseleave', () => { TAIM.has = false; });
const _tZ = new THREE.Vector3(0, 0, 1), _tR = new THREE.Raycaster(), _tN = new THREE.Vector2(), _tP = new THREE.Vector3(), _tC = new THREE.Vector3(), _tPl = new THREE.Plane();
function taimYaw(base, dt) { // called from the title camera block (10_update): her ROOT yaw (TAIM.rootK of the turn; the spine takes the rest in titleAim)
  const now = performance.now(), F = TAIM.force, live = !tqIdle() && (!!F || (TAIM.has && (!TAIM.touch || now - TAIM.t < TAIM.touchHold * 1000))); /* (629) TITLE POSE IDLE: no cursor aim */
  TAIM.k += ((live ? 1 : 0) - TAIM.k) * (1 - Math.exp(-dt * TAIM.rate)); if (live) TAIM.up = true; else if (TAIM.k < .03) TAIM.up = false; // (466) held while live: no pop
  TAIM.live = live;
  const s = 1 - Math.exp(-dt * (F ? 22 : TAIM.rate)); TAIM.tgtS.lerp(TAIM.tgt, s); // ONE damped target point
  TAIM.rootYaw = (TAIM.rootYaw || 0) + (TAIM.yaw * TAIM.rootK - (TAIM.rootYaw || 0)) * s;
  return base + SEL.turn * (1 - TAIM.k) + TAIM.rootYaw * TAIM.k; }
// (466) the cursor's 3-D point, cast from the TITLE camera -- called after the title camera block has placed it (436 cast it from the in-game camera,
// still wherever the game left it, so the point never landed in front of her: the "very subtle movement")
function taimTarget(base) { TAIM.base = base;
  if (TAIM.live) { const F = TAIM.force, x = F ? F.x : TAIM.x, y = F ? F.y : TAIM.y; selRoot.getWorldPosition(_tC); _tC.y += 1.35;
    _tN.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); camera.updateMatrixWorld(); _tR.setFromCamera(_tN, camera);
    _tPl.setFromNormalAndCoplanarPoint(_tZ, _tP.set(0, 0, _tC.z + TAIM.depth)); /* (466) its own normal: 436 passed the same vector as normal AND point, so the plane was garbage and she barely aimed */ // a screen-facing plane between her and the camera
    if (_tR.ray.intersectPlane(_tPl, _tP)) { TAIM.tgt.copy(_tP); const a = Math.atan2(_tP.x - _tC.x, _tP.z - _tC.z);
      TAIM.yaw = clamp(Math.atan2(Math.sin(a - TAIM.base), Math.cos(a - TAIM.base)), -TAIM.yawMax, TAIM.yawMax); } }
}
// (build 466, his: "she's not aiming at the cursor ... calculate a 3D vector and rotate her about her spine"): after the pose and aimChest, the held gun's
// BARREL (09 gripBarrel / the weapon joint's -X) is turned onto the damped cursor point: the rotation barrel -> (point - hand) is clamped to TAIM.yawMax,
// scaled by TAIM.k and spread over Spine / Spine1 / Spine2 a third each, so both hands keep the grip. TAIM.err: the barrel's miss in degrees (debug).
const _tita = new THREE.Vector3(), _titb = new THREE.Vector3(), _titq = new THREE.Quaternion(), _titq3 = new THREE.Quaternion(), _titw = new THREE.Quaternion(), _titpw = new THREE.Quaternion();
const _tiL = new THREE.Vector3(); // the barrel in the weapon joint's own frame (gripBarrel's frame is computed once a frame, so it cannot see the spine turns below)
function titleBarrel(wr, out) { wr = B.RightHand || wr; wr.getWorldQuaternion(_titw); return out.copy(_tiL).applyQuaternion(_titw).normalize(); }
function titleBarrelInit(wr) { const g = new THREE.Vector3(); (B.RightHand || wr).getWorldQuaternion(_titw); /* the grip's barrel rides the HAND (the gun is placed from the hand's grip frame later in the frame) */
  if (typeof gripPis === 'function' && gripPis() && gripBarrel('Right', g)) _tiL.copy(g.normalize()).applyQuaternion(_titw.clone().invert()); else _tiL.set(-1, 0, 0); }
function titleAim(dt) { const rec = RECS[charId], wr = typeof handBone === 'function' && handBone(); if (tqIdle() || tartActive() || TAIM.noFix || !selecting || !TAIM.up || TAIM.k < .002 || !rec || !rec.spine || !rec.spine1 || !spine2 || !wr) return;
  model.updateMatrixWorld(true); titleBarrelInit(wr);
  for (let pass = 0; pass < 2; pass++) { // two passes: the second takes up what the hand's lever arm left over
    model.updateMatrixWorld(true); titleBarrel(wr, _tita); wr.getWorldPosition(_titb); const want = _titb.subVectors(TAIM.tgtS, _titb).normalize();
    const full = new THREE.Quaternion().setFromUnitVectors(_tita, want), ang = 2 * Math.acos(clamp(full.w, -1, 1)); /* (slerpQuaternions(a, b) on b itself returns a: separate quaternions) */
    _titq.slerpQuaternions(_ID, full, TAIM.k * (ang > TAIM.yawMax ? TAIM.yawMax / ang : 1)); _titq3.slerpQuaternions(_ID, _titq, 1 / 3);
    for (const b of [rec.spine, rec.spine1, spine2]) { b.getWorldQuaternion(_titw); b.parent.getWorldQuaternion(_titpw); b.quaternion.copy(_titpw.invert().multiply(_titq3.clone().multiply(_titw))); b.updateMatrixWorld(true); } }
  model.updateMatrixWorld(true); titleBarrel(wr, _tita); wr.getWorldPosition(_titb); const want = _titb.clone().subVectors(TAIM.tgtS, _titb).normalize(); TAIM.err = +(Math.acos(clamp(_tita.dot(want), -1, 1)) * 57.3).toFixed(1);
  if (TAIM.dbgOn) { if (!TAIM.dbg) { TAIM.dbg = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffff00, depthTest: false })); TAIM.dbg.renderOrder = 99; stage.add(TAIM.dbg); }
    const pa = TAIM.dbg.geometry.attributes.position; pa.setXYZ(0, _titb.x, _titb.y, _titb.z); _tita.multiplyScalar(_titb.distanceTo(TAIM.tgtS)).add(_titb); pa.setXYZ(1, _tita.x, _tita.y, _tita.z); pa.needsUpdate = true; } }
TAIM.probe = () => { const wr = handBone(), q = new THREE.Quaternion(), f = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw)), out = {}; model.updateMatrixWorld(true); wr.getWorldQuaternion(q);
  for (const [k, v] of [['+X', [1, 0, 0]], ['-X', [-1, 0, 0]], ['+Y', [0, 1, 0]], ['-Y', [0, -1, 0]], ['+Z', [0, 0, 1]], ['-Z', [0, 0, -1]]]) out['wr' + k] = +new THREE.Vector3(...v).applyQuaternion(q).dot(f).toFixed(2);
  const g = new THREE.Vector3(); if (typeof gripPis === 'function' && gripPis() && gripBarrel('Right', g)) out.grip = +g.normalize().dot(f).toFixed(2); out.gripPis = typeof gripPis === 'function' && gripPis();
  out.pistolParent = pistol.parent && (pistol.parent.name || pistol.parent.type); out.pistolVis = pistol.visible; out.wrName = wr.name; out.weapon = weapon(); return out; }; // (debug)
window.TAIM = TAIM; // (debug: TAIM.err = the barrel's miss in degrees; TAIM.dbgOn = true draws the barrel line)
// ---- the shot
const MSHOT = { slow: 1, on: (() => { try { return localStorage.getItem('santa.mshot') !== '0'; } catch (e) { return true; } })(), aim: .11, delay: .2, busy: false };
const shotFx = document.createElement('div'); shotFx.id = 'shotfx'; shotFx.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;overflow:hidden'; document.body.appendChild(shotFx);
function fxBit(css, from, to, ms, ease = 'cubic-bezier(.2,.7,.3,1)') { ms *= MSHOT.slow; const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;' + css + ';transform:' + from;
  shotFx.appendChild(d); const a = d.animate([{ transform: from, opacity: 1 }, { opacity: 1, offset: .55 }, { transform: to, opacity: 0 }], { duration: ms, easing: ease, fill: 'forwards' }); a.onfinish = () => d.remove(); return d; }
function muzzleXY() { const hb = typeof handBone === 'function' && handBone(); const v = new THREE.Vector3(); if (hb) hb.getWorldPosition(v); else selRoot.getWorldPosition(v).y += 1.2; v.project(camera);
  return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
function menuShot(el, then) { if (!MSHOT.on || !selecting || !el || MSHOT.busy || !model) { then(); return; }
  if (el.id === 'selplay' && TGA.on && !TGA.dead && !TBOTHIDE.on && TQ.pose !== 'AIM' && !tartActive()) { robotShot(then); return; } /* (841 / 842) START: she aims up and shoots the ROBOT */
  const r = el.getBoundingClientRect(), hx = r.left + r.width / 2, hy = r.top + r.height / 2, big = el.id === 'selplay';
  // (854, his: "a bullet comes out of her RIGHT hand, which doesn't have a gun in it ... it should be with her GUN HAND"): with the title gun on, EVERY menu shot is the
  // gun hand's -- the arm (up already, or whipped up the same way) swings onto the pressed button by the same IK, the gun in it, the shot from ITS muzzle
  if (TGA.on && TQ.pose !== 'AIM' && !tartActive()) { MSHOT.busy = true; const tok = ++TGA.tok, wait = tgaGo(); TGA.aimXY = [hx, hy];
    setTimeout(() => { const [mx, my] = tgaMuzzleXY(); menuHit(el, r, hx, hy, big, mx, my);
      setTimeout(() => { MSHOT.busy = false; then(); }, MSHOT.delay * 1000 * TGA.slow); setTimeout(() => { if (TGA.tok === tok) { TGA.st = 'held'; TGA.aimXY = null; } }, 950 * TGA.slow); }, wait); return; }
  MSHOT.busy = true; TAIM.force = { x: hx, y: hy }; /* (TITLE GUN ARM off) the old way: her own aim */
  setTimeout(() => { const [mx, my] = muzzleXY(); menuHit(el, r, hx, hy, big, mx, my); setTimeout(() => { TAIM.force = null; MSHOT.busy = false; then(); }, MSHOT.delay * 1000); }, MSHOT.aim * 1000); }
// the shot at a menu button: the flash at (mx, my), the tracer, the pistol's sound, the button's jolt, sparks + shards in its colours
// (1254, his: "when he shoots the button, the button SHATTERS") the shot button breaks into REAL SHARDS of its own art: triangles fanned out from the bullet's
// hit point, each a piece of the button image (the same picture, clipped), flung out from the hit, spinning, falling, fading (transform + opacity only) + a glass snap.
// The art: SELECT's <img>, BACK's background image, a ring block's plate (el.__art, set by rmenuPick, with the 3-D plate hidden meanwhile). Perf LOOK: BUTTON SHATTER
const SHAT = { on: (() => { try { return localStorage.getItem('santa.shatter') !== '0'; } catch (e) { return true; } })() };
function shatterArt(el) { if (el.__art) return el.__art; const im = el.querySelector && el.querySelector('img'); if (im && im.src && im.offsetWidth) return { url: im.src, rect: im.getBoundingClientRect() };
  const bg = getComputedStyle(el).backgroundImage, m = bg && bg.match(/url\(["']?([^"')]+)["']?\)/); if (m && el.offsetWidth) return { url: m[1], rect: el.getBoundingClientRect() }; return null; }
function menuShatter(A, hx, hy) { const r = A.rect, W = r.width, H = r.height; if (W < 8 || H < 8) return; const lx = clamp(hx - r.left, W * .15, W * .85), ly = clamp(hy - r.top, H * .2, H * .8);
  const per = [], n = 14; for (let i = 0; i < n; i++) { const t = (i + .3 + Math.random() * .4) / n, u = t * 2 * (W + H); let x, y; if (u < W) { x = u; y = 0; } else if (u < W + H) { x = W; y = u - W; } else if (u < 2 * W + H) { x = 2 * W + H - u; y = H; } else { x = 0; y = 2 * (W + H) - u; } per.push([x, y]); }
  const lay = shotFx; /* the shot FX layer (fixed, over everything) */
  for (let i = 0; i < n; i++) { const a = per[i], b = per[(i + 1) % n], mid = [(lx + a[0] + b[0]) / 3, (ly + a[1] + b[1]) / 3], c = [lx + (Math.random() - .5) * 6, ly + (Math.random() - .5) * 6];
    const pts = [c, a, b].map(q => (q[0] / W * 100).toFixed(2) + '% ' + (q[1] / H * 100).toFixed(2) + '%').join(','), d = document.createElement('div');
    d.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px;background:url("${A.url}") center / 100% 100% no-repeat;clip-path:polygon(${pts});pointer-events:none;z-index:40;will-change:transform,opacity;transform-origin:${mid[0]}px ${mid[1]}px`;
    lay.appendChild(d); const dx = mid[0] - lx, dy = mid[1] - ly, dl = Math.hypot(dx, dy) || 1, sp = 60 + Math.random() * 90, ox = dx / dl * sp, oy = dy / dl * sp * .7, rot = (Math.random() - .5) * 420, ms = (620 + Math.random() * 260) * MSHOT.slow;
    const an = d.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${ox * .55}px,${oy * .55 - 14}px) rotate(${rot * .5}deg)`, opacity: 1, offset: .35 }, { transform: `translate(${ox}px,${oy + 70}px) rotate(${rot}deg) scale(.85)`, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
    an.onfinish = () => d.remove(); }
  try { sfxSet('imp_glass', .45, 1.2, 1.45); sfxSet('clang', .18, 1.7, 1.9); } catch (e) {} }
function menuHit(el, r, hx, hy, big, mx, my) { const L = Math.hypot(hx - mx, hy - my), ang = Math.atan2(hy - my, hx - mx) * 180 / Math.PI; try { sfxPistol(); } catch (e) {}
    fxBit('width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:radial-gradient(circle,#fff 0 25%,#ffe27a 40%,rgba(255,140,40,.6) 60%,rgba(255,80,20,0) 72%)', `translate(${mx}px,${my}px) scale(.4)`, `translate(${mx}px,${my}px) scale(1.6)`, 90);
    fxBit(`width:${L}px;height:4px;margin-top:-2px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,240,180,0),#fff 40%,#7ffcff);border-radius:2px`, `translate(${mx}px,${my}px) rotate(${ang}deg) scaleX(.2)`, `translate(${mx}px,${my}px) rotate(${ang}deg) scaleX(1)`, 140, 'linear');
    // the hit: a jolt, sparks (thin streaks), shards cut from the button's own colours
    const cs = getComputedStyle(el), c1 = big ? '#ff3ad2' : (cs.borderTopColor || '#36f4ff'), c2 = big ? '#36f4ff' : '#ff3ad2', ns = big ? 22 : 11, nk = big ? 16 : 9, R = big ? 1.6 : 1;
    { const A = SHAT.on ? shatterArt(el) : null; if (A) { menuShatter(A, hx, hy); if (A.hide) A.hide(); else { const tgt = el.querySelector('img') || el; tgt.style.visibility = 'hidden'; setTimeout(() => { tgt.style.visibility = ''; }, 1100 * MSHOT.slow); } } } /* (1254) */
    el.animate([{ translate: '0 0', opacity: 1 }, { translate: (big ? '7px -4px' : '4px -2px'), opacity: .35 }, { translate: (big ? '-6px 3px' : '-3px 2px'), opacity: .6 }, { translate: '0 0', opacity: 1 }], { duration: (big ? 260 : 190) * MSHOT.slow });
    for (let i = 0; i < nk; i++) { const a = Math.random() * Math.PI * 2, d = (40 + Math.random() * 70) * R, len = 8 + Math.random() * 12, deg = a * 180 / Math.PI;
      fxBit(`width:${len}px;height:2px;background:linear-gradient(90deg,#fff,#ffd060);border-radius:1px;transform-origin:0 50%`, `translate(${hx}px,${hy}px) rotate(${deg}deg)`, `translate(${hx + Math.cos(a) * d}px,${hy + Math.sin(a) * d}px) rotate(${deg}deg) scaleX(.3)`, 220 + Math.random() * 120); }
    for (let i = 0; i < ns; i++) { const a = Math.random() * Math.PI * 2, d = (50 + Math.random() * 110) * R, sz = (10 + Math.random() * 14) * (big ? 1.4 : 1), x0 = hx + (Math.random() - .5) * r.width * .6, y0 = hy + (Math.random() - .5) * r.height * .6;
      const pts = [0, 1, 2].map(() => (Math.random() * 100).toFixed(0) + '% ' + (Math.random() * 100).toFixed(0) + '%').join(',');
      fxBit(`width:${sz}px;height:${sz}px;margin:${-sz / 2}px 0 0 ${-sz / 2}px;background:linear-gradient(135deg,#fff 0 18%,${i % 2 ? c1 : c2} 30%);clip-path:polygon(${pts})`, `translate(${x0}px,${y0}px) rotate(0deg)`, `translate(${x0 + Math.cos(a) * d}px,${y0 + Math.sin(a) * d + 30 * R}px) rotate(${(Math.random() - .5) * 720}deg) scale(.6)`, 380 + Math.random() * 220, 'cubic-bezier(.15,.6,.4,1)'); }
    if (big) document.getElementById('select').animate([{ translate: '0 0' }, { translate: '5px -4px' }, { translate: '-4px 3px' }, { translate: '0 0' }], { duration: 220 * MSHOT.slow });
}
// presses on the title's buttons are held for the shot, then go through (marked mmShot)
document.addEventListener('pointerdown', e => { if (!e.isTrusted || !selecting || !MSHOT.on || e.mmShot) return;
  const b = e.target.closest && e.target.closest('#selplay, #selmenu button, #mm .tile:not(.mmslots)'); if (!b || b.dataset.noshot) return;
  e.preventDefault(); e.stopImmediatePropagation(); audio(); if (MSHOT.busy) return;
  menuShot(b, () => { const ev = new PointerEvent('pointerdown', { bubbles: true, cancelable: true }); ev.mmShot = true; b.dispatchEvent(ev); }); }, true);
window.MSHOT = MSHOT; // (debug: timings)
function mshotSet(on) { MSHOT.on = on; try { localStorage.setItem('santa.mshot', on ? '1' : '0'); } catch (e) {} }
// ---- THE ROBOT'S SIZE (his: "the little robot is small compared to her on desktop vs. mobile portrait"): one ratio to HER on-screen height, beside her head
const SBOT = { down: .22, maxDown: .55, el: document.getElementById('selbot'), k: .45, kMoon: .28, upMoon: 1.1, Hm: {}, cur: null, t: 0 };
// (build 466, his: "the little robot was glitching, popping to the side by a few pixels"): no more head-bone snapping every 250 ms -- the anchor is
// her ROOT plus her standing height (measured once per hero from the head bone), projected EVERY frame and damped, so it glides with the camera's sway
function selBotTick() { if (!selecting || !model) return; const now = performance.now(), dt = Math.min(.1, (now - (SBOT.t || now)) / 1000); SBOT.t = now;
  let Hm = SBOT.Hm[charId]; if (!Hm) { let h = null; model.traverse(o => { if (!h && o.isBone && /head$/i.test(o.name)) h = o; }); if (!h) return; const f = selRoot.getWorldPosition(new THREE.Vector3());
    Hm = SBOT.Hm[charId] = Math.max(1, h.getWorldPosition(new THREE.Vector3()).y + .14 - f.y); }
  const f = selRoot.getWorldPosition(new THREE.Vector3()), top = f.clone(); top.y += Hm; f.project(camera); top.project(camera);
  const hx = (top.x + 1) / 2 * innerWidth, hy = (1 - top.y) / 2 * innerHeight, fy = (1 - f.y) / 2 * innerHeight, mo = document.body.classList.contains('tqmoon'), H = Math.max(40, fy - hy), bh = H * (mo ? SBOT.kMoon : SBOT.k), bw = bh * 479 / 520; /* (build 654, his: 'the little flying robot ... smaller and up higher') on his moon title */
  let wy = hy - bh * (mo ? SBOT.upMoon : .15 - SBOT.down); const wx = clamp(hx + H * .22, 4, innerWidth - bw - 4);
  /* (1187, his: "the bot should come down a smidge, or at least go on top of the logo title card") a smidge lower (SBOT.down of its height), and clear of the
     CYANIDE logo's screen rect (its inked middle: 86 % wide, 78 % tall): if it would overlap, its top drops to the logo's bottom -- never past her shoulders
     (SBOT.maxDown); anything still overlapping draws OVER the logo (tbotTick) */
  { const L = TLOGO.el || document.getElementById('logo'), lr = L && L.offsetWidth > 0 ? L.getBoundingClientRect() : null;
    if (lr) { const ix = lr.width * .07, iy = lr.height * .11, l0 = lr.left + ix, l1 = lr.right - ix, t0 = lr.top + iy, t1 = lr.bottom - iy;
      if (wx < l1 && wx + bw > l0 && wy < t1 && wy + bh > t0) wy = Math.min(t1 + 2, hy + bh * SBOT.maxDown); } SBOT.logoHit = !!lr && wx < lr.right && wy < lr.bottom - lr.height * .11; }
  const want = [wx, clamp(wy, 4, innerHeight - bh - 4), bw];
  if (!SBOT.cur || Math.abs(SBOT.cur[2] - bw) > bw * .5) SBOT.cur = want.slice(); else { const a = 1 - Math.exp(-dt * 6); for (let q = 0; q < 3; q++) SBOT.cur[q] += (want[q] - SBOT.cur[q]) * a; }
  const S = SBOT.el.style; S.right = 'auto'; S.width = SBOT.cur[2].toFixed(1) + 'px'; S.left = SBOT.cur[0].toFixed(1) + 'px'; S.top = SBOT.cur[1].toFixed(1) + 'px'; }
// ---- (build 841, his: "rotate all the characters' LEFT arm up and put a pistol in it ... maybe mirror it ... when you press START she shoots the robot and the
// robot explodes") THE TITLE GUN ARM: a layer over the title pose (the dance keeps playing): the chosen arm (TGA.side, LEFT by default) is put by two-bone IK
// onto a line from her shoulder to the little robot (its screen centre cast onto a plane at her depth, TGA.fwd m toward the camera), the hand at TGA.reach of
// the arm's length (the elbow bent, swung DOWN + OUT by the pole), then the hand turned so the pistol's barrel (09 gripBarrel) points at it, its top up. The
// pistol: a copy of hers on the game's grip (09 gripWorld). START (menuShot): the shot goes at the ROBOT -- flash, tracer, her pistol's sound -- it blows up
// (a flash, sparks, shards of his drawing's colours, smoke; the crash + metal hits), the press goes through; the robot flies back in TGA.back s later.
// Perf LOOK: TITLE GUN ARM ON / OFF (santa.tgarm), TITLE GUN HAND LEFT / RIGHT (santa.tgside). TGA.stat (debug): the arm's clearance from her head
// (856, his: "a QUICK DRAW") TGA.mode: LEFT = the gun on her LEFT HIP (a mirror of her right-thigh holster, 07 rec.holster, through the bind pose), drawn with the
// left hand; RIGHT = her own right-thigh holster, drawn with the right hand (it aims ACROSS her chest: the head push keeps it off her head); OFF = no title gun
// (the old menu shots). TGA.st: hip (dancing, the gun holstered) -> draw (the hand to the gun TGA.reachT s, then the whip up TGA.whip s) -> aim -> held (the
// arm relaxed, the gun down / forward, the dance going on) -> aim (the next button) ... ; back on the hip when she leaves the title or the hero changes
const TGA = { mode: (() => { try { const v = localStorage.getItem('santa.tgmode2'); if (v === 'HAND' || v === 'LEFT' || v === 'RIGHT' || v === 'OFF') return v; return 'HAND'; } catch (e) { return 'HAND'; } })(), /* (926, his: "the gun on their hips looks like it's in their hand but not moving -- an error; just put it in their hand from the get-go") HAND (the default, every hero): the pistol IN her right hand from the moment she appears, held (TGA.st 'held'), swinging onto each target; the hip draws stay as options (a new key, so the old saved LEFT doesn't keep the holster) */ on: true, side: 'Left', st: 'hip', reachT: .09, holdK: .92, k: 0, rate: 5, across: 5, turnMax: 75, /* across: from the gun SHOULDER (25 deg past the body's midline came out ~5 from the shoulder: the hand had reached her centreline) */ grabT: .04, relaxT: .4, dirCur: new THREE.Vector3(0, -1, 0), distCur: .5, rCur: .4, poleCur: new THREE.Vector3(1, 0, 0), mv: null, mvKey: '', tok: 0, btnS: .7, btnReach: .97, swing: .26, aimXY: null, aimP: new THREE.Vector3(), slow: 1, /* (debug: slow motion for a capture) */ act: false, t0: 0, whip: .3, over: .06, /* the swing's overshoot (a share of the swing) */ headR: .19, reach: .84, fwd: .35, pole: [0, -1, -.35], out: .6, gun: null, dead: false, back: 2.6, B: {}, tgt: new THREE.Vector3(), stat: null };
TGA.on = TGA.mode !== 'OFF'; TGA.side = TGA.mode === 'LEFT' ? 'Left' : 'Right'; TGA.st = tgaRest(); if (TGA.mode === 'HAND') TGA.holdK = .8;
// (977, his: "the LEFT hand OPENED them up to the camera ... with the right hand they're tilted weird, the gun + the angle look CLOSED OFF") the title FACING: her
// whole body (hips, so the legs come too) yawed TGA.face deg about the vertical every title frame -- negative = toward the camera's left, opening her chest + the
// right gun arm to the lens (the dance had her 3/4 toward the drone); and the aim's body turn is capped at TGA.turnMax (was 75: she twisted her back to us).
// Every hero. Perf LOOK: TITLE FACING (deg) + AIM TURN MAX (deg) (santa.tface / santa.tturn)
TGA.face = (() => { try { const v = localStorage.getItem('santa.tface'); return v === null ? -28 : +v; } catch (e) { return -28; } })(); TGA.turnMax = (() => { try { const v = localStorage.getItem('santa.tturn2'); return v === null ? 55 : +v; } catch (e) { return 55; } })(); /* (1120) 55: she turns INTO a shot again (30 read as just the gun tilting) */
// (978, his: "the gun's still pointed straight forward, down in the middle -- you can't see their bodies"): TGA.hold OPEN (the default) -- between shots the gun hand
// sits OUT to her right side (direction hOut / hUp / hFwd from the shoulder in her frame, reach hR of the arm), the elbow down + out, the barrel pointing UP:
// her torso stays clear to the camera; only the shot brings the arm up onto the drone / button, then it swings back. LOW = the 926 low ready. Perf LOOK: GUN HOLD
TGA.tossFront = .1; /* (1135) the toss hands stay this far (m) in front of her chest plane */ TGA.tossOn = (() => { try { return localStorage.getItem('santa.ttoss') !== '0'; } catch (e) { return true; } })(); /* (1127) the menu's hand-to-hand toss on / off -- perf LOOK: GUN TOSS */
TGA.wristStraight = (() => { try { return localStorage.getItem('santa.twrist') !== '0'; } catch (e) { return true; } })(); TGA.wristUp = .2;
TGA.hold = (() => { try { return localStorage.getItem('santa.thold2') || 'RAISED'; } catch (e) { return 'RAISED'; } })(); /* (1395) a new key: RAISED the default (an old saved OPEN kept the kinked wrist) */ TGA.hOut = 1; TGA.hUp = -.35; TGA.hFwd = .25; TGA.hR = .72;
TGA.holdPre = { RAISED: [.8, .05, .45, .64], OPEN: [1, -.35, .25, .72], 'OPEN HIGH': [.9, .15, .3, .7], 'OPEN WIDE': [1, -.6, .05, .8] }; { const v = TGA.holdPre[TGA.hold]; if (v) [TGA.hOut, TGA.hUp, TGA.hFwd, TGA.hR] = v; }
window.TGA = TGA; window.tgaBonesDbg = s => tgaBones(s); // (debug: the title gun arm + its bones, for the grip probes)
// (1249) THE HOLD'S FRAME: her model frame for the right hand; for the left, that frame MIRRORED about the camera's line (turned 2 x the camera's angle in her frame),
// eased with the facing (TGA.faceS) -- the camera is off her axis, so a model-space mirror read lopsided on screen (the left gun tipped out + back over her shoulder)
function tgaHoldQ(out) { model.getWorldQuaternion(out); const fs = TGA.faceS ?? 1; if (fs > .999 || typeof camera === 'undefined') return out; const lc = model.worldToLocal(camera.getWorldPosition(new THREE.Vector3())), a0 = Math.atan2(lc.x, lc.z);
  return out.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 2 * a0 * (1 - fs) / 2)); }
function tgaFace() { if (!TGA.face || !model || !tposeOn()) return; const rc = RECS[charId]; if (!rc) return; let hips = rc.hipsB; if (!hips) model.traverse(o => { if (!hips && o.isBone && /Hips$/.test(o.name)) hips = o; }); rc.hipsB = hips; if (!hips) return;
  { const want = TGA.mirror !== false && TGA.side === 'Left' ? -1 : 1, now = performance.now(), dt = Math.min(.1, (now - (TGA.faceT || now)) / 1000); TGA.faceT = now; TGA.faceS = (TGA.faceS ?? want) + (want - (TGA.faceS ?? want)) * (1 - Math.exp(-dt * 5)); } /* (1249, his: "the left-hand hold looks awkward -- make it the true mirror") her body opens to the camera on the GUN's side: the facing mirrors (eased) when the gun is in the left hand */
  let fEff = TGA.face; { const fs = TGA.faceS ?? 1; if (fs < .999 && typeof camera !== 'undefined') { const lc = model.worldToLocal(camera.getWorldPosition(new THREE.Vector3())), a0 = Math.atan2(lc.x, lc.z) * 57.3; fEff = TGA.face + (2 * a0 - 2 * TGA.face) * (1 - fs) / 2; } } /* the MIRROR about the camera's line (her base pose is turned too): left = 2 x the camera's angle - the right's */
  TGA.fEff = fEff; const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), fEff * Math.PI / 180), wq = hips.getWorldQuaternion(new THREE.Quaternion()), pq = hips.parent.getWorldQuaternion(new THREE.Quaternion()); hips.quaternion.copy(pq.invert().multiply(qy.multiply(wq))); hips.updateMatrixWorld(true); }
/* (Colin on 1644: "the gun arm snaps up holding the gun, then down into the dance ... while a hero dances on select, the gun arm hold must be fully OFF")
   DANCE ARM: while the title pose is DANCE the between-shots hold has NO weight (it held the arm at .8 over the dance, and every hero swap / toss / shot
   eased it back up from 0): the dance is the arm's one writer and the gun rides in her hand with it; no idle tosses. A pressed button's shot still raises
   the arm (and eases back down to the dance after). Perf LOOK: DANCE GUN ARM: DANCE (no hold) / HOLD (santa.darm). */
/* (Colin, Dec 14: "on the select screen RELIC's non-gun arm sits too far inward, against his body" -> Dec 15: "three other male heroes have the same thing")
   SELECT FREE ARM: the arm NOT holding the title gun (the opposite of TGA.side, eased over a toss) is turned OUT (abduction about the hero's forward axis,
   away from the body) by T[id].deg and its elbow given at least T[id].bend deg of flexion (forward, never a straight stick), after the clip + the title
   layers (the idle AND every dance). ONE table, per hero, tuned by tools (the every-frame hand / forearm clearance from the torso + the same-side thigh,
   a few cm in every dance frame); T[id].ext = an external rotation (the forearm swung out about the upper arm's axis); FREEARM.D = the default for a hero not in it (new heroes). Runs in the hub swap too (heroTitlePose, tposeOn).
   Tuned Dec 15 (tools: the hand's offset outside the hip joint + its front-view gap to the torso / thigh skin over the dance): the smallest turn-out with the
   gap's median >= 2.5 cm, else the hand >= 3 cm outside the hip joint in every frame, capped 30 deg; STRETCH / R0-H4 / RELIC eased down by eye (30 read as an A-pose).
   Perf TITLE: SELECT FREE ARM TABLE (default) / OFF (santa.freearm); RELIC's old 0/10/20/30 row is gone (his value is in the table). */
const FREEARM = { on: (() => { try { return localStorage.getItem('santa.freearm') !== 'OFF'; } catch (e) { return true; } })(), D: { deg: 20, bend: 14 },   /* (new heroes) the roster's middle: every hero's select dance brings the free hand in over the hip */
  T: { /*FA_TABLE*/ bug: { deg: 30, bend: 14 }, bunny: { deg: 20, bend: 14 }, cyanb: { deg: 30, bend: 14 }, cyber4: { deg: 25, bend: 14 }, havoc: { deg: 25, bend: 14 }, hero_new: { deg: 20, bend: 14 }, kilo: { deg: 20, bend: 14 }, mammoth: { deg: 15, bend: 14 }, moussa: { deg: 25, bend: 14 }, peaches: { deg: 25, bend: 14 }, pink: { deg: 25, bend: 14 }, r0h4: { deg: 20, bend: 14 }, relic: { deg: 25, bend: 14 }, roach: { deg: 20, bend: 14 }, robot: { deg: 30, bend: 14 }, rodeo: { deg: 30, bend: 14 }, stretch: { deg: 20, bend: 14 } /*FA_END*/ }, B: {}, w: { Left: 0, Right: 0 }, wT: 0, err: 0, ov: null };
const _faA = new THREE.Vector3(), _faQ = new THREE.Quaternion(), _faW = new THREE.Quaternion(), _faP = new THREE.Quaternion(), _faU = new THREE.Vector3(), _faF = new THREE.Vector3(), _faN = new THREE.Vector3(), _faV = new THREE.Vector3(), _faS = new THREE.Vector3();
function faBones(root, side) { const key = side; let arm = root.userData.faB && root.userData.faB[key]; if (arm) return arm; const f = re => { let a = null; root.traverse(o => { if (!a && o.isBone && re.test(o.name)) a = o; }); return a; };
  const up = f(new RegExp(side + 'Arm$')), fo = f(new RegExp(side + 'ForeArm$')), ha = f(new RegExp(side + 'Hand$')); if (!up || !fo || !ha) return null; (root.userData.faB = root.userData.faB || {})[key] = arm = { up, fo, ha }; return arm; }
function faRot(b, axis, ang) { _faQ.setFromAxisAngle(axis, ang); b.getWorldQuaternion(_faW); b.parent.getWorldQuaternion(_faP); b.quaternion.copy(_faP.invert().multiply(_faQ.multiply(_faW))); b.updateMatrixWorld(true); }
/* the one writer (the tools call it too): the arm out by deg * w, then the elbow up to bend deg of flexion (only what it lacks) */
function faApply(root, side, deg, bend, w = 1, ext = 0) { const A = faBones(root, side); if (!A || w <= 0) return; root.updateMatrixWorld(true); const fwd = _faA.set(0, 0, 1).transformDirection(root.matrixWorld);
  if (deg) faRot(A.up, fwd, (side === 'Left' ? 1 : -1) * deg * w * Math.PI / 180);
  if (ext) { /* EXTERNAL ROTATION: the upper arm turned about its own axis so a forearm bent forward swings OUT (the dance holds the free hand at the waist, in front: abduction alone barely moves it) -- the sign picked so the forearm goes toward her outside */
    const s = A.up.getWorldPosition(_faS), e = A.fo.getWorldPosition(_faV), h = A.ha.getWorldPosition(new THREE.Vector3()); _faU.subVectors(e, s).normalize(); _faF.subVectors(h, e).normalize(); const out = _faN.set(side === 'Left' ? 1 : -1, 0, 0).transformDirection(root.matrixWorld);
    const sg = new THREE.Vector3().crossVectors(_faU, _faF).dot(out) >= 0 ? 1 : -1; faRot(A.up, _faU.clone(), sg * ext * w * Math.PI / 180); }
  if (bend) { const s = A.up.getWorldPosition(_faS), e = A.fo.getWorldPosition(_faV), h = A.ha.getWorldPosition(new THREE.Vector3()); _faU.subVectors(e, s).normalize(); _faF.subVectors(h, e).normalize();
    const cur = Math.acos(Math.max(-1, Math.min(1, _faU.dot(_faF)))) * 180 / Math.PI, need = bend - cur; if (need > .5) { _faN.crossVectors(_faU, _faF); if (_faN.lengthSq() < .0025) _faN.crossVectors(_faU, fwd); if (_faN.lengthSq() < 1e-6) return; _faN.normalize(); faRot(A.fo, _faN, need * w * Math.PI / 180); } } }
function faFor(id) { return FREEARM.ov || FREEARM.T[id] || FREEARM.D; }
function selFreeArm() { if (!FREEARM.on || !tposeOn() || !model) return; const now = performance.now(), dt = Math.min(.1, (now - (FREEARM.wT || now)) / 1000); FREEARM.wT = now;
  const gun = TGA.on ? TGA.side : null, F = faFor(charId); for (const sd of ['Left', 'Right']) { const want = gun ? (sd === gun ? 0 : 1) : (sd === 'Left' ? 1 : 0); FREEARM.w[sd] += (want - FREEARM.w[sd]) * (dt ? 1 - Math.exp(-dt * 6) : 1); /* (a toss: the catch arm eases in, the thrower's out) */
    if (FREEARM.w[sd] > .01) faApply(model, sd, F.deg, F.bend, FREEARM.w[sd], F.ext || 0); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SELECT FREE ARM: ' + (FREEARM.on ? 'TABLE (each hero\'s free hand turned out from the body, elbow soft)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FREEARM.on = !FREEARM.on; try { localStorage.setItem('santa.freearm', FREEARM.on ? 'TABLE' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b);
  if (window.JAX) Object.assign(window.JAX, { freearm: FREEARM, faApply, faBones }); }, 0);
const DARM = { on: (() => { try { return localStorage.getItem('santa.darm') !== 'HOLD'; } catch (e) { return true; } })() };
function tgaDancing() { return DARM.on && tposeOn() && typeof tqDance === 'function' && tqDance(); }
function tgaHoldK() { return tgaDancing() ? 0 : TGA.holdK; }
function tgaRest() { return TGA.mode === 'HAND' ? 'held' : 'hip'; } // where her gun rests between shots: in hand (HAND) or holstered
const _tgaX = new THREE.Vector3(), _tgbX = new THREE.Vector3(), _tgcX = new THREE.Vector3(), _tgdX = new THREE.Vector3(), _tgqX = new THREE.Quaternion(), _tgq2X = new THREE.Quaternion(), _tgM2X = new THREE.Matrix4(), _tgPlX = new THREE.Plane(), _tgRcX = new THREE.Raycaster();
function tgaBones(side) { const key = charId + side; if (TGA.B[key] && TGA.B[key].root === model) return TGA.B[key]; /* (1127) a cached rig is checked against the LIVE model: a freed hero reloads with NEW bones (and charId can flip a frame before model does) -- the old cache drove a detached skeleton: "after swapping heroes the arm stays down" */ const f = n => { let r = null; model.traverse(o => { if (!r && o.isBone && o.name.endsWith(side + n)) r = o; }); return r; };
  const b = { arm: f('Arm'), fore: f('ForeArm'), hand: f('Hand') }; let h = null; model.traverse(o => { if (!h && o.isBone && /Head$/.test(o.name)) h = o; }); b.head = h; b.root = model; return TGA.B[key] = b.arm && b.fore && b.hand ? b : null; }
function tgaRobot(out) { if (TGA.aimXY) { const [x, y] = TGA.aimXY, B = tgaBones(TGA.side); if (!B) return null; /* (854) a pressed button: the on-screen direction from her shoulder to it, in the camera's plane, + a little toward the viewer -- the arm reads side-on, not foreshortened at the lens */
    const S = B.arm.getWorldPosition(new THREE.Vector3()), sp = S.clone().project(camera), sx = (sp.x + 1) / 2 * innerWidth, sy = (1 - sp.y) / 2 * innerHeight, dx = x - sx, dy = y - sy, L = Math.hypot(dx, dy) || 1;
    camera.updateMatrixWorld(); const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), toCam = camera.position.clone().sub(S).normalize();
    return out.copy(S).add(R.multiplyScalar(dx / L * TGA.btnS).addScaledVector(U, -dy / L * TGA.btnS).addScaledVector(toCam, 1).normalize().multiplyScalar(2)); }
  if (TBOT.root && TBOT.ok) { out.copy(TBOT.eye); out.y += (TGA.ov || 0) * TBOT.h; return out; } const c = SBOT.cur; if (!c) return null; const x = c[0] + c[2] / 2, y = c[1] + c[2] * 520 / 479 * .5;
  _tgRcX.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera); selRoot.getWorldPosition(_tgaX); camera.getWorldDirection(_tgbX);
  _tgPlX.setFromNormalAndCoplanarPoint(_tgbX.negate(), _tgaX.addScaledVector(_tgbX, TGA.fwd)); return _tgRcX.ray.intersectPlane(_tgPlX, out); }
/* (Colin on the title: 'their shoulder bends unnaturally ... only do the upper arm and lower arm') the select clip holds her gun-side clavicle hiked (cyanb: 40 deg off
   its rest, the shoulder ~7 cm back) and it stays there while the code arm aims at a button; ARM ONLY eases that clavicle to its REST (the rig's bind pose: the
   skeleton's own) by the arm's weight while she aims -- the aim IK then reaches from there. Idle (the arm off) keeps the clip's pose */
function tgaShoulder(k) { const rc = RECS[charId]; TGA.shK = (TGA.shK || 0) + ((TGA.st === 'aim' || TGA.st === 'draw' ? clamp(k, 0, 1) : 0) - (TGA.shK || 0)) * .18; if (!rc || TGA.shK < .005) return;   /* its own eased weight: in with the aim, out after the shot (no snap) */ const kk = '_tgSh' + TGA.side; let b = rc[kk + 'B'];
  if (!b) { let sk = null; model.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; if (!b && o.isBone && o.name.endsWith(TGA.side + 'Shoulder')) b = o; }); if (!b || !sk) return; const S = sk.skeleton, i = S.bones.indexOf(b), j = S.bones.indexOf(b.parent); if (i < 0 || j < 0) return;
    const W = m => new THREE.Matrix4().copy(m).invert(); rc[kk + 'B'] = b; rc[kk + 'Q'] = new THREE.Quaternion().setFromRotationMatrix(W(W(S.boneInverses[j])).multiply(W(S.boneInverses[i]))); }
  b.quaternion.slerp(rc[kk + 'Q'], TGA.shK * (TGA.shW ?? 1)); b.updateMatrixWorld(true); }
function tgaAim(bone, child, dir, k) { bone.updateMatrixWorld(true); bone.getWorldPosition(_tgaX); child.getWorldPosition(_tgbX); _tgcX.subVectors(_tgbX, _tgaX).normalize(); _tgqX.setFromUnitVectors(_tgcX, dir);
  bone.getWorldQuaternion(_tgq2X); _tgqX.multiply(_tgq2X); bone.parent.getWorldQuaternion(_tgq2X); _tgqX.premultiply(_tgq2X.invert()); bone.quaternion.slerp(_tgqX, k); bone.updateMatrixWorld(true); }
function tgaGun() { const glb = typeof PISTOL !== 'undefined' && !!PISTOL.glb; if (TGA.gun && TGA.gunGlb !== glb) { stage.remove(TGA.gun); TGA.gun = null; } /* (858) his pistol.glb arrives after the title starts: rebuilt from it (the first copy was the stand-in box gun) */ if (TGA.gun) return TGA.gun; TGA.gunGlb = glb; if (typeof pistol === 'undefined' || pistol.children.length < 2) return null; const g = new THREE.Group(); g.matrixAutoUpdate = false; g.visible = false;
  for (const c of pistol.children) if (c !== muzzleFlash) g.add(c.clone(true));
  g.traverse(o => { if (!o.isMesh) return; o.material = [].concat(o.material).map(m => { const c = m.clone(); c.stencilWrite = true; c.stencilRef = 1; c.stencilFunc = THREE.AlwaysStencilFunc; c.stencilZPass = THREE.ReplaceStencilOp; return c; }); if (o.material.length === 1) o.material = o.material[0]; }); /* (854) it counts as HER for the x-ray (07 xraySweep): her arm behind it no longer shows through as a cyan blob */
  try { tswPatch(g); g.userData.twClip = 1; g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && !m.clippingPlanes) m.clippingPlanes = [TW.clip]; }); } catch (e) {} /* (932) her gun's dissolve + clip variants from the start */
  stage.add(g); return TGA.gun = g; }
// the holstered gun's world matrix: her right-thigh holster (07, measured on her skin) or its MIRROR on the left thigh (bind space: S * Bw_R * A_R * S, into the
// left UpLeg's bind frame -- a proper rotation, not a mirrored gun), times the pistol's own holster turn (09 pistolDraw)
function tgaHipM(out) { const rec = RECS[charId]; if (!rec || !rec.holster) return null; let A = rec.holster;
  if (TGA.side === 'Left') { if (!rec.holsterL) { let sk = null; rec.scene.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton.bones.includes(rec.upR)) sk = o.skeleton; }); const upL = sk && sk.bones.find(b => /LeftUpLeg$/.test(b.name)); if (!upL) return null;
      const bw = b => sk.boneInverses[sk.bones.indexOf(b)].clone().invert(), S = new THREE.Matrix4().makeScale(-1, 1, 1), AR = new THREE.Matrix4().compose(rec.holster.position, rec.holster.quaternion, rec.holster.scale);
      const M = bw(upL).invert().multiply(S).multiply(bw(rec.upR)).multiply(AR).multiply(S), o = new THREE.Object3D(); M.decompose(o.position, o.quaternion, o.scale); upL.add(o); rec.holsterL = o; } A = rec.holsterL; }
  A.updateWorldMatrix(true, false); const leg = A.parent, kid = leg.children.find(c => c.isBone && /Leg$/.test(c.name)); if (!kid) return null;
  // the gun as it HANGS in a thigh holster: the barrel (his pistol.glb's -X; the stand-in's +Z) down the thigh, the slide's top (+Y) to her front (the grip back), at the measured mount, at her hand's grip scale
  const p = A.getWorldPosition(new THREE.Vector3()), down = kid.getWorldPosition(new THREE.Vector3()).sub(leg.getWorldPosition(new THREE.Vector3())).normalize(), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(model.getWorldQuaternion(new THREE.Quaternion()));
  let x, y, z; if (PISTOL.glb) { x = down.clone().negate(); y = fwd.addScaledVector(x, -fwd.dot(x)).normalize(); z = new THREE.Vector3().crossVectors(x, y); } /* his pistol.glb: barrel along -X (09 gunModel) */
  else { z = down.clone(); y = fwd.addScaledVector(z, -fwd.dot(z)).normalize(); x = new THREE.Vector3().crossVectors(y, z); } /* the stand-in box gun: barrel +Z */ const sW = handBone() ? handBone().getWorldScale(new THREE.Vector3()).x : 1;
  return out.makeBasis(x, y, z).scale(new THREE.Vector3(sW, sW, sW)).setPosition(p.addScaledVector(down, .03)); }
const _tgHM = new THREE.Matrix4();
function tgaReset() { /* (1127, his: "swap between a bunch of characters -- the gun arm is DOWN, they don't aim at the buttons ... a procedural thing is fighting the animation") a NEW
  hero = the arm's whole state machine starts over on her rig: back to the hold, the gun in the default hand, no toss (running or asked for), no body turn, no
  half-finished swing; pending shot timers are orphaned (TGA.tok) */ TGA.char = charId; TGA.side = TGA.mode === 'LEFT' ? 'Left' : 'Right'; TGA.st = tgaRest(); TGA.k = 0; TGA.mv = null; TGA.mvKey = TGA.st; TGA.mvFrom = null;
  TGA.toss = null; TGA.tossReq = null; TGA.tok++; TGA.aimXY = null; TGA.bodyK = 0; TGA.turn = 0; TGA.stat2 = null; TGA.dirCur.set(0, -1, 0); TGA.distCur = .5; TGA.rCur = .4; TGA.poleCur.set(1, 0, 0); TGA.resets = (TGA.resets || 0) + 1; }
function titleGunArm(dt) { const g = tgaGun(); if (TGA.char !== charId || (TGA.rig && TGA.rig !== model)) tgaReset(); TGA.rig = model; TGA.fEff = 0;
  if (!TGA.on || !tposeOn() || !model || !model.visible || tartActive() || TQ.pose === 'AIM') { if (g) g.visible = false; TGA.k = 0; return; } if (g && g.parent !== tScn()) tScn().add(g); /* (2035) the title gun lives in whichever scene she is posed in */
  let B = tgaBones(TGA.side); if (!B) { if (g) g.visible = false; return; } model.updateMatrixWorld(true); tgaFace();
  if (TGA.toss) { const T = TGA.toss, u = (performance.now() - T.t0) / 1000 / (T.T * (TGA.slow || 1)); if (!T.sw && u >= .17) { T.sw = 1; try { if (typeof sfxToss === 'function') sfxToss('throw', T.T * (TGA.slow || 1)); } catch (e) {} } /* (sound) the swoosh at the RELEASE (the flick's top) */ /* (1116) THE TOSS: the gun flies up off one hand, flips once, lands in the other (both arms free to dance meanwhile) */
    if (u >= 1) { /* (1127) THE CATCH -> the hold (or a shot asked for mid-toss): the hold's swing starts from EXACTLY where the catch arm is (its direction, reach, elbow pole +
        weight .85) -- it restarted from a stale direction at weight .55: the arms jerked */ TGA.side = T.to; TGA.toss = null; if (TGA.st !== 'aim') TGA.st = 'held'; const Bc = tgaBones(T.to); if (Bc) B = Bc; /* (1127) THIS frame's hold drives the CATCH arm (B was read for the thrower: the hold yanked the wrong arm for a frame -- the end-of-toss jerk) */
      if (Bc) { const S0 = Bc.arm.getWorldPosition(new THREE.Vector3()), H0 = T.hc ? model.localToWorld(T.hc.clone()) : Bc.hand.getWorldPosition(new THREE.Vector3()); /* the catch hand where the LAST toss frame put it (this frame the clip has already re-posed it) */ TGA.dirCur.copy(H0).sub(S0); TGA.distCur = TGA.dirCur.length(); TGA.rCur = TGA.distCur; TGA.dirCur.normalize();
        const mq3 = model.getWorldQuaternion(new THREE.Quaternion()); if (T.cp) TGA.poleCur.copy(T.cp); else TGA.poleCur.copy(new THREE.Vector3(0, -1, -.15).applyQuaternion(mq3).addScaledVector(new THREE.Vector3(T.to === 'Left' ? 1 : -1, 0, 0).applyQuaternion(mq3), .45)); } /* (1135) from the catch's own elbow pole */
      TGA.k = 1; /* (the measured hand is already the blend: at full weight the hold's first frame lands it exactly there) */ TGA.mv = null; TGA.mvKey = 'toss'; TGA.catchQ = T.cq || null; TGA.catchFQ = T.cfq || null; try { if (typeof TOSSND !== 'undefined' && TOSSND.on) sfxToss('catch'); else tsfx('latch'); } catch (e) {} } /* (sound) the palm smack + click-settle */
    else { /* (1120, his: "she doesn't move her arms -- the gun just hops") the THROW: the throwing arm flicks up + releases; the catching arm rises to meet the gun (a small
        dip on the catch); her head follows the gun */
      const mq2 = model.getWorldQuaternion(new THREE.Quaternion()), fw2 = new THREE.Vector3(0, 0, 1).applyQuaternion(mq2), upv = new THREE.Vector3(0, 1, 0), sm2 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
      // (1135, his: "when he throws the gun up his arm HYPEREXTENDS BEHIND HIS BODY -- I pictured it in FRONT of his body or over his head") the toss works in her
      // CHEST frame (the shoulders' line; her hips are yawed TGA.face, so the model's forward was not her chest's): the throw rises in front + over her head,
      // every hand target is kept TGA.tossFront in front of the chest plane, and the elbow pole points out + down + FORWARD (it was down + back: a folded arm
      // put the elbow behind her) and is pushed forward until the elbow is not behind the plane
      const Bl = tgaBones('Left'), Br = tgaBones('Right'), cMid = Bl && Br ? Bl.arm.getWorldPosition(new THREE.Vector3()).add(Br.arm.getWorldPosition(new THREE.Vector3())).multiplyScalar(.5) : null, cf = fw2.clone();
      if (cMid) { const acr = Bl.arm.getWorldPosition(new THREE.Vector3()).sub(Br.arm.getWorldPosition(new THREE.Vector3())); acr.y = 0; if (acr.lengthSq() > 1e-6) { cf.copy(upv).cross(acr.normalize()).normalize(); if (cf.dot(fw2) < 0) cf.negate(); } }
      const tossPole = side => new THREE.Vector3().addScaledVector(new THREE.Vector3(side === 'Left' ? 1 : -1, 0, 0).applyQuaternion(mq2), .8).addScaledVector(upv, -.5).addScaledVector(cf, .3).normalize();
      const holdPole = side => new THREE.Vector3(.45 * (side === 'Left' ? 1 : -1), -1, -.15).applyQuaternion(mq2);
      const ik = (side, H, w, pole0) => { const Bn = tgaBones(side); if (!Bn || w < .01) return; const S0 = Bn.arm.getWorldPosition(new THREE.Vector3()), Lu = S0.distanceTo(Bn.fore.getWorldPosition(new THREE.Vector3())), Lf = Bn.fore.getWorldPosition(new THREE.Vector3()).distanceTo(Bn.hand.getWorldPosition(new THREE.Vector3()));
        H = H.clone(); if (cMid) { const dh = H.clone().sub(cMid).dot(cf); if (dh < TGA.tossFront) H.addScaledVector(cf, TGA.tossFront - dh); } /* never behind her chest */
        const d = H.clone().sub(S0), r = Math.min(d.length(), (Lu + Lf) * .97); d.normalize(); const a = Math.acos(clamp((Lu * Lu + r * r - Lf * Lf) / (2 * Lu * r), -1, 1));
        const pole = (pole0 || tossPole(side)).clone(); let E = null; for (let it = 0; it < 5; it++) { const pp = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); E = S0.clone().addScaledVector(d.clone().multiplyScalar(Math.cos(a)).addScaledVector(pp, Math.sin(a)), Lu); if (!cMid || E.clone().sub(cMid).dot(cf) >= -.02) break; pole.addScaledVector(cf, .6).normalize(); } /* the elbow not behind her either */
        tgaAim(Bn.arm, Bn.fore, E.clone().sub(S0).normalize(), w); Bn.fore.getWorldPosition(_tgdX); tgaAim(Bn.fore, Bn.hand, H.clone().sub(_tgdX).normalize(), w); };
      { const Bt = tgaBones(T.from); if (Bt) { const S0 = Bt.arm.getWorldPosition(new THREE.Vector3()), side = new THREE.Vector3(T.from === 'Left' ? 1 : -1, 0, 0).applyQuaternion(mq2), fl = Math.sin(Math.PI * clamp(u / .38, 0, 1)), La = S0.distanceTo(Bt.fore.getWorldPosition(new THREE.Vector3())) + Bt.fore.getWorldPosition(new THREE.Vector3()).distanceTo(Bt.hand.getWorldPosition(new THREE.Vector3()));
          const dLo = cf.clone().multiplyScalar(.8).addScaledVector(side, .3).addScaledVector(upv, -.5).normalize(), dHi = cf.clone().multiplyScalar(.55).addScaledVector(side, .12).addScaledVector(upv, .85).normalize(); /* (1135) the flick: from low in front, UP + over her head, still in front */
          const fT = S0.clone().addScaledVector(dLo.clone().lerp(dHi, fl).normalize(), La * (.85 + .07 * fl)), a0 = sm2(u / .18); if (T.h0) fT.lerp(model.localToWorld(T.h0.clone()), 1 - a0);
          ik(T.from, fT, ((T.k0 || .85) + (.9 - (T.k0 || .85)) * a0) * (1 - sm2((u - .3) / .4)), holdPole(T.from).lerp(tossPole(T.from), a0)); if (T.hq) { Bt.hand.quaternion.slerp(T.hq, (T.k0 || .85) * (1 - sm2(u / .3))); Bt.hand.updateMatrixWorld(true); } } } /* the flick up -- (1127) out of the hold's own hand pose + weight (it jumped to the flick's start in one frame) */
      let catchSpot = null; { const Bc = tgaBones(T.to); if (Bc && cMid) { const Lc = Bc.arm.getWorldPosition(new THREE.Vector3()).distanceTo(Bc.fore.getWorldPosition(new THREE.Vector3())) + Bc.fore.getWorldPosition(new THREE.Vector3()).distanceTo(Bc.hand.getWorldPosition(new THREE.Vector3()));
        catchSpot = Bc.arm.getWorldPosition(new THREE.Vector3()).addScaledVector(cf, Lc * .62).addScaledVector(new THREE.Vector3(T.to === 'Left' ? 1 : -1, 0, 0).applyQuaternion(mq2), Lc * .12).addScaledVector(upv, -Lc * .3); } } /* (1135) where she catches it: in front of her chest, on the catching side */
      { const Bc = tgaBones(T.to); if (Bc && (catchSpot || T.gp)) { const dip = u > .82 ? -Math.sin(Math.PI * (u - .82) / .18) * .05 : 0; ik(T.to, (catchSpot || T.gp).clone().add(new THREE.Vector3(0, dip, 0)), .9 * sm2((u - .35) / .35), tossPole(T.to)); T.cp = tossPole(T.to); tgaPalmUp(T, Bc, sm2((u - .4) / .3), u); T.hc = model.worldToLocal(Bc.hand.getWorldPosition(new THREE.Vector3())); } } /* the catch hand meets it */
      if (T.gp && B.head) { const hb = B.head, to = T.gp.clone().sub(hb.getWorldPosition(new THREE.Vector3())).normalize(), q = new THREE.Quaternion().setFromUnitVectors(fw2, to), w = .45 * Math.sin(Math.PI * u), wq = hb.getWorldQuaternion(new THREE.Quaternion()), pq = hb.parent.getWorldQuaternion(new THREE.Quaternion()); hb.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().slerp(q, w).multiply(wq))); hb.updateMatrixWorld(true); } /* eyes on the gun */
      model.updateMatrixWorld(true);
      // (1135) THE GUN'S OWN FLIGHT: in the throwing hand until the release (u .3), then an arc from the release point to the CATCH SPOT (in front of her chest, on
      // the catching side), a flip on the way; the last 15 % it settles into the catching hand's grip. (It flew between the two GRIPS: the throwing hand falling
      // back to the clip dragged the gun -- and the catching hand chasing it -- behind her)
      const A = new THREE.Matrix4(), Bm = new THREE.Matrix4(); if (g && gripWorld(T.from, A) && gripWorld(T.to, Bm)) { const pa = new THREE.Vector3(), qa = new THREE.Quaternion(), sa = new THREE.Vector3(), pb = new THREE.Vector3(), qb = new THREE.Quaternion(), sb = new THREE.Vector3(); A.decompose(pa, qa, sa); Bm.decompose(pb, qb, sb);
        let p, q; if (u < .3 || !T.rel) { p = pa; q = qa; T.rel = model.worldToLocal(pa.clone()); T.relq = qa.clone(); }
        else { const P0 = model.localToWorld(T.rel.clone()), C = catchSpot || pb, v = clamp((u - .3) / .55, 0, 1), e = v * v * (3 - 2 * v), h = .3 + P0.distanceTo(C) * .45; p = P0.clone().lerp(C, e); p.y += Math.sin(Math.PI * v) * h;
          const ax = new THREE.Vector3().subVectors(C, P0).cross(upv).normalize(); if (ax.lengthSq() < .5) ax.copy(cf).cross(upv).normalize(); q = T.relq.clone().slerp(qb, e).premultiply(new THREE.Quaternion().setFromAxisAngle(ax, Math.PI * 2 * e));
          if (u > .85) { const w = sm2((u - .85) / .15); p.lerp(pb, w); q.slerp(qb, w); } }
        g.matrix.compose(p, q, sa); g.matrixWorldNeedsUpdate = true; g.visible = true; T.gp = p.clone(); }
      TGA.k = 0; return; } } /* (977) her body opened to the camera first */
  // (867, his: "the motion needs to not just jump -- her hand's just down and then all of a sudden it's just up"): the arm is driven by a DIRECTION from her
  // shoulder that MOVES along eased curves -- REACH (the hand eases to the holster, a small dip) -> GRAB (a beat on the gun) -> the DRAW SWING (a curve out
  // through her line of fire -- forward + out -- to the target, easeOutBack: a small overshoot, settle) -> AIM; every retarget (robot -> a button -> HELD) is
  // its own eased swing (TGA.mv) from wherever the arm is. No weight pops, no straight lerps through her body
  TGA.ov = 0; const hip = tgaHipM(_tgHM), now = performance.now(), u = (now - TGA.t0) / 1000 / TGA.slow, S0 = B.arm.getWorldPosition(new THREE.Vector3()), mq = tgaHoldQ(new THREE.Quaternion()), sg0 = TGA.side === 'Left' ? 1 : -1; /* (1249) the hold's frame: mirrored about the camera's line for the left hand */
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, back = (x, o) => { x = clamp(x, 0, 1); return sm(x) + o * Math.sin(Math.PI * clamp((x - .5) / .5, 0, 1)); }; /* smoothstep (no snap at either end) + a small late overshoot that settles */
  let inHand = TGA.st !== 'hip', reach = false, goal = null, gKey = TGA.st;
  if (TGA.st === 'draw' && !hip) { TGA.st = 'aim'; }
  if (TGA.st === 'hip') { TGA.k += (0 - TGA.k) * (1 - Math.exp(-dt * TGA.rate)); }
  else if (TGA.st === 'draw' && u < TGA.reachT + TGA.grabT) { reach = true; inHand = u >= TGA.reachT + TGA.grabT * .4; TGA.k = sm(u / TGA.reachT); // REACH + GRAB
    const hp = new THREE.Vector3().setFromMatrixPosition(hip).add(new THREE.Vector3(0, .05 - .035 * Math.sin(Math.PI * clamp(u / TGA.reachT, 0, 1)), 0)); TGA.dirCur.copy(hp).sub(S0); TGA.distCur = TGA.dirCur.length(); TGA.dirCur.normalize(); TGA.aimP.copy(hp);
    TGA.mv = null; TGA.mvKey = 'draw'; }
  else { TGA.k = TGA.st === 'held' ? TGA.k + (tgaHoldK() - TGA.k) * (1 - Math.exp(-dt * 4)) : TGA.k + (1 - TGA.k) * (1 - Math.exp(-dt * 16)); /* (981) eased to full weight on a shot (it SNAPPED .8 -> 1: the dance's share of the arm vanished in one frame = a flick) */
    if (TGA.st === 'held') goal = S0.clone().add((TGA.mode === 'HAND' ? (TGA.hold !== 'LOW' ? new THREE.Vector3(TGA.hOut * sg0, TGA.hUp, TGA.hFwd) : new THREE.Vector3(.4 * sg0, -.75, 1.05)) : new THREE.Vector3(.25 * sg0, -1, .5)).applyQuaternion(mq).normalize().multiplyScalar(2)); /* (978) OPEN: the gun hand OUT to her side, a little up + forward -- the torso clear to the lens */ /* (926) IN HAND: a LOW READY -- forearm forward, barrel forward-down, off the thigh (straight down read as holstered) */ // HELD: down, forward, a little out
    else { goal = tgaRobot(TGA.tgt) ? TGA.tgt.clone() : TGA.aimP.clone(); gKey = 'aim|' + (TGA.aimXY ? TGA.aimXY.join(',') : 'bot'); }
    if (TGA.st === 'draw' && TGA.mvKey === 'draw') { // the DRAW SWING: from the holster, a curve out through her line of fire
      TGA.mv = { r0: TGA.rCur, p0: TGA.poleCur.clone(), t0: TGA.t0 + (TGA.reachT + TGA.grabT) * 1000 * TGA.slow, T: TGA.whip, d0: TGA.dirCur.clone(), mid: new THREE.Vector3(.75 * sg0, .15, 1).applyQuaternion(mq).normalize(), dist0: TGA.distCur, ease: 'back' }; TGA.mvKey = gKey; }
    else if (gKey !== TGA.mvKey) { TGA.mvFrom = TGA.mvKey; TGA.mv = { r0: TGA.rCur, p0: TGA.poleCur.clone(), t0: now, T: TGA.st === 'held' ? TGA.relaxT : TGA.swing, d0: TGA.dirCur.clone(), mid: null, dist0: TGA.distCur || 1, ease: TGA.st === 'held' ? 'inout' : 'back' }; TGA.mvKey = gKey; }
    const dG = goal.clone().sub(S0), distG = dG.length(); dG.normalize(); const M = TGA.mv;
    if (M) { const v = (now - M.t0) / 1000 / TGA.slow / M.T, e = M.ease === 'back' ? back(v, TGA.over) : sm(v); M.e = clamp(e, 0, 1);
      if (M.mid) { const a = 1 - e; TGA.dirCur.copy(M.d0).multiplyScalar(a * a).addScaledVector(M.mid, 2 * a * e).addScaledVector(dG, e * e).normalize(); } // quadratic, through the line of fire
      else { const q = new THREE.Quaternion().setFromUnitVectors(M.d0, dG); TGA.dirCur.copy(M.d0).applyQuaternion(new THREE.Quaternion().slerp(q, e)); }
      TGA.distCur = M.dist0 + (distG - M.dist0) * clamp(e, 0, 1); if (v >= 1) { TGA.mv = null; if (TGA.st === 'draw') TGA.st = 'aim'; } }
    else { TGA.dirCur.copy(dG); TGA.distCur = distG; }
    TGA.aimP.copy(S0).addScaledVector(TGA.dirCur, Math.max(TGA.distCur, .6)); }
  if (TGA.k < .01 && TGA.st === 'hip') { if (g) { if (hip) { g.matrix.copy(hip); g.matrixWorldNeedsUpdate = true; g.visible = true; } else g.visible = false; } return; }
  const k = clamp(TGA.k, 0, 1), sg = TGA.side === 'Left' ? 1 : -1; model.updateMatrixWorld(true);
  // (909, his: "she turns to shoot the START / menu button and the gun ARM HYPEREXTENDS ACROSS HER BODY"): her BODY turns toward the target -- the shot's line may
  // cross her chest at most TGA.across deg past centre (from her gun shoulder); the rest is a yaw spread over the hips (40%) + the spine chain (20% each),
  // capped at TGA.turnMax; her head + neck look at it too; all of it eases with the arm (TGA.bodyK) and back after the shot
  { const rc = RECS[charId], want = (TGA.st === 'aim' || TGA.st === 'draw') && !(TGA.st === 'draw' && u < TGA.reachT + TGA.grabT) ? 1 : 0; TGA.bodyK = (TGA.bodyK || 0) + (want - (TGA.bodyK || 0)) * (1 - Math.exp(-dt * (want ? 10 : 5)));
    if (rc && TGA.bodyK > .005) { const mq = model.getWorldQuaternion(new THREE.Quaternion()), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(mq), lx = new THREE.Vector3(1, 0, 0).applyQuaternion(mq), S1 = B.arm.getWorldPosition(new THREE.Vector3()), dd = TGA.aimP.clone().sub(S1); dd.y = 0;
      const phi = Math.atan2(dd.dot(lx), dd.dot(fw)), across = -sg * phi * 57.3, need = clamp(across - TGA.across, 0, TGA.turnMax);
      TGA.turn = (TGA.turn || 0) + ((need * -sg) - (TGA.turn || 0)) * (1 - Math.exp(-dt * 9)); const yaw = TGA.turn * Math.PI / 180 * TGA.bodyK; TGA.stat2 = { across: +across.toFixed(1), turn: +(TGA.turn * TGA.bodyK).toFixed(1) };
      if (Math.abs(yaw) > 1e-4) { let hips = rc.hipsB; if (!hips) model.traverse(o => { if (!hips && o.isBone && /Hips$/.test(o.name)) hips = o; }); rc.hipsB = hips;
        const chain = [[hips, .4], [rc.spine, .2], [rc.spine1, .2], [spine2, .2]]; for (const [b, w] of chain) { if (!b) continue; const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw * w), wq = b.getWorldQuaternion(new THREE.Quaternion()), pq = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(qy.multiply(wq))); b.updateMatrixWorld(true); } } } }
  if (typeof SHAIM !== 'undefined' && SHAIM.mode === 'ARM') tgaShoulder(k);   /* (09 AIM SHOULDER: ARM ONLY) only the upper + lower arm aim at the button: the gun-side clavicle eases to its rest */
  const S = B.arm.getWorldPosition(new THREE.Vector3()), Lu = S.distanceTo(B.fore.getWorldPosition(_tgdX)), Lf = B.fore.getWorldPosition(_tgdX).distanceTo(B.hand.getWorldPosition(_tgcX)), d = TGA.aimP.clone().sub(S).normalize();
  { const hb = B.head; if (hb) { const hc = hb.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .08, 0)), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(model.getWorldQuaternion(_tgq2X)); /* (the RIGHT hand reaches across her face: keep the arm TGA.headR off her head, pushed toward the camera side) */
    for (let it = 0; it < 6; it++) { const H0 = S.clone().addScaledVector(d, (Lu + Lf) * TGA.reach), ab = H0.clone().sub(S), u = clamp(hc.clone().sub(S).dot(ab) / ab.lengthSq(), 0, 1), q = S.clone().addScaledVector(ab, u), dd = q.distanceTo(hc); if (dd >= TGA.headR) break;
      d.copy(H0.addScaledVector(fw, (TGA.headR - dd) * 1.3 + .02).sub(S)).normalize(); } } }
  let r = reach ? Math.min(TGA.aimP.distanceTo(S), (Lu + Lf) * .98) : (Lu + Lf) * (TGA.st === 'held' ? (TGA.mode === 'HAND' && TGA.hold !== 'LOW' ? TGA.hR : .92) : TGA.aimXY ? TGA.btnReach : TGA.reach); if (TGA.mv && TGA.mv.r0 != null) r = TGA.mv.r0 + (r - TGA.mv.r0) * (TGA.mv.e || 0); TGA.rCur = r; const H = S.clone().addScaledVector(d, r), a = Math.acos(clamp((Lu * Lu + r * r - Lf * Lf) / (2 * Lu * r), -1, 1));
  const side = new THREE.Vector3(sg, 0, 0).applyQuaternion(tgaHoldQ(_tgq2X)), pole = (TGA.st === 'held' && TGA.mode === 'HAND' && TGA.hold !== 'LOW' ? new THREE.Vector3(0, -1, -.15).applyQuaternion(_tgq2X).addScaledVector(side, .45) : reach || TGA.st === 'held' ? new THREE.Vector3(0, 0, -.35).applyQuaternion(_tgq2X).addScaledVector(side, 1) : TGA.aimXY ? new THREE.Vector3(0, -.3, .25).applyQuaternion(_tgq2X).addScaledVector(side, 1) : new THREE.Vector3(TGA.pole[0], TGA.pole[1], TGA.pole[2]).applyQuaternion(_tgq2X).addScaledVector(side, TGA.out)); /* (854) a button aim (down): the elbow OUT to her side + a little forward -- down + back put it behind her, the forearm back through her hip */
  if (TGA.mv && TGA.mv.p0) pole.lerp(TGA.mv.p0.clone().multiplyScalar(pole.length() / Math.max(1e-6, TGA.mv.p0.length())), 1 - (TGA.mv.e || 0)); TGA.poleCur.copy(pole); /* (867) the elbow's pole swings with the move too -- a switch was a one-frame pop */
  pole.addScaledVector(d, -pole.dot(d)).normalize(); const E = S.clone().addScaledVector(d.clone().multiplyScalar(Math.cos(a)).addScaledVector(pole, Math.sin(a)), Lu);
  if (TGA.mv && TGA.mvFrom === 'toss' && TGA.catchFQ) { B.fore.quaternion.slerp(TGA.catchFQ, 1 - sm(TGA.mv.e || 0)); B.fore.updateMatrixWorld(true); } /* (1229) the forearm's catch roll eases out too */
  tgaAim(B.arm, B.fore, E.clone().sub(S).normalize(), k); B.fore.getWorldPosition(_tgdX); tgaAim(B.fore, B.hand, H.clone().sub(_tgdX).normalize(), k);
  // the hand: the barrel onto the robot, then rolled so the gun's top is up
  const bar = new THREE.Vector3(); if (!reach && gripBarrel(TGA.side, bar)) { B.hand.getWorldPosition(_tgaX); const openH = TGA.mode === 'HAND' && TGA.hold !== 'LOW', upW = new THREE.Vector3(.35 * sg, 1, .2).applyQuaternion(tgaHoldQ(new THREE.Quaternion())).normalize(), aimW = TGA.aimP.clone().sub(_tgaX).normalize(); let w;
    /* (1395, Colin on MOUSSA / ROACH / STRETCH: "the WRIST KINKS UP instead of the forearm rising with the wrist straight") the held barrel runs along the FOREARM
       (a TGA.wristUp lean toward up), so the wrist stays straight and the gun continues the forearm line -- it was always straight UP, the wrist bent 50-65 deg */
    const holdW = TGA.wristStraight ? _tgaX.clone().sub(B.fore.getWorldPosition(new THREE.Vector3())).normalize().lerp(upW, TGA.wristUp).normalize() : upW;
    if (!openH) w = aimW; else if (TGA.st === 'held') w = TGA.mv && TGA.mvFrom && TGA.mvFrom !== 'held' && TGA.mvFrom !== 'toss' ? aimW.clone().lerp(holdW, TGA.mv.e || 0).normalize() : holdW; else w = TGA.mv && TGA.mvFrom === 'held' ? holdW.clone().lerp(aimW, TGA.mv.e || 0).normalize() : aimW; /* (981) the barrel turns WITH the swing (up -> the target, and back): it snapped from "up" to the target on the shot's first frame -- his "glitch to the right" */ _tgqX.setFromUnitVectors(bar.normalize(), w); /* (978) the open hold: the barrel UP (a swagger hold) */
    B.hand.getWorldQuaternion(_tgq2X); const tq = _tgqX.clone().multiply(_tgq2X); const F0 = gripFrame(TGA.side); if (F0) { const up = F0.up.clone().applyQuaternion(_tgqX), rk = !openH ? 0 : TGA.st === 'held' ? (TGA.mv && TGA.mvFrom && TGA.mvFrom !== 'held' && TGA.mvFrom !== 'toss' ? (TGA.mv.e || 0) : 1) : (TGA.mv && TGA.mvFrom === 'held' ? 1 - (TGA.mv.e || 0) : 0), wu = new THREE.Vector3(0, 1, 0).lerp(new THREE.Vector3(-.53 * sg, .54, -.65).applyQuaternion(tgaHoldQ(new THREE.Quaternion())), rk); wu.addScaledVector(w, -wu.dot(w)).normalize(); /* (1249) the open hold's gun-top reference: a fixed, mirrored direction in her frame (the right hold's own) -- world-up projected off a near-vertical barrel was degenerate: the left gun flipped ~90 deg */ up.addScaledVector(w, -up.dot(w)).normalize();
      const ang = Math.atan2(new THREE.Vector3().crossVectors(up, wu).dot(w), up.dot(wu)); tq.premultiply(new THREE.Quaternion().setFromAxisAngle(w, ang)); }
    B.hand.parent.getWorldQuaternion(_tgq2X); if (TGA.mv && TGA.mvFrom === 'toss' && TGA.catchQ) { B.hand.quaternion.slerp(TGA.catchQ, 1 - sm(TGA.mv.e || 0)); } /* (1229) out of the catch's open palm, not the clip's */ B.hand.quaternion.slerp(tq.premultiply(_tgq2X.invert()), TGA.mv && TGA.mvFrom === 'toss' ? k * sm(TGA.mv.e || 0) : k); B.hand.updateMatrixWorld(true); }
  if (B.head && TGA.bodyK > .005) { const hp = B.head.getWorldPosition(new THREE.Vector3()), to = TGA.aimP.clone().sub(hp).normalize(), mq = model.getWorldQuaternion(new THREE.Quaternion()), f0 = new THREE.Vector3(0, 0, 1).applyQuaternion(mq).applyAxisAngle(new THREE.Vector3(0, 1, 0), (TGA.turn || 0) * Math.PI / 180 * TGA.bodyK);
    const q = new THREE.Quaternion().setFromUnitVectors(f0, to), w = TGA.bodyK * .7; let neck = null; model.traverse(o => { if (!neck && o.isBone && /Neck$/.test(o.name)) neck = o; }); // her head + eyes on the target
    for (const [b, f] of [[neck, .4], [B.head, .6]]) { if (!b) continue; const qq = new THREE.Quaternion().slerp(q, w * f), wq = b.getWorldQuaternion(new THREE.Quaternion()), pq = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(qq.multiply(wq))); b.updateMatrixWorld(true); } }
  try { geWrist('title'); } catch (e) {} /* (09i GRIP EDITOR) the wrist, before the gun is placed from it */
  if (g) { if (inHand && gripWorld(TGA.side, _tgM2X)) { g.matrix.copy(_tgM2X); g.visible = true; } else if (hip) { g.matrix.copy(tgaHipM(_tgHM)); g.visible = true; } else g.visible = inHand; g.matrixWorldNeedsUpdate = true; } // in her hand, or on her hip
  if (TGA.log) { const a0 = B.arm.getWorldPosition(new THREE.Vector3()), f0 = B.fore.getWorldPosition(new THREE.Vector3()), h0 = B.hand.getWorldPosition(new THREE.Vector3()), up = f0.clone().sub(a0).normalize(), fo = h0.clone().sub(f0).normalize(), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(model.getWorldQuaternion(new THREE.Quaternion()));
    const rb = TBOT.ok ? TBOT.eye.clone().sub(a0).normalize() : null; TGA.log.push({ t: performance.now(), st: TGA.st, k: +TGA.k.toFixed(3), fo: fo.toArray(), up: up.toArray(), elbow: +(Math.acos(clamp(up.dot(fo), -1, 1)) * 57.3).toFixed(1), botFwd: rb ? +(Math.acos(clamp(rb.dot(fwd), -1, 1)) * 57.3).toFixed(1) : null, botUp: rb ? +(Math.asin(clamp(rb.y, -1, 1)) * 57.3).toFixed(1) : null }); if (TGA.log.length > 4000) TGA.log.shift(); } // (debug) the arm per frame
  // (debug) the forearm + hand's clearance from her head, in head-bone units (her head's radius ~ .11 m)
  if (B.head) { const hp = B.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .08, 0)), seg = (a0, b0) => { const ab = b0.clone().sub(a0), u = clamp(hp.clone().sub(a0).dot(ab) / ab.lengthSq(), 0, 1); return hp.distanceTo(a0.clone().addScaledVector(ab, u)); };
    TGA.stat = { head: +Math.min(seg(B.arm.getWorldPosition(new THREE.Vector3()), B.fore.getWorldPosition(new THREE.Vector3())), seg(B.fore.getWorldPosition(new THREE.Vector3()), B.hand.getWorldPosition(new THREE.Vector3()))).toFixed(3), k: +k.toFixed(2) }; }
  if (TGA.tossReq) { tgaTossStart(); if (TGA.toss) TGA.toss.h0 = model.worldToLocal(B.hand.getWorldPosition(new THREE.Vector3())); } }
function tgaMuzzleXY() { const g = TGA.gun; if (!g || !g.visible) return muzzleXY(); const v = new THREE.Vector3(-.3, .09, 0).applyMatrix4(g.matrixWorld).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
// START: the shot at the robot, the blast, then the press
// a shot asked for: holstered = the quick draw (to the hip, then the whip up); in hand = the swing onto the new target. Returns the ms until it is on target
function tgaGo() { TGA.tossReq = null; if (TGA.toss) { const left = Math.max(0, TGA.toss.t0 + TGA.toss.T * 1000 * (TGA.slow || 1) - performance.now()); TGA.st = 'aim'; return left + (TGA.swing * 1000 + 60) * TGA.slow; } /* (1127) mid-toss: the shot waits for the catch, then swings (it fired from a gun in the air, the arm never moved) */
  if (TGA.st === 'hip' && tgaHipM(_tgHM)) { TGA.st = 'draw'; TGA.t0 = performance.now(); TGA.mvKey = 'draw'; return ((TGA.reachT + TGA.grabT + TGA.whip) * 1000 + 60) * TGA.slow; }
  if (TGA.st === 'hip') { TGA.st = 'draw'; TGA.mvKey = 'draw'; TGA.t0 = performance.now() - (TGA.reachT + TGA.grabT) * 1000 * TGA.slow; return (TGA.whip * 1000 + 60) * TGA.slow; } TGA.st = 'aim'; return (TGA.swing * 1000 + 60) * TGA.slow; }
function robotShot(then) { if (TGA.dead) { then(); return; } MSHOT.busy = true; const tok = ++TGA.tok, wait = tgaGo(); TGA.aimXY = null;
  setTimeout(() => { // the whip is up: the shot
    const tp = TBOT.ok ? TBOT.eye.clone().project(camera) : null, c = SBOT.cur, hx = tp ? (tp.x + 1) / 2 * innerWidth : c[0] + c[2] / 2, hy = tp ? (1 - tp.y) / 2 * innerHeight : c[1] + c[2] * 520 / 479 * .5;
    const [mx, my] = tgaMuzzleXY(), L = Math.hypot(hx - mx, hy - my), ang = Math.atan2(hy - my, hx - mx) * 180 / Math.PI; try { sfxPistol(); } catch (e) {}
    fxBit('width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:radial-gradient(circle,#fff 0 25%,#ffe27a 40%,rgba(255,140,40,.6) 60%,rgba(255,80,20,0) 72%)', `translate(${mx}px,${my}px) scale(.4)`, `translate(${mx}px,${my}px) scale(1.6)`, 90);
    fxBit(`width:${L}px;height:4px;margin-top:-2px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,240,180,0),#fff 40%,#7ffcff);border-radius:2px`, `translate(${mx}px,${my}px) rotate(${ang}deg) scaleX(.2)`, `translate(${mx}px,${my}px) rotate(${ang}deg) scaleX(1)`, 140, 'linear');
    setTimeout(() => { TGA.dead = true; try { sfxSet('crash', .32, 1.15, 1.25); } catch (e) {} tsfx('debris'); /* (945) a crisp pop + small bits clinking (was crash + a low metal BANG + boom) */ if (typeof haptic === 'function') haptic(60);
      if (TBOT.ok) tbotBlow(); else SBOT.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      document.getElementById('select').animate([{ translate: '0 0' }, { translate: '6px -5px' }, { translate: '-5px 4px' }, { translate: '0 0' }], { duration: 240 });
      setTimeout(() => { MSHOT.busy = false; then(); }, 420 * TGA.slow); setTimeout(() => { if (TGA.tok === tok) TGA.st = 'held'; }, 900 * TGA.slow);
      setTimeout(() => { TGA.dead = false; if (TBOT.ok) tbotBack(); else SBOT.el.getAnimations().forEach(a => a.cancel()); }, TGA.back * 1000 * TGA.slow);
    }, 90 * TGA.slow);
  }, wait); }
// ---- (842, his: "the robot is just a little image -- we need the actual 3D MODEL") THE TITLE ROBOT, 3-D: the in-game FLYER (models/enemies/flyer_01.glb -- the
// drawing is of him: the pink orb, cyan eyes, the spike, the two claw arms), its 9 Tripo parts on the game's flyer material (glowPatch: the eyes glow), in the
// title scene where the drawing was (SBOT.cur: its screen spot + size, cast onto a plane TBOT.back m behind her and sized to the drawing's height). Alive: a hover
// bob, a slow sway toward the camera, the arms swinging a little, a cyan eye light that flickers. Shot: every part flies apart (spin, gravity), a flash, a shock
// ring, sparks; it flies back in TGA.back s later. The drawing stays as the fallback until the model is in.
const TBOT = { root: null, ok: false, parts: [], back: -1.2, /* (867, his: 'the arm hyperextends, reaching BACK -- aiming UP and FORWARD'): in FRONT of her (toward the camera), was .7 m behind */ h: .6, eye: new THREE.Vector3(), t: 0, light: null, fx: [], blowT: -1, inT: -1, ctr: new THREE.Vector3() };
function tbotLoad() { if (TBOT.loading) return; TBOT.loading = true; tbotStep('title robot load'); gltfLoader.load(FLYER.file + '?v=' + BUILD, g => { tbotStep('title robot build'); g.scene.updateMatrixWorld(true); const root = new THREE.Group(), body = new THREE.Group(); root.add(body); let mat = null;
    const bb = new THREE.Box3().setFromObject(g.scene), c = bb.getCenter(new THREE.Vector3()); TBOT.hRaw = bb.max.y - bb.min.y;
    g.scene.traverse(o => { if (!o.isMesh) return; if (!mat) { mat = o.material.clone(); glowPatch(mat, { kC: 2.2, vC: .45 }); } const geo = o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-c.x, -c.y, -c.z); geo.computeBoundingBox();
      const pc = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-pc.x, -pc.y, -pc.z); const m = new THREE.Mesh(geo, mat); m.position.copy(pc); body.add(m);
      TBOT.parts.push({ m, rest: pc.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), arm: /tripo_part_[13568]$/.test(o.name) ? (/[138]$/.test(o.name) ? -1 : 1) : 0 }); });
    const L = new THREE.PointLight(0x5ff8ff, 0, .9, 2); L.position.set(0, .05, .62); body.add(L); TBOT.light = L; // the eyes' glow on the shell
    root.visible = false; stage.add(root); TBOT.root = root; TBOT.body = body; TBOT.ok = true; setTimeout(() => { try { tbotPool(); } catch (e) {} }, 400); /* (1195) its blast pool, compiled while idle */ if (SBOT.el) SBOT.el.style.visibility = 'hidden';
  }, undefined, e => { console.warn('title robot', e); TBOT.loading = false; }); }
/* (1853) TITLE ROBOT 3D on phones: OFF by default (LOW / SAFE) -- the one title piece on in every title death (1826 / 1833 LOW + SAFE / 1852 LOW) and off in the run that
   survived (1852 SAFE); its 2D drawing stays. Perf TITLE: TITLE ROBOT 3D ON / OFF (santa.tbot3d) */
/* (SANTA b118, his: the title's floating robot is Cyanide's) TITLE ROBOT HIDDEN (default): no 3-D title robot, no 2-D #selbot drawing, and START goes on
   without shooting it. Perf TITLE: TITLE ROBOT HIDDEN / SHOWN (santa.tbothide, a reload). */
const TBOTHIDE = { on: (() => { try { return localStorage.getItem('santa.tbothide') !== '0'; } catch (e) { return true; } })() };
{ const st = document.createElement('style'); st.textContent = 'body.tbothide #selbot { display: none !important; }'; document.head.appendChild(st); document.body.classList.toggle('tbothide', TBOTHIDE.on); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TITLE ROBOT: ' + (TBOTHIDE.on ? 'HIDDEN (Cyanide\'s)' : 'SHOWN') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TBOTHIDE.on = !TBOTHIDE.on; try { localStorage.setItem('santa.tbothide', TBOTHIDE.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
const TBOT3D = { on: (() => { try { const v = localStorage.getItem('santa.tbot3d'); if (v === 'ON') return true; if (v === 'OFF') return false; } catch (e) {} return !SAFEBOOT.hard; })() && !TBOTHIDE.on }; /* (1855, step 1 back from the 1854 stopgap) ON again on phones; off after a real crash */
function tbotStep(n) { try { if (selecting && !(typeof PLOAD !== 'undefined' && PLOAD.on) && (!BBSTEP.s || /^title/.test(BBSTEP.s))) { bbStep(n); clearTimeout(tbotStep.t); tbotStep.t = setTimeout(() => { if (BBSTEP.s === n) bbStep(''); }, 4000); } } catch (e) {} } /* (1855) the black box names the robot's phases */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TITLE ROBOT 3D: ' + (TBOT3D.on ? 'ON' : 'OFF (the 2D drawing)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TBOT3D.on = !TBOT3D.on; try { localStorage.setItem('santa.tbot3d', TBOT3D.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
function tbotTick(dt) { if (!selecting) return; if (!TBOT.root) { if (!SAFEBOOT.hard && TBOT3D.on) tbotLoad(); return; } /* (1837) SAFE MODE: no title robot (its GLB parse, pool, light); (1853) phones: opt-in */ const R = TBOT.root, c = SBOT.cur; TBOT.t += dt; if (!c || !model) { R.visible = false; return; }
  // the drawing's spot: its centre cast onto a plane TBOT.back m behind her; sized to the drawing's height there
  const x = c[0] + c[2] / 2, y = c[1] + c[2] * 520 / 479 * .5, hpx = c[2] * 520 / 479; _tgRcX.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  selRoot.getWorldPosition(_tgaX); camera.getWorldDirection(_tgbX); _tgPlX.setFromNormalAndCoplanarPoint(_tgbX.clone().negate(), _tgaX.addScaledVector(_tgbX, TBOT.back)); if (!_tgRcX.ray.intersectPlane(_tgPlX, _tgcX)) return;
  const D = camera.position.distanceTo(_tgcX), H = hpx / innerHeight * 2 * D * Math.tan(camera.fov * Math.PI / 360); TBOT.h = H; R.scale.setScalar(H / TBOT.hRaw * 1.0);
  let off = 0; if (TBOT.inT >= 0) { TBOT.inT += dt; const u = Math.min(1, TBOT.inT / .7); off = Math.pow(1 - u, 3); if (u >= 1) TBOT.inT = -1; }
  R.position.copy(_tgcX).add(new THREE.Vector3(1.4 * off * H * 2, (Math.sin(TBOT.t * 2) * .06 + 1.8 * off) * H, 0)); // his bob (the drawing's CSS bob), + the fly-in
  if (innerWidth > innerHeight && model) { selRoot.getWorldPosition(_tgaX); _tgaX.y += 1.2; _tgbX.copy(camera.position).lerp(_tgaX, .4); R.lookAt(_tgbX); R.rotateY(Math.sin(TBOT.t * .55) * .16); } /* (1321) landscape: it turns toward her + the camera (a gentle sway), part of the picture */ else { R.lookAt(camera.position); R.rotateY(Math.sin(TBOT.t * .55) * .38 - .25); } R.rotateX(Math.sin(TBOT.t * .8) * .06 + .08); // a slow sway, mostly facing her camera
  for (const P of TBOT.parts) if (P.arm && TBOT.blowT < 0) P.m.rotation.z = Math.sin(TBOT.t * 2 + .6) * .12 * P.arm; // the claws swing with the bob
  if (TBOT.light) TBOT.light.intensity = TBOT.blowT >= 0 ? 0 : (.9 + .3 * Math.sin(TBOT.t * 9) * Math.sin(TBOT.t * 2.3) + (Math.random() < .015 ? -.7 : 0)) * .22; // a flicker
  { const top = !!(typeof TBAY !== 'undefined' && TBAY.off); if (TBOT.top !== top) { TBOT.top = top; R.traverse(o => { if (!o.isMesh) return; o.renderOrder = top ? 10000 : 0; for (const m of [].concat(o.material)) { if (m.userData.op0 === undefined) m.userData.op0 = m.transparent; m.transparent = top || m.userData.op0; m.needsUpdate = true; } }); } } /* (1187) in the CHAMBER the logo draws last (9999, no depth test): the bot joins the transparent pass after it, so it sits ON the logo, never under it */
  if (!TBOT.shown) { TBOT.shown = 1; tbotStep('title robot shown'); } R.visible = true; R.updateMatrixWorld(true); TBOT.eye.copy(new THREE.Vector3(0, .05, .2)).applyMatrix4(TBOT.body.matrixWorld);
  if (TBOT.blowT >= 0) { TBOT.blowT += dt; const g = 9.8 * H; for (const P of TBOT.parts) { P.v.y -= g * dt; P.m.position.addScaledVector(P.v, dt / R.scale.x); P.m.rotation.x += P.w.x * dt; P.m.rotation.y += P.w.y * dt; P.m.rotation.z += P.w.z * dt; const s = Math.max(0, 1 - Math.max(0, TBOT.blowT - .9) / .5); P.m.scale.setScalar(s); } }
  for (let i = TBOT.fx.length - 1; i >= 0; i--) { const F = TBOT.fx[i]; F.t += dt; const u = F.t / F.T; if (u >= 1) { if (F.light) F.o.intensity = 0; else if (F.keep) F.o.visible = false; else stage.remove(F.o); TBOT.fx.splice(i, 1); continue; } F.f(F.o, u, dt); } }
function tbotBlow() { const R = TBOT.root, H = TBOT.h; TBOT.blowT = 0; R.updateMatrixWorld(true); const c = TBOT.eye.clone();
  for (const P of TBOT.parts) { const w = P.m.getWorldPosition(new THREE.Vector3()), d = w.sub(c); d.y += H * .25; d.normalize(); P.v.copy(d.multiplyScalar(H * (2.2 + Math.random() * 1.8))); P.v.y += H * 1.5; P.w.set((Math.random() - .5) * 14, (Math.random() - .5) * 14, (Math.random() - .5) * 14); }
  // (1195) the blast's pieces come from a POOL built + shader-compiled when the robot loads (tbotPool): the first blast compiled its sphere / ring / spark materials
  // on the spot, and its new light recompiled everything lit -- the flash is now TFLASH (07), always in the stage. Nothing is created or disposed here
  const P = tbotPool(), add = (o, T, f) => { o.position.copy(c); o.visible = true; if (o.parent !== stage) stage.add(o); TBOT.fx.push({ o, t: 0, T, f, keep: 1 }); };
  /* (1254, his: "the robot has a little 2-D ring around it -- from before we had particle effects") no ring, no glow ball: the light is MOVING shapes -- sparks thrown
     back along the hit normal (toward the shooter) + out, a short starburst of thin streaks, tumbling metal chips, a smoke puff */
  const nrm = camera.getWorldPosition(new THREE.Vector3()).sub(c).normalize();
  for (const st of P.streaks) { const v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().addScaledVector(nrm, .6).normalize(); st.scale.set(H, H, H * .2); st.position.copy(c); st.lookAt(c.clone().add(v));
    add(st, .16 + Math.random() * .06, (o, u) => { o.scale.z = H * (.2 + 3.2 * Math.sin(Math.PI * Math.min(1, u * 1.1))); o.position.copy(c).addScaledVector(v, H * .9 * u); o.material.opacity = 1 - u * u; }); }
  for (const ch of P.chips) { const v = new THREE.Vector3(Math.random() - .5, Math.random() * .8, Math.random() - .5).normalize().addScaledVector(nrm, .5).multiplyScalar(H * (2 + Math.random() * 3)), w = new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(14);
    ch.scale.setScalar(H * (.6 + Math.random() * .6)); ch.position.copy(c); ch.rotation.set(0, 0, 0); add(ch, .9 + Math.random() * .4, (o, u, dt) => { v.y -= 9.8 * H * dt; o.position.addScaledVector(v, dt); o.rotation.x += w.x * dt; o.rotation.y += w.y * dt; o.rotation.z += w.z * dt; o.material.opacity = u < .7 ? 1 : 1 - (u - .7) / .3; }); }
  for (const sm of P.smoke) { const v = new THREE.Vector3(Math.random() - .5, .6 + Math.random() * .5, Math.random() - .5).multiplyScalar(H * .7), s0 = H * (.25 + Math.random() * .2), rz = Math.random() * 6.28;
    sm.position.copy(c).addScaledVector(nrm, H * .1); sm.quaternion.copy(camera.quaternion); sm.rotateZ(rz); add(sm, 1.1 + Math.random() * .5, (o, u, dt) => { o.position.addScaledVector(v, dt); o.scale.setScalar(s0 * (1 + 2.2 * u)); o.material.opacity = .42 * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - u); o.rotateZ(dt * .6); }); }
  for (const sp of P.sparks) { const v = new THREE.Vector3(Math.random() - .5, Math.random() - .2, Math.random() - .5).normalize().addScaledVector(nrm, .7).normalize().multiplyScalar(H * (3 + Math.random() * 4)); sp.scale.setScalar(H); sp.position.copy(c); sp.lookAt(c.clone().add(v));
    add(sp, .5 + Math.random() * .3, (o, u, dt) => { v.y -= 9.8 * H * dt; o.position.addScaledVector(v, dt); o.material.opacity = 1 - u; }); }
  if (TBOT.light && typeof TFLASH !== 'undefined') { TFLASH.position.copy(c); TFLASH.distance = H * 8; TBOT.fx.push({ o: TFLASH, t: 0, T: .3, f: (o, u) => { o.intensity = (1 - u) * 30; }, light: 1 }); } }
function tbotPool() { if (TBOT.pool) return TBOT.pool; const blend = { toneMapped: false, transparent: true, depthWrite: false };
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.3, .7), blending: THREE.AdditiveBlending, ...blend }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .03, 6, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, 3, 3.2), blending: THREE.AdditiveBlending, ...blend }));
  const spG = new THREE.BoxGeometry(.025, .025, .16), sparks = []; for (let i = 0; i < 26; i++) sparks.push(new THREE.Mesh(spG, new THREE.MeshBasicMaterial({ color: i % 3 ? new THREE.Color(3, 2.2, .6) : new THREE.Color(3, .5, 2.4), ...blend })));
  const stG = new THREE.BoxGeometry(.012, .012, 1).translate(0, 0, .5), streaks = []; for (let i = 0; i < 9; i++) streaks.push(new THREE.Mesh(stG, new THREE.MeshBasicMaterial({ color: i % 2 ? new THREE.Color(3, 2.6, 1.6) : new THREE.Color(2.8, 1.2, .5), blending: THREE.AdditiveBlending, ...blend })));
  const chG = new THREE.BoxGeometry(.05, .02, .035), chips = []; for (let i = 0; i < 10; i++) chips.push(new THREE.Mesh(chG, new THREE.MeshStandardMaterial({ color: i % 3 ? 0x3a3d48 : 0xd23aa8, metalness: .7, roughness: .4, transparent: true })));
  const smT = twCanvas(64, 64, (g, w, h) => { for (let k = 0; k < 9; k++) { const x = w * (.3 + Math.random() * .4), y = h * (.3 + Math.random() * .4), r = w * (.18 + Math.random() * .16), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,64,80,.55)'); gr.addColorStop(1, 'rgba(70,64,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
  const smG = new THREE.PlaneGeometry(1, 1), smoke = []; for (let i = 0; i < 6; i++) smoke.push(new THREE.Mesh(smG, new THREE.MeshBasicMaterial({ map: smT, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })));
  const all = [sphere, ring, ...sparks, ...streaks, ...chips, ...smoke]; for (const o of all) { o.frustumCulled = false; o.userData.tkeep = 1; }
  TBOT.pool = { sphere, ring, sparks, streaks, chips, smoke, all }; tbotPoolWarm(); return TBOT.pool; }
// compile the pool's shaders against the title's lights (TFLASH included) while she is idle: a temporary group, nothing drawn
function tbotPoolWarm() { const P = TBOT.pool; if (!P || P.warm || typeof renderer === 'undefined') return; P.warm = 1; tbotStep('title robot pool'); const g = new THREE.Group(); for (const o of P.all) { o.visible = true; o.position.set(0, -50, 0); g.add(o); }
  const done = () => { for (const o of P.all) { g.remove(o); o.visible = false; stage.add(o); } TBOT.poolT = performance.now(); };
  try { if (renderer.compileAsync) renderer.compileAsync(g, camera, stage).then(done, done); else { renderer.compile(g, camera, stage); done(); } } catch (e) { done(); } }

// (843, his: "the little robot is BEHIND the title -- he should be IN FRONT, so when she reaches up to shoot it, it looks better"): the CYANIDE logo was a DOM
// image ABOVE the 3-D canvas, so nothing 3-D could pass in front of it. TITLE LOGO 3D (default ON): the logo is drawn IN the title scene instead -- a
// camera-facing quad TLOGO.d m out (behind her and the robot, in front of the backdrop), every frame copying the DOM logo's on-screen rect + rotation (the DOM
// image stays, invisible, for the layout + its float animation), so the robot, the shot's blast and her raised arm all draw over it. OFF: the DOM logo
const TLOGO = { on: (() => { try { return localStorage.getItem('santa.tlogo3d') !== '0'; } catch (e) { return true; } })(), d: 30, q: null, el: null };
function tlogoTick() { const el = TLOGO.el || (TLOGO.el = document.getElementById('logo')); if (!el) return; const want = TLOGO.on && selecting;
  if (!TLOGO.q && want) { const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false }); const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.visible = false; q.renderOrder = -5; q.frustumCulled = false; stage.add(q); TLOGO.q = q;
    new THREE.TextureLoader().load(el.currentSrc || el.src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.needsUpdate = true; TLOGO.ready = true; }); }
  const ok = want && TLOGO.ready && el.offsetWidth > 0; el.style.opacity = ok ? '0' : ''; if (!TLOGO.q) return; TLOGO.q.visible = ok; if (!ok) return;
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, w = el.offsetWidth, h = el.offsetHeight, tf = getComputedStyle(el).transform, mm = tf && tf !== 'none' ? tf.match(/matrix\(([^)]+)\)/) : null;
  let rot = 0; if (mm) { const v = mm[1].split(',').map(Number); rot = Math.atan2(v[1], v[0]); }
  if (TLOGO.q) { const top = !!TBAY.off; if (TLOGO.q.userData.top !== top) { TLOGO.q.userData.top = top; TLOGO.q.renderOrder = top ? 9999 : -5; TLOGO.q.material.depthTest = !top; TLOGO.q.material.needsUpdate = true; } } /* (08e, his: 'the title looks transparent, it needs to be ON TOP') over the chamber, its beam + the drone: drawn last, no depth test */
  const D = TQ.bg === 'BAY' ? (TBAY.off ? 1.2 : 9) : TLOGO.d, /* (08e) in the CHAMBER: in front of the set (its ring hangs where the logo sits) */ Q = TLOGO.q; /* (913) in the bay: in front of its back wall, still behind her + the robot */ camera.updateMatrixWorld(); camera.updateProjectionMatrix(); // through the camera's REAL projection (its zoom / view offset): each screen point onto the plane D m out
  const at = (x, y) => { const v = new THREE.Vector3(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, .5).unproject(camera).sub(camera.position).applyQuaternion(camera.quaternion.clone().invert()); return v.multiplyScalar(-D / v.z); };
  const C = at(cx, cy), px = at(cx + 50, cy).sub(C).length() / 50, py = at(cx, cy + 50).sub(C).length() / 50;
  Q.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -rot)); Q.scale.set(w * px, h * py, 1);
  Q.position.copy(C).applyMatrix4(camera.matrixWorld); }
// ---- (880, his: "build the title screen out a bit -- quick but cinematic") THE HERO WHEEL: a ring of hero PODS (one per roster hero) lying round a vertical axis
// TW.R m behind her pad, seen side-on: the front pod is her MACHINE (she stands in it, dancing), the rest recede left / right, dimmed with distance. Cheap pods
// (a base, a glowing ring in the hero's colour, a glass tube, a holo silhouette card, a name plate) -- never hero models (860 keeps only her + neighbours).
// SWIPE (left / right on the empty title, not on buttons): 1:1 while held; let go = it keeps the finger's speed and COASTS (friction TW.fr), then SNAPS to the
// nearest detent on a slightly underdamped spring (a fortune wheel's last settle). Arrows / LB RB / the d-pad step one detent. A TINK (his ui_tick, sfx 'ui') at
// every detent crossed (pitch up with speed, at most one per TW.tinkGap s, quieter when it purrs), a firmer one on the landing. While it turns she is hidden (the
// front pod shows its holo card); on the landing the landed hero comes in (selShow). Perf LOOK: TITLE WHEEL ON / OFF (santa.twheel) -- OFF = the old arrows
const TW = { on: (() => { try { return localStorage.getItem('santa.twheel') !== '0'; } catch (e) { return true; } })(), mode: (() => { try { return localStorage.getItem('santa.tmachine') === 'PODS' ? 'PODS' : 'PRINTER'; } catch (e) { return 'PRINTER'; } })(), ins: null, R: 4, theta: 0, omega: 0, st: 'idle', target: 0, det: 0, pods: null, root: null, drag: null,
  rv: { on: (() => { try { return localStorage.getItem('santa.treveal') !== '0'; } catch (e) { return true; } })(), t: -1, flash: .12, scan: .73, end: .15, pend: false, fx: null }, clip: new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5),
  pxPerStep: 110, fr: 2.4, snapW: 2.6, k: 70, damp: .62, wMax: 20, tinkGap: .045, tinkT: 0, landing: false,
  col: { cyanb: '#36f4ff', cyan: '#36f4ff', cyber: '#ff3ad2', cyberx: '#c070ff', cyber4: '#ffb020', robot: '#ff8030', roach: '#ff4a8a', peaches: '#ff8fc0', robe: '#7fffd0', moussa: '#ffc23a', pink2: '#ff3aa8', relic: '#3affc8', r0h4: '#ff7a2a', stretch: '#ff5a4a', rodeo: '#ff4a9a', havoc: '#ff3a6a', mammoth: '#ffc83a', kilo: '#ff3ab4', kilo: '#ff8a2a', bug: '#ffd23a' } };
function twStepAng() { return Math.PI * 2 / CHARS.length; }
function twCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function twOpProp(m, u) { Object.defineProperty(m, 'opacity', { get: () => u.uOp.value, set: v => { u.uOp.value = v; }, configurable: true }); return m; } // a shader material's opacity -> its uniform
// (906) the look pass: a LATHED pedestal (bevelled steps, two light strips), three sculpted pillars with lit inner strips, an emitter head (a lit underside),
// FRESNEL glass (a cheap rim-only shader, one-sided: no overdraw cost), and a HOLO card showing the hero's OWN silhouette (captured once she loads, heroSil)
// with moving scanlines + a flicker
const TWSH = { glassV: 'varying vec3 vN; varying vec3 vV; void main() { vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  glassF: 'uniform vec3 uCol; uniform float uOp; varying vec3 vN; varying vec3 vV; void main() { float f = pow(1. - abs(dot(vN, vV)), 2.6); gl_FragColor = vec4(uCol * (f * 1.6 + .04), (f * .9 + .03) * uOp); }',
  holoV: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  holoF: 'uniform sampler2D map; uniform vec3 uCol; uniform float uOp; uniform float uT; varying vec2 vU; void main() { vec4 t = texture2D(map, vU); float m = t.a; if (m < .02) discard; float sl = .62 + .38 * step(.45, fract(vU.y * 90. - uT * 1.6)); float band = smoothstep(.0, .06, fract(vU.y * .7 - uT * .35)) * (1. - smoothstep(.06, .12, fract(vU.y * .7 - uT * .35))); float fl = .9 + .1 * sin(uT * 37. + vU.y * 9.); gl_FragColor = vec4(uCol * (sl * fl + band * 1.2), m * uOp * (sl * .8 + band)); }' };
function twGenSil() { return TW.genSil || (TW.genSil = twCanvas(8, 8, (g, w, h) => { g.clearRect(0, 0, w, h); })); } // (1203, his: "you see the male or female symbol in the back instead of the player silhouette") NOTHING until her own silhouette arrives (images/ui/sil/<id>.png, or rendered from her model) -- it was a generic head + trapezoid body (a restroom sign)
function twBuild() { if (TW.mode === 'PRINTER') return twBuildPrinter(); const root = new THREE.Group(); stage.add(root); TW.root = root; TW.pods = []; TW.sil = TW.sil || {};
  const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const baseGeo = lathe([[0, -.17], [.62, -.17], [.67, -.15], [.69, -.11], [.69, -.07], [.66, -.035], [.6, -.02], [.58, 0], [0, 0]]);
  const stripGeo = new THREE.TorusGeometry(.694, .011, 6, 64).rotateX(Math.PI / 2).translate(0, -.09, 0), stripGeo2 = new THREE.RingGeometry(.44, .47, 64).rotateX(-Math.PI / 2).translate(0, .003, 0);
  const PILA = [Math.PI / 2, -Math.PI / 2, Math.PI]; /* sides + back: no pillar in front of a pod (a neighbour's front pillar crossed her legs on a phone) */ const pil = [0, 1, 2].map(k => { const a = PILA[k], g = new THREE.BoxGeometry(.06, 1.98, .085); g.rotateY(a); g.translate(Math.sin(a) * .56, .99, Math.cos(a) * .56); return g; });
  const pilStrip = [0, 1, 2].map(k => { const a = PILA[k], g = new THREE.BoxGeometry(.014, 1.86, .014); g.translate(Math.sin(a) * .515, .99, Math.cos(a) * .515); return g; });
  const pilGeo = mergeGeometries(pil), pilStripGeo = mergeGeometries(pilStrip);
  const headGeo = lathe([[.4, 1.99], [.63, 1.99], [.66, 2.03], [.62, 2.13], [.44, 2.15], [.38, 2.06]]), headStrip = new THREE.TorusGeometry(.5, .016, 6, 64).rotateX(Math.PI / 2).translate(0, 1.985, 0);
  const glassGeo = new THREE.CylinderGeometry(.535, .535, 1.96, 48, 1, true).translate(0, .99, 0);
  const metal = new THREE.MeshStandardMaterial({ color: 0x1d1b26, metalness: .8, roughness: .3 }), metal2 = new THREE.MeshStandardMaterial({ color: 0x2a2734, metalness: .7, roughness: .38 });
  const gen = twGenSil();
  CHARS.forEach((def, i) => { const col = new THREE.Color(TW.col[def.id] || '#36f4ff'), P = new THREE.Group();
    const base = new THREE.Mesh(baseGeo, metal), pils = new THREE.Mesh(pilGeo, metal2), head = new THREE.Mesh(headGeo, metal);
    const ringM = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2), toneMapped: false, transparent: true }), ring = new THREE.Mesh(stripGeo, ringM), ring2 = new THREE.Mesh(stripGeo2, ringM);
    const tubeM = new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color(1, 1, 1), .35).multiplyScalar(1.8), toneMapped: false, transparent: true, opacity: .8, depthWrite: false }), strips = new THREE.Mesh(pilStripGeo, tubeM);
    const capM = ringM.clone(), cap = new THREE.Mesh(headStrip, capM);
    const gU = { uCol: { value: col.clone().lerp(new THREE.Color(1, 1, 1), .3) }, uOp: { value: .8 } }, glassM = twOpProp(new THREE.ShaderMaterial({ uniforms: gU, vertexShader: TWSH.glassV, fragmentShader: TWSH.glassF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), gU), glass = new THREE.Mesh(glassGeo, glassM);
    const hU = { map: { value: TW.sil[def.id] || gen }, uCol: { value: col.clone().multiplyScalar(1.5) }, uOp: { value: .55 }, uT: { value: 0 } }, cardM = twOpProp(new THREE.ShaderMaterial({ uniforms: hU, vertexShader: TWSH.holoV, fragmentShader: TWSH.holoF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hU), card = new THREE.Mesh(new THREE.PlaneGeometry(.66, 1.32), cardM); card.position.y = .8;
    const plateM = new THREE.MeshBasicMaterial({ map: twCanvas(512, 96, (g, w, h) => { g.fillStyle = 'rgba(10,14,30,.6)'; g.fillRect(0, 0, w, h); g.fillStyle = '#' + col.getHexString(); g.fillRect(0, 0, 10, h); g.fillStyle = '#fff'; g.font = '900 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(def.name, w / 2 + 5, h / 2 + 2); }), transparent: true, depthWrite: false, toneMapped: false }), plate = new THREE.Mesh(new THREE.PlaneGeometry(.9, .17), plateM); plate.position.set(0, .24, .64);
    P.add(base, ring, ring2, pils, strips, head, cap, glass, card, plate); root.add(P); const mach = new THREE.Group(); P.remove(pils, strips); mach.add(pils, strips); P.add(mach); const top = new THREE.Group(); P.remove(head, cap); top.add(head, cap); P.add(top);
    TW.pods.push({ P, ringM, capM, tubeM, glassM, cardM, hU, plateM, card, plate, def, col: col.clone(), mach, top, glass, open: 0 }); });
  renderer.localClippingEnabled = true; /* (881) the reveal's scan plane */
  { const L = new THREE.PointLight(0xffffff, 0, 3.4, 2); stage.add(L); TW.light = L; TW.lightK = 1.4; } /* (907) her pod's light from the emitter: a soft key in the pod's colour, flaring during the scan (added at the wheel's build: no recompile later) */
  twSync(); }
// (906) a hero's OWN silhouette for her pod's holo card: rendered once (alpha only, one shared white material) into a small target when she is loaded; kept
// after she is freed. T-pose / whatever pose she holds -- clone-tank style
function heroSil(rec) { try { if (!rec || !rec.def || (TW.sil && TW.sil[rec.def.id])) return; TW.sil = TW.sil || {}; const sc = rec.scene, par = sc.parent, keep = [sc.position.clone(), sc.quaternion.clone(), sc.scale.clone()];
    const S = TWSIL.scene || (TWSIL.scene = new THREE.Scene()); S.overrideMaterial = TWSIL.mat || (TWSIL.mat = new THREE.MeshBasicMaterial({ color: 0xffffff })); S.add(sc); sc.position.set(0, 0, 0); sc.quaternion.identity(); sc.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(sc), c = bb.getCenter(new THREE.Vector3()), h = (bb.max.y - bb.min.y) * 1.04, w = h / 2;
    const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, .01, 50); cam.position.set(c.x, c.y, c.z + 10); cam.lookAt(c);
    const rt = new THREE.WebGLRenderTarget(128, 256); const pc = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha(), prt = renderer.getRenderTarget(), pbg = S.background; S.background = null;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(S, cam); renderer.setRenderTarget(prt); renderer.setClearColor(pc, pa);
    S.remove(sc); if (par) par.add(sc); sc.position.copy(keep[0]); sc.quaternion.copy(keep[1]); sc.scale.copy(keep[2]); TW.sil[rec.def.id] = rt.texture; rt.texture.userData.rt = rt;
    if (TW.pods) for (const p of TW.pods) if (p.def.id === rec.def.id) p.hU.map.value = rt.texture; } catch (e) { console.warn('hero sil', e); } }
const TWSIL = {};
function twSync() { TW.theta = TW.target = selIdx * twStepAng(); TW.omega = 0; TW.det = selIdx; TW.st = 'idle'; if (TW.mode === 'PRINTER' && TW.pr) { twInsert(); return; } if (TW.rv.on && TW.pods) TW.rv.pend = true; }
function twStep(d) { try { if (VO.selS) VO.selS.stop(); VO.selS = null; } catch (e) {} TW.voiced = null; if (!TW.pods) return; const st = twStepAng(); TW.target = (Math.round(TW.theta / st) + d) * st; TW.st = 'snap'; twHide(true); }
function twHide(h) { let ex = false; if (h && !TW.hidden && TW.st !== 'idle' && TSW.n > 0 && model && model.visible) try { ex = tswOut(); } catch (e) { console.warn('swarm out', e); } /* (917/927) her EXIT: she stays up while her cells vanish (tswTick hides her) */ if (model && !ex) model.visible = !h; TW.hidden = h; if (h) { twRevealEnd(); if (TW.ins) twInsertCancel(); } }
function twTink(land) { const now = performance.now() / 1000, w = Math.abs(TW.omega); if (!land && now - TW.tinkT < TW.tinkGap) return; TW.tinkT = now;
  try { if (land) sfxSet('ui', .55, .78, .82); else sfxSet('ui', (w > 12 ? .2 : .36), .92 + Math.min(.18, w * .012), .96 + Math.min(.18, w * .012)); } catch (e) {} }
function twLand() { const N = CHARS.length, idx = ((TW.det % N) + N) % N; TW.st = 'idle'; TW.omega = 0; twTink(true); if (TW.mode === 'PRINTER') { TW.landing = true; if (idx !== selIdx) selShow(idx); TW.landing = false; twInsert(); TW.pred = null; clearTimeout(TW.freeT); TW.freeT = setTimeout(heroTitleFree, 2500); return; } if (TW.rv.on) TW.rv.pend = true; TW.pred = null; clearTimeout(TW.freeT); TW.freeT = setTimeout(heroTitleFree, 2500);
  if (idx !== selIdx) { TW.landing = true; selShow(idx); TW.landing = false; if (RECS[CHARS[idx].id]) twHide(false); else TW.hidden = false; } else twHide(false); }
function twTick(dt) { if (!TW.on || !selecting) { if (TW.root) TW.root.visible = false; return; } if (!TW.pods) twBuild(); const R = TW.root; R.visible = true; dt = Math.min(dt, .05);
  const st = twStepAng();
  if (TW.st === 'coast') { TW.theta += TW.omega * dt; TW.omega *= Math.exp(-TW.fr * dt); if (Math.abs(TW.omega) < TW.snapW) { TW.st = 'snap'; TW.target = Math.round(TW.theta / st) * st; }
    { const N = CHARS.length, end = TW.theta + TW.omega / TW.fr, pc = hvarCur(CHARS[((Math.round(end / st) % N) + N) % N]); if (pc && !RECS[pc.id] && TW.pred !== pc.id) { TW.pred = pc.id; loadChar(pc).then(heroWarm).catch(() => {}); } } } /* (902) the predicted landing loads while it coasts (time-sliced: no freeze) */
  else if (TW.st === 'snap') { const c = 2 * Math.sqrt(TW.k) * TW.damp, a = TW.k * (TW.target - TW.theta) - c * TW.omega; TW.omega += a * dt; TW.theta += TW.omega * dt;
    if (Math.abs(TW.target - TW.theta) < .002 && Math.abs(TW.omega) < .05) { TW.theta = TW.target; TW.det = Math.round(TW.theta / st); twLand(); } }
  const det = Math.round(TW.theta / st); if (det !== TW.det && TW.st !== 'idle') { TW.det = det; twTink(false); const N = CHARS.length, d = CHARS[((det % N) + N) % N]; if (selName && d) selName.textContent = d.name; }
  if (TW.mode === 'PRINTER') { twPrinterTick(dt); if (TW.light) { TW.light.position.copy(selRoot.getWorldPosition(_tgcX)).add(new THREE.Vector3(0, 2.0, .35)); if (TW.rv.t < 0) TW.light.intensity = TW.lightK * (TW.hidden ? .25 : .55); } twRevealTick(dt); return; }
  if (TW.hidden && TW.st === 'idle' && model && RECS[selVarId()]) twHide(false); // the landed hero has loaded
  // place: the ring's centre TW.R behind her pad (away from the camera), the front pod on her spot
  selRoot.getWorldPosition(_tgaX); const back = camera.getWorldDirection(_tgbX); back.y = 0; back.normalize(); const C = _tgaX.clone().addScaledVector(back, TW.R); R.position.copy(C); R.rotation.set(0, Math.atan2(-back.x, -back.z), 0);
  const waiting = TW.st === 'idle' && TW.hidden, moving = TW.st !== 'idle' || waiting; /* (902) a landed hero still loading: her pod keeps its holo card up, pulsing -- never a frozen, empty pod */
  // (882) the ring is an ELLIPSE whose sideways radius fits the screen: her neighbours land min(36% of the width, 28% of the height) beside her (a fixed
  // 2.4 m put them off a phone's edge, and huge on desktop)
  { const h0 = _tgaX.clone(), r0 = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), a0 = h0.clone().project(camera), b0 = h0.clone().add(r0).project(camera), ppm = Math.abs(b0.x - a0.x) * innerWidth / 2;
    TW.Rx = clamp(Math.min(.38 * innerWidth, .3 * innerHeight) / Math.max(1, ppm * Math.sin(st)), .7, 3); }
  TW.pods.forEach((p, i) => { const a = i * st - TW.theta, s = Math.sin(a), c = Math.cos(a); p.P.position.set(s * TW.Rx, 0, c * TW.R); p.P.rotation.y = 0;
    const near = Math.abs(Math.atan2(s, c)), f = .2 + .8 * THREE.MathUtils.smoothstep(c, -.3, .95), front = 1 - THREE.MathUtils.smoothstep(near, .18, .6); // f: depth dim; front: how much this pod is HERS
    p.P.scale.setScalar(.82 + .18 * front); p.ringM.opacity = f; p.capM.opacity = f * (.55 + .45 * front) * (1 - front * (moving ? .4 : .92)); /* (882) the others smaller + their top rings dimmer: she reads first */ /* her machine's top ring fades once she is out (it hung over her head, by the logo) */ p.tubeM.opacity = .85 * f; p.glassM.opacity = .8 * f * (1 - front * (moving ? .25 : .85));
    { const want = front > .5 && TW.st === 'idle' && !TW.hidden && TW.rv.t < 0 ? 1 : 0; p.open += (want - p.open) * (1 - Math.exp(-dt * (want ? 4.5 : 12))); const o = p.open, e = o * o * (3 - 2 * o); /* (906) her machine OPENS once she is out: the pillars sink into the pedestal, the head lifts away -- closed while it turns + during the scan */
      p.mach.scale.y = Math.max(.02, 1 - e); p.mach.visible = e < .97; p.top.position.y = e * 1.4; p.top.visible = e < .9; p.glass.scale.y = Math.max(.02, 1 - e); p.glass.visible = e < .97; } p.hU.uT.value = performance.now() / 1000 + i * 1.7; /* (906) her machine's glass thins once she is out */ p.P.visible = c > -.35; /* the pods behind her: skipped */ p.plateM.opacity = .75 * f * (1 - front) * (near < 1.25 ? 1 : 0); p.plate.scale.setScalar(.75);
    p.cardM.opacity = .55 * f * (moving ? (waiting && front > .5 ? .7 + .3 * Math.sin(performance.now() / 120) : 1) : 1 - front); p.card.lookAt(camera.position.x, p.card.getWorldPosition(_tgcX).y, camera.position.z); p.plate.lookAt(camera.position.x, p.plate.getWorldPosition(_tgcX).y, camera.position.z); p.plate.position.set(0, .24, 0); if (front > .5) TW.frontPod = p; });
  if (TW.light) { const fp = TW.frontPod; TW.light.position.copy(selRoot.getWorldPosition(_tgcX)).add(new THREE.Vector3(0, 2.0, .35)); if (fp) TW.light.color.copy(fp.col).lerp(new THREE.Color(1, 1, 1), .45); if (TW.rv.t < 0) TW.light.intensity = TW.lightK * (TW.hidden ? .3 : .55); }
  twRevealTick(dt); }
// (881) THE REVEAL -- a fast MATERIALIZE when the wheel lands (his: "like opening a Rocket League crate ... it MUST BE QUICK"): her pod FLASHES (TW.rv.flash s:
// the ring + tube light up, a quiet rising charge), then an overhead EMITTER (her pod's top ring, lit) drives a SCAN PLANE up her body (TW.rv.scan s, eased):
// below it she exists, above it nothing -- a glowing scan ring at the plane, two thin laser arms orbiting from the emitter down to it -- then a flash at her
// head + a clang (TW.rv.end s); the dance has been playing underneath the whole time. One clipping plane (TW.clip) on her materials, set when she first
// appears (parked far away), so nothing recompiles at the reveal. A new turn cancels it. Perf LOOK: TITLE REVEAL ON / OFF (santa.treveal)
function twClipModel() { const g = TGA.gun; if (g && !g.userData.twClip) { g.userData.twClip = 1; g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && !m.clippingPlanes) m.clippingPlanes = [TW.clip]; }); } /* her holstered gun builds with her */
  if (!model || model.userData.twClip) return; model.userData.twClip = 1; model.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && !m.clippingPlanes) { m.clippingPlanes = [TW.clip]; } }); }
function twRevealFx() { if (TW.rv.fx) return TW.rv.fx; const g = new THREE.Group(); g.visible = false; tScn().add(g);
  const addM = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // (907) the scan edge: a soft ring (a radial-falloff band, not a glow ball) + its bright core line
  const bandT = twCanvas(256, 8, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.72, 'rgba(255,255,255,.12)'); gr.addColorStop(.93, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const band = new THREE.Mesh(new THREE.RingGeometry(.02, .46, 64, 1).rotateX(-Math.PI / 2), addM(new THREE.Color(.7, 2.6, 3))); { const uv = band.geometry.attributes.uv, pos = band.geometry.attributes.position; for (let k = 0; k < uv.count; k++) { const r = Math.hypot(pos.getX(k), pos.getZ(k)) / .46; uv.setXY(k, r, .5); } } band.material.map = bandT;
  const core = new THREE.Mesh(new THREE.TorusGeometry(.43, .004, 4, 96).rotateX(Math.PI / 2), addM(new THREE.Color(2.5, 3.2, 3.4)));
  // the laser threads: a hot core in a soft sheath, from four emitter nodes on the head
  const beams = [0, 1, 2, 3].map(k => { const b = new THREE.Group(), c1 = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 1, 5).translate(0, -.5, 0), addM(new THREE.Color(3, 2.6, 3))), c2 = new THREE.Mesh(new THREE.CylinderGeometry(.014, .006, 1, 6, 1, true).translate(0, -.5, 0), addM(new THREE.Color(1.2, .35, 1.4))); c2.material.opacity = .45; b.add(c1, c2); return b; });
  const nodes = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), addM(new THREE.Color(3, 3, 3))));
  // SPARKS off the edge: 90 points, born on the ring, flung outward + up, falling
  const NS = 90, sp = new Float32Array(NS * 3), sv = new Float32Array(NS * 3), sl = new Float32Array(NS); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const dot = twCanvas(32, 32, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: .035, map: dot, color: new THREE.Color(2.2, 2, 3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sparks.frustumCulled = false;
  // the start: a thin column of light; the end: a ring burst at her head
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.2, 16, 1, true).translate(0, 1.1, 0), addM(new THREE.Color(1.6, 2.6, 3))), burst = new THREE.Mesh(new THREE.RingGeometry(.3, .34, 64).rotateX(-Math.PI / 2), addM(new THREE.Color(2.6, 3, 3.2)));
  g.add(band, core, sparks, col, burst, ...beams, ...nodes);
  return TW.rv.fx = { g, band, core, beams, nodes, sparks, sp, sv, sl, NS, col, burst }; }
function twRevealEnd() { const R = TW.rv; R.t = -1; TW.clip.constant = 1e5; if (R.fx) R.fx.g.visible = false; }
function twRevealTick(dt) { const R = TW.rv; if (!R.on) { if (R.t >= 0) twRevealEnd(); R.pend = false; return; } twClipModel();
  if (TSW.n > 0 && model) { tswPatch(model); if (R.pend && !HVSW.quick && model.visible && tRec() && model === tRec().scene) { twRevealEnd(); if (tswForm(tRec())) { R.pend = false; return; } } } /* (917) the SWARM forms her instead of the scan */
  if (R.pend && R.t >= 0 && R.model === model) R.pend = false; /* already building this one */
  if (R.pend && model && model.visible && tRec() && model === tRec().scene) { R.pend = false; R.t = 0; R.model = model; R.wall = performance.now(); const rec = tRec();
    if (!rec.twH) { let h = null; model.traverse(o => { if (!h && o.isBone && /Head$/.test(o.name)) h = o; }); tAnc().updateMatrixWorld(true); rec.twH = h ? h.getWorldPosition(new THREE.Vector3()).y - tAnc().getWorldPosition(new THREE.Vector3()).y + .22 : 1.75; }
    R.h = rec.twH; try { sfxSet('plasma', .22, 1.55, 1.7); } catch (e) {} }
  if (R.t >= 0 && (R.model !== model || performance.now() - (R.wall || 0) > 1500 * (TGA.slow || 1) * Math.max(1, (R.scan + R.flash + R.end) / 1))) { twRevealEnd(); return; } /* (909) the plane ALWAYS resets: a hero swap, or 1.5 s of wall clock (slow frames no longer leave her clipped) */
  if (R.t < 0) return; R.t += dt; const F = twRevealFx(), T = R.flash + R.scan + R.end, u = R.t, base = tAnc().getWorldPosition(new THREE.Vector3());
  const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  let y; if (u < R.flash) y = -.05; else y = -.05 + (R.h + .1) * sm((u - R.flash) / R.scan); TW.clip.constant = base.y + y; // keep y <= the plane
  F.g.visible = true; F.g.position.set(base.x, base.y, base.z); const scanOn = u >= R.flash && u < R.flash + R.scan, t = performance.now() / 1000, top = 2.0;
  F.band.position.y = F.core.position.y = y; F.band.visible = F.core.visible = scanOn; F.core.scale.setScalar(.97 + .05 * Math.sin(u * 50));
  F.beams.forEach((b, i) => { b.visible = scanOn; F.nodes[i].visible = scanOn; const a = t * 9 * (i % 2 ? -1 : 1) + i * 1.571, aa = a + 1.6 * (i % 2 ? -1 : 1); let from = new THREE.Vector3(Math.sin(a) * .5, top, Math.cos(a) * .5), to = new THREE.Vector3(Math.sin(aa) * .42, y, Math.cos(aa) * .42);
    if (TW.mode === 'PRINTER' && TW.pr) { if (i >= TW.pr.nz.length) { b.visible = F.nodes[i].visible = false; return; } from = TW.pr.nz[i].clone().sub(base); to = TW.pr.edge[i].clone().sub(base); F.nodes[i].visible = false; } /* (912) the print heads' sinter lines */
    F.nodes[i].position.copy(from); b.position.copy(from); b.scale.set(1, from.distanceTo(to), 1); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize()); });
  { const P = F.sp, V = F.sv, L = F.sl; for (let k = 0; k < F.NS; k++) { if (L[k] <= 0 && scanOn && Math.random() < .35) { const a = Math.random() * 6.283; P[k * 3] = Math.sin(a) * .43; P[k * 3 + 1] = y; P[k * 3 + 2] = Math.cos(a) * .43; V[k * 3] = Math.sin(a) * (.4 + Math.random() * .8); V[k * 3 + 1] = .3 + Math.random() * 1.1; V[k * 3 + 2] = Math.cos(a) * (.4 + Math.random() * .8); L[k] = .25 + Math.random() * .35; }
      if (L[k] > 0) { L[k] -= dt; V[k * 3 + 1] -= 4 * dt; P[k * 3] += V[k * 3] * dt; P[k * 3 + 1] += V[k * 3 + 1] * dt; P[k * 3 + 2] += V[k * 3 + 2] * dt; } else P[k * 3 + 1] = -99; }
    F.sparks.geometry.attributes.position.needsUpdate = true; F.sparks.visible = u < R.flash + R.scan + .4; }
  const c0 = u < R.flash ? 1 - u / R.flash : 0; F.col.visible = c0 > 0; F.col.material.opacity = c0 * .7; F.col.scale.set(1 + (1 - c0) * 3, 1, 1 + (1 - c0) * 3);
  const e0 = u > R.flash + R.scan ? (u - R.flash - R.scan) / R.end : -1; F.burst.visible = e0 >= 0 && e0 < 1; F.burst.position.y = R.h - .05; F.burst.scale.setScalar(1 + e0 * 2.5); F.burst.material.opacity = 1 - Math.max(0, e0);
  if (TW.light) TW.light.intensity = TW.lightK * (1 + (scanOn ? 2.5 : 0) + 3 * c0);
  if (TW.frontPod) { const P = TW.frontPod, k = u < R.flash ? 1 - u / R.flash : scanOn ? .35 : 0; P.ringM.color.copy(P.col).multiplyScalar(2.2 + 3 * k); P.capM.opacity = Math.max(P.capM.opacity, scanOn ? .9 : k); }
  if (!R.clang && u >= R.flash + R.scan) { R.clang = 1; tsfx('seal'); }
  if (u >= T) { R.clang = 0; twRevealEnd(); if (TW.frontPod) TW.frontPod.ringM.color.copy(TW.frontPod.col).multiplyScalar(2.2); } }
// ---- (917 + 927, his: "the hero FORMED FROM PARTICLES" -> on 925: "THIS frame [the half-dissolved one, cyan edges] is what I was envisioning -- like Cinema 4D's
// VOLUME BUILDER: voxel based, forms built by fields with falloffs + noise, in a noisy ground-up way, cubes of various sizes ... the particles quickly form, then
// something SOLIDIFIES them, buttons them up from a line, from the ground up -- a weird quantum solidifier. The swarm can be brief. The exit: poof back into
// particles / burn up in pink + blue smoke, quick") THE VOXEL BUILD. Three beats, ~2.3 s, most of it in the voxel look:
//  1 STREAMS (~.5 s): voxel cubes pour in on spiral ribbons from the drum + the print nozzles and lock onto her skinned surface (live dance pose), in her albedo colours.
//  2 THE FIELD (the long beat): her own mesh is BUILT by a voxel field -- a world-space grid of cells (two sizes: 6 cm + 2.6 cm), each with a noise value + a
//    ground-up falloff; a cell exists once the field's threshold passes it. Built cells are her texture in an ENERGY state: a cyan voxel grid on them, hot edges at
//    the build front, the locked cubes fading as their cells fill.
//  3 THE SOLIDIFIER (~1 s): a bright line sweeps up from the floor; below it she is MATTER (her normal shading, every cell filled); the chime when it tops her head.
// EXIT on a swipe (~.5 s): she drops into the energy state and her cells vanish top-down while voxels burst off her surface + pink and blue SMOKE puffs billow and
// fade. One shader patch on her materials (uniforms shared, off = one branch), one InstancedMesh of cubes, one Points cloud of smoke; nothing runs when idle.
// Perf LOOK: TITLE SWARM OFF (the old scan) / 2500 / 4000 / 6000 / 8000 (the cube count); TSW.slow = a debug slow-motion
const TSW = { n: (() => { try { const v = localStorage.getItem('santa.tswarm'); if (v !== null) return +v || 0; } catch (e) {} return matchMedia('(pointer: coarse)').matches ? 4000 : 6000; })(), CAP: 8000,
  mesh: null, mode: 'off', t: 0, On: { value: 0 }, D: { value: 1 }, S: { value: -1e4 }, E: { value: new THREE.Color(0, 2, 2.4) }, B: { value: new THREE.Vector3() }, rec: null, chimed: false, snd: null, lockN: 0, tickT: 0, outM: null,
  T: { gather: .42, org: .58, lock: .72, b0: .3, b1: 1.7, s0: 1.45, s1: 2.35, end: 2.5, out: .5, outEnd: 1.4 }, front: 0, smoke: null,
  style: (() => { try { return localStorage.getItem('santa.tbuild') === 'SWARM' ? 'SWARM' : 'FIELD'; } catch (e) { return 'FIELD'; } })(), M: { value: 1 },
  F: { b0: .05, b1: 1.65, s0: 1.45, s1: 2.25, end: 2.4, lineD: .4, out0: .22, out1: .95, outEnd: 1.2 }, NA: matchMedia('(pointer: coarse)').matches ? 500 : 900 };
// (932, his on 930: NO smoke plumes, NO big random-coloured blocks flying fast; YES the blue LASER GRID over her, cells forming, the bottom-to-top SOLIDIFIER, the 921
// cyan-edged noisy dissolve with her texture in patches; particles only as SMALL slow accents gathering where limbs are about to form; and it was HEAVY + hitching)
// TSW.style FIELD (the default): no swarm. Her mesh dissolves IN through a fine noise + cell field (921's look: cyan edges, her texture in patches) with a thin cyan
// laser grid on the built parts; little globes of fine bits (TSW.NA tiny cubes) drift slowly in round each limb just before it forms + shrink away; then the
// solidifier line sweeps up from the floor into matter. EXIT = the reverse: the line comes DOWN (matter -> laser grid), then the cells dissolve away top-down,
// a few fine bits lifting off. Cheap: the shader branch only while it runs, ~500 tiny cubes (only their own skin points read). SWARM = the 930 build
function tswPatchMat(m) { if (!m || m.userData.tsw || m.isShaderMaterial || m.isRawShaderMaterial) return; m.userData.tsw = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey && m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, { uTswM: TSW.M, uTswOn: TSW.On, uTswD: TSW.D, uTswS: TSW.S, uTswE: TSW.E, uTswB: TSW.B });
    sh.vertexShader = 'varying vec3 vTswP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vTswP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uTswOn, uTswD, uTswS, uTswM; uniform vec3 uTswE, uTswB; varying vec3 vTswP;\nfloat tswH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat tswN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(tswH(i), tswH(i + vec3(1, 0, 0)), f.x), mix(tswH(i + vec3(0, 1, 0)), tswH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(tswH(i + vec3(0, 0, 1)), tswH(i + vec3(1, 0, 1)), f.x), mix(tswH(i + vec3(0, 1, 1)), tswH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n' +
      sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
 float tswK = 0., tswEn = 0., tswLn = 0.;
 if (uTswOn > .5) { vec3 q = vTswP - uTswB; vec3 c1 = floor(q * 11.); float h1 = tswH(c1); bool sm = h1 > .6; float cs = sm ? 30. : 11.; float tn = sm ? tswH(floor(q * 30.) + 7.1) : h1;
   tn = .62 * tn + .38 * clamp(q.y / 1.85, 0., 1.); vec3 f = fract(q * cs), e3 = min(f, 1. - f); float ed = min(e3.x, min(e3.y, e3.z));
   if (uTswM > .5) { float vn = .65 * tswN(q * 24.) + .35 * tswN(q * 63.); tn = .44 * vn + .18 * h1 + .38 * clamp(q.y / 1.85, 0., 1.); vec3 g = fract(q * 14.), g3 = min(g, 1. - g); ed = min(g3.x, min(g3.y, g3.z)) * 2.4; }
   if (vTswP.y > uTswS) { if (tn > uTswD) discard; tswEn = 1.; tswK = uTswM > .5 ? (1. - smoothstep(.02, .07, ed)) * .55 + (1. - smoothstep(0., .045, uTswD - tn)) * 1.6 : (1. - smoothstep(.015, .055, ed)) * .45 + (1. - smoothstep(0., .06, uTswD - tn)) * 1.3; }
   tswLn = 1. - smoothstep(0., .03, abs(vTswP.y - uTswS)); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uTswE * (tswK * 1.5 + tswEn * .05) + (uTswE * .6 + vec3(.6)) * tswLn * 3.;'); };
  m.customProgramCacheKey = () => (pk ? pk() : '') + '|tsw3'; m.needsUpdate = true; }
function tswPatch(o) { if (!o || o.userData.tswP) return; o.userData.tswP = 1; o.traverse(c => { if (c.isMesh) for (const m of [].concat(c.material)) tswPatchMat(m); }); }
function tswEnsure() { if (TSW.mesh) return TSW.mesh; const N = TSW.CAP, g = new THREE.BoxGeometry(1, 1, 1);
  const P = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), A = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); for (const a of [P, C, A]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iP', P); g.setAttribute('iC', C); g.setAttribute('iA', A);
  const m = new THREE.MeshStandardMaterial({ roughness: .42, metalness: .25 }), uE = { value: .35 }; m.onBeforeCompile = sh => { sh.uniforms.uEmi = uE;
    const rot = 'float tc = cos(iA), ts = sin(iA); mat2 tr = mat2(tc, -ts, ts, tc);';
    sh.vertexShader = 'attribute vec4 iP; attribute vec3 iC; attribute float iA; varying vec3 vTc;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); { ' + rot + ' objectNormal.xz = tr * objectNormal.xz; objectNormal.yz = tr * objectNormal.yz; }')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); { ' + rot + ' transformed.xz = tr * transformed.xz; transformed.yz = tr * transformed.yz; } transformed = transformed * iP.w + iP.xyz; vTc = iC;');
    sh.fragmentShader = 'uniform float uEmi; varying vec3 vTc;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vTc;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vTc * uEmi;'); };
  m.customProgramCacheKey = () => 'tswcube';
  const mesh = new THREE.InstancedMesh(g, m, N); mesh.count = 0; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.tkeep = 1; mesh.castShadow = false; tScn().add(mesh); TSW.mesh = mesh; TSW.uE = uE;
  const f = n => new Float32Array(n); Object.assign(TSW, { P, C, A, p: f(N * 3), v: f(N * 3), c: f(N * 3), c0: f(N * 3), sz: f(N), ar: f(N), ms: f(N), dl: f(N), ld: new Uint8Array(N), lk: new Uint8Array(N), ang: f(N), spin: f(N), tg: f(N * 3), rel: f(N), s0: f(N * 3), own: new Uint8Array(N), ph: f(N) });
  for (let i = 0; i < N; i++) { TSW.ar[i] = 5 + Math.random() * 7; TSW.ms[i] = 2.4 + Math.random() * 2.2; TSW.ld[i] = i & 3; TSW.ang[i] = Math.random() * 6.283; TSW.spin[i] = (Math.random() - .5) * 14; TSW.sz[i] = .013 + Math.pow(Math.random(), 3) * .05; /* (927) cubes of various sizes: mostly small, a few chunky */ TSW.ph[i] = Math.random() * 6.283; }
  return mesh; }
// her surface points: area-weighted triangles (raw geometry x a per-mesh scale measured through the skinning) snapped to their biggest-weight vertex; colour from the albedo
function tswPrep(rec) { const T = []; rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.map && m.map.image && m.map.userData.tswPix === undefined && !T.includes(m.map)) T.push(m.map); }); /* (938) the albedo reads off the main thread's hot path: createImageBitmap shrinks each map to 128 px asynchronously first */
  return Promise.all(T.map(t => (typeof createImageBitmap === 'function' ? createImageBitmap(t.image, { resizeWidth: 128, resizeHeight: 128 }) : Promise.reject()).then(bm => { try { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0); t.userData.tswPix = g.getImageData(0, 0, 128, 128).data; } catch (e) { t.userData.tswPix = null; } try { bm.close(); } catch (e) {} }).catch(() => {}))); }
function tswTexPix(t) { if (!t || !t.image) return null; if (t.userData.tswPix !== undefined) return t.userData.tswPix; let px = null; try { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, 128, 128); px = g.getImageData(0, 0, 128, 128).data; } catch (e) { px = null; } t.userData.tswPix = px; return px; }
function tswSample(rec) { if (rec.tsw) return rec.tsw; const N = TSW.CAP, M = [], tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(); let tot = 0; rec.scene.updateMatrixWorld(true);
  rec.scene.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.isInstancedMesh) return; const m0 = [].concat(o.material)[0]; if (!m0 || (m0.isMeshBasicMaterial && !m0.map) || m0.depthTest === false || m0.colorWrite === false || m0.transparent && m0.opacity < .5) return; /* her real skin only: not the x-ray ghost / glow shells */ let vis = true; for (let q = o; q && q !== rec.scene; q = q.parent) if (!q.visible) vis = false; if (!vis) return;
    const g = o.geometry, pos = g.attributes.position, idx = g.index, nT = Math.floor((idx ? idx.count : pos.count) / 3); if (!nT) return;
    let sc = 0, ns = 0; for (let k = 0; k < 12; k++) { const a = Math.floor(Math.random() * pos.count), b = Math.floor(Math.random() * pos.count); const r = tmp.fromBufferAttribute(pos, a).distanceTo(tmp2.fromBufferAttribute(pos, b)); if (r < 1e-6) continue; o.getVertexPosition(a, tmp); o.getVertexPosition(b, tmp2); tmp.applyMatrix4(o.matrixWorld); tmp2.applyMatrix4(o.matrixWorld); const w = tmp.distanceTo(tmp2); const r2 = (() => { const A = new THREE.Vector3().fromBufferAttribute(pos, a), B = new THREE.Vector3().fromBufferAttribute(pos, b); return A.distanceTo(B); })(); sc += w / r2; ns++; }
    sc = ns ? sc / ns : 1; const cum = new Float32Array(nT), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); let s = 0;
    for (let t = 0; t < nT; t++) { const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2; A.fromBufferAttribute(pos, i0); B.fromBufferAttribute(pos, i1); C.fromBufferAttribute(pos, i2); s += B.sub(A).cross(C.sub(A)).length() * .5 * sc * sc; cum[t] = s; }
    M.push({ o, cum, area: s, idx, mat: [].concat(o.material)[0] }); tot += s; });
  if (!M.length || tot <= 0) return null; const mi = new Uint8Array(N), vi = new Uint32Array(N), col = new Float32Array(N * 3), cc = new THREE.Color();
  for (let i = 0; i < N; i++) { let r = Math.random() * tot, k = 0; while (k < M.length - 1 && r > M[k].area) { r -= M[k].area; k++; } const m = M[k], cum = m.cum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (cum[md] < r) lo = md + 1; else hi = md; }
    let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const bar = [1 - u - w, u, w], j = bar[0] >= bar[1] && bar[0] >= bar[2] ? 0 : bar[1] >= bar[2] ? 1 : 2; const v = m.idx ? m.idx.getX(lo * 3 + j) : lo * 3 + j; mi[i] = k; vi[i] = v;
    const mat = m.mat || {}, uv = m.o.geometry.attributes.uv, px = uv && mat.map ? tswTexPix(mat.map) : null; cc.set(1, 1, 1);
    if (px) { let x = uv.getX(v), y = uv.getY(v); x = x - Math.floor(x); y = y - Math.floor(y); if (mat.map.flipY) y = 1 - y; const o4 = (Math.min(127, Math.floor(y * 128)) * 128 + Math.min(127, Math.floor(x * 128))) * 4; cc.setRGB(px[o4] / 255, px[o4 + 1] / 255, px[o4 + 2] / 255, THREE.SRGBColorSpace); }
    if (mat.color) cc.multiply(mat.color); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; }
  return rec.tsw = { M, mi, vi, col }; }
function tswTargets(S, n, out) { const v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const m = S.M[S.mi[i]].o; m.getVertexPosition(S.vi[i], v); v.applyMatrix4(m.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; } }
// FORM: from the live swarm if there is one (it re-streams from where it is), else poured from the drum + the nozzles
function tswForm(rec) { if (TSW.style === 'FIELD') return tswFieldForm(rec); const S = tswSample(rec); if (!S) return false; TSW.M.value = 0; tswEnsure(); const n = Math.min(TSW.n, TSW.CAP), base = tAnc().getWorldPosition(new THREE.Vector3()); tswPatch(rec.scene); tswPatch(TGA.gun);
  if (TSW.outM && TSW.outM !== rec.scene) TSW.outM.visible = false; TSW.outM = null;
  const fresh = TSW.mode !== 'out', p = TSW.p, v = TSW.v; TSW.c0.set(TSW.c); tswTargets(S, n, TSW.tg); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, TSW.tg[i * 3 + 1]); y1 = Math.max(y1, TSW.tg[i * 3 + 1]); }
  const SRC = tswSrc(base); for (let i = 0; i < n; i++) { const i3 = i * 3, hf = (TSW.tg[i3 + 1] - y0) / Math.max(.1, y1 - y0); TSW.dl[i] = hf * .08 + Math.random() * .07; TSW.lk[i] = 0; TSW.own[i] = fresh || i >= TSW.nLive ? 0 : 1; TSW.s0[i3] = p[i3]; TSW.s0[i3 + 1] = p[i3 + 1]; TSW.s0[i3 + 2] = p[i3 + 2];
    if (!TSW.own[i]) { const q = SRC[i % 5]; p[i3] = q.x; p[i3 + 1] = q.y; p[i3 + 2] = q.z; v[i3] = v[i3 + 1] = v[i3 + 2] = 0; TSW.c0[i3] = S.col[i3] * .4; TSW.c0[i3 + 1] = S.col[i3 + 1] * .4; TSW.c0[i3 + 2] = S.col[i3 + 2] * .4; } TSW.rel[i] = 1; }
  tswShadow(rec.scene, false); TSW.sc = clamp(Math.sqrt(4000 / n), .75, 1.35); TSW.mode = 'form'; TSW.t = 0; TSW.rec = rec; TSW.S_ = S; TSW.nLive = n; TSW.y0 = y0; TSW.y1 = y1; TSW.chimed = false; TSW.swept = false;
  TSW.On.value = 1; TSW.D.value = 0; TSW.S.value = y0 - .1; TSW.B.value.copy(base); TSW.E.value.copy(new THREE.Color(TW.col[rec.def.id] || '#36f4ff')).multiplyScalar(1.6); TSW.mesh.visible = true; TSW.mesh.count = n; return true; }
// EXIT: she goes to energy, her cells vanish top-down; voxels burst off her surface + pink / blue smoke
function tswOut() { if (!TSW.n || !model || !tposeOn()) return false; if (TSW.style === 'FIELD') return tswFieldOut(); const rec = tRec(); if (!rec || rec.scene !== model) return false; const S = tswSample(rec); if (!S) return false; TSW.M.value = 0; tswEnsure(); tswPatch(model); const n = Math.min(TSW.n, TSW.CAP), base = tAnc().getWorldPosition(new THREE.Vector3());
  const wasForm = TSW.mode === 'form'; tswTargets(S, n, TSW.tg); if (!wasForm) TSW.p.set(TSW.tg.subarray(0, n * 3)); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, TSW.tg[i * 3 + 1]); y1 = Math.max(y1, TSW.tg[i * 3 + 1]); }
  for (let i = 0; i < n; i++) { const i3 = i * 3, hf = (TSW.tg[i3 + 1] - y0) / Math.max(.1, y1 - y0), dx = TSW.tg[i3] - base.x, dz = TSW.tg[i3 + 2] - base.z, r = Math.hypot(dx, dz) || 1, k = .35 + Math.random() * 1.1;
    TSW.v[i3] = dx / r * k + (Math.random() - .5) * 1.2; TSW.v[i3 + 1] = .2 + Math.random() * .7; TSW.v[i3 + 2] = dz / r * k + (Math.random() - .5) * 1.2; TSW.dl[i] = (1 - hf) * .32 + Math.random() * .05; TSW.lk[i] = 0; TSW.own[i] = 1;
    TSW.c[i3] = S.col[i3]; TSW.c[i3 + 1] = S.col[i3 + 1]; TSW.c[i3 + 2] = S.col[i3 + 2]; TSW.rel[i] = 0; }
  tswSmokeBurst(rec, S, base, y0, y1); TSW.sc = clamp(Math.sqrt(4000 / n), .75, 1.35); TSW.mode = 'out'; TSW.t = 0; TSW.nLive = n; TSW.rec = rec; TSW.S_ = S; TSW.y0 = y0; TSW.y1 = y1; TSW.outM = model; tswShadow(model, false);
  TSW.On.value = 1; TSW.D.value = 1; TSW.S.value = -1e4; TSW.B.value.copy(base); TSW.E.value.copy(new THREE.Color(TW.col[rec.def.id] || '#36f4ff')).multiplyScalar(1.6); TSW.mesh.visible = true; TSW.mesh.count = n; tswSnd('crackle'); return true; }
function tswEnd() { if (TSW.outM) { if (TSW.outM !== model || TW.hidden) TSW.outM.visible = false; tswShadow(TSW.outM, true); TSW.outM = null; } TSW.mode = 'off'; TSW.On.value = 0; TSW.D.value = 1; TSW.S.value = -1e4; if (TSW.mesh) TSW.mesh.visible = false; if (TSW.rec) tswShadow(TSW.rec.scene, true); }
// (pass 2) no shadow before she is solid: her meshes stop casting while the swarm forms, restored at the fuse
function tswShadow(o, on) { if (!o) return; o.traverse(c => { if (!c.isMesh) return; if (!on) { if (c.userData.tswCS === undefined) c.userData.tswCS = c.castShadow; c.castShadow = false; } else if (c.userData.tswCS !== undefined) { c.castShadow = c.userData.tswCS; delete c.userData.tswCS; } }); if (TGA.gun) TGA.gun.visible = TGA.gun.visible; }
// (pass 2) the STREAM SOURCES: the drum's top (streams 0, 1) + the three print nozzles on the gantry (2-4); off-screen points when the gantry is folded away
function tswSrc(base) { const P = TW.pr, out = []; const off = [[-2.6, 2.4, -1.2], [2.6, 2.2, -1], [-1.8, 3, -2.2], [2, 3, -2], [0, 3.4, -2.6]];
  for (let j = 0; j < 5; j++) { let q = null; if (P && j < 2 && P.drum) q = P.drum.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .85 * P.drum.scale.y, 0)); else if (P && !P.fold && P.nz[j - 2] && P.nz[j - 2].lengthSq() > 0) q = P.nz[j - 2].clone();
    out.push(q || base.clone().add(new THREE.Vector3(...off[j]))); } return out; }
function tswTick(dt) { if (TPOSE.ext) tHost(); tswSmokeTick(Math.min(dt, .04) / (TSW.slow || 1)); if (TSW.mode === 'fin' || TSW.mode === 'fout') return tswFieldTick(dt); if (TSW.mode === 'off' || !TSW.mesh) { tswBed(0, 0, dt); return; } if (!tposeOn()) { tswEnd(); return; } dt = Math.min(dt, .04) / (TSW.slow || 1); /* TSW.slow: a debug slow-motion */
  if (TSW.mode === 'form' && model !== TSW.rec.scene) { tswEnd(); return; }
  TSW.t += dt; const T = TSW.T, t = TSW.t, n = TSW.nLive, p = TSW.p, v = TSW.v, c = TSW.c, c0 = TSW.c0, tg = TSW.tg, base = tAnc().getWorldPosition(_tgcX).clone(), now = performance.now() / 1000, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const form = TSW.mode === 'form', S = TSW.S_, y0 = TSW.y0, y1 = TSW.y1; tswTargets(S, n, tg); const SRC = form ? tswSrc(base) : null; TSW.B.value.copy(base);
  // the field + the solidifier
  let D, SL; if (form) { D = sm(T.b0, T.b1, t) * 1.03; SL = y0 - .1 + (y1 - y0 + .3) * sm(T.s0, T.s1, t); TSW.front = Math.min(y1, Math.max(y0, t < T.s0 ? y0 + (y1 - y0) * Math.min(1, D) : SL)); }
  else { D = 1.03 - sm(0, T.out, t) * 1.06; SL = -1e4; if (TSW.outM && t > T.out + .03) TSW.outM.visible = false; }
  TSW.D.value = D; TSW.S.value = SL;
  const fk = 2.1, ft = now * .8; let spd = 0, locks = 0;
  for (let i = 0; i < n; i++) { const i3 = i * 3; let px = p[i3], py = p[i3 + 1], pz = p[i3 + 2], vx = v[i3], vy = v[i3 + 1], vz = v[i3 + 2]; const u = t - TSW.dl[i], tx = tg[i3], ty = tg[i3 + 1], tz = tg[i3 + 2];
    const fx = Math.sin(fk * pz + ft) + Math.cos(fk * py - ft * .7), fy = Math.sin(fk * px + ft * 1.3) + Math.cos(fk * pz), fz = Math.sin(fk * py + ft * .9) + Math.cos(fk * px); /* the ABC curl flow */
    if (!form) { if (u < 0) { p[i3] = tx; p[i3 + 1] = ty; p[i3 + 2] = tz; continue; } const dr = Math.exp(-2.4 * dt); vx = vx * dr + fx * 1.4 * dt; vy = vy * dr + (fy * .8 + .9) * dt; vz = vz * dr + fz * 1.4 * dt; /* the burst: drag, the curl, a lift (it burns up) */
      p[i3] = px + vx * dt; p[i3 + 1] = py + vy * dt; p[i3 + 2] = pz + vz * dt; v[i3] = vx; v[i3 + 1] = vy; v[i3 + 2] = vz; TSW.rel[i] = Math.min(1, TSW.rel[i] + dt * 8); continue; }
    if (TSW.lk[i]) { p[i3] = tx; p[i3 + 1] = ty; p[i3 + 2] = tz; continue; }
    let gx, gy, gz, flowW = 0, ms = TSW.ms[i], slow = .3, gain = TSW.ar[i];
    if (u < T.gather) { /* STREAMS: a clockwise spiral ribbon from its source to its shell entry at its own height, a small tube offset spinning round it */
      const j = i % 5, e = sm(0, 1, Math.max(0, u) / T.gather), sx = TSW.own[i] ? TSW.s0[i3] : SRC[j].x, sy = TSW.own[i] ? TSW.s0[i3 + 1] : SRC[j].y, sz = TSW.own[i] ? TSW.s0[i3 + 2] : SRC[j].z;
      const ax = sx - base.x, az = sz - base.z, r0 = Math.hypot(ax, az), th0 = Math.atan2(az, ax), thE = Math.atan2(tz - base.z, tx - base.x) + 1.6 * (1 + (i & 1)); let dth = (thE - th0) % 6.283; if (dth > 0) dth -= 6.283; dth -= (j & 1) * 6.283;
      const th = th0 + dth * e, r = r0 + (.55 - r0) * e, tr = .06 * (1 - .6 * e) * (.4 + (TSW.ph[i] % 1)), pa = TSW.ph[i] + now * 4; gx = base.x + Math.cos(th) * (r + Math.cos(pa) * tr); gy = sy + (ty - sy) * e + Math.sin(Math.PI * e) * .25 + Math.sin(pa) * tr; gz = base.z + Math.sin(th) * (r + Math.cos(pa) * tr);
      if (u <= 0 && !TSW.own[i]) { p[i3] = gx; p[i3 + 1] = gy; p[i3 + 2] = gz; continue; } flowW = .25; ms = 9; slow = .1; gain *= 2.2; }
    else if (u < T.org) { const k = sm(T.gather, T.org, u), tdx = tx - base.x, tdz = tz - base.z, ta = Math.atan2(tdz, tdx) + (1 - k) * 1.6 * (1 + (i & 1)), tr = Math.hypot(tdx, tdz) * k + .55 * (1 - k); gx = base.x + Math.cos(ta) * tr; gy = ty; gz = base.z + Math.sin(ta) * tr; ms = 8; slow = .12; gain *= 2.4; }
    else { gx = tx; gy = ty; gz = tz; ms = 8; slow = .1; gain *= 3; const ex = tx - px, ey = ty - py, ez = tz - pz; if (ex * ex + ey * ey + ez * ez < .0004 || u > T.lock) { TSW.lk[i] = 1; locks++; p[i3] = tx; p[i3 + 1] = ty; p[i3 + 2] = tz; continue; } }
    let ex = gx - px, ey = gy - py, ez = gz - pz; const d = Math.hypot(ex, ey, ez) || 1, sp = ms * Math.min(1, d / slow); ex = ex / d * sp; ey = ey / d * sp; ez = ez / d * sp;
    vx += ((ex - vx) * gain + fx * flowW) * dt; vy += ((ey - vy) * gain + fy * flowW * .6) * dt; vz += ((ez - vz) * gain + fz * flowW) * dt;
    px += vx * dt; py += vy * dt; pz += vz * dt; p[i3] = px; p[i3 + 1] = py; p[i3 + 2] = pz; v[i3] = vx; v[i3 + 1] = vy; v[i3 + 2] = vz; spd += Math.abs(vx) + Math.abs(vy) + Math.abs(vz); }
  // the instances: the cubes of various sizes; on her they go as their cells build (and all of them under the solidifier); the burst ones shrink + burn out
  const P = TSW.P.array, C = TSW.C.array, A = TSW.A.array, sc = TSW.sc || 1;
  for (let i = 0; i < n; i++) { const i3 = i * 3, i4 = i * 4, u = t - TSW.dl[i], rd = TSW.ph[i] % 1; let s = TSW.sz[i] * sc;
    if (form) { const cm = sm(0, T.org, u); c[i3] = c0[i3] + (S.col[i3] - c0[i3]) * cm; c[i3 + 1] = c0[i3 + 1] + (S.col[i3 + 1] - c0[i3 + 1]) * cm; c[i3 + 2] = c0[i3 + 2] + (S.col[i3 + 2] - c0[i3 + 2]) * cm;
      if (u < 0 && !TSW.own[i]) s *= .3; s *= 1 - sm(rd * .9, rd * .9 + .14, D); s *= sm(SL - .01, SL + .05, p[i3 + 1]); A[i] = TSW.lk[i] ? TSW.ang[i] : TSW.ang[i] + now * TSW.spin[i]; }
    else { s *= u < 0 ? 0 : (.6 + .4 * TSW.rel[i]) * (1 - sm(.15, .6, u)); A[i] = TSW.ang[i] + now * TSW.spin[i]; }
    P[i4] = p[i3]; P[i4 + 1] = p[i3 + 1]; P[i4 + 2] = p[i3 + 2]; P[i4 + 3] = s; C[i3] = c[i3]; C[i3 + 1] = c[i3 + 1]; C[i3 + 2] = c[i3 + 2]; }
  for (const a of [TSW.P, TSW.C, TSW.A]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  TSW.uE.value = form ? .3 + .6 * (1 - sm(0, T.lock, t)) : .9;
  if (form) { if (!TSW.swept && t >= T.s0) { TSW.swept = true; tswSnd('sweep'); } if (!TSW.chimed && t >= T.s1 - .06) { TSW.chimed = true; tswSnd('chime'); } TSW.lockN += locks; tswTicks(dt);
    if (t >= T.end) { tswEnd(); return; } tswBed(Math.min(1, spd / Math.max(1, n) / 4), 1 - sm(T.lock, T.lock + .4, t) * .7, dt); }
  else { if (t >= T.outEnd) { tswEnd(); return; } tswBed(.5, 1 - sm(.2, .8, t), dt); } }
// THE SMOKE (the exit): ~70 soft puffs, pink + blue, born top-down on her surface, rising + spreading, gone in ~1.3 s
function tswSmokeEnsure() { if (TSW.smoke) return TSW.smoke; const N = 80, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), sz = new Float32Array(N); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uH: { value: 800 } }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uH; varying vec4 vC; void main() { vC = aC; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = aS * uH * projectionMatrix[1][1] * .5 / max(.1, -mv.z); }',
    fragmentShader: 'varying vec4 vC; void main() { vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; if (r > 1.) discard; float a = (1. - r * r) * (.75 + .25 * sin(atan(q.y, q.x) * 5. + vC.r * 9.)); gl_FragColor = vec4(vC.rgb, a * vC.a); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.userData.tkeep = 1; pts.renderOrder = 2; tScn().add(pts);
  return TSW.smoke = { pts, N, pos, col, sz, v: new Float32Array(N * 3), age: new Float32Array(N).fill(9), life: new Float32Array(N).fill(1), s0: new Float32Array(N), s1: new Float32Array(N), rgb: new Float32Array(N * 3), live: false }; }
function tswSmokeBurst(rec, S, base, y0, y1) { const M = tswSmokeEnsure(), pk = [1, .23, .82], cy = [.21, .95, 1], vi = [.62, .45, 1]; for (let k = 0; k < M.N; k++) { const i = Math.floor(Math.random() * Math.min(TSW.n, TSW.CAP)), i3 = i * 3, hf = (TSW.tg[i3 + 1] - y0) / Math.max(.1, y1 - y0);
    M.pos[k * 3] = TSW.tg[i3]; M.pos[k * 3 + 1] = TSW.tg[i3 + 1]; M.pos[k * 3 + 2] = TSW.tg[i3 + 2]; const dx = TSW.tg[i3] - base.x, dz = TSW.tg[i3 + 2] - base.z, r = Math.hypot(dx, dz) || 1;
    M.v[k * 3] = dx / r * (.2 + Math.random() * .5); M.v[k * 3 + 1] = .25 + Math.random() * .5; M.v[k * 3 + 2] = dz / r * (.2 + Math.random() * .5); M.age[k] = -((1 - hf) * .3 + Math.random() * .08); M.life[k] = .8 + Math.random() * .6; M.s0[k] = .06 + Math.random() * .06; M.s1[k] = .45 + Math.random() * .4;
    const cc = k % 5 === 4 ? vi : k & 1 ? pk : cy; M.rgb.set(cc, k * 3); } M.live = true; M.pts.visible = true; }
function tswSmokeTick(dt) { const M = TSW.smoke; if (!M || !M.live) return; let any = false; M.pts.material.uniforms.uH.value = innerHeight * renderer.getPixelRatio();
  for (let k = 0; k < M.N; k++) { M.age[k] += dt; const a = M.age[k], L = M.life[k]; if (a < 0 || a > L) { M.col[k * 4 + 3] = 0; M.sz[k] = 0; if (a < 0) any = true; continue; } any = true; const u = a / L, dr = Math.exp(-1.6 * dt);
    M.v[k * 3] *= dr; M.v[k * 3 + 2] *= dr; M.v[k * 3 + 1] = M.v[k * 3 + 1] * dr + .35 * dt; for (let q = 0; q < 3; q++) M.pos[k * 3 + q] += M.v[k * 3 + q] * dt;
    M.sz[k] = M.s0[k] + (M.s1[k] - M.s0[k]) * (1 - (1 - u) * (1 - u)); const al = (u < .12 ? u / .12 : 1 - (u - .12) / .88) * .62; M.col[k * 4] = M.rgb[k * 3]; M.col[k * 4 + 1] = M.rgb[k * 3 + 1]; M.col[k * 4 + 2] = M.rgb[k * 3 + 2]; M.col[k * 4 + 3] = al; }
  const g = M.pts.geometry; g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = g.attributes.aS.needsUpdate = true; if (!any) { M.live = false; M.pts.visible = false; } }
// ---- (932) FIELD: the dissolve-in + laser grid + fine accent bits + the solidifier (see TSW above)
function tswFieldStart(rec, S, mode) { tswEnsure(); const na = Math.min(TSW.NA, TSW.CAP), base = tAnc().getWorldPosition(new THREE.Vector3()); tswTargets(S, na, TSW.tg); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < na; i++) { y0 = Math.min(y0, TSW.tg[i * 3 + 1]); y1 = Math.max(y1, TSW.tg[i * 3 + 1]); }
  const F = TSW.F, cy = new THREE.Color(TW.col[rec.def.id] || '#36f4ff');
  for (let i = 0; i < na; i++) { const i3 = i * 3, hf = (TSW.tg[i3 + 1] - y0) / Math.max(.1, y1 - y0), tn = .38 * hf + .31 + (Math.random() - .5) * .16; /* about when the field reaches its point */
    if (mode === 'fin') { let lo = 0, hi = 1; for (let it = 0; it < 10; it++) { const x = (lo + hi) / 2, dd = (.55 * (.5 - Math.sin(Math.asin(1 - 2 * x) / 3)) + .45 * x) * 1.03; if (dd < tn) lo = x; else hi = x; } const tr = F.b0 + (F.b1 - F.b0) * lo; /* when the field reaches it (the D curve inverted) */ TSW.dl[i] = tr - .5 + Math.random() * .1; TSW.rel[i] = .55 + Math.random() * .2; /* life */
      const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = .07 + Math.random() * .16, q = Math.sqrt(1 - z * z); TSW.s0[i3] = Math.cos(a) * q * r; TSW.s0[i3 + 1] = z * r * .7; TSW.s0[i3 + 2] = Math.sin(a) * q * r; } /* a little globe round the limb, drifting in */
    else { const tv = F.out0 + (F.out1 - F.out0) * clamp((1.03 - tn) / 1.06, 0, 1); TSW.dl[i] = tv - .03 + Math.random() * .06; TSW.rel[i] = .5 + Math.random() * .25;
      const dx = TSW.tg[i3] - base.x, dz = TSW.tg[i3 + 2] - base.z, r = Math.hypot(dx, dz) || 1, k = .05 + Math.random() * .12; TSW.s0[i3] = dx / r * k + (Math.random() - .5) * .05; TSW.s0[i3 + 1] = .12 + Math.random() * .22; TSW.s0[i3 + 2] = dz / r * k + (Math.random() - .5) * .05; } /* lifting off, slowly */
    const m = .45 + Math.random() * .25; TSW.c[i3] = S.col[i3] * (1 - m) + cy.r * m; TSW.c[i3 + 1] = S.col[i3 + 1] * (1 - m) + cy.g * m; TSW.c[i3 + 2] = S.col[i3 + 2] * (1 - m) + cy.b * m; TSW.sz[i] = .0045 + Math.pow(Math.random(), 2) * .007; TSW.lk[i] = 0; }
  TSW.mode = mode; TSW.t = 0; TSW.rec = rec; TSW.S_ = S; TSW.nLive = na; TSW.y0 = y0; TSW.y1 = y1; TSW.chimed = false; TSW.swept = false; TSW.M.value = 1; TSW.On.value = 1; TSW.B.value.copy(base); TSW.E.value.copy(cy).multiplyScalar(1.5);
  TSW.mesh.count = na; TSW.mesh.visible = true; TSW.uE.value = 1.1; tswShadow(rec.scene, false); }
function tswFieldForm(rec) { const S = tswSample(rec); if (!S) return false; tswPatch(rec.scene); tswPatch(TGA.gun); if (TSW.outM && TSW.outM !== rec.scene) TSW.outM.visible = false; TSW.outM = null;
  tswFieldStart(rec, S, 'fin'); TSW.D.value = 0; TSW.S.value = TSW.y0 - .1; tswSnd('rise'); return true; }
function tswFieldOut() { const rec = tRec(); if (!rec || rec.scene !== model) return false; const S = tswSample(rec); if (!S) return false; tswPatch(model); if (TSW.mode === 'fin' && TSW.outM) TSW.outM = null;
  tswFieldStart(rec, S, 'fout'); TSW.outM = model; TSW.D.value = 1.03; TSW.S.value = TSW.y1 + .1; tswSnd('fall'); return true; }
// (1060, his: "when you pick a character they don't say anything ... they should shoot the thing and then say their catchphrase") THE SELECT BEAT: as a picked hero turns
// solid (the solidifier starts) -- or at once when there is no build effect -- she snaps her gun UP (a quick aim skyward + a shot) and says her select line (the VO
// 'spawn' slot: PINK "Pink, ready!"), in her voice. A new pick cuts the previous line off; the same hero again within 2 s stays quiet. Needs the audio unlocked;
// silent with VO CHATTER OFF
function selVoice() { if (!selecting || !model) return; if (TW.voiced === charId) return; const now = performance.now(), last = (TW.voT || {})[charId] || 0; TW.voiced = charId; if (now - last < 2000) return;
  try { if (typeof CHAT !== 'undefined' && CHAT.mode === 'off') return; if (!AC || AC.state !== 'running') { TW.voiced = null; return; } } catch (e) { return; } (TW.voT = TW.voT || {})[charId] = now;
  try { if (VO.selS) VO.selS.stop(); } catch (e) {} VO.selS = null;
  if (TGA.on && !MSHOT.busy && TGA.st !== 'aim') { const tok = ++TGA.tok; TGA.aimXY = [innerWidth * .5, innerHeight * .04]; TGA.st = 'aim'; setTimeout(() => { if (TGA.tok === tok) try { sfxPistol(); } catch (e) {} }, 260); setTimeout(() => { if (TGA.tok === tok) { TGA.st = 'held'; TGA.aimXY = null; } }, 900); }
  setTimeout(() => { if (!selecting || TW.voiced !== charId) return; VO.lastS = null; let ok = false; try { ok = voicePlay('spawn', .8); } catch (e) {} VO.selS = VO.lastS; (TW.voLog = TW.voLog || []).push([charId, ok, Math.round(performance.now())]); }, 380); }
// (1075, his on 1061: "NOT when browsing -- only when I CONFIRM the hero"; "after switching through them the lines STOPPED for several heroes"; "I miss them shooting the
// ROBOT") selConfirm(go): the FINAL advance (PLAY STORY): she turns + shoots the ROBOT (its hit + blow-up), says her line, then the game goes on (~1.2 s; a tap skips).
// The stall: a line's file decodes on its FIRST use (sndGet returns null that time) and a browsed hero's bank only began loading on a 3 s timer -- so a quick pick
// was silent and never retried. Now the bank loads as soon as she is shown (selShow) and the confirm line RETRIES every 120 ms (up to 1.5 s) until one plays
function selLine(tries) { if (typeof CHAT !== 'undefined' && CHAT.mode === 'off') return; try { voLoad(voKey()); } catch (e) {} let ok = false; try { ok = voicePlay('spawn', .85); } catch (e) {} (TW.voLog = TW.voLog || []).push([charId, ok, Math.round(performance.now())]);
  if (!ok && (tries || 0) < 12) setTimeout(() => selLine((tries || 0) + 1), 120); else if (!ok) { try { voicePlay('taunt', .85) || voicePlay('kill', .85); } catch (e) {} } } /* (1116) never silent: another of her lines if the select take won't play */
// ---- (1116, his: "the hero + mode screen is confusing -- like Rocket League: one thing, then the next; advance, advance, advance") THE MENU FLOW, STEPS (perf LOOK: MENU FLOW
// STEPS / OLD): SCREEN 1 = CHOOSE YOUR FIGHTER (the wheel + arrows only, a big title, the announcer: "Choose your fighter!"; the last pick preselected) -> SELECT: she shoots
// the button, says her line, TOSSES the gun up into her other hand -> SCREEN 2 = the ring menu (the modes; CHARACTER / BACK = back to screen 1); every pick = she shoots it
// with the gun in whichever hand + tosses it across; the final advance (PLAY STORY) = she shoots the ROBOT (brought back first if it was down), then the game
const FLOW = { steps: (() => { try { return localStorage.getItem('santa.menuflow') !== 'OLD'; } catch (e) { return true; } })(), step: 'fighter', was: false, el: null, btn: null };
// (1229, his: "from RIGHT to LEFT the left hand is palm DOWN, so the gun lands on the back of the hand and goes through it") THE CATCH HAND OPENS UP TO THE GUN:
// its palm normal (09 gripFrame n, out of the palm) is turned toward the falling gun (and up): most of the turn is a ROLL of the forearm about its own axis
// (supination: the natural way a hand turns over), the rest the wrist; weight w ramps in as the gun comes down. The local hand pose is kept (T.cq) so the hold
// eases out of it after the catch (no snap back to the clip). Measured: TGA.catchLog (palm . toward-gun, palm . up) per frame
const _pu1 = new THREE.Vector3(), _pu2 = new THREE.Vector3(), _pu3 = new THREE.Vector3(), _puQ = new THREE.Quaternion(), _puQ2 = new THREE.Quaternion();
function tgaPalmUp(T, Bc, w, u) { if (w < .01 || typeof gripFrame !== 'function') return; let F = gripFrame(T.to); if (!F) return;
  const palm = F.palm, tgt = T.gp ? _pu1.copy(T.gp).sub(palm) : _pu1.set(0, 1, 0); if (tgt.lengthSq() < 1e-6) tgt.set(0, 1, 0); tgt.normalize().add(_pu3.set(0, 1, 0)).normalize(); /* toward the gun, biased up */
  const fp = Bc.fore.getWorldPosition(new THREE.Vector3()), hp = Bc.hand.getWorldPosition(new THREE.Vector3()), ax = hp.clone().sub(fp).normalize();
  const pn = F.n.clone().addScaledVector(ax, -F.n.dot(ax)), pt = tgt.clone().addScaledVector(ax, -tgt.dot(ax)); /* the roll part: both projected off the forearm axis */
  if (pn.lengthSq() > 1e-6 && pt.lengthSq() > 1e-6) { pn.normalize(); pt.normalize(); const roll = Math.atan2(_pu2.crossVectors(pn, pt).dot(ax), pn.dot(pt)) * .75 * w;
    _puQ.setFromAxisAngle(ax, roll); Bc.fore.getWorldQuaternion(_puQ2); const pq = Bc.fore.parent.getWorldQuaternion(new THREE.Quaternion()); Bc.fore.quaternion.copy(pq.invert().multiply(_puQ.multiply(_puQ2))); Bc.fore.updateMatrixWorld(true); }
  F = gripFrame(T.to); if (!F) return; _puQ.setFromUnitVectors(F.n, tgt); _puQ.slerp(new THREE.Quaternion(), 1 - w); /* the wrist: the rest of the way */
  Bc.hand.getWorldQuaternion(_puQ2); const hq = Bc.hand.parent.getWorldQuaternion(new THREE.Quaternion()); Bc.hand.quaternion.copy(hq.invert().multiply(_puQ.multiply(_puQ2))); Bc.hand.updateMatrixWorld(true);
  T.cq = Bc.hand.quaternion.clone(); T.cfq = Bc.fore.quaternion.clone();
  if (TGA.catchLog) { const F2 = gripFrame(T.to); TGA.catchLog.push({ u: +(u || 0).toFixed(3), to: T.to, w: +w.toFixed(2), toGun: T.gp ? +F2.n.dot(_pu1.copy(T.gp).sub(F2.palm).normalize()).toFixed(2) : null, up: +F2.n.y.toFixed(2), gunSide: T.gp ? +T.gp.clone().sub(F2.palm).dot(F2.n).toFixed(3) : null }); } }
function tgaToss() { if (!TGA.on || TGA.mode !== 'HAND' || TGA.toss || !model || !TGA.tossOn) return; TGA.tossReq = { t: performance.now(), c: charId }; } /* (1127) a REQUEST: titleGunArm starts it only once the arm is back in the hold + settled (tgaTossStart) -- it cut a shot off mid-aim ("procedural fighting the animation") */
function tgaTossStart() { const R = TGA.tossReq; if (!R) return; if (tgaDancing()) { TGA.tossReq = null; return; } /* (DANCE ARM) no tosses over the dance */ if (R.c !== charId || performance.now() - R.t > 6000 * (TGA.slow || 1)) { TGA.tossReq = null; return; } /* (1249) 6 s (x the debug slow-mo): a slow frame rate let the settle outlast 4 s and the toss was dropped */
  if (TGA.st !== 'held' || TGA.mv || (TGA.bodyK || 0) > .03 || Math.abs(TGA.k - TGA.holdK) > .04 || MSHOT.busy) return; TGA.tossReq = null;
  const B = tgaBones(TGA.side); TGA.toss = { t0: performance.now(), from: TGA.side, to: TGA.side === 'Left' ? 'Right' : 'Left', T: .75, k0: TGA.k, hq: B ? B.hand.quaternion.clone() : null }; try { if (!(typeof TOSSND !== 'undefined' && TOSSND.on)) sfxSet('whoosh', .28, 1.35, 1.5); } catch (e) {} } /* (sound) TOSS SOUNDS ON: the swoosh plays at the release instead (titleGunArm) */
/* (1494, his: the select title back to CHOOSE YOUR BADDIE, as his LOGO ART) images/ui/select_title_neon.webp (default) / _graffiti.webp, trimmed from his originals
   (images/reference/select_title/), in the title's slot (portrait + the landscape left panel), with a slow neon FLICKER idle (opacity only). TEXT = the old words.
   The announcer line is unchanged. Perf LOOK: SELECT TITLE: NEON / GRAFFITI / TEXT (santa.seltitle) */
const SELLOGO = { low: (() => { try { return localStorage.getItem('santa.sellogo') !== 'OLD'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SELECT LOGO: ' + (SELLOGO.low ? 'LOW (above SELECT, under the card)' : 'OLD (above the name row)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELLOGO.low = !SELLOGO.low; try { localStorage.setItem('santa.sellogo', SELLOGO.low ? 'LOW' : 'OLD'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
function selTitleMode() { try { const v = localStorage.getItem('santa.seltitle'); return v === 'GRAFFITI' || v === 'TEXT' ? v : 'NEON'; } catch (e) { return 'NEON'; } }
function selTitleSet(m, el) { const t = el || document.getElementById('flowtitle'); if (!t) return; const im = t.querySelector('img.stl'); t.classList.toggle('logo', m !== 'TEXT'); if (im && m !== 'TEXT') { const u = './images/ui/select_title_' + (m === 'GRAFFITI' ? 'graffiti' : 'neon') + '.webp?v=' + BUILD; if (im.getAttribute('src') !== u) im.src = u; } }
{ const st = document.createElement('style'); st.textContent = `#flowtitle img.stl { display: none; width: min(56vw, 240px); height: auto; pointer-events: none; user-select: none; animation: stlFlick 4.6s linear infinite; }
  #flowtitle.logo b { display: none; } #flowtitle.logo img.stl { display: block; }
  @keyframes stlFlick { 0%, 41%, 44%, 46%, 88%, 100% { opacity: 1; } 42% { opacity: .62; } 45% { opacity: .82; } 89% { opacity: .74; } 90% { opacity: .96; } 91% { opacity: .7; } }
  @media (orientation: landscape) { body.flowfighter #flowtitle img.stl { width: min(18vw, 32vh, 210px); } }`; document.head.appendChild(st); }
function flowUi() { if (!FLOW.el) { const t = document.createElement('div'); t.id = 'flowtitle'; t.innerHTML = '<b>WHO&rsquo;S YOUR DADDY?</b><img class="stl" alt="CHOOSE YOUR BADDIE" draggable="false">'; selTitleSet(selTitleMode(), t); document.getElementById('select').appendChild(t); FLOW.el = t;
    const b = document.createElement('button'); b.id = 'flowgo'; b.innerHTML = '<img src="./images/ui/select_btn.webp" alt="SELECT" draggable="false">'; b.setAttribute('aria-label', 'select'); /* (1125) his graffiti SELECT plate */ document.getElementById('select').appendChild(b); FLOW.btn = b; b.dataset.noshot = '1';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); flowSelect(); }); }
  const on = FLOW.steps && selecting; document.body.classList.toggle('flowsteps', on); document.body.classList.toggle('flowfighter', on && FLOW.step === 'fighter'); }
/* (Colin, Dec 16: 'it says who's your daddy every time') ANNOUNCER ONCE: the line plays on the first select screen of a visit only (sessionStorage), never on every return */
const ANN1 = { once: (() => { try { return localStorage.getItem('santa.annOnce') !== 'EVERY'; } catch (e) { return true; } })(), seen: () => { try { return sessionStorage.getItem('santa.ann1') === '1'; } catch (e) { return false; } }, mark: () => { try { sessionStorage.setItem('santa.ann1', '1'); } catch (e) {} } };
function flowAnnounce(tries) { if (!FLOW.steps || !selecting || FLOW.step !== 'fighter') return; if (ANN1.once && ANN1.seen()) return; if (!AC || AC.state !== 'running') { FLOW.acWait = 1; if ((tries || 0) < 40) setTimeout(() => flowAnnounce((tries || 0) + 1), 250); return; } if (FLOW.acWait) { FLOW.acWait = 0; setTimeout(() => flowAnnounce((tries || 0) + 1), 500); return; } /* (1410) audio just woke: give it half a second so the start isn't clipped */
  const n = voPath('vo_an_choose'); /* (1437) the path voOne plays (vop/ with VO POLISH on), not always vo/ */ if (!SND[n] && !SNDRAW[n] && !FLOW.fetched) { FLOW.fetched = 1; sndFetch(n).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) { SNDRAW[n] = b; sndGet(n); } else FLOW.missing = 1; }).catch(() => { FLOW.missing = 1; }); }
  let ok = false; try { ok = voOne('vo_an_choose', .95 * (VO.vol || 1), 1); } catch (e) {} if (ok) { ANN1.mark(); return; } if (!ok && !FLOW.missing && (tries || 0) < 12) { setTimeout(() => flowAnnounce((tries || 0) + 1), 150); return; }
  ANN1.mark(); try { if (annPlay('choose')) return; } catch (e) {} try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance("Who's your daddy?"); u.rate = 1.05; u.pitch = .7; speechSynthesis.speak(u); } } catch (e) {} } /* the rendered line; else a synth voice */
function crashNote() { if (crashNote.done) return; crashNote.done = 1; try { if (MEMSAFE.prev && MEMSAFE.prev !== 'ok' && MEMSAFE.prev !== 'boot') mmToast('THE PHONE CLOSED THE LAST SESSION AT ' + MEMSAFE.prev.replace('start:', 'START (').toUpperCase() + (MEMSAFE.prev.includes(':') ? ')' : '') + ' · LOW MEMORY MODE ON'); } catch (e) {} } /* (1118) say so when the page was killed + reloaded */
/* (1410, his: "the announcer plays too soon so the beginning gets cut off... the title screen comes on and then it says it") the line waits ANNOUNCER DELAY after the screen is up, and again until the audio has been running a moment */
FLOW.annDelay = (() => { try { const v = parseFloat(localStorage.getItem('santa.anndelay')); return isFinite(v) ? v : 1.6; } catch (e) { return 1.6; } })();
function flowStart() { FLOW.step = 'fighter'; flowUi(); setTimeout(() => flowAnnounce(0), FLOW.annDelay * 1000); setTimeout(crashNote, 1500); }
function flowSelect() { if (!selecting || FLOW.step !== 'fighter' || FLOW.busy || !model) return; FLOW.busy = true; const b = FLOW.btn;
  menuShot(b, () => {}); setTimeout(() => { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }, 300); /* the shot lands: punch + shake */ setTimeout(() => selLine(0), 420); setTimeout(() => tgaToss(), 1350); setTimeout(() => { FLOW.step = 'mode'; FLOW.busy = false; flowUi(); try { RING.at !== 'main' && rmenuSet('main'); RING.theta = -RING.span * 1.5; RING.target = 0; RING.st = 'snap'; } catch (e) {} }, 1550); }
function flowBack() { if (!FLOW.steps || FLOW.step !== 'mode') return false; FLOW.step = 'fighter'; flowUi(); tsfx('latch'); return true; }
function selConfirm(go) { if (!selecting || TW.confirming) { if (!TW.confirming) go(); return; } TW.confirming = true; let done = false; const fin = () => { if (done) return; done = true; TW.confirming = false; removeEventListener('pointerdown', skip, true); go(); }, skip = () => setTimeout(fin, 0);
  const revive = TGA.dead && TBOT.ok; if (revive) { TGA.dead = false; tbotBack(); } /* (1116) the robot was down (blown up < 2.6 s ago): bring it straight back so the final shot always lands */
  const bot = TGA.on && TBOT.root && TBOT.ok && TQ.pose !== 'AIM' && !tartActive(), d0 = revive ? 650 : 0; if (bot) setTimeout(() => { MSHOT.busy = false; TGA.dead = false; robotShot(() => {}); }, d0); if (!FLOW.steps) setTimeout(() => selLine(0), (bot ? 380 : 60) + d0);
  setTimeout(() => addEventListener('pointerdown', skip, true), 150); if (!bot) { setTimeout(fin, 900); return; } const t0 = performance.now(); let deadAt = 0; const poll = () => { if (done) return; const now = performance.now(); if (TGA.dead && !deadAt) deadAt = now; if ((deadAt && now - deadAt > 700) || now - t0 > 4500 + d0) { TW.finLog = { dead: deadAt ? Math.round(deadAt - t0) : null, go: Math.round(now - t0) }; fin(); return; } setTimeout(poll, 50); }; setTimeout(poll, 200 + d0); } /* (1122) the loader comes ~0.7 s after the robot blows up (not on a fixed timer) */
function tswFieldTick(dt) { if (!tposeOn()) { tswEnd(); return; } dt = Math.min(dt, .04) / (TSW.slow || 1); const form = TSW.mode === 'fin'; if (form && model !== TSW.rec.scene) { tswEnd(); return; }
  TSW.t += dt; const F = TSW.F, t = TSW.t, n = TSW.nLive, y0 = TSW.y0, y1 = TSW.y1, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, base = tAnc().getWorldPosition(_tgcX); TSW.B.value.copy(base);
  const lin = clamp((t - F.b0) / (F.b1 - F.b0), 0, 1), slowMid = .5 - Math.sin(Math.asin(1 - 2 * lin) / 3); /* (932) an inverse smoothstep blended with linear: the field LINGERS in the half-built, noisy middle (his YES frames) */
  if (form) { TSW.D.value = (.55 * slowMid + .45 * lin) * 1.03; TSW.S.value = y0 - .1 + (y1 - y0 + .3) * sm(F.s0, F.s1, t); TSW.front = Math.min(y1, Math.max(y0, t < F.s0 ? y0 + (y1 - y0) * Math.min(1, TSW.D.value) : TSW.S.value)); }
  else { TSW.S.value = y1 + .1 - (y1 - y0 + .3) * sm(0, F.lineD, t); TSW.D.value = 1.03 - sm(F.out0, F.out1, t) * 1.06; if (TSW.outM && t > F.out1 + .03) TSW.outM.visible = false; }
  // the fine bits: only the live ones read their skin point
  const P = TSW.P.array, C = TSW.C.array, A = TSW.A.array, tg = TSW.tg, S = TSW.S_, v = new THREE.Vector3(), now = performance.now() / 1000;
  for (let i = 0; i < n; i++) { const i3 = i * 3, i4 = i * 4, u = (t - TSW.dl[i]) / TSW.rel[i]; if (u <= 0 || u >= 1) { P[i4 + 3] = 0; continue; }
    if (form || !TSW.lk[i]) { const m = S.M[S.mi[i]].o; m.getVertexPosition(S.vi[i], v); v.applyMatrix4(m.matrixWorld); tg[i3] = v.x; tg[i3 + 1] = v.y; tg[i3 + 2] = v.z; if (!form) TSW.lk[i] = 1; } /* the exit's bits leave from where she was */
    const e = u * u * (3 - 2 * u), ox = TSW.s0[i3], oy = TSW.s0[i3 + 1], oz = TSW.s0[i3 + 2]; let k, sw;
    if (form) { k = 1 - e; sw = k * 1.4; } else { k = e; sw = -e * .9; } const cs = Math.cos(sw), sn = Math.sin(sw);
    P[i4] = tg[i3] + (ox * cs - oz * sn) * k; P[i4 + 1] = tg[i3 + 1] + oy * k + (form ? 0 : Math.sin(u * 3 + i) * .01); P[i4 + 2] = tg[i3 + 2] + (ox * sn + oz * cs) * k;
    P[i4 + 3] = TSW.sz[i] * Math.min(1, u / .18) * (1 - sm(.7, 1, u)); C[i3] = TSW.c[i3]; C[i3 + 1] = TSW.c[i3 + 1]; C[i3 + 2] = TSW.c[i3 + 2]; A[i] = TSW.ph[i] + now * 2.2 * (i & 1 ? 1 : -1); }
  for (const a of [TSW.P, TSW.C, TSW.A]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  if (form) { if (!TSW.swept && t >= F.s0) { TSW.swept = true; tswSnd('sweep'); } if (!TSW.chimed && t >= F.s1 - .06) { TSW.chimed = true; tswSnd('chime'); } if (t >= F.end) { tswEnd(); return; } }
  else if (t >= F.outEnd) { tswEnd(); return; } }
// (945, his: "a big metal BANG in there I don't like ... satisfying dopamine game sounds, not casino: clinks, clicks, ticks, metal locking into place, things
// being cocked") THE TACTILE KIT, synthesised (nothing to load): every sound is a few tiny layers -- a band-passed noise TRANSIENT (the click), a short
// resonant PING (the metal), sometimes a soft low THUNK (the weight) -- crisp + small. tsfx(kind): latch (a part locking home), cock (a slide back + forward),
// ratchet (n ticks rising over d s), seal (a latch + a glassy tink), debris (small metal bits clinking down)
function tsfx(kind, a1, a2) { try { const ac = audio(); if (!ac || ac.state !== 'running') return; const o = OUT(), t0 = ac.currentTime + .005, nb = tswNoise(ac);
  const click = (at, f, v, d = .006, q = 3.5) => { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.setValueAtTime(v, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); s.connect(bp); bp.connect(g); g.connect(o); s.start(t0 + at, Math.random() * 1.5, d + .02); };
  const ping = (at, f, v, d = .05, type = 'sine') => { const os = ac.createOscillator(), g = ac.createGain(); os.type = type; os.frequency.value = f; g.gain.setValueAtTime(v, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); os.connect(g); g.connect(o); os.start(t0 + at); os.stop(t0 + at + d + .02); };
  const thunk = (at, f, v, d = .045) => { const os = ac.createOscillator(), g = ac.createGain(); os.type = 'sine'; os.frequency.setValueAtTime(f * 1.6, t0 + at); os.frequency.exponentialRampToValueAtTime(f, t0 + at + d * .5); g.gain.setValueAtTime(v, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + d); os.connect(g); g.connect(o); os.start(t0 + at); os.stop(t0 + at + d + .02); };
  if (kind === 'latch') { click(0, 4800, .22, .005); ping(0, 2650, .07, .045, 'triangle'); ping(.001, 5300, .03, .02); click(.032, 3300, .16, .007); ping(.032, 1900, .05, .05, 'triangle'); thunk(.03, 150, .12); }
  else if (kind === 'cock') { click(0, 2600, .14, .008, 2.5); ping(0, 1700, .035, .03, 'triangle'); click(.075, 4100, .18, .006); ping(.075, 3100, .05, .035, 'triangle'); click(.08, 6200, .06, .004); }
  else if (kind === 'rclick') { const w = Math.min(1, (a1 || 0) / 10); click(0, 3600 + w * 2400, .12 + .06 * w, .004, 4); ping(0, 2100 + w * 1600, .03, .025, 'triangle'); click(.012, 6000, .04, .003, 6); } /* (989) the ring's revolver click, pitched by speed */
  else if (kind === 'ratchet') { const n = a1 || 14, d = a2 || .8; for (let j = 0; j < n; j++) { const at = d * Math.pow(j / n, .85); click(at, 2600 + j * 160, .07 + .03 * (j / n), .004, 5); if (j % 3 === 0) ping(at, 2200 + j * 140, .015, .02, 'triangle'); } }
  else if (kind === 'seal') { click(0, 5200, .2, .005); click(.028, 3600, .15, .006); thunk(.026, 170, .1); ping(.03, 3135, .06, .35); ping(.03, 4700, .025, .22); }
  else if (kind === 'debris') { click(0, 1800, .28, .02, 1.2); thunk(0, 110, .12, .08); for (let j = 0; j < 9; j++) { const at = .06 + Math.random() * .5; click(at, 3000 + Math.random() * 4000, .06 + Math.random() * .06, .004, 6); ping(at, 2400 + Math.random() * 4200, .02 + Math.random() * .02, .03 + Math.random() * .04, 'triangle'); } }
} catch (e) {} }
// ---- (1062, his: "PINK's talking mouth -- anime style, no face rig") THE TALKING MOUTH: a small decal on the hero's HEAD bone, over her painted mouth, flipping
// between 4 code-drawn anime frames (CLOSED / SMALL / WIDE / O) driven by the loudness of her own voice lines (an AnalyserNode on the VO bus: voOne routes her
// lines through it). Each frame is painted on a patch of her own skin colour (sampled from her texture round the mouth), so the painted mouth under it is covered.
// The mouth spot is MEASURED from the head mesh: among the head-weighted vertices in the face's centre strip, the front-most one at the row's height y (head-bone
// local units -- her hair hangs off the head bone too, so a chin -> crown fraction can't work; y was read off her face profile). A per-hero table
// (MOUTH.heroes): mode 'anime' (built) or 'visor' (ROBOTHEAD / R0-H4: a visor pulse -- not built yet). Active on the title + when the camera is within MOUTH.far m.
// Perf LOOK: TALKING MOUTH ON / OFF + MOUTH SIZE / MOUTH UP / MOUTH OUT (tuning, saved)
const MOUTH = { on: (() => { try { return localStorage.getItem('santa.mouth') !== '0'; } catch (e) { return true; } })(), far: 6, minHold: .065,
  heroes: { pink: { mode: 'anime', size: 1.7, far: 1.6, up: 0, out: .002, patch: 0, /* size: x her painted mouth's measured width (1081: found in her texture) */ up: 0, out: .004, lip: '#d8687c' }, robot: { mode: 'visor' }, r0h4: { mode: 'visor' } },
  tune: (() => { try { return JSON.parse(localStorage.getItem('santa.mouthtune') || '{}'); } catch (e) { return {}; } })(), cur: null, f: 0, hold: 0, lvl: 0, an: null, buf: null };
function mouthAtlas(skin, lip) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.clearRect(0, 0, 512, 128);
  for (let k = 0; k < 4; k++) { const x0 = k * 128, cx = x0 + 64, cy = 64; g.save(); g.beginPath(); g.rect(x0, 0, 128, 128); g.clip();
    if (MOUTH.patch) { const rg = g.createRadialGradient(cx, cy, 10, cx, cy, 60); rg.addColorStop(0, skin); rg.addColorStop(.38, skin); rg.addColorStop(.62, skin.replace('rgb(', 'rgba(').replace(')', ',.55)')); rg.addColorStop(1, skin.replace('rgb(', 'rgba(').replace(')', ',0)')); g.fillStyle = rg; g.fillRect(x0, 0, 128, 128); } /* her skin, feathered (off for PINK: the face's lighting + hue made any flat skin patch read as a disc; the open frames cover the small painted mouth themselves) */
    g.lineCap = g.lineJoin = 'round'; const dark = '#24060f', inner = '#3d0814', tongue = '#f0798f'; /* (1081) bigger + far more contrast: each frame reads at select distance */
    if (k === 0) { g.strokeStyle = dark; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 30, cy - 2); g.quadraticCurveTo(cx, cy + 9, cx + 30, cy - 2); g.stroke(); } /* CLOSED: a line */
    else { g.beginPath(); if (k === 1) g.ellipse(cx, cy + 2, 17, 11, 0, 0, 7); /* SMALL: a small dark oval */ else if (k === 3) g.ellipse(cx, cy + 3, 20, 25, 0, 0, 7); /* O */
      else { g.moveTo(cx - 36, cy - 10); g.quadraticCurveTo(cx, cy - 18, cx + 36, cy - 10); g.quadraticCurveTo(cx + 30, cy + 34, cx, cy + 36); g.quadraticCurveTo(cx - 30, cy + 34, cx - 36, cy - 10); } /* WIDE */
      g.fillStyle = inner; g.fill(); g.save(); g.clip(); if (k === 2) { g.fillStyle = tongue; g.beginPath(); g.ellipse(cx, cy + 30, 22, 14, 0, 0, 7); g.fill(); g.fillStyle = '#fff6f2'; g.fillRect(cx - 24, cy - 16, 48, 7); } if (k === 3) { g.fillStyle = tongue; g.beginPath(); g.ellipse(cx, cy + 22, 12, 8, 0, 0, 7); g.fill(); } g.restore();
      g.strokeStyle = dark; g.lineWidth = 6; g.stroke(); g.strokeStyle = lip; g.globalAlpha = .55; g.lineWidth = 2.4; g.stroke(); g.globalAlpha = 1; }
    g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(.25, 1); return t; }
function mouthBuild(rec) { const H = MOUTH.heroes[rec.def.id]; if (!H || H.mode !== 'anime') return null; let head = null, sk = null; rec.scene.traverse(o => { if (!head && o.isBone && /Head$/.test(o.name)) head = o; });
  rec.scene.traverse(o => { if (o.isSkinnedMesh && head && o.skeleton.bones.includes(head) && !o.userData.xray && (!sk || o.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = o; }); MOUTH.dbg = { stage: 'start', head: !!head, sk: !!sk, par: !!rec.scene.parent }; if (!head || !sk || !rec.scene.parent) return null;
  // (1081, his: "not over her mouth, too small") the mouth is FOUND ON HER FACE: a small camera in front of her head renders it (her auto-unwrapped texture is in
  // tiny islands, so the UV map can't be searched directly), the painted mouth is the dark-red blob on the face's midline in the lower face (her skin found by hue),
  // and a RAY through that pixel onto her skinned mesh gives the 3-D point + the surface normal -> the decal's spot, in head-bone space. Its width sets the frames' size
  rec.scene.updateMatrixWorld(true); const hp = head.getWorldPosition(new THREE.Vector3()), mq = rec.scene.getWorldQuaternion(new THREE.Quaternion()), fwW = new THREE.Vector3(0, 0, 1).applyQuaternion(mq), upW = new THREE.Vector3(0, 1, 0);
  const cam = new THREE.PerspectiveCamera(18, 1, .01, 10), look = hp.clone().addScaledVector(upW, .06); cam.position.copy(look).addScaledVector(fwW, 1.0); cam.lookAt(look); /* the whole face in frame, with a margin */ cam.updateMatrixWorld();
  const N = 256, rt = new THREE.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), prt = renderer.getRenderTarget(), hid = []; for (const k of [rec.mouth && rec.mouth.m]) if (k) { hid.push([k, k.visible]); k.visible = false; }
  { let top = rec.scene; while (top.parent && top.parent !== stage) top = top.parent; for (const c of stage.children) if (c !== top && !c.isLight && c.visible) { hid.push([c, true]); c.visible = false; } rec.scene.traverse(o => { if (o.isMesh && o !== sk && o.visible && (o.userData.xray || o.renderOrder > 0 || [].concat(o.material).some(m => m && (m.depthTest === false || m.transparent)))) { hid.push([o, true]); o.visible = false; } }); } /* + her x-ray ghost / overlays */ /* her ALONE (the bay's lights and backdrop read as skin) */
  const pbg = stage.background, pfog = stage.fog; stage.background = null; stage.fog = null; const pcc = renderer.getClearColor(new THREE.Color()), pca = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0);
  try { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(stage, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); } catch (e) { renderer.setRenderTarget(prt); rt.dispose(); for (const [k, v] of hid) k.visible = v; stage.background = pbg; stage.fog = pfog; renderer.setClearColor(pcc, pca); return null; } renderer.setRenderTarget(prt); rt.dispose(); for (const [k, v] of hid) k.visible = v; stage.background = pbg; stage.fog = pfog; renderer.setClearColor(pcc, pca);
  const g8 = new Uint8Array(256); for (let i = 0; i < 256; i++) g8[i] = Math.round(255 * Math.pow(i / 255, 1 / 2.2)); /* the render target is LINEAR: to sRGB before the colour tests */
  const at = (x, y) => { const o = ((N - 1 - y) * N + x) * 4; return [g8[px[o]], g8[px[o + 1]], g8[px[o + 2]]]; }, lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2], isSkin = c => c[0] > 110 && c[1] > c[0] * .48 && c[1] < c[0] * .93 && c[2] > c[0] * .4 && c[2] < c[0] * .98;
  let x0 = N, x1 = 0, y0 = N, y1 = 0, n = 0, sl = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y); if (!isSkin(c)) continue; n++; sl += lum(c); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  MOUTH.dbg = { stage: 'skin', n }; if (n < 200) return null; sl /= n; const cx = (x0 + x1) / 2, fw2 = x1 - x0; let bx = 0, by = 0, bw = 0, xa = N, xb = 0;
  for (let y = Math.round(y0 + (y1 - y0) * .5); y <= y1; y++) for (let x = Math.round(cx - fw2 * .2); x <= cx + fw2 * .2; x++) { const c = at(x, y), d = (sl - lum(c)) / 255, red = (c[0] - Math.max(c[1], c[2])) / 255; if (isSkin(c) && d < .12) continue; if (c[0] < c[1] * 1.15 || d < .12) continue;
    let sn = 0; for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) if (isSkin(at(Math.min(N - 1, Math.max(0, x + dx)), Math.min(N - 1, Math.max(0, y + dy))))) sn++; if (sn < 2) continue; /* inside her skin */
    const w = Math.pow(d + red * .5, 3); bx += x * w; by += y * w; bw += w; if (d > .22) { xa = Math.min(xa, x); xb = Math.max(xb, x); } } /* the DARKEST lip pixels dominate (cubed) */
  MOUTH.dbg = { skinBox: [x0, x1, y0, y1], n, bw: +bw.toFixed(2) }; if (bw <= 0) return null; bx /= bw; by /= bw;
  /* (1283, his: "not placed right, not even close over her mouth") the darkness-weighted search above landed on the SHADOW beside her lips (her head is turned a
     little off the body's forward on the title, so the lower face's shading sits to one side). The lips are found by their COLOUR instead: lip pixels (her lip
     tint: green / red .42-.6, blue / red .5-.75 -- skin is ~.7, her hair ~.25) with skin round them, grouped into clusters (3 px reach); the LARGEST cluster is the
     mouth (the eyes' and the nose's few reddish pixels make small ones). Its centroid is the spot, its width the painted mouth's. The old search stays the fallback */
  { const isLip = c => c[0] > 110 && c[1] / c[0] > .42 && c[1] / c[0] < .6 && c[2] / c[0] > .5 && c[2] / c[0] < .75, isSk = c => c[0] > 110 && c[1] / c[0] > .6 && c[1] / c[0] < .93 && c[2] / c[0] > .55 && c[2] / c[0] < .98;
    const L = new Uint8Array(N * N); for (let y = 6; y < N - 6; y++) for (let x = 6; x < N - 6; x++) { if (!isLip(at(x, y))) continue; let sn = 0; for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) if (isSk(at(x + dx, y + dy))) sn++; if (sn >= 3) L[y * N + x] = 1; }
    const lab = new Int32Array(N * N); let best = null; for (let i = 0; i < N * N; i++) { if (!L[i] || lab[i]) continue; const q = [i]; lab[i] = 1; const C = { n: 0, sx: 0, sy: 0, xa: N, xb: 0 };
      while (q.length) { const j = q.pop(), x = j % N, y = (j / N) | 0; C.n++; C.sx += x; C.sy += y; C.xa = Math.min(C.xa, x); C.xb = Math.max(C.xb, x);
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const k2 = (y + dy) * N + x + dx; if (k2 >= 0 && k2 < N * N && L[k2] && !lab[k2]) { lab[k2] = 1; q.push(k2); } } }
      if (!best || C.n > best.n) best = C; }
    MOUTH.dbg.lip = best ? [best.n, best.xa, best.xb] : 0; if (best && best.n >= 15) { bx = best.sx / best.n; by = best.sy / best.n; xa = best.xa; xb = best.xb; } }
  /* (1283, his: "not placed right, not even close over her mouth" -- it sat out on her cheek, low) the 3-D spot is no longer a raycast (the skinned-mesh raycast
     answered off her lips: a point on the cheek / jaw, and that face's slanted normal turned the quad sideways). Now: her SKINNED vertices as drawn this frame
     (getVertexPosition = the pose she was just rendered in), projected into the same small camera -- the ones on the lip pixel (within 3 px), the FRONT-most of
     them (nearest the camera) -> the point. The quad faces the camera that found it (straight out of her face, level with it), in head-bone space */
  const pc = sk.geometry.attributes.position.count, W3 = new Float32Array(pc * 3), vv = new THREE.Vector3(); for (let i = 0; i < pc; i++) { sk.getVertexPosition(i, vv); vv.applyMatrix4(sk.matrixWorld); W3[i * 3] = vv.x; W3[i * 3 + 1] = vv.y; W3[i * 3 + 2] = vv.z; }
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(bx / N * 2 - 1, -(by / N) * 2 + 1), cam); const ix = sk.geometry.index, nt = ix ? ix.count / 3 : pc / 3, A = new THREE.Vector3(), B2 = new THREE.Vector3(), C2 = new THREE.Vector3(), X = new THREE.Vector3(); let hp0 = null, hd = 1e9, tri = null;
  for (let t = 0; t < nt; t++) { const a = ix ? ix.getX(t * 3) : t * 3, b2 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, c2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2; A.fromArray(W3, a * 3); B2.fromArray(W3, b2 * 3); C2.fromArray(W3, c2 * 3);
    if (ray.ray.intersectTriangle(A, B2, C2, false, X)) { const d = X.distanceTo(cam.position); if (d < hd) { hd = d; hp0 = X.clone(); tri = [a, b2, c2, new THREE.Triangle(A.clone(), B2.clone(), C2.clone()).getBarycoord(X, new THREE.Vector3())]; } } }   /* her skinned triangles as drawn: the nearest one under the lip pixel */
  if (!hp0) { MOUTH.dbg.miss = [bx, by]; return null; } const hit = { point: hp0 }; { const q = hp0.clone().project(cam); MOUTH.dbg.re = [+((q.x * .5 + .5) * N).toFixed(1), +((-q.y * .5 + .5) * N).toFixed(1)]; const h2 = head.getWorldPosition(new THREE.Vector3()).project(cam); MOUTH.dbg.headPx = [+((h2.x * .5 + .5) * N).toFixed(1), +((-h2.y * .5 + .5) * N).toFixed(1)]; }
  const inv = head.matrixWorld.clone().invert(), hq = head.getWorldQuaternion(new THREE.Quaternion()).invert(), P = hit.point.clone().applyMatrix4(inv), Nn = fwW.clone().applyQuaternion(hq).normalize();
  const up = upW.clone().applyQuaternion(hq), side = new THREE.Vector3().crossVectors(up, Nn).normalize(), up2 = new THREE.Vector3().crossVectors(Nn, side).normalize();
  const mpp = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(hit.point) / N, wPaint = Math.max(.014, Math.min(.03, (xb - xa + 1) * mpp)); MOUTH.dbg.px = [+bx.toFixed(1), +by.toFixed(1)]; MOUTH.dbg.w = +wPaint.toFixed(4); MOUTH.shot = { px, N, bx, by };
  const tx = mouthAtlas('rgb(0,0,0)', H.lip), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: .62, metalness: 0 }));
  m.renderOrder = 3; head.add(m); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up2, Nn));
  const hs = head.getWorldScale(new THREE.Vector3()).x || 1; const M = { m, tex: tx, head, H, base: P, up: up2, fw: Nn, hgt: wPaint / hs, wPaint, sk, tri }; rec.mouth = M; return M; }   /* tri: the lip triangle + the spot's barycentric weights -- followed each frame */
function mouthLevel() { try { if (!AC) return 0; mouthAn(); MOUTH.an.getFloatTimeDomainData(MOUTH.buf); let s = 0; for (let i = 0; i < MOUTH.buf.length; i++) s += MOUTH.buf[i] * MOUTH.buf[i]; return Math.sqrt(s / MOUTH.buf.length); } catch (e) { return 0; } }
function mouthTick(dt) { const rec = RECS[charId], H = rec && MOUTH.heroes[rec.def.id]; if (MOUTH.cur && (!rec || MOUTH.cur !== rec.mouth)) { MOUTH.cur.m.visible = false; MOUTH.cur = null; }
  if (!rec || !H || H.mode !== 'anime' || !model || rec.scene !== model) return; let M = rec.mouth; if (!M) { const now = performance.now(); if ((rec.mouthN || 0) < 6 && now > (rec.mouthT || 0) && (!selecting || (TSW.mode === 'off' && !TW.hidden))) { rec.mouthN = (rec.mouthN || 0) + 1; rec.mouthT = now + 1200; rec.mouthTried = 1; try { M = mouthBuild(rec); } catch (e) { MOUTH.dbg = { err: String(e) }; } } if (!M) return; } /* (1081) found once she's visible + solid; a few retries */ MOUTH.cur = M;
  const T = Object.assign({}, H, MOUTH.tune[rec.def.id] || {}), hs = M.head.getWorldScale(_tgcX).x || 1, near = selecting || camera.position.distanceTo(M.head.getWorldPosition(_tgdX)) < MOUTH.far;
  M.m.visible = MOUTH.on && near && model.visible; if (!M.m.visible) return;
  if (M.tri) { const q = M.tri, b3 = q[3], v = _tgcX; let px = 0, py = 0, pz = 0; for (let k = 0; k < 3; k++) { M.sk.getVertexPosition(q[k], v); v.applyMatrix4(M.sk.matrixWorld); const w = b3.getComponent(k); px += v.x * w; py += v.y * w; pz += v.z * w; }
    M.head.worldToLocal(M.base.set(px, py, pz)); }   /* (1283) ON HER LIPS as they are drawn this frame (they're not all weighted to the head bone: a fixed head-bone spot drifted off them as she moved) */
  M.m.position.copy(M.base).addScaledVector(M.up, T.up * M.hgt).addScaledVector(M.fw, T.out / hs); M.m.scale.setScalar(T.size * (M.wPaint || .03) * (selecting ? (T.far || 1) : 1) / hs); /* the quad: size x her painted mouth's width (x far on the select screen, anime-style) */
  // the drive: her voice's loudness -> a frame, each held >= MOUTH.minHold
  const l = mouthLevel(); MOUTH.lvl += (l - MOUTH.lvl) * Math.min(1, dt * 25); MOUTH.hold -= dt;
  if (MOUTH.hold <= 0) { const L = MOUTH.lvl, want = L < .01 ? 0 : L < .035 ? 1 : L < .07 ? (Math.random() < .35 ? 3 : 2) : 2; if (want !== MOUTH.f) { MOUTH.f = want; MOUTH.hold = MOUTH.minHold + Math.random() * .04; } }
  M.tex.offset.x = MOUTH.f * .25; }
// SOUND: synthesised on the game's context (audio() / OUT()), so nothing new to load
function tswSnd(k) { try { const ac = audio(); if (!ac || ac.state !== 'running') return; const o = OUT(), t0 = ac.currentTime;
  if (k === 'chime') { tsfx('seal'); return; try { sfxSet('pu_chime', .32, 1.18, 1.26); } catch (e) {} [1, 1.5, 2.01, 3].forEach((r, j) => { const os = ac.createOscillator(), g = ac.createGain(); os.type = 'sine'; os.frequency.value = 880 * r; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05 / (j + 1), t0 + .01 + j * .03); g.gain.exponentialRampToValueAtTime(.0001, t0 + .9 + j * .1); os.connect(g); g.connect(o); os.start(t0); os.stop(t0 + 1.1); }); return; }
  if (k === 'rise' || k === 'fall') { const nb = tswNoise(ac), sr = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), d = k === 'rise' ? TSW.F.b1 : TSW.F.out1; sr.buffer = nb; sr.loop = true; f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(k === 'rise' ? 1800 : 5200, t0); f.frequency.exponentialRampToValueAtTime(k === 'rise' ? 5600 : 1200, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.035, t0 + .15); g.gain.exponentialRampToValueAtTime(.0001, t0 + d + .2); sr.connect(f); f.connect(g); g.connect(o); sr.start(t0); sr.stop(t0 + d + .3);
    for (let j = 0; j < 6; j++) { const os = ac.createOscillator(), g2 = ac.createGain(), at = t0 + (k === 'rise' ? Math.pow(j / 6, 1.3) * d : j / 6 * d * .8); os.type = 'sine'; os.frequency.value = 2200 + Math.random() * 3800; g2.gain.setValueAtTime(.02 + Math.random() * .02, at); g2.gain.exponentialRampToValueAtTime(.0001, at + .05 + Math.random() * .08); os.connect(g2); g2.connect(o); os.start(at); os.stop(at + .16); } return; } /* (932) the field: a glassy shimmer + fine glints (no crackle, no whoosh) */
  if (k === 'sweep') { const d0 = TSW.mode === 'fin' ? TSW.F.s1 - TSW.F.s0 : TSW.T.s1 - TSW.T.s0; tsfx('ratchet', 16, d0 * .95); { const sr = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); sr.buffer = tswNoise(ac); sr.loop = true; f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(5000, t0 + d0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.035, t0 + d0 * .8); g.gain.exponentialRampToValueAtTime(.0001, t0 + d0 + .15); sr.connect(f); f.connect(g); g.connect(o); sr.start(t0); sr.stop(t0 + d0 + .2); } return; /* (945) the solidifier: a RATCHET of fine ticks climbing with the line + a faint hiss (the hum went) */ const nb = tswNoise(ac), sr = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), d = TSW.T.s1 - TSW.T.s0; sr.buffer = nb; sr.loop = true; f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(4200, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.16, t0 + d * .8); g.gain.exponentialRampToValueAtTime(.0001, t0 + d + .25); sr.connect(f); f.connect(g); g.connect(o); sr.start(t0); sr.stop(t0 + d + .3);
    const os = ac.createOscillator(), g2 = ac.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(70, t0); os.frequency.exponentialRampToValueAtTime(220, t0 + d); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; g2.gain.setValueAtTime(0, t0); g2.gain.linearRampToValueAtTime(.06, t0 + .2); g2.gain.exponentialRampToValueAtTime(.0001, t0 + d + .2); os.connect(lp); lp.connect(g2); g2.connect(o); os.start(t0); os.stop(t0 + d + .3); return; } /* (927) the solidifier: a rising hiss + hum */
  if (k === 'crackle') { const nb = tswNoise(ac); for (let j = 0; j < 28; j++) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), at = t0 + Math.pow(Math.random(), 1.6) * .55; s.buffer = nb; f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(5200 - j * 120 + Math.random() * 900, at); f.frequency.exponentialRampToValueAtTime(700, at + .05); g.gain.setValueAtTime(.09 * (1 - j / 34), at); g.gain.exponentialRampToValueAtTime(.0001, at + .03 + Math.random() * .03); s.connect(f); f.connect(g); g.connect(o); s.start(at, Math.random() * 1.5, .08); } } } catch (e) {} }
function tswNoise(ac) { if (TSW.nb) return TSW.nb; const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return TSW.nb = b; }
function tswTicks(dt) { TSW.tickT -= dt; if (TSW.lockN <= 0 || TSW.tickT > 0) return; try { const ac = audio(); if (!ac || ac.state !== 'running') { TSW.lockN = 0; return; } const o = OUT(), t0 = ac.currentTime, k = Math.min(3, Math.ceil(TSW.lockN / 60));
  for (let j = 0; j < k; j++) { const os = ac.createOscillator(), g = ac.createGain(), at = t0 + j * .009 + Math.random() * .006; os.type = 'triangle'; os.frequency.value = 2400 + Math.random() * 3200; g.gain.setValueAtTime(.035 + Math.random() * .03, at); g.gain.exponentialRampToValueAtTime(.0001, at + .012 + Math.random() * .01); os.connect(g); g.connect(o); os.start(at); os.stop(at + .03); } } catch (e) {} TSW.lockN = Math.max(0, TSW.lockN - 60 * 3); TSW.tickT = .028; }
function tswBed(spd, on, dt) { const B = TSW.snd; if (!B && !(on > 0)) return; try { const ac = audio(); if (!ac || ac.state !== 'running') return;
  if (!TSW.snd && !(typeof sndLoadHold === 'function' && sndLoadHold())) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = tswNoise(ac); s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.value = 600; f2.type = 'highpass'; f2.frequency.value = 180; g.gain.value = 0; s.connect(f); f.connect(f2); f2.connect(g); g.connect(OUT()); s.start(); TSW.snd = { s, f, g, idle: 0 }; }
  const S = TSW.snd, tgt = on * (.04 + .16 * spd); S.g.gain.setTargetAtTime(tgt, ac.currentTime, .08); S.f.frequency.setTargetAtTime(380 + spd * 2600, ac.currentTime, .1);
  if (tgt < .002) { S.idle += dt; if (S.idle > 1.5) { try { S.s.stop(); } catch (e) {} TSW.snd = null; } } else S.idle = 0; } catch (e) {} }
// ---- (989, his: "I like the menu at the bottom + how she shoots down at the buttons; I don't like that after START the next menu covers half the screen. The buttons
// could be 3-D curved cubes WRAPPED AROUND the base she stands on, out a little from it. Spin it like a REVOLVER (that clicking): grab + throw it. Tap one, she SHOOTS
// it, and it transforms into the next menu") THE RING MENU: curved, bevelled blocks on a ring round her pedestal (one per item, a gap off the base), each with its icon +
// label on its outer face; the FRONT one is selected (lit, pushed out). DRAG it sideways to turn it 1:1, FLING it: it coasts (friction RING.fr) then SNAPS to a slot on
// an underdamped spring -- a revolver CLICK at every slot passing the front (pitched by speed), a latch on the snap. TAP a side block: it turns to the front; TAP the
// front one: she SHOOTS it (menuShot, through a proxy at its screen spot) -> the ring folds + unfolds into that item's sub-ring (the MMS table: one data path) with a
// BACK block. Panels that need a real screen (the locker, options, a room / join code) still open theirs. Keys / pad: left-right turn, A / enter shoot, B / esc back.
// Replaces #selmenu + START + the #mm overlay's navigation. Perf LOOK: TITLE MENU RING / OLD (santa.tmenu)
const RING = { uT: { value: 0 }, uFx: { value: 1 }, sfx: (() => { try { return localStorage.getItem('santa.ringsel') !== '0'; } catch (e) { return true; } })(), on: (() => { try { return localStorage.getItem('santa.tmenu') !== 'OLD'; } catch (e) { return true; } })(), root: null, segs: [], items: [], at: 'main', hist: [], theta: 0, omega: 0, st: 'idle', target: 0, det: 0,
  fr: 2.6, k: 70, damp: .6, snapW: 1.6, wMax: 14, drag: null, tr: null, geo: {}, mats: null, sc: 1, tickT: 0, R1: 1.3, R2: 1.58, H: .3, y: -.12, yo: -.2, busy: false };
// (1224) THE FIXED BACK BUTTON (#fixback, styled in index.html): on every ring-menu screen (the PLAY STORY ring + its sub-menus), the same spot in portrait +
// landscape; it does what the ring's BACK block did (rmenuBack: a sub-menu -> its parent, the main ring -> CHOOSE YOUR FIGHTER). Perf LOOK: BACK BUTTON FIXED / RING (santa.backbtn)
const BACKF = { mode: (() => { try { const v = localStorage.getItem('santa.backbtn'); return v === 'RING' ? 'RING' : 'FIXED'; } catch (e) { return 'FIXED'; } })(), el: null };
function backfEl() { if (BACKF.el) return BACKF.el; const b = document.createElement('button'); b.id = 'fixback'; b.setAttribute('aria-label', 'back');
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>BACK</span>';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (RING.tr || RING.busy) return; try { tsfx('cock'); } catch (er) {} marrPress(b); if (MSHOT.busy) return; /* (1249, his: 'every time BACK is pressed, the hero SHOOTS the back button, then tosses the gun to his other hand') */ menuShot(b, () => { rmenuBack(); setTimeout(() => { try { tgaToss(); } catch (er) {} }, 750); }); });
  (document.getElementById('select') || document.body).appendChild(b); return BACKF.el = b; }
function backfTick() { document.body.classList.toggle('arrowfx', MARR.fx); if (!backfTick.w) { backfTick.w = 1; marrWave(document.getElementById('selprev')); marrWave(document.getElementById('selnext')); } if (!(RING.on && RING.root && RING.root.visible && selecting)) document.body.classList.remove('ringarr'); document.body.classList.toggle('artarrows', MARR.art); const on = BACKF.mode === 'FIXED' && selecting && RING.on && RING.root && RING.root.visible && !(FLOW.steps && FLOW.step !== 'mode') && !document.body.classList.contains('mm'); if (on) { const b = backfEl(); if (MARR.art) { const L = document.getElementById('logo'), r = L && L.offsetWidth ? L.getBoundingClientRect() : null; b.style.top = r ? Math.round(document.body.classList.contains('backnew') ? r.top + r.height * .32 - b.offsetHeight / 2 : r.bottom + 4) + 'px' : ''; /* (1446) his new BACK: tucked against the logo's left edge, a third of the way down it (his comp) */ } else b.style.top = ''; } document.body.classList.toggle('fixback', on); } /* (1237) the art BACK sits under the CYANIDE logo's live rect */
// (1234) MENU ARROWS ART: his arrow art on the hero arrows (CSS, body.artarrows) and on the ring's left / right: the 3-D curved arrows hide and two DOM buttons sit on
// their arrowheads' projected spots every frame (rarrTick), tap = the same step (rmenuAct). A press: .press for a beat (the lit copy + a squash). Perf LOOK: MENU ARROWS
const MARR = { fx: (() => { try { return localStorage.getItem('santa.arrowfx') !== '0'; } catch (e) { return true; } })(), art: (() => { try { return localStorage.getItem('santa.marrows') !== 'RING'; } catch (e) { return true; } })(), el: null };
function marrWave(b) { if (!b || b.querySelector('.wv')) return; const w = document.createElement('span'); w.className = 'wv'; const i = document.createElement('span'); i.className = 'wvi'; w.appendChild(i); b.appendChild(w); } /* (1237) the running light */
function marrPress(b) { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 140); }
function rarrEls() { if (MARR.el) return MARR.el; const mk = side => { const b = document.createElement('button'); b.className = 'rarr ' + side; b.setAttribute('aria-label', side === 'l' ? 'previous' : 'next');
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); marrPress(b); try { rmenuAct(side === 'l' ? 'left' : 'right'); } catch (er) {} }); (document.getElementById('select') || document.body).appendChild(b); marrWave(b); return b; };
  return MARR.el = { l: mk('l'), r: mk('r') }; }
const _raV = new THREE.Vector3();
function rarrTick() { const R = RING, on = MARR.art && R.on && R.root && R.root.visible && selecting && R.arrows && !(FLOW.steps && FLOW.step !== 'mode') && !document.body.classList.contains('mm');
  document.body.classList.toggle('artarrows', MARR.art); document.body.classList.toggle('ringarr', !!on); if (R.arrows) for (const A of R.arrows) A.g.visible = !MARR.art && R.st !== 'drag' && !R.tr; if (!on) return; const E = rarrEls();
  for (const A of R.arrows) { A.head.updateWorldMatrix(true, false); A.head.getWorldPosition(_raV); _raV.project(camera); const b = A.sg < 0 ? E.l : E.r, x = (_raV.x + 1) / 2 * innerWidth, y = (1 - _raV.y) / 2 * innerHeight;
    b.style.left = Math.max(36, Math.min(innerWidth - 36, x)).toFixed(1) + 'px'; b.style.top = Math.max(30, Math.min(innerHeight - 30, y)).toFixed(1) + 'px'; b.style.visibility = R.tr ? 'hidden' : ''; } }
function rmenuItems(at) { const S = MMS[at]; let it = (S && S.tiles ? S.tiles.slice() : []).map(T => Object.assign({}, T));
  if (at === 'main') { it = it.filter(T => T.l !== 'PLAY STORY' || true); it.push({ l: 'DEV', s: 'sandboxes', ic: 'gear', f: () => { if (typeof sbOpen === 'function') sbOpen(); } }); } /* (1720, his: DEV opened a one-button submenu) straight to the SANDBOX list (the old KIT is a row in it) */
  if (at === 'dev') it = [['SANDBOX', 'sandbox', 'M9 3h6M10 3v6.5L4.6 18.2A1.8 1.8 0 0 0 6.1 21h11.8a1.8 1.8 0 0 0 1.5-2.8L14 9.5V3M7.2 15h9.6'], ['EXTRAS', 'extras', MMIC.star || MMIC.plus]].map(([l, m, path]) => ({ l, path, f: () => { const b = document.querySelector('#selmenu [data-m=' + m + ']'); if (b) mnavPress(b); } }));
  if ((at !== 'main' || FLOW.steps) && BACKF.mode === 'RING') it.push({ l: 'BACK', ic: null, path: 'M15 5l-7 7 7 7', back: 1 }); /* (1224) FIXED (default): the ring has no BACK slot -- the fixed button does it */ if (at === 'main' && FLOW.steps) it = it.filter(T => T.go !== 'char'); return it; } /* (1116) STEPS: the hero is picked on screen 1 (BACK goes there) */
function rmenuGeo(n) { if (RING.geo[n]) return RING.geo[n]; const span = Math.PI * 2 / n, gap = Math.min(.05, span * .08), a0 = -span / 2 + gap, a1 = span / 2 - gap, R1 = RING.R1, R2 = RING.R2;
  const sh = new THREE.Shape(), P = (r, a) => [r * Math.sin(a), -r * Math.cos(a)], seg = 14; sh.moveTo(...P(R1, a0)); for (let k = 0; k <= seg; k++) sh.lineTo(...P(R2, a0 + (a1 - a0) * k / seg)); for (let k = seg; k >= 0; k--) sh.lineTo(...P(R1, a0 + (a1 - a0) * k / seg)); sh.closePath();
  const blk = new THREE.ExtrudeGeometry(sh, { depth: RING.H - .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .018, bevelSegments: 2, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, .02, 0);
  const lab = new THREE.CylinderGeometry(R2 + .02, R2 + .02, RING.H * .62, 16, 1, true, a0 + .01, a1 - a0 - .02).translate(0, RING.H / 2, 0), rim = new THREE.CylinderGeometry(R2 + .021, R2 + .021, .008, 16, 1, true, a0 + .01, a1 - a0 - .02).translate(0, RING.H - .012, 0), rim2 = new THREE.CylinderGeometry(R2 + .021, R2 + .021, .006, 16, 1, true, a0 + .01, a1 - a0 - .02).translate(0, .03, 0);
  // (chamber pass, his: "the rotating menu buttons -- more detail, aligned with the aesthetic") the ASSEMBLY CHAMBER's language on every block, in the
  // chamber's painted atlas (08e): light-grey chamfered END POSTS (bolts, rust, chipped), a hazard FOOT strip and a pink light GROOVE along the top of the face
  let caps = null; try { const rm = (R1 + R2) / 2, d = R2 - R1 + .05, L = [];
    for (const a of [a0 + .045, a1 - .045]) L.push(chbAt(chbChamfer(.085, RING.H + .03, d, { s: CHT.LGREY, f: CHT.LGREY, t: CHT.LGHAZ, c: .018 }), Math.sin(a) * rm, -.005, Math.cos(a) * rm, a));
    L.push(...chbBand(R2 + .012, .012, R2 + .012, .06, 1, CHT.HAZ, { a0: a0 + .09, span: a1 - a0 - .18, sub: 10 }), ...chbBand(R2 + .012, RING.H - .075, R2 + .012, RING.H - .035, 1, CHT.GLOW, { a0: a0 + .09, span: a1 - a0 - .18, sub: 10, glow: [1.7, .22, 1.35], pulse: .3 }));
    caps = mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g), false); } catch (e) { console.warn('ring caps', e); }
  return RING.geo[n] = { blk, lab, rim, rim2, span, caps }; }
function rmenuLabel(T) { const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d'); g.clearRect(0, 0, 768, 128);
  const path = T.path || (T.ic && MMIC[T.ic]); let x0 = 384; g.font = '900 62px system-ui, sans-serif'; const tw = g.measureText(T.l).width, iw = path ? 76 : 0, tot = tw + iw; x0 = 384 - tot / 2;
  if (path) { g.save(); g.translate(x0, 30); g.scale(2.8, 2.8); g.strokeStyle = '#e8fdff'; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; try { g.stroke(new Path2D(path)); } catch (e) {} g.restore(); }
  g.fillStyle = T.soon ? '#7a8a90' : '#ffffff'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,240,255,.8)'; g.shadowBlur = 10; g.fillText(T.l, x0 + iw, 66);
  if (T.soon) { g.font = '800 20px system-ui, sans-serif'; g.fillStyle = '#ffb020'; g.shadowBlur = 0; g.fillText('SOON', x0 + iw, 104); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// (1005) a swappable TITLE IMAGE per item: images/ui/menu/<id>.webp (id = the label, lower-case, words joined by _ : play_story, online, robugs, character, locker,
// options, dev, sandbox, cube_zone, extras, back, 1v1, private_match, co_op ...); until he drops one in, the painted text label shows
// (1008) PLATE COLOUR: COLOUR (his multicolour plates as painted) / BRAND -- a shader maps every plate's hues onto his cyan <-> magenta brand ramp (whites + greys kept),
// so both sets compare on the phone without remaking them. Perf LOOK (santa.platecol)
RING.brand = { value: (() => { try { return localStorage.getItem('santa.platecol') === 'BRAND' ? 1 : 0; } catch (e) { return 0; } })() };
function rmenuBrand(m) { m.onBeforeCompile = sh => { sh.uniforms.uBrand = RING.brand; sh.fragmentShader = 'uniform float uBrand;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 if (uBrand > .5) { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx > 1e-4 ? (mx - mn) / mx : 0.; float h = 0.; if (mx - mn > 1e-4) { if (mx == c.r) h = mod((c.g - c.b) / (mx - mn), 6.); else if (mx == c.g) h = (c.b - c.r) / (mx - mn) + 2.; else h = (c.r - c.g) / (mx - mn) + 4.; } h /= 6.;
   float k = .5 + .5 * sin(6.2832 * (h - .08)); vec3 brand = mix(vec3(.1, .95, 1.), vec3(1., .2, .85), k) * mx; diffuseColor.rgb = mix(c, brand, smoothstep(.15, .45, sat)); }
 { vec3 c2 = diffuseColor.rgb; float gy = dot(c2, vec3(.299, .587, .114)); c2 = mix(vec3(gy), c2, .6 + .4 * uSel) * (.55 + .45 * uSel); /* (1236) not focused: dim + a little grey */
   float ph = fract(uT / 1.5) * 1.7 - .35, bx = (vMapUv.x - ph) + (vMapUv.y - .5) * .22, band = exp(-bx * bx / .0035) * uSel * uFx; /* focused: a light sweep across the face */
   diffuseColor.rgb = c2 + vec3(.85, 1., 1.) * band * .85 * smoothstep(.05, .5, diffuseColor.a); }`); sh.fragmentShader = 'uniform float uSel;\nuniform float uT;\nuniform float uFx;\n' + sh.fragmentShader; sh.uniforms.uSel = m.userData.uSel; sh.uniforms.uT = RING.uT; sh.uniforms.uFx = RING.uFx; }; m.userData.uSel = { value: 1 }; m.customProgramCacheKey = () => 'rmbrand2'; return m; }
function rmenuId(T) { return String(T.l || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
/* (1730, orchestrator) MENU LABELS: PLATES (images/ui/menu/plates/<id>) / PANEL (images/ui/menu/panel/<id>, the BACK-button style; any id missing there falls back to its plate);
   MENU LABEL STYLE TEST: OFF / FUI / MECH / HOLO swaps only the STORY label for images/ui/menu/styles/story_<x>. Perf LOOK switches (santa.mlabels / santa.mlstyle); a flip reloads the title. */
const MLAB = (() => { const g = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }; return { mode: g('santa.mlabels', 'PLATES'), style: g('santa.mlstyle', 'OFF') }; })();
function mlabUrls(id) { const B = './images/ui/menu/', v = '.webp?v=' + BUILD, pid = id === 'play_story' ? 'story' : id, L = [];
  if (pid === 'story' && MLAB.style !== 'OFF') L.push(B + 'styles/story_' + MLAB.style.toLowerCase() + v);
  if (MLAB.mode === 'PANEL') L.push(B + 'panel/' + pid + v); L.push(B + 'plates/' + id + v); if (MLAB.mode !== 'PANEL') L.push(B + 'panel/' + pid + v); /* (1844) a label with no plate (QUICK PLAY) uses its panel art, not text */ return L; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const mk = (lab, key, opts, get, set) => { const b = document.createElement('button'), l = () => b.textContent = lab + ': ' + get(); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const v = opts[(opts.indexOf(get()) + 1) % opts.length]; set(v); try { localStorage.setItem(key, v); } catch (er) {} l(); setTimeout(() => location.reload(), 150); }); perfRow('TITLE', b); };
  mk('MENU LABELS', 'santa.mlabels', ['PLATES', 'PANEL'], () => MLAB.mode, v => MLAB.mode = v); mk('MENU LABEL STYLE TEST', 'santa.mlstyle', ['OFF', 'FUI', 'MECH', 'HOLO'], () => MLAB.style, v => MLAB.style = v); }, 0);
/* (2085, Colin: "some buttons (HAZARD CITY and others) show without their images until I click them") the plates load ONCE per id (rmenuPlateLoad, every waiter queued),
   are PRELOADED for every menu at the title's boot (rmenuPreload), and a plate that arrives is applied to EVERY live segment showing that id -- the segment it was asked
   for may have been rebuilt meanwhile (the ring re-sets on open / spin-in), which left the new one on its text label until a click re-set the ring */
function rmenuPlateLoad(id, cb) { const C = RING.imgs || (RING.imgs = {}), W = RING.plW || (RING.plW = {}); if (C[id] === null) return; if (C[id]) { if (cb) cb(C[id]); return; } if (W[id]) { if (cb) W[id].push(cb); return; } W[id] = cb ? [cb] : [];
  const urls = mlabUrls(id), fin = P => { C[id] = P; const L = W[id] || []; delete W[id]; if (P) { for (const f of L) try { f(P); } catch (e) {} for (const sg of RING.segs || []) if (rmenuId(sg.T) === id && sg.lab.parent && sg.plate !== P) rmenuApply(sg, P); } };
  const tryLoad = k => new THREE.TextureLoader().load(urls[k], t => { C.url = C.url || {}; C.url[id] = urls[k]; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = 1; const im = t.image, iw = im.width || 580, ih = im.height || 240, asp = iw / ih;
    let col = new THREE.Color(0, 1, 1); try { const c = document.createElement('canvas'); c.width = 48; c.height = 20; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 48, 20); const d = g.getImageData(0, 0, 48, 20).data; let r = 0, gg = 0, b = 0, n = 0;
      for (let k = 0; k < d.length; k += 4) { const R = d[k], G = d[k + 1], B = d[k + 2], A = d[k + 3], mx = Math.max(R, G, B), mn = Math.min(R, G, B); if (A > 200 && mx > 150 && mx - mn > 90) { r += R; gg += G; b += B; n++; } } if (n) col = new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace); } catch (e) {}
    const rimM = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2), toneMapped: false, depthTest: false, transparent: true });
    try { if (renderer.initTexture) renderer.initTexture(t); } catch (e) {}   /* uploaded now, not on the first frame it shows */
    fin({ tex: t, geos: {}, asp, iw, col, rimM }); }, undefined, () => { if (k + 1 < urls.length) tryLoad(k + 1); else fin(null); }); tryLoad(0); }
function rmenuPreload() { const ids = new Set(); for (const at in MMS) { try { for (const T of rmenuItems(at)) ids.add(rmenuId(T)); } catch (e) {} } for (const id of ids) rmenuPlateLoad(id); RING.preN = ids.size; }
setTimeout(() => { if (window.JAX) window.JAX.rmenu = { RING, set: (at, i) => rmenuSet(at, i), build: () => { if (!RING.root) rmenuBuild(); }, preload: rmenuPreload }; }, 0);
/* (2085) the preload starts at the TITLE's boot (the ring itself is only built when its menu first opens -- which is why the plates were late) */
(function plPre() { try { if (typeof selecting !== 'undefined' && selecting && typeof renderer !== 'undefined' && document.body.classList.contains('flowfighter')) { rmenuPreload(); return; } } catch (e) {} setTimeout(plPre, 500); })();
function rmenuImg(T, seg) { const id = rmenuId(T); rmenuPlateLoad(id, P => { if (seg.lab.parent) rmenuApply(seg, P); }); }
function rmenuApply(seg, P) { { const lab = seg.lab; if (!lab.parent) return; if (lab.material.map && !lab.material.map.userData.shared) lab.material.map.dispose(); const n = RING.n, rr = RING.R2 + .025; if (!P.geos[n]) { const arc = rr * RING.span * .94, wp = Math.min(arc, RING.H * 1.12 * P.asp) * clamp(P.iw / 580, .55, 1.12), hp = wp / P.asp; P.geos[n] = new THREE.CylinderGeometry(rr, rr, hp, 20, 1, true, -wp / rr / 2, wp / rr).translate(0, RING.H / 2, 0); } lab.geometry = P.geos[n]; lab.material.map = P.tex; lab.material.needsUpdate = true; seg.plate = P;
    /* (1236) the SELECTED glow: a halo in the plate's own silhouette (the same image, larger, just behind it, additive, softened by a few taps) -- no glow disc */
    P.hgeos = P.hgeos || {}; if (!P.hgeos[n]) { const g0 = P.geos[n]; g0.computeBoundingBox(); const hb = g0.boundingBox, hp2 = (hb.max.y - hb.min.y) * 1.2, rr2 = rr - .012, wa = (lab.geometry.parameters.thetaLength) * 1.09; P.hgeos[n] = new THREE.CylinderGeometry(rr2, rr2, hp2, 20, 1, true, -wa / 2, wa).translate(0, RING.H / 2, 0); }
    if (!seg.halo) { const hm = new THREE.MeshBasicMaterial({ map: P.tex, color: P.col.clone().multiplyScalar(2.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
      hm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `float ha = 0.; for (int i = 0; i < 8; i++) { float an = float(i) * .7854; ha = max(ha, texture2D(map, vMapUv + vec2(cos(an), sin(an)) * vec2(.012, .03)).a); }
        ha = max(ha, texture2D(map, vMapUv).a); diffuseColor = vec4(diffuse, opacity * ha);`); }; hm.customProgramCacheKey = () => 'rmhalo';
      seg.halo = new THREE.Mesh(P.hgeos[n], hm); seg.halo.userData.ri = lab.userData.ri; seg.halo.position.copy(lab.position); seg.halo.renderOrder = lab.renderOrder - 1; lab.parent.add(seg.halo); }
    else { seg.halo.geometry = P.hgeos[n]; seg.halo.material.map = P.tex; seg.halo.material.color.copy(P.col).multiplyScalar(2.4); seg.halo.material.needsUpdate = true; }
    for (const k of ['rim', 'rim2']) { seg[k].material = P.rimM; } }
}
function rmenuBuild() { const root = new THREE.Group(); root.userData.tkeep = 1; stage.add(root); RING.root = root;
  // (1005, his: "design that wheel more cyberpunk, robotic, cool, textured") a painted METAL PANEL map (seams, bolts, vents, a hazard band) on every block, edge strips top +
  // bottom, an inner HUB TRACK it rides on (its emissive dashes run with the spin), and two LOCKING PINS that shoot into the front block on the snap
  const panel = twCanvas(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3a46'); gr.addColorStop(.5, '#24232d'); gr.addColorStop(1, '#16151c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 3; for (const x of [0, 128, 256, 384, 511]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.beginPath(); g.moveTo(0, 86); g.lineTo(w, 86); g.moveTo(0, 196); g.lineTo(w, 196); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (const x of [2, 130, 258, 386]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let x = 0; x < w; x += 128) for (const y of [12, 74, 98, 184]) for (const dx of [12, 116]) { g.fillStyle = '#0c0c10'; g.beginPath(); g.arc(x + dx, y, 5, 0, 7); g.fill(); g.fillStyle = '#6a6876'; g.beginPath(); g.arc(x + dx - 1, y - 1, 3, 0, 7); g.fill(); }
    for (let x = 0; x < w; x += 128) for (let k = 0; k < 5; k++) { g.fillStyle = '#0a0a0e'; g.fillRect(x + 34 + k * 13, 112, 7, 60); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 34 + k * 13, 112, 7, 2); }
    for (let x = -40; x < w; x += 40) { g.fillStyle = (x / 40) % 2 ? '#c89a22' : '#151309'; g.beginPath(); g.moveTo(x, 236); g.lineTo(x + 20, 236); g.lineTo(x + 40, 256); g.lineTo(x + 20, 256); g.fill(); } });
  panel.wrapS = panel.wrapT = THREE.RepeatWrapping; panel.repeat.set(2.2, 3.2);
  /* (chamber pass) repainted in the chamber's palette: worn purple gunmetal plates, orange bolts, rust runs, chipped light edges, vent slots, a hazard band */
  { const c = panel.image, g = c.getContext('2d'), w = c.width, h = c.height, R = (() => { let q = 7; return () => (q = q * 16807 % 2147483647) / 2147483647; })();
    g.fillStyle = '#4a4352'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1400; k++) { const v = 60 + R() * 50 | 0; g.fillStyle = `rgba(${v},${v - 6},${v + 8},${R() * .18})`; g.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 2); }
    for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(230,220,240,.35)'; g.fillRect(x + 3, 0, 2, h); for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(210,204,216,.8)'; g.fillRect(x + 3 + R() * 4, R() * h, 2 + R() * 4, 2 + R() * 5); } }
    for (const y of [0, 120, 250]) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(230,220,240,.3)'; g.fillRect(0, y + 3, w, 2); }
    for (let x = 0; x < w; x += 128) for (const y of [14, 106, 136, 236]) for (const dx of [14, 112]) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(x + dx + 1, y + 1, 4.5, 0, 7); g.fill(); g.fillStyle = '#c98a3a'; g.beginPath(); g.arc(x + dx, y, 3.4, 0, 7); g.fill(); }
    for (let k = 0; k < 10; k++) { const x = R() * w, y = R() * h * .7, l = 20 + R() * 60, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(150,70,25,.7)'); gr.addColorStop(1, 'rgba(110,50,20,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + R() * 5, l); }
    for (let x = 0; x < w; x += 128) for (let k = 0; k < 4; k++) { g.fillStyle = '#100c14'; g.fillRect(x + 40 + k * 12, 150, 7, 46); }
    for (let x = -40; x < w; x += 36) { g.fillStyle = '#e8a91c'; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 18, 256); g.lineTo(x + 36, 232); g.lineTo(x + 18, 232); g.fill(); } g.fillStyle = '#16121a'; g.fillRect(0, 228, w, 4);
    panel.needsUpdate = true; }
  const panelE = twCanvas(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 128) { g.fillStyle = '#ff2bd6'; g.fillRect(x + 36, 206, 56, 8); g.fillStyle = '#ffd2f6'; g.fillRect(x + 40, 208, 48, 4); } }); panelE.wrapS = panelE.wrapT = THREE.RepeatWrapping; panelE.repeat.copy(panel.repeat);
  try { const A = chbAtlas(); RING.capM = new THREE.MeshStandardMaterial({ map: A.map, emissiveMap: A.emi, emissive: 0xffffff, metalness: .55, roughness: .5, depthTest: false, transparent: true }); } catch (e) { RING.capM = null; }
  RING.mats = { blk: new THREE.MeshStandardMaterial({ color: 0xd8d0e0, map: panel, metalness: .6, roughness: .5, emissive: new THREE.Color(0, 0, 0), emissiveMap: panelE }), rim: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.2, 2.6), toneMapped: false, depthTest: false, transparent: true }) };
  { const dash = twCanvas(512, 8, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h); }); dash.wrapS = THREE.RepeatWrapping; dash.repeat.set(6, 1);
    const tr = new THREE.Group(); const base = new THREE.Mesh(new THREE.TorusGeometry(RING.R1 - .07, .045, 6, 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x15141b, metalness: .85, roughness: .3, depthTest: false, transparent: true })), lit = new THREE.Mesh(new THREE.TorusGeometry(RING.R1 - .07, .047, 4, 96, Math.PI * 2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: dash, color: new THREE.Color(.25, 1.6, 2.1), transparent: true, blending: THREE.AdditiveBlending, toneMapped: false, depthTest: false, depthWrite: false, opacity: .8 }));
    base.renderOrder = 18; lit.renderOrder = 19; tr.add(base); /* (1011, his: "I don't get what's going on with that striped band") the lit dash strip is gone: only the dark rail under the blocks stays */ tr.position.y = RING.H * .38; root.add(tr); RING.track = tr; RING.dash = dash; }
  { const pm = new THREE.MeshStandardMaterial({ color: 0xc8ccd8, metalness: .95, roughness: .2, depthTest: false, transparent: true }); RING.pins = [-1, 1].map(sg => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .12, 10).rotateZ(Math.PI / 2), pm); m.renderOrder = 60; root.add(m); return { m, sg }; }); }
  // (1011, his: "the wheel arrows should CURVE with the wheel, LOWER than it, overlapping a little -- they must belong to the wheel, not a second copy of the hero arrows")
  // two curved arrows riding the wheel's lower front edge, out from the front block both ways, each a bent tube + an arrowhead along the curve; tap = one slot
  { const am = new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 2.2, 2.6), toneMapped: false, depthTest: false, transparent: true }); RING.arrows = [-1, 1].map(sg => { const g = new THREE.Group(), r = RING.R2 + .1, y = -.07, a0 = sg * .14, a1 = sg * .62, pts = [];
      for (let k = 0; k <= 16; k++) { const a = a0 + (a1 - a0) * k / 16; pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .036, 6, false), am), head = new THREE.Mesh(new THREE.ConeGeometry(.1, .22, 10), am), tan = new THREE.Vector3(Math.cos(a1) * sg, 0, -Math.sin(a1) * sg).normalize();
      head.position.copy(pts[16]).addScaledVector(tan, .07); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan); for (const m of [tube, head]) { m.renderOrder = 80; m.userData.ra = sg; } g.add(tube, head); root.add(g); return { g, sg, tube, head }; }); RING.arrowM = am; }
  { const H = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x1a1922, metalness: .8, roughness: .35, depthTest: false, transparent: true }), glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.4, 2.8), toneMapped: false, depthTest: false, transparent: true });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .03, 24), dark), doorG = new THREE.BoxGeometry(.15, .02, .3), dl = new THREE.Mesh(doorG, dark), dr = new THREE.Mesh(doorG, dark), stem = new THREE.Mesh(new THREE.CylinderGeometry(.03, .045, 1, 12).translate(0, .5, 0), dark), cap = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .025, 16), glowM), core = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .01, 20), glowM);
    for (const m of [plate, dl, dr, stem, cap, core]) m.renderOrder = 70; core.position.y = .016; dl.position.y = dr.position.y = .03; H.add(plate, core, dl, dr, stem, cap); H.visible = false; root.add(H); RING.hatch = { H, dl, dr, stem, cap, core }; }
  try { rmenuPreload(); } catch (e) { console.warn('[menu plates]', e); }   /* (2085) every menu's plates, now -- set on first render */
  rmenuSet('main', true); RING.theta = -RING.span * 2.5; RING.target = 0; RING.st = 'snap'; RING.det = Math.round(RING.theta / RING.span); } /* (1003) it SPINS IN on arrival (clicks) */
// (1178, his: "the button ring is going in front of the character's body and feet. The front of the buttons needs to be in front, but the back of the ring should
// be behind him") every ring piece was drawn as UI (depthTest off) so its far half painted over his shins + feet. Now per frame, per block: a block whose centre
// is FARTHER from the camera than the hero (camera space; so a portrait <-> landscape flip or a camera move re-sorts it) depth-tests -- he hides it; a nearer
// block stays drawn over everything (the front, selected button is never cut by his feet). Shared materials (the pink rim, a plate's rim, the chamber caps)
// get a per-block copy that follows the shared one's colour. The dark rail under the blocks always depth-tests. Perf LOOK: RING DEPTH (santa.rdepth)
RING.depth = (() => { try { return localStorage.getItem('santa.rdepth') !== '0'; } catch (e) { return true; } })();
const _rdV = new THREE.Vector3();
function rmenuDepth() { const R = RING; if (!R.root || !model || typeof camera === 'undefined') return; camera.updateMatrixWorld(); const inv = camera.matrixWorldInverse;
  const hz = model.getWorldPosition(_rdV).applyMatrix4(inv).z, rm = (R.R1 + R.R2) / 2; R.backN = 0;
  for (const sg of R.segs) { const a = sg.g.rotation.y; _rdV.set(Math.sin(a) * rm, R.H * .5, Math.cos(a) * rm); R.root.localToWorld(_rdV); const back = R.depth && _rdV.applyMatrix4(inv).z < hz - .05; if (back) R.backN++;
    for (const m of [sg.blk, sg.lab, sg.rim, sg.rim2, sg.cap, sg.halo]) { if (!m) continue; if (m === sg.halo) { if (m.material.depthTest !== back) m.material.depthTest = back; continue; } if (m !== sg.blk && m !== sg.lab) { if (m.userData.own !== m.material) { m.userData.src = m.material; m.material = m.material.clone(); m.userData.own = m.material; } if (m.userData.src.color) m.material.color.copy(m.userData.src.color).multiplyScalar(m === sg.cap ? 1 : (sg.rimK ?? 1)); }
      if (m.material.depthTest !== back) m.material.depthTest = back; } }
  if (R.track) R.track.traverse(o => { if (o.material && o.material.depthTest !== R.depth) o.material.depthTest = R.depth; }); }
function rmenuSet(at, instant) { const R = RING; for (const s of R.segs) { R.root.remove(s.g); if (s.lab.material.map && !s.lab.material.map.userData.shared) s.lab.material.map.dispose(); s.lab.material.dispose(); s.blk.material.dispose(); for (const m of [s.rim, s.rim2, s.cap]) if (m && m.userData.own === m.material) m.material.dispose(); if (s.halo) s.halo.material.dispose(); }
  R.segs = []; R.at = at; R.items = rmenuItems(at); const n = Math.max(R.items.length, 5), G = rmenuGeo(n); R.n = n; R.span = G.span;
  R.items.forEach((T, i) => { const g = new THREE.Group(), blk = new THREE.Mesh(G.blk, Object.assign(R.mats.blk.clone(), { depthTest: false, transparent: true })), lab = new THREE.Mesh(G.lab, rmenuBrand(new THREE.MeshBasicMaterial({ map: rmenuLabel(T), transparent: true, toneMapped: false, depthWrite: false, depthTest: false }))), rim = new THREE.Mesh(G.rim, R.mats.rim);
    const rim2 = new THREE.Mesh(G.rim2, R.mats.rim), pv = new THREE.Group(); pv.position.z = R.R1; const cap = G.caps && R.capM ? new THREE.Mesh(G.caps, R.capM) : null; for (const m of [blk, lab, rim, rim2, cap]) { if (!m) continue; m.userData.ri = i; m.position.z = -R.R1; pv.add(m); } g.add(pv); R.root.add(g); const seg = { g, pv, blk, lab, rim, rim2, cap, T, pop: 0, h: instant ? 0 : 1 }; R.segs.push(seg); rmenuImg(T, seg); }); /* (1005) each block hinges at its inner bottom edge (pv) for the unfold */
  R.theta = R.target = 0; R.omega = 0; R.st = 'idle'; R.det = 0; }
function rmenuFront() { const n = RING.n, i = ((Math.round(RING.theta / RING.span) % n) + n) % n; return i < RING.items.length ? i : -1; }
function rmenuClick(heavy) { if (heavy) { tsfx('latch'); return; } const now = performance.now() / 1000; if (now - RING.tickT < .035) return; RING.tickT = now; tsfx('rclick', Math.abs(RING.omega)); }
// (1516, his: 'the CHOSEN button stays broken right through the transition -- only rebuild it if the player comes back to that screen') a shot plate stays shattered (label + halo off)
// till the ring has been away (another step / screen / the game) and is shown again; a fallback rebuilds it if nothing moved on in SHOTKEEP.max s. SHOT BUTTON STAYS BROKEN switch
const SHOTKEEP = { on: (() => { try { return localStorage.getItem('santa.shotkeep') !== '0'; } catch (e) { return true; } })(), max: 20 };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SHOT BUTTON STAYS BROKEN: ' + (SHOTKEEP.on ? 'ON (till you come back)' : 'OFF (rebuilds at once)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHOTKEEP.on = !SHOTKEEP.on; try { localStorage.setItem('santa.shotkeep', SHOTKEEP.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
function rmenuHeld() { const R = RING, now = performance.now(), back = R.away; R.away = false; for (const s of R.segs || []) if (s.held && (back || !R.tr && !R.busy && now - s.held > SHOTKEEP.max * 1000)) { s.held = 0; s.shotT = 0; if (s.lab) s.lab.visible = true; } } /* a ring transform rebuilds its plates (rmenuSet), so a submenu and BACK come back whole */
/* (1611, his on the DESKTOP select: "the name card is off to the side, the thing that holds the name card in vertical mode is massive ... in front of the player
   and not even being used ... CHOOSE YOUR BADDIE off to the left, the card off to the right -- amateur hour") SELECT WIDE LAYOUT (any landscape window, phone or desktop):
   SPLIT (default) = the hero centred in the RIGHT half (the title camera aims her there: selWideX, 10), the LEFT half one centred column top to bottom: the CYANIDE
   logo, CHOOSE YOUR BADDIE, the name card, the hero arrows, SELECT, evenly spaced; the plinth's 3-D card HOLDER is not drawn (nothing goes in it here).
   CENTRED = built like portrait: logo + title centred at the top, the 3-D card IN its holder under her, the arrows either side, SELECT bottom centre.
   OLD = the 1321 panels. Perf LOOK: SELECT WIDE LAYOUT (santa.selwide). Portrait is never touched */
const SELWIDE = { mode: (() => { try { const v = localStorage.getItem('santa.selwide'); return v === 'CENTRED' || v === 'OLD' ? v : 'SPLIT'; } catch (e) { return 'SPLIT'; } })(), key: '', set: [] };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), L = ['SPLIT', 'CENTRED', 'OLD'], lb = () => b.textContent = 'SELECT WIDE LAYOUT: ' + SELWIDE.mode; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELWIDE.mode = L[(L.indexOf(SELWIDE.mode) + 1) % L.length]; try { localStorage.setItem('santa.selwide', SELWIDE.mode); } catch (er) {} SELWIDE.key = ''; lb(); }); perfRow('LOOK', b); }, 0);
function selWideOn() { return selecting && innerWidth > innerHeight && document.body.classList.contains('flowfighter') ? SELWIDE.mode : null; }
function selWideX() { return selWideOn() === 'SPLIT' ? .5 : selWideOn() === 'CENTRED' ? 0 : null; } /* ndc across: .5 = the centre of the right half */
function selWideBack() { return selWideOn() === 'CENTRED' ? 1.28 : 1; } /* (10) CENTRED: the camera a step back so a tall hero clears the logo */
function selWideCard3d() { return innerWidth <= innerHeight || selWideOn() === 'CENTRED'; } /* (08e) where the plinth card shows */
function selWideApply() { const m = selWideOn(), W = innerWidth, H = innerHeight, step = FLOW.step || '', nc = document.body.classList.contains('namecard'), k = [m, W, H, step, nc, window.DKS || 1, document.body.classList.contains('ncard3d')].join(':');
  try { if (typeof CHB !== 'undefined' && CHB.layers && CHB.layers.card && CHB.layers.card.g) CHB.layers.card.g.visible = m !== 'SPLIT'; } catch (e) {} /* SPLIT: no empty holder in front of her */
  if (k === SELWIDE.key) return; SELWIDE.key = k;
  const put = (el, P) => { if (!el) return; for (const p in P) el.style.setProperty(p, P[p], 'important'); if (!SELWIDE.set.includes(el)) SELWIDE.set.push(el); };
  for (const el of SELWIDE.set.splice(0)) for (const p of ['left', 'top', 'right', 'bottom', 'width', 'height', 'transform', 'translate', 'margin', 'visibility']) el.style.removeProperty(p); /* back to the stylesheet first */
  if (!m || m === 'OLD') return;
  const logo = document.querySelector('#select .title'), ttl = FLOW.el, tImg = ttl && ttl.querySelector('img.stl'), card = document.getElementById('selcard'), nm = document.getElementById('selname'), pv = document.getElementById('selprev'), nx = document.getElementById('selnext'), go = FLOW.btn;
  if (m === 'CENTRED') { const lw = Math.min(W * .3, H * .36), my = H * .04; put(logo, { left: (W / 2 - lw / 2) + 'px', top: my + 'px', width: lw + 'px', right: 'auto', transform: 'none' });
    if (ttl) { const tw = Math.min(W * .24, H * .32); put(ttl, { left: (W / 2 - tw / 2) + 'px', top: (my + lw * .394 + H * .012) + 'px', transform: 'none' }); if (tImg) put(tImg, { width: tw + 'px' }); }
    if (card && document.body.classList.contains('ncard3d')) put(card, { visibility: 'hidden' }); return; } /* the 3-D card is in its holder: no DOM copy */
  /* SPLIT: the left column */
  const cx = W * .25, cw = W * .5, my = H * .045, dk = window.DKS || 1;
  const lw = Math.min(cw * .6, H * .4), lh = lw * .394, tw = Math.min(cw * .56, H * .4), th = tw * .15, cdw = Math.min(cw * .74, H * .6), cdh = cdw / 3,
    ah = (pv && pv.offsetHeight) || 46 * dk, aw = (pv && pv.offsetWidth) || 58 * dk, gw = Math.min(cw * .56, H * .5), gh = gw * (go && go.offsetWidth ? go.offsetHeight / go.offsetWidth : .27);
  const items = [lh, th, cdh, ah, gh], sum = items.reduce((a, b) => a + b, 0), gap = Math.max(H * .02, Math.min(H * .07, (H - 2 * my - sum) / (items.length - 1))), y0 = Math.max(my, (H - sum - gap * (items.length - 1)) / 2);
  let y = y0; const at = [];
  for (const h of items) { at.push(y); y += h + gap; }
  put(logo, { left: (cx - lw / 2) + 'px', top: at[0] + 'px', width: lw + 'px', right: 'auto', transform: 'none', margin: '0' });
  if (ttl) { put(ttl, { left: (cx - tw / 2) + 'px', top: at[1] + 'px', transform: 'none' }); if (tImg) put(tImg, { width: tw + 'px' }); }
  if (card) put(card, { left: (cx - cdw / 2) + 'px', top: at[2] + 'px', width: cdw + 'px', right: 'auto' });
  if (nm && !nc) put(nm, { left: (cx - cdw / 2) + 'px', top: (at[2] + cdh / 2 - 16) + 'px', width: cdw + 'px', right: 'auto' });
  const ag = Math.max(24, cw * .08); if (pv) put(pv, { left: (cx - ag / 2 - aw) + 'px', top: at[3] + 'px', translate: 'none', transform: 'none', margin: '0' }); if (nx) put(nx, { left: (cx + ag / 2) + 'px', top: at[3] + 'px', translate: 'none', transform: 'none', margin: '0' });
  if (go) put(go, { left: (cx - gw / 2) + 'px', top: at[4] + 'px', bottom: 'auto', width: gw + 'px', transform: 'none' });
  const ph = document.getElementById('padhint'); if (ph) ph.style.setProperty('--cx', cx + 'px'); }
function rmenuTick(dt) { try { backfTick(); } catch (e) {} try { selWideApply(); } catch (e) { if (!SELWIDE.err) { SELWIDE.err = 1; console.warn('select wide', e); } } if (FLOW.el && document.body.classList.contains('flowfighter')) { const row = document.querySelector('#select .row'), r = row && row.getBoundingClientRect(); if (r && r.height) { if (innerWidth > innerHeight) { if (!(typeof selWideOn === 'function' && selWideOn() && selWideOn() !== 'OLD')) FLOW.el.style.top = FLOW.el.style.left = ''; } /* (1611) SELECT WIDE places it itself */ /* (1321) landscape: the CSS left panel places it, under the logo */ else { const g = SELLOGO.low && FLOW.btn && FLOW.btn.offsetParent !== null ? FLOW.btn.getBoundingClientRect() : null; FLOW.el.style.top = Math.round(g && g.height ? g.top - FLOW.el.offsetHeight - 6 * innerHeight / 852 : r.top - FLOW.el.offsetHeight - 6) + 'px'; FLOW.el.style.left = Math.round(r.left + r.width / 2) + 'px'; } } } /* (1540, his: 'the logo should move LOWER') portrait: just above SELECT, under the name card (08e fits the card above it), never over the hero. SELECT LOGO: LOW / OLD */ /* (1120) the title sits right ABOVE the hero's name row: never over the logo or her */
  if (selecting !== FLOW.was) { FLOW.was = selecting; if (selecting && FLOW.steps) flowStart(); else flowUi(); } const R = RING, want = R.on && selecting && !(typeof MM !== 'undefined' && MM.at) && !(typeof LOCK !== 'undefined' && LOCK.open) && !(FLOW.steps && FLOW.step !== 'mode');
  document.body.classList.toggle('ringmenu', R.on && selecting); if (!want) { if (R.root) { if (R.root.visible) R.away = true; R.root.visible = false; } if (R.chev) for (const c of R.chev) c.style.display = 'none'; return; } if (!R.root) rmenuBuild(); const root = R.root; root.visible = true; rmenuHeld(); dt = Math.min(dt, .05);
  // the spin: coast -> snap, a click per slot
  if (R.st === 'coast') { R.theta += R.omega * dt; R.omega *= Math.exp(-R.fr * dt); if (Math.abs(R.omega) < R.snapW) { R.st = 'snap'; R.target = Math.round(R.theta / R.span) * R.span; } }
  else if (R.st === 'snap') { const c = 2 * Math.sqrt(R.k) * R.damp, a = R.k * (R.target - R.theta) - c * R.omega; R.omega += a * dt; R.theta += R.omega * dt; if (Math.abs(R.target - R.theta) < .002 && Math.abs(R.omega) < .05) { R.theta = R.target; R.omega = 0; R.st = 'idle'; rmenuClick(true); } }
  const det = Math.round(R.theta / R.span); if (det !== R.det) { R.det = det; if (R.st !== 'idle') rmenuClick(false); }
  // placed at her pad, facing the camera, sized so the front block reads on this screen
  selRoot.getWorldPosition(_tgaX); const back = camera.getWorldDirection(_tgbX); back.y = 0; back.normalize(); root.position.copy(_tgaX); root.rotation.set(0, Math.atan2(-back.x, -back.z), 0);
  { const r0 = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), a = _tgaX.clone().project(camera), b = _tgaX.clone().add(r0).project(camera), ppm = Math.max(1, Math.abs(b.x - a.x) * innerWidth / 2), wantPx = Math.min(.36 * innerWidth, .24 * innerHeight); R.sc = clamp(Math.min(wantPx / (ppm * R.R2 * R.span), .31 * innerWidth / (ppm * R.R2 * Math.sin(Math.min(1.3, R.span * 1.15)))), .6, 1.7); } /* (1003) the NEIGHBOURS stay on screen: it must read as a wheel */
  root.scale.setScalar(R.sc); root.position.y += R.yo; root.updateMatrixWorld(true);
  { const fp = new THREE.Vector3(0, R.H / 2 * R.sc, R.R2 * R.sc).applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y).add(root.position).project(camera), cy = (1 - fp.y) / 2 * innerHeight, want = innerHeight * (innerWidth > innerHeight ? .83 : .86), r0 = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), a = root.position.clone().project(camera), b = root.position.clone().add(r0).project(camera), ppmY = Math.max(1, Math.abs(b.y - a.y) * innerHeight / 2);
    R.yo = clamp(R.yo + (cy - want) / ppmY * Math.min(1, dt * 8), -.6, .25); /* never under the stage floor */ } /* (989) the front block sits low on the screen (where START was), below her name, in either orientation */
  // the fold / unfold of a transform
  // (1005, his: "the old menu folds away and the new one folds out of it, like something floating in space: a little port opens, something comes out, then something folds
  // out of that and goes round in a circle, like panels turning into a satellite") THE DEPLOY: the old blocks HINGE shut inward, the sides first (0 - .34 s); a HATCH at the
  // front opens + a STEM extends out of it, its cap lit (.3 - .55); the new blocks HINGE OUT one by one from the front round both ways while the wheel spins into place
  // (.5 - 1.05); the stem retracts + the hatch shuts. BACK runs the same deploy into the menu it came from
  const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; let trSpin = 0, hatchK = 0, stemK = 0;
  if (R.tr) { R.tr.t += dt; const u = R.tr.t, fr = rmenuFront(), rel = i => { const d = ((i - Math.max(0, fr)) % R.n + R.n) % R.n; return Math.min(d, R.n - d); };
    if (!R.tr.done) { const mx = Math.floor(R.n / 2); R.segs.forEach((s, i) => { s.h = sm((mx - rel(i)) * .04, (mx - rel(i)) * .04 + .2, u); }); if (u >= .34) { R.tr.done = true; rmenuSet(R.tr.to); for (const s of R.segs) s.h = 1; tsfx('cock'); } }
    else { R.segs.forEach((s, i) => { const d0 = .5 + rel(i) * .07; s.h = 1 - sm(d0, d0 + .22, u); if (!s.clk && u > d0 + .18) { s.clk = 1; rmenuClick(false); } }); trSpin = (1 - sm(.5, 1.05, u)) * R.span * 1.6; }
    hatchK = sm(.3, .42, u) * (1 - sm(.95, 1.1, u)); stemK = sm(.36, .55, u) * (1 - sm(.85, 1.02, u)); if (u >= 1.12) { R.tr = null; for (const s of R.segs) s.h = 0; rmenuClick(true); } }
  { const H = R.hatch; if (H) { H.H.visible = hatchK > .01; H.H.position.set(0, R.H + .02, (R.R1 + R.R2) / 2); H.dl.position.x = -.075 - hatchK * .13; H.dr.position.x = .075 + hatchK * .13; H.stem.scale.y = Math.max(.01, stemK * .55); H.cap.position.y = stemK * .55 + .01; H.core.material.opacity = hatchK; } }
  const fold = 1;
  const front = rmenuFront(), t = performance.now() / 1000;
  { const idle = R.st === 'idle' && !R.tr && !R.drag; if (!idle || R.lastT === undefined) R.lastT = t; const q = t - R.lastT, ph = (q - 4) % 7; R.nudge = idle && q > 4 && ph < 1.4 ? Math.sin(ph * 9) * .16 * Math.exp(-ph * 2.2) : 0; if (idle && q > 4 && Math.floor((q - 4) / 7) !== R.nudgeN) { R.nudgeN = Math.floor((q - 4) / 7); rmenuClick(false); } } /* (1003) untouched for 4 s: a little NUDGE every 7 s (it can spin) */
  R.segs.forEach((s, i) => { const a = i * R.span - R.theta - (R.nudge || 0) + trSpin, isF = i === front && R.st !== 'coast'; s.pop += ((isF ? 1 : 0) - s.pop) * (1 - Math.exp(-dt * 10)); s.g.rotation.set(0, a, 0);
    const out = s.pop * .07, e = fold * fold * (3 - 2 * fold); s.g.position.set(Math.sin(a) * out, s.pop * .015, Math.cos(a) * out); s.pv.rotation.x = -1.5 * (s.h || 0); s.pv.visible = (s.h || 0) < .985; const hk = 1 - (s.h || 0); /* (1005) the hinge */
    s.blk.material.emissive.setRGB(1.6 + 1.2 * s.pop, 1.6 + 1.2 * s.pop, 1.6 + 1.2 * s.pop); /* (chamber pass) the pink grooves in its emissive map, brighter on the front block */ const FX = R.sfx; s.lab.material.opacity = (FX ? 1 : .55 + .45 * s.pop) * e * hk * (s.T.soon ? .7 : 1); if (s.lab.material.userData.uSel) s.lab.material.userData.uSel.value = FX ? s.pop : 1; if (s.held) s.lab.material.opacity = 0; /* (1516) held shattered: the play warm-up (10, showAll) turns every hidden mesh on for a few frames -- 0 opacity keeps it gone */
    s.pv.scale.setScalar(1 + (FX ? .1 : 0) * s.pop); s.rimK = FX ? .32 + .68 * s.pop * (.8 + .4 * Math.sin(t * 6.3)) : 1; /* (1236) focused: 1.1x, the edge strips pulsing bright; the rest low */
    if (s.halo) { s.halo.material.opacity = FX ? .55 * s.pop * (.8 + .2 * Math.sin(t * 4.2)) * e * hk : 0; s.halo.visible = s.halo.material.opacity > .01 && !(s.shotT > performance.now()); } /* (1371, his: 'a BLUE BACKGROUND plate stays after the shatter' = this selected-glow halo: the tick turned it back on the next frame -- it stays off while the plate is shattered) */ s.rim2.visible = s.rim.visible = true; s.rim2.renderOrder = 21 + Math.round(Math.cos(a) * 10) * 3; s.g.visible = Math.cos(a) > -.2; const ro = 20 + Math.round(Math.cos(a) * 10) * 3; s.blk.renderOrder = ro; if (s.cap) s.cap.renderOrder = ro + 1; s.rim.renderOrder = ro + 1; s.lab.renderOrder = ro + 2; if (s.halo) s.halo.renderOrder = ro + 1; }); /* (989) drawn as UI over the stage floor: its front half only, back-to-front */
  R.mats.rim.color.setRGB(2.2 + .5 * Math.sin(t * 3), .35, 2.0); /* (chamber pass) pink light edges */ R.uT.value = t; R.uFx.value = R.sfx ? 1 : 0; { const fi = front; if (R.sfx && R.st === 'idle' && !R.tr && fi !== R.fxF) { if (R.fxF != null) try { sfxSet('ui', .22, 1.45, 1.55); } catch (e) {} R.fxF = fi; } } rmenuDepth();
  if (R.track) { R.track.rotation.y = -R.theta - (R.nudge || 0) + trSpin; R.dash.offset.x = -(R.theta - trSpin) * .9; }
  if (R.pins) { R.pinK = (R.pinK || 0) + ((R.st === 'idle' && !R.tr ? 1 : 0) - (R.pinK || 0)) * (1 - Math.exp(-dt * (R.st === 'idle' ? 22 : 30))); const rm = (R.R1 + R.R2) / 2, ha = R.span / 2; for (const P of R.pins) { const ang = P.sg * (ha + .02 - R.pinK * .06); P.m.position.set(Math.sin(ang) * rm, R.H * .5, Math.cos(ang) * rm); P.m.rotation.set(0, ang, 0); P.m.visible = !R.tr; } } /* (1005) the locking pins slide home on the snap */
  if (R.arrows) { const show = R.st !== 'drag' && !R.tr; for (const A of R.arrows) { A.g.visible = show; A.g.rotation.y = A.sg * .035 * Math.sin(t * 4); } R.arrowM.opacity = .6 + .4 * Math.abs(Math.sin(t * 2)); } try { rarrTick(); } catch (e) {} }
// a press: the front block -> she shoots it -> it acts; a side block -> it turns to the front
function rmenuPick(i) { const R = RING; if (R.tr || R.busy) return; const f = rmenuFront(); if (i !== f) { R.target = R.theta + ((((i - f) % R.n) + R.n + R.n / 2) % R.n - R.n / 2) * R.span; R.st = 'snap'; rmenuClick(false); return; }
  const T = R.items[i]; if (!T) return; if (T.soon) { mmToast(T.l + ': SOON'); tsfx('cock'); return; }
  const s = R.segs[i], p = new THREE.Vector3(0, R.H / 2, R.R2).applyMatrix4(s.g.matrixWorld).project(camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
  const px = RING.proxy || (RING.proxy = Object.assign(document.createElement('div'), { id: 'ringtgt' })); px.style.cssText = `position:fixed;left:${x - 50}px;top:${y - 18}px;width:100px;height:36px;pointer-events:none;z-index:1`; if (!px.parentNode) document.body.appendChild(px);
  px.__art = null; if (s.plate && s.lab && s.lab.visible) { try { s.lab.geometry.computeBoundingBox(); const bb = s.lab.geometry.boundingBox; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) { const q = new THREE.Vector3(cx, cy, cz).applyMatrix4(s.lab.matrixWorld).project(camera), sx = (q.x + 1) / 2 * innerWidth, sy = (1 - q.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    px.__art = { url: (RING.imgs && RING.imgs.url && RING.imgs.url[rmenuId(T)]) || './images/ui/menu/plates/' + rmenuId(T) + '.webp?v=' + BUILD, rect: { left: x0, top: y0, width: x1 - x0, height: y1 - y0 }, hide: () => { const L = s.lab, Hh = s.halo; s.shotT = Infinity; s.held = performance.now(); L.visible = false; L.material.opacity = 0; if (Hh) Hh.visible = false; if (!SHOTKEEP.on) { s.shotT = performance.now() + 1100 * MSHOT.slow; s.held = 0; setTimeout(() => { L.visible = true; }, 1100 * MSHOT.slow); } } };   /* shotT: the ring tick keeps its halo off till then */ } catch (e) { px.__art = null; } } /* (1254) the plate shatters */
  R.busy = true; menuShot(px, () => { R.busy = false; rmenuDo(T); }); }
function rmenuDo(T) { const R = RING; if (FLOW.steps && R.at === 'main' && (T.back || T.go === 'char')) { flowBack(); return; } if (FLOW.steps && !T.back && !(T.f && (T.l === 'PLAY STORY' || T.l === 'JACK IN'))) setTimeout(tgaToss, 750); /* (1116) every advance: the toss across -- (1120) AFTER the aim has held (it cut the aim off: "the gun just tilts and shoots") */ if (T.back) { rmenuBack(); return; } if (T.go && MMS[T.go] && MMS[T.go].tiles || T.go === 'dev') { R.hist.push(R.at); R.tr = { t: 0, to: T.go, done: false }; tsfx('cock'); return; }
  if (T.go) { mmOpen(T.go); return; } if (T.f) T.f(); }
function rmenuBack() { const R = RING; if (R.tr) return; const p = R.hist.pop(); if (!p) { flowBack(); return; } R.tr = { t: 0, to: p, done: false }; tsfx('latch'); }
function rmenuHit(e) { const R = RING; if (!R.on || !R.root || !R.root.visible || !selecting) return -1; const v = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); _tgRcX.setFromCamera(v, camera);
  const ah = R.arrows ? _tgRcX.intersectObjects(R.arrows.flatMap(A => [A.tube, A.head]), false) : []; if (ah.length) return ah[0].object.userData.ra < 0 ? -2 : -3; const hits = _tgRcX.intersectObjects(R.segs.flatMap(s => [s.blk, s.lab]), false); return hits.length ? hits[0].object.userData.ri : -1; }
function rmenuAct(a) { const R = RING; if (!R.on || !R.root || !R.root.visible) return false; if (a === 'left' || a === 'right') { if (R.tr) return true; R.target = Math.round(R.theta / R.span) * R.span + (a === 'right' ? 1 : -1) * R.span; R.st = 'snap'; return true; }
  if (a === 'ok' || a === 'start') { const f = rmenuFront(); if (f >= 0) rmenuPick(f); return true; } if (a === 'back') { rmenuBack(); return true; } if (a === 'up' || a === 'down') return true; return false; }
addEventListener('pointerdown', e => { if (!RING.on || !selecting || !e.target || e.target.tagName !== 'CANVAS' || (typeof MM !== 'undefined' && MM.at) || menuOpen()) return; const i = rmenuHit(e); if (i === -2 || i === -3) { e.stopImmediatePropagation(); audio(); rmenuAct(i === -2 ? 'left' : 'right'); return; } if (i < 0) return;
  e.stopImmediatePropagation(); audio(); RING.drag = { id: e.pointerId, x: e.clientX, lx: e.clientX, i, on: false, S: [] }; }, true);
addEventListener('pointermove', e => { const D = RING.drag; if (!D || e.pointerId !== D.id) return; e.stopImmediatePropagation(); const dx = e.clientX - D.x; if (!D.on && Math.abs(dx) > 8) { D.on = true; RING.st = 'drag'; RING.omega = 0; }
  if (!D.on) return; const pxr = Math.max(60, .3 * innerWidth); RING.theta -= (e.clientX - D.lx) / pxr * RING.span; D.lx = e.clientX; const t = performance.now(); D.S.push([t, e.clientX]); while (D.S.length > 2 && t - D.S[0][0] > 90) D.S.shift(); }, true);
addEventListener('pointerup', e => { const D = RING.drag; if (!D || e.pointerId !== D.id) return; e.stopImmediatePropagation(); RING.drag = null; if (!D.on) { rmenuPick(D.i); return; }
  const S = D.S, pxr = Math.max(60, .3 * innerWidth); let v = 0; if (S.length >= 2) { const a = S[0], b = S[S.length - 1]; v = (b[1] - a[1]) / Math.max(16, b[0] - a[0]) * 1000; } RING.omega = clamp(-v / pxr * RING.span, -RING.wMax, RING.wMax); RING.st = 'coast'; }, true);
// SWIPE: on the canvas only (the buttons keep their taps), horizontal drags turn it; velocity from the last ~80 ms of samples
addEventListener('pointerdown', e => { if (RING.drag) return; if (FLOW.steps && FLOW.step !== 'fighter') return; if (!TW.on || !selecting || !TW.pods || (typeof MM !== 'undefined' && MM.at) || menuOpen() || !e.target || e.target.tagName !== 'CANVAS') return; TW.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, on: false, S: [] }; }, true);
addEventListener('pointermove', e => { const D = TW.drag; if (!D || e.pointerId !== D.id) return; const dx = e.clientX - D.x, dy = e.clientY - D.y;
  if (!D.on && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { D.on = true; D.lx = e.clientX; TW.st = 'drag'; TW.omega = 0; try { if (VO.selS) VO.selS.stop(); VO.selS = null; } catch (e) {} TW.voiced = null; twHide(true); }
  if (!D.on) return; const st = twStepAng(); TW.theta -= (e.clientX - D.lx) / TW.pxPerStep * st; D.lx = e.clientX; const t = performance.now(); D.S.push([t, e.clientX]); while (D.S.length > 2 && t - D.S[0][0] > 90) D.S.shift(); }, true);
addEventListener('pointerup', e => { const D = TW.drag; if (!D || e.pointerId !== D.id) return; TW.drag = null; if (!D.on) return; const S = D.S, st = twStepAng(); let v = 0;
  if (S.length >= 2) { const a = S[0], b = S[S.length - 1]; v = (b[1] - a[1]) / Math.max(16, b[0] - a[0]) * 1000; } TW.omega = clamp(-v / TW.pxPerStep * st, -TW.wMax, TW.wMax); TW.st = 'coast'; }, true);
addEventListener('pointercancel', () => { if (TW.drag && TW.drag.on) TW.st = 'coast'; TW.drag = null; }, true);
// ---- (912, his: "the whole thing looks like a six shooter ... ONE PRINTER that 3-D prints the hero, Westworld; each hero a CARTRIDGE you scroll through, it CLICKS
// into the printer, then it prints her") THE PRINTER + THE MAGAZINE. The printer stands on her pad: a bevelled print bed, two columns at the back, an overhead
// ring gantry carrying three articulated PRINT ARMS, the cartridge PORT on the left column. The MAGAZINE is a small revolving drum beside it (placed per screen:
// min(30% of the width, 40% of the height) from her), one CARTRIDGE per hero on its rim -- a dark casing, a screen with her own silhouette (heroSil) as a
// hologram, a name strip, a colour band, gold pins, a status LED; the front one faces the camera. The swipe / throw / coast / snap + tinks turn the drum.
// LANDING -> INSERT (TW.ins, ~.45 s): a claw shoots out of the port, grabs the front cartridge, pulls it in (a heavy clunk), the port + the column strips light
// up in her colour -> the PRINT: the scan-plane reveal with the three arms' nozzles riding its edge, laying sinter lines + sparks. Perf LOOK: TITLE MACHINE
const TWINS = { reach: .14, pull: .2, lock: .1 };
function twBuildPrinter() { const root = new THREE.Group(); root.userData.tkeep = 1; stage.add(root); TW.root = root; TW.pods = []; TW.sil = TW.sil || {};
  const metal = new THREE.MeshStandardMaterial({ color: 0x1d1b26, metalness: .8, roughness: .3 }), metal2 = new THREE.MeshStandardMaterial({ color: 0x6a6478, metalness: .75, roughness: .32 }), dark = new THREE.MeshStandardMaterial({ color: 0x111018, metalness: .5, roughness: .5 });
  const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true });
  const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const P = TW.pr = { root, carts: [], nz: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], edge: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], arms: [] };
  // the bed + its strips
  const bed = new THREE.Mesh(lathe([[0, -.19], [.74, -.19], [.8, -.16], [.82, -.11], [.82, -.07], [.78, -.035], [.7, -.02], [.67, 0], [0, 0]]), metal); root.add(bed);
  P.stripM = glow(new THREE.Color(.9, .15, .25)); root.add(new THREE.Mesh(new THREE.TorusGeometry(.824, .012, 6, 72).rotateX(Math.PI / 2).translate(0, -.09, 0), P.stripM), new THREE.Mesh(new THREE.RingGeometry(.5, .53, 72).rotateX(-Math.PI / 2).translate(0, .003, 0), P.stripM));
  // the frame: two back columns + the ring gantry
  P.frame = new THREE.Group(); root.add(P.frame); P.H = 2.2; /* (916) the columns scale + the ring drops so the whole gantry stays UNDER the logo (twPrinterFit) */
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.13, 2.25, .15), metal2); c.position.set(sx * .7, 1.1, -.44); P.frame.add(c); const st = new THREE.Mesh(new THREE.BoxGeometry(.018, 2.0, .018), P.stripM); st.position.set(sx * .7 + (sx > 0 ? -.07 : .07), 1.1, -.36); P.frame.add(st);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .22), metal); cap.position.set(sx * .7, 2.23, -.44); P.frame.add(cap); }
  P.ring = new THREE.Group(); P.ring.position.y = 2.2; root.add(P.ring); P.ring.add(new THREE.Mesh(new THREE.TorusGeometry(.74, .045, 10, 72).rotateX(Math.PI / 2), metal), new THREE.Mesh(new THREE.TorusGeometry(.74, .01, 6, 72).rotateX(Math.PI / 2).translate(0, -.05, 0), P.stripM));
  // the print arms (2 segments + a nozzle), mounted on the ring
  const segG = new THREE.BoxGeometry(.045, .045, 1).translate(0, 0, .5), nozG = new THREE.ConeGeometry(.03, .1, 10).rotateX(Math.PI / 2).translate(0, 0, .05);
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + Math.PI / 2, m = new THREE.Vector3(Math.sin(a) * .74, 2.15, Math.cos(a) * .74), up = new THREE.Mesh(segG, metal2), lo = new THREE.Mesh(segG, metal2), nz = new THREE.Mesh(nozG, metal), tip = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), glow(new THREE.Color(3, 2.6, 3)));
    const j1 = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), metal); root.add(up, lo, nz, tip, j1); P.arms.push({ a, m, up, lo, nz, tip, j1 }); }
  // the port on the left column
  P.port = new THREE.Group(); P.port.position.set(-.7, 1.0, -.33); root.add(P.port); P.portM = glow(new THREE.Color(.9, .15, .25)); P.port.add(new THREE.Mesh(new THREE.BoxGeometry(.24, .3, .08), metal), (() => { const f = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 4, 4, Math.PI * 2).rotateZ(Math.PI / 4), P.portM); f.scale.set(.75, 1.05, 1); f.position.z = .045; return f; })());
  P.claw = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, 1).translate(0, 0, .5), metal2); P.claw.visible = false; root.add(P.claw);
  // the magazine drum + the cartridges
  P.drum = new THREE.Group(); root.add(P.drum); P.drumSpin = new THREE.Group(); P.drum.add(new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, .7, 16).translate(0, .35, 0), metal2), new THREE.Mesh(new THREE.CylinderGeometry(.36, .38, .05, 40).translate(0, .72, 0), metal), P.drumSpin);
  const caseG = new THREE.BoxGeometry(.15, .21, .045), scrG = new THREE.PlaneGeometry(.115, .14), pinG = new THREE.BoxGeometry(.1, .012, .006), bandG = new THREE.BoxGeometry(.012, .21, .047), pinM = new THREE.MeshStandardMaterial({ color: 0xd8a640, metalness: 1, roughness: .3 });
  const N = CHARS.length, st = twStepAng();
  CHARS.forEach((def, i) => { const col = new THREE.Color(TW.col[def.id] || '#36f4ff'), C = new THREE.Group(), a = i * st; const slot = new THREE.Group(); slot.position.set(Math.sin(a) * .3, .85, Math.cos(a) * .3); slot.rotation.y = a; P.drumSpin.add(slot); slot.add(C);
    const hU = { map: { value: TW.sil[def.id] || twGenSil() }, uCol: { value: col.clone().multiplyScalar(1.6) }, uOp: { value: .9 }, uT: { value: 0 } }, scrM = twOpProp(new THREE.ShaderMaterial({ uniforms: hU, vertexShader: TWSH.holoV, fragmentShader: TWSH.holoF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hU);
    const scr = new THREE.Mesh(scrG, scrM); scr.position.set(0, .018, .0235); const bg = new THREE.Mesh(scrG, new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(.12) })); bg.position.set(0, .018, .0232);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(.13, .024), new THREE.MeshBasicMaterial({ map: twCanvas(256, 48, (g, w, h) => { g.fillStyle = '#0a0d18'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(def.name, w / 2, h / 2 + 1); }), toneMapped: false })); name.position.set(0, -.073, .0234);
    const band = new THREE.Mesh(bandG, glow(col.clone().multiplyScalar(1.8))); band.position.x = -.07; const pins = new THREE.Mesh(pinG, pinM); pins.position.set(0, -.1, .02); const led = new THREE.Mesh(new THREE.BoxGeometry(.012, .008, .004), glow(new THREE.Color(.3, 2.6, .8))); led.position.set(.055, .092, .0235);
    C.add(new THREE.Mesh(caseG, dark), bg, scr, name, band, pins, led); P.carts.push({ C, slot, hU, def, col }); });
  twHoloBuild();
  { const L = new THREE.PointLight(0xffffff, 0, 3.4, 2); stage.add(L); TW.light = L; TW.lightK = 1.4; }
  renderer.localClippingEnabled = true; twSync(); }
// (916, his: he LIKED the 907/909 side holograms) THE SIDE HOLOGRAMS: every hero as a standing hologram (her own heroSil silhouette in the holo shader:
// scanlines, a travelling band, flicker) on a minimal emitter base (a dark puck + a ring in her colour + a faint up-light), laid on the wheel's ellipse
// behind her and turning with the selector (TW.theta); the front one (hers) fades out, the ones behind are skipped. Perf LOOK: TITLE HOLOS ON / OFF (santa.tholo)
// (1003, his: "the side holograms sometimes show the heroes' real silhouettes, sometimes the placeholder") a silhouette was only RENDERED from a LOADED hero, and since 972 a
// phone keeps only her loaded -> the rest fell back to the generic body. Now every hero's real silhouette ships as a small PNG (images/ui/sil/<id>.png, rendered from
// each hero by a headless pass) and is the fallback; a live render still wins when there is one
function twSilImgs() { for (const def of CHARS) { const id = def.id; if (TW.sil[id] || (TW.silLoading || (TW.silLoading = {}))[id]) continue; TW.silLoading[id] = 1;
    new THREE.TextureLoader().load('./images/ui/sil/' + id + '.png?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; if (!TW.sil[id]) TW.sil[id] = t; delete TW.silLoading[id]; if (TW.pods) for (const p of TW.pods) if (p.def.id === id && p.hU.map.value === TW.genSil) p.hU.map.value = TW.sil[id]; /* (1203) the wheel pods too */ }, undefined, () => { delete TW.silLoading[id]; }); } }
function twHoloBuild() { twSilImgs(); const G = new THREE.Group(); TW.root.add(G); TW.holoG = G; TW.holos = []; const gen = twGenSil(), cardG = new THREE.PlaneGeometry(.6, 1.2).translate(0, .66, 0), puckG = new THREE.CylinderGeometry(.2, .23, .05, 28).translate(0, .025, 0), ringG = new THREE.TorusGeometry(.19, .008, 4, 40).rotateX(Math.PI / 2).translate(0, .052, 0), coneG = new THREE.CylinderGeometry(.24, .17, 1.3, 24, 1, true).translate(0, .7, 0);
  const coneT = twCanvas(4, 64, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), puckM = new THREE.MeshStandardMaterial({ color: 0x15131c, metalness: .8, roughness: .35, transparent: true });
  CHARS.forEach(def => { const col = new THREE.Color(TW.col[def.id] || '#36f4ff'), P = new THREE.Group(); G.add(P);
    const hU = { map: { value: TW.sil[def.id] || gen }, uCol: { value: col.clone().multiplyScalar(1.5) }, uOp: { value: .6 }, uT: { value: 0 } }, cardM = twOpProp(new THREE.ShaderMaterial({ uniforms: hU, vertexShader: TWSH.holoV, fragmentShader: TWSH.holoF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hU), card = new THREE.Mesh(cardG, cardM);
    const ringM = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2), toneMapped: false, transparent: true }), coneM = new THREE.MeshBasicMaterial({ color: col, map: coneT, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: .25 });
    const puck = new THREE.Mesh(puckG, puckM.clone()); P.add(puck, new THREE.Mesh(ringG, ringM), new THREE.Mesh(coneG, coneM), card); TW.holos.push({ P, card, hU, ringM, coneM, puckM: puck.material, def }); }); }
TW.holoCh = (() => { try { return localStorage.getItem('santa.tholoch') || 'ON'; } catch (e) { return 'ON'; } })(); /* (chamber calm pass) TW HOLO IN CHAMBER: the other heroes' silhouettes while the chamber shows in PORTRAIT -- HIDE / DIM / ON */
function twHoloTick(dt) { const H = TW.holos; if (!H) return; const chP = typeof CHB !== 'undefined' && CHB.live && innerHeight >= innerWidth ? TW.holoCh : 'ON', dk = chP === 'DIM' ? .3 : 1, dz = chP === 'DIM' ? -1.6 : 0;
  TW.holoG.visible = TW.holoOn && chP !== 'HIDE'; if (!TW.holoG.visible) return; const st = twStepAng(), t = performance.now() / 1000, Rz = TW.R * .75;
  { const h0 = selRoot.getWorldPosition(_tgcX).clone(), r0 = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), a0 = h0.clone().project(camera), b0 = h0.clone().add(r0).project(camera), ppm = Math.abs(b0.x - a0.x) * innerWidth / 2;
    TW.Rx = clamp(Math.min(.34 * innerWidth, .55 * innerHeight) / Math.max(1, ppm * Math.sin(st)), .9, 3.4); }
  H.forEach((h, i) => { const a = i * st - TW.theta, s = Math.sin(a), c = Math.cos(a), near = Math.abs(Math.atan2(s, c)); h.P.position.set(s * TW.Rx, 0, (c - 1) * Rz - .35 * (1 - c) + dz);
    const f = .25 + .75 * THREE.MathUtils.smoothstep(c, -.3, .95), front = 1 - THREE.MathUtils.smoothstep(near, .25, .7), k = f * (1 - front) * dk; h.P.visible = c > -.35 && k > .02;
    h.hU.uOp.value = .62 * k * (.93 + .07 * Math.sin(t * 23 + i * 5)); h.hU.uT.value = t + i * 1.7; h.ringM.opacity = k; h.coneM.opacity = .22 * k; h.puckM.opacity = Math.min(1, k * 1.6); h.P.scale.setScalar(.85);
    if (TW.sil[h.def.id] && h.hU.map.value !== TW.sil[h.def.id]) h.hU.map.value = TW.sil[h.def.id];
    h.card.lookAt(camera.position.x, h.card.getWorldPosition(_tgcX).y, camera.position.z); }); }
TW.holoOn = (() => { try { return localStorage.getItem('santa.tholo') !== '0'; } catch (e) { return true; } })();
// (916) the logo must ALWAYS read: the gantry's height H (the column scale, the ring, the arm mounts) is found each frame so its far rim projects BELOW the
// logo's screen rect (a few bisection steps); when even the lowest (just over her head) would cut it, the ring + arms fold away and the columns stop short
function twPrinterFit() { const P = TW.pr, R = TW.root, el = TLOGO.el || document.getElementById('logo'); if (!P || !el) return; P.fitN = (P.fitN || 0) + 1; if (P.Hi && P.fitN % 12 && Math.abs(P.H - (P.Ht || P.H)) < .002) return; /* (938) re-fitted every 12th frame once settled (it allocated ~40 vectors a frame) */ const r = el.getBoundingClientRect(), yb = r.bottom + 6, lx0 = r.left - 10, lx1 = r.right + 10;
  const sy = y => { let m = 1e9; for (const z of [-.8, .8]) { const v = R.localToWorld(new THREE.Vector3(0, y, z)).project(camera); m = Math.min(m, (1 - v.y) / 2 * innerHeight); } return m; }; /* the ring's top on screen: its near rim when it hangs above the eye, its far rim below */
  const ringX = (y) => { const a = R.localToWorld(new THREE.Vector3(-.8, y, 0)).project(camera), b = R.localToWorld(new THREE.Vector3(.8, y, 0)).project(camera); return [(a.x + 1) / 2 * innerWidth, (b.x + 1) / 2 * innerWidth]; };
  const hx = ringX(2.2), over = r.height > 0 && hx[1] > lx0 && hx[0] < lx1; let H = 2.2;
  if (over && sy(2.25) < yb) { let lo = 1.2, hi = 2.2; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (sy(m + .05) < yb) hi = m; else lo = m; } H = lo; }
  const hmin = ((RECS[selVarId()] || {}).twH || 1.75) + .12, fold = H < hmin || TBAY.off === 2; /* (08e) the CHAMBER's beam stands here: the gantry folded away */ P.Ht = H; P.H += (H - P.H) * (P.Hi ? .25 : 1); P.Hi = 1; const h = Math.max(.6, P.H);
  P.frame.scale.y = h / 2.2; P.frame.visible = P.port.visible = TBAY.off !== 2; if (P.drum) P.drum.visible = !TBAY.off || !!TBAY.drum; { const sh = !TBAY.off || !!TBAY.drum; for (const c of P.carts || []) if (c.C) c.C.visible = sh; if (!sh && P.claw) P.claw.visible = false; } /* (his 1383: the floating 'slot-machine lever' = the cartridge + claw flying to the port on every pick) gone with the drum while the chamber shows */ /* (his: 'the little canisters going into the machine -- I don't need those') the cartridge drum hidden while the CHAMBER shows; perf TITLE DRUM IN CHAMBER brings it back */ P.ring.position.y = h; P.ring.visible = !fold; P.arms.forEach(A => { A.m.y = h - .05; for (const o of [A.up, A.lo, A.nz, A.j1]) o.visible = !fold; }); P.fold = fold; }
function twInsert() { if (!TW.pr) return; twInsertCancel(); TW.ins = { t0: performance.now(), i: selIdx, done: false, clunk: false }; twHide(true); TW.ins = { t0: performance.now(), i: selIdx, done: false, clunk: false }; }
function twInsertCancel() { const P = TW.pr; if (!P) return; for (const c of P.carts) if (c.C.parent !== c.slot) { c.slot.add(c.C); c.C.position.set(0, 0, 0); c.C.quaternion.identity(); } P.claw.visible = false; TW.ins = null; }
function twPrinterTick(dt) { const P = TW.pr, R = TW.root; if (!P) return; const now = performance.now(), t = now / 1000, st = twStepAng(), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  selRoot.getWorldPosition(_tgaX); const back = camera.getWorldDirection(_tgbX); back.y = 0; back.normalize(); R.position.copy(_tgaX); R.rotation.set(0, Math.atan2(-back.x, -back.z), 0); R.updateMatrixWorld(true);
  { const r0 = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), a0 = _tgaX.clone().project(camera), b0 = _tgaX.clone().add(r0).project(camera), ppm = Math.max(1, Math.abs(b0.x - a0.x) * innerWidth / 2), ds = clamp(innerWidth / 900, .6, 1), rpx = .4 * ds * ppm, off = Math.min(.3 * innerWidth, .4 * innerHeight, innerWidth / 2 - rpx - 10), xd = Math.max(.45, off / ppm), side = innerWidth > innerHeight ? 1 : -1; P.drum.position.set(side * xd, 0, .28); P.drum.scale.setScalar(ds); P.port.position.x = side * .7; P.port.rotation.y = 0; } /* landscape: her RIGHT (the menu panel sits left of her); portrait: her left. The port follows, on that column */ /* (912) sized + placed so the whole drum stays on screen (a phone is narrow) */
  twPrinterFit(); twHoloTick(dt);
  P.drumSpin.rotation.y = -TW.theta; P.ring.rotation.y = t * .15;
  for (const c of P.carts) { c.hU.uT.value = t + c.slot.rotation.y; if (TW.sil[c.def.id] && c.hU.map.value !== TW.sil[c.def.id]) c.hU.map.value = TW.sil[c.def.id]; }
  // the insert
  const I = TW.ins, cartOf = i => P.carts[((i % P.carts.length) + P.carts.length) % P.carts.length]; let lock = 0;
  if (I && !I.done) { const u = (now - I.t0) / 1000 / (TGA.slow || 1), c = cartOf(I.i), portW = new THREE.Vector3(.12, 0, .06).applyMatrix4(P.port.matrixWorld);
    if (c.C.parent === c.slot) { c.slot.updateMatrixWorld(true); I.from = c.C.getWorldPosition(new THREE.Vector3()); I.fq = c.C.getWorldQuaternion(new THREE.Quaternion()); }
    const pull = sm((u - TWINS.reach) / TWINS.pull);
    if (u >= TWINS.reach && c.C.parent === c.slot) { R.attach(c.C); try { sfxSet('ui', .35, .95, 1.02); } catch (e) {} }
    if (c.C.parent === R) { const w = I.from.clone().lerp(portW, pull); w.y += Math.sin(Math.PI * pull) * .12; c.C.position.copy(R.worldToLocal(w)); const q = I.fq.clone().slerp(P.port.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2)), pull); c.C.quaternion.copy(R.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); }
    const tip = u < TWINS.reach ? I.from.clone().lerp(portW, 1 - sm(u / TWINS.reach)) : c.C.getWorldPosition(new THREE.Vector3()); const pl = R.worldToLocal(portW.clone()), tl = R.worldToLocal(tip.clone()); P.claw.visible = u < TWINS.reach + TWINS.pull && (!TBAY.off || !!TBAY.drum); P.claw.position.copy(pl); P.claw.scale.set(1, 1, Math.max(.01, pl.distanceTo(tl))); P.claw.lookAt(R.localToWorld(tl.clone()));
    if (!I.clunk && u >= TWINS.reach + TWINS.pull) { I.clunk = true; tsfx('latch'); setTimeout(() => tsfx('cock'), 110); } /* (945) the cartridge LOCKS home + the printer cocks (was a clang + a low metal hit: his BANG) */
    lock = sm((u - TWINS.reach - TWINS.pull) / TWINS.lock);
    if (u >= TWINS.reach + TWINS.pull + TWINS.lock) { I.done = true; P.claw.visible = false; if (RECS[selVarId()]) { twHide(false); TW.ins = I; } TW.rv.pend = TW.rv.on; if (!TW.rv.on) twHide(false); } }
  else if (I && I.done) { lock = 1; if (TW.hidden && RECS[selVarId()] && TW.st === 'idle') { twHide(false); TW.ins = I; TW.rv.pend = TW.rv.on; } }
  // the colours: red idle, her colour once locked
  { const c = cartOf(selIdx).col, red = new THREE.Color(.9, .15, .25), k = TW.ins ? lock : 0, cc = red.clone().lerp(c.clone().multiplyScalar(2.2), k); P.stripM.color.copy(cc); P.portM.color.copy(cc); if (TW.light) TW.light.color.copy(c).lerp(new THREE.Color(1, 1, 1), .45); }
  // the print arms: parked up; during the print their nozzles ride the plane's edge
  const swP = (TSW.mode === 'form' || TSW.mode === 'fin') && TSW.t > TSW.T.gather * .7 && TSW.t < (TSW.mode === 'fin' ? TSW.F.s1 : TSW.T.s1), printing = swP || (TW.rv.t >= 0 && TW.rv.t >= TW.rv.flash && TW.rv.t < TW.rv.flash + TW.rv.scan), py = swP ? TSW.front - R.position.y : TW.clip.constant - R.position.y; /* (pass 2) the arms JOIN the swarm: parked up, their nozzles pour two of the streams; then they dive + ride the voxels' lock front up her body */
  P.arms.forEach((A, k) => { const m = A.m.clone(), dir = new THREE.Vector3(Math.sin(A.a), 0, Math.cos(A.a)); let nzL, edgeL;
    if (printing) { const ang = t * 7 + k * 2.094; edgeL = new THREE.Vector3(Math.sin(ang) * .42, py, Math.cos(ang) * .42); nzL = edgeL.clone().add(new THREE.Vector3(Math.sin(ang) * .12, .14, Math.cos(ang) * .12)); }
    else { nzL = m.clone().addScaledVector(dir, -.28).add(new THREE.Vector3(0, -.42 + Math.sin(t * 1.3 + k) * .02, 0)); edgeL = nzL.clone(); }
    A.cur = A.cur ? A.cur.lerp(nzL, 1 - Math.exp(-dt * 18)) : nzL.clone(); const nz = A.cur, el = m.clone().lerp(nz, .5).addScaledVector(dir, .22).add(new THREE.Vector3(0, .1, 0));
    const seg = (mesh, a, b) => { mesh.position.copy(a); mesh.scale.set(1, 1, Math.max(.01, a.distanceTo(b))); mesh.lookAt(R.localToWorld(b.clone())); };
    seg(A.up, m, el); seg(A.lo, el, nz); A.j1.position.copy(el); A.nz.position.copy(nz); A.nz.lookAt(R.localToWorld(edgeL.clone().add(new THREE.Vector3(0, -.001, 0)))); A.tip.position.copy(nz); A.tip.visible = printing && !P.fold;
    TW.pr.nz[k].copy(R.localToWorld(nz.clone())); TW.pr.edge[k].copy(R.localToWorld(edgeL.clone())); }); }
// ---- (913, his: "the BACKGROUND: an industrial print bay -- incomplete robot arms, gantries, cables, screens, parts") THE BAY (TITLE BG: BAY, the default): set dressing
// in 3-D round the printer, dim + deep, no mechanics: a panelled back wall (seams, hazard stripes, small lights), a grid floor with light lines running to
// the printer, an overhead GANTRY with sagging CABLES, two big incomplete ROBOT ARMS (frames where panels are missing) twitching slowly, WALL SCREENS with
// scrolling data, parts racks, ceiling lamps with HAZE cones; the stage's own fog object tuned for depth while it shows (no recompile). The moon art's
// framing + layout are kept (her feet where they were); the 3-D logo comes in to 9 m so it sits in front of the wall
const TBAY = { g: null, bg: new THREE.Color(0x07060c), arms: [], scr: [], fog: null };
function tbayBuild() { const g = new THREE.Group(); g.userData.tkeep = 1; stage.add(g); TBAY.g = g;
  const std = (c, m = .6, r = .5) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r }), glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const panel = twCanvas(1024, 512, (c, w, h) => { c.fillStyle = '#15131d'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 170) { c.fillStyle = `rgb(${24 + (x * 7 + y) % 9},${22 + (y * 3) % 7},${32 + (x + y) % 11})`; c.fillRect(x + 4, y + 4, 162, 120); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeRect(x + 4, y + 4, 162, 120); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + 10, y + 10, 40, 6); }
    for (let x = 0; x < w; x += 40) { c.fillStyle = (x / 40) % 2 ? '#6a5018' : '#141210'; c.beginPath(); c.moveTo(x, h - 40); c.lineTo(x + 40, h - 40); c.lineTo(x + 20, h); c.lineTo(x - 20, h); c.fill(); }
    for (let k = 0; k < 26; k++) { c.fillStyle = k % 3 ? '#36f4ff' : '#ff3ad2'; c.fillRect((k * 397) % w, (k * 211) % (h - 80), 6, 3); } }); panel.wrapS = THREE.RepeatWrapping; panel.repeat.set(2.2, 1);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: panel, metalness: .3, roughness: .8, color: 0x4a4660 })); wall.position.set(0, 4.8, -7.5); g.add(wall);
  const grid = twCanvas(512, 512, (c, w, h) => { c.fillStyle = '#0d0c14'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,200,255,.18)'; c.lineWidth = 2; for (let k = 0; k <= w; k += 64) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.stroke(); c.beginPath(); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } }); grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.repeat.set(16, 16);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grid, metalness: .25, roughness: .6, color: 0x2c2a3a, emissive: 0x1a2a40, emissiveMap: grid, emissiveIntensity: .6 })); floor.position.y = -.195; g.add(floor);
  for (const [x, c] of [[-1.6, 0x36f4ff], [1.6, 0xff3ad2]]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(.03, 9).rotateX(-Math.PI / 2), glow(new THREE.Color(c).multiplyScalar(.9))); ln.position.set(x, -.19, -3.4); g.add(ln); }
  // the gantry + cables
  const beamM = std(0x2a2733, .8, .35); const beam = new THREE.Mesh(new THREE.BoxGeometry(18, .38, .4), beamM); beam.position.set(0, 4.7, -3.6); g.add(beam);
  for (const x of [-6.8, 6.8]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.4, 5, .4), beamM); leg.position.set(x, 2.3, -3.6); g.add(leg); }
  const cabM = std(0x111015, .3, .7); for (let k = 0; k < 7; k++) { const x0 = -5.5 + k * 1.8, sag = 1.2 + (k % 3) * .7, cv = new THREE.CatmullRomCurve3([new THREE.Vector3(x0, 4.5, -3.6), new THREE.Vector3(x0 + .6, 4.5 - sag, -4.6), new THREE.Vector3(x0 + 1.1, 4.2, -7.3)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 24, .035 + (k % 2) * .02, 6), cabM)); }
  // robot arms (incomplete: one segment a bare frame)
  const armM = std(0x48455a, .8, .3), accent = glow(new THREE.Color(1.4, .9, .2));
  for (const [x, z, sc, ph] of [[-4.6, -6.2, 1.35, 0], [5.0, -6.6, 1.5, 2.1]]) { const A = { base: new THREE.Group(), j: [], ph }; A.base.position.set(x, -.19, z); A.base.scale.setScalar(sc); g.add(A.base);
    A.base.add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .3, 20).translate(0, .15, 0), armM)); const tur = new THREE.Group(); tur.position.y = .3; A.base.add(tur); tur.add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .34, .4, 16).translate(0, .2, 0), armM));
    const sh = new THREE.Group(); sh.position.y = .45; tur.add(sh); sh.add(new THREE.Mesh(new THREE.BoxGeometry(.22, 1.3, .26).translate(0, .65, 0), armM), (() => { const s2 = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.1, .05).translate(0, .65, .15), accent); return s2; })());
    const el = new THREE.Group(); el.position.y = 1.3; sh.add(el); el.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.18, 1.0, .2).translate(0, .5, 0)), new THREE.LineBasicMaterial({ color: 0x8a86a0 })), new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.0, 6).translate(0, .5, 0), armM));
    const wr = new THREE.Group(); wr.position.y = 1.0; el.add(wr); wr.add(new THREE.Mesh(new THREE.BoxGeometry(.2, .14, .2), armM)); for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.04, .2, .08).translate(0, .1, 0), armM); f.position.x = sx * .07; wr.add(f); }
    A.j = [tur, sh, el, wr]; TBAY.arms.push(A); }
  // wall screens
  for (const [x, y, w, h] of [[-3.4, 3.2, 2.2, 1.2], [3.6, 3.6, 1.8, 1.0], [0.2, 5.6, 3.0, .9]]) { const tx = twCanvas(512, 256, (c, W, H) => { c.fillStyle = '#04121a'; c.fillRect(0, 0, W, H); c.font = '700 18px monospace'; for (let k = 0; k < 24; k++) { c.fillStyle = k % 5 ? 'rgba(80,240,255,.75)' : 'rgba(255,90,210,.85)'; c.fillText(['PRINT BAY 07', 'FILAMENT  98%', 'SINTER   OK', 'CARTRIDGE  ---', 'NEURAL MAP 0x' + (k * 4093 % 65535).toString(16), 'TEMP 1420C', 'HERO MATRIX'][k % 7] + '  ' + (k * 37 % 100), 14, 22 + k * 20); } c.strokeStyle = 'rgba(80,240,255,.6)'; c.lineWidth = 3; c.strokeRect(2, 2, W - 4, H - 4); });
    tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, .5); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, color: new THREE.Color(.9, .9, .9) })); m.position.set(x, y, -7.45); g.add(m);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .12, h + .12, .06), std(0x1a1822, .7, .4)); fr.position.set(x, y, -7.5); g.add(fr); TBAY.scr.push(tx); }
  // parts racks
  for (const x of [-6.2, 6.0]) { const rk = new THREE.Group(); rk.position.set(x, -.19, -6.2); g.add(rk); for (let k = 0; k < 4; k++) { const sh = new THREE.Mesh(new THREE.BoxGeometry(1.8, .05, .6), beamM); sh.position.y = .5 + k * .7; rk.add(sh); for (let q = 0; q < 4; q++) { const pr = new THREE.Mesh(q % 2 ? new THREE.CylinderGeometry(.08, .08, .3, 10) : new THREE.BoxGeometry(.25, .2, .25), armM); pr.position.set(-.65 + q * .42, .5 + k * .7 + .14, (q % 3) * .05); rk.add(pr); } }
    for (const sx of [-.9, .9]) { const up = new THREE.Mesh(new THREE.BoxGeometry(.05, 2.8, .05), beamM); up.position.set(sx, 1.4, 0); rk.add(up); } }
  // ceiling lamps + haze cones
  for (const [x, z] of [[-3, -4.2], [0, -5.6], [3.2, -4.0]]) { const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.25, .35, .14, 16), std(0x222028)); lamp.position.set(x, 6.2, z); g.add(lamp); const lens = new THREE.Mesh(new THREE.CircleGeometry(.28, 16).rotateX(Math.PI / 2), glow(new THREE.Color(1.5, 1.6, 1.9))); lens.position.set(x, 6.12, z); g.add(lens);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.3, 24, 1, true).translate(0, -3.15, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .35, .5), transparent: true, opacity: .028, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); cone.scale.set(.7, 1, .7); cone.position.set(x, 6.1, z); g.add(cone); } }
function tbayTick(dt) { const on = TQ.bg === 'BAY' && selecting && !TBAY.off; /* (08e) TITLE CHAMBER replaces the bay */ if (on && !TBAY.g) tbayBuild(); if (!TBAY.g) return; TBAY.g.visible = on;
  if (stage.fog && !TBAY.off) { if (on) { if (!TBAY.fog) TBAY.fog = [stage.fog.color.getHex(), stage.fog.near, stage.fog.far]; stage.fog.color.setHex(0x07060c); stage.fog.near = 7; stage.fog.far = 24; } else if (TBAY.fog) { stage.fog.color.setHex(TBAY.fog[0]); stage.fog.near = TBAY.fog[1]; stage.fog.far = TBAY.fog[2]; TBAY.fog = null; } }
  if (!on) return; selRoot.getWorldPosition(_tgaX); const back = camera.getWorldDirection(_tgbX); back.y = 0; back.normalize(); TBAY.g.position.set(_tgaX.x, _tgaX.y, _tgaX.z); TBAY.g.rotation.set(0, Math.atan2(-back.x, -back.z), 0);
  const t = performance.now() / 1000; for (const A of TBAY.arms) { const p = t * .35 + A.ph; A.j[0].rotation.y = Math.sin(p) * .5; A.j[1].rotation.x = -.5 + Math.sin(p * .7) * .18; A.j[2].rotation.x = 1.1 + Math.sin(p * .9 + 1) * .25; A.j[3].rotation.x = .4 + Math.sin(p * 1.3) * .3; }
  for (const tx of TBAY.scr) tx.offset.y = (tx.offset.y + dt * .04) % 1; }
function tbotBack() { TBOT.blowT = -1; for (const P of TBOT.parts) { P.m.position.copy(P.rest); P.m.rotation.set(0, 0, 0); P.m.scale.setScalar(1); } TBOT.inT = 0; }
(function sbLoop() { requestAnimationFrame(sbLoop); try { selBotTick(); } catch (e) {} })();
SELG.dbg = () => { const f = selRoot.getWorldPosition(new THREE.Vector3()), c = camera.position.clone(), d = Math.hypot(c.x - f.x, c.z - f.z), sc = v => { const q = v.clone().project(camera); return [Math.round((q.x + 1) / 2 * innerWidth), Math.round((1 - q.y) / 2 * innerHeight)]; };
  const pd = STAGEBG.ped; let oval = null; if (pd) { const o = new THREE.Vector3(0, 0, 0); pd.localToWorld(o); oval = sc(o); }
  return { cam: c.toArray().map(v => +v.toFixed(2)), feetDeg: +(Math.atan2(c.y - f.y, d) * 57.3).toFixed(1), sole: sc(f), oval, pitchDeg: +(camera.rotation.x * 57.3).toFixed(1), fov: camera.fov, vw: innerWidth, vh: innerHeight }; }; // (debug: the title camera vs the pad)
// (build 474) PERF PANEL: TITLE CAM HEIGHT (-/+ .1 m) and TITLE CAM PITCH (-/+ 1 deg, + = looking up) -- his own dial for the title camera (10_update SELW), remembered (santa.tcam)
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return;
  const save = () => { try { localStorage.setItem('santa.tcam', JSON.stringify({ h: SELW.camH, p: SELW.camP })); } catch (e) {} };
  for (const [k, lab, st, unit, lo, hi] of [['camP', 'TITLE CAM PITCH', 1, ' deg up', -10, 20], ['camH', 'TITLE CAM HEIGHT', .1, ' m', .2, 2.5]]) {
    const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px';
    const show = () => t.textContent = lab + ' ' + (+SELW[k].toFixed(2)) + unit; show();
    for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px;text-align:center';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELW[k] = Math.round(clamp(SELW[k] + d * st, lo, hi) * 100) / 100; save(); show(); }); r.appendChild(b); }
    r.insertBefore(t, r.firstChild); row.insertBefore(r, row.firstChild); } }, 0);
/* (build 767) TITLE HERO SIZE: SELW.zoom (camera distance divided by it; her feet stay where they are on screen), 5% a press, remembered (santa.tzoom) */
setTimeout(() => { const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px';
  const show = () => t.textContent = 'TITLE HERO SIZE ' + Math.round(SELW.zoom * 100) + '%'; show(); r.appendChild(t);
  for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px;text-align:center';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELW.zoom = Math.round(clamp(SELW.zoom + d * .05, .7, 2) * 100) / 100; try { localStorage.setItem('santa.tzoom', String(SELW.zoom)); } catch (e) {} show(); }); r.appendChild(b); }
  if (typeof perfRow === 'function') perfRow('LOOK', r); }, 0);
/* (build 734) TITLE TURN: his dial for which way the heroes face on the title (SEL.turn, 5 deg a press, + = the way he asked for), remembered (santa.tturn) */
setTimeout(() => { const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px';
  const show = () => t.textContent = 'TITLE TURN ' + Math.round(SEL.turn * 180 / Math.PI) + ' deg'; show(); r.appendChild(t);
  for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px;text-align:center';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SEL.turn = clamp(SEL.turn + d * 5 * Math.PI / 180, -Math.PI / 2, Math.PI / 2); try { localStorage.setItem('santa.tturn', String(SEL.turn)); } catch (e) {} show(); }); r.appendChild(b); }
  if (typeof perfRow === 'function') perfRow('LOOK', r); }, 0);
{ const d0 = SELG.dbg; SELG.dbg = () => { const o = d0(); const f = selRoot.getWorldPosition(new THREE.Vector3()); let hip = null; model && model.traverse(b => { if (!hip && b.isBone && /hips$/i.test(b.name)) hip = b; });
  { const bx = new THREE.Box3(); model.updateMatrixWorld(true); model.traverse(m => { if (m.isSkinnedMesh) { m.computeBoundingBox(); bx.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
    let head = null, sp = null; model.traverse(b => { if (b.isBone && !head && /head$/i.test(b.name)) head = b; if (b.isBone && !sp && /spine2$|spine1$/i.test(b.name)) sp = b; });
    const hv = head ? head.getWorldPosition(new THREE.Vector3()) : null, hd = head ? new THREE.Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion())) : null;
    o.char = charId; o.meshTop = +(bx.max.y - f.y).toFixed(2); o.meshMinY = +(bx.min.y - f.y).toFixed(2); o.scale = model.scale.toArray().map(v => +v.toFixed(3)); o.modelY = +model.position.y.toFixed(3);
    o.headY = hv ? +(hv.y - f.y).toFixed(2) : null; o.headFwdY = hd ? +hd.y.toFixed(2) : null; o.headFwdZ = hd ? +hd.z.toFixed(2) : null; }
  o.eyeOverFloor = +(camera.position.y - f.y).toFixed(2); o.hipsOverFloor = hip ? +(hip.getWorldPosition(new THREE.Vector3()).y - f.y).toFixed(2) : null; o.lookUpDeg = +(Math.asin(camera.getWorldDirection(new THREE.Vector3()).y) * 57.3).toFixed(1); return o; }; }

// ---------------------------------------------------------------- THE PERF PANEL IN SECTIONS (build 488, his: "clean up the debug menu: put things inside menus ... sometimes I
// just need to see the FPS on the HUD"). The numbers block on top (collapsible), then collapsible SECTIONS, each remembering open / closed (santa.perfsec,
// default closed): LOOK / GRID / PERFORMANCE / PLAYER & MOVES / ENEMIES & BOTS / ONLINE / AUDIO / DEBUG / MISC. New rows: perfRow('SECTION', el).
// Old code that still appends to `#perf .prow` keeps working: that first .prow is a hidden STAGING row, swept every PSEC.every ms -- each row is moved
// into its section by its label (PSEC.rules) or its data-p key; an empty status chip follows the row beside it; anything unknown lands in MISC.
const PSEC = { names: ['TITLE', 'LOOK', 'COLOUR', 'COSMETICS', 'GRID', 'PERFORMANCE', 'PLAYER & MOVES', 'COMBO', 'EMP', 'CAMERA', 'BIKE', 'ENEMIES & BOTS', 'ONLINE', 'AUDIO', 'HUB', 'DEBUG', 'MISC'], el: {}, every: 400, wait: 1500,
  st: (() => { try { return JSON.parse(localStorage.getItem('santa.perfsec') || '{}'); } catch (e) { return {}; } })(),
  keys: { shadow: 'PERFORMANCE', res: 'PERFORMANCE', fcap: 'PERFORMANCE', bloomres: 'PERFORMANCE', gi: 'PERFORMANCE', bench: 'PERFORMANCE', drawrep: 'PERFORMANCE', look: 'LOOK', tune: 'LOOK',
    melee: 'PLAYER & MOVES', smash: 'PLAYER & MOVES', flourish: 'PLAYER & MOVES', slidetk: 'PLAYER & MOVES', slidedir: 'PLAYER & MOVES', airdodge: 'PLAYER & MOVES', saber: 'PLAYER & MOVES', melexit: 'PLAYER & MOVES', bspd: 'PLAYER & MOVES' },
  rules: [['AUDIO', /SOUND/], ['ONLINE', /^ONLINE/], ['GRID', /^(GRID|NEON BOARD|AIR STRENGTH|REVEAL RADIUS|COMBO WARP|WARP)/], ['LOOK', /^(TITLE CAM|HERO HUE|SKY|BACKDROP|GROUND|ACCENT|TIME|GLOW|TOON|LOOK|AA\b)/],
    ['PERFORMANCE', /^(PHYSICS|RES\b|SHADOWS|FRAME CAP|BLOOM|GI\b|TEST|DRAW REPORT|VOXEL|FPS)/], ['ENEMIES & BOTS', /^(ENEMIES|GOD MODE|CENTIPEDE|BOT|HIT MARKER|DMG NUMBERS|WASP|HIVE)/],
    ['PLAYER & MOVES', /^(GREN|PICKUP|LOADOUT|CUBE FLOAT|SWAP|SLIDE TACKLE|AIR DODGE|ARM SABER|MELEE|BULLET SPEED|GRIP|DUAL|WALL)/], ['DEBUG', /^(WHAT IS THIS|NOW TAP|LOOT TEST|TELEPORT|CAM NaN)/]] };
PSEC.titleRe = /^(TITLE|SELECT|MENU|RING|HERO VARIANTS|LOAD ART|SIGIL)/;
function psecSave() { try { localStorage.setItem('santa.perfsec', JSON.stringify(PSEC.st)); } catch (e) {} }
function psecHead(label, open, body) { const h = document.createElement('button'); h.className = 'psh'; const draw = () => h.textContent = label + (body.style.display === 'none' ? '  ▸' : '  ▾');
  body.style.display = open ? '' : 'none'; draw(); h.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); body.style.display = body.style.display === 'none' ? '' : 'none'; PSEC.st[label] = body.style.display === 'none' ? 0 : 1; psecSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); return h; }
function psecInit() { if (PSEC.box) return true; const box = document.getElementById('perf'), stage = box && box.querySelector('.prow'), nums = box && box.querySelector('#perfnums'); if (!stage || !nums) return false;
  PSEC.box = box; psTapGuard(box); PSEC.stage = stage; stage.style.display = 'none'; // the staging row: hidden, swept
  box.insertBefore(psecHead('NUMBERS', PSEC.st.NUMBERS !== 0, nums), nums);
  const wrap = document.createElement('div'); wrap.id = 'psecs'; box.insertBefore(wrap, stage.nextSibling);
  for (const n of PSEC.names) { const body = document.createElement('div'); body.className = 'psb'; wrap.appendChild(psecHead(n, n === 'TITLE' ? PSEC.st[n] !== 0 : PSEC.st[n] === 1, body)); wrap.appendChild(body); PSEC.el[n] = body; }
  return true; }
function perfRow(sec, el) { if (!psecInit()) { setTimeout(() => perfRow(sec, el), 50); return; } (PSEC.el[sec] || PSEC.el.MISC).appendChild(el); el.dataset.psec = PSEC.el[sec] ? sec : 'MISC'; }
function psecOf(el) { if (el.dataset && el.dataset.p && PSEC.keys[el.dataset.p]) return PSEC.keys[el.dataset.p]; if (el.id === 'tune') return 'LOOK';
  const t = (el.textContent || '').trim().toUpperCase(); if (!t) return null; for (const [s, re] of PSEC.rules) if (re.test(t)) return s; return 'MISC'; }
function psecSweep() { if (!psecInit()) return; const now = performance.now();
  for (const el of [...PSEC.stage.children]) { let s = psecOf(el);
    if (!s) { el._ps0 = el._ps0 || now; el._psN = el._psN || el.nextElementSibling; el._psP = el._psP || el.previousElementSibling; if (now - el._ps0 < PSEC.wait) continue; // an empty chip: give it a moment, then its neighbour's section
      const nb = [el._psN, el._psP].find(x => x && (x.dataset.psec || psecOf(x))); s = nb ? nb.dataset.psec || psecOf(nb) : 'MISC'; }
    (PSEC.el[s] || PSEC.el.MISC).appendChild(el); el.dataset.psec = s; }
  for (const g of [...PSEC.box.querySelectorAll(':scope > .prow')]) if (g !== PSEC.stage && !g.dataset.psec) { PSEC.el['PLAYER & MOVES'].appendChild(g); g.dataset.psec = 'PLAYER & MOVES'; } // gripPanel's own block
  /* (1731) TITLE: every title / select / menu switch gathers into one section at the top (open by default), so the title's DEBUG pill shows them first */
  for (const n of PSEC.names) { if (n === 'TITLE') continue; for (const el of [...PSEC.el[n].children]) { const t = (el.textContent || '').trim().toUpperCase(); if (PSEC.titleRe.test(t)) { PSEC.el.TITLE.appendChild(el); el.dataset.psec = 'TITLE'; } } }
  for (const n of PSEC.names) { const b = PSEC.el[n], h = b.previousSibling; const want = b.children.length ? '' : 'none'; if (h.style.display !== want) h.style.display = want; } } // empty sections hide
setInterval(psecSweep, PSEC.every);
/* (1731, Colin: "I can't reach the debug panel from the START screen") the title's DEBUG PILL: bottom-left inside the safe area, styled like the FPS chip. Tap = the same perf panel
   (search bar, TITLE section on top) over the title. Its chevron (or a press-and-hold) folds it into a 7 px edge tab for clean footage; tap the tab to bring it back (santa.tdbgfold).
   Title screens only; FILM MODE and pause hide it. */
{ const TD = { fold: (() => { try { return localStorage.getItem('santa.tdbgfold') === '1'; } catch (e) { return false; } })() };
  const st = document.createElement('style'); st.textContent = `#tdbg { position: fixed; left: calc(env(safe-area-inset-left) + 8px); bottom: calc(env(safe-area-inset-bottom) + 8px); z-index: 27; display: none; align-items: center; gap: 0;
      font: 800 10px/1 ui-monospace, monospace; color: #2ff; background: rgba(0,0,0,.55); border: 1px solid rgba(40,255,255,.45); border-radius: 6px; touch-action: none; user-select: none; -webkit-user-select: none; }
    body.selecting #tdbg { display: flex; } body.film #tdbg, body.paused #tdbg, body.loading #tdbg { display: none !important; }
    #tdbg .tdl { padding: 5px 7px 5px 8px; letter-spacing: .08em; } #tdbg .tdc { padding: 5px 7px; border-left: 1px solid rgba(40,255,255,.3); opacity: .8; }
    #tdbg.on { color: #001b1f; background: #2ff; }
    #tdbg.fold { left: env(safe-area-inset-left); width: 7px; height: 34px; padding: 0; border-left: 0; border-radius: 0 4px 4px 0; background: rgba(40,255,255,.22); border-color: rgba(40,255,255,.35); }
    #tdbg.fold > span { display: none; } #tdbg.fold::before { content: ''; position: absolute; left: 0; right: -18px; top: -10px; bottom: -10px; }`; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'tdbg'; el.innerHTML = '<span class="tdl">DEBUG</span><span class="tdc">‹</span>'; document.body.appendChild(el);
  const draw = () => { el.classList.toggle('fold', TD.fold); const p = document.getElementById('perf'); el.classList.toggle('on', !TD.fold && !!(p && p.classList.contains('on'))); };
  const setFold = f => { TD.fold = f; try { localStorage.setItem('santa.tdbgfold', f ? '1' : '0'); } catch (e) {} draw(); };
  const openPanel = () => { const bd = document.getElementById('build'); if (bd) bd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    const p = document.getElementById('perf'); if (p && p.classList.contains('on') && PSEC.el.TITLE) { psecSweep(); const b = PSEC.el.TITLE; if (b.style.display === 'none') b.previousSibling.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); p.scrollTop = 0; } draw(); };
  let hold = 0, held = false;
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); held = false; clearTimeout(hold); if (TD.fold) { held = true; setFold(false); return; } /* the tab only unfolds */
    if (e.target.classList.contains('tdc')) { held = true; setFold(true); return; } hold = setTimeout(() => { held = true; setFold(true); }, 550); });
  el.addEventListener('pointerup', e => { e.stopPropagation(); clearTimeout(hold); if (held || TD.fold) return; openPanel(); });
  el.addEventListener('pointercancel', () => clearTimeout(hold));
  { const b = document.createElement('button'), on = () => { try { return localStorage.getItem('santa.ldpunch') !== '0'; } catch (e) { return true; } }, l = () => b.textContent = 'LOAD ART PUNCH: ' + (on() ? 'ON (+sat, deeper darks)' : 'OFF (original)'); l(); /* (1772) the boot art's baked punch (index.html loadArt) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.ldpunch', on() ? '0' : '1'); } catch (er) {} l(); setTimeout(() => location.reload(), 150); }); perfRow('TITLE', b); }
  { const b = document.createElement('button'), on = () => { try { return localStorage.getItem('santa.ldfocus') !== '0'; } catch (e) { return true; } }, l = () => b.textContent = 'LOAD FOCUS: ' + (on() ? 'ON (dark pool under the emblem)' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.ldfocus', on() ? '0' : '1'); } catch (er) {} l(); setTimeout(() => location.reload(), 150); }); perfRow('TITLE', b); }
  { const b = document.createElement('button'), M = ['LINEAR', 'RIM', 'FLAT', 'CENTRE'], g = () => { try { return localStorage.getItem('santa.ldfshape') || 'LINEAR'; } catch (e) { return 'LINEAR'; } },
      l = () => b.textContent = 'LOAD FOCUS SHAPE: ' + g() + '  [LINEAR = darkest at the bottom, light at the top / RIM = lighter at her hand, darkest at the edges / FLAT = even / CENTRE = old, darkest at the hand]'; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const n = M[(M.indexOf(g()) + 1) % M.length]; try { localStorage.setItem('santa.ldfshape', n); } catch (er) {} l(); setTimeout(() => location.reload(), 150); }); perfRow('TITLE', b); }
  setInterval(draw, 500); draw(); if (window.JAX) JAX.tdbg = { open: openPanel, fold: setFold }; }
// FPS ON HUD: a tiny FPS / worst-ms chip under the BUILD tag while playing (perfTick feeds it every .5 s), toggled in PERFORMANCE (santa.fpschip)
const FPSC = { on: (() => { try { return localStorage.getItem('santa.fpschip') !== '0'; } catch (e) { return true; } })(), el: document.createElement('div') };
FPSC.el.id = 'fpschip'; document.body.appendChild(FPSC.el);
/* (his: 'tap the frame rate thing to hide it -- it turns into a small pill on the right side') tap = MINI (just the fps number) <-> FULL, remembered */
try { FPSC.mini = localStorage.getItem('santa.fpsmini') === '1'; } catch (e) { FPSC.mini = false; }
FPSC.el.style.pointerEvents = 'auto'; FPSC.el.style.cursor = 'pointer';
FPSC.el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FPSC.mini = !FPSC.mini; try { localStorage.setItem('santa.fpsmini', FPSC.mini ? '1' : '0'); } catch (er) {} if (FPSC.last) fpsChip(...FPSC.last); });
function tresChip() { if (typeof FPSC === 'undefined') return; const el = TRES.el || (TRES.el = (() => { const d = document.createElement('div'); d.id = 'treschip'; d.style.cssText = 'position:fixed;right:6px;top:calc(env(safe-area-inset-top,0px) + 4px);z-index:5;font:10px monospace;color:#9ff;background:rgba(0,0,0,.45);padding:2px 5px;border-radius:4px;pointer-events:none'; document.body.appendChild(d); return d; })());
  el.style.display = FPSC.on && selecting ? 'block' : 'none'; const calls = TRES.calls || 0; el.textContent = TRES.fps + ' fps · worst ' + TRES.wr + ' ms · res ' + renderer.getPixelRatio().toFixed(2) + ' · ' + calls + ' draws' + (typeof OSCG !== 'undefined' ? ' · osc ' + OSCG.live : ''); } // (985) the TITLE chip (FPS ON HUD shows it)
/* (1633) the stale-build flag on the chip's BUILD line: version.json (each deploy writes it) checked on load + every 60 s; RELOAD: live n when newer */
setTimeout(() => { const chk = () => liveBuild().then(n => { FPSC.live = n; }); chk(); setInterval(chk, 60000); }, 3000);
function fpsChip(fps, worst, more) { FPSC.last = [fps, worst, more]; if (FPSC.on && !selecting && (FPSC.mini || (typeof HUDC !== 'undefined' && HUDC.on))) { FPSC.el.style.display = 'block'; { const h = document.getElementById('hud'), r = h && h.getBoundingClientRect(); if (r && r.height) FPSC.el.style.top = Math.round(r.bottom + 6) + 'px'; } FPSC.el.textContent = fps + ''; FPSC.el.style.borderRadius = '999px'; FPSC.el.style.padding = '3px 8px'; return; } FPSC.el.style.borderRadius = ''; FPSC.el.style.padding = ''; const show = FPSC.on && !selecting; { const h = document.getElementById('hud'), r = h && h.getBoundingClientRect(); if (r && r.height) FPSC.el.style.top = Math.round(r.bottom + 6) + 'px'; } FPSC.el.style.display = show ? 'block' : 'none'; if (show) { FPSC.el.textContent = 'BUILD ' + (typeof BUILD !== 'undefined' ? BUILD : '?') + (FPSC.live > BUILD ? '  RELOAD: live ' + FPSC.live : '') + ' · ' + fps + ' FPS · ' + Math.round(worst) + ' ms' + (more ? '\n' + more : ''); FPSC.el.style.color = FPSC.live > BUILD ? '#ff5a6e' : ''; /* (1633) stale build: the chip goes red */ /* (Colin, Dec 11) the build number lives in the expanded FPS chip */ FPSC.el.style.whiteSpace = 'pre'; } }
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'FPS ON HUD ' + (FPSC.on ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FPSC.on = !FPSC.on; try { localStorage.setItem('santa.fpschip', FPSC.on ? '1' : '0'); } catch (er) {} lbl(); if (!FPSC.on) FPSC.el.style.display = 'none'; });
  perfRow('PERFORMANCE', b); }

// (build 491, his: "I can't scroll the debug menu without pushing buttons -- it clicks on first touch instead of on release"): ONE guard on #perf, in the
// capture phase, so no row's own pointerdown ever sees a raw touch. A press only marks the control (.pspress); a RELEASE re-sends it (pointerdown +
// pointerup, marked e.psTap, e.psDur = how long it was held) -- and only if the finger moved < PST.move px and the panel did not scroll in between.
// Any drag / scroll / pointercancel (the browser taking the scroll) drops it. Native touch scrolling is untouched.
const PST = { move: 10, cur: null };
function psTapGuard(box, opt = {}) { /* (877, his on the SANDBOX list: "I was trying to scroll, let go, and it just chose something") the same guard on EVERY scrolling
     menu (the perf panel, SANDBOX, SETTINGS, the PLAY menu, PAUSE): a control fires only on a clean RELEASE -- moved < PST.move px, nothing inside the menu
     scrolled during the touch (a scroll event on ANY scroller in it, caught in the capture phase), held < opt.maxDur ms when set -- and a touch that lands
     while the list is still gliding (a scroll < PST.glide ms ago) only stops the glide, it never selects */
  const ctl = t => t && t.closest && (t.closest('button') || t.closest('[data-p]') || t.closest('.psh') || t.closest('.tile'));
  let cur = null, lastScroll = -1e9;
  const drop = () => { if (cur) { cur.el.classList.remove('pspress'); cur = null; } };
  box.addEventListener('pointerdown', e => { if (e.psTap || !e.isTrusted) return; const el = ctl(e.target); if (!el || !box.contains(el)) return;
    e.stopImmediatePropagation(); drop(); if (performance.now() - lastScroll < PST.glide) return; /* it was gliding: this touch just stops it */
    cur = { el, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; el.classList.add('pspress'); }, true);
  box.addEventListener('pointermove', e => { const C = cur; if (!C || e.pointerId !== C.id) return; if (Math.hypot(e.clientX - C.x, e.clientY - C.y) > PST.move) drop(); }, true);
  box.addEventListener('scroll', () => { lastScroll = performance.now(); drop(); }, { capture: true, passive: true }); box.addEventListener('pointercancel', drop, true);
  box.addEventListener('pointerup', e => { if (e.psTap || !e.isTrusted) return; const C = cur; if (!C || e.pointerId !== C.id) { if (ctl(e.target)) e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation(); const dur = performance.now() - C.t; const ok = Math.hypot(e.clientX - C.x, e.clientY - C.y) <= PST.move && !(opt.maxDur && dur > opt.maxDur) && C.el.contains(document.elementFromPoint(e.clientX, e.clientY) || C.el);
    const el = C.el; drop(); if (!ok) return;
    for (const type of ['pointerdown', 'pointerup']) { const ev = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }); ev.psTap = true; ev.psDur = dur; el.dispatchEvent(ev); } }, true);
}
PST.glide = 140;
setTimeout(() => { for (const id of ['sandboxes', 'settings', 'pause', 'mm']) { const el = document.getElementById(id); if (el) psTapGuard(el, { maxDur: 600 }); }
  const st = document.createElement('style'); st.textContent = '#sandboxes .pspress, #settings .pspress, #pause .pspress, #mm .pspress { background: rgba(120,230,255,.22) !important; border-color: #9ff0ff !important; }'; document.head.appendChild(st); }, 0);
SELG.feet = () => { const f = selRoot.getWorldPosition(new THREE.Vector3()), out = { char: charId }; model.updateMatrixWorld(true);
  model.traverse(b => { if (b.isBone && /(foot|toe)/i.test(b.name) && !/end/i.test(b.name)) { const v = b.getWorldPosition(new THREE.Vector3()); const c = v.clone().applyMatrix4(camera.matrixWorldInverse); out[b.name.replace(/^.*[:_]/, '')] = [+(v.y - f.y).toFixed(3), +(-c.z).toFixed(2)]; } }); return out; }; // (debug) [height over floor, depth from camera]
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'HUD TINT ' + HUDTINT.cur.toUpperCase() + (HUDART.cur === 'v3' ? ' (v2 art only)' : ' (tap = next)'); lbl(); // (build 507)
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUDTINT.cur = HUDTINT.opts[(HUDTINT.opts.indexOf(HUDTINT.cur) + 1) % HUDTINT.opts.length];
    try { localStorage.setItem('santa.hudtint', HUDTINT.cur); } catch (er) {} hudStackImg.src = hudTintSrc(); lbl(); }); perfRow('LOOK', b); }
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'HUD ART ' + HUDART.cur.toUpperCase() + ' (tap = switch)'; lbl(); // (build 511) his v3 repaint / the v2 art (+ HUD TINT)
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUDART.cur = HUDART.cur === 'v3' ? 'v2' : 'v3'; try { localStorage.setItem('santa.hudart', HUDART.cur); } catch (er) {} hudArtApply(); lbl(); });
  perfRow('LOOK', b); setTimeout(hudArtApply, 0); }

// ---------------------------------------------------------------- TITLE ART (build 532, his: "image 1 for the START SCREEN instead of the 3D model for now ... FLAG the
// 3D aim thing for her character"): when the hero is CYANIDE ('cyber') and TITLE ART is on (perf LOOK, santa.titleart, default ON), his painting stands on
// the pad in place of her 3-D model: placed every frame from the stand (its bottom on the deck point, her height x TART.k), a CSS breathe / glow idle.
// Her 3-D model is hidden and the cursor aim (titleAim) + foot plant (plantFeet) skip her; the other heroes are untouched; PLAY shows the 3-D her again.
const TART = { on: (() => { try { return localStorage.getItem('santa.titleart2') === '1'; } catch (e) { return false; } })(), /* (build 633, his: CYANIDE back in 3-D on the title -- the art OFF by default; a fresh key so every phone starts off) */ el: document.getElementById('selart'), k: 1.16, ar: 786 / 1200, H: 1.72 };
function tartActive() { return TART.on && selecting && charId === 'cyber'; }
(function tartLoop() { requestAnimationFrame(tartLoop); try {
  const act = tartActive(); if (model && charId === 'cyber') model.visible = !act || !selecting; if (!act) { if (TART.el.style.display !== 'none') TART.el.style.display = 'none'; return; }
  const f = selRoot.getWorldPosition(new THREE.Vector3()), top = f.clone(); top.y += TART.H; f.project(camera); top.project(camera);
  const fx = (f.x + 1) / 2 * innerWidth, fy = (1 - f.y) / 2 * innerHeight, ty = (1 - top.y) / 2 * innerHeight, h = (fy - ty) * TART.k, w = h * TART.ar, S = TART.el.style;
  S.display = 'block'; S.height = h.toFixed(1) + 'px'; S.width = w.toFixed(1) + 'px'; S.left = (fx - w * .51).toFixed(1) + 'px'; S.top = (fy - h * .985).toFixed(1) + 'px';
} catch (e) {} })();
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE ART (CYANIDE) ' + (TART.on ? 'ON' : 'OFF (3-D model)'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TART.on = !TART.on; try { localStorage.setItem('santa.titleart2', TART.on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
{ const b = document.createElement('button'); b.textContent = 'REBUILD THE LEVEL (or the R key)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); buildLevel(); }); perfRow('DEBUG', b); } // (564) off the HUD

// ---------------------------------------------------------------- TAP-TO-PILL (build 568, his: "in KORAJIN everything could be tapped into little SEMI-TRANSPARENT PILLS,
// minimise and open them, so you could clean up the HUD"). The STACK (health / power / volts): tap it = a pill with a heart + her HP; tap the pill =
// the stack again. The WEAPON RAIL: its little ⌄ tab folds it (tapping the rail itself picks weapons) into a pill with the held weapon; tap = open.
// The map folds on its own tap (11b). Each remembered (santa.pill.*). All taps stop at the HUD (06's HUD-first list). HUD OPACITY: perf LOOK (santa.hudop).
const HPILL = { st: (() => { try { return JSON.parse(localStorage.getItem('santa.pill') || '{}'); } catch (e) { return {}; } })() };
function hpillSave() { try { localStorage.setItem('santa.pill', JSON.stringify(HPILL.st)); } catch (e) {} }
function hpillMake(id, html, onTap) { const p = document.createElement('div'); p.className = 'hpill'; p.id = id; p.innerHTML = html; document.body.appendChild(p);
  p.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); onTap(); try { sfxSet('ui', .4, 1.1, 1.2); } catch (er) {} }); return p; }
// the STACK
const stackPill = hpillMake('stackpill', '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#6dff8a"/></svg><b></b>', () => stackFold(false));
stackPill.style.left = 'calc(env(safe-area-inset-left) + 8px)'; stackPill.style.top = 'calc(env(safe-area-inset-top) + 8px)';
hudStackImg.style.pointerEvents = 'auto'; hudStack.style.pointerEvents = 'auto'; hudStack.style.touchAction = 'none';
hudStack.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); stackFold(true); try { sfxSet('ui', .4, 1.1, 1.2); } catch (er) {} });
function stackFold(on) { if (on && typeof THUD !== 'undefined' && THUD.on) return; /* (778) his top HUD doesn't fold: its taps are its buttons */ HPILL.st.stack = on ? 1 : 0; hpillSave(); hpillTick(true); }
// the RAIL: a fold tab on it + a pill showing the held weapon
const railTab = document.createElement('div'); railTab.id = 'railfold'; railTab.textContent = '–'; document.getElementById('wswap').appendChild(railTab);
railTab.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HPILL.st.rail = 1; hpillSave(); hpillTick(true); try { sfxSet('ui', .4, 1.1, 1.2); } catch (er) {} }, true);
const railPill = hpillMake('railpill', '<span></span>', () => { HPILL.st.rail = 0; hpillSave(); hpillTick(true); });
function hpillTick(force) { const play = !selecting, R = document.documentElement.style;
  const sf = play && HPILL.st.stack; if (force || hpillTick.sf !== sf) { hpillTick.sf = sf; hudStack.style.visibility = sf ? 'hidden' : ''; stackPill.style.display = sf ? 'flex' : 'none';
    R.setProperty('--stackfold', sf ? '1' : '0'); document.body.classList.toggle('stackfold', !!sf); }
  if (sf) { const t = String(Math.max(0, Math.round(player.hp ?? 0))); if (stackPill.lastChild.textContent !== t) stackPill.lastChild.textContent = t; }
  const ws = document.getElementById('wswap'), rf = play && HPILL.st.rail;
  if (force || hpillTick.rf !== rf) { hpillTick.rf = rf; if (rf) { const r = ws.getBoundingClientRect(); if (r.width) { railPill.style.left = 'auto'; railPill.style.right = Math.round(innerWidth - r.right) + 'px'; railPill.style.top = Math.round(r.top) + 'px'; } }
    ws.style.visibility = rf ? 'hidden' : ''; railPill.style.display = rf ? 'flex' : 'none'; }
  if (rf) { const on = ws.querySelector('.slot.on svg'); const k = on ? on.outerHTML : ''; if (railPill.dataset.k !== k) { railPill.dataset.k = k; railPill.firstChild.innerHTML = k; const sv = railPill.querySelector('svg'); if (sv) { sv.style.width = '28px'; sv.style.height = '17px'; sv.style.fill = '#fff'; } } } }
(function hpLoop() { requestAnimationFrame(hpLoop); try { hpillTick(); } catch (e) {} })();
// HUD OPACITY (perf LOOK): .4 .. 1, default .85
{ let op = .85; try { const v = parseFloat(localStorage.getItem('santa.hudop')); if (v >= .4 && v <= 1) op = v; } catch (e) {} document.documentElement.style.setProperty('--hudop', op);
  const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px'; const show = () => t.textContent = 'HUD OPACITY ' + op.toFixed(2); show();
  for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px;text-align:center';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); op = Math.round(clamp(op + d * .05, .4, 1) * 100) / 100; document.documentElement.style.setProperty('--hudop', op); try { localStorage.setItem('santa.hudop', String(op)); } catch (er) {} show(); }); r.appendChild(b); }
  r.insertBefore(t, r.firstChild); perfRow('LOOK', r); }
// ---------------------------------------------------------------- TITLE QUALITY (build 629, his: "the title screen render looks low quality ... TRIPO's viewer is
// surely just three.js, no reason ours can't look that good"). What was degrading the 3-D hero on the title, measured in the code:
//   RES: the title drew at the GAME's ratio -- AUTO starts at 1.25 and tops out at 1.6 (a 3x phone: ~42 % of its pixels, then upscaled = soft);
//   POST: his game grade -- sharpen .8 (fizzes fine texture), exposure .5 into ACES, a full vignette, sat 1.06; LIGHT: a pink key (with its own
//   self-shadow), a 2.6 cyan rim, a magenta fill and a purple hemi -- every texture recoloured; TEXTURES: anisotropy 1 (07 now sets 8 on the heroes'
//   maps), and since 627 the heroes' 2K maps were cut to 1K (07 TEXCAP, fixed in 628).
// Each lever is a switch (perf panel, LOOK): TITLE RES FULL / AUTO, TITLE LIGHT STUDIO / GAME, TITLE POST CLEAN / GAME, TITLE BG ON / OFF, TITLE POSE IDLE / AIM.
//   FULL = the device's own ratio (capped at TQ.cap) on the title only -- the game keeps AUTO. STUDIO = a soft neutral rig (a grey room's light + a
//   gentle key, a cool fill, a subtle rim, no shadow) -- the textures carry the look, as TRIPO's viewer. CLEAN = Khronos PBR NEUTRAL tone mapping
//   (keeps base colours), no sharpen, a light vignette, the glow only above a high threshold, MSAA. BG OFF = a plain charcoal radial gradient
//   (TRIPO's), the stage's dressing hidden. IDLE = the hero stands in her own idle (calm: the action idle, one leg back), no gun, no cursor aim.
/* (build 633, his: the title look = his approved render -- NO background (TITLE BG OFF by default, the switch stays; a new backdrop later), every hero in the plain IDLE; a fresh key (santa.tq2) so every phone starts on it) */
const TQ = Object.assign({ res: 'FULL', light: 'STUDIO', post: 'CLEAN', bg: 'MOON', pose: 'IDLE', dim: 'ON' }, (() => { try { return JSON.parse(localStorage.getItem('santa.tq3') || '{}'); } /* (build 652) santa.tq3: every phone starts on his MOON backdrop */ catch (e) { return {}; } })());
TQ.pose = (() => { try { const v = localStorage.getItem('santa.tqpose2'); return v === 'IDLE' || v === 'AIM' ? v : 'DANCE'; } catch (e) { return 'DANCE'; } })(); /* (769) TITLE POSE DANCE by default: its own key, so every phone starts dancing */
TQ.cap = 3; TQ.head = 0; /* (build 648, his: 'you made them all look DOWN') no ease toward rest unless a hero asks (def.titleHead: ROBOTHEAD's TV head) -- their rest sits BELOW where their idle holds the head */ TQ.studio = null; TQ.k = TQ.light === 'STUDIO' ? 1 : 0; TQ.hid = null; TQ.grad = null; TQ.gunHid = null;
function tqSave() { try { localStorage.setItem('santa.tq3', JSON.stringify({ res: TQ.res, light: TQ.light, post: TQ.post, bg: TQ.bg, pose: TQ.pose, dim: TQ.dim })); localStorage.setItem('santa.tqpose2', TQ.pose); localStorage.setItem('santa.tqbg2', TQ.bg); } catch (e) {} }
TQ.bg = (() => { try { const v = localStorage.getItem('santa.tqbg2'); return v === 'BAY' || v === 'ON' || v === 'OFF' ? v : 'MOON'; } catch (e) { return 'MOON'; } })(); /* (Santa b156) lane C's snowy MOON backdrop by default (was Cyanide's print BAY): a fresh key, santa.tqbg2 */
function tqIdle() { return tposeOn() && TQ.pose !== 'AIM'; } /* (769) DANCE too: no gun, no cursor aim */
function tqDance() { return tposeOn() && TQ.pose === 'DANCE'; } // read by animate (pisDown) and the title aim
// the resolution: every frame, both screens -- the title at the device's ratio, the game at AUTO's / the fixed RES (10 apply keeps DRES.fixed)
// (985, his iPhone: "smooth on the select screen, then it slows WAY down -- everything") the title rendered at the device's FULL ratio (capped at 3): on his
// iPhone ~3.3 Mpx a frame of additive holograms + post + MSAA -- fine for a few seconds, then the GPU heats and iOS throttles it (a sustained slowdown, not a
// hitch; headless the JS + memory stay flat for a minute). Now: the title's cap is 2 on touch (TRES.cap, perf), and an ADAPTIVE title ratio (TRES.r) steps down .25
// (to 1.25) when the frame average over 2 s misses ~45 fps, back up .25 after 4 good checks (a 20 s hold after a step down). TITLE CHIP: fps / worst ms / ratio / draws
const TRES = { cap: (() => { try { const v = localStorage.getItem('santa.trescap'); if (v) return +v; } catch (e) {} return matchMedia('(pointer: coarse)').matches ? 2 : 3; })(), r: 0, t0: 0, n: 0, ms: 0, worst: 0, good: 0, hold: 0, last: 0, fps: 0, wr: 0 };
function titleRes() { if (selecting && TQ.res === 'FULL') { const now = performance.now(), dt = TRES.last ? now - TRES.last : 16; TRES.last = now; if (!TRES.r) TRES.r = TRES.cap;
    if (dt < 1000) { TRES.n++; TRES.ms += dt; TRES.worst = Math.max(TRES.worst, dt); } if (!TRES.t0) TRES.t0 = now;
    if (now - TRES.t0 > 2000 && TRES.n > 3) { const avg = TRES.ms / TRES.n; TRES.fps = Math.round(1000 / avg); TRES.wr = Math.round(TRES.worst); const fc = typeof FCAP !== 'undefined' && FCAP.mode ? 1000 / FCAP.mode : 0, slow = fc ? fc * 1.15 : 22, fast = fc ? fc * 1.04 : 17.5;
      if (avg > slow && now > TRES.hold && TRES.r > 1.25) { TRES.r = Math.max(1.25, TRES.r - .25); TRES.hold = now + 20000; TRES.good = 0; } else if (avg < fast) { if (++TRES.good >= 4 && TRES.r < TRES.cap && now > TRES.hold) { TRES.r = Math.min(TRES.cap, TRES.r + .25); TRES.good = 0; } } else TRES.good = 0;
      TRES.t0 = now; TRES.n = 0; TRES.ms = 0; TRES.worst = 0; tresChip(); } } else TRES.last = 0;
  const g = DRES.auto ? DRES.r : (DRES.fixed || DRES.r), want = Math.min(devicePixelRatio || 1, selecting && TQ.res === 'FULL' ? Math.min(TRES.cap, TRES.r || TRES.cap) : g);
  if (Math.abs(renderer.getPixelRatio() - want) > 1e-3) { renderer.setPixelRatio(want); renderer.setSize(innerWidth, innerHeight); } }
function tqStudio() { if (TQ.studio) return TQ.studio;
  const e = new THREE.Scene(), room = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x3c3c3e, side: THREE.BackSide })); e.add(room);
  for (const [x, y, z, k] of [[-3, 3, 3, 3], [3, 1, 2, 1.2], [0, 2, -4, 1.5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); p.position.set(x, y, z); p.lookAt(0, 1, 0); e.add(p); }
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(e, .04).texture; pm.dispose();
  const key = new THREE.DirectionalLight(0xfff6ee, 0), fill = new THREE.DirectionalLight(0xdfe8ff, 0), rim = new THREE.DirectionalLight(0xffffff, 0), hemi = new THREE.HemisphereLight(0xffffff, 0x4a4a4a, 0);
  key.position.set(-2, 3.2, 3.5); fill.position.set(3, 1.2, 2.5); rim.position.set(1.2, 2.6, -3.5); stage.add(key, fill, rim, hemi);
  return TQ.studio = { env, L: [[key, 1.25], [fill, .45], [rim, .85], [hemi, .3]], gameEnv: stage.environment, gameEnvK: stage.environmentIntensity }; }
function tqGrad() { if (TQ.grad) return TQ.grad; const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 440, 0, 256, 440, 640); g.addColorStop(0, '#4b4c50'); g.addColorStop(.55, '#2c2d30'); g.addColorStop(1, '#18191b'); x.fillStyle = g; x.fillRect(0, 0, 512, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return TQ.grad = t; }
// HIS MOON BACKDROP (build 652, images/title_bg_moon.webp, 941 x 1672 portrait: the pink moon top right, a skull-circle landing pad as the floor at TQM.padY
// down the art). Drawn into a canvas at the SCREEN's aspect: portrait = cover (cropped at the sides); landscape = the whole picture kept (moon AND pad) as
// a tall panel behind the hero (her x: SELW.x), the rest of the screen the same art stretched + darkened + blurred. The hero's feet go on the pad (tqFeet).
// (build 656) HIS WIDE ART too (images/title_bg_moon_wide.webp, 1672 x 941: the pad + skull circle bottom centre, the moon upper right of centre): the art whose
// aspect is nearer the screen's is drawn, COVER-fit (no more tall panel + blurred sides). Each art knows its skull circle's centre (padX / padY, measured);
// after the crop that becomes the hero's feet on screen (TQM.feet: y down, x across) -- 10's title camera puts her there
const TQM = { arts: { tall: { src: './images/title_bg_moon.webp?v=' + BUILD, padX: .51, padY: .733 }, wide: { src: './images/title_bg_moon_wide.webp?v=' + BUILD, padX: .505, padY: .845 } }, tex: null, asp: 0, feet: null };
function tqMoon() { const W = innerWidth, H = innerHeight, a = W / H, key = a > 1 ? 'wide' : 'tall', A = TQM.arts[key];
  if (!A.img) { A.img = new Image(); A.img.src = A.src; } const im = A.img; if (!im.complete || !im.naturalWidth) return null;
  if (TQM.tex && Math.abs(a - TQM.asp) < 1e-3 && TQM.dimAt === TQ.dim && TQM.key === key) return TQM.tex; TQM.asp = a; TQM.dimAt = TQ.dim; TQM.key = key;
  const ch = Math.min(2048, Math.max(1024, Math.round(im.naturalHeight * Math.max(1, a / (im.naturalWidth / im.naturalHeight))))), cw = Math.round(ch * a), cv = TQM.cv || (TQM.cv = document.createElement('canvas')); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
  const ia = im.naturalWidth / im.naturalHeight; let dw, dh, ox, oy;
  if (a <= ia) { dh = ch; dw = ch * ia; ox = (cw - dw) / 2; oy = 0; } // the screen narrower than the art: full height, the sides trimmed
  else { dw = cw; dh = cw / ia; ox = 0; oy = Math.min(0, Math.max(ch - dh, ch * .9 - A.padY * dh)); } // wider: full width, trimmed top / bottom -- the pad kept no lower than 90 % (an iPhone's 2.16:1 can't hold all of the moon AND the pad)
  g.drawImage(im, ox, oy, dw, dh);
  const hx = ox + A.padX * dw, hy = oy + A.padY * dh; TQM.feet = [hy / ch, hx / cw];
  // (build 654, his: 'dimming the background ... and adding like a lighting effect'): TITLE DIM -- the art dimmed, a soft pink light behind the hero, a cyan pool
  // on the pad at her feet and a vignette, so she reads first
  if (TQ.dim === 'ON') { const r = Math.max(cw, ch) * .55;
    g.fillStyle = 'rgba(6,2,16,.42)'; g.fillRect(0, 0, cw, ch);
    const gl = g.createRadialGradient(hx, hy - ch * .16, 0, hx, hy - ch * .16, r); gl.addColorStop(0, 'rgba(255,150,230,.20)'); gl.addColorStop(.45, 'rgba(255,120,220,.07)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.fillRect(0, 0, cw, ch);
    const pool = g.createRadialGradient(hx, hy, 0, hx, hy, Math.min(cw, ch * 1.2) * .38); pool.addColorStop(0, 'rgba(120,240,255,.22)'); pool.addColorStop(1, 'rgba(0,0,0,0)');
    g.setTransform(1, 0, 0, .28, 0, hy * (1 - .28)); g.fillStyle = pool; g.fillRect(0, 0, cw, ch / .28); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    const vg = g.createRadialGradient(hx, ch * .5, Math.min(cw, ch) * .35, hx, ch * .5, Math.max(cw, ch) * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, cw, ch); }
  if (!TQM.tex) { TQM.tex = new THREE.CanvasTexture(cv); TQM.tex.colorSpace = THREE.SRGBColorSpace; } TQM.tex.image = cv; TQM.tex.needsUpdate = true; return TQM.tex; }
function tqFeet() { return selecting && (TQ.bg === 'MOON' || TQ.bg === 'BAY') && TQM.feet ? [TQM.feet[0], TQM.feet[0]] : null; } // (10's title camera) her feet on his pad (y down the screen)
function tqX() { return selecting && (TQ.bg === 'MOON' || TQ.bg === 'BAY') && TQM.feet && innerWidth > innerHeight ? TQM.feet[1] * 2 - 1 : null; } // (10, wide) her place across the screen (ndc): the pad's
// the title's frame: replaces 10's `updateStage + lookRender(stage)` while selecting
function titleRender(dt) {
  updateStage(dt);
  // LIGHT: the studio rig and the game's stage lights cross-fade (TQ.k), the environment swaps at the half-way point
  const S = tqStudio(); TQ.k = damp(TQ.k, TQ.light === 'STUDIO' ? 1 : 0, 8, dt);
  for (const [L, k] of S.L) L.intensity = k * TQ.k; for (const [L, k] of STAGEL.game) L.intensity = k * (1 - TQ.k);
  if (STAGEL.key) STAGEL.key.castShadow = TQ.k < .5;
  if (TQ.k >= .5) { stage.environment = S.env; stage.environmentIntensity = 1; } else { stage.environment = S.gameEnv; stage.environmentIntensity = S.gameEnvK; }
  // BG: the stage dressing hidden behind a plain gradient
  if (TQ.bg === 'OFF' || TQ.bg === 'MOON' || TQ.bg === 'BAY') { if (!TQ.hid) { TQ.hid = []; for (const c of stage.children) if (c !== selRoot && !c.isLight && c.visible && !c.userData.tkeep) { c.visible = false; TQ.hid.push(c); } } stage.background = TQ.bg === 'MOON' ? tqMoon() || tqGrad() : TQ.bg === 'BAY' ? (tqMoon(), TBAY.bg) : tqGrad(); }
  else if (TQ.hid) { for (const c of TQ.hid) c.visible = true; TQ.hid = null; stage.background = STAGEBG.on && STAGEBG.tex ? STAGEBG.tex : null; }
  try { tbayTick(dt); } catch (e) { if (!TBAY.err) { TBAY.err = 1; console.warn('title bay', e); } } /* (913) the print bay */
  { const m = TQ.bg === 'MOON' || TQ.bg === 'BAY'; if (m !== TQ.moonCls) { TQ.moonCls = m; document.body.classList.toggle('tqmoon', m); titleAnimRestart(); } } // (652) the title layout for his backdrop (index.html body.tqmoon)
  // (652) the studio rim + fill pick up his backdrop's pink moon and cyan neon
  { const m = TQ.bg === 'MOON' || TQ.bg === 'BAY'; if (S.L[2][0].userData.moon !== m) { S.L[2][0].userData.moon = m; S.L[2][0].color.setHex(m ? 0xff7ad8 : 0xffffff); S.L[1][0].color.setHex(m ? 0xa8f0ff : 0xdfe8ff); S.L[2][1] = m ? 1.25 : .85; } }
  // POSE: no gun in the idle
  if (tqIdle()) { if (!TQ.gunHid) TQ.gunHid = new Set(); for (const g of [pistol, typeof pistolL !== 'undefined' ? pistolL : null, launcher, typeof longGun !== 'undefined' ? longGun : null]) if (g && g.visible) { g.visible = false; TQ.gunHid.add(g); } }
  // HEAD UP: the idle (calm) bows her head -- on a deep TV head that read as 'pitched at the camera'; on the title the neck + head ease back toward their rest
  heroHeadLift();
  try { twTick(dt); } catch (e) { if (!TW.err) { TW.err = 1; console.warn('title wheel', e); } } /* (880) the hero wheel */
  try { rmenuTick(dt); } catch (e) { if (!RING.err) { RING.err = 1; console.warn('ring menu', e); } } /* (989) the RING menu */
  try { tswTick(dt); } catch (e) { if (!TSW.err) { TSW.err = 1; console.warn('title swarm', e); } tswEnd(); } /* (917) the swarm */
  try { tlogoTick(); } catch (e) { if (!TLOGO.err) { TLOGO.err = 1; console.warn('title logo', e); } } /* (843) the logo IN the scene, behind the robot */
  try { tbotTick(dt); } catch (e) { if (!TBOT.err) { TBOT.err = 1; console.warn('title robot', e); } } /* (842) the 3-D robot */
  try { titleGunArm(dt); } catch (e) { if (!TGA.err) { TGA.err = 1; console.warn('title gun arm', e); } } /* (841) her gun arm, over the pose */
  try { selFreeArm(); } catch (e) { if (!FREEARM.err) { FREEARM.err = 1; console.warn('free arm', e); } } /* (RELIC) the free arm turned out, over the idle / dance */
  try { dfeetLock(); } catch (e) { if (!DFEET.err) { DFEET.err = 1; console.warn('dance feet', e); } } try { gunClear(dt); } catch (e) { if (!GCLR.err) { GCLR.err = 1; console.warn('gun clear', e); } } /* (GUN CLEAR) the pistol off her body while she dances -- after the legs are locked */ /* (DANCE FEET) both feet locked flat at her rest stance -- last, after the gun arm's hip turn */
  try { gripCurl(dt, true); } catch (e) { if (!GRIP.err) { GRIP.err = 1; console.warn('finger grip', e); } } try { geFingers('title'); } catch (e) {} /* (09i GRIP EDITOR) */ /* (09, his 864) the fingers round the title gun */
  // POST: the clean grade, for this draw only
  if (TQ.post === 'CLEAN' && KL.on) { const keep = { aa: KL.aa, sharpen: KL.sharpen, vig: KL.vig, sat: KL.sat, exposure: KL.exposure, bloomK: KL.bloomK, bloomT: KL.bloomT, warm: KL.warm, tm: renderer.toneMapping, tme: renderer.toneMappingExposure };
    Object.assign(KL, { aa: 'MSAA', sharpen: 0, vig: .22, sat: 1, exposure: 1, bloomK: .35, bloomT: 1.6, warm: TQ.w1 || (TQ.w1 = new THREE.Vector3(1, 1, 1)) });
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
    try { lookRender(stage, dt); } finally { Object.assign(KL, { aa: keep.aa, sharpen: keep.sharpen, vig: keep.vig, sat: keep.sat, exposure: keep.exposure, bloomK: keep.bloomK, bloomT: keep.bloomT, warm: keep.warm }); renderer.toneMapping = keep.tm; renderer.toneMappingExposure = keep.tme; } }
  else lookRender(stage, dt);
}
// out of the title: whatever the switches hid comes back once (the guns are the game's to show)
function titleLeave() { if (TQ.gunHid) { for (const g of TQ.gunHid) g.visible = true; TQ.gunHid = null; } }
{ const mk = (lbl, key, opts) => { const b = document.createElement('button'); const draw = () => b.textContent = lbl + ' ' + TQ[key]; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TQ[key] = opts[(opts.indexOf(TQ[key]) + 1) % opts.length]; tqSave(); draw(); }); perfRow('LOOK', b); };
  mk('TITLE RES', 'res', ['FULL', 'AUTO']); mk('TITLE LIGHT', 'light', ['STUDIO', 'GAME']); mk('TITLE POST', 'post', ['CLEAN', 'GAME']); mk('TITLE BG', 'bg', ['BAY', 'MOON', 'ON', 'OFF']); mk('TITLE DIM', 'dim', ['ON', 'OFF']);
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'CLOTH ' + CLOTH.mode; lbl(); /* (840) CYANIDE's own cloth chains: LIVE / OFF (its own key) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CLOTH.mode = CLOTH.mode === 'LIVE' ? 'OFF' : 'LIVE'; try { localStorage.setItem('santa.cloth', CLOTH.mode); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px'; const show = () => t.textContent = 'CLOTH SWING ' + Math.round(CLOTH.swing * 100) + '%'; show();
    for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CLOTH.swing = Math.round(clamp(CLOTH.swing + d * .25, 0, 2) * 100) / 100; try { localStorage.setItem('santa.clothswing', String(CLOTH.swing)); } catch (er) {} show(); }); r.appendChild(b); }
    r.insertBefore(t, r.firstChild); perfRow('LOOK', r); }
  { const t = document.createElement('div'); t.style.cssText = 'font-size:10px;opacity:.85'; perfRow('LOOK', t); /* (840) the readout that tells the cases apart: no chains / found but still / swinging */
    setInterval(() => { const C = RECS[charId] && RECS[charId].cloth, cc = C ? C.chains.filter(c => !c.hair && !c.sash) : []; t.textContent = !cc.length ? 'CLOTH: this hero has none' : 'CLOTH ' + cc.length + ' chains / ' + cc.reduce((n, c) => n + c.bones.length, 0) + ' bones / swing ' + Math.round(CLOTH.peak) + '\u00b0' + (CLOTH.mode !== 'LIVE' ? ' (OFF)' : ''); CLOTH.peak = 0; }, 1000); }
  { const t = document.createElement('div'); t.style.cssText = 'font-size:10px;opacity:.85'; perfRow('LOOK', t); /* (906) the arm spread measured at load (07 armAuto): deg per side + the torso clearance it leaves */
    setInterval(() => { const r = RECS[charId], a = r && r.armAuto, d = r && r.def; t.textContent = d && d.armOut ? 'ARMS: set by hand ' + d.armOut.join(' / ') + '\u00b0' : a ? 'ARMS AUTO L ' + a.deg[0] + '\u00b0 (' + a.cm[0] + ' cm)  R ' + a.deg[1] + '\u00b0 (' + a.cm[1] + ' cm)' : 'ARMS: own clips'; }, 1000); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'HEFT ' + (HEFT.on ? 'ON' : 'OFF'); lbl(); /* (R0-H4) a heavy hero's (def.heft) steps + landings: lower thuds, dust, body dip */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HEFT.on = !HEFT.on; try { localStorage.setItem('santa.heft', HEFT.on ? 'ON' : 'OFF'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'HEFT CAM ' + (HEFT.cam ? 'ON' : 'OFF'); lbl(); /* (R0-H4) the faint camera thump on his running steps + landings */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HEFT.cam = !HEFT.cam; try { localStorage.setItem('santa.heftcam', HEFT.cam ? 'ON' : 'OFF'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const t = document.createElement('div'); t.style.cssText = 'font-size:10px;opacity:.85'; perfRow('LOOK', t); /* the heft readout */
    setInterval(() => { const d = RECS[charId] && RECS[charId].def; t.textContent = d && d.heft > 1 ? 'HEFT x' + d.heft + ' (' + (HEFT.on ? 'on' : 'off') + ') / heavy steps ' + HEFT.n : 'HEFT: this hero is light (no heft)'; }, 1000); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'HAIR SWING ' + (HAIR.mode === 'LIVE' ? 'ON' : 'OFF'); lbl(); /* (PINK) a hero's own hair chains (def.hairChains): swinging / his modelled hang */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HAIR.mode = HAIR.mode === 'LIVE' ? 'OFF' : 'LIVE'; try { localStorage.setItem('santa.hair', HAIR.mode); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px'; const show = () => t.textContent = 'HAIR STIFF ' + Math.round(HAIR.stiff * 100) + '%'; show();
    for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HAIR.stiff = Math.round(clamp(HAIR.stiff + d * .25, .25, 3) * 100) / 100; try { localStorage.setItem('santa.hairstiff', String(HAIR.stiff)); } catch (er) {} show(); }); r.appendChild(b); }
    r.insertBefore(t, r.firstChild); perfRow('LOOK', r); }
  { const t = document.createElement('div'); t.style.cssText = 'font-size:10px;opacity:.85'; perfRow('LOOK', t); /* the hair readout: chains / colliders / the swing (deg off the modelled hang) */
    setInterval(() => { const C = RECS[charId] && RECS[charId].cloth, hc = C ? C.chains.filter(c => c.hair) : []; t.textContent = !hc.length ? 'HAIR: this hero has none' : 'HAIR ' + hc.length + ' chains / ' + hc.reduce((n, c) => n + c.bones.length, 0) + ' bones / ' + (C.hcaps || []).length + ' colliders / swing ' + Math.round(HAIR.peak) + '\u00b0' + (HAIR.mode !== 'LIVE' ? ' (OFF)' : ''); HAIR.peak = 0; }, 1000); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'SASH + CLOAK DYNAMICS ' + (SASH.mode === 'LIVE' ? 'ON' : 'OFF'); lbl(); /* (MOUSSA) a hero's own sash chains (def.sashChains): swinging / his modelled hang */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SASH.mode = SASH.mode === 'LIVE' ? 'OFF' : 'LIVE'; try { localStorage.setItem('santa.sash', SASH.mode); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'SASH + CLOAK COLLIDE ' + (SASH.col ? 'ON' : 'OFF'); lbl(); /* (MOUSSA) the body capsules (bodyCaps) + the ground */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SASH.col = !SASH.col; try { localStorage.setItem('santa.sashcol', SASH.col ? 'ON' : 'OFF'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  for (const [key, lo, hi, st, nm, fmt, ls] of [['stiff', .25, 3, .25, 'SASH + CLOAK STIFF ', v => Math.round(v * 100) + '%', 'santa.sashstiff'], ['damp', .5, 8, .4, 'SASH + CLOAK DAMP ', v => v.toFixed(1) + '/s', 'santa.sashdamp']]) {
    const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px'; const show = () => t.textContent = nm + fmt(SASH[key]); show();
    for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '\u2212' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SASH[key] = Math.round(clamp(SASH[key] + d * st, lo, hi) * 100) / 100; try { localStorage.setItem(ls, String(SASH[key])); } catch (er) {} show(); }); r.appendChild(b); }
    r.insertBefore(t, r.firstChild); perfRow('LOOK', r); }
  { const t = document.createElement('div'); t.style.cssText = 'font-size:10px;opacity:.85'; perfRow('LOOK', t); /* the sash readout: chains / colliders / the swing / the deepest joint left inside his body */
    setInterval(() => { const C = RECS[charId] && RECS[charId].cloth, sc = C ? C.chains.filter(c => c.sash) : []; t.textContent = !sc.length ? 'SASH / CLOAK: this hero has none' : 'SASH / CLOAK ' + sc.length + ' chains / ' + sc.reduce((n, c) => n + c.bones.length, 0) + ' bones / ' + (C.bcaps || []).length + ' colliders / swing ' + Math.round(SASH.peak) + '\u00b0 / in body ' + SASH.pen.toFixed(1) + ' cm / substeps ' + (SASH.subs || 1) + (SASH.mode !== 'LIVE' ? ' (OFF)' : ''); SASH.peak = 0; SASH.pen = 0; SASH.subs = 0; }, 1000); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'RIBBONS ' + WRIB.mode; lbl(); /* (build 739) CYANIDE's waist ribbons */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WRIB.mode = WRIB.mode === 'OFF' ? 'LIVE' : WRIB.mode === 'LIVE' ? 'STIFF' : 'OFF'; try { localStorage.setItem('santa.ribbons3', WRIB.mode); } catch (er) {} lbl(); b.textContent += ' (reload)'; }); perfRow('LOOK', b); }
  { const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:5px'; const t = document.createElement('span'); t.style.cssText = 'flex:1;font-size:10px'; const show = () => t.textContent = 'RIBBON SWING ' + Math.round(WRIB.swing * 100) + '%'; show();
    for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '−' : '+'; b.style.cssText = 'padding:4px 12px;font-size:14px';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WRIB.swing = Math.round(clamp(WRIB.swing + d * .25, 0, 2) * 100) / 100; try { localStorage.setItem('santa.ribswing', String(WRIB.swing)); } catch (er) {} show(); }); r.appendChild(b); }
    r.insertBefore(t, r.firstChild); perfRow('LOOK', r); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'HERO PAINT ' + (HPAINT.uHPaint.value ? 'ON' : 'OFF'); lbl(); /* (build 708) the paint splatter: OFF by default (a CUSTOMIZE feature later) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HPAINT.uHPaint.value = HPAINT.uHPaint.value ? 0 : 1; try { localStorage.setItem('santa.heropaint', HPAINT.uHPaint.value ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); let on = (() => { try { return localStorage.getItem('santa.roachglow') !== '0'; } catch (e) { return true; } })(); /* (build 706) ROACH GLOW: his accent keys + the tube pulse */
    const apply = () => { b.textContent = 'ROACH GLOW ' + (on ? 'ON' : 'OFF'); TUBEGLOW.k.value = on ? 1 : 0; const R = RECS.roach; if (R) R.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.userData.hgU) m.userData.hgU.uHGK.value.forEach((v, i) => { v.w = on ? m.userData.hgK[i] : 0; }); }); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.roachglow', on ? '1' : '0'); } catch (er) {} apply(); }); perfRow('LOOK', b); apply(); TUBEGLOW.apply = apply; }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'ROACH TUBES ' + TUBES.mode; lbl(); /* (build 686) his back tubes: LIVE (the pinned chain) / RIGID (on Spine2) / HIDDEN */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TUBES.mode = { LIVE: 'RIGID', RIGID: 'HIDDEN', HIDDEN: 'LIVE' }[TUBES.mode]; try { localStorage.setItem('santa.tubes2', TUBES.mode); } catch (er) {} for (const t of TUBES.meshes) t.visible = TUBES.mode === 'RIGID'; lbl(); }); perfRow('LOOK', b); } mk('TITLE POSE', 'pose', ['DANCE', 'IDLE', 'AIM']);
  { const b = document.createElement('button'); const N = { HAND: 'IN HAND', LEFT: 'LEFT HIP DRAW', RIGHT: 'RIGHT HOLSTER DRAW', OFF: 'OFF' }, lbl = () => b.textContent = 'TITLE GUN: ' + N[TGA.mode]; lbl(); /* (856) the quick draw: which hip, or none */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TGA.mode = { HAND: 'LEFT', LEFT: 'RIGHT', RIGHT: 'OFF', OFF: 'HAND' }[TGA.mode]; TGA.on = TGA.mode !== 'OFF'; TGA.side = TGA.mode === 'LEFT' ? 'Left' : 'Right'; TGA.holdK = TGA.mode === 'HAND' ? .8 : .92; TGA.st = tgaRest(); TGA.mv = null; TGA.mvKey = TGA.st; TGA.k = 0; try { localStorage.setItem('santa.tgmode2', TGA.mode); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); let on = (() => { try { return localStorage.getItem('santa.fgrip') !== '0'; } catch (e) { return true; } })(); const lbl = () => b.textContent = 'FINGER GRIP ' + (on ? 'ON' : 'OFF'); lbl(); /* (his 864) the fingers close round a held gun / saber (09 gripCurl; GRIP is made after this part: only touched on a press) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; GRIP.fing = on; try { localStorage.setItem('santa.fgrip', on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'GUN MOUNT ' + GUNMOUNT.mode; lbl(); /* (the weapon attach standard, docs/WEAPON_JOINTS.md) STANDARD: every gun's handle line on every hero's fist axis; OLD: the per-hero joints + grips as before -- the joints are set at load */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GUNMOUNT.mode = GUNMOUNT.mode === 'STANDARD' ? 'OLD' : 'STANDARD'; try { localStorage.setItem('santa.gunmount', GUNMOUNT.mode); } catch (er) {} lbl(); b.textContent += ' (reload)'; }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); let on = (() => { try { return localStorage.getItem('santa.dready2') === '1'; } catch (e) { return false; } })(); const lbl = () => b.textContent = 'DUAL READY ' + (on ? 'ON (arms up when not firing)' : 'OFF (hands down, her own run)'); lbl(); /* (1339) default OFF, its own key */ /* (878) the duals' ready hold: forearms up (09 dualReady; DREADY is made after this part: only touched on a press) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; DREADY.on = on; try { localStorage.setItem('santa.dready2', on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE MACHINE ' + TW.mode + ' (reload)'; lbl(); /* (912) the printer + cartridges, or the 907 pods */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TW.mode = TW.mode === 'PRINTER' ? 'PODS' : 'PRINTER'; try { localStorage.setItem('santa.tmachine', TW.mode); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'MEMORY MODE ' + MEMSAFE.mode + (MEMSAFE.low ? ' (low now: 512 px textures)' : MEMSAFE.cap ? ' (' + MEMSAFE.cap + ' px textures)' : '') + ' · crashes seen ' + MEMSAFE.crashes + ' (reload to apply)'; lbl(); /* (971) AUTO: low after a crash */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MEMSAFE.mode = { AUTO: 'LOW', LOW: 'NORMAL', NORMAL: 'AUTO' }[MEMSAFE.mode]; try { localStorage.setItem('santa.memmode', MEMSAFE.mode); if (MEMSAFE.mode !== 'LOW') localStorage.setItem('santa.crashes', '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const d = document.createElement('div'); d.style.cssText = 'font:11px monospace;padding:4px 6px;opacity:.9;white-space:normal'; const up = () => { try { const m = renderer.info.memory, ids = Object.keys(RECS), hp = performance.memory ? ' · heap ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : ''; d.textContent = 'MEMORY: GPU textures ' + m.textures + ' · geometries ' + m.geometries + ' · heroes resident ' + ids.length + ' (' + ids.join(' ') + ')' + hp; } catch (e) {} }; up(); setInterval(up, 1000); perfRow('LOOK', d); } /* (946) the memory readout (his tab reset on iPhone = memory) */
  { const b = document.createElement('button'); const L = ['RAISED', 'OPEN', 'OPEN HIGH', 'OPEN WIDE', 'LOW']; const lbl = () => b.textContent = 'GUN HOLD ' + TGA.hold + (TGA.holdPre[TGA.hold] ? ' (out ' + TGA.hOut + ' / up ' + TGA.hUp + ' / fwd ' + TGA.hFwd + ')' : ' (low ready)'); lbl(); /* (978) the gun hand between shots */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TGA.hold = L[(L.indexOf(TGA.hold) + 1) % L.length]; const v = TGA.holdPre[TGA.hold]; if (v) [TGA.hOut, TGA.hUp, TGA.hFwd, TGA.hR] = v; TGA.mvKey = ''; try { localStorage.setItem('santa.thold2', TGA.hold); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'ANNOUNCER: ' + (ANN1.once ? 'ONCE A VISIT' : 'EVERY SCREEN'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ANN1.once = !ANN1.once; try { localStorage.setItem('santa.annOnce', ANN1.once ? 'ONCE' : 'EVERY'); } catch (er) {} l(); }); perfRow('TITLE', b); }
  { const b = document.createElement('button'), L = [0.7, 1.2, 1.6, 2.2, 3]; const lbl = () => b.textContent = 'ANNOUNCER DELAY ' + FLOW.annDelay + ' s (WHO\u2019S YOUR DADDY after the screen comes up)'; lbl(); /* (1410) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FLOW.annDelay = L[(L.indexOf(FLOW.annDelay) + 1) % L.length]; try { localStorage.setItem('santa.anndelay', String(FLOW.annDelay)); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'), lbl = () => b.textContent = 'TITLE GUN WRIST ' + (TGA.wristStraight ? 'STRAIGHT (barrel along the forearm)' : 'BENT (barrel straight up)'); lbl(); /* (1395) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TGA.wristStraight = !TGA.wristStraight; try { localStorage.setItem('santa.twrist', TGA.wristStraight ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'RING SELECT FX ' + (RING.sfx ? 'ON' : 'OFF'); lbl(); /* (1236) the focused block: bright, 1.1x, a sweep + a shaped halo; the rest dimmed */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RING.sfx = !RING.sfx; try { localStorage.setItem('santa.ringsel', RING.sfx ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'BUTTON SHATTER ' + (SHAT.on ? 'ON (shot buttons break into shards of their art)' : 'OFF'); lbl(); /* (1254) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHAT.on = !SHAT.on; try { localStorage.setItem('santa.shatter', SHAT.on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'ARROW FX ' + (MARR.fx ? 'ON (pulse + running light)' : 'OFF'); lbl(); /* (1237) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MARR.fx = !MARR.fx; try { localStorage.setItem('santa.arrowfx', MARR.fx ? '1' : '0'); } catch (er) {} document.body.classList.toggle('arrowfx', MARR.fx); lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'MENU ARROWS ' + (MARR.art ? 'ART (his pink arrows)' : 'RING (old cyan)'); lbl(); /* (1234) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MARR.art = !MARR.art; try { localStorage.setItem('santa.marrows', MARR.art ? 'ART' : 'RING'); } catch (er) {} document.body.classList.toggle('artarrows', MARR.art); lbl(); }); perfRow('LOOK', b); }
  { let nw = true; try { nw = localStorage.getItem('santa.backart') !== 'OLD'; } catch (e) {} document.body.classList.toggle('backnew', nw); /* (1446) his new BACK art or the old one */
    const b = document.createElement('button'), lb = () => b.textContent = 'BACK ART: ' + (nw ? 'NEW' : 'OLD'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); nw = !nw; try { localStorage.setItem('santa.backart', nw ? 'NEW' : 'OLD'); } catch (er) {} document.body.classList.toggle('backnew', nw); lb(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'BACK BUTTON ' + (BACKF.mode === 'FIXED' ? 'FIXED (top-left, always there)' : 'RING (a block on the wheel)'); lbl(); /* (1224) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BACKF.mode = BACKF.mode === 'FIXED' ? 'RING' : 'FIXED'; try { localStorage.setItem('santa.backbtn', BACKF.mode); } catch (er) {} if (RING.root) try { rmenuSet(RING.at, true); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'RING DEPTH ' + (RING.depth ? 'ON (back blocks behind the hero)' : 'OFF (all on top)'); lbl(); /* (1178) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RING.depth = !RING.depth; try { localStorage.setItem('santa.rdepth', RING.depth ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'NAME CARDS ' + (NCARD.art ? 'ART' : 'TEXT'); lbl(); /* (1129) his hero name-card banners on Choose Your Fighter, or the plain name text */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NCARD.art = !NCARD.art; try { localStorage.setItem('santa.ncard', NCARD.art ? 'ART' : 'TEXT'); } catch (er) {} ncardSync(); lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'GUN TOSS ' + (TGA.tossOn ? 'ON' : 'OFF') + ' (swap resets ' + (TGA.resets || 0) + ')'; lbl(); setInterval(lbl, 1000); /* (1127) the hand-to-hand toss between menu steps; the count = arm resets on a hero swap */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TGA.tossOn = !TGA.tossOn; if (!TGA.tossOn) TGA.tossReq = null; try { localStorage.setItem('santa.ttoss', TGA.tossOn ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  for (const [key, name, st, vals] of [['face', 'TITLE FACING', 'santa.tface', [-28, -40, -15, 0, 15]], ['turnMax', 'AIM TURN MAX', 'santa.tturn2', [55, 75, 30, 15]]]) { const b = document.createElement('button'); const lbl = () => b.textContent = name + ' ' + TGA[key] + ' deg'; lbl(); /* (977) her opening to the camera */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const i = vals.indexOf(TGA[key]); TGA[key] = vals[(i + 1) % vals.length]; try { localStorage.setItem(st, String(TGA[key])); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TALKING MOUTH ' + (MOUTH.on ? 'ON' : 'OFF') + ' (PINK)'; lbl(); /* (1062) the anime mouth flaps */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MOUTH.on = !MOUTH.on; try { localStorage.setItem('santa.mouth', MOUTH.on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  for (const [k, name, step, lo, hi] of [['size', 'MOUTH SIZE', .1, .8, 5], ['up', 'MOUTH UP', .05, -1, 1], ['out', 'MOUTH OUT', .001, -.01, .02]]) { const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;align-items:center';
    const val = () => { const id = charId, H = MOUTH.heroes[id] || MOUTH.heroes.pink, T = MOUTH.tune[id] || {}; return T[k] != null ? T[k] : H[k]; }, lab = document.createElement('span'), show = () => lab.textContent = name + ' ' + (+val()).toFixed(3);
    for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '-' : '+'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const id = charId; MOUTH.tune[id] = MOUTH.tune[id] || {}; MOUTH.tune[id][k] = clamp(+val() + d * step, lo, hi); try { localStorage.setItem('santa.mouthtune', JSON.stringify(MOUTH.tune)); } catch (er) {} show(); }); row.appendChild(b); if (d < 0) row.appendChild(lab); }
    show(); perfRow('LOOK', row); }
  { const d = document.createElement('div'); d.style.cssText = 'font:11px monospace;padding:4px 6px;white-space:normal'; let L = []; try { L = JSON.parse(localStorage.getItem('santa.crashlog') || '[]'); } catch (e) {} /* (1118) */
    d.textContent = 'CRASH LOG (page killed + reloaded): ' + (L.length ? L.map(c => 'b' + c.b + ' @' + c.st + ' ' + new Date(c.t).toTimeString().slice(0, 5)).join(' · ') : 'none') + ' · mem mode ' + (MEMSAFE.low ? 'LOW' : 'normal'); perfRow('DEBUG', d); }
  { const b = document.createElement('button'); const L = ['1.1', '0.8', '1.5', 'TAP']; let v = HOLDS.on ? String(HOLDS.t) : 'TAP'; const lbl = () => b.textContent = 'HOLD TO START ' + (v === 'TAP' ? 'OFF (old tap)' : v + ' s') + ' (next load)'; lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); v = L[(L.indexOf(v) + 1) % L.length]; try { localStorage.setItem('santa.holdstart', v); } catch (er) {} lbl(); }); perfRow('DEBUG', b); }
  { const d = document.createElement('div'); d.style.cssText = 'font:11px monospace;padding:4px 6px'; const up = () => { d.textContent = 'AUDIO CTX: ' + (typeof AC !== 'undefined' && AC ? AC.state : 'none') + ' · unlocked by: ' + (AUDIOUNL.ev || '-') + (AUDIOUNL.t ? ' @' + AUDIOUNL.t + ' ms' : '') + ' · tries ' + AUDIOUNL.n; }; up(); setInterval(up, 1000); perfRow('DEBUG', d); } /* (1093) */
  if (typeof perfStep === 'function') perfStep('LOADER LOWER DROP (0 = with the emblem, 100 = the full drop) -- next loader', () => { try { const v = localStorage.getItem('santa.ldrop'); return v !== null && isFinite(+v) ? +v : .6; } catch (e) { return .6; } }, x => { try { localStorage.setItem('santa.ldrop', x); } catch (e) {} }, .1, 0, 1, x => Math.round(x * 100) + ' %', 'LOOK'); /* (1239) */
  { const b = document.createElement('button'); let on = (() => { try { return localStorage.getItem('santa.loadwide') !== '0'; } catch (e) { return true; } })(); const lbl = () => b.textContent = 'LOAD ART LANDSCAPE ' + (on ? 'WIDE (his widescreen palm)' : 'PORTRAIT ART CENTRED (old)'); lbl(); /* (1215) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.loadwide', on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('DEBUG', b); }
  { const b = document.createElement('button'); let on = (() => { try { return localStorage.getItem('santa.loadart') !== '0'; } catch (e) { return true; } })(); const lbl = () => b.textContent = 'LOAD ART ' + (on ? 'ON (palm)' : 'OFF') + ' (next load)'; lbl(); /* (1047) his palm painting behind both loading screens */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.loadart', on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('DEBUG', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'PLATE COLOUR ' + (RING.brand.value ? 'BRAND (cyan / magenta)' : 'COLOUR (as painted)'); lbl(); /* (1008) his menu plates: multicolour, or shifted to the brand */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RING.brand.value = RING.brand.value ? 0 : 1; try { localStorage.setItem('santa.platecol', RING.brand.value ? 'BRAND' : 'COLOUR'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'MENU FLOW ' + (FLOW.steps ? 'STEPS (fighter, then modes)' : 'OLD (combined)'); lbl(); /* (1116) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FLOW.steps = !FLOW.steps; try { localStorage.setItem('santa.menuflow', FLOW.steps ? 'STEPS' : 'OLD'); } catch (er) {} if (FLOW.steps) flowStart(); else flowUi(); try { rmenuSet(RING.at); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE MENU ' + (RING.on ? 'RING' : 'OLD'); lbl(); /* (989) the ring menu round her pedestal, or the old buttons + overlay */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RING.on = !RING.on; try { localStorage.setItem('santa.tmenu', RING.on ? 'RING' : 'OLD'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const L = [2, 1.5, 1.25, 3]; const lbl = () => b.textContent = 'TITLE RES CAP ' + TRES.cap + 'x (adaptive below it; now ' + (TRES.r || TRES.cap) + ')'; lbl(); /* (985) the title's pixel-ratio ceiling */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TRES.cap = L[(L.indexOf(TRES.cap) + 1) % L.length]; TRES.r = TRES.cap; TRES.hold = 0; try { localStorage.setItem('santa.trescap', String(TRES.cap)); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE BUILD ' + (TSW.style === 'FIELD' ? 'FIELD (dissolve + laser grid)' : 'SWARM (930)'); lbl(); /* (932) the hero build's style */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TSW.style = TSW.style === 'FIELD' ? 'SWARM' : 'FIELD'; try { localStorage.setItem('santa.tbuild', TSW.style); } catch (er) {} tswEnd(); lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE SWARM ' + (TSW.n ? TSW.n : 'OFF (scan)'); lbl(); /* (917) the particle hero: the voxel count */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = [0, 2500, 4000, 6000, 8000]; TSW.n = L[(L.indexOf(TSW.n) + 1) % L.length]; try { localStorage.setItem('santa.tswarm', String(TSW.n)); } catch (er) {} if (!TSW.n) tswEnd(); lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE HOLOS ' + (TW.holoOn ? 'ON' : 'OFF'); lbl(); /* (916) the side holograms of the other heroes */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TW.holoOn = !TW.holoOn; try { localStorage.setItem('santa.tholo', TW.holoOn ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE REVEAL ' + (TW.rv.on ? 'ON' : 'OFF'); lbl(); /* (881) the materialize when the wheel lands */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TW.rv.on = !TW.rv.on; try { localStorage.setItem('santa.treveal', TW.rv.on ? '1' : '0'); } catch (er) {} if (!TW.rv.on) twRevealEnd(); lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE WHEEL ' + (TW.on ? 'ON' : 'OFF'); lbl(); /* (880) the hero wheel (OFF = the old arrows) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TW.on = !TW.on; try { localStorage.setItem('santa.twheel', TW.on ? '1' : '0'); } catch (er) {} if (!TW.on) twHide(false); lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'TITLE LOGO 3D ' + (TLOGO.on ? 'ON' : 'OFF'); lbl(); /* (843) the logo in the scene: the robot flies IN FRONT of it */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TLOGO.on = !TLOGO.on; try { localStorage.setItem('santa.tlogo3d', TLOGO.on ? '1' : '0'); } catch (er) {} lbl(); }); perfRow('LOOK', b); }
  { const b = document.createElement('button'); const lbl = () => b.textContent = 'VICTORY JIG ' + (JIG.on ? 'ON' : 'OFF'); lbl(); /* (769) the jig after a big-kill banner */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JIG.on = !JIG.on; try { localStorage.setItem('santa.jig', JIG.on ? 'ON' : 'OFF'); } catch (er) {} lbl(); }); perfRow('LOOK', b); } }

/* (build 665, his: "the title screen is still not centered and the start button is also not centered") -- iOS Safari keeps a running CSS animation's
   translateX(-50%) resolved against the element's width WHEN THE ANIMATION STARTED; the logo + START animate (logoFloat / startPulse) and tqmoon (or a
   rotate) shrinks them after, so on his phone they sat ~40 px left. The menu row (no animation) stayed centred. Restart both animations on every change */
function titleAnimRestart() { for (const id of ['logo', 'selplay']) { const e = document.getElementById(id); if (!e) continue; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } }
addEventListener('resize', () => setTimeout(titleAnimRestart, 60));

// ---------------------------------------------------------------- CLEAN HUD (build 703, his: recording footage -- "in my other game one button collapsed all the debug stuff
// into one small pill"): perf panel HUD: FULL / CLEAN (santa.hudclean). CLEAN hides the BUILD badge and the MENU / REBUILD buttons in play (body.hudclean), keeps the
// FPS readout to its single number, and leaves ONE small pill in BUILD's corner (#hudpill) -- a tap = the full HUD back. The gameplay HUD stays.
// HOOK for his menu art later: #hudpill is a plain element; put an <img> in it (or style #hudpill.art) and it stays the way back.
var HUDC = { on: (() => { try { return localStorage.getItem('santa.hudclean') === '1'; } catch (e) { return false; } })(), pill: null };
function hudCleanSet(on) { HUDC.on = on; try { localStorage.setItem('santa.hudclean', on ? '1' : '0'); } catch (e) {} document.body.classList.toggle('hudclean', on); if (HUDC.btn) HUDC.btn.textContent = 'HUD: ' + (on ? 'CLEAN' : 'FULL'); if (FPSC.last) fpsChip(...FPSC.last); }
{ const p = HUDC.pill = document.createElement('div'); p.id = 'hudpill'; p.setAttribute('aria-label', 'show the full HUD'); document.body.appendChild(p);
  p.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hudCleanSet(false); try { sfxSet('ui', .4, 1.1, 1.2); } catch (er) {} });
  const st = document.createElement('style'); st.textContent = `body.hudclean:not(.selecting) #build, body.hudclean:not(.selecting) #hud { visibility: hidden !important; pointer-events: none !important; }
    #hudpill { position: fixed; left: calc(env(safe-area-inset-left) + 10px); top: var(--below, calc(env(safe-area-inset-top) + 8px)); width: 18px; height: 18px; border-radius: 9px; z-index: 30;
      display: none; background: rgba(12,6,30,.5); border: 1.5px solid rgba(54,244,255,.7); box-shadow: 0 0 6px rgba(54,244,255,.45); pointer-events: auto; touch-action: none; }
    #hudpill::after { content: ''; position: absolute; inset: -12px; } /* a finger-sized hit area round the small dot */
    body.hudclean:not(.selecting) #hudpill { display: block; }`; document.head.appendChild(st);
  const b = HUDC.btn = document.createElement('button'); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hudCleanSet(!HUDC.on); }); perfRow('DEBUG', b);
  { const t = document.createElement('button'); const on = () => { try { return localStorage.getItem('santa.loadtap') !== '0'; } catch (e) { return true; } }; const lbl = () => t.textContent = 'LOAD SCREEN START: ' + (on() ? 'TAP' : 'AUTO'); lbl();
    t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.loadtap', on() ? '0' : '1'); } catch (er) {} lbl(); }); perfRow('DEBUG', t); } /* (build 754) */
  hudCleanSet(HUDC.on); }

// ---------------------------------------------------------------- (1579) HERO VARIANTS: the skin arrows flip the hero's texture skins AND its variant models (07 HVAR).
// SMOOTH SWAP (his worry: 'swapping a whole mesh might hitch'): the next / previous variant's FILE BYTES are prefetched (HTTP cache, one at a time on the hero
// queue, nothing built); a tap keeps the current model showing until the new one is BUILT + WARMED (textures up, programs compiled: heroWarm's warmP), then it
// swaps under a short scan (~.35 s: the title reveal, quickened) -- a slow build never shows a pop or a frozen frame. Only the shown hero (+ the 1568 neighbour)
// stays built: the old variant is freed by HERO FREE 2.5 s after the swap. HVSW.log: each swap's wait + its worst frame
function selVarId() { return hvarCur(CHARS[selIdx]).id; }
function hvarList(lead) { const out = []; for (const d of hvarDefs(lead)) { const S = d.skins && d.skins.length > 1 ? d.skins : null;
  if (S) S.forEach((e, i) => out.push({ id: d.id, i, e, name: d.id === lead ? e.name : d.name + (i ? ' \u00b7 ' + e.name : '') })); else out.push({ id: d.id, i: 0, e: null, name: d.name }); } return out; }
function hvarIdx(L) { const cur = selVarId(), sk = (RECS[cur] && RECS[cur].skin) || (() => { try { return +localStorage.getItem('santa.skin.' + cur) || 0; } catch (e) { return 0; } })(); let k = L.findIndex(e => e.id === cur && e.i === sk); if (k < 0) k = L.findIndex(e => e.id === cur); return Math.max(0, k); }
function hvarPrefetchNear() { if (!selecting || !CHARS[selIdx]) return; const L = hvarList(CHARS[selIdx].id); if (L.length < 2) return; const k = hvarIdx(L), cur = selVarId(), out = [];
  for (const d of [1, -1]) { for (let j = 1; j < L.length; j++) { const e = L[(k + d * j + L.length * 2) % L.length]; if (e.id !== cur) { out.push(CHARS_ALL.find(c => c.id === e.id)); break; } } } hvarPrefetch(out); }
const HVSW = { tok: 0, busy: false, want: null, log: [] };
function hvarPick(e) { const lead = CHARS[selIdx].id; try { localStorage.setItem('santa.var.' + lead, e.id); localStorage.setItem('santa.skin.' + e.id, String(e.i)); } catch (er) {}
  if (e.id === charId && !HVSW.busy) { if (RECS[e.id] && RECS[e.id].def.skins) skinSet(e.id, e.i); HVSW.want = null; return; }
  const tok = ++HVSW.tok, t0 = performance.now(), d = CHARS_ALL.find(c => c.id === e.id); HVSW.busy = true; let worst = 0, last = performance.now(), mon = true;
  (function fr() { if (!mon) return; const n = performance.now(); worst = Math.max(worst, n - last); last = n; requestAnimationFrame(fr); })();
  loadChar(d).then(r => { heroWarm(r); return r.warmP || r; }).then(r => {
    if (tok !== HVSW.tok || !selecting || selVarId() !== e.id) return;
    if (r.def.skins && r.def.skins.length > 1) skinApply(r, e.i);
    if (e.id !== charId) { hvarSwapFx(); useChar(e.id); }
    const ms = performance.now() - t0; setTimeout(() => { mon = false; HVSW.log.push({ id: e.id, wait: Math.round(ms), worst: Math.round(worst) }); if (HVSW.log.length > 40) HVSW.log.shift(); }, 450);
    clearTimeout(TW.freeT); if (HEROMEM.freeStep) TW.freeT = setTimeout(heroTitleFree, 2500); setTimeout(hvarPrefetchNear, 900); })
    .catch(er => { mon = false; console.warn('variant load failed', e.id, er && er.message); }).finally(() => { if (tok === HVSW.tok) { HVSW.busy = false; HVSW.want = null; } }); }
function hvarSwapFx() { const R = TW.rv; if (!R || !R.on) return; if (!R.f0) R.f0 = [R.flash, R.scan, R.end]; R.flash = .04; R.scan = .26; R.end = .05; HVSW.quick = true; twRevealEnd(); /* the quick SCAN, never the 2 s swarm */
  try { TW.clip.constant = selRoot.getWorldPosition(new THREE.Vector3()).y - .05; } catch (e) {} /* hidden from the first frame: the scan builds her up, never a pop */ R.pend = true;
  clearTimeout(HVSW.rt); HVSW.rt = setTimeout(() => { HVSW.quick = false; if (R.f0) { [R.flash, R.scan, R.end] = R.f0; R.f0 = null; } }, 1200); }
const SKP = { mode: (() => { try { return localStorage.getItem('santa.skinpick') === 'OLD' ? 'OLD' : 'FIXED'; } catch (e) { return 'FIXED'; } })() }; /* (1772) SKIN PICKER: FIXED (default) / OLD */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKIN PICKER: ' + (SKP.mode === 'FIXED' ? 'FIXED (one bar, never moves)' : 'OLD (arrows beside her)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKP.mode = SKP.mode === 'FIXED' ? 'OLD' : 'FIXED'; try { localStorage.setItem('santa.skinpick', SKP.mode); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
// ---------------------------------------------------------------- SKIN PICKER (build 722, 07 skinApply): a small ◀ SKIN NAME ▶ row just above the hero's name, only for a hero
// with more than one skin; the choice is saved per hero
/* (1514, his: "I need a better place for the skin arrows -- it's covering up the normal stuff; maybe up next to the character") the picker leaves the name card: two
   SMALL skin arrows flank HER at hip height (inside the big hero arrows, round + thin: clearly a different control) and the skin's name + n / N sits in small type
   just above her head. Placed from her screen box (her skinned vertices, sampled ~4x a second) in portrait AND landscape; never on the name card / title / SELECT */
{ const sel = document.getElementById('select'), el = document.createElement('div'); el.id = 'selskin';
  el.innerHTML = '<button data-d="-1" aria-label="previous skin">&#9664;</button><button data-d="1" aria-label="next skin">&#9654;</button><span></span>'; sel.appendChild(el);
  const st = document.createElement('style'); st.textContent = `#selskin { position: absolute; inset: 0; display: none; pointer-events: none; z-index: 6; }
    #selskin button { position: absolute; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%; border: 1.5px solid rgba(255,140,230,.9); background: rgba(30,6,40,.55); color: #ffc6f2; font-size: 12px; padding: 0; pointer-events: auto; touch-action: manipulation; box-shadow: 0 0 10px rgba(255,58,210,.35); }
    #selskin button:active { background: rgba(255,58,210,.5); color: #fff; }
    #selskin span { position: absolute; transform: translate(-50%, -100%); white-space: nowrap; font: 800 11px/1.2 system-ui, sans-serif; letter-spacing: .16em; color: #ffe6fa; text-shadow: 0 0 6px rgba(255,58,210,.9), 0 1px 2px #000; text-align: center; pointer-events: none; }
    #selskin span small { font: 700 9px/1 system-ui, sans-serif; letter-spacing: .24em; color: #ff9fe9; margin-right: 6px; }`; document.head.appendChild(st);
  let shown = '', box = null, boxT = 0; const v = new THREE.Vector3();
  const heroBox = () => { const now = performance.now(); if (box && now - boxT < 250) return box; boxT = now; if (!model || !model.visible) return box = null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    model.traverse(o => { if (!o.isSkinnedMesh || !o.visible || o.userData.xray || !o.geometry || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count, stp = Math.max(1, Math.floor(n / 300));
      for (let i = 0; i < n; i += stp) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).project(camera); if (v.z > 1) continue; const x = (v.x * .5 + .5) * innerWidth, y = (-v.y * .5 + .5) * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
    return box = x1 > x0 ? { x0, y0, x1, y1 } : null; };
  const draw = () => { const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : [], on = !!(SKP.mode === 'OLD' && L.length > 1 && document.body.classList.contains('flowfighter')), ci = on ? hvarIdx(L) : 0, k = on ? lead + ':' + ci + ':' + L.length + ':' + L.filter(e => !skinOwned(e.e)).length + ':' + (HVSW.busy ? 1 : 0) : '';
    el.style.display = on ? 'block' : 'none'; if (!on) { shown = ''; return; }
    if (k !== shown) { shown = k; const lk = L.filter(e => !skinOwned(e.e)).length; el.querySelector('span').innerHTML = '<small>SKIN ' + (ci + 1) + ' / ' + L.length + (lk ? ' · \u{1F512}' + lk : '') + '</small>' + L[ci].name + (HVSW.busy ? '\u2026' : ''); } /* (1579) (… while the variant builds; the current model stays up meanwhile) the hero's texture skins + its VARIANT MODELS, one list */
    const B = heroBox(); if (!B) return; const [bl, br] = el.querySelectorAll('button'), lab = el.querySelector('span'), hy = B.y0 + (B.y1 - B.y0) * .55, cx = (B.x0 + B.x1) / 2, hw = Math.max(46, (B.x1 - B.x0) * .5 + 24);
    const P = document.getElementById('selprev'), N = document.getElementById('selnext'), pr = P && P.getBoundingClientRect(), nr = N && N.getBoundingClientRect();
    let lx = cx - hw, rx = cx + hw; const dg = 22 * (window.DKS || 1); if (pr && pr.width && Math.abs(hy - (pr.top + pr.height / 2)) < 40 * (window.DKS || 1)) lx = Math.max(lx, pr.right + dg); if (nr && nr.width && Math.abs(hy - (nr.top + nr.height / 2)) < 40 * (window.DKS || 1)) rx = Math.min(rx, nr.left - dg); /* inside the big hero arrows */
    lx = Math.max(22, lx); rx = Math.min(innerWidth - 22, rx);
    bl.style.left = lx.toFixed(0) + 'px'; bl.style.top = hy.toFixed(0) + 'px'; br.style.left = rx.toFixed(0) + 'px'; br.style.top = hy.toFixed(0) + 'px';
    lab.style.left = cx.toFixed(0) + 'px'; lab.style.top = Math.max(24, B.y0 - 6).toFixed(0) + 'px'; };
  el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : []; if (L.length < 2) return;
    const d = +b.dataset.d, base = HVSW.want != null && HVSW.busy ? HVSW.want : hvarIdx(L); let i = base; for (let k = 0; k < L.length; k++) { i = (i + d + L.length) % L.length; if (skinOwned(L[i].e)) break; } /* (SKIN DROP-IN) only the ones she owns */
    HVSW.want = i; hvarPick(L[i]); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} shown = ''; draw(); });
  (function loop() { requestAnimationFrame(loop); if (selecting) try { draw(); } catch (e) {} else el.style.display = 'none'; })(); }
/* (1772, his on 1769: "those little arrows... she dances around and those arrows move, and depending on the character they're wider or smaller, and the little part
   that says SKIN above her moves around... it looks messy") SKIN PICKER: FIXED -- one slim neon bar that NEVER follows her: the same size for every hero, anchored to
   the screen layout. Portrait: on the plinth row between the big hero arrows, just over the name card. Landscape: the footer row, right of SELECT (the left panel's
   card / arrows / SELECT stack has no room). Chevron ends (‹ ›), "SKIN n / N" + the skin's name in the middle, a pip per skin under it (lit = this one, dim = locked).
   Perf TITLE: SKIN PICKER: FIXED / OLD (santa.skinpick; OLD = the 1514 arrows that flank her) */
{ const sel = document.getElementById('select'), el = document.createElement('div'); el.id = 'skbar';
  el.innerHTML = '<button class="skc" data-d="-1" aria-label="previous skin"><svg viewBox="0 0 12 16"><polyline points="9,2 3,8 9,14"/></svg></button><div class="skm"><div class="skt"></div><div class="skp"></div></div><button class="skc" data-d="1" aria-label="next skin"><svg viewBox="0 0 12 16"><polyline points="3,2 9,8 3,14"/></svg></button>'; sel.appendChild(el);
  const st = document.createElement('style'); st.textContent = `#skbar { --k: var(--dk, 1); position: absolute; display: none; height: calc(32px * var(--k)); width: calc(232px * var(--k)); z-index: 6; pointer-events: auto; touch-action: manipulation;
      clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%); background: linear-gradient(90deg, #36f4ff, #b46cff 50%, #ff3ad2); }
    #skbar::before { content: ''; position: absolute; inset: 1.5px; clip-path: polygon(11px 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 11px 100%, 0 50%); background: linear-gradient(180deg, rgba(26,8,44,.94), rgba(10,4,22,.94)); }
    #skbar > * { position: relative; } #skbar { display: none; align-items: stretch; } #skbar.on { display: flex; }
    #skbar .skc { flex: 0 0 calc(38px * var(--k)); border: 0; background: none; padding: 0; margin: 0; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    #skbar .skc svg { width: calc(9px * var(--k)); height: calc(13px * var(--k)); fill: none; stroke: #36f4ff; stroke-width: 2.4; stroke-linecap: square; }
    #skbar .skc:first-child { border-right: 1px solid rgba(54,244,255,.35); } #skbar .skc:last-child { border-left: 1px solid rgba(255,58,210,.35); } #skbar .skc:last-child svg { stroke: #ff6ae0; }
    #skbar .skc:active { background: rgba(255,58,210,.28); }
    #skbar .skm { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(3px * var(--k)); pointer-events: none; }
    #skbar .skt { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 800 calc(10.5px * var(--k))/1 system-ui, sans-serif; letter-spacing: .07em; color: #fff; }
    #skbar .skt small { font: 800 calc(8.5px * var(--k))/1 ui-monospace, monospace; letter-spacing: .06em; color: #ff8fe6; margin-right: calc(5px * var(--k)); }
    #skbar .skp { display: flex; gap: calc(3px * var(--k)); } #skbar .skp i { width: calc(9px * var(--k)); height: 2px; background: rgba(54,244,255,.28); } #skbar .skp i.c { background: #36f4ff; } #skbar .skp i.l { background: rgba(255,255,255,.12); }`; document.head.appendChild(st);
  let shown = '', pos = null; const R = id => { const e = document.getElementById(id); if (!e || e.offsetParent === null) return null; const c = getComputedStyle(e); if (c.visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width > 2 ? r : null; };
  const place = () => { const W = innerWidth, H = innerHeight, bw = el.offsetWidth, bh = el.offsetHeight, P = R('selprev'), N = R('selnext'), G = R('flowgo'); let x, y;
    if (W <= H) { /* portrait: centred between the big arrows' inner edges, its bottom a little into the arrows' row (= just over the name card's holder) */
      const l = P ? P.right : 0, r = N ? N.left : W; x = (l + r) / 2 - bw / 2; y = (P ? P.top : (G ? G.top - 150 : H * .72)) + 16 * (window.DKS || 1) - bh; }
    else { /* landscape: the footer row, right of SELECT, its middle on SELECT's middle */
      const sx = G ? G.right : W * .38; x = sx + 18 * (window.DKS || 1); y = G ? G.top + G.height / 2 - bh / 2 : H - bh - 12; }
    /* only a real layout change (resize / rotate, or > 6 px) moves it -- never the arrows' own little animation */ const sz = W + 'x' + H; if (!pos || pos.sz !== sz || Math.abs(pos.x - x) > 6 || Math.abs(pos.y - y) > 6) { pos = { sz, x, y }; el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; } };
  const draw = () => { const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : [], on = !!(SKP.mode === 'FIXED' && (typeof SKUI === 'undefined' || SKUI.mode === 'BAR') && selecting && L.length > 1 && document.body.classList.contains('flowfighter') && (!FLOW.steps || FLOW.step === 'fighter' || !FLOW.step));   /* (2042) only with SKIN UI: BAR */
    el.classList.toggle('on', on); if (!on) { shown = ''; return; } const ci = hvarIdx(L), lk = L.filter(e => !skinOwned(e.e)).length, k = lead + ':' + ci + ':' + L.length + ':' + lk + ':' + (HVSW.busy ? 1 : 0);
    if (k !== shown) { shown = k; el.querySelector('.skt').innerHTML = '<small>SKIN ' + (ci + 1) + '/' + L.length + (lk ? ' \u{1F512}' + lk : '') + '</small>' + L[ci].name + (HVSW.busy ? '…' : '');
      el.querySelector('.skp').innerHTML = L.map((e, i) => '<i class="' + (i === ci ? 'c' : !skinOwned(e.e) ? 'l' : '') + '"></i>').join(''); }
    place(); };
  el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (!b) return; const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : []; if (L.length < 2) return;
    const d = +b.dataset.d, base = HVSW.want != null && HVSW.busy ? HVSW.want : hvarIdx(L); let i = base; for (let k = 0; k < L.length; k++) { i = (i + d + L.length) % L.length; if (skinOwned(L[i].e)) break; }
    HVSW.want = i; hvarPick(L[i]); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} try { tsfx('rclick'); } catch (er) {} shown = ''; draw(); });
  (function loop() { requestAnimationFrame(loop); try { draw(); } catch (e) {} })();
  setTimeout(() => { if (window.JAX) JAX.skbar = () => ({ on: el.classList.contains('on'), rect: (r => [r.left, r.top, r.right, r.bottom].map(Math.round))(el.getBoundingClientRect()), text: el.querySelector('.skt').textContent, skins: CHARS.map((c, i) => [i, c.id, hvarList(c.id).length]).filter(r => r[2] > 1), go: i => selShow(i) }); }, 0); }

/* (1822, his after LOAD FOCUS: "do something similar on the start / selection screen -- the background behind the character dimmed, almost a spotlight on the character and
   the front UI... help it pop") SELECT SPOTLIGHT: an IN-SCENE dark pool, not a screen overlay -- one big camera-facing quad .7 m BEHIND her (on the camera's ray through
   her chest, so its centre is always on her), depth-tested: everything behind it (the set, the far city, the sky) is darkened, she + the plinth in front of it + the DOM UI
   keep their brightness. The falloff is the loader's (rgba 6,4,14: .86 at her -> .8 at .32 w -> .5 at .7 w -> .18 at 1.25 w -> 0 at 1.9 w, w = the screen width) x a strength.
   Plus a faint cool pool of light on the floor under her feet. Follows her / the framing every frame. Perf TITLE: SELECT SPOTLIGHT ON / OFF + its strength (santa.selspot / santa.selspotk) */
const SELSPOT = { on: (() => { try { const v = localStorage.getItem('santa.selspot2'); if (v === 'ON') return true; if (v === 'OFF') return false; return true; } catch (e) { return true; } })(), /* (1853) back ON by default (1852's death record cleared it: the title's first post render, not this); never in SAFE (selSpotTick) */ k: (() => { try { const v = +localStorage.getItem('santa.selspotk'); return v > 0 ? v : 1; } catch (e) { return 1; } })(), back: .7, q: null, pool: null, box: new THREE.Box3(), bt: 0 };
function selSpotBuild() { if (SELSPOT.q) return; const mat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 1 }, uS: { value: 1 } }, transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK; uniform float uS; varying vec2 vU;
      void main() { float r = length(vU - .5) * uK; /* in screen widths from her */
        float a = r < .32 ? mix(.86, .8, r / .32) : r < .7 ? mix(.8, .5, (r - .32) / .38) : r < 1.25 ? mix(.5, .18, (r - .7) / .55) : r < 1.9 ? mix(.18, 0., (r - 1.25) / .65) : 0.;
        gl_FragColor = vec4(6. / 255., 4. / 255., 14. / 255., clamp(a * uS, 0., .95)); }` });
  SELSPOT.q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); SELSPOT.q.renderOrder = 900; SELSPOT.q.frustumCulled = false; SELSPOT.q.name = 'selSpot';
  const pm = new THREE.ShaderMaterial({ uniforms: { uS: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uS; varying vec2 vU; void main() { float r = length(vU - .5) * 2.; float a = (1. - smoothstep(.15, 1., r)) * .16 * uS; gl_FragColor = vec4(vec3(.75, .95, 1.) * a, 1.); }' });
  SELSPOT.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm); SELSPOT.pool.rotation.x = -Math.PI / 2; SELSPOT.pool.renderOrder = 901; SELSPOT.pool.frustumCulled = false; SELSPOT.pool.name = 'selSpotPool'; }
const _sSpC = new THREE.Vector3(), _sSpD = new THREE.Vector3(), _sSpF = new THREE.Vector3();
function selSpotTick() { let root = model; while (root && root.parent) root = root.parent; const want = SELSPOT.on && !SAFEBOOT.hard && selecting && /* (1856, step 2 back from the 1854 stopgap) back in phones' everyday SAFE; never after a real crash */ !!model && model.visible && root === stage; /* (1837) never in SAFE MODE */ /* she may sit in a holder */
  if (!want) { if (SELSPOT.q && SELSPOT.q.parent) { SELSPOT.q.parent.remove(SELSPOT.q); SELSPOT.pool.parent && SELSPOT.pool.parent.remove(SELSPOT.pool); } return; }
  selSpotBuild(); if (SELSPOT.q.parent !== stage) { stage.add(SELSPOT.q); stage.add(SELSPOT.pool); if (!SELSPOT.shown) { SELSPOT.shown = 1; try { if (!BBSTEP.s || /^title/.test(BBSTEP.s)) { bbStep('title spotlight shown'); setTimeout(() => { if (BBSTEP.s === 'title spotlight shown') bbStep(''); }, 4000); } } catch (e) {} } } /* (1856) the black box names its first show */
  const now = performance.now(); if (now - SELSPOT.bt > 400) { SELSPOT.bt = now; SELSPOT.box.setFromObject(model); } const B = SELSPOT.box; if (B.isEmpty()) return;
  _sSpC.set((B.min.x + B.max.x) / 2, B.min.y + (B.max.y - B.min.y) * .55, (B.min.z + B.max.z) / 2); /* her chest */
  camera.getWorldPosition(_sSpF); _sSpD.copy(_sSpC).sub(_sSpF); const dh = _sSpD.length(); _sSpD.normalize(); const d = dh + SELSPOT.back; /* just behind her (her body's depth + a little) on the camera's ray through her */
  SELSPOT.q.position.copy(_sSpF).addScaledVector(_sSpD, d); SELSPOT.q.quaternion.copy(camera.quaternion);
  const fh = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), fw = fh * camera.aspect, S = Math.max(fw, fh) * 4.2; SELSPOT.q.scale.set(S, S, 1); /* covers the frame wherever she stands */
  SELSPOT.q.material.uniforms.uK.value = S / fw; SELSPOT.q.material.uniforms.uS.value = SELSPOT.k;
  const pr = Math.max(.9, (B.max.x - B.min.x) * 1.6); SELSPOT.pool.position.set(_sSpC.x, B.min.y + .015, _sSpC.z); SELSPOT.pool.scale.set(pr * 2, pr * 2, 1); SELSPOT.pool.material.uniforms.uS.value = Math.min(1.4, SELSPOT.k); }
(function selSpotLoop() { requestAnimationFrame(selSpotLoop); try { selSpotTick(); } catch (e) {} })();
setTimeout(() => { if (typeof perfRow !== 'function') return; const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:6px;align-items:center';
  const b = document.createElement('button'), m = document.createElement('button'), p = document.createElement('button'), l = () => b.textContent = 'SELECT SPOTLIGHT: ' + (SELSPOT.on ? 'ON ' + SELSPOT.k.toFixed(1) : 'OFF'); l(); m.textContent = '-'; p.textContent = '+';
  const sv = () => { try { localStorage.setItem('santa.selspot2', SELSPOT.on ? 'ON' : 'OFF'); localStorage.setItem('santa.selspotk', String(SELSPOT.k)); } catch (e) {} l(); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELSPOT.on = !SELSPOT.on; sv(); });
  m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELSPOT.k = Math.max(.2, +(SELSPOT.k - .1).toFixed(1)); sv(); });
  p.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELSPOT.k = Math.min(1.2, +(SELSPOT.k + .1).toFixed(1)); sv(); });
  r.append(b, m, p); perfRow('TITLE', r); if (window.JAX) JAX.spot = SELSPOT; }, 0);

/* (1830, Colin: QUICK PLAY TRAPDOOR -- "play within ~5 s of opening the game, skipping the hub; the hub is like a flying ship") QUICK PLAY -> a short destination
   pick (HAZARD CITY first) -> the confirm beat (her shot) -> the stage she stands on opens under her: a MECHANICAL IRIS (8 bevelled blades in the title set's
   gunmetal + cyan / magenta edges) -- a clunk, a little shake, the servo whine as the blades spiral open, wind -- open SKY below -- she drops through. The play
   loader (10 playLoad, its own paced warm: nothing new loads in a burst) runs under a FALLING-SKY cover instead of the art (clouds racing up, wind streaks), and
   when it is done she is put ~38 m over the city, falling for real; the cover fades as she falls (the city "materialises"; plain fade until the build-in wave
   lands) and she lands with the hero landing. Perf TITLE: QUICK PLAY DROP: ON / OFF (santa.qdrop; OFF = the old straight-in + loading screen) */
const QDROP = { on: (() => { try { return localStorage.getItem('santa.qdrop') !== 'OFF'; } catch (e) { return true; } })(), ph: null, t: 0, g: null, blades: [], sky: null, y0: 0, cam0: null, log: [] };
MMS.quick = { t: 'QUICK PLAY', sub: 'pick a world: you drop straight in', tiles: [{ l: 'HAZARD CITY', s: 'the city: drop in from the sky', ic: 'play', big: 1, hot: 1, f: () => qdGo('story') }] };
function qdGo(dest) { if (!selecting || QDROP.ph) return; if (!QDROP.on) { selGo(); return; } QDROP.dest = dest; mmClose(true);
  const go = () => { try { qdIris(); } catch (e) { console.warn('[qdrop]', e); QDROP.ph = null; selGoNow(); } };
  if (selGo.direct || TW.finalDone || !(typeof TGA !== 'undefined' && TGA.on)) go(); else selConfirm(go); } /* her shot first, as every PLAY */
function qdBuild() { const R = .95, N = 8, g = new THREE.Group(); g.name = 'qdIris'; QDROP.R = R;
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3646, roughness: .42, metalness: .7, emissive: 0x0, envMapIntensity: .6 });
  const edgeC = new THREE.MeshBasicMaterial({ color: 0x36f4ff, toneMapped: false }), edgeM = new THREE.MeshBasicMaterial({ color: 0xff3ad2, toneMapped: false });
  const clip = m => { m.onBeforeCompile = sh => { sh.uniforms.uQR = { value: R }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQL = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQL;\nuniform float uQR;\nuniform vec3 uQC;').replace('void main() {', 'void main() {\nif (length(vQL.xz - uQC.xz) > uQR) discard;'); sh.uniforms.uQC = QDROP.uC; }; m.customProgramCacheKey = () => 'qdclip'; };
  QDROP.uC = { value: new THREE.Vector3() };
  const span = Math.PI * 2 / N; /* each blade: a sector, its RIM point at the origin -- opening = it shrinks + twists INTO its rim point (it never leaves the circle) */
  for (let i = 0; i < N; i++) { const sh = new THREE.Shape(), a0 = -span * .5 - .16, a1 = span * .5 + .16;
    sh.moveTo(0, 0); for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8; sh.lineTo(Math.sin(a) * R, Math.cos(a) * R); } sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .008, bevelSize: .012, bevelSegments: 2, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, 0, R);
    const piv = new THREE.Group(), m = new THREE.Mesh(geo, metal); m.position.z = -R; piv.add(m); piv.rotation.y = i * span; piv.position.y = .006 + i * .0016; /* stacked a hair apart */
    const ex = Math.sin(a1) * R, ez = R - Math.cos(a1) * R, el = Math.hypot(ex, R - ez); /* its leading edge: centre (0, R) -> rim corner (ex, ez) in its own frame */
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(.014, .012, 1), i % 2 ? edgeM : edgeC); e1.scale.z = el; e1.position.set(ex / 2, .046, (R + ez) / 2); e1.rotation.y = Math.atan2(ex, ez - R); m.add(e1);
    g.add(piv); QDROP.blades.push(piv); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + .02, .035, 8, 64).rotateX(Math.PI / 2).translate(0, .03, 0), new THREE.MeshStandardMaterial({ color: 0x2a2734, roughness: .5, metalness: .8 })); g.add(ring);
  for (let i = 0; i < 24; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.03, .02, .07), i % 3 ? edgeC : edgeM), a = i / 24 * Math.PI * 2; t.position.set(Math.sin(a) * (R + .07), .035, Math.cos(a) * (R + .07)); t.rotation.y = a; g.add(t); } /* hinge ticks round the rim */
  const sky = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform float uA; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { vec2 q = vU - .5; float r = length(q) * 2., a = atan(q.y, q.x); vec3 deep = vec3(.16, .26, .78), hz = vec3(.95, .45, .75); vec3 c = mix(vec3(.5, .72, 1.), deep, smoothstep(0., .8, r)); c = mix(c, hz, smoothstep(.55, .85, r) * .45); /* far below: open sky, a pink haze toward the lip */
        float cl = n(vec2(a * 3.2, log(r + .05) * 3. - uT * 2.6)) * n(vec2(a * 7., log(r + .05) * 6. - uT * 4.)); c = mix(c, vec3(1.), smoothstep(.2, .55, cl) * .9 * smoothstep(.02, .4, r));
        float st = smoothstep(.985, 1., sin(a * 40. + h(vec2(floor(a * 6.4), 1.)) * 6.) ) * fract(log(r + .05) * 2. - uT * 3.); c += st * .35; c *= 1. - smoothstep(.8, 1., r) * .85; /* the lip's shadow: depth */ gl_FragColor = vec4(c, uA); }` }));
  sky.position.y = .004; sky.renderOrder = 2; g.add(sky); QDROP.sky = sky; QDROP.g = g; return g; }
function qdIris() { const g = QDROP.g || qdBuild(); if (g.parent) g.parent.remove(g); /* measured without itself */ const B = new THREE.Box3().setFromObject(model); QDROP.y0 = model.position.y; QDROP.feet = B.min.y;
  const c = new THREE.Vector3(); model.getWorldPosition(c); let fy = B.min.y; try { const f = selFloorAt(c.x, c.z, c.y + .35, true); if (isFinite(f) && f > -50 && f < c.y + .3) fy = f; else fy = c.y; } catch (e) {} QDROP.fy = fy; /* (1975: the deck, under the sigil's dish -- the dish + sigil open with the iris) */ g.position.set(c.x, fy + .004, c.z); /* the plinth's real top (selFloorAt), not her bind-pose box */ QDROP.uC.value.copy(g.position); stage.add(g); g.visible = true; QDROP.sky.material.uniforms.uA.value = 0;
  for (const b of QDROP.blades) { const m = b.children[0]; m.scale.set(1, 1, 1); m.rotation.y = 0; }
  QDROP.ph = 'clunk'; QDROP.t = 0; QDROP.cam0 = camera.position.clone(); QDROP.log = [{ ev: 'iris', t: 0 }]; document.body.classList.add('qdrop');
  try { tsfx('latch'); } catch (e) {} try { sfxSet('imp_metal', .5, .55, .6); sfxSet('clang', .35, .5, .5); } catch (e) {} }
function qdTick(dt) { const Q = QDROP; if (!Q.ph) return; Q.t += dt; const t = Q.t;
  if (Q.ph === 'clunk') { const k = Math.max(0, 1 - t / .35); if (Q.cam0) camera.position.set(Q.cam0.x + (Math.random() - .5) * .05 * k, Q.cam0.y + (Math.random() - .5) * .05 * k, Q.cam0.z);
    if (t > .35) { Q.ph = 'open'; Q.t = 0; Q.log.push({ ev: 'open', t: +t.toFixed(2) }); try { conTone('sawtooth', 180, 420, .85, .05, 1400); conTone('square', 90, 210, .85, .025, 700); sfxSet('whoosh', .35, .7, .9); } catch (e) {} } return; }
  if (Q.ph === 'open') { const u = Math.min(1, t / .8), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; /* the iris: each blade swings round + slides out under the rim */
    for (const b of Q.blades) { const m = b.children[0], k = 1 - .97 * e; m.scale.set(k, 1, k); m.rotation.y = e * .5; } Q.sky.material.uniforms.uA.value = Math.min(1, u * 3); Q.sky.material.uniforms.uT.value += dt;
    if (Q.cam0) camera.position.copy(Q.cam0);
    if (u >= 1) { Q.ph = 'fall'; Q.t = 0; Q.v = 0; Q.log.push({ ev: 'fall', t: +t.toFixed(2) }); try { tsfx('latch'); sfxSet('whoosh', .5, .5, .7); } catch (e) {} } return; }
  if (Q.ph === 'fall') { try { if (TGA.gun) TGA.gun.visible = false; } catch (e) {} /* her title gun goes down with her (it rides her hand, not her fall) */ Q.sky.material.uniforms.uT.value += dt * 1.6; Q.v += 16 * dt; model.position.y -= Q.v * dt; /* she drops through (the plinth's top hides what is below the hole's lip) */
    if (Q.cam0) camera.position.set(Q.cam0.x, Q.cam0.y - Math.min(.6, t * t * 1.2), Q.cam0.z);
    if (t > .55) { Q.ph = 'cover'; Q.log.push({ ev: 'cover', t: +t.toFixed(2) }); PLOAD.sky = Q.dest || 'story'; QDROP.landed = false;
      if (Q.cam0) camera.position.copy(Q.cam0); stage.remove(Q.g); model.position.y = Q.y0; document.body.classList.remove('qdrop'); selGo.direct = true; try { selGoNow(); } finally { selGo.direct = false; } } } }
(function qdLoop() { requestAnimationFrame(qdLoop); const now = performance.now(), dt = Math.min(.05, (now - (QDROP.lt || now)) / 1000); QDROP.lt = now; try { qdTick(dt); } catch (e) { console.warn('[qdrop]', e); QDROP.ph = null; } })();
/* 10 playLoad calls these when PLOAD.sky is set: the cover, then the drop-in */
function qdCover(el) { /* (1965, Colin on the old falling-sky cover: 'what the heck is this loading screen') the drop uses the STANDARD loader now -- the picked hero's loading
     card + the emblem + the bar, its own text (10 playLoad builds it as for every load); this only adds the continuity: a quick fade IN from her fall, and the long
     fade OUT into the sky drop-in (qdLand) */
  el.classList.add('qdsky'); if (!document.getElementById('qdskycss')) { const s = document.createElement('style'); s.id = 'qdskycss'; s.textContent = '#load.qdsky { animation: qdIn .35s ease-out both; transition: opacity 1.4s ease-in !important; } @keyframes qdIn { from { opacity: 0; } to { opacity: 1; } }'; document.head.appendChild(s); }
  QDROP.log.push({ ev: 'cover-up' }); try { if (typeof levelWaveWarm === 'function') levelWaveWarm(); } catch (e) {} /* (look worker's wave, 1846) its programs compile under the cover, not at the drop */
  try { sfxSet('rumble', .25, .6, .7); } catch (e) {} }
function qdLand() { const P = player; let dive = false; try { dive = typeof conSkyDive === 'function' && conSkyDive({ alt: 38 }); } catch (e) { console.warn('[qdrop] skydive', e); } /* (Construct worker's hook, 05za) the real steered skydive: belly-down, wind, the near-ground flip + hero landing */
  let wave = false; try { wave = typeof levelWaveIn === 'function' && levelWaveIn({ x: P.pos.x, z: P.pos.z, dur: 4.5 }); } catch (e) { console.warn('[qdrop] wave', e); } QDROP.log.push({ ev: wave ? 'wave' : 'fade' }); /* the city WAVES in round her as she falls (else the plain cover fade) */
  if (dive) { QDROP.ph = 'drop'; QDROP.t = 0; QDROP.log.push({ ev: 'skydive', at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)) }); try { sfxSet('whoosh', .55, .45, .6); } catch (e) {}
    const iv0 = setInterval(() => { if ((P.grounded && !CONSD.ph) || QDROP.t > 30) { clearInterval(iv0); QDROP.log.push({ ev: 'landed', grounded: P.grounded, hero: !!(P.hlDur > 0 || P.hlaW || P.hrdT > 0), t: +QDROP.t.toFixed(2) }); QDROP.ph = null; QDROP.landed = true; } }, 50); return; }
  let fl = P.pos.y; try { const f = floorBelow(P.pos.x, P.pos.z, P.pos.y + 60); if (f > -1e8) fl = f; } catch (e) {} const H = 38;
  P.pos.y = fl + H; P.vel.set(0, -6, 0); P.grounded = false; P.dropPeak = Math.max(P.dropPeak || 0, H);
  try { camLook.y = P.pos.y + CAM.look; P.camY1 = P.camYL = camLook.y; camera.position.y += H; } catch (e) {} QDROP.ph = 'drop'; QDROP.t = 0; QDROP.log.push({ ev: 'drop-in', at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)) });
  try { sfxSet('whoosh', .55, .45, .6); } catch (e) {}
  const iv = setInterval(() => { if (P.grounded || QDROP.t > 8) { clearInterval(iv); QDROP.log.push({ ev: 'landed', grounded: P.grounded, hero: !!(P.hlDur > 0 || P.hlaW || P.hrdT > 0), t: +QDROP.t.toFixed(2) }); QDROP.ph = null; QDROP.landed = true; } }, 50); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'QUICK PLAY DROP: ' + (QDROP.on ? 'ON (the iris trapdoor + skydive in)' : 'OFF (straight in, the loading screen)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); QDROP.on = !QDROP.on; try { localStorage.setItem('santa.qdrop', QDROP.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b); if (window.JAX) { JAX.qdrop = QDROP; JAX.qdGo = qdGo; JAX.qdTest = e => { qdIris(); QDROP.ph = null; for (const b of QDROP.blades) { const m = b.children[0], k = 1 - .97 * e; m.scale.set(k, 1, k); m.rotation.y = e * .5; } QDROP.sky.material.uniforms.uA.value = 1; const w = new THREE.Vector3(); QDROP.g.getWorldPosition(w); return { g: w.toArray().map(v => +v.toFixed(2)), parent: QDROP.g.parent && QDROP.g.parent.type, inStage: QDROP.g.parent === stage, cam: camera.position.toArray().map(v => +v.toFixed(2)), layers: camera.layers.mask, R: QDROP.R }; }; } }, 0);

// ---------------------------------------------------------------- (1321, his on 1317 iPhone LANDSCAPE: "in wide screen everything is all messed up") CHOOSE YOUR FIGHTER, WIDE:
// the sides of the wide screen hold the info, the hero stands framed in the middle --
//   LEFT panel (clear of the safe area + the left HUD column): the CYANIDE logo, CHOOSE YOUR FIGHTER under it
//   the hero arrows on EITHER SIDE OF HER at mid-height (inner edges 16vw off centre)
//   RIGHT panel: her name card (the DOM card, compact; the big 3-D plinth card is off in landscape: 08e) or her name, top right; the SKIN picker lower right
//   SELECT stays bottom centre. Portrait is untouched (every rule is landscape + flowfighter only). Perf DEBUG readout: "select overlap N px" -- the worst overlap
//   (the smaller side of the largest intersection) among the logo, the title, the arrows, the name / card, the skin picker and the hero's screen box
{ const st = document.createElement('style'); st.textContent = `@media (orientation: landscape) {
    body.flowfighter #select .row { left: 0 !important; top: 0 !important; right: 0 !important; bottom: 0 !important; width: auto !important; transform: none !important; display: block !important; pointer-events: none; }
    body.flowfighter #selprev, body.flowfighter #selnext { position: absolute !important; top: 46% !important; margin: 0 !important; }
    body.flowfighter #selprev { left: 32vw !important; translate: -100% -50%; } body.flowfighter #selnext { left: 68vw !important; translate: 0 -50%; }
    body.flowfighter:not(.namecard) #selname { position: absolute !important; right: calc(env(safe-area-inset-right) + 3vw); top: 14%; width: 26vw; min-width: 0; font-size: clamp(18px, 3vw, 28px); text-align: center; }
    body.flowfighter #selcard { position: absolute !important; right: calc(env(safe-area-inset-right) + 3vw) !important; left: auto !important; top: 9% !important; width: min(26vw, 52vh, 300px) !important; visibility: visible !important; }
    body.flowfighter #select .title { left: calc(env(safe-area-inset-left) + 64px) !important; right: auto !important; top: 4% !important; width: min(26vw, 46vh, 300px) !important; transform: none !important; margin: 0 !important; animation: none !important; }
    body.flowfighter #flowtitle { left: calc(env(safe-area-inset-left) + 64px) !important; top: calc(4% + min(26vw, 46vh, 300px) * .394 + 10px) !important; transform: none !important; align-items: flex-start; }
    body.flowfighter #flowtitle b { font-size: clamp(13px, 2.2vw, 20px); }
  }`; document.head.appendChild(st); }
const SELOV = { n: 0, worst: '' };
function selOverlap() { const R = []; const add = (name, el) => { if (!el) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; R.push([name, r.left, r.top, r.right, r.bottom]); };
  add('logo', document.querySelector('#select .title')); add('title', FLOW.el && (FLOW.el.classList.contains('logo') ? FLOW.el.querySelector('img.stl') : FLOW.el.querySelector('b'))); add('prev', document.getElementById('selprev')); add('next', document.getElementById('selnext'));
  add('name', document.getElementById('selname')); add('card', document.getElementById('selcard')); { const sk = document.getElementById('selskin'); if (sk && sk.style.display !== 'none') { const bs = sk.querySelectorAll('button'); add('skinL', bs[0]); add('skinR', bs[1]); add('skinName', sk.querySelector('span')); } } { const kb = document.getElementById('skbar'); if (kb && kb.classList.contains('on')) add('skinBar', kb); } add('select', document.getElementById('flowgo')); /* (1514) the skin control's own pieces + SELECT */
  if (model && model.visible) { const v = new THREE.Vector3(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;   /* her screen box from her SKINNED vertices as posed (a sample), not the bind-pose bounds */
    model.traverse(o => { if (!o.isSkinnedMesh || !o.visible || o.userData.xray || !o.geometry || !o.geometry.attributes.position) return;   /* her body (skinned meshes): not the aim / FX helpers her rig carries */ const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 600));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).project(camera); if (v.z > 1) continue; const x = (v.x * .5 + .5) * innerWidth, y = (-v.y * .5 + .5) * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
    if (x1 > x0) R.push(['hero', x0, y0, x1, y1]); }
  let n = 0, worst = ''; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j]; if ((a[0] === 'hero' || c[0] === 'hero') && /^(skin|select)/.test(a[0] === 'hero' ? c[0] : a[0])) continue; /* (1514) beside her is the point */ const w = Math.min(a[3], c[3]) - Math.max(a[1], c[1]), h = Math.min(a[4], c[4]) - Math.max(a[2], c[2]); if (w > 0 && h > 0) { const m = Math.min(w, h); if (m > n) { n = m; worst = a[0] + '/' + c[0]; } } }
  SELOV.n = Math.round(n); SELOV.worst = worst; SELOV.rects = R.map(r => [r[0], ...r.slice(1).map(Math.round)]); return SELOV; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'color:#cff;font:800 10px system-ui,sans-serif;padding:3px 0'; perfRow('DEBUG', d);
  setInterval(() => { if (!selecting || !document.body.classList.contains('flowfighter')) { d.textContent = 'select overlap: (on CHOOSE YOUR FIGHTER)'; return; } try { const o = selOverlap(); d.textContent = 'select overlap ' + o.n + ' px' + (o.n ? ' (' + o.worst + ')' : ''); } catch (e) {} }, 600);
  if (window.JAX) window.JAX.selOverlap = selOverlap; }, 0);

// ---------------------------------------------------------------- (860) HERO MEMORY (his crash on 858: "it blanked, went white, then the game reset" = iOS killed the tab;
// the page never reloads itself). Every hero in the roster used to load at the title and stay resident: 9 heroes = ~206 MB of GPU texture (2048^2, ~22 MB each)
// + their programs, only one of them on screen. Now: the title loads the shown hero + its two neighbours (HERO PRELOAD: NEIGHBOURS, or ALL = the old way); once
// play starts, heroes nobody is wearing are FREED (textures + geometry disposed, the record dropped) -- kept: the current hero, its clip source, any an online
// player or a bot wears. A freed hero reloads on demand (the title, a peer). Perf DEBUG: HERO PRELOAD, HEROES LOADED (a readout).
const HEROMEM = { pre: (() => { try { return localStorage.getItem('santa.heropre') === 'all' ? 'all' : 'near'; } catch (e) { return 'near'; } })(), freed: 0 };
HEROMEM.freeStep = (() => { try { return localStorage.getItem('santa.herofree') !== '0'; } catch (e) { return true; } })();
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'HERO FREE ON STEP: ' + (HEROMEM.freeStep ? 'ON (heroes off the wheel freed after every settle)' : 'OFF (old: only when the wheel lands)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HEROMEM.freeStep = !HEROMEM.freeStep; lb(); try { localStorage.setItem('santa.herofree', HEROMEM.freeStep ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function heroPreload() { if (!selecting || SAFEBOOT.on) return; if (HEROQ.busy) { clearTimeout(HEROMEM.wt); HEROMEM.wt = setTimeout(heroPreload, 450); return; } /* (1562) never while a hero is loading; none in SAFE BOOT */ if (TSW.mode !== 'off' || (TW.st && TW.st !== 'idle') || (TW.ins && !TW.ins.done)) { clearTimeout(HEROMEM.wt); HEROMEM.wt = setTimeout(heroPreload, 450); return; } /* (932) a load (parse, arm fit, clips, silhouette) never lands inside a switch: it waits for the wheel + the build to settle */ const want = HEROMEM.pre === 'all' ? CHARS.slice() : MEMSAFE.touch || MEMSAFE.low ? [] : [1, -1].map(d => hvarCur(CHARS[(selIdx + d + CHARS.length) % CHARS.length])); /* (971) a phone keeps only HER on the title (the landing hero loads as the wheel coasts: TW.pred) */ const c = want.find(c => c && !RECS[c.id] && !(HEROMEM.bad || {})[c.id]); if (!c || HEROMEM.busy) { if (!c && !HEROMEM.busy) hvarPrefetchNear(); return; }
  HEROMEM.busy = true; loadChar(c).then(r => { try { heroWarm(r); } catch (e) {} }).catch(e => { (HEROMEM.bad = HEROMEM.bad || {})[c.id] = 1; console.warn('hero preload failed', c.id, e && e.message); }).finally(() => { HEROMEM.busy = false; setTimeout(heroPreload, 300); }); } /* (934, after 932's iPhone decode failures) ONE hero at a time, each failure caught + remembered (never retried in a loop, never unhandled); the next starts after the last finished */
// (902) a loaded hero WARMED before she is shown: her textures uploaded one per frame, then her programs compiled (compileAsync) -- her first frame on the title is
// then a normal frame (the upload was ~40-50 ms on her first draw)
function heroWarm(rec) { if (!rec || rec.warm || !rec.scene) return rec; rec.warm = 1; rec.warmP = new Promise(res => { rec.warmRes = res; }); /* (1579) resolves once her textures are up + her programs compiled (the variant swap waits for it) */ try { tswPatch(rec.scene); renderer.localClippingEnabled = true; rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && !m.clippingPlanes) m.clippingPlanes = [TW.clip]; }); rec.scene.userData.twClip = 1; } catch (e) {} /* (917/932) the dissolve + the reveal's clip plane compile WITH her (they used to be added on her first show: a recompile = the freeze on a switch) */ const T = []; rec.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m) for (const k in m) if (m[k] && m[k].isTexture && !T.includes(m[k])) T.push(m[k]); });
  let i = 0; const step = () => { if (i < T.length) { try { renderer.initTexture(T[i++]); } catch (e) {} requestAnimationFrame(step); } else { const ms = []; rec.scene.traverse(o => { if (o.isMesh) ms.push(o); }); let j = 0; const comp = () => { if (j < ms.length) { try { renderer.compile(ms[j++], camera, selecting ? stage : scene); } catch (e) {} /* (1059) after START: against the play scene's lights (stage lights = a program play never uses) */ requestAnimationFrame(comp); return; } /* (938) her programs compiled ONE MESH PER FRAME (a phone has no parallel compile: the whole hero at once was one long freeze) */
    try { rec.warmRes && rec.warmRes(rec); } catch (e) {} if (rec.scene !== model) requestAnimationFrame(() => heroSil(rec)); if (TSW.n > 0) tswPrep(rec).then(() => setTimeout(() => { try { tswSample(rec); } catch (e) {} }, 50)); }; requestAnimationFrame(comp); } }; requestAnimationFrame(step); return rec; }
// (902) the title's memory cap while browsing the wheel: 2.5 s after it settles, heroes outside { her, her neighbours, every clip source } are freed (860's budget)
function heroTitleFree() { if (!selecting || HEROMEM.pre === 'all') return; const N = CHARS.length, keep = new Set(MEMSAFE.touch || MEMSAFE.low ? [selVarId(), charId] : [selVarId(), hvarCur(CHARS[(selIdx + 1) % N]).id, hvarCur(CHARS[(selIdx + N - 1) % N]).id, charId]);
  for (const c of CHARS) if (c.clipsFrom) keep.add(c.clipsFrom); for (const id of [...keep]) { let c = CHARS_ALL.find(x => x.id === id); while (c && c.clipsFrom) { keep.add(c.clipsFrom); c = CHARS_ALL.find(x => x.id === c.clipsFrom); } }
  const live = new Set(), liveG = new Set(); for (const root of [scene, stage]) root.traverse(o => { if (o.geometry) liveG.add(o.geometry); for (const m of o.material ? [].concat(o.material) : []) for (const q in m) if (m[q] && m[q].isTexture) live.add(m[q]); });
  for (const id of Object.keys(RECS)) { if (keep.has(id)) continue; const r = RECS[id]; if (r.scene === model || r.scene.parent) continue;
    r.scene.traverse(o => { if (o.geometry && !liveG.has(o.geometry)) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) for (const q in m) if (m[q] && m[q].isTexture && !live.has(m[q])) m[q].dispose(); });
    if (r.mixer) r.mixer.stopAllAction(); delete RECS[id]; delete LOADP[id]; HEROMEM.freed++; } }
// (971) the title's scenery DISPOSED at START (geometry, materials, textures, render targets): the bay, the printer + drum + side holograms (+ their light), the
// build's cubes + smoke, the heroes' silhouette cards. Each rebuilds itself if she comes back to the title (TBAY.g / TW.pods / TSW.mesh / TSW.smoke null)
function titleFree() { const kill = g => { if (!g) return; g.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u] && m.uniforms[u].value; if (v && v.isTexture && !Object.values(TW.sil || {}).includes(v)) v.dispose(); } m.dispose(); } }); if (g.parent) g.parent.remove(g); };
  if (stage.fog && TBAY.fog) { stage.fog.color.setHex(TBAY.fog[0]); stage.fog.near = TBAY.fog[1]; stage.fog.far = TBAY.fog[2]; TBAY.fog = null; } /* the stage's own fog back first */
  if (TBAY.g) { kill(TBAY.g); TBAY.g = null; TBAY.arms = []; TBAY.scr = []; }
  if (TW.root) { kill(TW.root); TW.root = null; TW.pods = null; TW.pr = null; TW.holos = null; TW.holoG = null; TW.frontPod = null; } if (TW.light) { if (TW.light.parent) TW.light.parent.remove(TW.light); TW.light.dispose && TW.light.dispose(); TW.light = null; }
  if (TW.rv.fx) { kill(TW.rv.fx.g); TW.rv.fx = null; } if (TSW.mesh) { kill(TSW.mesh); TSW.mesh = null; } if (TSW.smoke) { kill(TSW.smoke.pts); TSW.smoke = null; }
  for (const id in TW.sil || {}) { try { TW.sil[id].dispose(); } catch (e) {} } TW.sil = {}; TW.genSil = null; }
function heroKeep() { const k = new Set([charId]); const add = id => { let c = CHARS_ALL.find(x => x.id === id); while (c) { k.add(c.id); c = c.clipsFrom && CHARS_ALL.find(x => x.id === c.clipsFrom); } };
  add(charId); try { for (const id in NET.peers) { const P = NET.peers[id]; if (P && P.c) add(P.c); } } catch (e) {} try { for (const b of BOT.list) if (b && b.rec && b.rec.def) add(b.rec.def.id); } catch (e) {} return k; }
function heroFree() { if (selecting || HEROMEM.pre === 'all') return; const keep = heroKeep(); if (!Object.keys(RECS).some(id => !keep.has(id))) return; const live = new Set(), liveG = new Set();
  /* anything the world still draws (a shared weapon mesh, a puppet clone) is never disposed */ scene.traverse(o => { if (o.geometry) liveG.add(o.geometry); for (const m of o.material ? [].concat(o.material) : []) for (const q in m) if (m[q] && m[q].isTexture) live.add(m[q]); });
  for (const id of Object.keys(RECS)) { if (keep.has(id)) continue; const r = RECS[id];
    r.scene.traverse(o => { if (o.geometry && !liveG.has(o.geometry)) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) { for (const q in m) if (m[q] && m[q].isTexture && !live.has(m[q])) m[q].dispose(); } });
    if (r.mixer) r.mixer.stopAllAction(); delete RECS[id]; delete LOADP[id]; HEROMEM.freed++; } }
setInterval(heroFree, 15000); /* a preload that landed after play started goes too */
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), lb = () => b.textContent = 'HERO PRELOAD: ' + (HEROMEM.pre === 'all' ? 'ALL (old, ~22 MB each)' : 'NEIGHBOURS'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HEROMEM.pre = HEROMEM.pre === 'all' ? 'near' : 'all'; try { localStorage.setItem('santa.heropre', HEROMEM.pre); } catch (er) {} if (selecting) heroPreload(); lb(); });
  const t = document.createElement('div'); t.style.cssText = 'font:700 10px system-ui;color:#cff;padding:2px 0';
  setInterval(() => { if (!document.getElementById('perf') || !t.isConnected) return; const m = renderer.info.memory; t.textContent = 'HEROES LOADED ' + Object.keys(RECS).length + '/' + CHARS.length + ' (freed ' + HEROMEM.freed + ') · GPU geo ' + m.geometries + ' tex ' + m.textures + (performance.memory ? ' · heap ' + Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB' : ''); }, 1000);
  perfRow('DEBUG', b); perfRow('DEBUG', t); }, 0);
/* (932) LOADING EMBLEM: ON (the vector emblem, its LOADING / PRESS START / unlock stages) / OFF (the old bar + flipbook) -- read at boot, so it shows next launch */
setTimeout(() => { if (typeof perfRow !== 'function') return; let on = true; try { on = localStorage.getItem('santa.lword') !== 'TEXT'; } catch (e) {} /* (1214) his LOADING logo or the old lettering; takes effect on the next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOADING WORD ' + (on ? 'LOGO' : 'TEXT'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.lword', on ? 'LOGO' : 'TEXT'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let v = .7; try { const q = parseFloat(localStorage.getItem('santa.lspread')); if (isFinite(q)) v = q; } catch (e) {} /* (1444) how far the palm rings push out; next loader */
  const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:6px'; const t = document.createElement('span'), lb = () => t.textContent = 'LOAD RING SPREAD ' + v.toFixed(2); lb(); r.appendChild(t);
  for (const d of [-1, 1]) { const b = document.createElement('button'); b.textContent = d < 0 ? '-' : '+'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); v = Math.round(Math.max(.3, Math.min(1.5, v + d * .05)) * 100) / 100; try { localStorage.setItem('santa.lspread', String(v)); } catch (er) {} lb(); }); r.appendChild(b); }
  perfRow('DEBUG', r); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const L = ['NEON', 'GRAFFITI', 'TEXT']; let m = selTitleMode(); /* (1494) the select screen's title */
  const b = document.createElement('button'), lb = () => b.textContent = 'SELECT TITLE: ' + m; lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); m = L[(L.indexOf(m) + 1) % L.length]; try { localStorage.setItem('santa.seltitle', m); } catch (er) {} selTitleSet(m); lb(); }); perfRow('LOOK', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let hc = true; try { hc = localStorage.getItem('santa.loadcard') !== 'PALM'; } catch (e) {} /* (1492) the second loader: the picked hero's card or the palm art */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOAD CARD: ' + (hc ? 'HERO' : 'PALM'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hc = !hc; try { localStorage.setItem('santa.loadcard', hc ? 'HERO' : 'PALM'); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let on = true; try { on = localStorage.getItem('santa.dkscale') !== '0'; } catch (e) {} /* (1593) the desktop scale (index dkSet): wide + fine pointer only */
  const b = document.createElement('button'), lb = () => b.textContent = 'DESKTOP SCALE: ' + (on ? 'ON (' + (window.DKS || 1).toFixed(2) + 'x here)' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.dkscale', on ? '1' : '0'); } catch (er) {} try { window.dkSet(); dispatchEvent(new Event('resize')); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let cl = true; try { cl = localStorage.getItem('santa.cardsig') !== 'OLD'; } catch (e) {} /* (1585) the hero card's sigil: clear of the frame (title size, anchor / centred, >= 3 % gap) or the old stack */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOAD CARD SIGIL: ' + (cl ? 'CLEAR' : 'OLD'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cl = !cl; try { localStorage.setItem('santa.cardsig', cl ? 'CLEAR' : 'OLD'); } catch (er) {} lb(); }); perfRow('LOOK', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let nw = true; try { nw = localStorage.getItem('santa.ltri') !== 'OLD'; } catch (e) {} /* (1448) the palm triangles: the sigil-style ones or the old solid ones; next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOAD TRI: ' + (nw ? 'NEW' : 'OLD'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); nw = !nw; try { localStorage.setItem('santa.ltri', nw ? 'NEW' : 'OLD'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let sg = true; try { sg = localStorage.getItem('santa.lring') !== 'SEGMENTS'; } catch (e) {} /* (1419) the palm's outer ring: the spell circle or the old block segments; next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOAD RING: ' + (sg ? 'SIGIL' : 'SEGMENTS'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sg = !sg; try { localStorage.setItem('santa.lring', sg ? 'SIGIL' : 'SEGMENTS'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let nw = true; try { nw = localStorage.getItem('santa.startart') !== 'OLD'; } catch (e) {} /* (1388) his blue START art or the graffiti logo; next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'START ART: ' + (nw ? 'NEW' : 'OLD'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); nw = !nw; try { localStorage.setItem('santa.startart', nw ? 'NEW' : 'OLD'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let art = true; try { art = localStorage.getItem('santa.lwordart') !== 'TEXT'; } catch (e) {} /* (1369) his LOADING wordmark or the cut lettering; next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOADER WORD: ' + (art ? 'ART' : 'TEXT'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); art = !art; try { localStorage.setItem('santa.lwordart', art ? 'ART' : 'TEXT'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const L = ['REPLACE', 'AT', 'TOP'], N = { REPLACE: 'REPLACE CHEVRONS', AT: 'AT CHEVRONS', TOP: 'OLD TOP' }; let m = 'REPLACE'; try { const v = localStorage.getItem('santa.larms'); if (L.includes(v)) m = v; } catch (e) {} /* (1329) where the sigil's arms (lines + arrows) sit; next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOADER ARROWS: ' + N[m]; lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); m = L[(L.indexOf(m) + 1) % L.length]; try { localStorage.setItem('santa.larms', m); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let on = true; try { on = localStorage.getItem('santa.lcap') !== '0'; } catch (e) {} /* (1256) the line-art cap over LOADING (his mock); next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOADER CAP ' + (on ? 'ON' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.lcap', on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let big = true; try { big = localStorage.getItem('santa.lemana') !== 'SUBTLE'; } catch (e) {} /* (1256) the palm sigil's transform cycle: BIG (default) or the old SUBTLE breathing; next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'SIGIL EMANATION ' + (big ? 'BIG' : 'SUBTLE'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); big = !big; try { localStorage.setItem('santa.lemana', big ? 'BIG' : 'SUBTLE'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const L = ['LAYERS', 'SVG']; let m = 'LAYERS'; try { m = localStorage.getItem('santa.lmode') || 'LAYERS'; } catch (e) {} if (!L.includes(m)) m = 'LAYERS'; /* (1207) the loading emblem's motion: LAYERS = compositor image layers (keeps moving while the load blocks JS), SVG = the old all-JS loop; takes effect on the next loader */
  const b = document.createElement('button'), lb = () => b.textContent = 'LOADER MODE ' + m + (m === 'LAYERS' ? ' (compositor, smooth under load)' : ' (JS loop, old)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); m = L[(L.indexOf(m) + 1) % L.length]; try { localStorage.setItem('santa.lmode', m); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; let on = true; try { on = localStorage.getItem('santa.lemb') !== '0'; } catch (e) {}
  const b = document.createElement('button'), lb = () => b.textContent = 'LOADING EMBLEM: ' + (on ? 'ON' : 'OFF (old art)') + ' -- next launch'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.lemb', on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);

// ---------------------------------------------------------------- (2030, Colin: "the CRT pass blurs the name card + the arrows" ... then: "they SHOULD get the CRT")
// SELECT CARD CRT: ON (default: today's look, the card + buttons under the CRT) / OFF (for comparing): the hero name card, the arrows, CHOOSE YOUR BADDIE and
// SELECT drawn crisp -- the DOM CRT overlay (index.html CRTOV) leaves holes over them, and the crisp DOM name card is laid exactly over the 3-D one (which stays,
// with the layout, as today). Perf TITLE (santa.selCardCrt).
const SELCRT = { on: (() => { try { return localStorage.getItem('santa.selCardCrt') !== 'OFF'; } catch (e) { return true; } })(), was: null, img: null };
setInterval(() => { try { const O = window.CRTOV; if (!O) return; const off = !SELCRT.on && selecting && !(typeof FLOW !== 'undefined' && FLOW.steps && FLOW.step !== 'fighter');   /* (the hero choice only: once picked, the card retracts as today) */
    { const src = document.getElementById('selcard'); let im = SELCRT.img; if (!im) { im = SELCRT.img = document.createElement('img'); im.id = 'selcardcrisp'; im.alt = ''; im.draggable = false; im.style.cssText = 'position:fixed;pointer-events:none;z-index:5;display:none;object-fit:contain'; document.body.appendChild(im); }   /* a CLONE over the 3-D card: the select layout (anchored to #selcard) stays as today */
      if (off && src && src.src && typeof CHNC !== 'undefined' && CHNC.m && CHNC.m.visible) { const m = CHNC.m, W2 = CHNC.W / 2, H2 = CHNC.H / 2, y = CHNC.Y + CHNC.off, z = CHNC.Z + .04; m.updateMatrixWorld(true); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const [cx, cy] of [[-W2, y - H2], [W2, y - H2], [-W2, y + H2], [W2, y + H2]]) { const v = m.localToWorld(new THREE.Vector3(cx, cy, z)).project(camera), sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
        if (im.src !== src.src) im.src = src.src; Object.assign(im.style, { left: x0.toFixed(1) + 'px', top: y0.toFixed(1) + 'px', width: (x1 - x0).toFixed(1) + 'px', height: (y1 - y0).toFixed(1) + 'px', display: 'block' }); }
      else if (im.style.display !== 'none') im.style.display = 'none'; }
    if (off) { const R = []; for (const id of ['flowgo', 'selprev', 'selnext', 'flowtitle', 'selcardcrisp', 'selname']) { const e = document.getElementById(id); if (!e || e.offsetParent === null) continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) R.push([r.left - 2, r.top - 2, r.width + 4, r.height + 4]); } O.holes = R; }
    else if (O.holes && O.holes.length) O.holes = [];
    SELCRT.was = off; } catch (e) {} }, 200);   /* the 3-D card + the layout stay exactly as today; the crisp DOM card is laid over it */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SELECT CARD CRT: ' + (SELCRT.on ? 'ON (the card + buttons under the CRT)' : 'OFF (crisp, outside the CRT)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELCRT.on = !SELCRT.on; try { localStorage.setItem('santa.selCardCrt', SELCRT.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);

// (2035) the head lift of the title (TITLE LIFT), callable from anywhere
function heroHeadLift() { const rc = RECS[charId], dW = 1 - clamp(Math.max(0, ...[...(DHEAD.on ? DANCEN : ['dance'])].map(n => W[n] ? W[n].lo : 0)), 0, 1); /* (769) the dance keeps its own head -- (Colin on 1647, HAVOC: 'she looks UP too much') EVERY dance: this read only the old title dance, so a hero's own select dance (groove / twist / ...) got her def.titleLift on top -- HAVOC's 30 deg: her head 28 deg up over what the take does */ if (tqIdle() && rc && rc.headRest && dW > .01) { const k = (rc.def.titleHead != null ? rc.def.titleHead : TQ.head) * dW; if (k > 0) for (const [b, q] of rc.headRest) b.quaternion.slerp(q, k);
    // (build 648) TITLE LIFT: a hero whose idle bows the head (CYANIDE) gets it turned UP by def.titleLift degrees, split over neck + head, about her own right axis
    if (rc.def.titleLift && rc.headRest.length) { model.updateMatrixWorld(true); const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(model.getWorldQuaternion(new THREE.Quaternion())).normalize(),
      dq = new THREE.Quaternion().setFromAxisAngle(ax, -rc.def.titleLift * dW * Math.PI / 180 / rc.headRest.length), w = new THREE.Quaternion(), pw = new THREE.Quaternion();
      for (const [b] of rc.headRest) { b.getWorldQuaternion(w); b.parent.getWorldQuaternion(pw); b.quaternion.copy(pw.invert().multiply(dq.clone().multiply(w))); b.updateMatrixWorld(true); } } } }

function tHost() { const S = tScn(); for (const o of [TSW.mesh, TSW.smoke && TSW.smoke.pts, TW.rv.fx && TW.rv.fx.g]) if (o && o.parent !== S) S.add(o); }   /* the swarm / smoke / reveal fx follow the scene she is posed in */
// ---- THE PUBLIC FACE (2035; the Construct worker's hub platform-swap calls these -- one pipeline with the title):
//  heroTitleMode(on, root, sceneObj): while ON, the frame takes the title's branches for her (animate's select dance + layers, the gun down; 10's update
//    runs them) and the swarm / title gun / shadow live under root (an Object3D at her stage) / sceneObj (default: root's top parent). OFF ends any swap fx.
//  heroTitlePose(dt): the POST-MIXER chain -- call once a frame AFTER 10's update (the mixer has run), before the render: head lift, the reveal + swarm
//    ticks, title gun arm (+ its hip face), free arm, DANCE FEET lock, gun clear, the grip curl + fingers. (No camera / DOM / menus.)
//  heroTitleGround(floorY, shadowRoot): her title scale + soles on world height floorY (call before heroTitlePose; the title's selGround is this).
//  heroTitleScale(): { s, floorOffset } for the current hero, once heroTitleGround has measured her.
//  heroSwap(oldModel, newModel, root, onDone): the select screen's hero change -- the old one streams OUT as the swarm, the new one forms IN (or the reveal
//    scan when the swarm is off); call with charId / model already switched to the new hero; onDone() when it has settled. Owns: TW.clip (her clip plane,
//    reset at the end), the swarm mesh + smoke + reveal fx (re-parented under the scene each frame).
function heroTitleMode(on, root, sceneObj) { on = !!on; if (!on && TPOSE.ext) { try { tswEnd(); } catch (e) {} try { twRevealEnd(); } catch (e) {} try { if (TGA.gun) TGA.gun.visible = false; } catch (e) {} TW.rv.pend = false; TPOSE.swap = null; }
  TPOSE.ext = on; TPOSE.root = on ? root || null : null; let top = root || null; while (top && top.parent) top = top.parent; TPOSE.scene = on ? sceneObj || top || scene : null; }
function heroTitlePose(dt) { if (!TPOSE.ext || selecting || !model) return; dt = Math.min(dt || .016, .05); tHost();
  try { heroHeadLift(); } catch (e) {} try { twRevealTick(dt); } catch (e) { if (!TW.err) { TW.err = 1; console.warn('hero reveal', e); } } try { tswTick(dt); } catch (e) { if (!TSW.err) { TSW.err = 1; console.warn('hero swarm', e); } tswEnd(); }
  try { titleGunArm(dt); } catch (e) {} try { selFreeArm(); } catch (e) {} try { dfeetLock(); } catch (e) {} try { gunClear(dt); } catch (e) {} try { gripCurl(dt, true); } catch (e) {} try { geFingers('title'); } catch (e) {}
  const W = TPOSE.swap; if (W && performance.now() - W.t0 > 250 && !TW.rv.pend && TW.rv.t < 0 && TSW.mode === 'off') { TPOSE.swap = null; try { TW.clip.constant = 1e5; } catch (e) {} try { W.done && W.done(); } catch (e) {} } }
function heroTitleScale() { return { s: SELG.s[charId] || 1, floorOffset: SELG.k[charId] || 0 }; }
function heroSwap(oldModel, newModel, root, onDone) { if (root) TPOSE.root = root; if (oldModel && oldModel !== newModel && TSW.n > 0) { let rec = null; for (const id in RECS) if (RECS[id] && RECS[id].scene === oldModel) rec = RECS[id];
    if (rec) { const m0 = model; model = oldModel; TPOSE.rec = rec; try { tswOut(); } catch (e) {} finally { model = m0; TPOSE.rec = null; } } }
  TW.rv.pend = TW.rv.on; TPOSE.swap = { t0: performance.now(), done: onDone || null }; if (!TW.rv.on && onDone) { TPOSE.swap = null; onDone(); } }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { heroTitleMode, heroTitlePose, heroTitleGround, heroTitleScale, heroSwap, TPOSE }); }, 0);

// ---------------------------------------------------------------- (2042, Colin on the skin bar: "a big sticker plastered over it... messy and clutter") SKIN UI: RIM
// (default) / BAR (the old 1772 bar). RIM: no box. Two thin double CHEVRONS hug the stage's rim left + right of her (line art in the stage's neon, ~50 % until
// pressed), and the skin's name is ETCHED along the rim's front arc under her feet (2050: only for 1.5 s after a change, a pip per skin, no count text, clear of the card), in perspective: the rim circle is
// projected through the camera every frame (one SVG: a textPath on the projected arc). A skin change flashes the name. Hidden for a one-skin hero. The hub's
// swap screen: skinRimAnchor(obj, r) puts it on its own stage (obj = the stage centre at deck height, r = its rim radius); skinRimAnchor(null) = off.
const SKUI = { mode: (() => { try { return localStorage.getItem('santa.skinUi') === 'BAR' ? 'BAR' : 'RIM'; } catch (e) { return 'RIM'; } })(), anchor: null, r: .42, rT: .42, el: null, k: '', flashT: 0, showT: 0, SHOW: 1500, gap: 5, sag: 7, rc: .62, card: null, dbg: {} };
function skinRimAnchor(obj, r, cam) { SKUI.anchor = obj || null; SKUI.cam = obj && cam || null; if (r) { SKUI.r = r; SKUI.rT = r; } }   /* cam (optional): the hub's posed camera (its swap framing is applied at render time only) */
{ const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.id = 'skrim'; sv.setAttribute('width', '100%'); sv.setAttribute('height', '100%');
  sv.innerHTML = `<defs><path id="skarc" d=""/></defs><text class="skn"><textPath href="#skarc" startOffset="50%" text-anchor="middle"></textPath></text><g class="skp"></g>
    <g class="skc" data-d="-1"><circle class="hit" r="30"/><path class="u u1"/><path class="u u2"/><path class="c1"/><path class="c2"/></g><g class="skc" data-d="1"><circle class="hit" r="30"/><path class="u u1"/><path class="u u2"/><path class="c1"/><path class="c2"/></g>`;
  document.body.appendChild(sv); SKUI.el = sv;
  const st = document.createElement('style'); st.textContent = `#skrim { position: fixed; inset: 0; z-index: 7; pointer-events: none; display: none; overflow: visible; } #skrim.on { display: block; }
    #skrim .skn, #skrim .skp { opacity: 0; transition: opacity .45s ease-in; } #skrim.show .skn, #skrim.show .skp { opacity: 1; transition: opacity .12s ease-out; }
    #skrim .skn { font: 800 11px/1 system-ui, sans-serif; letter-spacing: .26em; fill: #e9fdff; paint-order: stroke; stroke: rgba(10,4,20,.85); stroke-width: 2.5px; }
    #skrim .skn tspan.n { fill: #ff8fe6; } #skrim.flash .skn { animation: skflash .7s ease-out; } @keyframes skflash { 0% { fill: #fff; } 100% { fill: #e9fdff; } }
    #skrim .skp circle { fill: rgba(54,244,255,.3); } #skrim .skp circle.c { fill: #36f4ff; } #skrim .skp circle.l { fill: rgba(255,255,255,.1); }
    #skrim .skc { pointer-events: auto; cursor: pointer; } #skrim .skc .hit { fill: transparent; } #skrim .skc path { fill: none; stroke: #36f4ff; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; opacity: .88; transition: opacity .15s; }
    #skrim .skc path.u { stroke: rgba(8,2,18,.8); stroke-width: 6.5; opacity: .75; } #skrim .skc[data-d="1"] path:not(.u) { stroke: #ff5ad8; } #skrim .skc path.c2 { opacity: .5; } #skrim .skc path.u2 { opacity: .4; } #skrim .skc.press path:not(.u) { opacity: 1; stroke: #fff; }`; document.head.appendChild(st);
  const arc = sv.querySelector('#skarc'), tp = sv.querySelector('textPath'), pips = sv.querySelector('.skp'), chev = [...sv.querySelectorAll('.skc')], C = new THREE.Vector3(), F = new THREE.Vector3(), Sd = new THREE.Vector3(), V = new THREE.Vector3();
  const scr = (th, r) => { V.copy(C).addScaledVector(Sd, Math.sin(th) * r).addScaledVector(F, Math.cos(th) * r).project(SKUI.anchor && SKUI.cam || camera); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight, V.z]; };
  const live = () => { const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : []; if (L.length < 2 || SKUI.mode !== 'RIM') return null;
    if (SKUI.anchor) return { L, o: SKUI.anchor };   /* the hub's swap stage */
    if (!(selecting && document.body.classList.contains('flowfighter') && (!FLOW.steps || FLOW.step === 'fighter' || !FLOW.step))) return null; return { L, o: null }; };
  const draw = () => { const Lv = live(); sv.classList.toggle('on', !!Lv); if (!Lv) { SKUI.k = ''; return; } const { L } = Lv;
    if (Lv.o) Lv.o.getWorldPosition(C); else { selRoot.getWorldPosition(C); try { if (typeof SIGF !== 'undefined' && SIGF.base != null) C.y = SIGF.base; } catch (e) {} }   /* the deck under her */
    { const cm = SKUI.anchor && SKUI.cam || camera; F.set(cm.position.x - C.x, 0, cm.position.z - C.z).normalize(); } Sd.set(F.z, 0, -F.x);
    const cardR = (() => { try { const m = typeof CHNC !== 'undefined' && CHNC.m; if (m && m.visible && !Lv.o) { const B = new THREE.Box3().setFromObject(m); try { const t = CHNC.br && CHNC.br.top; if (t && t.visible !== false) B.union(new THREE.Box3().setFromObject(t)); } catch (e) {} /* + its braces (the lip over the plaque) */ if (!B.isEmpty()) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let c = 0; c < 8; c++) { V.set(c & 1 ? B.max.x : B.min.x, c & 2 ? B.max.y : B.min.y, c & 4 ? B.max.z : B.min.z).project(camera); const x = (V.x + 1) / 2 * innerWidth, y = (1 - V.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { left: x0, right: x1, top: y0, bottom: y1 }; } } } catch (e) {}
      for (const id of ['selcardcrisp', 'selcard']) { const e = document.getElementById(id); if (e && e.offsetParent !== null) { const r = e.getBoundingClientRect(); if (r.width > 20 && r.height > 10) return r; } } return null; })();   /* the 3-D name card's projected box (the DOM #selcard rect is not where it shows) */
    const avoid = [cardR, ...['selprev', 'selnext'].map(id => { const e = document.getElementById(id); const r = e && e.getBoundingClientRect(); return r && r.width ? r : null; })].filter(Boolean); SKUI.card = cardR;
    /* (2050, Colin: "why is this skin text here??" -- on his phone the front arc sat ON the name card) the name follows the rim's projected front curve, its sag
       flattened to SKUI.sag px, lifted so its LOWEST point is SKUI.gap px over the card's top edge: on the strip of deck between her soles and the card, never on it */
    const R = SKUI.r, RT = SKUI.rT, P = []; for (let i = 0; i <= 32; i++) P.push(scr(-1.3 + 2.6 * i / 32, RT)); let ymax = -1e9, ymin = 1e9; for (const q of P) { ymax = Math.max(ymax, q[1]); ymin = Math.min(ymin, q[1]); }
    const lim = cardR ? Math.min(ymax, cardR.top - SKUI.gap - 2) : ymax, sk = ymax - ymin > SKUI.sag ? SKUI.sag / (ymax - ymin) : 1; let d = ''; P.forEach((q, i) => { d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + (lim - (ymax - q[1]) * sk).toFixed(1); }); arc.setAttribute('d', d); SKUI.dbg.lim = lim; SKUI.dbg.ymax = ymax;
    const ci = hvarIdx(L), lk = L.filter(e => !skinOwned(e.e)).length, k = L[ci].name + ci + '/' + L.length + lk + (HVSW.busy ? 1 : 0);
    if (k !== SKUI.k) { if (SKUI.k && SKUI.k.split('/')[0] !== k.split('/')[0]) { sv.classList.remove('flash'); void sv.getBoundingClientRect(); sv.classList.add('flash'); SKUI.showT = performance.now(); } SKUI.k = k;
      tp.innerHTML = ''; const a = document.createElementNS(NS, 'tspan'); a.textContent = L[ci].name.toUpperCase() + (HVSW.busy ? '…' : ''); const b = document.createElementNS(NS, 'tspan'); b.setAttribute('class', 'n'); b.textContent = lk ? '  \u{1F512}' : ''; tp.appendChild(a); tp.appendChild(b); }   /* (2050) no '· 1/8': the pips are the count */
    sv.classList.toggle('show', performance.now() - SKUI.showT < SKUI.SHOW);   /* the name only for SHOW ms after a change (none at rest), then it fades */
    { const [x0] = scr(-.1, RT), [x1] = scr(.1, RT), w = Math.min(x1 - x0, L.length * 9), xc = (x0 + x1) / 2; pips.innerHTML = L.map((e, i) => { const f = L.length > 1 ? i / (L.length - 1) : .5, x = xc - w / 2 + w * f, y = lim - 14; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" class="${i === ci ? 'c' : !skinOwned(e.e) ? 'l' : ''}"/>`; }).join(''); }   /* the pip row, just over the name (the count: no '1/8') */
    chev.forEach((g, i) => { const sd = i ? 1 : -1, s = 11, hitR = (x, y) => avoid.some(r => x + s + 3 > r.left && x - s - 3 < r.right && y + s + 3 > r.top && y - s - 3 < r.bottom); let th = sd * 1.57; for (let a = 1.57; a <= 2.3; a += .05) { const q = scr(sd * a, SKUI.rc); th = sd * a; if (!hitR(q[0], q[1]) && q[0] > s + 4 && q[0] < innerWidth - s - 4) break; }   /* (2050) slid back along the rim until clear of the card + the big arrows */
      const [x, y] = scr(th, SKUI.rc), [cx0, cy0] = scr(0, 0), dx = x - cx0, dy = (y - cy0) * .35, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux;   /* tip pointing OUT from her along the rim (left / right, a little tilt with the rim) */
      const ch = (o) => { const tx = x + ux * (s + o), ty = y + uy * (s + o), bx = x + ux * o, by = y + uy * o; return `M${(bx + nx * s).toFixed(1)} ${(by + ny * s).toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${(bx - nx * s).toFixed(1)} ${(by - ny * s).toFixed(1)}`; };
      g.querySelector('.c1').setAttribute('d', ch(0)); g.querySelector('.c2').setAttribute('d', ch(-8)); g.querySelector('.u1').setAttribute('d', ch(0)); g.querySelector('.u2').setAttribute('d', ch(-8)); SKUI.dbg['ch' + i] = [x, y, th]; const h = g.querySelector('.hit'); h.setAttribute('cx', (x + ux * 2).toFixed(1)); h.setAttribute('cy', (y + uy * 2).toFixed(1)); }); };
  sv.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('.skc'); if (!g) return; e.preventDefault(); e.stopPropagation(); const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : []; if (L.length < 2) return;
    g.classList.add('press'); setTimeout(() => g.classList.remove('press'), 220);
    const d = +g.dataset.d, base = HVSW.want != null && HVSW.busy ? HVSW.want : hvarIdx(L); let i = base; for (let k = 0; k < L.length; k++) { i = (i + d + L.length) % L.length; if (skinOwned(L[i].e)) break; }
    HVSW.want = i; hvarPick(L[i]); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} try { tsfx('rclick'); } catch (er) {} });
  (function loop() { requestAnimationFrame(loop); try { draw(); } catch (e) { if (!SKUI.err) { SKUI.err = 1; console.warn('[skin rim]', e); } } })(); }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { SKUI, skinRimAnchor }); if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKIN UI: ' + (SKUI.mode === 'RIM' ? 'RIM (chevrons on the stage rim + the name etched along it)' : 'BAR (the old boxed bar)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKUI.mode = SKUI.mode === 'RIM' ? 'BAR' : 'RIM'; try { localStorage.setItem('santa.skinUi', SKUI.mode); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { selShowDbg: i => selShow(i), selRootY: () => selRoot.getWorldPosition(new THREE.Vector3()).y, charsDbg: () => CHARS.map((c, i) => [i, c.id, c.name]) }); }, 0);   /* (2042, debug: the soles check) */
