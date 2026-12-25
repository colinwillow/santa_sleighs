// The real size of the screen. Started from the home screen, an iPhone sometimes tells the page it is shorter than it is, by the height of the status bar (59 points): the picture ends above the bottom and a strip of background is left. Then, and only then:
//   innerWidth / innerHeight say the real size, to everybody, and body is as big as the screen and holds everything that is position:fixed (inset:0, bottom:0 ... mean the real edges; env(safe-area-inset-bottom) keeps buttons above the home bar as ever).
// A plain script, first thing in <head>, before anything measures: <script src="pieces/corner/screen.js"></script>. When the size turns out later (iOS makes up its mind in the first seconds, after turning, after coming back) everybody gets a resize event.
// Colin's iPhone shows the page at 85 % (393 points wide = 462 here; measured from his pictures, Dec 25), and minimum-scale does not change that: width and height are then both counted in the page's own points.
// Once on, it STAYS on until the phone is turned: with body made taller the iPhone answers with the full height, the gap is 0, and switching off for that made the picture jump between two sizes.
// A brake: more than four changes in three seconds and the size stays as it is until the phone is turned or the page comes back.
// When it is on: started from the home screen, as wide as the screen, and the page lies under the status bar (its inset is not 0). With a status bar of its own the page is rightly shorter: nothing is touched. The first game does the same for itself (APP FILL in index.html).
(function () {
  var d = document.documentElement, F = window.SCREEN = { on: false, w: 0, h: 0, gap: 0, n: 0, log: [], up: null, stuck: false }, own = {}, probe = null;
  ['innerWidth', 'innerHeight'].forEach(function (k) { var g = Object.getOwnPropertyDescriptor(window, k) || Object.getOwnPropertyDescriptor(Window.prototype, k); own[k] = g && g.get ? function () { return g.get.call(window); } : null;
    if (own[k]) try { Object.defineProperty(window, k, { configurable: true, get: function () { return F.on ? (k === 'innerWidth' ? F.w : F.h) : own[k](); } }); } catch (e) { own[k] = null; } });
  if (!own.innerWidth || !own.innerHeight) return;
  var css = document.createElement('style'); css.textContent = 'html.scr{height:var(--scrH);overflow:hidden}html.scr body{position:fixed;left:0;top:0;width:var(--scrW);height:var(--scrH);min-height:0;transform:translate(0,0)}html.scr body.roll{overflow-y:auto;-webkit-overflow-scrolling:touch}'; document.head.appendChild(css);
  function home() { try { return !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches); } catch (e) { return false; } }
  function inset() { if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)'; } if (!probe.parentNode) d.appendChild(probe); var s = getComputedStyle(probe); return [parseFloat(s.paddingTop) || 0, Math.max(parseFloat(s.paddingLeft) || 0, parseFloat(s.paddingRight) || 0)]; }
  function fit() { var iw = own.innerWidth(), ih = own.innerHeight(), up = iw < ih, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), W = up ? a : b, H = up ? b : a, z = iw / W, near = Math.abs(iw - W) <= 2, on = false; if (!near && a <= 500 && z > .6 && z < 2.1) { near = true; W = iw; H = Math.round(H * z); } var gap = H - ih;
    if (up !== F.way) { F.way = up; F.keep = false; }
    if (home() && near && gap > 1 && gap < 100 * Math.max(1, z)) { var i = inset(); on = up ? i[0] > 0 : i[1] > 0; } else if (home() && near && F.keep && Math.abs(gap) <= 100 * Math.max(1, z)) on = true;
    if (on) F.keep = true;
    F.gap = gap; if (on === F.on && (!on || (F.w === W && F.h === H))) { if (on && (scrollX || scrollY)) scrollTo(0, 0); return; }
    var now = Date.now(); if (up !== F.up) { F.up = up; F.log = []; } F.log = F.log.filter(function (x) { return now - x < 3000; }); if (F.stuck || F.log.length > 4) { F.stuck = true; return; } F.log.push(now);
    F.on = on; F.w = W; F.h = H; F.n++; d.style.setProperty('--scrW', W + 'px'); d.style.setProperty('--scrH', H + 'px'); d.classList.toggle('scr', on); if (on) scrollTo(0, 0); window.dispatchEvent(new Event('resize')); }
  F.fit = fit; fit();
  ['orientationchange', 'pageshow'].forEach(function (e) { addEventListener(e, function () { F.stuck = false; F.log = []; }); });
  ['resize', 'orientationchange', 'pageshow', 'load'].forEach(function (e) { addEventListener(e, function () { fit(); setTimeout(fit, 150); setTimeout(fit, 500); }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { fit(); setTimeout(fit, 300); } });
  var n = 0, t = setInterval(function () { fit(); if (++n > 24) clearInterval(t); }, 250);
})();
