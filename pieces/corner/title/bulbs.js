// Below the notch, and sideways no bulb behind it (the cable runs on to the edge).
// HOW FAR IT IS, without a word: a string of Christmas lights across the top of the loading picture, coming on bulb by bulb from the left with the real progress (guard.js, GUARD.p). The next one flickers while it is waiting for its turn. Only opacity moves: it goes on while the phone is busy.
const C = ['#c8402f', '#f0b23a'], INK = '#15180f', CSS = `.bl{position:absolute;left:0;top:0;width:100%;height:calc(env(safe-area-inset-top) + 74px);box-sizing:border-box;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left);overflow:visible;pointer-events:none}.bl .l{opacity:0}.bl .l.on{opacity:1}.bl .l.nx{animation:bl 2.3s linear infinite}@keyframes bl{0%,38%{opacity:0}39%,42%{opacity:.8}43%,45%{opacity:.1}46%,52%{opacity:.9}53%,79%{opacity:0}80%,82%{opacity:.7}83%,100%{opacity:0}}`;
export function bulbs(box, G) {
  if (!G || !('p' in G)) return; const css = document.createElement('style'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); css.textContent = CSS; s.setAttribute('class', 'bl'); s.setAttribute('aria-hidden', 'true'); box.append(css, s); let L = [], lit = -1;
  function show(p) { const n = Math.min(L.length, Math.floor(p * L.length + .001)); if (n === lit) return; lit = n; L.forEach((o, i) => o.setAttribute('class', 'l' + (i < n ? ' on' : i === n ? ' nx' : ''))); }
  function draw() {
    const w = innerWidth, cs = getComputedStyle(s), le = Math.max(parseFloat(cs.paddingLeft) || 0, 0), ri = Math.max(parseFloat(cs.paddingRight) || 0, 0), n = Math.max(9, Math.min(17, Math.round((w - le - ri) / 42))), top = parseFloat(cs.height) - 74, hang = [[-6, 8], [w * .47, 15], [w + 6, 5]], pts = []; let wire = '';
    // two bows, the cable a little thicker than a pencil line
    const bow = (a, b, d, t) => { const y = a[1] + (b[1] - a[1]) * t + d * 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t, y + top]; }, D = [24, 27];
    for (let k = 0; k < 2; k++) for (let i = k; i <= 20; i++) { const p = bow(hang[k], hang[k + 1], D[k], i / 20); wire += (wire ? 'L' : 'M') + p.map(v => v.toFixed(1)).join(' '); }
    for (let i = 0; i < n; i++) { const x = le + (i + .5) / n * (w - le - ri), k = x < hang[1][0] ? 0 : 1, t = (x - hang[k][0]) / (hang[k + 1][0] - hang[k][0]); pts.push([...bow(hang[k], hang[k + 1], D[k], t), (i * 37 % 11 - 5) * 2.2]); }
    const B = 'M-3.6 4.5C-8.5 9 -8 17 0 24.5C8 17 8.5 9 3.6 4.5Z';
    s.innerHTML = `<path d="${wire}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` + pts.map(([x, y, a], i) => { const c = C[i % 2]; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><path d="${B}" fill="#4a5148" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-4.6 9C-5 13 -3 17 -1 19" fill="none" stroke="#8b9284" stroke-width="1.5" stroke-linecap="round"/><g class="l"><circle cy="13.5" r="20" fill="${c}" opacity=".2"/><circle cy="13.5" r="13.5" fill="${c}" opacity=".26"/><path d="${B}" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-3.4 9.5C-4 13 -2.4 16 -.6 18.4" fill="none" stroke="#fff3c9" stroke-width="2.2" stroke-linecap="round"/></g><path d="M-4 -2.5H4V5H-4Z" fill="#3c4a3f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>`; }).join('');
    L = [...s.querySelectorAll('.l')]; lit = -1; show(G.p);
  }
  // also when only the edge around the notch changes (street.html's own viewport line, turning the phone)
  draw(); G.on = show; addEventListener('resize', draw); const ro = window.ResizeObserver && new ResizeObserver(draw); ro?.observe(s); addEventListener('santa-rest', () => { removeEventListener('resize', draw); ro?.disconnect(); }, { once: true });
}
