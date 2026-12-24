// THE GUN WALL: WEAPONS NICE's own models, hung on the board of the workshop. Every place has its outline in chalk; the gun hangs before it when he has found it and it is not in his hands.
// `found` = Set of ids. Slots in the board's own metres: x to the right, y up from the board's foot, w and h = the room it gets.
import { THREE } from './core.js';
export const SLOTS = [
  { id: 'gatling', key: 'mg', x: 0, y: 1.8, w: 2.0, h: 1.05 }, { id: 'nutcracker', key: 'shotgun', x: -2.15, y: 1.8, w: 1.6, h: 1.0 }, { id: 'organ', key: 'rpg', x: 2.15, y: 1.82, w: 1.6, h: .92 },
  { id: 'advent', key: 'homing', x: -3.75, y: 1.72, w: .85, h: 1.1 }, { id: 'fireplace', key: 'ink', x: 3.75, y: 1.72, w: .9, h: 1.0 },
  { id: 'shotgun', key: 'rifle_auto', x: 2.55, y: .62, w: 1.25, h: .5 }, { id: 'lightstring', key: 'arc', x: -2.45, y: .66, w: 1.05, h: .62 }, { id: 'ornament', key: 'rifle', x: 1.12, y: .62, w: 1.05, h: .62 },
  { id: 'cappistol', key: 'pistol', x: 0, y: .3, w: .4, h: .38, own: 1 }, { id: 'sawcane', x: -.6, y: .84, w: 1.9, h: .4, own: 1 }, { id: 'hookhammer', x: -3.85, y: .6, w: .7, h: .9, up: 1, own: 1 }, { id: 'flail', x: 3.85, y: .6, w: .6, h: .86, up: 1, own: 1 }];
export async function gunwall({ found = null, low = false, rest = null } = {}) { const root = new THREE.Group(); root.name = 'gunwall'; const L = [], ov = [], oc = [], wait = rest || (async () => {}), M = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), chalk = new THREE.Color(0xf3e7cf), dark = new THREE.Color(0x12302c);
  for (const S of SLOTS) { try { const p = await (await import('../../weapons_nice/' + S.id + '/index.js')).make({ quality: 'LOW' }); await wait(); p.tick && p.tick(.016); const F = p.freeze(), g = new THREE.Group(), inn = new THREE.Group(); for (const m of F.still) inn.add(m); if (F.turn && F.turn.length) { const t = new THREE.Group(); t.position.set(...F.at); t.add(...F.turn); inn.add(t); }
    /* the barrel looks along the wall; a hammer hangs head up */
    inn.rotation.y = S.up ? 0 : S.x > .1 ? PI2 : -PI2; const hold = new THREE.Group(); hold.add(inn); hold.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(hold), s = b.getSize(new THREE.Vector3()), k = Math.min(S.w / s.x, S.h / s.y), c = b.getCenter(new THREE.Vector3()); hold.scale.set(k, k, k * .8); hold.position.set(-c.x * k, -c.y * k, -b.min.z * k * .8 + .05); g.add(hold); g.position.set(S.x, S.y, 0); g.updateMatrixWorld(true);
    /* its outline: the whole gun pressed flat twice, once a finger wider in chalk */
    g.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal; if (!N || o.name === 'lit') return; M.copy(o.matrixWorld); for (const [z, w, col] of [[.034, .017, chalk], [.038, 0, dark]]) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); n.fromBufferAttribute(N, i).transformDirection(M); n.z = 0; const q = n.length(); if (q > .2) v.addScaledVector(n, w / q); ov.push(v.x, v.y, z); oc.push(col.r, col.g, col.b); } });
    p.dispose && setTimeout(() => {}, 0); root.add(g); L.push({ ...S, g, z: 0, has: !!S.own || !found || found.has(S.id) }); g.visible = L[L.length - 1].has; } catch (e) { console.warn('[gun wall]', S.id, e); } }
  const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(ov, 3)); og.setAttribute('color', new THREE.Float32BufferAttribute(oc, 3)); const om = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), out = new THREE.Mesh(og, om); out.name = 'field'; out.frustumCulled = false; root.add(out);
  let near = -1; const api = { root, list: L, get near() { return near < 0 ? null : L[near]; }, held: [],
    /* which one he stands before, board metres; -1 = nobody there */
    at(x) { near = -1; if (x === null) return null; let d = .8; L.forEach((q, i) => { if (!q.has || !q.key || api.held.includes(q.id)) return; const e = Math.abs(q.x - x) + (q.y < 1 ? .1 : 0); if (e < d) { d = e; near = i; } }); return api.near; },
    find(id) { const q = L.find(o => o.id === id); if (q) q.has = true; },
    tick(dt, t) { L.forEach((q, i) => { q.g.visible = q.has && !api.held.includes(q.id); const w = i === near ? 1 : 0; q.z += (w - q.z) * (1 - Math.exp(-9 * dt)); q.g.position.z = .2 * q.z; q.g.rotation.z = .05 * q.z * Math.sin(t * 3.4); }); },
    dispose() { og.dispose(); om.dispose(); for (const q of L) q.g.traverse(o => o.isMesh && o.geometry.dispose()); } }; return api; }
const PI2 = Math.PI / 2;
