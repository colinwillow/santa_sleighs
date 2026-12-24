// THE BUNGALOWS ON LAYOUT'S SUBURB STREET, only with ?homes=1 in the address. LAYOUT's suburb.js asks take() which lots are theirs (nothing is built there), ends.js puts them on the round's list with join();
// the houses themselves are made by the game (src/12pdh_homes.js), which fills in site.game. Owner: HOUSES. Doc: docs/areas/houses.md
export const HOMES = /[?&]homes=1/.test(globalThis.location?.search || '');
const WALLS = ['red', 'cream', 'pine', 'green'], THEIRS = { planksRed: 'red', planksCream: 'cream', planksPine: 'pine', brick: 'red' };
/* every lot on a straight that is not a chimney lot or the red house; also the one the ginger house had. No two neighbours alike, across the road neither */
export function take(lots, stand) { if (!HOMES) return []; const S = lots.filter(h => !h.chim && h.wreck !== 'red' && Math.abs(Math.sin(h.ry)) < .02).sort((a, b) => a.s - b.s), colour = h => h.home ? h.home.wall : h.chim ? null : h.wreck ? 'red' : THEIRS[h.wall];
  S.forEach((h, i) => { const near = lots.filter(q => q !== h && !(S.includes(q) && !q.home)).map(q => [Math.hypot(q.x - h.x, q.z - h.z), colour(q)]).filter(q => q[0] < 38 && q[1]).sort((a, b) => a[0] - b[0]), score = w => { const n = near.find(q => q[1] === w); return n ? n[0] : 99; }, wall = WALLS.map((w, j) => [score(w), -((j + 4 - i % 4) % 4), w]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0][2], e = h.side;
    const at = (u, v, y) => { const [x, z] = h.L(u, v); return [x, h.y + y, z]; }; delete h.wreck; Object.assign(h, { w: 10.5, d: 7.4, h: 3.1, rise: 2.8, gu: e * 7.35, walk: e * 1.26, make: stand, solid: [], home: { wall, flip: e < 0, spots: { chimney: at(-e * 5.75, -.47, 7.9), roof: at(-e * 4.35, -.3, 6.6) } } }); });
  return S; }
/* H = wrecks.js' list, or null. Each site looks to the round like a house that can come down: lamp, play, rise */
export function join(H, W, box) { const S = (W.sites || []).map((h, i) => { const o = { h, i, home: h.home, hurt: false, hi: [0, h.y + 6.6, 0], light: undefined, game: null, A: { lamp(hex) { o.light = hex; o.game?.lamp(hex); }, play(m) { o.hurt = true; o.game?.play(m); }, dispose() {} } }; box?.(o); return o; }); if (!S.length) return H;
  const B = H || { list: [], solids: [], hit: () => false, blast() {}, tick() {}, dispose() {}, rise() {} }, rise = B.rise; B.list = [...B.list, ...S]; B.homes = S;
  B.rise = o => { if (!o.home) return rise(o); o.game?.rise(); };
  /* those without a part in the round sleep and wake with the street's other lights */
  for (const o of S) if (!o.h.own) W.street.push({ x: o.h.x, z: o.h.z, panes: { paint(hex) { o.light = hex === undefined ? null : hex; o.game?.lamp(o.light); } } }); return B; }
