// ================================================================ THE BAUBLE BNEST (Dec 24, the look area's number 6). It takes the floating nest's place (05d_hive hiveFlyerMake, HFB): that part
// keeps the drifting, the health, the hatching, the boxes one can land on, the grenade through the open top, the fall and the loot. The four thrusters are four balloons now: same count, same
// health, only higher (over the shell) and rounder. The old meshes are hidden. If the piece fails to load the old nest stays.
const BNEST = { far: 40, gone: 170, hr: 1.25, n: 0, smokeR: 80, cloth: [0xb3202e, 0x1f5a40, 0xf0d8b0, 0xc08a3a] };
async function nestDress(S) { if (S.nest || S.nestBusy || S.style !== 'flyerbase') return; S.nestBusy = true;
  try { const X = await PCS.make('big-bauble-nest', { puff: () => {} }), M = (await PCS.mod('big-bauble-nest')).M; if (S.nestGone || !S.fg) { X.dispose(); return; }
    S.fg.traverse(o => { if (o.isMesh && o !== S.gem && o !== S.gemShell) o.layers.disableAll(); }); S.nest = X; S.fg.add(X.root); BNEST.n++;
    S.thr.forEach((T, t) => { const p = M.balAt(t); T.g.position.set(...p); T.y0 = p[1]; T.hr = BNEST.hr; T.fy = 1.7; if (!T.alive) X.api.pop(t, true); }); if (S.blown) X.api.wreck();
  } catch (e) { pcErr('nest', e); } S.nestBusy = false; }
/* a balloon bursts: strips of cloth */
function nestRags(p, n, k = 1) { for (let q = 0; q < n; q++) { spawnDebris(p.x + rand(-.7, .7), p.y + rand(-.7, .7), p.z + rand(-.7, .7), rand(-5, 5) * k, rand(0, 6) * k, rand(-5, 5) * k, BNEST.cloth[q % 4], rand(.15, .4), rand(2.5, 5), 6); } }
setTimeout(() => {
  hiveFlyerMake = (f => function (S) { const r = f.apply(this, arguments); nestDress(S); return r; })(hiveFlyerMake); for (const S of HIVE.live) nestDress(S);
  thrDead = (f => function (T, quiet) { const r = f.apply(this, arguments); try { const X = T.S.nest; if (X) { X.api.pop(T.t, true); if (!quiet) nestRags(T.g.getWorldPosition(new THREE.Vector3()), 16); } } catch (e) { pcErr('nest pop', e); } return r; })(thrDead);
  fbWreck = (f => function (S, top, quiet) { const r = f.apply(this, arguments); try { if (S.nest) { S.nest.api.wreck(); if (!quiet) { const p = S.wreckP; nestRags(p, 14, 1.4);
    /* pieces of the shell, red as an ornament */
    if (typeof chunkSpawn === 'function') for (let k = 0; k < 4; k++) { const a = k * 1.57 + .5, x = p.x + Math.sin(a) * 1.8, z = p.z + Math.cos(a) * 1.8; chunkSpawn(new THREE.Vector3(x - .45, p.y, z - .45), new THREE.Vector3(x + .45, p.y + .7, z + .45), k % 2 ? 0xb3202e : 0xd8a04a, new THREE.Vector3(Math.sin(a) * 5, rand(4, 7), Math.cos(a) * 5), 4, .85); } } } } catch (e) { pcErr('nest wreck', e); } return r; })(fbWreck);
  fbTick = (f => function (S, dt) { const r = f.apply(this, arguments), X = S.nest; if (!X) return r;
    try { const d = S.fg.position.distanceTo(player.pos), A = X.api, on = d < BNEST.gone; X.root.visible = on; if (!on) return r; A.far(d > BNEST.far); S.nestT = (S.nestT || 0) + dt; if (d > BNEST.far && S.nestT < .05) return r;
      if (!S.blown) A.set({ hatch: S.falling ? 0 : clamp(S.iris[0].rotation.x / 1.2, 0, 1), hp: S.thr.map(T => T.alive ? Math.max(.05, T.hp / HFB.hp) : 0), flash: S.thr.map(T => T.alive && T.flashT > .1) }); A.tick(Math.min(.1, S.nestT)); S.nestT = 0; } catch (e) { pcErr('nest tick', e); } return r; })(fbTick);
  hiveChunkUnload = (f => function (ch) { const S = ch.hive; if (S) { S.nestGone = true; if (S.nest) { const X = S.nest; S.nest = null; X.root.removeFromParent(); X.dispose(); } } return f.apply(this, arguments); })(hiveChunkUnload);
  if (window.JAX) window.JAX.nest = { BNEST, dress: nestDress }; }, 0);
