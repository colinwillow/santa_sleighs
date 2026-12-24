// ================================================================ NEW SNOWMEN (enemies_big, Dec 24): the snowman of pieces/enemies_big/snowman takes the place of the
// skinned one (04d). THREE BALLS = THREE LIVES: his height says how much he has left. Shoot the middle out and the head drops onto the wheel; shoot the wheel out and the
// head comes hopping on its own. A hit on the head counts double.
//   * the BRAIN is the old one, untouched: chase, throw, shove, quirks, unstick, sounds (04 / 05), the flying snowball (04d snowBall). This file only swaps the body and its moves.
//   * his life is G.hp and nothing else, so co-op needs no new message: a mirrored snowman loses the same balls from the health the host sends. The head's double is counted
//     where the damage is applied (the owner), once.
//   * G.snow stays set (the rescue kids, the lights, the self-light ask for it); G.snow.ns marks the new body. 04d's wrappers still run round it.
//   * his shove has a tell now: he rears up first and the brain's shove is held back until his arms land.
// Tunables: NSNOW. Perf ENEMIES & BOTS: NEW SNOWMEN ON / OFF (santa.newsnow2, OFF by default since Dec 24). OFF or a failed load = the 04d snowman.
const NSNOW = {
  on: (() => { try { return localStorage.getItem('santa.newsnow2') === '1'; } catch (e) { return false; } })(),   /* OFF: his own snowman monster (04d) is the one you meet */
  file: './pieces/enemies_big/snowman/index.js', mod: null, fx: null, err: '',
  hp: 3,                                                                       /* the old one had GOLEM.hp = 2: one pistol hit per ball, two to the head */
  vol: { 3: [.62, 2.2, 1.15], 2: [.6, 1.65, .9], 1: [.5, .85, .4] },           /* r, h, cy per life stage: what bullets, blades and aim assist see */
  gait: { 3: 1, 2: 1.15, 1: 1.35 },                                            /* lower = faster */
  headR: .4, headK: 2,                                                         /* a shot whose line passes this close to the head's middle counts headK times */
  strike: { 3: .62, 2: .62, 1: .8 }, shoveIn: .3,                              /* s into SHOVE when his arms (or teeth) land; it starts this far outside GOLEM.reach */
  snowK: .56,                                                                  /* the street's light + the self-light (12zy) burnt his snow to flat white */
  roll: .45, farR: 24, hyst: 2, shadowR: 18, animHalf: 20, animFar: 45, dead: 2.4,
};
const NSLIVE = [], NSDEAD = [], _nsA = new THREE.Vector3(), _nsB = new THREE.Vector3(), _nsC = new THREE.Vector3();
function nsReady() { return NSNOW.on && !!NSNOW.mod; }
function nsLoad() { if (NSNOW.mod || NSNOW.loading) return; NSNOW.loading = true;
  import(new URL(NSNOW.file + '?v=' + BUILD, document.baseURI).href).then(m => { NSNOW.mod = m; m.SNOWK.value = NSNOW.snowK; NSNOW.fx = m.powder(90); scene.add(NSNOW.fx.root); if (NSNOW.on) nsSwap(); })
    .catch(e => { NSNOW.err = String(e && e.message || e); NSNOW.on = false; console.warn('[new snowmen] load', e); snowLoad(); }); }
function nsSkin(G) { const api = NSNOW.mod.create({ solo: true, held: true, fx: NSNOW.fx, seed: 1 + Math.floor(Math.random() * 1e6) });
  api.root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) m.userData.noAccent = 1; });   /* clean snow: no cyan / pink splashes (03c ACCENT) */
  for (const c of [...G.m.children]) G.m.remove(c); const shotO = new THREE.Object3D(); G.m.add(api.root, shotO);
  if (G.hp === GOLEM.hp && !netMirrored(G)) G.hp = NSNOW.hp;
  G.snow = { ns: api, m: api.root, A: {}, hand: { getWorldPosition: v => api.hand(v) }, shotO, hp0: G.hp, w0: 0, l0: 0, q0: null, seen: false, acc: 0, gait0: G.gait || 1 };
  G.rig = null; G.body = api.root; G.mech = true; G.scd = G.scd || rand(...MECH2.shot.cd); nsVol(G); NSLIVE.push({ G, api }); }
function nsVol(G) { const S = G.snow, n = S.ns.stage, v = NSNOW.vol[n]; G.r = v[0]; G.h = v[1]; G.cy = v[2]; G.gait = S.gait0 * NSNOW.gait[n]; }
function nsLocal(G, x, z, out) { const s = Math.sin(G.yaw), c = Math.cos(G.yaw); return out.set(x * c - z * s, 0, x * s + z * c); }
/* does the line of this shot go through his head? A blast has no line */
function nsHead(G, push, at) { if (!push || !at || (typeof BLASTHIT !== 'undefined' && BLASTHIT.on)) return false; const d = _nsA.copy(push); if (d.lengthSq() < 1e-6) return false; d.normalize();
  const o = G.snow.ns.parts.head.getWorldPosition(_nsB).sub(at), t = clamp(o.dot(d), -.4, 1.6); return o.addScaledVector(d, -t).length() < NSNOW.headR; }
function nsPose(G, sp, dt) { const S = G.snow, A = S.ns, W = G.wind || 0; G.m.rotation.set(0, G.yaw, 0);
  /* the balls he has left, from his health */
  if (G.hp > S.hp0) S.hp0 = G.hp; const f = G.hp / S.hp0, st = f > .67 ? 3 : f > .34 ? 2 : 1;
  if (st < A.stage) { A.lower(st, S.hitD || nsLocal(G, 0, 0, new THREE.Vector3()).set(0, 0, -.6)); nsVol(G); nsCrunch(G.pos, .8); if (st === 1) G.wind = 0; }
  /* the throw: dig and wind-up last exactly as long as the brain's own wind-up, then he stays cocked until the ball leaves (nsThrown) */
  if (G.wind > 0 && !(S.w0 > 0)) A.move('THROW', .94 / MECH2.shot.wind); S.w0 = G.wind || 0;
  /* the shove: he rears up a little before she is in reach, and the brain waits for the arms */
  const P = player, d = Math.hypot(P.pos.x - G.pos.x, P.pos.z - G.pos.z), hitAt = NSNOW.strike[A.stage], busy = A.mode === 'SHOVE' || A.mode === 'THROW';
  if (G.state === 'chase' && !busy && !(G.wind > 0) && G.cd <= hitAt && d < GOLEM.reach + NSNOW.shoveIn && Math.abs(P.pos.y - G.pos.y) < 1.2 && !P.kd) { A.move('SHOVE'); G.cd = hitAt; }
  const lu = G.lunge || 0; if (lu > .05 && !(S.l0 > .05) && A.mode !== 'SHOVE' && !(G.wind > 0)) A.move('SHOVE', 1, .5); S.l0 = lu;
  if (G.state === 'chase' && !S.seen) { S.seen = true; if (['IDLE', 'ROLL', 'STILL'].includes(A.mode)) A.move('ALERT'); } else if (G.state !== 'chase' && G.state !== 'attack') S.seen = false;
  const q = G.q && G.q.k; if (q === 'stumble' && S.q0 !== q) A.nudge(null, _nsA.set((G.q.dir || 1) * .5, 0, 1), .8); S.q0 = q;
  if (A.mode === 'STILL' || A.mode === 'IDLE') { if (sp > NSNOW.roll) A.move('ROLL'); } else if (A.mode === 'ROLL' && sp < NSNOW.roll * .5) A.move('IDLE');
  const v = nsLocal(G, G.vel.x, G.vel.z, _nsC); A.drive(v.x, v.z);
  /* near and far; far away every other frame, then none */
  const dd = G.pos.distanceTo(P.pos), far = S.far ? dd > NSNOW.farR - NSNOW.hyst : dd > NSNOW.farR + NSNOW.hyst; if (far !== !!S.far) { S.far = far; A.far(far); }
  const sh = !far && dd < NSNOW.shadowR; if (S.sh !== sh) { S.sh = sh; A.rig.mesh.castShadow = sh; }
  S.acc += dt; if (dd > NSNOW.animFar) { S.acc = 0; return; } if (dd > NSNOW.animHalf && (S.skip = !S.skip)) return; A.tick(Math.min(.1, S.acc)); S.acc = 0; }
function nsCrunch(p, vol) { try { sfxSet('imp_wood', .45 * vol, .7, .95, p); sfxSet('st_dirt', .5 * vol, .7, .9, p); } catch (e) {} }
function nsDie(G, push) { const A = G.snow.ns, i = NSLIVE.findIndex(L => L.api === A); if (i >= 0) NSLIVE.splice(i, 1);
  A.root.position.copy(G.pos); A.root.rotation.set(0, G.yaw, 0); scene.add(A.root); A.drive(0, 0); A.shatter(nsLocal(G, push ? push.x : 0, push ? push.z : 0, new THREE.Vector3())); NSDEAD.push({ api: A, t: 0 });
  for (let k = 0; k < 8; k++) puff(G.pos.clone().setY(G.pos.y + G.cy), new THREE.Vector3(rand(-1, 1), rand(-.2, 1.4), rand(-1, 1)).multiplyScalar(rand(1.5, 4)), rand(.4, .8), .25, .8, 0xffffff, 0xdfe8ff, false, .8, 2.4, -1);
  nsCrunch(G.pos, 1.1); try { if (typeof cookieCrunch === 'function') cookieCrunch(1.6, G.pos); } catch (e) {} }
function nsTick(dt) { if (!NSNOW.fx) return; NSNOW.fx.tick(dt); if (_sbMat && !_sbMat.userData.slP && typeof slPatch === 'function') slPatch(_sbMat, 'snow');
  for (let i = NSDEAD.length - 1; i >= 0; i--) { const D = NSDEAD[i]; D.t += dt; D.api.tick(Math.min(.1, dt)); if (D.t > NSNOW.dead - .5) D.api.root.position.y -= dt * .9; if (D.t > NSNOW.dead) { scene.remove(D.api.root); D.api.dispose(); NSDEAD.splice(i, 1); } }
  /* gone without dying (culled, out of the world, handed to another phone): let the body go */
  for (let i = NSLIVE.length - 1; i >= 0; i--) { const L = NSLIVE[i]; if (L.G.alive && L.G.snow && L.G.snow.ns === L.api) continue; L.api.root.removeFromParent(); L.api.dispose(); NSLIVE.splice(i, 1); } }
/* the switch, live: every snowman standing gets the other body */
function nsSwap() { for (const G of golems) if (G.alive && (G.mech || golemPlain(G))) { if (G.snow && !!G.snow.ns === nsReady()) continue; const was = G.snow; if (was && was.ns) G.gait = was.gait0; G.snow = null;
    if (nsReady()) nsSkin(G); else if (SNOW.glb) { for (const c of [...G.m.children]) G.m.remove(c); snowSkin(G); } }
  if (!NSNOW.on && !SNOW.glb) snowLoad(); }
hurtGolem = (f => function (G, dmg, push, at) { const S = G && G.snow; if (!S || !S.ns || !G.alive || G.drop > 0) return f.apply(this, arguments);
  const head = nsHead(G, push, at), theirs = NET.on && NET.coop && netMirrored(G) && !NET.authOK; if (head && !theirs) { dmg *= NSNOW.headK; NSNOW.heads = (NSNOW.heads || 0) + 1; }
  const dir = nsLocal(G, push ? push.x : 0, push ? push.z : 0, new THREE.Vector3()); if (dir.lengthSq() > 1) dir.normalize(); S.hitD = dir; const p = at ? G.m.worldToLocal(at.clone()) : null;
  const r = f.call(this, G, dmg, push, at); if (G.alive) S.ns.nudge(p, dir, clamp(dmg, .4, 1.2), head); return r; })(hurtGolem);
setTimeout(() => {
  mechSkin = (f => function (G) { return nsReady() ? nsSkin(G) : f.apply(this, arguments); })(mechSkin);
  golemPose = (f => function (G, sp, dt) { return G.snow && G.snow.ns ? nsPose(G, sp, dt) : f.apply(this, arguments); })(golemPose);
  mechThink = (f => function (G) { const S = G.snow, A = S && S.ns; if (!A) return f.apply(this, arguments);
    if (A.stage === 1) { G.wind = 0; G.scd = Math.max(G.scd || 0, .6); }                            /* a head has no arms: it only bites */
    const w = G.wind || 0, n = SNOWB.length, r = f.apply(this, arguments); if (w > 0 && !(G.wind > 0)) { if (SNOWB.length > n) A.loosen(); else A.move('IDLE'); } return r; })(mechThink);
  mechBlowApart = (f => function (G, push) { return G.snow && G.snow.ns ? nsDie(G, push) : f.apply(this, arguments); })(mechBlowApart);
  updateMechShots = (f => function (dt) { const r = f.apply(this, arguments); try { nsTick(dt); } catch (e) { if (!NSNOW.err) { NSNOW.err = String(e); console.warn('[new snowmen] tick', e); } } return r; })(updateMechShots);
  if (NSNOW.on) nsLoad();
  if (window.JAX) window.JAX.newsnow = { NSNOW, NSLIVE, NSDEAD, swap: on => { NSNOW.on = on; if (on && !NSNOW.mod) nsLoad(); else nsSwap(); }, list: () => golems.filter(G => G.alive && G.snow && G.snow.ns), add: (x, z) => addGolem(x, z, 0), hurt: (...a) => hurtGolem(...a), at: p => bulletHit(...p) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'NEW SNOWMEN: ' + (NSNOW.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.newsnow2', NSNOW.on ? '0' : '1'); } catch (er) {} NSNOW.err = ''; window.JAX.newsnow.swap(!NSNOW.on); l(); }); perfRow('ENEMIES & BOTS', b); }, 0);
