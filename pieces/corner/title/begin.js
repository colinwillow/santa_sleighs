// THE START PAGE COMES ALIVE (start.html; docs/areas/start.md). It is a picture and the box with the test scenes, there at once and without three.js. Behind that the game loads INTO THE SAME PAGE: street.html's own script with the address of the start scene (where.js),
// so nothing is opened, nothing goes white and nothing loads a second time: the picture (wait.js) melts into the street (first.js), and a tap is the game.
import { wait } from './wait.js'; import { loop } from './loop.js'; import { bulbs } from './bulbs.js';
// S.cover: the scene has its own beginning (TITLE: the sign, the snowman, he taps, the sign dies). Then the picture only covers the loading: no button, and nobody can tap through it. cover.js says when it goes
const S = window.START, page = document.querySelector('main'), box = document.querySelector('.box'), go = document.querySelector('.go'), pic = document.querySelector('#pic'), put = S.loop ? loop(pic, S.loop) : wait(pic, S.pic), G = window.GUARD; if (S.cover) bulbs(pic, G);
addEventListener('resize', put); if (S.cover) { window.COVER = true; go.remove(); pic.style.pointerEvents = 'auto'; } else page.classList.add('pic');
// a key while it loads starts nothing, and one meant for the box never does
for (const n of ['keydown', 'keyup', 'pointerdown', 'pointerup']) addEventListener(n, e => { if (S.cover && !left && (window.COVER && n[0] === 'k' || e.target?.closest?.('.box'))) e.stopImmediatePropagation(); }); let begun = false, armed = false, left = false;
// pressed while it still loads: it stays pressed, and he goes as soon as he can
go.addEventListener('click', e => { if (!begun) return; e.preventDefault(); armed = true; go.classList.add('in'); if (window.FIRST?.mode === 'rest') window.FIRST.go(); });
addEventListener('santa-rest', () => { if (S.cover) { pic.style.pointerEvents = 'none'; pic.style.transition = 'opacity .9s ease-in-out'; pic.style.opacity = 0; setTimeout(() => { pic.remove(); removeEventListener('resize', put); }, 950); return; } pic.remove(); removeEventListener('resize', put); if (armed) setTimeout(() => window.FIRST.go(), 60); });
addEventListener('santa-go', () => { left = true; page.classList.add('off'); setTimeout(() => page.remove(), 400); });
// while the box is open nothing behind it moves
async function hold() { if (left || !begun || !window.CORNER || window.COVER) return; const { MENU } = await import('../menu.js'); MENU.open = box.open; }
box.addEventListener('toggle', () => { if (!box.open && !begun) begin(); hold(); }); addEventListener('santa-rest', hold);
async function begin() {
  if (begun) return; begun = true;
  // the packs first, where the phone can take them (guard.js, sw.js); never longer than a moment
  await G.ready; G.ahead();
  try {
    const d = new DOMParser().parseFromString(await (await fetch(new URL('../../../street.html', import.meta.url))).text(), 'text/html'), q = new URLSearchParams(location.search); for (const [k, v] of new URLSearchParams(S.q)) if (!q.has(k)) q.set(k, v); history.replaceState(null, '', '?' + q);
    document.querySelector('meta[name=viewport]').content = d.querySelector('meta[name=viewport]').content; document.body.classList.remove('roll'); for (const s of d.querySelectorAll('head style')) document.head.append(document.importNode(s, true));
    const m = document.createElement('script'); m.type = 'module'; m.onerror = () => G.broken(); m.textContent = d.querySelector('script[type=module]').textContent; document.body.append(m);
  } catch (e) { begun = false; console.error(e); G.broken(); }
}
if (!box.open) begin();
