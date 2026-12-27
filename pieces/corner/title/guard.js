// THE LOADING NEVER HANGS, AND ONE SEES HOW FAR IT IS (Colin, Dec 27: "it seems to just show this indefinitely"). Plain script in the head of start.html, before anything else, so that it works when nothing else does.
//   GUARD.ready     the film runs (film.js comes before this) and the packs are on their way (sw.js), or this phone does without them: then the game may be asked for
//   GUARD.ahead()   then: all modules of the pack at once
//   GUARD.code      the code is here (without packs: nearly half of everything)
//   GUARD.stage(p)  cover.js: how much of the work after the files is done, 0 .. 1.   GUARD.p = all of it, 0 .. 1, never back; GUARD.on = f(p)
//   GUARD.idle()    for so many seconds nothing has moved (strips.js: then flat paint has to do for a picture)
//   GUARD.sure()    the scene stands: from here cover.js opens it in any case, no second opening of the page
//   GUARD.broken()  something the scene cannot do without has failed
// No step forward for QUIET seconds (counted in seconds in which the page itself was awake) = the page opens once more by itself, everything that came is on the phone by then. Only once: sessionStorage santa.again. After a second time without success the packs are taken out for the next visit.
(function () {
  var W = navigator.serviceWorker;
  if (!window.START || !START.cover) { window.GUARD = { ready: Promise.resolve(), code: Promise.resolve(), stage: function () {}, broken: function () {}, ahead: function () {} }; return; }
  // FILES: about so many requests until it opens (tools/start_files.mjs prints it)
  var QUIET = 25, FILES = 1400, seen = 0, bytes = 0, work = 0, still = 0, over = false, G = window.GUARD = { p: 0, on: null };
  var code; G.code = new Promise(function (k) { code = k; });
  function step() { var f = Math.min(1, seen / FILES), p = Math.min(1, .2 * (bytes || f) + .4 * f + .4 * work); if (p > G.p) { G.p = p; if (G.on) G.on(p); } if (G.p > .45) code(); }
  function moved() { still = 0; step(); }
  try { new PerformanceObserver(function (l) { seen += l.getEntries().length; moved(); }).observe({ type: 'resource', buffered: true }); } catch (e) {}
  G.stage = function (p) { work = Math.max(work, p); bytes = 1; if (p >= .35) seen = FILES; moved(); };
  G.idle = function () { return over ? 99 : still; };
  G.sure = function () { QUIET = 1e9; };
  G.broken = function () { still = Math.max(still, 23); };
  function again() {
    if (over) return; over = true; var n = 0; try { n = +sessionStorage.getItem('santa.again') || 0; sessionStorage.setItem('santa.again', n + 1); } catch (e) { return; }
    if (n === 0) location.reload(); else if (n === 1 && navigator.serviceWorker) { navigator.serviceWorker.getRegistrations().then(function (l) { l.forEach(function (r) { if (r.active && /\/sw\.js$/.test(r.active.scriptURL)) r.unregister(); }); }); }
  }
  // without the packs' helper a request may wait for ever: no answer after 12 s = asked once more, then it has failed
  var F = window.fetch; window.fetch = function (q, o) { if (over || W && W.controller || o && o.signal) return F.apply(window, arguments); var go = function (last) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 12000), p = Object.assign({}, o, { signal: c.signal }); return F.call(window, q, p).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); if (last) throw e; return go(1); }); }; return go(0); };
  // not while the box is open or the page is out of sight
  setInterval(function () { if (document.hidden) { still = 0; return; } if (!over && ++still > QUIET) again(); }, 1000);
  addEventListener('santa-rest', function () { over = true; G.p = 1; if (G.on) G.on(1); try { sessionStorage.removeItem('santa.again'); } catch (e) {} });
  // all modules at once instead of one finding out about the next
  var js = []; G.ahead = function () { var at = document.createDocumentFragment(); js.forEach(function (f) { var o = document.createElement('link'); o.rel = 'modulepreload'; o.href = f; at.append(o); }); document.head.append(at); js = []; };
  var nap = function (ms) { return new Promise(function (k) { setTimeout(k, ms); }); };
  G.ready = !W || !(/\.github\.io$/.test(location.hostname) || window.FRESH) || /[?&]fresh=0(&|$)/.test(location.search) ? FILM.first : FILM.first.then(function () { return Promise.race([nap(5000), new Promise(function (ok) {
    function ask() { var c = new MessageChannel(); c.port1.onmessage = function (e) { var m = e.data; if (m.ready) { if (!m.all) bytes = 1; js = m.js || []; ok(); } if (m.code || m.ready && !m.all) code(); if (m.got) { bytes = Math.max(bytes, m.got / m.all); moved(); } }; W.controller.postMessage({ packs: 1 }, [c.port2]); }
    if (W.controller) ask(); else W.addEventListener('controllerchange', ask, { once: true });
  })]); });
})();
