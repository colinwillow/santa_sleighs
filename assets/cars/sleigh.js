// Santa's sleigh: battered red wood in iron bands, a clockwork engine, a brass key at the back. "fly" turns it into the machine with bat wings and guns.
// Sounds it needs later: key ratchet, gear hum, steam burst, canvas snap, iron clack for the runners, barrel spin up.
import * as T from 'three';
import { INK } from '../../pieces/corner/build.js';
import { PL, V, clamp, mix, part, soft, knock, lerpT, arc, skin, ribbon, cylX, cylZ, cylY, ball, discX, turn, tube, bolts, gear, Rig, mat, between } from './rig.js';
const red = { c: 0xb8452f, t: 'cloth', gloss: .4 }, brass = { c: 0xcb972f, t: 'cloth' }, iron = { c: 0x9c9783, t: 'metal', e: .22 }, dirt = { c: 0x625e50, t: 'metal', e: .15 }, dark = { c: 0x1a1f1a, ink: 0 }, copper = { c: 0xb86e4c, t: 'cloth', gloss: 1 }, canvas = { c: 0xc7b48e, t: 'cloth' };
// the body, seen from the side: bottom, top edge, half width along z
const LOW = [[-1.84, .62], [-1.7, .42], [-1.45, .33], [1.2, .34], [1.5, .42], [1.7, .55], [1.78, .72]], TOP = [[-1.84, 1.36], [-.5, 1.36], [-.27, 1.02], [0, 1.0], [.1, .85], [.24, .8], [.5, .8], [.75, .88], [1.05, 1.05], [1.3, 1.15], [1.5, 1.14], [1.78, 1.0]], WID = [[-1.84, .74], [-1.5, .8], [.8, .78], [1.4, .74], [1.78, .66]], SEC = [[0, .85], [.1, .95], [.35, 1], [.8, .985], [1, .96]];
const low = z => lerpT(LOW, z), top = z => lerpT(TOP, z), hw = (z, y) => lerpT(WID, z) * lerpT(SEC, clamp((y - low(z)) / (top(z) - low(z))));
const S2 = [1, -1];

function body(B, o) {
  // side skins, with a hole for the engine between z -1.2 and .3
  const side = (s, zs, y0, y1, nv, x) => { const z = s > 0 ? zs.slice().reverse() : zs; skin(B, z.length - 1, nv, (i, j) => { const q = z[i], a = y0(q), y = a + (y1(q) - a) * j / nv; return [s * hw(q, y), y, q]; }, { ...red, ...x }); };
  const ZF = [.3, .42, .55, .75, .95, 1.15, 1.35, 1.5, 1.62, 1.72, 1.78], ZR = [-1.84, -1.78, -1.7, -1.58, -1.45, -1.2], ZM = [-1.2, -.5, -.27, 0, .1, .24, .3];
  for (const s of S2) {
    side(s, ZF, low, top, 4); side(s, ZR, low, top, 4); side(s, ZM, () => .98, z => Math.max(.98, top(z)), 1); side(s, ZM, low, () => .43, 1); side(s, [.1, .24, .3], () => .78, z => Math.min(.98, top(z)), 1);
    const at = (z, y, u = .006) => [s * (hw(z, y) + u), y, z], run = (zs, y, w) => B.path(zs.map(z => at(z, typeof y === 'function' ? y(z) : y)), w, INK, .002);
    run([...ZR, ...ZM.slice(1), ...ZF.slice(1)], z => low(z) + .01, .016); for (const y of [.56, .72, .88]) { run(ZF.filter(z => y < top(z) - .04 && y > low(z) + .05), y, .009); run(ZR.filter(z => y > low(z) + .05), y, .009); } run(ZR, 1.12, .009); run([-1.2, -.5], 1.12, .009);
    // flaked paint: bare wood and tin showing
    let q = 5; const R = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 17; i++) { const f = i < 11, z = f ? .4 + R() * 1.28 : -1.24 - R() * .5, y0 = low(z) + .06, y = y0 + (top(z) - y0 - .05) * R(), r = .018 + R() * R() * .075, k = 6, p = Array.from({ length: k }, (_, j) => { const a = -j / k * 6.283 * s, d = r * (.5 + R() * .8); return at(z + Math.cos(a) * d * 1.5, clamp(y + Math.sin(a) * d, low(z) + .02, top(z) - .02), .007); }); B.poly(p, { c: [0x8d7b5e, 0x6e4630, 0xa29c86][i % 3], ink: 0 }); }
    // engine room: back wall, floor, frame of iron
    B.quad(...(s > 0 ? [[.5, .43, .3], [.5, .43, -1.2], [.5, 1, -1.2], [.5, 1, .3]] : [[-.5, .43, -1.2], [-.5, .43, .3], [-.5, 1, .3], [-.5, 1, -1.2]]), dark); B.box(s * .45, s * .74, .4, .44, -1.2, .3, dark); B.box(s * .45, s * .74, .96, .99, -1.2, .1, dark); for (const z of [-1.2, .3]) B.box(s * .45, s * .7, .43, .98, z - .01, z + .01, dark);
    B.box(s * .76, s * .84, .36, .45, -1.62, 1.02, iron); bolts(B, [-1.5, -1.0, -.6, -.1, .4, .85].map(z => [s * .845, .405, z]), .026);
    for (const [z, w] of [[-1.2, .05], [.3, .055]]) { const L = [low(z) + .02, .5, .7, .9, Math.min(1.1, top(z))]; skin(B, L.length - 1, 1, (i, j) => [s * (hw(z, L[i]) + .022), L[i], z + (j ? w : -w) * s], { ...iron, flip: 1, hull: 1 }); for (const e of [-w, w]) B.path(L.map(y => [s * (hw(z, y) + .024), y, z + e]), .011); bolts(B, L.map(y => [s * (hw(z, y) + .03), y + (y < .5 ? .04 : -.03), z]), .024); }
    // mustard edge that runs over the bonnet, dips at the elbow and climbs the seat
    const RL = [[1.74, 1.04], [1.52, 1.17], [1.28, 1.18], [1.05, 1.08], [.75, .91], [.5, .825], [.24, .825], [.1, .87], [.02, 1.02], [-.27, 1.045], [-.36, 1.16], [-.56, 1.66]]; ribbon(B, RL, s > 0 ? .69 : -.80, s > 0 ? .80 : -.69, .055, { ...brass, ink: .013 }); bolts(B, [[1.4, 1.175], [.9, 1.0], [.37, .825], [-.13, 1.035], [-.46, 1.4]].map(([z, y]) => [s * .806, y, z]), .024, 0x5d4316);
    // small repairs: plaster of planks, louvres, step, brackets
    for (const [z, y, a] of [[.56, .62, .6], [.55, .62, -.75]]) { B.push(s * (hw(z, y) + .018), y, z, s * Math.PI / 2, 0, a); B.box(-.1, .1, -.018, .018, -.012, .012, { c: 0xc9bb95, ink: .009 }); B.pop(); }
    B.box(s * .72, s * .80, .58, .96, -1.68, -1.32, { ...iron, ink: .012 }); for (let i = 0; i < 6; i++) B.quad(...(s > 0 ? [[.812, .61 + i * .056, -1.35], [.812, .61 + i * .056, -1.65], [.806, .645 + i * .056, -1.65], [.806, .645 + i * .056, -1.35]] : [[-.812, .61 + i * .056, -1.65], [-.812, .61 + i * .056, -1.35], [-.806, .645 + i * .056, -1.35], [-.806, .645 + i * .056, -1.65]]), { c: 0x1d221c, ink: .007 });
    B.box(s * .80, s * .97, .425, .455, .42, .74, { ...iron, ink: .012 }); for (let i = 0; i < 4; i++) B.seg([s * .82, .458, .47 + i * .07], [s * .95, .458, .47 + i * .07], .012); tube(B, [[s * .84, .34, .58], [s * .95, .43, .58]], .014, dirt, 5);
    // inside wall, gun bay beside his knees
    const IZ = [.3, .5, .75, .95, 1.12]; skin(B, 4, 1, (i, j) => { const z = IZ[s > 0 ? i : 4 - i]; return [s * .69, j ? top(z) : .48, z]; }, { c: 0x6e3a28, t: 'planks' }); B.box(s * .5, s * .72, .8, .82, .1, .3, { c: 0x6e3a28 }); B.box(s * .5, s * .74, .985, 1.02, -.45, .08, { c: 0x6e3a28, t: 'planks' }); B.box(s * .49, s * .505, .48, 1.0, -.45, .3, { c: 0x6e3a28, t: 'planks' }); B.box(s * .38, s * .69, .48, .87, .66, 1.14, { ...dirt, c: 0x6d6a58 });
    // engine: boiler, gauge, copper pipes, the pipe that smokes
    cylZ(B, s * .56, .76, -.84, -1.17, .17, { ...iron, ink: .012 }, 9); for (const z of [-.88, -1.12]) tube(B, [[s * .56, .76, z - .018], [s * .56, .76, z + .018]], .18, { ...dirt, hull: 0 }, 10);
    cylX(B, s * .5, s * .72, .87, -.62, .115, { ...brass, ink: .01 }, 9); discX(B, s * .724, .87, -.62, .115, s, { pl: PL.gauge, e: .35 }); if (s < 0) B.seg([-.73, .87, -.62], [-.73, .93, -.57], .014, 0xa5402f, 0);
    const p = (pts, r, c = copper) => { tube(B, pts.map(([z, y, x = .66]) => [s * x, y, z]), r, { ...c, ink: 0 }, 6); for (const [z, y, x = .66] of [pts[0], pts.at(-1)]) ball(B, s * x, y, z, r * 1.4, r * 1.4, r * 1.4, { ...c, c: 0x8f5239, hull: 0 }, 6, 2); };
    p([[.26, .5, .72], [-.32, .5, .72], [-.42, .56, .68]], .043); p([[-.36, .93, .6], [-.5, .93, .6]], .035); p([[-.74, .93, .64], [-.8, .93, .66], [-.8, .6, .7], [-.55, .56, .68]], .036); p([[.24, .72, .6], [.2, .9, .6], [-.1, .93, .6]], .03, dirt);
    tube(B, [[s * .7, .5, -.7], [s * .74, .5, -1.0], [s * .82, .6, -1.09]], .042, { ...copper, ink: 0 }, 6); cylZ(B, s * .74, .5, -.86, -.9, .055, { ...iron, ink: 0 }, 6); B.push(s * .82, .6, -1.09, 0, 0, 0); ball(B, 0, 0, 0, .05, .05, .05, { c: 0x12150f, hull: 0 }, 6, 4); B.pop();
    // rack posts and hooks that carry the folded wing
    for (const z of [-.62, -1.2, -1.74]) tube(B, [[s * .7, 1.34, z], [s * .7, 1.92, z]], .028, { ...iron, ink: 0 }, 6); tube(B, [[s * .7, 1.92, -.56], [s * .7, 1.92, -1.8]], .032, { ...iron, ink: 0 }, 6); tube(B, [[s * .7, 1.62, -.62], [s * .7, 1.62, -1.74]], .02, { ...dirt, ink: 0 }, 5);
    for (const z of [-.8, -1.28]) B.path([[s * .7, 1.62, z], [s * .8, 1.6, z], [s * .93, 1.61, z], [s * .97, 1.7, z]], .035, 0x4e4a3e, 0);
    B.box(s * .7, s * .82, 1.68, 1.9, -.56, -.4, { ...iron, ink: .012 }); B.box(s * .66, s * .78, 1.34, 1.7, -.54, -.44, { ...dirt, ink: .01 });
    // tail lamps, cold
    B.box(s * .46, s * .7, .8, .97, -1.90, -1.80, { ...iron, ink: .012 }); B.box(s * .49, s * .67, .83, .94, -1.915, -1.89, { c: 0x7a2c1e, ink: .008 });
  }
  // belly, nose and back: one skin across
  const P = [[1.78, 1.02], [1.785, .9], [1.782, .72], [1.7, .55], [1.5, .42], [1.2, .34], [-.2, .335], [-1.45, .33], [-1.7, .42], [-1.84, .62], [-1.845, 1.0], [-1.84, 1.36]], X = 6, half = ([z, y]) => hw(Math.min(z, 1.78), y); skin(B, P.length - 1, X, (i, j) => { const k = j / X * 2 - 1; return [k * half(P[i]), P[i][1] - (i > 3 && i < 8 ? .03 * (1 - k * k) : 0), P[i][0] + (i < 4 ? .07 : i > 8 ? -.03 : 0) * (1 - k * k)]; }, red);
  for (const s of S2) B.path(P.slice(0, 5).map(q => [s * (half(q) + .004), q[1], q[0] + .006]), .016); for (const s of S2) B.path(P.slice(7).map(q => [s * (half(q) + .004), q[1], q[0] - .006]), .016); for (const y of [.72, .88]) B.path([-1, -.5, 0, .5, 1].map(k => [k * .63, y, 1.79 + .05 * (1 - k * k) + .008]), .009); for (const y of [.75, 1.0, 1.2]) B.path([[-.76, y, -1.862], [0, y, -1.885], [.76, y, -1.862]], .009);
  // iron bands round the nose
  for (const x of [-.5, .5]) { ribbon(B, [[1.74, 1.1], [1.83, .92], [1.815, .72], [1.73, .53], [1.52, .395], [1.2, .315], [.9, .31]], x - .045, x + .045, .025, iron); bolts(B, [[x, .92, 1.85], [x, .7, 1.835], [x, .52, 1.75]], .026); }
  for (const x of [-.32, .32]) { B.box(x - .04, x + .04, .55, 1.34, -1.90, -1.84, { ...iron, ink: .012 }); bolts(B, [.65, .95, 1.25].map(y => [x, y, -1.905]), .026); }
  // bonnet with its patch, dashboard
  const CZ = [1.0, 1.15, 1.3, 1.5, 1.66, 1.76]; skin(B, CZ.length - 1, 4, (i, j) => { const k = j / 4 * 2 - 1, z = CZ[i]; return [k * .72 * (z > 1.6 ? .94 : 1), top(z) + .03 + .05 * (1 - k * k), z]; }, { ...red, rim: 1 }); B.quad([-.7, .5, .99], [.7, .5, .99], [.7, 1.1, .99], [-.7, 1.1, .99], { c: 0x4a3324, t: 'planks' }); B.box(-.7, .7, 1.02, 1.09, .95, 1.02, brass);
  cylZ(B, 0, .93, .99, .93, .085, { ...brass, hull: 0, ink: .01 }, 9); for (const [x, r] of [[-.2, .045], [.2, .045]]) cylZ(B, x, .93, .99, .945, r, { ...iron, hull: 0, ink: .009 }, 7);
  { const g = new T.CylinderGeometry(.055, .055, .02, 9, 1, false, 0, 4.9); g.translate(.42, 1.115, 1.1); B.add(g, { c: 0xb27a3e, ink: .008, hull: 1 }); bolts(B, [[.42, 1.13, 1.1], [.4, 1.13, 1.08], [.44, 1.13, 1.12]], .02, 0x3a2114); }
  // cockpit floor, seat
  B.box(-.7, .7, .44, .48, -.45, 1.1, { c: 0x4d3a29, t: 'planks' }); B.box(-.47, .47, .48, .66, -.4, .26, { c: 0x5e3123, t: 'planks' }); B.rbox(-.49, .49, .64, .84, -.42, .3, .05, { c: 0x9a3a2a, t: 'cloth' }); B.quad([-.45, .845, .25], [.45, .845, .25], [.45, .845, -.36], [-.45, .845, -.36], { pl: PL.tuft, uv: [0, .3, 1, 1], ink: 0, e: .2 });
  B.push(0, .8, -.4, 0, -.14); B.rbox(-.62, .62, 0, .94, -.16, .02, .06, { c: 0x9a3a2a, t: 'cloth', ink: .01 }); B.quad([-.55, .06, .025], [.55, .06, .025], [.55, .88, .025], [-.55, .88, .025], { pl: PL.tuft, ink: 0, e: .35 }); B.pop();
  // deck, rack across, ropes' rails
  B.box(-.76, .76, 1.33, 1.38, -1.84, -.5, { c: 0x6e4a30, t: 'planks' }); for (const z of [-.56, -1.8]) { tube(B, [[-.7, 1.92, z], [.7, 1.92, z]], .032, { ...iron, ink: 0 }, 6); tube(B, [[-.7, 1.62, z], [.7, 1.62, z]], .02, { ...dirt, ink: 0 }, 5); } for (const x of [-.25, .25]) tube(B, [[x, 1.36, -1.8], [x, 1.92, -1.8]], .02, { ...dirt, ink: 0 }, 5);
  // lamp housing on the nose
  B.push(0, 1.0, 1.99); cylX(B, -.52, .52, 0, -.03, .142, { ...dirt, ink: .012 }, 9); cylX(B, -.5, .5, 0, .07, .08, { c: 0xb9b390, ink: 0, hull: 0 }, 8); for (const s of S2) { cylX(B, s * .5, s * .64, 0, 0, .155, { ...iron, ink: .013 }, 10, s > 0 ? .13 : .155); cylX(B, s * .64, s * .72, 0, 0, .05, { ...iron, hull: 0, ink: .01 }, 7); B.box(s * .4 - .04, s * .4 + .04, .06, .16, -.28, .0, { ...iron, ink: .011 }); } for (const y of [.1, -.1]) tube(B, [[-.52, y * 1.15, .1], [.52, y * 1.15, .1]], .013, { ...iron, ink: 0 }, 5); for (const x of [-.25, .02, .27]) B.path(arc(0, 0, .16, 1.0, -1.0, 4).map(([a, b]) => [x, b, a]), .02, 0x6c6858, 0); B.pop();
  cylZ(B, 0, 1.17, -1.84, -1.95, .1, { ...iron, ink: .012 }, 10);
  // a little fir tree that smells of fir tree, on a string from the rack
  B.cable([.5, 1.9, -1.84], [.5, 1.52, -1.87], 0, .01, 0, 2); B.poly([[.5, 1.54, -1.87], [.45, 1.44, -1.87], [.475, 1.44, -1.87], [.43, 1.34, -1.87], [.57, 1.34, -1.87], [.525, 1.44, -1.87], [.55, 1.44, -1.87]].reverse(), { c: 0x3f7a4c, ink: .01 });
  if (o.snow !== 0) { const n = { drip: .7, lit: .5, step: .33 }; B.cap([-.6, 1.12, 1.96], [-.05, 1.12, 1.96], .16, .05, n); B.cap([.3, 1.12, 1.96], [.62, 1.12, 1.96], .15, .04, n); B.cap([-.66, 1.2, 1.44], [.15, 1.23, 1.44], .3, .06, n); for (const s of S2) { B.cap([s * .74, 1.05, -.24], [s * .74, 1.03, .0], .1, .03, n); B.cap([s * .7, 1.95, -.62], [s * .7, 1.95, -1.02], .08, .03, n); } B.cap([-.6, 1.95, -1.8], [.1, 1.95, -1.8], .08, .035, n); }
}

function sack(B) {
  const f = (u, v) => { const a = u * 6.2832, b = v * Math.PI, k = 1 + .05 * Math.sin(a * 3 + 1) * Math.sin(b) + .035 * Math.sin(a * 5 + b * 4), sq = Math.pow(Math.sin(b), .62), c = Math.cos(b), g = 1 - .1 * Math.pow(Math.abs(Math.sin(a * 2.0 + .4)), 6); return [Math.cos(a) * sq * .64 * k * g, 1.74 + Math.sign(c) * Math.pow(Math.abs(c), .8) * .42 * k, -1.18 + Math.sin(a) * sq * .57 * k * g]; }, out = (u, v, d = .012) => { const p = f(u, v); return [p[0] * (1 + d * 1.6), 1.74 + (p[1] - 1.74) * (1 + d * 2.4), -1.18 + (p[2] + 1.18) * (1 + d * 1.8)]; };
  skin(B, 14, 7, (i, j) => f(i / 14, j / 7), { ...canvas, hull: 1, rim: 1 });
  for (const [u, v, r, c] of [[.10, .30, .055, 0xa5452f], [.36, .27, .05, 0x7d8a72], [.62, .33, .06, 0xa5452f], [.9, .33, .045, 0x8a6a4c]]) { const p = [[-1, -.9], [1, -1], [.9, 1], [-1.1, .8]].map(([a, b]) => out(u + a * r * .8, v + b * r * 1.2, .016)); B.poly(p, { c, t: 'cloth', ink: .01 }); }
  for (const u of [.02, .27, .52, .77]) B.path(Array.from({ length: 9 }, (_, i) => out(u + .015 * Math.sin(i), .02 + i * .06, .02)), .036, 0x6d5134, 0); for (const v of [.3]) B.path(Array.from({ length: 21 }, (_, i) => out(i / 20, v + .02 * Math.sin(i * 1.3), .02)), .034, 0x6d5134, 0); B.push(0, 2.18, -1.18); ball(B, 0, 0, 0, .08, .045, .07, { c: 0x7d5e3c }, 7, 4); B.seg([0, .02, 0], [.14, .03, .08], .035, 0x6d5134); B.seg([0, .02, 0], [-.1, .04, .1], .035, 0x6d5134); B.pop();
  for (const [u, v] of [[.06, .4], [.2, .42], [.34, .45], [.55, .42], [.7, .4], [.85, .44]]) B.path([out(u, v), out(u + .02, v + .09), out(u + .005, v + .16)], .012);
}
function milk(B) { for (const s of S2) { const x0 = s * .77, x1 = s * .97; B.box(x0, x1, 1.09, 1.33, -1.4, -.76, { ...brass, c: 0xd6a537, ink: .013 }); B.box(s * .785, s * .955, 1.30, 1.335, -1.385, -.775, { c: 0x4d3a16, ink: 0 }); for (let i = 0; i < 4; i++) { const z = -.84 - i * .16, x = s * .975; for (const [a, b] of [[0, 1], [1, 0]]) { B.seg([x, 1.13 + a * .13, z - .055], [x, 1.13 + b * .13, z + .055], .016, 0x5d4316, 0); } B.path([[x, 1.12, z - .065], [x, 1.27, z - .065], [x, 1.27, z + .065], [x, 1.12, z + .065], [x, 1.12, z - .065]], .009, INK, 0); }
    for (let i = 0; i < 4; i++) { const z = -.85 - i * .155, x = s * .87; if (s < 0 && i === 2) continue; turn(B, x, 1.3, z, [[.215, .029], [.13, .056], [0, .056]], 6, { c: 0xe2d8ba, t: 'cloth', gloss: 1 }); turn(B, x, 1.3, z, [[.25, .001], [.245, .034], [.205, .034]], 6, { c: 0xa5402f, hull: 0 }); }
    B.box(s * .74, s * .985, 1.14, 1.2, -1.1, -1.05, { c: 0x5b3d28, ink: .009 }); } }

const FIN = [[-28, 1.8], [-52, 1.66], [-79, 1.4], [-108, 1.12], [-143, .88], [-180, .93]].map(([a, l]) => [a * Math.PI / 180, l]), ARM = .95;
// one wing in its own axes: x along the arm, the fan opens in the x-y plane around the wrist. st.o opens the fan, st.e pushes the fingers out of their sleeves
function wing(P, s) {
  const name = s > 0 ? 'wingL' : 'wingR', B = P.part(name, { at: [s * .87, 1.8, -.48], parent: 'body', mat: 'cloth', hp: 60 }), G = new Rig(B, name), ang = (i, st) => mix(-Math.PI + (5 - i) * .05, FIN[i][0], i === 5 ? 1 : st.o), len = (i, st) => mix(Math.min(.86, FIN[i][1]), FIN[i][1], st.e);
  G.first = { o: 1, e: 1 }; const wob = [0, .05, -.03, .06, -.05, .02, 0];
  G.bone('arm', () => { for (const y of [.035, -.035]) tube(B, [[0, y, 0], [ARM, y * .6, 0]], .021, { ...iron, ink: 0 }, 5); for (let i = 0; i < 4; i++) B.seg([.12 + i * .2, -.03, 0], [.24 + i * .2, .03, 0], .02, 0x4e4a3e, 0); B.push(0, 0, 0, Math.PI / 2); gear(B, -.02, .03, .15, 9, { holes: 4 }); cylX(B, -.08, .06, 0, 0, .035, { ...iron, ink: 0 }, 5); B.pop(); });
  G.bone('wrist', () => { B.push(0, 0, 0, Math.PI / 2); gear(B, -.03, .05, .12, 8, { holes: 3 }); cylX(B, -.08, .09, 0, 0, .03, { ...iron, ink: 0 }, 5); B.pop(); });
  for (let i = 0; i < 5; i++) { G.bone('a' + i, () => tube(B, [[0, .02, 0], [0, .8, 0]], .02, { c: 0x7a5a3e, t: 'wood', ink: 0 }, 5)); G.bone('b' + i, () => { tube(B, [[0, 0, 0], [0, .84, 0]], .0125, { ...brass, ink: 0 }, 4); if (i < 3) tube(B, [[0, .84, 0], [.03, .93, 0]], .014, { ...iron, r2: .002, ink: 0 }, 4); }); }
  for (let i = 0; i < 5; i++) {
    const f = (u, v, st) => { const a = mix(ang(i, st), ang(i + 1, st), u), c = 4 * u * (1 - u), rag = wob[Math.round(u * 6)] * (i % 2 ? 1 : -1), r = mix(.0, .03, st.o) + v * (mix(len(i, st), len(i + 1, st), u) * (1 - v * v * (.24 * c + rag * .5) * (.3 + .7 * st.o))), z = Math.sin(Math.PI * u) * v * mix((i % 2 ? .075 : .035), -.13, st.o); return [s * (ARM + Math.cos(a) * r), Math.sin(a) * r, z]; };
    G.sheet(6, 3, f, { ...canvas, c: i % 2 ? 0xc0ab84 : 0xcbb892 }, [{ pts: Array.from({ length: 7 }, (_, k) => [k / 6, 1]), w: .016 }]);
    for (const [u, v, du, dv, c] of [[.2, .55, .3, .16, 0xa5452f], [.45, .28, .3, .14, 0x8a6a4c]].slice(i % 2, i % 2 + (i < 4 ? 1 : 0))) for (const d of [.014, -.014]) G.sheet(1, 1, (a, b, st) => { const p = f(u + a * du, v + b * dv, st); return [p[0], p[1], p[2] + d * mix(.4, 1, st.o)]; }, { c, t: 'cloth' }, d > 0 ? [{ pts: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], w: .01 }] : []);
  }
  const M = {}, F = new T.Matrix4().makeScale(s, 1, 1); let was = -1;
  return (p, st) => { const id = st.o * 7 + st.e; if (id === was) return; const fix = m => F.clone().multiply(m).multiply(F); M.arm = mat(0, 0, 0, 0, s < 0 ? Math.PI : 0, 0); M.wrist = fix(mat(ARM, 0, 0, 0, 0, st.o * 4)); for (let i = 0; i < 5; i++) { const a = ang(i, st) - Math.PI / 2, z = (i - 2) * .009 * (1 - st.o); M['a' + i] = fix(mat(ARM, 0, z, 0, 0, a)); M['b' + i] = fix(mat(ARM, 0, z, 0, 0, a).multiply(mat(0, len(i, st) - .85, 0))); } if (G.pose(p, M, st)) was = id; };
}
// a gun: waits behind the riveted plate beside the bonnet, swings out on a strut, pushes its barrels forward
function gun(P, s) {
  const name = s > 0 ? 'gunL' : 'gunR', bn = s > 0 ? 'barrelL' : 'barrelR', B = P.part(name, { parent: 'body', mat: 'metal', hp: 50 }), G = new Rig(B, name), H = [hw(1.1, .53) + .02, .5, 1.1];
  G.bone('hole', () => { B.quad(...(s > 0 ? [[.765, .53, 1.4], [.775, .53, .8], [.775, .92, .8], [.755, .92, 1.4]] : [[-.775, .53, .8], [-.765, .53, 1.4], [-.755, .92, 1.4], [-.775, .92, .8]]), { ...dark, c: 0x12150f }); });
  G.bone('plate', () => { B.prism([[.0, .02], [.68, .0], [.70, .3], [.58, .43], [.04, .42], [0, .36]].map(([x, y]) => [-s * x, y]), -.015, .015, { ...iron, c: 0xa09b88, ink: .014 }); bolts(B, [[.05, .06], [.63, .05], [.65, .28], [.54, .39], [.09, .38], [.34, .04], [.05, .3]].map(([x, y]) => [-s * x, y, .02]), .028); for (const y of [.08, .34]) cylY(B, 0, y - .03, y + .03, 0, .022, { ...dirt, ink: 0 }, 5); });
  G.bone('rod', () => tube(B, [[0, 0, 0], [0, 1, 0]], .028, { ...iron, ink: 0 }, 6)); G.bone('sleeve', () => tube(B, [[0, 0, 0], [0, .24, 0]], .042, { ...brass, ink: 0 }, 6));
  G.bone('gun', () => { cylZ(B, 0, 0, -.22, .2, .105, { ...iron, ink: .011 }, 8); cylZ(B, 0, 0, .06, .12, .12, { ...brass, ink: .009 }, 8); cylZ(B, 0, 0, -.32, -.22, .07, { ...dirt, ink: .01 }, 6); B.box(-.06, .06, .08, .15, -.16, .04, { ...dirt, ink: .01 }); B.box(-.05, .05, -.17, -.09, -.1, .06, { ...dirt, ink: .01 }); tube(B, [[.09, .05, -.2], [.12, .09, 0], [.08, .06, .17]], .016, { ...copper, ink: 0 }, 5); });
  for (let i = 0; i < 6; i++) G.bone('c' + i, () => { B.box(-.055, .055, -.019, .019, -.06, .05, { ...brass, ink: .008 }); });
  const R = P.part(bn, { parent: 'body', mat: 'metal', hp: 30 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; R.push(Math.cos(a) * .056, Math.sin(a) * .056, 0); tube(R, [[0, 0, -.32], [0, 0, .36]], .021, { c: 0x7e7a69, t: 'metal', ink: 0 }, 4); R.pop(); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; R.push(Math.cos(a) * .056, Math.sin(a) * .056, 0); discZ(R, .361, .021); R.pop(); } for (const z of [.02, .3]) cylZ(R, 0, 0, z, z + .035, .086, { ...iron, ink: .009 }, 8); cylZ(R, 0, 0, -.3, .33, .022, { ...dark, hull: 0 }, 5);
  function discZ(Q, z, r) { const g = new T.CircleGeometry(r, 6); g.translate(0, 0, z); Q.add(g, dark); }
  let was = -1; const muzzle = V();
  const pose = (p, st) => { // st: d plate, x out, e barrels
    const c = V(s * mix(.52, 1.04, st.x), mix(.72, 1.12, soft(part(st.x, .35, 1))), mix(1.02, 1.14, st.x)), id = st.d + st.x * 9 + st.e * 77; p[bn].position.set(c.x, c.y, c.z + mix(.02, .42, st.e)); if (id === was) return;
    const M = { hole: mat(0, 0, st.d > .002 ? 0 : 9999 * 0), plate: mat(s * .797, .5, .76, 0, s * (Math.PI / 2 - .03 + st.d * 2.1), 0), gun: mat(c.x, c.y, c.z) }, a = V(s * .66, .6, 1.06), b = V(c.x, c.y - .13, c.z - .02); M.rod = between(a, b); M.sleeve = between(a, b).multiply(mat(0, 0, 0, 0, 0, 0, [1, 1 / Math.max(.05, a.distanceTo(b)), 1]));
    if (st.x < .05) M.rod = M.sleeve = mat(s * .5, .6, 1.06, 0, 0, 0, [.1, .1, .1]);
    const q0 = V(c.x - s * .1, c.y - .02, c.z - .1), q1 = V(s * .7, .74, .92); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, y = mix(q0.y, q1.y, t) - .22 * 4 * t * (1 - t) * st.x, dx = q1.x - q0.x, dy = q1.y - q0.y - .88 * (1 - 2 * t) * st.x; M['c' + i] = mat(mix(q0.x, q1.x, t), y, mix(q0.z, q1.z, t), 0, 0, Math.atan2(dy, dx) + Math.PI / 2, st.x < .03 ? [.1, .1, .1] : null); }
    if (G.pose(p, M, st)) was = id; };
  P.spot(s > 0 ? 'muzzleL' : 'muzzleR', [s * 1.04, 1.12, 1.94]); return pose;
}
const RUN = [[1.6, .58], [1.72, .67], [1.88, .66], [1.99, .54], [2.0, .38], [1.92, .21], [1.76, .09], [1.52, .045], [-1.8, .045], [-1.98, .08], [-2.06, .16], [-2.02, .25], [-1.94, .25]], FEET = [1.18, .5, -.4, -1.3];
function runner(P, s) {
  const name = s > 0 ? 'runL' : 'runR', B = P.part(name, { parent: 'body', mat: 'metal', hp: 80 }), G = new Rig(B, name);
  G.bone('run', () => { ribbon(B, RUN, s > 0 ? .735 : -.875, s > 0 ? .875 : -.735, .075, { ...iron, ink: .014 }); for (const [a, b, h] of [[1.4, .85, .035], [.35, -.25, .045], [-.55, -1.15, .035], [-1.45, -1.85, .03]]) B.cap([s * .8, .08, a], [s * .8, .08, b], .13, h, { drip: .3, step: .22 }); B.cap([s * .8, .7, 1.68], [s * .8, .69, 1.86], .12, .035, { drip: .4 }); for (const z of FEET) B.box(s * .755, s * .855, .07, .115, z - .22, z - .06, { ...dirt, ink: .01 }); });
  FEET.forEach((z, i) => G.bone('s' + i, () => { B.box(-.035, .035, 0, 1, -.028, .028, { ...iron, ink: .012, ang: 20 }); }));
  let was = -1; const L = Math.hypot(.33, .14), a0 = Math.atan2(.14, .33), a1 = Math.acos(.055 / L);
  return (p, k) => { if (k === was) return; const a = mix(a0, a1, k), dy = -Math.cos(a) * L + .33, dz = -Math.sin(a) * L + .14, M = { run: mat(0, dy, dz) }; FEET.forEach((z, i) => { M['s' + i] = between(V(s * .74, .42, z), V(s * .8, .09 + dy, z - .14 + dz)); }); if (G.pose(p, M)) was = k; };
}

export default { id: 'sleigh', name: "Santa's sleigh", tags: ['sleigh', 'flies', 'seat', 'guns', 'opens'], size: [2, 2.3, 4.4],
  build(P, o = {}) {
    const B = P.part('body', { mat: 'wood', hp: 400 }); body(B, o); const sub = (n, at, mat, hp) => P.part(n, { at, parent: 'body', mat, hp });
    sack(sub('sack', [0, 0, 0], 'cloth', 60)); milk(sub('milk', [0, 0, 0], 'glass', 10));
    { const K = sub('key', [0, 1.17, -1.95], 'metal', 80), up = arc(.37, .23, .18, 3.75, -1.0, 8), dn = up.map(([a, b]) => [a, -b]).reverse(), s = new T.Shape([[0, -.05], [.2, -.05]].map(q => new T.Vector2(...q)).concat([]) ); s.setFromPoints([[.02, .045], ...up, ...dn, [.02, -.045]].map(q => new T.Vector2(...q))); for (const e of S2) { const h = new T.Path(); h.setFromPoints(arc(.38, e * .235, .085, 0, 6.2832, 8).map(q => new T.Vector2(...q))); s.holes.push(h); } const g = new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false }); g.translate(0, 0, -.04); g.rotateY(Math.PI / 2); K.add(g, { ...brass, gloss: 1, ink: .014 }); cylZ(K, 0, 0, .02, -.2, .062, { ...brass, ink: .01 }, 9); cylZ(K, 0, 0, -.03, -.07, .085, { ...brass, ink: .01 }, 9); }
    const GR = [['gearA', .69, -.07, .27, 14, 5], ['gearB', .63, -.44, .155, 8, 4], ['gearC', .71, -.63, .1, 5, 0]]; for (const [n, y, z, r, N, k] of GR) { const Q = sub(n, [0, y, z], 'metal', 40); for (const s of S2) { const x = .57; gear(Q, s * x, s * (x + .05), r, N, { holes: k, d: .042, c: n === 'gearB' ? 0xb0843a : 0xcb972f }); cylX(Q, s * .5, s * (x + .13), 0, 0, r * .16, { ...iron, hull: 0, ink: 0 }, 6); if (n === 'gearA') { gear(Q, s * (x + .05), s * (x + .09), .12, 6, { d: .035, c: 0xa8762c }); } } }
    { const N = sub('needle', [.735, .87, -.62], 'metal', 1); N.seg([0, -.025, 0], [0, .08, 0], .016, 0xa5402f, 0); }
    { const Q = sub('levers', [0, .5, .78], 'metal', 30); for (const s of S2) { tube(Q, [[s * .27, 0, 0], [s * .27, .5, -.1], [s * .27, .55, -.11]], .022, { ...iron, ink: 0 }, 6); cylX(Q, s * .2, s * .34, .56, -.115, .034, { c: 0x2a2620, ink: .008 }, 7); ball(Q, s * .27, .0, 0, .06, .06, .06, { ...dirt, hull: 0 }, 6, 4); } tube(Q, [[-.27, .18, -.035], [.27, .18, -.035]], .014, { ...dirt, ink: 0 }, 5);
      for (const s of S2) Q.cable([s * .27, .54, -.09], [s * .5, .47, .2], .1, .022, 0, 7, 0x5b3d28); }
    { const Q = sub('lamp', [0, 0, 0], 'glass', 8); cylX(Q, -.5, .5, 1.0, 2.06, .083, { c: 0xf8f0a8, e: 1, ink: 0, hull: 0 }, 9); for (const s of S2) Q.box(s * .485, s * .675, .825, .945, -1.92, -1.888, { c: 0xe8672c, e: 1, ink: 0 }); }
    { const Q = sub('hatch', [0, .315, -.6], 'metal', 40); var HG = new Rig(Q, 'hatch'); for (const s of S2) HG.bone('d' + s, () => { Q.box(0, -s * .3, -.02, .0, -.36, .36, { ...iron, ink: .012 }); bolts(Q, [[-s * .05, -.024, -.3], [-s * .05, -.024, .3]], .03); }); HG.bone('in', () => Q.quad([-.3, .004, -.36], [.3, .004, -.36], [.3, .004, .36], [-.3, .004, .36], { c: 0x0d100c, ink: 0 })); }
    for (let i = 0; i < 3; i++) { const Q = sub('puff' + i, [0, 0, 0], 'snow', 0); ball(Q, 0, 0, 0, 1, .85, 1, { c: 0xd3cdb8, e: .35, free: 1, hull: 0 }, 7, 4); ball(Q, .7, .5, .2, .6, .55, .6, { c: 0xd3cdb8, e: .35, free: 1, hull: 0 }, 6, 4); }
    const W = [wing(P, 1), wing(P, -1)], GN = [gun(P, 1), gun(P, -1)], RN = [runner(P, 1), runner(P, -1)];
    P.box(-.85, .85, .0, 1.15, -1.9, 2.05); P.box(-.97, .97, 1.0, 2.15, -1.86, -.45);
    P.spot('seat', [0, .86, -.02]); P.spot('reinL', [.27, 1.06, .665]); P.spot('reinR', [-.27, 1.06, .665]); P.spot('sack', [0, 2.15, -1.18]); P.spot('bomb', [0, .25, -.6]); P.spot('stepL', [.9, .46, .58], [0, -Math.PI / 2, 0]); P.spot('stepR', [-.9, .46, .58], [0, Math.PI / 2, 0]); P.spot('key', [0, 1.17, -2.35]); P.spot('milkL', [.87, 1.45, -1.08]); P.spot('lamp', [0, 1.0, 2.15]); P.spot('pipeL', [.84, .64, -1.12]); P.spot('pipeR', [-.84, .64, -1.12]);
    P.light([0, .75, 3.15], 2.2, [1.25, 1.2, .9], 'lamp'); P.light([0, .35, -2.6], .7, [1.3, .6, .35], 'lamp');
    let fly = 0, spin = 0, key = 0, tick = 0, gv = 1, steam = 0;
    const set = (k, p) => { fly = k; const w = k; // the order: key and steam, runners up while it jumps, arms out, fans open, fingers shoot out, plates drop, guns out, barrels forward
      const arm = part(w, .16, .46), fan = part(w, .34, .64), out = part(w, .5, .72), pl = part(w, .52, .68), gx = part(w, .62, .84), ge = part(w, .82, .98), rn = part(w, .1, .32);
      RN.forEach(f => f(p, knock(rn, .9))); const st = { o: Math.max(0, knock(fan, 1.1)), e: Math.max(0, knock(out, .8)) }; W.forEach(f => f(p, st)); set.arm = Math.max(0, knock(arm, .8)); GN.forEach(f => f(p, { d: knock(pl, 1.4), x: soft(gx), e: Math.max(0, knock(ge, 1.6)) }));
      p.body.position.y = -.05 * Math.sin(Math.PI * part(w, 0, .12)) + .4 * soft(part(w, .1, .5)); pose(p, 0); };
    const pose = (p, t) => { const a = set.arm, up = part(fly, .5, 1), fl = Math.sin(t * 2.6) * .16 * up, beat = Math.sin(Math.PI * part(fly, .42, .66)) * -.35; [['wingL', 1], ['wingR', -1]].forEach(([n, s]) => p[n].rotation.set(-.1 * a, s * (1 - clamp(a, 0, 1.2)) * Math.PI / 2 - s * .12 * a, s * (Math.max(.0, a) * .87 + Math.sin(Math.PI * clamp(a)) * .25 + fl + beat), 'YXZ')); };
    return { acts: {
      fly: { time: 3.6, move: set },
      lamp: { time: .3, move(k, p) { p.lamp.visible = !(k > 0 && (k > .85 || (k > .2 && k < .5))); } },
      drop: { time: .5, move(k, p) { const e = knock(k, 1.5), M = { in: mat(0, k > .001 ? 0 : .02, 0) }; for (const s of S2) M['d' + s] = mat(s * .3, 0, 0, 0, 0, s * e * 1.75); HG.pose(p, M); } },
    }, ready(A) { for (const k in A.acts) A.acts[k].move(0, A.parts); }, step(dt, t, p, st, lights) { for (const l of lights || []) l.k = p.lamp.visible ? 1 : 0; const busy = st.fly.k !== st.fly.to ? (st.fly.to ? 1 : -1) : 0, want = busy ? busy * 7 : 1 + fly * 1.6; gv += (want - gv) * (1 - Math.exp(-5 * dt)); spin += gv * dt; p.gearA.rotation.x = spin * 1.1; p.gearB.rotation.x = -spin * 1.1 * 14 / 8 + .3; p.gearC.rotation.x = spin * 1.1 * 14 / 5 + .2;
      // the key goes in ticks, not round and round
      tick += dt * (busy ? 7 : 1.2); const n = Math.floor(tick), f = tick - n; key = (n + knock(clamp(f * 2.6), 2.2)) * Math.PI / 8; p.key.rotation.z = busy < 0 ? key : -key;
      p.needle.rotation.x = -.5 - Math.sin(t * 1.7) * .12 + Math.sin(t * 23) * .02 + (busy ? 1.2 + Math.sin(t * 40) * .2 : fly * .6); p.levers.rotation.x = Math.sin(t * .9) * .03 - fly * .22 + (busy ? Math.sin(t * 31) * .02 : 0);
      if (!busy) p.body.position.y = .4 * soft(part(fly, .1, .5)) + Math.sin(t * 2.6 - .7) * .05 * fly; else p.body.position.x = 0; p.body.rotation.z = Math.sin(t * 1.3) * .02 * fly; p.sack.scale.y = 1 + Math.sin(t * 2.6) * .006 * fly; pose(p, t); p.barrelL.rotation.z = p.barrelR.rotation.z = Math.max(0, fly - .8) * 5 * spin * .3;
      for (let i = 0; i < 3; i++) { const s = i === 1 ? -1 : 1, q = (t * (busy ? 1.7 : .55) + i * .37) % 1, z = .03 + Math.sqrt(q) * (busy ? .17 : .1) * (1 - Math.max(0, q - .6) * 2.4); p['puff' + i].position.set(s * (.84 + q * .16), .63 + q * (busy ? .8 : .5), -1.11 - q * .28); p['puff' + i].scale.setScalar(Math.max(.001, z)); p['puff' + i].rotation.y = i + q * 2; } } };
  } };
