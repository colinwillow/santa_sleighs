// Things that notice Santa. In ready(A): meet(A, [{ at: [x, y, z], r, go(inside, A) }]) in the asset's own axes; then every frame, in world positions: A.meet(santa.pos, cam.position). go is told once when he comes within r metres and once when he leaves. Either may be missing.
import * as T from 'three';
export function meet(A, list) {
  const inv = new T.Matrix4(), p = new T.Vector3(), is = list.map(() => false), was = A.meet;
  A.meet = (who, cam) => { was?.(who, cam); A.root.updateWorldMatrix(true, false); if (who) p.copy(who).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); list.forEach((n, i) => { const d = who ? Math.hypot(p.x - n.at[0], p.z - n.at[2]) : 99, k = d < n.r + (is[i] ? .35 : 0) && Math.abs(p.y - n.at[1]) < 3; if (k !== is[i]) { is[i] = k; n.go(k, A); } }); }; return A;
}
// ---- light on the wet road, drawn flat. A column of broken strips per light, on the road at height 0. A mirror picture lies on the line from the foot of the light to the foot of the camera, h / (h + c) of the way: so a column only has to turn towards the camera and stretch, and it is right from everywhere. Snow beside the road is higher and covers it by itself.
const EYE = 2.5, col = [];
// L: [{ n, at: [x, z], h: [low, high], w (half width), c, c2 (duller), c3 (the streak under it), k (how many dabs) }], all in the asset's own axes
export function wet(P, L) {
  L.forEach((l, j) => { const B = P.part('wet_' + l.n, { mat: 'none' }), k = l.k || 9, a = l.h[0] / (l.h[0] + EYE), b = l.h[1] / (l.h[1] + EYE), r = i => { const x = Math.sin(i * 12.99 + j * 78.2) * 43758.5; return x - Math.floor(x); };
    // the light itself is short in the mirror; ripples pull it into a tall narrow column of short dabs lying across, with dark road between them
    const z0 = Math.max(.12, a - .17), z1 = Math.min(.95, b + .13), N = Math.round(k * 1.7), dab = (z, d, x0, x1, c, y) => { const q = (r(z * 331) - .5) * d, w = x1 - x0, m = .25 + .5 * r(z * 977); B.poly([[x0, y, z + q * .4], [x0 + w * m * .5, y, z + d * .5], [x1 - w * .2, y, z + d * .42], [x1, y, z - q * .6], [x0 + w * (1 - m * .4), y, z - d * .5], [x0 + w * .16, y, z - d * .4]], { c, e: 1, ink: 0 }); };
    // a dim streak first, so the dabs hang together; it frays at both sides
    const side = [], other = []; for (let i = 0; i <= 6; i++) { const u = i / 6, z = z0 + (z1 - z0) * u, w = l.w * (.18 + .5 * Math.sin(u * Math.PI)); side.push([w * (.8 + .5 * r(i + 80)), z]); other.unshift([-w * (.8 + .5 * r(i + 90)), z]); } for (let i = 0; i < 6; i++) B.quad([other[6 - i][0], 0, other[6 - i][1]], [other[5 - i][0], 0, other[5 - i][1]], [side[i + 1][0], 0, side[i + 1][1]], [side[i][0], 0, side[i][1]], { c: l.c3, e: 1, ink: 0 });
    for (let i = 0; i < N; i++) { const u = (i + .5) / N, z = z0 + (z1 - z0) * (u + (r(i + 61) - .5) * .5 / N), mid = Math.max(0, 1 - Math.abs(u * 2 - 1)), h = l.w * (.35 + .65 * Math.sqrt(mid)), d = (z1 - z0) / N * (.4 + .5 * r(i + 23)), a0 = -h * (.35 + .75 * r(i)), a1 = h * (.35 + .75 * r(i + 40)); if (r(i + 11) < .14) continue; dab(z, d, a0, a1, mid > .28 && r(i + 3) > .25 ? l.c : l.c2, .004); } });
}
// L as above; on(l) = how bright it is now, 0..1 (below a third it is gone)
export function mirror(A, L, on = () => 1) {
  const inv = new T.Matrix4(), c = new T.Vector3(), was = A.meet; for (const l of L) A.parts['wet_' + l.n].visible = false;
  A.meet = (who, cam) => { was?.(who, cam); const e = cam || who; if (!e) return; A.root.updateWorldMatrix(true, false); c.copy(e).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); const y = -A.root.position.y / A.root.scale.y; for (const l of L) { const g = A.parts['wet_' + l.n], dx = c.x - l.at[0], dz = c.z - l.at[1]; g.visible = on(l) > .34; if (!g.visible) continue; g.position.set(l.at[0], y + .018, l.at[1]); g.rotation.set(0, Math.atan2(dx, dz), 0); g.scale.set(1, 1, Math.min(30, Math.hypot(dx, dz))); } };
}
// a stop that is only there while on() says so (a sign that has fallen, a gate that is shut). In ready(A), before it is placed: when(A, 'partname', () => true or false)
export function when(A, part, on) { for (const s of A.solids) if (s.part === part) { const g = s.g = new T.Object3D(), p = g.position; p.clone = () => new T.Vector3(); p.distanceTo = () => on() ? 0 : 9; } }
export const RED = { c: 0xcf3f2a, c2: 0x8a3024, c3: 0x4c332c }, GOLD = { c: 0xc98a34, c2: 0x7f6430, c3: 0x4a4d38 };
