// THE FILM WHILE IT LOADS: Santa and Roger, going round and round (where.js, loop). Two films, upright and sideways, no sound; the still lies behind it from the first moment and stays where a phone plays no film by itself (power saving). Turning the phone takes the other film.
//   loop(box, name)   images/load/<name>_t.mp4 / <name>_w.mp4, stills .webp. Returns what has to be called when the screen changes
const AT = new URL('../../../images/load/', import.meta.url).href;
export function loop(box, name) {
  const css = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;', im = new Image(), v = document.createElement('video'); let now = '', run = '', go = false;
  im.alt = ''; im.fetchPriority = 'high'; im.style.cssText = css; v.style.cssText = css + 'opacity:0;transition:opacity .25s linear;pointer-events:none';
  v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true; for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'disableremoteplayback']) v.setAttribute(a, ''); v.preload = 'auto';
  v.addEventListener('playing', () => { v.style.opacity = 1; }); v.addEventListener('error', () => { v.style.opacity = 0; }); addEventListener('santa-rest', () => setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); removeEventListener('resize', put); }, 1000), { once: true });
  function put() { const f = name + (innerWidth > innerHeight ? '_w' : '_t'); if (f !== now) { now = f; v.style.opacity = 0; im.src = AT + f + '.webp'; run = ''; } if (!go || run === f) return; run = f; v.src = AT + f + '.mp4'; v.play()?.catch(() => {}); }
  // the film only after the still and the code, so it never keeps the game waiting
  box.append(im, v); put(); Promise.all([im.decode().catch(() => {}), window.GUARD?.code]).then(() => { go = true; if (box.isConnected) put(); }); return put;
}
