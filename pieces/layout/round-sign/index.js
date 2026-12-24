// THE SIGN of THE ROUND, beside the arch: a house of planks, the present at its warm window, the bomb at its green one. No words, no texture sheet: the kit's paint. Doc: docs/areas/layout.md
import { THREE, Build, C, glow, clamp } from '../../_kit/kit.js';
export async function make(ctx = {}) {
  const low = ctx.quality === 'LOW', root = new THREE.Group(), sway = new THREE.Group(); root.add(sway);
  const f = new Build(), board = new Build(), seg = low ? 8 : 14;
  /* the post in its heap of snow */
  f.box(.2, 2.5, .2, C.woodDark, { at: [0, 1.2, -.1], bevel: .03 }).box(.5, .2, .42, C.wood, { at: [0, .1, -.1], bevel: .04 }).pad(1.1, .95, [0, -.02, -.05], { thick: .24, seed: 4, seg: low ? 10 : 18 });
  /* the arrow plank, towards +x */
  const a = new THREE.ExtrudeGeometry(new THREE.Shape([[-.72, -.15], [.5, -.15], [.5, -.29], [.95, 0], [.5, .29], [.5, .15], [-.72, .15], [-.62, 0]].map(p => new THREE.Vector2(...p))), { depth: .06, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 });
  f.add(a, C.cranberry, { at: [0, .78, .03], rot: [0, 0, .04] }).snowLine([[-.66, .93, .06], [-.1, .955, .06], [.46, .975, .06]], .1, .06, { seed: 6, n: low ? 8 : 16 }).bolts([[-.3, .77, .11], [.3, .8, .11]], { r: .035, hex: C.brass });
  /* the house: planks, roof, two windows with crosses */
  for (let i = 0; i < 5; i++) board.box(.3, 1.02 + (i % 2) * .03, .08, i % 2 ? 0x8a5a38 : C.wood, { at: [(i - 2) * .305, 1.68, .06], bevel: .015 });
  board.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-.78, 0], [.78, 0], [0, .62]].map(p => new THREE.Vector2(...p))), { depth: .08, bevelEnabled: false }), 0x8a5a38, { at: [0, 2.17, .02] });
  for (const s of [-1, 1]) { board.box(1.16, .1, .24, C.cranberry, { at: [s * .46, 2.48, .08], rot: [0, 0, -s * .672], bevel: .02 }).snowLine([[s * .92, 2.17, .1], [s * .5, 2.51, .1], [s * .04, 2.86, .1]], .24, .13, { seed: 8 + s, n: low ? 8 : 16 });
    const x = s * .37; board.box(.6, .07, .07, C.cream, { at: [x, 2.09, .13], bevel: .01 }).box(.64, .08, .13, C.cream, { at: [x, 1.5, .15], bevel: .01 }).box(.05, .56, .05, C.cream, { at: [x, 1.79, .14], bevel: .01 }).box(.54, .05, .05, C.cream, { at: [x, 1.84, .14], bevel: .01 }); for (const e of [-1, 1]) board.box(.06, .6, .07, C.cream, { at: [x + e * .28, 1.79, .13], bevel: .01 }); }
  board.box(.16, .38, .06, C.cranberry, { at: [.5, 2.78, .02], bevel: .02 }).pad(.24, .2, [.5, 2.96, .03], { thick: .08, seed: 3, seg: 8 });
  /* what goes where: the present stands before the warm window, the bomb before the green one */
  board.box(.36, .3, .26, C.pine, { at: [-.37, 1.36, .28], bevel: .03 }).box(.07, .31, .275, C.amber, { at: [-.37, 1.365, .28], bevel: .01 }).box(.375, .31, .06, C.amber, { at: [-.37, 1.362, .28], bevel: .01 }); for (const e of [-1, 1]) board.ring(.075, .024, C.amber, { at: [-.37 + e * .075, 1.56, .28], rot: [0, 0, 0], seg, rows: 5 });
  board.ball(.19, C.soot, { at: [.37, 1.38, .28], seg, rows: low ? 6 : 10 }).cyl(.075, .075, .08, C.tin, { at: [.41, 1.57, .28], rot: [0, 0, -.2], seg: 8 }).tube([[.42, 1.6, .28], [.45, 1.7, .29], [.53, 1.72, .3], [.57, 1.78, .3]], .018, C.wood, { seg: 6, sides: 5 });
  board.box(1.5, .07, .4, C.woodDark, { at: [0, 1.18, .24], bevel: .015 });
  const post = f.mesh({ ink: low ? 0 : .012 }), house = board.mesh({ ink: low ? 0 : .012 }); root.add(post); sway.add(house);
  const pane = (x, hex, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.54, .56), glow(hex, k).clone()); m.position.set(x, 1.79, .115); sway.add(m); return m; }, warm = pane(-.37, 0xffb455, 1), held = pane(.37, 0x8dff5a, 1);
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(.05, 0), glow(0xffd98a, 1.6)); spark.position.set(.58, 1.8, .3); sway.add(spark);
  const c0 = held.material.color.clone(); let t = 0, w = 0, v = 0;
  const me = { root, moves: ['KNOCK'], time: () => 1.4, play() { v += 1.6; }, hit(p, d, power = 1) { v += clamp((d ? d.x + d.z : 1) * power * 1.2, -2.5, 2.5) || 1; ctx.sound?.('imp_wood', p, .6); },
    tick(dt) { t += dt; v -= w * 95 * dt; v *= Math.exp(-3.2 * dt); w += v * dt; sway.rotation.z = clamp(w, -.09, .09); const s = Math.sin(t * 13) * Math.sin(t * 7.3); spark.scale.setScalar(.8 + .5 * Math.abs(s)); spark.rotation.y = t * 5; held.material.color.copy(c0).multiplyScalar(.86 + .14 * Math.sin(t * 2.2)); },
    solids: [{ min: [-.3, 0, -.35], max: [.3, 2.6, .2] }, { min: [-.8, 1.1, -.05], max: [.8, 2.7, .45] }], views: { front: { eye: [1.6, 1.9, 5.2], look: [0, 1.5, 0] } },
    dispose() { root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); warm.material.dispose(); held.material.dispose(); } }; me.tick(0); return me; }
