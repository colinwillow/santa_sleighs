// SNOWY PINES: three kinds, instanced. Shoot or kick one: it shakes, its snow slides off in clumps; enough and it comes down whole.
import { THREE } from '../../_kit/kit.js'; import { art, World, Grove, Bits, L } from '../_nature.js';
export async function make(ctx) { await art(); const W = new World(), root = new THREE.Group(), g = new Grove(W, [{ kind: 'BROAD', x: 0, z: -.6, yaw: .4 }, { kind: 'TALL', x: 3.6, z: -2.4, yaw: 2 }, { kind: 'YOUNG', x: -2.4, z: 1.6, yaw: 1 }], { ink: ctx.quality !== 'LOW', inkOn: ['BROAD', 'YOUNG', 'TALL'] }), bits = new Bits(W, 60); root.add(g.root, bits.m);
  g.fallen = p => { for (let i = 1; i < 6; i++) bits.burst(p.x + p.dx * i * p.s, .1, p.z + p.dz * i * p.s, { l: L.snow, n: 6, v: 2, up: 2.5, size: .22 }); };
  const kick = (i, pw) => g.shake(g.t[i], 1.2, .3, i ? -.9 : .8, pw);
  return { root, moves: ['KICK', 'SHOOT THE TOP', 'FELL', 'SNOW AGAIN'], play(m) { if (m === 'KICK') g.t.forEach((_, i) => kick(i, 1)); if (m === 'SHOOT THE TOP') g.t.forEach(p => g.shake(p, 4.4 * p.s, .2, -.6, 1)); if (m === 'FELL') { kick(0, 20); g.t[0].dx = -.9; g.t[0].dz = .5; } if (m === 'SNOW AGAIN') g.reset(); },
    hit(point, dir, power) { if (!g.hit(point, dir, power, 30)) kick(0, power); }, tick(dt) { W.tick(dt, root); g.tick(dt); bits.tick(dt); }, solids: g.solids(), dispose() { g.dispose(); W.dispose(); } }; }
