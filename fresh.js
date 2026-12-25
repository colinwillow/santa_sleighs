// The newest version every time the game is opened: starts sw.js (what it does is explained there). ?fresh=0 takes it out again.
(function () {
  if (!('serviceWorker' in navigator) || !(/\.github\.io$/.test(location.hostname) || window.FRESH)) return;
  if (/[?&]fresh=0(&|$)/.test(location.search)) { navigator.serviceWorker.getRegistrations().then(function (l) { l.forEach(function (r) { if (r.active && /\/sw\.js$/.test(r.active.scriptURL)) r.unregister(); }); }); if (window.caches) caches.delete('files'); return; }
  var at = document.currentScript.src.replace(/[^\/]*$/, ''); navigator.serviceWorker.register(at + 'sw.js', { scope: at, updateViaCache: 'none' }).catch(function () {});
})();
