// THE SAMPLE PIECE: copy this folder to start one. It shows the contract (docs/BIG_PUSH.md), it is not an asset.
import { THREE, Build, C, span, settle, ease, glow } from '../../_kit/kit.js';
export async function make() {
  const root = new THREE.Group(), box = new Build(), lid = new Build(), H = .62;
  box.box(.8, .05, .8, C.cranberry, { at: [0, .025, 0] });
  for (const [x, z, w, d] of [[0, .385, .8, .05], [0, -.385, .8, .05], [.385, 0, .05, .72], [-.385, 0, .05, .72]]) box.box(w, H, d, C.cranberry, { at: [x, H / 2, z], bevel: .015 });
  for (const s of [1, -1]) { box.box(.14, H, .02, C.brass, { at: [0, H / 2, s * .415], bevel: .006 }); box.box(.02, H, .14, C.brass, { at: [s * .415, H / 2, 0], bevel: .006 }); }
  root.add(box.mesh());
  lid.box(.9, .14, .9, C.cranberry, { at: [0, .07, .43] }).box(.16, .15, .92, C.brass, { at: [0, .075, .43], bevel: .02 }).box(.92, .15, .16, C.brass, { at: [0, .075, .43], bevel: .02 });
  for (const s of [1, -1]) lid.ring(.13, .035, C.brass, { at: [s * .13, .2, .43], rot: [0, .5 * s, .5 * s], scale: [1, .75, 1] }); lid.ball(.055, C.brass, { at: [0, .17, .43] });
  const top = new THREE.Group(); top.position.set(0, H, -.43); top.add(lid.mesh()); root.add(top);      // the hinge is at the back edge
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.16), glow(C.amber, 1.8)); core.position.y = .3; root.add(core);
  let open = 0, want = 0, wob = 0, t = 0;
  return { root, moves: ['OPEN', 'SHUT'],
    play(m) { want = m === 'OPEN' ? 1 : 0; },
    hit() { wob = 1; },
    tick(dt) { t += dt; open += Math.sign(want - open) * Math.min(Math.abs(want - open), dt / .9); wob *= Math.exp(-5 * dt);
      top.rotation.x = -2 * (want ? settle(span(open, 0, .7)) : ease(open)); core.position.y = .3 + .62 * settle(span(open, .35, 1)) * open; core.rotation.y = t * 1.4; core.visible = open > .02;
      root.rotation.z = Math.sin(t * 34) * .07 * wob; },
    solids: [{ min: [-.45, 0, -.45], max: [.45, .8, .45] }],
    dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
