// The street of pieces/corner asleep: every house but the one with the porch lies dark, no window, no bulb. wake(t) lights them house by house up the street, the way ../houses/given.js does it for the houses that can be delivered to.
// Only the colours of what glows are changed, and only at the moment a house comes on.
const GAP = .42, FLICK = [0, .07, .2];
// lit: they stay lit until sleep(t) puts them out, the farthest first.
export function dark(S, lit) {
  const groups = new Map(), seen = new Set(), put = (k, z, g, x) => { const G = groups.get(k) || groups.set(k, { z, n: 0, m: new Map() }).get(k); (G.m.get(g) || G.m.set(g, []).get(g)).push(x); };
  // S.street, when somebody has noted it (home/opening.js): while he is in a room the street is out of the scene
  const end = S.scene.children.indexOf(S.man), roots = S.street || S.scene.children.slice(0, end < 0 ? undefined : end);
  for (const r of roots) r.traverse(o => { const g = o.geometry, K = g?.attributes.aK, C = g?.attributes.color, P = g?.attributes.position; if (!K || !C || g.index || seen.has(g)) return; seen.add(g); let hit = false; o.updateWorldMatrix(true, false); const M = o.matrixWorld.elements;
    for (let i = 0; i < K.count; i += 3) { const e = K.array[i * 4 + 1], L = K.array[i * 4]; if (!(L === 100 && e >= 80) && !(L === 50 && e >= 190)) continue; const px = P.getX(i), pz = P.getZ(i), x = px * M[0] + pz * M[8] + M[12], z = px * M[2] + pz * M[10] + M[14]; if ((z > -10.5 && z < 3) || Math.abs(x) > 9) continue; hit = true; const bulb = L === 50, h = Math.round(z / 7), key = `${x < 0 ? 'l' : 'r'}${h}${bulb ? 'b' : ''}`;
      for (let j = i; j < i + 3; j++) { const c = [C.array[j * 4], C.array[j * 4 + 1], C.array[j * 4 + 2]]; put(key, h * 7, g, [j, [L, e, ...c], bulb ? [L, 0, c[0] * .3, c[1] * .36, c[2] * .42] : [101, 0, ...c]]); } }
    // layer 101: the same painted window with nobody in
    const m = o.material; if (hit && m.fragmentShader && !m.fragmentShader.includes('k>100.')) { m.fragmentShader = m.fragmentShader.replace('vec3 N=normalize(vN)', 'if(k>100.){ float w=smoothstep(.12,.34,a.r-a.b); a=mix(a,vec3(.085,.155,.14)+a.g*vec3(.08,.13,.105),w); } vec3 N=normalize(vN)'); m.needsUpdate = true; } });
  const paint = (G, on) => { if (G.on === on) return; G.on = on; for (const [g, l] of G.m) { const K = g.attributes.aK, C = g.attributes.color; for (const [i, a, b] of l) { const s = on ? a : b; K.array[i * 4] = s[0]; K.array[i * 4 + 1] = s[1]; C.array[i * 4] = s[2]; C.array[i * 4 + 1] = s[3]; C.array[i * 4 + 2] = s[4]; } K.needsUpdate = C.needsUpdate = true; } };
  const list = [...groups].map(([k, G]) => ({ ...G, t: Math.max(0, (Math.abs(G.z + 14) / 7) * 2 * GAP) + (k[0] === 'r' ? GAP : 0) + (k.endsWith('b') ? .3 : 0), on: true }));
  const all = on => list.forEach(G => paint(G, on)); if (!lit) all(false);
  const last = Math.max(...list.map(G => G.t));
  // t: seconds since the first house
  return { list, all, sleep(t) { for (const G of list) if (t > (last - G.t) * .55) paint(G, false); }, wake(t) { for (const G of list) { const u = t - G.t; paint(G, u >= FLICK[2] || (u >= FLICK[0] && u < FLICK[1])); } } };
}
