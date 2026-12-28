// WHAT TIES A REINDEER TO A ROOF (docs/REINDEER_DRIVE.md): a steel rack and hemp rope, crossed over his belly and knotted at the sides. Metres of the green truck's own axes, y = 0 is its roof; where he lies in it: ride.js
const ROPE = { c: 0xb48c52, t: 'cloth', ink: 0, hull: 1 }, KNOT = { c: 0xa57d47, t: 'cloth', ink: 0, hull: 1 }, STEEL = { c: 0x4b5252, t: 'metal', gloss: 1, ink: 0, hull: 1 };
// w, z0, z1: half the rack's width, its back and front; y: how high its bars are. over: how high and wide the rope goes round him at [z]: his belly is up there
export const RACK = { w: .80, z0: -.66, z1: .90, y: .13 };
function rack(P) { const B = P.part('rack', { mat: 'metal', hp: 40 }), { w, z0, z1, y } = RACK; for (const h of [y, y + .13]) B.pipe([[-w, h, z0], [w, h, z0], [w, h, z1], [-w, h, z1], [-w, h, z0]], .020, STEEL, 6); for (let i = 0; i <= 5; i++) { const z = z0 + (z1 - z0) * i / 5; B.pipe([[-w, y, z], [w, y, z]], .016, STEEL, 5); } for (const s of [-1, 1]) for (const z of [z0 + .04, (z0 + z1) / 2, z1 - .04]) B.pipe([[s * w, y + .13, z], [s * w, -.06, z]], .022, STEEL, 6);
  const R = P.part('rope', { mat: 'cloth' });
  // his body lying there: its middle at m; Z: each rope from here to there along the roof, half his width there, and how far up his belly is. Straight up from the rack till it touches him, over his belly, down again; between his legs, before and behind them
  const m = y + .52, over = (zl, zr, a, b) => { const p = [[-w, y + .13, zl]]; for (let i = 0; i <= 14; i++) { const u = -.22 + (Math.PI + .44) * i / 14, t = (i + 1) / 16; p.push([-Math.cos(u) * a, m + Math.sin(u) * b, zl + (zr - zl) * t]); } p.push([w, y + .13, zr]); return p; };
  const Z = [[.10, .50, .555, .455], [.52, .16, .56, .46], [-.24, -.14, .47, .35], [.80, .84, .46, .40]]; for (const z of Z) R.pipe(over(...z), .022, ROPE, 6);
  // knots: a fat one, two loose ends
  for (const s of [-1, 1]) for (const [i, z] of Z.map(q => q[s > 0 ? 1 : 0]).entries()) { const x = s * (w + .02), h = y + .13; for (const d of [-.028, 0, .028]) R.pipe([[x - s * .045, h - .03, z + d], [x + s * .03, h - .035, z + d], [x + s * .035, h + .035, z + d], [x - s * .045, h + .035, z + d]], .017, KNOT, 5); R.pipe([[x + s * .02, h, z], [x + s * .06, h - .09, z + .02], [x + s * .045, h - .24 - i * .05, z + .05]], .015, ROPE, 5); R.pipe([[x + s * .02, h, z], [x + s * .05, h - .07, z - .03], [x + s * .05, h - .16, z - .06]], .014, ROPE, 5); }
  return {}; }
export default { title: 'For the reindeer', items: [{ id: 'ropes', name: 'Roof rack with rope', tags: ['car'], size: [1.8, 1.2, 1.6], build: rack }] };
