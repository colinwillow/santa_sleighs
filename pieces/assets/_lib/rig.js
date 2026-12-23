// THE ASSET RIG: a piece of many moving parts that is ONE mesh, one draw (+ ink). Each part is a bone; build it with the painted builder, move it like any Object3D.
//   const r = new Rig(ctx); r.part('post').box(.3, 2, .3, 'timber', { at: [0, 1, 0] }); r.part('bell', { at: [.6, 1.8, 0] }).lathe(...); r.snow('cap', ['post']); r.done();
//   r.bone.bell.rotation.z = .3;   r.light('bulb', 2);   r.shed();   r.smash(point, dir, power);   r.mend();   every frame r.tick(dt)
import { THREE, Build, mergeGeometries, inkHull, breaker, puffs, spring, snowOn } from '../../_kit/kit.js';
import { Painted, ready, surfaceMat } from '../../surfaces/surfaces.js';
export const SHEET = 'toys';
export const assetsReady = ctx => ready(SHEET, { low: ctx.quality === 'LOW' });
export class Rig {
  constructor(ctx = {}, { density = .6, fx = {}, floor = 0, stay = 3, hp = 6 } = {}) { this.low = ctx.quality === 'LOW'; this.root = new THREE.Group(); this.frame = new THREE.Group(); this.root.add(this.frame); this.hp = this.full = hp; this.b = {}; this.bone = {}; this.density = density; this.caps = []; this.fx = puffs({ max: this.low ? 32 : 72, floor, ...fx }); this.floor = floor; this.stay = stay; this.shake = spring({ stiff: 210, damp: 9 }); this.lean = new THREE.Vector3(1, 0, 0); }
  /* at, rot: where its hinge is, seen from the parent part */
  part(name, { at = [0, 0, 0], rot = [0, 0, 0], in: parent = null, density = this.density } = {}) { const o = new THREE.Bone(); o.name = name; o.position.set(...at); o.rotation.set(...rot); (parent ? this.bone[parent] : this.frame).add(o); this.bone[name] = o; return this.b[name] = new Painted({ density, sheet: SHEET }); }
  /* snow lying on parts made so far; falls off with shed(). It moves with the first of them */
  snow(name, parts, o = {}) { this.root.updateMatrixWorld(true); const home = this.bone[parts[0]], inv = new THREE.Matrix4().copy(home.matrixWorld).invert(), gs = [];
    for (const n of parts) for (const g of this.b[n].g) { const c = new THREE.BufferGeometry(); c.setAttribute('position', g.attributes.position.clone()); c.setAttribute('normal', g.attributes.normal.clone()); gs.push(c.applyMatrix4(this.bone[n].matrixWorld)); }
    const s = snowOn(mergeGeometries(gs), { ...o, cell: (o.cell ?? .08) * (this.low ? 1.7 : 1) }).applyMatrix4(inv); if (!s.attributes.position.count) return; this.part(name, { in: parts[0] }).add(s, null, { m: 1.4 }); this.caps.push(name); }
  done({ ink = .012, shadow = true } = {}) { const R = this.root; R.updateMatrixWorld(true); const names = Object.keys(this.b).filter(n => this.b[n].g.length), bones = names.map(n => this.bone[n]), gs = []; this.range = {}; let at = 0; const box = new THREE.Box3(), all = new THREE.Box3();
    names.forEach((n, i) => { const g = this.b[n].geo(), c = g.attributes.position.count, k = new Uint16Array(c * 4), w = new Float32Array(c * 4); for (let j = 0; j < c; j++) { k[j * 4] = i; w[j * 4] = 1; }
      g.computeBoundingBox(); box.copy(g.boundingBox); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5, 6, 7].flatMap(q => [q & 1 ? box.max.x : box.min.x, q & 2 ? box.max.y : box.min.y, q & 4 ? box.max.z : box.min.z]), 3)); const e = new THREE.Object3D(); e.geometry = h; this.bone[n].add(e);      // its outline, for the breaker
      g.applyMatrix4(this.bone[n].matrixWorld); g.setAttribute('skinIndex', new THREE.BufferAttribute(k, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); this.range[n] = [at, c]; at += c; gs.push(g); g.computeBoundingBox(); all.union(g.boundingBox); });
    const G = mergeGeometries(gs), m = new THREE.SkinnedMesh(G, surfaceMat({ sheet: SHEET })), sk = new THREE.Skeleton(bones); m.castShadow = m.receiveShadow = shadow; m.bind(sk, new THREE.Matrix4()); const ball = all.getBoundingSphere(new THREE.Sphere()); ball.radius = ball.radius * 1.5 + 1; m.boundingSphere = ball; R.add(m, this.fx.root); this.mesh = m; G.attributes.lit.setUsage(THREE.DynamicDrawUsage);
    if (ink && !this.low) { const h = inkHull(G, ink); h.geometry.setAttribute('skinIndex', G.attributes.skinIndex); h.geometry.setAttribute('skinWeight', G.attributes.skinWeight); const i = new THREE.SkinnedMesh(h.geometry, h.material); i.name = 'ink'; i.raycast = () => {}; i.bind(sk, new THREE.Matrix4()); i.boundingSphere = ball; R.add(i); }
    this.names = names; this.solid = names.filter(n => !this.caps.includes(n)); this.box = all; this.br = breaker(R, Object.fromEntries(names.map(n => [n, this.bone[n]])), { floor: this.floor, stay: this.stay }); delete this.b; return this; }
  /* how strongly a part shines, 0 = off */
  light(name, k) { const [a, n] = this.range[name], l = this.mesh.geometry.attributes.lit; if (l.array[a] === k) return; l.array.fill(k, a, a + n); l.addUpdateRange(a, n); l.needsUpdate = true; }
  /* where a part is now, in the piece's own space */
  at(name, p = [0, 0, 0]) { this.root.updateWorldMatrix(true, true); return this.root.worldToLocal(this.bone[name].localToWorld(new THREE.Vector3(...p))); }
  /* the snow falls off (once). names: only these */
  shed(names = this.caps, power = .3) { const v = new THREE.Vector3(), l = names.filter(n => this.bone[n] && !this.br.gone(n)); if (!l.length) return false; for (const n of l) { const g = this.bone[n].children.find(c => c.geometry).geometry.attributes.position, p = this.at(n, [0, 1, 2].map(k => (g.array[k] + g.array[21 + k]) / 2)); this.fx.snow(p, this.low ? 5 : 11, { size: .11 }); this.br.blow(p.setY(p.y - .3), v.set(0, .2, 0), power, [n]); } return true; }
  /* everything (or the parts named) flies apart */
  smash(point, dir, power = 1, names = null) { this.br.blow(point, dir, power, names); this.fx.spark(point, [0, 1, 0], 10); this.fx.snow(point, 10); }
  mend() { this.br.reset(); this.broken = false; this.hp = this.full; }
  /* rock the whole piece away from a hit */
  rock(dir, k = 1) { this.lean.set(dir.z, 0, -dir.x); if (this.lean.lengthSq() < 1e-4) this.lean.set(1, 0, 0); this.lean.normalize(); this.shake.kick(k); }
  /* what every asset does with a shot or a kick: snow drops, it rocks, sparks fly, and after hp hits it is in pieces. Returns 'broken' the moment it breaks */
  knock(point, dir, power = 1, { rock = 1.2, spark = 1, hex, names = null } = {}) { if (this.broken) return 'gone'; this.shed(); this.rock(dir, rock * power); if (spark) this.fx.spark(point, [-dir.x, .6, -dir.z], this.low ? 4 : 8, hex ? { hex } : {}); this.hp -= power; if (this.hp > 0) return 'hit'; this.broken = true; this.smash(point, dir, 1, names); return 'broken'; }
  tick(dt) { this.frame.quaternion.setFromAxisAngle(this.lean, this.shake.tick(dt)); this.br.tick(dt); this.fx.tick(dt); for (const n of this.names) { const o = this.bone[n]; if (!o.visible) o.scale.setScalar(1e-5); } }
  dispose() { this.root.traverse(o => o.geometry && o.geometry.dispose()); this.mesh.skeleton.dispose(); } }
export { THREE, spring };
