// The sounds of all assets, recorded ones only (audio/, sources in audio/CREDITS.txt). What has none stays silent.
// A set brings its table:   sounds: { one: { lid: ['st_lid_1', 'st_lid_2'] }, loop: { cart: ['st_cart_loop', 2.76] } }   (files in audio/, .mp3; a loop's length in seconds, its own first .2 s follow its end)
// An item says when:        says: { open: [[0, 'lid_up'], [.6, 'lid', 1, 1], [.2, 'lid', .8, .9, -1]] }   = action: [at which point 0..1, sound, volume, speed, -1 = on the way back]
// From code:                A.say('lid', volume, speed)      A.hum('cart', volume, speed) every frame as long as it goes on; left alone it fades out by itself
// A long piece:             loop: { mu_club: ['mu_club', 118.99, true] }   true = fetched at the first hum, forgotten again when nobody has hummed it for LATE seconds (two minutes of sound are 20 MB)
// A loop with a tone:       A.hum(name, volume, speed, [lowest, highest Hz, how much the middle sticks out in dB])  = a bad loudspeaker, a shut door; may change every frame
// Further away is quieter; EAR is the camera, among() in kit.js moves it. Nothing is fetched before the first touch of the screen.
import * as T from 'three'; import { gain, from } from './levels.js'; import { SAYS } from './says.js';
// EAR.only = new Set([...names]): everything else is silent for a moment (a scene)
// EAR.talk = until when (ac.currentTime) one of the others with a voice speaks; EAR.held = the mailman has the word (pieces/corner/mailman/voice.js), the elf waits with his noises
export const EAR = { at: null, on: true, talk: 0, held: false }; const MOUTH = /^(ro|wv|kn2?)_/;
const one = {}, loops = {}, buf = {}, last = {}, runs = new Map(), v = new T.Vector3(); let ac = null, out = null, asked = new Set();
const url = f => new URL(`../audio/${f}${f.endsWith('.jxa') ? '' : '.mp3'}`, import.meta.url);
const LATE = 90, late = new Map(), early = () => [...Object.values(one).flat(), ...Object.values(loops).filter(l => !l[2]).map(l => l[0])];
async function fetchAll(list = early()) { if (!ac) return; for (const f of list) { if (asked.has(f)) continue; asked.add(f); try { let b = raw.get(f); raw.delete(f); if (!b) { const r = await fetch(url(f)); if (!r.ok) continue; b = await r.arrayBuffer(); } if (f.endsWith('.jxa')) { buf[f] = (await import('./cars/fly/sound.js')).unpack(ac, b); continue; } ac.decodeAudioData(b, x => { buf[f] = x; }, () => {}); } catch (e) { asked.delete(f); } } }
// for the loading picture of the start (pieces/corner/title/cover.js): fetches all that is asked for so far, before the first touch; decoding still waits for it
const raw = new Map(); export const beforehand = () => { const l = [...new Set(early())].filter(f => !asked.has(f) && !raw.has(f)); return Promise.all(Array.from({ length: 8 }, async () => { for (let f; f = l.pop();) try { const r = await fetch(url(f)); if (r.ok) raw.set(f, await r.arrayBuffer()); } catch (e) { } })); };
function open() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } if (!Object.keys(one).length) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  ac.resume(); out = ac.createGain(); out.gain.value = .8; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); fetchAll();
}
if (typeof window !== 'undefined') { addEventListener('pointerup', open, true); addEventListener('keydown', open, true); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); }); }
export function addSounds(name, t) { if (!t || addSounds[name]) return; addSounds[name] = true; for (const k in t.one || {}) one[k] = [].concat(t.one[k]); Object.assign(loops, t.loop); Object.assign(under, t.under); fetchAll(); }
const far = (o, reach = 4.5) => { if (!EAR.at) return 1; const d = o.getWorldPosition(v).distanceTo(EAR.at); return d > Math.max(30, reach * 3) ? 0 : 1 / (1 + (Math.max(0, d - 3) / reach) ** 2); };
export const heard = [], played = [];
// for a piece of music that needs its own hand on the clock (assets/monsters/carolfight.js): the running sound, or null. far(object3D, reach) = how loud it is from here
export const studio = () => ac && ac.state === 'running' && EAR.on ? { ac, out, far, url } : null;
// o: { reach: metres at which it is half as loud (4.5), pan: -1 left .. 1 right }, for what must be heard from the other end of the street
//    { exact: true = this speed and no other, and not swallowed by the same one just before; in: seconds from now; near: true = as loud as at the camera } for what he collects (got.js)
// a second recording that lies under another one whenever that is said: { name: [the one below, its loudness, its speed] } (Cyanide lays a deep whoosh under every thin swing). addSounds(name, { under: ... })
const under = {};
export function say(root, k, vol = 1, rate = 1, o = null) {
  if (under[k]) { const [w, v, x] = under[k]; say(root, w, vol * v, rate * x, o); }
  if (EAR.only && !EAR.only.has(k)) return;
  if (EAR.test) heard.push(k); if (!ac || ac.state !== 'running' || !EAR.on || !one[k]) return; const f = one[k][Math.random() * one[k].length | 0], t = ac.currentTime, g0 = vol * (o?.near || !root ? 1 : far(root, o?.reach)); if (!buf[f] || g0 < .015 || (!o?.exact && t - (last[k] ?? -1) < .05)) return; if (MOUTH.test(f)) { if (EAR.held && f.startsWith('ro_')) return; EAR.talk = Math.max(EAR.talk, t + buf[f].duration / rate); } last[k] = t; if (EAR.test) played.push(f);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; s.playbackRate.value = rate * (o?.exact ? 1 : .95 + Math.random() * .1); g.gain.value = g0 * gain(f); s.connect(g); if (o?.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(out); } else g.connect(out); s.start(o?.in ? t + o.in : 0, from(f)); /* his own voice moves his mouth */ if (f.startsWith('sv')) SAYS.start(buf[f], { grunt: 1 });
}
// a late loop: when it was hummed last; whatever nobody hums any more is stopped and forgotten
function linger(id, f) { if (!late.size) { const w = setInterval(() => { if (ac.state === 'running') for (const [i, q] of late) if (ac.currentTime - q.t > LATE) { const l = runs.get(i); if (l) { l.s.stop(); l.g.disconnect(); runs.delete(i); } delete buf[q.f]; asked.delete(q.f); late.delete(i); } if (!late.size) clearInterval(w); }, 5000); } late.set(id, { f, t: ac.currentTime }); if (!asked.has(f)) fetchAll([f]); }
// at: the second of the file it should be at (a song that goes on whether somebody hears it or not); it starts there, and starts again when it is far off
export function hum(root, k, vol = 1, rate = 1, tone = null, at = null) {
  if (EAR.only && !EAR.only.has(k)) return;
  if (EAR.test) heard.push('~' + k); if (!ac || ac.state !== 'running' || !EAR.on || !loops[k]) return; const id = root.uuid + k, [f, len, slow] = loops[k], g0 = vol * far(root) * gain(f); let l = runs.get(id); if (l && at !== null && Math.abs(playing(root, k) - at) > 1.5) { l.g.gain.cancelScheduledValues(ac.currentTime); l.g.gain.setTargetAtTime(0, ac.currentTime, .05); l.s.stop(ac.currentTime + .3); runs.delete(id); l = null; } if (slow && (l || g0 >= .02)) linger(id, f);
  if (!l) { if (!buf[f] || g0 < .02) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; s.loop = at === null; s.loopStart = .1; s.loopEnd = len + .1; g.gain.value = 0; let F = null; if (tone) { F = ['highpass', 'lowpass', 'peaking'].map(y => Object.assign(ac.createBiquadFilter(), { type: y })); F[2].frequency.value = 1300; F[2].Q.value = .9; F[0].frequency.value = tone[0]; F[1].frequency.value = tone[1]; s.connect(F[0]); F[0].connect(F[1]); F[1].connect(F[2]); F[2].connect(g); } else s.connect(g); g.connect(out); const p0 = at ?? (slow ? s.loopStart : 0); s.start(0, p0); runs.set(id, l = { s, g, F, p: p0 }); if (runs.size > 12) { const [a, b] = runs.entries().next().value; b.s.stop(); runs.delete(a); } }
  const t = ac.currentTime; l.p = (l.p || 0) + (t - (l.t ?? t)) * (l.r ?? 1); l.t = t; l.r = rate; l.len = len; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(g0, t, .06); l.g.gain.setTargetAtTime(0, t + .25, .12); l.s.playbackRate.setTargetAtTime(rate, t, .06); if (l.F && tone) { l.F[0].frequency.setTargetAtTime(tone[0], t, .12); l.F[1].frequency.setTargetAtTime(tone[1], t, .12); l.F[2].gain.setTargetAtTime(tone[2], t, .12); }
}
// a long piece that is wanted soon: fetched, not heard yet. Say it every frame until then
export function soon(root, k) { if (ac && ac.state === 'running' && loops[k]?.[2]) linger(root.uuid + k, loops[k][0]); }
// where a loop is just now, in seconds of its file, or null while nobody can hear it: for somebody who dances to it (pieces/corner/people/gloria_beat.js)
export function playing(root, k) { const l = runs.get(root.uuid + k); if (!l || !ac || ac.state !== 'running') return null; const p = l.p + (ac.currentTime - l.t) * l.r; return p < l.len + .1 ? p : (p - .1) % l.len + .1; }
