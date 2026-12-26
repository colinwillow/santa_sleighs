// What the hall does by itself, and the things that stand in it. W.beat = beats since the hall woke: the pendulum gives it, whatever works in here follows it (W = window.SHOP).
import * as T from 'three';
import { corner } from './hands/corner.js';
import { HX, HZ, TOP, CORNER, HANDS, ROOM } from './plan.js';
export const RATE = 1.5;
export function run(P0, opt = {}) {
  let A = null, t0 = 0, wait = null; const W = { beat: 0, all: {}, sets: [], on: false }, v = new T.Vector3();
  // the street outside is not there while he is down here
  const out = S => { const L = S.scene.children, i = L.indexOf(S.road), j = L.indexOf(S.rim); return i < 0 ? [] : L.slice(i, j + 1); };
  async function fill() {
    const C = window.CORNER, S = opt.stage?.() || C.S, { x: ox, y, z: oz } = A.root.position, o = { y, room: { ...ROOM, o: [ox, oz] }, beat: () => W.beat };
    if (!opt.stage) for (const m of out(S)) m.visible = false; window.SHOP = W; W.C = await corner(S, ox + CORNER[0], oz + CORNER[1], CORNER[2], o); W.sets.push(W.C); Object.assign(W.all, W.C.all);
    for (const id in HANDS) { const [x, z, r] = HANDS[id], K = await corner(S, ox + x, oz + z, r, { ...o, at: { [id]: [0, 0, 0] } }); W.sets.push(K); Object.assign(W.all, K.all); } W.on = true;
  }
  return { W, ready(a) { A = a; A.W = W; A.see = (eye, who) => { v.copy(who || eye).sub(A.root.position); return Math.abs(v.x) < HX && Math.abs(v.z) < HZ && v.y < TOP; }; wait = setInterval(() => { if (!window.CORNER?.H || !A.root.parent) return; clearInterval(wait); fill(); }, 60); },
    step(dt, t, p) { t0 += dt; W.beat = t0 * RATE; p.pendulum.rotation.z = .30 * Math.cos(W.beat * Math.PI); const s = Math.floor(W.beat) / RATE; p.minute.rotation.z = -(s / 60) * .6 - 2.1; p.hour.rotation.z = -(s / 720) - .9; for (const K of W.sets) K.step(dt, t); } };
}
