/* ===== 12x_rescue: THE BALLOON RESCUE (DESIGN.md, 'Rescue = the BALLOON CARABINER')
   Step 1 (b137): the KIDS. Stand-in children (primitive, cute: a big head, a beanie with a pompom, a puffy coat, a scarf) put down
   a few metres from the snowmen, in the sieged streets. Each one cowers (crouched, arms over the head, trembling, peeking at the
   nearest snowman); when Santa comes close the kid stands up and waves both arms. A little HELP! bubble bobs over each one.
   Step 2 (b164): CLIP + TOSS. Walk up to a kid: a RESCUE button appears (right side of the HUD). Tap it: a carabiner snaps onto the kid's coat
   and a balloon (red / gold / candy-stripe) inflates; the kid is tossed up, then floats up slowly to RESCUE.floatH, swaying in the wind, legs
   kicking, hands up on the string, with a gold beacon beam + ring under them and a balloon icon on the map. Sounds: real recordings (CC0,
   audio/CREDITS.txt): rs_snap (an equipment click), rs_squeak (a balloon being stretched), rs_pop (kept for step 3).
   Step 3 (b168): COLLECT BY SLEIGH. Riding the sleigh within RESCUE.collectR of a kid in the air: the balloon pops, the kid flies into the sack
   (a quick arc into the sleigh, shrinking), lane E's recorded children's cheer, a '+1 RESCUED' toast and a RESCUED counter on the HUD.
   Reads lane E's exported sleigh state only (JETV.ride / JETV.pos); no edits to 05q_sleigh*.
   The RESCUED counter keeps through a match and resets on a new one (the title -> play edge).
   States: wait -> clip -> up -> float -> sack (collected). Open questions are switches, default OFF: RESCUE.popOn (snowballs
   pop a floating kid's balloon: the kid drops back down), RESCUE.driftOn (a kid not collected in RESCUE.driftT s drifts away, lost).
   The clip / toss / float and the collect-by-sleigh (step 3) build on these records: KIDS[i] = { m, pos, rig, state, ... }.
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
  /* step 2: the clip + toss + float (metres, seconds) */
  clipR: 2.6,         /* the RESCUE button shows within this of a waiting kid */
  clipT: .45,         /* the snap + the balloon inflating, before the toss */
  tossV: 6.5,         /* the toss: upward speed */
  rise: 1.1,          /* then the float's own climb speed */
  riseK: 1.6,         /* how fast the toss speed eases into the climb (exp damping) */
  floatH: 9,          /* the safe height above the ground he was standing on */
  sway: .55, swayT: 3.4, bob: .14,  /* the wind: side-to-side metres, period; vertical bob */
  balloonR: .42, stringL: 1.05,
  balloons: ['red', 'gold', 'candy'],
  beaconH: 1, beaconCol: 0xffd36a, mapCol: '#ffd36a',
  popOn: false,       /* (open question, OFF) snowballs pop a floating kid's balloon: the kid drops back down */
  driftOn: false,     /* (open question, OFF) a kid not collected in driftT s drifts away, lost */
  driftT: 60,
  vol: { snap: .8, squeak: .55, pop: .8, cheer: .7 },
  /* step 3: the collect */
  collectR: 3.2,      /* the sleigh this close to a kid in the air collects them */
  sackT: .45,         /* the hop into the sack */
  sackUp: .6,         /* the sack's height over the sleigh's origin */
  /* (b170) lane B's rescue_toss clip (upper body, Santa + elves): played on RESCUE when the hero's rig has it; the kid is held on the clip until
     tossRelease s into it, then launched. null = 45 % of the clip (until lane B gives the release frame) */
  tossRelease: 1.0,   /* lane B b171: the kid leaves the hands 1.00 s in (frame 24 of 30 at 24 fps) */
  rideA: .3,          /* until then the hands are at the belt (the clip-on): the kid rides the hands' midpoint from here to the release */
  rideIn: .12,        /* the ease onto the hands (s) */
  holdY: .5,          /* the hands hold the kid this far above its feet (the waist) */
  handK: .6,          /* x the hands' own velocity added to the launch */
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
/* (b215, perf: his phone 12-24 fps) a kid is SIX merged, vertex-coloured meshes (chest, head + hat, two arms, two legs), not ~25 parts: ~6 draws instead of
   ~25, and only the chest casts a shadow. kidPart collects a transformed, coloured copy of a part's geometry into a group's list; kidBake merges each list */
let _kidVC = null;
function kidPart(L, geo, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const n = g.attributes.position.count, C = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); L.push(g); return g; }
function kidBake(L, par, shadow) { const geo = mergeGeometries(L); for (const g of L) g.dispose(); const me = new THREE.Mesh(geo, _kidVC || (_kidVC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 }))); me.castShadow = !!shadow; par.add(me); return me; }
/* the HELP! bubble: one canvas texture shared by all, a sprite per kid */
function kidBubbleTex() { if (KIDM.bub) return KIDM.bub; const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#3a1410'; g.lineWidth = 8; g.beginPath();
  const r = 34, x0 = 10, y0 = 10, x1 = 246, y1 = 116; g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r);
  g.lineTo(150, y1); g.lineTo(118, 150); g.lineTo(112, y1); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d8322c'; g.font = '900 64px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HELP!', 128, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; KIDM.bub = t; return t; }

function kidBuild(col) { const G = kidGeo(), ri = a => (Math.random() * a.length) | 0;
  const ci = col || [ri(RESCUE.coats), ri(RESCUE.skins), ri(RESCUE.hats), ri(RESCUE.coats)]; if (ci[3] === ci[0]) ci[3] = (ci[3] + 1) % RESCUE.coats.length;   /* the colour indices: sent to the other phones */
  const coat = RESCUE.coats[ci[0]], skin = RESCUE.skins[ci[1]], hatC = RESCUE.hats[ci[2]], scarfC = RESCUE.coats[ci[3]], pants = 0x2a2f45, dark = 0x1b1410;
  const root = new THREE.Group(), hip = new THREE.Group(), chest = new THREE.Group(), head = new THREE.Group(); root.add(hip); hip.add(chest); chest.add(head);
  hip.position.y = .36; chest.position.y = .08; head.position.y = .42;
  const LC = [], LH = [];
  kidPart(LC, G.body, coat, 0, .17, 0); kidPart(LC, G.scarf, scarfC, 0, .33, 0, Math.PI / 2); kidPart(LC, G.tail, scarfC, .07, .22, .13, 0, 0, .25);
  kidPart(LH, G.head, skin, 0, 0, 0);
  for (const s of [-1, 1]) { kidPart(LH, G.eye, dark, s * .072, .02, .175); kidPart(LH, G.shine, 0xffffff, s * .072 + .012, .034, .203); kidPart(LH, G.brow, dark, s * .074, .085, .18, 0, 0, s * -.45);
    kidPart(LH, G.cheek, 0xf08a8a, s * .12, -.045, .14, 0, 0, 0, 1, .6, .4); }
  kidPart(LH, G.mouth, 0x5a1a1a, 0, -.085, .182, 0, 0, 0, .85, 1.15, .45);
  { const hm = new THREE.Matrix4().compose(new THREE.Vector3(0, .035, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, 0, 0)), new THREE.Vector3(1, 1, 1));   /* the beanie, tilted back a touch */
    for (const g of [kidPart([], G.hat, hatC, 0, 0, 0), kidPart([], G.cuff, 0xffffff, 0, .01, 0, Math.PI / 2), kidPart([], G.pom, 0xffffff, 0, .22, 0)]) { g.applyMatrix4(hm); LH.push(g); } }
  kidBake(LC, chest, true); kidBake(LH, head, false); const hat = head;
  const limb = (geo, c, endGeo, endC, x, y, len, par, boot) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); par.add(piv); const L = [];
    kidPart(L, geo, c, 0, -len * .5, 0); if (!boot) kidPart(L, endGeo, endC, 0, -len, 0); const m = kidBake(L, piv, false);
    if (boot) { const bp = new THREE.Group(); bp.position.set(0, -len, .03); piv.add(bp); kidBake([kidPart([], endGeo, endC, 0, 0, 0)], bp, false); } return piv; };   /* a leg's boot is its own pivot (it flexes when he cowers) */
  const armL = limb(G.arm, coat, G.mitt, scarfC, .19, .3, .26, chest), armR = limb(G.arm, coat, G.mitt, scarfC, -.19, .3, .26, chest);
  const legL = limb(G.leg, pants, G.boot, dark, .085, 0, .3, hip, true), legR = limb(G.leg, pants, G.boot, dark, -.085, 0, .3, hip, true);
  const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: kidBubbleTex(), transparent: true, depthWrite: false }));
  bub.scale.set(RESCUE.bubbleW, RESCUE.bubbleW * .625, 1); bub.position.y = RESCUE.bubbleY; bub.renderOrder = 5; root.add(bub);
  root.scale.setScalar(RESCUE.scale);
  return { root, rig: { hip, chest, head, armL, armR, legL, legR, hat }, bub, col: ci }; }

function kidSpot(G) { for (let k = 0; k < 10; k++) { const a = Math.random() * 6.283, d = RESCUE.near[0] + Math.random() * (RESCUE.near[1] - RESCUE.near[0]);
    let x = G.pos.x + Math.cos(a) * d, z = G.pos.z + Math.sin(a) * d; try { const c = golemClearSpot(x, z); x = c[0]; z = c[1]; } catch (e) {}
    if (KIDS.some(K => Math.hypot(K.pos.x - x, K.pos.z - z) < RESCUE.gap)) continue;
    if (player && Math.hypot(player.pos.x - x, player.pos.z - z) < 4) continue;
    const y = groundUnder(x, z, 40); if (!isFinite(y)) continue; return [x, y, z]; }
  return null; }
function kidAdd(G) { const s = kidSpot(G); if (!s) return null; const B = kidBuild();
  B.root.position.set(s[0], s[1], s[2]); scene.add(B.root);
  const K = { m: B.root, pos: B.root.position, rig: B.rig, bub: B.bub, col: B.col, snow: G, state: 'wait', t: Math.random() * 9, yaw: Math.atan2(G.pos.x - s[0], G.pos.z - s[2]), wave: 0, id: ++KIDM.made, ph: Math.random() * 6.283 };
  B.root.rotation.y = K.yaw; KIDS.push(K); return K; }
function kidRemove(K) { try { kidBalloonDrop(K); } catch (e) {} const i = KIDS.indexOf(K); if (i >= 0) KIDS.splice(i, 1); if (K.m.parent) K.m.parent.remove(K.m); try { K.bub.material.dispose(); } catch (e) {} }
function kidsClear() { while (KIDS.length) kidRemove(KIDS[KIDS.length - 1]); }

function kidSpawnTick(dt) { KIDM.cd -= dt; if (KIDM.cd > 0) return; KIDM.cd = RESCUE.spawnCd;
  if (KIDS.filter(K => K.state === 'wait').length >= RESCUE.kids || typeof golems === 'undefined') return;
  const S = golems.filter(G => G && G.alive && G.snow && G.pos && G.nsrc == null && KIDS.filter(K => K.snow === G).length < RESCUE.perSnow);   /* online: only near my own snowmen (a mirrored one is another phone's: it puts its kids there) */ if (!S.length) return;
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


/* ---- step 2: THE BALLOON, the carabiner, the beacon ---- */
function kidBalloonTex(kind) { const k = 'bt_' + kind; if (KIDM[k]) return KIDM[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  if (kind === 'candy') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#d8222e'; for (let x = -128; x < 256; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 24 + 128, 128); g.lineTo(x + 128, 128); g.closePath(); g.fill(); } }
  else { g.fillStyle = kind === 'gold' ? '#f2b632' : '#d8222e'; g.fillRect(0, 0, 256, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; KIDM[k] = t; return t; }
function kidBalloon(K, ki) { const kind = RESCUE.balloons[ki != null ? ki : (Math.random() * RESCUE.balloons.length) | 0], R = RESCUE.balloonR, G = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: kidBalloonTex(kind), roughness: .25, metalness: kind === 'gold' ? .55 : .05, emissive: kind === 'gold' ? 0x3a2400 : 0x200000 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 16), mat); b.scale.set(1, 1.18, 1); b.position.y = R * 1.18; b.castShadow = true; G.add(b);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(R * .14, R * .2, 8), mat); knot.position.y = R * .02; knot.rotation.x = Math.PI; G.add(knot);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(R * .16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); shine.position.set(-R * .38, R * 1.65, R * .62); G.add(shine);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 4), new THREE.MeshBasicMaterial({ color: 0xf4f0e8 })); /* the string: unit length, scaled to fit each frame */
  const clip = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 6, 14, Math.PI * 1.7), new THREE.MeshStandardMaterial({ color: 0xc8ccd4, metalness: .9, roughness: .3 }));   /* the carabiner, on his coat's back */
  clip.position.set(0, .78, -.17); clip.rotation.y = Math.PI / 2; K.m.add(clip);
  G.scale.setScalar(.01); K.m.add(G); K.m.add(str);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: RESCUE.beaconCol, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 6, 32), new THREE.MeshBasicMaterial({ color: RESCUE.beaconCol, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = Math.PI / 2; beam.visible = ring.visible = false; scene.add(beam); scene.add(ring);
  K.bal = { G, b, str, clip, beam, ring, kind, mat }; }
function kidBalloonDrop(K) { const B = K.bal; if (!B) return; for (const o of [B.G, B.str, B.clip]) if (o.parent) o.parent.remove(o); for (const o of [B.beam, B.ring]) if (o.parent) o.parent.remove(o); K.bal = null; }
/* the string from the carabiner up to the knot, and the balloon lagging the sway (a little behind, tilted with the wind) */
function kidBalloonPose(K, dt, grow) { const B = K.bal; if (!B) return; const R = RESCUE;
  const lean = K.wind || 0; B.G.scale.setScalar(Math.max(.01, grow)); B.G.position.set(lean * .35, .95 + R.stringL * Math.min(1, grow * 1.4), -.12); B.G.rotation.z = -lean * .25;
  const a = new THREE.Vector3(0, .8, -.17), b = B.G.position, mid = a.clone().add(b).multiplyScalar(.5), L = a.distanceTo(b);
  B.str.position.copy(mid); B.str.scale.set(1, Math.max(.01, L), 1); B.str.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
function kidBeacon(K) { const B = K.bal; if (!B) return; const on = K.state === 'up' || K.state === 'float'; B.beam.visible = B.ring.visible = on; if (!on) return;
  const h = Math.max(.1, K.pos.y - K.gy); B.beam.position.set(K.pos.x, K.gy + h / 2, K.pos.z); B.beam.scale.set(1, h, 1);
  const p = .5 + .5 * Math.sin(K.t * 4); B.ring.position.set(K.pos.x, K.pos.y + .45, K.pos.z); B.ring.scale.setScalar(1 + p * .25); B.ring.material.opacity = .45 + .4 * p; B.beam.material.opacity = .14 + .1 * p; }

/* ---- step 2: the CLIP (the button) ---- */
function rescueNear() { const P = player; if (!P || (typeof JETV !== 'undefined' && JETV.ride) || P.kd) return null; let best = null, bd = RESCUE.clipR;
  for (const K of KIDS) { if (K.state !== 'wait') continue; const d = Math.hypot(P.pos.x - K.pos.x, P.pos.z - K.pos.z); if (d < bd && Math.abs(P.pos.y - K.pos.y) < 1.6) { bd = d; best = K; } } return best; }
function rescueBtn() { if (KIDM.btn) return KIDM.btn; const b = document.createElement('div'); b.id = 'rsBtn';
  b.innerHTML = '<svg viewBox="0 0 24 32" width="22" height="28"><ellipse cx="12" cy="11" rx="8.5" ry="10" fill="#e8323a" stroke="#fff3" stroke-width="1"/><path d="M12 21 l-2 3 h4z" fill="#e8323a"/><path d="M12 24 q-3 4 0 7" stroke="#fff" stroke-width="1.4" fill="none"/><ellipse cx="8.5" cy="7" rx="2" ry="3" fill="#fff8"/></svg><span>RESCUE</span>';
  b.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 16px);bottom:44%;width:74px;height:74px;border-radius:50%;border:2px solid #ffd36a;background:rgba(70,10,16,.62);color:#fff4dc;display:none;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:800 11px ui-rounded,system-ui,sans-serif;letter-spacing:.5px;z-index:41;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 10px #ffd36a88';
  const go = e => { e.preventDefault(); e.stopPropagation(); const K = rescueNear(); if (K) rescueClip(K); };
  b.addEventListener('pointerdown', go); b.addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true }); document.body.appendChild(b); KIDM.btn = b; return b; }
function rescueBtnTick() { const b = rescueBtn(), K = (typeof selecting !== 'undefined' && selecting) ? null : rescueNear(), on = !!K; if (on !== !!KIDM.btnOn) { KIDM.btnOn = on; b.style.display = on ? 'flex' : 'none'; }
  if (on) b.style.transform = 'scale(' + (1 + .05 * Math.sin(performance.now() / 160)).toFixed(3) + ')'; }
function rescueClip(K, remote) { if (!K || K.state !== 'wait') return; if (K.mir) { rsnClipAsk(K); return; } K.state = 'clip'; K.st = 0; { const L = remote ? 0 : rescueTossLen(); K.clipT = L > 0 ? (RESCUE.tossRelease != null ? RESCUE.tossRelease : L * .45) : RESCUE.clipT; if (L > 0) { RSC.tossT = 0; K.toss = 1; rescueFace(K); } }   /* remote = another player's request: no toss on my Santa */ K.gy = K.pos.y; K.home = new THREE.Vector3(K.pos.x, K.pos.y, K.pos.z); K.vy = 0; K.bub.visible = false; kidBalloon(K);
  try { sfxSet('rs_snap', RESCUE.vol.snap, .95, 1.05, K.pos); } catch (e) {} setTimeout(() => { try { sfxSet('rs_squeak', RESCUE.vol.squeak, .95, 1.08, K.pos); } catch (e) {} }, 90);
  try { if (typeof haptic === 'function') haptic(15); } catch (e) {} RESCUE.clipped = (RESCUE.clipped || 0) + 1; }
/* the hanging pose: hands up on the string, legs kicking, the body swinging a little under the balloon */
function kidHangPose(K, dt, kick) { const R = K.rig, t = K.t;
  R.hip.position.set(0, .36, 0); R.hip.rotation.x = 0; R.chest.rotation.set(-.05, 0, Math.sin(t * 2.3 + K.ph) * .06);
  R.head.rotation.set(-.35 + Math.sin(t * 1.7) * .08, Math.sin(t * .9 + K.ph) * .35, 0);
  R.armL.rotation.set(-.2, 0, 2.75); R.armR.rotation.set(-.2, 0, -2.75);
  const k = Math.sin(t * 8.5 + K.ph) * .7 * kick; R.legL.rotation.set(k - .15, 0, .08); R.legR.rotation.set(-k - .15, 0, -.08); for (const L of [R.legL, R.legR]) L.children[1].rotation.x = 0;
  K.m.rotation.z = -(K.wind || 0) * .18; }
function rescueStep(K, dt) { const R = RESCUE; K.t += dt; K.st = (K.st || 0) + dt;
  if (K.state === 'clip') { const u = Math.min(1, K.st / (K.clipT || R.clipT)); if (K.toss) rescueRide(K, dt); kidHangPose(K, dt, .3); kidBalloonPose(K, dt, u);
    if (u >= 1) { K.state = 'up'; K.vy = R.tossV; K.st = 0; if (K.toss && K.hv) { K.vy += Math.max(0, K.hv.y) * R.handK; K.hvx = K.hv.x * R.handK; K.hvz = K.hv.z * R.handK; K.home.set(K.pos.x, K.pos.y, K.pos.z); } } }
  else if (K.state === 'up' || K.state === 'float') {
    const wph = K.t * 6.283 / R.swayT + K.ph; K.wind = Math.sin(wph);
    if (K.hvx || K.hvz) { K.home.x += (K.hvx || 0) * dt; K.home.z += (K.hvz || 0) * dt; const d = Math.exp(-2.5 * dt); K.hvx *= d; K.hvz *= d; }
    if (K.state === 'up') { K.vy += (R.rise - K.vy) * (1 - Math.exp(-R.riseK * dt)); K.pos.y += K.vy * dt; if (K.pos.y >= K.gy + R.floatH) { K.state = 'float'; K.st = 0; K.fy = K.gy + R.floatH; } }
    else K.pos.y = K.fy + Math.sin(K.t * 1.3 + K.ph) * R.bob;
    const sw = Math.min(1, (K.pos.y - K.gy) / 3) * R.sway; K.pos.x = K.home.x + Math.sin(wph) * sw; K.pos.z = K.home.z + Math.cos(wph * .7) * sw * .6;
    kidHangPose(K, dt, 1); kidBalloonPose(K, dt, 1);
    { const S = rescueSleigh(); if (S && !K.mir && Math.hypot(S.x - K.pos.x, S.y - (K.pos.y + .5), S.z - K.pos.z) < R.collectR) { rescueCollect(K); return; } }
    if (R.driftOn && K.state === 'float' && K.st > R.driftT) { K.state = 'lost'; K.st = 0; }
    if (R.popOn && typeof SNOWB !== 'undefined' && K.bal) { const bp = K.bal.b.getWorldPosition(new THREE.Vector3()); for (const S of SNOWB) if (S.p.distanceTo(bp) < R.balloonR * 1.3 + .2) { rescuePop(K, true); break; } } }
  else if (K.state === 'sack') { rescueSackStep(K, dt); return; }
  else if (K.state === 'lost') { K.pos.y += 2.5 * dt; K.pos.x += dt * 1.2; kidHangPose(K, dt, 1); kidBalloonPose(K, dt, 1); if (K.st > 6) { kidBalloonDrop(K); kidRemove(K); return; } }
  else if (K.state === 'drop') { K.vy -= 18 * dt; K.pos.y += K.vy * dt; if (K.pos.y <= K.gy) { K.pos.y = K.gy; K.state = 'wait'; K.bub.visible = true; K.m.rotation.z = 0; } }
  kidBeacon(K); }
/* a balloon pops (step 3's collect uses it too): drop = the kid falls back to the street (the popOn switch) */
function rescuePop(K, drop) { try { sfxSet('rs_pop', RESCUE.vol.pop, .95, 1.05, K.pos); } catch (e) {} kidBalloonDrop(K); if (drop) { K.state = 'drop'; K.vy = 0; } }

/* ---- step 3: COLLECT BY SLEIGH ---- */
const RSC = { saved: 0, chip: null, shown: -1, tossT: -1 };
function rescueSleigh() { return typeof JETV !== 'undefined' && JETV.ride && JETV.pos ? JETV.pos : null; }
function rescueCollect(K) { rescuePop(K, false); K.state = 'sack'; K.st = 0; K.from = K.pos.clone(); K.m.rotation.z = 0;
  setTimeout(() => { try { sfxSet('dv_cheer', RESCUE.vol.cheer, .97, 1.08); } catch (e) {} }, 120);
  RSC.saved++; RESCUE.saved = RSC.saved; try { if (typeof lootToast === 'function') lootToast('+1 RESCUED', 0xffd36a); } catch (e) {} try { if (typeof haptic === 'function') haptic(25); } catch (e) {} }
function rescueSackStep(K, dt) { const S = rescueSleigh() || K.from, u = Math.min(1, K.st / RESCUE.sackT), e = u * u * (3 - 2 * u);
  K.pos.lerpVectors(K.from, new THREE.Vector3(S.x, S.y + RESCUE.sackUp, S.z), e); K.pos.y += Math.sin(u * Math.PI) * 1.2;
  K.m.scale.setScalar(RESCUE.scale * (1 - .75 * e)); K.m.rotation.y += dt * 9; kidHangPose(K, dt, 1);
  if (u >= 1) kidRemove(K); }
function rescueChip() { if (!RSC.chip) { const d = document.createElement('div'); d.id = 'rsCount';
    d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%);padding:3px 10px 3px 8px;border-radius:12px;border:1.5px solid #ffd36a;background:rgba(70,10,16,.6);color:#fff4dc;font:800 12px ui-rounded,system-ui,sans-serif;letter-spacing:.5px;z-index:39;display:none;pointer-events:none;align-items:center;gap:5px';
    d.innerHTML = '<svg viewBox="0 0 24 32" width="11" height="15"><ellipse cx="12" cy="11" rx="8.5" ry="10" fill="#ffd36a"/><path d="M12 21 q-3 5 0 10" stroke="#fff" stroke-width="1.6" fill="none"/></svg><span></span>'; document.body.appendChild(d); RSC.chip = d; }
  const n = rsnCount(), team = rsnOn() && NET.match && NET.match.teams, on = n > 0 && !(typeof selecting !== 'undefined' && selecting); RSC.chip.style.display = on ? 'flex' : 'none';
  if (on && RSC.shown !== n) { RSC.shown = n; RSC.chip.lastChild.textContent = (team ? 'TEAM RESCUED ' : 'RESCUED ') + n; RSC.chip.animate([{ transform: 'translateX(-50%) scale(1.35)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 320, easing: 'ease-out' }); } }

/* (b170) A NEW MATCH = the title -> play edge (selecting true -> false): the RESCUED counter and any kids left from the last match reset; it keeps through a match */
function rescueMatchEdge() { const sel = typeof selecting !== 'undefined' && !!selecting; if (RSC.wasSel === true && !sel) { RSC.saved = 0; RESCUE.saved = 0; RSC.shown = -1; kidsClear(); RSC.matches = (RSC.matches || 0) + 1; } RSC.wasSel = sel; }
/* (b170) THE TOSS CLIP: while RSC.tossT runs, rescue_toss owns the upper layer (08 animate calls this after gatUpper) */
function rescueUpper(P, up, over) { if (!(RSC.tossT >= 0) || !act.rescue_toss) return; for (const k in up) up[k] = 0; up.rescue_toss = 1; }
function rescueTossLen() { const A = typeof act !== 'undefined' && act.rescue_toss; return A ? A.up.getClip().duration : 0; }
function rescueTossTick(dt) { if (!(RSC.tossT >= 0)) return; RSC.tossT += dt; if (RSC.tossT >= rescueTossLen()) RSC.tossT = -1; }

/* ---- (b176, the multiplayer audit) ONLINE CO-OP: the kids, their balloons, the collect, the counter ----
   Every phone OWNS the kids it put down (only near its own snowmen: a mirrored snowman is another phone's) and streams them, RNET.hz times a second, to the
   others ('rk': id, where, facing, state, colours, balloon); the others draw MIRRORS (K.mir = the owner's id), eased to the stream, posed locally from the
   state. A RESCUE tap on a mirror asks its owner ('rc'); the owner clips it and the stream carries the balloon. A sleigh passing a mirror in the air CLAIMS it
   ('rv'): the claimer is credited, its owner sends it into the sack. The RESCUED counter: each player's own in co-op; in team play (a match with teams) the
   chip shows the TEAM's total (each phone tells its count, 'rn'). The owner leaving takes its kids with it (its mirrors go). */
const RNET = { hz: 5, t: 0, cnt: {}, gone: new Set(), sentN: -1 };
const RSN_ST = { wait: 'w', clip: 'c', up: 'u', float: 'f', sack: 's', lost: 'l', drop: 'd' }, RSN_ST2 = Object.fromEntries(Object.entries(RSN_ST).map(([a, b]) => [b, a]));
function rsnOn() { return typeof NET !== 'undefined' && NET.on && NET.coop && NET.myId != null; }
function rsnTick(dt) { if (!rsnOn()) { for (const K of KIDS.slice()) if (K.mir) kidRemove(K); return; }
  RNET.t -= dt; if (RNET.t > 0) return; RNET.t = 1 / RNET.hz; if (!Object.keys(NET.peers).length) return;
  const L = []; for (const K of KIDS) { if (K.mir || K.state === 'sack') continue; L.push([K.id, +K.pos.x.toFixed(2), +K.pos.y.toFixed(2), +K.pos.z.toFixed(2), +K.yaw.toFixed(2), RSN_ST[K.state] || 'w', ...K.col, K.bal ? RESCUE.balloons.indexOf(K.bal.kind) : -1]); }
  netEv('rk', { L }); if (RNET.sentN !== RSC.saved) { RNET.sentN = RSC.saved; netEv('rn', { n: RSC.saved }); } }
function rsnIn(src, L) { const now = performance.now(), have = new Set();
  for (const e of L) { const [n, x, y, z, yaw, st] = e, key = src + '|' + n; have.add(key); if (RNET.gone.has(key)) continue; let K = KIDS.find(k => k.mir === src && k.id === n);
    if (!K) { const B = kidBuild(e.slice(6, 10)); B.root.position.set(x, y, z); scene.add(B.root); K = { m: B.root, pos: B.root.position, rig: B.rig, bub: B.bub, col: B.col, snow: null, state: 'wait', t: Math.random() * 9, yaw, wave: 0, id: n, ph: Math.random() * 6.283, mir: src, gy: y }; KIDS.push(K); }
    K.tgt = [x, y, z]; K.tyaw = yaw; K.seen = now; const ns = RSN_ST2[st] || 'wait';
    if (ns !== 'wait' && ns !== 'drop' && !K.bal && e[10] >= 0) { kidBalloon(K, e[10]); K.bub.visible = false; try { sfxSet('rs_snap', RESCUE.vol.snap * .7, .95, 1.05, K.pos); } catch (er) {} }
    if ((ns === 'wait' || ns === 'drop') && K.bal) { rescuePop(K, false); K.bub.visible = true; }
    if (ns === 'wait' && K.state !== 'wait') K.gy = y; K.state = ns; }
  for (const K of KIDS.slice()) if (K.mir === src && !have.has(src + '|' + K.id) && K.state !== 'sack') { if (K.bal) rescuePop(K, false); kidRemove(K); } }
function rsnMirStep(K, dt) { K.t += dt; if (K.state === 'sack') { K.st = (K.st || 0) + dt; rescueSackStep(K, dt); return; }
  if (performance.now() - (K.seen || 0) > 3000 || !NET.peers[K.mir]) { kidRemove(K); return; }
  const k = 1 - Math.exp(-8 * dt); if (K.tgt) { K.pos.x += (K.tgt[0] - K.pos.x) * k; K.pos.y += (K.tgt[1] - K.pos.y) * k; K.pos.z += (K.tgt[2] - K.pos.z) * k; }
  if (K.state === 'wait') { K.yaw = K.tyaw != null ? K.tyaw : K.yaw; kidPose(K, dt); return; }
  K.wind = Math.sin(K.t * 6.283 / RESCUE.swayT + K.ph); kidHangPose(K, dt, K.state === 'clip' ? .3 : 1); kidBalloonPose(K, dt, 1); kidBeacon(K);
  { const S = rescueSleigh(); if (S && (K.state === 'up' || K.state === 'float') && Math.hypot(S.x - K.pos.x, S.y - (K.pos.y + .5), S.z - K.pos.z) < RESCUE.collectR) rsnClaim(K); } }
function rsnClipAsk(K) { if (K.asked && performance.now() - K.asked < 1500) return; K.asked = performance.now(); if (rescueTossLen() > 0) { RSC.tossT = 0; rescueFace(K); }   /* the gesture plays here; the owner lifts the kid */ netEv('rc', { to: K.mir, n: K.id }); try { sfxSet('rs_snap', RESCUE.vol.snap, .95, 1.05, K.pos); } catch (e) {} try { if (typeof haptic === 'function') haptic(15); } catch (e) {} }
function rsnClaim(K) { const key = K.mir + '|' + K.id; RNET.gone.add(key); netEv('rv', { to: K.mir, n: K.id }); rescueCollect(K); }
setTimeout(() => {
  if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { const e = m && m.e; if (e === 'rk' || e === 'rc' || e === 'rv' || e === 'rn') { try { const src = String(m.id), me = String(NET.myId);
      if (e === 'rk') rsnIn(src, m.L || []);
      else if (e === 'rn') RNET.cnt[src] = +m.n || 0;
      else if (String(m.to) === me) { const K = KIDS.find(k => !k.mir && k.id === m.n); if (K) { if (e === 'rc' && K.state === 'wait') rescueClip(K, true); else if (e === 'rv' && (K.state === 'up' || K.state === 'float')) { rescuePop(K, false); K.state = 'sack'; K.st = 0; K.from = K.pos.clone(); } } }
    } catch (er) { if (!RNET.err) { RNET.err = 1; console.warn('rescue net', er); } } return; } return f.apply(this, arguments); })(netEvent3);
}, 0);
/* the chip's number: my own (co-op), or my team's total (a match with teams) */
function rsnCount() { if (!rsnOn() || !(NET.match && NET.match.teams) || typeof netMate !== 'function') return RSC.saved; let n = RSC.saved; for (const id in RNET.cnt) if (NET.peers[id] && netMate(id)) n += RNET.cnt[id]; return n; }

/* (b177) lane B's rescue_toss: the kid rides the midpoint of his two hand mounts (weapon_root_right / _left, the fist centres) from RESCUE.rideA s to the
   release, held at the waist (RESCUE.holdY), facing him; the hands' velocity is measured for the launch */
function rescueFace(K) { const P = player; if (!P) return; P.yaw = Math.atan2(K.pos.x - P.pos.x, K.pos.z - P.pos.z); }
function rescueHands() { const rec = typeof charId !== 'undefined' && RECS[charId]; if (!rec || !model || model !== rec.scene) return null;
  if (!RSC.hands || RSC.handsRec !== rec) { let r = null, l = null; rec.scene.traverse(o => { if (o.name === 'weapon_root_right') r = r || o; else if (o.name === 'weapon_root_left') l = l || o; }); RSC.hands = r && l ? [r, l] : null; RSC.handsRec = rec; }
  return RSC.hands; }
function rescueRide(K, dt) { const H = rescueHands(), t = RSC.tossT; if (!H || !(t >= 0)) return; const R = RESCUE;
  model.updateMatrixWorld(true); const a = H[0].getWorldPosition(new THREE.Vector3()), b = H[1].getWorldPosition(new THREE.Vector3()), m = a.add(b).multiplyScalar(.5);
  if (K.hp0 && dt > 0) { const v = m.clone().sub(K.hp0).divideScalar(dt); K.hv = K.hv ? K.hv.lerp(v, 1 - Math.exp(-25 * dt)) : v; } K.hp0 = m.clone();
  const w = THREE.MathUtils.smoothstep(t, R.rideA, R.rideA + R.rideIn); if (w <= 0) return;
  K.pos.x = K.home.x + (m.x - K.home.x) * w; K.pos.y = K.home.y + (m.y - R.holdY - K.home.y) * w; K.pos.z = K.home.z + (m.z - K.home.z) * w;
  const P = player; K.yaw = Math.atan2(P.pos.x - K.pos.x, P.pos.z - K.pos.z); K.m.rotation.y = K.yaw; }

function rescueTick(dt) { rescueMatchEdge(); if (!RESCUE.on) { if (KIDS.length) kidsClear(); if (KIDM.btnOn) rescueBtnTick(); return; }
  if (typeof selecting !== 'undefined' && selecting) { if (KIDM.btnOn) rescueBtnTick(); if (RSC.chip) rescueChip(); return; }
  kidSpawnTick(dt); rescueBtnTick(); rescueChip(); rescueTossTick(dt);
  rsnTick(dt);
  for (const K of KIDS.slice()) { if (K.mir) { rsnMirStep(K, dt); continue; } if (K.state === 'wait') kidPose(K, dt); else rescueStep(K, dt); } }

setTimeout(() => {
  if (typeof update === 'function') update = (f => function (dt) { const r = f.apply(this, arguments); try { rescueTick(Math.min(.1, dt || 0)); } catch (e) { if (!RESCUE.err) { RESCUE.err = 1; console.warn('rescue', e); } } return r; })(update);
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lb = () => b.textContent = 'BALLOON RESCUE KIDS: ' + (RESCUE.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RESCUE.on = !RESCUE.on; try { localStorage.setItem('santa.rescue', RESCUE.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }
  /* the map: a balloon icon for every kid in the air (an arrow on the rim when off the map) */
  if (typeof mapMarks === 'function') mapMarks = (f => function (g, sx, sy, Cx, Cy, Rp, sc) { const r = f.apply(this, arguments); try { for (const K of KIDS) { if (K.state !== 'up' && K.state !== 'float') continue;
    let x = sx(K.pos.x, K.pos.z), y = sy(K.pos.x, K.pos.z); const dx = x - Cx, dy = y - Cy, L = Math.hypot(dx, dy), M = Rp - 7; if (Rp && L > M) { x = Cx + dx / L * M; y = Cy + dy / L * M; }
    const s = 3.2 * (sc || 1); g.beginPath(); g.ellipse(x, y - s * .6, s, s * 1.2, 0, 0, 6.2832); g.fillStyle = RESCUE.mapCol; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke();
    g.beginPath(); g.moveTo(x, y + s * .6); g.lineTo(x, y + s * 1.8); g.strokeStyle = '#fff'; g.stroke(); } } catch (e) {} return r; })(mapMarks);
  if (window.JAX) window.JAX.rescue = { RESCUE, KIDS, add: () => { const S = golems.filter(G => G.alive && G.snow); return S.length ? kidAdd(S[0]) : null; }, clear: kidsClear, near: rescueNear, RSC, collect: rescueCollect, clip: K => rescueClip(K || rescueNear()), pop: rescuePop };
}, 0);
