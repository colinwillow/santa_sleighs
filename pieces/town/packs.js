// THE WHOLE TOWN IN SIX PIECES INSTEAD OF 1,450 REQUESTS (tools/packs.mjs, sw.js). street.html?town=3 waits here until the files can be asked for, never longer than WAIT; on a phone without the packs' helper everything comes one by one as before.
const WAIT = 5000, W = navigator.serviceWorker, nap = ms => new Promise(k => setTimeout(k, ms));
const ask = what => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => { if (e.data.ready) ok(e.data); }; W.controller.postMessage({ packs: what }, [c.port2]); });
export async function packs() {
  if (!W || !(/\.github\.io$/.test(location.hostname) || window.FRESH) || /[?&]fresh=0(&|$)/.test(location.search)) return;
  const here = W.controller ? Promise.resolve() : new Promise(k => W.addEventListener('controllerchange', k, { once: true })), m = await Promise.race([nap(WAIT), here.then(() => ask('town'))]);
  // all modules at once instead of one finding out about the next
  if (m?.js) { const at = document.createDocumentFragment(); for (const f of m.js) { const o = document.createElement('link'); o.rel = 'modulepreload'; o.href = f; at.append(o); } document.head.append(at); }
  // the rest, quietly, once the town stands
  (async () => { while (!window.READY || !window.PLACE?.TN?.ready) await nap(1000); await nap(1500); if (W.controller) await ask('lap'); })();
}
