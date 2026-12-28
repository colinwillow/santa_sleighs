// Half of every solid thing looks away from the lens: afar.js does not send that half (root.userData.facing). But cloth, paper and open tins are seen from behind as well, and those have to stay whole. Which they are is not guessed: tools/garage_behind.mjs looks at the room from everywhere and notes them: behind.bin.
//   const two = await behind();   two('room', meshes)   gives every mesh its userData.two: 1 for each triangle that is sent from whatever side one looks
// A thing that has changed since (another number of triangles, another place) has no note and is sent whole. After building in the garage: node tools/garage_behind.mjs
// always whole: its back is seen now and then from places the tool did not stand in
const BOTH = /^(vat_dial|vat_needle|pendant)/;
export const names = (id, list) => { const n = {}; return list.map(m => { const g = m.geometry; if (!g.attributes.aK || g.index) return null; const a = g.attributes.position.array, k = [id, m.parent.name, g.attributes.position.count / 3, ...[0, 1, 2].map(i => Math.round(a[i] * 50))].join('|'); n[k] = (n[k] || 0) + 1; return k + '|' + n[k]; }); };
export async function behind() {
  const b = await fetch(new URL('./behind.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); if (!b) return () => {};
  const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), B = new Uint8Array(b, 4 + n);
  return (id, list) => names(id, list).forEach((k, i) => { const o = k && H[k]; if (o === undefined || o === null) return; const c = list[i].geometry.attributes.position.count / 3, two = new Uint8Array(c); if (BOTH.test(list[i].parent.name)) two.fill(1); else if (o >= 0) for (let j = 0; j < c; j++) two[j] = B[o + (j >> 3)] >> (j & 7) & 1; list[i].userData.two = two; });
}
