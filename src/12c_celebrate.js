// KILL CELEBRATIONS (Colin, Dec 6: "when she kills a hero (and maybe a big robot), a quick, stylish celebration per weapon type, on top of the kill line"):
//  * PISTOL / UZI: TOSS -- the hand flicks the gun up off its joint, it flips twice on a parabola (~.6 m) and lands back on the joint in her palm
//  * DUAL: TOSS2 -- both guns go up and flip (the left a beat behind, through the dual mirror) and are caught
//  * RIFLES (auto rifle, rifle, MG): HELI -- the hand goes up over her head, the gun is laid flat and spun twice like a rotor about her hand, then back down
//  * LAUNCHERS (rpg, homing): PUMP -- two heavy shoulder-pumps of the tube (up + the muzzle kicked skyward)
//  * anything else: ARM -- the gun hand pumped twice beside her head
// PROCEDURAL (the right arm by IK, the guns by a transform on their own weapon joints), UPPER BODY ONLY: legs / locomotion / aim untouched; a fire press,
// a melee, a knock-down, a swap or a weapon change ends it at once (a .12 s blend out). ~.75-1 s, at most one per CELE.gap s. Every hero by default:
// it uses B.Right* (Mixamo names) + the weapon objects. LOCAL ONLY (the other phones do not see it). Perf: KILL CELEBRATION on / off + TEST per type.
// The gun transforms are put back EARLY each frame (celeRestore, before the game poses the guns) and laid on LATE (celeApply), so nothing accumulates.
const CELE = { on: true, gap: 2, last: -9, live: null, w: 0, saved: [], pend: null, outT: .12, hold: null, want: -9, quiet: 0, win: 1.5, pause: .3, /* (1049) a kill QUEUES it: it starts once firing has paused CELE.pause s, within CELE.win s of the kill */ /* hold: a debug freeze at that fraction of the move (frames) */
  K: { toss: { d: .95, rel: .2, catch: .72, peak: .6, flips: 2, ax: 'z' }, toss2: { d: 1, rel: .2, catch: .74, peak: .62, flips: 2, ax: 'z', lag: .05 },
    heli: { d: 1, up: .22, down: .78, turns: 2 }, pump: { d: .8, n: 2, lift: .17, pitch: .62 }, arm: { d: .75, n: 2, lift: .1 } },
  map: { pistol: 'toss', uzi: 'toss', dual: 'toss2', rifle: 'heli', rifle_auto: 'heli', mg: 'heli', rpg: 'pump', homing: 'pump' },
  test: { toss: 'pistol', toss2: 'dual', heli: 'rifle_auto', pump: 'rpg', arm: 'shotgun' } };
try { if (localStorage.getItem('santa.cele') === '0') CELE.on = false; } catch (e) {}
const celeKind = () => CELE.map[weapon()] || 'arm';
const _ceA = new THREE.Vector3(), _ceB = new THREE.Vector3(), _ceQ = new THREE.Quaternion(), _ceM = new THREE.Matrix4(), _ceM2 = new THREE.Matrix4(), _ceM3 = new THREE.Matrix4(), _ceUp = new THREE.Vector3(0, 1, 0);
const celeEase = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
function celeStop() { const P = player; return !model || selecting || P.kd || P.mel || P.down || P.readyT > 0 || input.firing || P.swapT < SWAP.half * 2 || HOL.on; }
// (1049, Colin never saw one: a kill almost always lands WHILE she is firing, and the old start refused then -- nothing was queued) -> a kill only notes the time;
// celeApply starts it the first moment firing has paused CELE.pause s (and no melee / swap / knock-down), if that comes within CELE.win s of the latest kill
function celeKill(force) { if (!force) { if (!CELE.on) return false; CELE.want = clock; return true; } return celeStart(force); }
function celeStart(k) { if (celeStop() || flourLive() || (typeof GCAT !== 'undefined' && GCAT.live)) return false;
  const K = CELE.K[k]; CELE.last = clock; CELE.live = { k, K, w: weapon(), t: 0, out: -1, snd: 0 };
  sfxSet('whoosh', .26, 1.25, 1.45); return true; }
// the TEST button: onto that weapon type (put in her second slot if she does not carry it), then play it once the swap has settled
function celeTest(k) { const w = CELE.test[k]; if (selecting || !model || (typeof BIKE !== 'undefined' && BIKE.ride)) return; if (HOL.on || weapon() !== w) { HOL.on = false; if (!LOAD.slots.includes(w)) LOAD.slots[1] = w; swapTo(WEAPONS.indexOf(w)); } CELE.pend = { k, t: 0 }; }
// her frame: f = forward, r = her right
function celeFrame() { const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw); return { f: _ceA.set(fx, 0, fz).clone(), r: _ceB.set(-fz, 0, fx).clone() }; }
// the envelope: in over .12 s, out over the move's tail; a cancel takes it out over CELE.outT
function celeW(C) { const u = C.t / C.K.d, tail = C.k === 'heli' ? C.K.down : C.k.startsWith('toss') ? .84 : .72;
  let w = celeEase(C.t / .12) * (1 - celeEase((u - tail) / (1 - tail))); if (C.out >= 0) w *= Math.max(0, 1 - C.out / CELE.outT); return w; }
// ---- THE ARM (right hand by IK; called where the swap flourish's arm runs: before the dual mirror, so the left arm follows on TOSS2)
function celeArm() { const C = CELE.live; CELE.w = 0; if (!C || C.k === 'pump' || !B.RightArm || !B.RightForeArm || !B.RightHand) return;
  const w = celeW(C); if (w <= .001) return; CELE.w = w; const u = C.t / C.K.d, K = C.K, { f, r } = celeFrame();
  model.updateMatrixWorld(true); const S = B.RightArm.getWorldPosition(new THREE.Vector3()), H = B.RightHand.getWorldPosition(new THREE.Vector3());
  const at = (rr, up, fw) => S.clone().addScaledVector(r, rr).addScaledVector(_ceUp, up).addScaledVector(f, fw);
  let T, pole = new THREE.Vector3().addScaledVector(r, .6).addScaledVector(_ceUp, -.5);
  if (C.k === 'toss' || C.k === 'toss2') { const a = celeEase(u / K.rel); let up = -.14 + .02 * a;
    up += .09 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (u - K.rel + .06) / .12))));   // the flick up that lets it go
    const c = (u - K.catch) / .1; if (c > 0 && c < 1) up -= .06 * Math.sin(Math.PI * c);                // the give as it lands in her palm
    T = at(.1, up, .34); }
  else if (C.k === 'heli') { const a = celeEase(u / K.up); T = at(.04, -.1 + .6 * a, .12 + .04 * a); pole = new THREE.Vector3().addScaledVector(r, 1).addScaledVector(_ceUp, -.15); }
  else { const a = celeEase(u / .2), p = Math.max(0, Math.sin(Math.PI * 2 * K.n * Math.min(1, Math.max(0, (u - .2) / .5)))); T = at(.17, -.05 + .27 * a + K.lift * p, .14); }
  ik2(B.RightArm, B.RightForeArm, B.RightHand, H.lerp(T, w), pole); }
// ---- the guns: a world transform W about the gun (and / or a spin in its own frame), laid onto its local matrix
function celePut(o, W, spinAx, spin) { if (!o || !o.visible || !o.parent) return; o.parent.updateMatrixWorld(true);
  const auto = o.matrixAutoUpdate; CELE.saved.push(auto ? { o, auto, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() } : { o, auto, m: o.matrix.clone() });
  const L = auto ? _ceM.compose(o.position, o.quaternion, o.scale) : _ceM.copy(o.matrix);
  if (spin) L.multiply(_ceM3.makeRotationAxis(spinAx, spin));
  if (W) { const Pw = o.parent.matrixWorld; L.premultiply(_ceM2.copy(Pw)).premultiply(W).premultiply(_ceM2.copy(Pw).invert()); }
  if (auto) L.decompose(o.position, o.quaternion, o.scale); else o.matrix.copy(L); o.updateMatrixWorld(true); }
function celeRestore() { for (const S of CELE.saved) { if (S.auto) { S.o.position.copy(S.p); S.o.quaternion.copy(S.q); S.o.scale.copy(S.s); } else S.o.matrix.copy(S.m); S.o.updateMatrixWorld(true); } CELE.saved.length = 0; }
const _ceAx = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
function celeToss(o, C, lag) { const K = C.K, tr = K.rel * K.d + lag, tc = K.catch * K.d + lag, s = (C.t - tr) / (tc - tr); if (s <= 0 || s >= 1) return;
  const k = C.out >= 0 ? Math.max(0, 1 - C.out / CELE.outT) : 1, h = 4 * K.peak * s * (1 - s) * k;
  celePut(o, _ceM.makeTranslation(0, h, 0).clone(), _ceAx[K.ax], -K.flips * 6.2832 * s * k); }
function celeApply(dt) { const C = CELE.live, P = player; CELE.quiet = input.firing ? 0 : CELE.quiet + dt;
  if (CELE.want > -9 && !C) { if (clock - CELE.want > CELE.win || !CELE.on) CELE.want = -9; else if (CELE.quiet >= CELE.pause && clock - CELE.last >= CELE.gap && celeStart(celeKind())) CELE.want = -9; }
  if (CELE.pend) { CELE.pend.t += dt; const pd = CELE.pend; if (pd.t > 4) CELE.pend = null; else if (pd.t > .3 && !celeStop() && !flourLive() && weapon() === CELE.test[pd.k]) { CELE.pend = null; CELE.last = -9; celeStart(pd.k); } }
  if (!C) return;
  if (C.out < 0 && (celeStop() || weapon() !== C.w)) C.out = 0;   // straight out: a shot, a melee, a knock-down, a swap
  C.t += dt; if (C.out >= 0) C.out += dt; if (CELE.hold != null) { C.t = CELE.hold * C.K.d; C.out = -1; }
  if (C.t >= C.K.d || C.out >= CELE.outT) { CELE.live = null; CELE.w = 0; return; }
  const K = C.K, u = C.t / K.d;
  if (C.k === 'toss' || C.k === 'toss2') { celeToss(pistol, C, 0); if (C.k === 'toss2') celeToss(pistolL, C, K.lag);
    if (!C.snd && u > K.rel) { C.snd = 1; sfxSet('whoosh', .22, 1.6, 1.8); } if (C.snd === 1 && u > K.catch) { C.snd = 2; sfxClink(); } }
  else if (C.k === 'heli' && longGun.visible && C.out < 0) { const w = celeW(C), g = longGun, M = LONG[C.w] && LONG[C.w].muzzle; if (!M) return;
    g.updateMatrixWorld(true); const piv = g.getWorldPosition(new THREE.Vector3()), dir = M.clone().normalize().transformDirection(g.matrixWorld);
    const s = celeEase((u - K.up) / (K.down - K.up)), { f } = celeFrame(), want = f.clone().applyAxisAngle(_ceUp, K.turns * 6.2832 * s);
    _ceQ.setFromUnitVectors(dir, want); _ceQ.slerp(new THREE.Quaternion(), 1 - w);   // laid flat + spun, weighted by the envelope
    celePut(g, new THREE.Matrix4().makeTranslation(piv.x, piv.y, piv.z).multiply(_ceM3.makeRotationFromQuaternion(_ceQ)).multiply(new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z)));
    C.snd = C.snd || 0; const turnsDone = Math.floor(s * K.turns * 2); if (s > 0 && s < 1 && turnsDone >= C.snd) { C.snd = turnsDone + 1; sfxSet('whoosh', .16, 1.9, 2.2); } }
  else if (C.k === 'pump' && launcher.visible) { const w = celeW(C), p = Math.max(0, Math.sin(Math.PI * 2 * K.n * Math.min(1, Math.max(0, (u - .1) / .65)))) * w, { r } = celeFrame();
    launcher.updateMatrixWorld(true); const piv = launcher.getWorldPosition(new THREE.Vector3());
    celePut(launcher, new THREE.Matrix4().makeTranslation(piv.x, piv.y + K.lift * p, piv.z).multiply(_ceM3.makeRotationAxis(r, K.pitch * p)).multiply(new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z)));
    const beat = Math.floor(Math.min(.999, Math.max(0, (u - .1) / .65)) * K.n); if (u > .12 && (C.snd || 0) <= beat && C.snd < K.n) { C.snd = beat + 1; sfxSet('clang', .22, .7, .8); } } }
setTimeout(() => { try { if (typeof perfRow !== 'function') return;
  const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px';
  const b = document.createElement('button'), lb = () => b.textContent = 'KILL CELEBRATION ' + (CELE.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CELE.on = !CELE.on; try { localStorage.setItem('santa.cele', CELE.on ? '1' : '0'); } catch (er) {} lb(); }); row.append(b);
  for (const [k, lab] of [['toss', 'PISTOL'], ['toss2', 'DUAL'], ['heli', 'RIFLE'], ['pump', 'LAUNCHER'], ['arm', 'ARM PUMP']]) { const t = document.createElement('button'); t.textContent = 'TEST ' + lab;
    t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); celeTest(k); }); row.append(t); }
  perfRow('PLAYER & MOVES', row); } catch (e) {} }, 0);
if (window.JAX) window.JAX.cele = { CELE, wpn: () => weapon(), hol: () => HOL.on, play: k => { CELE.last = -9; return celeStart(k || celeKind()); }, test: celeTest };
