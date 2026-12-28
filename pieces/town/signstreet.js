// THE STREET WITH THE SIGN IS A STREET OF THE TOWN (Colin, Dec 28: "that little road leads to everywhere we can go thus far"). The hand-built street of the opening (../corner/street.js), the same pieces, two whole squares east and two south of its own place: it runs up to the corner of Home Street and Main Street (plan3.js, layouts/town3.json).
// Whole squares, because lamp, shadow and road repeat with every square (../corner/look.js). Beyond LAST the town begins, so what stood there is left out.
//   const SG = await signstreet(S)   after the town's begin(), before anything is laid        SG.step(P, cam) every frame        S.at = how far it was moved, for the title (../corner/title/index.js)
import * as T from 'three';
import { Build } from '../corner/build.js';
import { U, TILE } from '../corner/look.js';
import { porch } from '../corner/porch.js';
import { snow } from '../corner/snow.js';
import { solids, groundMap, height } from '../corner/solids.js';
import { walls, small } from '../corner/walls.js';
import { life } from '../corner/life.js';
import { pieces, PIECES } from '../corner/zones.js';
import { land } from '../corner/land.js';
import { things, snowman, behind, house, pole } from '../corner/things.js';
import { own } from '../corner/place/empty.js';
import { signfar } from './signfar.js';
// LAST: z in the street's own metres, up to there it is this street. SIDE: how far to each side its own snow lies, and where it has gone over into the town's. HERE: so near (metres from the sign) the six lamps are the street's own, and so far out again they are given back
export const AT = [2 * TILE, 2 * TILE], LAST = -43.5, SOUTH = 40, SQUARES = 3, SIDE = [9.4, 12.4], HERE = [34, 38], MIDDLE = [-.6, -7];
// seen from farther than that (metres from Santa to the nearest corner of the street) it is one small shape out of a file (signfar.js); get: from here on it is fetched. back: nearer than that it is itself again
export const SMALL = { get: 18, from: 44, back: 40 };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// the porch's two lamps: x y z reach, colour. What the wet road mirrors: x, z, lowest height, half width, colour (the same as in ../corner/street.js)
const PORCH = [[-4.1, 3.2, -7.6, 2.9, .95, .93, .83], [-5.6, 3.1, -7.6, 1.5, .9, .7, .36]], WET = [[-5.5, -9.6, .85, .2, .6], [-3.9, -9.6, .35, .42, 1], [2.66, -9.6, .2, .2, 1.25], [3.55, -9.6, .35, .19, 1.25], [-4.1, -23, .85, .35, .6], [1.6, -40, 1.3, .35, 1.8], [-4, -30, 1, .4, 1.4], [3.4, -27, 1.2, .35, 1.4]];
// everything a builder holds, moved in one go
function move(B, x, z) {
  for (const D of [B.solid, B.free, B.cut, B.hull]) for (let i = 0; i < D.p.length; i += 3) { D.p[i] += x; D.p[i + 2] += z; } for (const l of [B.L.a, B.L.b]) for (let i = 0; i < l.length; i += 4) { l[i] += x; l[i + 2] += z; }
  for (const t of B.tags) t.at = [t.at[0] + x, t.at[1], t.at[2] + z]; for (const c of B.cables) for (const p of [c.a, c.b]) { p[0] += x; p[2] += z; } return B;
}
export async function signstreet(S) {
  const [X, Z] = AT, M = S.mats, rest = () => new Promise(k => setTimeout(k, 0)), was = solids.length, B = new Build();
  porch(B); const dig = snow(B); things(B); walls(B); { const n = B.solid.p.length; dig(); const less = (n - B.solid.p.length) / 9; for (const t of B.tags) { t.from.solid -= less; t.to.solid -= less; } } await rest();
  // the last two houses before the corner, and the pole its wires hang on
  house(B, -1, -5.3, 34.5, 42.6, { yp: 5.6, win: [[35.3, 38, 1.4, 3], [39.4, 41.4, 1.4, 3]], bulbs: 1, vent: .5, ventlit: 1, bs: 1.5 }); house(B, 1, 5.3, 34.6, 42.8, { ch: [5, 1.2], vent: .5, ventlit: 1, win: [[35.6, 38.4, 1.4, 3], [39.4, 41.4, 1.4, 3]], ant: [2, 3], bulbs: 1.2, bs: 1.4 }); pole(B, 3.1, .1, -42, -.12, 8.6, { r: .24, can: 1, lamp: [5.1, 1.1, .1] });
  const N = new Build(); small(N); const K = new Build(); behind(K); snow(K, 1)(); await rest(); groundMap();
  // whatever stops him there
  const mine = solids.splice(was).filter(s => s.z > LAST); mine.push({ x: -5.02, z: -11.1, r: 1.3, y0: 0, y1: 3.8, n: 'snowman' }); for (const s of mine) { s.x += X; s.z += Z; } S.solids.push(...mine);
  for (const b of [B, N, K]) move(b, X, Z);
  const root = new T.Group(), near = new T.Group(), rear = new T.Group(); root.name = 'signstreet'; root.add(near, rear); S.scene.add(root); const at = l => l.map(z => z + Z), parts = [];
  parts.push(pieces(N, [], 0, M, near, { x: X }), pieces(K, at([18, 7]), 1, M, rear, { x: X }), pieces(B, at([-5, -10.6, -15, -20, -30, LAST]), 2, M, root, { x: X, last: true })); await rest();
  const stays = t => t.runs.length && t.runs.every(r => r.D.made); S.loose = B.tags.filter(stays); S.cables = B.cables.filter(stays); S.pieces = PIECES;
  // the gardens and roofs behind its houses, only beside this street
  const around = land(M), ball = new T.Vector3(); for (const m of [...around.children]) { const ix = m.geometry.index.array, P = m.geometry.attributes.position, keep = []; for (let i = 0; i < ix.length; i += 3) { ball.set(0, 0, 0); for (let k = 0; k < 3; k++) { ball.x += P.getX(ix[i + k]) / 3; ball.z += P.getZ(ix[i + k]) / 3; } if (Math.abs(ball.x) < 60 && ball.z > -39 && ball.z < 92 && (Math.abs(ball.x) > 15 || ball.z > 60)) keep.push(ix[i], ix[i + 1], ix[i + 2]); } if (keep.length < 3) { around.remove(m); m.geometry.dispose(); continue; } m.geometry.setIndex(keep); const b = new T.Box3(), v = new T.Vector3(); for (const i of keep) b.expandByPoint(v.fromBufferAttribute(P, i)); m.geometry.boundingBox = b; m.geometry.boundingSphere = b.getBoundingSphere(new T.Sphere()); } around.position.set(X, 0, Z); around.name = 'signland'; root.add(around);
  // the snowman of the first picture
  const G = new Build(), man = new T.Group(); snowman(G); man.add(...G.meshes(M)); man.position.set(-5.02 + X, .32, -11.1 + Z); man.rotation.set(0, .46, -.02); man.scale.set(1.04, .88, 1.04); root.add(man); S.man = man; const upd = S.update; S.update = t => { upd.call(S, t); man.rotation.z = -.02 + Math.sin(t * .9) * .018 + Math.sin(t * 2.1) * .006; man.rotation.x = Math.sin(t * .7 + 1) * .014; };
  // falling snow, thinning out towards the town; the pale air round its lamps
  const [flakes, , glow] = life(), g = glow.geometry.attributes.aD; for (let i = 0; i < g.count; i++) { g.array[i * 4] += X; g.array[i * 4 + 2] += Z; } root.add(flakes, glow); const many = flakes.geometry.attributes.position.count;
  // the horizon stays where it was, south of Home Street, open where this street runs through
  let open = false; S.skyline = b => { if (!open) { open = true; const cx = (b.x0 + b.x1) / 2, side = S.rim.children.find(g => Math.abs(g.rotation.y + Math.PI) < .01); side.traverse(m => { const p = m.geometry?.attributes.position; if (!p) return; for (let i = 0; i < p.count; i += 3) { const x = cx - (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; if (Math.abs(x - X) < 27) for (let k = 0; k < 3; k++) p.setXYZ(i + k, 0, -9, 0); } p.needsUpdate = true; }); } return { ...b, z1: b.z1 - SQUARES * TILE }; };
  // the ground: his own up to SIDE, softly the town's beyond it and at the corner
  own((x, z, y) => { const u = x - X, w = z - Z; if (w < LAST - 2 || w > SOUTH + 4 || Math.abs(u + .5) > SIDE[1]) return y; const k = (1 - sm(SIDE[0], SIDE[1], Math.abs(u + .5))) * sm(LAST - 1.5, LAST + 3, w) * (1 - sm(SOUTH, SOUTH + 4, w)); return k > 0 ? y + (height(u, Math.max(LAST, w)) - y) * k : y; });
  S.flat?.street();
  const PV = new T.Matrix4(), eye = new T.Vector3(), before = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, s, cam, t) { before.call(this, r, s, cam, t); PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); eye.setFromMatrixPosition(cam.matrixWorld); near.visible = eye.z > Z - 30; for (const f of parts) f(PV, eye); if (mineNow && root.visible) hidden(); };
  // what of the town the two rows of houses hide from somebody in the street: beside it everything, beyond its end what lies left and right of the way out. Taken out of this one picture only
  const gone = [], HIDE = { side: 17, wall: 8.8, end: 5, from: 24 }, orb = new T.Sphere(), after = S.scene.onAfterRender; S.scene.onAfterRender = function (...a) { while (gone.length) { const [o, m] = gone.pop(); o.layers.mask = m; } after.apply(this, a); };
  const unseen = (c, r) => { if (c.z > Z - 52 + HIDE.end) return Math.abs(c.x - X) - r * .75 > HIDE.side; for (const k of [-1, 1]) { const dx = X + k * HIDE.wall - eye.x, dz = HIDE.end - eye.z, l = Math.hypot(dx, dz), d = ((c.x - eye.x) * dz - (c.z - eye.z) * dx) / l; if (-d * k > r) return true; } return false; };
  const drop = o => { if (!o.visible) return; const g = o.geometry; if (g && o.layers.mask && (o.frustumCulled || o.isSkinnedMesh)) { if (!g.boundingSphere && !g.isInstancedBufferGeometry) g.computeBoundingSphere(); const b = o.boundingSphere || g.boundingSphere; if (b && b.radius > 0 && b.radius < 60) { orb.copy(b).applyMatrix4(o.matrixWorld); if (unseen(orb.center, orb.radius)) { gone.push([o, o.layers.mask]); o.layers.mask = 0; } } } for (const c of o.children) drop(c); };
  const apart = o => o === root || o === FR?.root || o === S.rim || o.name === 'sign' || o.name === 'signthings' || o.name === 'under' || o.isLight || Math.hypot(o.position.x - X, o.position.z - Z) < 40 && o.position.z !== 0; function hidden() { if (eye.z < HIDE.from) return; for (const o of S.scene.children) if (!apart(o)) drop(o); }
  S.at = AT; let mineNow = false, far = false, little = false, FR = null, asked = false; const off = p => Math.hypot(Math.max(X - 9 - p.x, 0, p.x - X - 8), Math.max(4 - p.z, 0));
  // there and back: the pale air round its lamps goes along
  const swap = on => { little = on; (on ? FR.root : root).add(glow); if (on) { FR.man(man.visible && S.solids.some(s => s.n === 'snowman')); if (!FR.root.parent) S.scene.add(FR.root); } }; const wet = i => U.uR.value[i], SG = { root, man, /* the big sign (title/index.js) */ board: null, get small() { return little; }, /* itself or its small shape */ get shown() { return root.visible || !!FR?.root.visible; }, get on() { return mineNow; }, lamps: null,
    // near the sign the six lamps belong to this street; farther off the town hands them out again (place/index.js, shine)
    step(p) { /* from the far west end of the town nothing of it shows, the houses stand before it */ if (Math.abs(X - 110 - p.x) > 3) far = p.x < X - 110; /* the lens may be there while he is not (the title, a film) */ const e = Math.min(off(p), off(eye)); if (!asked && SG.board && e > SMALL.get) { asked = true; signfar(S).then(f => { FR = f; }).catch(e => console.warn(e)); } if (FR && little !== e > (little ? SMALL.back : SMALL.from)) swap(!little); const seen = !S.indoors && !S.shut && !far; root.visible = seen && !little; if (FR) FR.root.visible = seen && little; const d = Math.hypot(p.x - X - MIDDLE[0], p.z - Z - MIDDLE[1]), on = d < (mineNow ? HERE[1] : HERE[0]); flakes.geometry.setDrawRange(0, Math.round(many * sm(-8, 14, p.z))); flakes.visible = p.z > -8 && !S.indoors; /* what is far off lies darker in the town, not in this street */ if (window.PLACE?.walking) U.uDusk.value = 1 - sm(4, 34, p.z); if (on === mineNow) return; mineNow = on; S.lampsTaken = on;
      if (on) { window.PLACE?.dark?.(); PORCH.forEach((q, i) => { U.uP.value[i].set(q[0] + X, q[1], q[2] + Z, q[3]); U.uC.value[i].set(q[4], q[5], q[6]); }); for (let i = 2; i < 6; i++) U.uP.value[i].set(-90, 0, 0, .001); } else { for (const q of U.uP.value) q.set(-99, 0, 0, 1); }
      WET.forEach((q, i) => { if (on) { wet(i).set(q[0] + X, q[1] + Z, q[2], q[3]); U.uRC.value[i].set(.80, .565, .215, q[4]); } else { wet(i).set(0, 50, 0, 0); U.uRC.value[i].set(0, 0, 0, 0); } }); SG.lamps?.(on); if (!on) window.PLACE?.shade?.(); } };
  return S.sign = SG;
}
