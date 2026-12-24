// ================================================================ THE KICK OF A SHOT IN HIS BODY (Dec 24, docs/areas/stocky.md). Until now only the gun moved on its own piece; the fist that holds it stayed within 3 mm.
// Now the shot goes through him: fist and forearm, right shoulder back, chest a little, head after it (the hat hangs on the head and flicks by itself). No camera shake; where the rounds go is not touched.
// Laid over the finished pose (after every arm layer, before the gun is put in the hand) and taken off again before the next frame's clips, so it can never add up. Whether friends see it was not checked.
// Degrees. A row with `hit`: one knock per shot, up in 1 / up s, gone in about 3 / down s. A row with `hold`: a steady push while it fires plus a shudder (sh, at hz).
//   chest, arm, fore, hand, head: + = tips back / lifts the gun; twist: + = right shoulder goes back. arm of the minigun is minus: the hanging fist is pushed BACK.
// Perf PLAYER & MOVES: SHOT KICK (santa.kick): strength 0 / .5 / 1 / 1.5.
const KICK = { k: (() => { try { const v = parseFloat(localStorage.getItem('santa.kick')); return v >= 0 && v <= 2 ? v : 1; } catch (e) { return 1; } })(), e: 0, x: 0, h: 0, t: 0, fire: 0, was: 0, rest: [], B: null, of: null, rows: {
  pistol: { hit: 1, up: 70, down: 15, chest: 2, twist: 3.5, arm: 3, fore: 6, hand: 7, head: 2.5 },
  mg: { hold: 1, up: 16, down: 7, chest: 4, twist: 8, arm: -9, fore: 0, hand: 0, head: 3, sh: { chest: 1.4, twist: 3.2, arm: 5, head: 3 }, hz: [8.3, 11.7] } } };
const _kkQ = new THREE.Quaternion(), _kkA = new THREE.Vector3(), _kkU = new THREE.Vector3(0, 1, 0);
function kickOff() { for (const [b, q] of KICK.rest) b.quaternion.copy(q); KICK.rest.length = 0; }
function kickTurn(b, axis, deg) { if (!b || Math.abs(deg) < .02) return; if (!KICK.rest.some(r => r[0] === b)) KICK.rest.push([b, b.quaternion.clone()]); stabRot(b, _kkQ.setFromAxisAngle(axis, deg * Math.PI / 180)); }
function kickTick(dt) { const K = KICK, P = player, w = weapon(), R = K.rows[w], rc = P.recoil || 0; dt = Math.min(.05, dt || 0);
  if (rc > K.was + .02 && w === 'pistol') K.e = Math.min(1.35, K.e + 1); K.was = rc; K.fire = Math.max(0, K.fire - dt);
  const ok = R && K.k > 0 && !selecting && model && !P.kd && !P.mel && !(P.rollT > 0) && !(P.sk && !P.holdUp) && RECS[charId] && RECS[charId].scene === model; if (!ok) { K.e = K.x = K.h = 0; return; }
  K.x = damp(K.x, K.e, R.hit ? R.up : 70, dt); K.e *= Math.exp(-(R.hit ? R.down : 15) * dt); const on = R.hold && K.fire > 0; K.h = damp(K.h, on ? 1 : 0, on ? R.up : R.down, dt); K.t += dt;
  const m = (R.hold ? K.h : K.x) * K.k; if (m < .01) return; const s1 = R.sh ? Math.sin(K.t * R.hz[0] * 6.283) : 0, s2 = R.sh ? Math.sin(K.t * R.hz[1] * 6.283 + 1) : 0, v = (n, s) => m * ((R[n] || 0) + (R.sh && R.sh[n] || 0) * s);
  if (K.of !== model) { K.of = model; K.B = {}; model.traverse(o => { if (o.isBone) for (const n of ['Spine1', 'Head', 'RightArm', 'RightForeArm', 'RightHand']) if (!K.B[n] && new RegExp('(^|[^a-z])' + n + '$', 'i').test(o.name)) K.B[n] = o; }); }
  const B = K.B, y = P.yaw, ax = _kkA.set(-Math.cos(y), 0, Math.sin(y)); model.updateMatrixWorld(true);
  const c = v('chest', s1), t = v('twist', s2); kickTurn(B.Spine1, ax, c); kickTurn(B.Spine1, _kkU, -t); kickTurn(B.Head, _kkU, t * .8); kickTurn(B.Head, ax, v('head', s2) - c * .5);
  kickTurn(B.RightArm, ax, v('arm', s1)); kickTurn(B.RightForeArm, ax, v('fore', 0)); kickTurn(B.RightHand, ax, v('hand', 0)); model.updateMatrixWorld(true); }
setTimeout(() => {
  if (typeof mgShot === 'function') mgShot = (f => function () { KICK.fire = .09; return f.apply(this, arguments); })(mgShot);
  rlaTick = (f => function (dt) { let r; try { r = f.apply(this, arguments); } finally { try { kickTick(dt); } catch (e) { if (!KICK.err) { KICK.err = 1; console.warn('[kick]', e); } } } return r; })(rlaTick);
  animate = (f => function () { kickOff(); return f.apply(this, arguments); })(animate);
  if (window.JAX) window.JAX.KICK = KICK; if (typeof perfRow !== 'function') return; const L = [0, .5, 1, 1.5], b = document.createElement('button'), l = () => { b.textContent = 'SHOT KICK: ' + (KICK.k ? Math.round(KICK.k * 100) + ' %' : 'OFF'); }; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); KICK.k = L[(L.indexOf(KICK.k) + 1) % L.length]; try { localStorage.setItem('santa.kick', KICK.k); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
