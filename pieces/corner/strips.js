// A big picture for the graphics card, without a stop in the game. Reading it happens beside the game (a worker); while he plays it goes over in strips, one a frame, instead of 2000 x 2000 points in one go.
//   const t = await picture(url, { anisotropy: 4, type })      t = an ordinary three.js texture to look at, no flip, clamped
// Before the street stands (LOOK.play is false) nobody sees a stop: then in one go, that is quicker. A browser that lacks something gets it the old way.
import * as T from 'three';
export const LOOK = { r: null, play: false, soft: false, calm: null };
const frame = () => new Promise(k => { let on = true; const go = () => { if (on) { on = false; k(); } }; requestAnimationFrame(go); setTimeout(go, 200); });
const WORK = `onmessage = async e => { const { id, src, step } = e.data; try { const n = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, a = await fetch(src); if (!a.ok) throw a.status; const b = await createImageBitmap(await a.blob(), n), l = []; for (let y = 0; y < b.height; y += step) l.push(await createImageBitmap(b, 0, y, b.width, Math.min(step, b.height - y), n)); postMessage({ id, W: b.width, H: b.height, l }, l); b.close(); } catch (x) { postMessage({ id, bad: String(x) }); } }`;
let job = null, no = 0; const wait = new Map();
function ask(src, step) {
  if (!job) { job = new Worker(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' }))); job.onmessage = e => { const k = wait.get(e.data.id); wait.delete(e.data.id); k?.(e.data); }; job.onerror = () => { for (const k of wait.values()) k({ bad: 1 }); wait.clear(); }; }
  return new Promise(k => { const id = ++no; wait.set(id, k); setTimeout(() => { if (wait.delete(id)) k({ bad: 'late' }); }, 20000); job.postMessage({ id, src, step }); });
}
// for what is only nicer, not needed (sharpen): three frames apart, never in a fight, not while the camera turns (at most 3 s of waiting for that), and after everything somebody asked for
let asked = 0; const quiet = async () => { const t = performance.now(); for (let ok = 0; ;) { await frame(); const c = LOOK.calm?.() || 0; ok = c || asked ? 0 : ok + 1; if (ok > 2 || !asked && c === 1 && performance.now() - t > 3000) return; } };
// one picture after the other, or two would share a frame
let line = Promise.resolve();
// A picture that fails or never answers does not stop the game: flat paint in its place, and the picture itself as soon as it does come. Late = nothing at all has moved for 10 s behind the loading picture (title/guard.js), elsewhere 30 s
const paint = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#8d8069'; x.fillRect(0, 0, 4, 4); return c; }, late = t0 => window.GUARD?.idle ? window.GUARD.idle() > 10 : performance.now() - t0 > 30000;
const load = (src, again) => new Promise((k, x) => { const i = new Image(); i.onload = () => i.decode ? i.decode().catch(() => {}).then(() => k(i)) : k(i); i.onerror = () => again ? setTimeout(() => load(src, 0).then(k, x), 4000) : x(src); i.src = src; });
const whole = async (src, o) => {
  let t = null, dead = false; const t0 = performance.now(), p = load(src, 1), i = await Promise.race([p.catch(() => 0), new Promise(k => { const w = setInterval(() => { if (t) clearInterval(w); else if (late(t0)) { clearInterval(w); k(0); } }, 500); })]);
  t = new T.Texture(i || paint()); if (!i) { console.warn('no picture yet', src); t.addEventListener('dispose', () => { if (!swap) dead = true; }); } let swap = false; if (!i) p.then(n => { if (dead) return; swap = true; t.dispose(); swap = false; t.image = n; t.needsUpdate = true; }).catch(() => {});
  t.flipY = false; t.premultiplyAlpha = false; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = o.anisotropy || 4; if (o.type) t.type = o.type; t.needsUpdate = true; return t; };
async function strips(src, o) {
  const r = LOOK.r, gl = r.getContext(), G = gl.TEXTURE_2D, next = o.gently ? quiet : frame; if (o.gently) await quiet(); const m = await ask(src, 128); if (m.bad) throw m.bad;
  const small = o.type === T.UnsignedShort5551Type, kind = small ? gl.UNSIGNED_SHORT_5_5_5_1 : gl.UNSIGNED_BYTE; let t = gl.createTexture();
  const bind = () => { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(G, t); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4]]) gl.pixelStorei(k, v); };
  try {
    bind(); gl.texStorage2D(G, Math.floor(Math.log2(Math.max(m.W, m.H))) + 1, small ? gl.RGB5_A1 : gl.RGBA8, m.W, m.H);
    gl.texParameteri(G, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(G, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(G, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(G, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(G, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.anisotropy || 4, r.capabilities.getMaxAnisotropy())); r.state.unbindTexture();
    let y = 0; for (const c of m.l) { await next(); bind(); gl.texSubImage2D(G, 0, 0, y, c.width, c.height, gl.RGBA, kind, c); r.state.unbindTexture(); y += c.height; c.close(); }
    await next(); bind(); gl.generateMipmap(G); r.state.unbindTexture(); const x = new T.ExternalTexture(t); t = null; return x;
  } finally { if (t) gl.deleteTexture(t); }
}
export function picture(src, o = {}) {
  const can = LOOK.r && T.ExternalTexture && self.createImageBitmap && self.Worker;
  // asked for while loading: over to the graphics card at once, not when it is first seen. If the game has begun meanwhile, in strips after all
  if (!LOOK.play || !can) return whole(src, o).then(t => { if (!LOOK.play) { LOOK.r?.initTexture(t); return t; } if (!can) return t; t.dispose(); return later(src, o); });
  return later(src, o);
}
function later(src, o) {
  asked++; const mine = line.then(() => strips(src, o)).catch(() => whole(src, o)).finally(() => asked--); line = mine.catch(() => {}); return mine;
}

// The painted sheet of a set (plates.webp, 2048 x 2048) into u.value. With LOOK.soft (street.html, never for the shooting tools; ?small=1 / ?small=0) the start takes the small copy (tools/small.py), a tenth of the size, and sharpen() puts the real ones in its place as soon as he plays, one after the other. Every material has to share the one u.
const due = [];
export async function sheet(src, u) {
  if (LOOK.soft && !LOOK.play && !await kept(src)) try { u.value = await picture(src.replace('.webp', '_s.webp')); due.push([src, u]); if (LOOK.play) sharpen(); return; } catch { }
  u.value = await picture(src);
}
// already on his phone from last time: then sharp at once
const kept = src => Promise.race([fetch(src, { cache: 'only-if-cached', mode: 'same-origin' }).then(r => { r.body?.cancel(); return r.ok; }).catch(() => false), new Promise(k => setTimeout(k, 300, false))]);
let busy = false;
export async function sharpen() {
  if (busy) return; busy = true;
  for (let d; d = due.shift();) { const [src, u] = d, was = u.value; try { const can = LOOK.r && T.ExternalTexture && self.createImageBitmap && self.Worker, t = await (can ? strips(src, { gently: true }).catch(() => strips(src, { gently: true })) : whole(src, {})); if (u.value === was) { u.value = t; was.dispose(); } else t.dispose(); } catch { } }
  busy = false;
}
// a person's model, packed (.glz, tools/small.py); a browser that cannot unpack it, or no such file: the plain one
export async function glb(L, src) {
  try { const r = await fetch(src.replace('.glb', '.glz')); if (!r.ok) throw 0; return await L.parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), src.slice(0, src.lastIndexOf('/') + 1)); } catch { return L.loadAsync(src); }
}
