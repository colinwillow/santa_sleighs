// ================================================================ THE ORGAN ROCKETS (pieces/weapons_nice/organ; docs/areas/weapons_nice.md "In the game")
// It has the ROCKET LAUNCHER's place (weapon 'rpg') and the heat-seekers' ('homing'), carried at the hip. While it is on, both count as LONG guns (NICETUBE), so none of the shoulder tube's arm work runs.
// One pull = a volley of ORG.n firework rockets, each out of its own pipe and each ringing the next note of an old carol. They curl round the aim line, come together on it and burst in colours.
// The heat-seekers keep their own steering, blast and lock, and only wear the new looks. Switch: PLAYER & MOVES, ORGAN ROCKETS (santa.niceorgan), default ON; OFF = the old launcher.
const ORG = { on: (() => { try { return localStorage.getItem('santa.niceorgan') !== '0'; } catch (e) { return true; } })(),
  n: 5, gap: .09, cd: 1.15, v: 30, R: 1.5, power: .62, launch: .45, pull: 7, swirl: 5.5, turn: 15, straight: .55, trail: .03, size: 1.55, L: null, queue: [], geo: null, mat: null, note: 0, left: 0, stats: { volleys: 0, rockets: 0, bursts: 0 },
  /* Jingle Bells (1857), the chorus, in half tones from the first note */
  song: [0, 0, 0, 0, 0, 0, 0, 3, -4, -2, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, -2, -2, 0, -2, 3],
  tint: [[2.6, .45, .35], [2.6, 1.7, .5], [.5, 2.3, .7], [2.3, 2.3, 2.6]] };
const _orU = new THREE.Vector3(), _orS = new THREE.Vector3(), _orA = new THREE.Vector3(), _orM = new THREE.Vector3();
const orgOn = () => ORG.on && ORG.L && ORG.L.on && ORG.L.twin, orgHeld = () => orgOn() && ORG.L.twin.root.visible;
function orgMesh() { const g = new THREE.Group(); g.add(new THREE.Mesh(ORG.geo, ORG.mat)); g.scale.setScalar(ORG.size); return g; }
function orgNote() { const k = Math.pow(2, ORG.song[ORG.note++ % ORG.song.length] / 12); sfxSet('pu_chime', .32, k, k); }
/* one rocket: from a pipe if he holds the organ, else from where the game says */
function orgRocket(from, dir, o) { const p = ORG.L.piece, at = from.clone(); if (o.pipe && orgHeld()) { p.shot(_orM); if (_orM.distanceTo(from) < 1.6) at.copy(_orM); } const m = orgMesh(); m.position.copy(at); m.lookAt(at.clone().add(dir)); scene.add(m); ORG.stats.rockets++;
  const R = { m, v: dir.clone().multiplyScalar(ORG.v), age: 0, launch: o.launch, t0: performance.now(), from: from.clone(), org: { R: o.R, power: o.power, o: from.clone(), d: dir.clone(), ph: ORG.stats.rockets * 2.4, c: ORG.stats.rockets % ORG.tint.length, t: 0 } }; if (o.lk) Object.assign(R, o.lk()); rockets.push(R); return R; }
/* a pull of the trigger. The first rocket goes now (the game hangs its lock on it), the rest follow and take the same lock */
function orgVolley(from, dir, launch) { ORG.stats.volleys++; player.fireCd = Math.max(player.fireCd, ORG.cd); const K = { pipe: true, launch: ORG.launch, R: ORG.R, power: ORG.power }, first = orgRocket(from, dir, K); sfxLaunch(); orgNote(); haptic(18);
  const lk = () => first.lk ? { lk: true, tgt: first.tgt, jit: new THREE.Vector3(rand(-1, 1), rand(-.6, .6), rand(-1, 1)).multiplyScalar(RKT2.jit) } : {}; for (let i = 1; i < ORG.n; i++) ORG.queue.push({ t: i * ORG.gap, d: dir.clone(), K: { ...K, lk } }); }
/* the volley's next ones, from wherever the gun is by now, along the line of the pull */
function orgQueue(dt) { for (let i = ORG.queue.length - 1; i >= 0; i--) { const Q = ORG.queue[i]; Q.t -= dt; if (Q.t > 0) continue; ORG.queue.splice(i, 1); if (!orgHeld()) continue; const f = safeMuzzle(new THREE.Vector3(), Q.d); orgRocket(f, Q.d, Q.K); sfxSet('launch', .3, 1.15, 1.35); orgNote(); } }
/* the flight: out of the fan, curling round the aim line and onto it; a trail of gold */
function orgFly(R, dt) { const O = R.org; if (!R.hm && !R.lk && R.age < ORG.straight) { const d = O.d, k = 1 - R.age / ORG.straight, a = R.age * ORG.turn + O.ph; _orA.copy(R.m.position).sub(O.o); _orA.addScaledVector(d, -_orA.dot(d)); _orS.crossVectors(d, Math.abs(d.y) > .9 ? _orU.set(1, 0, 0) : _orU.set(0, 1, 0)).normalize(); _orU.crossVectors(_orS, d);
    R.v.copy(d).multiplyScalar(ORG.v).addScaledVector(_orA, -ORG.pull).addScaledVector(_orS, Math.cos(a) * ORG.swirl * k).addScaledVector(_orU, Math.sin(a) * ORG.swirl * k); }
  R.m.lookAt(_orA.copy(R.m.position).add(R.v)); R.m.rotateZ(R.age * 9 + O.ph); O.t -= dt; if (O.t <= 0) { O.t = ORG.trail; _orA.copy(R.v).normalize(); for (let i = 0; i < 2; i++) spark(R.m.position.clone().addScaledVector(_orA, -.4), new THREE.Vector3(rand(-1.4, 1.4), rand(-.6, 1.4), rand(-1.4, 1.4)).addScaledVector(_orA, -3), rand(.3, .6), rand(.13, .22), Math.floor(rand(0, 4)), i ? ORG.tint[O.c] : [2.6, 1.7, .5], { g: 5 }); } }
/* the burst (05 updateRockets asks): the game's own blast without its fireball, and a ball of coloured stars */
function orgBurst(R) { const O = R.org, p = R.m.position.clone(), q0 = STY.quiet; ORG.stats.bursts++; STY.quiet = true; try { explode(p, O.R, O.power, R.launch); } finally { STY.quiet = q0; } const col = ORG.tint[O.c], alt = ORG.tint[(O.c + 1) % ORG.tint.length], n = O.R > 2 ? 40 : 26, s = O.R > 2 ? 13 : 10.5;
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = s * (i % 3 ? 1 : .55); spark(p.clone(), new THREE.Vector3(Math.cos(a) * r * k, y * k + 1.5, Math.sin(a) * r * k), rand(.55, .95), i % 3 ? .36 : .26, i % 4, i % 3 ? col : alt, { g: 6 }); }
  for (let i = 0; i < 5; i++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1)).multiplyScalar(rand(2, 4)), rand(.5, .8), .25, .9, 0xffffff, 0xb9c4ea, false, .8, 3); ringFx(p.clone(), { kind: 'shock', r: O.R * .9, T: .3, tint: col.map(v => v * .7), sparks: 0 }); }
function orgUse(on) { if (!ORG.old) ORG.old = { h: LONG.homing, len: AR.len.rpg, lenH: AR.len.homing, n: GB.gunName.rpg, nh: GB.gunName.homing }; const O = ORG.old, L = ORG.L; NICETUBE = on; if (on) LONG.homing = L.long; else if (O.h) LONG.homing = O.h; else delete LONG.homing;
  GB.gunName.rpg = on ? 'ORGAN ROCKETS' : O.n; GB.gunName.homing = on ? 'ORGAN SEEKERS' : O.nh; niceIcon('rpg', on ? 'organ' : ''); niceIcon('homing', on ? 'organ2' : ''); niceRedress('homing'); if (on && !ORG.geo) { ORG.geo = L.piece.rocket(); ORG.mat = new THREE.MeshBasicMaterial({ vertexColors: true }); } ORG.queue.length = 0; }
ORG.L = niceLong('rpg', 'organ', orgUse); ORG.L.also = 'homing'; ORG.L.fold = ORG.L.hip = true;
setTimeout(() => {
  const err = (w, e) => { if (!ORG.err) { ORG.err = 1; console.warn('[nice organ] ' + w, e); } }, go = on => ORG.L.use(on).catch(e => { err('the launcher instead', e); ORG.on = false; });
  if (ORG.on) go(true);
  fireRocket = (f => function (from, dir, launch = 1, extra = false) { if (!orgOn() || !ORG.geo) return f.apply(this, arguments); const down = player.downT > 0; if (!extra) lootShot('rpg', null, null, from, dir, launch);
    if (!extra && !down && orgHeld()) return orgVolley(from, dir, launch); orgRocket(from, dir, { pipe: false, launch, R: down ? 2.3 : ORG.R, power: down ? 1 : ORG.power }); if (!extra) { sfxLaunch(); orgNote(); } })(fireRocket);
  /* the heat-seekers: 09 homingTick lets them go only while the old tube shows */
  homingTick = (f => function (dt) { if (!orgOn() || advOn()) return f.apply(this, arguments); const v = launcher.visible, n = rockets.length; launcher.visible = orgHeld(); let r; try { r = f.apply(this, arguments); } finally { launcher.visible = v; }
    for (let i = n; i < rockets.length; i++) { const R = rockets[i], p = R.m.position.clone(); scene.remove(R.m); R.m = orgMesh(); R.m.position.copy(p); scene.add(R.m); if (orgHeld()) { ORG.L.piece.shot(_orM); if (_orM.distanceTo(p) < 1.6) R.m.position.copy(_orM); } R.org = { R: HOMING.R, power: HOMING.power, c: i % ORG.tint.length, ph: i, t: 0 }; ORG.stats.rockets++; orgNote(); } return r; })(homingTick);
  updateRockets = (f => function (dt) { try { orgQueue(dt); for (const R of rockets) if (R.org) orgFly(R, dt); } catch (e) { err('flight', e); } return f.apply(this, arguments); })(updateRockets);
  safeMuzzle = (f => function (m) { const r = f.apply(this, arguments); if (orgHeld() && (weapon() === 'rpg' || weapon() === 'homing')) { ORG.L.twin.pts.muzzle.getWorldPosition(m); return m; } return r; })(safeMuzzle);
  netGhostMesh = (f => function (k) { return k !== 'g' && ORG.on && ORG.geo ? orgMesh() : f.apply(this, arguments); })(netGhostMesh);
  wlblName = (f => function () { const w = weapon(); if (orgOn() && (w === 'rpg' || w === 'homing') && !(typeof JETV !== 'undefined' && JETV.ride)) return w === 'rpg' ? 'ORGAN ROCKETS' : 'ORGAN SEEKERS'; return f.apply(this, arguments); })(wlblName);
  if (window.JAX) window.JAX.organ = { ORG, rockets: () => rockets };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ORGAN ROCKETS: ' + (ORG.on ? 'ON (a volley of fireworks)' : 'OFF (the rocket launcher)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ORG.on = !ORG.on; try { localStorage.setItem('santa.niceorgan', ORG.on ? '1' : '0'); } catch (er) {} go(ORG.on); l(); }); perfRow('PLAYER & MOVES', b); }, 0);
