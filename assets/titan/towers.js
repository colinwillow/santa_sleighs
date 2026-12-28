// THE WATER TOWERS: a place to get one's breath back. Milk and rockets lie up there. He does not like it: after a moment he sees whoever stands there, comes, and knocks it over; it tips slowly, then not slowly at all.
import * as T from 'three';
import { make } from '../kit.js';
import { SET } from './model.js';
import { REST } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export async function towers(S, L, g, Z, tell) {
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide }), decks = [], a = V(), b = V(), e = V(), ax = V(), q = new T.Quaternion();
  for (const t of L.towers) { const m = new T.Mesh(new T.CylinderGeometry(t.deck, t.deck, .3, 18).translate(0, t.top - .15, 0), mat); m.visible = false; m.name = 'deck'; m.userData.tower = t; m.userData.noShadow = 1; t.g.add(m); decks.push(m); t.stash = await make(SET, 'stash'); t.stash.root.position.set(4.3, t.top, 1.2); t.stash.root.rotation.y = -1.1; t.g.add(t.stash.root); t.full = 1; t.solid = { x: t.x, z: t.z, r: t.r + .1, y0: t.top - 1, y1: t.top + 6 }; t.g.updateMatrixWorld(true); }
  const W = { decks, solids: L.towers.map(t => t.solid),
    topple(t, dx, dz) { if (t.state !== 'up') return; const l = Math.hypot(dx, dz) || 1; t.state = 'fall'; t.dir = V(dx / l, 0, dz / l); t.a = 0; t.w = .06; t.said = 0; W.solids = L.towers.filter(x => x.state === 'up').map(x => x.solid); tell.hit(t); },
    // he stands there again when the next giant comes
    again() { for (const t of L.towers) { t.state = 'up'; t.a = 0; t.g.position.set(t.x, 0, t.z); t.g.quaternion.identity(); t.g.updateMatrixWorld(true); t.full = 1; t.stash.root.visible = true; } W.solids = L.towers.map(t => t.solid); },
    step(dt) { for (const t of L.towers) { if (t.state === 'up') { t.full = Math.min(1, t.full + dt / REST.again); t.stash.root.visible = t.full >= 1; const near = (p, r, top) => Math.hypot(p.x - t.x, p.z - t.z) < r && p.y < t.top + top; if (g.state === 'blow' && g.kind !== 'toss') { const N = g.side > 0 ? 'L' : 'R'; if (near(g.fist[N], 8.5, 8)) W.topple(t, g.fistV[N].x, g.fistV[N].z); } else if (Math.hypot(g.pos.x - t.x, g.pos.z - t.z) < 11) W.topple(t, t.x - g.pos.x, t.z - g.pos.z); }
        else if (t.state === 'fall') { t.w += (REST.push + REST.weight * Math.sin(t.a)) * dt; t.a += t.w * dt; if (t.a > .25 + t.said * .3) { t.said++; tell.creak(t); } const down = 1.46; if (t.a >= down) { t.a = down; t.state = 'down'; b.set(t.x, 0, t.z).addScaledVector(t.dir, 3.4 + t.top); tell.crash(t, b); } ax.set(t.dir.z, 0, -t.dir.x); t.g.quaternion.setFromAxisAngle(ax, t.a); a.copy(t.dir).multiplyScalar(3.4); t.g.position.set(t.x, 0, t.z).add(a).sub(e.copy(a).applyQuaternion(t.g.quaternion)); t.g.updateMatrixWorld(true); } } } };
  return W;
}
