// WHAT THE PAGE HOLDS IN THE GRAPHICS CARD, counted at the WebGL calls (only the rare ones: a new picture, a new buffer; nothing per draw). Imported before anything makes a renderer.
//   VITALS.tex / buf / rb / audio   megabytes now;   VITALS.peak   the most there ever was in pictures;   VITALS.textures()   [[MB, name], ...], biggest first
// LEAN = a phone: big painted sheets only for what is near (pieces/corner/strips.js, SHEETS), pictures let go of once they are in the graphics card, every sound decoded once and at 32 kHz. ?lean=1 / ?lean=0
const q = new URLSearchParams(location.search), M = 1048576;
export const LEAN = window.LEAN = q.has('lean') ? q.get('lean') !== '0' : matchMedia('(pointer: coarse)').matches;
const n = { tex: 0, buf: 0, rb: 0, audio: 0, peak: 0, at: 0 }, list = new Set();
export const VITALS = window.VITALS = { now: () => window.ALIVE?.now(), get log() { return window.ALIVE; }, get tex() { return n.tex / M; }, get buf() { return n.buf / M; }, get rb() { return n.rb / M; }, get audio() { return n.audio / M; }, get peak() { return n.peak / M; }, get peakAt() { return n.at; }, get lean() { return LEAN; },
  textures: () => [...list].map(r => r.deref()).filter(t => t?.mb).map(t => [+(t.mb / M).toFixed(1), (t.src || '?').split('?')[0].split('/').slice(-2).join('/')]).sort((a, b) => b[0] - a[0]) };
const BPP = { 0x8058: 4, 0x8C43: 4, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x1907: 3, 0x822D: 2, 0x822E: 4, 0x8CAD: 8 }, HELD = { 0x0DE1: 0x8069, 0x8513: 0x8514, 0x806F: 0x806A, 0x8C1A: 0x8C1D, 0x8892: 0x8894, 0x8893: 0x8895, 0x8A11: 0x8A28, 0x88EB: 0x88ED, 0x88EC: 0x88EF, 0x8F36: 0x8F36, 0x8F37: 0x8F37 };
const cube = t => t >= 0x8515 && t <= 0x851A, bound = (g, t) => { const k = HELD[cube(t) ? 0x8513 : t]; return k ? g.getParameter(k) : null; };
const count = (t, bytes, k) => { if (!t) return; const L = t.lv ||= {}, d = bytes - (L[k] || 0); L[k] = bytes; if (!t.mb) list.add(new WeakRef(t)); t.mb = (t.mb || 0) + d; n.tex += d; if (d > 4 * M && window.ALIVE) queueMicrotask(() => ALIVE.note((bytes / M).toFixed(0) + ' MB picture ' + (t.src || '').split('?')[0].split('/').slice(-2).join('/') + ' -> ' + (n.tex / M).toFixed(0))); if (n.tex > n.peak) { n.peak = n.tex; n.at = performance.now() / 1000; } };
const P = window.WebGL2RenderingContext?.prototype;
if (P && !P.vitals) {
  P.vitals = 1; const on = (name, f) => { const o = P[name]; P[name] = function (...a) { try { f(this, a); } catch (e) { } return o.apply(this, a); }; };
  const levels = (l, w, h, b) => { let s = 0; for (let i = 0; i < l; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * b; return s; };
  on('texStorage2D', (g, a) => count(bound(g, a[0]), levels(a[1], a[3], a[4], BPP[a[2]] || 4) * (a[0] === 0x8513 ? 6 : 1), 's'));
  on('texStorage3D', (g, a) => count(bound(g, a[0]), levels(a[1], a[3], a[4], BPP[a[2]] || 4) * a[5], 's'));
  on('texImage2D', (g, a) => { const i = a.length < 9 ? a[5] : null, t = bound(g, a[0]); if (i?.src) t.src = i.currentSrc || i.src; count(t, (i ? (i.videoWidth || i.width) * (i.videoHeight || i.height) : a[3] * a[4]) * (BPP[a[2]] || 4), a[0] + ':' + a[1]); });
  on('texSubImage2D', (g, a) => { const i = a.length < 9 && a[6]; if (i?.src) { const t = bound(g, a[0]); if (t) t.src = i.currentSrc || i.src; } });
  on('generateMipmap', (g, a) => { const t = bound(g, a[0]); if (t?.lv && !t.lv.s) count(t, Object.entries(t.lv).reduce((s, [k, b]) => k === 'm' ? s : s + b, 0) / 3, 'm'); });
  on('deleteTexture', (g, a) => { const t = a[0]; if (t?.mb) { n.tex -= t.mb; t.mb = 0; t.lv = null; for (const r of list) { const x = r.deref(); if (!x || x === t) list.delete(r); } } });
  on('bufferData', (g, a) => { const b = bound(g, a[0]); if (!b) return; const s = typeof a[1] === 'number' ? a[1] : a[1]?.byteLength || 0; n.buf += s - (b.mb || 0); b.mb = s; });
  on('deleteBuffer', (g, a) => { if (a[0]?.mb) { n.buf -= a[0].mb; a[0].mb = 0; } });
  const store = (g, w, h, k) => { const b = g.getParameter(0x8CA7); if (b) { const s = w * h * 4 * k; n.rb += s - (b.mb || 0); b.mb = s; } };
  on('renderbufferStorage', (g, a) => store(g, a[2], a[3], 1)); on('renderbufferStorageMultisample', (g, a) => store(g, a[3], a[4], Math.max(1, a[1]))); on('deleteRenderbuffer', (g, a) => { if (a[0]?.mb) { n.rb -= a[0].mb; a[0].mb = 0; } });
}
// ---- sounds. Several parts of the game ask for the same recording: whoever comes second gets the one that is there. On a phone at 32,000 points a second instead of 44,100 or 48,000 (up to 16 kHz, all there is in our mp3s that anybody hears)
const AC = window.BaseAudioContext?.prototype;
if (AC && !AC.vitals) {
  AC.vitals = 1; const D = AC.decodeAudioData, had = new Map(), gone = window.FinalizationRegistry && new FinalizationRegistry(([b, k]) => { n.audio -= b; if (had.get(k)?.deref && !had.get(k).deref()) had.delete(k); }); let off = null;
  const key = b => { if (b.byteLength < 64) return null; const v = new DataView(b), l = b.byteLength; let h = 0; for (let i = 0; i < 64; i++) h = Math.imul(h ^ v.getUint32(Math.floor(i / 64 * (l - 4))), 16777619) + 1 | 0; return l + ':' + h; };
  const one = (ac, b) => new Promise((ok, no) => { const p = D.call(ac, b, ok, no); p?.catch?.(() => { }); });
  const decode = async (ac, b) => { const k = key(b), h = k && had.get(k), x = h && (h.deref ? h.deref() : await h); if (x) return x;
    const p = (async () => { let r = null; if (LEAN && ac.sampleRate > 32000) try { off ||= new OfflineAudioContext(1, 1, 32000); r = await one(off, b.slice(0)); } catch (e) { r = null; } r ||= await one(ac, b); const s = r.length * r.numberOfChannels * 4; n.audio += s; gone?.register(r, [s, k]); if (k) window.WeakRef ? had.set(k, new WeakRef(r)) : had.delete(k); return r; })();
    if (k) { had.set(k, p); p.catch(() => had.delete(k)); } return p; };
  AC.decodeAudioData = function (b, ok, no) { const p = decode(this, b); if (ok || no) p.then(x => ok?.(x), e => no?.(e)); return p; };
}
