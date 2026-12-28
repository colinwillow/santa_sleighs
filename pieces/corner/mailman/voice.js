// EDDIE TALKS (Colin, Dec 28: "The mailman's lines should go into the game"). His voice: "a sweet little tired, slightly squeamish man". One mouth for him wherever he is: on his round (index.js) and in the door of his van (assets/cars/drive/mailrun.js).
//   const E = eddie(H);  E.step() every frame;  E.say(kind, body, wait) = he says it, or as soon as it is quiet within `wait` seconds;  E.speaks(body);  E.undo(body) before his clip is laid on him, E.pose(body, dt) after it
// Never while somebody else has the word (Santa's mouth counts), never the same line twice in a row, long quiet in between. New line = a file audio/ed_<...>.mp3 and its name in LINES.
import * as T from 'three';
import { studio, EAR } from '../../../assets/sound.js';
import { gain } from '../../../assets/levels.js';
export const LINES = { hello: ['hello_1', 'hello_2', 'hello_3'], letter: ['letter_1', 'letter_2', 'letter_3'], doll: ['doll_1'], fright: ['fright_1', 'fright_2'], hit: ['hit_1'], bye: ['bye_1'],
  // in the van: a sign or something else goes over, or somebody is run into; it goes fast; a fence goes over
  stop: ['van_1'], fast: ['van_2'], fence: ['van_3'] };
// rank: a higher one cuts off a lower one of his own; rest: seconds until this kind again; quiet: seconds since his last word; reach: metres from the camera at which he is half as loud
export const HOW = { hello: { rank: 1, rest: 70, quiet: 15, reach: 8 }, letter: { rank: 1, rest: 20, quiet: .5, reach: 8 }, doll: { rank: 1, rest: 1e9, quiet: 5, reach: 8 }, bye: { rank: 1, rest: 60, quiet: 1.2, reach: 9 }, fright: { rank: 2, rest: 18, quiet: 2, reach: 10 }, hit: { rank: 3, rest: 3, quiet: 0, reach: 10 }, stop: { rank: 1, rest: 45, quiet: 14, reach: 14 }, fast: { rank: 1, rest: 60, quiet: 14, reach: 14 }, fence: { rank: 1, rest: 25, quiet: 4, reach: 14 } };
// head and chest: how much of the turn to Santa each takes, how far he can turn, and how much his loudness moves him (he has no mouth of his own under that moustache). Never his shoulder bones
export const MOVE = { turn: { Spine2: .22, Neck: .33, Head: .45 }, most: 1.2, lost: 2.0, nod: .13, chest: .05, tilt: .06, in: 5, out: 3 };
const MINE = ['hit', 'jump', 'big', 'throw', 'kill', 'land', 'drink', 'idle', 'hello', 'start'], VOL = 1, LEAST = .16, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function eddie(H) {
  if (window.EDDIE) return window.EDDIE; const buf = {}, env = {}, free = {}, lastOf = {}, v = new T.Vector3(), q = new T.Quaternion(), q1 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), side = new T.Vector3(), front = new T.Vector3(); let asked = false, on = null, wait = null, last = '', over = -99;
  // EAR.clock: a clock of its own for a film that is made frame by frame
  const now = () => EAR.clock ?? studio()?.ac.currentTime ?? 0, head = b => v.setFromMatrixPosition(b.bones.mixamorig_Head.matrixWorld);
  const far = (b, reach) => { if (!EAR.at) return 1; const d = head(b).distanceTo(EAR.at); return 1 / (1 + (Math.max(0, d - 3) / reach) ** 2); }, seen = b => { for (let o = b.root; o; o = o.parent) if (!o.visible) return false; return true; };
  async function load() { const st = studio(); if (!st || asked) return; asked = true; await Promise.all(Object.values(LINES).flat().map(async f => { try { const r = await fetch(st.url('ed_' + f)); if (!r.ok) return; const b = await st.ac.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0), n = Math.floor(b.sampleRate / 30), e = new Float32Array(Math.floor(d.length / n)); let top = 1e-4; for (let i = 0; i < e.length; i++) { let x = 0; for (let h = 0; h < n; h += 4) x += d[i * n + h] ** 2; e[i] = Math.sqrt(x / n * 4); top = Math.max(top, e[i]); } for (let i = 0; i < e.length; i++) e[i] = Math.min(1, e[i] / top * 1.6); env[f] = e; buf[f] = b; } catch (e) { /* stays silent */ } })); }
  // somebody else has the word: Santa, a scene, or one of the others (assets/sound.js keeps EAR.talk)
  const taken = () => !!EAR.only || !!document.body.dataset.karen || !!window.VOICE?.busy || (EAR.talk || 0) > (studio()?.ac.currentTime ?? 0);
  const hush = y => { const O = window.VOICE; EAR.held = y; if (!O) return; if (y) O.hush ??= MINE; else if (O.hush === MINE) O.hush = null; };
  const stop = () => { if (!on) return; const st = studio(); if (st) { on.g.gain.setTargetAtTime(0, st.ac.currentTime, .015); try { on.s.stop(st.ac.currentTime + .08); } catch (e) { /* over already */ } } on = null; over = now(); hush(false); };
  const pick = k => { const l = LINES[k].filter(f => buf[f] && f !== last), m = l.length > 1 ? l.filter(f => f !== lastOf[k]) : l; return m[Math.random() * m.length | 0]; };
  function start(k, b) { const st = studio(), h = HOW[k], t = now(); if (!st || !seen(b) || t < (free[k] ?? -1) || taken()) return false; if (on ? h.rank <= on.rank : t - over < h.quiet) return false; const f = pick(k), g0 = far(b, h.reach); if (!f || g0 < LEAST) return false; if (on) stop();
    const s = st.ac.createBufferSource(), g = st.ac.createGain(); s.buffer = buf[f]; g.gain.value = g0 * VOL * gain('ed_' + f); s.connect(g).connect(st.out); s.start(); on = { k, f, b, s, g, t0: t, end: t + buf[f].duration, rank: h.rank }; last = lastOf[k] = f; free[k] = t + h.rest; wait = null; hush(true); E.said.push([+t.toFixed(3), f]); return true; }
  const E = { said: [], get on() { return on; }, get level() { if (!on) return 0; const e = env[on.f], x = (now() - on.t0) * 30, i = Math.floor(x), u = x - i; return (e[i] || 0) * (1 - u) + (e[i + 1] || 0) * u; }, get gain() { return on ? on.g0 ?? 0 : 0; }, stop,
    say(k, b, patience = 0) { if (start(k, b)) return true; if (patience > 0 && now() >= (free[k] ?? -1) && (!wait || HOW[k].rank >= HOW[wait.k].rank)) wait = { k, b, till: now() + patience }; return false; },
    speaks: b => !!on && on.b === b, waits: (b, k) => !!wait && wait.b === b && wait.k === k,
    // Santa within so many metres: his lines are fetched
    near(d) { if (d < 25) load(); },
    step() { const t = now(); if (on) { if (t >= on.end) { over = on.end; on = null; hush(false); } else if (taken() || !seen(on.b)) stop(); else { on.g0 = far(on.b, HOW[on.k].reach) * VOL * gain('ed_' + on.f); on.g.gain.setTargetAtTime(on.g0, studio()?.ac.currentTime ?? 0, .05); } } if (wait) { if (t > wait.till) wait = null; else start(wait.k, wait.b); } },
    undo(b) { const L = b.chat; if (!L) return; for (const [o, x] of L.old) o.quaternion.copy(x); L.old.length = 0; },
    // laid over his clip: he looks at Santa, his head goes with the words. Turns in the world, so that it is the same in every clip
    pose(b, dt) { const L = b.chat ||= { k: 0, l: 0, y: 0, t: 0, old: [] }, mine = on?.b === b; if (!mine && L.k < .002) { L.k = L.l = L.y = 0; return; } const h = head(b); front.set(0, 0, 1).transformDirection(b.root.matrixWorld); side.set(front.z, 0, -front.x).normalize(); const a = wrap(Math.atan2(H.P.pos.x - h.x, H.P.pos.z - h.z) - Math.atan2(front.x, front.z)), can = Math.abs(a) < MOVE.lost;
      L.t += dt; L.k += ((mine ? 1 : 0) - L.k) * (1 - Math.exp(-(mine ? MOVE.in : MOVE.out) * dt)); L.y += ((can ? Math.max(-MOVE.most, Math.min(MOVE.most, a)) : 0) - L.y) * (1 - Math.exp(-6 * dt)); L.l += ((mine ? E.level : 0) - L.l) * (1 - Math.exp(-16 * dt)); const k = L.k * L.k * (3 - 2 * L.k);
      const turn = (n, y, x, z) => { const o = b.bones['mixamorig_' + n]; if (!o) return; L.old.push([o, o.quaternion.clone()]); o.parent.getWorldQuaternion(q); q1.setFromAxisAngle(UP, y).multiply(q2.setFromAxisAngle(side, x)).multiply(q3.setFromAxisAngle(front, z)); o.quaternion.premultiply(q4.copy(q).invert().multiply(q1).multiply(q)); o.updateWorldMatrix(false, true); };
      turn('Spine2', L.y * MOVE.turn.Spine2 * k, -MOVE.chest * L.l, 0); turn('Neck', L.y * MOVE.turn.Neck * k, 0, 0); turn('Head', L.y * MOVE.turn.Head * k, MOVE.nod * (L.l - .35 * k), MOVE.tilt * k * Math.sin(L.t * 2.1)); } };
  const q2 = new T.Quaternion(), q3 = new T.Quaternion(), q4 = new T.Quaternion(); return window.EDDIE = E;
}
