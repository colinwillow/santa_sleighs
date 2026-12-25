// The parking lot (street.html?lot=1): the open place to fight in. The ground, the cars and the lamps are layouts/lot.json; here is what a layout cannot say:
// the bank of ploughed snow round it (that is where it ends: one sees what stops him), the wires from pole to pole, and all the weapons, lying in a row in the first lane.
import * as T from 'three';
import { Build } from '../build.js';
export const ROW = { z: 9.6, x: -.5, gap: 2.3, seen: 26, all: ['gatling', 'snowblower', 'crossbow', 'bauble', 'wreath', 'star', 'bell', 'grapple', 'tape', 'toaster'] };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// from the inside to the outside: how far, how high
const BANK = [[-1.5, -.05], [-.7, .42], [.1, 1.15], [1, 1.75], [2.2, 1.95], [3.8, 1.35], [6.5, .3]];
function bank(S) {
  const b = S.box, B = new Build(), W = b.x1 - b.x0, D = b.z1 - b.z0, R = 7, loop = [];
  const line = (x0, z0, x1, z1, nx, nz) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.5); for (let i = 0; i < n; i++) loop.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, nx, nz]); }, arc = (cx, cz, a) => { for (let i = 0; i < 8; i++) { const w = a + i / 8 * Math.PI / 2; loop.push([cx + Math.cos(w) * R, cz + Math.sin(w) * R, Math.cos(w), Math.sin(w)]); } };
  line(b.x0 + R, b.z0, b.x1 - R, b.z0, 0, -1); arc(b.x1 - R, b.z0 + R, -Math.PI / 2); line(b.x1, b.z0 + R, b.x1, b.z1 - R, 1, 0); arc(b.x1 - R, b.z1 - R, 0); line(b.x1 - R, b.z1, b.x0 + R, b.z1, 0, 1); arc(b.x0 + R, b.z1 - R, Math.PI / 2); line(b.x0, b.z1 - R, b.x0, b.z0 + R, -1, 0); arc(b.x0 + R, b.z0 + R, Math.PI);
  const N = loop.length, shop = q => q[1] < b.z0 + .1 && q[0] > -14.6 && q[0] < 12.6, at = (i, j) => { const q = loop[(i + N) % N], e = (hash(i % N, j) - .5), [o, h] = BANK[j], k = .72 + .5 * hash((i % N) >> 1, 3) + (hash(i % N, 9) - .5) * .25, out = o + (j && j < 6 ? e * .55 : 0); return [q[0] + q[2] * out, S.ground(q[0] + q[2] * out, q[1] + q[3] * out) * (o > 0 ? 1 : 1) + (j && j < 6 ? h * k + e * .22 : h), q[1] + q[3] * out]; };
  const pos = [], tri = (...p) => { for (const q of p) pos.push(...q); };
  for (let i = 0; i < N; i++) { if (shop(loop[i]) || shop(loop[(i + 1) % N])) continue; for (let j = 0; j < BANK.length - 1; j++) { const a = at(i, j), c = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); (i + j) % 2 ? (tri(a, d, c), tri(c, d, e)) : (tri(a, d, e), tri(a, e, c)); } const p = at(i, 4), q = at(i + 1, 4); if (hash(i, 5) > .35) B.seg(p, q, .02, undefined, .02); }
  for (let i = 0; i < pos.length; i += 9) { const y = (pos[i + 5] - pos[i + 2]) * (pos[i + 6] - pos[i]) - (pos[i + 3] - pos[i]) * (pos[i + 8] - pos[i + 2]); if (y < 0) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]]; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 });
  // what stops him: the straight sides are there already (empty.js), the round corners are eight blocks each
  for (const q of loop) if (Math.abs(q[2]) > .05 && Math.abs(q[3]) > .05) S.solids.push({ x: q[0] + q[2] * .9, z: q[1] + q[3] * .9, hx: .95, hz: .9, yaw: Math.atan2(q[2], q[3]), y0: -1, y1: 20, n: 'edge' });
  return B;
}
export async function lot(S, H, things) {
  const B = bank(S), root = new T.Group(), poles = things.filter(o => o.k === 'street/pole_town').sort((a, b) => a.x - b.x || a.z - b.z);
  for (let i = 1; i < poles.length; i++) { const p = poles[i - 1], q = poles[i]; if (Math.abs(p.x - q.x) > 1) continue; for (const [x, y] of [[-.58, 5.9], [-.24, 5.93], [.82, 5.9], [1.16, 5.88], [.2, 4.5]]) B.cable([p.x + x, S.ground(p.x, p.z) + y, p.z + .13], [q.x + x, S.ground(q.x, q.z) + y, q.z + .13], .8 + hash(i, x) * .5, .024, .03, 10); }
  root.add(...B.meshes(S.mats).filter(m => m.geometry.attributes.position?.count || m.geometry.instanceCount)); S.scene.add(root); PLACE.shade?.();
  // the weapons: their own bodies, one after the other, so that he can walk meanwhile
  while (!window.ARM?.CA) await new Promise(k => setTimeout(k, 200)); S.laid = new Set(ROW.all); ARM.again(S.box);
  for (const [i, k] of ROW.all.entries()) { if (ARM.own.has(k)) continue; try { await ARM.ready(k); const L = ARM.CA.lay(k), o = L.G.A.root, x = ROW.x + (i - (ROW.all.length - 1) / 2) * ROW.gap, z = ROW.z + (i % 2) * .5; o.position.set(x - L.mid.x, S.ground(x, z) - L.low - .05, z - L.mid.z); L.down = L.left = true; L.v.set(0, 0, 0); } catch (e) { console.warn(k, e); } }
}
