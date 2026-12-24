// ================================================================ THE CANDY CANE CHAINSAW (pieces/weapons_nice/sawcane; docs/areas/weapons_nice.md "In the game")
// It takes the SABER's place in his melee swing (09f / 09g: the swipe left / right and its katana clips): same moves, same hits, same lock, a longer reach and a harder bite. It is not a gun:
// it jumps out of his fist folded, telescopes in SAW.open s while he winds up, runs through the cut, folds again and is gone. Everything it touches throws sugar sparks and splinters.
// Switch: PLAYER & MOVES, CANDY CANE CHAINSAW (santa.nicesaw), default ON; OFF = the energy saber with its old numbers.
const SAW = { on: (() => { try { return localStorage.getItem('santa.nicesaw') !== '0'; } catch (e) { return true; } })(),
  row: { reach: 3.2, blade: 1.66, dmg: 1.4, tint: [0xfff1e4, 0xff2c40] }, dmg: 3, name: 'CHAINSAW', open: 2.7, close: 2, stay: { free: .85, busy: .32 }, chew: .045, arc: 3, snd: { drill: .3, rumble: .32, rate: 1.45 },
  twin: null, piece: null, live: false, t: 0, up: 0, old: null, loop: null, chewT: 0, last: null, n: { swings: 0, chews: 0 } };
const _swQ = new THREE.Quaternion(), _swM = new THREE.Matrix4(), _swX = new THREE.Vector3(), _swY = new THREE.Vector3(), _swZ = new THREE.Vector3(), _swT = new THREE.Vector3(), _swV = new THREE.Vector3(), _swP2 = new THREE.Vector3();
const sawOn = () => SAW.on && SAW.live && SAW.twin, sawSwing = () => (player.mel && player.mel.kat ? player.mel : player.mwp) || null;
/* one big thing in his hands at a time: the hip guns (09k, 09w) are put away while the saw swings, and unfold again after it */
/* which tool this swing is: 'saw', or the hammer / the flail (09zzb_bells) */
let sawTool = m => 'saw';
function sawBusy() { return !!(sawOn() && ARMS.root && sawSwing()); }
/* the numbers of the swing (09f MWPNS, 09g WMEL.table) and the saber's own meshes */
function sawUse(on) { const T = WMEL.table.saber, W = MWPNS.saber; if (!SAW.old) SAW.old = { reach: T.reach, blade: T.blade, dmg: T.dmg, tint: T.tint, name: W.name, sword: MEL.dmg.SWORD, hum: SABER.hum }; const O = SAW.old; SABER.hum = on ? 0 : O.hum; { const U = TRAIL.mesh.material.uniforms; U.uCol.value = on ? new THREE.Color(1.1, .22, .22) : SABER.col; U.uEdge.value = on ? new THREE.Color(1, .85, .75) : SABER.edge; } for (const k of ['reach', 'blade', 'dmg', 'tint']) T[k] = on ? SAW.row[k] : O[k]; W.name = on ? SAW.name : O.name; SAW.live = on; ARMS.sizedFor = null; sawHide(); if (!on && SAW.twin) SAW.twin.root.visible = false; if (!on) sawLoop(0); }
function sawHide() { if (!ARMS.root) return; ARMS.root.traverse(o => { if (o.isMesh) { if (o.userData.sawV === undefined) o.userData.sawV = o.visible; o.visible = sawOn() ? false : o.userData.sawV; } }); SAW.hid = ARMS.root; SAW.hidOn = !!sawOn(); }
/* the motor: a recorded cordless drill (the Gatling's, quicker) over a recorded generator (the conveyor's) */
function sawLoop(run) { if (!AC) return; if (run > .02 && !SAW.loop) { if (!GAT.buf.spin_loop && !SAW.asked) { SAW.asked = 1; gatLoad(); } const L = []; for (const [b, v, a, z] of [[GAT.buf.spin_loop, SAW.snd.drill, .1, 2.65], [sndGet('mech_conv_loop'), SAW.snd.rumble, .1, 0]]) { if (!b) continue; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = z || b.duration - .1; g.gain.value = 0; s.connect(g); g.connect(OUT()); s.start(0, a); L.push({ s, g, v }); } if (L.length) SAW.loop = L; }
  if (!SAW.loop) return; const t = AC.currentTime; for (const l of SAW.loop) { l.g.gain.setTargetAtTime(l.v * run, t, .04); l.s.playbackRate.setTargetAtTime(SAW.snd.rate * (.62 + .5 * run), t, .05); } if (run <= .02) { for (const l of SAW.loop) { try { l.s.stop(t + .25); } catch (e) {} } SAW.loop = null; } }
/* the saw stands where the saber stands: its blade along the saber's, its guard to the front of the fist */
function sawPlace() { const M = _swM.multiplyMatrices(ARMS.root.matrixWorld, ARMS.local).elements, R = SAW.twin.root; _swZ.set(M[0], M[1], M[2]).normalize(); _swY.set(M[4], M[5], M[6]).addScaledVector(_swZ, -(_swZ.x * M[4] + _swZ.y * M[5] + _swZ.z * M[6])).normalize(); _swX.crossVectors(_swY, _swZ);
  _swQ.setFromRotationMatrix(_swM.makeBasis(_swX, _swY, _swZ)); R.quaternion.copy(_swQ).multiply(SAW.inv); R.position.setFromMatrixPosition(ARMS.root.matrixWorld); R.scale.setScalar(1); }
function sawSparks(at, v, n, k) { for (let i = 0; i < n; i++) spark(at.clone(), new THREE.Vector3(v.x + rand(-2.5, 2.5) * k, v.y + rand(.5, 4) * k, v.z + rand(-2.5, 2.5) * k), rand(.25, .5), rand(.09, .18), Math.floor(rand(0, 4)), [[2.6, 2.1, 1.9], [2.6, .4, .5], [2.6, 1.7, .6]][i % 3], { g: 11 }); }
/* the teeth in something solid: splinters, sparks and a chewing knock */
function sawChew(p, v, soft) { SAW.n.chews++; sawSparks(p, _swP2.copy(v).multiplyScalar(-.25), 5, 1.2); for (let i = 0; i < 2; i++) spawnDebris(p.x, p.y, p.z, rand(-4, 4), rand(3, 7), rand(-4, 4), i ? 0xfff1e4 : 0xe32a3a, rand(.05, .13), rand(.9, 1.6), 16); SAW.piece.rev(.25); if (clock - (SAW.sT || -9) > .09) { SAW.sT = clock; sfxSet(soft ? 'imp_wood' : 'imp_rock', .35, 1.2, 1.5, p); } }
function sawTick(dt) { if (SAW.hid !== ARMS.root || SAW.hidOn !== !!sawOn()) sawHide(); if (!sawOn()) return; if (ARMS.blade) ARMS.blade.visible = false; /* the saber shows its blade again every frame of a swing (09 armSaberTick) */ const m0 = sawSwing(), m = m0 && sawTool(m0) === 'saw' ? m0 : null, p = SAW.piece, R = SAW.twin.root; if (m0 && !m) { R.visible = false; SAW.up = 0; SAW.m = null; SAW.last = null; sawLoop(0); return; } if (selecting || !ARMS.root || !ARMS.local || !model) { R.visible = false; SAW.up = 0; sawLoop(0); return; }
  if (m) { if (!(SAW.up > 0)) { p.play('DRAW'); sfxSet('imp_metal', .3, 1.2, 1.35); } if (SAW.m !== m) { SAW.m = m; SAW.n.swings++; SAW.last = null; } SAW.up = niceHip() || (typeof gatHoldOn === 'function' && gatHoldOn()) || isPis() ? SAW.stay.free : SAW.stay.busy; SAW.closing = false; p.want(1, SAW.open); p.rev(.3); }
  else { SAW.m = null; SAW.up = Math.max(0, SAW.up - dt); if (SAW.up < .3 && !SAW.closing) { SAW.closing = true; p.want(0, SAW.close); } }
  const on = SAW.up > 0; R.visible = on; sawLoop(on ? Math.max(.25, p.run) * Math.min(1, SAW.up * 5) : 0); if (!on) { SAW.last = null; return; }
  sawPlace(); p.tick(dt); SAW.twin.sync(); if (!m) return;
  /* the arc: sugar sparks off the teeth all along the way, more where they bite */
  p.muzzle(_swT); if (SAW.last && dt > 0) { _swV.subVectors(_swT, SAW.last).multiplyScalar(1 / dt); const sp = _swV.length(); if (sp > 5) { _swV.multiplyScalar(Math.min(1, 14 / sp)); R.getWorldPosition(_swP2); const g = _swP2.clone(); for (let i = 0; i < SAW.arc; i++) sawSparks(_swX.copy(g).lerp(_swT, rand(.4, 1)), _swY.copy(_swV).multiplyScalar(.45), 1, .5);
      if ((SAW.chewT -= dt) <= 0) for (let i = 4; i > 0; i--) { _swX.copy(g).lerp(_swT, .3 + i * .175); const c = cellAt(_swX.x, _swX.y, _swX.z); if (c || (typeof lsEnemyAt === 'function' && lsEnemyAt(_swX))) { SAW.chewT = SAW.chew; sawChew(_swX.clone(), _swV, !c); break; } } } }
  SAW.last = (SAW.last || new THREE.Vector3()).copy(_swT); }
setTimeout(() => {
  const err = (w, e) => { if (!SAW.err) { SAW.err = 1; console.warn('[nice sawcane] ' + w, e); } };
  const go = async on => { try { if (on && !SAW.twin) { const p = await niceLoad('sawcane'); SAW.piece = p; SAW.twin = niceTwin('sawcane', p); SAW.inv = SAW.twin.pts.grip.parent.quaternion.clone().invert(); try { renderer.compileAsync(SAW.twin.view, camera, scene); } catch (e) {} } if (SAW.on === on) sawUse(on); } catch (e) { err('the saber instead', e); SAW.on = false; } };
  if (SAW.on) go(true);
  update = (f => function (dt) { const r = f.apply(this, arguments); try { sawTick(Math.min(.1, dt)); } catch (e) { err('swing', e); } return r; })(update);
  /* the chain bites harder than the saber did */
  melSweep = (f => function (m) { if (!sawOn() || MEL.style !== 'SWORD' || m.sm) return f.apply(this, arguments); const d = MEL.dmg.SWORD; MEL.dmg.SWORD = Math.max(d, sawTool(m) === 'saw' ? SAW.dmg : BELLT.now.dmg); try { return f.apply(this, arguments); } finally { MEL.dmg.SWORD = d; } })(melSweep);
  netGear = (f => function () { const G = f.apply(this, arguments); G.push(SAW.twin ? SAW.twin.root : null); return G; })(netGear);
  if (window.JAX) window.JAX.saw = { SAW, go: s => mwpGo(s), now: () => clock, swing: () => { const m = sawSwing(); return m && { clip: m.clip, u: m.u }; } };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CANDY CANE CHAINSAW: ' + (SAW.on ? 'ON (swipe left / right)' : 'OFF (the saber)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SAW.on = !SAW.on; try { localStorage.setItem('santa.nicesaw', SAW.on ? '1' : '0'); } catch (er) {} go(SAW.on); l(); }); perfRow('PLAYER & MOVES', b); }, 0);
