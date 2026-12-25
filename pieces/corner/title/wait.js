// What one looks at while something loads (every start but the title, which has its own sign): one of three still pictures out of the game, another one than last time. No bar, no words; in each one small thing moves. Shot by tools/load_pics.mjs into images/load/, upright and landscape.
// Everything that moves is a CSS animation of opacity and transform only: it goes on while the phone is busy with the shaders.
//   wait(box, id)   puts it into box; ?wait=diner shows that one
const AT = new URL('../../../images/load/', import.meta.url).href;
// w = landscape, t = upright. size of the file, the point that must stay in sight when the screen has another shape (shares), and where the small thing is: on = the lit tube (left, top, width, height in percent, printed by the tool), tip = the end of his cigar
export const PICS = {
  sleigh: { w: { size: [1600, 800], keep: [.46, .3], tip: [54.6, 36] }, t: { size: [768, 1536], keep: [.42, .35], tip: [48.6, 35.9] } },
  diner: { w: { size: [1600, 800], keep: [.45, .4], on: [41.69, 3.5, 8.94, 22.25] }, t: { size: [768, 1536], keep: [.5, .4], on: [53.39, 22.79, 22.4, 14.84] } },
  snowman: { w: { size: [1600, 800], keep: [.42, .4], snow: 1 }, t: { size: [768, 1536], keep: [.45, .4], snow: 1 } },
};
const CSS = `.wt{position:absolute;opacity:0;transition:opacity .25s linear}.wt img{position:absolute;display:block}.wt i{position:absolute;display:block}
@keyframes wt-tube{0%,31%{opacity:0}31.5%,33%{opacity:.9}33.5%,35%{opacity:.1}35.5%,36.5%{opacity:.7}37%,58%{opacity:0}58.5%,60%{opacity:1}60.5%,61.5%{opacity:.3}62%,83%{opacity:1}83.5%,84.5%{opacity:.35}85%,86%{opacity:.9}86.5%,100%{opacity:0}}
@keyframes wt-puff{0%{transform:translate(0,0) scale(.1)}22%{transform:translate(8%,-45%) scale(.5) rotate(-8deg)}55%{transform:translate(-6%,-135%) scale(.9) rotate(6deg)}80%{transform:translate(12%,-215%) scale(.75) rotate(14deg)}100%{transform:translate(26%,-285%) scale(0) rotate(20deg)}}
@keyframes wt-snow{0%{transform:translate(0,-4vh)}50%{transform:translate(2.2vh,50vh)}100%{transform:translate(-1vh,104vh)}}`;
const puff = (body, dark) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${body}" fill="#c3cdbd" stroke="#14120d" stroke-width="3.5" stroke-linejoin="round"/><path d="${dark}" fill="#8fada3"/></svg>`), PUFF = [puff('M22 84L9 70L10 53L20 43L19 27L32 15L49 17L58 8L76 14L82 29L92 42L90 60L79 68L74 83L56 91L42 86Z', 'M24 81L12 69L13 57L25 66L40 69L52 80L70 80L56 88L42 83Z'), puff('M30 90L14 82L8 64L18 51L16 36L29 24L43 25L54 11L72 17L77 32L90 41L92 60L82 74L67 77L57 89Z', 'M31 87L17 80L12 66L26 73L41 71L52 79L64 77L55 86Z')];
export function wait(box, id) {
  const all = Object.keys(PICS); let last = ''; try { last = localStorage.getItem('santa.wait') || ''; } catch (e) { }
  if (!PICS[id]) { const l = all.filter(n => n !== last); id = l[Math.random() * l.length | 0]; } try { localStorage.setItem('santa.wait', id); } catch (e) { }
  const css = document.createElement('style'); css.textContent = CSS; box.append(css); let shape = '', el = null;
  function put() { const w = innerWidth, h = innerHeight, k = w > h ? 'w' : 't', P = PICS[id][k], [W, H] = P.size, s = Math.max(w / W, h / H);
    if (k !== shape) { shape = k; el?.remove(); const d = el = document.createElement('div'); d.className = 'wt'; const im = new Image(); im.alt = ''; im.fetchPriority = 'high'; im.style.cssText = 'left:0;top:0;width:100%;height:100%'; im.onload = () => { d.style.opacity = 1; }; im.src = `${AT}${id}_${k}.webp`; d.append(im);
      if (P.on) { const o = new Image(); o.alt = ''; o.src = `${AT}${id}_${k}_on.webp`; o.style.cssText = `left:${P.on[0]}%;top:${P.on[1]}%;width:${P.on[2]}%;height:${P.on[3]}%;animation:wt-tube 3.7s linear infinite`; d.append(o); }
      // smoke cut out of paper, as everywhere in the street: it does not fade, it gets small
      if (P.tip) for (let i = 0; i < 4; i++) { const q = document.createElement('i'), z = k === 'w' ? 4 : 8.4; q.style.cssText = `left:${P.tip[0] - z / 2}%;top:${P.tip[1] - z * W / H}%;width:${z}%;height:${z * W / H}%;transform-origin:50% 100%;background:url("${PUFF[i % 2]}") center/100% 100%;animation:wt-puff 5.2s ${-i * 1.3}s linear infinite`; d.append(q); }
      if (P.snow) for (let i = 0; i < 16; i++) { const q = document.createElement('i'), z = .45 + (i * 7 % 5) * .13, t = 9 - z * 5 + (i % 3); q.style.cssText = `left:${(i * 61.8 + 7) % 100}%;top:0;width:${z}vh;height:${z}vh;border-radius:50%;background:#ece5cd;animation:wt-snow ${t}s ${-(i * 2.37) % t}s linear infinite`; d.append(q); }
      box.append(d); }
    // it fills the screen; what has to stay in sight stays as near the middle as the edges allow
    const x = Math.min(0, Math.max(w - W * s, w / 2 - P.keep[0] * W * s)), y = Math.min(0, Math.max(h - H * s, h / 2 - P.keep[1] * H * s)); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = W * s + 'px'; el.style.height = H * s + 'px'; }
  put(); return put;
}
