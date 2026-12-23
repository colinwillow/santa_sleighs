// THE WIND-UP KEY: every hit winds it a quarter turn (4 = full). It runs down click by click and sends `out` until the last lamp is out.
import { THREE, C, clamp } from '../../_kit/kit.js';
import { Rig, assetsReady, spring } from '../_lib/rig.js'; import { plug } from '../_lib/wire.js'; import { cut, disc, flake } from '../_lib/shapes.js';
const N = 8, PER = 3;
export async function make(ctx) {
  await assetsReady(ctx); const w = plug(ctx), r = new Rig(ctx, { hp: ctx.hp ?? 14 }), low = r.low;
  let p = r.part('base'); p.box(.9, .1, .9, 'timber', { at: [0, .1, 0], bevel: .02 }); p = r.part('lid', { at: [0, .64, 0] }); p.box(1.14, .12, 1.14, 'ironPlain', { bevel: .035 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); p = r.part('side' + i, { at: [s * .47, .36, c * .47], rot: [0, a, 0] }); p.box(.9, .5, .07, 'planksRed', { bevel: .015 }).box(.9, .12, .12, 'ironPlain', { at: [0, -.26, .03], bevel: .03 }); flake(p, C.cream, .165, { at: [0, .02, .037], turn: Math.PI / 6, low });
    p = r.part('post' + i, { at: [(s + c) * .5, 0, (c - s) * .5], rot: [0, a + Math.PI / 4, 0] }); p.box(.22, .66, .22, 'ironPlain', { at: [0, .37, 0], rot: [0, Math.PI / 4, 0], bevel: .04 }).box(.36, .17, .36, 'stone', { at: [0, .085, .03], rot: [0, Math.PI / 4, 0], bevel: .04 }); for (const y of [.22, .56]) for (const q of [-1, 1]) p.bolts([[q * .08, y, .082]], { r: .035, hex: C.brass, dir: [q, 0, 1] }); }
  p = r.part('dial', { at: [0, .69, 0] }); p.lathe([[.5, 0], [.53, .05], [.5, .1], [.45, .11], [.44, .085], [0, .085]], 'brassPlain', { seg: low ? 16 : 28 }).cyl(.44, .44, .02, 'enamel', { at: [0, .085, 0], seg: low ? 16 : 28 });
  for (let i = 0; i < 24; i++) { if (low && i % 3) continue; const a = i / 24 * 6.2832, l = i % 3 ? .05 : .1; p.add(new THREE.PlaneGeometry(i % 3 ? .02 : .034, l), 0x2a1c30, { at: [Math.sin(a) * (.42 - l / 2), .099, Math.cos(a) * (.42 - l / 2)], rot: [-Math.PI / 2, 0, a] }); }
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.2832; r.part('lamp' + i, { at: [Math.sin(a) * .5, .79, Math.cos(a) * .5] }).ball(.05, i % 2 ? 0xb06a14 : 0x9c2418, { seg: 8, rows: 6 }); }
  p = r.part('key', { at: [0, .78, 0] }); p.cyl(.15, .17, .07, 'brassPlain', { at: [0, .035, 0], seg: 14 }).cyl(.075, .09, .42, 'brassPlain', { at: [0, .24, 0], seg: 12 }).cyl(.11, .11, .06, 'brassPlain', { at: [0, .4, 0], seg: 12 });
  { const o = []; const R = .235, X = .3, Y = .22; for (let i = 0; i <= 20; i++) { const a = -1.9 + i / 20 * 4.3; o.push([X + Math.cos(a) * R, Y + Math.sin(a) * R]); } const right = o, left = o.map(q => [-q[0], q[1]]).reverse(); p.add(cut([[.09, -.1], ...right, [.05, .2], [-.05, .2], ...left, [-.09, -.1]], .1, .02, [disc(.115, 14, X, Y).reverse(), disc(.115, 14, -X, Y).reverse()]), 'brassPlain', { at: [0, .5, -.05] }); }
  p.add(cut([[-.05, 0], [.05, 0], [.05, .1], [.1, .1], [0, .22], [-.1, .1], [-.05, .1]], .02, 0), C.cranberry, { at: [0, .03, .15], rot: [Math.PI / 2, 0, 0] });
  r.snow('capKey', ['key'], { thick: .05, cell: .05, from: 1.1 }); r.snow('capBase', ['lid', 'post0', 'post1', 'post2', 'post3'], { thick: .08, cell: .06, min: .5 }); r.done({ ink: .012 });
  const B = r.bone, turn = spring({ stiff: 260, damp: 15 }), jolt = spring({ stiff: 240, damp: 11 }); let left = 0, last = 0, lit = -1, on = false;
  const wind = (k = 1) => { if (r.broken) return; const was = left; left = clamp(left + k * PER, 0, PER * 4); turn.to = -left / PER * Math.PI / 2; jolt.kick(was > PER * 3.9 ? 3 : 1.3); r.shed(['capKey']); const q = r.at('dial', [0, .15, .2]); r.fx.spark(q, [0, 1, .4], 4, { hex: 0xffd27a, size: .06 }); ctx.sound?.('mech_lever', q, .8); };
  w.listen(v => v && wind(4)); turn.to = 0;
  return { root: r.root, moves: ['WIND', 'WIND FULL', 'BREAK', 'MEND'], time: m => ({ WIND: PER + .5, 'WIND FULL': PER * 4 + .5, BREAK: 2.5 })[m] || .1, get broken() { return r.broken; }, get on() { return on; }, get charge() { return left / PER / 4; }, wind,
    play(m) { if (m === 'WIND') wind(); else if (m === 'WIND FULL') wind(4); else if (m === 'BREAK') { r.hp = 0; this.hit(r.at('base', [.2, .4, .5]), new THREE.Vector3(.3, 0, -1), 1); } else { r.mend(); left = 0; turn.to = 0; } },
    hit(point, dir, power = 1) { const s = r.knock(point, dir, power, { rock: .5 }); if (s === 'broken') { left = 0; on = false; w.send(false); } else if (s === 'hit') wind(Math.max(1, Math.round(power))); },
    tick(dt) { r.tick(dt); if (r.broken) return; if (left > 0) { left = Math.max(0, left - dt); const c = Math.ceil(left / PER * 4); if (c !== last) { if (c < last) { jolt.kick(.35); ctx.sound?.('metal_ping', r.at('dial'), .25); } last = c; turn.to = -c / 4 * Math.PI / 2; } } else last = 0;
      B.key.rotation.y = turn.tick(dt); const j = jolt.tick(dt); B.key.position.y = .78 - Math.max(-.02, j * .05); B.dial.rotation.z = j * .02; const n = Math.ceil(left / (PER * 4) * N); if (n !== lit) { lit = n; for (let i = 0; i < N; i++) r.light('lamp' + i, i < n ? 4 : 0); }
      if (on !== left > 0) { on = left > 0; w.send(on); } },
    solids: [{ min: [-.66, 0, -.66], max: [.66, .8, .66] }], dispose() { w.dispose(); r.dispose(); } }; }
