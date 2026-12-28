// WHAT FLIES PAST AT THE EDGES (Dec 28): small cheap things close beside the road, over and over: heaps of blown snow, stumps, young firs half under snow, bits of broken fence, bent wooden arrows. One draw for each kind, only the stretch behind the truck is drawn.
import * as T from 'three';
import { Build, rnd as seeded } from '../../pieces/corner/build.js';
import { EDGE as D } from './numbers.js';
const SNOW = { c: 0xcdc3a6, snow: 1, ink: 0 }, wood = { c: 0x5b4632, t: 'wood', ink: 0 }, beam = { c: 0x7a5434, t: 'wood', ink: 0 }, fir = { c: 0x243a33, ink: 0 };
const cone = (r0, r1, h, y, n) => { const g = new T.CylinderGeometry(r1, r0, h, n, 1, true); g.translate(0, y + h / 2, 0); return g; };
const KINDS = {
  heap(b) { b.lump(0, -.15, 0, 1.0, .62, 1.7, 3, 7); b.lump(.5, -.15, 1.2, .6, .4, .9, 8, 6); },
  stump(b) { b.add(cone(.36, .27, .75, -.2, 6), wood); b.lump(0, .5, 0, .31, .2, .31, 4, 6); },
  young(b) { b.add(cone(.62, 0, 1.1, .1, 5), fir); b.add(cone(.46, 0, .9, .72, 5), SNOW); b.lump(0, -.1, 0, .8, .32, .8, 6, 6); },
  fence(b) { for (const [z, l] of [[-1.3, .1], [1.3, -.2]]) b.pipe([[0, -.4, z], [l, 1.1, z]], .08, wood, 4); b.pipe([[.04, .85, -1.7], [-.1, .9, 1.9]], .06, beam, 4); b.pipe([[.04, .5, -1.4], [-.05, .02, 1.5]], .06, beam, 4); b.pipe([[.04, .92, -1.6], [-.1, .97, 1.8]], .07, SNOW, 3); },
  arrow(b) { b.pipe([[0, -.5, 0], [.12, 1.7, 0]], .07, wood, 4); b.prism([[-.75, 1.15], [.45, 1.15], [.85, 1.4], [.45, 1.65], [-.75, 1.65]], -.04, .06, beam); b.lump(-.1, 1.62, 0, .7, .13, .12, 5, 6); } };
export function edge(S, A, J, M) {
  const R = seeded(77), names = Object.keys(KINDS), r = J.road, len = r.len, list = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), z = new T.Vector3(), o = {};
  for (let s = 0; s < len; s += D.step) for (const side of [-1, 1]) { if (R() < D.gaps) continue; const at = s + R() * D.step, i = Math.min(r.n - 1, Math.floor(at / len * (r.n - 1))), K = r.kinds[i]; if (K.high) continue; const u = side * (r.W[i] + D.from + (D.to - D.from) * R() ** 1.7), c = J.at(at, 0, {}), g = J.at(at, u, o); if (Math.abs(g.y - c.y) > 5 || A.off(g.x, g.z) < D.from * .6) continue;
    const ice = K.ice || A.lake(g.x, g.z, 2), roll = R(), n = ice ? 'heap' : roll < .30 ? 'heap' : roll < .58 ? 'young' : roll < .76 ? 'stump' : roll < .93 ? 'fence' : 'arrow', k = n === 'heap' ? .9 + R() * 1.1 : 1.15 + R() * .6, turn = n === 'young' || n === 'stump' ? R() * 6.28 : n === 'arrow' ? (side > 0 ? 0 : Math.PI) + (R() - .5) * .7 : (R() - .5) * .5;
    m.compose(p.set(g.x, g.y - .04, g.z), q.setFromEuler(e.set((R() - .5) * .16, g.yaw + turn, (R() - .5) * .2)), z.setScalar(k)); list.push({ s: at, side, n: names.indexOf(n), m: m.clone() }); }
  const made = names.map(n => { const b = new Build(); KINDS[n](b); const l = b.meshes(M).filter(x => x === b.made.solid); return l.map(x => { const c = new T.InstancedMesh(x.geometry, M.solidN, D.most); c.count = 0; c.frustumCulled = false; c.userData.noShadow = 1; c.userData.ground = c.userData.edge = 1; S.scene.add(c); return c; }); });
  const X = { list, only: 0, step() { const up = innerWidth < innerHeight, back = D.back[up ? 0 : 1], n = names.map(() => 0); for (const [i, t] of list.entries()) { if (up && i % 5 > 2) continue; let d = J.s % len - t.s; if (d < -len / 2) d += len; else if (d > len / 2) d -= len; if (d < D.ahead || d > back || X.only && t.side !== X.only || n[t.n] >= D.most) continue; for (const c of made[t.n]) c.setMatrixAt(n[t.n], t.m); n[t.n]++; } made.forEach((l, i) => l.forEach(c => { c.count = n[i]; c.visible = n[i] > 0; c.instanceMatrix.needsUpdate = true; })); } };
  return X;
}
