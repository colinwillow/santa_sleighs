// The workshop's noises, all recorded (audio/, sources in audio/CREDITS.txt). Nothing is loaded before the first tap. The works hum while they run and he is in the room.
import { unpack } from '../cars/fly/sound.js'; import { gain } from '../levels.js';
const ONE = { lever: 'mech_lever', stop: 'mech_conv_stop', start: 'mech_conv_start', bell: 'pu_bell_1', loop: 'mech_conv_loop', thud: 'impact_thud_a_1', bite: 'ck_crunch_1', bite2: 'ck_crunch_2', bite3: 'ck_crunch_3', swish: 'k_swoosh_1', jingle: 'pu_bell_2', bang: 'br_wood_1' };
export function noises() {
  let ac = null, out = null, hum = null; const buf = {}, wait = [];
  const open = () => { if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } ac.resume(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination);
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
    for (const n in ONE) fetch(new URL(`../../audio/${ONE[n]}.jxa`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (!b) return; buf[n] = unpack(ac, b); if (n === 'loop') { const s = ac.createBufferSource(); hum = ac.createGain(); hum.gain.value = 0; s.buffer = buf.loop; s.loop = true; s.playbackRate.value = .6; s.connect(hum); hum.connect(out); s.start(); } for (const w of wait.splice(0)) if (w[0] === n && performance.now() - w[3] < 600) N.go(...w); else if (w[0] !== n) wait.push(w); }).catch(() => {}); };
  const N = { open, go(n, vol = 1, rate = 1) { open(); if (!ac) return; if (!buf[n]) { wait.push([n, vol, rate, performance.now()]); return; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = vol * gain(ONE[n]); s.connect(g); g.connect(out); s.start(); }, hum(v) { hum?.gain.setTargetAtTime(v, ac.currentTime, .3); } };
  return N;
}
