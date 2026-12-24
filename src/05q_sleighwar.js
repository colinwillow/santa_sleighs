// ================================================================ THE WAR SLEIGH IN THE GAME (the big push, Dec 24): the body from pieces/vehicles/warsleigh takes the place of lane D's sleigh.glb.
//   * the FLIGHT is 05q_sleigh, untouched: sticks, speeds, collision probes, camera, guns, bombs, autopilot, call, deck. This part only swaps the body and feeds its moves from what the flight does.
//   * on the ground it stands on its runners; leaving it, the boosters swing out, the wings fold open, the runners fold away. The pods follow the flight's own joints (.podL / .podR), as the old model's did.
//   * flat out, stick forward = the RAM: the horns go down, and what he runs into is hurt (hurtGolem). The speed is the same as ever.
//   * the belly doors open for every drop; the tail gun turns to where he aims (it fires in SLEIGH GUNS: TURRET); on autopilot the bench folds away, so there is room to stand.
//   * his health shows on it: a booster goes, then the presents. Only looks: it flies the same. It is mended when he has his health back, or gets on again. A crash leaves a wreck until the next one is parked.
//   * co-op: every other player's sleigh is a second body, driven from the pose that is already streamed (sl). No new message.
// Tunables: WARSL. Perf BIKE: WAR SLEIGH ON / OFF (santa.warsleigh), live. OFF or a failed load = the old sleigh.
const WARSL = { on: (() => { try { return localStorage.getItem('santa.warsleigh') !== '0'; } catch (e) { return true; } })(), id: 'vehicle-warsleigh', err: '', busy: 0, X: null, H: null, peers: new Set(),
  cy: 1.41, up: 1.7, down: 1.15, ram: { v: .8, r: 1.5, dmg: 3, push: 14, cd: .7 }, lose: [.55, .28], mend: .75, xr: 2.4, xp: null, last: null, rams: 0 };
const _wsA = new THREE.Vector3(), _wsB = new THREE.Vector3();
function wsHost() { return { alt: 0, vy: 0, yaw: 0, roll: 0, pitch: 0, floor: 0, vel: new THREE.Vector3(), podL: 0, podR: 0, k: 0 }; }
async function wsMake() { const H = wsHost(), X = await PCS.make(WARSL.id, { host: H, quality: 'HIGH' }); X.H = H; X.root.traverse(o => { if (o.isMesh && o.name !== 'ink') { o.userData.shKeep = 1; } });
  X.root.position.set(0, -WARSL.cy, 0); const g = new THREE.Group(); g.add(X.root); X.api.tick(0); try { await Promise.race([renderer.compileAsync(g, camera, scene), new Promise(r => setTimeout(r, 4000))]); } catch (e) {} scene.add(X.api.fx); return X; }
function wsLoad() { if (WARSL.busy || WARSL.X) return; WARSL.busy = 1;
  wsMake().then(X => { WARSL.busy = 0; if (!WARSL.on) { X.dispose(); return; } wsIn(X); })
    .catch(e => { WARSL.busy = 0; WARSL.on = false; WARSL.err = String(e && e.message || e); console.warn('[war sleigh] load', e); jvGlb(); }); }
/* the same steps as jvGlbIn: hide the simple one, hang the new one under the root, move the seat, the hands, the guns */
function wsIn(X) { const J = JETV, R = J.root, A = X.api.anchors; if (J.glbM) { R.remove(J.glbM); J.glbM = null; } J.jt.bL = J.jt.bR = J.jt.sack = null; J.glbLoad = 0;
  const keep = o => { for (let p = o; p && p !== R; p = p.parent) if (p.userData.slKeep) return p.userData.slKeep !== 'tur'; return false; };
  R.traverse(o => { if (o.isMesh && !keep(o)) o.visible = false; });
  for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1, arm = J.jt['arm' + s], pod = J.jt['pod' + s], f = pod.userData.flame, r = SLGM.mouth / .85; pod.add(f); f.position.set(0, 0, -.33); f.rotation.set(0, 0, 0); f.userData.len = r * 7; pod.visible = false; arm.position.set((1.46 - .82) * q, 1.14 - WARSL.cy, -1.3); }
  R.add(X.root); X.root.position.set(0, -WARSL.cy, 0); WARSL.X = J.war = X;
  J.seat = A.seat_santa; J.gripL = A.reins_L; J.gripR = A.reins_R; J.pegL = A.peg_L; J.pegR = A.peg_R; J.drop = A.drop; J.deck = A.deck; jvDeckSet(new THREE.Vector3(0, WARSL.cy, 0), A.deck);
  for (const o of R.children) { const k = o.userData.slKeep; if (!k) continue; const s = k.endsWith('-1') ? -1 : 1; if (k.startsWith('gun')) o.position.set(.54 * s, -.02, 1.95); else if (k.startsWith('sj')) o.position.set(.95 * s, -.3, 1.55); else if (k === 'tur') o.position.set(0, .95, -2.32); }
  WARSL.gunY = 0; WARSL.last = null; J.glb = true; if (!J.ride) { const sp = J.home && jvSpot(J.home, 0, 40); if (sp) J.home = sp; jvPark(false); } }
function wsOut() { const J = JETV, X = WARSL.X; if (!X) return; wsXray(false); WARSL.X = J.war = null; X.root.removeFromParent(); X.dispose(); for (const s of ['L', 'R']) J.jt['pod' + s].visible = true; J.glb = false; J.glbLoad = 0; }
/* what the flight does, told to the body. J: { pos, vel, yaw, bank, pitch, ... } of ours or of a peer */
function wsFeed(X, dt, o) { const H = X.H, A = X.api, I = A.input; H.floor = o.floor; H.alt = Math.max(0, o.y - jvRest() - o.floor); H.vy = o.vy; H.yaw = o.yaw; H.roll = -o.bank; H.pitch = -o.pitch; H.vel.set(o.vx, 0, o.vz); H.podL = o.podL; H.podR = o.podR; H.k = o.k;
  if (H.alt < .04) { H.alt = 0; if (I.air && o.vy <= .3) A.drive({ air: 0 }); } else if (!I.air && (H.alt > WARSL.up || (o.fly && o.vy > .8))) A.drive({ air: 1 }); else if (I.air && H.alt < WARSL.down && o.vy < -.4) A.drive({ air: 0 });
  const e = 1 - Math.exp(-6 * dt); for (const k of ['thr', 'turn', 'climb', 'boost']) I[k] += (o[k] - I[k]) * e; A.tick(Math.min(.05, dt)); }
function wsJoints(dt) { const J = JETV, X = WARSL.X, A = X.api, P = player, I = J.inp, pil = J.ride && !flipMountActive(), fwd = clamp(J.vf / JV.vF, -1, 1); jvOrient(); X.api.fx.visible = true;
  const ram = pil && fwd > WARSL.ram.v && I.my > .6; J.noDeck = 1; const fl = floorBelow(J.pos.x, J.pos.z, J.pos.y + 1);
  wsFeed(X, dt, { y: J.pos.y, floor: fl, vy: J.vel.y, vx: J.vel.x, vz: J.vel.z, yaw: J.yaw, bank: J.bank, pitch: J.pitch, podL: J.jt.podL.rotation.x * SLGM.tilt, podR: J.jt.podR.rotation.x * SLGM.tilt, k: J.thr, fly: J.state === 'fly',
    thr: fwd, turn: clamp(-J.yr / JV.turn - J.vl / JV.vS * .4, -1, 1), climb: clamp(J.vel.y / JV.up, -1, 1), boost: ram ? 1 : 0 });
  A.stand(J.auto === 1 || (!J.ride && jvOnDeck(P)) ? 1 : 0); A.board(J.near && !J.ride && J.state === 'park' ? (_wsA.copy(P.pos).sub(J.pos).dot(J.left) > 0 ? 'L' : 'R') : null);
  /* the tail gun: turned to the aim; over the presents and Santa it never points lower than level */
  let y = Math.sin((J.t || 0) * .5) * .4, p = 0; if (pil && J.retP) { _wsA.copy(J.retP); J.root.worldToLocal(_wsA); _wsA.y -= 1.03; _wsA.z += 2.32; y = Math.atan2(-_wsA.x, -_wsA.z); p = clamp(Math.atan2(_wsA.y, Math.hypot(_wsA.x, _wsA.z)), Math.abs(Math.sin(y * .5)) > .5 ? .02 : -.7, .9); }
  WARSL.gunY += Math.atan2(Math.sin(y - WARSL.gunY), Math.cos(y - WARSL.gunY)); A.aimTail(WARSL.gunY, p); if (JV.guns === 2 && pil && I.fire) A.shoot(.12);
  wsXray(J.ride); wsHurt(P); if (ram) wsRam(dt); }
/* his x-ray twin (seen through walls): while he rides, his own presents and wicker (within 2.4 m of him) are no cover; walls still are */
function wsXray(on) { if (on && WARSL.xp == null && XRAY.pull.value) { WARSL.xp = XRAY.pull.value; XRAY.pull.value = WARSL.xr; } else if (!on && WARSL.xp != null) { XRAY.pull.value = WARSL.xp; WARSL.xp = null; } }
/* his health, seen on the sleigh */
function wsHurt(P) { const J = JETV, A = WARSL.X.api, mx = HP.max || 1, f = clamp((P.hp ?? mx) / mx, 0, 1), l = WARSL.last; WARSL.last = f; if (l == null) return;
  if (J.ride && f < l - .001) { const s = Math.random() < .5 ? 1 : -1; A.jolt(s, Math.random() - .5, 1.6); if (f < WARSL.lose[0] && l >= WARSL.lose[0]) A.lose(s > 0 ? 'L' : 'R'); if (f < WARSL.lose[1] && l >= WARSL.lose[1]) A.spill(); }
  if (f > WARSL.mend && l <= WARSL.mend && !A.whole()) wsMend(); }
function wsMend() { const A = WARSL.X.api, a = A.input.air; A.reset(a); A.fx.visible = true; }
/* the horns: whoever stands in front of them */
function wsRam(dt) { const J = JETV, R = WARSL.ram, now = J.t || 0, n = _wsB.copy(J.pos).addScaledVector(J.fwd, 2.7); n.y += .4;
  for (const G of golems.slice()) { if (!G.alive || (G.wsT || -9) > now - R.cd) continue; const c = _wsA.copy(G.pos); c.y += G.cy || 1; const d = c.distanceTo(n); if (d > R.r + (G.r || .6)) continue; G.wsT = now; WARSL.rams++;
    try { hurtGolem(G, R.dmg, J.fwd.clone().multiplyScalar(R.push).setY(5), c.clone()); } catch (e) { console.warn('ram', e); } WARSL.X.api.jolt(0, -1, 1.4); try { sfxSet('clang', .5, .6, .75, n.clone()); } catch (e) {} } }
/* ---- the old functions, asked first whether the war sleigh is in */
jvGlb = (f => function () { if (WARSL.on) return wsLoad(); return f.apply(this, arguments); })(jvGlb);
jvGlbJoints = (f => function () { if (!WARSL.X) return f.apply(this, arguments); try { wsJoints(WARSL.dt || 0); } catch (e) { if (!WARSL.err) { WARSL.err = String(e); console.warn('[war sleigh]', e); } } })(jvGlbJoints);
jetPost0 = (f => function (cam, P, dt) { WARSL.dt = dt; wsPlace(); const r = f.apply(this, arguments), X = WARSL.X; if (X && JETV.state === 'dead' && X.api.state.dead) { X.api.tick(Math.min(.05, dt)); } if (X) X.api.fx.visible = X.root.visible && (JETV.state === 'dead' || JETV.root.visible); return r; })(jetPost0);
jvBombDrop = (f => function () { const r = f.apply(this, arguments); if (r && WARSL.X) WARSL.X.api.drop(); return r; })(jvBombDrop);
jvBoard = (f => function () { if (WARSL.X && !JETV.ride && !WARSL.X.api.whole()) wsMend(); return f.apply(this, arguments); })(jvBoard);
/* the crash: the body stays in the world as a wreck, on the ground below */
jvCrash = (f => function () { const J = JETV, was = J.state, X = WARSL.X, vy = J.vel.y, r = f.apply(this, arguments); if (X && was !== 'dead' && J.state === 'dead') { const fl = floorBelow(J.pos.x, J.pos.z, J.pos.y + 1); X.H.floor = fl; X.H.vy = clamp(vy, -8, 0); X.H.yaw = J.yaw; X.H.vel.copy(J.vel).multiplyScalar(.3); scene.add(X.root); X.root.position.set(J.pos.x, fl, J.pos.z); X.root.rotation.set(0, J.yaw, 0); X.root.updateMatrixWorld(true); X.api.wreck(Math.max(0, J.pos.y - jvRest() - fl)); } return r; })(jvCrash);
jvPark = (f => function () { const X = WARSL.X, J = JETV; if (X && X.root.parent !== J.root) { J.root.add(X.root); X.root.position.set(0, -WARSL.cy, 0); X.root.rotation.set(0, 0, 0); } const r = f.apply(this, arguments); if (X) { X.H.alt = 0; X.H.vy = 0; X.api.reset(0); WARSL.last = null; } return r; })(jvPark);
/* ---- the other players' sleighs */
slnMake = (f => function () { if (!WARSL.X) return f.apply(this, arguments); const C = { root: new THREE.Group(), glb: true, flames: [], p: new THREE.Vector3(), first: true, war: 1, X: null, y0: null }; C.root.name = 'sleighPeer'; scene.add(C.root); WARSL.peers.add(C);
  wsMake().then(X => { if (!WARSL.peers.has(C)) { X.dispose(); return; } C.X = X; C.root.add(X.root); X.root.position.set(0, -WARSL.cy, 0); }).catch(e => console.warn('[war sleigh] peer', e)); return C; })(slnMake);
slnIn = (f => function (P, v, dt) { const r = f.apply(this, arguments), id = String(P.id != null ? P.id : P.pid != null ? P.pid : P), C = SLNET.clones.get(id); if (!C || !C.war || !C.X) return r; C.X.api.fx.visible = !!v; if (!v) return r;
  const p = C.root.position, q = C.q0 || (C.q0 = p.clone()), h = Math.max(dt, 1e-3), vx = (p.x - q.x) / h, vy = (p.y - q.y) / h, vz = (p.z - q.z) / h; q.copy(p); const yr = C.y0 == null ? 0 : Math.atan2(Math.sin(v.y - C.y0), Math.cos(v.y - C.y0)) * 10; C.y0 = C.y0 == null ? v.y : C.y0 + Math.atan2(Math.sin(v.y - C.y0), Math.cos(v.y - C.y0)) * (1 - Math.exp(-10 * dt));
  const fw = clamp((vx * Math.sin(v.y) + vz * Math.cos(v.y)) / JV.vF, -1, 1), pd = v.j && v.j.length === 7 ? v.j : [-1, -1]; JETV.noDeck = 1; const fl = floorBelow(p.x, p.z, p.y + 1); JETV.noDeck = 0; C.root.updateMatrixWorld(true);
  wsFeed(C.X, dt, { y: p.y, floor: fl, vy, vx, vz, yaw: v.y, bank: v.b, pitch: v.pi, podL: pd[0] * SLGM.tilt, podR: pd[1] * SLGM.tilt, k: v.t || 0, fly: !!(v.r || v.a), thr: fw, turn: clamp(-yr / JV.turn, -1, 1), climb: clamp(vy / JV.up, -1, 1), boost: v.r && fw > WARSL.ram.v ? 1 : 0 }); return r; })(slnIn);
slnSweep = (f => function () { const r = f.apply(this, arguments); if (WARSL.peers.size) { const live = new Set(SLNET.clones.values()); for (const C of WARSL.peers) if (!live.has(C)) { WARSL.peers.delete(C); if (C.X) C.X.dispose(); scene.remove(C.root); } } return r; })(slnSweep);
/* the switch, live */
function wsSet(on) { WARSL.on = !!on; WARSL.err = ''; try { localStorage.setItem('santa.warsleigh', on ? '1' : '0'); } catch (e) {} const J = JETV; if (!J.root) return; if (J.ride) jvEject(player, false); if (J.state === 'dead') jvPark(false); if (on) { if (!WARSL.X) wsLoad(); } else { wsOut(); jvGlb(); } }
/* WHERE IT WAITS at the start of a run: the search began due north of him, which was BEHIND the camera (an upright phone started inside the presents). Now ahead of
   him and to the right of the view. Asked while the loading curtain is up and 6 frames on (he is turned round as it lifts), never later, never in co-op (jvNetAng spreads those) */
function wsPlace() { const J = JETV, P = player; if (!WARSL.on || J.ride || J.state !== 'park' || !J.root || (typeof NET !== 'undefined' && NET.on)) return; const up = typeof WARMUP !== 'undefined' && WARMUP.hold; if (selecting) return; if (up) WARSL.fr = 6; else if (!(WARSL.fr > 0)) return; else WARSL.fr--;
  const a = camYaw - .5, q = WARSL.at; if (q && Math.abs(Math.sin((a - q.a) / 2)) < .1 && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 1) return;
  WARSL.at = { a, x: P.pos.x, z: P.pos.z }; const s = jvSpot(P.pos, 9, 60, a); if (s) { J.home = s; jvPark(false); } }
setTimeout(() => { if (window.JAX) window.JAX.war = { WARSL, view: () => [camYaw, camera.position.toArray(), camera.getWorldDirection(new THREE.Vector3()).toArray(), player.pos.toArray(), player.yaw].map(v => JSON.stringify(v)).join(' '), set: wsSet, crash: () => jvCrash('test'), hp: f => { player.hp = Math.max(1, Math.round(HP.max * f)); return player.hp; }, golems, floorBelow, peer: (P, v, dt) => slnIn(P, v, dt) }; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'WAR SLEIGH (ram, wings, tail gun; off = the old sleigh): ' + (WARSL.on ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wsSet(!WARSL.on); l(); }); perfRow('BIKE', b); }, 0);
