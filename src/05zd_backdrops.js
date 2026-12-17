// ---------------------------------------------------------------- HUB BACKDROPS (Colin on 1884, the circle hub: huge flat black walls behind the floor, "there's a lot
// of opportunity here for cool backdrops of different forms"). Every big black wall section of the CIRCLE hub that carries no mural gets its OWN backdrop form,
// one grungy cyberpunk-tech family, so the hub reads as many places stitched together:
//   SERVER RACKS (towers, blinking LED grids, a cable run over the tops) / GIANT FANS behind grilles (blades turning in the glow) / a PIPE BANK (pipes, flanges,
//   manifolds, brass valve wheels, a couple of lit bands, a down-wash) / a CITY WINDOW (frame + mullions onto a distant night skyline: three parallax layers on
//   cylinders round the hall, lit windows, haze; day / dusk brighten its sky) / stacked CONTAINERS (ribbed, neon labels) / a SCREEN WALL (bezels at layered depths,
//   text / bars / scope / static) / a backlit MACHINE silhouette (a big robot arm against a gradient glow) / HANGING CABLES (catenaries, drops, a lit lead).
// Where: the main arcs ABOVE the murals (tier 2: 8.5-15.4 m, tier 3: 16.5-23.4 m), the PORTAL + EAST rooms' walls (floor to 7.6 m; the east hop route's sector
// left clear), the side rooms' tier 2; never the GARAGE (the stage backdrop is the Construct worker's), never over a mural or its lamps (each section is cut round
// the CONPLQ mural matrices), clear of the seam pylons. Layered depth (things 0.1-1.6 m off the wall), lit by their own glows + soft floor pools / wall washes
// (shaped, no discs); the mood mask keeps half of it dark. Cost: ONE merged static mesh on the hall's own material (no new program) + ONE merged additive fx mesh
// (one shader: LEDs, fan glow, pools, washes, city, screens, backlight, labels) = +2 draws, +1 program. Perf LOOK: HUB BACKDROPS ON / OFF (santa.hubBackdrops, live).
const HBKD = { on: (() => { try { return localStorage.getItem('santa.hubBackdrops') !== 'OFF'; } catch (e) { return true; } })(), g: null, secs: [], tris: 0, draws: 0,
  U: { uT: { value: 0 }, uDay: { value: 0 }, uC: { value: new THREE.Vector2() } } };
const _hbkY = new THREE.Vector3(0, 1, 0), _hbkV = new THREE.Vector3(), _hbkC = new THREE.Color();
function hbkBuild() { if (typeof CONLAY === 'undefined' || !CONLAY.on) { HBKD.g = 1; return; }
  const c = CON.c, R = CON.R, F = [], GL = {}, gl = k => GL[k || 'misc'] || (GL[k || 'misc'] = { L: [], X: [] }), rng = conRng(1884), G = new THREE.Group(); G.name = 'hub backdrops'; HBKD.U.uC.value.set(c.x, c.z);
  const MET = 0x24222a, MET2 = 0x34313c, DRK = 0x121016, PK = 0xff3fb8, CY = 0x3fe8ff, OR = 0xff8a2a, BRS = 0xb8862a, CBL = 0x18161c;
  // ---- a section's frame at u m along its arc: x = the tangent, y = up, z = INTO the room (off the wall face)
  const fr = (S, u) => { const a = S.a + u / S.r, n = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)), t = new THREE.Vector3(-Math.cos(a), 0, Math.sin(a));
    return new THREE.Matrix4().makeBasis(t, _hbkY, n).setPosition(S.cx + S.r * Math.sin(a), 0, S.cz + S.r * Math.cos(a)); };
  const add = (S, u, g, col, glow = 0) => { g.applyMatrix4(fr(S, u)); gl(S.grp).L.push(rafAttr(g, col, glow)); };
  const box = (S, u, w, h, d, y, z, col, glow = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(0, y, z); add(S, u, g, col, glow); };
  const vcyl = (S, u, r, h, y, z, col, seg = 8, glow = 0) => { const g = new THREE.CylinderGeometry(r, r, h, seg, 1, true); g.translate(0, y, z); add(S, u, g, col, glow); };
  const ring = (S, u, R0, r0, y, z, col, ax = 'z') => { const g = new THREE.TorusGeometry(R0, r0, 4, 12); if (ax === 'y' || ax === false) g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateY(Math.PI / 2); g.translate(0, y, z); add(S, u, g, col); };
  const loc = (S, u, y, z) => new THREE.Vector3(0, y, z).applyMatrix4(fr(S, u));
  const tube = (S, pts, r, col, glow = 0) => gl(S.grp).L.push(rafAttr(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([u, y, z]) => loc(S, u, y, z))), Math.max(8, pts.length * 3), r, 5, false), col, glow));
  /* a horizontal run along the arc (u0..u1) at y, z: short straight pieces so it follows the curve */
  const hrun = (S, u0, u1, r, y, z, col, glow = 0) => { const n = Math.max(1, Math.ceil((u1 - u0) / 1.4)), d = (u1 - u0) / n; for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(r, r, d * 1.02, 8, 1, true).rotateZ(Math.PI / 2); g.translate(0, y, z); add(S, u0 + d * (i + .5), g, col, glow); } };
  const fq = (S, u, w, h, y, z, k, s = rng(), floor = false) => { const g = new THREE.PlaneGeometry(w, h); if (floor) { g.rotateX(-Math.PI / 2); g.translate(0, y, z + h / 2); } else g.translate(0, y, z);
    g.applyMatrix4(fr(S, u)); const n = g.attributes.position.count; g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(s), 1)); F.push(g); };
  // ---- lit faces in the Construct worker's shared SCREEN program (05za conScrMat: 0 code / 1 graph / 2 noise / 4 bars / 5 lit room / 6 sign atlas / 9 casing)
  const sAt = (S, u, g) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(fr(S, u)); return g; };
  const scas = (S, u, w, h, d, y, z, col) => gl(S.grp).X.push(conScrAttr(sAt(S, u, new THREE.BoxGeometry(w, h, d).translate(0, y, z)), 9, 0, col != null ? col : CONSCAS[Math.floor(rng() * CONSCAS.length)]));
  const sface = (S, u, w, h, y, z, k, col, sd = rng() * 10) => gl(S.grp).X.push(conScrAttr(sAt(S, u, new THREE.PlaneGeometry(w, h).translate(0, y, z)), k, sd, col != null ? col : CONSP[Math.floor(rng() * CONSP.length)]));
  const sunit = (S, u, w, h, y, z, k) => { scas(S, u, w, h, .3, y, z - .15); sface(S, u, w * .86, h * .8, y, z + .028, k); };   /* (1915 z-fight: faces 2.8 cm proud of their casings, not 8 mm) */
  const ATL = ['ramen', 'hub', 'bunny', 'chev', 'gun', 'body', 'vend'];
  const ssign = (S, u, h, y, z, key) => { const r = CONDS_R[key]; if (!r) return 0; const w = h * r[2] / r[3], g = sAt(S, u, new THREE.PlaneGeometry(w, h).translate(0, y, z)), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / 1024, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / 512); gl(S.grp).X.push(conScrAttr(g, 6, rng() * 10, 0xffffff)); scas(S, u, w + .2, h + .2, .12, y, z - .09, 0x1a1820); return w; };
  const skind = () => { const r = rng(); return r < .38 ? 0 : r < .6 ? 1 : r < .78 ? 2 : 4; };
  const NEON = [0xff3fb8, 0x3fe8ff, 0xff3fb8, 0xffa63a, 0xb48cff];
  const FACADE = {
    /* stacked architecture: rows of lit rooms / screen clusters / a big sign / a pipe + vent band, each row on a ledge with a lit kick strip (+ a rail), neon verticals */
    facade(S) { const { w: W, y1 } = S; let y = S.y0 + (S.tier === 2 ? 1.5 : .35), row = 0;
      while (y + 1.1 <= y1 - .1) { const r = rng(), kind = row === 0 && S.tier === 3 ? 'win' : r < .42 ? 'win' : r < .72 ? 'scr' : r < .86 ? 'sign' : 'pipe'; let rh = kind === 'win' ? 1.7 : kind === 'scr' ? 1.6 : kind === 'sign' ? 2.0 : 1.2; rh = Math.min(rh, y1 - .1 - y); const yc = y + rh / 2;
        if (kind === 'win') { const n = Math.max(1, Math.floor(W / 1.75)), cw = W / n; for (let i = 0; i < n; i++) { const u = -W / 2 + cw * (i + .5);
            if (rng() < .1) { box(S, u, cw - .1, rh - .1, .2, yc, .1, MET); continue; } scas(S, u, cw - .08, rh - .08, .34, yc, .17, 0x24222a); sface(S, u, cw - .34, rh - .4, yc, .37, 5, 0xffffff, rng() < .55 ? 2 + rng() * 3 : 6 + rng() * 3); } }
        else if (kind === 'scr' || kind === 'sign') { let u = -W / 2 + .15; if (kind === 'sign') { const key = ATL[Math.floor(rng() * ATL.length)], cu = (rng() - .5) * (W * .5), w = ssign(S, cu, rh - .2, yc, .32, key); const a = cu - w / 2 - .2, b = cu + w / 2 + .2;
              for (let q = u; q < a - .9;) { const sw = Math.min(a - q, .9 + rng() * 1.2); sunit(S, q + sw / 2, sw - .1, (rh - .25) * (.6 + rng() * .4), yc + (rng() - .5) * .2, .2 + rng() * .25, skind()); q += sw; } u = b; }
            while (u < W / 2 - .8) { const sw = Math.min(W / 2 - u, .9 + rng() * 1.5), sh = (rh - .2) * (.55 + rng() * .45); sunit(S, u + sw / 2, sw - .1, sh, yc + (rng() - .5) * (rh - .2 - sh), .2 + rng() * .3, skind()); u += sw; } }
        else { box(S, 0, W, rh - .1, .3, yc, .15, MET2); hrun(S, -W / 2 + .2, W / 2 - .2, .14, yc + .25, .45, 0x3a3644); hrun(S, -W / 2 + .2, W / 2 - .2, .1, yc - .2, .4, 0x4a3a30);
          for (let q = -W / 2 + 1; q < W / 2 - .6; q += 2.4) { box(S, q, .9, .55, .1, yc, .33, DRK); for (let k = 0; k < 4; k++) box(S, q, .84, .05, .06, yc - .2 + k * .13, .4, 0x5a5662); sface(S, q, .7, .38, yc, .335, 4, OR); } }
        const ly = y + rh + .04, col = NEON[(row + Math.floor(rng() * 2)) % NEON.length]; box(S, 0, W + .1, .12, .75, ly, .38, MET2); box(S, 0, W + .1, .06, .04, ly - .02, .77, col, 1.1);
        if (rng() < .5) { box(S, 0, W, .05, .05, ly + .95, .72, 0x5a5662); for (let q = -W / 2 + .3; q < W / 2; q += 1.6) box(S, q, .05, .95, .05, ly + .48, .72, 0x5a5662); }
        y = ly + .16; row++; }
      for (let k = 0; k < Math.max(1, Math.round(W / 6)); k++) { const u = (rng() - .5) * (W - .6); box(S, u, .07, y1 - S.y0 - .4, .05, (S.y0 + y1) / 2, .82, NEON[Math.floor(rng() * NEON.length)], .9); } },
    /* the portal look (Colin loved it), upward: a dense wall of screens at layered depths, a few cables */
    screenwall(S) { const { w: W, y0, y1 } = S, cols = Math.max(2, Math.floor((W - .3) / 1.45)), rows = Math.max(2, Math.floor((y1 - y0 - .6) / 1.0));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (rng() < .06) continue; const u = (i - (cols - 1) / 2) * 1.45 + (rng() - .5) * .12, bw = rng() < .18 ? 1.0 : 1.32; sunit(S, u, bw, .86, y0 + .7 + j * 1.0, .25 + rng() * .45, skind()); }
      for (let j = 1; j < rows; j += 3) { box(S, 0, W, .1, .5, y0 + .2 + j * 1.0, .25, MET2); box(S, 0, W, .04, .03, y0 + .16 + j * 1.0, .51, j % 2 ? 0x3fe8ff : 0xff3fb8, 1.1); }
      for (let q = -W / 2 + .8; q < W / 2 - .6; q += 2.2 + rng() * 2) tube(S, [[q, y1 - .1, .2], [q + .3, y1 - 1.2 - rng() * 2, .75], [q + .6, y1 - .1, .25]], .035, CBL); },
    /* a narrow tier-1 gap (between / beside murals): a stack of screens + a lit door + a small sign */
    lowstack(S) { const { w: W, y0 } = S; const dw = Math.min(1.3, W * .4); scas(S, -W / 2 + dw / 2 + .1, dw + .2, 2.6, .3, y0 + 1.3, .15, 0x24222a); sface(S, -W / 2 + dw / 2 + .1, dw, 2.3, y0 + 1.25, .33, 5, 0xffffff, rng() < .5 ? 3 : 7);
      let y = y0 + .5; const u0 = -W / 2 + dw + .3, w2 = W / 2 - u0 - .1; if (w2 > .7) while (y < 7.2) { const sh = .7 + rng() * .5; sunit(S, u0 + w2 / 2, Math.min(w2, 1.6), sh, y + sh / 2, .25 + rng() * .2, skind()); y += sh + .15; }
      if (W > 2.4) ssign(S, -W / 2 + dw / 2 + .1, .9, y0 + 3.3, .3, ['ramen', 'vend', 'gun'][Math.floor(rng() * 3)]); box(S, 0, .06, 7, .05, 3.6, .45, NEON[Math.floor(rng() * NEON.length)], .9); } };
  // ---- THE FORMS (each over u in [-W/2, W/2], y from y0 to y1)
  const FORMS = {
    racks(S) { const { w: W, y0 } = S, n = Math.max(2, Math.floor((W - .4) / 1.35)), u0 = -(n - 1) * 1.35 / 2;
      for (let i = 0; i < n; i++) { const u = u0 + i * 1.35, h = Math.min(S.y1 - y0 - .4, 4.0 + (i * 7 % 3) * .55), zf = .95 + (i % 2) * .12;
        box(S, u, 1.18, h, zf, y0 + h / 2, zf / 2, i % 3 ? MET : MET2); box(S, u, 1.0, h - .3, .04, y0 + h / 2, zf + .01, DRK); box(S, u, 1.22, .1, zf + .06, y0 + h + .05, zf / 2, 0x4a4652);
        if (i % 3 === 1) box(S, u - .56, .04, h - .4, .04, y0 + h / 2, zf + .03, PK, .9);
        for (let cx = 0; cx < 4; cx++) for (let r = 0; r < Math.floor((h - .7) / .2); r++) fq(S, u - .33 + cx * .22, .075, .035, y0 + .45 + r * .2, zf + .06, 1); }
      tube(S, [[u0 - .6, y0 + 4.9, .5], [u0 * .5, y0 + 4.5, .6], [0, y0 + 4.7, .55], [-u0 * .5, y0 + 4.4, .6], [-u0 + .6, y0 + 4.9, .5]], .09, CBL);
      fq(S, 0, W, 4, .02, 0, 3, .2, true); },
    fans(S) { const { w: W, y0, y1 } = S, H = y1 - y0, n = W > 13 ? 3 : 2, D = Math.min(H - 1, (W - 1) / n - .5), cy = y0 + H / 2;
      for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * (W - 1) / n;
        box(S, u, D + .5, D + .5, .1, cy, .05, DRK); for (const sy of [-1, 1]) { box(S, u, D + .6, .3, .7, cy + sy * (D / 2 + .15), .35, MET2); box(S, u + sy * (D / 2 + .15), .3, D + .6, .7, cy, .35, MET2); }
        ring(S, u, D * .47, .07, cy, .3, 0x4a4652); fq(S, u, D, D, cy, .12, 2);
        for (let k = 0; k < Math.floor(D / .3); k++) box(S, u, D + .1, .045, .06, cy - D / 2 + .15 + k * .3, .62, 0x3e3a46);
        box(S, u, .14, D + .1, .1, cy, .66, 0x4a4652); box(S, u, D + .1, .14, .1, cy, .66, 0x4a4652); }
      fq(S, 0, W, H * .6, y0 + H * .3, .03, 4, .3); },
    pipes(S) { const { w: W, y0, y1 } = S, H = y1 - y0; let u = -W / 2 + .5, k = 0;
      while (u < W / 2 - .4) { const r = .12 + rng() * .24, z = .35 + rng() * .5; vcyl(S, u, r, H - .3, y0 + (H - .3) / 2 + .1, z, k % 4 === 2 ? 0x4a3a30 : MET2, 10);
        for (let y = y0 + 1.2; y < y1 - .6; y += 2.1 + rng()) ring(S, u, r + .03, .05, y, z, BRS, false);
        if (k % 5 === 1) { const yb = y0 + H * (.3 + rng() * .4); vcyl(S, u, r + .015, .16, yb, z, OR, 10, 1.1); }
        if (k % 3 === 0) { const yv = y0 + 1.4 + rng() * (H - 2.6); box(S, u, .1, .1, .5, yv, z + r + .2, BRS); ring(S, u, .26, .04, yv, z + r + .46, BRS); }
        u += r * 2 + .25 + rng() * .5; k++; }
      for (const yf of [y0 + 1.1, y0 + H * .72]) { hrun(S, -W / 2 + .3, W / 2 - .3, .2, yf, 1.05, 0x3a3644); for (let q = -W / 2 + 1; q < W / 2 - .5; q += 2.2) ring(S, q, .23, .05, yf, 1.05, BRS, 'x'); }
      fq(S, 0, W, H, y0 + H / 2, .02, 4, .8); },
    containers(S) { const { w: W, y0, y1 } = S, cols = [0x4a2a2a, 0x1f3a40, 0x3a3a44, 0x3a2840, 0x2e3a2a]; let row = 0;
      for (let y = y0; y + 2.6 <= y1 + .1 && row < 3; y += 2.62, row++) { const len = row % 2 ? 4.2 : 6.1, off = row % 2 ? 1.4 : 0; let u = -W / 2 + .3 + off * .5;
        while (u + len <= W / 2 - .2) { if (row === 2 && rng() < .45) { u += len + .3; continue; } const uc = u + len / 2, col = cols[Math.floor(rng() * cols.length)], d = 1.5 + rng() * .25;
          box(S, uc, len, 2.55, d, y + 1.28, d / 2, col); for (let q = -len / 2 + .3; q < len / 2 - .2; q += .38) box(S, uc + q, .08, 2.35, .05, y + 1.28, d + .02, col);
          box(S, uc, len + .04, .1, d + .04, y + 2.55, d / 2, 0x2a2830); box(S, uc, len + .04, .1, d + .04, y + .05, d / 2, 0x2a2830);
          if (rng() < .7) fq(S, uc + (rng() - .5) * (len - 2.4), 2.0, .42, y + 1.9, d + .07, 8); else box(S, uc, len * .5, .06, .03, y + .5, d + .06, rng() < .5 ? OR : PK, .9);
          u += len + .25; } }
      fq(S, 0, W, 3.2, .02, 0, 3, .75, true); },
    screens(S) { const { w: W, y0, y1 } = S, cols = Math.max(2, Math.floor((W - .4) / 1.42)), rows = Math.max(2, Math.min(4, Math.floor((y1 - y0 - .8) / 1.0))), sy = y0 + Math.max(.9, (y1 - y0 - rows * 1.0) / 2 + .5);
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (rng() < .08) continue; const u = (i - (cols - 1) / 2) * 1.42 + (rng() - .5) * .12, y = sy + j * 1.0, z = .2 + rng() * .45, bw = rng() < .15 ? 1.0 : 1.3;
        box(S, u, bw, .86, .22, y, z, MET); fq(S, u, bw - .14, .72, y, z + .14, 6); if (rng() < .3) tube(S, [[u, y - .43, z], [u + .2, y - .9, z + .3], [u + .1, y0 + .05, z + .4]], .025, CBL); }
      box(S, 0, cols * 1.42 + .3, .14, .5, sy - .6, .25, MET2); fq(S, 0, W, 3.6, .02, 0, 3, .45, true); },
    machine(S) { const { w: W, y0, y1 } = S, H = y1 - y0; fq(S, 0, W - .8, H - .3, y0 + H / 2, .06, 7);
      box(S, -W * .18, 2.6, 1.3, 1.6, y0 + .65, .95, DRK); vcyl(S, -W * .18, .55, 2.4, y0 + 2.4, .95, DRK, 12); box(S, -W * .18, 1.6, .9, 1.3, y0 + 3.7, .95, DRK);
      const ex = -W * .18 + 2.1, ey = y0 + 5.6; box(S, (-W * .18 + ex) / 2, 4.4, .7, .8, (y0 + 3.7 + ey) / 2, .95, DRK, 0, .72); vcyl(S, ex, .5, .9, ey, .95, DRK, 12);
      const hx = ex + 2.3, hy = y0 + 3.4; box(S, (ex + hx) / 2, 3.6, .55, .7, (ey + hy) / 2, .95, DRK, 0, -.76); box(S, hx, .9, .5, .9, hy, .95, DRK);
      for (const [dx, rz] of [[-.3, .35], [.3, -.35], [0, 0]]) box(S, hx + dx, .14, 1.1, .14, hy - .75, .95, DRK, 0, rz);
      box(S, -W * .18 + .9, .14, .14, .06, y0 + 1.0, 1.78, OR, 1.2); box(S, ex, .1, .1, .06, ey, 1.48, PK, 1.0);
      for (let q = -W / 2 + .8; q < W / 2 - .6; q += 1.6 + rng()) tube(S, [[q, y1 - .2, .3], [q + .3, y1 - 1.5 - rng() * 2, .5], [q + .5, y1 - .3, .35]], .04, CBL);
      fq(S, 0, W, 3.0, .02, 0, 3, .05, true); },
    city(S) { const { w: W, y0, y1 } = S, H = Math.min(y1 - y0 - .8, 4.6), wy = y0 + (y1 - y0 - H) / 2 + (S.tier === 1 ? .6 : 0), cy = wy + H / 2, n = Math.max(2, Math.round((W - 1.2) / 1.9)), bw = (W - 1.2) / n;
      for (let i = 0; i < n; i++) { const u = -W / 2 + .6 + bw * (i + .5); fq(S, u, bw * 1.01, H, cy, .02, 5); if (i) box(S, u - bw / 2, .14, H, .3, cy, .15, MET2); box(S, u, bw, .1, .2, cy + H * .18, .12, MET2); }
      for (const sy of [-1, 1]) for (let i = 0; i < n; i++) box(S, -W / 2 + .6 + bw * (i + .5), bw * 1.02, .35, .55, cy + sy * (H / 2 + .17), .27, MET);
      for (const sx of [-1, 1]) box(S, sx * (W / 2 - .45), .35, H + .7, .55, cy, .27, MET); box(S, 0, W - .6, .12, .9, wy - .4, .45, MET2);
      if (S.tier === 1) fq(S, 0, W - 1, 3.0, .02, 0, 3, .9, true); },
    cables(S) { const { w: W, y0, y1 } = S, H = y1 - y0;
      for (let k = 0; k < 9; k++) { const ua = -W / 2 + rng() * W * .4, ub = ua + W * (.35 + rng() * .55), y = y0 + 1.2 + rng() * (H - 2.2), sag = .5 + rng() * 1.8, z = .2 + rng() * .9, pts = [];
        for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([ua + (ub - ua) * t, y - sag * 4 * t * (1 - t), z + .2 * Math.sin(t * 3)]); } tube(S, pts, .03 + rng() * .045, k === 3 ? 0x6a2a50 : CBL, k === 3 ? .5 : 0); }
      for (let k = 0; k < 4; k++) { const u = (rng() - .5) * (W - 1), z = .5 + rng() * .5, yb = y0 + rng() * H * .4; tube(S, [[u, y1 - .2, .2], [u + .1, (y1 + yb) / 2, z], [u + .05, yb, z]], .035, CBL); box(S, u + .05, .18, .26, .14, yb - .12, z, MET2); fq(S, u + .05, .05, .05, yb - .05, z + .075, 1); }
      fq(S, 0, W, H * .8, y0 + H * .4, .02, 4, .1); } };
  // ---- THE SECTIONS: free stretches of every wall (murals + their lamps cut out), each split ~9 m, a form each (neighbours differ)
  const mur = []; try { const Pm = CONPLQ.mesh, M = new THREE.Matrix4(), v = new THREE.Vector3(); if (Pm) for (let i = 0; i < Pm.count; i++) { Pm.getMatrixAt(i, M); v.setFromMatrixPosition(M); mur.push([v.x, v.z]); } } catch (e) {}
  const secs = HBKD.secs; let fi = 0;
  let cg = 'misc', minLen = 4.2; const span = (cx, cz, r, a0, a1, y0, y1, tier, forms, cut = []) => { const ivs = [[a0, a1]], mg = 2.7 / r;
    if (tier === 1) for (const [mx, mz] of mur) { const d = Math.hypot(mx - cx, mz - cz); if (Math.abs(d - (r - 2.5)) > 2.2) continue; cut.push(Math.atan2(mx - cx, mz - cz)); }
    const cuts = cut.map(m => [m - mg, m + mg]); let out = ivs; for (const [b0, b1] of cuts) { const nx = []; for (const [p0, p1] of out) { let m0 = b0, m1 = b1; while (m0 < p0 - Math.PI) { m0 += Math.PI * 2; m1 += Math.PI * 2; } while (m0 > p1 + Math.PI) { m0 -= Math.PI * 2; m1 -= Math.PI * 2; }
        if (m1 <= p0 || m0 >= p1) { nx.push([p0, p1]); continue; } if (m0 > p0) nx.push([p0, m0]); if (m1 < p1) nx.push([m1, p1]); } out = nx; }
    for (const [p0, p1] of out) { const len = (p1 - p0) * r; if (len < minLen) continue; const n = Math.max(1, Math.round(len / 9.5)), w = len / n;
      for (let i = 0; i < n; i++) { const S = { cx, cz, r, a: p0 + (i + .5) * w / r, w: w - .7, y0, y1, tier, grp: cg, form: forms[fi++ % forms.length] }; secs.push(S); } } };
  const rm = CONLAY.rooms.slice().sort((p, q) => p.a - q.a), pyl = 2.9;
  /* (1900+, the fill split with the Construct worker: theirs = the SE / SW arcs, the title set, the garage) the NE + NW main arcs: every tier */
  for (let k = 0; k < rm.length; k++) { const A = rm[k], B = rm[(k + 1) % rm.length]; if (A.id === 'garage' || B.id === 'garage') continue; const a0 = A.a + A.be + pyl / R, a1 = B.a - B.be + (k === rm.length - 1 ? Math.PI * 2 : 0) - pyl / R; cg = 'arc' + k;
    fi = 0; span(c.x, c.z, R + 1.5, a0, a1, 8.55, 15.4, 2, ['facade']); span(c.x, c.z, R + 3, a0, a1, 16.55, 23.4, 3, ['facade']); minLen = 1.6; span(c.x, c.z, R, a0, a1, .05, 7.6, 1, ['lowstack']); minLen = 4.2; }
  /* the EAST + WEST rooms (every tier; the murals + the east hop route clear), the PORTAL room (its floor forms + the screen wall upward) */
  for (const Q of rm) { if (Q.id === 'garage') continue; const a0 = Q.a - Q.th + pyl / Q.r, a1 = Q.a + Q.th - pyl / Q.r; cg = Q.id;
    if (Q.id === 'portal') { fi = 0; span(Q.x, Q.z, Q.r, a0, a1, .05, 7.6, 1, ['racks', 'screens', 'machine', 'containers', 'racks', 'city']); span(Q.x, Q.z, Q.r + 1.5, a0 + .05, a1 - .05, 8.55, 15.4, 2, ['screenwall']); span(Q.x, Q.z, Q.r + 3, a0 + .1, a1 - .1, 16.55, 23.4, 3, ['screenwall', 'facade']); continue; }
    const hop = Q.id === 'east' ? [Q.a - .80, Q.a + 1.16] : null; minLen = 1.6; fi = 0;
    if (hop) { span(Q.x, Q.z, Q.r, a0, hop[0], .05, 7.6, 1, ['lowstack']); span(Q.x, Q.z, Q.r, hop[1], a1, .05, 7.6, 1, ['lowstack']); } else span(Q.x, Q.z, Q.r, a0, a1, .05, 7.6, 1, ['lowstack']); minLen = 4.2;
    span(Q.x, Q.z, Q.r + 1.5, a0 + .05, a1 - .05, 8.55, 15.4, 2, ['facade']); span(Q.x, Q.z, Q.r + 3, a0 + .1, a1 - .1, 16.55, 23.4, 3, ['facade']); }
  /* (1889+) the main arcs either side of the garage doorway are the Construct worker's HUB DISTRICTS: nothing of ours there, any tier */
  { const keep = secs.filter(S => { if (S.cx !== c.x || S.cz !== c.z) return true; const a = Math.atan2(Math.sin(S.a), Math.cos(S.a)), h = S.w / 2 / S.r; return !(Math.abs(a) + h > .505 && Math.abs(a) - h < 1.168); }); secs.length = 0; secs.push(...keep); }
  for (const S of secs) try { (FORMS[S.form] || FACADE[S.form])(S); } catch (e) { console.warn('backdrop', S.form, e); }
  /* THE 8 SEAM PYLONS (3.6 m square, 25 m, at R + .9 either side of each doorway): neon corner strips, lit bands, a tall sign, a stack of small screens, a ledge
     with a lit rail, pipes up the sides */
  for (const Q of rm) for (const sd of [-1, 1]) { const S = { cx: c.x, cz: c.z, r: R + .9 - 1.8, a: Q.a + sd * Q.be, w: 3.6, y0: 0, y1: 25.4, tier: 0, grp: 'pyl' }, col = Q.id === 'portal' ? 0x3fe8ff : Q.id === 'garage' ? 0xff3fb8 : 0xffa63a;
    for (const cu of [-1.74, 1.74]) box(S, cu, .08, 24.6, .08, 12.6, .02, col, 1.2); for (const y of [4.2, 12.4, 20.6]) box(S, 0, 3.7, .1, .1, y, .04, y === 12.4 ? 0xff3fb8 : col, 1.1);
    ssign(S, 0, 3.0, 9.6, .12, ['hub', 'bunny', 'chev'][(Q.a * 3 + sd + 9 | 0) % 3]); for (let k = 0; k < 3; k++) sunit(S, (k - 1) * 1.05, .95, .7, 2.0 + (k % 2) * .8, .2, skind());
    box(S, 0, 3.9, .14, 1.3, 14.6, .6, MET2); box(S, 0, 3.9, .05, .05, 15.5, 1.2, col, 1.0); for (const q of [-1.8, 0, 1.8]) box(S, q, .05, .9, .05, 15.05, 1.2, 0x5a5662);
    sunit(S, 0, 2.6, 1.4, 17.8, .25, skind()); for (const cu of [-2.0, 2.0]) { vcyl(S, cu, .16, 24, 12.2, -.6, 0x3a3644, 8); for (let y = 2; y < 24; y += 3.1) ring(S, cu, .2, .05, y, -.6, BRS, 'y'); } }
  /* each wall group: ONE mesh in the hall material + ONE in the screen program, each culled on its own */
  for (const [k, Gq] of Object.entries(GL)) { for (const [list, mat] of [[Gq.L, CON.hall.material], [Gq.X, Gq.X.length ? conScrMat() : null]]) { if (!list.length) continue; const g = mergeGeometries(list); list.forEach(q => q.dispose()); if (!g) continue;
      g.computeBoundingSphere(); g.boundingSphere.radius += .5; const m = new THREE.Mesh(g, mat); m.name = 'hbk.' + k; m.frustumCulled = true; G.add(m); HBKD.tris += g.attributes.position.count / 3; HBKD.draws++; } }
  if (HBKD.secs.some(S => S.form) && typeof conDistAtlas === 'function') conDistAtlas();
  if (F.length) { const g = mergeGeometries(F); F.forEach(q => q.dispose());
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: HBKD.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
      vertexShader: 'attribute float aK, aS; varying vec2 vUv; varying float vK, vS; varying vec3 vWp, vN; void main() { vUv = uv; vK = aK; vS = aS; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uDay; uniform vec2 uC; varying vec2 vUv; varying float vK, vS; varying vec3 vWp, vN;
        float h1(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5); }
        vec3 pal(float s) { return s < .55 ? vec3(1., .25, .72) : s < .8 ? vec3(.25, .9, 1.) : vec3(1., .45, .12); }
        float sky(vec3 V, float Rl, float bw, float hm, float layer, out float win) { vec2 o = cameraPosition.xz - uC, d = V.xz; float a = dot(d, d), b = dot(o, d), cc = dot(o, o) - Rl * Rl, t = (-b + sqrt(max(b * b - a * cc, 0.))) / max(a, 1e-4);
          vec3 Q = cameraPosition + V * t; float lx = atan(Q.x - uC.x, Q.y * 0. + Q.z - uC.y) * Rl, col = floor(lx / bw), hh = (.25 + .75 * h1(col + layer * 17.)) * hm * (h1(col * 3.1 + layer) < .12 ? 1.6 : 1.); float fy = Q.y + 6.;
          float wx = fract(lx / (bw / 4.)), wy = fract(fy / 2.2); win = step(.35, wx) * step(wx, .75) * step(.3, wy) * step(wy, .7) * step(.45, h1(floor(lx / (bw / 4.)) * 7.3 + floor(fy / 2.2) * 13.1 + layer)) * step(fy, hh - 1.);
          return step(fy, hh); }
        void main() { vec3 col = vec3(0.); float s = vS;
          if (vK < 1.5) { float r = .4 + 2.2 * h1(s * 7.), on = step(.3, h1(s * 13. + floor(uT * r))); col = pal(h1(s * 5.)) * (h1(s * 3.) < .3 ? 1. : on) * 2.; }
          else if (vK < 2.5) { vec2 p = vUv - .5; float r = length(p), an = atan(p.y, p.x), bl = smoothstep(-.15, .45, sin(5. * an - uT * (3. + 4. * h1(s * 9.)))); col = (h1(s) < .5 ? vec3(1., .42, .12) : vec3(1., .3, .7)) * (.25 + 1.4 * bl) * smoothstep(.49, .2, r) * step(.08, r) * 1.6; }
          else if (vK < 3.5) { float f = pow(vUv.y, 2.2) * pow(max(sin(3.1416 * vUv.x), 0.), 1.5); col = pal(s) * f * .32; }
          else if (vK < 4.5) { float yy = s > .5 ? 1. - vUv.y : vUv.y, f = exp(-yy * 2.6) * pow(max(sin(3.1416 * vUv.x), 0.), 1.2); col = (s > .5 ? vec3(1., .55, .25) : pal(s * .9)) * f * .22; }
          else if (vK < 5.5) { vec3 V = normalize(vWp - cameraPosition); float w1, w2, w3; float b3 = sky(V, 420., 26., 70., 3., w3), b2 = sky(V, 230., 16., 46., 2., w2), b1 = sky(V, 120., 10., 26., 1., w1);
            float hz = clamp((V.y + .05) * 3., 0., 1.); vec3 sk = mix(vec3(.42, .1, .3), vec3(.05, .02, .1), hz); sk = mix(sk, mix(vec3(.75, .55, .7), vec3(.45, .5, .8), hz), uDay * .8);
            vec3 bc = mix(vec3(.04, .03, .07), vec3(.25, .22, .32), uDay); col = sk;
            col = mix(col, bc * 1.4 + sk * .35, b3); col += w3 * b3 * vec3(1., .7, .45) * .5 * (1. - uDay * .6);
            col = mix(col, bc * 1.1 + sk * .15, b2); col += w2 * b2 * vec3(1., .6, .85) * .8 * (1. - uDay * .6);
            col = mix(col, bc * .6, b1); col += w1 * b1 * vec3(1., .75, .5) * 1.1 * (1. - uDay * .6); col *= 1.6; }
          else if (vK < 6.5) { float m = floor(h1(s * 11.) * 4.), y = vUv.y, x = vUv.x; vec3 tc = pal(h1(s * 2.)); float v = 0.;
            if (m < .5) { float yy = y * 9. + uT * .6, row = floor(yy), fy = fract(yy); v = step(.3, fy) * step(fy, .7) * step(.05, x) * step(x, .1 + .8 * h1(row + s * 40.)); }
            else if (m < 1.5) { float b = floor(x * 10.), hh = .2 + .7 * (.5 + .5 * sin(uT * (1. + h1(b + s)) * 2. + b)); v = step(y, hh) * step(.15, fract(x * 10.)) * step(fract(x * 10.), .85); }
            else if (m < 2.5) { float w = .5 + .3 * sin(x * 18. + uT * 4.) * sin(x * 3. + uT); v = smoothstep(.04, 0., abs(y - w)) + step(abs(fract(x * 8.) - .5), .01) * .2 + step(abs(fract(y * 6.) - .5), .01) * .2; }
            else { v = step(.55, h1(floor(x * 40.) + floor(y * 26.) * 57. + floor(uT * 12.))) * .7; tc = mix(tc, vec3(.8), .5); }
            float flick = step(.03, h1(floor(uT * 7.) + s * 31.)); col = tc * (.12 + .9 * v) * flick * (.85 + .15 * sin(y * 200.)) * smoothstep(0., .04, min(min(x, 1. - x), min(y, 1. - y))); }
          else if (vK < 7.5) { col = mix(vec3(1., .2, .62), vec3(.32, .1, .7), vUv.y) * pow(max(sin(3.1416 * vUv.x), 0.), .8) * (.25 + .75 * pow(max(1. - vUv.y, 0.), 1.5)) * 1.1; }
          else { vec2 g = vec2(floor(vUv.x * 14.), floor(vUv.y * 4.)); float on = step(.45, h1(g.x * 3.7 + g.y * 19. + s * 77.)) * step(.12, vUv.y) * step(vUv.y, .88) * step(.04, fract(vUv.x * 14.)), fl = step(.04, h1(floor(uT * 9.) + s * 13.));
            col = pal(h1(s * 6.)) * (on * 1.6 + .12) * fl; }
          gl_FragColor = vec4(col, 1.); }` }));
    m.frustumCulled = false; m.renderOrder = 4; G.add(m); HBKD.fx = m; HBKD.tris += g.attributes.position.count / 3; HBKD.draws++; }
  HBKD.tris = Math.round(HBKD.tris); G.visible = HBKD.on; CON.g.add(G); HBKD.g = G; }
function hbkTick() { if (!HBKD.g) { if (CON.built && CON.hall && typeof CONLAY !== 'undefined' && (CONPLQ.mesh || CONPLQ.mode === 'OFF')) try { hbkBuild(); } catch (e) { HBKD.g = 1; console.warn('hub backdrops', e); } return; } if (HBKD.g === 1 || !HBKD.on) return;
  HBKD.U.uT.value = performance.now() / 1000 % 3600; const m = typeof TIME !== 'undefined' ? TIME.mode : 'DREAM', d = m === 'DAY' ? 1 : m === 'EVENING' ? .45 : 0; HBKD.U.uDay.value += (d - HBKD.U.uDay.value) * .05; }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (typeof CON !== 'undefined' && CON.on) hbkTick(); } catch (e) {} return r; })(update);
/* (debug) the photo cam on section i: from d m into the room, at her eye height, looking at its middle */
HBKD.cam = (i, d, h = 1.7) => { const S = HBKD.secs[i]; if (!S) return null; if (d == null) d = S.tier > 1 ? 21 : 8; const a = S.a, px = S.cx + S.r * Math.sin(a), pz = S.cz + S.r * Math.cos(a), c = CON.c, cx = px - Math.sin(a) * d, cz = pz - Math.cos(a) * d, ym = (S.y0 + S.y1) / 2;
  CON.camOv = [cx - c.x, h, cz - c.z, px - c.x, ym, pz - c.z, 62]; return { form: S.form, tier: S.tier, w: +S.w.toFixed(1) }; };
setTimeout(() => { if (window.JAX) window.JAX.backdrops = HBKD; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HUB BACKDROPS: ' + (HBKD.on ? 'ON (racks, fans, pipes, city windows, containers, screens, machine, cables: ' + HBKD.secs.length + ' wall sections)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HBKD.on = !HBKD.on; if (HBKD.g && HBKD.g !== 1) HBKD.g.visible = HBKD.on; try { localStorage.setItem('santa.hubBackdrops', HBKD.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
