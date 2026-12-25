// A big picture for the graphics card, without a stop in the game. Reading it happens beside the game (a worker); while he plays it goes over in strips, one a frame, instead of 2000 x 2000 points in one go.
//   const t = await picture(url, { anisotropy: 4, type })      t = an ordinary three.js texture to look at, no flip, clamped
// Before the street stands (LOOK.play is false) nobody sees a stop: then in one go, that is quicker. A browser that lacks something gets it the old way.
import * as T from 'three';
export const LOOK = { r: null, play: false };
const frame = () => new Promise(k => { let on = true; const go = () => { if (on) { on = false; k(); } }; requestAnimationFrame(go); setTimeout(go, 200); });
const WORK = `onmessage = async e => { const { id, src, step } = e.data; try { const n = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, a = await fetch(src); if (!a.ok) throw a.status; const b = await createImageBitmap(await a.blob(), n), l = []; for (let y = 0; y < b.height; y += step) l.push(await createImageBitmap(b, 0, y, b.width, Math.min(step, b.height - y), n)); postMessage({ id, W: b.width, H: b.height, l }, l); b.close(); } catch (x) { postMessage({ id, bad: String(x) }); } }`;
let job = null, no = 0; const wait = new Map();
function ask(src, step) {
  if (!job) { job = new Worker(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' }))); job.onmessage = e => { const k = wait.get(e.data.id); wait.delete(e.data.id); k?.(e.data); }; job.onerror = () => { for (const k of wait.values()) k({ bad: 1 }); wait.clear(); }; }
  return new Promise(k => { const id = ++no; wait.set(id, k); setTimeout(() => { if (wait.delete(id)) k({ bad: 'late' }); }, 20000); job.postMessage({ id, src, step }); });
}
// one picture after the other, or two would share a frame
let line = Promise.resolve();
const whole = async (src, o) => { const i = await new Promise((k, x) => { const i = new Image(); i.onload = () => k(i); i.onerror = x; i.src = src; }); await i.decode?.().catch(() => {}); const t = new T.Texture(i); t.flipY = false; t.premultiplyAlpha = false; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = o.anisotropy || 4; if (o.type) t.type = o.type; t.needsUpdate = true; return t; };
async function strips(src, o) {
  const r = LOOK.r, gl = r.getContext(), G = gl.TEXTURE_2D, m = await ask(src, 128); if (m.bad) throw m.bad;
  const small = o.type === T.UnsignedShort5551Type, kind = small ? gl.UNSIGNED_SHORT_5_5_5_1 : gl.UNSIGNED_BYTE; let t = gl.createTexture();
  const bind = () => { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(G, t); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE], [gl.UNPACK_ALIGNMENT, 4]]) gl.pixelStorei(k, v); };
  try {
    bind(); gl.texStorage2D(G, Math.floor(Math.log2(Math.max(m.W, m.H))) + 1, small ? gl.RGB5_A1 : gl.RGBA8, m.W, m.H);
    gl.texParameteri(G, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(G, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(G, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(G, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(G, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.anisotropy || 4, r.capabilities.getMaxAnisotropy())); r.state.unbindTexture();
    let y = 0; for (const c of m.l) { await frame(); bind(); gl.texSubImage2D(G, 0, 0, y, c.width, c.height, gl.RGBA, kind, c); r.state.unbindTexture(); y += c.height; c.close(); }
    await frame(); bind(); gl.generateMipmap(G); r.state.unbindTexture(); const x = new T.ExternalTexture(t); t = null; return x;
  } finally { if (t) gl.deleteTexture(t); }
}
export function picture(src, o = {}) {
  const can = LOOK.r && T.ExternalTexture && self.createImageBitmap && self.Worker;
  // asked for while loading: over to the graphics card at once, not when it is first seen. If the game has begun meanwhile, in strips after all
  if (!LOOK.play || !can) return whole(src, o).then(t => { if (!LOOK.play) { LOOK.r?.initTexture(t); return t; } if (!can) return t; t.dispose(); return later(src, o); });
  return later(src, o);
}
function later(src, o) {
  const mine = line.then(() => strips(src, o)).catch(() => whole(src, o)); line = mine.catch(() => {}); return mine;
}
