// MUSIC under the street, real recordings only (Colin, Dec 27: the bad dream "for the start screen or for the game in general so far"). A phone allows sound only after the first touch: it begins with the tap that begins the game.
//   music('mu_baddream')   street.html calls it for the start; ?music=name plays another one, ?music=0 none, ?musicvol=.3 how loud. window.MUSIC.to(volume, seconds) for scenes that need quiet or have their own
// It hangs on the sound machine of assets/sound.js, so menu, mute and a hidden page hold it too. The files fade in and out over LAP seconds and lie over each other for that long: no seam.
import { studio } from './sound.js';
const LAP = 2, VOL = .3, q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
export function music(name, vol = +(q.get('musicvol') ?? VOL)) {
  name = q.get('music') || name; if (name === '0' || window.MUSIC) return;
  let g = null, want = vol; const M = window.MUSIC = { name, started: 0, to(v, s = 1) { want = v; const S = studio(); if (g && S) g.gain.setTargetAtTime(v, S.ac.currentTime, s / 3); } };
  const file = fetch(new URL(`../audio/${name}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  const wait = setInterval(async () => {
    const S = studio(); if (!S) return; clearInterval(wait); const raw = await file; if (!raw) return; const { ac, out } = S;
    ac.decodeAudioData(raw, b => {
      g = ac.createGain(); g.gain.value = 0; g.connect(out); g.gain.setTargetAtTime(want, ac.currentTime + .1, 1.2);
      // always the next one already set on the clock of the sound machine: it stands still with it
      const put = t => { const s = ac.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); M.started++; s.onended = () => { s.disconnect(); put(next); next += b.duration - LAP; }; }; const t0 = ac.currentTime + .15; let next = t0 + 2 * (b.duration - LAP); put(t0); put(t0 + b.duration - LAP);
    }, () => {});
  }, 250);
}
