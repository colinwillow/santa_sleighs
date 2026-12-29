// UNPACKS AT ONCE, WITHOUT WAITING (the browser's own DecompressionStream only answers later). Raw deflate, the length is known beforehand.
//   inflate(packed: Uint8Array, out: Uint8Array) → out
const FAST = 10, LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// a code table: short codes are looked up in one go (symbol * 16 + bits), long ones counted through
function table(len, n) {
  const count = new Uint16Array(16), first = new Uint16Array(17), next = new Uint16Array(17), sym = new Uint16Array(n), fast = new Uint16Array(1 << FAST); for (let i = 0; i < n; i++) count[len[i]]++; count[0] = 0;
  let code = 0; const at = new Uint16Array(17); for (let b = 1; b < 16; b++) { code = code + count[b - 1] << 1; next[b] = code; at[b + 1] = at[b] + count[b]; } first.set(next); const pos = at.slice();
  for (let i = 0; i < n; i++) { const b = len[i]; if (!b) continue; sym[pos[b]++] = i; const c = next[b]++; if (b > FAST) continue; let r = 0; for (let j = 0; j < b; j++) r |= (c >> j & 1) << b - 1 - j; for (; r < 1 << FAST; r += 1 << b) fast[r] = i << 4 | b; }
  return { count, first, at, sym, fast };
}
let fixed = null;
export function inflate(src, out) {
  let p = 0, bits = 0, n = 0, o = 0, last = false; const end = src.length;
  const get = k => { while (n < k) { bits |= src[p++] << n; n += 8; } const v = bits & (1 << k) - 1; bits >>>= k; n -= k; return v; };
  const slow = t => { let c = 0; for (let b = 1; b < 16; b++) { c |= get(1); const i = c - t.first[b]; if (i >= 0 && i < t.count[b]) return t.sym[t.at[b] + i]; c <<= 1; } throw new Error('inflate'); };
  while (!last) {
    last = !!get(1); const kind = get(2); let L, D;
    if (kind === 0) { n = 0; bits = 0; const l = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + l), o); p += l; o += l; continue; }
    if (kind === 1) { if (!fixed) { const a = new Uint8Array(288).fill(8); a.fill(9, 144, 256); a.fill(7, 256, 280); fixed = [table(a, 288), table(new Uint8Array(30).fill(5), 30)]; } [L, D] = fixed; }
    else { const hl = get(5) + 257, hd = get(5) + 1, hc = get(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < hc; i++) cl[ORDER[i]] = get(3); const C = table(cl, 19), len = new Uint8Array(hl + hd); let i = 0; while (i < hl + hd) { const s = slow(C); if (s < 16) { len[i++] = s; continue; } const v = s === 16 ? len[i - 1] : 0; let r = s === 16 ? 3 + get(2) : s === 17 ? 3 + get(3) : 11 + get(7); while (r--) len[i++] = v; } L = table(len, hl); D = table(len.subarray(hl), hd); }
    const lf = L.fast, df = D.fast, M = (1 << FAST) - 1;
    for (;;) {
      while (n < 16 && p < end) { bits |= src[p++] << n; n += 8; }
      let e = lf[bits & M], s; if (e && (e & 15) <= n) { s = e >> 4; bits >>>= e & 15; n -= e & 15; } else s = slow(L);
      if (s < 256) { out[o++] = s; continue; } if (s === 256) break; s -= 257; let l = LB[s] + (LX[s] ? get(LX[s]) : 0);
      while (n < 16 && p < end) { bits |= src[p++] << n; n += 8; }
      e = df[bits & M]; if (e && (e & 15) <= n) { s = e >> 4; bits >>>= e & 15; n -= e & 15; } else s = slow(D);
      const d = DB[s] + (DX[s] ? get(DX[s]) : 0); if (d === 1) { out.fill(out[o - 1], o, o + l); o += l; } else if (d >= l && l > 24) { out.copyWithin(o, o - d, o - d + l); o += l; } else while (l--) { out[o] = out[o - d]; o++; }
    }
  }
  if (o !== out.length) throw new Error('inflate: ' + o + ' of ' + out.length); return out;
}
