// ================================================================ PROFILE ACCUMULATOR (Colin, Dec 6: "the phone gets HOT and the game slows down, even vs AI only... make this game
// completely optimized"). Rides the existing per-system timers (10 SYS / sysW): JAX.prof.start() then JAX.prof.report() = per-system ms per frame (sorted),
// the CPU / frame-time spread (avg, p95, worst), draws + triangles (avg), the frames over 33 ms. Headless runs use it; the FPS chip shows the same draws / tris.
const PROF2 = { on: false, n: 0, sys: new Map(), cpu: [], fr: [], calls: 0, tris: 0, t0: 0, last: 0 };
try { netStep = sysW('netStep', netStep); } catch (e) {} try { enTick = sysW('enTick', enTick); } catch (e) {} try { rshTick = sysW('rshTick', rshTick); } catch (e) {} try { wmelFxTick = sysW('wmelFxTick', wmelFxTick); } catch (e) {} try { mwpTick = sysW('mwpTick', mwpTick); } catch (e) {} for (const k of ['arrTick', 'wsTick', 'warpFollow', 'warpSweep', 'warpLocal', 'hfxTick', 'botThink', 'botStep', 'botMeleeTick', 'botAnim', 'botFire', 'botTag', 'botBullets', 'sppTick', 'armTick', 'vsaTick', 'golemThink', 'lootTick', 'timeTick']) try { eval(k + ' = sysW("' + k + '", ' + k + ')'); } catch (e) {}
sysFrameEnd = (fe => function (cpu) { if (PROF2.on) { const now = performance.now(); PROF2.n++; for (const [k, v] of SYS.f) PROF2.sys.set(k, (PROF2.sys.get(k) || 0) + v); PROF2.cpu.push(cpu); if (PROF2.last) PROF2.fr.push(now - PROF2.last); PROF2.last = now;
    const i = renderer.info.render; PROF2.calls += i.calls; PROF2.tris += i.triangles; } return fe.apply(this, arguments); })(sysFrameEnd);
setTimeout(() => { if (window.JAX) window.JAX.prof = { start: () => { Object.assign(PROF2, { on: true, n: 0, sys: new Map(), cpu: [], fr: [], calls: 0, tris: 0, t0: performance.now(), last: 0 }); },
  report: () => { PROF2.on = false; const n = Math.max(1, PROF2.n), q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1) : 0; }, avg = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : 0;
    return { frames: PROF2.n, secs: +((performance.now() - PROF2.t0) / 1000).toFixed(1), cpu: { avg: avg(PROF2.cpu), p95: q(PROF2.cpu, .95), worst: q(PROF2.cpu, 1) }, frame: { avg: avg(PROF2.fr), p95: q(PROF2.fr, .95), worst: q(PROF2.fr, 1) }, over33: PROF2.cpu.filter(c => c > 33).length,
      draws: Math.round(PROF2.calls / n), ktris: Math.round(PROF2.tris / n / 1000), sys: [...PROF2.sys].map(([k, v]) => [k, +(v / n).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 18),
      counts: { golems: golems.length, robots: robots.length, bots: BOT.list.length, debris: typeof debris !== 'undefined' ? debris.length : null, sparks: typeof sparks !== 'undefined' ? sparks.length : null, scene: (() => { let k = 0; scene.traverse(() => k++); return k; })() } }; } }; }, 0);
// ---- GPU TEXTURE MEMORY (Colin, Dec 6: "the game had RESET when I came back" = iOS dropped the tab for memory). three can't list the GPU textures, so the GL
// calls are watched: every texture's level-0 upload size (x 4/3 with mips) keyed by its WebGLTexture, labelled with what was drawing (10 CUPL.cur), dropped on
// deleteTexture. JAX.mem() = { mb, n, top: [[label, MB]...] } -- the title vs play numbers.
const GMEM = { m: new Map(), cur: null, rb: new Map(), rbCur: null, big: '' };
/* (1886, his title deaths in [title first frames] at modest tex numbers) RENDER BUFFERS too (MSAA colour / depth-stencil: never textures, so never in 'tex'),
   and the LAST BIG ALLOCATION (>= 2 MB, texture or render buffer, with what was drawing + the black box's step): the heartbeat carries both, so a death names it */
function gmemBig(b, what) { if (b < 2e6) return; try { GMEM.big = what + ' ' + (b / 1e6).toFixed(1) + 'MB @' + (performance.now() / 1000).toFixed(1) + 's' + (typeof BBSTEP !== 'undefined' && BBSTEP.s ? ' [' + BBSTEP.s + ']' : ''); } catch (e) {} }
{ const gl = renderer.getContext(), br = gl.bindRenderbuffer.bind(gl), dr = gl.deleteRenderbuffer.bind(gl), RBPP = { 35056: 4, 33190: 4, 33189: 2, 36012: 4, 36013: 5, 34842: 8, 32856: 4, 6408: 4, 36168: 1, 33325: 2, 33326: 4, 34836: 16, 32854: 2, 36194: 2 };
  gl.bindRenderbuffer = function (t, r) { GMEM.rbCur = r; return br(t, r); }; gl.deleteRenderbuffer = function (r) { GMEM.rb.delete(r); return dr(r); };
  const put = (fmt, w, h, smp) => { if (!GMEM.rbCur) return; const b = w * h * (RBPP[fmt] || 4) * Math.max(1, smp || 1), lab = ((typeof CUPL !== 'undefined' && CUPL.cur) || '?') + ' rb' + (smp > 1 ? 'x' + smp : '') + ' ' + w + 'x' + h; GMEM.rb.set(GMEM.rbCur, b); gmemBig(b, lab); };
  const rs = gl.renderbufferStorage.bind(gl); gl.renderbufferStorage = function (t, f, w, h) { put(f, w, h, 1); return rs(t, f, w, h); };
  if (gl.renderbufferStorageMultisample) { const rsm = gl.renderbufferStorageMultisample.bind(gl); gl.renderbufferStorageMultisample = function (t, smp, f, w, h) { put(f, w, h, smp); return rsm(t, smp, f, w, h); }; } }
function gmemRbMB() { let t = 0; for (const b of GMEM.rb.values()) t += b; return Math.round(t / 1e6); }
{ const gl = renderer.getContext(), bt = gl.bindTexture.bind(gl), del = gl.deleteTexture.bind(gl), BPP = { 6408: 4, 32856: 4, 6407: 3, 32849: 3, 6409: 1, 6406: 1, 33321: 1, 33323: 2, 34842: 8, 34836: 16, 35907: 4,
    /* (1508) compressed (KTX2 transcodes): ASTC 4x4 / ETC2 RGBA / BC7 / BC3 = 1 byte a pixel; ETC2 RGB / ETC1 / BC1 / PVRTC 4bpp = half */ 37808: 1, 37840: 1, 37496: 1, 37497: 1, 36492: 1, 36493: 1, 33779: 1, 33778: 1, 37492: .5, 37493: .5, 36196: .5, 33776: .5, 33777: .5, 35840: .5, 35842: .5 };
  gl.bindTexture = function (t, tex) { if (t === gl.TEXTURE_2D || t === gl.TEXTURE_CUBE_MAP || t === gl.TEXTURE_2D_ARRAY || t === gl.TEXTURE_3D) GMEM.cur = tex; return bt(t, tex); };
  gl.deleteTexture = function (tex) { GMEM.m.delete(tex); return del(tex); };
  const rec = (w, h, d, fmt, levels, face) => { if (!GMEM.cur || !(w > 0)) return; const b = w * h * (d || 1) * (BPP[fmt] || 4) * (levels > 1 ? 1.333 : 1) * (face ? 6 : 1), lab = (typeof CUPL !== 'undefined' && CUPL.cur) || '?';
    const o = GMEM.m.get(GMEM.cur); if (!o || b > o.b) { GMEM.m.set(GMEM.cur, { b, lab: lab + ' ' + w + 'x' + h }); gmemBig(b, lab + ' tex ' + w + 'x' + h); } };
  const ts2 = gl.texStorage2D && gl.texStorage2D.bind(gl); if (ts2) gl.texStorage2D = function (t, levels, fmt, w, h) { rec(w, h, 1, fmt, levels, t === gl.TEXTURE_CUBE_MAP); return ts2(t, levels, fmt, w, h); };
  const ts3 = gl.texStorage3D && gl.texStorage3D.bind(gl); if (ts3) gl.texStorage3D = function (t, levels, fmt, w, h, d) { rec(w, h, d, fmt, levels); return ts3(t, levels, fmt, w, h, d); };
  const ti2 = gl.texImage2D.bind(gl); gl.texImage2D = function (t, level, fmt) { if (level === 0) { const a = arguments; let w, h; if (a.length >= 8) { w = a[3]; h = a[4]; } else { const s = a[5]; w = s && (s.width || s.videoWidth || s.naturalWidth); h = s && (s.height || s.videoHeight || s.naturalHeight); }
    const gen = !!(GMEM.cur && GMEM.mip !== false); rec(w, h, 1, fmt, 2, t !== gl.TEXTURE_2D && t !== gl.TEXTURE_3D && t !== gl.TEXTURE_2D_ARRAY); } return ti2.apply(gl, arguments); }; }
setTimeout(() => { if (window.JAX) window.JAX.mem = (n = 14) => { let t = 0; const L = []; for (const v of GMEM.m.values()) { t += v.b; L.push(v); } L.sort((a, b) => b.b - a.b); const g = {}; for (const v of L) { const k = v.lab; g[k] = (g[k] || 0) + v.b; }
  return { mb: +(t / 1048576).toFixed(1), n: GMEM.m.size, gpu: renderer.info.memory, top: Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, b]) => [k, +(b / 1048576).toFixed(1)]) }; }; }, 0);
// JAX.texList(): every texture the scene's / stage's materials (+ uniforms) hold, by source (file / canvas / data) and size -- names for the JAX.mem() totals
setTimeout(() => { if (window.JAX) window.JAX.texList = (n = 25) => { const seen = new Map(); const add = (t, who) => { if (!t || !t.isTexture || seen.has(t)) return; const im = t.image || (t.source && t.source.data) || {}; const w = im.width || (Array.isArray(im) && im[0] && im[0].width) || 0, h = im.height || 0;
      const src = (im.currentSrc || im.src || '').split('/').pop().split('?')[0] || (im instanceof HTMLCanvasElement ? 'canvas' : t.isDataTexture ? 'data' : t.isRenderTargetTexture ? 'rt' : t.isCubeTexture ? 'cube' : t.constructor.name); seen.set(t, { w, h, src: (t.name ? t.name + ':' : '') + src, who, mb: w * h * 4 * (t.generateMipmaps !== false && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter ? 1.333 : 1) * (t.isCubeTexture ? 6 : 1) / 1048576 }); };
    for (const root of [scene, stage]) root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue; for (const k in m) add(m[k], (o.name || o.type) + '.' + k); if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u] && m.uniforms[u].value; add(v, (o.name || o.type) + '.u.' + u); } } });
    add(scene.environment, 'scene.env'); add(scene.background, 'scene.bg');
    const L = [...seen.values()].sort((a, b) => b.mb - a.mb); return { mb: +L.reduce((s, x) => s + x.mb, 0).toFixed(1), n: L.length, top: L.slice(0, n).map(x => [x.src, x.w + 'x' + x.h, +x.mb.toFixed(1), x.who]) }; }; }, 0);
setTimeout(() => { if (window.JAX) window.JAX.MEMSAFE = MEMSAFE; }, 0);

// THE MEMORY CHIP (Colin, Dec 7, the iOS crash at the menu -> game handoff): the FPS chip also reads live GPU textures, geometries, the JS heap (where the browser
// tells it: not on iOS), the tracked texture MB, and the 'tex miss' count (07 TEXFIX: base maps that failed to load; 'fixed' once a retry lands).
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { const i = renderer.info.memory, h = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB heap · ' : '';
  let mb = 0; for (const v of GMEM.m.values()) mb += v.b; x = ' · ' + h + i.textures + ' tex ' + Math.round(mb / 1048576) + ' MB · ' + i.geometries + ' geo' + (TEXFIX.miss ? ' · tex miss ' + TEXFIX.miss + (TEXFIX.fixed ? ' (fixed ' + TEXFIX.fixed + ')' : '') + (TEXFIX.failed ? ' FAILED ' + TEXFIX.failed : '') : '') + (typeof TEXCAP !== 'undefined' && TEXCAP.blank ? ' · canvas blank ' + TEXCAP.blank : '') + (typeof HEROMAP !== 'undefined' ? ' · hero tex ' + (HEROMAP.live || '-') + (HEROMAP.black ? ' (load BLACK ' + HEROMAP.black + ', refetched ' + HEROMAP.refetched + ')' : '') + (HEROMAP.empty ? ' (load empty ' + HEROMAP.empty + ')' : '') + (typeof NETF !== 'undefined' && NETF.fail ? ' · net fail ' + NETF.fail + (NETF.retry ? ' (retried ' + NETF.retry + ')' : '') : '') + (typeof FXMEM !== 'undefined' && FXMEM.blank ? ' · fx blank ' + FXMEM.blank : '') + (CTXL.lost ? ' · CTX LOST ' + CTXL.lost + ' (restored ' + CTXL.restored + ', re-decoded ' + CTXL.reloaded + (CTXL.failed ? ', failed ' + CTXL.failed : '') + ')' : '') : ''); } catch (e) {}
  /* (1271, his chip showed none of these: the chip is 'white-space: pre' + max-width 46vw, so one long 2nd line was clipped) -- the diagnostics go on lines
     of their own, the texture verdicts first (the line he needs to screenshot), and the chip wraps */
  try { if (typeof PLOAD !== 'undefined' && PLOAD.fade) x += ' · warm ' + PLOAD.fade + ' progs (' + ((WARMUP.ms || 0) / 1000).toFixed(1) + ' s), +' + (renderer.info.programs.length - PLOAD.fade) + ' in play'; } catch (e) {}   /* (1272) first-use compiles after the loader: should stay ~0 */
  const parts = x.split(' · ').filter(Boolean), diag = parts.filter(q => /hero tex|CTX|net fail|fx blank|tex miss|canvas blank/.test(q)), mem = parts.filter(q => !diag.includes(q));
  const r = fc.call(this, fps, worst, (more || '') + (diag.length ? '\n' + diag.join(' · ') : '') + (mem.length ? '\n' + mem.join(' · ') : '')); try { if (typeof FPSC !== 'undefined' && FPSC.el.style.whiteSpace === 'pre') FPSC.el.style.whiteSpace = 'pre-wrap'; } catch (e) {} return r; })(fpsChip);
setTimeout(() => { if (window.JAX) { window.JAX.TEXFIX = TEXFIX; window.JAX.HEROMAP = HEROMAP; window.JAX.CTXL = CTXL; window.JAX.ctxReload = ctxReload; } }, 0);
// FX TEST (1271 barrel + slam freeze): JAX.fxTest.boom() blows the nearest barrel (or a barrel-sized blast 3 m ahead when none is loaded), .slam(h) lands a
// slam from h metres where she stands -- so the first-use cost of each can be profiled (JAX.prof / the CUPL compile log).
setTimeout(() => { if (!window.JAX) return; window.JAX.fxTest = {
  boom: () => { let best = null, bd = 1e9; for (const b of barrels) if (b.alive) { const d = b.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = b; } }
    if (best && bd < 40) { best.fuse = .01; return 'barrel ' + bd.toFixed(1) + ' m'; } const p = player.pos.clone(); p.x += Math.sin(player.yaw) * 3; p.z += Math.cos(player.yaw) * 3; explode(p, 3.2, 1.35, 1, true); return 'blast (no barrel near)'; },
  slam: (h = 16) => { slamImpact(player.pos.clone(), h); return 'slam ' + h; }, pw: k => { pwOn(k); return Object.keys(PW.on); }, rocketAt: (x, y, z) => { explode(new THREE.Vector3(x, y, z), 2.3, 1, 0); return 'rpg blast'; },
  anch: () => { let up = 0, upSid = new Map(), tot = 0; for (const c of cells.values()) { tot++; if (c.anchored && c.j > 0) { up++; upSid.set(c.sid, (upSid.get(c.sid) || 0) + 1); } } return { cells: tot, anchoredAboveGround: up, anchSid: ANCHSID.size, sids: [...upSid].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s2, n]) => s2 + (ANCHSID.has(s2) ? '(ANCHSID)' : '') + ':' + n) }; },
  baseCut: (x, z, r = 4, jMax = 2) => { const touched = new Set(); let n = 0; for (const c of [...cells.values()]) if (c.j <= jMax && Math.hypot((c.i + .5) * CELL - x, (c.k + .5) * CELL - z) < r) { touched.add(c.sid); removeCell(c); n++; }
    let above0 = 0; for (const c of cells.values()) if (c.j > jMax && Math.hypot((c.i + .5) * CELL - x, (c.k + .5) * CELL - z) < r) above0++; collapse(touched); cellsDirty(); let above1 = 0; for (const c of cells.values()) if (c.j > jMax && Math.hypot((c.i + .5) * CELL - x, (c.k + .5) * CELL - z) < r) above1++; return { removed: n, aboveBefore: above0, aboveAfter: above1 }; },
  baseCutSids: (sids, jMax = 2) => { const S = new Set(sids), touched = new Set(); let n = 0; for (const c of [...cells.values()]) if (S.has(c.sid) && c.j <= jMax) { touched.add(c.sid); removeCell(c); n++; }
    let a0 = 0; for (const c of cells.values()) if (S.has(c.sid)) a0++; collapse(touched); cellsDirty(); let a1 = 0; for (const c of cells.values()) if (S.has(c.sid)) a1++; return { removed: n, leftBefore: a0, leftAfter: a1 }; },
  holdPath: (sid) => { let start = null; for (const c of cells.values()) if (c.sid === sid && c.j > 5) { start = c; break; } if (!start) return 'no cell'; const prev = new Map([[start.K, null]]), q = [start];
    while (q.length) { const c = q.shift(); if (c.anchored) { const path = []; for (let k = c; k; k = prev.get(k.K)) path.push(k); const sids = [...new Set(path.map(k => k.sid))]; return { anchor: { sid: c.sid, j: c.j, anch: ANCHSID.has(c.sid), i: c.i, k: c.k }, len: path.length, sidsOnPath: sids }; }
      for (const [a, b, d] of NB6) { const n = cells.get(key(c.i + a, c.j + b, c.k + d)); if (n && !prev.has(n.K)) { prev.set(n.K, c); q.push(n); } } if (prev.size > 60000) return 'too far'; } return 'no anchor reachable (would fall)'; },
  under: () => { const P = player.pos, out = { y: +P.y.toFixed(2) }; const c = cells.get(key(Math.floor(P.x / CELL), Math.floor((P.y - .2) / CELL), Math.floor(P.z / CELL))); out.cell = c ? { sid: c.sid, j: c.j, fam: c.fam, anch: c.anchored } : null;
    out.statics = STATIC.filter(S => P.x > S.min.x - .3 && P.x < S.max.x + .3 && P.z > S.min.z - .3 && P.z < S.max.z + .3 && Math.abs(S.max.y - P.y) < .6).map(S => ({ top: +S.max.y.toFixed(2), surf: S.surf, sky: !!S.sky, m: !!S.m })); out.floor = +floorBelow(P.x, P.z, P.y + .1).toFixed(2); out.slb = SLB.on; out.slbN = SLB.n; return out; },
  shardBytes: () => { let n = 0, b = 0, live = 0; for (const M of SHARDS.values()) { n++; b += M.instanceMatrix.array.byteLength + (M.instanceColor ? M.instanceColor.array.byteLength : 0); if (M.count) live++; } return { shards: n, live, mb: +(b / 1048576).toFixed(1) }; },
  towerInfo: (x, z, r = 5) => { const L = []; for (const c of cells.values()) if (Math.hypot((c.i + .5) * CELL - x, (c.k + .5) * CELL - z) < r) L.push(c); if (!L.length) return null; const minJ = Math.min(...L.map(c => c.j));
    const why = { ground: 0, anch: 0, stat: 0 }; for (const c of L) if (c.anchored) { if (c.j === 0) why.ground++; else if (ANCHSID.has(c.sid)) why.anch++; else why.stat++; }
    const st = staticTopAt(x, z); return { n: L.length, minJ, maxJ: Math.max(...L.map(c => c.j)), anchored: L.filter(c => c.anchored).length, why, staticTop: +st.toFixed(2), anchJ: [...new Set(L.filter(c => c.anchored).map(c => c.j))].slice(0, 10), sids: [...new Set(L.map(c => c.sid))].slice(0, 6) }; },
  towerNear: () => { const P = player.pos; let best = null, bh = 0; const col = new Map(); for (const c of cells.values()) { const K = Math.round(c.i / 8) + ',' + Math.round(c.k / 8); const v = col.get(K) || { h: 0, lo: 1e9, x: 0, z: 0, n: 0 }; v.h = Math.max(v.h, c.j); v.lo = Math.min(v.lo, c.j); v.x += c.i; v.z += c.k; v.n++; col.set(K, v); }
    for (const v of col.values()) { const x = v.x / v.n * CELL, z = v.z / v.n * CELL, d = Math.hypot(x - P.x, z - P.z); if (v.h > 16 && v.lo <= 2 && d < 120 && v.h > bh) { bh = v.h; best = { x: +x.toFixed(1), z: +z.toFixed(1), h: v.h, d: +d.toFixed(0) }; } } return best; }, sys: (n = 16) => [...SYS.t].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ' ' + (+v).toFixed(2)), barrels: () => barrels.filter(b => b.alive).length }; }, 0);
// (1275, his "choose a player, press START, it loads and then it RESETS, the second or third time it gets through") RELOADS: page loads in this tab
// (sessionStorage survives the reload iOS forces after killing the tab for memory) -- 'RELOADS n' in the chip when > 1, so a jetsam loop shows.
const RELOADS = (() => { try { const n = +(sessionStorage.getItem('santa.loads') || 0) + 1; sessionStorage.setItem('santa.loads', String(n)); return n; } catch (e) { return 0; } })();
/* (1321, his 'RELOADS 2': did the game reload itself?) it never does after a loss -- a reload is iOS killing the tab for memory (the page restarts). 'santa.inplay'
   is '1' while a match runs and cleared when the page closes normally (pagehide) or the title shows: if it is still '1' at the next load, the tab was KILLED
   in play -- the chip says so. (MEMSAFE's own 'santa.alive' only covers boot + START.) */
const KILLED = (() => { try { const v = localStorage.getItem('santa.inplay'); localStorage.removeItem('santa.inplay'); if (v) try { ldlog('BOOT after a KILL (iOS) ' + (v[0] === 'T' ? 'on the title' : 'in play') + ' ' + v.slice(1) + ' s in'); } catch (e) {} return v; } catch (e) { return null; } })();
addEventListener('pagehide', () => { try { localStorage.removeItem('santa.inplay'); } catch (e) {} });
setInterval(() => { try { localStorage.setItem('santa.inplay', (selecting ? 'T' : 't') + Math.round(performance.now() / 1000)); } catch (e) {} }, 3000);   /* (1382) the title too: a kill while browsing heroes said 'a normal reload' */
fpsChip = (fc => function (fps, worst, more) { let why = ''; if (RELOADS > 1) why = KILLED ? ' (iOS killed the tab ' + (KILLED[0] === 'T' ? 'on the title' : 'in play') + ', ' + KILLED.slice(1) + ' s in)' : MEMSAFE.prev && MEMSAFE.prev !== 'ok' ? ' (iOS killed the tab at ' + MEMSAFE.prev + ')' : ' (a normal reload)';
  return fc.call(this, fps, worst, (more || '') + (RELOADS > 1 ? ' · RELOADS ' + RELOADS + why : '') + (window.LDLAST ? ' · LD ' + window.LDLAST : '')); })(fpsChip); /* (1601) the last loader event (index ldlog) */
// PROGRAMS MADE IN PLAY (the chip's '+N in play'): which ones -- JAX.progsAfter() lists them (shader name + the material names that use them), and the
// perf button prints the first few, so the warm-up can cover them.
let _progsAt = null; setInterval(() => { if (!_progsAt && typeof PLOAD !== 'undefined' && PLOAD.fade) _progsAt = new Set(renderer.info.programs); }, 1000);
function progsAfter() { if (!_progsAt) return []; const users = new Map(); const P = renderer.properties;
  const look = root => root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue; let pr = null; try { pr = P.get(m).currentProgram; } catch (e) {} if (pr && !_progsAt.has(pr)) { let L = users.get(pr); if (!L) users.set(pr, L = new Set()); L.add((m.name || m.type) + (o.name ? '@' + o.name : '')); } } });
  look(scene); try { look(stage); } catch (e) {}
  return renderer.info.programs.filter(p => !_progsAt.has(p)).map(p => p.name + ': ' + [...(users.get(p) || [])].slice(0, 3).join(', ')); }
setTimeout(() => { if (!window.JAX || typeof perfRow !== 'function') return; window.JAX.progsAfter = progsAfter; window.JAX.RELOADS = RELOADS;
  { const b = document.createElement('button'); b.textContent = 'PROGRAMS MADE IN PLAY (tap: list)'; b.style.whiteSpace = 'normal';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const L = progsAfter(); b.textContent = 'IN PLAY +' + L.length + ': ' + (L.slice(0, 14).join(' | ') || 'none'); console.log('[progs after loader]', L); }); perfRow('PERFORMANCE', b); }
  { const b = document.createElement('button'); b.textContent = 'TOP TEXTURES (tap: list)'; b.style.whiteSpace = 'normal';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { const r = window.JAX.mem(10); b.textContent = 'TEX ' + r.mb + ' MB: ' + r.top.map(([k, v]) => k + ' ' + v).join(' | '); } catch (er) { b.textContent = 'TOP TEXTURES: ' + er.message; } }); perfRow('PERFORMANCE', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'PHONE TEXTURES (not hero / guns): ' + TEXCAP.phone + (TEXCAP.saved ? ' (-' + Math.round(TEXCAP.saved / 1048576) + ' MB)' : '') + ' -- reload'; lb(); setInterval(lb, 3000);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TEXCAP.phone = TEXCAP.phone === 512 ? 1024 : 512; lb(); try { localStorage.setItem('santa.texphone', String(TEXCAP.phone)); } catch (er) {} }); perfRow('PERFORMANCE', b); } }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; for (const [k, lab] of [['sky', 'PHONE SKY 1024'], ['fx', 'PHONE FX SHEETS HALF (smash + clouds)'], ['pm', 'PHONE LIGHTING (PMREM) SMALL'], ['sh', 'PHONE SUN SHADOW 1024'], ['cpu', 'PHONE FIGHT CPU (shadows every 2nd frame, grid wakes 4 nearest)']]) {
  const b = document.createElement('button'), lb = () => b.textContent = lab + ': ' + (PHLOW[k] ? 'ON' : 'OFF') + (MEMSAFE.cap ? '' : ' (phones only)') + ' -- reload'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PHLOW[k] = !PHLOW[k]; lb(); try { localStorage.setItem('santa.phl.' + k, PHLOW[k] ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); } }, 0);
// GEOMETRY DUPLICATES (1276 audit): JAX.geoDups() groups the scene's geometries by content (vertex count + a sample of positions) -- each group of > 1 is the
// same mesh data uploaded more than once.
setTimeout(() => { if (window.JAX) window.JAX.geoDups = (n = 12) => { const G = new Map(), seen = new Set(); scene.traverse(o => { const g = o.geometry; if (!g || seen.has(g) || !g.attributes.position) return; seen.add(g); const P = g.attributes.position, a = P.array, c = P.count;
    let h = c + ':'; for (let i = 0; i < Math.min(a.length, 48); i += 7) h += a[i].toFixed(3) + ','; let L = G.get(h); if (!L) G.set(h, L = []); L.push((o.name || o.type) + '/' + c); });
  const d = [...G.values()].filter(L => L.length > 1).sort((x, y) => y.length * +y[0].split('/').pop() - x.length * +x[0].split('/').pop());
  return { geos: seen.size, dupGroups: d.length, dupExtra: d.reduce((s2, L) => s2 + L.length - 1, 0), top: d.slice(0, n).map(L => L.length + 'x ' + L[0]) }; }; }, 0);
// (1278, his phone in the big fight: cpu 41-51 ms, 15 fps, then the context lost) PHONE FIGHT CPU, measured (iPhone emu, 3 bots, rapid + explosive, firing):
// lookRender = submitting ~400 draws 12-14 ms a frame, the power-up GRID springs (warpTick + wsTick) 1.8 -> 6.2 ms when firing. So on a phone: the sun's shadow map
// redraws every SECOND frame (its pass is a draw of every caster), and the grid takes the 4 nearest rounds (was 8) and 3 power sources (was 6). Switch above.
setTimeout(() => { if (!MEMSAFE.cap || !PHLOW.cpu) return; try { WSH.nearN = Math.min(WSH.nearN, 4); } catch (e) {} try { GPW.maxSrc = Math.min(GPW.maxSrc, 3); } catch (e) {}
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; let fr = 0; const f = () => { fr++; if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = renderer.shadowMap.needsUpdate || (fr & 1) === 0 || selecting; requestAnimationFrame(f); }; requestAnimationFrame(f); }, 0);
// ---------------------------------------------------------------- DRAW CUTS (1286, phones; PERFORMANCE: PHONE DRAW CUTS, on by default)
// (1) SHARED GEOMETRY: JAX.geoDups found 284 extra copies of identical mesh data (8 x one 3600-vertex mesh ...). Every 6 s the scene's STATIC meshes (not
//     skinned / instanced / morphing, not marked dynamic) are grouped by their full vertex data; each copy is pointed at one shared geometry and the copy freed
//     (one GPU buffer instead of N). (2) SHADOWS: a small prop (bounding radius < .45 m) casts none; a bot beyond 22 m casts none (each caster is one more
//     draw in the shadow pass). (3) THE CHIP names spikes: the worst CPU frame of the last ~5 s (SYS.w) when > 50 ms, and the most draws seen with what held them.
const DCUT = { on: (() => { try { return localStorage.getItem('santa.dcut') !== '0'; } catch (e) { return true; } })(), shared: 0, freed: 0, small: 0, dmax: 0, dwhat: '', dT: 0 };
function geoKey(g) { const P = g.attributes.position; if (!P || !P.array) return null; const a = P.array; let h = 0; for (let i = 0; i < a.length; i += 3) h = (h * 31 + Math.round(a[i] * 1000)) | 0;
  return P.count + ':' + (g.index ? g.index.count : 0) + ':' + Object.keys(g.attributes).sort().join(',') + ':' + h + ':' + (g.groups.length); }
function geoSame(a, b) { for (const k in a.attributes) { const x = a.attributes[k], y = b.attributes[k]; if (!y || x.itemSize !== y.itemSize || x.array.length !== y.array.length || x.normalized !== y.normalized) return false;
    const A = x.array, B = y.array; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) return false; }
  if (!!a.index !== !!b.index) return false; if (a.index) { const A = a.index.array, B = b.index.array; if (A.length !== B.length) return false; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) return false; }
  if (a.groups.length !== b.groups.length) return false; for (let i = 0; i < a.groups.length; i++) { const p = a.groups[i], q = b.groups[i]; if (p.start !== q.start || p.count !== q.count || p.materialIndex !== q.materialIndex) return false; } return true; }
function geoShare() { const users = new Map(); scene.traverse(o => { const g = o.geometry; if (!o.isMesh || !g || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || o.morphTargetInfluences || g.morphAttributes && Object.keys(g.morphAttributes).length || g.userData.dyn || o.userData.dyn) return;
    let u = users.get(g); if (!u) users.set(g, u = []); u.push(o); });
  const canon = new Map(); for (const [g, list] of users) { if (g.userData.canon) continue; const k = g.userData.gk || (g.userData.gk = geoKey(g)); /* hashed once per geometry */ if (!k) continue; let C = canon.get(k); if (!C) { canon.set(k, C = []); }
    const twin = C.find(c => c !== g && geoSame(c, g)); if (!twin) { C.push(g); continue; } for (const o of list) o.geometry = twin; twin.userData.canon = 1; DCUT.shared += list.length; g.dispose(); DCUT.freed++; } }
function shadowCuts() { scene.traverse(o => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || o.isInstancedMesh || o.userData.shKeep || o.userData.dcS) return; const g = o.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere();
    const s = o.getWorldScale(_dcV), r = g.boundingSphere.radius * Math.max(s.x, s.y, s.z); if (r < .45) { o.castShadow = false; o.userData.dcS = 1; DCUT.small++; } });
  try { const P = player.pos; for (const B of BOT.list) { const far = !!(B.root && B.root.position.distanceTo(P) > 22); if (B.dcFar === far) continue; B.dcFar = far; (B.root || B.m).traverse(o => { if (o.isMesh) { if (o.userData.dcC === undefined) o.userData.dcC = o.castShadow; o.castShadow = far ? false : o.userData.dcC; } }); } } catch (e) {} }
const _dcV = new THREE.Vector3();
setInterval(() => { if (!DCUT.on || !MEMSAFE.cap || selecting) return; try { geoShare(); } catch (e) { console.warn('[dcut] share', e); } }, 6000);
setInterval(() => { if (!DCUT.on || !MEMSAFE.cap || selecting) return; try { shadowCuts(); } catch (e) {} }, 1000);
{ const f = () => { try { const c = renderer.info.render.calls, now = performance.now(); if (!selecting && !(typeof WARMUP !== 'undefined' && (WARMUP.hold || WARMUP.noDraw)) && c > DCUT.dmax && now - DCUT.dT > 3000) { DCUT.dmax = c; DCUT.dT = now; const by = new Map();   /* (1287) not under the loader: the warm-up draws everything un-culled */
      const lab = q => { if (q.name) return q.name; let nm = ''; const gk = new Map(); let wp = null; q.traverse(x => { if (!nm && x !== q && x.name) nm = x.name; if (x.isMesh) { if (!wp) wp = x.getWorldPosition(new THREE.Vector3()); const k = (x.geometry && x.geometry.type || '').replace('Geometry', '').replace('Buffer', 'Buf') + '/' + (x.material && (x.material.name || x.material.type || '').replace('Material', '').replace('Mesh', '')); gk.set(k, (gk.get(k) || 0) + 1); } });
        const top = [...gk].sort((a, b) => b[1] - a[1])[0]; return (nm ? '[' + nm + ']' : q.type) + (q.userData._by ? '<' + q.userData._by + '>' : '') + (wp ? '@' + Math.round(wp.x) + ',' + Math.round(wp.z) : '') + (top ? ' ' + top[0] : ''); };   /* (1307) an unnamed group: where it is + what it is mostly made of */   /* each top-level object on its own (1287 summed every unnamed Group into one) */
      scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.layers.test(camera.layers)) return; let q = o; while (q.parent && q.parent !== scene) q = q.parent; by.set(q, (by.get(q) || 0) + 1); });
      DCUT.dwhat = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([q, v]) => lab(q).slice(0, 34) + ' ' + v).join(', '); } } catch (e) {} requestAnimationFrame(f); }; requestAnimationFrame(f); }
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { if (SYS.wMs > 50 && SYS.w) { const age = (performance.now() - (SYS.wAt || 0)) / 1000; /* (1393) the chip's spike was the ALL-TIME worst (only the open panel reset it): his three 1392 shots showed one 2.5 s spike, the same one. Now with its age, gone after a minute */ if (age > 60) { SYS.wMs = 0; SYS.w = ''; } else x += '\nspike ' + Math.round(age) + ' s ago: ' + SYS.w.slice(0, 110); } if (DCUT.dmax > 450) x += '\ndraws max ' + DCUT.dmax + ': ' + DCUT.dwhat; } catch (e) {} return fc.call(this, fps, worst, (more || '') + x); })(fpsChip);
setTimeout(() => { if (window.JAX) window.JAX.DCUT = DCUT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'PHONE DRAW CUTS: ' + (DCUT.on ? 'ON (' + DCUT.shared + ' meshes share ' + DCUT.freed + ' freed geos, ' + DCUT.small + ' small props no shadow, far bots no shadow)' : 'OFF') + (MEMSAFE.cap ? '' : ' (phones only)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DCUT.on = !DCUT.on; lb(); try { localStorage.setItem('santa.dcut', DCUT.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.THREE_NS = THREE; window.JAX.THREE_TL = THREE.TextureLoader; } }, 0);   /* (1300) for tools/fx_orient_check.cjs */
// ---------------------------------------------------------------- FRAME GOVERNOR (1309, his phone: 0.75x -- AUTO's floor -- and still 10 fps / 207 ms, then the
// context lost). 10 DRES AUTO steps the resolution every 1.5 s between .75 and its ceiling; at the floor it has nowhere to go. The GOVERNOR (phones, ON by default):
// frames averaging over FGOV.slow (40 ms) for half a second drop the resolution a step at once, down to an EMERGENCY floor (.5); it climbs back only after
// FGOV.calm s of frames under FGOV.ok (30 ms), one step at a time, and hands back to AUTO above .75. Perf PERFORMANCE: FRAME GOVERNOR (santa.gov) + its readout.
const FGOV = { on: (() => { try { const v = localStorage.getItem('santa.gov'); return v === null ? !!MEMSAFE.cap : v === '1'; } catch (e) { return true; } })(), slow: 40, ok: 37, floor: .625, step: .125, calm: 3, t: 0, n: 0, ms: 0, good: 0, drops: 0, low: null };
{ let last = performance.now(); const f = () => { const now = performance.now(), ms = now - last; last = now; requestAnimationFrame(f);
    if (!FGOV.on || selecting || typeof DRES === 'undefined' || (typeof WARMUP !== 'undefined' && (WARMUP.hold || WARMUP.noDraw)) || ms > 2000) { FGOV.t = FGOV.n = FGOV.ms = 0; return; }
    FGOV.t += ms; FGOV.n++; FGOV.ms += ms; if (FGOV.t < 500) return; const avg = FGOV.ms / FGOV.n; FGOV.t = FGOV.n = FGOV.ms = 0; FGOV.avg = avg;
    const set = r => { DRES.r = r; renderer.setPixelRatio(Math.min(devicePixelRatio, r)); renderer.setSize(innerWidth, innerHeight); };
    if (avg > FGOV.slow) { FGOV.good = 0; const to = Math.max(FGOV.floor, Math.min(DRES.r, renderer.getPixelRatio()) - FGOV.step); if (to < renderer.getPixelRatio() - 1e-3) { set(to); FGOV.drops++; FGOV.low = to; DRES.min = Math.min(DRES.min, to); DRES.hold = Math.max(DRES.hold || 0, 60000); } return; }
    if (FGOV.low !== null && avg < FGOV.ok) { FGOV.good += .5; if (FGOV.good >= FGOV.calm) { FGOV.good = 0; const to = Math.min(.75, FGOV.low + FGOV.step);   /* (1321, his 0.50x at 30 fps: the floor was too low (.5 -> .625) and it never climbed (30 ms 'ok' < his 33 ms frames: now 37 ms, 3 s calm) */ set(to); FGOV.low = to >= .75 - 1e-3 ? null : to; DRES.min = FGOV.low === null ? .75 : FGOV.low; } } else if (avg >= FGOV.ok) FGOV.good = 0; };
  requestAnimationFrame(f); }
setTimeout(() => { if (window.JAX) window.JAX.FGOV = FGOV; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'FRAME GOVERNOR: ' + (FGOV.on ? 'ON (res ' + renderer.getPixelRatio().toFixed(2) + 'x' + (FGOV.low !== null ? ' EMERGENCY' : '') + ', ' + Math.round(FGOV.avg || 0) + ' ms, ' + FGOV.drops + ' drops' + (FGOV.clamped ? ', ' + FGOV.clamped + ' writes under the floor held (' + (+FGOV.clampFrom).toFixed(2) + ')' : '') + ')' : 'OFF'); lb(); setInterval(lb, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FGOV.on = !FGOV.on; lb(); try { localStorage.setItem('santa.gov', FGOV.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// ---------------------------------------------------------------- THE JET IN FEWER DRAWS (1309: the jet is always in 'draws max' -- 53 meshes). After 05q jvBuild,
// each moving part's plain child meshes (no children, not a flame / shader, not held by the jet code) are MERGED per material into one mesh: the parts still
// move (arms, gimbals, pods, tail, turret, the spinning miniguns), each is a draw per material instead of a draw per box. Perf: JET MERGE (santa.jetmerge).
const JMERGE = { on: (() => { try { return localStorage.getItem('santa.jetmerge') !== '0'; } catch (e) { return true; } })(), before: 0, after: 0 };
function jetMerge(R) { const held = new Set(); const J = JETV; const grab = v => { if (v && v.isObject3D) held.add(v); };
  for (const k in J) { const v = J[k]; grab(v); if (v && typeof v === 'object' && !v.isObject3D) for (const q in v) grab(v[q]); }
  R.traverse(o => { if (o.userData && o.userData.flame) held.add(o.userData.flame); });
  let n0 = 0; R.traverse(o => { if (o.isMesh) n0++; }); const parents = []; R.traverse(o => { if (o.children.some(c => c.isMesh)) parents.push(o); });
  for (const P of parents) { const by = new Map(); for (const c of P.children) { if (!c.isMesh || c.children.length || held.has(c) || c.material.isShaderMaterial || Array.isArray(c.material) || c.isSkinnedMesh || c.isInstancedMesh) continue; let L = by.get(c.material); if (!L) by.set(c.material, L = []); L.push(c); }
    for (const [mat, L] of by) { if (L.length < 2) continue; try { const gs = L.map(c => { c.updateMatrix(); const g = c.geometry.index ? c.geometry.clone() : c.geometry.clone(); g.applyMatrix4(c.matrix); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g : g; });
        const allIdx = gs.every(g => g.index), G2 = mergeGeometries(allIdx ? gs : gs.map(g => g.index ? g.toNonIndexed() : g)); if (!G2) continue; const m = new THREE.Mesh(G2, mat); m.castShadow = L.some(c => c.castShadow); m.receiveShadow = L.some(c => c.receiveShadow); m.userData.jetMerged = L.length;
        for (const c of L) { P.remove(c); c.geometry.dispose(); } for (const g of gs) g.dispose(); P.add(m); } catch (e) { console.warn('[jetmerge]', e); } } }
  let n1 = 0; R.traverse(o => { if (o.isMesh) n1++; }); JMERGE.before = n0; JMERGE.after = n1; }
setTimeout(() => { try { if (typeof jvBuild === 'function') jvBuild = (f => function () { const had = !!JETV.root; const r = f.apply(this, arguments); if (!had && JETV.root && JMERGE.on) try { jetMerge(JETV.root); } catch (e) { console.warn('[jetmerge]', e); } return r; })(jvBuild);
    if (JETV.root && JMERGE.on && !JMERGE.after) jetMerge(JETV.root); } catch (e) {} if (window.JAX) window.JAX.JMERGE = JMERGE;
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'JET MERGE: ' + (JMERGE.on ? 'ON (' + JMERGE.before + ' -> ' + JMERGE.after + ' meshes)' : 'OFF') + ' -- reload'; lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JMERGE.on = !JMERGE.on; lb(); try { localStorage.setItem('santa.jetmerge', JMERGE.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (1321, his 'the sound went out' after the loss + reload) the AudioContext is RESUMED after a context restore, on every touch, and when the page shows again
// (iOS suspends / interrupts it); the chip says 'audio suspended' / 'interrupted' while it is not running.
function audioWake2() { try { if (typeof AC !== 'undefined' && AC && AC.state !== 'running' && AC.state !== 'closed') { AC.resume().catch(() => {}); audioWake(); /* 06: + the music back */ } } catch (e) {} }
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, audioWake2, { capture: true, passive: true });
renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(audioWake2, 500));
/* (1506, his live 1505: barrel blasts -> freeze -> RESTORING GRAPHICS -> "everything reset except the noise. No noises came back.") On iOS the GPU process that
   dies with the WebGL context also RENDERS Web Audio: after it the AudioContext can come back 'closed' (audio() never makes another, audioWake2 skipped it), or
   'running' with its CLOCK STOPPED (currentTime frozen: silent, and resume() is a no-op). So on a restore (and from the play look tick) the clock is
   measured over .6 s: running + moving = fine; suspended / interrupted = resumed (here, and again on the next touch); closed or a stopped clock = the
   context is REPLACED on the very next touch (audioRestart: the old one closed FIRST, so never two; the decoded sounds and the music come back on the
   new one; a touch, because iOS only starts a new context inside one). AUDR.why on the perf AUDIO line. */
const AUDR = { n: 0, why: '', pend: false, t: 0 }; setTimeout(() => { if (window.JAX) window.JAX.audr = AUDR; }, 0);
function audProbe(tag) { if (typeof AC === 'undefined' || !AC || AUDR.t) return; const C0 = AC, c0 = AC.currentTime, w0 = performance.now(), st0 = AC.state;
  try { if (AC.state !== 'running' && AC.state !== 'closed') AC.resume().catch(() => {}); } catch (e) {}
  AUDR.t = setTimeout(() => { AUDR.t = 0; try { if (!AC || AC !== C0) return; /* (1515) replaced meanwhile: a clock across two contexts reads negative (it queued a 2nd replace) */ const adv = (AC.currentTime - c0) / Math.max(.001, (performance.now() - w0) / 1000);
    if (AC.state === 'running' && adv > .5) { AUDR.why = tag + ': ok (' + st0 + ', clock x' + adv.toFixed(2) + ')'; return; }
    if (AC.state === 'closed' || (AC.state === 'running' && adv < .2)) { AUDR.pend = true; AUDR.pendAC = AC; AUDR.why = tag + ': ctx ' + AC.state + ' clock x' + adv.toFixed(2) + ' -> new context on the next touch'; }
    else AUDR.why = tag + ': ctx ' + AC.state + ' -> resume on the next touch'; console.warn('[audio restore]', AUDR.why); } catch (e) {} }, 600); }
renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => audProbe('gpu restore'), 300));
renderer.domElement.addEventListener('webglcontextlost', () => { AUDR.lost = (AUDR.lost || 0) + 1; });
setInterval(() => { try { if (!selecting && typeof AC !== 'undefined' && AC && (AC.state === 'closed' || (typeof AGT !== 'undefined' && AC.state === 'running' && AGT.adv < .2))) audProbe('play check'); } catch (e) {} }, 5000);
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => { if (!AUDR.pend) return; if (AUDR.pendAC && AUDR.pendAC !== AC) { AUDR.pend = false; return; } /* already replaced */ AUDR.pend = false; AUDR.n++; try { audioRestart(); AUDR.why += ' -> REPLACED (x' + AUDR.n + ')'; } catch (e) { AUDR.why += ' -> replace failed ' + (e && e.message); } }, { capture: true, passive: true });
/* (1330, his 'no sound from the get-go') the chip shows the audio ALWAYS in play: the context state, the master gain when it is 0, what unlocked it (06 AUDIOUNL)
   and the music; a WATCHDOG un-mutes a master left at 0 while nothing holds it (the loader's mute restores a captured value: a second START inside it, or a
   graph rebuild, could capture 0 = silent for good) */
const AUDW = { fixed: 0 };
setInterval(() => { try { if (selecting || !MASTER || (typeof PLOAD !== 'undefined' && PLOAD.mute)) return; /* (1475) no longer skipped under WARMUP.hold: the GPU-restore hold mutes nothing, so a 0 there is a fault too */ if (MASTER.gain.value < .001 && VOL > 0) { MASTER.gain.value = VOL; AUDW.fixed++; console.warn('[audio] master was muted in play: restored'); } } catch (e) {} }, 1000);
fpsChip = (fc => function (fps, worst, more) { let a = ''; try { a = ' · audio ' + (typeof AC !== 'undefined' && AC ? AC.state : 'none (tap)') + (MASTER && MASTER.gain.value < .001 ? ' MUTED' : '') + (typeof AUDIOUNL !== 'undefined' && AUDIOUNL.ev ? ' (' + AUDIOUNL.ev + ')' : '') + (AUDW.fixed ? ' unmuted x' + AUDW.fixed : '') + (typeof SNDQ !== 'undefined' ? ' snd ' + SNDQ.ok + (SNDQ.fail ? ' fail ' + SNDQ.fail : '') : '') + (typeof AUDCHK !== 'undefined' && AUDCHK.done ? ' [' + AUDCHK.why + ']' : '') + (typeof MUSIC !== 'undefined' && MUSIC.on && MUSIC.el ? (MUSIC.el.paused ? ' music paused' : ' music on') : '') + (typeof AGT !== 'undefined' && AGT.pkL !== undefined ? ' out ' + AGT.pkL.toFixed(3) + '/' + AGT.stL + (AGT.adv < .5 ? ' CLOCK x' + AGT.adv.toFixed(2) : '') + ((AGT.bad || (AGT.stL >= 3 && AGT.pkL < 1e-5)) ? ' [' + AGT.chain + ']' : '') : '') + (typeof AUDHEAL !== 'undefined' && AUDHEAL.why ? ' heal: ' + AUDHEAL.why.slice(0, 90) : '') + (typeof AUDR !== 'undefined' && AUDR.why ? ' restore: ' + AUDR.why.slice(0, 90) : ''); } catch (e) {} return fc.call(this, fps, worst, (more || '') + a); })(fpsChip);
// (1321) WHO MADE IT: every object added straight to the scene is stamped with the function that added it (its caller, from the stack) -- the chip's 'draws max'
// labels then name the system behind an unnamed group (so it can be batched safely: a merge must not break code that holds its pieces).
/* (1392) the scene.add stamp moved to 00_core (right after the scene exists) so load-time objects are named too */
// (1322, his res 0.63 -> 0.50x despite the .625 floor) ONE floor for every writer: while the governor is on (phones), no setPixelRatio in play goes under FGOV.floor
// (DRES AUTO, the governor, the title's own TRES all pass through here).
{ const sp = renderer.setPixelRatio.bind(renderer); renderer.setPixelRatio = function (r) { if (FGOV.on && !selecting && r < FGOV.floor - 1e-3) { FGOV.clamped = (FGOV.clamped || 0) + 1; FGOV.clampFrom = r; r = FGOV.floor; } return sp(r); }; }
// ---------------------------------------------------------------- FAR CULL (1392, his draw-call pass: "cull far things -- the sky freighter's draws while
// far, hive builds, jets"). The scene fog (00 scene.fog) paints anything past fog.far fully in the fog colour, so a whole set (a top-level scene child: the
// sky freighter, a hive base, a crane, a robot, a lamp, a kit) whose bounds lie ENTIRELY past fog.far + FARCULL.pad from the camera adds draws and no
// picture. Every FARCULL.ms its bounds (refreshed every 2 s; a moving set's box rides with it in between) are checked; such a set is left out of the main
// render (only during it), and drawn again the moment its box comes back in. Never touched: her (GFROOT), anything huge (> FARCULL.big m: the backdrop, the street grid, the sky), anything we didn't
// hide ourselves, while selecting. The parked jet keeps its own nearer rule (FARCULL.jet m, nobody riding). Perf PERFORMANCE: FAR CULL ON / OFF + how many
// sets / draws it hides now. OFF = the old path (everything drawn; the frustum alone culls).
const FARCULL = { on: (() => { try { return localStorage.getItem('santa.farcull') !== '0'; } catch (e) { return true; } })(), jet: 55, pad: 4, big: 150, ms: 300, n: 0, hid: 0, draws: 0,
  B: new WeakMap(), set: new Set() };
const _fcB = new THREE.Box3(), _fcV = new THREE.Vector3();
function fcBox(o, now) { let r = FARCULL.B.get(o); if (r && now - r.t < 2000) return r; if (!r) { r = { box: new THREE.Box3(), t: 0, n: 0, big: false, p0: new THREE.Vector3() }; FARCULL.B.set(o, r); }
  o.updateMatrixWorld(true); r.box.makeEmpty(); let n = 0;
  o.traverse(m => { if ((m.isMesh || m.isPoints || m.isLine || m.isSprite) && m.geometry) { if (m.isInstancedMesh) { if (m.count < 1) return; if (!m.boundingBox) m.computeBoundingBox(); _fcB.copy(m.boundingBox); }
    else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _fcB.copy(m.geometry.boundingBox); } _fcB.applyMatrix4(m.matrixWorld); if (!_fcB.isEmpty()) r.box.union(_fcB); n++; } });
  r.n = n; r.t = now; r.big = r.box.isEmpty() || r.box.getSize(_fcV).length() > FARCULL.big; r.p0.copy(o.position); return r; }
function farCull() { const F = FARCULL, fog = scene.fog, now = performance.now(); let hid = 0, draws = 0;
  if (!F.on || selecting || !fog || !(fog.far > 0)) { F.set.clear(); F.hid = F.draws = 0; return; }
  const lim = fog.far + F.pad, C = camera.position;
  for (const o of scene.children) { if (o === GFROOT || o.isLight || o.isCamera || (typeof JETV !== 'undefined' && o === JETV.root)) continue;
    if (!o.visible) { F.set.delete(o); continue; } const r = fcBox(o, now); if (r.big || r.n < 2) { F.set.delete(o); continue; }
    _fcB.copy(r.box).translate(_fcV.copy(o.position).sub(r.p0)); /* a set that moved since its box was taken: the box rides along */
    const far = _fcB.distanceToPoint(C) > lim;
    if (far) { if (!F.set.has(o)) F.n++; F.set.add(o); hid++; draws += r.n; } else F.set.delete(o); }
  for (const o of F.set) if (o.parent !== scene) F.set.delete(o); F.hid = hid; F.draws = draws; }
// the hiding happens only AROUND the main scene's render (visible is restored right after): whoever owns a set keeps full say over its own .visible
{ const r0 = renderer.render.bind(renderer), tmp = []; renderer.render = function (s, c) { if (s !== scene || !FARCULL.set.size) return r0(s, c);
    for (const o of FARCULL.set) if (o.visible) { o.visible = false; tmp.push(o); } try { return r0(s, c); } finally { for (const o of tmp) o.visible = true; tmp.length = 0; } }; }
setInterval(() => { try { farCull(); } catch (e) { console.warn('[farcull]', e); } }, FARCULL.ms);
setInterval(() => { try { if (typeof JETV === 'undefined' || !JETV.root) return; const R = JETV.root; const far = FARCULL.on && !selecting && !JETV.ride && R.position.distanceTo(camera.position) > FARCULL.jet;
  if (far && R.visible) { R.visible = false; JETV._farHid = true; FARCULL.n++; } else if (!far && JETV._farHid) { R.visible = true; JETV._farHid = false; } } catch (e) {} }, 400);
setTimeout(() => { if (window.JAX) window.JAX.FARCULL = FARCULL; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'FAR CULL (past the fog; parked jet > ' + FARCULL.jet + ' m): ' + (FARCULL.on ? 'ON (' + FARCULL.hid + ' sets, ~' + FARCULL.draws + ' draws hidden)' : 'OFF'); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FARCULL.on = !FARCULL.on; lb(); try { localStorage.setItem('santa.farcull', FARCULL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (1393) collision micro-bench for the headless runs: each piece of overlaps() timed on a golem-sized box at every live golem
setTimeout(() => { if (!window.JAX) return; window.JAX.mbOv = (n = 2000) => { const G = golems.filter(g => g.alive !== false && g.pos).slice(0, 8), o = [], r = {}; if (!G.length) return 'no golems';
  const t = (k, f) => { const t0 = performance.now(); for (let i = 0; i < n; i++) for (const g of G) f(g.pos.x - .6, g.pos.y + .05, g.pos.z - .6, g.pos.x + .6, g.pos.y + 2.4, g.pos.z + .6); r[k] = +((performance.now() - t0) / (n * G.length) * 1000).toFixed(2); };
  t('all', (a, b, c, d, e, f) => overlaps(a, b, c, d, e, f, o)); t('vox', (a, b, c, d, e, f) => voxOverlaps(a, b, c, d, e, f, o)); t('arr', (a, b, c, d, e, f) => arrOverlaps(a, b, c, d, e, f, o)); t('bk', (a, b, c, d, e, f) => bkOverlaps(a, b, c, d, e, f, o));
  r.golems = G.length; r.static = STATIC.length; r.barrels = barrels.length; r.unit = 'us/call'; return r; }; }, 0);
setTimeout(() => { if (!window.JAX) return; window.JAX.ovCount = (ms = 2000) => new Promise(res => { const f0 = overlaps, by = new Map(); let n = 0; const fr0 = renderer.info.render.frame;
  overlaps = function () { n++; if (n % 7 === 0) { const L = new Error().stack.split('\n'); const m = /at ([\w$.]+) /.exec(L[2] || ''); const k = m ? m[1] : '?'; by.set(k, (by.get(k) || 0) + 7); } return f0.apply(this, arguments); };
  setTimeout(() => { overlaps = f0; const fr = Math.max(1, renderer.info.render.frame - fr0); res({ perFrame: Math.round(n / fr), frames: fr, by: [...by].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => [k, Math.round(v / fr)]) }); }, ms); }); }, 0);
// (1393, his 1392 close-up: "top Golems 42.8" -- not reproduced headless, 8 golems cost ~0.3 ms there) the Golems timer SPLIT: its parts get their own
// per-system times (they show in the top list / spike line as G.spider, G.pose, ...), so the next screenshot says which part it is
setTimeout(() => { try { if (typeof sysW !== 'function') return; spiderUpdate = sysW('G.spider', spiderUpdate); golemPose = sysW('G.pose', golemPose); mechThink = sysW('G.think', mechThink);
  enemyStep = sysW('G.step', enemyStep); golemBlocked = sysW('G.blocked', golemBlocked); mechUnstick = sysW('G.unstick', mechUnstick); mechArm = sysW('G.arm', mechArm); } catch (e) { console.warn('[golem split]', e); } }, 0);
// (1413) bullet micro-bench for the headless runs: bulletHit and each of its checks, timed on misses (points in the air 30 m over her, so nothing is hurt)
setTimeout(() => { if (!window.JAX) return; window.JAX.mbBullet = (n = 3000) => { const P = player.pos, d = new THREE.Vector3(0, 0, 1), r = {}, pts = []; for (let i = 0; i < 64; i++) pts.push(new THREE.Vector3(P.x + (i % 8) * 3 - 12, P.y + 30, P.z + Math.floor(i / 8) * 3 - 12));
  const t = (k, f) => { const t0 = performance.now(); for (let i = 0; i < n; i++) f(pts[i & 63]); r[k] = +((performance.now() - t0) / n * 1000).toFixed(2); };
  const S = (k, f) => { try { t(k, f); } catch (e) { r[k] = 'err ' + e.message.slice(0, 40); } };
  S('ALL', p => bulletHit(p, d, 0)); S('bot', p => BOT.list.length && botShot(p, d, 0)); S('drone', p => droneShot(p, d, 0)); S('kasa', p => kasaShot(p)); S('flyer', p => flyerShot(p)); S('puzzle', p => puzzleShot(p, d, 0)); S('slamp', p => slampShot(p)); S('cube', p => cubeShot(p));
  S('centi', p => centiShot(p, 0)); S('centiB', p => centiBullet(p, d, 0)); S('pad', p => padAt(p)); S('sfCargo', p => typeof sfCargoShot === 'function' && sfCargoShot(p)); S('crane', p => craneAt(p)); S('hive', p => hiveAt(p)); S('prop', p => propAt(p)); S('vox', p => voxShot(p, d));
  S('golemLoop', p => { for (const G of golems) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .6) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.6)) return 1; });
  S('static', p => { for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return 1; });
  r.golems = golems.length; r.static = STATIC.length; r.barrels = barrels.length; r.bullets = bullets.length; r.unit = 'us/call'; return r; }; }, 0);
setTimeout(() => { if (!window.JAX) return; window.JAX.mbBullets = (dt = 1 / 6, rounds = 24) => { const out = {}; const P = player.pos, b0 = bullets.length;
  for (const on of [false, true]) { BHN.on = on; let ms = 0, steps = 0; for (let rep = 0; rep < 5; rep++) { for (let i = 0; i < rounds; i++) { const a = i / rounds * Math.PI * 2; fireBullet(new THREE.Vector3(P.x, P.y + 1.4, P.z), new THREE.Vector3(Math.sin(a), .02, Math.cos(a)), GUNS.shotgun); }
      while (bullets.length > b0) { const t0 = performance.now(); updateBullets(dt); ms += performance.now() - t0; steps++; if (steps > 5000) break; } }
    out[on ? 'on' : 'off'] = { msPerFrame: +(ms / steps).toFixed(2), frames: steps }; }
  BHN.on = true; out.static = STATIC.length; out.golems = golems.length; return out; }; }, 0);
setTimeout(() => { if (!window.JAX) return; window.JAX.mbBulFixed = (n = 200) => { const r = {}; const t = (k, f) => { const t0 = performance.now(); for (let i = 0; i < n; i++) f(); r[k] = +((performance.now() - t0) / n).toFixed(3); };
  t('updateBullets0', () => { const L = bullets.splice(0); updateBullets(1 / 20); bullets.push(...L); }); t('ehitSweep', () => ehitSweep()); t('ehitTick', () => ehitTick(1 / 20)); t('streakTick', () => streakTick(1 / 20)); t('slampTick', () => slampTick(1 / 20)); r.unit = 'ms/call'; return r; }; }, 0);
// (1415) explosion storm probe for the headless runs: n blasts round her (explode + a barrel's break), then what they left: textures / geometries / programs /
// materials / transparent meshes in the scene, and any material with transmission (a whole extra scene pass a frame in three)
setTimeout(() => { if (!window.JAX) return; const snap = () => { const I = renderer.info, mats = new Set(); let tr = 0, trans = 0, meshes = 0; scene.traverseVisible(o => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; meshes++; for (const m of [].concat(o.material)) { if (!m) continue; mats.add(m); if (m.transparent) tr++; if (m.transmission > 0) trans++; } });
    return { tex: I.memory.textures, geo: I.memory.geometries, progs: I.programs.length, mats: mats.size, visMeshes: meshes, transparent: tr, transmission: trans, calls: I.render.calls }; };
  window.JAX.fxStorm = async (n = 20) => { const a = snap(), P = player.pos; for (let i = 0; i < n; i++) { const q = new THREE.Vector3(P.x + Math.sin(i) * 5, P.y + 1, P.z + 4 + Math.cos(i) * 3); try { explode(q, 3.2, .3, 0, false, i % 2 ? 'boom' : 'plasma'); if (i % 3 === 0 && typeof barrelBreak === 'function') barrelBreak({ pos: q, ry: 0 }); } catch (e) {} await new Promise(r => setTimeout(r, 150)); }
    const b = snap(); await new Promise(r => setTimeout(r, 6000)); return { before: a, during: b, after6s: snap() }; }; }, 0);
// (1416) long-session hooks for the headless texture-budget runs: back to the title (the pause menu's QUIT), the select screen's step
setTimeout(() => { if (window.JAX) window.JAX.sess = { quit: () => pmQuit(), step: d => selStep(d), sel: () => selecting, show: i => selShow(i), idx: () => selIdx, n: () => CHARS.length }; /* (1561) show = what a wheel landing calls (08 twLand) */ }, 0);
// (1416) JAX.memLabels(): GPU textures counted by label (what drew them + size), for start-vs-end diffs in the headless runs
setTimeout(() => { if (window.JAX) window.JAX.memLabels = () => { const g = {}; for (const v of GMEM.m.values()) g[v.lab] = (g[v.lab] || 0) + 1; return g; }; }, 0);
// ---------------------------------------------------------------- FX IDLE RELEASE + MEM line (1416, his 1412 context loss at 243 tex / 215 MB). A long
// headless session (title, 8 heroes, play, bike, jet, every weapon, title, play again; and a 160 s ride) showed texture MB does NOT grow in play
// (206 -> 208 MB); the count does, by 8 x 8 bone textures of the live enemies (~1 KB each). The weight is the base, and its biggest block is the effect
// flipbooks (shader textures: ~72 MB at 1024 x 1024, ~24 MB at 512) -- most of them idle most of the time (the dodge sheets, the walker jets, the smash
// cards...). ON (phones): a shader texture not drawn for FXREL.idle s gives its GPU copy back (texture.dispose: the image is kept, three uploads it again on
// its next draw -- one upload then, never a black sprite). Only textures with a live image (never a released / closed bitmap). The chip's MEM line: GPU
// textures / MB and the top 3 by size. Perf PERFORMANCE: FX IDLE RELEASE (santa.fxrel).
// (1425) PLAY SETTLED: seconds she has been in play since the cover lifted (0 on the title / under the loader's hold). The memory / merge jobs below wait for
// PLAYT.need s of it -- nothing of theirs runs through START and the load (the memory peak his STORY crash on 1424 hit) -- and never run in LOW memory mode.
const PLAYT = { s: 0, need: 20 }; setInterval(() => { try { PLAYT.s = selecting || (typeof WARMUP !== 'undefined' && WARMUP.hold) ? 0 : PLAYT.s + .5; } catch (e) {} }, 500);
const playSettled = () => PLAYT.s >= PLAYT.need && !MEMSAFE.low;
const FXREL = { on: TRICKS.on && (() => { try { const v = localStorage.getItem('santa.fxrel'); return v === null ? !!MEMSAFE.cap : v === '1'; } catch (e) { return true; } })(), idle: 45, n: 0, mb: 0, T: new Map() };
{ const R = renderer, rbd = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, geo, mat, obj) { if (mat && mat.isShaderMaterial && mat.uniforms) { let L = mat.userData._fxT;
      if (L === undefined) { L = []; for (const k in mat.uniforms) { const v = mat.uniforms[k] && mat.uniforms[k].value; if (v && v.isTexture && !v.isRenderTargetTexture) L.push(v); } mat.userData._fxT = L; }
      if (L.length) { const now = performance.now(); for (const t of L) { FXREL.T.set(t, now); t.userData._fxHeld = false; } } }
    else if (mat && mat.map && FXREL.T.has(mat.map)) { FXREL.T.set(mat.map, performance.now()); mat.map.userData._fxHeld = false; } /* the same sheet on a plain material: in use too */
    return rbd.apply(this, arguments); }; }
function fxImgOk(t) { const im = t.image; if (!im) return false; if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) return im.width > 0; return (im.width || im.naturalWidth || 0) > 0; }
setInterval(() => { if (!FXREL.on || !playSettled()) return; const now = performance.now();
  for (const [t, at] of FXREL.T) { if (t.userData._fxHeld || now - at < FXREL.idle * 1000) continue; if (t.userData.memRel || !fxImgOk(t)) { FXREL.T.delete(t); continue; }
    const im = t.image, w = im.width || im.naturalWidth || 0, h = im.height || im.naturalHeight || 0; try { t.dispose(); t.userData._fxHeld = true; FXREL.n++; FXREL.mb += w * h * 4 / 1048576; } catch (e) {} } }, 5000);
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { if (window.JAX && JAX.mem) { const m = JAX.mem(3); x = '\nMEM ' + m.n + ' tex ' + m.mb + ' MB: ' + m.top.map(([k, b]) => k.replace(/\/[^ ]*/, '').slice(0, 14) + ' ' + b).join(', ') + (FXREL.on ? ' · fx idle freed ' + FXREL.n : ''); } } catch (e) {} return fc.call(this, fps, worst, (more || '') + x); })(fpsChip);
setTimeout(() => { if (window.JAX) window.JAX.FXREL = FXREL; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'FX IDLE RELEASE: ' + (FXREL.on ? 'ON (' + FXREL.idle + ' s unused -> GPU copy freed; ' + FXREL.n + ' so far, ~' + Math.round(FXREL.mb) + ' MB)' : 'OFF (every sheet stays on the GPU)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FXREL.on = !FXREL.on; lb(); try { localStorage.setItem('santa.fxrel', FXREL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// ---------------------------------------------------------------- SET MERGE (1417, draw-call slice 2; his 1392 chip: "sky freighter 63-64, Group@-3,-68 36,
// Group<hiveBuild> 32-33, crane 30"). Inside a top-level set, the plain parts that NEVER move or blink (same place in the set, same material, shown, for
// SETM.calm s) are merged: one mesh per material in the set (it rides with the set: the freighter's drift, a hive's bob). Guarded: every second each merged
// part is checked -- moved inside its set, shown / hidden by its owner, material swapped, or taken out -- and that merge is UNDONE at once (the parts back,
// marked never to merge again). Never: skinned / instanced / transparent / morphing parts, her, the parked jet (its own merge), enemies, pickups, bots.
// Perf PERFORMANCE: SET MERGE ON / OFF (santa.setm); OFF undoes every merge (the old path).
const SETM = { on: TRICKS.on && (() => { try { return localStorage.getItem('santa.setm') !== '0'; } catch (e) { return true; } })(), calm: 4, minN: 3, sets: new Map(), merged: 0, saved: 0, undone: 0,
  skipBy: /^(addGolem|spawnRobot|spawnKasa|spawnFlyer|spawnWasp|botMake|lootDrop|addJetPickup|jvBuild|spawnCenti|L976)$/ };
const _smI = new THREE.Matrix4(), _smR = new THREE.Matrix4();
function smRel(R, o, out) { return out.copy(_smI.copy(R.matrixWorld).invert()).multiply(o.matrixWorld); }
function smSame(a, b) { const x = a.elements, y = b.elements; for (let i = 0; i < 16; i++) if (Math.abs(x[i] - y[i]) > 1e-4) return false; return true; }
function smCand(o) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.userData._mgNo || o.userData._mgHid || o.morphTargetInfluences) return false; const m = o.material;
  if (!m || Array.isArray(m) || m.transparent || m.isShaderMaterial || m.isRawShaderMaterial || !o.geometry || !o.geometry.attributes.position || o.geometry.morphAttributes.position) return false;
  for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }
function smUndo(S, G, keep) { if (G.mesh) { if (G.mesh.parent) G.mesh.parent.remove(G.mesh); G.mesh.geometry.dispose(); G.mesh = null; } for (const o of G.parts) { if (o.userData._mgHid) { o.userData._mgHid = false; o.visible = true; } if (!keep) o.userData._mgNo = true; } /* keep: the switch / the set leaving -- not the part's fault */
  SETM.saved -= G.parts.length - 1; if (!keep) SETM.undone++; S.groups.splice(S.groups.indexOf(G), 1); }
function smMerge(R, S) { R.updateMatrixWorld(true); const now = performance.now(), byKey = new Map();
  R.traverse(o => { if (!smCand(o)) { if (!o.userData._mgHid) S.seen.delete(o); return; } /* a part seen hidden (a blink) starts its calm over */ const rel = smRel(R, o, new THREE.Matrix4()), seen = S.seen.get(o);
    if (!seen || !smSame(seen.rel, rel)) { S.seen.set(o, { rel, t: now }); return; } if (now - seen.t < SETM.calm * 1000) return;
    const g = o.geometry, sig = Object.keys(g.attributes).sort().join(',') + (g.index ? ':i' : ':n'), k = o.material.uuid + '|' + sig + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + o.renderOrder;
    let L = byKey.get(k); if (!L) byKey.set(k, L = []); L.push([o, rel]); });
  for (const L of byKey.values()) { if (L.length < SETM.minN) continue; let geo = null;
    try { geo = mergeGeometries(L.map(([o, rel]) => { const c = o.geometry.clone(); c.applyMatrix4(rel); return c; }), false); } catch (e) { geo = null; } if (!geo) { for (const [o] of L) o.userData._mgNo = true; continue; }
    const o0 = L[0][0], M = new THREE.Mesh(geo, o0.material); M.castShadow = o0.castShadow; M.receiveShadow = o0.receiveShadow; M.renderOrder = o0.renderOrder; M.name = 'set merge'; M.userData._mgM = true; M.userData.noFar = true; R.add(M);
    const G = { mesh: M, parts: L.map(x => x[0]), rel: L.map(x => x[1]), mat: o0.material }; for (const o of G.parts) { o.visible = false; o.userData._mgHid = true; } S.groups.push(G); SETM.merged++; SETM.saved += L.length - 1; } }
function smCheck(R, S) { R.updateMatrixWorld(true); for (const G of [...S.groups]) { let bad = false;
    for (let i = 0; i < G.parts.length && !bad; i++) { const o = G.parts[i]; let q = o; while (q && q !== R) q = q.parent; if (!q || o.visible || o.material !== G.mat || !smSame(smRel(R, o, _smR), G.rel[i])) bad = true; }
    if (bad) smUndo(S, G); } }
setInterval(() => { try { if (selecting) return;
    if (!SETM.on) { for (const [R, S] of SETM.sets) { for (const G of [...S.groups]) smUndo(S, G, true); S.seen.clear(); } return; }
    for (const [R, S] of SETM.sets) { if (R.parent !== scene) { for (const G of [...S.groups]) smUndo(S, G, true); SETM.sets.delete(R); continue; } smCheck(R, S); }
    for (const R of scene.children) { if (R === GFROOT || (typeof JETV !== 'undefined' && R === JETV.root) || !R.visible || SETM.skipBy.test(R.userData._by || '') || R.isMesh) continue;
      if (!playSettled()) continue; /* (1425) no NEW merging through START + the load, or in LOW (the checks above still run) */
      let S = SETM.sets.get(R); if (!S) { let n = 0; R.traverse(o => { if (o.isMesh && !o.isInstancedMesh) n++; }); if (n < 6) continue; SETM.sets.set(R, S = { seen: new Map(), groups: [] }); } smMerge(R, S); } }
  catch (e) { console.warn('[setmerge]', e); } }, 1000);
setTimeout(() => { if (window.JAX) window.JAX.SETM = SETM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SET MERGE: ' + (SETM.on ? 'ON (' + SETM.merged + ' merges, ~' + SETM.saved + ' draws saved; ' + SETM.undone + ' undone)' : 'OFF (every part its own draw)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SETM.on = !SETM.on; lb(); try { localStorage.setItem('santa.setm', SETM.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (1430) back on the title from play (QUIT): the title watch again (00 MEMSAFE: 'title' until the tab hides or START)
setTimeout(() => { try { pmQuit = (f => function () { try { MEMSAFE.mark('title'); } catch (e) {} return f.apply(this, arguments); })(pmQuit); } catch (e) {} }, 0);
// ---------------------------------------------------------------- BLACK BOX (1437, after his 1436 kill: "stop guessing"). Every 2 s the run's state goes to
// localStorage (santa.bb): build, stage (title / loading / play), seconds in it, JS heap (where the browser has it), GPU textures n / MB, geometries, decoded
// audio MB, draws, the memory mode, and the last 3 events (hero, weapon, vehicle, power-up, blasts). santa.bbok = 0 while the page lives, 1 when it hides /
// closes cleanly. A boot that finds 0 = the last run DIED: a chip on the title "LAST RUN DIED: <stage> at <t>s · <MB> · <events>" for 12 s, and the record
// goes to the last-5 list (santa.bblog) -- perf DEBUG: BLACK BOX (tap: show the last 5).
const BB = { ev: [], st: '', t0: performance.now(), last: null, died: null };
function bbEv(s) { BB.ev.push(s); if (BB.ev.length > 3) BB.ev.shift(); }
try { const S = window.JAXSPLASH; if (S) bbEv('SPLASH ' + (S.played ? 'play' : 'skip: ' + (S.why || '?')) + (S.style === 'SIMPLE' ? ' (simple)' : '')); } catch (e) {}   /* (2061) the boot sting's decision + reason (splash.js; the last 6 in santa.splashLog) */
/* (1557, his 1553 "title at 0s" death) the record is written every 2 s at best, and not at all while boot loading holds the main thread -- so its t can be far
   behind the real moment of death. A HEARTBEAT (santa.bbhb, every 0.5 s: uptime, visibility, what was on the GPU) says how long the page really lived and
   whether it was in the FOREGROUND; the chip says "died in foreground" or "closed / killed in background", and chains the death before it. */
try { const ok = localStorage.getItem('santa.bbok'), rec = localStorage.getItem('santa.bb'); let hb = null; try { hb = JSON.parse(localStorage.getItem('santa.bbhb') || 'null'); } catch (e) {}
  if (ok === '0' && rec) { const r = JSON.parse(rec); if (hb && hb.b === r.b) { r.hb = hb; r.gapS = Math.round((Date.now() - hb.at) / 1000); r.kind = hb.vis === 'hidden' ? 'closed / killed in background' : 'died in foreground'; r.bg = hb.vis === 'hidden' ? 1 : 0; } if (!r.bg) BB.died = r; /* (1571) a background kill: in the chain (bg), no card */ const L = JSON.parse(localStorage.getItem('santa.bblog') || '[]'); L.push(r); localStorage.setItem('santa.bblog', JSON.stringify(L.slice(-5))); } localStorage.setItem('santa.bbok', '0'); } catch (e) {}
const bbClean = v => { try { localStorage.setItem('santa.bbok', v); } catch (e) {} };
addEventListener('pagehide', () => bbClean('1'));
setInterval(() => { try { localStorage.setItem('santa.bbhb', JSON.stringify({ at: Date.now(), up: Math.round(performance.now() / 100) / 10, vis: document.visibilityState, b: typeof BUILD !== 'undefined' ? BUILD : '?', st: BB.st || 'boot', progs: renderer.info.programs.length, ntex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, step: typeof BBSTEP !== 'undefined' ? BBSTEP.s : '', rb: gmemRbMB(), big: GMEM.big })); } catch (e) {} }, 500); document.addEventListener('visibilitychange', () => bbClean(document.hidden ? '1' : '0'));
const bbLine = r => r ? (r.st + (r.step ? ' [' + r.step + ']' : '') + (r.ovb ? ' · ' + r.ovb : '') + ' at ' + r.t + 's' + (r.progs ? ' · progs ' + r.progs : '') + (r.adec ? ' · adec ' + r.adec : '') + ' · tex ' + r.tex + ' MB/' + r.ntex + ' · aud ' + r.aud + ' MB · geo ' + r.geo + (r.heap ? ' · heap ' + r.heap + ' MB' : '') + ' · ' + r.mode + ' · b' + r.b + (r.ev && r.ev.length ? ' · ' + r.ev.join(', ') : '')) : '';
setInterval(() => { try { const st = selecting ? 'title' : (typeof WARMUP !== 'undefined' && WARMUP.hold) ? 'loading' : 'play'; if (st !== BB.st) { BB.st = st; BB.t0 = performance.now(); bbEv(st); }
    const now = performance.now(); if (st !== 'loading' && now - (BB.wAt || 0) < 1900) return; BB.wAt = now; /* (1446) every 0.5 s while loading, 2 s otherwise */
    const m = JAX.mem ? JAX.mem(1) : { mb: 0, n: 0 }; let aud = 0; try { const A = JAX.audioinfo && JAX.audioinfo(); aud = A ? +(((A.pcm || (A.q2 && A.q2.bytes) || 0)) / 1048576).toFixed(1) : 0; } catch (e) {}
    const k = { b: (typeof BUILD !== 'undefined' ? BUILD : '?'), st, t: Math.round((performance.now() - BB.t0) / 1000), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0, tex: Math.round(m.mb), ntex: m.n,
      geo: renderer.info.memory.geometries, aud, draws: renderer.info.render.calls, mode: MEMSAFE.low ? 'LOW(' + MEMSAFE.why + ')' : 'NORMAL', ev: BB.ev.slice(), step: st === 'loading' ? BBSTEP.s : '', progs: renderer.info.programs.length, adec: typeof SNDQ !== 'undefined' ? SNDQ.live : 0, ovb: BB.ovb || '' }; /* (1737) the loader's over-budget note, kept apart from the 3 rolling events */
    // events by change: hero, weapon, vehicle, power-ups
    const sig = { h: typeof charId !== 'undefined' ? charId : '', w: typeof weapon === 'function' ? weapon() : '', v: (typeof JETV !== 'undefined' && JETV.ride ? 'jet' : '') + (typeof BIKE !== 'undefined' && BIKE.ride ? 'bike' : ''), p: typeof PW !== 'undefined' ? Object.keys(PW.on).join('+') : '' };
    if (BB.last) { if (sig.h !== BB.last.h) bbEv('hero ' + sig.h); if (sig.w !== BB.last.w) bbEv('gun ' + sig.w); if (sig.v !== BB.last.v) bbEv(sig.v ? 'ride ' + sig.v : 'off vehicle'); if (sig.p !== BB.last.p && sig.p) bbEv('power ' + sig.p); }
    BB.last = sig; k.ev = BB.ev.slice(); localStorage.setItem('santa.bb', JSON.stringify(k)); } catch (e) {} }, 500);
setTimeout(() => { try { explode = (f => function () { BB.boom = (BB.boom || 0) + 1; if (BB.boom % 5 === 1) bbEv('blast x' + BB.boom); return f.apply(this, arguments); })(explode); } catch (e) {} }, 0);
setTimeout(() => { if (window.JAX) window.JAX.BB = BB;
  if (BB.died) { const D = BB.died, H = D.hb; let prev = null; try { const L = JSON.parse(localStorage.getItem('santa.bblog') || '[]').filter(x => !x.bg); prev = L.length > 1 ? L[L.length - 2] : null; /* (1571) the real death before it, past any background kills */ } catch (e) {}
    const d = document.createElement('div'); d.textContent = 'LAST RUN DIED' + (D.kind ? ' (' + D.kind + ')' : '') + ': ' + bbLine(D) + (H ? ' · last alive ' + H.up + 's after launch, ' + H.st + (H.step ? ' [' + H.step + ']' : '') + ', progs ' + H.progs + ' tex ' + H.ntex + ' geo ' + H.geo + (H.rb != null ? ' rb ' + H.rb + ' MB' : '') + (H.big ? ' · last big alloc: ' + H.big : '') : '') + (MEMSAFE.low ? ' — SAFE MODE (' + MEMSAFE.why + ')' : '') + (prev ? '\nBEFORE THAT: ' + (prev.kind ? '(' + prev.kind + ') ' : '') + bbLine(prev) : '');
    d.style.whiteSpace = 'pre-wrap';
    d.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 6px);z-index:9999;font:600 11px/1.35 monospace;color:#ffd6f0;background:rgba(40,0,30,.82);border:1px solid #ff3aa0;border-radius:6px;padding:6px 8px;pointer-events:none';
    document.body.appendChild(d); setTimeout(() => d.remove(), 12000); }
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'BLACK BOX: LAST RUNS DIED (tap)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); let L = []; try { L = JSON.parse(localStorage.getItem('santa.bblog') || '[]'); } catch (er) {} b.textContent = L.length ? L.slice().reverse().map((r, i) => (i + 1) + ') ' + (r.bg ? '[bg] ' : '') + bbLine(r)).join('\n') : 'BLACK BOX: no deaths recorded'; b.style.whiteSpace = 'pre-wrap'; b.style.textAlign = 'left'; });
  perfRow('DEBUG', b); }, 0);
/* (1649, his 'subtle hitches mid-battle') the expanded chip's HITCH LOG: the last 3 frames over 50 ms in play -- how long ago, how long, and the cause tag
   (compile xN = a shader compile / texture upload in that frame, else the system that took the most) -- so he can read it off the phone */
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { const L = SYS.spikes.filter(s => !/^\[loader\]/.test(s[1])).slice(-3).reverse(), now = performance.now();
    if (L.length) x = '\nHITCHES ' + L.map(([t, d]) => { const ms = parseInt(d, 10) || 0, m = d.match(/\(\+(\d+) compiles/), top = ((d.split('=')[1] || '').trim().split(',')[0] || '').replace(/\s*\d+$/, '');
      return Math.round((now - t) / 1000) + 's ago ' + ms + 'ms ' + (m ? 'compile x' + m[1] : top || '?'); }).join(' · '); } catch (e) {} return fc.call(this, fps, worst, (more || '') + x); })(fpsChip);
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { if (MEMSAFE.low) x = '\nMEMORY ' + (/^after/.test(MEMSAFE.why || '') ? 'SAFE MODE ' + MEMSAFE.why + ' (cap ' + MEMSAFE.cap + ')' : 'LOW (' + MEMSAFE.why + ')'); } catch (e) {} return fc.call(this, fps, worst, (more || '') + x); })(fpsChip);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MEMORY TRICKS: ' + (TRICKS.on ? 'ON (fx release, set merge, restore hold, voice freeing, load lean)' : 'OFF (pre-1413 behaviour; caps + pre-warms kept)') + ' -- reload';
  lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TRICKS.on = !TRICKS.on; lb(); try { localStorage.setItem('santa.memtricks', TRICKS.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.RSZ = RSZ; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RESIZE SETTLE: ' + (RSZ.on ? 'ON (' + RSZ.n + ' resize events -> ' + RSZ.applied + ' reallocations)' : 'OFF (reallocate on every event)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RSZ.on = !RSZ.on; lb(); try { localStorage.setItem('santa.rsz', RSZ.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (1471) first-use probe hooks for the headless runs: a loot roll and an RPG-sized blast into the nearest block stack
setTimeout(() => { if (!window.JAX) return; window.JAX.fu = { loot: (src = 'crate') => { const P = player.pos; lootRoll(new THREE.Vector3(P.x + 2, P.y + .5, P.z + 2), src); },
  rpgBlocks: () => { let best = null, bd = 1e9; const P = player.pos; for (const c of cells.values()) { const x = c.i * CELL, z = c.k * CELL, d = Math.hypot(x - P.x, z - P.z); if (c.j > 2 && d < bd) { bd = d; best = c; } }
    if (!best) return 'no blocks'; const q = new THREE.Vector3(best.i * CELL, best.j * CELL, best.k * CELL); explode(q, 2.3, 1, 0, false, 'boom'); return 'at ' + bd.toFixed(1) + ' m'; } }; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'RESTORE LIGHT: ' + (RSTL.on ? 'ON (after a GPU loss: compile only what is near + in view' + (RSTL.last ? ', last ' + RSTL.last + ' sets' : '') + ')' : 'OFF (compile + warm everything)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RSTL.on = !RSTL.on; lb(); try { localStorage.setItem('santa.rstl', RSTL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
// (1506) chain test hook: n barrels in a row beside her, the first one lit (his 1505 crash: melee -> a barrel -> a 3-barrel chain -> launched)
setTimeout(() => { if (window.JAX) window.JAX.fu = Object.assign(window.JAX.fu || {}, { chain: (n = 3) => { const P = player.pos, L = []; for (let i = 0; i < n; i++) { addBarrel(P.x + 2 + i * 1.1, P.z + 1.5, P.y); L.push(barrels[barrels.length - 1]); } if (L[0]) L[0].fuse = .001; return L.length; } }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.TEXFMT = TEXFMT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'TEXTURES: ' + (TEXFMT.ktx2 ? 'KTX2 (' + TEXFMT.n + ' models from their compressed copies)' : 'OLD (png / jpg / webp, raw RGBA on the GPU)') + ' -- reload'; lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TEXFMT.ktx2 = !TEXFMT.ktx2; lb(); try { localStorage.setItem('santa.texfmt', TEXFMT.ktx2 ? 'KTX2' : 'OLD'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
// (1530) MAP AUDIT (tools/stress.mjs): every visible mesh whose material came from a GLB WITH a colour map (userData.srcMap, set at load) but draws with
// none now -- a merge / clone / swap path that dropped .map (his walkers / wasps class). JAX.mapAudit() -> [{ name, set, mat }]
setTimeout(() => { if (!window.JAX) return; window.JAX.mapAudit = () => { const out = [], seen = new Set(); scene.traverseVisible(o => { if (!o.isMesh || !o.material) return; for (const m of [].concat(o.material)) { if (!m || seen.has(m)) continue; seen.add(m);
    if (m.userData && m.userData.srcMap && !m.map) { let q = o; while (q.parent && q.parent !== scene) q = q.parent; out.push({ name: o.name || o.type, set: (q.name || q.userData._by || q.type).slice(0, 30), mat: (m.name || m.type).slice(0, 30) }); } } }); return out; }; }, 0);
/* (1916, Colin in the hub on 1915: "mostly 29-30, at one point ~18, can't tell what I was looking at or what was loading") SPIKE CATCHER: every frame in play
   notes its interval + CPU, draws / tris, new programs + texture uploads (+ VIDEO frames uploaded) with their owners, the top 3 systems, the hub event in flight
   and the camera; it keeps the WORST FRAME and the WORST 1 s WINDOW (lowest fps, with that window's worst frame). Shown under the expanded FPS chip, STICKY
   until tapped (tap = clear), so it can be screenshotted. Perf PERFORMANCE: SPIKE CATCHER ON / OFF (santa.spkc) */
const SPK = { on: (() => { try { return localStorage.getItem('santa.spkc') !== '0'; } catch (e) { return true; } })(), last: 0, cpuL: 0, dc: 0, tc: 0, cu: 0, vid: 0, vidF: 0, win: { t0: 0, n: 0, worst: null }, wf: null, ww: null, el: null };
{ const gl = renderer.getContext(), ti = gl.texImage2D, tsi = gl.texSubImage2D, V = s => typeof HTMLVideoElement !== 'undefined' && s instanceof HTMLVideoElement;
  gl.texImage2D = function () { const a = arguments; if (V(a[5]) || V(a[8])) SPK.vid++; return ti.apply(this, a); };
  gl.texSubImage2D = function () { const a = arguments; if (V(a[6]) || V(a[8])) SPK.vid++; return tsi.apply(this, a); }; }
function spkHub() { const o = []; try { if (typeof CON !== 'undefined' && CON.on) { if (CON.arm) o.push('pad ' + CON.arm); if (CONRV.ph) o.push('reveal ' + CONRV.ph); if (CONW.t >= 0) o.push('warp'); if (CONDM.t >= 0) o.push('dim'); if (CONSD.ph) o.push('dive ' + CONSD.ph); if (CONAR.ph) o.push('arrive ' + CONAR.ph); if (CONIN.ph) o.push('entry ' + CONIN.ph); if (CON.camOv) o.push('cam'); if (CONDSC.k > .01) o.push('dest ' + CONDSC.k.toFixed(1)); if (IRH.holoLoading && !IRH.holo) o.push('holo load'); if (CON.st && CON.st !== 'hall') o.push(CON.st); } } catch (e) {}
  try { if (typeof PLOAD !== 'undefined' && PLOAD.on) o.push('LOADER'); if (BBSTEP.s) o.push('[' + BBSTEP.s + ']'); } catch (e) {} return o.join(' · '); }
const _spkD = new THREE.Vector3();
sysFrameEnd = (f => function (cpu) { const r = f(cpu); try { if (!SPK.on || selecting) { SPK.last = 0; return r; } const now = performance.now(), I = renderer.info, dc = I.render.calls - SPK.dc, tc = I.render.triangles - SPK.tc; SPK.dc = I.render.calls; SPK.tc = I.render.triangles;
    const cu = CUPL.c + CUPL.u - SYS.c0, vid = SPK.vid - SPK.vidF; SPK.vidF = SPK.vid; const dt = SPK.last ? now - SPK.last : 0; SPK.last = now; if (!dt || dt > 2000) return r;
    let fr = null; const mk = () => fr || (fr = (() => { camera.getWorldDirection(_spkD); const p = camera.position; const top = [...SYS.f].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => k.replace(/^update/, '').replace(/Tick$/, '') + ' ' + v.toFixed(0)).join(', ');
      return { ms: Math.round(dt), cpu: Math.round(cpu), draws: dc, tris: Math.round(tc / 1000) + 'k', cu, cuWho: cu ? [...CUPL.fm].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => v + ' ' + k.slice(0, 24)).join(', ') : '', vid, top, hub: spkHub(),
        cam: [p.x, p.y, p.z].map(v => v.toFixed(0)).join(',') + ' -> ' + [p.x + _spkD.x * 10, p.y + _spkD.y * 10, p.z + _spkD.z * 10].map(v => v.toFixed(0)).join(','), at: Math.round(now / 1000) }; })());
    if (!SPK.wf || dt > SPK.wf.ms) SPK.wf = mk(); const W = SPK.win; if (!W.t0) W.t0 = now; W.n++; if (!W.worst || dt > W.worst.ms) W.worst = mk();
    if (now - W.t0 >= 1000) { const fps = Math.round(W.n * 1000 / (now - W.t0)); if (!SPK.ww || fps < SPK.ww.fps) SPK.ww = { fps, f: W.worst }; W.t0 = now; W.n = 0; W.worst = null; } } catch (e) {} return r; })(sysFrameEnd);
function spkLine(f) { return f.ms + ' ms (cpu ' + f.cpu + ') · ' + f.draws + ' draws ' + f.tris + (f.cu ? ' · +' + f.cu + ' compiles/uploads: ' + f.cuWho : '') + (f.vid ? ' · video frames ' + f.vid : '') + '\n  ' + (f.top || '-') + (f.hub ? '\n  ' + f.hub : '') + '\n  cam ' + f.cam + ' · ' + f.at + 's'; }
fpsChip = (fc => function (fps, worst, more) { const r = fc.call(this, fps, worst, more); try { const show = SPK.on && FPSC.on && !selecting && !FPSC.mini && (SPK.wf || SPK.ww);
    if (!SPK.el) { const d = SPK.el = document.createElement('div'); d.id = 'spkc'; d.style.cssText = 'position:fixed;left:6px;z-index:6;font:10px/1.25 monospace;color:#ffd27a;background:rgba(0,0,0,.72);padding:3px 6px;border-radius:4px;white-space:pre;max-width:94vw;overflow:hidden;pointer-events:auto';
      d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPK.wf = SPK.ww = null; d.style.display = 'none'; }); document.body.appendChild(d); }
    if (!show) { SPK.el.style.display = 'none'; return r; } const b = FPSC.el.getBoundingClientRect(); SPK.el.style.top = Math.round(b.bottom + 4) + 'px'; SPK.el.style.display = 'block';
    SPK.el.textContent = 'SPIKE CATCHER (tap to clear)' + (SPK.ww ? '\nWORST 1 s: ' + SPK.ww.fps + ' fps, its worst frame ' + spkLine(SPK.ww.f) : '') + (SPK.wf ? '\nWORST FRAME ' + spkLine(SPK.wf) : ''); } catch (e) {} return r; })(fpsChip);
setTimeout(() => { if (window.JAX) window.JAX.SPK = SPK; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SPIKE CATCHER (FPS chip, expanded): ' + (SPK.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SPK.on = !SPK.on; try { localStorage.setItem('santa.spkc', SPK.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
