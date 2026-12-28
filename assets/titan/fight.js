// THE FIGHT ITSELF: what shines, what it can take, what comes off. All of its state is F, in one place, so that a second player would see the same.
import * as T from 'three';
import { SIDE } from './model.js';
import { TOUGH } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, rnd = (a, b) => a + Math.random() * (b - a), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// which tin hides behind which limb
const TIN = { trunk: ['coatL', 'coatR', 'coatB', 'skF', 'skB', 'skL', 'skR'], head: ['hairL', 'hairR'] }; for (const N of SIDE) Object.assign(TIN, { ['arm' + N]: ['slv' + N, 'pad' + N], ['fore' + N]: ['cuff' + N], ['thigh' + N]: ['trs' + N, 'sk' + N], ['shin' + N]: ['boot' + N] });
export function fight(S, g, L, Z) {
  const P = g.parts, F = { round: 1, phase: 'fight', t: 0, hp: { L: TOUGH.gear, R: TOUGH.gear, KL: TOUGH.knee, KR: TOUGH.knee }, on: new Set(['L', 'R']), tin: {}, gone: new Set(), loose: [], events: [], flash: 0, bridge: null }, a = V(), b = V(), q = new T.Quaternion(), box = new T.Box3(), one = new T.Box3();
  const spots = {}; for (const n of ['L', 'R', 'KL', 'KR']) spots[n] = { n, p: g.gear[n] ||= V(), r: n[0] === 'K' ? 3.4 : 3.9, face: V(), part: P[n[0] === 'K' ? 'glowK' + n[1] : 'glow' + n] };
  const list = []; g.targets = () => { list.length = 0; if (F.phase === 'fight') for (const n of F.on) list.push(spots[n]); return list; };
  for (const n in spots) { g.glow[n] = F.on.has(n) ? 1 : 0; }
  // the middle of a piece, seen from its own joint
  const middle = p => { box.makeEmpty(); for (const m of p.children) if (m.geometry?.attributes.position && m.geometry.attributes.normal) { m.geometry.computeBoundingBox(); one.copy(m.geometry.boundingBox); if (isFinite(one.min.x)) box.union(one); } return box.isEmpty() ? V() : box.getCenter(V()); }, mids = {}, mid = n => mids[n] ||= middle(P[n]);
  // a piece comes off and is a thing of its own from then on
  function drop(n, v, spin = 1) { if (F.gone.has(n)) return; F.gone.add(n); const p = P[n], lc = mid(n).clone(), c = p.localToWorld(lc.clone()); S.scene.attach(p); F.loose.push({ p, lc: lc.multiplyScalar(p.scale.x), c, v: v.clone(), ax: V(rnd(-1, 1), rnd(-.4, .4), rnd(-1, 1)).normalize(), w: rnd(1.4, 3.4) * spin, q: p.quaternion.clone(), r: 1.6, down: 0, t: 0 }); F.events.push(['off', n, c]); }
  F.drop = drop; F.mid = mid;
  // where one hits tin, that tin loosens
  F.hitTin = (cap, hurt, at) => { let best = null, far = 1e9; for (const n of TIN[cap] || []) if (!F.gone.has(n)) { const d = P[n].localToWorld(a.copy(mid(n))).distanceTo(at); if (d < far) { far = d; best = n; } } if (!best) return; F.tin[best] = (F.tin[best] ?? TOUGH.plate) - hurt; if (F.tin[best] <= 0) { P[best].localToWorld(a.copy(mid(best))); b.subVectors(a, g.pos).setY(0).normalize().multiplyScalar(rnd(9, 15)); b.y = rnd(7, 14); drop(best, b); } };
  F.hitGlow = (t, hurt, at) => { if (F.phase !== 'fight' || !F.on.has(t.n)) return; F.hp[t.n] -= hurt; F.flash = Math.min(1, F.flash + hurt * .06); F.at = t.n; if (F.hp[t.n] <= 0) { F.on.delete(t.n); g.glow[t.n] = 0; F.events.push(['broke', t.n, t.p.clone()]); F.phase = t.n[0] === 'K' ? 'kneel' : 'sag'; F.t = 0; F.side = t.n.slice(-1); g.calm(2.5); g.hold = true; } };
  // a blow against him: he is heavy, but he feels it
  F.shove = (at, k) => { const s = g.local(at, a).x > 0 ? 1 : -1; g.sp.twist[1] -= s * 1.5 * k; g.sp.roll[1] += s * 1.1 * k; g.sp.pitch[1] -= .7 * k; g.sp.bob[1] -= .5 * k; };
  const down = V(); let k = 0;
  g.bend = (want, pole, rate, local) => { if (k <= 0 || !F.side) return; const N = F.side, s = N === 'L' ? 1 : -1; if (F.phase === 'sag' || F.last === 'sag') { const c = g.caps.find(x => x.n === 'arm' + N); if (!c) return; local(c.a, down); down.x += s * 1.20; down.y -= .80; down.z += .62; down.y = Math.max(.6, down.y); want[N].lerp(down, k); pole[N].set(s * .2, 1, -.2); rate[N] = 7; } };
  g.pose = (o, dt) => { k = clamp(k + dt * (F.phase === 'fight' ? -1.1 : 1.6), 0, 1); const s = F.side === 'L' ? 1 : -1, e = sm(0, 1, k); if (!e) return; if (F.last === 'sag') { o.ro += -s * .30 * e; o.pi += .16 * e; o.drop += .26 * e; o.sway += s * .10 * e; o.tw = o.tw * (1 - e) + s * .25 * e; o.look = 1 - .25 * e; o.jaw = Math.max(o.jaw, .5 * e); } else if (F.last === 'kneel') { o.drop += .62 * e; o.pi += .30 * e; o.ro += -s * .14 * e; o.sway += s * .16 * e; o.jaw = Math.max(o.jaw, .6 * e); } };
  F.step = dt => { F.t += dt; if (F.phase !== 'fight') F.last = F.phase; F.flash = Math.max(0, F.flash - dt * 4); for (const n in spots) { const t = spots[n]; t.face.set(0, 0, 1).transformDirection(t.part.matrixWorld); if (F.on.has(n)) g.glow[n] = 1 + (F.at === n ? F.flash * .22 : 0); }
    if ((F.phase === 'sag' || F.phase === 'kneel') && F.t > (F.wait ?? 6.5)) { F.phase = 'fight'; g.hold = false; g.calm(1.2); if (!F.on.size) { F.next?.(); } F.events.push(['up']); }
    for (let i = F.loose.length - 1; i >= 0; i--) { const o = F.loose[i]; if (o.down > 1) continue; o.t += dt; o.v.y -= 17 * dt; o.c.addScaledVector(o.v, dt); o.q.premultiply(q.setFromAxisAngle(o.ax, o.w * dt)); if (o.c.y < o.r) { o.c.y = o.r; F.events.push(['fell', o.c.clone(), -o.v.y]); if (o.down++ < 1 && o.v.y < -8) { o.v.y *= -.28; o.v.x *= .5; o.v.z *= .5; o.w *= .6; } else { o.down = 2; o.v.set(0, 0, 0); } } o.p.quaternion.copy(o.q); o.p.position.copy(o.c).sub(a.copy(o.lc).applyQuaternion(o.q)); } };
  // until the later rounds are there: everything lights up again
  F.next = () => { F.round++; const set = F.round % 2 ? ['L', 'R'] : ['KL', 'KR']; for (const n of set) { F.on.add(n); F.hp[n] = n[0] === 'K' ? TOUGH.knee : TOUGH.gear; } g.tempo = Math.min(1.5, 1 + (F.round - 1) * .16); };
  return F;
}
