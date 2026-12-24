// ================================================================ THE BAG CARRIES HIM (the sack, Dec 24): jump, keep jump held = his velvet bag fills over his head and he hangs under it by the left
// hand: a slow, steerable fall for as long as the hold lasts. It takes the place of the jet-feet hover on the SAME hold (07b bootTick); the right hand keeps the gun, so he shoots from up there.
// Untouched: rollerblades (the hold is their boost), the jetpack (it wins while it has fuel), the grapple, the cracker, vehicles. Letting go in mid-air = the old fall.
// The thing itself: pieces/sack/bag (fly / sway / bar). Online the others see the bag over him ('bgf'). Perf PLAYER & MOVES: BAG FLOAT (santa.bagfloat, default ON; OFF = the jet feet). Debug: JAX.bag.
/* fall = m/s, grip = how fast the fall is drawn to it, from = he has to rise slower than this before it opens, high = m over the ground to open, size, up = fist over his feet, side = and out to his left, pop / shut = s */
const BGF = { on: (() => { try { return localStorage.getItem('santa.bagfloat') !== '0'; } catch (e) { return true; } })(), fall: 1.7, grip: 5, from: 2.5, high: 1.1, size: .9, up: 2.2, side: .5, pop: .28, shut: .22, wait: 8, far: 45,
  X: null, state: '', live: false, k: 0, t: 0, clip: 0, err: 0, sent: false, rest: null, th: [], sway: [0, 0], n: 0 };
const _bgA = new THREE.Vector3(), _bgB = new THREE.Vector3(), _bgF = new THREE.Vector3(), _bgQ = new THREE.Quaternion();
const bgMake = async () => { const X = await PCS.make('sack-bag', { demo: false }); X.api.fly(true); X.root.visible = false; X.root.userData.tkeep = 1; return X; };
function bgLoad() { BGF.state = 'loading'; bgMake().then(X => { BGF.X = X; BGF.state = 'ready'; try { pickWarm(X.root); } catch (e) {} }).catch(e => { BGF.state = 'failed'; console.warn('[bag float]', e && e.stack || e); }); }
const bgCan = P => BGF.on && BGF.X && !PWB.on && !P.sk && !P.kd && !P.down && !P.wr && !P.grind && !P.ride && !P.mel && !P.slam && GF.kind === 'flat' && !JET.on && !(typeof GRP !== 'undefined' && GRP.T) && !(typeof CRK !== 'undefined' && CRK.J) && !(typeof HANDS !== 'undefined' && HANDS.carrying);
/* the bar at `fist`, the bag above it; k = how full */
function bgPut(X, fist, yaw, k) { const s = BGF.size * k, b = X.api.handle; X.root.scale.setScalar(Math.max(.001, s)); X.root.rotation.set(0, yaw, 0); X.root.position.copy(_bgA.copy(b).multiplyScalar(s).applyQuaternion(X.root.quaternion)).negate().add(fist); X.root.visible = k > .02; }
const bgPop = k => { const u = clamp(k, 0, 1); return u * (1 + .32 * Math.sin(u * Math.PI)); };
const bgSnd = (n, v, p, a = 1, b = 1) => { try { sfxSet(n, v, a, b, p); } catch (e) {} };
const bgSend = on => { if (BGF.sent === on) return; BGF.sent = on; try { if (NET.on && NET.myId != null && !NET.replay) netEv('bgf', { v: on ? 1 : 0 }); } catch (e) {} };

setTimeout(() => {
  bootTick = (f => function (P, holdJ, want, dt) { const G = BGF; if (P !== player || P.grounded || !holdJ || !want || !bgCan(P)) { if (P === player) G.live = false; return f.apply(this, arguments); }
    if (!G.live && P.vel.y > G.from) { P.bgm = 1; P.hoverK = 0; P.bootKick = 0; return; }
    if (!G.live && P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y + .1) < G.high) { P.bgm = 1; P.hoverK = 0; P.bootKick = 0; return; }
    if (!G.live) { G.live = true; G.n++; G.X.api.hit(_bgA.set(0, .4, .4), _bgB.set(0, 0, .4), .4); bgSnd('whoosh', .5, P.pos, .6, .7); bgSnd('pu_bell', .3, P.pos, .9, 1.1); }
    /* the bag has him: no flames out of his soles, no budget, no burning out; a rise ends by itself, a fall is drawn to `fall` */
    P.hoverK = 0; P.bootKick = 0; P.hoverB = HOVER.budget; P.bjSpent = false; P.bjT = 0; P.dropPeak = 0; P.bgm = P.vel.y > 0 ? .7 : .03; if (P.vel.y < 0) P.vel.y += (-G.fall - P.vel.y) * (1 - Math.exp(-G.grip * dt)); })(bootTick);
  /* his legs and body: the hanging clip, unless he shoots, throws or is hit */
  animate = (f => function (dt, m, s) { const G = BGF, P = player; if (G.rest) { for (const [o, q] of G.rest) o.quaternion.copy(q); G.rest = null; }
    if (!G.live || !act || !act.float || P.mel || P.kd || input.firing || input.aiming || P.nadePend) return f.apply(this, arguments);
    G.clip += dt; const len = act.float.lo.getClip().duration; P.mel = { clip: 'float', len, u: G.clip / len % 1, span: 1, span0: 0 }; try { return f.call(this, dt, m, 0); } finally { P.mel = null; } })(animate);
  bodyCull = (f => function () { const now = performance.now() / 1000, dt = Math.min(.05, now - (BGF.pt || now)); BGF.pt = now; if (!PAUSE.on) try { bgTick(dt); } catch (e) { BGF.live = false; if (BGF.err++ < 3) console.warn('[bag float]', e && e.stack); } return f.apply(this, arguments); })(bodyCull);
  if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (m && m.e === 'bgf') { bgThey(P, !!m.v); return; } return f.apply(this, arguments); })(netEvent3);
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => { b.textContent = 'BAG FLOAT (hold jump in the air): ' + (BGF.on ? 'ON' : 'OFF (jet feet)'); }; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BGF.on = !BGF.on; BGF.live = false; try { localStorage.setItem('santa.bagfloat', BGF.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.bag = BGF; }, 0);

function bgTick(dt) { const G = BGF, P = player, X = G.X; G.t += dt; if (!G.state && G.on && !selecting && G.t > G.wait) bgLoad(); if (!X) return;
  if (P.grounded || selecting || P.down || P.kd || !G.on) G.live = false; bgSend(G.live);
  const was = G.k; G.k = clamp(G.k + (G.live ? dt / G.pop : -dt / G.shut), 0, 1); if (was > 0 && !G.live && G.off !== G.n) { G.off = G.n; bgSnd('whoosh', .3, P.pos, 1.2, 1.4); }
  if (G.k > 0) { const vx = P.vel.x, vz = P.vel.z, s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = 1 - Math.exp(-4 * dt); G.sway[0] += (clamp(-(vx * c - vz * s) * .03, -.25, .25) - G.sway[0]) * k; G.sway[1] += (clamp(-(vx * s + vz * c) * .03, -.25, .25) - G.sway[1]) * k; X.api.sway(G.sway[0] + Math.sin(G.t * 1.5) * .05, G.sway[1] + Math.sin(G.t * 1.1) * .04);
    root.updateMatrixWorld(true); const h = _bgF.copy(P.pos); h.y += G.up * (1 + .015 * Math.sin(G.t * 2.1)); h.x += c * G.side; h.z -= s * G.side;
    /* only his left arm is laid over the clip; what it was is put back before the next frame's clip */
    if (G.live && B.LeftArm && B.LeftForeArm && B.LeftHand) { G.rest = [B.LeftArm, B.LeftForeArm, B.LeftHand].map(o => [o, o.quaternion.clone()]); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, h, _bgB.set(c, -.2, -s)); B.LeftHand.updateMatrixWorld(true); B.LeftHand.getWorldPosition(h); h.y += .05; }
    bgPut(X, h, P.yaw, bgPop(G.k)); X.api.tick(dt); } else if (X.root.visible) X.root.visible = false;
  if (G.k > 0 || X.root.parent) skPark(X);
  for (const T of G.th) { const M = T.P && T.P.model, p = M && M.visible && NET.peers[T.P.id] === T.P ? M.position : null; T.k = clamp(T.k + (T.on ? dt / G.pop : -dt / G.shut), 0, 1); T.t += dt; if (T.t > 25) T.on = false; if (!T.X) continue; if (!p || T.k <= 0 || p.distanceTo(P.pos) > G.far) { T.X.root.visible = false; skPark(T.X); continue; } bgPut(T.X, _bgF.copy(p).setY(p.y + G.up), M.rotation.y, bgPop(T.k)); skPark(T.X); T.X.api.tick(dt); } }
/* another player's bag: at most two bodies */
function bgThey(P, on) { const L = BGF.th; let T = L.find(t => t.P === P); if (!T) { if (!on) return; T = L.find(t => !t.on && t.k <= 0) || (L.length < 2 ? { X: null, k: 0 } : null); if (!T) return; if (!L.includes(T)) { L.push(T); bgMake().then(X => { T.X = X; }).catch(() => {}); } T.P = P; } T.on = on; T.t = 0; }
