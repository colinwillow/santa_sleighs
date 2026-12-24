// ---------------------------------------------------------------- GRID WARP (his: "ROBITS... the bullets and all the explosions DEFORM the world and the grid
// -- like Geometry Wars... I wonder if we put in some of that code, how it would look in our game. Or a more LOCAL version, almost like bullets cutting
// through the air. Or since we're already on a grid, maybe it works perfectly with a 3D grid"). Three options on the perf panel (GRID WARP OFF / LOCAL /
// WORLD / CUBE), cheapest first; OFF by default until he picks.
// FROM ROBITS (colinwillow/robits index.html, Grid3D + GridSheet): every grid node is a damped spring to its rest spot (per 60 Hz frame v = (v + (rest - x)
// * .012) * .92 -- here dt-based: WARP.k 43 /s^2, WARP.c 5 /s), fed by three things -- push (a radial kick inside a radius, falling off linearly; negative
// = suck / implode), shock (a ring running outward at a fixed speed, kicking the nodes in its band -- the ripple) and dimple (a bullet's wake on the nodes
// it passes). Its colour ramps cyan -> magenta with the distortion (faint at rest, vibrant when pushed). Here the nodes also pull on their 4 neighbours
// (WARP.kn) so a kick travels as a sheet.
//   * LOCAL: no geometry -- a small fixed array of screen-space WARP SOURCES (look.js uWa / uWb, KL.wsrc): each live tracer parts the frame round its
//     path (a refraction-like push, strongest at the head), each impact / blast throws a ring. Strength: the weapon's damage, a bullet power-up, the combo.
//     (The loot session's COMBO ripple, KL.warp / uWp, is untouched and still runs on its own switch.)
//   * WORLD (build 265, his: "far too subtle... quite a deformation, mostly XZ, a bit of Y -- a whirling TUNNEL"): ROBITS' real strengths + its Y (the
//     height reads on the ground as parallax), per-projectile profiles (WPRO, warpBlast kinds). A 64 x 64 spring field over 40 m round her (CPU, uploaded as an RGBA8 texture); the ground and every block material sample it in the FRAGMENT
//     stage: a neon line lattice on the 0.5 m cell edges, bent by the field, glowing with its energy (blocks never move -- the lines ripple across them;
//     the ground shows a faint lattice at rest). One texture read, uniform-gated: compiled once (warpSweep before the warm-up), no variant swap.
//   * CUBE: the same springs on the cube planet's six faces (40 x 40 each, one atlas); every kick is by 3-D distance, so a blast near an edge ripples
//     over it onto the next face. The faces' painted grid lines are bent by it (the map lookup is warped) and glow.
// Hooks: 03 explode -> warpBlast, 09 impactFx -> warpHit, 10 update -> warpTick, 10 warmAll -> warpSweep. Debug: JAX.warp.
const WARP = { mode: 'OFF', modes: ['OFF', 'MIX', 'REVEAL', 'SHEET', 'LOCAL', 'WORLD', 'CUBE'], label: { OFF: 'OFF', MIX: 'MIX', REVEAL: 'REVEAL', SHEET: 'SHEET', LOCAL: 'AIR (old)', WORLD: 'FIELD (old)', CUBE: 'FIELD CUBE (old)' }, ms: 0, msAvg: 0, N: 64, size: 40, cN: 40, tracers: true,
  // ROBITS Grid3D, per 60 Hz frame: XZ v = (v + (rest - x) * .012) * .92, Y v = (v - y * .014) * .91 -> per second: k 43 / 50, damping 5 / 5.7.
  // Its units: a 30-unit cell; ours: a .625 m node, so 1 unit/frame = 1.25 m/s here. No neighbour springs in ROBITS (kn: a light one, for continuity).
  k: 43, c: 5, ky: 50, cy: 5.66, kn: 40, amp: 1.2, hamp: 1.4, ringV: 10, band: .75, gain: 1, cfade: 1.2, air: .62, airLife: .85 };   /* air: the AIR screen warp's strength (build 311, his: "tone that down just a little" -- was 1; perf panel AIR STRENGTH) */
/* (build 597) the old AIR STRENGTH (santa.airk) is retired: WARP.air stays at .62, SCREEN WARP / BLAST WARP scale it */
WARP.mode = 'OFF';   /* (Santa, Dec 24, Colin: "There shouldn't be a ground grid") OFF for good, a new key so his phone picks it up. Before: */ /* (build 322, his: "the BEST place for the grid") REVEAL is the default; a new key so his phone picks it up */
/* LOCKED: no saved setting, boost or perfect reload can turn it back on */
Object.defineProperty(WARP, 'mode', { get: () => 'OFF', set() {} });
// the shader uniforms -- a function property, so a material patched while the parts are still loading never reads an uninitialised const
function warpU() { return warpU.u || (warpU.u = { uWfOn: { value: 0 }, uWfT: { value: null }, uWfO: { value: new THREE.Vector4(0, 0, 1, 64) }, uWfA: { value: 1.2 }, uWfH: { value: 1.4 }, uWfRest: { value: .3 }, uWbOn: { value: 0 }, uWfK: { value: null }, uWcK: { value: null }, uWsC: { value: new THREE.Vector4() }, uWsD: { value: 0 }, uWsF: { value: new THREE.Vector4() }, uWsR: { value: null }, uWsRO: { value: new THREE.Vector4() }, uWxT: { value: null }, uWxO: { value: new THREE.Vector4() },
  uWcOn: { value: 0 }, uWcT: { value: null }, uWcN: { value: 40 }, uWcS: { value: 40 }, uWcR: { value: 5 } }); }
// ---- the field: sheets of N x N nodes (a sheet = origin O at node (0, 0), unit axes A (i) and B (j), normal Nr, spacing s); one RGBA8 texture, sheets side by side.
// Each node: an in-plane offset (dx, dy) and a height off the sheet (h) -- ROBITS' XZ + Y. Texel: R, G = offset, B = stress (the colour ramp), A = height.
class WarpField {
  constructor(sheets, N) { this.S = sheets; this.N = N; const n = N * N * sheets.length; this.n = n;
    for (const k of ['dx', 'dy', 'h', 'vx', 'vy', 'vh', 'pr', 'pg', 'pb', 'pa']) this[k] = new Float32Array(n);
    this.px = new Uint8Array(n * 8); this.tex = new THREE.DataTexture(this.px, N * sheets.length, 2 * N, THREE.RGBAFormat, THREE.UnsignedByteType);   /* (build 482, the iPhone's 16 texture units) rows 0..N-1 the field, N..2N-1 the colour: ONE sampler */
    this.cpx = this.px.subarray(n * 4); this.ctex = this.tex; for (const t of [this.tex]) {   // ctex: the COLOUR influence (premultiplied rgb, amount)
      t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
    this.shocks = []; this.awake = true; this.idle = 0; this.cap = 1; this.clear(); }
  clear() { for (const k of ['dx', 'dy', 'h', 'vx', 'vy', 'vh', 'pr', 'pg', 'pb', 'pa']) this[k].fill(0); this.cpx.fill(0); this.ctex.needsUpdate = true; for (let i = 0; i < this.n; i++) { const o = i * 4; this.px[o] = this.px[o + 1] = this.px[o + 3] = 128; this.px[o + 2] = 0; } this.tex.needsUpdate = true; this.shocks.length = 0; }
  _loc(S, p, o) { const x = p.x - S.O.x, y = p.y - S.O.y, z = p.z - S.O.z; o.u = (x * S.A.x + y * S.A.y + z * S.A.z) / S.s; o.v = (x * S.B.x + y * S.B.y + z * S.B.z) / S.s; o.h = x * S.Nr.x + y * S.Nr.y + z * S.Nr.z; return o; }
  // every node within R (in the plane) of p, p no further than H off the plane: fn(index, in-plane dist, unit dir u, v, height falloff 0..1, node hash)
  _each(p, R, H, fn) { const L = this._L || (this._L = {}), N = this.N;
    for (let f = 0; f < this.S.length; f++) { const S = this.S[f]; this._loc(S, p, L); if (L.h >= H || L.h <= -H * .5) continue; const fh = 1 - Math.abs(L.h) / H, rr = R / S.s;
      const i0 = Math.max(0, Math.ceil(L.u - rr)), i1 = Math.min(N - 1, Math.floor(L.u + rr)), j0 = Math.max(0, Math.ceil(L.v - rr)), j1 = Math.min(N - 1, Math.floor(L.v + rr)); if (i0 > i1 || j0 > j1) continue;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const du = (i - L.u) * S.s, dv = (j - L.v) * S.s, d = Math.hypot(du, dv); if (d >= R) continue;
        fn(f * N * N + j * N + i, d, d > 1e-4 ? du / d : 0, d > 1e-4 ? dv / d : 0, fh, i + (S.ci || 0), j + (S.cj || 0)); } } }
  // THE COLOUR INFLUENCE (his: "the bullets weren't only deforming the grid, they were changing the colours of the grid... a gradient of influence"):
  // a node takes a share w of a colour (premultiplied blend, so washes mix), fading back over ~1.2 s and bleeding to its neighbours
  _tint(i, w, col) { if (w <= .003 || !col) return; w = Math.min(1, w); const o = 1 - w; this.pr[i] = this.pr[i] * o + col.r * w; this.pg[i] = this.pg[i] * o + col.g * w; this.pb[i] = this.pb[i] * o + col.b * w; this.pa[i] = this.pa[i] * o + w; }
  paint(p, R, col, amt = 1, H = 3) { if (!col) return; this.awake = true; this._each(p, R, H, (i, d, u, v, fh) => this._tint(i, (1 - d / R) * fh * amt, col)); }
  // ROBITS _energyCap: an already-wild grid takes new kicks softer (sampled speed, in its units)
  _cap() { let e = 0; const st = Math.max(1, (this.n / 40) | 0); for (let i = 0; i < this.n; i += st) e += (this.vx[i] ** 2 + this.vy[i] ** 2 + this.vh[i] ** 2) / 1.5625; return this.cap = Math.max(.15, 1 - Math.max(0, e - .8) / 7.2); }
  // ROBITS push / suck: a radial kick (k m/s at the centre; k < 0 = suck, the crater), with a little twist (its per-node noise) + a lift (Y, ky)
  push(p, R, k, ky = 0, H = 3, twist = .3) { this.awake = true; const c = this.cap;
    this._each(p, R, H, (i, d, u, v, fh, a, b) => { const f = (1 - d / R) * k * fh * c, n = Math.sin(Math.atan2(v, u) * 3 + d * 1.3) * twist, cs = Math.cos(n), sn = Math.sin(n);
      this.vx[i] += (u * cs - v * sn) * f; this.vy[i] += (v * cs + u * sn) * f; this.vh[i] += (1 - d / R) * ky * fh * c; }); }
  // a VORTEX kick: tangential (spin), a draw inward (k), arms of a spiral in Y (ROBITS vortex)
  swirl(p, R, spin, draw, ky, H = 3) { this.awake = true; const c = this.cap;
    this._each(p, R, H, (i, d, u, v, fh) => { const f = (1 - d / R) * fh * c; this.vx[i] += (-v * spin - u * draw) * f; this.vy[i] += (u * spin - v * draw) * f; this.vh[i] += Math.sin(d * 2.2 + Math.atan2(v, u) * 3) * ky * f; }); }
  // ROBITS shock: a ring running out at v m/s; the nodes in its band are kicked out (XZ, a slight twist) and up OR down (Y alternates node to node: the hills + valleys)
  shock(p, str, life = 1, v = WARP.ringV, H = 3, dl = 0, col = null) { this.awake = true; this.shocks.push({ p: p.clone(), r: 0, str, life, life0: life, v, H, dl, col }); if (this.shocks.length > 14) this.shocks.shift(); }
  // a bullet's wake from a to b: ROBITS' dimple (the trench under its path, ky m/s down) + the grid parted sideways (k m/s)
  seg(a, b, R, k, ky, H = 3, col = null) { this.awake = true; const N = this.N, A = this._A || (this._A = {}), B = this._B || (this._B = {}), c = this.cap;
    for (let f = 0; f < this.S.length; f++) { const S = this.S[f]; this._loc(S, a, A); this._loc(S, b, B); if (Math.min(A.h, B.h) >= H || Math.max(A.h, B.h) <= -H * .5) continue;
      const r = R / S.s, i0 = Math.max(0, Math.ceil(Math.min(A.u, B.u) - r)), i1 = Math.min(N - 1, Math.floor(Math.max(A.u, B.u) + r)), j0 = Math.max(0, Math.ceil(Math.min(A.v, B.v) - r)), j1 = Math.min(N - 1, Math.floor(Math.max(A.v, B.v) + r));
      if (i0 > i1 || j0 > j1) continue; const eu = B.u - A.u, ev = B.v - A.v, ee = eu * eu + ev * ev;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const t = ee > 1e-6 ? Math.min(1, Math.max(0, ((i - A.u) * eu + (j - A.v) * ev) / ee)) : 0;
        const du = (i - A.u - eu * t) * S.s, dv = (j - A.v - ev * t) * S.s, h = A.h + (B.h - A.h) * t, d = Math.hypot(du, dv); if (d >= R || h >= H || h <= -H * .5) continue;
        const q = f * N * N + j * N + i, w = (1 - d / R) * (1 - Math.abs(h) / H) * c; if (d > 1e-4) { this.vx[q] += du / d * w * k; this.vy[q] += dv / d * w * k; } this.vh[q] -= w * w * ky; this._tint(q, w * .55, col); } } }
  // shift the sheet by whole nodes (it follows her; the warp stays locked to the world, ROBITS _scrollGrid)
  scroll(di, dj) { const N = this.N; for (const k of ['dx', 'dy', 'h', 'vx', 'vy', 'vh', 'pr', 'pg', 'pb', 'pa']) { const a = this[k], o = a.slice(); a.fill(0);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const si = i + di, sj = j + dj; if (si >= 0 && si < N && sj >= 0 && sj < N) a[j * N + i] = o[sj * N + si]; } } this.awake = true; }
  step(dt) { if (!this.awake && !this.shocks.length) return false;
    const N = this.N, NN = N * N, dx = this.dx, dy = this.dy, h = this.h, vx = this.vx, vy = this.vy, vh = this.vh, c = this._cap();
    for (let s = this.shocks.length - 1; s >= 0; s--) { const k = this.shocks[s]; if (k.dl > 0) { k.dl -= dt; continue; } k.r += k.v * dt; k.life -= dt; if (k.life <= 0) { this.shocks.splice(s, 1); continue; }
      const band = WARP.band, f0 = k.str * (k.life / k.life0) * dt * c;
      this._each(k.p, k.r + band, k.H, (i, d, u, v, fh, a, b) => { const e = Math.abs(d - k.r); if (e >= band) return; const f = (1 - e / band) * f0 * fh;
        const an = Math.atan2(v, u), n = Math.sin(an * 3 + k.r * .7) * .45, cs = Math.cos(n), sn = Math.sin(n);   // ROBITS: dt * 16 (XZ) and dt * 42 (Y) of its units -> x 1.25 here; its per-node
        vx[i] += (u * cs - v * sn) * f * 20; vy[i] += (v * cs + u * sn) * f * 20; vh[i] += Math.sin(d * 2.4 + an * 2 - k.r * .9) * f * 46; this._tint(i, (1 - e / band) * fh * (k.life / k.life0) * .35, k.col); }); }   /* the ring carries the colour out */   /* noise, here smooth in angle: the rings TWIST into spiral arms */
    const K = WARP.k, KY = WARP.ky, KN = WARP.kn, dm = Math.exp(-WARP.c * dt), dmy = Math.exp(-WARP.cy * dt); let mv = 0;
    for (let f = 0; f < this.S.length; f++) { const o = f * NN;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = o + j * N + i;
        if (i === 0 || j === 0 || i === N - 1 || j === N - 1) { dx[q] = dy[q] = h[q] = vx[q] = vy[q] = vh[q] = 0; continue; }   // ROBITS: the rim is pinned
        const lx = dx[q - 1] + dx[q + 1] + dx[q - N] + dx[q + N] - 4 * dx[q], ly = dy[q - 1] + dy[q + 1] + dy[q - N] + dy[q + N] - 4 * dy[q], lh = h[q - 1] + h[q + 1] + h[q - N] + h[q + N] - 4 * h[q];
        vx[q] = (vx[q] + (lx * KN - dx[q] * K) * dt) * dm; vy[q] = (vy[q] + (ly * KN - dy[q] * K) * dt) * dm; vh[q] = (vh[q] + (lh * KN - h[q] * KY) * dt) * dmy;
        mv += Math.abs(vx[q]) + Math.abs(vy[q]) + Math.abs(vh[q]); } }
    { const pr = this.pr, pg = this.pg, pb = this.pb, pa = this.pa, fd = Math.exp(-dt / WARP.cfade), bl = Math.min(.25, dt * 4); let cm = 0;   // colour: fade + bleed (premultiplied)
      for (let f = 0; f < this.S.length; f++) { const o = f * NN; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = o + j * N + i; if (pa[q] < .002 && pa[q - 1] < .002 && pa[q + 1] < .002 && pa[q - N] < .002 && pa[q + N] < .002) continue;
        for (const a of [pr, pg, pb, pa]) a[q] += ((a[q - 1] + a[q + 1] + a[q - N] + a[q + N]) * .25 - a[q]) * bl; } }
      for (let q = 0; q < this.n; q++) { pr[q] *= fd; pg[q] *= fd; pb[q] *= fd; pa[q] *= fd; if (pa[q] > cm) cm = pa[q]; } this.cmax = cm; }
    const A = WARP.amp, HA = WARP.hamp;
    for (let q = 0; q < this.n; q++) { let x = dx[q] + vx[q] * dt, y = dy[q] + vy[q] * dt; const m = Math.hypot(x, y); if (m > A) { x *= A / m; y *= A / m; } dx[q] = x; dy[q] = y; h[q] = Math.max(-HA, Math.min(HA, h[q] + vh[q] * dt)); }
    // pack: the sheets sit side by side, row j of sheet f at texel (f * N + i, j)
    const px = this.px, W = N * this.S.length;
    for (let f = 0; f < this.S.length; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = f * NN + j * N + i, o = (j * W + f * N + i) * 4, x = dx[q], y = dy[q];
      px[o] = 128 + x / A * 127 | 0; px[o + 1] = 128 + y / A * 127 | 0; px[o + 3] = 128 + h[q] / HA * 127 | 0;
      px[o + 2] = Math.min(255, (Math.hypot(x, y) / .55 + Math.abs(h[q]) / .6 + Math.hypot(vx[q], vy[q], vh[q]) * .03) * 255) | 0;
      const cp = this.cpx; cp[o] = Math.min(255, this.pr[q] * 255) | 0; cp[o + 1] = Math.min(255, this.pg[q] * 255) | 0; cp[o + 2] = Math.min(255, this.pb[q] * 255) | 0; cp[o + 3] = Math.min(255, this.pa[q] * 255) | 0; }
    this.tex.needsUpdate = true; this.ctex.needsUpdate = true;
    if (mv < this.n * .003 && !this.shocks.length && this.cmax < .01) { if (++this.idle > 3) { this.awake = false; this.clear(); } } else this.idle = 0;
    return true; }
}
// ---- WORLD: one flat sheet round her, snapped to whole nodes
const WGF = (() => { const N = WARP.N, s = WARP.size / (N - 1); return new WarpField([{ O: new THREE.Vector3(), A: new THREE.Vector3(1, 0, 0), B: new THREE.Vector3(0, 0, 1), Nr: new THREE.Vector3(0, 1, 0), s, ci: null, cj: null }], N); })();
function warpFollow() { const S = WGF.S[0], N = WGF.N, ci = Math.round(player.pos.x / S.s), cj = Math.round(player.pos.z / S.s);
  if (S.ci !== null && (ci !== S.ci || cj !== S.cj)) { if (Math.abs(ci - S.ci) < N && Math.abs(cj - S.cj) < N) WGF.scroll(ci - S.ci, cj - S.cj); else WGF.clear(); }
  S.ci = ci; S.cj = cj; S.O.set((ci - (N - 1) / 2) * S.s, groundUnder(player.pos.x, player.pos.z, player.pos.y + .5), (cj - (N - 1) / 2) * S.s);   /* O.y: the ground under her (the height a shot is judged from) */
  const U = warpU(); U.uWfO.value.set(S.O.x, S.O.z, 1 / (S.s * (N - 1)), N); }
// ---- CUBE: six sheets read off the planet body's own box faces (their uv corners), so a sheet's (i, j) IS the face's uv
let WCF = null;
function warpCubeField() { if (WCF || !CZ.body) return WCF; const g = CZ.body.geometry, P = g.attributes.position, UV = g.attributes.uv, I = g.index, N = WARP.cN, sheets = [];
  for (const G of g.groups) { const c = {}; for (let k = G.start; k < G.start + G.count; k++) { const v = I.getX(k); c[Math.round(UV.getX(v)) + ',' + Math.round(UV.getY(v))] = new THREE.Vector3().fromBufferAttribute(P, v).add(CZ.body.position); }
    const O = c['0,0'], A = c['1,0'].clone().sub(O), B = c['0,1'].clone().sub(O), L = A.length(); sheets[G.materialIndex] = { O, A: A.normalize(), B: B.normalize(), Nr: new THREE.Vector3().crossVectors(A, B).normalize(), s: L / (N - 1) }; }
  WCF = new WarpField(sheets, N); const U = warpU(); U.uWcT.value = WCF.tex; U.uWcK.value = WCF.ctex; U.uWcN.value = N; U.uWcS.value = 2 * CZ.h; return WCF; }
// ---- the material patches (uniform-gated: one program, whatever the mode)
const WARPFS = `
  if (uWxO.w > 0. && uWfG > .5) { vec2 xq = (vWfW.xz - uWxO.xy) * uWxO.z;   /* (build 343) REVEAL's FAR reach: the same 1 m lines, bent by the coarse far field, shown by its reveal */
    if (xq.x > 0. && xq.x < 1. && xq.y > 0. && xq.y < 1.) { vec4 xf = texture2D(uWxT, xq); float xr = xf.b * smoothstep(uWsC.z, uWsC.w, length(vWfW.xz - uWsC.xy));
      if (xr > .004) { vec2 xg = vWfW.xz - (xf.rg - .5) * 4., xw = max(fwidth(xg), vec2(1e-4)), xd = abs(fract(xg + .5) - .5);
        vec2 xl = (1. - smoothstep(vec2(0.), xw * 1.2 + .02, xd)) * (1. - smoothstep(.3, .7, xw));
        totalEmissiveRadiance += mix(mix(vec3(.2, .95, 1.), vec3(.62, .6, .72), uWfFac), vec3(1., .18, .75), smoothstep(.1, .7, xf.a)) * max(xl.x, xl.y) * xr * 1.6; } } }
  if (uWfOn > .5 || uWbOn * uWfG > .5) { vec2 wd = vec2(0.); float we = 0., wh = 0., fade = 0., wka = 0.; vec3 wkc = vec3(0.);
    if (uWfOn > .5) { vec2 fq = (vWfW.xz - uWfO.xy) * uWfO.z;
      if (fq.x > 0. && fq.x < 1. && fq.y > 0. && fq.y < 1.) { vec2 tq = (.5 + fq * (uWfO.w - 1.)) / uWfO.w; tq.y *= .5; vec4 wf = texture2D(uWfT, tq); vec2 fe = min(fq, 1. - fq); fade = smoothstep(0., .1, min(fe.x, fe.y));
        wd = (wf.xy - .5) * 2. * uWfA * fade; we = wf.z * fade; wh = (wf.w - .5) * 2. * uWfH * fade;
        vec4 wk = texture2D(uWfT, tq + vec2(0., .5)); wka = wk.a * fade; wkc = wk.rgb / max(wk.a, .004); } }
    if (wka > .004) { diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (.3 + wkc * 1.7), min(wka * 1.1, .85)); totalEmissiveRadiance += wkc * wka * (.3 + .5 * diffuseColor.rgb); }   /* the colour influence: tints the paint + lifts the glow */
    vec3 wp = vWfW - vec3(wd.x, 0., wd.y);
    if (uWfG > .5) wp.xz -= wh * (vWfW.xz - cameraPosition.xz) / max(cameraPosition.y - vWfW.y, .6);   /* the ground: the HEIGHT read as parallax (a lifted line slides away from the eye) */
    vec3 g = wp * mix(2., 1., uWfG), fw = max(fwidth(g), vec3(1e-4)), an = abs(vWfN), dl = abs(fract(g + .5) - .5);   /* the cell edges (0.5 m; 1 m lines on the ground), bent by the field */
    vec3 ln = (1. - smoothstep(vec3(0.), fw * (1.2 + we * 1.5) + .02 + we * .05, dl)) * (1. - an) * (1. - smoothstep(.3, .7, fw));
    float L = max(ln.x, max(ln.y, ln.z)) * (uWsC.w > 0. ? smoothstep(uWsC.z, uWsC.w, length(vWfW.xz - uWsC.xy)) : 1.);   /* SHEET: the real line sheet draws the grid here */
    vec3 col = mix(mix(mix(vec3(.2, .95, 1.), vec3(.62, .6, .72), uWfFac), vec3(1., .18, .75), smoothstep(.1, .7, we)), wkc * 1.3, min(wka * 1.4, .9));
    float rest = uWfG * mix(uWfRest * fade, 1., uWbOn);
    if (uWbOn * uWfG > .5) {   /* THE NEON BOARD: a dark glassy board, the grid glowing on it, a deeper grid seen THROUGH it (2 m down: the translucency) */
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.014, .012, .035), .93);
      vec2 dq = vWfW.xz + 2. * (vWfW.xz - cameraPosition.xz) / max(cameraPosition.y - vWfW.y, .6) - wd * .5; vec2 dg = dq * .5, dw = max(fwidth(dg), vec2(1e-4)), dd = abs(fract(dg + .5) - .5);
      vec2 dln = (1. - smoothstep(vec2(0.), dw * 1.3 + .015, dd)) * (1. - smoothstep(.25, .6, dw)); totalEmissiveRadiance += vec3(.35, .12, .8) * max(dln.x, dln.y) * .22 * (uWsC.w > 0. ? smoothstep(uWsC.z, uWsC.w, length(vWfW.xz - uWsC.xy)) : 1.);
      vec2 mj = abs(fract(wp.xz * .25 + .5) - .5), mw = max(fwidth(wp.xz * .25), vec2(1e-4)); vec2 mjl = 1. - smoothstep(vec2(0.), mw * 1.4 + .006, mj); L += max(mjl.x, mjl.y) * .6 * (1. - smoothstep(.2, .5, mw.x)) * (uWsC.w > 0. ? smoothstep(uWsC.z, uWsC.w, length(vWfW.xz - uWsC.xy)) : 1.); }   /* every 4th line brighter */
    totalEmissiveRadiance += col * (L * (rest + we * 3.2) * (1. + max(wh, 0.) * .8) + we * we * .25); }
`;
function warpPatch(m, ground) { if (!m || !m.isMaterial || m.userData.wfP || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return; m.userData.wfP = 1;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, gU = { value: ground ? 1 : 0 };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r);
    if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <emissivemap_fragment>') < 0) return;
    const U = warpU(); for (const k of ['uWfOn', 'uWfT', 'uWfO', 'uWfA', 'uWfH', 'uWfRest', 'uWbOn', 'uWsC', 'uWxT', 'uWxO']) sh.uniforms[k] = U[k]; sh.uniforms.uWfG = gU; sh.uniforms.uWfFac = FACU.uFacOn;   /* (FACTION, 03d) CYAN vs MAGENTA: the resting ramp goes neutral (her warps paint magenta, the enemies' cyan) */
    sh.vertexShader = 'varying vec3 vWfW; varying vec3 vWfN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wfp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wfp = instanceMatrix * wfp;
      #endif
      vWfW = (modelMatrix * wfp).xyz; vWfN = normalize(mat3(modelMatrix) * objectNormal); }`);
    sh.fragmentShader = 'uniform float uWfOn, uWfA, uWfH, uWfRest, uWfG, uWbOn, uWfFac; uniform sampler2D uWfT, uWxT; uniform vec4 uWfO, uWsC, uWxO; varying vec3 vWfW; varying vec3 vWfN;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + WARPFS);
    if (ground) { sh.uniforms.uWsF = U.uWsF;   /* SHEET (build 298, his: "a ground UNDER the grid... only have one"): inside the sheet's footprint the flat ground / street IS NOT DRAWN -- the sheet's own filled surface is the ground there. (Was a gl_FragDepth push: that cost early-z on the ground in every mode) */
      sh.fragmentShader = 'uniform vec4 uWsF;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (uWsF.w > 0. && vWfW.y < .05 && length(vWfW.xz - uWsF.xy) < uWsF.z) discard;'); } };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wf2' + (ground ? 'g8' : ''); };   /* g5: only the open-ground level is cut (build 300) */ m.needsUpdate = true; }
function warpCubePatch(m, f, col) { if (!m || m.userData.wcP || !m.map) return; m.userData.wcP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, fU = { value: f }, cU = { value: new THREE.Color(col) };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); if (sh.fragmentShader.indexOf('#include <map_fragment>') < 0) return;
    const U = warpU(); for (const k of ['uWcOn', 'uWcT', 'uWcN', 'uWcS', 'uWcR', 'uWfA', 'uWbOn']) sh.uniforms[k] = U[k]; sh.uniforms.uWcF = fU; sh.uniforms.uWcC = cU; sh.uniforms.uWsD = U.uWsD;
    sh.vertexShader = 'varying vec2 vWcU;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vWcU = uv;');
    sh.fragmentShader = 'uniform float uWsD; uniform mat4 projectionMatrix; uniform float uWcOn, uWcN, uWcS, uWcR, uWcF, uWfA, uWbOn; uniform sampler2D uWcT; uniform vec3 uWcC; varying vec2 vWcU;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `vec2 wcUv = vMapUv; float wcE = 0.; vec4 wcK = vec4(0.);
        if (uWcOn > .5) { vec2 cq = vec2((uWcF * uWcN + .5 + vWcU.x * (uWcN - 1.)) / (6. * uWcN), (.5 + vWcU.y * (uWcN - 1.)) / uWcN * .5); vec4 wf = texture2D(uWcT, cq);
          wcUv -= (wf.xy - .5) * 4. * uWfA / uWcS * uWcR; wcE = wf.z; wcK = texture2D(uWcT, cq + vec2(0., .5)); }   /* the face's painted grid, bent by the field */
        ` + THREE.ShaderChunk.map_fragment.replace(/vMapUv/g, 'wcUv'))
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (uWsD > 0.) { vec3 vq = -vViewPosition; vq *= 1. + uWsD / max(length(vq), .1); vec4 cq = projectionMatrix * vec4(vq, 1.); gl_FragDepth = clamp(cq.z / cq.w * .5 + .5, 0., 1.); } else gl_FragDepth = gl_FragCoord.z;`)   /* SHEET: the face's depth sits back, the sheet dipping into it shows */
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (uWsD > 0.) diffuseColor.rgb = vec3(.022, .02, .045); /* SHEET: ONE grid -- the face goes plain dark, the sheet is its grid */\n vec3 bc = diffuseColor.rgb; if (uWbOn > .5) { diffuseColor.rgb *= .25; totalEmissiveRadiance += bc * smoothstep(.02, .12, max(bc.r, max(bc.g, bc.b))) * 3.2; } /* THE NEON BOARD: the face goes dark, its painted grid glows */\nif (wcK.a > .004) { vec3 kc = wcK.rgb / max(wcK.a, .004); totalEmissiveRadiance += kc * wcK.a * (.35 + 4. * bc); } /* the colour influence */\n totalEmissiveRadiance += bc * wcE * 5. + mix(uWcC, vec3(1., .18, .75), wcE) * wcE * wcE * .5;'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wc3'; }; m.needsUpdate = true; }
// the street's flat trim (kerb faces, the neon lip strips, the zebra crossings): cut out inside the sheet's footprint too, or they float flat across
// the deforming fill (build 299, his: "go ahead")
function wsCutPatch(m) { if (!m || m.userData.wsCut || !m.isMaterial || m.isShaderMaterial) return; m.userData.wsCut = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0) return; sh.uniforms.uWsF = warpU().uWsF;
    sh.vertexShader = 'varying vec3 vWcut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWcut = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'uniform vec4 uWsF; varying vec3 vWcut;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (uWsF.w > 0. && vWcut.y < .05 && length(vWcut.xz - uWsF.xy) < uWsF.z) discard;'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wscut4'; }; m.needsUpdate = true; }
// every block family, the ground and the cube body (before the warm-up compiles them, and every .5 s for anything new)
function warpSweep(cube = true) { warpPatch(ground.material, true); for (const w in STREETM) { for (const k of ['road', 'walk', 'flat']) warpPatch(STREETM[w][k], true); for (const k of ['kerb', 'lip', 'zebra']) wsCutPatch(STREETM[w][k]); }   /* the streets are ground too (the board) */ for (const k in FAM) { const M = FAM[k]; if (M && M.material) for (const m of [].concat(M.material)) warpPatch(m, false); }
  if (cube && CZ.mats) CZ.mats.forEach((m, f) => warpCubePatch(m, f, CZFACES[f].col)); }
warpSweep(false); /* (CZ is declared further down: the cube body is patched on the first tick, before the warm-up) */
// ---- LOCAL: the screen-space sources (look.js reads KL.wsrc: n, a[i] = (from.xy, to.xy) in screen uv, b[i] = (width, strength, kind 0 tracer / 1 ring, ring radius))
KL.wsrc = { n: 0, a: Array.from({ length: 8 }, () => new THREE.Vector4()), b: Array.from({ length: 8 }, () => new THREE.Vector4()) };
// SCREEN WARP (build 597, his: "the screen warp... like warped glass: a slider for it -- it needs to be more subtle on the EXPLOSIONS"): WSCR.k scales every
// screen-space refraction (rings, tracers, the combo ripple: look.js KL.wscr); WSCR.blast the explosions' rings on top (1 on its slider = .6 of before)
const WSCR = { k: 1, blast: .6 }; try { const a = parseFloat(localStorage.getItem('santa.scrw')), b = parseFloat(localStorage.getItem('santa.blastw')); if (a >= 0 && a <= 1.5) WSCR.k = a; if (b >= 0 && b <= 1.5) WSCR.blast = b * .6; } catch (e) {}
KL.wscr = WSCR.k;
const WRINGS = []; const _wA = new THREE.Vector3(), _wB = new THREE.Vector3(), _wC = new THREE.Vector3();
function warpPow(U) { const c = typeof COMBO !== 'undefined' ? COMBO.n : 0, lv = c >= 10 ? 3 : c >= 6 ? 2 : c >= 3 ? 1 : 0;   // the weapon, a power-up, the combo level
  return (U && U.pw ? 1.4 : 1) * (1 + lv * .35); }
function warpScr(p, o) { o.copy(p).project(camera); return o.z < 1 && Math.abs(o.x) < 1.6 && Math.abs(o.y) < 1.6; }
function warpLocal(dt) { const W = KL.wsrc; let n = 0; const tanH = Math.tan(camera.fov * Math.PI / 360);
  for (let i = WRINGS.length - 1; i >= 0; i--) { const R = WRINGS[i]; R.t += dt / WARP.airLife; if (R.t >= R.life) WRINGS.splice(i, 1); }
  for (let i = WRINGS.length - 1; i >= 0 && n < 4; i--) { const R = WRINGS[i]; if (!warpScr(R.p, _wA)) continue; const dist = Math.max(1, camera.position.distanceTo(R.p)), sc = 1 / (2 * dist * tanH), k = 1 - R.t / R.life;
    const ks = k * k * .035 * WARP.air * WSCR.k; W.a[n].set((_wA.x + 1) / 2, (_wA.y + 1) / 2, (R.chs != null ? R.chs : R.str) * ks, 0);   /* a ring: A.z = its colour-split strength (absolute) */ W.b[n].set(Math.max(.012, R.w * sc), R.str * ks, 1, R.t * R.v * sc); n++; }
  if (WARP.tracers && warpOn('LOCAL')) for (let i = bullets.length - 1; i >= 0 && n < 8; i--) { const U = bullets[i]; if (!U.m) continue; const sp = U.v.length(); if (sp < 5) continue;
    _wB.copy(U.m.position); _wC.copy(U.v).multiplyScalar(-Math.min(U.age, .07)).add(_wB); if (!warpScr(_wB, _wA) || !warpScr(_wC, _wC)) continue;
    const dist = Math.max(1.5, camera.position.distanceTo(U.m.position)); W.a[n].set((_wC.x + 1) / 2, (_wC.y + 1) / 2, (_wA.x + 1) / 2, (_wA.y + 1) / 2);
    W.b[n].set(Math.min(.05, .5 / (2 * dist * tanH) + .006), .022 * warpPow(U) * Math.min(1, U.age * 20) * WSCR.k, 0, 0); n++; }
  W.n = n;
  { const sl = player.slideT > 0; SLFX.fade = sl ? 1 : Math.max(0, SLFX.fade - dt * 2.5); const c = W.c || (W.c = new THREE.Vector3()); if (SLFX.fade > 0 && warpScr(_wB.copy(player.pos).setY(player.pos.y + .9), _wA)) c.set((_wA.x + 1) / 2, (_wA.y + 1) / 2, SLFX.fade); else c.z = 0; } }   /* her silhouette: the chroma clears round her while she slides */
// ---- GRID WARP: SHEET (build 270, his on 265-269: "nothing is deforming the grid anywhere near what ROBITS did... it may have pulled the wrong code").
// It had: ROBITS has two grids and the good one is NOT the legacy Grid3D (above) but `class GridSheet` (robits index.html ~48895: the cube faces, the cage,
// the platform floors -- "grid-sheet-grade deform"). Ported here line for line, IN ROBITS' OWN UNITS: a sheet's group is scaled 1/16, so one cell = 16 units
// = 1 m (the board's lines), and its per-frame integration runs at a fixed 60 Hz (WSH.acc) exactly as it did there. What makes it read: REAL LINE GEOMETRY
// whose vertices move in 3-D (u, v in the plane AND y out of it), each edge subdivided along a Catmull-Rom spline (_cr / _rebuild), so the lines bulge,
// curl and tunnel; very soft springs (v = (v + (rest - x) * .012) * .92; y .014 / .91) so a hit throws them SEVERAL CELLS; the 4-stop palette ramp by
// distortion (faint at rest _restA .46, vivid +_defA .42); the projectile's colour painted in (tintLocal, the shock's colour, x .988 per frame).
// Fed by: every explosion (impactLocal + its shock), rockets / heat-seekers in flight (swirlAxis = the corkscrew wake + a dimple), bullets (dimple + a
// tint trail, a small impact where they hit), her GROUND SLAM (a big impactLocal by height) and hard landings, and her running wake (in-plane).
// Where: one sheet on the ground following her (ROBITS' GRID CITY recentering, by whole cells; its rim fades into the board's shader lines) and, in the
// cube zone, one on each of the cube's six faces (full strength: _cubeWall). The ground's depth is pushed uWsD m back while it runs, so a dip shows
// THROUGH the board; on the cube the out-of-plane axis is flipped (a dip into a planet would vanish inside it -- it bulges out instead).
const WSH = { bLift: .3, carry0: 10, fric: [1.6, 1, .6], fricN: ['LOW', 'MID', 'HIGH'], fricI: 1, revK: 1, revDecay: .95, nearN: 8, wakeMin: 1, fillOn: true, list: [], ground: null, cube: null, acc: 0, n: 48, cN: 41, sd: matchMedia('(pointer: coarse)').matches ? 2 : 3, bright: 1.7, restA: .46, defA: .42, tintDecay: .988, wake: 2.6, steps: 0 };
WSH.cubeCull = (() => { try { return localStorage.getItem('santa.wscull') !== '0'; } catch (e) { return true; } })();
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CUBE GRID CULL (faces behind their plane): ' + (WSH.cubeCull ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WSH.cubeCull = !WSH.cubeCull; try { localStorage.setItem('santa.wscull', WSH.cubeCull ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
const WSHPAL = { cube: [[51, 224, 255], [120, 240, 255], [200, 120, 255], [255, 80, 180]] };
function hexRGB(h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }
const _wsV = new THREE.Vector3(), _wsQ = new THREE.Quaternion();
class WSheet {
  constructor(o) { this.uk = 1 / (o.cellM || 1);   /* (build 338) a COARSE sheet: cellM metres a cell; every kick, radius and speed below scales by uk so it reads the same in metres */
    this.nx = o.cols; this.nz = o.rows; this.cell = 16; this.n = this.nx * this.nz; this.hw = (this.nx - 1) * this.cell / 2; this.hd = (this.nz - 1) * this.cell / 2;
    this._cubeWall = !!o.cubeWall; this.ys = o.flipY ? -1 : 1;
    for (const k of ['ru', 'rv', 'u', 'v', 'y', 'ry', 'vu', 'vv', 'vy', 'tintA', 'rev']) this[k] = new Float32Array(this.n); this.tint = new Float32Array(this.n * 3); this._act = new Uint8Array(this.n);
    let k = 0; for (let r = 0; r < this.nz; r++) for (let c = 0; c < this.nx; c++) { this.ru[k] = this.u[k] = -this.hw + c * this.cell; this.rv[k] = this.v[k] = -this.hd + r * this.cell; k++; }
    if (o.radial) { this._radMul = new Float32Array(this.n); for (let i = 0; i < this.n; i++) { const rr = Math.hypot(this.ru[i], this.rv[i]) / this.hw; this._radMul[i] = rr >= 1 ? 0 : rr <= o.radial ? 1 : 1 - (rr - o.radial) / (1 - o.radial); if (o.hole) { const hm = Math.hypot(this.ru[i], this.rv[i]) / 16 * (o.cellM || 1); this._radMul[i] *= Math.min(1, Math.max(0, (hm - o.hole) / 5)); } } }   /* hole: the far tier steps aside where the fine one is */
    this.SUBDIV = WSH.sd; this._edges = [];
    for (let r = 0; r < this.nz; r++) for (let c = 0; c < this.nx - 1; c++) this._edges.push({ row: true, r, c });
    for (let r = 0; r < this.nz - 1; r++) for (let c = 0; c < this.nx; c++) this._edges.push({ row: false, r, c });
    const tv = this._edges.length * this.SUBDIV * 2; this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(tv * 3), 3); this.colAttr = new THREE.BufferAttribute(new Float32Array(tv * 3), 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage); this.colAttr.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('position', this.posAttr); this.geo.setAttribute('color', this.colAttr);
    this.lines = new THREE.LineSegments(this.geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    this.lines.frustumCulled = false; this.lines.userData.noLook = true;
    this.group = new THREE.Group(); this.group.scale.setScalar((o.cellM || 1) / 16); this.group.add(this.lines); scene.add(this.group);
    if (o.fill) {   // THE SHEET IS THE GROUND: its quads filled with the board's dark (slightly glossy) surface, a hair under the lines, deforming with them
      const idx = [], nx = this.nx; for (let r = 0; r < this.nz - 1; r++) for (let c = 0; c < nx - 1; c++) { const i = r * nx + c; if ((r + c) & 1) idx.push(i, i + nx, i + nx + 1, i, i + nx + 1, i + 1); else idx.push(i, i + nx, i + 1, i + 1, i + nx, i + nx + 1); }
      this.fillGeo = new THREE.BufferGeometry(); this.fillPos = new THREE.BufferAttribute(new Float32Array(this.n * 3), 3); this.fillPos.setUsage(THREE.DynamicDrawUsage); this.fillGeo.setAttribute('position', this.fillPos);
      this.fillGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n * 3).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); this.fillGeo.setIndex(idx);
      this.fillA = new THREE.BufferAttribute(new Float32Array(this.n).fill(1), 1); this.fillA.setUsage(THREE.DynamicDrawUsage); this.fillGeo.setAttribute('aRev', this.fillA);
      this.revTex = new THREE.DataTexture(this.revPx = new Uint8Array(this.n * 4), this.nx, this.nz, THREE.RGBAFormat, THREE.UnsignedByteType); this.revTex.magFilter = this.revTex.minFilter = THREE.LinearFilter;
      const fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(.03, .026, .06), roughness: .32, metalness: .2, transparent: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
      fm.userData.noLook = true; fm.onBeforeCompile = sh => { sh.uniforms.uWsF = warpU().uWsF;   /* round: only inside the footprint the ground leaves out */
        sh.vertexShader = 'attribute float aRev; varying float vRev; varying vec3 vFw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFw = (modelMatrix * vec4(transformed, 1.)).xyz; vRev = aRev;');
        sh.fragmentShader = 'uniform vec4 uWsF; varying vec3 vFw; varying float vRev;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (length(vFw.xz - uWsF.xy) > uWsF.z + .02 || vRev < .01) discard;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = vRev;'); };
      fm.customProgramCacheKey = () => 'wsfill2'; this.fill = new THREE.Mesh(this.fillGeo, fm); this.fill.receiveShadow = true; this.fill.frustumCulled = false; this.group.add(this.fill); }
    this.shocks = []; this.beat = 0; this._atRest = false; this._tintOn = false; this._rebuild(); }
  dispose() { scene.remove(this.group); this.geo.dispose(); this.lines.material.dispose(); if (this.fill) { this.fillGeo.dispose(); this.fill.material.dispose(); } }
  _col(d) { d /= this.uk; const t = Math.min(d / 28, 1) + this.beat * .14, tt = Math.min(t, 1), P = WSHPAL.cube, seg = tt * 3, si = Math.min(2, seg | 0), f = seg - si, a = P[si], b = P[si + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, Math.min(WSH.restA + tt * WSH.defA + this.beat * .05, 1)]; }
  tintLocal(lu, lv, radius, c, amt) { radius *= this.uk; const r2 = radius * radius; this._tintOn = true; this._atRest = false;
    for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - lu, dz = this.rv[i] - lv, d2 = dx * dx + dz * dz; if (d2 >= r2) continue;
      const a = amt * (1 - Math.sqrt(d2) / radius); if (a > .02) { this.tint[i * 3] = c[0]; this.tint[i * 3 + 1] = c[1]; this.tint[i * 3 + 2] = c[2]; if (a > this.tintA[i]) this.tintA[i] = Math.min(1, a); } } }
  shock(lu, lv, strength, c, carry) { this._atRest = false; const s = { u: lu, v: lv, r: 0, str: strength * this.uk, life: 1, carry: (carry || WSH.carry0) * 16 * this.uk * WSH.fric[WSH.fricI] };   /* (build 337) carry: the damping length in m (FRICTION) */ if (c) { s.cr = c[0]; s.cg = c[1]; s.cb = c[2]; } this.shocks.push(s); if (this.shocks.length > 10) this.shocks.shift(); }
  dimple(lu, lv, amt) { amt *= this.uk; const fc = (lu + this.hw) / this.cell, fr = (lv + this.hd) / this.cell, c0 = Math.floor(fc), r0 = Math.floor(fr);
    if (c0 < 0 || c0 >= this.nx - 1 || r0 < 0 || r0 >= this.nz - 1) return; this._atRest = false; const tx = fc - c0, tz = fr - r0, nx = this.nx, i = r0 * nx + c0;
    this.vy[i] -= amt * (1 - tx) * (1 - tz); this.vy[i + 1] -= amt * tx * (1 - tz); this.vy[i + nx] -= amt * (1 - tx) * tz; this.vy[i + nx + 1] -= amt * tx * tz; }
  swirlAxis(lu, lv, du, dv, strength, radius, phase) { this._atRest = false; strength *= this.uk; radius *= this.uk;
    const r2 = radius * radius, nl = Math.hypot(du, dv) || 1, fx = du / nl, fz = dv / nl, ppx = -fz, ppz = fx, pitch = .05, roll = .06, tilt = 1.3, churn = .05;
    for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - lu, dz = this.rv[i] - lv, d2 = dx * dx + dz * dz; if (d2 >= r2) continue;
      const d = Math.sqrt(d2) || .01, fall = 1 - d / radius, fall2 = fall * fall, t = dx * fx + dz * fz, s = dx * ppx + dz * ppz, ph = phase + t * pitch;
      this.vy[i] += Math.cos(ph) * (s / radius) * strength * fall2 * tilt; this.vy[i] += Math.sin(ph * 1.7 - s * roll) * strength * fall2 * .55;
      this.vu[i] += -dz / d * strength * churn * fall2; this.vv[i] += dx / d * strength * churn * fall2; } }
  impactLocal(lu, lv, power, c, opt) { if (!this._cubeWall) power *= .6;   // ROBITS: cube faces at FULL strength, other sheets x .6
    const sm = opt && opt.shockMul != null ? opt.shockMul : 1; if (sm > 0) { this.shock(lu, lv, power * sm, c, opt && opt.carry); if (opt && opt.ky != null) this.shocks[this.shocks.length - 1].ky = opt.ky; }
    const rad = (opt && opt.rad != null ? opt.rad : 40 + power * 10) * this.uk; power *= this.uk; this._atRest = false;
    for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - lu, dz = this.rv[i] - lv, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad && d2 > .01) { const d = Math.sqrt(d2), f = (1 - d / rad) * power * .4; this.vu[i] += dx / d * f; this.vv[i] += dz / d * f; this.vy[i] -= f * .4 * (opt && opt.ky != null ? opt.ky : 1); } }   /* (build 343, his: "too much Y") back to ROBITS' dip */   /* REVEAL: the crater's rim RISES (a dip would lie flat on the ground there) */
    this.beat = Math.min(1, this.beat + Math.min(.5, power * .05)); }
  // GRID CITY: shift the state by whole cells as the sheet recentres (the warp stays where it happened)
  scroll(dc, dr) { const nx = this.nx, nz = this.nz;
    const sh = (a, pos, R) => { const o = a.slice(); for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) { const di = r * nx + c, sc = c + dc, sr = r + dr;
      a[di] = sc >= 0 && sc < nx && sr >= 0 && sr < nz ? (pos ? R[di] + (o[sr * nx + sc] - R[sr * nx + sc]) : o[sr * nx + sc]) : (pos ? R[di] : 0); } };
    sh(this.u, true, this.ru); sh(this.v, true, this.rv); for (const a of [this.y, this.vu, this.vv, this.vy, this.tintA]) sh(a, false);
    { const o = this.tint.slice(); this.tint.fill(0); for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) { const sc = c + dc, sr = r + dr; if (sc >= 0 && sc < nx && sr >= 0 && sr < nz) for (let q = 0; q < 3; q++) this.tint[(r * nx + c) * 3 + q] = o[(sr * nx + sc) * 3 + q]; } }
    for (const s of this.shocks) { s.u -= dc * this.cell; s.v -= dr * this.cell; } this._atRest = false; }
  // one ROBITS frame (1/60 s)
  step(pl, pspd) { if (this._atRest && !this.shocks.length && !this._tintOn && this.beat <= .003 && !(pl && !this.far && pspd > WSH.wakeMin && Math.abs(pl.y) < this.cell * 1.5 && Math.abs(pl.x) < this.hw + 24 && Math.abs(pl.z) < this.hd + 24)) return false; /* (heat pass) her standing still no longer keeps her sheet awake */
    this._atRest = false; const dt = 1 / 60;
    const rvM = WARP.mode === 'REVEAL'; for (let si = this.shocks.length - 1; si >= 0; si--) { const sk = this.shocks[si]; sk.r += 480 * this.uk * dt; sk.life -= dt * 1.5; const band = 28 * this.uk;
      for (let i = 0; i < this.n; i++) { const dx = this.u[i] - sk.u, dz = this.v[i] - sk.v, d = Math.sqrt(dx * dx + dz * dz) || .01;
        if (Math.abs(d - sk.r) < band) { const dmp = Math.exp(-sk.r / sk.carry), f = ((band - Math.abs(d - sk.r)) / band) * sk.str * sk.life * dmp, no = Math.sin(i * 2.7 + sk.r * .08) * .4;
          this.vu[i] += ((dx / d) * Math.cos(no) - (dz / d) * Math.sin(no)) * f * dt * 16; this.vv[i] += ((dx / d) * Math.sin(no) + (dz / d) * Math.cos(no)) * f * dt * 16;
          this.vy[i] += Math.sin(i * 1.9 + sk.r * .12) * f * dt * 42 * (sk.ky != null ? sk.ky : 1);   /* REVEAL: the ring has a CREST (mostly up) */
          if (rvM) { const vis = (band - Math.abs(d - sk.r)) / band * Math.min(1, sk.life * 1.6) * dmp * 1.4; if (vis > this.rev[i]) this.rev[i] = Math.min(1, vis); }   /* the reveal rides the ring, dying with its friction */
          if (sk.cr != null) { const ta = Math.min(1, (band - Math.abs(d - sk.r)) / band * sk.life * 1.1); if (ta > this.tintA[i]) { this.tint[i * 3] = sk.cr; this.tint[i * 3 + 1] = sk.cg; this.tint[i * 3 + 2] = sk.cb; this.tintA[i] = ta; this._tintOn = true; } } } }
      if (sk.life <= 0 || sk.r > 800 * this.uk || sk.r > sk.carry * 3) this.shocks.splice(si, 1); }   /* the hard safety max: 3 carry lengths */
    let near = false;
    if (pl && !this.far && Math.abs(pl.y) < this.cell * 1.5 && Math.abs(pl.x) < this.hw + 24 && Math.abs(pl.z) < this.hd + 24) { near = true;   // her running wake: in-plane only, Y stays flat
      const tt = Math.min(pspd / 220, 1), R = 100;
      for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - pl.x, dz = this.rv[i] - pl.z, d2 = dx * dx + dz * dz;
        if (d2 < R * R && d2 > .01) { const d = Math.sqrt(d2), fo = (1 - d / R) * (1 - d / R); this.vu[i] += dx / d * fo * (.15 + tt * .2); this.vv[i] += dz / d * fo * (.15 + tt * .2); this.vy[i] = 0; } } }
    let moved = 0; const act = this._act;
    for (let r = 0; r < this.nz; r++) for (let c = 0; c < this.nx; c++) { const i = r * this.nx + c;
      if (r === 0 || r === this.nz - 1 || c === 0 || c === this.nx - 1) { this.u[i] = this.ru[i]; this.v[i] = this.rv[i]; this.y[i] = this.ry[i]; this.vu[i] = this.vv[i] = this.vy[i] = 0; act[i] = 0; continue; }
      this.vu[i] = (this.vu[i] + (this.ru[i] - this.u[i]) * .012) * .92; this.vv[i] = (this.vv[i] + (this.rv[i] - this.v[i]) * .012) * .92; this.vy[i] = (this.vy[i] + (this.ry[i] - this.y[i]) * .014) * .91;
      this.u[i] += this.vu[i]; this.v[i] += this.vv[i]; this.y[i] += this.vy[i];
      const mv = Math.abs(this.vu[i]) + Math.abs(this.vv[i]) + Math.abs(this.vy[i]), dp = Math.abs(this.u[i] - this.ru[i]) + Math.abs(this.v[i] - this.rv[i]) + Math.abs(this.y[i]);
      act[i] = mv + dp > .05 ? 1 : 0; moved += mv; }
    this._revOn = false; if (WARP.mode === 'REVEAL') { const R = this.rev; for (let i = 0; i < this.n; i++) {   // how far the grid is OUT here: displacement + height + paint, rising fast, fading slowly
        R[i] *= WSH.revDecay;   /* (build 335, his: "the falloff is very sensitive... ripples all the way back to you") the reveal is only what revStamp put there, LOCAL to each event, gone in ~.6 s -- the ripple still runs, unseen */ if (R[i] > .01) { act[i] = 1; this._revOn = true; } } }
    this.beat *= .9;
    if (this._tintOn) { let any = 0; for (let i = 0; i < this.n; i++) { if (this.tintA[i] > .02) { this.tintA[i] *= WSH.tintDecay; any = 1; } else this.tintA[i] = 0; } if (!any) this._tintOn = false; }
    const busy = this.shocks.length > 0 || (near && pspd > WSH.wakeMin) || this.beat > .003 || moved > this.n * .0007 || this._tintOn || this._revOn;
    if (busy) this._sleep = 0; else if ((this._sleep = (this._sleep || 0) + 1) > 2) this._atRest = true;
    this._dirty = true; return true; }
  // a LOCAL reveal: nodes within R (units) of (lu, lv) shown, a steep edge (full to .55 R, nothing past R)
  revStamp(lu, lv, R, amt = 1) { R *= WSH.revK * this.uk; if (this.far) R = Math.max(R, 24);   /* never thinner than ~1.5 coarse cells */ if (R <= 0) return; this._atRest = false; const c0 = Math.max(1, Math.ceil((lu - R + this.hw) / this.cell)), c1 = Math.min(this.nx - 2, Math.floor((lu + R + this.hw) / this.cell)), r0 = Math.max(1, Math.ceil((lv - R + this.hd) / this.cell)), r1 = Math.min(this.nz - 2, Math.floor((lv + R + this.hd) / this.cell));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * this.nx + c, d = Math.hypot(this.ru[i] - lu, this.rv[i] - lv) / R; if (d >= 1) continue; const f = amt * (d < .55 ? 1 : 1 - (d - .55) / .45); if (f > this.rev[i]) this.rev[i] = f; } }
  // THE BARREL SWELL (build 336, his: "the projectiles were the size of a barrel, and that barrel makes a swell around it"): a moving bulge round a projectile's
  // path -- the lines bow OUT from the line of flight and UP under it, and relax behind it (a wake). dir (du, dv) in the sheet's plane; R, k, ky in its units
  swell(lu, lv, du, dv, R, k, ky) { this._atRest = false; R *= this.uk; k *= this.uk; ky *= this.uk; if (this.far) R = Math.max(R, 24); const nl = Math.hypot(du, dv) || 1, fx = du / nl, fz = dv / nl;
    const c0 = Math.max(1, Math.ceil((lu - R + this.hw) / this.cell)), c1 = Math.min(this.nx - 2, Math.floor((lu + R + this.hw) / this.cell)), r0 = Math.max(1, Math.ceil((lv - R + this.hd) / this.cell)), r1 = Math.min(this.nz - 2, Math.floor((lv + R + this.hd) / this.cell));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * this.nx + c, dx = this.ru[i] - lu, dz = this.rv[i] - lv, d = Math.hypot(dx, dz); if (d >= R) continue;
      const fall = 1 - d / R, f2 = fall * fall, side = dx * -fz + dz * fx, sg = side >= 0 ? 1 : -1;   /* perpendicular to the flight: pushed to its own side */
      this.vu[i] += -fz * sg * k * f2; this.vv[i] += fx * sg * k * f2; this.vy[i] += ky * f2; } }
  _cr(a, b, c, d, t) { const t2 = t * t, t3 = t2 * t; return .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); }
  _rebuild(partial) { this._rv = WARP.mode === 'REVEAL';   /* (build 326) the cube's sheets too */ const pos = this.posAttr.array, col = this.colAttr.array, SD = this.SUBDIV, nx = this.nx, nz = this.nz, U = this.u, V = this.v, Y = this.y, act = this._act, ys = this.ys, B = WSH.bright;
    const P = partial && !this._full; this._full = false; let vi = 0;
    const g = (A, r, c) => A[Math.min(nz - 1, Math.max(0, r)) * nx + Math.min(nx - 1, Math.max(0, c))];
    for (let ei = 0; ei < this._edges.length; ei++) { const e = this._edges[ei], row = e.row, r = e.r, c = e.c, i0 = r * nx + c, i1 = row ? i0 + 1 : i0 + nx;
      if (P) { let d; if (row) d = act[r * nx + Math.max(0, c - 1)] | act[i0] | act[i1] | act[r * nx + Math.min(nx - 1, c + 2)]; else d = act[Math.max(0, r - 1) * nx + c] | act[i0] | act[i1] | act[Math.min(nz - 1, r + 2) * nx + c];
        if (!d && this._tintOn && (this.tintA[i0] > .01 || this.tintA[i1] > .01)) d = 1; if (!d) { vi += SD * 2; continue; } }
      const d0 = Math.hypot(U[i0] - this.ru[i0], V[i0] - this.rv[i0], Y[i0] * 1.5), d1 = Math.hypot(U[i1] - this.ru[i1], V[i1] - this.rv[i1], Y[i1] * 1.5), d = (d0 + d1) * .5;
      const cl = this._col(d), dm = d / this.uk, glow = dm > 8 ? Math.min(dm / 16, 1) : 0; let a = cl[3] * (1 + glow * 1.2); if (this._rv) a *= Math.min(1.6, (this.rev[i0] + this.rev[i1]) * 1.1);   /* REVEAL: the shown lines read brighter than the resting lattice */ if (this._radMul) a *= (this._radMul[i0] + this._radMul[i1]) * .5;
      let R = cl[0] / 255, G = cl[1] / 255, Bc = cl[2] / 255;
      if (this._tintOn) { const ta = (this.tintA[i0] + this.tintA[i1]) * .5; if (ta > .01) { const w = Math.min(1, ta * 2.8), T = this.tint; R = R * (1 - w) + (T[i0 * 3] + T[i1 * 3]) * .5 * w; G = G * (1 - w) + (T[i0 * 3 + 1] + T[i1 * 3 + 1]) * .5 * w; Bc = Bc * (1 - w) + (T[i0 * 3 + 2] + T[i1 * 3 + 2]) * .5 * w; } }
      const rf = R * B * a, gf = G * B * a, bf = Bc * B * a; let pu = U[i0], pv = V[i0], py = Y[i0];
      for (let s = 0; s < SD; s++) { const t = (s + 1) / SD; let cu, cv, cy;
        if (row) { cu = this._cr(g(U, r, c - 1), U[i0], U[i1], g(U, r, c + 2), t); cv = this._cr(g(V, r, c - 1), V[i0], V[i1], g(V, r, c + 2), t); cy = this._cr(g(Y, r, c - 1), Y[i0], Y[i1], g(Y, r, c + 2), t); }
        else { cu = this._cr(g(U, r - 1, c), U[i0], U[i1], g(U, r + 2, c), t); cv = this._cr(g(V, r - 1, c), V[i0], V[i1], g(V, r + 2, c), t); cy = this._cr(g(Y, r - 1, c), Y[i0], Y[i1], g(Y, r + 2, c), t); }
        const cl0 = this._rv ? 0 : -1e9; let o = vi * 3; pos[o] = pu; pos[o + 1] = Math.max(py, cl0) * ys; pos[o + 2] = pv; col[o] = rf; col[o + 1] = gf; col[o + 2] = bf; vi++;
        o = vi * 3; pos[o] = cu; pos[o + 1] = Math.max(cy, cl0) * ys;   /* REVEAL: a dip lies flat on the ground (never sinks out of sight) */ pos[o + 2] = cv; col[o] = rf; col[o + 1] = gf; col[o + 2] = bf; vi++; pu = cu; pv = cv; py = cy; } }
    if (this.fill) { const fp = this.fillPos.array, rv = this._rv && !!this.fill, fa = this.fillA.array, oy = rv ? -.3 : -.8; for (let i = 0; i < this.n; i++) { fp[i * 3] = U[i]; fp[i * 3 + 1] = Y[i] * ys + oy; fp[i * 3 + 2] = V[i]; fa[i] = rv ? Math.min(1, this.rev[i] * 1.15) : 1; }
      this.fillPos.needsUpdate = true; this.fillA.needsUpdate = true;
      if (rv) { const px = this.revPx; for (let i = 0; i < this.n; i++) px[i * 4] = Math.min(255, this.rev[i] * 1.15 * 255) | 0; this.revTex.needsUpdate = true; } }   /* the fill: 5 cm under the lines */
    this.posAttr.needsUpdate = true; this.colAttr.needsUpdate = true; this._dirty = false; }
  // a world point in this sheet's units (local x = u, y = out of the plane, z = v; y sign as simulated)
  toLocal(p, o = _wsV) { o.copy(p); this.group.worldToLocal(o); o.y *= this.ys; return o; }
}
function wsGround() { if (WSH.ground) return WSH.ground; const S = WSH.ground = new WSheet({ cols: WSH.n, rows: WSH.n, radial: .72, fill: true }); S.ci = null; WSH.list.push(S); return S; }
function wsCube() { if (WSH.cube || !CZ.on || !CZ.built) return WSH.cube; WSH.cube = CZFR.map(F => { const S = new WSheet({ cols: WSH.cN, rows: WSH.cN, cubeWall: true, flipY: true });
    S.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.tx, F.n, F.tz)); czWorld(F, 0, .04, 0, S.group.position); S.group.updateMatrixWorld(true); WSH.list.push(S); return S; }); return WSH.cube; }
// THE FAR TIER (build 338, his: "a rocket makes the grid go maybe 30 feet, then it just stops... it should go as long as the rocket goes"): what limited
// it was the ground sheet itself -- 48 x 48 one-metre cells round her (+-23 m, fading from 17 m). REVEAL hides it at rest, so a COARSE second sheet
// (48 x 48 four-metre cells, ~190 m across, following her by whole cells) carries every kick further out; it steps aside inside the fine one.
// REVEAL only (in MIX / SHEET its resting lattice would double the board); asleep and drawn empty when nothing is happening
function wsFar(on) { if (!on) { if (WSH.far) { WSH.far.dispose(); WSH.list.splice(WSH.list.indexOf(WSH.far), 1); WSH.far = null; } return null; }
  if (!WSH.far) { const S = WSH.far = new WSheet({ cols: 48, rows: 48, cellM: 4, radial: .9, hole: 17 }); S.far = true; S.ci = null; S.lines.visible = false;   /* (build 343, his: "a BIGGER GRID looks horrible") it only SIMULATES: the ground shader draws the 1 m lines from its texture */
    S.ftex = new THREE.DataTexture(S.fpx = new Uint8Array(S.n * 4), S.nx, S.nz, THREE.RGBAFormat, THREE.UnsignedByteType); S.ftex.magFilter = S.ftex.minFilter = THREE.LinearFilter; WSH.list.push(S); } return WSH.far; }
// pack the far tier: R, G = in-plane displacement (+-2 m), B = reveal, A = stress (the colour ramp)
function wsFarPack(S) { const px = S.fpx, m = 4 / 16; for (let i = 0; i < S.n; i++) { const dx = (S.u[i] - S.ru[i]) * m, dz = (S.v[i] - S.rv[i]) * m, o = i * 4;
  px[o] = 128 + Math.max(-127, Math.min(127, dx / 2 * 127)) | 0; px[o + 1] = 128 + Math.max(-127, Math.min(127, dz / 2 * 127)) | 0; px[o + 2] = Math.min(255, S.rev[i] * 1.3 * 255) | 0; px[o + 3] = Math.min(255, Math.hypot(dx, dz) / 1.2 * 255) | 0; } S.ftex.needsUpdate = true; }
function wsOff() { for (const S of WSH.list) S.dispose(); WSH.list.length = 0; WSH.ground = null; WSH.cube = null; WSH.far = null; warpU().uWxO.value.w = 0; warpU().uWsD.value = 0; warpU().uWsF.value.w = 0; warpU().uWsRO.value.w = 0; }
function herW(o = new THREE.Vector3()) { return GF.local ? gfW(player.pos, o) : o.copy(player.pos); }
// the feeders: every sheet within reach (ROBITS gridSheetsBlast / gridSheetWake / gridSheetsTint / the swirl), world points in, ROBITS units inside
// the projectile styles (m: R swell radius, rv reveal tube, h the height it still reaches the sheet from; k / ky the in-plane / lift kicks per frame)
const WSW = { pistol: { R: 1.4, rv: 1.8, h: 2.6, k: 5, ky: 4, dim: 2.6 }, auto: { R: 1.1, rv: 1.4, h: 2.4, k: 3, ky: 2.4, dim: 1.6 },   /* (build 337, his: "they should go UP off the plane a little") ky: the lift */
  rifle: { R: 1.2, rv: 2.4, h: 3, k: 8, ky: 6.5, dim: 4.2 }, rocket: { R: 2.6, rv: 3.2, h: 4, k: 3.5, ky: 3.6, dim: 1.6, g: 1 }, seeker: { R: 1.8, rv: 2.2, h: 3.5, k: 2, ky: 2, dim: .9, g: .55 } };
function wsBlast(p, power, reach0, c, opt) { arrKick(p, power, Math.max(2, (opt && opt.rad ? opt.rad : 40 + power * 10) / 16));   /* the ARRIVAL PIECE (03d) takes every kick */ for (const S of WSH.list) { if (!S.group.visible) continue; const L = S.toLocal(p), reach = reach0 * S.uk; if (Math.abs(L.y) >= reach || Math.abs(L.x) > S.hw + reach || Math.abs(L.z) > S.hd + reach) continue;
  const fo = 1 - Math.abs(L.y) / reach; if (fo > .02) { S.impactLocal(Math.max(-S.hw, Math.min(S.hw, L.x)), Math.max(-S.hd, Math.min(S.hd, L.z)), power * fo, c, opt); if (opt && opt.rv) S.revStamp(L.x, L.z, opt.rv * 16, fo); } } }
function wsWake(p, amt, c, tintR = 20, tintA = .5) { arrKick(p, amt * .5, 1.2, false); for (const S of WSH.list) { if (!S.group.visible) continue; const L = S.toLocal(p); if (Math.abs(L.y) < S.cell * 1.4 * S.uk && Math.abs(L.x) < S.hw && Math.abs(L.z) < S.hd) { S.dimple(L.x, L.z, amt); if (c) S.tintLocal(L.x, L.z, tintR, c, tintA); } } }
function wsSwirl(p, dir, strength, radius, phase, c) { for (const S of WSH.list) { if (!S.group.visible) continue; const L = S.toLocal(p), ru = radius * S.uk; if (Math.abs(L.y) >= ru || Math.abs(L.x) > S.hw || Math.abs(L.z) > S.hd) continue;
  const lx = L.x, lz = L.z, D = _wsV.copy(dir).applyQuaternion(_wsQ.copy(S.group.quaternion).invert()), fo = 1 - Math.abs(L.y) / ru; S.swirlAxis(lx, lz, D.x, D.z, strength * fo, radius, phase); if (c) S.tintLocal(lx, lz, radius * .5, c, .45 * fo); } }
function wsTick(dt) { const G = wsGround(); wsCube(); warpU().uWsD.value = WSH.cube && WARP.mode !== 'REVEAL' ? 1.6 : 0;   /* REVEAL keeps the cube's painted faces (no dark face, no depth push) */
  { const ci = Math.round(player.pos.x), cj = Math.round(player.pos.z); if ((GF.kind === 'flat' || !CZ.on) && !voxDeep()) { /* (build 278) no line sheet on the voxel planet: its blocks are the grid (02b) */ if (G.ci !== null && (ci !== G.ci || cj !== G.cj)) { if (Math.abs(ci - G.ci) < G.nx && Math.abs(cj - G.cj) < G.nz) G.scroll(ci - G.ci, cj - G.cj); else G._full = true; G._full = true; }
    G.ci = ci; G.cj = cj; G.group.position.set(ci, ground.position.y + .03, cj); G.group.updateMatrixWorld(true); G.group.visible = true; if (G.fill) G.fill.visible = WSH.fillOn; } else G.group.visible = false; }
  { const F = wsFar(WARP.mode === 'REVEAL' && G.group.visible); if (F) { const ci = Math.round(player.pos.x / 4), cj = Math.round(player.pos.z / 4);
      if (F.ci !== null && (ci !== F.ci || cj !== F.cj)) { if (Math.abs(ci - F.ci) < F.nx && Math.abs(cj - F.cj) < F.nz) F.scroll(ci - F.ci, cj - F.cj); F._full = true; }
      F.ci = ci; F.cj = cj; F.group.position.set(ci * 4, ground.position.y + .02, cj * 4); F.group.updateMatrixWorld(true);
      const U = warpU(); U.uWxT.value = F.ftex; U.uWxO.value.set(F.group.position.x - F.hw / 4, F.group.position.z - F.hd / 4, 1 / (2 * F.hw / 4), 1); } else warpU().uWxO.value.w = 0; }
  const U = warpU(); U.uWsC.value.set(G.group.position.x, G.group.position.z, G.hw / 16 * .62, G.hw / 16 * .92); const rvm = WARP.mode === 'REVEAL'; U.uWsF.value.set(G.group.position.x, G.group.position.z, G.hw / 16 * .86, G.group.visible && WSH.fillOn && !rvm ? 1 : 0);
  U.uWsR.value = G.revTex; U.uWsRO.value.set(G.group.position.x - G.hw / 16, G.group.position.z - G.hd / 16, 1 / (2 * G.hw / 16), 0);   /* (build 322, his: "the dark side pokes through") REVEAL never opens the ground */
  if (G.fill) G.fill.visible = WSH.fillOn && !rvm;   /* ...and draws no dark fill: only its lines, on the real ground */
  const pw = herW(_wsP), spd = Math.hypot(player.vel.x, player.vel.z) * 16;
  // projectiles (build 336): the NEAREST WSH.nearN only (phone cost). Each: ROBITS' wake (dimple + tint) + the BARREL SWELL round its path + a local
  // reveal tube. Styles: pistol / SMG a thin fast wake; rifle a sharper, longer streak; rocket a big heavy swell (+ the corkscrew); heat-seeker lighter
  const PJ = WSH._pj || (WSH._pj = []); PJ.length = 0;
  for (const B of bullets) if (B.m) PJ.push(B); for (const R of rockets) if (R.m) PJ.push(R);
  if (PJ.length > WSH.nearN) { for (const o of PJ) o._wd = o.m.position.distanceToSquared(pw); PJ.sort((a, b) => a._wd - b._wd); PJ.length = WSH.nearN; }
  for (const B of PJ) { const rk = rockets.includes(B);
    if (!rk && !B._wk) B._wk = WPRO[weapon()] || WPRO.pistol;
    const st = rk ? (B.hm ? WSW.seeker : WSW.rocket) : B._wk === WPRO.rifle ? WSW.rifle : B._wk === WPRO.rifle_auto ? WSW.auto : WSW.pistol, k = (rk ? 1 : warpPow(B)) * WARP.gain;
    const col = hexRGB(rk ? (B.hm ? 0xff5ac8 : WPRO.rocket.c) : B.col != null ? B.col : B._wk.c);
    if (rk) { B._wa = (B._wa || 0) + dt; wsSwirl(B.m.position, B.v, .32 * st.g * WARP.gain, 52 * st.g, B._wa * 14, col); }
    wsWake(B.m.position, WARP.mode === 'REVEAL' ? 0 : st.dim * k * (rk ? 1 : WSH.bLift), col, 20, ((B._wt = (B._wt || 0) + 1) & 1) ? .5 : 0);
    for (const S of WSH.list) { if (!S.group.visible) continue; const L = S.toLocal(B.m.position); if (L.y >= st.h * 16 * S.uk || L.y < -16 * S.uk || Math.abs(L.x) > S.hw || Math.abs(L.z) > S.hd) continue;
      const fo = 1 - Math.max(0, L.y) / (st.h * 16 * S.uk), lx = L.x, lz = L.z, D = _wsV.copy(B.v).applyQuaternion(_wsQ.copy(S.group.quaternion).invert());
      S.swell(lx, lz, D.x, D.z, st.R * 16, st.k * k * fo, st.ky * k * fo * (rk ? 1 : WSH.bLift)); S.revStamp(lx, lz, st.rv * 16, fo); } }
  // (heat pass) the cube face on the FAR side of the planet (camera beyond the centre, away from it, as the block shards: 01 shardFaces) is behind the
  // cube body: its sheet is hidden, not stepped, not rebuilt -- it wakes the moment the camera comes round
  if (WSH.cube) { _wsC.copy(camera.position).sub(CZ.c); for (let f = 0; f < WSH.cube.length; f++) { const n = CZFR[f].n; WSH.cube[f].group.visible = _wsC.dot(n) > (WSH.cubeCull ? CZ.h - 4 : -CZ.h * 1.1); } } /* (1951) a face's grid only while the camera is in front of its plane (4 m for lines lifted off it): a face behind its plane is hidden by the cube itself. Perf PERFORMANCE: CUBE GRID CULL (santa.wscull) */
  WSH.acc = Math.min(WSH.acc + dt, 3 / 60); let st = 0;
  while (WSH.acc >= 1 / 60) { WSH.acc -= 1 / 60; st++; for (const S of WSH.list) { if (!S.group.visible) continue; const L = S.toLocal(pw, _wsL); S.step(L, spd); } }
  WSH.steps = st; for (const S of WSH.list) if (S._dirty && S.group.visible) { if (S.far) { wsFarPack(S); S._dirty = false; } else S._rebuild(true); } }
const _wsP = new THREE.Vector3(), _wsL = new THREE.Vector3(), _wsC = new THREE.Vector3();
try { const r = parseFloat(localStorage.getItem('santa.revk')); if (r > 0 && r <= 3) WSH.revK = r; { const b = parseFloat(localStorage.getItem('santa.blift')); if ([.3, .6, 1].includes(b)) WSH.bLift = b; } const f = +localStorage.getItem('santa.gfric'); if (localStorage.getItem('santa.gfric') !== null && f >= 0 && f < 3) WSH.fricI = f; } catch (e) {}
// ---- the hooks: what each thing does to the grid (ROBITS' calls, in its units x 1.25 = m/s here; his: "different projectiles do different effects")
//   pistol: a clean wake -- the grid parts along the path over a trench (ROBITS bullet dimple .7-2.6 / frame) | rifle: a sharper, deeper, narrower channel |
//   auto rifle: a light chatter | rocket: a dent trail in flight, then a big expanding shock ring + a dip | grenade / barrel: a CRATER (ROBITS grenade:
//   suck -5 + shock 3.2) that rebounds and wobbles (a second, late ring) | plasma: two rings, fast + slow | vortex: a spiral swirl | robot: ROBITS'
//   big one (suck -12, shocks 10 + 5.5) | pop: a small ring. A power-up bullet and the combo level multiply it all (warpPow).
const WPRO = { pistol: { R: .9, k: 3, ky: 4.5, c: 0x36e8ff }, dual: { R: .9, k: 3, ky: 4.5, c: 0x36e8ff }, rifle: { R: .65, k: 5, ky: 8.5, c: 0x7fa8ff }, rifle_auto: { R: .7, k: 1.8, ky: 2.6, c: 0x40ffb0 }, rocket: { R: 1.3, k: 2.5, ky: 3.5, c: 0xffa040 } };
// the colour each thing paints (a power-up bullet: its power-up's colour, 05g U.col; the combo: its blue)
const WKCOL = { rocket: 0xff8a1a, crater: 0xff5a1a, plasma: 0xa060ff, vortex: 0xff3ad2, robot: 0xff3048, pop: 0xff8a1a };
const _wcol = {}; function wcol(hex) { return _wcol[hex] || (_wcol[hex] = new THREE.Color(hex)); }
function bulCol(B) { return wcol(B.col != null ? B.col : (B._wk || WPRO.pistol).c); }
function warpOn(m) { return WARP.mode === m; }
function warpF() { return warpOn('WORLD') || warpOn('MIX') || warpOn('REVEAL') ? WGF : warpOn('CUBE') ? warpCubeField() : null; }
// MIX (build 278, his: "I can almost see MIXING these three"): SHEET (the one grid, deforming) + AIR (the screen ripple / chromatic aberration, on blasts,
// slams, landings and big hits only -- "a little weird on the bullets") + FIELD (its hit-point glow on the blocks + the colour wash; no bullet wakes in it)
// REVEAL (build 305, his: "the regular ground showing, and only where things happen the grid is REVEALED... out of a blended gradient of no opacity into
// opacity"): MIX's feeds, but the sheet's lines + fill take their opacity from how excited each node is (WSheet.rev) and the ground is only cut away
// where that is high (uWsR) -- no board, no resting lattice
function wSheet() { return warpOn('SHEET') || warpOn('MIX') || warpOn('REVEAL'); }
function wAir() { return warpOn('LOCAL') || warpOn('MIX') || warpOn('REVEAL'); }
function warpHit(p, dir, what) { if (typeof arnRip === 'function') arnRip(p.x, p.y, p.z, .55);   /* (05y) the arena's SQUARE wall grid ripples where a shot lands */ if (NET.noWarp) return; netKick(['h', p.x, p.y, p.z, dir.x, dir.y, dir.z, what || '']); /* ONLINE (11_net): the others' grids kick too */ if (WARP.mode === 'OFF') return; const k = warpPow(null) * WARP.gain;
  let col = wcol(WPRO.pistol.c), hb = null; for (const B of bullets) if (B.m && B.m.position.distanceToSquared(p) < 1) { col = bulCol(B); hb = B; break; }   /* the bullet that hit is still in the list here */
  const hv = hb && hb.pw ? 2 : hb && hb._wk === WPRO.rifle ? 1.5 : 1;
  if (wSheet()) wsBlast(p, (hv > 1.4 ? 4 * hv : 2) * k, 40, hexRGB(col.getHex()), { rad: hv > 1.4 ? 56 : 40, shockMul: .35, rv: hv > 1.4 ? 2.5 : 1.8, carry: hv > 1.4 ? 3 : 2.2, ky: WSH.bLift });   /* (build 346, his: "tone down the Y from your bullets") */   /* ROBITS: a bullet's chip; a HEAVY round (4 x heaviness, rad 56) */
  if (warpOn('SHEET')) return;
  if (warpOn('LOCAL') || (warpOn('MIX') && hv > 1.4)) { WRINGS.push({ p: p.clone(), t: 0, life: .35, str: .9 * k, v: 6, w: .25 }); if (WRINGS.length > 16) WRINGS.shift(); }
  const F = warpF(); if (F) { F.push(p, 1.1, 2.5 * k, -3 * k, 2.5); F.shock(p, 1.3 * k, .5, 8, 2.5, 0, col); F.paint(p, 1.8, col, .95, 3); } }
// THE SLIDE TACKLE's FX (build 511, his: "between the warp and the chromatic aberration and the particles it's a little much -- you can't even really see
// yourself... SLIDERS to tone some of it down"): one strength per layer, x the master. 09 slideTackle sets WARP.slide around its own warpBlast / wsWake
// calls. warp = the grid it bends; ring = the AIR screen ring's refraction; chroma = that ring's colour split (fades out round her during a slide);
// particles = the crystals, sparks, ground chips; master also scales the slide's shake. Perf panel GRID > SLIDE FX, remembered (santa.slfx).
const SLFX = { master: 1, warp: 1, chroma: 1, part: 1, ring: 1, fade: 0 };
try { Object.assign(SLFX, JSON.parse(localStorage.getItem('santa.slfx') || '{}')); } catch (e) {} SLFX.fade = 0;
function slK(k) { return SLFX.master * (k === 'master' ? 1 : SLFX[k]); }
function warpBlast(p, R = 2.3, power = 1, fx = null, snd = 'boom', launch = 1) { const power0 = power, sl = !!WARP.slide; if (!sl && typeof arnRip === 'function') arnRip(p.x, p.y, p.z, Math.min(2, .8 + R * .25 * power));   /* (05y) a blast near the arena walls */ if (sl) power *= slK('warp'); if (NET.noWarp) return; netKick(['b', p.x, p.y, p.z, R, power, fx || '', snd || '', launch]); /* ONLINE (11_net) */ if (WARP.mode === 'OFF') return; const pw = Math.min(2, sl ? power : Math.max(.5, power)) * warpPow(null) * WARP.gain;   /* (build 597) a slide's power has no floor: SLIDE WARP 0 = no grid */
  /* the AIR ring (build 597, his: "turned all the way DOWN it made it way MORE exaggerated"): its refraction and its colour split are now SEPARATE absolute
     strengths (was a ratio chroma / ring -- ring near 0 blew the split up x20). A blast's ring at WSCR.blast (.6 of 596 = BLAST WARP 1) */
  if (wAir()) { const b = 2.4 * Math.min(1.6, Math.min(2, Math.max(.5, power0)) * warpPow(null) * WARP.gain) * (sl ? 1 : WSCR.blast), st = b * (sl ? slK('ring') : 1); WRINGS.push({ p: p.clone(), t: 0, life: .7, str: st, v: 14, w: .9, chs: sl ? b * slK('chroma') : st }); if (WRINGS.length > 16) WRINGS.shift(); }   /* (the slide's power already carries x warp: undone for the ring) */
  const kind0 = fx === 'vortex' ? 'vortex' : fx === 'robot' ? 'robot' : (fx === 'pop' || snd === 'pop') ? 'pop' : (fx === 'plasma' || snd === 'plasma') ? 'plasma' : launch > 1.3 || R >= 2.9 ? 'crater' : 'rocket';
  if (wSheet()) { WARP.last = kind0; const c = hexRGB(facWarp(WKCOL[kind0] || WKCOL.rocket, kind0)), reach = (R * 2 + 1.5) * 16;   /* ROBITS sheet powers: rocket 12, bomb / barrel ~9, arrow 7, nuke 16, grenade 3.5 */
    const P = { rocket: 12, crater: 9, plasma: 7, vortex: 5, robot: 16, pop: 3 }[kind0] * pw; const ek = Math.min(1.3, Math.max(.7, pw)); wsBlast(p, P, reach, c, { rv: { rocket: 4, crater: 3.5, plasma: 3, vortex: 3, robot: 4.5, pop: 2 }[kind0] * ek, carry: { rocket: 12, crater: 10, plasma: 9, vortex: 8, robot: 14, pop: 4 }[kind0] * ek });
    if (kind0 === 'vortex') for (let q = 0; q < 3; q++) wsSwirl(p, _wsV.set(Math.cos(q * 2.1), 0, Math.sin(q * 2.1)), 2, R * 40, q * 2, c);
    if (kind0 === 'crater' || kind0 === 'robot') for (let q = 0; q < 4; q++) { const a = q * 1.57 + .4; wsBlast(_wsP.set(p.x + Math.cos(a) * R * .6, p.y, p.z + Math.sin(a) * R * .6), P * .45, reach * .6, c); }   /* ROBITS bomb: a ring of smaller blasts round it */
    if (warpOn('SHEET')) return; }
  const F = warpF(); if (!F) return; const H = R * 2 + 1.5, kind = fx === 'vortex' ? 'vortex' : fx === 'robot' ? 'robot' : (fx === 'pop' || snd === 'pop') ? 'pop' : (fx === 'plasma' || snd === 'plasma') ? 'plasma' : launch > 1.3 || R >= 2.9 ? 'crater' : 'rocket';
  WARP.last = kind; const col = wcol(facWarp(WKCOL[kind] || WKCOL.rocket, kind)); F.paint(p, R * 2.4, col, WARP.slide ? Math.min(1, slK('warp')) : 1, H);   /* the slide's colour wash goes with SLIDE WARP */
  const S0 = F.shock.bind(F); F.shock = (p, str, life, v, H, dl = 0) => S0(p, str, life, v, H, dl, col);   /* every ring of this blast carries its colour */
  if (kind === 'rocket') { F.push(p, R * 2.2, 5 * pw, -7 * pw, H, .5); F.shock(p, 6 * pw, 1.2, 10, H); F.shock(p, 2.5 * pw, 1, 6, H, .12); }
  else if (kind === 'crater') { F.push(p, R * 1.9, -6 * pw, -14 * pw, H, .35); F.shock(p, 3.4 * pw, 1.1, 9, H); F.shock(p, 2 * pw, 1, 7, H, .22); }   // the suck + the dip, then a late ring: the rebound wobble
  else if (kind === 'plasma') { F.push(p, R * 1.6, 3 * pw, 4 * pw, H); F.shock(p, 4.5 * pw, .9, 13, H); F.shock(p, 3 * pw, 1.4, 5.5, H, .1); }
  else if (kind === 'vortex') { F.swirl(p, R * 2.6, 10 * pw, 4 * pw, 5 * pw, H); F.shock(p, 3 * pw, 1.2, 8, H); }
  else if (kind === 'robot') { F.push(p, R * 1.6, -12 * pw, -12 * pw, H, .5); F.shock(p, 10 * pw, 1.3, 10, H); F.shock(p, 5.5 * pw, 1.2, 7, H, .15); }
  else { F.push(p, R * 1.4, 2.5 * pw, -3 * pw, H); F.shock(p, 1.8 * pw, .7, 8, H); }
  delete F.shock; }
// HER GROUND SLAM (his: called out by name) -- ROBITS slam: str * 4.5, rad min(56, 38 + str * 20); here by her height factor k (0..1, 09 slamImpact), bigger
// (build 517, his: "when I slam down the grid isn't really warping as much as I wanted, and the melee doesn't really work the grid either... it's mostly
// the SLAM and the MELEE that should be more affected"): WKM = their strengths (perf panel GRID: SLAM WARP / MELEE WARP, 0..2, santa.wkm). Bullets untouched.
const WKM = { slam: 1, melee: 1 }; try { Object.assign(WKM, JSON.parse(localStorage.getItem('santa.wkm') || '{}')); } catch (e) {}
// a MELEE hit: a sharp local punch-in at the hit point, driven along the swing (sm = a SMASH attack, fin = the finisher, lunge = the smash's take-off)
function warpMelee(p, dir, sm = false, fin = false, lunge = false) { if (WARP.mode === 'OFF' || !wSheet()) return; const K = WKM.melee * WARP.gain; if (K <= 0) return;
  const pw = (lunge ? 2 : sm ? 6 : 4.5) * (fin ? 1.6 : 1) * K, c = hexRGB(sm ? 0xff5ac8 : 0x6ff7ff);
  wsBlast(p, pw, 40, c, { rad: (lunge ? 22 : 30) * (fin ? 1.3 : 1), shockMul: .5, rv: (lunge ? 1.5 : 2.4) * (fin ? 1.3 : 1), carry: (lunge ? 2 : 3.5) * (fin ? 1.4 : 1) * Math.min(1.6, K) });
  if (dir && !lunge) for (const S of WSH.list) { if (!S.group.visible) continue; const L = S.toLocal(p); if (Math.abs(L.y) > 40 * S.uk || Math.abs(L.x) > S.hw || Math.abs(L.z) > S.hd) continue;
    const D = _wsV.copy(dir).applyQuaternion(_wsQ.copy(S.group.quaternion).invert()); S.swell(L.x, L.z, D.x, D.z, 26, 9 * K * (fin ? 1.5 : 1), 1.5 * K); }   /* the drive along the swing */
  if (wAir() && fin) WRINGS.push({ p: p.clone(), t: 0, life: .4, str: .9 * K, v: 9, w: .5 }); }
function warpSlam(p, k = 0) { if (WARP.mode === 'OFF') return; if (!wSheet()) { warpBlast(p, 2.5 + k * 2, 1 + k, null, 'boom', 1.6); return; } const c = hexRGB(0x6ff7ff);   /* hot cyan: a violet slam vanished into the cube's violet top face */
  const SK = WKM.slam; wsBlast(p, 7.5 * (1 + 2 * k) * SK * WARP.gain, 60, c, { rad: Math.min(64, 40 + (1 + 2 * k) * 20) * (1 + k * .7), rv: (3 + 2 * k) * Math.min(1.5, SK), carry: (11 + 11 * k) * SK });   /* (517) a BIG ground shockwave by height: was 4.5 x, carry 7-10 */
  if (wAir()) WRINGS.push({ p: p.clone(), t: 0, life: .8, str: 2 * (1 + k) * Math.min(1.5, SK), v: 12 + 6 * k, w: 1 });
  const F = warpF(); if (F) { const col = wcol(0x6ff7ff); F.paint(p, 3 + 2 * k, col, 1, 4); F.shock(p, 3 * (1 + k), 1, 9, 4, 0, col); } }   /* ROBITS: str 1..3 by her height; 22 tore a 4.5 m hole in a cube face */
// a hard landing (03 groundFx 'land', k .5..1) -- ROBITS landing: 6 x impact, reach 95
function warpLand(p, k = 1) { if (!wSheet()) return; const q = GF.local ? gfW(p, new THREE.Vector3()) : p; wsBlast(q, 8 * k * WKM.slam * WARP.gain, 95, null, { rad: 40 + k * 20, rv: 1.8 + 1.4 * k, carry: (3 + 5 * k) * WKM.slam });   /* (517) a hard landing from height rolls out too (SLAM WARP) */
  if (wAir() && k > .7) WRINGS.push({ p: q.clone(), t: 0, life: .45, str: 1.2 * k, v: 9, w: .6 }); }
function warpSuck(p, R = 4, k = 3) { const F = warpF(); if (F) F.push(p, R, -k, -k); }   // ROBITS suck: an implode (black holes, a pull) -- free for any part to call
let warpSw = 0;
function warpTick(dt) { arrTick(dt); /* the ARRIVAL PIECE (03d) */ const t0 = performance.now(), U = warpU(), m = WARP.mode;
  if ((warpSw -= dt) <= 0) { warpSw = .5; warpSweep(); }
  U.uWfOn.value = m === 'WORLD' || m === 'MIX' || m === 'REVEAL' ? 1 : 0; U.uWfRest.value = m === 'REVEAL' ? 0 : .3; U.uWbOn.value = NBOARD.on && m !== 'REVEAL' ? 1 : 0; U.uWfT.value = WGF.tex; U.uWfK.value = WGF.ctex; U.uWfA.value = WARP.amp;
  if (m === 'CUBE') warpCubeField(); U.uWcOn.value = m === 'CUBE' && WCF ? 1 : 0;
  if (wAir()) warpLocal(dt); else KL.wsrc.n = 0;
  if (wSheet()) wsTick(dt); else { U.uWsC.value.w = 0; if (WSH.list.length) wsOff(); }
  const F = m === 'WORLD' || m === 'MIX' || m === 'REVEAL' ? WGF : m === 'CUBE' ? WCF : null;
  if (F) { if (F === WGF) warpFollow();
    if (m !== 'MIX' && m !== 'REVEAL') for (const B of bullets) { if (!B.m) continue; if (!B._wp) { B._wp = B.m.position.clone(); B._wk = WPRO[weapon()] || WPRO.pistol; continue; } const P = B._wk, k = warpPow(B) * WARP.gain; F.seg(B._wp, B.m.position, P.R, P.k * k, P.ky * k, 3, bulCol(B)); B._wp.copy(B.m.position); }
    if (m !== 'MIX' && m !== 'REVEAL') for (const Rk of rockets) { if (!Rk.m) continue; if (!Rk._wp) { Rk._wp = Rk.m.position.clone(); continue; } const P = WPRO.rocket, g = WARP.gain * (Rk.hm ? .55 : 1); F.seg(Rk._wp, Rk.m.position, P.R * (Rk.hm ? .8 : 1), P.k * g, P.ky * g, 3, wcol(Rk.hm ? 0xff5ac8 : P.c));   /* a HEAT-SEEKER (hm, 05_props): a lighter, pinker trail -- four fly at once; its blast (R 1.55, power .7) reads as a smaller 'rocket' */ Rk._wp.copy(Rk.m.position); }
    F.step(Math.min(dt, 1 / 30)); }
  WARP.ms = performance.now() - t0; WARP.msAvg += (WARP.ms - WARP.msAvg) * .05; }
// ---- THE NEON BOARD (his: "see what it would look like with a glowing NEON GRID -- a little bit of transparency on the board we're standing on. Not
// everything would be this way"): the ground, the streets and the cube's faces become a dark glassy board under a glowing grid (the one the warp bends);
// the PJ block buildings stay as they are. A look switch on the perf panel (NEON BOARD ON / OFF), independent of GRID WARP.
/* (Santa) the second grid, LOCKED off too: the page's standard settings had saved it as ON */
const NBOARD = Object.defineProperty({}, 'on', { get: () => false, set() {} });
function boardSet(on) { NBOARD.on = on; warpU().uWbOn.value = 0; try { localStorage.setItem('santa.nboard2', on ? '1' : '0'); } catch (e) {} if (boardSet.lbl) boardSet.lbl(); }
warpU().uWbOn.value = NBOARD.on ? 1 : 0;
function warpSet(m) { if (!WARP.modes.includes(m)) return; WARP.mode = m; for (const S of WSH.list) { S._full = true; S._atRest = false; S._dirty = true; } try { localStorage.setItem('santa.gwarp4', m); } catch (e) {} WGF.clear(); if (WCF) WCF.clear(); WRINGS.length = 0; KL.wsrc.n = 0;
  if (warpSet.lbl) warpSet.lbl(); }
setTimeout(() => {
  const row = document.querySelector('#perf .prow'), prow0 = row;   /* (build 479) flat again: the menus worker sections the whole panel */
  if (row) { const b = document.createElement('button'); warpSet.lbl = () => b.textContent = 'GRID WARP ' + WARP.label[WARP.mode] + (WARP.mode !== 'OFF' ? ' ' + WARP.msAvg.toFixed(2) + ' ms' : ''); warpSet.lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); warpSet(WARP.modes[(WARP.modes.indexOf(WARP.mode) + 1) % WARP.modes.length]); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild);
    setInterval(() => { if (WARP.mode !== 'OFF') warpSet.lbl(); }, 1000);
    const rb = document.createElement('button'), RVS = [.5, .75, 1, 1.5, 2]; const rlbl = () => rb.textContent = 'REVEAL RADIUS x' + WSH.revK; rlbl();
    rb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const i = RVS.findIndex(v => v > WSH.revK + 1e-3); WSH.revK = RVS[i < 0 ? 0 : i]; try { localStorage.setItem('santa.revk', WSH.revK); } catch (er) {} rlbl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(rb, row.firstChild);
    const fb = document.createElement('button'), flbl = () => fb.textContent = 'GRID FRICTION ' + WSH.fricN[WSH.fricI]; flbl();
    fb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WSH.fricI = (WSH.fricI + 1) % 3; try { localStorage.setItem('santa.gfric', WSH.fricI); } catch (er) {} flbl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(fb, rb);
    const lb = document.createElement('button'), LFS = [.3, .6, 1], llbl = () => lb.textContent = 'GRID BULLET LIFT x' + WSH.bLift; llbl();
    lb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WSH.bLift = LFS[(LFS.indexOf(WSH.bLift) + 1) % 3]; try { localStorage.setItem('santa.blift', WSH.bLift); } catch (er) {} llbl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(lb, rb);
    { const box = document.createElement('div'); Object.assign(box.style, { display: 'flex', flexDirection: 'column', gap: '3px', color: '#cff', font: '800 10px system-ui, sans-serif' });
      for (const [n, get, set, key] of [['SCREEN WARP', () => WSCR.k, v => { WSCR.k = v; KL.wscr = v; }, 'santa.scrw'], ['BLAST WARP', () => WSCR.blast / .6, v => WSCR.blast = v * .6, 'santa.blastw']]) {
        const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px' }); const t = document.createElement('span'), i = document.createElement('input');
        t.style.minWidth = '118px'; i.type = 'range'; i.min = 0; i.max = 1.5; i.step = .05; i.value = get(); i.style.flex = '1'; const l = () => t.textContent = n + ' ' + (+get()).toFixed(2); l();
        for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation()); i.addEventListener('input', () => { set(+i.value); l(); try { localStorage.setItem(key, i.value); } catch (e) {} }); r.append(t, i); box.appendChild(r); }
      if (typeof perfRow === 'function') perfRow('GRID', box); else row.insertBefore(box, row.firstChild); }   /* (597) these replace the AIR STRENGTH button (WARP.air stays at its .62 base) */
    const nb = document.createElement('button'); boardSet.lbl = () => nb.textContent = 'NEON BOARD ' + (NBOARD.on ? 'ON' : 'OFF'); boardSet.lbl();
    nb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); boardSet(!NBOARD.on); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(nb, row.firstChild); }
  { const save = () => { try { localStorage.setItem('santa.slfx', JSON.stringify({ master: SLFX.master, warp: SLFX.warp, chroma: SLFX.chroma, part: SLFX.part, ring: SLFX.ring })); } catch (e) {} };
    const box = document.createElement('div'); Object.assign(box.style, { display: 'flex', flexDirection: 'column', gap: '3px', padding: '4px 0', color: '#cff', font: '800 10px system-ui, sans-serif' });
    const ins = []; box.innerHTML = '<b style="font-size:11px">SLIDE FX</b>';
    for (const [k, n] of [['master', 'SLIDE FX (all)'], ['warp', 'SLIDE WARP'], ['chroma', 'SLIDE CHROMA'], ['part', 'SLIDE PARTICLES'], ['ring', 'SLIDE RING']]) {
      const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px' }); const t = document.createElement('span'), i = document.createElement('input');
      t.style.minWidth = '118px'; i.type = 'range'; i.min = 0; i.max = 1.5; i.step = .05; i.value = SLFX[k]; i.style.flex = '1'; const lb = () => t.textContent = n + ' ' + (+SLFX[k]).toFixed(2); lb();
      for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation()); i.addEventListener('input', () => { SLFX[k] = +i.value; lb(); save(); }); ins.push([k, i, lb]); r.append(t, i); box.appendChild(r); }
    const sb = document.createElement('button'); sb.textContent = 'SLIDE FX: SOFT (chroma + warp .4)'; const set = o => { Object.assign(SLFX, o); for (const [k, i, lb] of ins) { i.value = SLFX[k]; lb(); } save(); };
    sb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set({ chroma: .4, warp: .4 }); sfxSet('ui', .5, 1.1, 1.2); });
    const rb2 = document.createElement('button'); rb2.textContent = 'SLIDE FX: FULL (all 1)'; rb2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set({ master: 1, warp: 1, chroma: 1, part: 1, ring: 1 }); sfxSet('ui', .5, 1.1, 1.2); });
    box.append(sb, rb2);
    { const h = document.createElement('b'); h.style.fontSize = '11px'; h.style.marginTop = '4px'; h.textContent = 'SLAM / MELEE WARP'; box.appendChild(h);
      for (const [k, n] of [['slam', 'SLAM WARP'], ['melee', 'MELEE WARP']]) { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px' }); const t = document.createElement('span'), i = document.createElement('input');
        t.style.minWidth = '118px'; i.type = 'range'; i.min = 0; i.max = 2; i.step = .05; i.value = WKM[k]; i.style.flex = '1'; const lb = () => t.textContent = n + ' ' + (+WKM[k]).toFixed(2); lb();
        for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation()); i.addEventListener('input', () => { WKM[k] = +i.value; lb(); try { localStorage.setItem('santa.wkm', JSON.stringify(WKM)); } catch (e) {} }); r.append(t, i); box.appendChild(r); } }
    if (typeof perfRow === 'function') perfRow('GRID', box); else if (prow0) prow0.appendChild(box); }
  if (window.JAX) window.JAX.warp = { WKM, melee: (x, y, z, dx, dz, sm, fin) => warpMelee(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz).normalize(), sm, fin), SLFX, slfx: o => Object.assign(SLFX, o), rocket: (x, y, z, dx, dy, dz) => fireRocket(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz).normalize()), WARP, WSH, slam: (x, y, z, k) => warpSlam(new THREE.Vector3(x, y, z), k), set: warpSet, board: boardSet, NBOARD, WGF, get WCF() { return WCF; }, hit: (x, y, z) => warpHit(new THREE.Vector3(x, y, z)), blast: (x, y, z, R, pw, fx, snd, launch) => warpBlast(new THREE.Vector3(x, y, z), R, pw, fx, snd, launch), suck: (x, y, z, R, k) => warpSuck(new THREE.Vector3(x, y, z), R, k) }; }, 0);
