// AFTER THE TAKE-OFF: he flies himself, over the roofs. Straight ahead, beyond the last house of the road, lies a street without a single light. When he comes near it, or after a while by itself, the sleigh coughs and sinks into it;
// the snow it blows up covers the picture, and behind that the delivery round is loaded (street.html?deliver=1&night=1&arrive=1; here.js is what stands there then).
// const A = away(S, SL, H); A.step(dt) once a frame     A.info()
import * as T from 'three';
import { materials } from '../../pieces/corner/look.js';
import { Build } from '../../pieces/corner/build.js';
import { cloud } from './cloud.js';
// own, least: seconds at most and at least that he flies himself; near: how close to the dark street it takes him; down: where it wants to come down; coughs: seconds after the first
const GO = { own: 20, least: 11, near: [16, -90], down: [0, -118], z0: -118, coughs: [0, 1.1, 2.0, 2.8], low: 3.6, most: 13 };
// dark houses on both sides of a road, plain: they are only ever seen from the air
function street() { const F = new Build(), R = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, y = 0; F.push(0, 0, 0); F.quad([-15, .05, -91], [15, .05, -91], [15, .05, -160], [-15, .05, -160], { c: 0x9fb8a6, ink: 0 }); F.quad([-2.7, .09, -91], [2.7, .09, -91], [2.7, .09, -160], [-2.7, .09, -160], { c: 0x35493f, ink: 0 }); for (const x of [-1.1, 1.1]) F.quad([x - .3, .13, -91], [x + .3, .13, -91], [x + .3, .13, -160], [x - .3, .13, -160], { c: 0xa9bfae, ink: 0 }); F.pop();
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, x = s * (9.2 + R(i) * 1.6), z = -97 - Math.floor(i / 2) * 9.4 - R(i + 9) * 1.5, h = 3 + R(i + 5) * 1.6, w = 3.5 + R(i + 3) * .5, d = 3.3, e = h + 2.2 + R(i + 7), o = .5, n = { t: 'siding', c: [0x6f7566, 0x667066, 0x5c6b5e, 0x6d6656][i % 4], ink: .02 }, r = { c: 0xffffff, t: 'roof', ink: .02 }, dark = { c: 0x1b2f2a, ink: .03 };
    F.push(x, y, z); F.box(-w, w, 0, h, -d, d, n); for (const k of [-1, 1]) { F.poly([[-w, h, k * d], [w, h, k * d], [0, e, k * d]], n); F.box(-1.6, -.4, h * .35, h * .75, k * d - .04, k * d + .04, dark); F.box(.6, 1.7, h * .35, h * .75, k * d - .04, k * d + .04, dark); F.box(-s * w - .04, -s * w + .04, h * .35, h * .75, k * 1.6 - .7, k * 1.6 + .7, dark); }
    F.quad([-w - o, h - .3, d + o], [0, e, d + o], [0, e, -d - o], [-w - o, h - .3, -d - o], r); F.quad([0, e, d + o], [w + o, h - .3, d + o], [w + o, h - .3, -d - o], [0, e, -d - o], r); if (i % 3 === 0) F.box(w * .3, w * .3 + .8, h + .6, e + .7, -.4, .4, { c: 0x5d3a32, t: 'brick', ink: .02 }); F.pop(); }
  const g = new T.Group(); g.add(...F.meshes(materials())); g.traverse(m => { m.userData.noShadow = true; m.frustumCulled = false; }); return g; }
export function away(S, SL, H) {
  const g = street(), { J, W, A, nap } = SL; g.visible = false; S.scene.add(g); W.range.z0 = GO.z0; let own = 0, fall = -1, C = null, n = 0, kick = 0, gone = false; const q = new URLSearchParams(location.search);
  // what the next page needs is fetched while he flies
  const ahead = async () => { try { const { STARTS } = await import('../../pieces/corner/title/starts.js'); for (const k of ['deliver', 'night']) for (const d in STARTS[k] || {}) for (const f in STARTS[k][d]) await fetch(new URL(`../../${d}/${f}`, import.meta.url)).then(r => r.arrayBuffer()).catch(() => {}); } catch (e) { return; } }; let asked = false;
  const next = () => { if (gone) return; gone = true; if (q.has('shot')) return; for (const k of ['opening', 'title', 'sleigh']) q.delete(k); for (const k of ['deliver', 'night', 'arrive']) q.set(k, 1); location.replace(location.pathname + '?' + q); };
  return { g, info: () => ({ own: +own.toFixed(1), fall: +fall.toFixed(1), gone, covered: !!C }), step(dt) { const up = J.state === 'up' || J.state === 'air' || J.state === 'land'; g.visible = up; if (!up) return; if (!asked) { asked = true; ahead(); } if (J.state !== 'air') return;
    if (fall < 0) { own += dt; if (own > GO.own || own > GO.least && J.pos.z < GO.near[1] && Math.abs(J.pos.x) < GO.near[0]) { fall = 0; } else return; }
    // it coughs, drops a little every time, catches itself, and comes down in the road
    fall += dt; const dx = GO.down[0] - J.pos.x, dz = GO.down[1] - J.pos.z, l = Math.hypot(dx, dz) || 1, far = l > 34; while (n < GO.coughs.length && fall >= GO.coughs[n]) { n++; kick = 1; SL.snd.go('cough', .9, 1.1 - n * .1); SL.snd.go('clang', .35, .8); A.act('lamp', n % 2); for (const s of [1, -1]) nap.puff(s * .75, 1.5, -2.2, 6, 'smoke'); }
    kick = Math.max(0, kick - dt * 1.6); J.pitch += Math.sin(fall * 43) * .012 * kick; J.bank += Math.sin(fall * 37) * .014 * kick; if (n >= GO.coughs.length && Math.random() < dt * 9) nap.puff((Math.random() - .5) * 1.6, 1.4, -2.2, 1, 'smoke');
    const v = Math.min(GO.most, 3 + l * .55), y = Math.min(J.pos.y, Math.max(.5, l * .28)); J.auto = { x: dx / l * v, z: dz / l * v, y: Math.max(-6.5, (far ? Math.max(9, y) - J.pos.y : y - J.pos.y) * 1.3) - kick * 2.2, yaw: l > 30 ? Math.atan2(dx, dz) : Math.PI };
    if (!C && (J.pos.y < GO.low && l < 34 || fall > 16)) { C = cloud(); SL.snd.go('snow', 1, .7); SL.snd.go('thud', .9, .7); C.full.then(next); } } };
}
