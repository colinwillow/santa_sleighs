// What goes by: snow, houses, trees, all standing on a strip as long as the loop. at(t) puts every thing where it is at that moment.
import * as T from 'three';
import { Build } from '../../pieces/corner/build.js';
import { egg } from '../../assets/yard/util.js';
import { make } from '../../assets/kit.js';
import { lantern, marker, flamingo, lump } from './things.js';
import { WAY, SPEED, HOME } from './scene.js';
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* z of something that stands s metres along the strip: it comes in behind the lens and is gone in the fog */
export const along = (s, t) => { let z = (s - SPEED * t) % WAY; if (z < 0) z += WAY; if (z > 34) z -= WAY; return HOME[2] + z; };
/* the ground: waves of snow that fit into the strip, with the two ruts of whoever drives here (nobody does) */
export const ground = (x, s) => { const w = s / WAY * 6.28318, X = x - HOME[0]; return .07 * Math.sin(w * 31 + X * .5) + .05 * Math.sin(w * 53 - X * .8) + .03 * Math.sin(w * 97 + X * 1.7) + Math.max(0, -X - 5) * .035 - .02; };
export async function yard(F) {
  const { sc, M } = F, list = [], R = rnd(77), Y = {};
  /* the snow in eight pieces, so that what lies behind the lens is left out */
  const N = 22, L = WAY / N, XS = [-60, -40, -28, -20, -15, -11, -8, -6, -4.5, -3.2, -2.2, -1.2, 0, 1.2, 2.2, 3.2, 4.5, 6, 8, 11, 15, 20, 28, 40, 60];
  for (let i = 0; i < N; i++) { const b = new Build(), m = 11, p = [], n = [], u = [], id = []; for (let j = 0; j <= m; j++) for (const X of XS) { const z = j / m * L, x = X + HOME[0], s = i * L + z, h = ground(x, s), e = .2, v = new T.Vector3(ground(x - e, s) - ground(x + e, s), 2 * e, ground(x, s - e) - ground(x, s + e)).normalize(); p.push(x, h, z); n.push(v.x, v.y, v.z); u.push(x * .6 + z * .22, z * .5 + x * .1); } const W = XS.length; for (let j = 0; j < m; j++) for (let k = 0; k < W - 1; k++) { const a = j * W + k; id.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(id); b.add(g, { c: 0xd2c8aa, snow: 1, keepUV: 1, ink: 0 }); const o = new T.Group(); o.add(...b.meshes(M)); sc.add(o); list.push([o, i * L]); }
  /* houses on his right hand, looking at the street; trees between them and on the other side */
  const lib = {}, get = async (set, id) => lib[set + id] ||= (await make(set, id, { loose: 1 })), put = async (set, id, x, s, yaw, k = 1) => { const A = await get(set, id), o = A.root.clone(true); o.position.set(HOME[0] + x, ground(HOME[0] + x, s) - .03, 0); o.rotation.y = yaw; o.scale.setScalar(k); const g = new T.Group(); g.add(o); /* drawn long by the speed: what is high hangs back */ g.matrixAutoUpdate = false; g.userData.lean = set === 'houses' ? .16 : .30; g.userData.long = set === 'houses' ? 1.18 : 1.25; sc.add(g); list.push([g, s]); return g; };
  const H = ['narrow', 'stairs', 'bungalow', 'lights', 'narrow', 'black', 'bungalow', 'tower']; for (let i = 0; i < 28; i++) await put('houses', H[i % H.length], -8.2 - R() * .8, i * WAY / 28 + 3 + R() * 2, Math.PI / 2 + (R() - .5) * .12, 1.75); for (let i = 0; i < 24; i++) await put('houses', H[(i * 3 + 1) % H.length], 9.2 + R() * 1.2, i * WAY / 24 + 5 + R() * 2, -Math.PI / 2 + (R() - .5) * .14, 1.3);
  const stand = (g, x, s, k = 1, y = 0) => { const o = new T.Group(); g.position.set(HOME[0] + x, ground(HOME[0] + x, s) + y, 0); g.scale.setScalar(k); o.add(g); sc.add(o); list.push([o, s]); };
  for (let i = 0; i < 26; i++) { stand(lantern(M, i), -3.7 - R() * .7, i * WAY / 26 + 2 + R() * 2, 1, 2.5 + R() * .5); stand(lantern(M, i + 1), 4.6 + R(), i * WAY / 26 + 7 + R() * 2, 1, 2.5 + R() * .4); }
  /* low things that pass the lens now and then: s says when, SPEED metres a second */
  for (const [t0, f, x, k] of [[1.35, marker, 1.62, .8], [3.9, flamingo, 1.70, .8], [6.35, marker, 1.62, .8], [10.75, flamingo, 1.68, .8]]) stand(f(M), x, SPEED * t0, k); for (const t0 of [4.05, 11.0]) { const g = new T.Group(); [[0, .20], [.22, .14], [-.2, .13]].forEach(([x, r], i) => { const o = lump(M, r, i, { c: 0xe9e2cf, e: .4 }); o.position.set(x, r * .4, i * .1); g.add(o); }); stand(g, 1.75, SPEED * t0); }
  /* the heap he jumps over */
  { const g = new T.Group(); [[0, .62], [.55, .45], [-.6, .5], [1.0, .3], [-1.1, .34]].forEach(([x, r], i) => { const o = lump(M, r, i, { c: 0xe6dfca, e: .35 }); o.position.set(x, -.12, i * .12); o.scale.set(1.25, .7, 1.2); g.add(o); }); stand(g, .3, SPEED * 6.93 + 1.0); }
  for (let i = 0; i < 30; i++) { const l = i % 2; await put('yard', ['tree', 'bare_tree_tall', 'pine_lights', 'bare_tree', 'tree', 'bare_tree_tall', 'pine_big'][i % 7], l ? -5.6 - R() * 1.0 : 6.2 + R() * 1.6, i * WAY / 30 + R() * 3, R() * 6.28, l ? 1.6 + R() * .6 : 1.3 + R() * .5); }
  /* strings of bulbs over his way, from one side to the other */
  const COL = [0xffc14a, 0xf0603a, 0x5fc7b0, 0xffd98a]; for (let i = 0; i < 26; i++) { const b = new Build(), z = R() * 6 - 3, h0 = 4.6 + R() * 3.4, h1 = 4.4 + R() * 3, sag = .9 + R() * .5, a = [-9, h0, -z], c = [8, h1, z]; b.cable(a, c, sag, .03, 0); for (let j = 1; j < 26; j++) { const k = j / 26, p = [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (c[2] - a[2]) * k]; egg(b, p[0], p[1] - .10, p[2], .055, .085, .055, { c: COL[(i + j) % 4], e: 1 }, 7, 5); b.seg([p[0], p[1] - .03, p[2]], p, .05, 0x1c2a22, 0); } const o = new T.Group(); o.add(...b.meshes(M)); o.position.x = HOME[0]; sc.add(o); list.push([o, i * WAY / 26 + 6]); }
  Y.at = t => { for (const [o, s] of list) { o.position.z = along(s, t); o.visible = o.position.z < HOME[2] + 14 && o.position.z > HOME[2] - 120; if (o.userData.lean) { o.matrix.set(1, 0, 0, 0, 0, 1, 0, 0, 0, -o.userData.lean, o.userData.long, o.position.z, 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true; } } };
  Y.list = list; return Y;
}
