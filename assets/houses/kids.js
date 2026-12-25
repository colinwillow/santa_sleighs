// THE CHILDREN in the houses: who looks out from behind a front window. A stand-in until there is a real model of a child: whoever swaps it puts something else into the part 'small'
// (its zero is the middle of the window sill, x to the right, y up, z out to the street) and leaves everything else alone; given.js and deliver.js only show, hide and lift that part.
// kid(M, at the sill k metres per head, who): flat pieces, one a hair in front of the other. Most of the lower face is behind the sill, a torch or the room lights it from below.
const INK = 0x33211a, WHITE = 0xfbf1d2, TOOTH = 0xfff6dc;
export const KIDS = {
  narrow: { skin: 0xdda27a, warm: 0xf2c394, cheek: 0xd9785a, hair: 0x8c4a28, iris: 0x4e7f78, hat: 0x2f6a62, knit: 0x9c4a2c },
  trailer: { lamp: 1 },
  bungalow: { skin: 0xa8704c, warm: 0xcf9564, cheek: 0xb4583c, hair: 0x33221b, iris: 0x5d3a22, buns: 1, glass: 0xc04a35, knit: 0xc99a3c },
  lights: { skin: 0xe0aa84, warm: 0xf6caa0, cheek: 0xdd7e62, hair: 0xb8542c, iris: 0x4f7390, messy: 2, freckles: 1, gap: 1, glass: 0x2f6a62, knit: 0x7c3b34 },
  tower: { skin: 0xc98f66, warm: 0xe9b683, cheek: 0xc7694b, hair: 0x4a2c1c, iris: 0x6a4526, hat: 0xb4402f, gap: 1, knit: 0x54736c } };
// who = the number on the house
const AT = { 13: 'narrow', 7: 'trailer', 27: 'bungalow', 100: 'lights', 4: 'tower' };
// arm: a part of its own that waves (turn z), tongue: only shown when somebody has earned it. Both wait behind the head until deliver.js brings them to the front
export function kid(M, k, who, arm, tongue) {
  const q = KIDS[AT[who] || Object.keys(KIDS)[who % 5]], o = c => ({ c, e: 1, ink: 0 }); let z = -.006;
  const pts = l => { z += .0009; return l.map(([x, y]) => [x * k, y * k, z]); }, sh = (l, c) => fill(l, c), oval = (x, y, u, v, c, n = 14, r = 0) => sh(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, X = Math.cos(a) * u, Y = Math.sin(a) * v; return [x + X * Math.cos(r) - Y * Math.sin(r), y + X * Math.sin(r) + Y * Math.cos(r)]; }), c), rim = (x, y, u, v, c, n, r) => { oval(x, y, u + .06, v + .06, INK, n, r); oval(x, y, u, v, c, n, r); }, line = (l, w, c = INK) => M.path(pts(l), k * w, c, 0), both = f => { f(-1); f(1); };
  const flip = (e, l) => e < 0 ? l.map(([x, y]) => [-x, y]).reverse() : l;
  // in the trailer nobody is at home: the desk lamp from the kitchen looks out, and waves with the butter knife (kitchenroom.js)
  if (q.lamp) { const G = 0x4f8478, D = 0x2f5a50, B = 0xc09240; for (const x of [-.12, .12]) line([[x - .62, -.6], [x - .30, .55]], .13, INK), line([[x - .62, -.6], [x - .30, .55]], .07, G); rim(-.34, .56, .17, .17, B, 12); rim(0, 1.16, .98, .98, G, 26); oval(0, 1.16, .80, .80, D, 24); oval(0, 1.13, .72, .72, 0xe9c97e, 24); oval(.02, 1.08, .44, .44, 0xffe7a6, 18); oval(.02, 1.08, .30, .30, 0xfffbe4, 14); sh(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (.12 + .76 * i / 12); return [Math.cos(a) * .98, 1.16 + Math.sin(a) * .98]; }), D); line([[-.91, 1.52], [.91, 1.52]], .06, INK);
    if (arm) { const main = M; M = arm; z = .004; sh([[-.13, -.35], [.13, -.35], [.16, .42], [-.16, .42]], INK); sh([[-.07, -.29], [.07, -.29], [.10, .38], [-.10, .38]], 0x7d5533); sh([[-.17, .40], [.17, .40], [.21, 1.25], [.08, 1.48], [-.17, 1.40]], INK); sh([[-.11, .46], [.11, .46], [.15, 1.23], [.05, 1.40], [-.11, 1.33]], 0xdfe2d0); oval(.05, 1.16, .20, .15, 0xf3cf4e, 10); M = main; } return; }
  // hair behind the head
  if (q.buns) both(e => rim(e * .98, 1.95, .36, .36, q.hair, 12));
  // shoulders, ears low on the head, one round head that is wider at the cheeks than on top
  rim(0, -.35, 1.0, .5, q.knit, 16); both(e => { rim(e * 1.08, .78, .16, .2, q.skin, 10); oval(e * 1.1, .77, .08, .11, q.cheek, 8); });
  const head = (d, c) => sh(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, y = Math.sin(a), w = 1.04 + .1 * Math.max(0, -y) - .03 * Math.max(0, y); return [Math.cos(a) * (w + d), 1.02 + y * (.98 + d)]; }), c);
  head(.065, INK); head(0, q.skin);
  // the light from below: chin and cheeks
  oval(0, .36, .8, .3, q.warm, 18); both(e => { oval(e * .7, .52, .3, .24, q.warm, 14); oval(e * .72, .54, .19, .13, q.cheek, 12); });
  // big eyes, far apart, wide open
  both(e => { const x = e * .46, y = .98; oval(x, y, .3, .335, INK, 18); oval(x, y - .01, .255, .29, WHITE, 18); oval(x - e * .03, y + .0, .165, .185, q.iris, 14); oval(x - e * .03, y, .105, .12, INK, 12); oval(x - e * .03 + .06, y + .08, .055, .06, 0xffffff, 8); oval(x - e * .03 - .05, y - .08, .03, .03, 0xffffff, 6);
    line(flip(e, [[.27, 1.48], [.46, 1.565], [.66, 1.5]]), .07, q.hair); });
  if (q.freckles) for (const [x, y] of [[-.34, .6], [-.24, .66], [-.44, .67], [.34, .6], [.24, .66], [.44, .67]]) oval(x, y, .028, .028, q.cheek, 6);
  oval(0, .69, .115, .085, q.cheek, 10); oval(0, .715, .085, .055, q.warm, 8);
  // open mouth, a small smile
  sh([[-.24, .47], [-.17, .33], [0, .27], [.17, .33], [.24, .47], [0, .43]], INK); sh([[-.17, .435], [-.15, .375], [-.03, .36], [-.03, .415]], TOOTH); if (!q.gap) sh([[.03, .415], [.03, .36], [.15, .375], [.17, .435]], TOOTH);
  if (q.glass) { both(e => { const ring = Array.from({ length: 17 }, (_, i) => [e * .47 + Math.cos(i / 8 * Math.PI) * .39, .97 + Math.sin(i / 8 * Math.PI) * .39]); line(ring, .115, INK); line(ring, .06, q.glass); }); line([[-.09, 1.02], [.09, 1.02]], .09, INK); both(e => line([[e * .85, 1.0], [e * 1.04, .92]], .07, INK)); }
  // on top
  if (q.hat) { sh([[-1.02, 1.5], [1.02, 1.5], [.98, 2.05], [.55, 2.5], [.05, 2.62], [-.55, 2.42], [-.96, 2.0]], INK); sh([[-.95, 1.56], [.95, 1.56], [.91, 2.02], [.5, 2.44], [.05, 2.55], [-.5, 2.36], [-.89, 1.97]], q.hat); sh([[.0, 2.6], [.62, 2.3], [1.2, 1.72], [1.36, 1.86], [.85, 2.55]], INK); sh([[.1, 2.52], [.66, 2.3], [1.2, 1.82], [1.28, 1.9], [.8, 2.47]], q.hat); rim(1.36, 1.68, .19, .19, 0xefe0b4, 12); sh([[-1.1, 1.4], [0, 1.6], [1.1, 1.4], [1.08, 1.78], [0, 1.98], [-1.08, 1.78]], INK); sh([[-1.04, 1.47], [0, 1.67], [1.04, 1.47], [1.02, 1.73], [0, 1.92], [-1.02, 1.73]], 0xefe0b4); }
  else { const tuft = q.messy === 2 ? [[-1.12, 1.15], [-1.3, 1.55], [-1.05, 1.62], [-1.22, 2.05], [-.8, 2.0], [-.75, 2.42], [-.35, 2.18], [-.05, 2.55], [.2, 2.2], [.62, 2.44], [.68, 2.05], [1.15, 2.12], [1.02, 1.68], [1.3, 1.5], [1.12, 1.15]] : q.messy ? [[-1.12, 1.2], [-1.2, 1.75], [-.95, 1.9], [-.85, 2.25], [-.4, 2.2], [-.1, 2.36], [.05, 2.72], [.22, 2.3], [.7, 2.3], [.88, 1.95], [1.22, 1.8], [1.12, 1.2]] : [[-1.1, 1.2], [-1.02, 1.75], [-.6, 2.12], [0, 2.22], [.6, 2.12], [1.02, 1.75], [1.1, 1.2]];
    // the fringe leaves the brows free
    const low = q.buns ? [[.92, 1.5], [.06, 1.78], [0, 2.0], [-.06, 1.78], [-.92, 1.5]] : [[.9, 1.52], [.6, 1.72], [.42, 1.6], [.2, 1.78], [-.08, 1.62], [-.32, 1.78], [-.55, 1.62], [-.9, 1.52]], all = [...tuft].reverse().concat([...low].reverse()), grow = l => { const n = l.length; return l.map(([x, y], i) => { const [a, b] = l[(i + n - 1) % n], [c, d] = l[(i + 1) % n], u = c - a, v = d - b, m = Math.hypot(u, v) || 1; return [x + v / m * .06, y - u / m * .06]; }); };
    fill(grow(all), INK); fill(all, q.hair); }
  // sleeves too long, three fingers over the sill
  both(e => { rim(e * 1.12, .12, .24, .17, q.knit, 12); for (let i = -1; i < 2; i++) rim(e * 1.12 + i * .13, -.03, .04, .1, q.warm, 8); });
  if (arm) { const main = M; M = arm; z = .004; rim(0, 0, .3, .24, q.knit, 12); rim(0, .32, .17, .42, q.knit, 12); rim(0, .86, .19, .2, q.warm, 12); for (let i = -1; i < 2; i++) rim(i * .13, 1.1 - Math.abs(i) * .04, .055, .14, q.warm, 8, -i * .25); rim(.22, .84, .05, .11, q.warm, 8, -.9); M = main; }
  if (tongue) { const main = M; M = tongue; z = .012; sh([[-.1, .02], [.1, .02], [.11, -.13], [.05, -.21], [-.05, -.21], [-.11, -.13]], INK); sh([[-.065, .02], [.065, .02], [.075, -.12], [.035, -.17], [-.035, -.17], [-.075, -.12]], 0xd4574f); line([[0, 0], [0, -.11]], .02, 0x9a2f30); M = main; }
  // any outline cut into ears, all on one level
  function fill(l, c) { z += .0009; const Z = z, area = l.reduce((s, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return s + x * v - u * y; }, 0), L = area < 0 ? [...l].reverse() : [...l], cr = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); let guard = 200;
    while (L.length > 2 && guard--) for (let i = 0; i < L.length; i++) { const a = L[(i + L.length - 1) % L.length], b = L[i], d = L[(i + 1) % L.length]; if (L.length > 3 && (cr(a, b, d) <= 0 || L.some(p => p !== a && p !== b && p !== d && cr(a, b, p) >= 0 && cr(b, d, p) >= 0 && cr(d, a, p) >= 0))) continue; M.poly([a, b, d].map(([x, y]) => [x * k, y * k, Z]), o(c)); L.splice(i, 1); break; } }
}
