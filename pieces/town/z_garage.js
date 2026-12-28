// ZONE: his garage. Who lives there: he does, with his machines (assets/garage, HOME's). Its door to the street is the gate, and the gate stays up once he is dressed.
// awake: the room as it is. Dozing: its machines stand still, and what one sees through the gate is a light picture of the room (peek.js), made anew each time he has walked out.
import * as T from 'three';
import { peek, drop, see } from './peek.js';
import { front } from './front.js';
import { THROUGH } from './through.js';
import { BOX, ROOMW as R, GATE, GX, GZ } from './plan.js';
const TAN = [[-.5, .4], [-1.5, 1.8], [-4, 2.4], [-9, 2.8], [-18, 3.4]], eyes = l => l.flatMap(([z, k]) => [-3, -1.4, 0, 1.4, 3].flatMap(x => [.9, 2.7].map(y => [GX + x * k, y, GZ + z])));
const RINGS = [{ eyes: eyes(TAN), near: GZ - 1.5, px: .009 }, { eyes: eyes([[-5, 3.4], [-8, 2.6], [-13, 3.2], [-20, 3.6]]), near: GZ - 8, px: .008 }, /* from the neighbours' yards, slanting in, one from the east and one from the west: only the strip of the room one sees from there */ ...[1, -1].map(s => ({ eyes: [[-2.5, 9, 19], [-5, 8, 21], [-8.5, 7.5, 23], [-13, 9.5, 26]].flatMap(([z, a, b]) => [0, .25, .5, .75, 1].flatMap(k => [.9, 2.7].map(y => [GX + s * (a + (b - a) * k), y, GZ + z]))), near: GZ - 11, px: .008 }))], AWAY = 9, SLANT = 3, YARD = 11;
const view = new T.Matrix4(), hull = new T.Frustum(), hole = new T.Box3(new T.Vector3(GATE.x0, 0, GZ - .2), new T.Vector3(GATE.x1, GATE.y1, GZ + .1)), near = hole.clone().expandByScalar(.35);
export function garage(S, r, cam, H, G, rest, shade) {
  const { A, K, Q } = G, P = H.P, SL = S.scene.children.find(o => o.name === 'sleigh'), roots = [A.root, K.root, SL].filter(Boolean), F = front(S), size = new Map(), pics = []; S.scene.add(F); for (const o of roots) o.traverse(m => size.set(m, m.scale.clone()));
  const prep = () => { const back = []; for (const n in A.parts) { const p = A.parts[n]; back.push([p, p.visible]); p.visible = n !== 'shell'; } for (const [m, s] of size) if (m.scale.x < 1e-3 && s.x > 1e-3) { const was = m.scale.clone(); back.push([m, null, was]); m.scale.copy(s); } return () => { for (const [m, v, s] of back) s ? m.scale.copy(s) : m.visible = v; }; };
  let mode = 'full', run = G.step, z; G.step = dt => { if (!z || z.state === 2 || z.state < 0) run(dt); };
  const show = k => { if (k === mode) return; mode = k; for (const o of roots) k === 'full' ? S.scene.add(o) : S.scene.remove(o); pics.forEach((p, i) => { if (p) p.visible = k === i; }); };
  const inn = (p, m = 0) => p.x > R.x0 - m && p.x < R.x1 + m && p.z > R.z0 - m && p.z < R.z1 + m;
  // from inside, through the open gate: is this ball of the street in sight from where the camera is? Generous by what the camera can move until it is asked again
  // wide pictures only: they hold half the street besides, an upright one stays as it is
  const slant = (x, far) => { const a = Math.abs(x), i = x > 0 ? 2 : 3, on = mode === i; return cam.aspect > 1 && a > Math.max(8.5, far * .8) - (on ? .5 : 0) && Math.hypot(x, far) > YARD - (on ? .5 : 0) ? i : 0; };
  /* beyond: just outside one of its walls, and nothing but the room before the lens */ let deep = false, away = false, beyond = false; const seen = (x, y, c, d) => { const p = cam.position, k = Math.min(1, Math.max(0, (GZ - p.z) / Math.min(-.01, c - p.z))), px = p.x + (x - p.x) * k, py = p.y + (y - p.y) * k, q = d * k + .55; return px > GATE.x0 - q && px < GATE.x1 + q && py < GATE.y1 + q; };
  S.behind = t => (deep || beyond) && !(t.b ? seen((t.b[0] + t.b[1]) / 2, 1.5, (t.b[2] + t.b[3]) / 2, (t.r || 1) + 1.5) : seen(t.X, 1.5, t.Z, (t.r || 1) + 1.5)); S.seen = (x, z, d) => !deep || !away && seen(x, 1.5, z, d);
  // looking away from the gate, nothing at all of the street is drawn: what stood here before the zones came, and by S.shut what the street has laid since
  const own = new Set(Object.values(G.PK?.papers || {}).map(p => p.root)), street = S.scene.children.filter(o => o.isGroup && !roots.includes(o) && o !== H.B.root && o !== H.B.kit?.one?.hat /* his hat is his, not the street's */ && o !== G.SK?.root && o !== F && !o.isLight && !/* his list, the calendar, the photo: they hang in here */own.has(o)); let gone = false;
  // the picture of the room: the first one as soon as the gate is up (the camera may be out there before he is), a new one each time he has walked out
  let taken = false; const photo = async () => { taken = true; const l = []; for (const ring of RINGS) l.push(await peek(roots, GATE, ring, rest, prep)); pics.forEach(drop); pics.length = 0; for (const p of l) { p.visible = false; p.name = 'garage_dozing'; p.userData.tris = 0; p.traverse(m => { if (m.geometry) p.userData.tris += (m.geometry.index?.count || m.geometry.attributes.position.count) / 3; }); S.scene.add(p); pics.push(p); } mode = 'new'; };
  // every piece of the street beside the opening, hidden by the wall, is left out as long as the camera is in the room
  const ball = new T.Sphere(), at = new T.Vector3(1e3, 0, 0), masked = new Set(), bare = () => { for (const m of masked) m.layers.mask = 1; masked.clear(); at.x = 1e3; shade(); };
  const cull = () => { if (at.distanceTo(cam.position) < .3) return; at.copy(cam.position); const one = m => { const b = m.isMesh && m.frustumCulled && m.geometry.boundingSphere; if (!b || m.layers.mask !== 1 && !masked.has(m)) return; ball.copy(b).applyMatrix4(m.matrixWorld); if (seen(ball.center.x, ball.center.y, ball.center.z, ball.radius)) { if (masked.delete(m)) m.layers.mask = 1; } else { m.layers.mask = 0; masked.add(m); } }; for (const o of street) o.traverse(one); for (const g of PLACE.TN.list) g.root.traverse(one); };
  return z = { id: 'garage', box: BOX.garage, get mode() { return mode; }, pics,
    async doze() { if (Q.gate < .5) return; await photo(); },
    sleep() { if (pics.length) { mode = ''; show('none'); } },
    always() { const c = cam.position, him = inn(P.pos), in1 = inn(c), far = GZ - c.z, side = Math.abs(c.x - GX) - (GATE.x1 - GATE.x0) / 2; deep = in1 && c.z > GZ + .3; beyond = him && !in1 && !!THROUGH.now && c.z > GZ + .3; S.thin = him || in1; S.deep = (in1 || him) && c.z > GZ + (S.deep ? 1.6 : 2.2);
      cam.updateMatrixWorld(); away = deep && !hull.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(hole); S.shut = him && Q.gate < .02 || away;
      if (away !== gone) { gone = away; for (const o of street) { if (away) { o.userData.was = o.visible; o.visible = false; } else o.visible = o.userData.was; } if (!away) shade(); }
      if (deep) { if (!away) cull(); } else if (masked.size) bare(); if (!taken && Q.gate > .95) photo();
      /* he is in the room (or on its sill) and the camera has swung out through a wall, beside it or behind it: the room stays */ const beside = him && side > -.2 && !!H.C.cutAt, held = inn(P.pos, 1) && c.z > GZ - .4 || /* out through the front wall beside the open gate: the picture begins at that wall, so he sees the whole room, not what the gate would show */ beside; G.CU.beside = beside;
      if (z.state >= 1) show(in1 || held || !pics.length ? 'full' : far > .3 && side < far * 7 && hull.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(near) ? Math.hypot(far, Math.max(0, side) * SLANT) > AWAY + (mode > 0 ? -.6 : 0) ? slant(c.x - GX, far) || 1 : 0 : 'none');
      // close to the open gate the room is most of the picture: the yards are the simple ones a little sooner
      if (pics[mode]?.visible) see(pics[mode], cam, GATE); S.plain = mode === 0 ? 4 : 10; F.visible = !S.shut && !in1 && !beside && !(him && c.z > GZ - .3); A.parts.shell.visible &&= him || in1 || held; // the camera swings round faster than the street can put things away: the picture is reckoned with wherever the camera could see it from where he stands
      const f1 = GZ + 1 - P.pos.z + (S.trail || 0), p = pics[mode] || (pics.length && f1 > 0 && Math.abs(P.pos.x - GX) < f1 * 7 ? pics[1] : null); S.heavy.garage = [GX, mode === 'full' ? GZ + 4 : GZ + 1, mode === 'full' ? 5 : 3, mode === 'full' ? 117000 : p ? p.userData.tris + 5500 : 5500, mode === 'full' ? 110 : 10]; } };
}
