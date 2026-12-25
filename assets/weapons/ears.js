// The weapons' sounds: recorded ones only, out of audio/ (sources in audio/CREDITS.txt). What has none stays silent.
import { unpack } from '../cars/fly/sound.js';
const F = u => new URL('../../audio/' + u, import.meta.url), n = (f, k) => Array.from({ length: k }, (_, i) => `${f}_${i + 1}.mp3`);
const ONE = { shot: n('gat_shot', 4), case: n('gat_casing', 3), up: ['gat_spinup.mp3'], down: ['gat_spindown.mp3'], snow: n('br_snow', 4), wet: n('br_snowwet', 4), glass: n('br_glass', 4), fall: n('br_glassfall', 2), tok: n('deb_tok', 3), thud: n('br_wood', 2), snap: ['rs_snap.mp3'], pop: ['rs_pop.mp3'], bell: ['pu_bell_1.jxa'], bite: n('ck_crunch', 4), slam: ['impact_thud_a_1.jxa'] }, LOOP = { spin: ['gat_spin_loop.mp3', .1, 2.65] };
export function ears() {
  let ac = null, out = null; const raw = {}, buf = {}, loop = {}, last = {}; for (const f of [...Object.values(ONE).flat(), ...Object.values(LOOP).map(l => l[0])]) raw[f] = fetch(F(f)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  const open = () => { if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } ac.resume(); out = ac.createGain(); out.gain.value = .8; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    for (const f in raw) raw[f].then(b => { if (!b) return; if (f.endsWith('.jxa')) { buf[f] = unpack(ac, b); return; } ac.decodeAudioData(b, x => { buf[f] = x; for (const k in LOOP) if (LOOP[k][0] === f) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = x; s.loop = true; s.loopStart = LOOP[k][1]; s.loopEnd = LOOP[k][2]; g.gain.value = 0; s.connect(g); g.connect(out); s.start(); loop[k] = { s, g }; } }, () => {}); }); };
  addEventListener('pointerup', open); addEventListener('keydown', open); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  // the same sound at most every 40 ms
  return { go(k, vol = 1, rate = 1) { if (!ac || ac.state !== 'running') return; const f = ONE[k][Math.random() * ONE[k].length | 0], t = ac.currentTime; if (!buf[f] || t - (last[k] ?? -1) < .04) return; last[k] = t; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; s.playbackRate.value = rate * (.94 + Math.random() * .12); g.gain.value = vol; s.connect(g); g.connect(out); s.start(); },
    hum(k, vol, rate = 1) { const l = loop[k]; if (!l) return; l.g.gain.setTargetAtTime(vol, ac.currentTime, .08); l.s.playbackRate.setTargetAtTime(rate, ac.currentTime, .08); } };
}
