// A present has come, and the house shows it to the whole street without a word: the dark windows go warm one after another, the door first, the bulbs run on along the wire, the chimney begins to smoke, and somebody small comes up behind a curtain.
//   import { asleep, given } from '../houses/given.js';
//   asleep(A)               once after make('houses/…'): the house lies dark. Use the normal id, not the one ending in _night; far away (_far) works too
//   given(A)                plays by itself inside A.step(); gives back how many seconds it takes. A.given is true from then on
//   given(A) on a house that never slept: it stays lit; the bulbs run once along the wire, the chimney puffs, and the small one comes to the curtain
//   given(A, { now: true }) already so, nothing is played (coming back to a street)
//   dim(A, k)               every frame after A.step(): how much of its light it still has, 1 = all, 0 = dark. First the bulbs go, then window by window, the door last; at the edge it flickers (lured.js)
// Nothing new is drawn: only the colours of what glows are changed, and only at the moment they change.
import * as T from 'three';
import { PLATE } from './parts.js';
const DK = PLATE.dark, ROOMS = Object.entries(PLATE).filter(([n]) => /^(lamp|pots|gifts|attic|shelves|door)/.test(n)).map(p => p[1]), clamp = x => Math.min(1, Math.max(0, x));
const SMOKE = /^smoke2?$/, FLICK = .34;
// everything that glows, with the moment it comes on
function collect(A) {
  const H = A.house || {}, inv = new T.Matrix4(), M = new T.Matrix4(), v = new T.Vector3(), q = new T.Vector3(); A.root.updateMatrixWorld(true); inv.copy(A.root.matrixWorld).invert();
  const door = A.parts.door ? new T.Vector3().setFromMatrixPosition(M.multiplyMatrices(inv, A.parts.door.matrixWorld)) : new T.Vector3(...(A.spots.door?.at || [0, 1, 3]));
  const panes = (H.panes || []).map(p => ({ ...p, c: new T.Vector3(...(H.bend ? H.bend(p.at) : p.at)), si: Math.sin(p.ry), co: Math.cos(p.ry) })).sort((a, b) => a.c.distanceTo(door) - b.c.distanceTo(door)), gap = Math.min(.34, 1.9 / Math.max(1, panes.length)); panes.forEach((p, i) => { p.t = .55 + i * gap; const twin = panes.slice(0, i).find(o => o.ry !== p.ry && o.c.distanceTo(p.c) < 3.2); if (twin) p.t = twin.t; });
  const end = .55 + panes.length * gap, x0 = Math.min(-1, ...A.solids.map(s => s.x0 ?? s.x - (s.hx ?? s.r ?? 0))), x1 = Math.max(1, ...A.solids.map(s => s.x1 ?? s.x + (s.hx ?? s.r ?? 0)));
  // which window it belongs to; the door and what hangs round it comes first; all the rest runs along the house
  const when = p => { let best = 1, own = 0; for (const w of panes) { q.copy(p).sub(w.c); const x = q.x * w.co - q.z * w.si, z = q.x * w.si + q.z * w.co; const far = z > .3 ? 9 : Math.max(Math.abs(x) / w.w, Math.abs(q.y) / w.h, -z / w.d); if (far < best) { best = far; own = w.t; } } if (own) return own; if (Math.hypot(p.x - door.x, p.z - door.z) < 1.5 && Math.abs(p.y - door.y - 1.2) < 1.7) return .12; return end + .2 + Math.round(clamp((p.x - x0) / (x1 - x0)) * 9) / 9 * 1.1; };
  const groups = new Map(), put = (t, k, x) => { const g = groups.get(t) || groups.set(t, { t, on: true, m: new Map() }).get(t); (g.m.get(k) || g.m.set(k, []).get(k)).push(x); };
  for (const n in A.parts) if (!SMOKE.test(n) && !/^(dead\d+|small.*)$/.test(n)) for (const o of A.parts[n].children) {
    const g = o.geometry, K = g?.attributes.aK, L = g?.attributes.aC; M.multiplyMatrices(inv, o.matrixWorld);
    if (K) { const c = g.attributes.color, u = g.attributes.uv, P = g.attributes.position; if (c.array instanceof Float32Array) continue; const mid = new T.Vector3(), at = new T.Vector3();
      // a triangle belongs together
      for (let i = 0; i < K.count; i += 3) { if (!K.array[i * 4 + 1]) continue; mid.set(0, 0, 0); let ux = 0, uy = 0; for (let j = 0; j < 3; j++) { mid.add(at.fromBufferAttribute(P, i + j)); ux += u.getX(i + j) * 2048 / 3; uy += u.getY(i + j) * 2048 / 3; } const t = when(mid.divideScalar(3).applyMatrix4(M)), r = K.array[i * 4] === 100 && ROOMS.find(p => ux >= p[0] && ux <= p[0] + p[2] && uy >= p[1] && uy <= p[1] + p[3]);
        for (let j = i; j < i + 3; j++) { const x = u.getX(j), y = u.getY(j), e = K.array[j * 4 + 1], C = c.array, a = C[j * 4], b = C[j * 4 + 1], d = C[j * 4 + 2], own = !r && (K.array[j * 4] === 100 || n === 'lights' || t > end); let D;
          if (r) D = [235, 255, 250]; else if (e < 10 || own) D = [a * .5, b * .58, d * .66]; else D = [a * .12, b * .3, d * .22 + b * .14];
          put(t, g, [j, [a, b, d, e, x, y, K.array[j * 4]], [...D, own ? 0 : e, r ? (DK[0] + (x * 2048 - r[0]) / r[2] * DK[2]) / 2048 : x, r ? (DK[1] + (y * 2048 - r[1]) / r[3] * DK[3]) / 2048 : y, r ? 120 : K.array[j * 4]]]); } } }
    else if (L && n === 'lights') { const a = g.attributes.aA; for (let i = 0; i < L.count; i++) if (L.array[i * 4] > 200) { const C = L.array, k = [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]]; put(when(v.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(M)), g, [i, k, [k[0] * .36, k[1] * .4, k[2] * .45]]); } }
  }
  const list = [...groups.values()].sort((a, b) => a.t - b.t), lights = A.lights.map(l => ({ l, color: l.color, t: when(v.set(...l.at)), k: 1 }));
  const dead = Object.keys(A.parts).filter(n => /^dead\d+$/.test(n)).map(n => { const o = A.parts[n].children.find(o => o.geometry?.attributes.aK); return { g: A.parts[n], t: o ? when(v.fromBufferAttribute(o.geometry.attributes.position, 0).applyMatrix4(M.multiplyMatrices(inv, A.parts[n].parent.matrixWorld).multiply(new T.Matrix4().compose(A.parts[n].position, A.parts[n].quaternion, new T.Vector3(1, 1, 1))))) : .12 }; });
  return { list, lights, dead, end, lamps: H.lamps, total: Math.max(end + 1.6, 4) };
}
function paint(g, on) { if (g.on === on) return; g.on = on; for (const [G, l] of g.m) { const K = G.attributes.aK, c = G.attributes.color || G.attributes.aC, u = G.attributes.uv; for (const [i, lit, dark] of l) { const s = on ? lit : dark; c.array[i * 4] = s[0]; c.array[i * 4 + 1] = s[1]; c.array[i * 4 + 2] = s[2]; if (K) { K.array[i * 4] = s[6]; K.array[i * 4 + 1] = s[3]; u.setXY(i, s[4], s[5]); } } c.needsUpdate = true; if (K) K.needsUpdate = u.needsUpdate = true; } }
const lamp = (l, k) => { if (l.k !== k) { l.k = k; l.l.color = l.color.map(c => c * k); } };
const folk = A => Object.keys(A.parts).filter(n => /^(curtain\d+M|spark2?)$/.test(n)).map(n => A.parts[n]);
export function asleep(A) { return !A.given && prepare(A, true); }
function prepare(A, dark) {
  if (A.sleeps || !A.house?.lit || /^black/.test(A.item.id)) return false; const D = A.sleeps = collect(A), step = A.step, act = A.act; D.t = -1; D.awake = !dark; if (D.awake) for (const g of D.list) g.t -= D.end; if (D.awake) { D.end = 0; D.total = 2.5; }
  const lampsOff = v => { if (D.lamps) D.lamps.F.value = v; }, bye = () => { for (const g of folk(A)) g.visible = false; };
  if (dark) { for (const g of D.list) paint(g, false); for (const l of D.lights) lamp(l, 0); lampsOff((D.lamps?.far || 0) + 2); for (const d of D.dead) d.g.scale.setScalar(1); bye(); for (const n of ['smoke', 'smoke2']) if (A.parts[n]) A.parts[n].visible = false; }
  // a house without power cannot lose it
  A.act = function (n, on) { if (D.t < D.total && n === 'fail') return; return act.call(A, n, on); };
  const small = A.parts.small, home = small?.position.y;
  A.step = (dt, t) => {
    step(dt, t); if (D.t < 0) { if (dark) bye(); return; } D.t += dt; const now = D.t;
    if (!dark) { if (now < 4) { for (const g of D.list) if (g.t > 0) paint(g, now < g.t || now > g.t + .3); if (D.lamps) D.lamps.F.value = Math.max(0, (D.lamps.far + 1.5) * (1 - Math.abs(now - .8) / .8)); const m = Math.max(0, Math.sin(clamp((now - .6) / 2.6) * Math.PI)); for (const n of ['smoke', 'smoke2']) if (A.parts[n]) A.parts[n].scale.multiplyScalar(1 + .55 * m); } }
    else if (now < D.total + 1) {
      const T0 = Math.floor(now * 17), up = q => now < q ? 0 : now > q + FLICK ? 1 : +((Math.sin(q * 91.7 + T0 * 12.9) * 43758.5 % 1 + 1) % 1 < .3 + (now - q) / FLICK * .6);
      for (const g of D.list) paint(g, !!up(g.t)); for (const l of D.lights) lamp(l, up(l.t)); for (const d of D.dead) d.g.scale.setScalar(up(d.t) ? 1e-4 : 1);
      if (D.lamps) D.lamps.F.value = now >= D.total ? 0 : (D.lamps.far + 1.5) * (1 - clamp((now - D.end - .2) / 1.4)); if (now < D.end) bye();
    }
    // the smoke begins thin and grows
    const s = clamp((now - D.end - .5) / 2.2); if (dark && A.parts.smoke) { const on = s > 0; for (const n of ['smoke', 'smoke2']) { const g = A.parts[n]; if (!g) continue; g.visible = on; if (s < 1) { const k = Math.max(.001, s * (2 - s)); g.scale.multiplyScalar(k); if (n === 'smoke2') g.position.lerp(A.parts.smoke.position, 1 - k); } } }
    // comes up, looks left and right, hops because it cannot help it, goes; and looks once more every now and then
    if (small) { const c0 = now - D.end - .9, c = c0 < 10 ? c0 : (c0 - 10) % 21 - 11, sm = x => { x = clamp(x); return x * x * (3 - 2 * x); }, u = sm(c / .5) * (1 - sm((c - 7.5) / .4)), hop = c > 3.2 && c < 5.2 ? Math.abs(Math.sin((c - 3.2) * 1.5 * Math.PI)) * .07 : 0; small.scale.setScalar(u > .001 ? 1 : 1e-4); small.position.y = home - .75 * (1 - u) + hop; small.rotation.y = .5 * Math.sin(clamp((c - 1) / 2) * 6.283); small.rotation.z = Math.sin(c * 2.1) * .05; }
  };
  return true;
}
export function given(A, { now = false } = {}) {
  if (A.given) return 0; if (!A.sleeps && !prepare(A, false)) return 0; const D = A.sleeps; A.given = true; D.t = now ? D.total + 60 : 0;
  if (now) { for (const g of D.list) paint(g, true); for (const l of D.lights) lamp(l, 1); if (D.lamps) D.lamps.F.value = 0; for (const d of D.dead) d.g.scale.setScalar(1e-4); } return now ? 0 : D.total;
}
export function dim(A, k, t = 0) {
  const D = A.sleeps; if (!D || D.t < D.total + 1 || (k >= 1 && !D.low)) return; D.low = k < 1; const n = D.list.length, edge = k > 0 && k < 1 && (Math.sin(Math.floor(t * 6) * 78.2) * 43758.5 % 1 + 1) % 1 < .5 ? .5 / n : 0;
  D.list.forEach((g, i) => paint(g, (i + .5) / n < k + edge)); for (const l of D.lights) lamp(l, k >= 1 || l.t / D.total < k ? 1 : 0); for (const d of D.dead) d.g.scale.setScalar(k > .12 ? 1e-4 : 1); if (D.lamps) D.lamps.F.value = (D.lamps.far + 1.5) * clamp((1 - k) / .45);
  for (const m of ['smoke', 'smoke2']) if (A.parts[m] && k < .2) A.parts[m].visible = false; if (k < .4) for (const g of folk(A)) g.visible = false; if (A.parts.small && k < .4) A.parts.small.scale.setScalar(1e-4);
}
