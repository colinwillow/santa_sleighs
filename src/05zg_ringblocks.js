/* (SANTA b114) restored whole from Cyanide (cut in b103): RING PLATFORM: BLOCKS is his default -- the arrival platform as world blocks. */
// ---------------------------------------------------------------- THE RING PLATFORM IN BLOCKS (Colin: "it just doesn't really fit the style because it's not made out
// of the blocks ... make it out of the blocks, and that way it can be shot and exploded and then it regenerates ... the two animated parts ... hopefully they
// can still animate"). The ROBITS arrival piece (03d: models/environment/platform_02.glb, skinned, 6 joints, clip 'level_move', floating over the hub dais)
// stays the DRIVER -- its bones animate, its CPU skin still feeds the walkable heightfield that carries her -- but it is no longer drawn:
//   * VOXELISED once (at its current pose) into the game's own BLOCK cells (01 cellGeo + cellMat: the bevelled, grained world block) on an RBK.vb grid over its
//     surface; each block bound RIGIDLY to the bone that drives most of its triangle (its offset frozen in that bone's frame), so the parts keep their motion.
//   * A FLYING CHRISTMAS WREATH (Dec 24; it was black with cyan / pink edges): the deck (up-facing) snow, the sides + undersides fir with red berries, on the rims
//     warm lamps (a second instanced mesh, self-lit).
//   * DESTRUCTIBLE: a shot (03b warpHit) knocks out the block it hits (+ a neighbour or two), an explosion (03 explode) clears a radius: each lost block throws
//     a debris chunk of its colour and leaves a HOLE in the walk surface (the heightfield cell under it opens). REGENERATES: left alone RBK.delay s, the missing
//     blocks grow back into their slots, lowest first (a scale-in pop), on whatever part they belong to -- wherever it has moved to.
// Cost: 2 draws (blocks, trims), instanced; no texture. Perf LOOK: RING PLATFORM: BLOCKS (default) / OLD (santa.ringBlocks, live).
const RBK = { on: (() => { try { return localStorage.getItem('santa.ringBlocks') !== 'OLD'; } catch (e) { return true; } })(), vb: .75, delay: 6, rate: 26, A: null, B: [], mesh: null, trim: null, last: -99, t: 0, lost: 0, tris: 0, draws: 0,
  lamps: .4, berry: .07, dark: 3.4, look: { lamp: 0xffa848, snow: [0xc4cdea, 0xb2bde0], berry: 0xc8281e, fir: [0x2f7a48, 0x276a3c, 0x3a8a52] } };
const _rgbM = new THREE.Matrix4(), _rgbM2 = new THREE.Matrix4(), _rgbV = new THREE.Vector3(), _rgbC = new THREE.Color(), _rgbQ = new THREE.Quaternion(), _rgbS = new THREE.Vector3();
function rbkDrop() { for (const m of [RBK.mesh, RBK.trim]) if (m) { scene.remove(m); m.dispose(); } RBK.mesh = RBK.trim = null; RBK.B = []; RBK.A = null; }
function rbkBuild(A) { rbkDrop(); RBK.A = A; const sm = A.sm, W = A.W, I = A.idx, vb = RBK.vb, SI = sm.geometry.attributes.skinIndex, SW = sm.geometry.attributes.skinWeight, bones = sm.skeleton ? sm.skeleton.bones : [];
  sm.updateMatrixWorld(true); for (const b of bones) b.updateMatrixWorld(true);
  const dom = i => { if (!SI) return -1; let bi = -1, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } return bi; };
  /* the voxels: every triangle sampled at < vb/2; a voxel = (its key, its dominant bone, how up-facing its triangles are) */
  const V = new Map(), key = (i, j, k) => i + ',' + j + ',' + k;
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = W[a], ay = W[a + 1], az = W[a + 2], ux = W[b] - ax, uy = W[b + 1] - ay, uz = W[b + 2] - az, vx = W[c] - ax, vy = W[c + 1] - ay, vz = W[c + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1, up = ny / nl, L = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)), st = Math.max(1, Math.ceil(L / (vb * .45))), bn = dom(I[t]);
    for (let p = 0; p <= st; p++) for (let q = 0; q <= st - p; q++) { const s = p / st, r = q / st, x = ax + ux * s + vx * r, y = ay + uy * s + vy * r, z = az + uz * s + vz * r, i = Math.floor(x / vb), j = Math.floor(y / vb), k = Math.floor(z / vb), K = key(i, j, k);
      let e = V.get(K); if (!e) V.set(K, e = { i, j, k, bn, up: 0, n: 0 }); e.up += up; e.n++; } }
  const has = (i, j, k) => V.has(key(i, j, k));
  for (const e of V.values()) { e.up /= e.n; let open = 0; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) if (!has(e.i + a, e.j + b, e.k + c) && !has(e.i + a, e.j + 1, e.k + c) && !has(e.i + a, e.j - 1, e.k + c)) open++; e.rim = open >= 2 && e.up > .3; }
  /* each block: its world centre now, frozen in its bone's frame (off = inverse(bone world now) x T(centre)) */
  const sc = vb / CELL, inv = bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert()), rng = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (const e of V.values()) { const c = new THREE.Vector3((e.i + .5) * vb, (e.j + .5) * vb, (e.k + .5) * vb), bi = e.bn >= 0 && inv[e.bn] ? e.bn : -1;
    const off = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeScale(sc, sc, sc)); if (bi >= 0) off.premultiply(inv[bi]);
    const deck = e.up > .55, v = rng(), lamp = e.rim && v < RBK.lamps, col = lamp ? RBK.look.lamp : e.rim || deck ? RBK.look.snow[v < .3 ? 1 : 0] : v < RBK.berry ? RBK.look.berry : RBK.look.fir[Math.floor(v * 97) % 3];
    RBK.B.push({ bi, off, c0: c, col, rim: lamp, up: e.up, j: e.j, alive: true, grow: 1, idx: -1, w: new THREE.Vector3() }); }
  /* the meshes: deck + sides in the world block (01 cellGeo / cellMat), the rims self-lit */
  const nb = RBK.B.filter(b => !b.rim).length, nt = RBK.B.length - nb;
  RBK.mesh = new THREE.InstancedMesh(cellGeo, cellMat, Math.max(1, nb)); RBK.trim = new THREE.InstancedMesh(cellGeo, new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), Math.max(1, nt));
  let a = 0, b2 = 0; for (const b of RBK.B) { if (b.rim) { b.m = RBK.trim; b.idx = b2++; RBK.trim.setColorAt(b.idx, _rgbC.setHex(b.col).multiplyScalar(1.5)); } else { b.m = RBK.mesh; b.idx = a++; RBK.mesh.setColorAt(b.idx, _rgbC.setHex(b.col).multiplyScalar(RBK.look.snow.includes(b.col) ? 1 : RBK.dark)); } }
  for (const m of [RBK.mesh, RBK.trim]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; scene.add(m); }
  RBK.tris = RBK.B.length * (cellGeo.index ? cellGeo.index.count : cellGeo.attributes.position.count) / 3; RBK.draws = 2; RBK.sig = NaN; rbkPose(); rbkShow(); }
function rbkBones() { const A = RBK.A; return A && A.sm.skeleton ? A.sm.skeleton.bones : []; }
/* every block posed from its bone each frame (its grow scale for the regrow pop) */
function rbkPose() { const bones = rbkBones(); let sig = RBK.lost * 7.31; for (const b of RBK.B) if (b.grow < 1) sig += b.grow; for (let i = 0; i < bones.length; i++) { const e = bones[i].matrixWorld.elements; sig += (e[12] + e[13] * 1.7 + e[14] * 2.3 + e[0] + e[5] * 1.3 + e[10] * 1.9 + e[1] * 3.1 + e[8] * 2.9) * (1 + i * .013); }
  if (sig === RBK.sig) return; RBK.sig = sig; /* (idle uploads) nothing moved: no re-pose, no 1848-instance upload */
  for (const b of RBK.B) { if (b.bi >= 0) _rgbM.multiplyMatrices(bones[b.bi].matrixWorld, b.off); else _rgbM.copy(b.off);
    b.w.setFromMatrixPosition(_rgbM); const g = b.alive ? b.grow : 0; if (g < 1) { _rgbM.decompose(_rgbV, _rgbQ, _rgbS); _rgbS.multiplyScalar(Math.max(1e-4, g)); _rgbM.compose(_rgbV, _rgbQ, _rgbS); } b.m.setMatrixAt(b.idx, _rgbM); }
  RBK.mesh.instanceMatrix.needsUpdate = true; RBK.trim.instanceMatrix.needsUpdate = true; }
function rbkShow() { const A = ARR.cur; if (!A) return; const on = RBK.on && RBK.A === A; if (on) { A.fill.visible = A.wire.visible = A.body.visible = A.edge.visible = false; } if (RBK.mesh) RBK.mesh.visible = RBK.trim.visible = on; }
/* knock a block out: a debris chunk of its colour flies, its walk cell opens */
function rbkKill(b, from, k = 1) { if (!b.alive) return; b.alive = false; b.grow = 0; RBK.lost++; RBK.last = RBK.t; const d = _rgbV.subVectors(b.w, from).normalize().multiplyScalar(3 + 4 * k);
  try { spawnDebris(b.w.x, b.w.y, b.w.z, d.x + rand(-1, 1), d.y + rand(1, 3), d.z + rand(-1, 1), b.col, RBK.vb * .8, rand(3, 5), 6); } catch (e) {} }
function rbkHit(p, R, k) { if (!RBK.on || !RBK.A || !RBK.B.length) return 0; let n = 0; const R2 = R * R;
  for (const b of RBK.B) { if (!b.alive) continue; if (b.w.distanceToSquared(p) < R2) { rbkKill(b, p, k); n++; } } return n; }
/* the shot that lands on it: the block it hit (+ a neighbour or two) */
function rbkShot(p) { if (!RBK.on || !RBK.A) return; let best = null, bd = (RBK.vb * 1.1) ** 2; for (const b of RBK.B) { if (!b.alive) continue; const d = b.w.distanceToSquared(p); if (d < bd) { bd = d; best = b; } }
  if (!best) return; rbkKill(best, p.clone().add(new THREE.Vector3(0, 1, 0)), .5); let extra = Math.random() < .5 ? 1 : 2;
  for (const b of RBK.B) { if (!extra) break; if (b.alive && b.w.distanceToSquared(best.w) < (RBK.vb * 1.05) ** 2) { rbkKill(b, p, .4); extra--; } } }
/* the walk surface: a lost deck block opens the heightfield cell(s) under it */
function rbkCarve() { const H = ARR.hf; if (!H || !RBK.on || !RBK.lost) return; const c = ARR.cell;
  for (const b of RBK.B) { if (b.alive || b.up < .3) continue; const i = Math.floor((b.w.x - H.x0) / c), k = Math.floor((b.w.z - H.z0) / c); if (i < 0 || k < 0 || i >= H.nx || k >= H.nz) continue; const q = k * H.nx + i; if (Math.abs(H.top[q] - b.w.y) < RBK.vb * 1.2) H.top[q] = -1e9; } }
function rbkTick(dt) { const A = typeof ARR !== 'undefined' ? ARR.cur : null; if (!A) { if (RBK.A) rbkDrop(); return; } if (RBK.A !== A) { if (!RBK.on) return; try { rbkBuild(A); } catch (e) { console.warn('ring blocks', e); RBK.A = A; return; } }
  if (!RBK.mesh) return; RBK.t += dt; rbkShow(); if (!RBK.on) return;
  /* the regrow: left alone RBK.delay s, the lost blocks come back lowest first, each popping in */
  if (RBK.lost && RBK.t - RBK.last > RBK.delay) { let k = Math.max(1, Math.round(RBK.rate * dt)); const L = RBK.B.filter(b => !b.alive).sort((a, b) => a.j - b.j); for (const b of L) { if (!k--) break; b.alive = true; b.grow = 0; RBK.lost--; } }
  for (const b of RBK.B) if (b.alive && b.grow < 1) b.grow = Math.min(1, b.grow + dt * 4);
  rbkPose(); }
// the hooks: draw state after 03d's look switch, the walk holes after its heightfield, the shots + blasts that hit it, the tick after the update
setTimeout(() => {
  if (typeof arrShow === 'function') arrShow = (f => function (A) { const r = f.apply(this, arguments); try { rbkShow(); } catch (e) {} return r; })(arrShow);
  if (typeof arrHF === 'function') arrHF = (f => function (A) { const r = f.apply(this, arguments); try { rbkCarve(); } catch (e) {} return r; })(arrHF);
  if (typeof warpHit === 'function') warpHit = (f => function (p) { const r = f.apply(this, arguments); try { if (p) rbkShot(p); } catch (e) {} return r; })(warpHit);
  if (typeof explode === 'function') explode = (f => function (p, R = 2.3, power = 1) { const r = f.apply(this, arguments); try { if (p) rbkHit(p, (R || 2.3) * .9, power || 1); } catch (e) {} return r; })(explode);
  if (window.JAX) window.JAX.ringBlocks = Object.assign(RBK, { boom: (x, y, z, R) => { try { explode(new THREE.Vector3(x, y, z), R || 2.6); } catch (e) { return 'err ' + e.message; } return RBK.lost; }, centre: () => { let n = 0; const c = new THREE.Vector3(); for (const b of RBK.B) { c.add(b.w); n++; } return n ? c.divideScalar(n).toArray().map(v => +v.toFixed(2)) : null; } });
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RING PLATFORM: ' + (RBK.on ? 'BLOCKS (the arrival ring as world blocks: shoot / blow it up, it regrows; ' + RBK.B.length + ' blocks)' : 'OLD (the ROBITS skinned mesh)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RBK.on = !RBK.on; try { localStorage.setItem('santa.ringBlocks', RBK.on ? 'BLOCKS' : 'OLD'); } catch (er) {} if (ARR.cur && !RBK.on) { if (typeof arrShow === 'function') arrShow(ARR.cur); } rbkShow(); l(); }); perfRow('LOOK', b); }, 0);
update = (up => function (dt) { const r = up.apply(this, arguments); try { rbkTick(Math.min(.1, dt || 0)); } catch (e) { if (!RBK.err) { RBK.err = 1; console.warn('ring blocks tick', e); } } return r; })(update);
