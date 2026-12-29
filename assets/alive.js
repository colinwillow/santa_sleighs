// THE CRASH LOG. An iPhone closes a page that holds too much without a word; this is how we find out afterwards. A plain script, first in the head of start.html and street.html, so that it runs before everything else.
// About once a second, and at every step of the loading, one small record goes into localStorage santa.alive: address, seconds, what came last, fps, draws, triangles, memory (assets/vitals.js), the last mistakes. Closing, leaving or hiding the page says so in the record. A record that says nothing of the kind when the page is opened again = the last visit was killed: it goes into santa.crashlog (the last 6).
//   ALIVE.crashed       the record of the last visit if it was killed, else null         ALIVE.text()   all of it as text, to paste (pause menu: assets/crashview.js)
//   ALIVE.note('...')   a step worth remembering (a big picture, a stage of the loading)    ALIVE.now()    everything as it is just now
//   window.LEANER       true for the next three good visits (RUNS) after a crash: fewer sharp sheets, a slightly coarser picture. ?leaner=1 / ?leaner=0
// Try it: ?crash=1 in the address writes a record as if the last visit had been killed.
(function () {
  var RUNS = 3, GOOD = 60, KEEP = 6, K = 'santa.alive', LOG = 'santa.crashlog', LN = 'santa.leaner', t0 = performance.now(), Q = location.search;
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var tab; try { tab = sessionStorage.getItem('santa.tab') || Math.random().toString(36).slice(2, 8); sessionStorage.setItem('santa.tab', tab); } catch (e) { tab = '?'; }
  var old = get(K), log = get(LOG) || []; if (!Array.isArray(log)) log = [];
  if (/[?&]crash=1(&|$)/.test(Q)) old = Object.assign({ url: 'try-out', s: 12, came: [] }, old, { ok: 0, hid: 0, at: Date.now() - 9000, tryout: 1 });
  // another tab that is still alive writes too: its record is younger than 4 s and not ours
  var crashed = old && !old.ok && !old.hid && !(old.tab !== tab && Date.now() - old.at < 4000) ? old : null;
  if (crashed) { log.push(crashed); log = log.slice(-KEEP); set(LOG, log); if (!crashed.tryout) set(LN, RUNS); }
  window.LEANER = /[?&]leaner=/.test(Q) ? !/[?&]leaner=0/.test(Q) : (get(LN) || 0) > 0;
  if (old && !crashed && old.find && !old.tryout) set('santa.last', { at: old.at, s: old.s, build: old.build, find: old.find });
  var R = { v: 1, tab: tab, url: location.pathname.split('/').pop() + Q, made: document.lastModified, at: 0, s: 0, ok: 0, hid: 0, leaner: window.LEANER ? 1 : 0, came: [], files: 0, last: '', mist: [], lost: 0, line: [] }, ended = false, wrote = 0, due = 0;
  var sec = function () { return Math.round((performance.now() - t0) / 100) / 10; }, r1 = function (x) { return typeof x === 'number' && isFinite(x) ? Math.round(x * 10) / 10 : null; };
  // ---- frames
  var fps = 0, ms = 0, n = 0, f0 = 0, was = 0, worst = 0; requestAnimationFrame(function f(t) { requestAnimationFrame(f); if (was) worst = Math.max(worst, t - was); was = t; n++; if (!f0) { f0 = t; n = 0; } else if (t - f0 >= 1000) { fps = Math.round(n * 1000 / (t - f0)); ms = Math.round(worst); worst = n = 0; f0 = t; } });
  function now() {
    var V = window.VITALS, C = window.CORNER, i = C && C.r && C.r.info, P = C && C.H && C.H.P && C.H.P.pos, h = performance.memory, G = window.GARAGE, S = document.body && document.body.classList;
    return { s: sec(), fps: fps, ms: ms, stage: !window.READY ? 'loading' : window.COVER ? 'behind the picture' : S && S.contains('ld') ? 'loading picture' : window.MENU && window.MENU.open ? 'menu' : 'play', place: P ? [r1(P.x), r1(P.y), r1(P.z)] : null, scene: G && G.mode || null,
      draws: i ? i.render.calls : null, tris: i ? i.render.triangles : null, progs: i && i.programs ? i.programs.length : null, tex: V ? r1(V.tex) : null, peak: V ? r1(V.peak) : null, buf: V ? r1(V.buf) : null, rb: V ? r1(V.rb) : null, audio: V ? r1(V.audio) : null, heap: h ? r1(h.usedJSHeapSize / 1048576) : null, density: window.SHARP ? r1(SHARP.top) : null, step: window.SHARP ? Math.round(SHARP.step * 100) / 100 : null, screen: innerWidth + 'x' + innerHeight + ' @' + r1(window.devicePixelRatio || 1) };
  }
  function write() { if (ended) return; wrote = performance.now(); Object.assign(R, now()); R.at = Date.now(); set(K, R); }
  // at once, but never more than five times a second
  function soon() { if (due || ended) return; due = setTimeout(function () { due = 0; write(); }, Math.max(0, 200 - (performance.now() - wrote))); }
  function note(w) { R.came.push(sec() + ' ' + String(w).slice(0, 70)); if (R.came.length > 14) R.came.shift(); soon(); }
  function mistake(w) { w = String(w).slice(0, 180); var l = R.mist[R.mist.length - 1]; if (l && l.w === w) l.n++; else { R.mist.push({ s: sec(), w: w, n: 1 }); if (R.mist.length > 6) R.mist.shift(); } soon(); }
  addEventListener('error', function (e) { if (e.message) mistake(e.message + ' ' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || 0)); else if (e.target && (e.target.src || e.target.href)) mistake('not loaded ' + String(e.target.src || e.target.href).split('/').slice(-2).join('/')); }, true);
  addEventListener('unhandledrejection', function (e) { var x = e.reason; mistake('promise ' + (x && x.message || x)); });
  addEventListener('webglcontextlost', function () { R.lost++; note('GRAPHICS LOST'); write(); }, true); addEventListener('webglcontextrestored', function () { note('graphics back'); }, true);
  try { new PerformanceObserver(function (l) { var e = l.getEntries(); R.files += e.length; R.last = e[e.length - 1].name.split('?')[0].split('/').slice(-2).join('/'); }).observe({ type: 'resource', buffered: true }); } catch (e) { }
  // ---- how it went: every 5 s [seconds, pictures, buffers, sound, heap, fps, density, step of the world's picture, script ms, drawing ms], the last two minutes
  var stage = ''; setInterval(function () { if (document.hidden) return; var x = now(); if (x.stage !== stage) note(stage = x.stage); if (!R.line.length || x.s - R.line[R.line.length - 1][0] >= 5) { R.line.push([Math.round(x.s), x.tex, x.buf, x.audio, x.heap, x.fps, x.density, x.step].concat(window.FIND && FIND.mean || [])); if (R.line.length > 24) R.line.shift(); } write(); if (window.LEANER && !R.good && x.stage === 'play' && x.s > GOOD) { R.good = 1; if (!/[?&]leaner=/.test(Q)) set(LN, Math.max(0, (get(LN) || 0) - 1)); } }, 1000);
  // ---- a page that is closed, left or out of sight was not killed for what it was doing
  document.addEventListener('visibilitychange', function () { R.hid = document.hidden ? 1 : 0; write(); });
  addEventListener('pagehide', function () { R.ok = 1; write(); ended = true; }); addEventListener('pageshow', function (e) { if (e.persisted) { ended = false; R.ok = 0; write(); } });
  // which version: the fingerprint list of the site (files.json) has one name for each upload
  if (/github\.io$/.test(location.hostname)) fetch(document.currentScript.src.replace(/assets\/.*$/, 'files.json')).then(function (r) { return r.json(); }).then(function (j) { R.build = String(j.version || '').slice(0, 12); }).catch(function () { });
  function one(c) {
    c = Object.assign({ stage: '?', screen: '?', fps: '?', ms: '?', draws: '?', tris: '?', progs: '?', tex: '?', peak: '?', buf: '?', rb: '?', audio: '?', files: '?', last: '?' }, c);
    return [(c.tryout ? 'TRY-OUT ' : '') + new Date(c.at).toISOString().slice(0, 19).replace('T', ' ') + ' UTC, after ' + c.s + ' s' + (c.leaner ? ', leaner' : ''), c.url, 'version ' + (c.build || '?') + ', uploaded ' + (c.made || '?'), 'stage ' + c.stage + (c.scene ? ' / ' + c.scene : '') + ', place ' + (c.place || '?') + ', screen ' + c.screen + ', density ' + (c.density == null ? '?' : c.density) + ', world drawn at ' + (c.step == null ? '?' : c.step),
      c.fps + ' fps (longest ' + c.ms + ' ms), ' + c.draws + ' draws, ' + c.tris + ' triangles, ' + c.progs + ' shaders', 'MB: pictures ' + c.tex + ' (most ' + c.peak + '), buffers ' + c.buf + ', targets ' + c.rb + ', sound ' + c.audio + ', heap ' + (c.heap == null ? '?' : c.heap), 'files ' + c.files + ', last ' + c.last + (c.lost ? ', GRAPHICS LOST ' + c.lost + 'x' : ''),
      c.find || 'speed: not looked at', 'steps:', '  ' + (c.came || []).join('\n  '), 'mistakes:' + (c.mist && c.mist.length ? '' : ' none')].concat((c.mist || []).map(function (m) { return '  ' + m.s + ' ' + m.w + (m.n > 1 ? ' x' + m.n : ''); }), ['s / pictures / buffers / sound / heap / fps / density / world / script ms / drawing ms:', '  ' + (c.line || []).map(function (l) { return l.map(function (x) { return x == null ? '?' : x; }).join(' / '); }).join('\n  ')]).join('\n');
  }
  window.ALIVE = { crashed: crashed, log: log, rec: R, now: now, note: note, mistake: mistake, text: function () { return navigator.userAgent + '\n\n' + (log.length ? log.slice().reverse().map(one).join('\n\n----\n\n') : 'no crash') + '\n\n---- THIS VISIT\n\n' + (write(), one(R)) + (function (l) { return l ? '\n\n---- THE VISIT BEFORE, ' + l.s + ' s, version ' + (l.build || '?') + '\n\n' + l.find : ''; })(get('santa.last')); }, clear: function () { log.length = 0; set(LOG, []); window.ALIVE.crashed = null; } };
  note('opened');
})();
