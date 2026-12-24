// ================================================================ THE JUMP KIT (SANTA b114), rescued from Cyanide's 05m_bike.js (cut in b103): the city's
// kickers / launches / BIG ramps on straight roads (the skates + on foot climb them) and SLIDE OFF JUMPS. bkRampH is the bike's analytic ramp slope it reads.
function bkRampH(R, x, z) { const u = (x - R.x0) * R.dx + (z - R.z0) * R.dz, v = (x - R.x0) * R.dz - (z - R.z0) * R.dx;
  if (u < 0 || u > R.len || Math.abs(v) > R.wid / 2) return null; const f = u / R.len; return R.prof ? R.H * f * f : R.H * f; }   /* (2014) prof: the jump kit's TRANSITION (h = H (s/L)^2: flat at the foot, the lip angle at the top) */
// ---------------------------------------------------------------- THE JUMP KIT, slice 1 (docs/CITY_DISTRICTS.md: "skate JUMPS everywhere, get fat air", skates + the bike)
/* (1999) KICKERS (25 deg, 1.2 m tall) and LAUNCHES (35 deg, 2 m tall) on Hazard City's at-grade roads, facing along the road. A chunk owns its west road (z-running)
   and its at-grade south road (x-running); each gets one piece on a JK.p roll (seeded), placed only where the corridor -- 12 m of run-up, the ramp, 12 m of landing,
   the ramp's width + a margin, 0.3-2.6 m up -- has no block cell and no static box. The SURFACE is the bike sandbox's analytic slope (bkRampH): the bike's ground
   (bkGround) and the city ground (03 groundUnder -> floorBelow: the skates' height field) read it exactly, so a lip throws her on the surface's own velocity;
   on foot she climbs invisible 20 cm steps (flagged bk + jk: the wheels and the height field skip them). Look: a painted wedge + a cyan lip and side strips,
   merged per chunk (2 draws). Every piece is tagged { jump: 1, kind, lip, dir } in JK.ramps. NOT YET: destruction, quarter pipes, gap jumps, landing ramps.
   Perf PERFORMANCE: JUMP KIT (new chunks). */
const JK = { on: (() => { try { return localStorage.getItem('santa.jumpkit') !== '0'; } catch (e) { return true; } })(), p: .55, ramps: [], mat: null, glow: null, haz: null, built: 0, rejected: 0, down: 0,
  kinds: { KICK: { H: 1.2, len: 2 * 1.2 / Math.tan(25 * Math.PI / 180), wid: 3, land: 24, top: 5.5 }, LAUNCH: { H: 2.0, len: 2 * 2.0 / Math.tan(35 * Math.PI / 180), wid: 3.2, land: 42, top: 10 }, BIG: { H: 3.3, len: 2 * 3.3 / Math.tan(42 * Math.PI / 180), wid: 3.8, land: 50, top: 14 } }   /* (2031) BIG: a rarer 3.3 m / 42 deg launch for big air */, runup: 12, land: 12, chev: true, lines: (() => { try { return localStorage.getItem('santa.jklines') === '1'; } catch (e) { return false; } })(), bigP: .15 };   /* (2001) land / top: the measured flight (skates + bike to 24 m/s: KICK 22 m / 3.5 m apex, LAUNCH 40+ m / 7.7 m) + her height */
function jkRampH(x, z) { let best = null; for (const R of JK.ramps) { if (x < R.bx0 || x > R.bx1 || z < R.bz0 || z > R.bz1) continue; const h = bkRampH(R, x, z); if (h !== null && (best === null || h > best)) best = h; } return best; }
jkH = jkRampH;   /* (03 groundUnder's hook) */
/* (Colin: "a slide onto a ramp goes up and drops straight to where the ground would be") SLIDE OFF A JUMP: on foot, a slide that meets a jump-kit face RIDES
   it (her y on the surface, vel.y = her speed up the slope), the slide's clock is held while she's on it, and at the lip she LAUNCHES with the slope's
   vertical speed and the slide's speed kept: a low flying slide (the slide pose held) until the landing, where the slide runs out as usual.
   10 calls slideRamp after the vertical move. Perf PLAYER & MOVES: SLIDE OFF JUMPS. Debug JAX.SLRAMP (n launches, vy of the last, air time). */
const SLRAMP = { on: (() => { try { return localStorage.getItem('santa.slramp') !== '0'; } catch (e) { return true; } })(), n: 0, vy: 0, air: 0, fly: 4 };
function jkRampAt(x, z) { let best = null, bh = -1e9; for (const R of JK.ramps) { if (x < R.bx0 || x > R.bx1 || z < R.bz0 || z > R.bz1) continue; const h = bkRampH(R, x, z); if (h !== null && h > bh) { bh = h; best = R; } } return best ? { R: best, h: bh } : null; }
function slideRamp(P, dt) { if (!SLRAMP.on || P.sk || P.grind || P.kd) { P.slR = P.slFly = null; return; }
  if (P.slFly) { const F = P.slFly; F.t += dt; SLRAMP.air = F.t;
    if ((P.grounded && F.t > .08) || F.t > SLRAMP.fly || !(P.slideT > 0)) { P.slFly = null; return; }   /* landed: the slide runs out from here */
    P.slideT = Math.min(SLIDE.dur, P.slideT + dt); return; }   /* in the air: the slide (its pose + its speed) is held */
  if (!(P.slideT > 0) || P.slideStill) { P.slR = null; return; }
  const A = jkRampAt(P.pos.x, P.pos.z);
  if (A && P.pos.y <= A.h + .45 && P.pos.y >= A.h - .7) { const R = A.R, u = (P.pos.x - R.x0) * R.dx + (P.pos.z - R.z0) * R.dz, vu = P.vel.x * R.dx + P.vel.z * R.dz;
    if (vu > .5) { const sl = R.prof ? 2 * R.H * u / (R.len * R.len) : R.H / R.len; P.pos.y = Math.max(P.pos.y, A.h); P.vel.y = vu * sl; P.grounded = true;
      P.slR = { vy: P.vel.y, vu, dx: R.dx, dz: R.dz }; P.slideT = Math.min(SLIDE.dur, P.slideT + dt); return; } }   /* on the face, going up it: ride it, the clock held */
  const L = P.slR; P.slR = null;
  if (L && !A && L.vy > 1) { P.vel.y = L.vy; P.grounded = false; P.air = Math.max(P.air || 0, .1); P.lastVy = 0; P.dropPeak = 0; P.slFly = { t: 0 }; SLRAMP.n++; SLRAMP.vy = L.vy; SLRAMP.air = 0; if (typeof slideLaunch === 'function') try { slideLaunch(P, L); } catch (e) {} } }   /* (07f 2236) + the SLIDE LAUNCH boost */   /* off the lip: LAUNCH */
try { if (localStorage.getItem('santa.rampTex') === 'OFF') JK.tex = false; } catch (e) {}
function jkMats() { if (JK.mat) return; JK.mat = JK.tex === false ? new THREE.MeshStandardMaterial({ color: 0x35304c, roughness: .5, metalness: .35 }) : new THREE.MeshStandardMaterial({ color: 0x9a92ae, roughness: .88, metalness: .08, map: typeof STREETTEX !== 'undefined' ? STREETTEX.walk : null });   /* (Colin, Dec 16: 'they just look like shiny blackness') the ramps take the painted sidewalk concrete, matte; RAMP TEXTURE OFF = the old */ JK.mat.name = 'jump kit';
  JK.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 2.6, 3.0), toneMapped: false }); JK.glow.name = 'jump kit lip'; JK.haz = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, .12), toneMapped: false }); JK.haz.name = 'jump kit chevrons'; }
/* (2014) the CURVED wedge: the face in JKN slices along h = H (s/L)^2, two side walls, the back */
const JKN = 12;
function jkWedge(R) { const w = R.wid / 2, L = R.len, H = R.H, h = s2 => H * (s2 / L) * (s2 / L), tri = [];
  for (let q = 0; q < JKN; q++) { const s0 = L * q / JKN, s1 = L * (q + 1) / JKN, a0 = [-w, h(s0), s0], a1 = [w, h(s0), s0], b0 = [-w, h(s1), s1], b1 = [w, h(s1), s1]; tri.push(a0, b1, a1, a0, b0, b1);
    tri.push([w, 0, s0], a1, b1, [w, 0, s0], b1, [w, 0, s1]); tri.push([-w, 0, s0], [-w, 0, s1], b0, [-w, 0, s0], b0, a0); }   /* the face, the +x wall, the -x wall */
  tri.push([-w, 0, L], [w, 0, L], [w, H, L], [-w, 0, L], [w, H, L], [-w, H, L]);   /* the back */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri.flat()), 3)); g.computeVertexNormals(); const uv = [], N = g.attributes.normal;   /* (the look, Dec 24) real texture coordinates, a tile every 1.4 m: they were all 0, so the concrete was one dark pixel */
  tri.forEach((p, i) => { if (Math.abs(N.getY(i)) > .5) uv.push(p[0] / 1.4, p[2] / 1.4); else if (Math.abs(N.getX(i)) > .5) uv.push(p[2] / 1.4, p[1] / 1.4); else uv.push(p[0] / 1.4, p[1] / 1.4); }); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); return g; }
function jkStrip(w, h, d, x, y, z, rx) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; }
/* the corridor: no cell, no static box (a lamp, a kit prop, a skyway wall) over the run-up, the ramp and the landing */
/* (CHUNKS spike, Colin's "Chunks 208 ms" mid-fight) jkClear sampled solidAt ~hundreds of times per ramp, and solidAt walks EVERY static box, every enemy and every
   barrel each time (and a sample on a barrel LIT ITS FUSE: placing a ramp could blow up a barrel). jkSolid = the same tests in the same order on the boxes / enemies /
   barrels near the ramp's area only, and a barrel there just counts as solid. One chunk's jump kit: ~43 ms -> a few ms headless. */
function jkSolidFn(lx, hx, lz, hz) { if (GF.local) return p => solidAt(p); const m = 1.2, S = STATIC.filter(b => b.max.x > lx - .01 && b.min.x < hx + .01 && b.max.z > lz - .01 && b.min.z < hz + .01),
    G = golems.filter(g => g.alive && g.pos.x > lx - m - (g.r || .55) && g.pos.x < hx + m + (g.r || .55) && g.pos.z > lz - m - (g.r || .55) && g.pos.z < hz + m + (g.r || .55)), B = barrels.filter(b => b.alive && b.pos.x > lx - .6 && b.pos.x < hx + .6 && b.pos.z > lz - .6 && b.pos.z < hz + .6);
  return p => { for (const g of G) if (g.alive && g.drop <= 0 && Math.hypot(p.x - g.pos.x, p.z - g.pos.z) < (g.r || .55) && p.y > g.pos.y && p.y < g.pos.y + (g.h || 1.4)) return true;
    if (p.y <= 0 && !ugAir(p.x, p.y, p.z)) return true; if (GF.kind === 'cube') { const c = GF.cube.c, h = GF.cube.h; if (Math.abs(p.x - c.x) < h && Math.abs(p.y - c.y) < h && Math.abs(p.z - c.z) < h) return true; }
    if (cellAt(p.x, p.y, p.z)) return true; if (typeof arnSolid === 'function' && arnSolid(p)) return true; if (typeof conSolid === 'function' && conSolid(p)) return true; if (craneAt(p)) return true;
    if (typeof FRX !== 'undefined' && FRX.on && frxAt(p)) return true; if (hiveSolid(p)) return true;
    for (const b of S) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return true;
    for (const b of B) if (Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .5 && Math.abs(p.y - b.pos.y) < .6) return true; return false; }; }
function jkClear(x0, z0, dx, dz, u0, u1, hw, ys = [.3, 1.2, 2.2]) { const P = new THREE.Vector3();
  const ax = [x0 + dx * u0, x0 + dx * u1], az = [z0 + dz * u0, z0 + dz * u1], lx = Math.min(...ax) - (dz ? hw : 0), hx = Math.max(...ax) + (dz ? hw : 0), lz = Math.min(...az) - (dx ? hw : 0), hz = Math.max(...az) + (dx ? hw : 0);
  const sol = CHSTG.fine ? jkSolidFn(lx - .9, hx + .9, lz - .9, hz + .9) : solidAt;   /* (the samples reach hw + .8 sideways at most: the area padded) */
  for (let u = u0; u <= u1; u += .8) for (let v = -hw; v <= hw; v += .8) for (const y of ys) { P.set(x0 + dx * u + dz * v, y, z0 + dz * u - dx * v); if (sol(P)) return false; }
  const yTop = ys[ys.length - 1] + .4; for (const b of STATIC) if (b.max.x > lx && b.min.x < hx && b.max.z > lz && b.min.z < hz && b.max.y > .3 && b.min.y < yTop) return false;
  return Math.abs(ugFloor(x0 + dx * (u0 + u1) / 2, z0 + dz * (u0 + u1) / 2, 2)) < .2; }
function jkChunk(ch) { if (!JK.on || ch.skip) return; const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, H = GRID.road / 2 + GRID.side, seed = ch.cx * 73.13 + ch.cz * 19.7;
  const roads = []; if ((cityAt(ch.cx, ch.cz) || cityAt(ch.cx - 1, ch.cz)) && !curvSeg(ch.cx, ch.cz, 'W').bent) roads.push({ ax: x0, az: z0 + H, dx: 0, dz: 1, len: cs - 2 * H }); if (hwKind(ch.cx, ch.cz) === 'grade' && !curvSeg(ch.cx, ch.cz, 'S').bent) roads.push({ ax: x0 + H, az: z0, dx: 1, dz: 0, len: cs - 2 * H });   /* (2013) straight roads only */
  const wedges = [], strips = [], chevs = []; let k = 0;
  const pk = Math.min(.95, JK.p * distR(ch.cx, ch.cz).jk); /* (2002) the district's density (SKATE YARD x3) */ for (const S of roads) { k++; if (hash01(seed + k * 3.7) > pk) continue; const kr = hash01(seed + k * 5.1); let kind = kr < .55 ? 'KICK' : kr < .55 + JK.bigP ? 'BIG' : 'LAUNCH', K = JK.kinds[kind]; const back = hash01(seed + k * 7.3) < .5;
    /* (2014, his: "I hit the flat back side first") the face looks AWAY from the spawn: riding out into the city, every ramp is met on its slope (it was a 50 / 50 coin) */
    const cAlong = S.dx ? S.ax + S.len / 2 : S.az + S.len / 2; void back; const out = cAlong >= 0 ? 1 : -1;
    const dx = S.dx * out, dz = S.dz * out, at = S.len * (.15 + .15 * hash01(seed + k * 9.9)), sx = S.ax + S.dx * (out > 0 ? at : S.len - at), sz = S.az + S.dz * (out > 0 ? at : S.len - at);   /* the low edge's centre */
    /* (2001) the run-up + the ramp at body height, then the whole FLIGHT (its measured length, up to its apex + her height); a LAUNCH that doesn't fit tries a KICKER */
    const fits = Q => jkClear(sx, sz, dx, dz, -JK.runup, Q.len + 1, Q.wid / 2 + .4) && jkClear(sx, sz, dx, dz, Q.len, Q.len + Q.land, Q.wid / 2 + .4, [.3, 1.2, 2.2, Q.top * .5, Q.top]);
    if (!fits(K) && kind === 'BIG') { kind = 'LAUNCH'; K = JK.kinds.LAUNCH; JK.down++; }   /* a BIG that doesn't fit: a LAUNCH there */
    if (!fits(K)) { if (kind === 'LAUNCH' && fits(JK.kinds.KICK)) { kind = 'KICK'; K = JK.kinds.KICK; JK.down++; } else { JK.rejected++; continue; } }
    const R = { x0: sx, z0: sz, dx, dz, len: K.len, wid: K.wid, H: K.H, prof: 1, jump: 1, kind, dir: [dx, dz], lip: [sx + dx * K.len, K.H, sz + dz * K.len], ch };
    const ex = [sx, sx + dx * K.len], ez = [sz, sz + dz * K.len]; R.bx0 = Math.min(...ex) - (dz ? K.wid / 2 : 0); R.bx1 = Math.max(...ex) + (dz ? K.wid / 2 : 0); R.bz0 = Math.min(...ez) - (dx ? K.wid / 2 : 0); R.bz1 = Math.max(...ez) + (dx ? K.wid / 2 : 0);
    JK.ramps.push(R); (ch.jk = ch.jk || []).push(R); JK.built++;
    const M = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(sx, GRID.y, sz), phi = -Math.atan2(K.H, K.len), sl = Math.hypot(K.H, K.len);
    wedges.push(jkWedge(R).applyMatrix4(M));
    const hq = s2 => K.H * (s2 / K.len) ** 2, tq = s2 => -Math.atan(2 * K.H * s2 / (K.len * K.len));   /* the curve's height + its tilt at s */
    if (JK.lines) { strips.push(jkStrip(K.wid, .08, .08, 0, K.H + .03, K.len).applyMatrix4(M));
    for (const sd of [-1, 1]) for (let q = 0; q < 6; q++) { const s0 = K.len * q / 6, s1 = K.len * (q + 1) / 6, sm = (s0 + s1) / 2, l = Math.hypot(s1 - s0, hq(s1) - hq(s0)); strips.push(jkStrip(.07, .07, l + .02, sd * K.wid / 2, hq(sm) + .03, sm, tq(sm)).applyMatrix4(M)); }
    for (const u of [.45, .75]) strips.push(jkStrip(K.wid * .7, .02, .09, 0, hq(K.len * u) + .03, K.len * u, tq(K.len * u)).applyMatrix4(M)); }   /* (Colin: ONE marking, the chevron) the lip bar, side strips + cross lines only with RAMP LINES on */
    if (JK.chev) for (const u of [.4, .6, .8]) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(K.wid * .34, .025, .16); g.translate(sg * K.wid * .17, 0, 0); g.rotateY(sg * .55); g.rotateX(tq(K.len * u)); g.translate(0, hq(K.len * u) + .035, K.len * u); chevs.push(g.applyMatrix4(M)); }   /* (2001) HAZARD CHEVRONS: V's pointing up the slope */
    const n = Math.ceil(K.H / .2); for (let i = 0; i < n; i++) { const u0 = K.len * Math.sqrt(i / n), top = K.H * (i + .5) / n, p0 = [sx + dx * u0, sz + dz * u0], p1 = [sx + dx * K.len, sz + dz * K.len];   /* on foot: her steps */
      const st = { min: new THREE.Vector3(Math.min(p0[0], p1[0]) - (dz ? K.wid / 2 : 0), 0, Math.min(p0[1], p1[1]) - (dx ? K.wid / 2 : 0)), max: new THREE.Vector3(Math.max(p0[0], p1[0]) + (dz ? K.wid / 2 : 0), top, Math.max(p0[1], p1[1]) + (dx ? K.wid / 2 : 0)), m: null, bk: 1, jk: 1, surf: 'metal' };
      STATIC.push(st); (ch.hw = ch.hw || []).push(st); } }
  if (!wedges.length) return; jkMats();
  for (const [L, mat] of [[wedges, JK.mat], [strips, JK.glow], [chevs, JK.haz]]) { if (!L.length) continue; const g = mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)); L.forEach(q => q.dispose()); if (!g) continue; const m = new THREE.Mesh(g, mat); m.castShadow = mat === JK.mat; m.receiveShadow = mat === JK.mat; m.position.y = mat === JK.haz ? .003 : 0; m.name = 'jump kit'; scene.add(m); ch.decor.push(m); } }
function jkUnload(ch) { if (!ch.jk) return; for (const R of ch.jk) { const i = JK.ramps.indexOf(R); if (i >= 0) JK.ramps.splice(i, 1); } ch.jk = null; }
setTimeout(() => { for (const ch of window.__jkq || []) try { if (chunks.get(ch.cx + ',' + ch.cz) === ch) jkChunk(ch); } catch (e) { console.warn('jump kit', e); } window.__jkq = null;
  if (window.JAX) { window.JAX.JK = JK; window.JAX.jkDbg = () => ({ CSK, SKFD, BLADES }); } /* (debug) the ramp measurements */ if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'JUMP KIT: ' + (JK.on ? 'ON (' + JK.ramps.length + ' ramps loaded, ' + JK.built + ' built, ' + JK.down + ' launch -> kicker, ' + JK.rejected + ' spots not clear)' : 'OFF') + ' -- new chunks'; l(); setInterval(l, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JK.on = !JK.on; l(); try { localStorage.setItem('santa.jumpkit', JK.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'RAMP LINES: ' + (JK.lines ? 'ON (lip bar + side strips + cross lines)' : 'OFF (chevrons only)') + ' -- new chunks'; lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JK.lines = !JK.lines; lc(); try { localStorage.setItem('santa.jklines', JK.lines ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'SLIDE OFF JUMPS: ' + (SLRAMP.on ? 'ON (a slide rides the ramp + launches off the lip; ' + SLRAMP.n + ' launches)' : 'OFF'); lc(); setInterval(lc, 2000);
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLRAMP.on = !SLRAMP.on; lc(); try { localStorage.setItem('santa.slramp', SLRAMP.on ? '1' : '0'); } catch (er) {} }); perfRow('PLAYER & MOVES', c); }
  if (window.JAX) window.JAX.SLRAMP = SLRAMP; }, 0);
