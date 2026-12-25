// The light files (light.js) a third smaller on the line, nothing lost: corners that are the same are sent once with a list of which goes where, and the numbers of one kind lie together. pack() before the gzip, unpack() after it. A file without the mark passes through as it is.
// node pieces/corner/place/pack.js packs every file in light/ that is not packed yet, and checks that it comes back the same (but -0 as 0).
const MARK = 0x3150434c, PER = 24, INK = 21, head = D => { const n = D.getUint32(0, true); return [4 + n, JSON.parse(new TextDecoder().decode(new Uint8Array(D.buffer, D.byteOffset + 4, n)))]; };
const each = (h, fill, ink) => { for (const [, , , L] of h) for (const q of ['hi', 'lo']) { for (const f of L[q][0]) fill(f[3]); ink(L[q][1] * INK); } };
export function pack(raw) {
  const D = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), [o0, h] = head(D), at = [], one = [], ink = []; let o = o0;
  each(h, c => { const seen = new Map(); for (let i = 0; i < c; i++, o += PER) { const k = String.fromCharCode(...raw.subarray(o, o + PER)); let j = seen.get(k); const top = seen.size; if (j === undefined) { seen.set(k, j = top); one.push(o); } at.push(top - j); } }, n => { ink.push(raw.subarray(o, o + n)); o += n; });
  const N = at.length, M = one.length, nk = ink.reduce((s, x) => s + x.length, 0), out = new Uint8Array(12 + o0 + N * 3 + M * PER + nk), E = new DataView(out.buffer); E.setUint32(0, MARK, true); E.setUint32(4, N, true); E.setUint32(8, M, true); out.set(raw.subarray(0, o0), 12); let p = 12 + o0;
  for (let b = 0; b < 3; b++) for (let i = 0; i < N; i++) out[p++] = at[i] >> 8 * b;
  // the place on the painted sheet as whole numbers (1/4096) instead of floats
  const v = new Uint8Array(PER), V = new DataView(v.buffer); for (let i = 0; i < M; i++) { v.set(raw.subarray(one[i], one[i] + PER)); for (const e of [12, 16]) V.setInt32(e, Math.round(V.getFloat32(e, true) * 4096), true); for (let b = 0; b < PER; b++) out[p + b * M + i] = v[b]; } p += M * PER;
  for (const x of ink) { out.set(x, p); p += x.length; } return out;
}
export function unpack(buf) {
  const F = new DataView(buf); if (F.getUint32(0, true) !== MARK) return buf; const B = new Uint8Array(buf), N = F.getUint32(4, true), M = F.getUint32(8, true), [o0, h] = head(new DataView(buf, 12)), a = 12 + o0, m = a + N * 3; let k = m + M * PER, o = o0, i = 0, base = 0;
  const one = new Uint8Array(M * PER), V = new DataView(one.buffer); for (let b = 0; b < PER; b++) for (let j = 0, s = m + b * M; j < M; j++) one[j * PER + b] = B[s + j]; for (let j = 0; j < M; j++) for (const e of [12, 16]) V.setFloat32(j * PER + e, V.getInt32(j * PER + e, true) / 4096, true);
  const out = new Uint8Array(o0 + N * PER + (B.length - k)); out.set(B.subarray(12, a));
  each(h, c => { let top = 0; for (const z = i + c; i < z; i++, o += PER) { const d = B[a + i] | B[a + N + i] << 8 | B[a + 2 * N + i] << 16, s = (base + top - d) * PER; if (!d) top++; for (let b = 0; b < PER; b++) out[o + b] = one[s + b]; } base += top; }, n => { out.set(B.subarray(k, k + n), o); k += n; o += n; });
  return out.buffer;
}
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('place/pack.js')) {
  const fs = await import('fs'), z = await import('zlib'), dir = new URL('./light/', import.meta.url);
  for (const f of fs.readdirSync(dir, { recursive: true })) { if (!f.endsWith('.bin')) continue; const was = fs.readFileSync(new URL(f, dir)), raw = new Uint8Array(z.gunzipSync(was)); if (new DataView(raw.buffer).getUint32(0, true) === MARK) continue; const p = pack(raw), back = new Uint8Array(unpack(p.buffer)); let bad = back.length !== raw.length; for (let i = 0; i < raw.length; i++) if (back[i] !== raw[i] && !(raw[i] === 128 && !back[i])) bad = true; if (bad) { console.log(f, 'DOES NOT COME BACK THE SAME, left alone'); continue; } const b = z.gzipSync(p, { level: 9 }); fs.writeFileSync(new URL(f, dir), b); console.log(f, was.length >> 10, '->', b.length >> 10, 'KB'); }
}
