// LONG RECORDINGS, IN SLICES (Dec 28: five songs were 54 MB of sound on Colin's iPhone). An mp3 stays packed as it came; only the slice that is heard and the one after it are unpacked, 2 x 5 seconds = about 1.3 MB however long it is.
//   const f = cut(arrayBuffer)      looks where its frames are: { b, at, sec, dur }, or null if it is no mp3 it understands. f.dur = seconds, nothing is unpacked for that
//   const s = reel(ac, f, { at: second to begin at, loop: [from, to] or null, wait: true = begins with its first note even if unpacking took a moment (otherwise it catches up) })
//   s.connect(node)   s.playbackRate.setTargetAtTime(rate)   s.stop(when)   s.onended   s.pos = the second it is at         used like an AudioBufferSourceNode
// The join: a slice is unpacked a little earlier than it is heard (an mp3 frame leans on the ones before it) and a little longer, the two are laid exactly over each other (LAP), whatever a browser cuts off at the beginning, and one goes over into the other within 12 ms.
export const REEL = { slice: 5, before: .3, after: .3, fade: .012, ahead: 1.4, tick: 150, far: .06 };
const RATE = [[44100, 48000, 32000], [22050, 24000, 16000], [11025, 12000, 8000]], KBPS = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
export function cut(b) {
  const u = new Uint8Array(b), at = []; let i = u[0] === 73 && u[1] === 68 && u[2] === 51 ? 10 + (u[6] << 21 | u[7] << 14 | u[8] << 7 | u[9]) : 0, n = 0, hz = 0, lead = 0;
  while (i + 4 < u.length) {
    if (u[i] !== 255 || (u[i + 1] & 0xE6) !== 0xE2) { if (at.length) break; if (++i > 200000) return null; continue; }
    const v = u[i + 1] >> 3 & 3, k = u[i + 2] >> 4, h = u[i + 2] >> 2 & 3; if (v === 1 || h === 3 || !k || k === 15) { if (at.length) break; i++; continue; }
    const f = RATE[v === 3 ? 0 : v === 2 ? 1 : 2][h], N = v === 3 ? 1152 : 576, size = Math.floor(N / 8 * KBPS[v === 3 ? 0 : 1][k] * 1000 / f) + (u[i + 2] >> 1 & 1); if (hz && f !== hz) break;
    if (!hz) { hz = f; n = N; const x = i + 4 + (v === 3 ? u[i + 3] >> 6 === 3 ? 17 : 32 : u[i + 3] >> 6 === 3 ? 9 : 17), w = String.fromCharCode(...u.subarray(x, x + 4)); if (w === 'Xing' || w === 'Info') { const F = u[x + 7], t = x + 8 + (F & 1 ? 4 : 0) + (F & 2 ? 4 : 0) + (F & 4 ? 100 : 0) + (F & 8 ? 4 : 0); lead = ((u[t + 21] << 4 | u[t + 22] >> 4) + 529) / f; i += size; continue; } }
    at.push(i); i += size;
  }
  if (at.length < 4) return null; at.push(Math.min(i, u.length)); const sec = n / hz; return { b, at, sec, lead, dur: (at.length - 1) * sec - lead };
}
// unpacks the seconds a..e: { x: the sound, from: the second its first point stands for }. Reckoned from its end, because browsers cut different bits off the beginning
async function piece(ac, f, a, e) { const n = f.at.length - 1, i = Math.max(0, Math.floor((a - REEL.before + f.lead) / f.sec)), j = Math.min(n, Math.ceil((e + REEL.after + f.lead) / f.sec) + 1), x = await ac.decodeAudioData(f.b.slice(f.at[i], f.at[j])); return { x, from: j * f.sec - f.lead - x.duration }; }
// how much later the second must be moved so that both say the same at second p
function lap(A, B, p) {
  const r = A.x.sampleRate, a = A.x.getChannelData(0), b = B.x.getChannelData(0), n = Math.floor(.02 * r), m = Math.floor(REEL.far * r), ia = Math.round((p - A.from) * r), ib = Math.round((p - B.from) * r); if (B.x.sampleRate !== r || ia < n || ia + n > a.length) return 0; let best = 0, top = -2;
  const like = d => { if (ib + d - n < 0 || ib + d + n > b.length) return -2; let s = 0, e = 1e-9, g = 1e-9; for (let k = -n; k < n; k += 3) { const y = a[ia + k], z = b[ib + d + k]; s += y * z; e += y * y; g += z * z; } return s / Math.sqrt(e * g); };
  // where it should be comes first: only a clearly better place is taken
  for (let d = 0; d <= m; d++) { const s = Math.max(like(d), like(-d)); if (s > top + .02) { top = s; best = like(d) >= like(-d) ? d : -d; } if (d > 3 && top > .995) break; } return top > .6 ? -best / r : 0;
}
export function reel(ac, f, { at = 0, loop = null, wait = false } = {}) {
  const out = ac.createGain(), S = REEL.slice, end = loop ? loop[1] : f.dur; let cur = null, nxt = null, asked = null, p = at, r = 1, want = 1, t0 = ac.currentTime, dead = false, stopAt = Infinity, clock = 0; const TAU = .06;
  const upto = q => { const e = (Math.floor(q / S + 1e-6) + 1) * S; return e > end - 1 ? end : e; };
  // where it is now: the speed goes over to a new one just as the browser's does
  const go = () => { const t = ac.currentTime, d = t - t0; if (!cur) { t0 = t; return; } if (d <= 0) return; const k = Math.exp(-d / TAU); p += want * d + (r - want) * TAU * (1 - k); r = want + (r - want) * k; t0 = t; };
  const node = (P, from, when, fade) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = P.x; s.playbackRate.value = r; if (fade) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(1, when + REEL.fade); } s.connect(g); g.connect(out); s.start(when, Math.max(0, from - P.from)); return { ...P, s, g, start: from, when }; };
  // the slice after this one is unpacked as soon as this one is heard
  const ask = () => { if (asked || cur.end >= end && !loop) return; const a = cur.end >= end ? loop[0] : cur.end, A = asked = { a, e: upto(a) }; piece(ac, f, a, A.e).then(P => { if (dead || asked !== A) return; const over = cur.end; A.P = P; if (a === over) P.from += lap(cur, P, over); }, () => { asked = null; }); };
  const undo = () => { if (!nxt) return; const t = ac.currentTime; nxt.s.stop(); nxt.g.disconnect(); cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(1, t); nxt = null; };
  const leave = n => { try { n.s.stop(); } catch (e) { } n.g.disconnect(); };
  function tick() {
    if (dead) return; const t = ac.currentTime; if (t >= stopAt) { shut(); return; } if (!cur || ac.state !== 'running') return; go();
    if (nxt && t > nxt.when + REEL.fade * 2) { leave(cur); if (nxt.start !== cur.end) p += nxt.start - cur.end; cur = nxt; nxt = null; asked = null; }
    ask(); if (!nxt && asked?.P) { const left = (cur.end - p) / want; if (left < REEL.ahead) { const when = t + Math.max(.01, left), late = (when - t - left) * want; nxt = node(asked.P, asked.a + late, when, true); nxt.start = asked.a; nxt.end = asked.e; nxt.s.playbackRate.value = want; cur.g.gain.setValueAtTime(1, when); cur.g.gain.linearRampToValueAtTime(0, when + REEL.fade); } }
    if (!loop && cur.end >= end && p > end) { shut(); me.onended?.(); }
  }
  function shut() { if (dead) return; dead = true; clearInterval(clock); if (cur) leave(cur); if (nxt) leave(nxt); cur = nxt = asked = null; out.disconnect(); }
  const me = { onended: null, connect(n) { out.connect(n); return n; }, disconnect() { shut(); }, stop(w = 0) { stopAt = w; if (w <= ac.currentTime) shut(); }, get pos() { go(); return p; }, get slices() { return [cur, nxt || asked?.P].filter(Boolean).length; }, get join() { return nxt ? [nxt.when, nxt.start] : null; },
    playbackRate: { setTargetAtTime(v) { if (dead || Math.abs(v - want) < 1e-4) return; go(); const w = ac.currentTime; want = v; /* the next one is already waiting for its moment: that moves with the speed */ const again = nxt && nxt.when > w + .04 && Math.abs(w + (cur.end - p) / v - nxt.when) > .002; if (again) undo(); for (const n of [cur, nxt]) n?.s.playbackRate.setTargetAtTime(v, w, TAU); if (!cur) r = v; if (again) tick(); } } };
  const e = upto(at), asking = ac.currentTime; piece(ac, f, at, e).then(P => { if (dead) return; const now = ac.currentTime; if (!wait) p = Math.min(at + (now - asking) * want, e - .1); r = want; cur = node(P, p, now + .005, false); cur.end = e; t0 = now + .005; tick(); }, () => { });
  clock = setInterval(tick, REEL.tick); return me;
}
