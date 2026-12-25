// Santa's own hat, lifted off his head: his files stay as they are. hat.json says for every Santa which faces are the hat (made from its paint and its bones), and how big the head under it is; if his model changes and the count no longer fits, hatter() gives null and he keeps his hat on.
//   const W = await hatter(H);   W.off() → his hat as a thing of its own (a group, in the axes of his head), and he stands there bald   W.on() → as before
//   W.small() → the same hat some sizes too small, with bells on it, on his bald head; it wobbles by itself and calls W.ring(how hard)
import * as T from 'three';
import { crown } from './hair.js';
const TAU = Math.PI * 2, v = new T.Vector3(), n = new T.Vector3(), inv = new T.Matrix4();
// one per Santa, whoever asks first; HATS.now = the one in use, so that the garage knows whose hat hangs there (loot.js)
export const HATS = { now: null }; const had = new WeakMap();
export const hatter = H => had.get(H) || had.set(H, lifted(H).then(W => HATS.now = W)).get(H);
async function lifted(H) {
  const B = H.B, skin = B.skin, head = B.bones.mixamorig_Head, ALL = await (await fetch(new URL('./hat.json', import.meta.url))).json(); let ink = null; B.model.traverse(o => { if (o.isSkinnedMesh && o.name === 'ink') ink = o; });
  const G = skin.geometry, K = ink?.geometry; const J = K && ALL.find(q => q.skin === G.index.count && q.ink === K.index.count); if (!head || !J) return null;
  const full = [G.index, K.index], less = (g, list) => { const cut = new Set(list), a = g.index.array, o = []; for (let i = 0; i < a.length; i += 3) if (!cut.has(i / 3)) o.push(a[i], a[i + 1], a[i + 2]); return new T.BufferAttribute(new Uint16Array(o), 1); }, bare = [less(G, J.also ? [...J.hat, ...J.also] : J.hat), less(K, J.line)];
  // the same paint and the same line as the rest of him, without bones (his shader asks for them to hang the beard, so it gets none)
  const plain = m => { const k = new T.ShaderMaterial({ glslVersion: m.glslVersion, uniforms: m.uniforms, vertexShader: 'const vec4 skinIndex=vec4(-9.),skinWeight=vec4(0.);\n' + m.vertexShader, fragmentShader: m.fragmentShader, side: m.side }); return k; }, M = [plain(skin.material), plain(ink.material)], matt = plain(skin.material), both = (g, h, own) => { const o = new T.Group(); [g, h].forEach((x, i) => { const m = new T.Mesh(x, i ? M[1] : own || M[0]); m.userData.noShadow = 1; m.renderOrder = 8 + i; o.add(m); }); return o; };
  /* old skin does not shine */ matt.fragmentShader = matt.fragmentShader.replace('*max(red,dark)', '*dark');
  // a stretch of him as he stands now, in the axes of his head
  const lift = (mesh, idx, list) => { head.updateWorldMatrix(true, false); mesh.skeleton.update(); inv.copy(head.matrixWorld).invert(); const at = new Map(), p = [], uv = [], ix = [], a = idx.array, U = mesh.geometry.attributes.uv; for (const t of list) for (let k = 0; k < 3; k++) { const i = a[t * 3 + k]; if (!at.has(i)) { at.set(i, p.length / 3); mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(inv); p.push(v.x, v.y, v.z); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); } ix.push(at.get(i)); } return shape(p, uv, ix); };
  const shape = (p, uv, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); smooth(g); return g; };
  // vertices in the same place share one direction, or the line round it tears
  function smooth(g) { g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, m = new Map(), key = i => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`; for (let i = 0; i < P.count; i++) { const k = key(i), q = m.get(k) || m.set(k, new T.Vector3()).get(k); q.add(v.fromBufferAttribute(N, i)); } for (let i = 0; i < P.count; i++) { n.copy(m.get(key(i))).normalize(); N.setXYZ(i, n.x, n.y, n.z); } }
  const dab = (g, c) => { const u = J.paint[c].map(Number), N = g.attributes.position.count, a = new Float32Array(N * 2); for (let i = 0; i < N; i++) { a[i * 2] = u[0]; a[i * 2 + 1] = u[1]; } g.setAttribute('uv', new T.BufferAttribute(a, 2)); return g; }, ball = (x, y, z, r, c, a = 10, b = 7) => dab(new T.SphereGeometry(r, a, b).translate(x, y, z), c);
  const join = l => { const p = [], q = [], u = [], ix = []; for (const g of l) { const o = p.length / 3; p.push(...g.attributes.position.array); q.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + o); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(q), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); return g; };
  // what was under it: a bald head with a shaggy white crown round it (hair.js)
  const skull = dab(new T.SphereGeometry(1, 20, 12, 0, TAU, 0, J.band ? TAU / 4 + .1 : TAU / 2), 'skin'); const [kx, ky, kz, sx, sy, sz] = J.skull; skull.scale(kx, ky, kz); skull.rotateX(-.3); skull.translate(sx, sy, sz);
  const strap = J.band ? [dab(new T.CylinderGeometry(J.band[0], J.band[0] * 1.01, J.band[1], 20, 1, true).scale(1, 1, kz / kx).rotateX(-.27).translate(sx, sy + J.band[2], sz), 'strap')] : [];
  const { ring, top: wisps } = crown({ skull: J.skull, tilt: J.band ? -.27 : -.3, band: J.band ? J.band[2] : 0 }, dab), heads = [join([skull, ...strap, ...ring, ...wisps]), join([skull, ...strap, ...ring])], inked = join([skull, ...strap, ...ring].filter(g => !g.userData.bare)), bald = both(heads[0], inked, matt); bald.visible = false; head.add(bald);
  const W = { bald, head, ring: null, state: 'on',
    set(on) { G.setIndex(on ? full[0] : bare[0]); K.setIndex(on ? full[1] : bare[1]); bald.visible = !on; W.state = on ? 'on' : 'off'; }, on() { W.little?.removeFromParent(); W.taken?.removeFromParent(); W.set(true); bald.children[0].geometry = heads[0]; }, taken: null,
    off() { const g = both(lift(skin, full[0], J.hat), lift(ink, full[1], J.line)); W.set(false); W.taken = g; return g; },
    // too small, and it has bells now: one row on the fur, a big one where the bobble was sewn on
    small() {
      const [a, b] = W.taken.children.map(m => m.geometry), tip = new T.Vector3(), P = a.attributes.position; let far = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const d = Math.hypot(v.x, v.z + .01); if (d > far) { far = d; tip.copy(v); } } tip.y -= .05; tip.x *= .9; tip.z *= .9;
      const bells = [], bell = (x, y, z, r) => { bells.push(ball(x, y, z, r, 'brass', 12, 8)); const l = Math.hypot(x, z) || 1; bells.push(ball(x + x / l * r * .55, y - r * .62, z + z / l * r * .55, r * .42, 'dark', 6, 5)); };
      for (let i = 0; i < 7; i++) { const w = i / 7 * TAU + .2, s = Math.sin(w), c = Math.cos(w); bell(s * J.ring[0], J.ring[2] + c * J.ring[3], J.ring[4] + c * J.ring[1], .034); } bell(tip.x, tip.y - .06, tip.z, .062);
      const o = both(join([a, ...bells]), join([b, ...bells.filter((_, i) => i % 2 === 0)])), top = new T.Group(); o.scale.setScalar(.64); o.position.set(sx, sy + ky - .112, sz + .012); top.add(o); top.name = 'small hat';
      // it only sits on the top of his head: every step tips it
      const q = { x: 0, z: 0, vx: 0, vz: 0 }, last = new T.Vector3(), vel = new T.Vector3(), was = new T.Vector3(); let live = false, then = 0;
      top.children[0].children[0].onBeforeRender = () => { const now = performance.now(); let dt = Math.min(.05, (now - then) / 1000); then = now; if (dt < .002) return; v.setFromMatrixPosition(head.matrixWorld); if (!live || v.distanceTo(last) > 1) { live = true; last.copy(v); was.set(0, 0, 0); return; } vel.copy(v).sub(last).divideScalar(dt); last.copy(v); n.copy(vel).sub(was).clampLength(0, 3.2); was.copy(vel); inv.copy(head.matrixWorld).invert(); const hop = n.y; n.y = 0; n.transformDirection(inv).multiplyScalar(Math.min(3.2, Math.hypot(n.x, n.z)));
        q.vx += -n.z * .6 + hop * .25; q.vz += n.x * .6; for (let i = 0; i < 2; i++) { const h = dt / 2; for (const [a, b] of [['x', 'vx'], ['z', 'vz']]) { q[b] += -q[a] * 190 * h; q[b] *= Math.exp(-5.5 * h); q[a] = Math.max(-.3, Math.min(.3, q[a] + q[b] * h)); } } top.rotation.set(q.x, 0, q.z); const e = Math.hypot(q.vx, q.vz); if (e > 1.1) W.ring?.(Math.min(1, e / 4)); };
      bald.children[0].geometry = heads[1]; W.state = 'small'; W.little = top; return top; } };
  // when the camera is so close that he is not drawn, his head is not either
  const hide = B.hide; if (hide) B.hide = h => { hide(h); for (const m of bald.children) m.visible = !h; if (W.little) W.little.visible = !h; };
  return W;
}
