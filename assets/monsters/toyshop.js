// The toy shop, front and back in one: houses/toyshop_whole in front, monsters/shop behind its bolted door (street.html?toyshop=1).
// Only one of the two is ever drawn. The open door shows a black hole; at the threshold the front goes off and the back comes on. The back's stops are only there while he can get to them.
// joined(S, H, A): A = the front, already standing. Gives { back, inBack(), open(on), ready }: open(1) draws the bolts and lets him through
import { use } from '../use.js';
import * as T from 'three';
import { make, place } from '../kit.js';
import { fight } from './shopfight.js';
import { R as BACK } from './shop.js';
import { R as FRONT } from '../houses/repairs.js';
// where the bolted door is in the front's back wall, and the back's own front door (their own axes), the two floors
const DOOR = { x: 1.5, w: .46, h: 2.05 }, IN = { x: -3.9, w: 1.1 }, FLOOR = { front: .78, back: .09 }, FAR = new T.Vector3(0, -500, 0);
// the music box stands on the counter, looks to where he comes in. A turn of the crank is worth TURN; left alone it runs down again
const BOX = { x: .3, y: .98, z: -1.2, yaw: Math.PI / 2, reach: 1.45 }, TURN = .17, DOWN = .045;
export async function joined(S, H, A, r, cam, q) {
  const P = H.P, B = await make('monsters/shop'), yaw = A.root.rotation.y, c = Math.cos(yaw), n = Math.sin(yaw), dx = DOOR.x - IN.x, dz = FRONT.z0 - BACK.z1, first = S.solids.length;
  place(S, B, A.root.position.x + c * dx + n * dz, A.root.position.z - n * dx + c * dz, yaw, { y: A.root.position.y + FLOOR.front - FLOOR.back });
  const stops = S.solids.splice(first), M = await make('monsters/windbox'), theirs = Object.keys(A.kids).some(k => /music/i.test(k));
  const local = (x, z) => ({ x: A.root.position.x + c * x + n * z, z: A.root.position.z - n * x + c * z }), v = new T.Vector3(); B.him = H; B.root.visible = false;
  // the front's back wall gets a hole where the door is; the back's front wall has one already, but a door and a block behind it stand in there
  const mid = local((FRONT.x0 + FRONT.x1) / 2, FRONT.z0 - .075), wall = S.solids.find(s => s.hx > 2.9 && s.hz < .1 && Math.hypot(s.x - mid.x, s.z - mid.z) < .05), plug = stops.filter(e => { const q = B.root.worldToLocal(v.set(e.x, 0, e.z)); return e.hx < IN.w / 2 + .05 && e.hz < .2 && Math.abs(q.x - IN.x) < .1 && Math.abs(q.z - BACK.z1) < .4; });
  // and the house's own back door, seen from the street, is the same door
  const outer = local(1.47, FRONT.z0 + .01), door = S.solids.filter(s => s.hx < .7 && s.hz < .3 && Math.hypot(s.x - outer.x, s.z - outer.z) < .08 && Math.abs(s.y0 - A.root.position.y - FLOOR.front) < .05);
  const piece = (a, b) => ({ ...wall, ...local((a + b) / 2, FRONT.z0 - .075), hx: (b - a) / 2 }), halves = [piece(FRONT.x0 - .15, DOOR.x - DOOR.w), piece(DOOR.x + DOOR.w, FRONT.x1 + .15)];
  const add = l => { for (const e of l) if (!S.solids.includes(e)) S.solids.push(e); }, drop = l => { for (const e of l) { const i = S.solids.indexOf(e); if (i >= 0) S.solids.splice(i, 1); } };
  let inB = false, free = false, closed = false, opened = 0; const API = { back: B, front: A, inBack: () => inB, open(on = 1) { if (free === !!on) return; free = !!on; act.call(A, 'bolted.open', +free); if (!free) { drop(halves); drop(stops); add([wall, ...door]); } }, stops, plug, door, shut(on) { closed = !!on; const l = plug.slice(1); on ? add(l) : drop(l); B.say('ms_block', 1, on ? .7 : 1.1); } };
  { const q = local(BOX.x, BOX.z); place(S, M, q.x, q.z, yaw + BOX.yaw, { y: A.root.position.y + FLOOR.front + BOX.y }); M.root.visible = false; }
  // winding: every tap on it (or E beside it) is half a turn of the crank. The bolts of the big door follow, one after the other; stop, and they slide home again
  const m = M.box, box = new T.Box3(), hit = new T.Vector3(); let goal = 0, turn = 0, last = 0;
  // as soon as the front brings a music box of its own (houses/musicbox.js) this one is not there, and its door is only watched
  const near = () => !theirs && !inB && A.inside && Math.hypot(P.pos.x - M.root.position.x, P.pos.z - M.root.position.z) < BOX.reach;
  const wind = () => { if (free) { M.say('ms_clink', .5, 1.3); return; } goal = Math.min(1, goal + TURN); turn += Math.PI; P.yaw = Math.atan2(M.root.position.x - P.pos.x, M.root.position.z - P.pos.z); M.say('ms_ratchet', .9, .9 + goal * .5); };
  const play = dt => { const S0 = A.state['bolted.open']; if (theirs) { if (!free && S0.to === 1 && S0.k > .5) free = true; return; } m.turn += (turn - m.turn) * (1 - Math.exp(-9 * dt)); if (!free) { goal = Math.max(0, goal - (goal < 1 ? DOWN : 0) * dt); m.w += (goal - m.w) * (1 - Math.exp(-8 * dt)); const n = [.24, .57, .9].filter(x => m.w > x).length; if (n !== last) { B.say('ms_block', .7, n > last ? 1.25 : .8); last = n; } S0.k = S0.to = m.w * .46; A.acts['bolted.open'].move(S0.k, A.parts, 0); if (m.w > .97) API.open(1); } else m.open = Math.min(1, m.open + dt / 2.2);
    // the crank rocks when he is near enough and it has nothing to do
    if (near() && goal === 0 && !free) m.turn += Math.sin(Math.min(1, (m.t % 3) / .9) * Math.PI * 3) * .012;
    if (M.root.visible && (m.w > .02 || free)) M.hum('ms_tune', free ? .3 : .55, free ? 1 : .72 + m.w * .28); };
  API.box = M; API.wind = wind;
  // a finger on the bolted door: before it is free it only rattles
  const act = A.act; A.act = function (k, on) { if (theirs) return act.call(A, k, on); if (k === 'works.stop') return; if (k === 'bolted.open') { if (!free) B.say('ms_rattle', .5, 1.1); return; } return act.call(A, k, on); };
  const base = A.see, step = A.step, tap = A.tap, roam = A.roam, strike = A.strike; let set = null;
  A.see = (cam, who, rest) => {
    if (who) { v.copy(who).applyMatrix4(API.inv.copy(A.root.matrixWorld).invert()); const was = inB; if (free) inB = inB ? v.z < FRONT.z0 + .12 : v.z < FRONT.z0 - .02 && v.z > FRONT.z0 - .6 && Math.abs(v.x - DOOR.x) < .7 && v.y > .2; if (was !== inB) API.crossed?.(inB); }
    // the one he is not in is told that he is far away, before the other one takes over the camera
    let here; if (inB) { base(cam, FAR, rest); B.root.visible = true; here = B.see(cam, who, rest); A.parts.full.position.y = 9; } else { B.see(cam, FAR, rest); B.root.visible = false; here = base(cam, who, rest); } A.root.visible = !inB; M.root.visible = !theirs && !!A.inside && !inB; if (inB) { v.set(IN.x + .4, 1.2, BACK.z1 - .5).applyMatrix4(B.root.matrixWorld); B.parts.door.visible = B.parts.wall_front.visible && v.distanceTo(cam) > 1.7; } return here; };
  API.inv = new T.Matrix4();
  A.step = function (dt, t) { step.call(A, dt, t); play(dt); M.step(dt, t); if (free || inB) { const k = A.state['bolted.open'].k, on = k > .85; if (on !== set) { set = on; if (on) { drop([wall, ...door]); add(halves); add(stops.filter(e => !plug.includes(e))); } } } B.step(inB ? dt : 0, t); if (inB) { const D = B.parts.door; D.rotation.y += (Math.PI + (free && !closed ? 1.45 : 0) - D.rotation.y) * (1 - Math.exp(-6 * dt)); } };
  A.roam = (...q) => { roam?.(...q); if (inB) B.roam?.(...q); }; A.strike = (...q) => inB ? B.strike(...q) : strike ? strike(...q) : false; A.tap = () => inB ? false : near() ? wind() : tap();
  // the hand button (assets/use.js): as long as he holds it he goes on winding, half a turn at a time
  let beat = 0; use({ at: () => M.root.position, r: BOX.reach, up: 2.4, lead: .9, icon: 'turn', edge: () => M.parts?.crank || M.parts?.handle || M.root, when: () => near() && !free, run: dt => { beat -= dt; if (beat <= 0) { beat = .34; wind(); } }, end: () => { beat = 0; } });
  API.fight = await fight(S, r, cam, H, q, B, API.shut); API.crossed = on => { if (!on) window.TRY?.bake(); };
  return window.SHOP = API;
}
