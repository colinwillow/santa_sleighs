/* ===== 12x_rescue: THE BALLOON RESCUE (DESIGN.md, 'Rescue = the BALLOON CARABINER')
   Step 1 (b137): the KIDS. Stand-in children (primitive, cute: a big head, a beanie with a pompom, a puffy coat, a scarf) put down
   a few metres from the snowmen, in the sieged streets. Each one cowers (crouched, arms over the head, trembling, peeking at the
   nearest snowman); when Santa comes close the kid stands up and waves both arms. A little HELP! bubble bobs over each one.
   The clip / toss / float (step 2) and the collect-by-sleigh (step 3) build on these records: KIDS[i] = { m, pos, rig, state, ... }.
   Switch: perf 'BALLOON RESCUE KIDS' (santa.rescue). Debug: JAX.rescue. ===== */
const RESCUE = {
  on: (() => { try { return localStorage.getItem('santa.rescue') !== '0'; } catch (e) { return true; } })(),
  kids: 6,            /* waiting kids in the world at once */
  perSnow: 1,         /* at most this many kids near one snowman */
  near: [3.2, 6],     /* a kid is put down this far from a snowman (m) */
  gap: 10,            /* no new kid within this of another kid (m) */
  spawnCd: 1.5,       /* seconds between new kids */
  scale: 1,           /* 1 = about 1.05 m tall standing */
  waveR: 9,           /* Santa this close: the kid stands and waves */
  bubbleR: 40,        /* the HELP! bubble shows within this (m) */
  bubbleY: 1.5, bubbleW: .8,
  tremble: .018,      /* cowering shake (m) */
  turnK: 6,           /* how fast a kid turns to face what it watches (exp damping) */
  coats: [0xd8322c, 0x2f8f4e, 0x2d6fd0, 0xf2b632, 0x8b4fc9, 0xe8732a],
  skins: [0xf6d2b8, 0xe8b894, 0xc98e62, 0x9a6440, 0x6e4428],
  hats: [0xffffff, 0xd8322c, 0x2f8f4e, 0x2d6fd0, 0xf2b632],
};
const KIDS = [];
const KIDM = { mats: null, geo: null, bub: null, cd: 0, made: 0 };

function kidMat(c) { const M = KIDM.mats || (KIDM.mats = new Map()); let m = M.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: .85, metalness: 0 }); M.set(c, m); } return m; }
function kidGeo() { if (KIDM.geo) return KIDM.geo; const T = THREE;
  KIDM.geo = {
    head: new T.SphereGeometry(.2, 18, 14), eye: new T.SphereGeometry(.034, 10, 8), shine: new T.SphereGeometry(.011, 6, 5), mouth: new T.SphereGeometry(.03, 10, 8),
    brow: new T.BoxGeometry(.06, .012, .012), cheek: new T.SphereGeometry(.032, 8, 6),
    hat: new T.SphereGeometry(.212, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), cuff: new T.TorusGeometry(.2, .035, 8, 22), pom: new T.SphereGeometry(.06, 10, 8),
    body: new T.CapsuleGeometry(.17, .2, 6, 14), scarf: new T.TorusGeometry(.12, .045, 8, 18), tail: new T.BoxGeometry(.07, .17, .03),
    arm: new T.CapsuleGeometry(.055, .2, 4, 8), mitt: new T.SphereGeometry(.062, 10, 8),
    leg: new T.CapsuleGeometry(.065, .2, 4, 8), boot: new T.BoxGeometry(.12, .09, .18),
  };
  return KIDM.geo; }
function kidMesh(g, m, x, y, z, par) { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.castShadow = true; par.add(me); return me; }
/* the HELP! bubble: one canvas texture shared by all, a sprite per kid */
function kidBubbleTex() { if (KIDM.bub) return KIDM.bub; const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#3a1410'; g.lineWidth = 8; g.beginPath();
  const r = 34, x0 = 10, y0 = 10, x1 = 246, y1 = 116; g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r);
  g.lineTo(150, y1); g.lineTo(118, 150); g.lineTo(112, y1); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d8322c'; g.font = '900 64px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HELP!', 128, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; KIDM.bub = t; return t; }

function kidBuild() { const G = kidGeo(), pick = a => a[(Math.random() * a.length) | 0];
  const coat = pick(RESCUE.coats), skin = pick(RESCUE.skins), hatC = pick(RESCUE.hats), scarfC = pick(RESCUE.coats.filter(c => c !== coat)), pants = 0x2a2f45, dark = 0x1b1410;
  const root = new THREE.Group(), hip = new THREE.Group(), chest = new THREE.Group(), head = new THREE.Group(); root.add(hip); hip.add(chest); chest.add(head);
  hip.position.y = .36; chest.position.y = .08; head.position.y = .42;
  kidMesh(G.body, kidMat(coat), 0, .17, 0, chest);
  kidMesh(G.scarf, kidMat(scarfC), 0, .33, 0, chest).rotation.x = Math.PI / 2; kidMesh(G.tail, kidMat(scarfC), .07, .22, .13, chest).rotation.z = .25;
  kidMesh(G.head, kidMat(skin), 0, 0, 0, head);
  for (const s of [-1, 1]) { const e = kidMesh(G.eye, kidMat(dark), s * .072, .02, .175, head); kidMesh(G.shine, kidMat(0xffffff), .012, .014, .028, e);
    kidMesh(G.brow, kidMat(dark), s * .074, .085, .18, head).rotation.z = s * -.45;
    const ck = kidMesh(G.cheek, kidMat(0xf08a8a), s * .12, -.045, .14, head); ck.scale.set(1, .6, .4); ck.castShadow = false; }
  const mo = kidMesh(G.mouth, kidMat(0x5a1a1a), 0, -.085, .182, head); mo.scale.set(.85, 1.15, .45);
  const hat = new THREE.Group(); hat.position.y = .035; hat.rotation.x = -.12; head.add(hat);
  kidMesh(G.hat, kidMat(hatC), 0, 0, 0, hat); kidMesh(G.cuff, kidMat(0xffffff), 0, .01, 0, hat).rotation.x = Math.PI / 2; kidMesh(G.pom, kidMat(0xffffff), 0, .22, 0, hat);
  const limb = (geo, mat, endGeo, endMat, x, y, len, par) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); par.add(piv); kidMesh(geo, mat, 0, -len * .5, 0, piv); kidMesh(endGeo, endMat, 0, -len, 0, piv); return piv; };
  const armL = limb(G.arm, kidMat(coat), G.mitt, kidMat(scarfC), .19, .3, .26, chest), armR = limb(G.arm, kidMat(coat), G.mitt, kidMat(scarfC), -.19, .3, .26, chest);
  const legL = limb(G.leg, kidMat(pants), G.boot, kidMat(dark), .085, 0, .3, hip), legR = limb(G.leg, kidMat(pants), G.boot, kidMat(dark), -.085, 0, .3, hip);
  for (const L of [legL, legR]) L.children[1].position.z = .03;
  const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: kidBubbleTex(), transparent: true, depthWrite: false }));
  bub.scale.set(RESCUE.bubbleW, RESCUE.bubbleW * .625, 1); bub.position.y = RESCUE.bubbleY; bub.renderOrder = 5; root.add(bub);
  root.scale.setScalar(RESCUE.scale);
  return { root, rig: { hip, chest, head, armL, armR, legL, legR, hat }, bub }; }

function kidSpot(G) { for (let k = 0; k < 10; k++) { const a = Math.random() * 6.283, d = RESCUE.near[0] + Math.random() * (RESCUE.near[1] - RESCUE.near[0]);
    let x = G.pos.x + Math.cos(a) * d, z = G.pos.z + Math.sin(a) * d; try { const c = golemClearSpot(x, z); x = c[0]; z = c[1]; } catch (e) {}
    if (KIDS.some(K => Math.hypot(K.pos.x - x, K.pos.z - z) < RESCUE.gap)) continue;
    if (player && Math.hypot(player.pos.x - x, player.pos.z - z) < 4) continue;
    const y = groundUnder(x, z, 40); if (!isFinite(y)) continue; return [x, y, z]; }
  return null; }
function kidAdd(G) { const s = kidSpot(G); if (!s) return null; const B = kidBuild();
  B.root.position.set(s[0], s[1], s[2]); scene.add(B.root);
  const K = { m: B.root, pos: B.root.position, rig: B.rig, bub: B.bub, snow: G, state: 'wait', t: Math.random() * 9, yaw: Math.atan2(G.pos.x - s[0], G.pos.z - s[2]), wave: 0, id: ++KIDM.made, ph: Math.random() * 6.283 };
  B.root.rotation.y = K.yaw; KIDS.push(K); return K; }
function kidRemove(K) { const i = KIDS.indexOf(K); if (i >= 0) KIDS.splice(i, 1); if (K.m.parent) K.m.parent.remove(K.m); try { K.bub.material.dispose(); } catch (e) {} }
function kidsClear() { while (KIDS.length) kidRemove(KIDS[KIDS.length - 1]); }

function kidSpawnTick(dt) { KIDM.cd -= dt; if (KIDM.cd > 0) return; KIDM.cd = RESCUE.spawnCd;
  if (KIDS.filter(K => K.state === 'wait').length >= RESCUE.kids || typeof golems === 'undefined') return;
  const S = golems.filter(G => G && G.alive && G.snow && G.pos && KIDS.filter(K => K.snow === G).length < RESCUE.perSnow); if (!S.length) return;
  kidAdd(S[(Math.random() * S.length) | 0]); }

/* the pose: cower (crouched, head tucked, mitts over the hat, trembling) <-> stand and wave; the head peeks at what scares it */
function kidPose(K, dt) { const R = K.rig, P = player, t = K.t += dt;
  const dP = P ? Math.hypot(P.pos.x - K.pos.x, P.pos.z - K.pos.z) : 99, waveTo = dP < RESCUE.waveR ? 1 : 0;
  K.wave += (waveTo - K.wave) * (1 - Math.exp(-4 * dt)); const w = K.wave, c = 1 - w;
  const look = waveTo && P ? P.pos : (K.snow && K.snow.alive ? K.snow.pos : null);
  if (look) { const want = Math.atan2(look.x - K.pos.x, look.z - K.pos.z); let d = want - K.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); K.yaw += d * (1 - Math.exp(-RESCUE.turnK * (waveTo ? 1 : .3) * dt)); }
  K.m.rotation.y = K.yaw;
  const sh = RESCUE.tremble * c, jx = Math.sin(t * 47 + K.ph) * sh, jz = Math.cos(t * 39) * sh;
  R.hip.position.set(jx, .36 - .17 * c + Math.abs(Math.sin(t * 7)) * .03 * w, jz); R.hip.rotation.x = .35 * c;
  R.chest.rotation.x = .45 * c - .05 * w; R.chest.rotation.z = Math.sin(t * 3.1 + K.ph) * .04 * c;
  const peek = Math.max(0, Math.sin(t * .9 + K.ph)) ** 4;
  R.head.rotation.x = .5 * c * (1 - peek * .8) - .15 * w; R.head.rotation.y = Math.sin(t * .6 + K.ph) * .25 * c * peek;
  R.legL.rotation.x = -1.2 * c; R.legR.rotation.x = -1.2 * c; R.legL.rotation.z = .12 * c; R.legR.rotation.z = -.12 * c;
  for (const L of [R.legL, R.legR]) L.children[1].rotation.x = 1.2 * c;
  const wv = Math.sin(t * 9 + K.ph);
  R.armL.rotation.set(-2.6 * c, 0, -.35 * c + (2.55 + wv * .45) * w); R.armR.rotation.set(-2.6 * c, 0, .35 * c - (2.55 - wv * .45) * w);
  const b = K.bub, cam = typeof camera !== 'undefined' ? camera : null, dc = cam ? cam.position.distanceTo(K.pos) : 0;
  b.visible = dc < RESCUE.bubbleR; if (b.visible) { const pulse = 1 + Math.sin(t * 5 + K.ph) * .06 + w * .12; b.scale.set(RESCUE.bubbleW * pulse, RESCUE.bubbleW * .625 * pulse, 1); b.position.y = RESCUE.bubbleY - .2 * c + Math.sin(t * 2.2 + K.ph) * .05; } }

function rescueTick(dt) { if (!RESCUE.on) { if (KIDS.length) kidsClear(); return; }
  if (typeof selecting !== 'undefined' && selecting) return;
  kidSpawnTick(dt);
  for (const K of KIDS) { if (K.state === 'wait') kidPose(K, dt); } }

setTimeout(() => {
  if (typeof update === 'function') update = (f => function (dt) { const r = f.apply(this, arguments); try { rescueTick(Math.min(.1, dt || 0)); } catch (e) { if (!RESCUE.err) { RESCUE.err = 1; console.warn('rescue', e); } } return r; })(update);
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lb = () => b.textContent = 'BALLOON RESCUE KIDS: ' + (RESCUE.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RESCUE.on = !RESCUE.on; try { localStorage.setItem('santa.rescue', RESCUE.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.rescue = { RESCUE, KIDS, add: () => { const S = golems.filter(G => G.alive && G.snow); return S.length ? kidAdd(S[0]) : null; }, clear: kidsClear };
}, 0);
