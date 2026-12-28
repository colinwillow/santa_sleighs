// MABEL TALKS (docs/DINER_SCENE.md). Who says what is there; here is when. Files audio/mb_1..14 (hers) and sv2_di_1..7 (his, through his own mouth, santa/voice.js).
//   const T = scene({ she, H });  T.cue('tap') = this exchange is next, once per visit;  T.busy = somebody is speaking or about to;  T.step(dt) every frame;  T.fresh() = a new visit
// A line is never cut off by the next. An exchange whose voice files are missing is left out without a sound, and nothing waits for it.
import { studio, EAR } from '../sound.js';
const m = n => ['mb', n], s = n => ['di', n];
// alone: works without her voice too. late: after so many seconds in the queue it is stale and left out. on: what else happens with that line
export const TALK = {
  sit: { say: [m(1), s(1)], late: 5 }, slide: { say: [m(2), s(2), m(3)], late: 6 }, tap: { say: [m(4), s(3)], late: 12 }, hat: { say: [m(5)], gap: 1.5, late: 14 },
  dark: { say: [m(6), s(4)], late: 6, gap: .5 }, eyes: { say: [m(7)], late: 6, gap: .5 }, breaks: { say: [m(8), s(5), m(9)], late: 5, gap: .3 }, hit: { say: [m(10), s(6)], alone: true, late: 7, gap: 1.0, peek: true },
  pie: { say: [m(11)], late: 3, peek: true }, stool: { say: [m(12)], late: 3, peek: true }, after: { say: [m(13), s(7), m(14)], late: 20, gap: .8 },
};
export const PAUSE = .28, VOL = 1;
export function scene(o) {
  const buf = {}, H = o.H; let asked = false, t = 0, wait = 0, now = null, at = 0, end = -1, said = new Set(), queue = [], live = null, meter = null, bits = null, hushed = null;
  const load = st => { asked = true; window.VOICE?.place?.('di', 7); for (let n = 1; n <= 14; n++) fetch(st.url('mb_' + n)).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && st.ac.decodeAudioData(b)).then(b => { if (b) buf[n] = b; }).catch(() => {}); };
  const can = c => c.alone || c.say.every(([k, n]) => k !== 'mb' || buf[n]);
  const quiet = on => { const V = window.VOICE; if (!V) return; if (on && !hushed) { hushed = { was: V.hush }; V.hush = ['kill', 'idle', 'hello', 'drink', 'start', 'throw', 'hit', 'jump', 'land', 'hurt', 'big']; } else if (!on && hushed) { V.hush = hushed.was; hushed = null; } };
  const speak = ([k, n]) => { const st = studio();
    if (k === 'di') return window.VOICE?.line?.('di', n) ? 'his' : null;
    const b = buf[n]; if (!b) return null; if (st && b.numberOfChannels) { const x = st.ac.createBufferSource(), g = st.ac.createGain(); x.buffer = b; g.gain.value = VOL; if (!meter || meter.context !== st.ac) { meter = st.ac.createAnalyser(); meter.fftSize = 256; bits = new Uint8Array(256); } x.connect(g).connect(st.out); g.connect(meter); x.start(); live = x; /* Santa hears her: pieces/corner/santa/mug.js */ EAR.talk = Math.max(EAR.talk || 0, st.ac.currentTime + b.duration); } end = t + b.duration; return 'hers'; };
  const T = { buf, heard: [], get busy() { return !!now || queue.length > 0; }, get now() { return now?.k || null; }, get hers() { return !!now && now.who === 'hers' && t < end; }, said: k => said.has(k),
    cue(k) { if (said.has(k)) return false; said.add(k); if (!can(TALK[k])) return false; queue.push({ k, t0: t }); return true; },
    fresh() { said = new Set(); queue = []; },
    // how loud she is just now, 0..1: her head goes with it
    get loud() { if (!T.hers) return 0; if (!meter || !bits) return .4; meter.getByteTimeDomainData(bits); let s1 = 0; for (const x of bits) s1 += Math.abs(x - 128); return Math.min(1, s1 / bits.length / 18); },
    step(dt) { t += dt; const st = studio(); if (st && !asked) load(st);
      if (!now) { while (queue.length && t - queue[0].t0 > TALK[queue[0].k].late) queue.shift(); if (!queue.length) { quiet(false); return; } const q = queue.shift(); now = { k: q.k, c: TALK[q.k], i: -1, who: null }; wait = now.c.gap || .15; quiet(true); o.on?.(q.k); }
      const his = now.who === 'his' && window.VOICE?.busy; if (his || t < end) { wait = PAUSE; at = 0; return; } if (now.who) { now.who = null; } if ((wait -= dt) > 0) return;
      const i = now.i + 1; if (i >= now.c.say.length) { o.off?.(now.k); now = null; return; }
      const l = now.c.say[i]; if (l[0] === 'mb' && !buf[l[1]]) { now.i = i; return; }
      // his mouth may still be busy with a grunt: she does not wait for ever
      const who = speak(l); if (!who) { at += dt; if (at > 2) { now.i = i; at = 0; } return; } at = 0; now.i = i; now.who = who; T.heard.push(l.join('_')); o.line?.(l, now.k); },
  };
  return T;
}
