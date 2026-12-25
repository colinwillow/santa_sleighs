// A bite is seen at the edge of the picture: from the side it came from a row of red paper teeth snaps in, and is gone again. Nothing shakes, the middle stays free.
//   bitten(cam, him, from, k)   him, from: where Santa stands, where the bite came from. k: 1 a small one, 2 the snowman
export const TEETH = { in: .07, stay: .12, out: .34, deep: .15, far: .055, color: '#a83324', dark: '#5c1a14' };
let el = null, path = null, back = null, run = null;
const N = 34, rnd = i => { const x = Math.sin(i * 91.7) * 4375.5; return x - Math.floor(x); };
// the way round the picture, corners included: a place at its edge and the way inwards
const edge = (u, w, h) => { let s = u * 2 * (w + h); if (s < w) return [s, 0, 0, 1]; s -= w; if (s < h) return [w, s, -1, 0]; s -= h; if (s < w) return [w - s, h, 0, -1]; s -= w; return [0, h - s, 1, 0]; };
function draw(a, k) { const w = innerWidth, h = innerHeight, m = Math.min(w, h), n = Math.round(N * (w + h) / m / 1.6), L = [], D = [], ax = Math.sin(a), ay = -Math.cos(a);
  const deep = (x, y) => { const X = (x / w - .5) * 2, Y = (y / h - .5) * 2, l = Math.hypot(X, Y) || 1, c = Math.max(0, (X * ax + Y * ay) / l); return m * (TEETH.far * .35 + TEETH.deep * k * c ** 2.2); };
  for (let i = 0; i < n; i++) { const [x0, y0] = edge(i / n, w, h), [x1, y1] = edge((i + 1) / n - 1e-6, w, h), [x, y] = edge((i + .5) / n, w, h), d = deep(x, y) * (.7 + .6 * rnd(i)), cx = w / 2 - x, cy = h / 2 - y, l = Math.hypot(cx, cy) || 1, [, , nx, ny] = edge((i + .5) / n, w, h), ix = nx * .75 + cx / l * .25, iy = ny * .75 + cy / l * .25; L.push(`L${x0.toFixed(1)} ${y0.toFixed(1)}L${(x + ix * d).toFixed(1)} ${(y + iy * d).toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`); D.push(`L${x0.toFixed(1)} ${y0.toFixed(1)}L${(x + ix * d * 1.22 + 2).toFixed(1)} ${(y + iy * d * 1.22 + 2).toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`); }
  const o = `M-60 -60H${w + 60}V${h + 60}H-60ZM0 0`; path.setAttribute('d', o + L.join('') + 'Z'); back.setAttribute('d', o + D.join('') + 'Z'); el.setAttribute('viewBox', `0 0 ${w} ${h}`); }
export function bitten(cam, him, from, k = 1) {
  if (!el) { const ns = 'http://www.w3.org/2000/svg'; el = document.createElementNS(ns, 'svg'); el.id = 'bite'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;opacity:0;will-change:transform,opacity'; back = document.createElementNS(ns, 'path'); path = document.createElementNS(ns, 'path'); for (const [p, c] of [[back, TEETH.dark], [path, TEETH.color]]) { p.setAttribute('fill', c); p.setAttribute('fill-rule', 'evenodd'); el.append(p); } document.body.append(el); }
  // up = in front of him, down = behind him, as the picture is turned now
  const e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], rx = e[0], rz = e[2], x = from.x - him.x, z = from.z - him.z; draw(Math.atan2(x * rx + z * rz, x * fx + z * fz), Math.min(1.5, k)); // the browser runs it by itself, so it is on time even when a frame is late
  const { in: i, stay, out } = TEETH, all = i + stay + out; run?.cancel(); run = el.animate([{ transform: 'scale(1.22)', opacity: 0, easing: 'ease-out' }, { transform: 'scale(1)', opacity: 1, offset: i / all }, { transform: 'scale(1)', opacity: 1, offset: (i + stay) / all, easing: 'ease-in' }, { transform: 'scale(1.22)', opacity: 0 }], all * 1000);
}
