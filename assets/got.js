// WHAT HE GETS IS HEARD (Colin, Dec 25: "when you collect things there's no rewarding sound effect"), and every button he presses.
//   import { got, press } from '../got.js';     got('cookie')   got('gun', { vol, rate, in: seconds from now })     press('tap')
// One table (got_table.js): a kind = what is played, how loud. The recordings are layered by tools/sfx_got.py (audio/go_*), played by assets/sound.js.
// What he collects within CLIMB.within seconds of the last climbs a little each time. While he is talking it is quieter, so that his words stay clear.
// press() with the game standing still (pause menu, backpack: pieces/corner/menu.js stops every sound) goes through a small player of its own.
import { addSounds, say, hum, EAR, heard } from './sound.js'; import { gain, from } from './levels.js';
import { sounds, KINDS } from './got_table.js'; export { sounds, KINDS };
// half notes up for the first, second, third ... in a row
export const CLIMB = { within: 2.2, gap: .09, steps: [0, 1, 2, 4, 5, 7], talk: .6 };
addSounds('got', sounds); let row = -1, last = -99, next = 0, first = null;
const me = () => first ||= window.CORNER?.H?.B?.root;
const at = {};
export function got(kind, o = {}) { const [k, vol, climbs] = KINDS[kind], now = performance.now(); if (!climbs) { if (now - (at[kind] ?? -99) < 40) return 0; at[kind] = now; } let rate = o.rate || 1; if (climbs) { const t = performance.now() / 1000; row = t - last < CLIMB.within ? Math.min(row + 1, CLIMB.steps.length - 1) : 0; last = t; rate *= 2 ** (CLIMB.steps[row] / 12); /* several at the same moment: one after the other */ next = Math.max(t, next + CLIMB.gap); o = { ...o, in: (o.in || 0) + next - t }; if (next - t > .6) return rate; }
  say(o.root || me(), k, vol * (o.vol || 1) * (window.VOICE?.busy ? CLIMB.talk : 1), rate, { exact: true, in: o.in, near: !o.root }); return rate; }

// in the air under the sack: the wind goes by, louder the faster he falls. Every frame
export const air = v => hum(me(), 'go_air', Math.min(.9, .3 + v * .06), .9 + v * .02);

let ac = null, out = null; const raw = {}, buf = {}, KEEP = ['tap', 'tick', 'out', 'in'];
const fetched = f => raw[f] ||= fetch(new URL(`../audio/${f}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
export function press(kind, still = false) { if (!still) { got(kind); return; } const [k, vol] = KINDS[kind], L = sounds.one[k], f = L[Math.random() * L.length | 0]; if (EAR.test) heard.push('!' + k);
  if (!ac) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return; try { ac = new (K.kept ? Object.getPrototypeOf(K) : K)(); } catch (e) { return; } out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); for (const x of KEEP) for (const g of sounds.one['go_' + x]) fetched(g); document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : ac.resume(); }); }
  if (ac.state !== 'running') ac.resume(); const t = performance.now(), play = () => { if (performance.now() - t > 250) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; g.gain.value = vol * gain(f); s.connect(g); g.connect(out); s.start(0, from(f)); press.played = (press.played || 0) + 1; };
  if (buf[f]) play(); else fetched(f).then(b => b && ac.decodeAudioData(b.slice(0), x => { buf[f] = x; play(); }, () => {})); }
