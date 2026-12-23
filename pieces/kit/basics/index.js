// THE KIT ON ONE BENCH: every part of docs/areas/kit.md in use. Copy lines from here. Not an asset.
import { THREE, Build, C, sag, row, circle, bulbs, breaker, puffs, spring } from '../../_kit/kit.js';
export async function make({ quality } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), ink = quality === 'LOW' ? 0 : .01, bench = new Build(), arch = new Build(); root.add(body);
  /* a plank bench: snow() last lays snow on all of it */
  for (let i = 0; i < 4; i++) bench.box(2.2, .07, .2, i % 2 ? C.wood : 0x6d4128, { at: [0, .62, -.33 + i * .22], bevel: .015 }); for (const x of [-.95, .95]) for (const z of [-.3, .3]) bench.box(.13, .6, .13, C.woodDark, { at: [x, .3, z], bevel: .02 });
  bench.box(.06, .09, .92, C.tin, { at: [-.72, .65, 0], bevel: .01 }).rivets(row([-.72, .7, -.38], [-.72, .7, .38], 5), { dir: [0, 1, 0] }).bolts(row([-.95, .3, .37], [.95, .3, .37], 2), { dir: [0, 0, 1] });
  bench.snow({ thick: .05, cover: .62, cell: .07, seed: 8 }).icicles([-1.05, .58, .43], [-.35, .58, .43], { len: .17 });
  bench.chain(sag([.95, .5, .4], [.1, .57, .42], .22), .07).rope(sag([-.9, .4, .4], [-.1, .56, .43], .3), .02); body.add(bench.mesh({ ink }));
  /* an arch with a hanging string of lights */
  for (const x of [-1.05, 1.05]) arch.box(.12, 1.5, .12, C.pine, { at: [x, .75, -.55], bevel: .02 }).belt(circle(.1, 8, [x, 1.05, -.55]), { w: .07, closed: true, up: p => [p.x - x, 0, p.z + .55], stitch: null }).pad(.17, .17, [x, 1.5, -.55], { thick: .09 });
  arch.snowLine([[-1, 1.42, -.55], [0, 1.5, -.55], [1, 1.42, -.55]], .08).tube([[-1.05, 1.36, -.55], [0, 1.45, -.55], [1.05, 1.36, -.55]], .035, C.woodDark); body.add(arch.mesh({ ink }));
  const lights = bulbs(sag([-1, 1.36, -.5], [1, 1.36, -.5], .3), { size: .11, gap: .26 }); body.add(lights.root);
  /* a small stove that breaks into named parts */
  const stove = new THREE.Group(), parts = {}; stove.position.set(.45, .66, 0); body.add(stove);
  const part = (name, at, f) => { const b = new Build(); f(b); const m = b.mesh({ ink }); m.position.set(...at); stove.add(m); parts[name] = m; };
  part('belly', [0, .2, 0], b => b.lathe([[0, -.18], [.16, -.16], [.2, 0], [.16, .15], [0, .17]], C.soot).ring(.2, .018, C.brass, { rot: [Math.PI / 2, 0, 0] }).rivets(circle(.2, 10), { dir: p => p, r: .016 }).belt([[-.17, .06, .13], [0, .03, .23], [.17, .06, .13]], { w: .06, up: [0, 0, 1], buckle: .5 }));
  part('lid', [0, .37, 0], b => b.cyl(.17, .13, .06, C.cranberry).ball(.03, C.brass, { at: [0, .05, 0] }).snow({ thick: .035, cell: .025 }));
  part('pipe', [.12, .42, -.08], b => b.cyl(.05, .05, .34, C.soot, { at: [0, .12, 0] }).ring(.052, .014, C.brass, { at: [0, .26, 0], rot: [Math.PI / 2, 0, 0] }));
  part('foot', [0, .02, .16], b => b.box(.3, .04, .1, C.brass));
  const fx = puffs({ floor: 0 }); body.add(fx.root); const br = breaker(root, parts, { onLand: (n, p, hard) => fx.snow([p.x, .03, p.z], 4, { speed: hard * .3 }) }), wob = spring({ stiff: 220, damp: 7 }); let next = 0;
  return { root, moves: ['BREAK', 'MEND', 'LIGHTS'], play(m) { if (m === 'BREAK') { br.blow(new THREE.Vector3(.45, .8, .3), new THREE.Vector3(0, 0, -.4), 1); fx.spark([.45, .9, .1], [0, 1, .3], 14); fx.smoke([.45, .9, 0], 6, { size: .2 }); lights.out(3); } if (m === 'MEND') { br.reset(); lights.mend(); } if (m === 'LIGHTS') { const k = ['TWINKLE', 'CHASE', 'STEADY', 'OFF']; lights.mode = k[(k.indexOf(lights.mode) + 1) % 4]; } },
    hit(point) { wob.kick(1.6); fx.snow(point, 14); fx.spark(point, [0, .4, 1], 8); },
    tick(dt) { lights.tick(dt); br.tick(dt); fx.tick(dt); wob.tick(dt); body.rotation.x = wob.x * .5; if (!br.gone('pipe') && (next -= dt) < 0) { next = .28; fx.smoke([.57, 1.4, -.08]); } },
    solids: [{ min: [-1.1, 0, -.6], max: [1.1, .7, .45] }], dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
