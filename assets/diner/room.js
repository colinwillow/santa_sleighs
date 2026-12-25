// The inside, in the same axes as the shell: it fits into the body without a gap, so you walk in through the door and nothing loads.
import { round, caller, FIGHT } from './round.js';
import { puddle } from './slip.js';
import { scared } from './scared.js';
import { HER, props } from './waitress.js';
import * as T from 'three';
import { INK, rnd } from '../../pieces/corner/build.js';
import { PL, CH, stand, pt, turned } from './geo.js';
import { shell, WAY, FY, DX, BX, CEIL, HX, HZ, R } from './shell.js';
import * as I from './things.js';
import * as M from './more.js';
import { bake } from './light.js';
import { night } from './night.js';
import { see } from '../see.js';
import { seats, sitter } from './sit.js';
import { bites, eater } from './eat.js';
import { meet } from './near.js';
import { fight } from './fight.js';

const W = 0xffffff, IN = .2, inside = (x, z, m) => { const a = Math.abs(x), b = Math.abs(z), c = HX - R, d = HZ - R, r = R - m; return a <= c ? b <= HZ - m : b <= d ? a <= HX - m : Math.hypot(a - c, b - d) <= r; };
function floor(P) {
  const B = P.part('floor', { mat: 'wood' }), q = .45, y = FY + .004, C = [T, 0], put = (x, z, n) => { const i = ((Math.round(x / q) % 4) + 4) % 4, j = ((Math.round(z / q) % 4) + 4) % 4; B.quad([x, y, z + n * q], [x + n * q, y, z + n * q], [x + n * q, y, z], [x, y, z], { pl: PL.floor, uv: [i / 4, 1 - (j + n) / 4, (i + n) / 4, 1 - j / 4], c: W, ink: 0 }); };
  for (let x = -7.2; x < 7; x += .9) for (let z = -3.6; z < 3; z += .9) { const X = Math.round(x / q) * q, Z = Math.round(z / q) * q; if ([[0, 0], [.9, 0], [0, .9], [.9, .9]].every(([a, b]) => inside(X + a, Z + b, .08))) put(X, Z, 2); else for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (inside(X + (i + .5) * q, Z + (j + .5) * q, .12) && Math.abs(Z + (j + .5) * q) < HZ - .1) put(X + i * q, Z + j * q, 1); }
  // snow and wet from the street, one boot after the other
  const R0 = rnd(4); for (let i = 0; i < 7; i++) { const a = .16 + R0() * .2; B.lump(DX - .5 + R0() * 1.0, FY, HZ - .35 - R0() * .75, a, .03 + R0() * .04, a * .7, 40 + i, 7); } for (let i = 0; i < 6; i++) { const x = DX + .1 + i * .10 + (i % 2 ? .13 : -.13), z = 1.75 - i * .34, g = new T.CircleGeometry(.10, 8); g.scale(.62, 1.3, 1); g.rotateX(-Math.PI / 2); g.rotateY(.25); g.translate(x, y + .004, z); B.add(g, { c: 0x5a6f68, ink: 0 }); }
}
// cupboards along the back wall, everything she needs within reach
function backbar(P) {
  const B = P.part('backbar', { mat: 'wood', hp: 60 }), x0 = -4.35, x1 = 3.35, z0 = -HZ + IN, z1 = z0 + .5, y = FY; B.box(x0, x1, y + .08, y + .86, z0, z1 - .03, { c: 0x5b4630, t: 'wood', ink: .012 }); B.box(x0 + .02, x1 - .02, y, y + .08, z0, z1 - .08, { c: 0x23231d, ink: 0 }); B.box(x0 - .02, x1 + .02, y + .86, y + .9, z0, z1, { c: CH.mid, t: 'metal', ink: .012 }); B.box(x0, x1, y + .9, y + 1.02, z0, z0 + .02, { c: CH.mid, t: 'metal', ink: .008 });
  const n = 11, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w; if (i === 7) continue; B.box(a + .03, a + w - .03, y + .12, y + .6, z1 - .03, z1 - .012, { c: i % 3 ? 0x6f553a : 0x7a3227, t: i % 3 ? 'wood' : 'paint', ink: .009 }); B.box(a + .03, a + w - .03, y + .64, y + .82, z1 - .03, z1 - .012, { c: 0x6f553a, t: 'wood', ink: .009 }); for (const q of [.54, .74]) B.box(a + w / 2 - .05, a + w / 2 + .05, y + q, y + q + .02, z1 - .012, z1 + .008, { c: CH.hi, ink: .004 }); }
  { const a = x0 + 7 * w; B.box(a + .03, a + w - .03, y + .12, y + .82, z1 - .032, z1 - .028, { c: 0x1d1d18, ink: .008 }); B.push(a + .03, y + .12, z1 - .02, -1.1); B.box(0, w - .06, 0, .66, 0, .018, { c: 0x7a3227, t: 'paint', ink: .009 }); B.pop(); B.push(a + w * .5, y + .14, z1 - .06); I.bottle(B, 0xd8d2b8, 0x9a4030, 1.3); B.pop(); }
  // sink, dirty plates, cloth, toaster with one slice
  B.box(1.5, 2.2, y + .901, y + .904, z0 + .08, z1 - .06, { c: 0x4a4e44, ink: .01 }); B.pipe([[1.85, y + .9, z0 + .06], [1.85, y + 1.18, z0 + .06], [1.85, y + 1.18, z0 + .24], [1.85, y + 1.1, z0 + .26]], .014, { c: CH.hi }, 6); for (let i = 0; i < 5; i++) { B.push(2.5 + (i % 2) * .012, y + .9 + i * .018, z0 + .24, i); turned(B, [[.06, 0], [.12, .014], [.122, .02], [.05, .012]], { c: 0xcfc7ac, ink: .004 }, 10); B.pop(); }
  B.rbox(-.55, -.2, y + .9, y + 1.1, z0 + .1, z0 + .3, .03, { c: CH.mid, t: 'metal', ink: .006 }); B.box(-.45, -.3, y + 1.06, y + 1.17, z0 + .17, z0 + .2, { c: 0xb07a3c, ink: .006 }); B.quad([.55, y + .55, z1 + .004], [.8, y + .52, z1 + .004], [.8, y + .905, z1 + .004], [.55, y + .905, z1 + .004], { c: 0xb8b092, t: 'cloth', ink: .008 }); B.seg([.58, y + .6, z1 + .006], [.78, y + .575, z1 + .006], .014, 0xb03a28);
  P.box(x0, x1, FY, FY + .9, z0, z1); return z1;
}
// the hanging lamps; one the camera comes too close to goes away for that moment (shrunk to nothing)
const LOOK = -2.6;
const LAMPS = [['la0_', -3.62, 2.2], ['la1_', .62, 2.2], ['la2_', 2.62, 2.2], ['la3_', 4.75, 2.2], ['lb0_', -3.3, -.75], ['lb1_', -1.3, -.75], ['lb2_', .7, -.75]];
const OUT = /^(base|front|back|endR|endL|door|backdoor|roof|drifts|sign|guests|gaze\w*|night\w*|sill_\w+|puff\d)$/;
export function room(P, o = {}) {
  // in here very small things have no outline of their own: nobody sees it, and it is a fifth of all triangles
  const part = P.part.bind(P), b3 = new T.Box3(), sz = new T.Vector3(); P.part = (n, q) => { const B = part(n, q); if (!B.add.few) { const add = B.add; B.add = function (g, o = {}) { if (o.hull) { g.computeBoundingBox(); g.boundingBox.getSize(sz); const m = [sz.x, sz.y, sz.z].sort((a, b) => a - b)[1]; if (m < .15 || /^(ceiling|fan|backbar|gum|hang_|l[ab]\d)/.test(n)) o = { ...o, hull: 0 }; } return add.call(this, g, o); }; B.add.few = 1; } return B; };
  const S = shell(P, { ...o, room: 1 }), all = [S], y = FY, zb = -HZ + IN; floor(P); backbar(P);
  const go = (f, part, at, ry = 0, opt = {}, pre = '', mat = 'metal') => { const K = stand(P, { into: P.part(part, { mat, hp: 40 }), at, ry, pre }); f(K, opt); all.push(K.done()); }, on = y + 1.021, CZ = -1.0;
  go(I.counter, 'counter', [-1.1, y, CZ], 0, { len: 6.4, mugs: 0 }); for (let i = 0; i < 6; i++) go(I.stool, 'counter', [-3.75 + i * 1.03, y, -.34], 0, { seed: i, lite: 1, tape: i === 4 }, 'stool' + (i + 1) + '_');
  go(I.piecase, 'counter', [1.4, on, CZ - .03], 0, {}, 'pies_'); go(I.till, 'counter', [.25, on, CZ - .04], Math.PI, {}, 'till_'); go(I.sauces, 'counter', [-1.0, on, CZ + .08], .1, {}, 's1_'); go(I.sauces, 'counter', [-3.2, on, CZ + .05], -.2, {}, 's2_'); go((K, o) => { I.ashtray(K, o); I.smoke(K, [.035, .04, .02]); }, 'counter', [-.40, on, CZ - .09], 0, { lite: 1 }, 'ash_'); { const B = P.part('counter'); B.push(-.13, on, CZ - .06, .35); I.pad(B, 1); B.pop(); }
  go((K, o) => I.doorbell(K, o), 'front_in', [DX - .12, 2.86, HZ - IN - .01], Math.PI, { door: 'open' }, 'bell_');
  for (const [i, x, z, r] of [[0, -2.52, -.16, .6], [1, -2.6, .16, 2.5]]) I.mug(P.part('mug' + i, { at: [x, on, CZ + z], rot: [0, r, 0], mat: 'glass', hp: 1 })); I.pie(P.part('pie_loose', { at: [-2.15, on, CZ + .02], mat: 'food', hp: 1 }), { cut: 1 });
  [[-3.62, 1], [.62, 0], [2.62, 2], [4.55, 4]].forEach(([x, s], i) => go(I.booth, 'booth' + (i + 1), [x, y, HZ - IN - .65], Math.PI, { seed: s, ...(i === 3 ? { right: 0 } : {}) }, 'b' + (i + 1) + '_', 'wood'));
  go(I.coffee, 'backbar', [-3.35, y + .9, zb + .26], 0, {}, 'coffee_'); go(I.juke, 'juke', [-5.3, y, -1.9], .82, {}, 'juke_', 'wood');
  go(I.tv, 'wallthings', [-1.75, y + 1.66, zb], 0, {}, 'tv_', 'wood'); go(I.menu, 'wallthings', [1.35, y + 1.2, zb], 0, {}, 'menu_', 'wood');
  { const B = P.part('wallthings'); B.push(-1.7, y + 1.3, zb); I.shelf(B, 1.75, 2); B.pop(); for (const [k, z, h, r] of [['postA', -.985, 1.2, .03], ['postB', -.985, 1.16, -.04]]) { B.push(k === 'postA' ? 5.62 : 6.05, y + h, -.91, 0, 0, r); I.poster(B, k, .4); B.pop(); } B.push(-4.45, y + 1.72, zb + .05); I.wreath(B, .34); B.pop();
    // tinsel: right round under the ceiling
    const t = (L, s, w) => I.tinsel(P.part(w + '_in'), L.map(p => [p[0], CEIL - .1, p[1]]), { n: 30, r: .07, seed: s, sag: .17 }), f = HZ - IN - .08; t([[-4.9, f], [-3.7, f], [-2.45, f]], 1, 'front'); t([[-.55, f], [.9, f], [2.4, f], [3.7, f], [4.8, f]], 2, 'front'); t([[-4.8, -f], [-3.7, -f], [-2.3, -f]], 3, 'back'); t([[2.45, -f], [3.6, -f]], 4, 'back'); t([[-6.15, -1.3], [-6.15, .1], [-6.15, 1.4]], 5, 'endL'); t([[6.15, 1.4], [6.15, 0], [6.15, -1.4]], 6, 'endR'); }
  // the kitchen looks in through its hatch, the toilet has a corner of its own, and what people left
  go(M.hatch, 'wallthings', [2.95, y + 1.08, zb], 0, {}, 'hatch_', 'wood');
  { const B = P.part('closet', { mat: 'wood', hp: 200 }), w = { pl: PL.wood, c: W, ink: 0 }; B.quad([5.3, y, -2.86], [5.3, y, -.92], [5.3, CEIL, -.92], [5.3, CEIL, -2.86], { ...w, uv: [0, 0, .9, 1] }); B.quad([5.3, y, -.92], [6.32, y, -.92], [6.32, CEIL, -.92], [5.3, CEIL, -.92], { ...w, uv: [.5, 0, 1, 1] }); B.quad([6.32, y, -.98], [5.3, y, -.98], [5.3, CEIL, -.98], [6.32, CEIL, -.98], { ...w, uv: [0, 0, .5, 1] }); B.box(5.27, 5.33, y, CEIL, -.95, -.89, { c: 0x7d6a48, t: 'wood', ink: .01 }); P.box(5.3, 6.3, FY, CEIL, -.98, -.92); P.box(5.28, 5.36, FY, CEIL, -2.86, -.92); }
  go(M.wc, 'closet', [5.295, y, -1.75], -Math.PI / 2, {}, 'wc_', 'wood'); go(M.coats, 'coats', [5.86, y, -.5], -.5, { lite: 1 }, 'coats_', 'wood'); go(M.gum, 'gum', [-2.3, y, 2.5], Math.PI - .2, { lite: 1 }, 'gum_');
  { M.eggs(P.part('eggs', { at: [-.85, on, CZ + .1], rot: [0, .3, 0], mat: 'food', hp: 1 })); go(M.setting, 'counter', [-4.0 + .25, on, CZ + .17], 0, {}, 'set_'); }
  // pancakes in the second booth. The plate comes to whoever sits down, on whichever side; all eaten, and the plate is full again when he comes back later. sound wanted: a plate on formica
  const CAKE = [.70, y + .77, 1.95], cakes = bites(M.stack(P, CAKE), { crumbs: [[.72, .50, .24], [.42, .25, .11]] }), dish = { x: CAKE[0], to: CAKE[0] };
  const hang = (f, x, z, ry, opt, pre) => { const K = stand(P, { into: f === I.pendant ? P.part('hang_' + pre, { parent: 'roof', mat: 'metal' }) : P.part('ceiling', { parent: 'roof', mat: 'metal' }), at: [x, CEIL, z], ry, pre }); const q = K.part; K.part = (n, a) => { const B = q(n, a); P.list.get(pre + n).parent = 'roof'; return B; }; f(K, opt); all.push(K.done()); };
  hang(I.fan, -3.6, .75, 0, {}, 'fan1_'); hang(I.fan, 2.7, .75, .5, {}, 'fan2_'); for (const [n, x, z] of LAMPS) hang(I.pendant, x, z, 0, { lite: 1, len: .62 }, n);
  night(P);
  hang(I.tube, -.55, .7, Math.PI / 2, {}, 't1_'); hang(I.tube, -1.6, -1.85, 0, {}, 't2_'); hang(I.tube, 4.5, -1.2, 0, { broken: 1 }, 't3_');
  { const C = P.part('ceiling'), s = 1.32; for (let x = -HX + .5; x < HX - .5; x += s) for (let z = -HZ + .46; z < HZ - .7; z += s) { const X = Math.min(HX - .5, x + s), Z = Math.min(HZ - .46, z + s), k = Math.abs(Math.round(x * 3 + z * 7)) % 4, u = [[0, 0, 1, 1], [1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0]][k === 1 ? 0 : 3 - (k & 1) * 2]; C.quad([x, CEIL - .006, z], [X, CEIL - .006, z], [X, CEIL - .006, Z], [x, CEIL - .006, Z], { pl: PL.ceil, uv: u, c: 0xb8a884, ink: 0 }); } C.box(-2.3, -1.7, CEIL - .03, CEIL, .1, .7, { c: 0x2a2a22, ink: .012 }); for (let i = 0; i < 5; i++) C.box(-2.26, -1.74, CEIL - .04, CEIL - .02, .15 + i * .11, .19 + i * .11, { c: 0x6b5a3e, ink: 0 }); }
  // a glass of milk that comes down the counter by itself when he sits: from the right end to his place. sounds: assets/voices.js
  // the glass is 21 cm high. The milk in it (milk_in) and the empty glass above it (milk_air) are two parts, so it can go down
  P.part('milk', { at: [2.0, on, CZ + .29], mat: 'glass', hp: 1 }); turned(P.part('milk_in', { parent: 'milk', mat: 'glass', hp: 1 }), [[.042, 0], [.048, .006], [.050, 1]], { c: 0xefe7cc, e: .22, ink: .005 }, 10);
  turned(P.part('milk_air', { parent: 'milk', mat: 'glass', hp: 1 }), [[.051, 0], [.057, 1], [.053, 1], [.049, .05], [0, .05]], { c: 0xb9cfc2, ink: 0 }, 10);
  // home (right end) -> in -> there (before him) -> back. He takes a first swig by himself, every tap on the glass is another; three empty it, the next tap sends it back and a full one comes. sounds: assets/voices.js
  const milk = { ph: 'home', x: 2.0, from: 2.0, to: -1.7, k: 0, lv: 1, lv0: 1, want: null, wait: 0, held: false, who: null, z: CZ + .29, z0: CZ + .29, flow: 0 }, BIG = .19, LANE = CZ + .29, send = (ph) => { milk.A?.say('di_slide', .9); milk.ph = ph; milk.from = milk.x; milk.z0 = milk.z; milk.k = 0; };
  // the waitress's hands on it (waitress.js); without her it starts full at the right end
  const home = () => milk.A?.serves ? HER.glass.at : [2.0, LANE], glass = { fill(k) { milk.flow = k > milk.lv ? .12 : 0; milk.lv = Math.max(0, Math.min(1, k)); }, jug(m) { const g = milk.A.parts.jug; if (!m) { g.position.set(HER.jug.at[0], on, HER.jug.at[1]); g.rotation.set(0, 0, 0); return; } g.parent.updateWorldMatrix(true, false); inv.copy(g.parent.matrixWorld).invert().multiply(m).decompose(g.position, g.quaternion, one); }, slide() { if (milk.ph === 'home' && milk.want !== null) { milk.to = milk.want; send('in'); } } };
  const ask = () => { [milk.x, milk.z] = home(); if (!milk.A.serves) { milk.lv = 1; glass.slide(); return; } milk.lv = 0; milk.A.serves(glass, milk.want - .13); };
  props(P, y, on);
  const swig = () => { if (milk.ph !== 'there') return; if (milk.lv < .05) { send('back'); return; } milk.lv0 = milk.lv; milk.who?.swig(); }, inv = new T.Matrix4(), one = new T.Vector3();
  const stools = [0, 1, 2, 3, 4, 5].map(i => ({ at: [-3.75 + i * 1.03, y, -.34], ry: Math.PI, out: [-3.75 + i * 1.03, .42], clip: 'sit_counter', drink: 'sit_counter_drink', h: .8, on(A, H) { milk.A = A; milk.who = sitter(H); milk.want = -3.75 + i * 1.03 + .13; if (milk.ph === 'home') ask(); }, off() { milk.want = null; milk.held = false; if (milk.ph !== 'home') send('back'); },
    held(A, m, d) { const g = A.parts.milk, s = d.at * 3.8, u = Math.max(0, Math.min(1, (s - 1.4) / .8)); milk.held = true; if (u > 0 && !milk.sip) { milk.sip = 1; A.say('hm_gulp', .9); } else if (u > .55 && milk.sip === 1) { milk.sip = 2; A.say('hm_gulp', .7, .92); } milk.lv = Math.max(0, milk.lv0 - u * .34); g.parent.updateWorldMatrix(true, false); inv.copy(g.parent.matrixWorld).invert().multiply(m).decompose(g.position, g.quaternion, one); }, drunk() { milk.held = false; milk.sip = 0; milk.A?.say('ms_clink', .6, .7); } }));
  const sofas = [[-3.62, 1], [.62, 1], [2.62, 1], [4.55, 0]].flatMap(([x, both]) => [[1, -Math.PI / 2], ...(both ? [[-1, Math.PI / 2]] : [])].map(([s, ry]) => ({ at: [x + s * .66, y, HZ - IN - .75], ry, out: [x + s * .5, .75], clip: 'sit_booth', h: .5, ...(x === .62 ? { on() { dish.to = x + s * .17; }, off() { dish.to = CAKE[0]; } } : {}) })));
  // THE WAITRESS (Colin's own model; numbers, timing and how she takes the glass over: waitress.js). Her places:
  //   waitress_counter  leans on her hands behind the counter, looks up when the door opens
  //   waitress_serve    between till and pie case: jug and glass stand before her, she pours and pushes the glass to him (until she is there it comes by itself)
  //   waitress_coffee   back to the room, hand on the coffee machine, waits for it
  //   waitress_lean     elbows on the counter, chin in her hand, when nobody wants anything
  //   waitress_booth    beside the second table, pad and pencil, does not write anything down
  //   waitress_smoke    outside the back door, next to the roller skates
  // and what she needs: her way along behind the counter and round its right end to the tables (waitress_way0..6, one after the other), the pot she pours from (part coffee_pot, act coffee_pour; it stands at waitress_pot), her pad on the counter (waitress_pad), the cigarette that is still burning (waitress_ash)
  [[-3.9, -1.85], [-2.2, -1.85], [-.35, -1.85], [1.3, -1.85], [2.75, -1.75], [2.8, -.7], [1.7, .45]].forEach(([x, z], i, L) => { const n = L[i + 1] || [1.7, 1.2]; P.spot('waitress_way' + i, [x, y, z], [0, Math.atan2(n[0] - x, n[1] - z), 0]); });
  P.spot('waitress_pot', [-3.12, y + 1.045, -2.28]); P.spot('waitress_pad', [-.13, on, CZ - .06], [0, .35, 0]); P.spot('waitress_ash', [-.36, on + .04, CZ - .07]);
  // where people stand and look (rot = which way they face)
  P.spot('waitress_counter', [-.35, y, -1.85]); P.spot('waitress_coffee', [-3.3, y, -1.9], [0, Math.PI, 0]); P.spot('waitress_lean', [-.75, y, -1.6]); P.spot('waitress_booth', [2.64, y, 1.2]); P.spot('waitress_smoke', [BX + .35, .5, -HZ - .6], [0, Math.PI, 0]); P.spot('inside_door', [DX, y, 1.5], [0, Math.PI, 0]); P.spot('camera', [4.3, y + 1.55, .55], [0, Math.PI / 2, 0]);
  // the street can paint only a few lights, so the room's own light is painted onto its surfaces (light.js); these four are the ones that also fall on people
  P.lights.length = 0; P.light([-4.9, 1.7, -1.3], 2.4, [1.3, .86, .40]); P.light([1.6, 2.3, .8], 3.4, [1.18, 1.0, .74]); P.light([-1.4, CEIL - .35, -.4], 3.2, [1.0, 1.04, .94]); P.light([-3.0, 2.3, .8], 3.0, [1.18, 1.0, .74]);
  bake(P, (n, x, y, z, nx, ny, nz) => !OUT.test(n) || (n === 'front' && Math.abs(x - DX) < .75 && z < HZ - .12) || (n === 'back' && Math.abs(x - BX) < .75 && z > .12 - HZ) || (n === 'door' && nz < -.3) || (n === 'backdoor' && nz > .3) || (n === 'roof' && ny < -.5 && y < CEIL + .02));
  const acts = Object.assign({}, ...all.map(a => a.acts)); acts.front = { time: 1, move(k, p) { for (const n of ['front', 'door', 'drifts']) if (p[n]) p[n].visible = k < .5; } };
  // From the street the windows show the painted warm room (parts 'guests'); the real one appears the moment a door moves, or with act inside. The game sets inside when he is through the door
  const OUTER = new Set(['base', 'front', 'back', 'endR', 'endL', 'door', 'backdoor', 'roof', 'drifts', 'sign', 'guests', 'gaze', 'gaze_body', 'gaze_deer', 'gaze_eyes', 'gaze_mug', 'night', 'night_front', 'night_back', 'night_endR', 'night_endL', 'sill_front', 'sill_endR', 'sill_endL']), whole = o.out !== 0; if (whole) acts.inside = { time: .1, move() {} };
  const pour = (dt, p) => { const m = milk, g = p.milk, ph = m.ph; if (m.ph === 'in' || m.ph === 'back') { m.k = Math.min(1, m.k + dt / (m.ph === 'in' ? 1.9 : 1.1)); const end = m.ph === 'in' ? m.to : home()[0], ez = m.ph === 'in' ? LANE : home()[1], q = ez === m.z0 ? 0 : .2, a = m.ph === 'in' ? m.k / (q || 1) : (m.k - 1 + q) / (q || 1), u = m.ph === 'in' ? Math.max(0, m.k - q) / (1 - q) : Math.min(1, m.k / (1 - q)); m.z = q ? m.z0 + (ez - m.z0) * Math.max(0, Math.min(1, a)) : ez; m.x = m.from + (end - m.from) * (m.ph === 'in' ? 1 - (1 - u) ** 2.6 : u * u); }
    const rock = m.ph === 'in' && m.k > .55 ? Math.sin((m.k - .55) * 40) * .09 * (1 - m.k) : 0; if (m.k === 1 && m.ph === 'in') { m.ph = 'there'; m.wait = .6; } else if (m.k === 1 && m.ph === 'back') { m.ph = 'home'; m.lv = m.A?.serves ? 0 : 1; if (m.want !== null) ask(); }
    if (m.wait > 0 && m.ph === 'there') { m.wait -= dt; if (m.wait <= 0) swig(); } if (!m.held) { g.position.set(m.x, on, m.z); g.rotation.set(0, 0, rock); }
    m.flow = Math.max(0, m.flow - dt); p.jug_stream.scale.setScalar(m.flow > 0 ? 1 : .0001); p.milk_in.visible = m.lv > .01; p.milk_in.scale.y = Math.max(.01, m.lv * BIG * .9); p.milk_air.position.y = m.lv * BIG * .9; p.milk_air.scale.y = .21 - m.lv * BIG * .9;
    dish.x += (dish.to - dish.x) * (1 - Math.exp(-4 * dt)); p.cakes.position.x = dish.x; };
  let was = null, me = null; const show = (p, on) => { for (const n of ['guests', 'gaze', 'gaze_body', 'gaze_deer', 'gaze_eyes', 'gaze_mug']) if (p[n]) p[n].visible = !on; for (const n in p) if (!OUTER.has(n) && !/^puff/.test(n)) p[n].visible = on; };
  // everything in here that can move answers a tap: [part of the name, where, how near his finger, how far he may stand]
  const does = [['coffee_pour', [-3.2, y + 1.25, zb + .4], .42, 2.9], ['till_ring', [.25, on + .25, CZ], .3, 2.7], ['hatch_ring', [2.95, y + 1.4, zb], .5, 3.4], ['wc_knock', [5.3, y + 1.1, -1.75], .6, 1.8], ['gum_turn', [-2.3, y + .9, 2.5], .32, 1.6], ['coats_swing', [5.86, y + 1.2, -.5], .4, 1.6]].filter(d => acts[d[0]]);
  const more = [{ at: [DX, y + 1.1, HZ - .1], r: .62, reach: 2.3, any: true, go(A) { A.act('open'); } }, { at: [-1.75, y + 2.0, zb + .4], r: .55, reach: 4.6, go(A) { A.hit('tv_zap'); } }, { get at() { return [dish.x, y + .83, CAKE[2]]; }, r: .26, reach: 1.3, only: S => S.on && !war.out('cakes'), go: (A, H) => cakes.go(A, H) }, { at: [1.3, on + .3, CZ], r: .55, reach: 2.7, only: () => !war.foe, go: slice }, ...does.map(([k, at, r, reach]) => ({ at, r, reach, go(A) { A.hit(k); } }))];
  // a slice of cream pie: the glass goes up, he takes one, the glass comes down. Four, then the pie at the left is half a pie until he has been away. From behind the counter or with his mouth full only the glass opens
  const cut = { t: -1, H: null, n: 0 }, slices = bites([0, 1, 2, 3].map(i => 'pies_sl' + i), { big: 2, crumbs: [[.93, .86, .66], [.72, .50, .24]], stand: A => sitter(cut.H).on ? null : [A.root.localToWorld(new T.Vector3(.885, y, -.27)), A.root.rotation.y + Math.PI + .28] });
  function slice(A, H) { if (A.state.pies_open.to) return; A.act('pies_open', true); cut.H = H; cut.t = 0; cut.n = A.root.worldToLocal(H.P.pos.clone()).z > -.7 && slices.left && !eater(H).on ? 1 : 0; }
  const serve = (dt, A) => { if (cut.t < 0) return; const t0 = cut.t; cut.t += dt; if (t0 < .42 && cut.t >= .42 && cut.n) slices.go(A, cut.H); if (cut.t > 1.5) { cut.t = -1; A.act('pies_open', false); } };
  // the milk that was in the jug, once it lies on the floor
  puddle(P.part('spill', { at: [0, y + .008, .5], mat: 'food' }));
  // what a fight does in here
  const war = fight({ y, on, HX: HX - IN, HZ: HZ - IN, CEIL, bar: [-4.3, 2.1, CZ - .35, CZ + .35], tables: [-3.62, .62, 2.62, 4.55].map(x => [x - .32, x + .32, 1.55, HZ - IN, y + .77]), door: [DX, HZ], shown: A => !whole || was === true, held: n => /^cake/.test(n) && dish.x !== dish.to && Math.abs(dish.x - dish.to) > .02,
    stools: [0, 1, 2, 3, 4, 5].map(i => [`stool${i + 1}_seat`, -3.75 + i * 1.03, -.34]), lamps: LAMPS.map(([n, x, z]) => ['hang_' + n, x, z]),
    loose: [['cakes', .02, 'st_china'], ...[4, 3, 2, 1, 0].map(i => ['cake' + i, .017, 'dn_flop', 'cakes']), ['eggs', .03, 'st_china'], ['mug0', .1, 'st_china', null, 1.15], ['mug1', .1, 'st_china', null, 1.25], ['pie_loose', .07, 'st_tin', null, 1.3], ['pies_whole0', .07, 'st_tin', null, 1.3], ['pies_whole1', .07, 'st_tin', null, 1.4], ['jug', .24, 'st_china', null, .8]], sticky: /^pie/, wet: 'jug', puddle: 'spill',
    open: A => { A.act('pies_open', true); cut.t = .5; cut.n = 0; },
    answers: [['juke_skip', [-5.3, y + .9, -1.9], .95], ['coffee_pour', [-3.35, y + 1.25, zb + .3], .5], ['till_ring', [.25, on + .25, CZ], .4], ['pies_open', [1.4, on + .3, CZ], .5], ['tv_zap', [-1.75, y + 2.0, zb + .3], .6], ['hatch_ring', [2.95, y + 1.4, zb], .5], ['gum_turn', [-2.3, y + .9, 2.5], .45], ['coats_swing', [5.86, y + 1.2, -.5], .6], ['wc_knock', [5.3, y + 1.1, -1.75], .6]] });
  // a tap that meets none of them is a jump, not the next thing in some list
  if (whole) for (const k in acts) acts[k].quiet = true;
  const ready = A => { S.ready?.(A); meet(A, [{ at: [CAKE[0], y, CAKE[2]], r: 9, go(v) { if (!v) { war.tidy(); cakes.full(A); slices.full(A); } } }]); war.ready(A); me = A; seats(A, [...stools, ...sofas], [...war.throws, ...more, { at: [-5.3, y + .95, -1.9], r: .75, reach: 2.6, go(A) { A.act('juke_slap', true); A.act('juke_slap', false); } }, { get at() { return [milk.x, on + .1, CZ + .29]; }, r: .3, reach: 1.6, only: S => S.on, go: swig }]); if (whole) A.parts.night.visible = false; return see(A, { high: CEIL, in: [-HX, HX, -HZ, HZ, FY, CEIL + 1], ceil: ['roof', 'ceiling', 'hang_*', 'fan*', 't3_*', 'sign', 'puff*'], walls: [{ parts: ['front', 'front_in', 'sill_front', 'door', 'drifts', 'bell_*'], n: [0, 1], d: HZ - .2 }, { parts: ['back', 'back_in', 'backdoor', 'backbar', 'wallthings', 'coffee_*', 'tv_*', 'hatch_*'], n: [0, -1], d: HZ - .2 }, { parts: ['endR', 'endR_in', 'sill_endR', 'closet', 'wc_*'], n: [1, 0], d: HX - .2 }, { parts: ['endL', 'endL_in', 'sill_endL', 'juke*'], n: [-1, 0], d: HX - .2 }, ...[['front', 0, 1, HZ], ['back', 0, -1, HZ], ['endR', 1, 0, HX], ['endL', -1, 0, HX]].map(([k, x, z, d]) => ({ parts: ['night_' + k], n: [x, z], d: d + 2.65 }))], look: c => { for (const [n, x, z] of LAMPS) A.parts['hang_' + n].scale.setScalar(Math.hypot(c.x - x, c.z - z) < 1.15 ? .001 : 1); }, enter: v => { if (whole) { if (v) show(A.parts, true); A.act('inside', v ? 1 : 0); A.parts.night.visible = v; } } }); };
  // ?fight=1: how the diner round begins (round.js)
  let full = false, she = null, asked = false, fear = null, hid = false; const R = FIGHT && whole ? round({ y, door: [DX, HZ], look: LOOK, drunk: () => { if (milk.lv > .9) full = true; return full && milk.lv < .8 && !milk.held; } }) : null; if (R) { caller(P, { y, door: [DX, HZ] }); OUTER.add('caller').add('caller_eyes'); }
  return { acts, ready, ...(whole && { round: R, roam(x) {
    // the waitress (pieces/corner/people) comes to work once the diner stands in a street; ?try= has her already
    if (!asked && x.H && window.PLACE) { asked = true; import('../../pieces/corner/people/index.js').then(m => m.diner?.(x.S, x.H, x.A)).then(w => { she = w; if (R && !w.duck) fear = scared(w, x.A, -2.2); }).catch(() => { she = null; }); } R?.roam(x); if (she) { if (fear) fear(x.dt, R.hide); else she.step(x.dt); if (R && R.hide !== hid) she.duck?.(hid = R.hide); } } }), step(dt, t, p, st) { for (const a of all) a.step?.(dt, t, p, st); pour(dt, p); if (me) serve(dt, me); war.step(dt, p); R?.step(dt, p); if (!whole) return; const on = ['open', 'back', 'inside', 'lift', 'front'].some(k => st[k]?.k > 0); if (was !== on) { was = on; show(p, on); if (on) for (const a of all) for (const k in a.acts) if (k !== 'lift') a.acts[k].move?.(st[k]?.k || 0, p, t); } } };
}
