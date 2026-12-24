// Test ground and catalogue, in the numbers of a plan: blocks of 48 m, corner radius .42 / .5 / .9, run 1.4 to 1.6. A 4th number on a corner = its height in metres.
const move = (p, dx, dz) => { const m = V => V.map(([x, z, ...r]) => [x + dx, z + dz, ...r]); return { ...p, STREETS: p.STREETS.map(([V, c]) => [m(V), c]), SIDE: p.SIDE.map(m), RUN: m(p.RUN) }; };
/* one hairpin, one crossing under the sled run, one T */
export const TEST = move({ STREETS: [[[[0, 0, 0], [3, 0, .5], [3, 1, .5], [0, 1, 0]], false]], SIDE: [[[1, 0], [1, 1]]], RUN: [[-.6, 1.75, 0], [3.2, -.55, 1.4], [6, -.55, 0]], ENDS: ['high', 'ramp'], PLACES: [] }, -3, -1);
/* every piece once: straight, corners 20 / 24 / 43 m, S-bend, hairpin, T, cross, street T, ramp, side street; run: straight, sweep, diagonal, ramp down, gate */
export const ALL = move({ STREETS: [[[[0, 0, 0], [2, 0, .42], [2, 1, .42], [4, 1, .5], [4, 2, .5], [2, 2, .5], [2, 3, .5], [5, 3, .9, 0], [5, 0, .9, 4], [7, 0, .42, 4], [7, 1, 0, 4]], false], [[[0, -1, 0], [0, 3, .42], [1, 3, .42], [1, 0, 0]], false]], SIDE: [[[0, 1], [1, 1]], [[-1, 2], [1, 2]]], RUN: [[-1.2, 4, 0], [2, 4, 1.4], [5.8, 1.6, 1.4], [8.6, 1.6, 0]], PLACES: [] }, -4, -1);
