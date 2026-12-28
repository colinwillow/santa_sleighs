// WHAT SANTA IS SAYING JUST NOW, for his mouth (pieces/corner/santa/mug.js). Whoever plays a recording of his voice tells it: SAYS.start(buffer, { from, len, grunt: 1 = no words, a noise })
//   SAYS.loud = 0..1 at this moment, SAYS.grunt = it is only a noise.   SAYS.clock = seconds, for a film that is made frame by frame (otherwise the real clock)
const env = new WeakMap(), HZ = 30;
// how loud the recording is, 30 times a second, its loudest place = 1; worked out once for each
function curve(b) { let e = env.get(b); if (e) return e; const d = b.getChannelData(0), n = Math.max(1, Math.floor(b.sampleRate / HZ)); e = new Float32Array(Math.ceil(d.length / n)); let top = 1e-4; for (let i = 0; i < e.length; i++) { let x = 0, c = 0; for (let h = i * n; h < Math.min(d.length, (i + 1) * n); h += 6, c++) x += d[h] * d[h]; e[i] = Math.sqrt(x / Math.max(1, c)); top = Math.max(top, e[i]); } for (let i = 0; i < e.length; i++) e[i] = Math.min(1, e[i] / top * 1.35); env.set(b, e); return e; }
let on = null; const now = () => SAYS.clock ?? performance.now() / 1000;
export const SAYS = { clock: null,
  start(b, o = {}) { if (!b?.getChannelData) return; const e = curve(b), from = o.from || 0; on = { e, from, t0: now(), len: Math.min(o.len || 1e9, b.duration - from), grunt: !!o.grunt }; },
  stop() { on = null; },
  get loud() { if (!on) return 0; const t = now() - on.t0; if (t < 0 || t > on.len) { if (t > on.len) on = null; return 0; } const x = (t + on.from) * HZ, i = Math.floor(x), u = x - i, e = on.e; return (e[i] || 0) * (1 - u) + (e[i + 1] || 0) * u; },
  get grunt() { return !!on?.grunt; }, get on() { return !!on; } };
