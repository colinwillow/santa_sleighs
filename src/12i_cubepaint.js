// ================================================================ CUBE PAINT (Colin, Dec 15: a game-mode prototype on the CUBE). ?sb=cubepaint (+ a Construct pad).
// His: "every tile you walk on flips to your colour; close a loop of your colour and everything inside flips to you; you can shoot each other; paint an ENTIRE
// face and it LOCKS; make the cube see-through so you can see the other faces (strategy: take an empty face, or go fight?); HOME FACES + 2v2 -- a team is OUT
// when its home face is fully painted by the enemy; one defends home, one goes to conquer (Rocket League 2v2 roles)".
//   THE BOARD: the cube zone (05e, bare faces like ?sb=puzzles, no flyers / wasps / hives), each 40 m face a 10 x 10 grid of 4 m tiles = 600 tiles. ONE overlay mesh
//   (the cube's own rounded body, a hair bigger) + ONE shader reading a 10 x 60 ownership texture (row block f = face f, CZFACES order): grid lines, team tiles,
//   patch edges, LOCKED faces (a bright frame + a slow scan), the flip flash. Double-sided: with SEE-THROUGH on (the body turns glassy) the far faces show through.
//   PAINT: a body on a tile paints it its team's colour at once (a locked tile is nobody's to take). ENCLOSURE (4 x a second, for each team that painted): the
//   tiles not that team's, split into connected regions over the whole cube (edges wrap: tile neighbours are worked out in 3-D), every region but the biggest
//   one and no bigger than CP.encMax flips to it -- a closed loop takes what it holds, round edges too. LOCK: a face all one team locks to it (nobody can take
//   it back); a team's own HOME face never locks for itself, so it always has to be defended. OUT: your home face locked by the enemy = your team is out.
//   TEAMS: 2v2, MAGENTA (home: the TOP, where she lands) vs GOLD (home: the BOTTOM). You + a bot DEFENDER; the other team a DEFENDER + an ATTACKER.
//   BOTS: cube SURFACE WALKERS (12 botsTick runs only in the flat world): the real bot bodies (12 botMake: hero clone + mixer + clips, animated by 12 botAnim in a
//   flat local frame), placed on the surface by their own code -- a position on the surface, a heading in its tangent plane, FOLDED over an edge onto the next
//   face. Hitscan guns (spark tracers), hit by her bullets / blasts (09 bulletHit / 03 explode ask cpShot / cpBlast), shatter on death (11 netBodyBurst), respawn
//   on their home face. Team colours + rims by the hero spot patch (12h: each body's slot carries its UP), chevron / diamond markers.
//   HER: shatters on death (12h terKO's way), a countdown, back on her home face (04 hpTick asks cpRespawn; the gravity field re-set under her).
//   HUD: the clock pill (12h's), a score bar, a MINI CUBE MAP (the unfolded cross, 4 x a second). End: a team out, or the clock (5 / 10 min, most tiles).
// Perf: +2 draws (overlay + nothing else; the bots are 3 hero bodies), 1 program for the overlay, compiled at build. Debug: JAX.cp (CP, stat(), start(), end()).
// Perf MISC: CUBE SEE-THROUGH ON / OFF (santa.cpsee, live), CUBE PAINT (?sb=cubepaint).
var CP = { on: /[?&]sb=cubepaint\b/.test(location.search), N: 10, T: 4, st: 'idle', len: 5, lens: [3, 5, 10], left: 0, home: [2, 3], encMax: 64, see: true, built: false, placed: false,
  own: null, lock: [-1, -1, -1, -1, -1, -1], out: [false, false], tex: null, mesh: null, nb: null, flash: null, bots: [], hud: null, err: '', kills: [0, 0], flips: 0, enc: 0 };
try { const cap = localStorage.getItem('santa.cpcap'); if (cap) CP.encMax = cap === 'NO CAP' ? 600 : +cap || 64; } catch (e) {}
try { const v = localStorage.getItem('santa.cpsee'); if (v === '0') CP.see = false; const l = +localStorage.getItem('santa.cplen'); if (CP.lens.includes(l)) CP.len = l; } catch (e) {}
const cpCol = k => TER.teams[k].col, cpHex = k => terHex(k);
// ---- the tile maths: a tile = (face f, i, j); its index q = f * 100 + j * 10 + i
function cpFaceOf(p) { const x = p.x - CZ.c.x, y = p.y - CZ.c.y, z = p.z - CZ.c.z, ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); return ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : (z > 0 ? 4 : 5); }
const _ckV = new THREE.Vector3(), _ckW = new THREE.Vector3();
function cpTileQ(p) { const f = cpFaceOf(p), F = CZFR[f], H = CZ.h; _ckV.copy(p).sub(CZ.c); const u = _ckV.dot(F.tx), v = _ckV.dot(F.tz), N = CP.N;
  const i = Math.max(0, Math.min(N - 1, Math.floor((u + H) / CP.T))), j = Math.max(0, Math.min(N - 1, Math.floor((v + H) / CP.T))); return f * N * N + j * N + i; }
function cpTileCentre(q, out) { const N = CP.N, f = Math.floor(q / (N * N)), r = q % (N * N), i = r % N, j = (r - i) / N, F = CZFR[f], H = CZ.h;
  return out.copy(CZ.c).addScaledVector(F.n, H).addScaledVector(F.tx, -H + (i + .5) * CP.T).addScaledVector(F.tz, -H + (j + .5) * CP.T); }
// FOLD a point that has walked off its face onto the next one (the overflow goes round the edge)
function cpFold(p, n) { const c = CZ.c, H = CZ.h; for (const a of ['x', 'y', 'z']) { if (Math.abs(n[a]) > .5) continue; const o = Math.abs(p[a] - c[a]) - H; if (o <= 0) continue;
    const s = Math.sign(p[a] - c[a]), na = ['x', 'y', 'z'].find(k => Math.abs(n[k]) > .5), ns = Math.sign(n[na]); p[a] = c[a] + s * H; p[na] = c[na] + ns * (H - o); n.set(0, 0, 0); n[a] = s; return true; } return false; }
function cpNeighbours() { const N = CP.N, M = 6 * N * N, nb = new Int16Array(M * 4), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let q = 0; q < M; q++) { const f = Math.floor(q / (N * N)), F = CZFR[f]; let k = 0; for (const [d, s] of [[F.tx, 1], [F.tx, -1], [F.tz, 1], [F.tz, -1]]) { cpTileCentre(q, p); n.copy(F.n); p.addScaledVector(d, s * CP.T); cpFold(p, n); nb[q * 4 + k++] = cpTileQ(p.addScaledVector(n, -.01)); } }
  return nb; }
const cpOwner = q => CP.own[q * 4] - 1;
function cpSet(q, t) { const O = CP.own; if (O[q * 4] === t + 1) return false; O[q * 4] = t + 1; CP.flash[q] = 1; CP.dirty = true; return true; }
function cpCounts() { const n = [0, 0]; for (let q = 0; q < 600; q++) { const o = cpOwner(q); if (o >= 0) n[o]++; } return n; }

// ---- THE OVERLAY: the cube's rounded body a hair out, one shader
function cpOverlayBuild() { const N = CP.N, D = new Uint8Array(N * 6 * N * 4); CP.own = D; CP.flash = new Float32Array(600);
  const tex = CP.tex = new THREE.DataTexture(D, N, 6 * N, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const U = { uT: { value: tex }, uC: { value: [new THREE.Color(cpCol(0)), new THREE.Color(cpCol(1))] }, uCen: { value: CZ.c.clone() }, uH: { value: CZ.h }, uTime: { value: 0 }, uLock: { value: new Float32Array(6).fill(-1) }, uSee: { value: CP.see ? 1 : 0 },
    uTX: { value: CZFR.map(F => F.tx.clone()) }, uTZ: { value: CZFR.map(F => F.tz.clone()) } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: U,
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uT; uniform vec3 uC[2], uCen, uTX[6], uTZ[6]; uniform float uH, uTime, uLock[6], uSee; varying vec3 vW;
      vec4 cell(float f, vec2 id) { return texture2D(uT, vec2((id.x + .5) / 10., (f * 10. + id.y + .5) / 60.)); }
      void main() { vec3 p = vW - uCen, a = abs(p); float f = a.x >= a.y && a.x >= a.z ? (p.x > 0. ? 0. : 1.) : a.y >= a.z ? (p.y > 0. ? 2. : 3.) : (p.z > 0. ? 4. : 5.); int fi = int(f + .5);
        vec3 tx = fi == 0 ? uTX[0] : fi == 1 ? uTX[1] : fi == 2 ? uTX[2] : fi == 3 ? uTX[3] : fi == 4 ? uTX[4] : uTX[5], tz = fi == 0 ? uTZ[0] : fi == 1 ? uTZ[1] : fi == 2 ? uTZ[2] : fi == 3 ? uTZ[3] : fi == 4 ? uTZ[4] : uTZ[5];
        float lk = fi == 0 ? uLock[0] : fi == 1 ? uLock[1] : fi == 2 ? uLock[2] : fi == 3 ? uLock[3] : fi == 4 ? uLock[4] : uLock[5];
        vec2 uv = clamp((vec2(dot(p, tx), dot(p, tz)) + uH) / 4., vec2(0.), vec2(9.999)), id = floor(uv), fr = fract(uv) * 4.;
        vec4 C = cell(f, id); float o = floor(C.r * 255. + .5), fl = C.a;
        vec2 e2 = min(fr, 4. - fr); float e = min(e2.x, e2.y), aa = max(fwidth(e), .02), line = 1. - smoothstep(.03, .03 + aa * 1.5, e);
        vec3 col = vec3(.8, .84, .96); float al = line * .2;
        if (o > .5) { vec3 tc = o < 1.5 ? uC[0] : uC[1];
          float L = id.x < .5 || floor(cell(f, id + vec2(-1., 0.)).r * 255. + .5) != o ? fr.x : 9., R = id.x > 8.5 || floor(cell(f, id + vec2(1., 0.)).r * 255. + .5) != o ? 4. - fr.x : 9.;
          float D = id.y < .5 || floor(cell(f, id + vec2(0., -1.)).r * 255. + .5) != o ? fr.y : 9., Uu = id.y > 8.5 || floor(cell(f, id + vec2(0., 1.)).r * 255. + .5) != o ? 4. - fr.y : 9.;
          float ed = min(min(L, R), min(D, Uu)), edge = 1. - smoothstep(.1, .1 + aa * 2. + .25, ed);
          col = tc * (1.15 + 1.4 * edge); al = max(al, .26 + .6 * edge); }
        if (lk > -.5) { vec3 tc = lk < .5 ? uC[0] : uC[1]; vec2 fe = min(uv, 10. - uv); float fd = min(fe.x, fe.y), frame = 1. - smoothstep(.08, .2, fd), scan = smoothstep(.0, .06, abs(fract(uv.y * .1 - uTime * .25) - .5) - .44);   /* LOCKED: a bright frame + a slow scan */
          col = mix(col, tc * 2.6, max(frame, scan * .6)); al = max(al, max(frame, scan * .5) * .95); col += tc * .25; }
        if (fl > .004) { col = mix(col, vec3(1.) * 2.2, fl * .7); al = max(al, fl * .9); }
        if (!gl_FrontFacing) al *= uSee * .38;   /* a far face, seen through the glassy cube */
        if (al < .01) discard; gl_FragColor = vec4(col, al); }` });
  const m = CP.mesh = new THREE.Mesh(czRoundBox(CZ.h + .06, CZ.r + .06), mat); m.position.copy(CZ.c); m.renderOrder = 4; m.frustumCulled = false; m.name = 'cp_overlay'; m.userData.noLook = true; scene.add(m); }
// SEE-THROUGH: the cube's body turns glassy (its own materials: opacity + no depth write), the far faces' tiles show through
function cpSee(on) { CP.see = on; try { localStorage.setItem('santa.cpsee', on ? '1' : '0'); } catch (e) {} if (CP.mesh) CP.mesh.material.uniforms.uSee.value = on ? 1 : 0;
  for (const m of CZ.mats || []) { m.transparent = on; m.opacity = on ? .32 : 1; m.depthWrite = !on; m.needsUpdate = true; } if (CZ.body) CZ.body.renderOrder = on ? 3 : 0; }

// ---- PAINT + ENCLOSURE + LOCK
function cpPaintTick(dt) { const O = CP.own, touched = [false, false]; if (typeof pkTrail === 'function' && !player.down) pkTrail(player.pos); /* (12j) PAINT TRAILS */
  for (const b of cpBodies()) { const q = cpTileQ(b.p), f = Math.floor(q / 100); if (CP.lock[f] >= 0) continue; if (cpSet(q, b.t)) { touched[b.t] = true; CP.flips++; if (b.me) cpSnd(q, b.t); } }
  CP.encT = (CP.encT || 0) - dt; if (CP.encT <= 0) { CP.encT = .25; for (const t of [0, 1]) if (touched[t] || CP.encWant && CP.encWant[t]) cpEnclose(t); CP.encWant = [false, false]; } else for (const t of [0, 1]) if (touched[t]) (CP.encWant || (CP.encWant = [false, false]))[t] = true;
  for (let f = 0; f < 6; f++) { if (CP.lock[f] >= 0) continue; const t = cpOwner(f * 100); if (t < 0) continue; let all = true; for (let k = 1; k < 100; k++) if (cpOwner(f * 100 + k) !== t) { all = false; break; }
    if (!all) continue; const hf = CP.home.indexOf(f); if (hf === t) continue;   /* her own home face never locks for her team */
    CP.lock[f] = t; CP.mesh.material.uniforms.uLock.value[f] = t; cpLockFx(f, t); if (hf >= 0 && hf !== t) { CP.out[hf] = true; cpEnd(t); } } }
function cpEnclose(t) { const N = 600, seen = new Int16Array(N).fill(-1), nb = CP.nb, comps = []; let qs = new Int16Array(N);
  for (let s = 0; s < N; s++) { if (seen[s] >= 0 || cpOwner(s) === t) continue; const id = comps.length, L = []; let h = 0, n = 0; qs[n++] = s; seen[s] = id;
    while (h < n) { const q = qs[h++]; L.push(q); for (let k = 0; k < 4; k++) { const r = nb[q * 4 + k]; if (seen[r] < 0 && cpOwner(r) !== t) { seen[r] = id; qs[n++] = r; } } } comps.push(L); }
  if (comps.length < 2) return; let big = 0; for (let k = 1; k < comps.length; k++) if (comps[k].length > comps[big].length) big = k;
  for (let k = 0; k < comps.length; k++) { if (k === big || comps[k].length > CP.encMax) continue; let got = 0; for (const q of comps[k]) { if (CP.lock[Math.floor(q / 100)] >= 0) continue; if (cpSet(q, t)) got++; }
    if (got) { CP.enc++; cpEncFx(comps[k], t, got); } } }
function cpSnd(q, t) { CP.sndT = CP.sndT || 0; const now = performance.now(); if (now - CP.sndT < 90) return; CP.sndT = now; try { sfxSet('ui', .35, 1.7, 1.9); } catch (e) {} }
function cpEncFx(L, t, n) { const c = new THREE.Color(cpCol(t)), rgb = [c.r * 3, c.g * 3, c.b * 3], P = new THREE.Vector3(), up = new THREE.Vector3();
  for (let k = 0; k < Math.min(24, L.length * 2); k++) { cpTileCentre(L[k % L.length], P); up.copy(CZFR[Math.floor(L[k % L.length] / 100)].n); try { spark(P.addScaledVector(up, .1), up.clone().multiplyScalar(rand(3, 6)).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))), rand(.4, .7), rand(.14, .22), k, rgb, { drag: 2.5 }); } catch (e) {} }
  try { sfxSet(t === 0 ? 'ui' : 'clang', .7, t === 0 ? 1.2 : .8, t === 0 ? 1.3 : .9); } catch (e) {} cpToast((t === 0 ? 'ENCLOSED ' : TER.teams[t].name + ' ENCLOSED ') + n + ' TILES', t); }
function cpLockFx(f, t) { try { sfxSet('clang', .9, .55, .6); } catch (e) {} cpToast((CP.home.indexOf(f) >= 0 ? (CP.home.indexOf(f) === t ? '' : 'HOME FACE ') : 'FACE ') + 'LOCKED · ' + TER.teams[t].name, t, true); }
function cpToast(txt, t, big) { const H = CP.hud; if (!H) return; let e = H.toast; if (!e) { e = H.toast = document.createElement('div'); e.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 30vh);transform:translateX(-50%);z-index:30;pointer-events:none;font:900 16px/1.1 system-ui,sans-serif;letter-spacing:.14em;text-align:center;white-space:nowrap;-webkit-text-stroke:2px rgba(0,0,0,.8);paint-order:stroke fill;transition:opacity .3s'; document.body.appendChild(e); }
  e.textContent = txt; e.style.color = cpHex(t); e.style.fontSize = big ? '22px' : '15px'; e.style.textShadow = `0 0 10px ${cpHex(t)}`; e.style.opacity = 1; clearTimeout(H.toastT); H.toastT = setTimeout(() => { e.style.opacity = 0; }, big ? 2200 : 1300); }

// ---- BODIES (her + the cube bots): { p, t, up, me, B }
const _ckB = []; function cpBodies() { _ckB.length = 0; const P = player; if (P && !P.down && CP.st === 'play') _ckB.push({ p: P.pos, t: 0, up: GF.up, me: 1 });
  for (const B of CP.bots) if (!B.cpDown && B.root.visible) _ckB.push({ p: B.pd || B.wp, t: B.team, up: B.nd || B.n, B }); return _ckB; }
function cpTintTick() { const V = TERU.uTB.value, Uu = TERU.uTU.value; let n = 0; const P = player;
  if (P && !P.down) { V[n].set(P.pos.x, P.pos.y, P.pos.z, 1); Uu[n++].copy(GF.up); }
  for (const B of CP.bots) { if (n >= 16) break; if (B.cpDown) continue; const q = B.pd || B.wp; V[n].set(q.x, q.y, q.z, B.team + 1); Uu[n++].copy(B.nd || B.n); } for (; n < 16; n++) V[n].w = 0; }

// ---- THE CUBE BOTS: surface walkers on real bot bodies
const CPROLE = ['def', 'def', 'att'];   /* your ally defends; GOLD: a defender + an attacker */
function cpBotMake(k) { const team = k === 0 ? 0 : 1; BOT.teams = [team]; let B = null; try { B = botMake(k); } catch (e) { CP.err = 'bot: ' + e.message; } if (!B) return null;
  B.team = team; B.role = CPROLE[k]; B.wp = new THREE.Vector3(); B.n = new THREE.Vector3(); B.hd = new THREE.Vector3(); B.hp = HP.max; B.cpDown = 0; B.fireCd = 1; B.tgtQ = -1; B.tgtT = 0; B.k = 0; B.d = 0; B.grounded = true;
  B.vel.set(0, 0, 0); B.yaw = 0; cpBotSpawn(B); return B; }
function cpBotSpawn(B) { const f = CP.home[B.team], F = CZFR[f]; for (let t = 0; t < 12; t++) { const q = f * 100 + 11 + Math.floor(Math.random() * 8) + 10 * Math.floor(Math.random() * 8); cpTileCentre(q, B.wp); if (B.wp.distanceTo(player.pos) > 4) break; }
  B.n.copy(F.n); B.hd.copy(F.tx).multiplyScalar(Math.random() < .5 ? 1 : -1); B.hp = HP.max; B.cpDown = 0; B.root.visible = true; B.root.scale.setScalar(1); B.goneFx = 0; B.tgtQ = -1; B.grace = 1.2; try { cpPlace(B, 0); } catch (e) {} }
const _ckQ = new THREE.Quaternion(), _ckM = new THREE.Matrix4(), _ckX = new THREE.Vector3(), _ckD = new THREE.Vector3();
// (12i, Colin: "bots going round an edge POP 90 deg") the body is DRAWN on the cube's rounded surface (the same rounded box the gravity field walks her on, 00b
// gravRC): its position + UP from the closest point of the inner box -- on a face that is the face; across an edge it turns smoothly through 45 deg, never a snap.
// The walking (wp / n: the folded faces) is unchanged; pd / nd are what is shown, tinted, marked and hit.
function cpPlace(B, dt) { const c = CZ.c, r = CZ.r || 0, hi = CZ.h - r, w = B.wp; B.pd = B.pd || new THREE.Vector3(); B.nd = B.nd || new THREE.Vector3(); B.hdd = B.hdd || new THREE.Vector3();
  _ckD.set(Math.max(-hi, Math.min(hi, w.x - c.x)), Math.max(-hi, Math.min(hi, w.y - c.y)), Math.max(-hi, Math.min(hi, w.z - c.z))); B.nd.set(w.x - c.x, w.y - c.y, w.z - c.z).sub(_ckD); if (B.nd.lengthSq() < 1e-6) B.nd.copy(B.n); B.nd.normalize();
  B.pd.copy(c).add(_ckD).addScaledVector(B.nd, r); B.hdd.copy(B.hd).addScaledVector(B.nd, -B.hd.dot(B.nd)); if (B.hdd.lengthSq() < 1e-6) B.hdd.copy(B.hd); B.hdd.normalize();
  B.pos.copy(B.pd); B.vel.set(0, 0, B.spd || 0); B.yaw = 0; try { if (dt > 0) botAnim(B, dt); } catch (e) {}
  _ckX.crossVectors(B.nd, B.hdd).normalize(); _ckM.makeBasis(_ckX, B.nd, B.hdd); B.root.quaternion.setFromRotationMatrix(_ckM); B.root.position.copy(B.pd); B.root.updateMatrixWorld(true); }
const _ckUp = new THREE.Vector3(0, 1, 0);
// sees: both on faces that can see each other (same face, or her eye line clears the cube's body)
function cpLos(a, b) { const c = CZ.c, H = CZ.h - .6; for (let s = .1; s < .95; s += .1) { _ckD.lerpVectors(a, b, s).sub(c); if (Math.abs(_ckD.x) < H && Math.abs(_ckD.y) < H && Math.abs(_ckD.z) < H) return false; } return true; }
function cpBotThink(B, dt) { const sk = { speed: 6.2 }, mine = CP.home[B.team], theirs = CP.home[1 - B.team]; B.tgtT -= dt;
  // the nearest visible foe (her or a bot of the other team) within 22 m
  let foe = null, fd = 22; _ckW.copy(B.wp).addScaledVector(B.n, 1.4); for (const b of cpBodies()) { if (b.t === B.team) continue; const d = b.p.distanceTo(B.wp); if (d < fd) { _ckV.copy(b.p).addScaledVector(b.up, 1.2); if (cpLos(_ckW, _ckV)) { fd = d; foe = b; } } }
  // where to go: a DEFENDER keeps to its home face (foes on it first), an ATTACKER paints the enemy home face (a fight on the way when one is near)
  const myF = cpFaceOf(B.wp);
  if (foe && (B.role === 'att' || cpFaceOf(foe.p) === mine || fd < 9)) { B.goal = foe.p; B.fight = foe; }
  else { B.fight = null; if (B.tgtQ < 0 || B.tgtT <= 0 || cpOwner(B.tgtQ) === B.team) { const want = B.role === 'def' ? mine : theirs; let best = -1, bs = 1e9;
      for (let n = 0; n < 30; n++) { let f = want; if (B.role === 'def' && Math.random() < .25) f = [0, 1, 4, 5][Math.floor(Math.random() * 4)]; if (B.role === 'att' && Math.random() < .3) f = Math.floor(Math.random() * 6);
        if (CP.lock[f] >= 0) continue; const q = f * 100 + Math.floor(Math.random() * 100); if (cpOwner(q) === B.team) continue; cpTileCentre(q, _ckV); const d = _ckV.distanceTo(B.wp) * rand(.8, 1.2); if (d < bs) { bs = d; best = q; } }
      B.tgtQ = best; B.tgtT = rand(4, 8); } if (B.tgtQ >= 0) B.goal = cpTileCentre(B.tgtQ, B.gv || (B.gv = new THREE.Vector3())); else B.goal = null; }
  // steer in the tangent plane (a target on another face pulls toward the shared edge; opposite: along the heading)
  let v = 0; if (B.goal) { _ckD.copy(B.goal).sub(B.wp); _ckD.addScaledVector(B.n, -_ckD.dot(B.n)); const L = _ckD.length();
    if (B.fight) { if (L > 7) v = sk.speed; else if (L < 4) { _ckD.negate(); v = sk.speed * .5; } else { _ckD.cross(B.n); v = sk.speed * .6 * (B.str || (B.str = Math.random() < .5 ? 1 : -1)); } if (Math.random() < dt * .6) B.str = -B.str || 1; }
    else v = L > .8 ? sk.speed : 0;
    if (_ckD.lengthSq() > 1e-4) { _ckD.normalize(); B.hd.lerp(_ckD, Math.min(1, dt * 6)).addScaledVector(B.n, -B.hd.dot(B.n)).normalize(); } }
  // move + fold over an edge
  const nOld = _ckX.copy(B.n); B.wp.addScaledVector(B.hd, v * dt); if (cpFold(B.wp, B.n)) { const d = B.hd.dot(B.n); B.hd.addScaledVector(B.n, -d).addScaledVector(nOld, -d); if (B.hd.lengthSq() < 1e-4) B.hd.copy(CZFR[cpFaceOf(B.wp)].tx); B.hd.normalize(); }   /* the heading turns over the edge: what pointed off the face now points down the new one */
  B.spd = v; B.vel.set(0, 0, v);   /* (botAnim reads its speed along its own yaw: forward) */
  // shoot: hitscan at the foe in sight
  // a DODGE (a sidestep at speed, set by a hit / her blade / now and then mid-fight), then on with the plan
  if (B.dodgeT > 0) { B.dodgeT -= dt; const nO = _ckX.copy(B.n); B.wp.addScaledVector(_ckDv(B), dt); if (cpFold(B.wp, B.n)) { const dv = _ckDv(B), d = dv.dot(B.n); dv.addScaledVector(B.n, -d).addScaledVector(nO, -d); } }
  else if (B.fight && Math.random() < dt * .25) { B.dodgeT = .3; _ckDv(B).crossVectors(B.n, B.hd).multiplyScalar((Math.random() < .5 ? 1 : -1) * 10); }
  // MELEE: a foe within 1.8 m gets the blade (her own clips), every 1.1 s at most
  B.melCd = (B.melCd || 0) - dt; if (B.fight && B.melCd <= 0 && B.fight.p.distanceTo(B.wp) < 1.8) { B.melCd = 1.1; try { botOnce(B, ['melee_01', 'melee_02', 'melee_03'][Math.floor(Math.random() * 3)], .55); } catch (e) {} const foe = B.fight;
    setTimeout(() => { if (B.cpDown || !foe || foe.p.distanceTo(B.wp) > 2.2) return; if (foe.me) { const Pl = player; if (Pl.down || Pl.grace > 0) return; Pl.hitT = .55; Pl.hitN = (Pl.hitN || 0) + 1; Pl.hitDmg = Math.max(Pl.hitDmg || 0, 2); Pl.netHit = 1; Pl.hitKind = 'melee'; Pl.hitFrom = B.wp.clone(); Pl.hitFromT = performance.now(); CP.lastBy = B; try { sfxSet('clang', .6, .9, 1); } catch (e) {} } else if (foe.B) cpBotHurt(foe.B, 2, B); }, 220); B.fireCd = Math.max(B.fireCd, .5); }
  B.fireCd -= dt; if (B.fight && B.fireCd <= 0 && B.fight.p.distanceTo(B.wp) > 2) { B.fireCd = rand(.32, .55); cpBotFire(B, B.fight); } }
function cpBotFire(B, foe) { const from = _ckW.copy(B.wp).addScaledVector(B.n, 1.35), to = _ckV.copy(foe.p).addScaledVector(foe.up, 1.1), d = from.distanceTo(to), hit = Math.random() < Math.max(.18, Math.min(.8, 1.05 - d / 28));
  if (!hit) to.add(new THREE.Vector3(rand(-1.5, 1.5), rand(-1.5, 1.5), rand(-1.5, 1.5)));
  const c = new THREE.Color(cpCol(B.team)), rgb = [c.r * 2.5, c.g * 2.5, c.b * 2.5], P = new THREE.Vector3(), dir = to.clone().sub(from).normalize();
  for (let k = 0; k < 6; k++) { P.lerpVectors(from, to, (k + Math.random()) / 6); try { spark(P, dir.clone().multiplyScalar(18), .12, .1, k, rgb, { drag: 0 }); } catch (e) {} }
  try { if (B.wp.distanceTo(player.pos) < 40) sfxPistol(); } catch (e) {}
  if (!hit) return; if (foe.me) { const Pl = player; if (Pl.down || Pl.grace > 0) return; Pl.hitT = .55; Pl.hitN = (Pl.hitN || 0) + 1; Pl.hitDmg = Math.max(Pl.hitDmg || 0, 1); Pl.netHit = 1; Pl.hitKind = 'bullet'; Pl.hitFrom = B.wp.clone(); Pl.hitFromT = performance.now(); CP.lastBy = B; }
  else if (foe.B) cpBotHurt(foe.B, 1, B); }
function cpBotHurt(B, dmg, by) { if (B.cpDown || (B.grace || 0) > 0) return false; B.hp -= dmg; B.flashT = .12; try { hfxNum && hfxNum(B, B.wp.clone().addScaledVector(B.n, 1.8), dmg, B.hp <= 0); } catch (e) {}
  if (B.hp > 0 && !(B.dodgeT > 0) && Math.random() < .35) { B.dodgeT = .32; const sd = Math.random() < .5 ? 1 : -1; _ckDv(B).crossVectors(B.n, B.hd).multiplyScalar(sd * 10); try { botOnce(B, 'jump', .3); } catch (e) {} }   /* hit: now and then a quick sidestep */
  if (B.hp <= 0) { B.cpDown = TER.downT || 4; B.d++; try { netBodyBurst(B.root, false); } catch (e) {} B.root.visible = false; if (by && by.k != null) by.k++; if (by === 'you') { BOT.youK = (BOT.youK || 0) + 1; try { kfKill(B.name, 'cp' + B.i); } catch (e) {} } }
  return true; }
// her bullets / blasts (09 bulletHit, 03 explode): a body = a capsule from its feet up its own UP
function cpHitBody(p, pad = 0) { for (const B of CP.bots) { if (B.cpDown || !B.root.visible) continue; const bp = B.pd || B.wp, bn = B.nd || B.n; _ckD.copy(p).sub(bp); const h = _ckD.dot(bn); if (h < -.2 || h > 2) continue; _ckD.addScaledVector(bn, -h); if (_ckD.lengthSq() < (.5 + pad) ** 2) return B; } return null; }
function cpShot(p, dir, dmg) { if (!CP.on || CP.st !== 'play') return false; const B = cpHitBody(p); if (!B || B.team === 0) return false; cpBotHurt(B, dmg * (VSA.dmg || 1), 'you'); return true; }
// her MELEE (09 meleeTick: the blade's swept segment a -> b): an enemy cube bot inside it takes the blow (the same blow maths as a flat-world bot, 12 vsmBlow)
function cpMelee(a, b, m, push) { if (!CP.on || CP.st !== 'play') return null; for (const B of CP.bots) { if (B.cpDown || B.team === 0 || !B.root.visible) continue; const c = _ckV.copy(B.pd || B.wp).addScaledVector(B.nd || B.n, .9);
    if (segDist(c, a, b) > .8) continue; const lt = m.hitT.get(B); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(B, m.t);
    let dmg = 3; try { dmg = vsmBlow(B, m, B.hp).dmg; } catch (e) {} B.grace = 0; cpBotHurt(B, dmg, 'you'); if (!B.cpDown) { B.dodgeT = .3; B.dodgeV = _ckDv(B).copy(push || B.hd).addScaledVector(B.n, -(push || B.hd).dot(B.n)).normalize().multiplyScalar(9); } return c.clone(); } return null; }
const _ckDv = B => B._dv || (B._dv = new THREE.Vector3());
function cpBlast(p, R) { if (!CP.on || CP.st !== 'play') return; for (const B of CP.bots) { if (B.cpDown || B.team === 0) continue; const d = B.wp.distanceTo(p); if (d < R + .5) cpBotHurt(B, Math.max(1, 6 * (1 - d / (R + .5))), 'you'); } }
// a bot wearing a repeated hero is re-made with another once more have loaded (dead, or out of her sight 30 m off)
function cpReseat() { const ids = terRecIds(); if (ids.length < 2) return; const used = CP.bots.map(B => Object.keys(RECS).find(k => RECS[k] === B.rec));
  for (let k = 0; k < CP.bots.length; k++) { const B = CP.bots[k], id = used[k]; if (!(used.filter(x => x === id).length > 1 || id === charId)) continue; if (!(B.cpDown > 0 || B.wp.distanceTo(camera.position) > 30)) continue;
    const free = ids.filter(x => !used.includes(x) && x !== charId); if (!free.length) return; CP.want = free[0]; const nb = cpBotMake(k); CP.want = null; if (!nb) return;
    nb.k = B.k; nb.d = B.d; if (B.cpDown > 0) { nb.cpDown = B.cpDown; nb.root.visible = false; } try { botFree(B); } catch (e) {} CP.bots[k] = nb; return; } }
function cpBotsTick(dt) { CP.rsT = (CP.rsT || 0) - dt; if (CP.rsT <= 0 && CP.st === 'play') { CP.rsT = 2; try { cpReseat(); } catch (e) {} }
  for (const B of CP.bots) { B.grace = Math.max(0, (B.grace || 0) - dt);
    if (B.cpDown) { B.cpDown -= dt; B.root.visible = false; if (B.cpDown <= 0) cpBotSpawn(B); continue; }
    B.root.visible = true; if (CP.st === 'play') cpBotThink(B, dt); else { B.spd = 0; B.vel.set(0, 0, 0); } cpPlace(B, dt); } }

// ---- HER: death, respawn on her home face (the field re-set under her)
function cpKO() { const P = player; if (CP.st !== 'play') return; P.down = TER.downT || 4; try { netKoBurstMe(); } catch (e) {} if (CP.lastBy && CP.lastBy.k != null) CP.lastBy.k++; CP.lastBy = null; }
function cpRespawn() { if (!CP.on || CP.st === 'idle') return null; const f = CP.home[0], F = CZFR[f], v = new THREE.Vector3(); cpTileCentre(f * 100 + 44 + Math.floor(Math.random() * 3) + 10 * Math.floor(Math.random() * 3), v); v.addScaledVector(F.n, .3); CP.gravFix = 2; return v; }
function cpGravFix() { if (!CP.gravFix || player.down) return; CP.gravFix--; try { gravSet('cube', { c: CZ.c, h: CZ.h, g: CZ.g, r: CZ.r }, player.pos); } catch (e) {} }

// ---- HUD: the pill (clock + tiles), the bar, the mini cube map (the unfolded cross), the cards, the K.O. countdown
function cpHud(dt) { if (!TER.hud) { try { terHudBuild(); } catch (e) {} } const H = CP.hud || (CP.hud = {}); const show = CP.st === 'play' && !selecting, T = TER.hud;
  if (T) { T.p.style.display = show ? 'flex' : 'none'; if (show) { const n = cpCounts(), s = Math.max(0, Math.ceil(CP.left)), clock = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), key = clock + n.join() + CP.lock.join();
      if (key !== T.last) { T.last = key; T.p.innerHTML = `<b>${clock}</b>` + n.map((v, k) => `<i class="${k === 0 ? 'me' : ''}"><s style="background:${cpHex(k)}"></s>${v}</i>`).join('') + `<i>🔒 ${CP.lock.filter(x => x === 0).length}:${CP.lock.filter(x => x === 1).length}</i>`; } } }
  if (!H.bar) { H.bar = document.createElement('div'); H.bar.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 122px);transform:translateX(-50%);width:min(64vw,260px);height:9px;border-radius:5px;overflow:hidden;display:none;z-index:8;pointer-events:none;background:rgba(150,150,180,.25);border:1px solid rgba(255,255,255,.3)';
    H.segs = [0, 1].map(k => { const s = document.createElement('i'); s.style.cssText = `display:block;height:100%;position:absolute;top:0;background:${cpHex(k)};transition:width .3s;${k ? 'right:0' : 'left:0'}`; H.bar.appendChild(s); return s; }); document.body.appendChild(H.bar);
    const c = H.map = document.createElement('canvas'); c.width = 160; c.height = 120; c.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 6px);top:calc(env(safe-area-inset-top) + 142px);width:108px;height:81px;z-index:6;pointer-events:none;display:none;border-radius:8px;background:rgba(8,6,20,.72);border:1px solid rgba(200,184,255,.35)'; document.body.appendChild(c); }
  H.bar.style.display = show ? '' : 'none'; H.map.style.display = show && CPM.mode === 'FLAT' ? '' : 'none'; cpKoHud(); cpMapTick(dt, show); if (!show) return;
  const n = cpCounts(); H.segs[0].style.width = (n[0] / 6).toFixed(1) + '%'; H.segs[1].style.width = (n[1] / 6).toFixed(1) + '%';
  if (CPM.mode !== 'FLAT') return; H.mt = (H.mt || 0) - dt; if (H.mt > 0) return; H.mt = .25; const g = H.map.getContext('2d'); g.clearRect(0, 0, 160, 120);
  /* the net: +z front in the middle, +y (MAGENTA home) above, -y (GOLD home) below, -x left, +x right, -z far right */ const NET = { 4: [1, 1], 2: [1, 0], 3: [1, 2], 1: [0, 1], 0: [2, 1], 5: [3, 1] }, S = 40, s = 4;
  for (let f = 0; f < 6; f++) { const [cx, cy] = NET[f]; for (let q = 0; q < 100; q++) { const i = q % 10, j = (q - i) / 10, o = cpOwner(f * 100 + q); g.fillStyle = o >= 0 ? cpHex(o) : 'rgba(150,150,180,.25)'; g.fillRect(cx * S + i * s, cy * S + j * s, s - .5, s - .5); }
    if (CP.lock[f] >= 0) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(cx * S + 1, cy * S + 1, S - 2, S - 2); } const hf = CP.home.indexOf(f); if (hf >= 0) { g.fillStyle = cpHex(hf); g.font = '900 9px system-ui'; g.fillText('H', cx * S + 2, cy * S + 9); } }
  for (const b of cpBodies()) { const f = cpFaceOf(b.p), [cx, cy] = NET[f], q = cpTileQ(b.p) % 100, i = q % 10, j = (q - i) / 10; g.beginPath(); g.arc(cx * S + i * s + 2, cy * S + j * s + 2, b.me ? 3.2 : 2.4, 0, 6.283); g.fillStyle = b.me ? '#fff' : cpHex(b.t); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); } }
// ---- (2063) THE 3-D CUBE MAP (Colin: "a small 3-D cube in the corner, every face's tiles live, turning as she moves; semi-transparent so the far faces show;
// a TRACKBALL: drag on the circle and it rolls freely, a little momentum, then eases back to her side"). Drawn on a small 2-D canvas (no 3-D scene, no program,
// no GPU cost): every face's 100 tiles projected (orthographic) and filled back-to-front -- the far faces faint, the near ones solid. The view: the game camera's
// own turn (so her face comes toward you the way the real camera follows her), times the TRACKBALL offset (a drag rolls it about the axis across the drag;
// let go = it keeps spinning, slowing; untouched for 1.75 s = it eases back). Drags on it never reach the pads / camera. Perf MISC: CUBE MAP 3-D / FLAT (santa.cpmap).
const CPM = { tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(.42, -.5, 0, 'XYZ')), mode: (() => { try { return localStorage.getItem('santa.cpmap') === 'FLAT' ? 'FLAT' : '3D'; } catch (e) { return '3D'; } })(), off: new THREE.Quaternion(), w: new THREE.Vector3(), drag: null, idle: 9, el: null, t: 0, R: new THREE.Matrix4(), q: new THREE.Quaternion() };
function cpMapEl() { if (CPM.el) return CPM.el; const c = CPM.el = document.createElement('canvas'), D = Math.min(2, devicePixelRatio || 1), S = 124; c.width = c.height = S * D; CPM.S = S; CPM.D = D;
  c.style.cssText = `position:fixed;right:calc(env(safe-area-inset-right) + 6px);top:calc(env(safe-area-inset-top) + 142px);width:${S}px;height:${S}px;z-index:12;pointer-events:auto;touch-action:none;display:none;border-radius:50%;background:radial-gradient(circle at 40% 35%, rgba(40,30,70,.75), rgba(6,4,16,.82));border:2px solid rgba(200,184,255,.5);box-shadow:inset 0 0 14px rgba(0,0,0,.6)`;
  const stop = e => { e.preventDefault(); e.stopPropagation(); };
  c.addEventListener('pointerdown', e => { stop(e); try { c.setPointerCapture(e.pointerId); } catch (er) {} CPM.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; CPM.w.set(0, 0, 0); CPM.idle = 0; });
  c.addEventListener('pointermove', e => { if (!CPM.drag || e.pointerId !== CPM.drag.id) return; stop(e); const d = CPM.drag, dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(), dts = Math.max(.008, (now - d.t) / 1000); d.x = e.clientX; d.y = e.clientY; d.t = now;
    const ang = Math.hypot(dx, dy) / (CPM.S * .5) * 1.6; if (ang < 1e-4) return; const ax = _ckM3.set(dy, dx, 0).normalize();   /* a drag right rolls it about the screen's up axis, a drag down about its right axis */
    CPM.off.premultiply(_ckM3q.setFromAxisAngle(ax, ang)); CPM.w.copy(ax).multiplyScalar(ang / dts); CPM.idle = 0; cpMap3d(true); });
  const up = e => { if (!CPM.drag) return; stop(e); CPM.drag = null; CPM.idle = 0; if (CPM.w.length() > 12) CPM.w.setLength(12); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); for (const ev of ['touchstart', 'touchmove', 'touchend', 'click', 'dblclick']) c.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  document.body.appendChild(c); return c; }
const _ckM3 = new THREE.Vector3(), _ckM3q = new THREE.Quaternion(), _ckM3v = new THREE.Vector3(), _ckM3c = new THREE.Quaternion();
function cpMapTick(dt, show) { const c = cpMapEl(), on = show && CPM.mode === '3D'; c.style.display = on ? '' : 'none'; if (!on) return;
  CPM.lay = (CPM.lay || 0) - dt; if (CPM.lay <= 0) { CPM.lay = 1; let low = 90; for (const id of ['minimap', 'mapframe', 'mappill', 'fpschip', 'thudmap', 'terpill']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth - 140 && r.top < 200) low = Math.max(low, r.bottom); } const t = Math.round(Math.min(low, 232) + 8) + 'px'; if (c.style.top !== t) c.style.top = t; if (CP.hud && CP.hud.map) CP.hud.map.style.top = t; }   /* under whatever sits top-right (the minimap, the fps chip) */
  if (!CPM.drag) { CPM.idle += dt; const w = CPM.w.length(); if (w > .05) { CPM.off.premultiply(_ckM3q.setFromAxisAngle(_ckM3.copy(CPM.w).normalize(), w * dt)); CPM.w.multiplyScalar(Math.exp(-dt * 2.6)); }
    else if (CPM.idle > 1.75) CPM.off.slerp(_ckM3c.identity(), Math.min(1, dt * 2.4)); }
  CPM.t -= dt; const moving = CPM.drag || CPM.w.length() > .05 || (CPM.idle > 1.75 && CPM.off.w < .9999); if (CPM.t > 0 && !moving) return; CPM.t = 1 / 15; cpMap3d(); }
function cpMap3d() { const c = CPM.el, g = c.getContext('2d'), D = CPM.D, S = CPM.S, cx = S / 2, cy = S / 2, k = S * .27; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S);
  /* the view: the camera's turn (inverse: world -> view), then the trackball's */ CPM.q.copy(camera.quaternion).invert().premultiply(CPM.tilt).premultiply(CPM.off);   /* + a fixed tilt (down a little, turned a little): three faces always show */ CPM.R.makeRotationFromQuaternion(CPM.q); const R = CPM.R, P = _ckM3v;
  const pr = (x, y, z) => { P.set(x, y, z).applyMatrix4(R); return [cx + P.x * k, cy - P.y * k, P.z]; };
  const faces = CZFR.map((F, f) => { P.copy(F.n).applyMatrix4(R); return { f, F, z: P.z }; }).sort((a, b) => a.z - b.z);
  for (const { f, F, z } of faces) { const front = z > 0, A = front ? .92 : .26, nx = F.n.x, ny = F.n.y, nz = F.n.z, tx = F.tx, tz = F.tz;
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const o = cpOwner(f * 100 + j * 10 + i); if (o < 0 && !front) continue;
      const u0 = -1 + i * .2 + .012, u1 = u0 + .176, v0 = -1 + j * .2 + .012, v1 = v0 + .176, q = (u, v) => pr(nx + tx.x * u + tz.x * v, ny + tx.y * u + tz.y * v, nz + tx.z * u + tz.z * v);
      const a = q(u0, v0), b = q(u1, v0), d = q(u1, v1), e = q(u0, v1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath();
      g.globalAlpha = o >= 0 ? A : A * .35; g.fillStyle = o >= 0 ? cpHex(o) : '#9a96b8'; g.fill(); }
    const corner = (u, v) => pr(nx + tx.x * u + tz.x * v, ny + tx.y * u + tz.y * v, nz + tx.z * u + tz.z * v), C4 = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    g.beginPath(); g.moveTo(C4[0][0], C4[0][1]); for (const p of C4.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); const lk = CP.lock[f], hf = CP.home.indexOf(f);
    g.globalAlpha = front ? 1 : .4; g.lineWidth = lk >= 0 ? 2.6 : 1; g.strokeStyle = lk >= 0 ? '#ffffff' : 'rgba(210,200,255,.55)'; g.stroke();
    if (hf >= 0 && front) { const m = corner(0, 0); g.globalAlpha = .95; g.fillStyle = cpHex(hf); g.font = '900 10px system-ui'; g.textAlign = 'center'; g.fillText('H', m[0], m[1] + 3); } }
  g.globalAlpha = 1; const H = CZ.h; for (const b of cpBodies()) { const s = pr((b.p.x - CZ.c.x) / H, (b.p.y - CZ.c.y) / H, (b.p.z - CZ.c.z) / H), front = s[2] > -.2;
    g.globalAlpha = front ? 1 : .45; g.beginPath(); g.arc(s[0], s[1], b.me ? 4 : 3, 0, 6.283); g.fillStyle = b.me ? '#ffffff' : cpHex(b.t); g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#000'; g.stroke(); } g.globalAlpha = 1; }
function cpKoHud() { const H = CP.hud; let e = H.ko; if (!e) { e = H.ko = document.createElement('div'); e.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 36vh);transform:translateX(-50%);z-index:40;pointer-events:none;text-align:center;color:#fff;font:900 15px/1.2 system-ui,sans-serif;letter-spacing:.16em;text-shadow:0 0 10px #000,0 2px 0 rgba(0,0,0,.6);display:none'; document.body.appendChild(e); }
  const P = player, on = CP.st === 'play' && P.down > 0 && !selecting; if (!on) { if (e.style.display !== 'none') e.style.display = 'none'; return; }
  const s = Math.max(1, Math.ceil(P.down)), k = 'ko' + s; if (e._k !== k) { e._k = k; e.innerHTML = `ELIMINATED<br><b style="font-size:44px;color:${cpHex(0)}">${s}</b><br><small style="font-size:10px;opacity:.8">BACK ON YOUR HOME FACE</small>`; } e.style.display = ''; }
function cpMarkers() { const L = CP.mk || (CP.mk = []), show = CP.st === 'play' && !selecting; let n = 0;
  if (show) for (const B of CP.bots) { if (B.cpDown || !B.root.visible) continue; const ally = B.team === 0; _ckV.copy(B.pd || B.wp).addScaledVector(B.nd || B.n, 2.35);
    if (!ally) { _ckW.copy(camera.position); if (!cpLos(_ckW, _ckV)) continue; } _ckD.copy(_ckV).project(camera); if (_ckD.z > 1 || Math.abs(_ckD.x) > 1.1 || Math.abs(_ckD.y) > 1.1) continue;
    let e = L[n]; if (!e) { e = L[n] = document.createElement('div'); e.style.cssText = 'position:fixed;left:0;top:0;z-index:5;pointer-events:none;will-change:transform;font:900 18px/1 system-ui,sans-serif;text-align:center;width:24px;margin:-12px 0 0 -12px;-webkit-text-stroke:2px rgba(0,0,0,.85);paint-order:stroke fill'; document.body.appendChild(e); }
    const col = cpHex(B.team), sym = ally ? '▼' : '◆', key = sym + col; if (e._k !== key) { e._k = key; e.textContent = sym; e.style.color = col; e.style.textShadow = `0 0 6px ${col}, 0 0 2px #000`; e.style.fontSize = ally ? '20px' : '16px'; }
    e.style.transform = `translate(${((_ckD.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-_ckD.y * .5 + .5) * innerHeight).toFixed(1)}px)`; e.style.display = ''; n++; }
  for (let k = n; k < L.length; k++) if (L[k].style.display !== 'none') L[k].style.display = 'none'; }
function cpCardStart() { const T = TER.hud, C = T.inner; C.innerHTML = '<h2>CUBE PAINT</h2><h3>2 v 2 · PAINT THE CUBE</h3>';
  const r = document.createElement('div'); r.className = 'r'; const s = document.createElement('span'); s.textContent = 'MATCH'; r.appendChild(s); for (const v of CP.lens) r.appendChild(terBtn(v + ' MIN', v === CP.len, () => { CP.len = v; try { localStorage.setItem('santa.cplen', v); } catch (e) {} cpCardStart(); })); C.appendChild(r);
  const r2 = document.createElement('div'); r2.className = 'r'; const s2 = document.createElement('span'); s2.textContent = 'SEE-THROUGH'; r2.appendChild(s2); for (const v of [true, false]) r2.appendChild(terBtn(v ? 'ON' : 'OFF', v === CP.see, () => { cpSee(v); cpCardStart(); })); C.appendChild(r2);
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = `<div style="border:1px solid ${cpHex(0)}"><b style="color:${cpHex(0)}">MAGENTA</b><br>YOU + DEFENDER<br>HOME: TOP</div><div style="border:1px solid ${cpHex(1)}"><b style="color:${cpHex(1)}">GOLD</b><br>DEFENDER + ATTACKER<br>HOME: BOTTOM</div>`; C.appendChild(t);
  const n = document.createElement('div'); n.style.cssText = 'margin-top:8px;font-size:10px;opacity:.8;line-height:1.45'; n.innerHTML = 'Walk = paint. Close a loop = take what it holds.<br>Fill a face = it LOCKS. Lock their HOME face = they are OUT.'; C.appendChild(n);
  C.appendChild(terBtn('START', false, cpStart, 'go')); T.c.style.display = 'flex'; }
function cpCardEnd(w, why) { const T = TER.hud, C = T.inner, n = cpCounts(); C.innerHTML = w < 0 ? '<h2>DRAW</h2>' : `<h2 style="color:${cpHex(w)}">${TER.teams[w].name} WINS</h2>`; C.insertAdjacentHTML('beforeend', `<h3>${why}</h3>`);
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = [0, 1].map(k => `<div style="border:1px solid ${cpHex(k)}"><b style="color:${cpHex(k)}">${TER.teams[k].name}</b><br>${n[k]} TILES<br>${CP.lock.filter(x => x === k).length} LOCKED</div>`).join(''); C.appendChild(t);
  C.appendChild(terBtn('PLAY AGAIN', false, () => { T.c.style.display = 'none'; cpCardStart(); }, 'go'));
  const hub = typeof hubBackUrl === 'function' ? hubBackUrl() : null; if (hub) { const b = terBtn('BACK TO HUB', false, () => navGo(hub)); b.style.cssText += ';display:block;margin:8px auto 0'; C.appendChild(b); } T.c.style.display = 'flex'; }

// ---- THE MATCH
function cpReset() { CP.own.fill(0); CP.flash.fill(0); CP.lock = [-1, -1, -1, -1, -1, -1]; CP.out = [false, false]; CP.mesh.material.uniforms.uLock.value.fill(-1); CP.flips = 0; CP.enc = 0;
  for (const t of [0, 1]) { const f = CP.home[t]; for (const q of [44, 45, 54, 55]) cpSet(f * 100 + q, t); } CP.tex.needsUpdate = true; }
function cpStart() { TER.hud.c.style.display = 'none'; cpReset(); CP.left = CP.len * 60; CP.st = 'play';
  while (CP.bots.length < 3) { const B = cpBotMake(CP.bots.length); if (!B) break; CP.bots.push(B); }
  for (const B of CP.bots) { B.k = 0; B.d = 0; cpBotSpawn(B); }
  const P = player, v = cpRespawn(); P.pos.copy(v); P.vel.set(0, 0, 0); P.hp = HP.max; P.safe = P.pos.clone(); try { hpDraw(); } catch (e) {} CP.gravFix = 2; cpGravFix(); cpToast('PAINT THE CUBE', 0, true); }
function cpEnd(w) { if (CP.st !== 'play') return; CP.st = 'end'; const n = cpCounts(); let why = '';
  if (w == null) { w = n[0] === n[1] ? -1 : n[0] > n[1] ? 0 : 1; why = 'MOST TILES WHEN THE CLOCK RAN OUT'; } else why = (w === 0 ? 'GOLD' : 'MAGENTA') + "'S HOME FACE IS LOCKED";
  cpCardEnd(w, why); }

// ---- THE FRAME (10 update)
function cpTick(dt) { if (!CP.on) return; if (!CZ.built) return;
  if (!CP.built) { CP.built = true; try { cpOverlayBuild(); CP.nb = cpNeighbours(); cpReset(); cpSee(CP.see);
      for (const s of CZ.sw || []) { s.g.visible = false; } if (CZ.count) CZ.count.remove(); CZ.count = null;   /* the cube zone's switches: not this mode's */
      try { if (typeof wuPathCompile === 'function') wuPathCompile(CP.mesh, scene); else renderer.compile(CP.mesh, camera, scene); } catch (e) {} } catch (e) { CP.err = String(e && e.stack || e).slice(0, 300); console.warn('cubepaint', e); CP.on = false; return; } }
  if (selecting) { terTintOn(false); return; }
  if (!CP.placed) { if (document.getElementById('load')) return; CP.placed = true; try { botMatch(0, { teams: [], youTeam: 0 }); } catch (e) {} try { terHudBuild(); } catch (e) {} BOT.recFn = i => { if (CP.want && RECS[CP.want]) return RECS[CP.want]; const ids = terRecIds(); if (!ids.length) return null; return RECS[ids[(i + 1) % ids.length]] || RECS[ids[0]]; }; try { terHeroLoad(); } catch (e) {} cpCardStart(); }
  cpGravFix(); const U = CP.mesh.material.uniforms; U.uTime.value += dt;
  cpBotsTick(dt); terTintOn(CP.st === 'play' && !selecting); if (SPOTU.uTerOn.value) cpTintTick(); cpMarkers();
  if (CP.st === 'play') { cpPaintTick(dt); CP.left -= dt; if (CP.left <= 0) cpEnd(null); }
  { const F = CP.flash, O = CP.own; let any = false; for (let q = 0; q < 600; q++) { if (F[q] > 0) { F[q] = Math.max(0, F[q] - dt * 2.2); O[q * 4 + 3] = Math.round(F[q] * 255); any = true; } } if (any || CP.dirty) { CP.tex.needsUpdate = true; CP.dirty = false; } }
  cpHud(dt); }
function cpStat() { return { st: CP.st, left: Math.round(CP.left), tiles: cpCounts(), lock: CP.lock.slice(), out: CP.out.slice(), flips: CP.flips, enc: CP.enc, bots: CP.bots.map(B => [B.team, B.role, Object.keys(RECS).find(k => RECS[k] === B.rec) || '?', +B.hp.toFixed(1), B.cpDown > 0 ? 'down' : cpFaceOf(B.wp)]), see: CP.see, err: CP.err }; }
// at load: the cube zone on this page (05e CZ.on reads the query), her start = the top
setTimeout(() => { if (window.JAX) window.JAX.cp = { CP, CPM, map3d: cpMap3d, melee: cpMelee, nadeHold: (y = -.8, x = 0) => { try { setWeapon(WEAPONS.indexOf('grenade')); } catch (e) {} pads.R.id = 999; pads.R.x = x; pads.R.y = y; }, nadeDbg: () => { const sim = drawGuide.sim, land = drawGuide.land && drawGuide.land.toArray().map(v => +v.toFixed(1)), pr = ribbon.geometry.attributes.position, L = []; for (let i = 0; i < pr.count; i += Math.max(1, Math.floor(pr.count / 6))) L.push([pr.getX(i), pr.getY(i), pr.getZ(i)].map(v => +v.toFixed(1))); return { sim, land, vis: ribbon.visible, n: pr.count, L, tgt: nadeTarget.toArray().map(v => +v.toFixed(1)), hand: _hand.toArray().map(v => +v.toFixed(1)), tv: _tv.toArray().map(v => +v.toFixed(2)), T: throwVel.T, me: player.pos.toArray().map(v => +v.toFixed(1)), loc: GF.local }; }, nadeFree: () => { pads.R.id = null; pads.R.x = pads.R.y = 0; }, stat: cpStat, start: cpStart, end: cpEnd, set: cpSet, see: cpSee, tileQ: cpTileQ, centre: q => cpTileCentre(q, new THREE.Vector3()).toArray(), enclose: cpEnclose };
  if (typeof perfRow !== 'function') return; const nav = document.createElement('button'); nav.textContent = 'CUBE PAINT (?sb=cubepaint)'; nav.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./index.html?sb=cubepaint&go=1'); }); perfRow('MISC', nav);
  { const m = document.createElement('button'), lm = () => m.textContent = 'CUBE MAP: ' + (CPM.mode === '3D' ? '3-D (trackball: drag it)' : 'FLAT (the unfolded cross)'); lm(); m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CPM.mode = CPM.mode === '3D' ? 'FLAT' : '3D'; try { localStorage.setItem('santa.cpmap', CPM.mode); } catch (er) {} lm(); }); perfRow('MISC', m); }
  { const m = document.createElement('button'), L = [64, 100, 600], lm = () => m.textContent = 'CUBE ENCLOSE CAP: ' + (CP.encMax >= 600 ? 'NO CAP' : CP.encMax + ' TILES'); lm(); m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CP.encMax = L[(L.indexOf(CP.encMax) + 1) % L.length] || 64; try { localStorage.setItem('santa.cpcap', CP.encMax >= 600 ? 'NO CAP' : String(CP.encMax)); } catch (er) {} lm(); }); perfRow('MISC', m); }
  { const m = document.createElement('button'), lm = () => m.textContent = 'CUBE GRENADE GRAVITY: ' + (CUBEG.on ? 'TRUE (it bends round the edges, the arc too)' : 'FRAME (the old: falls toward the face it left)'); lm(); m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CUBEG.on = !CUBEG.on; try { localStorage.setItem('santa.cubenade', CUBEG.on ? 'TRUE' : 'FRAME'); } catch (er) {} lm(); }); perfRow('MISC', m); }
  const b = document.createElement('button'), l = () => b.textContent = 'CUBE SEE-THROUGH: ' + (CP.see ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cpSee(!CP.see); l(); }); perfRow('MISC', b);
  if (CP.on && typeof aimRegister === 'function') aimRegister(2, 'cubepaint', add => { if (CP.st !== 'play') return; for (const B of CP.bots) if (!B.cpDown && B.team !== 0) add(() => B.wp.clone().addScaledVector(B.n, 1.1), .9, B); }); }, 0);
