// The track of something heavy pulled over the snow: a wide smooth furrow with the snow piled up along both edges. On the bare road only a few crumbs of its edges come along, until they are used up.
//   const f = H.furrow({ width: .8, depth: .1 });     once, while things are set up. width = of what is pulled, depth = how high the edges stand (metres)
//   f.to(x, z);  f.to(x, z, { width, depth });         every frame, where its middle touches the ground. Narrower or flatter on the way: say so
//   f.up();                                            it is lifted or lies still for good: the furrow ends here, the next to() begins a new one
//   f.clear();                                         all gone (the next round)
// the short way: H.furrow(x, z, yaw, half its width, how heavy 0..1), see santa/tracks.js
// or all at once, a line that is there already: f.line([[x, z], [x, z, width, depth], ...])
import * as T from 'three';
import { rnd } from './build.js';
// metres between two cross-sections; how many there are (then the oldest sink into the snow); how many of the oldest are sinking
const STEP = .11, N = 340, SINK = 24;
// one cross-section: how far out (1 = edge of the thing), how much of the edge's height, which paint. Paint changes in a hard line, as everywhere in the street: two places close together
const HALF = [[1.5, 0, 'snow'], [1.3, .7, 'snow'], [1.12, 1, 'snow'], [1.0, .86, 'snow'], [.99, .84, 'ink'], [.95, .62, 'ink'], [.94, .58, 'wall'], [.80, .04, 'wall'], [.79, .03, 'floor'], [.4, 0, 'floor']], ROW = [...HALF.map(([u, r, c]) => [-u, r, c]), [0, 0, 'floor'], ...HALF.slice().reverse()], C = ROW.length;
// three's own setXYZW would take these as 0..1
const raw = (a, i, x, y, z, w) => { const l = a.array, k = i * 4; l[k] = x; l[k + 1] = y; l[k + 2] = z; l[k + 3] = w; };
const PAINT = { snow: [214, 204, 176], ink: [30, 38, 30], wall: [112, 136, 118], floor: [170, 175, 150] }, lerp = (a, b, t) => a + (b - a) * t, c01 = x => Math.min(1, Math.max(0, x));
export function furrow(S, height, o = {}) {
  // the top of the snow; what stands on it (a car, a post) does not count
  const top = (x, z) => { const y = height(x, z), g = S.ground(x, z); return y > g + .4 ? g : y; };
  let mat = null; S.scene.traverse(m => { if (!mat && m.isMesh && m.geometry.attributes.aK && !m.isSkinnedMesh) mat = m.material; });
  const g = new T.BufferGeometry(), A = (Kind, s, norm) => { const a = new T.BufferAttribute(new Kind(N * C * s), s, norm); a.setUsage(T.DynamicDrawUsage); return a; }, P = A(Float32Array, 3), Q = A(Int8Array, 4, true), K = A(Uint8Array, 4, true), W = A(Float32Array, 2), X = A(Uint8Array, 4), I = new T.BufferAttribute(new Uint16Array(N * (C - 1) * 6), 1); I.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', P); g.setAttribute('normal', Q); g.setAttribute('color', K); g.setAttribute('uv', W); g.setAttribute('aK', X); g.setIndex(I); for (let i = 0; i < N * C; i++) raw(X, i, 60, 0, 0, 0);
  const mesh = new T.Mesh(g, mat); mesh.name = 'furrow'; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.noShadow = true; S.scene.add(mesh);
  // drawn is only the stretch that is in front of the lens and shows: not what lies behind it, not where the bare road carries nothing any more
  const seen = new Uint8Array(N), q4 = new T.Vector4(), m4 = new T.Matrix4(), W6 = (C - 1) * 6; mesh.onBeforeRender = (r, sc, cam) => { m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let a = N, b = -1; for (let i = 0; i < N; i++) { if (!seen[i]) continue; const k = i * C + (C >> 1); q4.set(P.getX(k), P.getY(k), P.getZ(k), 1).applyMatrix4(m4); if (q4.w < -1.2 || Math.abs(q4.x) > q4.w + 1.5 && q4.w > 0 || q4.w > 45) continue; if (i < a) a = i; b = i; } a = Math.max(0, a - 1); b = Math.min(N - 1, b + 1); g.setDrawRange(a * W6, Math.max(0, b - a + 1) * W6); };
  const rows = new Float32Array(N), R = rnd(o.seed || 5), bump = [[.5, .5, 0], [.5, .5, 0]]; let width = o.width || .8, depth = o.depth || .1, row = -1, long = 0, count = 0, load = 0, icy = false, last = null, dir = null, open = false;
  // the quads between cross-section i and the one before it: there, or not
  const join = (i, on) => { const b = (i + N - 1) % N; for (let c = 0; c < C - 1; c++) { const k = (i * (C - 1) + c) * 6, p = b * C + c, q = i * C + c; if (on) { I.array.set([p, p + 1, q, p + 1, q + 1, q], k); } else I.array.fill(0, k, k + 6); } };
  const cut = (i, x, z, dx, dz) => {
    const half = width / 2 * Math.min(1, .45 + count * .14), high = depth * Math.min(1, count * .25), h = [], sx = -dz, sz = dx;
    let max = -9, white = 0; for (let c = 7; c < C - 7; c++) { const u = ROW[c][0] * half, y = top(x + sx * u, z + sz * u); h[c] = y; max = Math.max(max, y); } for (const u of [-1.1, -.4, .4, 1.1]) white += S.ground(x + sx * u * half, z + sz * u * half) > .035 ? .25 : 0;
    icy = white > .3; seen[i] = icy || load > .06 ? 1 : 0;
    for (let c = 0; c < C; c++) {
      const [u, r, dark] = ROW[c], side = u < 0 ? 0 : 1, b = bump[side], out = Math.abs(u) > .9 ? u + Math.sign(u) * (b[1] - .5) * .16 : u, px = x + sx * out * half, pz = z + sz * out * half, t = h[c] ?? top(px, pz);
      // on snow the floor is levelled, on the road it is not there and only what the edges still carry
      const floor = Math.abs(u) > .9 ? t : lerp(t, max, .7) + .012, y = icy ? (r ? floor + r * high * (.55 + .75 * b[0]) : Math.abs(u) > 1.4 ? t - .03 : floor) : -.03 + Math.sqrt(r) * high * load * (b[0] * 2 - .3);
      P.setXYZ(i * C + c, px, y, pz); raw(K, i * C + c, ...(!icy ? PAINT.snow : dark === 'ink' && b[0] < .38 ? PAINT.wall : PAINT[dark]), 255); W.setXY(i * C + c, out * half * 3.1, long * .7); }
  };
  // normals from the neighbours
  const bend = i => { const b = (i + N - 1) % N, back = count > 0 ? b : i; for (let c = 0; c < C; c++) { const l = i * C + Math.max(0, c - 1), r = i * C + Math.min(C - 1, c + 1), ax = P.getX(r) - P.getX(l), ay = P.getY(r) - P.getY(l), az = P.getZ(r) - P.getZ(l), q = i * C + c, w = back * C + c; let bx = P.getX(q) - P.getX(w), by = P.getY(q) - P.getY(w), bz = P.getZ(q) - P.getZ(w); if (back === i || Math.hypot(bx, bz) < .01) { bx = dir[0]; by = 0; bz = dir[1]; } let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = (ny < 0 ? -127 : 127) / (Math.hypot(nx, ny, nz) || 1); raw(Q, q, nx * n, ny * n, nz * n, 0); } };
  // the floor at x, z, or null where there is none; o.over(x, z, r, y): a piece of floor was laid there (the prints under it come up)
  const floor = (x, z) => { let y = null; for (let i = 0, m = C >> 1; i < N; i++) { const k = i * C + m; if (rows[i] && Math.abs(P.getX(k) - x) < 1 && Math.hypot(P.getX(k) - x, P.getZ(k) - z) < rows[i]) y = Math.max(y ?? -9, P.getY(k)); } return y; };
  const next = () => { if (row >= 0) rows[row] = icy ? width * .42 : 0; rows[(row + SINK) % N] = 0; row = (row + 1) % N; for (const b of bump) { if (--b[2] < 0) { b[2] = 2 + Math.floor(R() * 4); b.to = R(); b.off = R(); } b[0] = lerp(b[0], b.to, .45); b[1] = lerp(b[1], b.off, .4); }
    // the oldest go down into the snow, a little deeper each time, and the one that comes next is taken apart
    join((row + 1) % N, false); for (let k = 2; k < SINK; k++) { const i = (row + k) % N; for (let c = 0; c < C; c++) P.setY(i * C + c, P.getY(i * C + c) - depth * .09); } };
  const send = () => { for (const a of [P, Q, K, W, I]) a.needsUpdate = true; };
  const F = { mesh, floor,
    to(x, z, n) { if (n) { width = n.width ?? width; depth = n.depth ?? depth; }
      if (!open) { open = true; last = [x, z]; dir = null; count = 0; return; }
      const dx = x - last[0], dz = z - last[1], d = Math.hypot(dx, dz); if (d < (dir ? .012 : .05)) return;
      // pulled back over itself: a new furrow
      if (dir && (dx * dir[0] + dz * dir[1]) / d < -.2) { if (d > .06) { F.up(); F.to(x, z); } return; }
      // a jump is not a track
      if (d > 1.5) { F.up(); return F.to(x, z); }
      if (!dir) { dir = [dx / d, dz / d]; next(); join(row, false); cut(row, last[0], last[1], ...dir); bend(row); count = 1; next(); mesh.visible = true; }
      const parts = Math.max(1, Math.floor(d / STEP)), from = last.slice();
      for (let p = 1; p <= parts; p++) { const a = from[0] + dx * p / parts, b = from[1] + dz * p / parts, k = Math.min(.9, d / parts * 5), ex = lerp(dir[0], dx / d, k), ez = lerp(dir[1], dz / d, k), l = Math.hypot(ex, ez) || 1, way = [ex / l, ez / l], full = d >= STEP, was = dir; dir = way;
        long += full ? d / parts : 0; cut(row, a, b, ...way); bend(row); join(row, true);
        // the last cross-section goes along with the thing; every STEP it stays behind and a new one begins
        if (full) { load = S.ground(a, b) > .035 ? Math.min(1, load + d / parts * 1.5) : load * Math.exp(-d / parts / 2.5); count++; last = [a, b]; if (icy) o.over?.(a, b, width * .42, P.getY(row * C + (C >> 1))); next(); cut(row, a, b, ...way); bend(row); join(row, true); } else dir = was; }
      send(); },
    up() { open = false; dir = null; }, clear() { F.up(); I.array.fill(0); I.needsUpdate = true; rows.fill(0); seen.fill(0); row = -1; load = 0; mesh.visible = false; },
    line(l) { F.up(); for (let i = 0; i < l.length; i++) { const [x, z, w, d] = l[i], b = l[i - 1] || l[i], n = Math.max(1, Math.ceil(Math.hypot(x - b[0], z - b[1]) / STEP)); for (let k = 1; k <= n; k++) F.to(lerp(b[0], x, k / n), lerp(b[1], z, k / n), { width: w, depth: d }); } F.up(); } };
  return F;
}
