// JAX -- twin-stick rocket sandbox. Three.js r180, native ES modules, no build step.
// The Gillie suit (Auto-Rig Pro, Mixamo-named bones, rifle clips baked from the retarget-anims library) runs around a
// voxel playground; rockets carve the voxels, unsupported pieces collapse, barrels chain, blasts rocket-jump you.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { KTX2Loader } from './vendor/ktx2/KTX2Loader.js';
import KTX2LIST from './vendor/ktx2/list.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { clone as skClone } from './vendor/SkeletonUtils.js';
import { makeGI } from './gi.js?v=102';
import { KL, LSU, LOOKU, kSweep, bevTag, postDraw } from './look.js?v=2102';
import { NIGHTSKY, nightSkyBuild } from './nightsky.js?v=324';
import { cbox, kitMats, kitBuild, kitTick, irisHatch } from './kit.js?v=64';
import { ORB_KINDS, makeOrb, tickOrb, updateFX, plasmaBlast, fireworkStar, clusterPop, vortexPull, vortexBlast } from './fx_orbs.js?v=64';
import { buildSlice, SLICE } from './slice_arch.js?v=s220';
// ---- (the memory hunt, Colin Dec 6: "the game had RESET when I came back" = iOS dropping the tab; play held ~459 MB of GPU textures) FX SHEET MEMORY: every
// effect flipbook (sparks, fire, the jet sprays, images/fx + textures/fx) is uploaded WITHOUT mipmaps (a sprite is never minified enough to need them: -25 %),
// and the ones that are small on screen (sparks, fire, the jet boot / pack sprays) at HALF size. Applied as each loads (after the loader's own callback, so
// it holds). Perf PERFORMANCE: FX SHEET MEMORY (applies on reload).
/* BITMAP SHRINK (1263 black heroes + invisible sprite-sheet attacks): texture downscales used to draw into a <canvas> (07 TEXCAP, 12 BOTLOW). iOS caps TOTAL
   canvas memory and past it a canvas silently draws NOTHING -- a black / clear map, no error. Now the smaller copy is an ImageBitmap (createImageBitmap's resize:
   not canvas memory) in a NEW texture (three allocates a texture's GPU storage once at its first size -- a smaller image pushed into the same texture would only
   fill a corner), swapped into the materials only once it exists; until then (or if the resize is unsupported / fails) the original keeps drawing. */
const SHRINK = { n: 0, fail: 0, same: 0 };
function bmpShrinkTex(t, max) { if (t && t.isCompressedTexture) return null; /* (1508) KTX2: already GPU-compressed at its size */ const ck = 'shr' + max; if (t.userData[ck] !== undefined) return t.userData[ck]; const im = t.image, w = im && (im.width || im.naturalWidth), h = im && (im.height || im.naturalHeight);
  if (!w || !h || !(Math.max(w, h) > max) || typeof createImageBitmap !== 'function' || t.isCompressedTexture || t.isDataTexture || t.isRenderTargetTexture || t.flipY) return bmpNo(t, ck);   /* (1300) never a flipY texture: a bitmap's orientation is not reliable on WebKit */
  const s = max / Math.max(w, h), rw = Math.max(1, Math.round(w * s)), rh = Math.max(1, Math.round(h * s));
  const pr = createImageBitmap(im, { resizeWidth: rw, resizeHeight: rh, resizeQuality: 'high', premultiplyAlpha: 'none', imageOrientation: t.flipY ? 'flipY' : 'none' }).then(bm => {
    if (bm.width > rw) { SHRINK.same++; return null; } const n = t.clone(); n.source = new THREE.Source(bm); n.flipY = false; n.needsUpdate = true; n.userData.shrunk = [w, h, rw, rh]; if (n.userData.gsrc) ctxReg('glb', n); SHRINK.n++; return n; })
    .catch(() => { SHRINK.fail++; return null; });
  Object.defineProperty(t.userData, ck, { value: pr, enumerable: false, configurable: true, writable: true }); return pr; }
function bmpNo(t, ck) { Object.defineProperty(t.userData, ck, { value: null, enumerable: false, configurable: true, writable: true }); return null; }
// every texture on root's materials over max -> its shrunk copy, put in place in each material still holding the original; the original is then disposed (its
// GPU copy freed; anything else still holding it simply re-uploads it full size -- never blank). cb(w, h, rw, rh) per texture swapped.
function texShrinkAll(root, max, cb, pick) { const uses = new Map(); const use = (t, h, k) => { if (t && t.isTexture && t.image && (!pick || pick(t))) { let u = uses.get(t); if (!u) uses.set(t, u = []); u.push([h, k]); } };
  root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue; for (const k in m) use(m[k], m, k);
    if (m.uniforms) for (const k in m.uniforms) { const U = m.uniforms[k]; if (U) use(U.value, U, 'value'); } } });   /* (1275) shader uniforms too: the backdrop / props copy GLB maps into uMap */
  for (const [t, u] of uses) { const pr = bmpShrinkTex(t, max); if (!pr) continue; pr.then(n => { if (!n) return; let hit = 0; for (const [m, k] of u) if (m[k] === t) { m[k] = n; hit++; }
    if (hit) { t.userData.retired = 1; try { t.dispose(); } catch (e) {} if (cb) cb(...n.userData.shrunk); } }); } }
/* (1276, his phone at ~260 MB of textures, target 150) PHONE LOW, three switches on the perf panel (phones only, apply on reload): SKY 1024 (the pano to 1024 x 512:
   three's background cube is made at its height), FX HALF (the smash sheets + the clouds sheet at half), PMREM SMALL (the lighting made from a 512-wide copy). */
const PHLOW = (() => { const g = (k) => { try { return localStorage.getItem('santa.phl.' + k) !== '0'; } catch (e) { return true; } }; return { sky: g('sky'), fx: g('fx'), pm: (() => { try { return localStorage.getItem('santa.phl.pm') === '1'; } catch (e) { return false; } })(), sh: g('sh'), cpu: g('cpu') }; })();   /* (1287) PMREM SMALL defaults OFF: a smaller env map changes every lit material's program key -- what the title compiled (studio env) recompiled in play */
const FXMEM = { on: (() => { try { return localStorage.getItem('santa.fxmem') !== '0'; } catch (e) { return true; } })(), n: 0, half: 0, saved: 0, blank: 0 };
/* (Dec 15, Colin: YES) SAFE FX 256 AFTER A CRASH: in a run that boots after a crash / GPU loss (MEMSAFE.why), every FX sheet arrives at 256 on its long side
   (was 512 under the phone cap): about a quarter of the ~40-64 MB FX bucket. Decided ONCE, at this run's first FX load: never a free-and-reload mid-run.
   Perf LOOK: SAFE FX 256 AFTER A CRASH (santa.safefx, 12h). */
const FXSAFE = { on: (() => { try { return localStorage.getItem('santa.safefx') !== '0'; } catch (e) { return true; } })(), dec: null, n: 0, saved: 0,
  act() { if (this.dec === null) { let w = ''; try { w = MEMSAFE.why || ''; } catch (e) { return false; } this.dec = this.on && /crash|GPU loss/.test(w); } return this.dec; } };
{ const L0 = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (url, onLoad, onProg, onErr) { const u = String(url || '');
    const sky = /images\/sky\/clouds_/.test(u) && MEMSAFE.cap && PHLOW.fx;   /* (1276) PHONE FX HALF: the clouds sheet (keeps its own mips) */
    if (!sky && (!FXMEM.on || !/(textures\/(spark|fire)_sheet|images\/fx\/|textures\/fx\/)/.test(u))) return L0.call(this, url, onLoad, onProg, onErr);
    const half = sky || /(spark_sheet|fire_sheet|textures\/fx\/jet_(boot|pack))/.test(u) || (MEMSAFE.cap && PHLOW.fx && /images\/fx\/smash_/.test(u));   /* (1276) + the SMASH sheets on a phone (2048 x 768 -> 1024 x 384) */
    const s256 = !sky && FXSAFE.act();
    const fix = tex => { if (!sky) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; } const im = tex.image;
      const big = im ? Math.max(im.width || 0, im.height || 0) : 0, k = s256 && big > 256 ? 256 / big : half && im && im.width > 512 ? .5 : 0;
      if (k && im && !(im instanceof HTMLCanvasElement && im.userData === 'fxhalf')) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); if (s256 && big > 256) { FXSAFE.n++; FXSAFE.saved += (Math.min(im.width, 512 * im.width / big) * Math.min(im.height, 512 * im.height / big) - c.width * c.height) * 4; }
        /* (1263, his "I do an attack and there's nothing there") the half copy is PROBED: iOS's canvas cap hands back a canvas that draws nothing -> keep the full sheet */
        let ok = false; try { const g2 = c.getContext('2d', { willReadFrequently: true }); g2.drawImage(im, 0, 0, c.width, c.height); const d = g2.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) { ok = true; break; } } catch (e) {}
        if (ok) { c.userData = 'fxhalf'; tex.image = c; FXMEM.half++; FXMEM.saved += im.width * im.height * 4 * 1.333 - c.width * c.height * 4; } else { c.width = c.height = 0; FXMEM.blank++; } }
      else if (im && im.width) FXMEM.saved += im.width * im.height * 4 * .333;
      tex.needsUpdate = true; };
    const t = L0.call(this, url, tex => { try { if (onLoad) onLoad(tex); } finally { fix(tex); FXMEM.n++; } }, onProg, onErr); if (!sky) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; }; }

/* NET RETRY (1263): a texture whose download fails is fetched again (2 more tries, 1 s then 4 s); a final failure shows a plain white 1 px map (the material's
   own base colour shows, never black) and counts as 'net fail' in the chip, so a weak connection reads apart from a memory bug. */
globalThis.GLTF_KEEP_BLOBS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) || (/AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent));   /* vendor GLTFLoader: keep the <img>s' blob URLs on WebKit (re-decode after a purge / restore) */
const NETF = { fail: 0, retry: 0 }, TXSRC = new Map(); TXSRC.n = 0;
/* CONTEXT RESTORE (1271, his: "hit a fire barrel, it exploded, the game FROZE, unfroze, and ALL the textures went BLACK"): a lost + restored WebGL context.
   three re-uploads every texture from texture.image -- but on iOS 17+ a GLB's textures are ImageBitmaps (and our shrinks / MEMREL copies too), and a reset GPU
   process can leave them (and canvases) with no pixels: everything comes back black. So every texture keeps a RECIPE: GLB textures their (url, glTF texture
   index) (07), loader textures their url (below). On restore each is re-decoded from its source (the browser's HTTP cache, one GLB at a time) and its pixels put
   back into the SAME texture; the environment lighting (a render target) is rebuilt; the hero probe re-runs. CTXL in the chip: 'ctx lost N'. */
const CTXL = { lost: 0, restored: 0, reloaded: 0, failed: 0, at: [], why: '', reg: new Map(), envRebuild: [], calm: (() => { try { const v = localStorage.getItem('santa.ctxcalm'); return v != null ? +v : 2.5; } catch (e) { return 2.5; } })() };
function ctxReg(key, t) { if (typeof WeakRef !== 'function') return; let S = CTXL.reg.get(key); if (!S) CTXL.reg.set(key, S = []); S.push(new WeakRef(t)); }
{ const L1 = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (url, onLoad, onProg, onErr) { const self = this; let tex = null;
    const again = (n, e) => { if (n > 2) { NETF.fail++; console.warn('[netf] texture FAILED', url); try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); tex.image = c; tex.needsUpdate = true; } catch (er) {} if (onErr) onErr(e); return; }
      NETF.retry++; setTimeout(() => new THREE.ImageLoader(self.manager).setCrossOrigin(self.crossOrigin).setPath(self.path).load(url, im => { tex.image = im; tex.needsUpdate = true; if (onLoad) onLoad(tex); }, undefined, er => again(n + 1, er)), 1000 * n * n); };
    /* (1275) the SAME file loaded twice (concrete.webp x3 measured) shares one Source: one GPU copy where the texture settings match, one decoded image */
    const key = (self.path || '') + url, src0 = TXSRC.get(key), onL = t => { try { const S = TXSRC.get(key); if (S && S !== t.source && S.data) { t.source = S; TXSRC.n++; } else if (!S) TXSRC.set(key, t.source); } catch (e) {} if (onLoad) onLoad(t); };
    tex = L1.call(this, url, onL, onProg, e => again(1, e)); try { tex.userData.turl = (self.path || '') + url; ctxReg('url', tex); } catch (e) {} return tex; }; }

/* GOD MODE (his: "we should have God mode on -- turns off health and turns on infinite ammo"): ON by default while he tests; a perf-panel switch. */
const ENEMY = { on: (() => { try { return localStorage.getItem('santa.enemies') !== '0'; } catch (e) { return true; } })(), cen: true }; /* ENEMIES switch (10_update) */
const GOD = { on: (() => { try { return localStorage.getItem('santa.god') !== '0'; } catch (e) { return true; } })() };
/* ONLINE (11_net.js): declared here, early, because the grid warp (03b) and the shot paths (05 / 09) read it from their hooks -- a const read before its declaration = a blank page */
const NET = { url: 'wss://robits-server.onrender.com', prefix: 'SS-', hz: 15, delay: .13, keep: 10, on: 0, room: '', ws: null, myId: null, peers: {}, sendT: 0, seq: 0, rx: 0, rxN: 0, rxT: 0, st: 'off', jt: 0, creator: 0, replay: 0, noWarp: 0, kicks: [], ping: 0, kills: 0, deaths: 0, vs: 0, coop: 0 };
/* BOT PLAYERS (12_bots.js): declared here, early, because the shot / blade / blast / KO hooks (03 / 04 / 09) read it -- a const read before its declaration = a blank page */
const SLOW = { t: 0, k: .3 }; /* (12b) the death's slow-motion beat: real seconds left + the time scale -- read by 10's loop */
const BOT = { n: 0, match: null, list: [], bul: [], diff: 'medium', youTeam: 0, youK: 0, youD: 0, shooter: null, lastBy: null, lastByT: 0, err: '' };
// SANTA SLAYS v2: built on the Cyanide engine (colinwillow/jax build 2111); Santa's builds start at 100.
const BUILD = 259;
/* (2010, Colin for footage: "every page needs a new tap before audio plays ... if he does tap, the tap makes his hero JUMP") FIRST TAP UNLOCK ONLY: while
   this page's audio has never run, the FIRST gesture (touch / pointer / mouse / key) ONLY unlocks audio: it resumes the AudioContext inside the gesture and
   is swallowed whole (down, moves, up and the synthesised mouse / click, until 400 ms after the last finger lifts) before any game handler sees it -- no jump,
   no button, no menu. Window CAPTURE, registered here in the first part, so it runs ahead of every other listener. Once audio has run it never swallows
   again (an iOS background 'interrupted' is not a lock); at most FTU.max gestures are eaten (a context that won't start can't trap the player). The cues that
   fire while locked (06 sndQueue: the hub greeting, READY-GO) wait FTU.qMax ms for the unlock, then play from their start, or are dropped.
   Perf AUDIO: FIRST TAP: UNLOCK ONLY ON / OFF (santa.ftu). */
const FTU = { on: (() => { try { return localStorage.getItem('santa.ftu') !== 'OFF'; } catch (e) { return true; } })(), done: false, eating: false, n: 0, max: 2, qMax: 4000, eaten: 0, boot: '', endT: 0 };
function ftuRunning() { try { return !!(AC && AC.state === 'running'); } catch (e) { return false; } }   /* (AC is 06's: read at event time, TDZ-safe) */
function ftuEat(e) { if (e.type === 'pointerdown' || e.type === 'touchstart' || e.type === 'keydown' || e.type === 'mousedown') FTU.gT = performance.now(); if (FTU.done) return; if (!FTU.eating) { try { if (selecting) return; } catch (er) { return; } }   /* (2014, Colin: the title's START tap was eaten -> his 2nd tap cut 'Who's your daddy?') the TITLE / select screens: never -- their first tap unlocks AND acts, as before */
  const t = e.type, start = t === 'pointerdown' || t === 'touchstart' || t === 'mousedown' || t === 'keydown';
  if (!FTU.eating) { if (!start) return; if (ftuRunning()) { FTU.done = true; return; } if (!FTU.on || FTU.n >= FTU.max) return; FTU.eating = true; FTU.n++; FTU.tapT = performance.now(); }
  try { audio(); } catch (er) {} FTU.eaten++; e.stopImmediatePropagation(); if (e.cancelable && t !== 'keyup') { try { e.preventDefault(); } catch (er) {} }
  if (t === 'pointerup' || t === 'pointercancel' || t === 'touchend' || t === 'touchcancel' || t === 'mouseup' || t === 'keyup' || t === 'click') {
    clearTimeout(FTU.endT); FTU.endT = setTimeout(() => { FTU.eating = false; if (ftuRunning()) FTU.done = true; }, 400); } }
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'click', 'keydown', 'keyup', 'contextmenu'])
  addEventListener(t, ftuEat, { capture: true, passive: false });
/* (1577, his DEV PLACES sandbox came up as BUILD 1417: a cached old page for that exact URL) every in-game navigation goes through navGo: the current build + a
   timestamp ride on the URL, so no cache (browser, home-screen app, edge) can hand back an old page for it */
/* (1611) the LIVE build (version.json, written by each deploy; no-store) -- 0 when it can't be read (offline, a local server) */
function liveBuild() { return fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => (j && +j.build) || 0).catch(() => 0); }
/* (1611, his home-screen app stuck on an old build: iOS RESUMES a home-screen web app's suspended page instead of loading it again, so an old build keeps
   running until iOS evicts it or he force-quits) back in the foreground ON THE TITLE with a newer build live: reload into it. Never mid-game. Perf DEBUG:
   AUTO-UPDATE ON TITLE (santa.autoupd) */
const AUTOUPD = { on: (() => { try { return localStorage.getItem('santa.autoupd') !== '0'; } catch (e) { return true; } })() };
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !AUTOUPD.on) return; liveBuild().then(n => { try { if (n > BUILD && typeof selecting !== 'undefined' && selecting) navGo(location.pathname + location.search); } catch (e) {} }); });
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'AUTO-UPDATE ON TITLE: ' + (AUTOUPD.on ? 'ON (back on the title with a newer build live: reload)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AUTOUPD.on = !AUTOUPD.on; lb(); try { localStorage.setItem('santa.autoupd', AUTOUPD.on ? '1' : '0'); } catch (er) {} }); perfRow('DEBUG', b); }, 0);
/* (2026) RECORD MODE (the hold button: index.html #recbtn): music muted everywhere (10 MUSIC through its own REC gain), every SFX / voice kept, the debug pills hidden
   (html.recmode CSS); carried on every navGo (?rec=1) + sessionStorage. Perf AUDIO: RECORD MODE ON / OFF. Debug: JAX.rec */
const REC = { get on() { return !!window.JAXREC; }, /* LIVE: the boot screen's hold can arm it at any moment of the boot (before this module or after) */ set(v) { window.JAXREC = !!v; try { if (REC.on) sessionStorage.setItem('santa.rec', '1'); else sessionStorage.removeItem('santa.rec'); } catch (e) {} document.documentElement.classList.toggle('recmode', REC.on); REC.apply(); try { if (window.JAXRECUI) window.JAXRECUI(); } catch (e) {} },
  apply() { REC.was = REC.on; try { const m = typeof MUSIC !== 'undefined' ? MUSIC : null; if (!m) return; if (m.recG) m.recG.gain.value = REC.on ? 0 : 1; if (m.el) m.el.muted = REC.on && !m.recG; } catch (e) {} } };
setInterval(() => { if (REC.was !== REC.on) REC.apply(); }, 300);   /* armed from the boot screen after the music started: applied here */
function navGo(url) { try { ldlog('navGo ' + String(url).slice(0, 60)); } catch (e) {} const u = new URL(url, location.href); u.searchParams.set('b', String(BUILD)); if (REC.on) u.searchParams.set('rec', '1'); /* (2026) RECORD MODE carries */ u.searchParams.set('t', String(Date.now() % 1e8)); location.href = u.href; }
document.getElementById('build').textContent = 'BUILD ' + BUILD;

// ---------------------------------------------------------------- renderer / scene
// (frame-rate pass) the CANVAS is not multisampled on phones: with the glow look (the default) the scene is drawn into its own target -- which carries the AA
// setting's MSAA -- and the canvas only ever receives ONE full-screen composite quad, so a 4x canvas was pure cost (its samples stored + resolved every frame).
// Desktop keeps it (the PLAIN look draws straight to the canvas). ?canvasaa=0 / 1 forces it (A/B).
const CANVAS_AA = /[?&]canvasaa=1/.test(location.search) || (!/[?&]canvasaa=0/.test(location.search) && !matchMedia('(pointer: coarse)').matches);
const renderer = new THREE.WebGLRenderer({ antialias: CANVAS_AA, powerPreference: 'high-performance', stencil: true }); // (stencil: the x-ray silhouette, build 127)
/* (Colin, Dec 11: 'undefined is not an object (ue.get(e).currentProgram.isReady)' on the loading screen) three's compileAsync polls every material's program on a timer and throws INSIDE it when a material has none (disposed / swapped mid-poll): the error surfaced on the loader. EVERY caller now goes through this safe version: compile, then poll readiness ourselves, dropping materials with no program, capped at 6 s; it never throws. */
{ const _ca = renderer.compileAsync && renderer.compileAsync.bind(renderer); if (_ca) renderer.compileAsync = async function (sc, cam, target) { let set; try { set = renderer.compile(sc, cam, target); } catch (e) { console.warn('[compileAsync safe] compile', e); return sc; } const P = renderer.properties, t0 = performance.now(); while (set && set.size && performance.now() - t0 < 6000) { await new Promise(r => setTimeout(r, 10)); for (const m of set) { let pr = null; try { pr = P.get(m).currentProgram; } catch (e) {} let ok = true; try { ok = !pr || !pr.isReady || pr.isReady(); } catch (e) { ok = true; } if (ok) set.delete(m); } } return sc; }; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
// (971, his iPhone: "A problem repeatedly occurred" -- iOS killed the tab for MEMORY twice, then Safari gave up) MEMSAFE: (1) a TEXTURE CAP: every texture is
// downscaled at upload to MEMSAFE.cap px (three resizes anything over capabilities.maxTextureSize): 1024 on touch devices, 512 in LOW-MEM, desktop untouched.
// (2) CRASH DETECTION: 'santa.alive' is 'boot' / 'start' while a risky stretch runs and 'ok' once it has run clean (10-15 s) or the page closes normally; a boot
// that finds it NOT ok counts a crash -> LOW-MEM mode (512 px textures, DPR 1.25, the title keeps only her) until a clean 2-minute play clears it.
// Perf LOOK: MEMORY MODE AUTO / LOW / NORMAL (santa.memmode)
/* (1446) LOAD STEP for the black box (12f BB): the play loader names what it is doing (sounds / models / textures / compile / warm ...) -- a death 'loading at 8 s'
   then says which step. LOAD LEAN (perf PERFORMANCE, santa.loadlean): in LOW the play load skips the title stage's compile + warm draws (the stage was compiled and
   DRAWN during the play load) and the SFX warm-up runs after spawn, a few at a time. */
/* (1446, Colin: "before the perf work it got warm but NEVER crashed") MEMORY TRICKS: one master switch for every free-and-rebuild path added since 1413 -- FX IDLE
   RELEASE, SET MERGE, the restore hold, the voice-line freeing, LOAD LEAN. OFF (default) = the pre-1413 behaviour for them. Kept either way (no churn): the
   phone texture caps + phone detection, the cap re-applied on a restore, the pre-warms, the black box, LOW skipping the backdrop GLBs. Perf PERFORMANCE: MEMORY
   TRICKS ON / OFF (santa.memtricks, next load). */
const TRICKS = { on: (() => { try { return localStorage.getItem('santa.memtricks') === '1'; } catch (e) { return false; } })() };
const BBSTEP = { s: '', t: 0 }; function bbStep(n) { BBSTEP.s = n; BBSTEP.t = performance.now(); }
const LOADLEAN = { on: TRICKS.on && (() => { try { return localStorage.getItem('santa.loadlean') !== '0'; } catch (e) { return true; } })() };
const MEMSAFE = (() => { let mode = 'AUTO', crashes = 0, prev = null; try { mode = localStorage.getItem('santa.memmode') || 'AUTO'; prev = localStorage.getItem('santa.alive'); crashes = +(localStorage.getItem('santa.crashes') || 0);
    /* (1571, his 1570 chain: two 'deaths' that were the app going to the BACKGROUND on the title, then killed / closed) a run whose last heartbeat (12f santa.bbhb)
       says HIDDEN is not a crash: logged as bg, no crash count, no LOW-after-crash, no safe mode. Only a foreground death trips them. */
    let bg = false; try { const h = JSON.parse(localStorage.getItem('santa.bbhb') || 'null'); bg = !!(h && h.vis === 'hidden'); } catch (e) {}
    if (prev && prev !== 'ok' && bg) { try { const L = JSON.parse(localStorage.getItem('santa.crashlog') || '[]'); L.push({ b: localStorage.getItem('santa.lastbuild') || '?', st: prev, t: Date.now(), bg: 1 }); localStorage.setItem('santa.crashlog', JSON.stringify(L.slice(-8))); } catch (e) {} prev = 'ok'; }
    if (prev && prev !== 'ok') { crashes++; localStorage.setItem('santa.crashes', String(crashes)); try { const L = JSON.parse(localStorage.getItem('santa.crashlog') || '[]'); L.push({ b: localStorage.getItem('santa.lastbuild') || '?', st: prev, t: Date.now() }); localStorage.setItem('santa.crashlog', JSON.stringify(L.slice(-8))); } catch (e) {} } /* (1118) the CRASH LOG: which build, at which stage (boot / start:story / start:online) the page died */ localStorage.setItem('santa.alive', 'boot'); localStorage.setItem('santa.lastbuild', String(typeof BUILD !== 'undefined' ? BUILD : '?')); } catch (e) {}
  /* (1438) a PHONE, robustly: his iPhone uploaded 1254 px sheets = the cap was 0 = '(pointer: coarse)' said no (Safari's desktop-site mode reports a Mac).
     Touch points / the iOS UA count too. LOW RUNS: a crash or a GPU context loss keeps the next 3 boots in LOW (santa.lowruns), whatever a clean play does. */
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 || /iP(hone|ad|od)/.test(navigator.userAgent);
  let lowRuns = 0; try { lowRuns = +(localStorage.getItem('santa.lowruns') || 0); if (prev && prev !== 'ok') lowRuns = 3; if (lowRuns > 0) localStorage.setItem('santa.lowruns', String(lowRuns - 1)); } catch (e) {}
  /* (1437, his iPhone on 1436: killed in play 45 s in, 200 MB of textures, NOT in LOW; and "it loads, drops me back to START, works the 2nd time" = iOS killing the
     tab at spawn) PHONES DEFAULT TO LOW until the normal mode fits: AUTO on a touch device = LOW. A saved NORMAL is reset ONCE (santa.memv) so his phone gets it;
     choosing NORMAL again in the panel sticks. A crash (or two reloads) = LOW as before, with a 'SAFE MODE after crash' chip. */
  if (touch) { try { if (localStorage.getItem('santa.memv') !== '1437') { localStorage.setItem('santa.memv', '1437'); if (mode === 'NORMAL') { mode = 'AUTO'; localStorage.setItem('santa.memmode', 'AUTO'); } } } catch (e) {} }
  const low = mode === 'LOW' || (mode === 'AUTO' && (crashes > 0 || lowRuns > 0 || touch)), why = mode === 'LOW' ? 'set by hand' : crashes > 0 || lowRuns > 0 ? 'after crash' : touch ? 'phone default' : '';
  return { mode, crashes, prev, touch, low, why, cap: low ? 512 : touch && mode !== 'NORMAL' ? 1024 : 0,
    mark(st) { try { localStorage.setItem('santa.alive', st); } catch (e) {} }, clean() { try { localStorage.setItem('santa.crashes', '0'); } catch (e) {} } }; })();
if (MEMSAFE.cap) renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, MEMSAFE.cap);
/* (1562, his 1553 / 1555 chain: the safe-mode relaunch died at once -- safe mode was only LOW, which a phone boots in anyway) SAFE BOOT: after a crash the boot
   is leaner still -- no title look-path program warm (10 warmTitleAsync; STORY's first frames compile those instead), no hero preloading beyond her (08).
   Perf PERFORMANCE: SAFE BOOT (santa.safeboot: AUTO = after a crash / ON / OFF). */
const SAFEBOOT = { mode: (() => { try { return localStorage.getItem('santa.safeboot') || 'AUTO'; } catch (e) { return 'AUTO'; } })() };
SAFEBOOT.on = SAFEBOOT.mode === 'ON' || (SAFEBOOT.mode === 'AUTO' && (MEMSAFE.why === 'after crash' || MEMSAFE.low)); SAFEBOOT.hard = SAFEBOOT.mode === 'ON' || (SAFEBOOT.mode === 'AUTO' && MEMSAFE.why === 'after crash'); /* (1855) HARD = a real crash / forced: the full lean set. A phone's everyday SAFE (1854 stopgap) lets pieces back on one at a time */ /* (1854 STOPGAP, his phone can't get past the title on 1852: SAFE got him to the loader) phones (LOW) boot SAFE on AUTO every time; OFF in perf PERFORMANCE restores the normal boot */
setTimeout(() => { if (window.JAX) window.JAX.SAFEBOOT = SAFEBOOT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), M = ['AUTO', 'ON', 'OFF'], lb = () => b.textContent = 'SAFE BOOT: ' + SAFEBOOT.mode + (SAFEBOOT.on ? ' (this boot is lean: no title program warm, no hero preload)' : ' (normal boot)') + ' -- reload'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SAFEBOOT.mode = M[(M.indexOf(SAFEBOOT.mode) + 1) % 3]; lb(); try { localStorage.setItem('santa.safeboot', SAFEBOOT.mode); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (Colin, Dec 7: "it loads, shows it's about to start, then it resets" -- iOS killing the tab at the menu -> game handoff) UPLOAD & RELEASE: the cap above
// shrinks what goes to the GPU, but three kept every texture's ORIGINAL decoded bitmap on the CPU -- a 2048 hero / prop map = 16 MB of pixels held for a 4 MB
// GPU copy. After a texture's first upload (three's onUpdate), its source bitmap over the cap is replaced by a copy AT the cap (what the GPU already has: a
// later re-upload gives the same picture) and the original bitmap is closed. Phones only (MEMSAFE.cap). Perf PERFORMANCE: RELEASE TEXTURE BITMAPS.
const MEMREL = { on: (() => { try { return localStorage.getItem('santa.memrel') !== '0'; } catch (e) { return true; } })(), n: 0, saved: 0, cv: 0 };
// (orchestrator, Dec 7: iOS also caps TOTAL CANVAS memory -- over it a canvas silently draws nothing) so the kept copy is an ImageBitmap at the cap
// size (bitmaps are not canvas memory), never a canvas: a big decoded <img>/bitmap AND 07 texCap's 1K canvas are both swapped for it, the canvas
// is zeroed (its backing store freed) and the old bitmap closed. Async + after the upload, so nothing waits on it; the GPU copy is untouched.
// A re-upload later (dispose / needsUpdate) reads the bitmap: same pixels, flipY baked in (imageOrientation) so the texture's flipY goes false.
function memRelease(t) { if (t && t.isCompressedTexture) return; if (!MEMREL.on || !MEMSAFE.cap || !t || !t.userData || t.userData.memRel || t.userData.noRel || !t.userData.relOK) return;   /* (1263) OPT-IN: only textures 07 marks relOK -- the material maps of static city / prop GLBs; never sprite sheets, FX, UI, heroes */   /* noRel: hero / character maps are never touched (07, build after 1258) */ const im = t.image, cap = MEMSAFE.cap;
  if (t.flipY) return; /* (1300) never a flipY texture (see bmpShrinkTex) */ const isBmp = typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap, isImg = typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement,
    isCv = typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement && im.dataset && im.dataset.texcap; if (!(isBmp || isImg || isCv) || typeof createImageBitmap !== 'function') return;
  const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight; if (!w || !h || (!isCv && !(Math.max(w, h) > cap))) return;
  const k = Math.min(1, cap / Math.max(w, h)), rw = Math.max(1, Math.round(w * k)), rh = Math.max(1, Math.round(h * k)); t.userData.memRel = 1;
  createImageBitmap(im, { resizeWidth: rw, resizeHeight: rh, resizeQuality: 'high', premultiplyAlpha: 'none', imageOrientation: t.flipY ? 'flipY' : 'none' }).then(bm => {
    if (t.image !== im) { bm.close(); return; } if (bm.width > rw) { bm.close(); return; } /* resize ignored: keep what we had */
    t.image = bm; if (t.source) t.source.data = bm; t.flipY = false; MEMREL.n++; MEMREL.saved += isCv ? w * h * 4 : (w * h - rw * rh) * 4; if (isCv) MEMREL.cv++;
    /* (1258 black heroes) NEVER close() the old bitmap or zero the canvas: GLTFLoader hands the SAME decoded bitmap to several textures, and one not yet uploaded
      (or re-uploaded) would read dead pixels = a black map. Dropping our reference is enough: the GC frees them once nothing else holds them. */ }).catch(() => {}); }
{ const D = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'onUpdate'); if (!D || D.configurable !== false) Object.defineProperty(THREE.Texture.prototype, 'onUpdate', { configurable: true,
    get() { const own = this._onUpd; return own ? function (t) { try { own.call(this, t); } finally { memRelease(t); } } : memRelease; }, set(v) { this._onUpd = v; } }); }
if (MEMSAFE.low) renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
/* (1466, his 1462 crash readout: 'res 1.75' in LOW -- the RES setting (1.75 / 1.25 / 1) and the auto resolution set the pixel ratio past LOW's 1.25; at 1.75 every
   full-screen target (the look's MSAA scene target, bloom) is ~2x the pixels, re-made at each turn of the phone) in LOW every pixel ratio is clamped to 1.25 */
{ const spr = renderer.setPixelRatio.bind(renderer); renderer.setPixelRatio = r => spr(MEMSAFE.low ? Math.min(r, 1.25) : r); }
/* (1430, his 2nd "A problem repeatedly occurred" on 1429 -- maybe on the title / select) the TITLE + SELECT are watched too: the mark stays 'title' while she is
   on them (was 'ok' 15 s after boot: a death while browsing heroes never fell back to LOW). Hidden tab = 'ok' (iOS evicting a background tab is not our crash);
   shown again on the title = 'title' again. In play the START watch (08) takes over. */
setTimeout(() => { try { if (localStorage.getItem('santa.alive') === 'boot') MEMSAFE.mark('title'); } catch (e) {} }, 15000);
document.addEventListener('visibilitychange', () => { try { const a = localStorage.getItem('santa.alive'); if (document.hidden) { if (a === 'title' || a === 'boot') { MEMSAFE.hidT = a; MEMSAFE.mark('ok'); } }
  else if (MEMSAFE.hidT && a === 'ok' && typeof selecting !== 'undefined' && selecting) { MEMSAFE.mark(MEMSAFE.hidT); MEMSAFE.hidT = null; } } catch (e) {} });
addEventListener('pagehide', () => MEMSAFE.mark('ok')); /* a normal close / reload is not a crash (a killed tab never fires this) */
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
// WHO MADE IT (12f 'draws max' labels): every object added straight to the scene is stamped with the function that added it (its caller, from the stack)
{ const add0 = scene.add; scene.add = function (...o) { let by = ''; if (o.every(x => !x || !x.isObject3D || x.userData._by !== undefined)) return add0.apply(this, o); try { const L = new Error().stack.split('\n'); for (let i = 2; i < Math.min(L.length, 7); i++) { const m = /at (?:Object\.|Function\.)?([\w$.]+) /.exec(L[i]) || /^([\w$]+)@/.exec(L[i]); if (m && !/^(add|Object3D|Scene|scene\.add)$/.test(m[1])) { by = m[1]; break; } } if (!by) { const m = /:(\d+):\d+\)?$/.exec(L[2] || ''); if (m) by = 'L' + m[1]; } } catch (e) {}
    for (const x of o) if (x && x.isObject3D && !x.userData._by) x.userData._by = by; return add0.apply(this, o); }; }
// NEW OBJECTS (frame-rate pass, his: "you get the jetpack... there's a hitch"): every object added anywhere is noted here, so the frame it is first drawn
// the material patches (look / GI / enemy hit / accent) are applied to it FIRST (10 lookRender, newObjPatch) -- each material then compiles once with its
// final shader, instead of once bare and again for every patch the half-second sweeps add later (2-3 compiles = 2-3 hitches per new thing)
const NEWOBJ = []; { const add0 = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...o) { const r = add0.apply(this, o); for (const c of o) if (c && c.isObject3D && NEWOBJ.length < 20000) NEWOBJ.push(c); return r; }; }
scene.background = new THREE.Color(0xc8dcf8);
scene.fog = new THREE.Fog(0xbcd4ec, 45, 110); // CREAMY's aerial blue
// (build 711, his frame avoid_flat_horizon_b707: "the street ends in a FLAT grey-purple fog WALL at eye level... buildings cut off by it, nothing rising
// behind it") HEIGHT FOG: the distance fog is FULL near the ground and THINS with world height (HFOG.y0 -> y1, down to 1 - k), so the tops of far
// towers read through and the street's end grades into the sky instead of a flat band. Every built-in fog user (and 03's puffs) gets it from the
// chunks: the world height comes from the view matrix (mvPosition, no extra attribute). 10_update's FOG CULL only drops a shard whose TOP is fogged out.
const HFOG = { y0: 9, y1: 75, k: .62 };
THREE.ShaderChunk.fog_pars_vertex = THREE.ShaderChunk.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying float vFogY;');
THREE.ShaderChunk.fog_vertex = THREE.ShaderChunk.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFogY = dot(viewMatrix[1].xyz, mvPosition.xyz - viewMatrix[3].xyz);');
THREE.ShaderChunk.fog_pars_fragment = THREE.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying float vFogY;');
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', `fogFactor *= 1.0 - ${HFOG.k.toFixed(2)} * smoothstep(${HFOG.y0.toFixed(1)}, ${HFOG.y1.toFixed(1)}, vFogY);
	gl_FragColor.rgb = mix(`);
// WEATHER (10b_weather): shared early so the fog, the ground / street shaders and the clouds can read it. fogK thickens the fog, dark = the storm's
// gloom, flash = a lightning flash (0..1); WETU: uWet (ground sheen), uStorm, uFlash for the shaders. tick is set by 10b.
const WX = { fogK: 1, dark: 0, flash: 0, fc: new THREE.Color(.72, .68, 1), tick: null }, WETU = { uWet: { value: 0 }, uStorm: { value: 0 }, uFlash: { value: 0 } };
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 700); /* (build 221, his: "there used to be another mountain behind the bluffs and it's not there anymore"): far was 300 -- the back peaks stand at 262-268 m and trail the camera, so they were CUT by the far plane (and the sky's rings / monoliths at ~145-200 m x their spread). 700 holds everything in the sky */

const hemi = new THREE.HemisphereLight(0xb4cbff, 0x7d8aa0, .9); scene.add(hemi); // Korajin CREAMY shade: cool sky + ground, so shade is never grey or brown
const fill = new THREE.DirectionalLight(0x9fc0ff, .55); scene.add(fill, fill.target); // the cool fill, from opposite the sun
// IMAGE-BASED LIGHT: a painted sky gradient (warm horizon, blue zenith, warm ground bounce) prefiltered into an environment map,
// so every PBR surface gets soft coloured light from all sides instead of one sun + flat fill.
{
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(10, 32, 16);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vP; void main(){ float y = vP.y;
      vec3 zen = vec3(.32,.55,.95), hor = vec3(1.0,.86,.68), gnd = vec3(.42,.36,.28);
      vec3 c = y > 0. ? mix(hor, zen, pow(y, .55)) : mix(hor * .8, gnd, pow(-y, .45));
      c += vec3(1.,.85,.6) * 2.5 * pow(max(0., dot(vP, normalize(vec3(-.5,.6,-.35)))), 24.); // the sun
      gl_FragColor = vec4(c, 1.); }` });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(envScene, .02).texture; scene.environmentIntensity = .75;
  pm.dispose();
}
// THE SELECT STAGE: a three-point light on him (warm key, cool rim from behind, soft fill), the world pulled back into haze
const selKey = new THREE.DirectionalLight(0xffe2c0, 0), selRim = new THREE.DirectionalLight(0x9fd0ff, 0), selFill = new THREE.DirectionalLight(0xffc9a0, 0);
scene.add(selKey, selKey.target, selRim, selRim.target, selFill, selFill.target);
let selK = 1;
function selLights(on, dt) {
  selK = damp(selK, on ? 1 : 0, 4, dt);
  const P = player, t = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z);
  selKey.position.set(P.pos.x - 2.5, P.pos.y + 3.5, P.pos.z + 4); selKey.intensity = 2.4 * selK;
  selRim.position.set(P.pos.x + 2, P.pos.y + 2.8, P.pos.z - 3.5); selRim.intensity = 3.2 * selK;
  selFill.position.set(P.pos.x + 3.5, P.pos.y + .8, P.pos.z + 2.5); selFill.intensity = .8 * selK;
  for (const L of [selKey, selRim, selFill]) L.target.position.copy(t);
  const fn = CAM.fogNear || 45, ff = CAM.fogFar || 110;
  scene.fog.near = (fn - (fn - 8) * selK) * WX.fogK; scene.fog.far = (ff - (ff - 30) * selK) * (.5 + .5 * WX.fogK);   /* (weather) rain pulls the fog in */
  renderer.toneMappingExposure = 1.0 + .1 * selK;
}
const sun = new THREE.DirectionalLight(0xffdcae, 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); setTimeout(() => { if (MEMSAFE.cap && PHLOW.sh) sun.shadow.mapSize.set(1024, 1024); }, 0);   /* (1276) PHONE SHADOW 1024: the sun's 2048 map was 21 MB, the biggest single texture left */
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// THE SKY: Korajin's painted sunset panorama (images/sky_sunset.webp = korajin images/hdri_game.webp) is the background AND the image
// light (prefiltered). Its painted sun sits at u .272 / ~18 deg up (Korajin's RWSKY.DAY), so the sun light comes from there.
/* SKY PANO switch (his, Dec 1: "try this HDRI" -- the pink-moon machine sky; the old sunset one stays on the switch). Picked + turned from the
   perf panel (SKY / SKY TURN), remembered per phone. */
const SKYS = { 'SNOW NIGHT': './images/sky_snownight.webp', 'NEBULA MOON': './images/sky_nebula.webp', 'RUINS': './images/sky_ruins.webp', 'PINK MOON': './images/sky_pinkmoon.webp', SUNSET: './images/sky_sunset.webp' }; /* (build 320) his second pano: the floating ruins + waterfalls + pink moon -- the new default */
const SKYPICK = (() => { try { const k = localStorage.getItem('santa.skypick2'); return SKYS[k] ? k : 'SNOW NIGHT'; } catch (e) { return 'SNOW NIGHT'; } /* (SANTA b147, lane C) SNOW NIGHT: his NEBULA MOON repainted as a cold winter night (same layout, so his -135 turn holds) */ /* (build 321, his: 'actually, this is probably the one we want') a new key so every phone starts on it */ })();
const SKYTURN = (() => { try { const v = parseFloat(localStorage.getItem('santa.skyturn')); return isFinite(v) ? v : (SKYPICK === 'NEBULA MOON' || SKYPICK === 'SNOW NIGHT' ? -135 * Math.PI / 180 : null); } catch (e) { return null; } })(); /* (build 340, his standard: NEBULA MOON turned -135 deg) */
const SKY = { file: SKYS[SKYPICK], env: .65, u: .272, el: 18 * Math.PI / 180, turn: -2.35 }; // (build 199, his: "rotate the sky so the planet is ahead"): the painted sky, its light, the sun and the sky rings all turn by `turn` about Y
// ---------------------------------------------------------------- TIME OF DAY: DAY / EVENING / NIGHT (the pill top right), eased between.
// Palettes after Korajin's NIGHT.pal (dusk sun / fog / hemi, the night's cold moon, blue hemi, deep fog, lowered exposure and env). At NIGHT
// Korajin's sky dome (nightsky.js: stars, Milky Way, shooting stars, the veiled moon, the aurora) fades in over the painted sky, the sun becomes
// the MOON (lit from the drawn moon), and the night lights come up: lamp posts, burning barrels, the light on the gun, the golems' eyes.
// (build 198, his: "the giant moon, the faded subtle colours -- add DREAM and make it the default"): DREAM holds the day / night blend halfway
// (TIME.dream = how far toward night) -- the painted day sky + its planet, faded and pastel, with the night's stars, glow and neon half in
const TIME = { mode: 'DREAM', dream: .55, e: 0, f: 0, sunOff: new THREE.Vector3(), order: ['DAY', 'EVENING', 'NIGHT', 'DREAM'],
  P: { DAY:     { sun: 0xffdcae, sunI: 2.3, sky: 0xb4cbff, gnd: 0x7d8aa0, hemiI: .9, fog: 0xbcd4ec, fillI: .55, env: .65, exp: 1.0 },
       EVENING: { sun: 0xff8a4a, sunI: 1.7, sky: 0xd08a9a, gnd: 0x7a6478, hemiI: .78, fog: 0xc08a8a, fillI: .45, env: .5, exp: .95 },
       NIGHT:   { sun: 0x9cb6ff, sunI: .75, sky: 0x4a62b0, gnd: 0x1a2440, hemiI: .42, fog: 0x101a30, fillI: .12, env: .2, exp: .82 } } };
try { const v = localStorage.getItem('santa.time2'); if (TIME.order.includes(v)) TIME.mode = v; } catch (e) {} // (build 198: a new key, so DREAM is everyone's default once)
const nightG = new THREE.Group(); nightSkyBuild(nightG); nightG.scale.setScalar(.6); /* (build 706) .34 -> .6: the dome (r 700 x s) must sit BEHIND the HORIZON ranges (to ~400 m) or its stars paint over the peaks; centred on the camera, so every star, the moon + the aurora keep their angles */ nightG.visible = false; scene.add(nightG);
// THE OTHER REALITY in the sky (his: "big weird alternate-reality things in the sky... tubes, glowing things, very cyberpunk"): two vast tilted
// rings of light, a slow vertical tube of energy, and black monolith cubes with neon edges drifting high up. Additive, unfogged, inside the dome.
const SKYX = [];
{
  const neon = (c, o = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(170, 2.2, 8, 160), neon(0xff3ad0, .75)); r1.position.set(-120, 260, -420); r1.rotation.set(1.1, .4, .2);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(110, 1.4, 8, 140), neon(0x35fff0, .7)); r2.position.set(260, 330, -300); r2.rotation.set(.5, -.7, .9);
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(60, 6, 10, 90), neon(0x8a46ff, .35)); r3.position.set(-320, 200, 210); r3.rotation.set(1.4, 0, .6);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 900, 24, 1, true), neon(0x3affc8, .22)); tube.position.set(380, 300, 120);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 900, 12, 1, true), neon(0xd8fff6, .6)); core.position.copy(tube.position);
  for (const m of [r1, r2, r3, tube, core]) { m.frustumCulled = false; m.renderOrder = -2; nightG.add(m); SKYX.push(m); }
  for (let i = 0; i < 6; i++) { // monoliths: dark cubes with neon edges
    const sz = 18 + Math.random() * 30, g = new THREE.BoxGeometry(sz, sz * 1.6, sz);
    const box = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x05060c, fog: false, transparent: true, opacity: 0 })); box.userData.mono = 1; /* (build 221) fades in with the night (was full black even in DREAM) */
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: new THREE.Color(i % 2 ? 0xff3ad0 : 0x35fff0).multiplyScalar(2), fog: false }));
    box.add(edge); const a = i / 6 * Math.PI * 2 + .3; box.position.set(Math.cos(a) * 420, 230 + Math.random() * 140, Math.sin(a) * 420);
    box.rotation.set(Math.random(), Math.random() * 6, Math.random()); box.userData.spin = (Math.random() - .5) * .05; box.frustumCulled = false; nightG.add(box); SKYX.push(box);
  }
}
const NSU = NIGHTSKY.U, AUG = NIGHTSKY.AU.uGain.value;
/* (build 324, his: "favour the daytime look of everything ASIDE FROM THE SKY... the glowing night sky: stars, the moon, the aurora"): over HIS PANORAMAS the
   night dome no longer paints its own opaque sky -- it ADDS its stars / Milky Way / meteors / aurora on top, dims the pano toward the night zenith
   (premultiplied blend: one draw), drops its own moon (the pano has one) and its black monoliths. SUNSET keeps the old dome. SKYFOG: the fog / haze /
   horizon per sky and time [DAY, EVENING, NIGHT], sampled from the pano's horizon band, so the city and the far mountains melt into it */
const SKYADD = SKYPICK !== 'SUNSET';
const SKYFOG = { 'SNOW NIGHT': [0x7a82bc, 0x6a6aa4, 0x1a2044], 'NEBULA MOON': [0x9a88c8, 0x8a66ae, 0x2a1f4a], 'RUINS': [0x8e94c4, 0x7e7aac, 0x1e2244], 'PINK MOON': [0x8a6a96, 0x7a4a72, 0x24142a] };
if (SKYADD) { NSU.uAdd.value = 1; NSU.uNoMoon.value = 1; const dm = NIGHTSKY.dome.material; dm.blending = THREE.CustomBlending; dm.blendSrc = THREE.OneFactor; dm.blendDst = THREE.OneMinusSrcAlphaFactor; dm.needsUpdate = true; }
if (SKYFOG[SKYPICK]) ['DAY', 'EVENING', 'NIGHT'].forEach((k, i) => { TIME.P[k].fog = SKYFOG[SKYPICK][i]; });
const MOON_OFF = new THREE.Vector3(...NIGHTSKY.moon.dir).normalize(); MOON_OFF.y = Math.max(MOON_OFF.y, .5); MOON_OFF.normalize().multiplyScalar(45); // raised so shadows stay sane
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function timeMix(k, out) { const D = TIME.P.DAY, E = TIME.P.EVENING, N = TIME.P.NIGHT;
  if (typeof D[k] === 'number' && D[k] > 1000) { out.setHex(D[k]).lerp(_c2.setHex(E[k]), TIME.e).lerp(_c1.setHex(N[k]), TIME.f); return out; }
  return (D[k] + (E[k] - D[k]) * TIME.e) * (1 - TIME.f) + N[k] * TIME.f; }
// ---------------------------------------------------------------- THE FAR MOUNTAINS (Korajin's rule: 2+ layers of big far mountains in every
// scene, unreachable, with mist at their feet, composed with the sky). Two rings of ridgeline around the camera (inside the far plane), shaded by
// height (dark peaks, bases melting into the haze) and tinted by the time of day; a band of mist at their feet.
// (build 431, his: "those OLD MOUNTAINS don't fit the game anymore") the BACKDROP switch (perf panel, remembered): CYBER (default: towers, the ring,
// floating structures -- 00c_backdrop) or MOUNTAINS (the far ridges + the mesa GLBs below). The off set is not even loaded.
// (build 706) + HORIZON (the default): his mountains made COLOSSAL in three ranges round the whole horizon (00_core MTN.hrows), mist at their feet, with
// the CYBER backdrop's far spires + the giant ring between the ranges and its near bluffs (00c). BACKDROPS: the switch's cycle.
const BACKDROPS = ['HORIZON', 'CYBER', 'MOUNTAINS'];
/* (1262, his: "some of the background mountains have been decimated ... you can see triangles doing weird artifacts. I kind of don't intend to have those mountains
   in the background ... I was envisioning the big background skyline being more BLACK, OMINOUS CYBERPUNK: buildings, towers, generators, creatures, robotic
   structures") the SKYLINE switch (perf LOOK, reloads): CYBER (default) = BACKDROP 'SKYLINE' -- the black layered skyline (00c, SKL) + the ring layer + the squid
   brought into view; no mountains / bluffs are even loaded. MOUNTAINS = the old backdrops (the BACKDROP cycle below: HORIZON / CYBER / MOUNTAINS) */
const SKYLINE = (() => { try { return localStorage.getItem('santa.skyline') === 'MOUNTAINS' ? 'MOUNTAINS' : 'CYBER'; } catch (e) { return 'CYBER'; } })();
const BACKDROP = SKYLINE === 'CYBER' ? 'SKYLINE' : (() => { try { const v = localStorage.getItem('santa.backdrop2'); return BACKDROPS.includes(v) ? v : 'HORIZON'; } catch (e) { return 'HORIZON'; } })();
if (BACKDROP === 'SKYLINE') nightG.scale.setScalar(.93);   /* (horizon breakers, 00c HZN) under SKYLINE the far ridges stand to ~615 m: the night dome (r ~650) behind them, inside the 700 m far plane, or its stars paint over them */
const FAR = { layers: [{ r: 288, h: 44, col: [0x7d8fb0, 0x8a6a88, 0x101830], k: .55 }, { r: 296, h: 70, col: [0x9fb0cc, 0xa07a98, 0x182444], k: .35 }] }; // (build 178) pushed back: the far wash behind his mountains
const farG = new THREE.Group(); scene.add(farG);
const farMats = [];
{
  const ridge = (a, seed) => { let v = 0, amp = 1, fq = 1; for (let o = 0; o < 4; o++) { v += amp * (Math.sin(a * fq * 3 + seed * (o + 1)) * .5 + Math.sin(a * fq * 7.3 + seed * 2.1 * (o + 1)) * .5); amp *= .5; fq *= 2.1; } return .45 + v * .4; };
  FAR.layers.forEach((L, li) => {
    const n = 220, pos = [], idx = [], ht = [];
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, h = Math.max(.12, ridge(a, 1.7 + li * 3.3)) * L.h, x = Math.sin(a) * L.r, z = Math.cos(a) * L.r;
      pos.push(x, -8, z, x, h, z); ht.push(0, 1); if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(ht, 1)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true,
      uniforms: { uCol: { value: new THREE.Color(L.col[0]) }, uFog: { value: new THREE.Color() }, uK: { value: L.k } },
      vertexShader: 'attribute float aH; varying float vH; void main() { vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uCol, uFog; uniform float uK; varying float vH; void main() { vec3 c = mix(uFog, uCol, mix(uK * .35, uK + .25, smoothstep(.0, 1.0, vH))); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}' });
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -1 - li; mesh.frustumCulled = false; mesh.visible = BACKDROP === 'MOUNTAINS'; farG.add(mesh); farMats.push([m, L]);
  });
  // the MIST at their feet: a soft band, brightest at the base
  const mist = new THREE.Mesh(new THREE.CylinderGeometry(165, 165, 16, 96, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uFog: { value: new THREE.Color() } }, vertexShader: 'varying float vY; void main() { vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uFog; varying float vY; void main() { gl_FragColor = vec4(uFog, (1.0 - smoothstep(.0, 1.0, vY)) * .8);\n#include <colorspace_fragment>\n}' }));
  mist.position.y = 2; mist.renderOrder = -1; farG.add(mist); farMats.push([mist.material, null]);
}
// HIS KORAJIN MOUNTAINS (build 178, his: "that mountain in the background and the cliff bluffs -- borrow them from the sky meadow; depth layers,
// parallax, mist"): his Sky Meadow mountain kit (models/environment/mountains: peak_ridge_A / B, cliff_mesa_A) laid in THREE DEPTHS round the
// camera, inside the far plane: BLUFFS (cliffs + mesas, darkest, least haze), RIDGES, then the HERO PEAK framed straight ahead of the start.
// Each layer: its own aerial perspective (hazes toward the fog colour, more at the feet), a moonlit form term, tinted for day / evening / night;
// a MIST band at each layer's feet. PARALLAX: each layer trails the camera at its own rate (the near bluffs lag most), so walking slides them
// against each other; standing still they settle. ~12 draws.
const MTN = { file: 'models/environment/mountains/', par: [.08, .045, .02, .11], parMax: [26, 16, 8, 30], near: [135, 170, 205, 80],
  rows: [ // [file, node, bearing (rad, 0 = +Z ahead of the start), distance, height, yaw, layer]
    ['peak_ridge_A', 'mtn_peak_A', 0, 268, 175, 0, 2],
    ['peak_ridge_B', 'mtn_peak_B', 2.4, 262, 150, .6, 2], ['peak_ridge_B', 'mtn_peak_B', -2.2, 266, 140, -.8, 2],
    ['peak_ridge_A', 'mtn_ridge_A', -.55, 228, 95, .3, 1], ['peak_ridge_B', 'mtn_ridge_B', .6, 232, 105, -.3, 1], ['peak_ridge_A', 'mtn_ridge_A', 1.5, 226, 90, 1.2, 1],
    ['peak_ridge_B', 'mtn_ridge_B', 3.0, 230, 100, 2.4, 1], ['peak_ridge_A', 'mtn_ridge_A', -1.6, 224, 92, -1, 1],
    ['cliff_mesa_A', 'mtn_cliff_A', -.32, 178, 62, .25, 0], ['cliff_mesa_A', 'mtn_cliff_A', .34, 184, 66, -.25, 0], ['cliff_mesa_A', 'mtn_mesa_A', -1.05, 172, 48, .5, 0],
    ['cliff_mesa_A', 'mtn_mesa_A', 1.1, 176, 52, -.4, 0], ['cliff_mesa_A', 'mtn_cliff_A', 2.0, 180, 58, 1.6, 0], ['cliff_mesa_A', 'mtn_mesa_A', -2.6, 174, 50, -2.2, 0] ],
  layers: [{ haze: .28, tint: [.62, .6, .7] }, { haze: .5, tint: [.58, .62, .76] }, { haze: .66, tint: [.6, .66, .8] }, { haze: .1, tint: [.56, .54, .66] }], y0: -14,
  // (build 706, his Korajin horizon: "so much of the screen is made up of that stuff, figuring out how to build the horizon line is crucial") HORIZON:
  // the same kit, COLOSSAL, all the way round -- a near range of dark sharp cliffs (~190 m, 75-100 m tall), a mid range of ridges (~250 m, 150-190 m),
  // a far range of hazy peaks (~320 m, 240-290 m) -- merged per range + model (5 draws), parallax as MOUNTAINS, mist at the feet
  hnear: [138, 195, 245, 78],   /* (build 718, his camera stays: the near + medium ranges come CLOSER and TALLER so they rise higher in the default frame) */ hrows: (() => { const r = [], J = i => Math.sin(i * 12.9898) * .5;
    // (build 712, his: "some shorter MEDIUM ones, also unreachable, that break up the line") the MEDIUM range (layer 3): mesas + cliffs at ~105-135 m, 28-58 m
    // tall at irregular heights + gaps, overlapping -- just past the loaded city; its tops break the fog line the tall ranges sit behind
    for (let i = 0; i < 11; i++) { const b = i / 11 * 6.283 + .35 + J(i + 23) * .3; if (Math.abs(Math.sin(b * 2)) < .12) continue;   /* (keep the four avenue axes open: the far peaks end them) */
      r.push(['cliff_mesa_A', i % 3 ? 'mtn_mesa_A' : 'mtn_cliff_A', b, 100 + J(i + 29) * 14, 55 + J(i + 31) * 40, i * 1.3, 3]); }
    for (let i = 0; i < 9; i++) r.push(['cliff_mesa_A', i & 1 ? 'mtn_mesa_A' : 'mtn_cliff_A', i / 9 * 6.283 + .2 + J(i) * .25, 165 + J(i + 3) * 10, 105 + J(i + 7) * 40, i * 1.7, 0]);
    for (let i = 0; i < 8; i++) r.push([i & 1 ? 'peak_ridge_B' : 'peak_ridge_A', i & 1 ? 'mtn_ridge_B' : 'mtn_ridge_A', i / 8 * 6.283 + .55 + J(i + 11) * .2, 250 + J(i + 5) * 12, 170 + J(i + 2) * 40, i * 2.3, 1]);
    for (let i = 0; i < 8; i++) r.push([i & 1 ? 'peak_ridge_B' : 'peak_ridge_A', i & 1 ? 'mtn_peak_B' : 'mtn_peak_A', i / 8 * 6.283 + (i & 1 ? J(i + 17) * .2 : .05), 322 + J(i + 9) * 10, (i & 1 ? 240 : 290) + J(i + 4) * 30, i * 2.9, 2]);   /* (build 711) the even ones stand on the four AVENUE axes: each long street ends on a peak */
    return r; })() };
const mtnL = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }), MTNU = { uFog: { value: new THREE.Color() }, uNight: { value: 0 }, uEve: { value: 0 } };
function mtnMat(map, L) { return new THREE.ShaderMaterial({ fog: false, uniforms: { ...MTNU, uMap: { value: map }, uHaze: { value: L.haze }, uFeet: { value: .45 }, uTint: { value: new THREE.Color(...L.tint) }, uY0: { value: MTN.y0 }, uH: { value: 100 } },
  vertexShader: 'varying vec2 vU; varying vec3 vN; varying float vY; void main() { vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog, uTint; uniform float uHaze, uFeet, uNight, uEve, uY0, uH; varying vec2 vU; varying vec3 vN; varying float vY;
    void main() { vec3 t = texture2D(uMap, vU).rgb; vec3 L = normalize(vec3(-.4, .55, -.6)); float lam = .45 + .55 * max(dot(normalize(vN), L), 0.);
      vec3 day = t * uTint * 1.25 * lam, night = t * vec3(.16, .2, .38) * (.55 + .7 * lam), eve = t * vec3(.85, .5, .6) * lam;
      vec3 c = mix(mix(day, eve, uEve), night, uNight);
      float h = clamp((vY - uY0) / uH, 0., 1.), hz = clamp(uHaze + (1. - h) * uFeet, 0., .94);
      c = mix(c, uFog, hz); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` }); }
// (build 706) a colossal far mountain needs no 9k-tri detail: VERTEX CLUSTERING -- every corner snaps to a grid of cell m, a triangle whose corners
// meet is dropped, the facets re-lit flat (at 190-320 m, 2.5-6 m cells read as the same silhouette); ~70-85 % fewer tris
/* CLIFF DETAIL (frame-rate pass, his versus match heating the phone): the HORIZON ranges were ~67k tris in every view (6 merged meshes). LIGHT (default) clusters
   the far ranges on bigger cells (near cliffs 3 -> 4 m, ridges 5 -> 9, peaks 7 -> 14) and keeps the MEDIUM range (the closest, ~100-135 m) at its 2.5 m -- coarser
   there flattened the near cliff face: 67k -> 42k tris, same silhouettes; FULL = the cells as before. Read at load. Perf PERFORMANCE: CLIFF DETAIL (santa.cliffs) */
const MTNCELL = { full: [3, 5, 7, 2.5], light: [4, 9, 14, 2.5] }, MTNDET = (() => { try { return localStorage.getItem('santa.cliffs') === 'full' ? 'full' : 'light'; } catch (e) { return 'light'; } })();
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); let want = MTNDET; const lb = () => b.textContent = 'CLIFF DETAIL: ' + (want === 'light' ? 'LIGHT (far ranges coarser, 67k -> 42k tris)' : 'FULL') + (want !== MTNDET ? ' (reload to apply)' : ''); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); want = want === 'light' ? 'full' : 'light'; lb(); try { localStorage.setItem('santa.cliffs', want); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function mtnSimplify(g, cell) { const P = g.attributes.position.array, U = g.attributes.uv ? g.attributes.uv.array : null, op = [], ou = [], s = v => Math.round(v / cell) * cell;
  for (let t = 0; t < P.length; t += 9) { const q = []; for (let k = 0; k < 9; k++) q.push(s(P[t + k]));
    if ((q[0] === q[3] && q[1] === q[4] && q[2] === q[5]) || (q[0] === q[6] && q[1] === q[7] && q[2] === q[8]) || (q[3] === q[6] && q[4] === q[7] && q[5] === q[8])) continue;
    op.push(...q); if (U) { const u = t / 9 * 6; ou.push(U[u], U[u + 1], U[u + 2], U[u + 3], U[u + 4], U[u + 5]); } }
  // (build 712, his: "they look like boxes, not organic peaks") SMOOTH normals: every corner sharing a snapped point shares one area-weighted normal
  const acc = new Map(), on = new Float32Array(op.length);
  for (let t = 0; t < op.length; t += 9) { const ax = op[t + 3] - op[t], ay = op[t + 4] - op[t + 1], az = op[t + 5] - op[t + 2], bx = op[t + 6] - op[t], by = op[t + 7] - op[t + 1], bz = op[t + 8] - op[t + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    for (let k = 0; k < 9; k += 3) { const K = op[t + k] + ',' + op[t + k + 1] + ',' + op[t + k + 2], a = acc.get(K); if (a) { a[0] += nx; a[1] += ny; a[2] += nz; } else acc.set(K, [nx, ny, nz]); } }
  for (let v = 0; v < op.length; v += 3) { const a = acc.get(op[v] + ',' + op[v + 1] + ',' + op[v + 2]), l = Math.hypot(a[0], a[1], a[2]) || 1; on[v] = a[0] / l; on[v + 1] = a[1] / l; on[v + 2] = a[2] / l; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); if (U) o.setAttribute('uv', new THREE.Float32BufferAttribute(ou, 2)); o.setAttribute('normal', new THREE.BufferAttribute(on, 3)); return o; }
setTimeout(() => { if (BACKDROP !== 'MOUNTAINS' && BACKDROP !== 'HORIZON') return; const HZ = BACKDROP === 'HORIZON', ROWS = HZ ? MTN.hrows : MTN.rows, NEAR = HZ ? MTN.hnear : MTN.near, merge = {}; const files = {}; for (const r of ROWS) files[r[0]] = 1; // (after the module has run: gltfLoader is declared in a later part)
  for (const f in files) gltfLoader.load(MTN.file + f + '.glb?v=' + BUILD, g => { g.scene.updateMatrixWorld(true);
    for (const [ff, node, bear, dist, ht, yaw, li] of ROWS) { if (ff !== f) continue; const src = g.scene.getObjectByName(node); if (!src) continue; let mesh = null; src.traverse(o => { if (!mesh && o.isMesh) mesh = o; }); if (!mesh) continue;
      const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); geo.computeBoundingBox(); const bb = geo.boundingBox, sz = bb.getSize(new THREE.Vector3());
      /* (build 195, his: "the background is encroaching, cutting off the scene"): scaled by height alone the ridges / peaks came out 300-400 m wide, so
         their near edges reached ~70 m from her -- inside the city. Now the WIDTH is capped so no part comes nearer than MTN.near[layer]; height kept */
      const k = ht / sz.y, kxz = Math.min(k, 2 * Math.max(20, dist - NEAR[li]) / Math.max(sz.x, sz.z)); geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(kxz, k, kxz); geo.computeVertexNormals();
      const mat = mtnMat(mesh.material.map, MTN.layers[li]); mat.uniforms.uH.value = ht + 14;
      if (HZ) { /* one mesh per range + model: bake the placement into the geometry and merge */ geo.rotateY(yaw + bear + Math.PI); geo.translate(Math.sin(bear) * dist, MTN.y0, Math.cos(bear) * dist);
        for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a); const g2 = mtnSimplify(geo.index ? geo.toNonIndexed() : geo, MTNCELL[MTNDET][li]);
        const K = li + '|' + f, M = merge[K] || (merge[K] = { list: [], li, map: mesh.material.map, h: 0 }); M.list.push(g2); M.h = Math.max(M.h, ht); continue; }
      const m = new THREE.Mesh(geo, mat); m.position.set(Math.sin(bear) * dist, MTN.y0, Math.cos(bear) * dist); m.rotation.y = yaw + bear + Math.PI; m.frustumCulled = false; m.renderOrder = -3; mtnL[li].add(m); }
    if (HZ) for (const K in merge) { const M = merge[K]; if (!K.endsWith('|' + f)) continue; const mat = mtnMat(M.map, MTN.layers[M.li]); mat.uniforms.uH.value = M.h + 14;
      mat.uniforms.uHaze.value = [.12, .32, .5, .06][M.li]; mat.uniforms.uFeet.value = M.li === 3 ? .5 : .22;   /* the medium range: darkest, its feet in the fog */   /* (build 711) dark silhouettes rising out of the low mist, not a fogged wall */
      const m = new THREE.Mesh(mergeGeometries(M.list), mat); m.frustumCulled = false; m.renderOrder = -3; mtnL[M.li].add(m); M.list.length = 0; } },
    undefined, e => console.warn('mountains', e)); }, 0);
{ // the MIST at each layer's feet
  for (const [r, h, a] of BACKDROP === 'SKYLINE' ? [[196, 18, .7], [262, 26, .62], [330, 34, .55]] : BACKDROP === 'HORIZON' ? [[200, 14, .6], [248, 20, .55], [285, 26, .5]] : [[200, 34, .75], [248, 46, .7], [285, 60, .65]]) {   /* (build 711) HORIZON: a LOW mist at the ranges' feet -- the tall bands were the flat fog wall across the street's end */ const mist = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
      uniforms: { uFog: MTNU.uFog, uA: { value: a } }, vertexShader: 'varying float vY; void main() { vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uFog; uniform float uA; varying float vY; void main() { gl_FragColor = vec4(uFog, pow(max(1.0 - vY, 0.0), 1.6) * uA);\n#include <colorspace_fragment>\n}' }));
    mist.position.y = MTN.y0 + h / 2 + 2; mist.renderOrder = -2; mist.frustumCulled = false; farG.add(mist); } }
function farTick() {
  farG.position.set(camera.position.x, 0, camera.position.z); cybTick(player.dtLast || .016); /* the CYBER backdrop (00c) */ try { skyLifeTick(player.dtLast || .016); } catch (e) { if (!SKYLIFE.err) { SKYLIFE.err = 1; console.warn('skylife', e); } } /* (00d, build 947) the sky life */
  { MTNU.uFog.value.copy(scene.fog.color); MTNU.uNight.value = TIME.f; MTNU.uEve.value = TIME.e; // the mountain layers: a fixed, calm parallax
    /* (build 222, his: "the parallax mountains are moving around, crazy looking"): they used to CHASE the camera with a lag, so they slid in after
       START, drifted after she stopped and swung with the camera. Now each layer is pinned to the camera minus a fixed small share of where she
       has walked (clamped, so roaming far never brings them nearer): no lag, nothing moves unless she moves, the bluffs a touch more than the peaks */
    mtnL.forEach((g, i) => { const s = MTN.par[i], cl = MTN.parMax[i]; let ox = -camera.position.x * s, oz = -camera.position.z * s; const d = Math.hypot(ox, oz); if (d > cl) { ox *= cl / d; oz *= cl / d; }
      g.position.set(camera.position.x + ox, 0, camera.position.z + oz); }); }
  for (const [m, L] of farMats) { m.uniforms.uFog.value.copy(scene.fog.color);
    if (L) m.uniforms.uCol.value.setHex(L.col[0]).lerp(_c2.setHex(L.col[1]), TIME.e).lerp(_c1.setHex(L.col[2]), TIME.f); }
}
// ---------------------------------------------------------------- SUN SHAFTS (Korajin: billboard shafts on the sun vector, never a volumetric pass):
// a few long soft additive cards leaning from the sun's direction around him, drifting; strongest in the evening, a faint cold moonbeam at night.
const RAYS = { n: 7, k: [.07, .16, .05] };
const rayTex = canvasTex(64, 256, (g2, w, h) => { const gr = g2.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, w, h); const v = g2.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.25, 'rgba(0,0,0,0)'); v.addColorStop(.8, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
  g2.globalCompositeOperation = 'destination-out'; g2.fillStyle = v; g2.fillRect(0, 0, w, h); });
const rays = [];
for (let i = 0; i < RAYS.n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0, fog: false }));
  const rr = (a, b) => a + Math.random() * (b - a); // (rand is declared further down: a const read above its declaration is a blank page)
  m.userData.o = new THREE.Vector3(rr(-14, 14), 0, rr(-6, 22)); m.userData.w = rr(1.5, 4); m.userData.ph = rr(0, 9); scene.add(m); rays.push(m); }
const _ry = new THREE.Vector3();
function raysTick(dt) {
  const k = (RAYS.k[0] * (1 - TIME.e) + RAYS.k[1] * TIME.e) * (1 - TIME.f) + RAYS.k[2] * TIME.f;
  _ry.copy(TIME.sunOff).normalize();
  for (const m of rays) { const o = m.userData.o, P = player.pos;
    m.position.set(P.x + o.x * camR.x + o.z * camF.x, 9, P.z + o.x * camR.z + o.z * camF.z);
    m.scale.set(m.userData.w, 26, 1);
    m.lookAt(m.position.x + camF.x * -1, m.position.y, m.position.z + camF.z * -1); // face the camera's side
    m.rotateZ(Math.atan2(_ry.x * camR.x + _ry.z * camR.z, _ry.y) * -1);    // lean along the light
    m.material.opacity = k * (.6 + .4 * Math.sin(clock * .4 + m.userData.ph));
    m.material.color.copy(sun.color); m.visible = k > .005; }
}
function timeTick(dt) {
  // (build 169, his: "the start screen should look like the game and the loading screen -- night"): the title / select stage is always NIGHT
  // (the player's own choice is kept for play); the time pill is hidden there (it sat under the select overlay and did nothing)
  const tMode = selecting ? 'NIGHT' : TIME.mode;
  TIME.e = damp(TIME.e, tMode === 'EVENING' ? 1 : 0, 2.5, dt); TIME.f = damp(TIME.f, tMode === 'NIGHT' ? 1 : tMode === 'DREAM' ? TIME.dream : 0, 2.5, dt);
  timeMix('sun', sun.color); sun.intensity = timeMix('sunI'); timeMix('sky', hemi.color); timeMix('gnd', hemi.groundColor); hemi.intensity = timeMix('hemiI');
  timeMix('fog', scene.fog.color); fill.intensity = timeMix('fillI'); scene.environmentIntensity = timeMix('env'); KL.exposure = timeMix('exp');
  { const b = 1.45 + (1.15 - 1.45) * TIME.e; scene.backgroundIntensity = b + (.63 - b) * TIME.f; } /* (his, on 1759: the sky never changed with the time -- from the cube planet the view is mostly SKY) the sky picture's brightness follows the mode too: DAY 1.45, EVENING 1.15, NIGHT .63, DREAM 1.0 (as before) */ try { dskyTick(dt); } catch (e) { DSKY.err = String(e && e.message || e); } /* (DAY SKY) his pastel day pano, cross-faded in by the mode (below) */
  if (WX.dark > .001) { scene.fog.color.multiplyScalar(1 - WX.dark * .28); KL.exposure *= 1 - WX.dark * .12; }   /* (weather) the storm's gloom */
  if (WX.flash > .001) { scene.fog.color.lerp(WX.fc, WX.flash * .5); KL.exposure *= 1 + WX.flash * .6; hemi.intensity += WX.flash * 1.6; }   /* a lightning flash lifts the sky + fog */
  if (typeof sewLight === 'function') sewLight();
  if (typeof hznFog === 'function') hznFog();   /* (00c) from the jetpack the fog goes dark: no bright void under the horizon */   /* (01c) below the street: the sun / sky light nearly out, a dark fog */
  // the evening sun sinks; at night the light comes from the moon
  const dusk = new THREE.Vector3(SUN_OFF.x, SUN_OFF.y * .45, SUN_OFF.z).normalize().multiplyScalar(45);
  TIME.sunOff.copy(SUN_OFF).lerp(dusk, TIME.e).lerp(MOON_OFF, TIME.f);
  nightG.visible = TIME.f > .01; NSU.uFade.value = TIME.f; NIGHTSKY.AU.uGain.value = AUG * TIME.f; NSU.uDusk.value = TIME.e * (1 - TIME.f);
  if (nightG.visible) { for (const m of SKYX) { if (m.userData.spin) { m.rotation.y += m.userData.spin * dt; m.rotation.x += m.userData.spin * .5 * dt; } else if (m.geometry.type === 'TorusGeometry') m.rotation.z += dt * .01; }
    NSU.uT.value += dt; NSU.uHor.value.copy(scene.fog.color); nightG.position.copy(camera.position); nightG.rotation.y = SKY.turn;
    for (const m of SKYX) if (m.userData.mono) { const o = SKYADD ? 0 : Math.max(0, (TIME.f - .6) / .4); m.material.opacity = o; m.children[0].material.transparent = true; m.children[0].material.opacity = o; m.visible = o > .01; } }
  farTick(dt); raysTick(dt);
}
const timeEl = document.getElementById('time');
function setTime(m) { TIME.mode = m; try { localStorage.setItem('santa.time2', m); } catch (e) {} for (const b of timeEl.querySelectorAll('[data-t]')) b.classList.toggle('on', b.dataset.t === m); }
for (const b of timeEl.querySelectorAll('[data-t]')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); setTime(b.dataset.t); });
setTimeout(() => setTime(TIME.mode), 0);
const SUN_OFF = (() => { const ph = (SKY.u - .5) * Math.PI * 2; return new THREE.Vector3(Math.cos(ph) * Math.cos(SKY.el), Math.sin(SKY.el), Math.sin(ph) * Math.cos(SKY.el)).multiplyScalar(45).applyAxisAngle(new THREE.Vector3(0, 1, 0), SKY.turn); })();
// (the memory hunt, Colin Dec 6) SKY AT HALF: the 2576 x 1274 pano made THREE GPU copies -- itself (~17 MB), three's cube of it for the background (1274^2 x 6,
// ~50 MB) and the PMREM lighting (~32 MB). SKYLOW halves the pano as it loads (1288 x 637): the cube and the PMREM follow its size (~70 MB less). Perf
// PERFORMANCE: SKY HALF SIZE (applies on reload; OFF = full size).
const DSKY_TURN0 = 2.01;   /* (DAY SKY) its own turn, radians: 115 deg puts the ringed planet (u .57, ~50 deg up) straight ahead of Hazard City's spawn view (camYaw 0) */
/* DAY SKY (his: a DAY SKY pano -- pastel lavender, pink / cream cumulus, the ringed planet, floating islands, a cyan horizon). DAY = this sky (background AND the
   image light), NIGHT / DREAM keep NEBULA MOON, EVENING = half of each -- CROSS-FADED, never a pop: the nebula stays scene.background (everything that reads
   it is untouched) and the day pano rides an inside-out sphere just inside the far plane (no depth write, fog off, drawn before the sky layers) whose opacity is
   DSKY.k (eased to DAY 1 / EVENING .5 / NIGHT, DREAM 0). The light: past k .5 the scene's environment is the day pano's PMREM, the intensity dipped a little
   through the swap. Loaded LAZILY the first time DAY / EVENING is picked, at half size (887 x 443: ~2 MB + its 512-wide PMREM ~2 MB; no cube copy). The file
   is the BAKED copy (tools/skyseam.py: the wrap + poles blended); his original stays in images/reference + images/sky_day.webp -- a new version: re-run
   the script (or point DSKY.file at it). Its own turn: DSKY.turn (perf DAY SKY TURN). The hub (its own colour background) never shows it.
   Perf LOOK: DAY SKY: PASTEL / NEBULA. */
const DSKY = { match: (() => { try { return localStorage.getItem('santa.dskymatch') !== '0'; } catch (e) { return true; } })(), on: (() => { try { return localStorage.getItem('santa.daysky') !== 'NEBULA'; } catch (e) { return true; } })(), file: './images/sky_day_seam.webp', k: 0, tex: null, env: null, neb: null, loading: false, dome: null, err: null,
  turn: (() => { try { const v = parseFloat(localStorage.getItem('santa.dayskyturn')); return isFinite(v) ? v : DSKY_TURN0; } catch (e) { return DSKY_TURN0; } })(), bgI: 1, envK: .75 };
function dskyLoad() { if (DSKY.loading) return; DSKY.loading = true;
  new THREE.TextureLoader().load(DSKY.file, t => dskyWhenFree(() => dskyBuild(t)), undefined, () => { DSKY.err = 'load'; }); }
/* (1990, his crash on 1989 in the play loader's [textures] step, weak cell service: the DAY SKY pano started loading the moment START cleared 'selecting', so
   its decode + downscale + PMREM (an 8 MB cube target + blur passes) landed wherever the network put it -- mid-load) the pano never starts under the play
   loader, and one that arrives during a load waits for it to end. The day sky fades in as before. */
function dskyBusy() { try { return !!((typeof WARMUP !== 'undefined' && WARMUP.hold) || (typeof PLOAD !== 'undefined' && PLOAD.on)); } catch (e) { return false; } }
function dskyWhenFree(f) { if (!dskyBusy()) return f(); const iv = setInterval(() => { if (dskyBusy()) return; clearInterval(iv); setTimeout(f, 1500); }, 250); }
function dskyBuild(t) { { try { if (t.image && t.image.width > 1000) { const im = t.image, c = document.createElement('canvas'); c.width = Math.round(im.width / 2); c.height = Math.round(im.height / 2); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; } } catch (e) {}
    t.colorSpace = THREE.SRGBColorSpace; DSKY.tex = t;
    const m = new THREE.Mesh(new THREE.SphereGeometry(690, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
    m.scale.x = -1; m.renderOrder = -10; m.frustumCulled = false; m.visible = false; m.name = 'day sky'; m.userData.noLook = true; scene.add(m); DSKY.dome = m;
    /* (1994, his 1993 slowdown: '+115 programs in play') three keys every lit program by its env map's cube-UV height. This env was always made from a 512-wide
       source (height 512) while the city's is 1024 high (the sky pano itself): the moment the day sky took over (and again at every DAY <-> night hand-over,
       each time the old variants had been freed) EVERY lit material recompiled -- 40+ programs in one frame headless. Made at the city env's height now
       (DSKY.match, perf LOOK: DAY SKY ENV MATCH): the same programs, only a texture swap. */
    try { const ew = DSKY.match && SKY.envH >= 256 ? SKY.envH : 512, c = document.createElement('canvas'); c.width = ew; c.height = ew / 2; c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); const s2 = new THREE.CanvasTexture(c); s2.mapping = THREE.EquirectangularReflectionMapping; s2.colorSpace = THREE.SRGBColorSpace;
      const pm = new THREE.PMREMGenerator(renderer); DSKY.env = pm.fromEquirectangular(s2).texture; pm.dispose(); s2.dispose(); } catch (e) { DSKY.err = 'pmrem ' + e.message; } } }
function dskyTick(dt) { const want = !DSKY.on || selecting ? 0 : TIME.mode === 'DAY' ? 1 : TIME.mode === 'EVENING' ? .5 : 0;
  if (want > 0 && CTXL.lost > 0 && MEMSAFE.low) { DSKY.k = damp(DSKY.k, 0, 2.5, dt); return; } /* (1993) after a GPU loss on LOW: the cheap sky (no day pano, no second PMREM) */
  if (want > 0 && !DSKY.tex) { if (!dskyBusy()) dskyLoad(); return; } DSKY.k = damp(DSKY.k, DSKY.tex ? want : 0, 2.5, dt); if (DSKY.k < .002 && want === 0) DSKY.k = 0;
  const hub = typeof CON !== 'undefined' && CON.on && CON.built, D = DSKY.dome;
  if (D) { D.visible = DSKY.k > .002 && !hub; D.material.opacity = DSKY.k; D.material.color.setScalar(DSKY.bgI); D.position.copy(camera.position); D.rotation.y = DSKY.turn; }
  if (hub || !DSKY.env) return; if (scene.environment !== DSKY.env && scene.environment) DSKY.neb = scene.environment;
  const day = DSKY.k >= .5; scene.environment = day ? DSKY.env : (DSKY.neb || scene.environment); scene.environmentRotation.y = day ? DSKY.turn : SKY.turn;
  scene.environmentIntensity *= (day ? DSKY.envK : 1) * (.75 + .25 * Math.abs(1 - 2 * DSKY.k)); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DAY SKY: ' + (DSKY.on ? 'PASTEL (his day pano)' : 'NEBULA'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DSKY.on = !DSKY.on; try { localStorage.setItem('santa.daysky', DSKY.on ? 'PASTEL' : 'NEBULA'); } catch (er) {} l(); }); perfRow('LOOK', b);
  { const m = document.createElement('button'), lm = () => m.textContent = 'DAY SKY ENV MATCH: ' + (DSKY.match ? 'ON (its env at the city env\'s size: no recompile at the hand-over)' : 'OFF (512: every lit material recompiles when it takes over)') + ' -- next load'; lm();
    m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DSKY.match = !DSKY.match; lm(); try { localStorage.setItem('santa.dskymatch', DSKY.match ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', m); }
  if (typeof perfStep === 'function') perfStep('DAY SKY TURN (deg)', () => Math.round(DSKY.turn * 57.2958), v => { DSKY.turn = v / 57.2958; try { localStorage.setItem('santa.dayskyturn', DSKY.turn); } catch (e) {} }, 5, -180, 180, v => v + ' deg', 'LOOK');
  if (window.JAX) window.JAX.DSKY = DSKY; }, 0);
const SKYLOW = { on: (() => { try { return localStorage.getItem('santa.skylow') !== '0'; } catch (e) { return true; } })() };
/* (Dec 16, his: the SKY switch reloaded the page) skyLoad: the painted pano + its PMREM light, at boot and again from the SKY switch LIVE (10_update) --
   the old pano + env are freed once the new ones are in; the hub keeps its own background (only the city's sky is swapped). */
const SKYLD = { tex: null, env: null, n: 0 };
function skyLoad(file, turn) { const my = ++SKYLD.n; new THREE.TextureLoader().load(file, t => { if (my !== SKYLD.n) { t.dispose(); return; }
  const oldT = SKYLD.tex, oldE = SKYLD.env; SKYLD.tex = t;
  if (SKYLOW.on && t.image && t.image.width > 1400) { try { const im = t.image, c = document.createElement('canvas'), k = MEMSAFE.cap && PHLOW.sky ? 1024 / im.width : .5; c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; } catch (e) {} }
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  if (turn != null) SKY.turn = turn; if (!oldT || scene.background === oldT) scene.background = t; scene.backgroundRotation.y = SKY.turn; scene.environmentRotation.y = SKY.turn; // (build 75: the start stage keeps its own night-cyber sky -- the painted sky only lights it, below)
  const pmSrc = () => { const lw = CTXL.lost > 0 && MEMSAFE.low; /* (1993) after a GPU loss on LOW: a 256 x 128 source (a ~0.4 MB cube target, was 8.4 MB) -- softer reflections, the lighting itself is low-frequency */ if (!lw && (!(MEMSAFE.cap && PHLOW.pm) || !t.image || !(t.image.width > 512))) return t; if (!t.image) return t; try { const c = document.createElement('canvas'); c.width = lw ? 256 : 512; c.height = lw ? 128 : 256; c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height);
      const s = new THREE.CanvasTexture(c); s.mapping = THREE.EquirectangularReflectionMapping; s.colorSpace = THREE.SRGBColorSpace; return s; } catch (e) { return t; } };   /* PMREM SMALL: its size follows the source width */
  const pm = new THREE.PMREMGenerator(renderer); const ps = pmSrc(), env = pm.fromEquirectangular(ps).texture; pm.dispose(); if (ps !== t) ps.dispose();
  try { SKY.envH = env.image && env.image.height || 0; } catch (e) {}   /* (1994) the city env's cube-UV height: the day sky's env is made at it (dskyBuild) */
  SKYLD.env = env; const wasE = scene.environment; if (!oldE || wasE === oldE) { scene.environment = env; scene.environmentIntensity = SKY.env; } if (!oldE || stage.environment === oldE) { stage.environment = env; stage.environmentIntensity = SKY.env; }
  try { if (typeof DSKY !== 'undefined' && DSKY.neb === oldE) DSKY.neb = env; } catch (e) {} if (oldT) { try { oldT.dispose(); } catch (e) {} } if (oldE) { try { oldE.dispose(); } catch (e) {} } else if (wasE && wasE !== env && stage.environment !== wasE) { try { wasE.dispose(); } catch (e) {} } /* (MEMORY) the sky light of the first moments: 6 MB nobody freed */
  let envRT = null; CTXL.envRebuild.push(() => { const pm2 = new THREE.PMREMGenerator(renderer), ps2 = pmSrc(), rt2 = pm2.fromEquirectangular(ps2), e2 = rt2.texture; pm2.dispose(); if (ps2 !== t) ps2.dispose(); const old = scene.environment; if (envRT) try { envRT.dispose(); } catch (e) {} envRT = rt2;
    if (scene.environment === old) scene.environment = e2; if (stage.environment === old || stage.environment === env) stage.environment = e2; }); /* CONTEXT RESTORE: the PMREM is a render target -- lost */
}); }
skyLoad(SKY.file, SKYTURN);

/* (1463, his crash after turning the phone portrait -> landscape -> portrait: 1820 ms lookRender + 41 programs, then two context losses) RESIZE, SETTLED: iOS fires
   several resize events per turn (the bars animating, intermediate sizes); each one reallocated the canvas drawing buffer AND the look's full-res MSAA scene
   target + bloom targets (look.js postDraw re-makes them when the size differs). Now the canvas keeps filling the screen through CSS while the size moves;
   the camera's aspect follows at once (cheap); the drawing buffer + targets are reallocated ONCE, RSZ.ms after the last event, and only if the size really
   changed. The render path is never switched mid-turn (no other program variants). Perf PERFORMANCE: RESIZE SETTLE (santa.rsz). */
const RSZ = { on: (() => { try { return localStorage.getItem('santa.rsz') !== '0'; } catch (e) { return true; } })(), ms: 250, t: 0, w: innerWidth, h: innerHeight, n: 0, applied: 0 };
function rszApply() { RSZ.t = 0; const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); if (w === RSZ.w && h === RSZ.h) return; RSZ.w = w; RSZ.h = h; RSZ.applied++; renderer.setSize(w, h); }
addEventListener('resize', () => { RSZ.n++;
  if (!RSZ.on) { renderer.setSize(innerWidth, innerHeight); RSZ.w = innerWidth; RSZ.h = innerHeight; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); return; }
  const el = renderer.domElement; el.style.width = '100vw'; el.style.height = '100vh'; /* fill the screen meanwhile (scaled, one frame of softness) */
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); clearTimeout(RSZ.t); RSZ.t = setTimeout(rszApply, RSZ.ms); });

// ---------------------------------------------------------------- helpers
const rand = (a, b) => a + Math.random() * (b - a);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- ground + unbreakable world
const WORLD = 140; // half size of the ground plane, which follows the player (the world itself is endless)

setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'FX SHEET MEMORY: ' + (FXMEM.on ? 'ON (no mips, small sheets at half: ' + FXMEM.n + ' sheets, -' + (FXMEM.saved / 1048576).toFixed(0) + ' MB)' : 'OFF (full + mips)') + (((localStorage.getItem('santa.fxmem') !== '0') !== FXMEM.on) ? ' -- RELOAD' : '');
  lb(); setInterval(lb, 3000); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.fxmem', localStorage.getItem('santa.fxmem') === '0' ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.FXMEM = FXMEM; }, 0);

setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKY HALF SIZE: ' + (SKYLOW.on ? 'ON (-~70 MB)' : 'OFF (full pano)') + (((localStorage.getItem('santa.skylow') !== '0') !== SKYLOW.on) ? ' -- RELOAD' : '');
  lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.skylow', localStorage.getItem('santa.skylow') === '0' ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PERFORMANCE', b); }, 0);

setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RELEASE TEXTURE BITMAPS: ' + (MEMREL.on ? 'ON (' + MEMREL.n + ' maps, ' + MEMREL.cv + ' canvases, -' + (MEMREL.saved / 1048576).toFixed(0) + ' MB CPU)' : 'OFF') + (MEMSAFE.cap ? '' : ' (phones only)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MEMREL.on = !MEMREL.on; lb(); try { localStorage.setItem('santa.memrel', MEMREL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.MEMREL = MEMREL; }, 0);
