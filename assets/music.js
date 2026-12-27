// THE MUSIC (Colin, Dec 27). Bad Dream Christmas is the main theme ("the best"), the lounge follows it, the brawl comes when a monster is awake and near, the club has its own (assets/club). All made for this game with Suno on his account (audio/CREDITS.txt).
// A phone allows sound only after the first touch: it begins with the tap that begins the game.
//   music()   street.html calls it for the start; ?music=0 none, ?music=mu_lounge only that one, ?music=1 anywhere else, ?musicvol=.3 how loud.   window.MUSIC.quiet(true | false) for rooms that have their own
// It hangs on the sound machine of assets/sound.js, so menu, mute and a hidden page hold it too. One piece of the street and the brawl are in memory at a time, not more.
import { studio } from './sound.js';
const STREET = ['mu_dream', 'mu_lounge'], FIGHT = 'mu_brawl', VOL = .34;
// near: metres; hold: seconds the brawl goes on after the last one; the fades in seconds; gap: quiet between two pieces, only the street is heard
const HOW = { near: 18, hold: 4, in: .5, out: 2.4, back: 4, gap: 9 };
const q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
export function music(list = STREET) {
  const only = q.get('music'), vol = +(q.get('musicvol') ?? VOL); if (only === '0' || window.MUSIC) return; if (only && only !== '1') list = [only];
  const files = new Map(), file = n => { if (!files.has(n)) files.set(n, fetch(new URL(`../audio/${n}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)); return files.get(n); };
  const M = window.MUSIC = { now: null, fight: false, hush: false, played: [], quiet(on) { M.hush = !!on; mix(); } }; let S = null, street = null, brawl = null, late = 0, at = 0, run = null, rest = 0;
  // behind the loading picture it waits: what is seen comes first
  if (window.COVER) addEventListener('santa-rest', () => file(list[0]), { once: true }); else file(list[0]);
  const ramp = (g, v, s) => { const t = S.ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, s / 3); }, node = () => { const g = S.ac.createGain(); g.gain.value = 0; g.connect(S.out); return g; };
  const load = async n => { const raw = await file(n); files.delete(n); if (!raw) return null; return new Promise(k => S.ac.decodeAudioData(raw, k, () => k(null))); };
  function mix() { if (!S) return; ramp(street, M.hush || M.fight ? 0 : vol, M.fight ? HOW.in * 2 : HOW.back); ramp(brawl, M.fight && !M.hush ? vol * 1.15 : 0, M.fight ? HOW.in : HOW.out); }
  async function next() { const n = list[at++ % list.length], b = await load(n); if (!b) return; const s = S.ac.createBufferSource(); s.buffer = b; s.connect(street); s.start(); M.now = n; M.played.push(n); s.onended = () => { s.disconnect(); M.now = null; rest = S.ac.currentTime + HOW.gap; }; }
  // the brawl always begins at its first beat, and is stopped once it cannot be heard any more
  let hit = null; const begin = async () => { hit ||= load(FIGHT); const b = await hit; if (!b || run || !M.fight) return; run = S.ac.createBufferSource(); run.buffer = b; run.loop = true; run.loopEnd = b.duration - .05; run.connect(brawl); run.start(); M.played.push(FIGHT); }, end = () => { if (run) { run.stop(); run.disconnect(); run = null; } };
  const near = () => { const C = window.CORNER, p = C?.H?.P?.pos; return !!p && (C.S.foes || []).some(f => f.alive !== false && !f.asleep && !f.thing && f.pos && f.pos.y > -50 && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < HOW.near); };
  setInterval(() => {
    if (!S) { S = studio(); if (!S) return; street = node(); brawl = node(); mix(); rest = 1e9; next(); file(FIGHT); } if (S.ac.state !== 'running') return; const t = S.ac.currentTime;
    if (t > rest) { rest = 1e9; next(); }
    if (near()) { late = t + HOW.hold; if (!M.fight) { M.fight = true; mix(); begin(); } } else if (M.fight && t > late) { M.fight = false; mix(); } else if (!M.fight && run && t > late + HOW.out * 2) end();
  }, 250);
}
