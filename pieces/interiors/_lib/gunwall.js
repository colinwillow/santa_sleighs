// THE GUN WALL: WEAPONS NICE's own models, hung on the board of the workshop. Every place has its outline in chalk; the gun hangs before it when he has found it and it is not in his hands.
// `found` = Set of ids. Slots in the board's own metres: x to the right, y up from the board's foot, w and h = the room it gets.
import { THREE } from './core.js';
export const SLOTS = [
  { id: 'gatling', key: 'mg', x: 0, y: 1.5, w: 1.6, h: .92 }, { id: 'nutcracker', key: 'shotgun', x: -1.8, y: 1.52, w: 1.5, h: .92 }, { id: 'organ', key: 'rpg', x: 1.8, y: 1.55, w: 1.5, h: .8 },
  { id: 'sawcane', x: 0, y: .86, w: 1.75, h: .36, own: 1 }, { id: 'hookhammer', x: -1.33, y: .52, w: .7, h: .92, up: 1, own: 1 }, { id: 'flail', x: 1.36, y: .5, w: .6, h: .86, up: 1, own: 1 },
  { id: 'advent', key: 'homing', x: -2.22, y: .54, w: .82, h: .86 }, { id: 'fireplace', key: 'ink', x: 2.22, y: .54, w: .82, h: .86 }, { id: 'lightstring', key: 'arc', x: .62, y: .36, w: .82, h: .5 }, { id: 'ornament', key: 'rifle', x: -.62, y: .36, w: .74, h: .5 },
  { id: 'cappistol', key: 'pistol', x: 0, y: .3, w: .36, h: .34, own: 1 }, { id: 'shotgun', key: 'rifle_auto', x: 0, y: .6, w: .98, h: .26 }];
export async function gunwall({ found = null, low = false, rest = null } = {}) { const root = new THREE.Group(); root.name = 'gunwall'; const L = [], ov = [], oc = [], wait = rest || (async () => {}), M = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), chalk = new THREE.Color(0xf3e7cf), dark = new THREE.Color(0x4a2415);
  for (const S of SLOTS) { try { const p = await (await import('../../weapons_nice/' + S.id + '/index.js')).make({ quality: 'LOW' }); await wait(); p.tick && p.tick(.016); const F = p.freeze(), g = new THREE.Group(), inn = new THREE.Group(); for (const m of F.still) inn.add(m); if (F.turn && F.turn.length) { const t = new THREE.Group(); t.position.set(...F.at); t.add(...F.turn); inn.add(t); }
    /* the barrel looks along the wall; a hammer hangs head up */
    inn.rotation.y = S.up ? 0 : S.x > .1 ? PI2 : -PI2; const hold = new THREE.Group(); hold.add(inn); hold.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(hold), s = b.getSize(new THREE.Vector3()), k = Math.min(S.w / s.x, S.h / s.y), c = b.getCenter(new THREE.Vector3()); hold.scale.set(k, k, k * .8); hold.position.set(-c.x * k, -c.y * k, -b.min.z * k * .8 + .05); g.add(hold); g.position.set(S.x, S.y, 0); g.updateMatrixWorld(true);
    /* its outline: the whole gun pressed flat twice, once a finger wider in chalk */
    g.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal; if (!N || o.name === 'lit') return; M.copy(o.matrixWorld); for (const [z, w, col] of [[.034, .017, chalk], [.038, 0, dark]]) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).transformDirection(M); n.z = 0; const q = n.length(); if (q > .2) v.addScaledVector(n, w / q); ov.push(v.x, v.y, z); oc.push(col.r, col.g, col.b); } });
    p.dispose && setTimeout(() => {}, 0); root.add(g); L.push({ ...S, g, z: 0, has: !!S.own || !found || found.has(S.id) }); g.visible = L[L.length - 1].has; } catch (e) { console.warn('[gun wall]', S.id, e); } }
  const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(ov, 3)); og.setAttribute('color', new THREE.Float32BufferAttribute(oc, 3)); const om = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), out = new THREE.Mesh(og, om); out.name = 'field'; out.frustumCulled = false; root.add(out);
  let near = -1; const api = { root, list: L, get near() { return near < 0 ? null : L[near]; }, held: [],
    /* which one he stands before, board metres; -1 = nobody there */
    at(x) { near = -1; if (x === null) return null; let d = .62; L.forEach((q, i) => { if (!q.has || !q.key || api.held.includes(q.id)) return; const e = Math.abs(q.x - x) + (q.y < 1 ? .12 : 0); if (e < d) { d = e; near = i; } }); return api.near; },
    find(id) { const q = L.find(o => o.id === id); if (q) q.has = true; },
    tick(dt, t) { L.forEach((q, i) => { q.g.visible = q.has && !api.held.includes(q.id); const w = i === near ? 1 : 0; q.z += (w - q.z) * (1 - Math.exp(-9 * dt)); q.g.position.z = .2 * q.z; q.g.rotation.z = .05 * q.z * Math.sin(t * 3.4); }); },
    dispose() { og.dispose(); om.dispose(); for (const q of L) q.g.traverse(o => o.isMesh && o.geometry.dispose()); } }; return api; }
const PI2 = Math.PI / 2;
