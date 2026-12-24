// Any word as bent glass: every letter is a few strokes; the tube runs round them at an even distance, as a glass bender would do it.
const D = Math.PI / 180, arc = (cx, cy, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * D; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
// width, strokes; one unit high
const G = {
  A: [.7, [[0, 0], [.35, 1], [.7, 0]], [[.13, .36], [.57, .36]]], B: [.58, [[0, 0], [0, 1], ...arc(.3, .76, .25, .24, 90, -90), [0, .52]], [[.3, .52], ...arc(.32, .26, .26, .26, 90, -90), [0, 0]]],
  C: [.66, arc(.36, .5, .36, .5, 50, 310, 20)], D: [.64, [[0, 0], [0, 1], ...arc(.24, .5, .4, .5, 90, -90), [0, 0]]], E: [.52, [[.52, 1], [0, 1], [0, 0], [.52, 0]], [[0, .52], [.44, .52]]],
  F: [.52, [[.52, 1], [0, 1], [0, 0]], [[0, .5], [.42, .5]]], G: [.72, [...arc(.37, .5, .37, .5, 48, 352, 22), [.735, .45], [.44, .45]]], H: [.62, [[0, 0], [0, 1]], [[.62, 0], [.62, 1]], [[0, .5], [.62, .5]]],
  I: [.0, [[0, 0], [0, 1]]], J: [.46, [[.46, 1], ...arc(.23, .23, .23, .23, 0, -170, 10)]], K: [.6, [[0, 0], [0, 1]], [[.58, 1], [0, .42]], [[.2, .6], [.6, 0]]], L: [.48, [[0, 1], [0, 0], [.48, 0]]],
  M: [.8, [[0, 0], [.04, 1], [.4, .3], [.76, 1], [.8, 0]]], N: [.64, [[0, 0], [0, 1], [.64, 0], [.64, 1]]], O: [.76, arc(.38, .5, .38, .5, 0, 360, 26)], P: [.56, [[0, 0], [0, 1], ...arc(.28, .73, .27, .27, 90, -90), [0, .46]]],
  Q: [.76, arc(.38, .5, .38, .5, 0, 360, 26), [[.48, .26], [.78, -.04]]], R: [.58, [[0, 0], [0, 1], ...arc(.28, .73, .27, .27, 90, -90), [0, .46]], [[.26, .46], [.58, 0]]], S: [.58, [...arc(.29, .755, .27, .245, 32, 270), ...arc(.29, .255, .29, .255, 90, -148)]],
  T: [.62, [[0, 1], [.62, 1]], [[.31, 1], [.31, 0]]], U: [.64, [[0, 1], ...arc(.32, .32, .32, .32, 180, 360), [.64, 1]]], V: [.68, [[0, 1], [.34, 0], [.68, 1]]], W: [.9, [[0, 1], [.22, 0], [.45, .75], [.68, 0], [.9, 1]]], X: [.62, [[0, 0], [.62, 1]], [[0, 1], [.62, 0]]],
  Y: [.64, [[0, 1], [.32, .5], [.64, 1]], [[.32, .5], [.32, 0]]], Z: [.6, [[0, 1], [.6, 1], [0, 0], [.6, 0]]], '!': [0, [[0, .32], [0, 1]], [[0, 0], [0, .02]]], '-': [.4, [[0, .5], [.4, .5]]],
};
// letters of a word: { ch, x (left edge), w, strokes }, in units of the letter height
export function layout(word, gap, slant = .1) { let x = 0; const out = []; for (const ch of word) { if (ch === ' ') { x += .5; continue; } const [w, ...st] = G[ch] || G['-']; out.push({ ch, x, w, strokes: st.map(s => s.map(([a, b]) => [x + a + (b - .5) * slant, b])) }); x += w + gap; } return { letters: out, w: x - gap }; }
export const dist = st => (x, y) => { let m = 9; for (const s of st) for (let i = 1; i < s.length; i++) { const [ax, ay] = s[i - 1], bx = s[i][0] - ax, by = s[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); m = Math.min(m, Math.hypot(x - ax - bx * t, y - ay - by * t)); } return m; };
const MS = { 1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 5: [[0, 3], [2, 1]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]], 9: [[0, 2]], 10: [[1, 0], [3, 2]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]] };
// the lines at an even distance iso from the strokes: closed loops, outer ones turn left, holes turn right
export function loops(f, box, iso, st = .03, eps = .003) {
  const [x0, y0, x1, y1] = box, nx = Math.ceil((x1 - x0) / st), ny = Math.ceil((y1 - y0) / st), V = [], next = new Map(), P = new Map(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V.push(f(x0 + i * st, y0 + j * st) - iso); const v = (i, j) => V[j * (nx + 1) + i];
  const cut = (i, j, e) => { const [a, b, c, d, k] = e === 0 ? [i, j, i + 1, j, 'h' + i + '_' + j] : e === 1 ? [i + 1, j, i + 1, j + 1, 'v' + (i + 1) + '_' + j] : e === 2 ? [i, j + 1, i + 1, j + 1, 'h' + i + '_' + (j + 1)] : [i, j, i, j + 1, 'v' + i + '_' + j]; if (!P.has(k)) { const p = v(a, b), q = v(c, d), t = p / (p - q); P.set(k, [x0 + (a + (c - a) * t) * st, y0 + (b + (d - b) * t) * st]); } return k; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = (v(i, j) < 0 ? 1 : 0) | (v(i + 1, j) < 0 ? 2 : 0) | (v(i + 1, j + 1) < 0 ? 4 : 0) | (v(i, j + 1) < 0 ? 8 : 0); for (const [a, b] of MS[c] || []) next.set(cut(i, j, a), cut(i, j, b)); }
  const out = []; while (next.size) { const L = []; let k = next.keys().next().value; while (next.has(k)) { const n = next.get(k); next.delete(k); L.push(P.get(k)); k = n; } if (L.length > 5) out.push(thin(L, eps)); } return out;
}
// fewer points where the line is straight
function thin(L, eps) { const h = L.length >> 1, dp = a => { if (a.length < 3) return a; const p = a[0], q = a.at(-1), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; let m = 0, k = 0; for (let i = 1; i < a.length - 1; i++) { const d = Math.abs((a[i][0] - p[0]) * dy - (a[i][1] - p[1]) * dx) / l; if (d > m) { m = d; k = i; } } return m < eps ? [p, q] : [...dp(a.slice(0, k + 1)).slice(0, -1), ...dp(a.slice(k))]; }; return [...dp(L.slice(0, h + 1)).slice(0, -1), ...dp([...L.slice(h), L[0]]).slice(0, -1)]; }
export const area = L => L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
