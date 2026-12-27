// What one looks at while something loads (every start but the title, which has its own sign): still pictures out of the game, another one than last time. No bar, no words but the sign; in each one small things move. Shot by tools/load_pics.mjs into images/load/.
// Everything that moves is a CSS animation of opacity and transform only: it goes on while the phone is busy with the shaders.
// ONE large picture each; the screen is a window on it (Colin, Dec 26: "you should be able to change your phone from portrait to landscape and it should be the same loading screen. It should just frame itself differently"). Turning the phone moves the window, nothing is loaded or started again.
//   wait(box, id)   puts it into box; ?wait=drag shows that one, ?stage=1 as it looks at that stage of the story
const AT = new URL('../../../images/load/', import.meta.url).href;
// HOW FAR THE STORY IS, asked only here: a loading picture shows nothing the player has not met yet (Colin, Dec 26). 1 = Santa alone, 2 = the toys are loose, 3 = Roger is with him. Nothing is saved yet, so it is 3 unless the address says otherwise; later the saved progress answers here
export const stage = () => { const n = +new URLSearchParams(location.search).get('stage'); return n >= 1 && n <= 3 ? n : 3; };
// place: the first shot of one place (first.js), shown only when that one is loading; the others are for every other start.
// see = what has to be in the window on every screen (left, top, right, bottom, in percent of the picture): as large as it goes, in the middle of it. Then where the small things are, in percent as the tool prints them: on = the lit tube (left, top, width, height; or one for each stage), spark = the foot of the dead F, tip = the end of his cigar, bag[stage] = the sack with something pushing inside. stages: a file for each stage (stop1, stop2, stop3); from: not before this stage
export const SIZE = [2240, 1280];
// the window on a picture: how large it is drawn and where its corner lies. first.js looks through the same window
export function frame(P, w, h) { const [W, H] = SIZE, [l, t, r, b] = P.see.map((v, i) => v / 100 * (i % 2 ? H : W)), s = Math.max(w / W, h / H, Math.min(w / (r - l), h / (b - t))), at = (a, n, all) => Math.min(0, Math.max(n - all * s, n / 2 - a * s)); return { s, left: at((l + r) / 2, w, W), top: at((t + b) / 2, h, H) }; }
export const PICS = {
  diner: { place: 1, see: [33, 18, 59.4, 90], on: [48.12, 30.7, 5.04, 6.48] },
  diner_town: { place: 1, see: [33, 18, 59.4, 90], on: [48.12, 30.7, 5.04, 6.48] },
  street: { place: 1, see: [48, 5, 74.4, 86] },
  street_plow: { place: 1, see: [48, 5, 74.4, 86] },
  start: { place: 1, snow: 1, see: [36, 0, 63.5, 88], on: [45.848, 26.562, 2.768, 7.187], spark: [46.5, 33] },
  garage: { place: 1, see: [29.6, 6, 56, 90] },
  stop: { stages: 1, snow: 1, see: [28.4, 3, 54.8, 85], on: [43.62, 23.12, 2.77, 7.73], spark: [44.7, 29.4], tip: [41.8, 58.1], bag: { 2: [7.32, 87.58, 23.35, 12.42], 3: [7.32, 87.58, 23.35, 12.42] } },
  drag: { place: 1, stages: 1, snow: 1, see: [39.4, 13, 65.8, 86], on: { 1: [48.97, 34.38, 2.59, 5.78], 3: [44.33, 33.83, 11.29, 9.22] }, spark: [50.0, 39.1], tip: [44.3, 48.0], bag: { 2: [52.63, 47.73, 13.53, 27.5], 3: [52.63, 47.73, 12.14, 27.5] } },
};
const CSS = `.wt{position:absolute;opacity:0;transition:opacity .25s linear}.wt img{position:absolute;display:block}.wt i{position:absolute;display:block}
@keyframes wt-tube{0%,31%{opacity:0}31.5%,33%{opacity:.9}33.5%,35%{opacity:.1}35.5%,36.5%{opacity:.7}37%,58%{opacity:0}58.5%,60%{opacity:1}60.5%,61.5%{opacity:.3}62%,83%{opacity:1}83.5%,84.5%{opacity:.35}85%,86%{opacity:.9}86.5%,100%{opacity:0}}
@keyframes wt-dead{0%,46%{opacity:0}46.5%,47.5%{opacity:.85}48%,50%{opacity:.1}50.5%,51.5%{opacity:.6}52%,71%{opacity:0}71.5%,74%{opacity:1}74.5%,75%{opacity:.3}75.5%,79%{opacity:1}79.5%,100%{opacity:0}}
@keyframes wt-spark{0%,46%{opacity:0;transform:scale(.3)}46.5%{opacity:1;transform:scale(1) rotate(20deg)}48%{opacity:1;transform:scale(.5) rotate(50deg)}49%,71%{opacity:0;transform:scale(.3)}71.5%{opacity:1;transform:scale(1.2) rotate(-15deg)}73%{opacity:1;transform:scale(.6) rotate(12deg)}74%,79%{opacity:0;transform:scale(.3)}79.5%{opacity:1;transform:scale(1.35) rotate(35deg)}81.5%{opacity:1;transform:scale(.5) rotate(70deg)}82.5%,100%{opacity:0;transform:scale(.2)}}
@keyframes wt-bag{0%,30%{opacity:0}33%,36%{opacity:1}39%,42%{opacity:0}44%,52%{opacity:1}56%,100%{opacity:0}}
@keyframes wt-aside{0%{transform:translate(0,0) scale(.1)}22%{transform:translate(62%,-22%) scale(.5) rotate(-8deg)}55%{transform:translate(135%,-85%) scale(.9) rotate(6deg)}80%{transform:translate(205%,-140%) scale(.75) rotate(14deg)}100%{transform:translate(265%,-195%) scale(0) rotate(20deg)}}
@keyframes wt-snow{0%{transform:translate(0,-4vh)}50%{transform:translate(2.2vh,50vh)}100%{transform:translate(-1vh,104vh)}}`;
const puff = (body, dark) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${body}" fill="#c3cdbd" stroke="#14120d" stroke-width="3.5" stroke-linejoin="round"/><path d="${dark}" fill="#8fada3"/></svg>`), PUFF = [puff('M22 84L9 70L10 53L20 43L19 27L32 15L49 17L58 8L76 14L82 29L92 42L90 60L79 68L74 83L56 91L42 86Z', 'M24 81L12 69L13 57L25 66L40 69L52 80L70 80L56 88L42 83Z'), puff('M30 90L14 82L8 64L18 51L16 36L29 24L43 25L54 11L72 17L77 32L90 41L92 60L82 74L67 77L57 89Z', 'M31 87L17 80L12 66L26 73L41 71L52 79L64 77L55 86Z')];
const STAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 0L56 34L78 12L64 40L100 44L67 54L88 80L58 63L54 100L45 65L18 86L36 56L0 50L35 42L16 16L43 34Z" fill="#f0a02c"/><path d="M50 24L55 42L72 40L58 51L66 68L51 58L38 70L42 53L26 46L44 42Z" fill="#fff6cf"/></svg>');
export function wait(box, id) {
  const now = stage(), all = Object.keys(PICS).filter(n => !PICS[n].place && now >= (PICS[n].from || 1)); let last = ''; try { last = localStorage.getItem('santa.wait') || ''; } catch (e) { }
  if (!PICS[id]) { const l = all.length > 1 ? all.filter(n => n !== last) : all; id = l[Math.random() * l.length | 0]; } try { localStorage.setItem('santa.wait', id); } catch (e) { }
  const css = document.createElement('style'), P = PICS[id], file = AT + id + (P.stages ? now : ''), [W, H] = SIZE, d = document.createElement('div'); css.textContent = CSS; d.className = 'wt';
  const pic = (src, [l, t, w, h], css2 = '') => { const o = new Image(); o.alt = ''; o.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%;${css2}`; o.src = src; d.append(o); return o; };
  // z = width in percent of the picture, at = its middle, or its foot
  const small = (at, z, foot, css2) => { const q = document.createElement('i'), h = z * W / H; q.style.cssText = `left:${at[0] - z / 2}%;top:${at[1] - (foot ? h : h / 2)}%;width:${z}%;height:${h}%;${css2}`; d.append(q); };
  const im = pic(file + '.webp', [0, 0, 100, 100]); im.fetchPriority = 'high'; im.onload = () => { d.style.opacity = 1; };
  if (P.on) pic(`${file}_${P.spark ? 'f' : 'on'}.webp`, Array.isArray(P.on) ? P.on : P.on[now] || P.on[1], `animation:${P.spark ? 'wt-dead 6.1s' : 'wt-tube 3.7s'} linear infinite;opacity:0`);
  if (P.bag?.[now]) pic(file + '_sack.webp', P.bag[now], 'opacity:0;animation:wt-bag 7.3s linear infinite');
  if (P.spark) small(P.spark, 2.4, 0, `opacity:0;background:url("${STAR}") center/100% 100%;animation:wt-spark 6.1s linear infinite`);
  // smoke cut out of paper, as everywhere in the street: it does not fade, it gets small
  if (P.tip) for (let i = 0; i < 4; i++) small(P.tip, 2.2, 1, `transform-origin:50% 100%;background:url("${PUFF[i % 2]}") center/100% 100%;animation:wt-aside 5.2s ${-i * 1.3}s linear infinite both`);
  if (P.snow) for (let i = 0; i < 22; i++) { const q = document.createElement('i'), z = .45 + (i * 7 % 5) * .13, t = 9 - z * 5 + (i % 3); q.style.cssText = `left:${(i * 61.8 + 7) % 100}%;top:0;width:${z}vh;height:${z}vh;border-radius:50%;background:#ece5cd;animation:wt-snow ${t}s ${-(i * 2.37) % t}s linear infinite`; d.append(q); }
  box.append(css, d);
  // the window: "see" as large as it fits, but the picture always fills the screen
  function put() { const f = frame(P, innerWidth, innerHeight); d.style.width = W * f.s + 'px'; d.style.height = H * f.s + 'px'; d.style.left = f.left + 'px'; d.style.top = f.top + 'px'; }
  put(); return put;
}
