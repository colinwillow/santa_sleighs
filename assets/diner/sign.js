// DINER in red glass on the edge of the roof. The E is dying. Glass and glow come from the title screen's neon maker.
import * as T from 'three';
import { INK } from '../../pieces/corner/build.js';
import { layout, dist, loops, area } from '../../pieces/corner/title/letters.js';
import { Neon } from '../../pieces/corner/title/neon.js';
const shp = Ls => Ls.filter(L => area(L) > 0).map(L => { const s = new T.Shape(L.map(p => new T.Vector2(...p))); s.holes = Ls.filter(q => area(q) < 0).map(q => new T.Path(q.map(p => new T.Vector2(...p)))); return s; });
export const BAD = 3;
// draws the letters into B (the part they stand on) and gives back a function that makes the glass
export function sign(B, word = 'DINER', size = 1.02, dark = false) {
  const N = new Neon(), { letters, w } = layout(word, .62, 0), s = size, top = .17;
  letters.forEach((L, i) => {
    const f0 = dist(L.strokes), ox = -w / 2, f = (x, y) => f0(x / s - ox, y / s) * s, bx = [(L.x + ox - .3) * s, -.3 * s, (L.x + L.w + ox + .3) * s, 1.3 * s], off = dark || i === BAD, jig = [.012, -.01, .008, -.035, .014][i % 5];
    B.push(0, 0, 0, 0, 0, jig); N.m.makeRotationZ(jig); const Ls = loops(f, bx, .165 * s, .034, .009), S = shp(Ls);
    for (const q of S) { B.add(new T.ExtrudeGeometry(q, { depth: .2, bevelEnabled: false }), { c: off ? 0x2a2b26 : 0x6a1c15, t: 'metal', e: off ? 0 : .45, ink: .014, ang: 40 }); const g = new T.ShapeGeometry(q); g.translate(0, 0, .203); B.add(g, { c: off ? 0x30312a : 0x5e1812, e: off ? 0 : .7, ink: 0 }); }
    for (const q of loops(f, bx, .135 * s, .034, .009)) B.path([...q, q[0]].map(p => [...p, .206]), .009, off ? INK : 0x5e130e, 0);
    for (const q of loops(f, bx, .075 * s, .026, .004)) { N.tube(q, .245, .021, i, 0, true, 3); if (off) B.path([...q, q[0]].map(p => [...p, .21]), .012, INK, 0); }
    N.glow((x, y) => Math.max(0, f(x, y) - .165 * s), [bx[0] - .25, bx[1] - .25, bx[2] + .25, bx[3] + .25], .42, -.02, i, 0, .6); N.glow((x, y) => Math.max(0, f(x, y) - .075), bx, .13, .212, i, 0, .75);
    // feet, clamps, the box that feeds it
    for (const q of [L.x + ox + .02, L.x + ox + L.w - .02]) B.box(q * s - .022, q * s + .022, -.42, -.1, .05, .1, { c: 0x4a4a3f, t: 'metal', ink: .008 }); B.pop();
  });
  B.box(-w / 2 * s - .2, w / 2 * s + .2, -.44, -.36, .02, .14, { c: 0x5d5c4d, t: 'metal', ink: .012 }); B.box(-w / 2 * s - .1, w / 2 * s + .1, .3, .34, -.08, -.04, { c: 0x4a4a3f, t: 'metal', ink: .008 });
  const x4 = (letters[Math.min(BAD, letters.length - 1)].x - w / 2) * s; B.cable([x4 + .1, .1, .0], [x4 + .62, -.38, .16], .22, .022, .01, 8, 0x1d1a14); B.cable([x4 + .3, -.1, .2], [x4 + .36, -.62, .24], .02, .02, .05, 5, 0x1d1a14);
  return () => { const tex = new T.DataTexture(new Uint8Array([200, 60, 40, 255]), 1, 1); tex.needsUpdate = true; const v = new Float32Array(32).fill(dark ? 0 : 1), ms = N.meshes(tex); for (const m of ms) m.material.uniforms.uL = { value: v }; if (dark) ms[1].visible = false; return { ms, v }; };
}
// how a tired tube behaves: long dark, a few stutters, sometimes it nearly makes it
export function dying() { let t = 0, next = 1.5, run = null; return dt => { t += dt; if (!run && t > next) { const n = 3 + Math.random() * 6 | 0; run = []; let a = 0; for (let i = 0; i < n; i++) { const l = .03 + Math.random() * .08; run.push([a, a + l, .35 + Math.random() * .5]); a += l + .03 + Math.random() * .2; } if (Math.random() < .4) run.push([a, a + .7 + Math.random(), .95]); t = 0; } if (!run) return .0; const e = run.find(r => t >= r[0] && t < r[1]); if (t > run.at(-1)[1]) { run = null; t = 0; next = 2.5 + Math.random() * 7; } return e ? e[2] : 0; }; }
