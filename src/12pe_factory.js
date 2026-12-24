// ================================================================ THE NAUGHTY TOY FACTORY (Dec 24, the look area's number 5). It takes the hive box's place wherever a walker hive stands
// (05d_hive hiveWalkerMake, HWB): that part keeps the walls, the door's clock, the core's health, the loot and the false bottom; the old meshes are only hidden, and still give the rubble
// when it blows. This part puts pieces/enemies_big/toy_factory on it, moves its door, bulbs and boiler with the hive's, and lets it smoke. If the piece fails to load the old box stays.
const TOYF = { far: 34, gone: 95, n: 0, stack: .55, roof: 4.45, smokeR: 70 };
const _facA = new THREE.Vector3(), _facB = new THREE.Vector3();
/* the piece's smoke in the game's own puffs: from its space to the world */
function facPuff(S) { return (p, v, hex, w) => { if (S.c.distanceTo(player.pos) > TOYF.smokeR || selecting) return; _facA.set(...p).applyAxisAngle(_hY, S.face).add(S.c); _facB.set(...v); puff(_facA, _facB, rand(2.2, 3), w * 1.2, w * 4.4, hex === 0x4a4560 ? 0xc4bce0 : hex, 0x5c5684, false, 1, .5, .5); }; }
async function facDress(S) { if (S.fac || S.facBusy || S.style !== 'walker') return; S.facBusy = true;
  try { const X = await PCS.make('big-toy-factory', { puff: facPuff(S) }); if (S.facGone || !S.bg) { X.dispose(); return; } S.fac = X; S.bg.add(X.root); TOYF.n++;
    /* the rubble's colours (hiveShatter reads shC), then the old look is put away: only what the piece does not draw stays */
    for (const m of S.doors) m.userData.shC = 0x6a4a40; S.roof.children.forEach((m, i) => { m.userData.shC = i ? 0xa8aee0 : 0x7c3a26; });
    const keep = new Set(); X.root.traverse(o => keep.add(o)); S.bg.traverse(o => { if (o.isMesh && !keep.has(o)) o.layers.disableAll(); });
    if (S.plinth && S.plinth.neon) S.plinth.neon.visible = false;   /* the pink rim of its mound: snow is enough */
    /* the big chimney can be stood against, the roof carries him over the teeth */
    if (!S.blown) { const [x, y, z] = [-1.52, 7.2, -1.35], q = _facA.set(x, 0, z).applyAxisAngle(_hY, S.face).add(S.c), b = { min: new THREE.Vector3(q.x - TOYF.stack, S.c.y + HWB.h, q.z - TOYF.stack), max: new THREE.Vector3(q.x + TOYF.stack, S.c.y + y, q.z + TOYF.stack), surf: 'metal' }; STATIC.push(b); S.cols.unshift(b); S.facCol = b; S.cols[S.cols.length - 1].max.y = S.c.y + TOYF.roof; }
    else X.api.breakUp(true);
  } catch (e) { pcErr('factory', e); } S.facBusy = false; }
function facBlow(S) { const X = S.fac; if (!X || X.api.state === 'BREAK') return; const c = S.c, i = STATIC.indexOf(S.facCol); if (i >= 0) STATIC.splice(i, 1);
  /* the chimney comes down in drums */
  if (typeof chunkSpawn === 'function' && S.facCol) for (let k = 0; k < 3; k++) { const b = S.facCol, y = b.min.y + k * 1.2; chunkSpawn(new THREE.Vector3(b.min.x, y, b.min.z), new THREE.Vector3(b.max.x, y + 1.1, b.max.z), k === 1 ? 0xb3202e : 0x6a4a40, new THREE.Vector3(rand(-4, 4), rand(3, 6), rand(-4, 4)), 4, .85); }
  for (let q = 0; q < 14; q++) spawnDebris(c.x + rand(-2, 2), c.y + rand(1, 4), c.z + rand(-2, 2), rand(-6, 6), rand(4, 9), rand(-6, 6), [0x7c3a26, 0xb3202e, 0xc08a3a, 0xdfe6ff][q % 4], rand(.15, .4), rand(3, 6), 10); X.api.breakUp(); }
setTimeout(() => {
  hiveWalkerMake = (f => function (S) { const r = f.apply(this, arguments); facDress(S); return r; })(hiveWalkerMake); for (const S of HIVE.live) facDress(S);
  walkerWreck = (f => function (S, quiet) { const r = f.apply(this, arguments); try { if (S.fac) { if (quiet) S.fac.api.breakUp(true); else facBlow(S); } } catch (e) { pcErr('factory wreck', e); } return r; })(walkerWreck);
  walkerTick = (f => function (S, dt) { const r = f.apply(this, arguments), X = S.fac; if (!X) return r;
    try { const d = S.c.distanceTo(player.pos), A = X.api, on = d < TOYF.gone; X.root.visible = on; if (!on) return r; A.far(d > TOYF.far); S.facT = (S.facT || 0) + dt; if (d > TOYF.far && S.facT < .06) return r;
      A.set({ door: S.door, lamps: S.wst === 'open' ? 1 : S.wst === 'tell' && (S.wt * 8) % 1 < .5 ? 1 : 0, flash: S.coreFlash > 0 ? 1 : 0, jolt: S.gemJolt || 0, busy: S.wst === 'shut' ? .3 : 1 }); A.tick(Math.min(.1, S.facT)); S.facT = 0; } catch (e) { pcErr('factory tick', e); } return r; })(walkerTick);
  hiveChunkUnload = (f => function (ch) { const S = ch.hive; if (S) { S.facGone = true; if (S.fac) { const X = S.fac; S.fac = null; X.root.removeFromParent(); X.dispose(); } } return f.apply(this, arguments); })(hiveChunkUnload);
  if (window.JAX) window.JAX.factory = { TOYF, dress: facDress }; }, 0);
