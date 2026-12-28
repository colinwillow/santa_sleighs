// THE FILM WHILE IT LOADS, AND IT COMES FIRST (Colin, Dec 27, on his iPhone: "It'd be better if you loaded the video before it played and then play the video while the rest is loading").
// Plain script in the head of start.html (after where.js, before guard.js) and of street.html: the same film on both pages, there before the game asks for its own files.
//   FILM.first      the film runs, or this line is too slow to wait for it: now the game may load (guard.js, street.html)
//   FILM.put(box)   shows still and film in box (without box: its own layer, FILM.box, which load.js takes over). Returns what has to be called when the screen changes
//   FILM.next()     fetches the film that comes next time, for the way the phone is held
//   FILM.which(q)   the start with this address has a first shot of its own (first.js): then no film. null = the film
// The film is fetched whole and played out of the memory (a blob), never as an address: an iPhone asks for a film in ranges, and those neither come out of sw.js's store nor along with 900 other files. Whole, it cannot stop halfway, and it is kept in that store by its fingerprint: from the second time on it is there at once.
(function () {
  var AT = document.currentScript.src.replace(/[^\/]*$/, '') + '../../../images/load/', q = new URLSearchParams(location.search);
  // FILMS: upright t and sideways w; '' = only the stills. The still must be the film's own first frame, or the picture jumps: always swap both together
  // PART: which part a screen of another shape shows (object-position)
  var FILMS = { car: 'tw', gun: 'tw' }, PART = { car: { t: '50% 50%', w: '50% 35%' }, gun: { t: '50% 50%', w: '50% 30%' } };
  // TURNS: one after the other, a different one each time something loads (the first: see early). By address: ?film=car | gun. car: tools/loadloop/draw, gun: tools/loadloop/gun
  var TURNS = ['car', 'gun'];
  // LOOK: so long the line is watched, then the game waits on only if the whole film takes no longer than MOST (ms)
  var LOOK = 1200, MOST = 5000, SIZE = 2.75e6;
  var F = window.FILM = {}, name = '', im, v, sn, now = '', url = '', over = false, free, box = null, ahead = '';
  F.first = new Promise(function (k) { free = k; });
  // NOTHING OF THE GAME'S UI LIES OVER A LOADING PICTURE (Colin, Dec 27: "a couple of the buttons from the UI"). Until every picture has gone (.wait: film or load.js; #pic: the start page) buttons and the like are not to be seen nor to be pressed, then they come in softly (SOFT, seconds).
  // UI: something new that lies on the screen belongs in here. The start page's own things are in main and stay. Things of a scene (the dark bars of the opening) stay too: they have to stand there already when the picture melts
  var UI = '.gl .pl .whl .sk-find #fps #pad #sticks #mn #mn-b #todo #bite #sharp'.split(' '), SOFT = .5, LONG = 120000, H = document.documentElement;
  if (!q.has('shot')) (function () {
    var css = document.createElement('style'), all = function (c) { return UI.map(function (u) { return 'html.' + c + ' ' + u; }).join(); }, seen = false;
    css.textContent = all('film') + '{opacity:0!important;pointer-events:none!important;transition:none!important}' + all('soft') + '{transition:opacity ' + SOFT + 's linear!important}'; document.head.append(css); H.classList.add('film');
    var t = setInterval(function () { var on = document.querySelector('.wait,#pic'); if (on) seen = true; if (performance.now() < LONG && (on || !seen && !window.READY)) return; clearInterval(t); H.classList.add('soft'); H.classList.remove('film'); setTimeout(function () { H.classList.remove('soft'); }, SOFT * 1000 + 100); }, 60);
  })();
  F.which = function (q) { if (q.has('shot') || q.get('tap') === '0') return null; if (q.has('start')) return 'start'; if (q.has('fight') && q.get('layout') === 'diner_lot') return 'diner'; if (q.get('town') === '1' && q.get('at') === 'diner') return 'diner_town'; if (q.get('town') === '2' && q.get('at') === 'street' && q.get('karen') !== '1') return q.get('plow') === '1' ? 'street_plow' : 'street'; if (q.get('garage') === '1' && !q.has('town') || q.get('town') === '2' && !q.has('at') && q.get('karen') !== '1') return 'garage'; return null; };
  function saved() { try { return (+localStorage.getItem('santa.film') || 0) % TURNS.length; } catch (e) { return 0; } }
  function asked() { var n = q.get('film'); return FILMS[n] ? n : ''; }
  // THE FIRST ONE IS ALWAYS THE CAR (Colin, Dec 28: "the first loading screen should always be the one of them in the car"): the start page, and whatever loads first in a tab. Then in turns
  function early() { try { var e = !!window.START || !sessionStorage.getItem('santa.film1'); sessionStorage.setItem('santa.film1', 1); return e; } catch (e) { return true; } }
  function turn() { if (asked()) return asked(); var n = early() ? 0 : saved(); try { localStorage.setItem('santa.film', (n + 1) % TURNS.length); } catch (e) { n = Math.random() * TURNS.length | 0; } return TURNS[n]; }
  function way() { return innerWidth > innerHeight ? 'w' : 't'; }
  var KEEP = 'serviceWorker' in navigator && window.caches && window.crypto && crypto.subtle && (/\.github\.io$/.test(location.hostname) || window.FRESH) && !/[?&]fresh=0(&|$)/.test(location.search);
  // into sw.js's store, under the name it looks for: address and fingerprint
  function keep(u, b) { return b.arrayBuffer().then(function (a) { return crypto.subtle.digest('SHA-1', a); }).then(function (d) { var h = Array.from(new Uint8Array(d)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('').slice(0, 12); return caches.open('files').then(function (c) { return c.put(u + '?h=' + h, new Response(b, { headers: { 'content-type': 'video/mp4', 'x-kept': '1' } })); }); }).catch(function () {}); }
  // the whole film; nothing for 15 s = given up. saw(bytes so far, bytes in all)
  function whole(f, saw, low) {
    var u = new URL(AT + f + '.mp4').href, stop = new AbortController(), dog; function fed() { clearTimeout(dog); dog = setTimeout(function () { stop.abort(); }, 15000); } fed();
    return fetch(u, { signal: stop.signal, cache: 'no-cache', priority: low ? 'low' : 'high' }).then(function (r) {
      if (r.status !== 200) throw 0; var all = +r.headers.get('content-length') || SIZE, l = [], n = 0, R = r.body && r.body.getReader(), had = r.headers.get('x-kept');
      function on() { return R.read().then(function (s) { if (s.done) return; fed(); l.push(s.value); n += s.value.length; if (saw) saw(n, all); return on(); }); }
      return (R ? on() : r.arrayBuffer().then(function (a) { l.push(a); })).then(function () { clearTimeout(dog); var b = new Blob(l, { type: 'video/mp4' }); if (KEEP && !had) keep(u, b); return b; });
    }).catch(function (e) { clearTimeout(dog); throw e; });
  }
  // falling while the phone is busy: transform only
  function snow() { var c = document.createElement('style'), d = document.createElement('div'); c.textContent = '@keyframes lp-snow{0%{transform:translate(0,-4vh)}50%{transform:translate(3vh,50vh)}100%{transform:translate(-2vh,104vh)}}'; d.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none'; d.append(c);
    for (var i = 0; i < 20; i++) { var e = document.createElement('i'), z = .4 + (i * 7 % 5) * .15, t = 7.5 - z * 4 + i % 3; e.style.cssText = 'position:absolute;left:' + (i * 61.8 + 7) % 100 + '%;top:0;width:' + z + 'vh;height:' + z + 'vh;border-radius:50%;background:#ece5cd;animation:lp-snow ' + t + 's ' + -(i * 2.37) % t + 's linear infinite'; d.append(e); } return d; }
  function drop() { if (url) URL.revokeObjectURL(url); url = ''; }
  function make() {
    var css = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;'; im = new Image(); v = document.createElement('video'); im.alt = ''; im.fetchPriority = 'high'; im.style.cssText = css; v.style.cssText = css + 'opacity:0;pointer-events:none';
    v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true; ['muted', 'playsinline', 'webkit-playsinline', 'disableremoteplayback'].forEach(function (a) { v.setAttribute(a, ''); }); v.preload = 'auto'; sn = snow();
    // a cut, no fade: the film begins on the still itself, and in a fade the moving car lay over the standing one. The film has its own snow
    var on = function () { v.style.opacity = 1; sn.style.display = 'none'; free(); }; v.addEventListener('playing', function () { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(on); else on(); });
    // a phone that does not play it out of the memory gets the address
    v.addEventListener('error', function () { v.style.opacity = 0; if (url && !over) { drop(); v.src = AT + now + '.mp4'; play(); } });
    addEventListener('resize', fit); addEventListener('santa-rest', function () { setTimeout(F.stop, 1000); }, { once: true });
  }
  function play() { var p = v.play(); if (p) p.catch(function () {}); }
  function fit() {
    if (over || !name) return; var o = way(), f = name + '_' + o; im.style.objectPosition = v.style.objectPosition = PART[name][o]; if (f === now) return;
    now = f; v.style.opacity = 0; sn.style.display = ''; v.pause(); im.src = AT + f + '.webp'; if (FILMS[name].indexOf(o) < 0) return free();
    var t0 = 0; whole(f, function (n, all) { var t = performance.now(); if (!t0) t0 = t; if (t - t0 > LOOK && (t - t0) * all / n > MOST) free(); }).then(function (b) { if (over || now !== f) return; drop(); url = URL.createObjectURL(b); v.src = url; play(); setTimeout(free, 700); }, free);
    if (ahead) F.next();
  }
  F.stop = function () { if (over || !v) return; over = true; free(); v.pause(); v.removeAttribute('src'); v.load(); drop(); removeEventListener('resize', fit); };
  F.put = function (to) {
    if (!v) { name = name || turn(); make(); fit(); }
    if (!to && !box) { to = F.box = document.createElement('div'); to.className = 'wait'; to.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;background:#284c44;transition:opacity .55s linear'; document.body.append(to); }
    if (to && !box) { box = to; box.append(im, v, sn); if (url) play(); } return fit;
  };
  // the still comes along; both are asked for quietly
  F.next = function () { var n = (asked() || TURNS[saved()]) + '_' + way(); if (n === ahead) return Promise.resolve(); ahead = n; if (n === now) return Promise.resolve(); fetch(AT + n + '.webp', { priority: 'low' }).catch(function () {}); return whole(n, null, 1).catch(function () { ahead = ''; }); };
  // which page is this? The start page: where.js says it. street.html: every start without a picture of its own
  var S = window.START, mine = S ? S.loop : !q.has('shot') && !q.has('arrive') && (!q.has('wait') || q.get('wait') === 'car') && !F.which(q);
  F.mine = !!mine; if (mine) { name = turn(); make(); fit(); setTimeout(free, MOST); } else free();
  // the next one: at once when he is in the box with the test scenes, else when the game stands and has had a moment for itself
  if (S) document.addEventListener('toggle', function (e) { if (e.target.open && e.target.classList.contains('box')) F.first.then(F.next); }, true);
  var t = setInterval(function () { if (!window.READY || window.COVER) return; clearInterval(t); setTimeout(F.next, 3000); }, 1000);
})();
