// A big picture handed to the graphics card in strips, one per frame, instead of 2048 x 2048 in one go (that was the hitch while the rooms were made).
// Reading the file, the smaller sizes and the cutting happen in a worker, beside the game. When something here is missing in a browser the picture goes the old way.
import * as T from 'three';
const frame = () => new Promise(requestAnimationFrame);
const WORK = `onmessage = async e => { try { const { src, step } = e.data, n = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let b = await createImageBitmap(await (await fetch(src)).blob(), n); postMessage({ W: b.width, H: b.height });
  for (let l = 0, w = b.width; ; l++) { for (let y = 0; y < w; y += step) { const h = Math.min(step, w - y), c = await createImageBitmap(b, 0, y, w, h, n); postMessage({ l, y, w, h, c }, [c]); } if (w === 1) break; w >>= 1; const s = await createImageBitmap(b, { ...n, resizeWidth: w, resizeHeight: w, resizeQuality: 'medium' }); b.close(); b = s; } postMessage({ end: 1 }); } catch (x) { postMessage({ bad: String(x) }); } }`;
export async function strips(r, x, step = 128) {
  const gl = r.getContext(), i = x.image, W = i.width, G = gl.TEXTURE_2D; let t = null, job = null, url = null;
  if (!T.ExternalTexture || !self.createImageBitmap || !self.Worker) return x;
  try {
    const levels = Math.log2(W) + 1; if (levels % 1 || i.height !== W) return x;
    const bind = () => { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(G, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); };
    t = gl.createTexture(); bind(); gl.texStorage2D(G, levels, gl.RGBA8, W, W);
    gl.texParameteri(G, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(G, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(G, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(G, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(G, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(x.anisotropy, r.capabilities.getMaxAnisotropy()));
    r.state.unbindTexture();
    const got = []; let wake = null; url = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); job = new Worker(url);
    job.onmessage = e => { got.push(e.data); wake?.(); }; job.onerror = () => { got.push({ bad: 1 }); wake?.(); }; job.postMessage({ src: i.src, step });
    for (let end = false; !end;) {
      if (!got.length) { const late = await Promise.race([new Promise(k => { wake = k; }), new Promise(k => setTimeout(k, 8000, 1))]); wake = null; if (late) throw 0; }
      const m = got.shift(); if (m.bad || m.W && (m.W !== W || m.H !== W)) throw 0; if (m.end) { end = true; continue; } if (!m.c) continue;
      if (m.w > 64) await frame(); bind(); gl.texSubImage2D(G, m.l, 0, m.y, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, m.c); r.state.unbindTexture(); m.c.close();
    }
    return new T.ExternalTexture(t);
  } catch { if (t) gl.deleteTexture(t); return x; } finally { job?.terminate(); if (url) URL.revokeObjectURL(url); }
}
