// THE FILM WHILE IT LOADS: Santa and Roger, going round and round (where.js, loop). Two films, upright and sideways, no sound; the still lies behind it from the first moment and stays where a phone plays no film by itself (power saving). Turning the phone takes the other film.
//   loop(box, name)   images/load/<name>_t.mp4 / <name>_w.mp4, stills .webp. Returns what has to be called when the screen changes
const AT = new URL('../../../images/load/', import.meta.url).href;
// FILMS: which films are there, upright t and sideways w. '' = only the stills. The still must be the film's own first frame, or the car jumps: always swap both together (made by tools/loadloop/draw)
// PART: which part a screen of another shape shows (object-position)
const FILMS = { car: 'tw', gun: 'tw' }, PART = { car: { t: '50% 50%', w: '50% 35%' }, gun: { t: '50% 50%', w: '50% 30%' } };
// TURNS: whoever asks for the car gets these one after the other, a different one each time something loads (one page stays with its own). By address: ?film=car | gun. car: made by tools/loadloop/draw, gun: by tools/loadloop/gun
const TURNS = ['car', 'gun']; let mine = '';
function turn() { if (mine) return mine; const q = new URLSearchParams(location.search).get('film'); if (TURNS.includes(q)) return mine = q; let n = 0; try { n = (+localStorage.getItem('santa.film') || 0) % TURNS.length; localStorage.setItem('santa.film', (n + 1) % TURNS.length); } catch { n = Math.random() * TURNS.length | 0; } return mine = TURNS[n]; }
// falling while the phone is busy: transform only
function snow(box) { const c = document.createElement('style'), d = document.createElement('div'); c.textContent = '@keyframes lp-snow{0%{transform:translate(0,-4vh)}50%{transform:translate(3vh,50vh)}100%{transform:translate(-2vh,104vh)}}'; d.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  for (let i = 0; i < 20; i++) { const q = document.createElement('i'), z = .4 + (i * 7 % 5) * .15, t = 7.5 - z * 4 + i % 3; q.style.cssText = `position:absolute;left:${(i * 61.8 + 7) % 100}%;top:0;width:${z}vh;height:${z}vh;border-radius:50%;background:#ece5cd;animation:lp-snow ${t}s ${-(i * 2.37) % t}s linear infinite`; d.append(q); } box.append(c, d); return d; }
export function loop(box, name) {
  if (name === 'car') name = turn();
  const css = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;', im = new Image(), v = document.createElement('video'); let now = '', run = '', go = false;
  im.alt = ''; im.fetchPriority = 'high'; im.style.cssText = css; v.style.cssText = css + 'opacity:0;pointer-events:none';
  v.muted = v.defaultMuted = v.loop = v.autoplay = v.playsInline = true; for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'disableremoteplayback']) v.setAttribute(a, ''); v.preload = 'auto';
  /* a cut, no fade: the film begins on the still itself, and in a fade the moving car lay over the standing one */ const on = () => { v.style.opacity = 1; /* the film has its own snow */ sn.style.display = 'none'; }; v.addEventListener('playing', () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(on) : on()); v.addEventListener('error', () => { v.style.opacity = 0; }); addEventListener('santa-rest', () => setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); removeEventListener('resize', put); }, 1000), { once: true });
  function put() { const o = innerWidth > innerHeight ? 'w' : 't', f = name + '_' + o; im.style.objectPosition = v.style.objectPosition = PART[name]?.[o] || ''; if (f !== now) { now = f; v.style.opacity = 0; im.src = AT + f + '.webp'; run = ''; } if (!go || run === f || !FILMS[name]?.includes(o)) return; run = f; v.src = AT + f + '.mp4'; v.play()?.catch(() => {}); }
  // the film only after the still and the code, so it never keeps the game waiting (places without guard.js: a moment later)
  box.append(im, v); const sn = snow(box); put(); Promise.all([im.decode().catch(() => {}), window.GUARD?.code || new Promise(k => setTimeout(k, 2500))]).then(() => { go = true; if (box.isConnected) put(); }); return put;
}
