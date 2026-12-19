// ---------------------------------------------------------------- ENEMIES: CUBE GOLEMS (the little stone block creatures of his icon)
// Stone body + head + arms + stubby feet, glowing orange eyes. They wander, spot him inside GOLEM.see m, waddle after him and SHOVE
// him when close. 3 HP: a blast is 3 (dead), a pickaxe hit 1. They die by SHATTERING into their own stone blocks. Home golems drop
// back out of the sky GOLEM.respawn s later; chunk golems come and go with their chunk.
// (build 144, his: "it's mayhem -- I start out and get my ass kicked... you've gotta go FIND it; the big robot could be a boss"): nothing
// hostile spawns within QUIET.r m of her start; the robot lives far off as a boss; the Kasas + wasps out past the quiet ring.
const QUIET = { r: 38 };
// (Colin, Dec 6, the heat hunt: "try ONLINE WITH NO ROBOTS to compare") NO ROBOTS: no enemies at all -- no golems / robots / mechs / wasps / flyers / kasas /
// centipedes / spiders, no hives. The world's spawners are all quiet-ring gated (QUIET.r covers the world), every spawn function returns null (their
// callers already allow it), no hive is built. Read at load (perf ONLINE: NO ROBOTS, applies on reload; ?norob=1; a host's room setting: 11_net `nr`).
const NOROB = { on: (() => { try { return /[?&]norob=1\b/.test(location.search) || localStorage.getItem('santa.norob') === '1'; } catch (e) { return false; } })() };
if (NOROB.on) QUIET.r = 1e9;
const quietAt = (x, z) => (typeof TER !== 'undefined' && TER.on && TER.calm) || (typeof CP !== 'undefined' && CP.on) || Math.hypot(x - SLICE.spawn[0], z - SLICE.spawn[2]) < QUIET.r;   /* (12h TERRITORY: the plus is calm -- TER is a var, hoisted) */
const GOLEM = { space: .95, hp: 2, speed: 2.6, see: 18, reach: 1.25, shove: 7, shoveUp: 3.5, cd: 1.4, respawn: 14, half: .42, height: 1.3 };
const GOLEM_HOME = [[28, -9.5], [-28, 9.5], [-3, -27 + SLICE.dz], [4.5, -27.5 + SLICE.dz]]; // (build 619) beside the E / W avenues + the slice's tier (the quadrants are city again) // (build 607) two loop quarters + the slice's tier; the old sandbox spots are gone // the last two guard the slice's tier
const golems = [];
// THE GOLEM, detail pass (build 117, his: "make them a little more interesting, in line with the game") -- same size, same eyes + scowl: bevelled
// stone blocks in two tones (cbox, the kit's chamfered box), a heavier chest, shoulder boulders, chunky fists + feet, a mossy brow; and a GLOW
// mesh -- neon cracks down the chest + arms, a pulsing chest core, crystal shards on the back (golemGlow, one HDR material, it pulses)
// (build 121, his: "the little golems could use a rig so they actually walk instead of hobbling") THE GOLEM RIG: the same stone + glow, split into
// SIX parts on pivots -- torso (bobs + twists), head (on the neck), two arms (shoulder boulder + arm + fist, from the shoulder), two legs (leg + foot,
// from the hip) -- each part's geometry built round its own pivot (GOLEMRIG.piv). The walk is driven by distance travelled (golemPose).
const GOLEMRIG = { piv: { torso: [0, .32, 0], head: [0, .98, 0], armL: [.5, .95, 0], armR: [-.5, .95, 0], legL: [.2, .32, .02], legR: [-.2, .32, .02] } };
const golemParts = (() => {
  const part = (w, h, d, x, y, z, col, rz = 0, rx = 0) => { const g = cbox(w, h, d, Math.min(w, h, d) * .16).clone(); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z);
    const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    const c = new THREE.Color(col), cnt = n.attributes.position.count, a = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) { const v = .9 + Math.random() * .12; a[i * 3] = c.r * v; a[i * 3 + 1] = c.g * v; a[i * 3 + 2] = c.b * v; }
    n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
  const glow = (w, h, d, x, y, z, rz = 0, rx = 0, cone = 0) => { const g = cone ? new THREE.ConeGeometry(w, h, 5) : new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z);
    const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
  const ST = 0x6c6670, ST2 = 0x57525c, DK = 0x3b3640, MOSS = 0x4f7a34, P = GOLEMRIG.piv;
  const grp = (name, list, glows = []) => { const pv = P[name], mv = g => { g.translate(-pv[0], -pv[1], -pv[2]); return g; };
    return { stone: mergeGeometries(list.map(mv)), glow: glows.length ? mergeGeometries(glows.map(mv)) : null }; };
  return {
    torso: grp('torso', [part(.82, .44, .6, 0, .74, 0, ST), part(.7, .3, .52, 0, .43, .01, ST2), part(.16, .12, .1, .3, .66, -.3, ST2), part(.18, .14, .1, -.26, .82, -.3, ST2)],
      [glow(.03, .3, .02, .12, .76, .305, .35), glow(.03, .22, .02, -.15, .7, .305, -.5), glow(.025, .16, .02, -.05, .55, .265, .2), glow(.14, .1, .03, 0, .72, .305),
       ...[[.12, .98, .26, .3, -.4], [-.1, 1.02, .32, -.25, -.5], [.02, .9, .2, .05, -.35], [-.22, .82, .18, -.5, -.3]].map(([x, y, h, rz, rx]) => glow(.06, h, 0, x, y, -.32, rz, rx, 1))]),
    head: grp('head', [part(.58, .46, .5, 0, 1.13, .02, ST), part(.64, .12, .54, 0, 1.41, -.01, MOSS), part(.3, .08, .3, -.12, 1.49, -.05, MOSS), part(.4, .12, .05, 0, .98, .27, 0x2b262a)]),
    armL: grp('armL', [part(.36, .3, .36, .5, .9, 0, ST2, -.25), part(.2, .36, .22, .56, .62, .02, ST), part(.3, .26, .3, .58, .36, .05, DK)], [glow(.025, .26, .02, .66, .62, .03)]),
    armR: grp('armR', [part(.36, .3, .36, -.5, .9, 0, ST2, .25), part(.2, .36, .22, -.56, .62, .02, ST), part(.3, .26, .3, -.58, .36, .05, DK)], [glow(.025, .26, .02, -.66, .62, .03)]),
    legL: grp('legL', [part(.26, .22, .3, .2, .2, .02, ST2), part(.3, .16, .38, .2, .07, .05, DK)]),
    legR: grp('legR', [part(.26, .22, .3, -.2, .2, .02, ST2), part(.3, .16, .38, -.2, .07, .05, DK)]) };
})();
const golemGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.9, 2.2), toneMapped: false });
const golemMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .05 });
const eyeGeo = new THREE.PlaneGeometry(.12, .09); const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb030).multiplyScalar(3.2), toneMapped: false }); // (build 71: HDR -- the eyes bloom at night)
/* (Dec 14) MECH MODEL: LOW (default: his models/enemies/mech_biped_pink_01.glb, 2.2k tris in ONE unrigged mesh, its 2K map at 1K -> _1k.glb + its KTX2 copy) / OLD
   (mech_02_w.glb, 6.7k tris in 87 pieces). The rig is the same rigid one either way: mechLowSplit cuts the low mesh triangle by triangle into the old pieces' 6 groups
   (torso / head / arms / legs -- the same position rule, the models share their bounds) and each group into its connected islands (the BLOW-APART pieces), so the
   golem walk / aim / the plasma bolt / mechBlowApart / deathFx run unchanged. Perf DEBUG: MECH MODEL LOW / OLD (santa.mechModel, a reload). */
const MECHM = { model: (() => { try { return localStorage.getItem('santa.mechModel') === 'OLD' ? 'OLD' : 'LOW'; } catch (e) { return 'LOW'; } })(), low: './models/enemies/mech_biped_pink_01_1k.glb', old: './models/mech_02_w.glb', stat: null };
const mechGrp = c => c.y > .82 ? 'head' : (c.y < .3 || (c.y < .5 && Math.abs(c.x) < .2)) ? (c.x > 0 ? 'legL' : 'legR') : Math.abs(c.x) > .2 ? (c.x > 0 ? 'armL' : 'armR') : 'torso';
function mechLowSplit(scene) { scene.updateMatrixWorld(true); const src = []; scene.traverse(o => { if (o.isMesh) src.push(o); }); const root = new THREE.Group(); let tris = 0, isl = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const o of src) { const G = o.geometry, ix = G.index ? G.index.array : null, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, T = (ix ? ix.length : P.count) / 3, M = o.matrixWorld; nm.getNormalMatrix(M);
    const vi = (t, k) => ix ? ix[t * 3 + k] : t * 3 + k, groups = {};
    for (let t = 0; t < T; t++) { a.fromBufferAttribute(P, vi(t, 0)).applyMatrix4(M); b.fromBufferAttribute(P, vi(t, 1)).applyMatrix4(M); c.fromBufferAttribute(P, vi(t, 2)).applyMatrix4(M); (groups[mechGrp(a.add(b).add(c).multiplyScalar(1 / 3))] ||= []).push(t); }
    for (const k in groups) { const L = groups[k], par = new Map(), f = x => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; }, un = (x, y) => { x = f(x); y = f(y); if (x !== y) par.set(x, y); };
      for (const t of L) for (let q = 0; q < 3; q++) { const v = vi(t, q); if (!par.has(v)) par.set(v, v); } for (const t of L) { un(vi(t, 0), vi(t, 1)); un(vi(t, 0), vi(t, 2)); }   /* islands: triangles sharing a vertex */
      const by = new Map(); for (const t of L) { const r = f(vi(t, 0)); if (!by.has(r)) by.set(r, []); by.get(r).push(t); }
      const parts = [], small = []; for (const l of by.values()) (l.length < 24 ? small : parts).push(l); if (small.length) parts.push(small.flat());   /* crumbs: one piece */
      for (const l of parts) { const pos = new Float32Array(l.length * 9), nor = N ? new Float32Array(l.length * 9) : null, uv = U ? new Float32Array(l.length * 6) : null;
        l.forEach((t, i) => { for (let q = 0; q < 3; q++) { const v = vi(t, q); a.fromBufferAttribute(P, v).applyMatrix4(M); pos.set([a.x, a.y, a.z], i * 9 + q * 3); if (nor) { n.fromBufferAttribute(N, v).applyMatrix3(nm).normalize(); nor.set([n.x, n.y, n.z], i * 9 + q * 3); } if (uv) uv.set([U.getX(v), U.getY(v)], i * 6 + q * 2); } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); else g.computeVertexNormals(); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const m = new THREE.Mesh(g, o.material); m.userData.grpPre = k; root.add(m); tris += l.length; isl++; } } }
  MECHM.stat = { tris, pieces: isl, src: src.length }; return root; }
const MECH2 = { file: './models/mech_02_w.glb', S: 1.6, glb: null, piv: null, shot: { min: 4.5, max: 14, cd: [2.8, 4.6], wind: .6, v: 15, r: .75, push: 7, life: 2 } };
const mshots = [];
function addGolem(x, z, drop = 0) {
  try { const c = golemClearSpot(x, z); x = c[0]; z = c[1]; } catch (e) {} /* (MLIFE) never inside a barrel / prop / block: the nearest clear spot */
  const y = groundUnder(x, z, 40);
  const m = new THREE.Group(), rig = {}, P = GOLEMRIG.piv;
  for (const k of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) { const g = new THREE.Group(); const me = new THREE.Mesh(golemParts[k].stone, golemMat); me.castShadow = true; me.userData.shKeep = 1; g.add(me);
    if (golemParts[k].glow) g.add(new THREE.Mesh(golemParts[k].glow, golemGlow)); rig[k] = g; }
  m.add(rig.torso, rig.legL, rig.legR); for (const k of ['head', 'armL', 'armR']) rig.torso.add(rig[k]);
  for (const k in rig) { const pv = P[k], par = ['head', 'armL', 'armR'].includes(k) ? P.torso : [0, 0, 0]; rig[k].position.set(pv[0] - par[0], pv[1] - par[1], pv[2] - par[2]); }
  for (const ex of [-.13, .13]) { const e = new THREE.Mesh(eyeGeo, eyeMat); e.position.set(ex, 1.16 - P.head[1], .275 - P.head[2]); rig.head.add(e); }
  const body = rig.torso;
  m.position.set(x, y + (drop > 0 ? 16 : 0), z); scene.add(m);
  const G = { m, body, rig, pos: m.position, vel: new THREE.Vector3(), yaw: rand(0, 6.28), hp: GOLEM.hp, alive: true, cd: rand(0, 1), state: 'wander',
    wander: rand(1, 3), wdir: rand(0, 6.28), t: rand(0, 9), drop, flash: 0, grounded: true,
    gait: rand(.88, 1.12), wph: rand(0, 6.283), sway: rand(0, 6.283), qT: rand(1, 6) }; /* (MLIFE) its OWN stride / speed + phase: no lock-step */
  golems.push(G); if (CUR) CUR.golems.push(G); if (MECH2.glb) mechSkin(G);
  return G;
}
/* (879) a skinned enemy's Skeleton owns a float bone texture: let it go with the body (a re-shown one just rebuilds it) */
function skelFree(root) { if (root && root.traverse) root.traverse(o => { if (o.skeleton) o.skeleton.dispose(); }); }
function removeGolem(G) { G.alive = false; scene.remove(G.m); skelFree(G.m); const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1); }
function hurtGolem(G, dmg, push, at) {
  if (NET.coop && netCoopHurt(G, dmg, push, at)) return; /* ONLINE CO-OP: the host's enemies are the host's to hurt -- a guest sends its hit (11_net) */
  if (G.robot) { robotHurt(G.robot, dmg, push, at); return; }
  if (G.kasa) { kasaHurt(G.kasa, dmg, push, at); return; }
  if (G.wasp) { waspHurt(G.wasp, dmg, push); return; }
  if (G.flyer) { flyerHurt(G.flyer, dmg, push, at); return; }
  if (G.centi) { centiHurt(G.centi, dmg, push, at); return; } /* (build 241) a centipede segment (05f) */
  if (!G.alive || G.drop > 0) return;
  G.hp -= dmg; G.flash = .15; G.flinch = 1; G.flinchDir = Math.atan2(push.x, push.z) - G.yaw;
  push.y = 0; if (push.lengthSq() > .01) push.normalize();
  if (G.mech) G.vel.addScaledVector(push, 2.5); // (build 144, his: "the bouncy thing") a mech staggers, it does not pop up
  else { G.vel.addScaledVector(push, 6); G.vel.y = Math.max(G.vel.y, 4); G.grounded = false; }
  if (G.mech) robotSfx(G.hp > 0 ? 'hurt' : 'death', G.pos, { who: 'M', force: G.hp <= 0 }); /* (build 801) ROBOT SOUND (06) */
  if (G.hp > 0) { sfxThud(); if (G.spider) spiderHit(G, push); /* (05j) knocked off a wall: the ball */ if (G.mech && !netMirrored(G)) mechStray(G); /* the arm jerks off + fires a stray (MLIFE) */ return; }
  // SHATTER: the golem comes apart into its own stone blocks
  if (G.spider) { G.alive = false; powerBurst(G.pos.clone().setY(G.pos.y + .6), POWER.per.fodder); spiderDie(G, push); const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1); if (G.cid) HIVE.gone.add(G.cid); sfxThud(); shk('misc', .15); return; } /* the spider walker: its legs fly off (05j) */
  if (G.mech) { G.alive = false; powerBurst(G.pos.clone().setY(G.pos.y + .9), POWER.per.fodder); mechBlowApart(G, push); scene.remove(G.m); const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1);
    if (G.cid) HIVE.gone.add(G.cid); /* (build 553) a chunk's golem, killed = never generated again */ if (G.home && HIVE.endless) setTimeout(() => { if (!selecting) { const N = addGolem(G.home[0], G.home[1], 1.5); N.home = G.home; } }, GOLEM.respawn * 1000); return; }
  G.alive = false; scene.remove(G.m); powerBurst(G.pos.clone().setY(G.pos.y + .9), POWER.per.fodder);
  for (let i = 0; i < 18; i++) spawnDebris(G.pos.x + rand(-.35, .35), G.pos.y + rand(.2, 1.3), G.pos.z + rand(-.35, .35),
    push.x * rand(2, 6) + rand(-3, 3), rand(3, 9), push.z * rand(2, 6) + rand(-3, 3), pickOf(Math.random, [0x8d877d, 0x9a948a, 0x7d776e, 0x5f8a3c]), rand(.15, .35), rand(2.5, 4.5), 9);
  for (let i = 0; i < 6; i++) puff(G.pos.clone().setY(G.pos.y + .7), new THREE.Vector3(rand(-2, 2), rand(.5, 2.5), rand(-2, 2)), rand(.5, .9), .3, 1, facE(0xbdb3a3), facE(0x8a8174), false, .55, 2);
  puff(G.pos.clone().setY(G.pos.y + 1.15), new THREE.Vector3(0, 1, 0), .25, .4, .05, facE(0xffd070), facE(0xff8020), true); // the eyes go out
  if (!sfxSet('stone', .7, .7, .85)) sfxThud(); sfxThud(); shk('misc', .15); // (his: the "stupid tingle" -- a stone crack now)
  const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1);
  if (G.cid) HIVE.gone.add(G.cid); /* (build 553) a chunk's golem, killed = never generated again */ if (G.home && HIVE.endless) setTimeout(() => { if (!selecting) { const N = addGolem(G.home[0], G.home[1], 1.5); N.home = G.home; } }, GOLEM.respawn * 1000);
}
// ---------------------------------------------------------------- THE ROBOT (build 104, his models/robot_01.glb: "hard surface rig it... blown
// apart in Tripo so we can shoot parts of it off... walk like a robot, punch you up close, shoot you from afar -- out of its eye, or launch its fist,
// maybe it gets lodged in the ground and launches back to the hand"). HARD-SURFACE RIG IN CODE: the 121 Tripo parts are sorted by where they sit
// (ROBOT.joints, measured off the model -- work/robot_parts.json) into 15 rigid SECTIONS (pelvis, chest, head, L/R upper arm, forearm, hand, thigh,
// shin, foot), each merged into ONE mesh hung on its own joint (15 draws, not 121). The joints walk procedurally (a heavy mech stomp: hips swing,
// knees lift, the pelvis drops on each footfall with a thud + a shake). Every section has HP: shoot it off and it falls as a piece (its children with
// it -- an upper arm takes the forearm + fist). A lost leg drops the robot (it dies); a lost head = no eye laser; a lost arm = no punch / fist.
//   AI: WALK at her (turning slowly) -- PUNCH under ROBOT.punchR (wind-up, a swing, a big shove) -- EYE LASER between laserMin and laserMax (a .8 s
//   charge with an aiming line that LOCKS .25 s before the shot, so a sidestep dodges it) -- ROCKET FIST between fistMin and fistMax (the fist
//   flies at her, digs into the ground with a blast, waits, flies back and re-attaches). It registers in `golems` as a proxy (G.robot), so every
//   bullet / rocket / blast / melee hit already reaches it; hurtGolem routes the blow to the section nearest the hit.
const ROBOT = { file: './models/robot_01.glb', S: 4.5, hp: 40, speed: 6.4, turn: 3.4, see: 30, punchR: 4.8, jumpMin: 8, jumpMax: 15, cdJump: 5.5, fps: 12, crush: 40, stuck: .45, stance: .42, glow: { kC: 2.8, vC: .6, kM: 1.6, vM: .78, kP: 0 }, stepped: false, ts: { jump: 1.7, punch: 1.25, swipe: 1.2, run: 1.05 }, laserMin: 8, laserMax: 30, fistMin: 9, fistMax: 22,
  cdPunch: 2.0, cdLaser: 4.2, cdFist: 6, stride: 2.5, armBreak: .3, chestDie: .5, pieceHp: .45, legKeep: .45, frameHp: { sh: 2, el: 2, wr: 1, head: 3, chest: 3 }, frameK: .62, // (build 107) a part flies off after pieceHp x its size; an arm section goes when armBreak of it is shot away
  spawn: [-12, 78], respawn: 150, /* (build 202, his: "make the big robot easier to kill... he just shows up, it's mayhem"): plates go at .45 of their size, the frame shows after 30% are off, the chest frame gives in 3, see 30 m (was 42), back after 150 s (was 45) */ // (build 144) the BOSS: far from her start (was [-16, -12])
  // joints in MODEL units (the file is 1 m tall, +Z forward)
  joints: { pelvis: [0, .47, 0], chest: [0, .56, 0], head: [0, .78, 0], shL: [.27, .72, -.03], elL: [.33, .56, -.03], wrL: [.37, .41, .06], hipL: [.13, .45, .03], knL: [.15, .22, .05], anL: [.16, .08, .02] },
  parent: { pelvis: 'root', chest: 'pelvis', head: 'chest', shL: 'chest', elL: 'shL', wrL: 'elL', hipL: 'pelvis', knL: 'hipL', anL: 'knL' },
  hpOf: { pelvis: 16, chest: 22, head: 6, sh: 7, el: 7, wr: 5, hip: 9, kn: 8, an: 7 } };
const robots = [];
try { ROBOT.stepped = localStorage.getItem('santa.rstep') === '1'; } catch (e) {}
// (build 119, his: "quicker, running around like a human with maximum animations... the mutant animations, big like an oaf, with STEPPED timing --
// pauses on each step, a little recoil and rebound... crush through the blocks") THE MUTANT RIG: Mixamo's Mutant clips (retarget-anims library, on the
// Y Bot skeleton -- bones only) play on an invisible skeleton scaled to the robot's hips; each of the 15 sections is ATTACHED to its Mixamo bone in
// the idle pose (whose arms hang like the robot's), so the clips drive the whole robot rigidly. The pose advances in STEPS (ROBOT.fps, stop-motion)
// while the body moves smoothly; every footfall drops it and springs it back up (a recoil + rebound) with a thud.
const ROBOANIM = { names: { idle: 'Mutant_Idle', run: 'Mutant_Run', punch: 'Mutant_Punch', swipe: 'Mutant_Swiping', jump: 'Mutant_Jump_Attack', die: 'Mutant_Dying', roar: 'Mutant_Roaring' }, clips: {}, base: null, ready: false, loading: false };
const ROBOBONE = { pelvis: 'Hips', chest: 'Spine2', head: 'Head', shL: 'LeftArm', elL: 'LeftForeArm', wrL: 'LeftHand', hipL: 'LeftUpLeg', knL: 'LeftLeg', anL: 'LeftFoot',
  shR: 'RightArm', elR: 'RightForeArm', wrR: 'RightHand', hipR: 'RightUpLeg', knR: 'RightLeg', anR: 'RightFoot' };
const ROBOKIDS = { shL: ['elL', 'wrL'], elL: ['wrL'], shR: ['elR', 'wrR'], elR: ['wrR'] };
function robotAnimsLoad(done) {
  if (ROBOANIM.ready) return done(); if (ROBOANIM.loading) { ROBOANIM.wait.push(done); return; } ROBOANIM.loading = true; ROBOANIM.wait = [done];
  const keys = Object.keys(ROBOANIM.names); let n = 0;
  for (const k of keys) gltfLoader.load('./models/robot_anims/' + ROBOANIM.names[k] + '.glb?v=' + BUILD, g => {
    const c = g.animations[0]; c.tracks = c.tracks.filter(t => !(/Hips\.position$/.test(t.name)) || k === 'jump' || k === 'die'); // in place (the code moves it)
    // (build 120) the hips' track is in its PARENT's frame, and the parent is rotated in these files -- its local y is FORWARD (that was the hover):
    // keep only the part along the parent's true UP, measured; the jump's take-off + landing come from it
    g.scene.updateMatrixWorld(true); const hp = g.scene.getObjectByName('mixamorig_Hips'), up = new THREE.Vector3(0, 1, 0).applyQuaternion(hp.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) { const v = t.values, v0 = [v[0], v[1], v[2]], ys = [];
      for (let i = 0; i < v.length; i += 3) { const a = (v[i] - v0[0]) * up.x + (v[i + 1] - v0[1]) * up.y + (v[i + 2] - v0[2]) * up.z; v[i] = v0[0] + up.x * a; v[i + 1] = v0[1] + up.y * a; v[i + 2] = v0[2] + up.z * a; ys.push(a); }
      if (k === 'jump') { const mx = Math.max(...ys), pk = ys.indexOf(mx), n = ys.length - 1, i0 = ys.findIndex(y => y > mx * .12), i1 = ys.findIndex((y, i) => i > pk && y < mx * .15);
        ROBOANIM.jk = [Math.max(0, i0) / n, (i1 > 0 ? i1 : n) / n]; } }
    ROBOANIM.clips[k] = c; if (k === 'idle') ROBOANIM.base = g.scene;
    if (++n === keys.length) { ROBOANIM.ready = true; for (const f of ROBOANIM.wait) f(); } }, undefined, e => console.warn('robot anim', k, e));
}
function robotRig(R) {
  const RS = ROBOANIM.base.clone(true); R.root.add(RS); R.rs = RS; R.mx = new THREE.AnimationMixer(RS); R.acts = {};
  for (const k in ROBOANIM.clips) { const a = R.mx.clipAction(ROBOANIM.clips[k]); if (!['idle', 'run'].includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.timeScale = ROBOT.ts[k] || 1; R.acts[k] = a; }
  R.acts.idle.play(); R.mx.update(0); R.cur = 'idle';
  const bone = n => RS.getObjectByName('mixamorig_' + n) || RS.getObjectByName('mixamorig' + n);
  R.root.updateMatrixWorld(true); const hy = bone('Hips').getWorldPosition(new THREE.Vector3()).y - R.root.position.y;
  RS.scale.setScalar(ROBOT.joints.pelvis[1] * ROBOT.S / Math.max(.01, hy)); R.root.updateMatrixWorld(true);
  for (const sec in ROBOBONE) { const b = bone(ROBOBONE[sec]); if (b && R.J[sec]) b.attach(R.J[sec]); }
  // (build 124, his: "his legs are too close together -- when he runs they intersect; widen the stance") the mutant's hip joints are much narrower
  // than the robot's hips: push both THIGH joints out sideways by ROBOT.stance m (in world, converted to the hips' own frame -- only the Hips has a
  // position track, so the offset holds), and the legs + feet hanging under them move out with them
  { const hl = bone('LeftUpLeg'), hr = bone('RightUpLeg'), hips = bone('Hips'); if (hl && hr && hips) { R.root.updateMatrixWorld(true);
      const wl = hl.getWorldPosition(new THREE.Vector3()), wr = hr.getWorldPosition(new THREE.Vector3()), side = wl.clone().sub(wr).normalize(), hs = hips.getWorldScale(new THREE.Vector3()).x;
      for (const [b, sg] of [[hl, 1], [hr, -1]]) { const w = b.getWorldPosition(new THREE.Vector3()).addScaledVector(side, sg * ROBOT.stance), loc = b.parent.worldToLocal(w); b.position.copy(loc); } } }
  R.feet = [bone('LeftFoot'), bone('RightFoot')]; R.fst = [1, 1]; R.by = 0; R.bv = 0; R.animT = 0;
}
const ROBOLINK = [['pelvis', 'chest'], ['chest', 'head'], ['chest', 'shL'], ['shL', 'elL'], ['chest', 'shR'], ['shR', 'elR'], /* (build 123: no forearm-to-fist link -- the fist is its own rocket) */ ['pelvis', 'hipL'], ['hipL', 'knL'], ['knL', 'anL'], ['pelvis', 'hipR'], ['hipR', 'knR'], ['knR', 'anR']];
const RLINK = { sleeve: null, rod: null };
function robotLinks() { if (RLINK.sleeve) return; const g = new THREE.CylinderGeometry(1, 1, 1, 10); g.translate(0, .5, 0);
  RLINK.sleeve = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x34313c, roughness: .55, metalness: .5 }), 64); RLINK.rod = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xd2d6de, roughness: .3, metalness: .6 }), 64);
  for (const m of [RLINK.sleeve, RLINK.rod]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.shKeep = 1; scene.add(m); } }
// (build 120, his: "a lot of things floating... non-connective tissue") every frame, between each pair of neighbouring joints still on: a dark sleeve from
// the parent joint half way, a chrome rod the rest -- so the sections always read as one machine, armour on or off
function robotLinksDraw() { robotLinks(); let n = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3();
  for (const R of robots) { if (!R.alive || !R.rs) continue; const k = ROBOT.S / 4.5;
    for (const [x, y] of ROBOLINK) { if (R.sec[x].off || R.sec[y].off || n >= 64) continue; R.J[x].getWorldPosition(a); R.J[y].getWorldPosition(b); d.subVectors(b, a); const L = d.length(); if (L < .05) continue;
      q.setFromUnitVectors(_up, d.multiplyScalar(1 / L)); M.compose(a, q, S.set(.11 * k, L * .55, .11 * k)); RLINK.sleeve.setMatrixAt(n, M); M.compose(a, q, S.set(.055 * k, L, .055 * k)); RLINK.rod.setMatrixAt(n, M); n++; } }
  for (const m of [RLINK.sleeve, RLINK.rod]) { m.count = n; m.instanceMatrix.needsUpdate = true; } }
function robotPlay(R, k, fade = .14) { if (!R.acts || R.cur === k && ['idle', 'run'].includes(k)) return; const a = R.acts[k], p = R.acts[R.cur]; a.reset().setEffectiveWeight(1).play(); if (p && p !== a) a.crossFadeFrom(p, fade, false); R.cur = k; R.clipT = 0; }
let ROBOGLB = null;
function robotSection(c) { // c = [x, y, z] part centre (model units) -> the joint it rides
  const ax = Math.abs(c[0]), sd = c[0] >= 0 ? 'L' : 'R'; // +X is HIS LEFT
  if (ax < .12 && c[1] > .77 && c[2] > -.02) return 'head';
  if (ax >= .24 && c[1] > .22) return (c[1] >= .62 ? 'sh' : c[1] >= .45 ? 'el' : 'wr') + sd;
  if (c[1] < .44) return (c[1] >= .25 ? 'hip' : c[1] >= .09 ? 'kn' : 'an') + sd;
  if (c[1] < .55) return 'pelvis';
  return 'chest';
}
function robotBuild(glb) {
  const S = ROBOT.S, J = {}, root = new THREE.Group(), R = { root, J, sec: {}, alive: true };
  const jp = n => { if (ROBOT.joints[n]) return ROBOT.joints[n]; const p = ROBOT.joints[n.replace(/R$/, 'L')]; return [-p[0], p[1], p[2]]; };
  const names = ['pelvis', 'chest', 'head', 'shL', 'elL', 'wrL', 'hipL', 'knL', 'anL', 'shR', 'elR', 'wrR', 'hipR', 'knR', 'anR'];
  for (const n of names) { J[n] = new THREE.Group(); J[n].name = n; }
  const PAR = { pelvis: 'root', chest: 'pelvis', head: 'chest', shL: 'chest', elL: 'shL', wrL: 'elL', hipL: 'pelvis', knL: 'hipL', anL: 'knL', shR: 'chest', elR: 'shR', wrR: 'elR', hipR: 'pelvis', knR: 'hipR', anR: 'knR' };
  for (const n of names) { const pn = PAR[n], a = jp(n), b = pn === 'root' ? [0, 0, 0] : jp(pn); J[n].position.set((a[0] - b[0]) * S, (a[1] - b[1]) * S, (a[2] - b[2]) * S); (pn === 'root' ? root : J[pn]).add(J[n]); }
  root.updateMatrixWorld(true);
  // sort + merge the parts per section, re-expressed in their joint's frame
  const lists = {}; let mat = null;
  glb.scene.updateMatrixWorld(true);
  glb.scene.traverse(o => { if (!o.isMesh) return; mat = mat || o.material; o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    const sec = robotSection(c.toArray()); const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.scale(S, S, S); const jw = J[sec].getWorldPosition(new THREE.Vector3()); g.translate(-jw.x, -jw.y, -jw.z);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); (lists[sec] = lists[sec] || []).push(g.index ? g.toNonIndexed() : g); });
  const rmat = mat.clone(); rmat.userData = mat.userData && mat.userData.kP ? { kP: 1 } : {}; /* (1663: the LOOK flag kept -- robots never had the look patch; the look stays as it was) (1662) clone() copies the source's patch FLAGS (hit flash, GI: the loader patched the GLB's own material) but not the patches -- every robot built after the load skipped them: no hit flash, and a half-patched program compiled on its first draw */ rmat.emissive = new THREE.Color(0, 0, 0); R.mat = rmat;
  glowPatch(rmat, Object.assign({ self: 1 }, ROBOT.glow)); // (build 122, his: "she has parts glowing... I'd love the robot to have the same vibe") HER glow: its painted cyan + bright magenta glow
  // (build 107) PIECES: every Tripo part keeps its vertex range inside its section's merged mesh -- shot off = its range collapsed in place and a
  // free copy of it flies (still 15 draws), its centre + radius (section-local) for the hit test
  for (const sec in lists) { const m = new THREE.Mesh(mergeGeometries(lists[sec]), rmat); m.castShadow = m.receiveShadow = true; m.userData.shKeep = 1; J[sec].add(m); /* (frame-rate pass) culled again: off-screen / outside the shadow box = no draw */
    m.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const parts = []; let at = 0; for (const g of lists[sec]) { g.computeBoundingSphere(); const n = g.attributes.position.count; parts.push({ start: at, n, c: g.boundingSphere.center.clone(), r: g.boundingSphere.radius, geo: g, hp: ROBOT.pieceHp * (.6 + g.boundingSphere.radius / ROBOT.S * 6), alive: true }); at += n; }
    const base = sec.replace(/[LR]$/, ''); R.sec[sec] = { mesh: m, hp: ROBOT.hpOf[base] || 6, off: false, j: J[sec], parts, left: parts.length };
    // (build 112) THE INNER FRAME: the same section shrunk to ROBOT.frameK round its centre, dark metal glowing hot -- hidden until its armour is shot away
    if (ROBOT.frameHp[base]) { m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center.clone(), r = m.geometry.boundingSphere.radius;
      const f = robotFrame(R, sec, base, c, r); f.visible = false; J[sec].add(f); Object.assign(R.sec[sec], { frame: f, fc: c, fr: r * ROBOT.frameK, fhp: ROBOT.frameHp[base], exposed: false }); } }
  // the EYE (a glowing slit on the head) + the laser beam + the aim line
  R.eye = new THREE.Mesh(new THREE.BoxGeometry(.32, .05, .04), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .4, .9), toneMapped: false }));
  R.eye.position.set(0, (.86 - .78) * S, .13 * S); J.head.add(R.eye);
  R.beam = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .6, 1.6), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  R.beam.visible = false; scene.add(R.beam);
  R.aim = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 4, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, .2, .5), transparent: true, opacity: .5, depthWrite: false, toneMapped: false }));
  R.aim.visible = false; scene.add(R.aim);
  return R;
}
/* THE BOSS FIGHT (his, 1357: "it mostly just stands there ... if it notices me it fights a little then STOPS ... it stands still and soaks up hits ... a hundred
   times with the rocket launcher should probably kill him"): every hit used to chip ONE armour plate (a rocket's blast too: a flat 3), and it died only when the chest
   frame -- exposed after 30 % of the chest plates -- gave: ~100 hits. Now the boss has an HP POOL every hit drains (the plates still fly off as before), a BLAST counts
   ROBOT.blastK x (rockets chunk it), and a HIT ALWAYS AGGROS it for ROBOT.aggro s: it turns on her and attacks from anywhere, past its sight, its leash and the
   leash's kind slots (05d engTick); the leash drops it only once she is out of range AND has not hit it for that long. Now and then a hit STAGGERS it (a dip
   and a jolt) and it comes back fighting. Perf ENEMIES: BOSS HP / BOSS BLAST x / BOSS AGGRO (s) (santa.boss). */
/* (1469, Colin: ~112 shots was too many, the 1364 pool of 26 too few -- "there's a lot of in-between") the pool is 35 PISTOL shots by default; a saved 26 (the old
   default) moves to 35; anything else he picked stays. Perf ENEMIES: BOSS HP shows it as pistol shots-to-kill. */
/* (his, Dec 10: 'I just killed him in like two or three hits with the rockets') the boss's pool 35 -> 45 (a saved 26 / 35 moves up) + on HIM only: BLAST RESIST % off every
   explosion's hit (3 x blastK), ONE blast hit per frame (a cluster's pops / a rocket + a barrel in the same frame count once), and any single hit capped at hitCap.
   Targets: pistol ~45 hits, rockets / grenades ~10 (45 / (3 x 2.2 x .75)). Perf: BOSS HP, BOSS BLAST RESIST %. */
Object.assign(ROBOT, { bossHp: 45, blastK: 2.2, aggro: 8, resist: 25, hitCap: 6, blastOnce: true }); try { const o = JSON.parse(localStorage.getItem('santa.boss') || 'null'); if (o) { if (+o.bossHp === 26 || +o.bossHp === 35) o.bossHp = 45; for (const k of ['bossHp', 'blastK', 'aggro']) if (o[k] > 0) ROBOT[k] = +o[k]; if (o.resist >= 0) ROBOT.resist = +o.resist; } } catch (e) {}
const BLASTHIT = { on: false };
function spawnRobot(x, z) {
  if (!ROBOGLB) { gltfLoader.load(ROBOT.file + '?v=' + BUILD, g => { ROBOGLB = g; spawnRobot(x, z); }, undefined, e => console.warn('robot', e)); return; }
  if (!ROBOANIM.ready) { robotAnimsLoad(() => spawnRobot(x, z)); return; }
  const R = robotBuild(ROBOGLB); R.root.position.set(x, groundUnder(x, z, 40), z); scene.add(R.root); robotRig(R);
  Object.assign(R, { holes: [], yaw: rand(0, 6.28), ph: 0, cdP: 1, cdL: 2, cdF: 3, act: null, at: 0, hp: ROBOT.hp, bhp: ROBOT.bossHp, hits: 0, flash: 0, home: [x, z], fist: null, fall: 0 });
  R.G = { robot: R, pos: R.root.position, alive: true, drop: 0, hp: 1, r: ROBOT.S * .3, h: ROBOT.S, cy: ROBOT.S * .5, vel: new THREE.Vector3(), yaw: 0, m: R.root };
  golems.push(R.G); robots.push(R); return R;
}
function robotHurt(R, dmg, push, at) {
  if (!R.alive || R.dying) return; robotSfx('hurt', R.root.position, { who: 'R' }); /* (build 801) ROBOT SOUND (06) */
  /* THE BOSS FIGHT: the pool, the aggro, the stagger */
  { if (BLASTHIT.on && ROBOT.blastOnce) { const f = typeof renderer !== 'undefined' && renderer.info ? renderer.info.render.frame : clock; if (R.blastF === f) return; R.blastF = f; }   /* one blast hit a frame */
    const k = BLASTHIT.on ? ROBOT.blastK * (1 - ROBOT.resist / 100) : 1; R.bhp = (R.bhp ?? ROBOT.bossHp) - Math.min(ROBOT.hitCap, dmg * k); R.hits = (R.hits || 0) + 1; R.G.aggroUntil = clock + ROBOT.aggro; R.G.eng = true;
    if (!R.act && clock > (R.stagT || 0) && Math.random() < (BLASTHIT.on ? .7 : .2)) { R.stagT = clock + 2.5; R.bv = -3.2; R.cdP = Math.min(R.cdP, .4); R.cdL = Math.min(R.cdL, 1); try { robotSfx('alert', R.root.position, { who: 'R', rate: .85 }); } catch (e) {} }
    if (R.bhp <= 0) { robotFall(R); return; } }
  at = at || R.root.position.clone().setY(R.root.position.y + ROBOT.S * .6);
  // the nearest thing to the hit: a live armour PIECE, or an EXPOSED FRAME
  let best = null, bs = null, bd = Infinity, frameSec = null; const wc = new THREE.Vector3();
  for (const k in R.sec) { const S2 = R.sec[k]; if (S2.off) continue; S2.mesh.updateMatrixWorld();
    for (const pc of S2.parts) { if (!pc.alive) continue; wc.copy(pc.c).applyMatrix4(S2.mesh.matrixWorld); const d = wc.distanceTo(at) - pc.r * .5; if (d < bd) { bd = d; best = pc; bs = k; frameSec = null; } }
    if (S2.exposed) { wc.copy(S2.fc).applyMatrix4(S2.mesh.matrixWorld); const d = wc.distanceTo(at) - S2.fr * .8; if (d < bd) { bd = d; best = null; bs = k; frameSec = k; } } }
  for (let q = 0; q < 10; q++) puff(at.clone(), new THREE.Vector3(rand(-5, 5), rand(1, 6), rand(-5, 5)), rand(.1, .25), .06, .01, facE(0xffffe0), facE(0xffa030), true, 1, 1, -14);
  puff(at.clone(), new THREE.Vector3(0, 0, 0), .07, .35, .1, facE(0xffffff), facE(0xffd090), true, 1, 2);
  if (frameSec) { // the INSIDES: hot sparks + a flicker, and when it gives, the whole section goes
    const S1 = R.sec[frameSec]; S1.fhp -= dmg; R.frameMat.emissiveIntensity = 1.4;
    for (let q = 0; q < 8; q++) puff(at.clone(), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .4), .08, .02, facE(0xffd070), facE(0xff5010), true, 1, 1, -10);
    sfxSet('imp_metal', .5, .6, .8);
    if (S1.fhp <= 0) { if (frameSec === 'chest') robotFall(R); else robotDetach(R, frameSec, push); }
    return; }
  if (!best) return; const S1 = R.sec[bs], leg = /^(hip|kn|an|pelvis)/.test(bs);
  if (leg && S1.left / S1.parts.length <= ROBOT.legKeep) { if (Math.random() < .5) sfxSet('ping', .3, 1.1, 1.5); return; } // leg + pelvis PLATING chips off down to legKeep; the frame left never breaks
  best.hp -= dmg; if (best.hp > 0) return;
  robotPiece(R, bs, best, push);
  // ARMOUR BROKEN: half a section's plates gone -> the rest fall away and its inner frame shows
  if (S1.frame && !S1.exposed && S1.left / S1.parts.length < 1 - ROBOT.armBreak) { S1.exposed = true; S1.frame.visible = true;
    for (const pc of S1.parts) if (pc.alive) robotPiece(R, bs, pc, push); sfxSet('clang', .6, .6, .75); }
}
// THE DEATH (build 112): the chest frame gives -- the legs buckle, it slumps forward over ~1.3 s with sparks, then it blows apart
function robotFall(R) { if (R.dying) return; R.dying = .001; R.act = null; R.beam.visible = R.aim.visible = false; sfxSet('boom', .6, .6, .7); robotSfx('death', R.root.position, { force: true, rate: .9 }); robotPlay(R, 'die', .1); }
// THE INSIDES (build 113, his: "make the inner frame look like real pistons and cables"): built per section in its joint's frame, merged per material
// (4 draws a section, only once exposed). Arms: a motor hub at the joint, a main piston (dark sleeve + chrome rod) and a slimmer twin, two looping
// cables with hot collars. Fist: a palm hub + chrome finger rods. Head: a neck piston to a sensor block with a glowing eye. Chest: a stacked spine,
// a glowing REACTOR CORE in a chrome cage, cable bundles to both shoulders and the hips, two diagonal support pistons.
function robotFrame(R, sec, base, c, r) {
  if (!R.fmat) { R.frameMat = new THREE.MeshStandardMaterial({ color: 0x34313c, roughness: .55, metalness: .5, emissive: new THREE.Color(1, .35, .1), emissiveIntensity: .05 });
    R.fmat = { dark: R.frameMat, chrome: new THREE.MeshStandardMaterial({ color: 0xd2d6de, roughness: .3, metalness: .6 }), cable: new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: .75, metalness: .1 }),
      glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, .3), toneMapped: false }) }; }
  const L = { dark: [], chrome: [], cable: [], glow: [] }, Y = new THREE.Vector3(0, 1, 0), S = ROBOT.S / 4.5;
  const cyl = (k, a, b, ra, rb = ra, seg = 10) => { const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return; const g = new THREE.CylinderGeometry(rb * S, ra * S, len, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); L[k].push(g); };
  const hub = (k, p, ax, rad, w) => { const a = p.clone().addScaledVector(ax, -w / 2 * S), b = p.clone().addScaledVector(ax, w / 2 * S); cyl(k, a, b, rad, rad, 14); };
  const tube = (k, pts, rad) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, rad * S, 6, false); L[k].push(g); };
  const ring = (k, p, ax, rad, w) => hub(k, p, ax, rad, w);
  const piston = (a, b, rs) => { const m = a.clone().lerp(b, .55); cyl('dark', a, m, rs * 1.6, rs * 1.5); cyl('chrome', m.clone().lerp(a, .12), b, rs * .8); ring('dark', b, b.clone().sub(a).normalize(), rs * 1.4, .08); };
  const perp = d => { const p = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : Y).normalize(); return p; };
  const child = { shL: 'elL', elL: 'wrL', shR: 'elR', elR: 'wrR' }[sec];
  if (base === 'sh' || base === 'el') {
    const a = new THREE.Vector3(), b = R.J[child].position.clone(), d = b.clone().sub(a).normalize(), q = perp(d), q2 = new THREE.Vector3().crossVectors(d, q);
    hub('dark', a, new THREE.Vector3(1, 0, 0), .13, .34); ring('glow', a, new THREE.Vector3(1, 0, 0), .135, .05);
    piston(a.clone().addScaledVector(d, .08 * S), b.clone().addScaledVector(d, -.06 * S), .075);
    piston(a.clone().addScaledVector(q, .14 * S).addScaledVector(d, .1 * S), b.clone().addScaledVector(q, .12 * S).addScaledVector(d, -.12 * S), .04);
    for (const sg of [-1, 1]) { const mid = a.clone().lerp(b, .5).addScaledVector(q2, sg * .2 * S).addScaledVector(q, -.08 * S);
      tube('cable', [a.clone().addScaledVector(q2, sg * .08 * S), mid, b.clone().addScaledVector(q2, sg * .07 * S)], .028); ring('glow', mid, d, .04, .05); }
  } else if (base === 'wr') {
    const a = new THREE.Vector3(), d = c.clone().normalize(), q = perp(d);
    piston(a, c.clone().addScaledVector(d, -.05 * S), .05); hub('dark', c, q, .12, .22); ring('glow', c, q, .125, .04);
    for (let k = -1; k <= 1; k++) cyl('chrome', c.clone().addScaledVector(q, k * .07 * S), c.clone().addScaledVector(q, k * .07 * S).addScaledVector(d, .2 * S), .022);
  } else if (base === 'head') {
    const a = new THREE.Vector3(); cyl('chrome', a, c.clone().addScaledVector(Y, -.06 * S), .05); cyl('dark', a, a.clone().addScaledVector(Y, .06 * S), .1);
    const box = new THREE.BoxGeometry(.22 * S, .14 * S, .18 * S); box.translate(c.x, c.y, c.z); L.dark.push(box);
    const eye = new THREE.BoxGeometry(.16 * S, .03 * S, .02 * S); eye.translate(c.x, c.y + .01 * S, c.z + .09 * S); L.glow.push(eye);
    tube('cable', [new THREE.Vector3(-.06 * S, 0, -.04 * S), new THREE.Vector3(-.12 * S, c.y * .5, -.08 * S), c.clone().add(new THREE.Vector3(-.1 * S, 0, -.06 * S))], .02);
  } else if (base === 'chest') {
    const top = c.clone().addScaledVector(Y, .1 * S); for (let k = 0; k < 4; k++) { const y0 = -.12 * S + k * (top.y + .12 * S) / 4; cyl('dark', new THREE.Vector3(0, y0, -.05 * S), new THREE.Vector3(0, y0 + (top.y + .12 * S) / 4 * .8, -.05 * S), .09, .08); }
    const core = c.clone(); cyl('glow', core.clone().addScaledVector(Y, -.09 * S), core.clone().addScaledVector(Y, .09 * S), .11, .11, 16);
    for (const dy of [-.1, 0, .1]) ring('chrome', core.clone().addScaledVector(Y, dy * S), Y, .14, .025);
    for (let k = 0; k < 4; k++) { const an = k / 4 * Math.PI * 2; cyl('chrome', core.clone().add(new THREE.Vector3(Math.cos(an) * .14 * S, -.1 * S, Math.sin(an) * .14 * S)), core.clone().add(new THREE.Vector3(Math.cos(an) * .14 * S, .1 * S, Math.sin(an) * .14 * S)), .015); }
    for (const sh of ['shL', 'shR']) { const p = R.J[sh].position.clone(); for (const o of [-.04, .04]) tube('cable', [core.clone().add(new THREE.Vector3(0, .05 * S, o * S)), core.clone().lerp(p, .5).add(new THREE.Vector3(0, .12 * S, o * 2 * S)), p.clone().add(new THREE.Vector3(0, -.02 * S, o * S))], .03); }
    for (const sg of [-1, 1]) { tube('cable', [core.clone().add(new THREE.Vector3(sg * .05 * S, -.08 * S, .02 * S)), new THREE.Vector3(sg * .12 * S, -.05 * S, .05 * S), new THREE.Vector3(sg * .1 * S, -.16 * S, 0)], .03);
      piston(new THREE.Vector3(sg * .14 * S, -.1 * S, .02 * S), new THREE.Vector3(sg * .2 * S, top.y * .9, -.02 * S), .045); }
  }
  const G = new THREE.Group(); for (const k in L) if (L[k].length) { const geo = mergeGeometries(L[k].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (a !== 'position' && a !== 'normal') n.deleteAttribute(a); return n; }));
    const me = new THREE.Mesh(geo, R.fmat[k]); me.castShadow = k !== 'glow'; me.userData.shKeep = 1; G.add(me); }
  return G;
}
// one PIECE off: its range collapses inside the merged mesh, a copy of it flies with a spin, sparks + smoke + a metal bang
function robotPiece(R, sec, pc, push) {
  if (!pc.alive) return; pc.alive = false; const S1 = R.sec[sec]; S1.left--;
  const pos = S1.mesh.geometry.attributes.position; for (let i = pc.start; i < pc.start + pc.n; i++) pos.setXYZ(i, pc.c.x, pc.c.y, pc.c.z); pos.needsUpdate = true;
  const g = pc.geo.clone(); g.userData.bitOwn = 1; g.translate(-pc.c.x, -pc.c.y, -pc.c.z); const m = new THREE.Mesh(g, R.mat); m.castShadow = true;
  S1.mesh.updateMatrixWorld(); m.position.copy(pc.c).applyMatrix4(S1.mesh.matrixWorld); m.quaternion.copy(S1.mesh.getWorldQuaternion(new THREE.Quaternion())); scene.add(m);
  const out = m.position.clone().sub(R.root.position).setY(0).normalize(), v = out.clone().multiplyScalar(rand(3, 7)).addScaledVector(push && push.lengthSq() > 1e-4 ? push.clone().setY(0).normalize() : out, rand(1, 4)); v.y = rand(4, 9);
  robotBits.push({ o: m, v, w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, small: 1 });
  while (robotBits.length > 70) { const b = robotBits.shift(); bitFree(b); }
  for (let q = 0; q < 14; q++) puff(m.position.clone(), new THREE.Vector3(rand(-6, 6), rand(2, 7), rand(-6, 6)), rand(.15, .35), .07, .01, facE(0xffffd0), facE(0xff9020), true, 1, 1, -14);
  puff(m.position.clone(), new THREE.Vector3(0, 1, 0), .6, .3, 1.2, facE(0x5a5048), facE(0x2c2a28), false, .6, 1.5);
  sfxSet('imp_metal', .55, .75, 1.0); if (Math.random() < .6) sfxSet('ping', .35, .9, 1.3);
}
const robotBits = [];
/* (867, his reset on 866 "going crazy in the game"): scene.remove() never frees GPU buffers -- three keeps a removed geometry's buffers until dispose(). Each robot
   is ~80 geometries of its own (merged plating per section, its frame tubes, eye / beam / aim) and every armour piece that flies off is a CLONED geometry: a
   headless barrage leaked ~80 GPU geometries per kill (122 kills: +9900). Pieces built from their own clone are marked userData.bitOwn and disposed when the
   bit goes; a dead robot's whole subtree is disposed when it leaves the scene (its plating material stays: the flying pieces still use it). */
function bitFree(b) { scene.remove(b.o); b.o.traverse(o => { if (o.geometry && o.geometry.userData.bitOwn) o.geometry.dispose(); }); }
function robotFree(R) { R.root.traverse(o => { if (o.skeleton) o.skeleton.dispose(); if (o.geometry) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) if (m !== R.mat) m.dispose(); });
  if (R.fmat) for (const k in R.fmat) R.fmat[k].dispose();
  for (const o of [R.beam, R.aim]) if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } /* they hang off the SCENE, not the robot: 2 meshes left behind per kill */ }
/* (867) the drops: every robot kill drops a GREEN (2 new geometries + 3-4 new materials) and power drops CORES (their own gem / rings / beam); they never expired
   uncollected and were never disposed. Now disposed when taken, and at most DROPCAP of each lie around (the oldest goes, with a puff). */
const DROPCAP = 10;
function dropFree(...objs) { for (const r of objs) if (r) { scene.remove(r); r.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) if (!m.userData.shared) m.dispose(); }); } }
function robotDetach(R, sec, push) {   // a whole section off: every piece left in it (and below it) flies; a SMOKING HOLE stays at the joint it hung from
  const S1 = R.sec[sec]; if (!S1 || S1.off) return; const j = S1.j;
  const under = [sec, ...(ROBOKIDS[sec] || [])].filter(k => R.sec[k] && !R.sec[k].off);
  for (const k of under) { R.sec[k].off = true; for (const pc of R.sec[k].parts) if (pc.alive) robotPiece(R, k, pc, push); if (R.sec[k].frame) R.sec[k].frame.visible = false; }
  for (const sd of ['L', 'R']) { const F = R.fists && R.fists[sd]; if (F && (under.includes('el' + sd) || under.includes('sh' + sd))) { R.fists[sd] = null; R.sec['wr' + sd].off = true; for (const pc of R.sec['wr' + sd].parts) if (pc.alive) robotPiece(R, 'wr' + sd, pc, push); scene.remove(F.j); scene.remove(F.fl); } } // its fist was out: nothing to go back to
  R.holes.push({ j: j.parent, t: 0 });
  explodeSmall(j.getWorldPosition(new THREE.Vector3())); sfxSet('boom', .5, 1.2, 1.4);
  if (sec === 'head') R.eye.visible = false;
}
function explodeSmall(p) { for (let i = 0; i < 10; i++) puff(p, new THREE.Vector3(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 5)), rand(.3, .5), .3, .9, facE(0xffe9a0), facE(0xff4a10), true, 1, 2); shk('misc', .18); }
// THE POWER CORE (build 123, his: "a glowing orb in the middle... a little machine that's glowing -- after you kill him you go collect it"): his chest's
// reactor -- a glowing orb in a chrome cage of spinning rings -- drops when he dies and hovers; walk into it: a VORTEX charge + a burst
const CORES = [];
// (build 125, his: "a better jewel power-up") THE JEWEL: a faceted gem (cyan, lit from within) turning inside a gold ring, five crystal shards orbiting it,
// a soft LIGHT PILLAR rising from it so it reads from across the level; it hovers + pulses; walk into it: a VORTEX charge and a burst of light
// THE POWER CORE (his, build 136: "this power-up is horrendous... needs more detail, the beam needs to be much higher quality... real
// particles"): rebuilt.
//  * the GEM: a cut crystal (hexagonal bipyramid with a girdle band), its own shader -- deep sapphire facets lit by their angle, a hot
//    FRESNEL rim, an inner light that breathes, a glint that sweeps the facets; a white-hot core inside; two gold gyroscope RINGS
//    (counter-rotating, beaded with tiny gems); six small crystal shards drifting in a halo.
//  * the BEAM: a camera-facing shader column 14 m tall -- a white-hot core line inside a soft cyan sheath, streaks rising up it, a
//    flicker, fading into the sky at the top and into a soft floor glow at the bottom (no hard ring).
//  * PARTICLES: motes spiralling up the beam, twinkles round the gem, a pulse puff from the base.
// HEALTH (build 142, his: "build it" -- the Power of Green refills it). HP.max chunks; every enemy hit already bumps P.hitN, and the site
// sets P.hitDmg (wasp / mech / golem 1, Kasa wisp / robot bolt / rocket fist / a blast knockdown 2, robot punch + leap slam 3); hpTick turns
// the new hits into damage. After a hit: HP.iframes s of grace (she blinks). At 0: she is knocked flat (the knock-down flight), the screen
// goes red, and after HP.downT s she is back at the LAST SAFE SPOT (where she last stood on the ground with no enemy near) with full HP and
// a longer grace. The Power of Green refills it all. HUD: a segmented bar under the JET bar (red when low, flashing on a hit).
const HP = { max: 10, iframes: .9, downT: 2.2, respawnGrace: 2.5, safeEvery: .5, safeR: 8 };
const hpEl = document.createElement('div'); hpEl.id = 'hp';
// (build 453, his: "make the health bar more obvious, bigger, CHUNKY ... when you get hit the green chunks could actually BREAK and FALL OFF ... and down in
// the RED, an OUTLINE around the whole thing PULSING"): a framed bar of HP.max bevelled, slanted chunks (bigger on desktop too), green -> amber -> red by
// what is left. A lost chunk flashes white, cracks off its slot and FALLS (spin, gravity, fade) with a few shards; a heal pops chunks back in; every
// hit shakes the bar; at <= HPBAR.low a red outline round the whole bar beats like a heart (paced with the low-HP heartbeat). DOM + Web Animations
// (transform / opacity only, no filters).
const HPBAR = { low: .3, shown: -1, k: ['green', 'amber', 'red'] };
// (build 481, his art: images/ui/hud_health.webp + hud_chunk_*.webp, cut from images/ui_src by tools/hud_art.py): the HEALTH frame (green, plus icon) sits
// ON TOP; its window is see-through (HUDWIN.health, fractions of the frame) and holds HP.max slots, each a pre-tinted chunk image (green / amber /
// red -- no CSS filters on the always-on HUD) whose glow bleeds under the frame. Width: var(--hudw) (index.html: phones ~65% of a desktop).
const HUDWIN = { health: [.1826, .3627, .9151, .6655], power: [.3966, .366, .9132, .6732], volts: [.3942, .363, .9125, .6634] };
const HUDCH = { core: [.293, .188, .801, .752] };
// (build 495, his v2 art: "so they can sit in the upper LEFT corner ... the ends meet up, a nice slant"): ONE image of his whole stack (images/ui/hud_stack.webp,
// tools/hud_art.py), top-left in the safe area; the health chunks / POWER / VOLTS values sit UNDER it in its see-through windows (HUDWIN2: fractions of the stack)
// (build 511) HUD ART sets: v3 (his repaint, the default, untinted) / v2 (+ the HUD TINT copies). win = the see-through windows (fractions of the stack),
// back = each window's slanted black backing (% polygons), ar = the stack's aspect -- all measured from the art's alpha (tools/hud_art.py)
const HUDART = { cur: (() => { try { return localStorage.getItem('santa.hudart') || 'v3'; } catch (e) { return 'v3'; } })(), sets: {
  v3: { ar: 1763 / 830, win: { health: [.2087, .1783, .9421, .3301], power: [.2836, .5783, .7419, .6687], volts: [.2201, .847, .5179, .9145] },
    back: { health: [[21.16, 17.59], [94.44, 17.59], [89.96, 33.25], [20.7, 33.25]], power: [[31.08, 57.59], [74.42, 57.59], [72.09, 67.11], [28.19, 67.11]], volts: [[23.82, 84.46], [52.01, 84.46], [50.31, 91.69], [21.84, 91.69]] }, ring: [19, 15, 77, 20] },
  /* (778) HIS TOP HUD (images/reference/hud -> images/ui/hud_top_open / _closed, cropped to the art): the whole top bar as ONE frame -- health / POWER /
     VOLTS + MENU, and the minimap window (open) or the MENU + MAP buttons (closed). Windows measured from his alpha (the open health slot is a see-through
     hole, so it gets a backing); the closed slots are painted opaque. Chosen by 11b_map's THUD, not by the HUD ART switch. */
  t4o: { src: './images/ui/hud_top_open.webp', ar: 1200 / 387, win: { health: [.1477, .1727, .5639, .2818], power: [.2392, .3964, .5381, .4945], volts: [.2157, .5964, .5410, .6927] },
    back: { health: [[14.8, 17.3], [56.4, 17.3], [53.6, 28.2], [14.8, 28.2]], power: [[0, 0], [0, 0], [0, 0]], volts: [[0, 0], [0, 0], [0, 0]] }, ring: [12, 14, 48, 17] },
  t4c: { src: './images/ui/hud_top_closed.webp', ar: 1200 / 308, win: { health: [.1869, .164, .6309, .352], power: [.27, .486, .5924, .614], volts: [.25, .754, .595, .882] },
    back: { health: [[0, 0], [0, 0], [0, 0]], power: [[0, 0], [0, 0], [0, 0]], volts: [[0, 0], [0, 0], [0, 0]] }, ring: [16, 13, 48, 23] },
  /* (782) his SPLIT bars (images/reference/hud/bars_*): the bars piece top-left, the map frame its own piece top-right (11b THUD). Slots are painted
     opaque, no POWER / VOLTS words: the numbers carry it. SLANT (default) / SQUARE full; STRIP = the minimized one-line version (chips + short slots). */
  bsl: { src: './images/ui/hud_bars_slant.webp', ar: 1505 / 840, win: { health: [.31, .185, .88, .29], power: [.30, .39, .80, .50], volts: [.25, .59, .72, .69] }, back: { health: [[0, 0], [0, 0], [0, 0]], power: [[0, 0], [0, 0], [0, 0]], volts: [[0, 0], [0, 0], [0, 0]] }, ring: [9, 8, 22, 26] },
  bsq: { src: './images/ui/hud_bars_square.webp', ar: 1022 / 729, win: { health: [.40, .15, .91, .28], power: [.36, .37, .87, .49], volts: [.35, .585, .87, .70] }, back: { health: [[0, 0], [0, 0], [0, 0]], power: [[0, 0], [0, 0], [0, 0]], volts: [[0, 0], [0, 0], [0, 0]] }, ring: [10, 7, 27, 24] },
  bst: { src: './images/ui/hud_bars_strip.webp', ar: 1772 / 453, win: { health: [.325, .38, .425, .66], power: [.55, .38, .65, .66], volts: [.78, .38, .88, .66] }, back: { health: [[0, 0], [0, 0], [0, 0]], power: [[0, 0], [0, 0], [0, 0]], volts: [[0, 0], [0, 0], [0, 0]] }, ring: [22, 32, 10, 40] },
  v2: { ar: 1743 / 857, win: { health: [.2083, .1925, .9048, .3151], power: [.3356, .5659, .7229, .6464], volts: [.257, .8285, .5118, .895] },
    back: { health: [[22.2, 19], [93.1, 19], [88.9, 31.8], [20.8, 31.8]], power: [[34.5, 56.3], [73.8, 56.3], [71.6, 64.9], [32, 64.9]], volts: [[26.2, 82.6], [52.4, 82.6], [50.5, 89.8], [24.2, 89.8]] }, ring: [19, 16, 76, 18] } } };
if (!HUDART.sets[HUDART.cur] || HUDART.sets[HUDART.cur].src) HUDART.cur = 'v3';
const HUDWIN2 = HUDART.sets[HUDART.cur].win;
const hudStack = document.createElement('div'); hudStack.id = 'hudstack'; const hudStackImg = document.createElement('img'); hudStackImg.alt = '';
// (build 507, his: "tint those outlines so they fit the game aesthetic a little more"): pre-tinted copies of his stack (tools/hud_art.py: only the pink
// frame metal is recoloured; the windows and cyan lights stay) -- ORIGINAL / VIOLET (default) / CYAN / STEEL, perf panel LOOK > HUD TINT (santa.hudtint)
const HUDTINT = { opts: ['violet', 'cyan', 'steel', 'original'], cur: (() => { try { return localStorage.getItem('santa.hudtint') || 'violet'; } catch (e) { return 'violet'; } })() };
/* (785, his: "the pink is annoying" -> "remake all the UI elements in WHITE, then waves of stuff light up when you hit things / get hit / power up") TOP HUD
   TINT: WHITE (default; frosted glass, his art baked offline to *_w.webp) / NEUTRAL (gunmetal, *_n.webp) / PINK (his neon as painted = the LIT layer, 11b hudPulse) */
const HUDNEU = { t: (() => { try { const v = localStorage.getItem('santa.thudtint'); return ['white', 'neutral', 'pink'].includes(v) ? v : 'white'; } catch (e) { return 'white'; } })() };
const hudNeu = src => HUDNEU.t === 'pink' ? src : src.replace(/\.webp$/, HUDNEU.t === 'white' ? '_w.webp' : '_n.webp');
function hudTintSrc() { { const A = HUDART.sets[HUDART.cur]; if (A && A.src) return hudNeu(A.src) + '?v=' + BUILD; } if (HUDART.cur === 'v3') return './images/ui/hud_stack_v3.webp?v=' + BUILD; /* (511) v3 as he painted it: HUD TINT is for v2 only */ return './images/ui/hud_stack' + (HUDTINT.cur === 'original' ? '' : '_' + HUDTINT.cur) + '.webp?v=' + BUILD; }
hudStackImg.src = hudTintSrc(); hudStack.appendChild(hudStackImg); document.body.appendChild(hudStack);
// (build 500, his: "this should have a transparent background, you shouldn't have to be removing the middle ... it looks horrible"): his art's windows are
// see-through, and he designs it on BLACK -- in the game the live world showed through them, hollow. Each window now gets a near-black backing (shaped to its
// slanted end, HUDBACK: % of the stack, measured from the art's alpha) under the chunks / values, so it reads exactly as he drew it.
const HUDBACK = { health: [[22.2, 19], [93.1, 19], [88.9, 31.8], [20.8, 31.8]], power: [[34.5, 56.3], [73.8, 56.3], [71.6, 64.9], [32, 64.9]], volts: [[26.2, 82.6], [52.4, 82.6], [50.5, 89.8], [24.2, 89.8]] };
const hudBacks = {}; for (const k in HUDBACK) { const d = hudBacks[k] = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:rgba(5,3,12,.94)'; hudStack.insertBefore(d, hudStack.firstChild); }
function hudArtApply() { const A = HUDART.sets[HUDART.cur]; for (const k in A.win) HUDWIN2[k] = A.win[k]; // (511) swap the art: image, aspect, windows, backings, ring
  hudStackImg.src = hudTintSrc(); hudStack.style.aspectRatio = String(A.ar); document.documentElement.style.setProperty('--stackar', String(1 / A.ar));
  for (const k in hudBacks) hudBacks[k].style.clipPath = 'polygon(' + A.back[k].map(([x, y]) => x + '% ' + y + '%').join(',') + ')';
  for (const [el, k] of [[hpEl, 'health'], [powEl, 'power'], [voltsEl, 'volts']]) if (typeof el !== 'undefined' && el && el.parentNode === hudStack) hudPlace(el, k);
  if (typeof hpRing !== 'undefined') Object.assign(hpRing.style, { left: A.ring[0] + '%', top: A.ring[1] + '%', width: A.ring[2] + '%', height: A.ring[3] + '%' }); }
function hudPlace(el, kind) { const w = HUDWIN2[kind]; Object.assign(el.style, { position: 'absolute', left: w[0] * 100 + '%', top: w[1] * 100 + '%', width: (w[2] - w[0]) * 100 + '%', height: (w[3] - w[1]) * 100 + '%', right: 'auto', bottom: 'auto', transform: 'none', margin: '0' });
  if (el.parentNode !== hudStack) hudStack.insertBefore(el, hudStackImg); } // the chunk's solid shape inside its (glow-padded) image
const hudArt = n => './images/ui/' + n + '.webp?v=' + BUILD;
hpEl.style.cssText = 'display:none;pointer-events:none'; hudPlace(hpEl, 'health'); // (495) the health WINDOW of his stack
const hpWin = document.createElement('div'); hpWin.style.cssText = 'position:absolute;inset:0;display:flex;gap:2.5%;padding:0 2.5% 0 2%;box-sizing:border-box;align-items:center';
hpEl.appendChild(hpWin);
const hpSegs = []; for (let i = 0; i < HP.max; i++) { const d = document.createElement('div'); d.style.cssText = 'position:relative;flex:1;height:78%';
  const im = document.createElement('img'); im.alt = ''; const c = HUDCH.core, cw = c[2] - c[0], chh = c[3] - c[1];
  im.style.cssText = `position:absolute;left:${-c[0] / cw * 100}%;top:${-c[1] / chh * 100}%;width:${100 / cw}%;height:${100 / chh}%;pointer-events:none`; d.appendChild(im); hpWin.appendChild(d); hpSegs.push(d); }
const hpRing = document.createElement('div'); hpRing.style.cssText = 'position:absolute;left:1%;top:4%;width:98%;height:39%;border:2px solid #ff2a44;border-radius:10px;opacity:0;pointer-events:none;box-shadow:0 0 10px #ff2a44,inset 0 0 8px rgba(255,42,68,.6)'; hudStack.appendChild(hpRing); // round the health frame of the stack
let hpRingA = null;
const hpVeil = document.createElement('div'); hpVeil.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at center, rgba(255,0,40,0) 72%, rgba(255,0,40,.45) 100%);opacity:0;transition:opacity .15s'; /* (477) edge only, under the HUD */
document.body.appendChild(hpVeil);
function hpCol(hp) { const f = hp / HP.max; return HPBAR.k[f > .6 ? 0 : f > HPBAR.low ? 1 : 2]; }
function hpPaint(d, c) { const im = d.firstChild; if (c) { const src = hudArt('hud_chunk_' + c); if (im.dataset.c !== c) { im.src = src; im.dataset.c = c; } im.style.opacity = '1'; }
  else { if (im.dataset.c !== 'green') { im.src = hudArt('hud_chunk_green'); im.dataset.c = 'green'; } im.style.opacity = '.1'; } } // an empty slot: the chunk's ghost
function hpChunkFall(d, c) { const r = d.firstChild.getBoundingClientRect(); if (!r.width) return; const side = Math.random() < .5 ? -1 : 1;
  const f = document.createElement('img'); f.src = hudArt('hud_chunk_' + c); f.alt = ''; f.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:21;pointer-events:none`;
  document.body.appendChild(f);
  f.animate([{ transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1, offset: 0 }, { transform: 'translate(0,-4px) rotate(0) scale(1.25)', opacity: 1, offset: .12 },
    { transform: `translate(${side * 6}px,-2px) rotate(${side * 8}deg)`, offset: .25 }, { transform: `translate(${side * (18 + Math.random() * 26)}px,${70 + Math.random() * 50}px) rotate(${side * (90 + Math.random() * 140)}deg) scale(.8)`, opacity: 0 }],
    { duration: 820, easing: 'cubic-bezier(.45,0,.9,.55)', fill: 'forwards' }).onfinish = () => f.remove();
  const col = c === 'green' ? '#6dff8a' : c === 'amber' ? '#ffc23a' : '#ff4a5a';
  for (let k = 0; k < 4; k++) { const s = document.createElement('div'), sz = 3 + Math.random() * 5, a = (Math.random() - .5) * Math.PI;
    s.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${sz}px;height:${sz}px;z-index:21;pointer-events:none;background:${k % 2 ? '#fff' : col};clip-path:polygon(50% 0,100% 100%,0 70%)`;
    document.body.appendChild(s); s.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.sin(a) * 40}px,${-Math.cos(a) * 26 + 40}px) rotate(${Math.random() * 400}deg)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.6,.6,1)', fill: 'forwards' }).onfinish = () => s.remove(); } }
// POWER / VOLTS frames (his art): the frame image with the value written in his kit's style -- bold italic white, a coloured glow -- inside its window
function hudFrame(el, kind, glow) { el.textContent = ''; hudPlace(el, kind); // (495) the value in his stack's window, right-aligned after the baked-in word
  const v = document.createElement('b'); v.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;padding-right:9%;box-sizing:border-box;'
    + `font:900 italic var(--hudvf)/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 0 6px ${glow},0 0 2px ${glow},0 1px 2px #000;white-space:nowrap`;
  el.appendChild(v); return v; }
function hpDraw(flash) { const P = player, hp = Math.max(0, Math.min(HP.max, Math.round(P.hp ?? HP.max))), c = hpCol(hp), was = HPBAR.shown < 0 ? hp : HPBAR.shown;
  if (hp < was && typeof hudPulse === 'function') hudPulse('hit', Math.min(1, .55 + (was - hp) * .15)); /* (785) */
  if (hp < was) { for (let i = hp; i < was; i++) hpChunkFall(hpSegs[i], hpCol(was)); hpEl.animate([{ translate: '0 0' }, { translate: '-5px 2px' }, { translate: '4px -2px' }, { translate: '-2px 1px' }, { translate: '0 0' }], { duration: 240 }); }
  hpSegs.forEach((d, i) => hpPaint(d, i < hp ? c : null));
  if (hp > was) for (let i = was; i < hp; i++) hpSegs[i].animate([{ scale: '.2', opacity: 0 }, { scale: '1.25', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 300, delay: (i - was) * 45, easing: 'ease-out', fill: 'backwards' });
  HPBAR.shown = hp;
  const low = hp > 0 && hp <= HP.max * HPBAR.low; // the beating outline
  if (low && !hpRingA) { hpRingA = hpRing.animate([{ opacity: .25, scale: '1' }, { opacity: 1, scale: '1.04', offset: .12 }, { opacity: .35, scale: '1', offset: .3 }, { opacity: .9, scale: '1.03', offset: .42 }, { opacity: .25, scale: '1', offset: .7 }, { opacity: .25, scale: '1' }],
    { duration: 950 - 350 * (1 - hp / (HP.max * HPBAR.low)), iterations: Infinity }); }
  else if (!low && hpRingA) { hpRingA.cancel(); hpRingA = null; hpRing.style.opacity = '0'; } }
function hpHeal(n = HP.max) { const P = player; P.hp = Math.min(HP.max, (P.hp ?? HP.max) + n); hpDraw(); }
// THE SHIELD (build 172, his: "the blinking is dumb -- a pulse where you get hit, like a small shield"): a fresnel energy shell round her,
// invisible until a hit: then it FLASHES with a ripple spreading from the side the blow came from (the knock-back points away from it), sparks
// burst at that spot, and a short pink-cyan pulse rims the screen. While the grace lasts it keeps a faint shimmer.
// THE HIT FLASH ON HER BODY (build 175, his: "a flash on the MESH of the body, not a sphere around it"): every material of a playable character
// gets a hit term -- a bright rim (fresnel) over her whole body + a hot spot that blooms out from the WORLD point the blow landed on and fades.
const HITU = { uHitK: { value: 0 }, uHitP: { value: new THREE.Vector3(0, -999, 0) }, uHitR: { value: 0 } };
// HERO LUMINOSITY (hive worker, his: "add some general luminosity to all the characters -- but not so much it catches up with the parts that should always glow
// brighter (the spot glows)... look at the little robot on the title art, he looks illuminated... in KORAJIN the hero has a fair bit of glow on the ground").
// Every playable character's materials carry the hit term below (hitPatch, at load: no new program at play); it now also adds a SELF-ILLUMINATION (a share of
// her own albedo, HLUM.lum, brighter at night) + a soft FRESNEL RIM in the hero's accent (HLUM.acc), both far below her spot-glow keys (k ~2.5 over a 2.5
// bloom threshold). And a GROUND GLOW: an additive painted pool of her accent on whatever is under her, fading with height, brighter at night (a decal, not a
// light: the light count never changes). Perf LOOK: HERO LUMINOSITY / HERO RIM / HERO GROUND GLOW (remembered).
/* (his, 734: "a weird artifact on some materials from my character glow light... a plane conflict" -- striped bands on the road round her) the ground
   glow sat at floor + .04, and on a street the floor under her is the ground (0) while the road surface is at GRID.y = .04: the glow was COPLANAR with
   the road and z-fought it (additive, depth-tested: alternating lit / unlit scanlines). It now sits HLUM.lift = .06 above the floor and is drawn with a
   polygon offset toward the camera, so it wins against whatever surface it lies on. */
const HLUM = { lift: .06, lum: .4, rim: .5, ground: .7, def: '#ff5ac8', acc: { cyber: '#ff3ab0', cyber2: '#36f4ff', cyber3: '#36f4ff', cyber4: '#c070ff', peaches: '#ff9a6a', robot: '#36f4ff', roach: '#7dff3a', jax: '#36f4ff', gillie: '#7dff3a', moussa: '#ffc23a', pink2: '#ff3aa8', relic: '#3affc8', r0h4: '#ff7a2a', stretch: '#ff5a4a', rodeo: '#ff4a9a', havoc: '#ff3a6a', mammoth: '#ffc83a', kilo: '#ff8a2a', bug: '#ffd23a' } };
try { const o = JSON.parse(localStorage.getItem('santa.hlum') || 'null'); if (o) for (const k of ['lum', 'rim', 'ground']) if (o[k] != null) HLUM[k] = +o[k]; } catch (e) {}
const HLU = { uHLum: { get value() { return HLUM.lum * .45 * (.6 + .7 * (TIME.f || 0)); } }, uHLRimK: { get value() { return HLUM.rim * (.35 + .65 * (TIME.f || 0)); } }, uHLRim: { value: new THREE.Color(HLUM.def) } };
function hitPatch(m, LU) { if (!m || m.userData.hitP) return; m.userData.hitP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, HITU, LU || HLU);
    sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vHW = (modelMatrix * vec4(transformed, 1.)).xyz;\n#include <project_vertex>');
    sh.fragmentShader = 'uniform float uHitK; uniform vec3 uHitP; uniform float uHitR; uniform float uHLum; uniform float uHLRimK; uniform vec3 uHLRim; varying vec3 vHW;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        #ifdef FLAT_SHADED
          vec3 hlN = normal;   /* (GEAR LIT) a flat-shaded gear piece has no vNormal: the face normal */
        #else
          vec3 hlN = normalize(vNormal);
        #endif
        float rim = pow(max(0., 1. - abs(dot(hlN, normalize(vViewPosition)))), 2.);
        outgoingLight += diffuseColor.rgb * uHLum + uHLRim * rim * rim * uHLRimK * .5; /* HERO LUMINOSITY: self-illumination + an accent rim */
        float d = distance(vHW, uHitP), spot = exp(-d * d / max(uHitR * uHitR, .001)) ;
        outgoingLight += (vec3(1.8, 2.4, 2.6) * spot * 1.5 + vec3(1.6, .5, 1.5) * rim * .8 * exp(-d * d / 2.6)) * uHitK; } /* (bots / puppets share her materials: the rim stays round the hit, on HER) */
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|hit2'; }; m.needsUpdate = true; }
/* (2090, Colin: "Cyan's JETPACK and her GUN are much darker than her body" in the dark hub) GEAR LIT: every lit material hung on the hero's rig -- held guns,
   melee weapons, the jetpack + its disc, jet feet, skates, anything a later part attaches to her bones -- gets the SAME hero luminosity as her body (the
   hitPatch term above: albedo self-light x HLUM.lum, brighter at night, + her accent rim + the hit flash). A sweep over her model (gearLitSweep, every
   GEARLIT.every frames, from 04 enemiesTick): new gear is caught the moment it is attached, every hero, no per-builder hook (NEW-HERO RULE). Unlit
   (basic / shader) glow parts are left as they are. Perf LOOK: GEAR LIT: ON (default) / OFF (santa.gearlit) -- OFF zeroes the gear's own uniforms (the
   hero body keeps HLU). A material the gear shares with a world copy (a dropped gun, the jet pickup) self-lights there too: it is the same object. */
const GEARLIT = { on: (() => { try { return localStorage.getItem('santa.gearlit') !== 'OFF'; } catch (e) { return true; } })(), every: 20, n: 0, f: 0, at: null };
const GHLU = { uHLum: { get value() { return GEARLIT.on ? HLU.uHLum.value : 0; } }, uHLRimK: { get value() { return GEARLIT.on ? HLU.uHLRimK.value : 0; } }, uHLRim: HLU.uHLRim };
function gearLitMat(m) { return !!m && !m.userData.hitP && !m.userData.noGearLit && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial); }
function gearLitSweep(force) { if (!model || (!force && (GEARLIT.f++ % GEARLIT.every))) return; GEARLIT.at = model;
  model.traverse(o => { if (!o.isMesh || o.userData.xray) return; for (const m of [].concat(o.material)) if (gearLitMat(m)) { hitPatch(m, GHLU); GEARLIT.n++; } }); }
setTimeout(() => { if (window.JAX) window.JAX.gearlit = { GEARLIT, sweep: () => gearLitSweep(true) }; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GEAR LIT: ' + (GEARLIT.on ? 'ON (guns, melee, jetpack, jet feet, skates: lit like her body)' : 'OFF (old: the gear darker than her)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GEARLIT.on = !GEARLIT.on; try { localStorage.setItem('santa.gearlit', GEARLIT.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
const SHIELD = (() => { const U = { uT: { value: 9 }, uDir: { value: new THREE.Vector3(0, 0, 1) }, uK: { value: 0 }, uG: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main() { vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform vec3 uDir; uniform float uK; uniform float uG; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main() { float f = pow(max(0., 1. - abs(dot(normalize(vN), vV))), 2.2); float ang = acos(clamp(dot(vL, uDir), -1., 1.));
        float ring = exp(-pow(ang - uT * 4.5, 2.) * 18.) * exp(-uT * 3.), spot = exp(-ang * ang * 6.) * exp(-uT * 7.);
        float hexl = .5 + .5 * sin(vL.x * 40.) * sin(vL.y * 40.) * sin(vL.z * 40.);
        float rim = pow(f, 1.6); /* the effect lives on the RIM: her body stays readable through the middle */
        vec3 c = (vec3(.4, 1.6, 2.4) * (ring * (.6 + .6 * hexl) + spot * 1.2) * uK * (.25 + .75 * rim) + vec3(1.6, .5, 1.4) * rim * (uK * .6 * exp(-uT * 5.) + uG * .12)) * .7;
        gl_FragColor = vec4(c, 1.); }` }));
  m.scale.set(.8, 1.1, .8); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, U }; })();
const shieldVeil = document.createElement('div'); shieldVeil.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;transition:opacity .18s;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(255,60,190,.35) 85%, rgba(60,230,255,.45) 100%)'; document.body.appendChild(shieldVeil);
function shieldHit(dmg) { const P = player, U = SHIELD.U; const d = new THREE.Vector3(-P.vel.x, rand(-.1, .4), -P.vel.z); if (d.lengthSq() < .01) d.set(rand(-1, 1), .2, rand(-1, 1)); d.normalize();
  U.uDir.value.copy(d); U.uT.value = 0; U.uK.value = 0; // (build 175) the sphere is gone: the flash is on her body
  HITU.uHitP.value.copy(P.pos).add(new THREE.Vector3(d.x * .3, 1.05 + d.y * .5, d.z * .3)); HITU.uHitK.value = Math.min(1.5, .8 + dmg * .25); HITU.uHitR.value = .12;
  const at = P.pos.clone().add(new THREE.Vector3(d.x * .7, 1 + d.y * .9, d.z * .7));
  for (let q = 0; q < 12 + dmg * 4; q++) spark(at, d.clone().multiplyScalar(rand(2, 5)).add(new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2))), rand(.25, .4), rand(.15, .3), q % 2 ? Math.floor(rand(0, 4)) : 8 + Math.floor(rand(0, 4)), facE([.5, 1.6, 2.2]), { drag: 3 });
  shieldVeil.style.opacity = .55; setTimeout(() => { shieldVeil.style.opacity = 0; }, 120); haptic(25); sfxSet('imp_metal', .45, 1.3, 1.5); }
function shieldTick(dt) { const P = player, U = SHIELD.U; HITU.uHitK.value *= Math.exp(-6 * dt); HITU.uHitR.value = Math.min(.9, HITU.uHitR.value + dt * 2.6); // the spot blooms out + fades U.uT.value += dt; U.uG.value = damp(U.uG.value, P.grace > 0 && !P.down ? 1 : 0, 8, dt);
  SHIELD.m.visible = false; if (SHIELD.m.visible) SHIELD.m.position.set(P.pos.x, P.pos.y + .95, P.pos.z);
  if (model && !model.visible && !selecting) model.visible = true; }
function hpTick(dt) { const P = player; try { if (typeof shTick === 'function') shTick(dt); } catch (e) { if (!window._shErr) { window._shErr = 1; console.warn('hold shield', e); } } { const want = selecting ? 'none' : 'flex'; if (hpEl.style.display !== want) hpEl.style.display = want; } /* (build 145) only in play: not over the loading or select screens */ if (!P.safe) { P.hp = HP.max; P.hitSeen = P.hitN || 0; P.grace = 0; P.safe = P.pos.clone(); hpDraw(); }
  P.grace = Math.max(0, P.grace - dt);
  // the last safe spot: on the ground, alive, nothing hostile within HP.safeR
  P.safeT = (P.safeT || 0) - dt; if (P.safeT <= 0 && P.grounded && !P.down && P.pos.y > -5) { P.safeT = HP.safeEvery; let near = false;
    if (GF.kind === 'flat') for (const G of golems) if (G.alive && Math.hypot(G.pos.x - P.pos.x, G.pos.z - P.pos.z) < HP.safeR) { near = true; break; } if (!near) P.safe.copy(P.pos); } // (build 237) off the flat world the safe spot always follows her (a cube is all 'near': it stayed on an old face and a knock-out sent her back there)
  const n = (P.hitN || 0) - P.hitSeen; P.hitSeen = P.hitN || 0;
  if (n > 0 && !P.down && typeof shBlock === 'function' && shBlock(P)) { P.hitDmg = 0; P.netHit = 0; P.hitKind = null; } /* (12e) THE HOLD SHIELD took it */
  else if (n > 0 && !P.down) { const dmg = P.grace > 0 || (GOD.on && !P.netHit) ? 0 : Math.max(1, P.hitDmg || 1); if (dmg > 0 && typeof comboHurt === 'function') comboHurt(); /* (09d) a hit on her drops / halves the COMBO */ /* GOD MODE: no damage (offline only: a VERSUS hit lands anyway, 11_net) */ P.hitDmg = 0; P.netHit = 0;
    if (dmg > 0) { P.hp = Math.max(0, P.hp - (typeof enAbsorbMe === 'function' ? enAbsorbMe(dmg, P.hitKind) : dmg)); P.hitKind = null; /* (12e) ENERGY first */ P.grace = HP.iframes; hpDraw(true); shieldHit(dmg); setTimeout(() => hpDraw(), 120); hpVeil.style.opacity = .7; setTimeout(() => { if (!P.down) hpVeil.style.opacity = 0; }, 120);
      if (P.hp <= 0) { try { const nb = NET.lastBy && performance.now() - (NET.lastByT || 0) < 6000 ? String(NET.lastBy) : null, bb = BOT.lastBy && performance.now() - (BOT.lastByT || 0) < 6000 ? 'b' + BOT.lastBy.i : null; kfDeath(nb || bb); } catch (e) {} try { dcamStart(); } catch (e) {} /* (12) DEATH CAM: the view turns to her killer (before botKO clears who) */ /* KILL CALLOUTS: her streak ends; who did it (REVENGE) */ P.down = netDownT() || HP.downT; /* (CO-OP step 7) DOWNED: a teammate can revive her before she bleeds out (11_net) */ netKO(); /* ONLINE VERSUS: KO, then a spawn point (11_net) */ botKO(); /* BOT PLAYERS: the bot that downed her scores (12_bots) */ if (typeof TER !== 'undefined' && TER.on) terKO(); if (typeof CP !== 'undefined' && CP.on) cpKO(); /* (12i CUBE PAINT) */ /* (12h TERRITORY) she shatters + a countdown, back at her team's tiles */ hpVeil.style.opacity = 1; /* the K.O. sound: 12b pfbDeath -> 06 sfxDown */
        if (!P.kd) { P.kd = { ph: 'fly', t: 0, back: true }; P.vel.y = Math.max(P.vel.y, KD.lift); P.grounded = false; } } } }
  else { P.hitDmg = 0; P.netHit = 0; }
  if (P.down) { P.down -= dt; if (P.down <= 0) { P.down = 0; P.kd = null; try { setTimeout(() => voicePlay('spawn', .75), 500); } catch (e) {} /* (VO) a spawn line */ P.pos.copy((typeof TER !== 'undefined' && TER.on && terRespawn()) || (typeof CP !== 'undefined' && CP.on && cpRespawn()) || netRespawnAt() || (!NET.vs && typeof spnHerSpot === 'function' && spnHerSpot()) || P.safe); P.cd = 0; /* (12) SPAWN POINTS in a bot match: not beside the bot that got her */ /* (CO-OP step 7) bled out: back at the team's nearest armed beacon / a teammate (11_net) */ GF.tpTag = 'knock-out respawn'; P.vel.set(0, 0, 0); P.hp = HP.max; P.grace = HP.respawnGrace; try { sppRespawn(); } catch (e) {} /* (H) facing the action, protected after GO (12) */ hpVeil.style.opacity = 0; hpDraw();
      for (let q = 0; q < 20; q++) spark(P.pos.clone().setY(P.pos.y + 1), new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), rand(.4, .7), rand(.3, .5), 8 + Math.floor(rand(0, 4)), facE([.6, 1.7, .9]), { drag: 2 }); sfxPickup(); } }
  // the grace blink
  try { gearLitSweep(); } catch (e) {} /* (2090 GEAR LIT) */
  shieldTick(dt); // (build 172) no more blinking: the SHIELD shows the hit
}
// POWER (build 147, his: "the loop should be about POWER -- you're a robot, when you kill the robots you suck up their power"): every kill
// bursts POWER MOTES (spark-sheet glints) that hang a beat, then stream into her chest; each one that lands adds to POWER (the counter
// under the HP bar pulses, a soft chime, her glow flashes). What POWER buys is still his call -- for now it is the score the loop grows on.
const POWER = { n: 0, motes: [], per: { fodder: 3, wasp: 2, kasa: 12, robot: 60 } };
const powEl = document.createElement('div');
powEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 36px);transform:translateX(-50%);z-index:20;pointer-events:none;display:none;transition:transform .12s';
const powVal = hudFrame(powEl, 'power', '#ff2aa8'); // (build 481) his POWER frame
document.body.appendChild(powEl);
function powDraw(kick) { powVal.textContent = POWER.n; if (kick && typeof hudPulse === 'function') hudPulse('power'); /* (785) */ if (kick) { powEl.style.transform = 'scale(1.2)'; setTimeout(() => { powEl.style.transform = 'none'; }, 110); } }
function powerBurst(p, amt) { // amt motes of 1 power each (capped; a big kill gives bigger motes)
  if (amt > 1) comboKill(p); /* (build 248) a kill feeds the COMBO (05g) */
  const n = Math.min(14, amt), each = amt / n;
  for (let i = 0; i < n; i++) POWER.motes.push({ p: p.clone().add(new THREE.Vector3(rand(-.4, .4), rand(0, .8), rand(-.4, .4))), v: new THREE.Vector3(rand(-4, 4), rand(2, 6), rand(-4, 4)), t: -i * .03, amt: each, big: amt > 20 });
}
const HOVER = { fall: 1.6, budget: 2.6, grip: 10, hold: .6 /* (build 584) a held jump holds her altitude this long before the sink */ }; // (build 171: "it's not really working") a hard cap once it is in, longer, and the boots catch her
const _bf = new THREE.Vector3();
function bootFx(dt) { // the BOOT JETS: a little flame + sparks out of each sole, down, while she hangs or right after a jump
  const P = player, rec = RECS[charId]; if (!rec || selecting) return; P.bootKick = Math.max(0, (P.bootKick || 0) - dt);
  if (!rec.feetB) rec.feetB = soleFeet(rec); /* (953) one foot per side, the FIRST rig's, each with its measured SOLE socket (05g soleFeet) */
  const k = Math.max(P.hoverK || 0, P.bootKick > 0 ? 1 : 0); if (k < .05 || P.grounded) { P.bootSnd = 0; sfxFootJet(0); return; }
  sfxFootJet(k, P.vel.y); /* (build 531) the foot jets' soft plasma hiss (06): one looped voice, wobbling, fading in / out with them */
  for (const f of rec.feetB) { const so = soleAt(f); _bf.copy(so.p);
    if (Math.random() < .35 * k) puff(_bf, gravVis(new THREE.Vector3(rand(-.3, .3), -rand(4, 8), rand(-.3, .3))), rand(.16, .26), .2, .04, facE(cosC('jetfeet', 0xffe8fa)), facE(cosC('jetfeet', 0xff3ab0)), true, 1, 3); // (build 171) a bigger flame
    if (Math.random() < .25 * k) puff(_bf, gravVis(new THREE.Vector3(rand(-.5, .5), -rand(1, 3), rand(-.5, .5))), rand(.3, .45), .3, .6, facE(cosC('jetfeet', 0x9ff4ff)), facE(cosC('jetfeet', 0x3060ff)), true, .5, 2);
    if (Math.random() < .35 * k) spark(_bf, gravVis(new THREE.Vector3(rand(-.6, .6), -rand(2, 4), rand(-.6, .6))), rand(.2, .3), rand(.1, .18), Math.floor(rand(0, 4)), facE(cosC('jetfeet', [1.9, .7, 1.6])), { drag: 3 }); } /* (957) the JET FEET cosmetic slot (03e) */
  if (!P.bootSnd) { P.bootSnd = 1; sfxSet('whoosh', .18 * k + .08, 1.7, 2); } }
// THE LANDING MARKER (build 170, his: "I need a way to see what I'm going to land on -- the shadows aren't doing it"): a soft dark blob + a
// cyan ring on whatever is under her (blocks, platforms, decks, the ground), shown in the air; the ring tightens and brightens as she nears it.
const LANDM = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uK; varying vec2 vU; void main() { float r = length(vU - .5) * 2.; float blob = (1. - smoothstep(.0, .55, r)) * .55;
      float rr = .62 + .3 * (1. - uK); float ring = smoothstep(.05, .0, abs(r - rr)) ;
      vec3 c = mix(vec3(0.), vec3(.3, 1.6, 2.2), ring); gl_FragColor = vec4(c, max(blob, ring * (.35 + .55 * uK))); }` }));
  m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return m; })();
function landTick() { hlumTick(); const P = player, air = !P.grounded && !selecting && !P.kd; LANDM.visible = air; if (!air) return;
  if (GF.kind !== 'flat') { const L = GF.L, q0 = LANDM.userData.q0 || (LANDM.userData.q0 = LANDM.quaternion.clone()); GF.local = true; // (build 235) on the face under her, in her frame
    const top = floorBelow(L.x, L.z, L.y + .05), h = L.y - top; gfW(_v.set(L.x, top + .03, L.z), LANDM.position); GF.local = false; LANDM.quaternion.copy(GF.Qd).multiply(q0);
    LANDM.material.uniforms.uK.value = clamp(1 - h / 6, 0, 1); LANDM.scale.setScalar(.8 + Math.min(h, 8) * .06); return; }
  const top = floorBelow(P.pos.x, P.pos.z, P.pos.y + .05), h = P.pos.y - top; alignDecal(LANDM, _hsfP.set(P.pos.x, top, P.pos.z), hsurfN(P.pos.x, top, P.pos.z, _hsfN), .03);
  LANDM.material.uniforms.uK.value = clamp(1 - h / 6, 0, 1); LANDM.scale.setScalar(.8 + Math.min(h, 8) * .06); }
const _pwTo = new THREE.Vector3(), _pwSv = new THREE.Vector3();   /* (fight perf) no 2 new vectors per mote per frame */
function powerTick(dt) { const P = player, chest = _v.set(P.pos.x, P.pos.y + 1.1, P.pos.z);
  { const want = selecting ? 'none' : 'block'; if (powEl.style.display !== want) { powEl.style.display = want; powDraw(); } }
  for (let i = POWER.motes.length - 1; i >= 0; i--) { const M = POWER.motes[i]; M.t += dt; if (M.t < 0) continue;
    if (M.t < .35) { M.v.multiplyScalar(Math.exp(-4 * dt)); M.v.y -= 4 * dt; } // the burst hangs a beat
    else { const to = _pwTo.copy(chest).sub(M.p), d = to.length(), sp = 6 + (M.t - .35) * 30; M.v.lerp(to.normalize().multiplyScalar(sp), 1 - Math.exp(-8 * dt)); // then streams in, faster and faster
      if (d < .5 || M.t > 3) { POWER.motes.splice(i, 1); POWER.n += Math.round(M.amt) || 1; powDraw(true); sfxVolt(.75, (M.amt || 1) >= 5); continue; } /* (build 375) the power motes climb the coin ladder */ }
    M.p.addScaledVector(M.v, dt);
    spark(M.p, _pwSv.copy(M.v).multiplyScalar(-.08), .22, M.big ? .55 : .38, Math.random() < .5 ? Math.floor(rand(0, 4)) : 4 + Math.floor(rand(0, 4)), facE([1.9, .7, 1.6]), { drag: 3, spin: rand(-3, 3) });
  }
}
// SPARKS (build 138, his: "generate a sprite sheet, could be kind of cool"): textures/spark_sheet.webp -- a hand-painted 4x4 sheet
// (gpt-image-2, prompt in tools/spark_sheet_prompt.json): row 0 star glints, 1 rising wisps, 2 crystal flecks, 3 plasma ribbons, small to big.
// One Points cloud (one draw), additive; each spark picks its cell, size, tint, spin, and fades in / out.
const SPARKS = { n: 220 };
{ const g = new THREE.BufferGeometry(), n = SPARKS.n;
  for (const [k, w] of [['position', 3], ['aCell', 1], ['aSize', 1], ['aA', 1], ['aRot', 1], ['aCol', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage));
  const tex = new THREE.TextureLoader().load('./textures/spark_sheet.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `attribute float aCell; attribute float aSize; attribute float aA; attribute float aRot; attribute vec3 aCol; uniform float uScale; varying float vCell; varying float vA; varying float vRot; varying vec3 vCol;
      void main() { vCell = aCell; vA = aA; vRot = aRot; vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = aA > 0. ? aSize * uScale / -mv.z : 0.; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vCell; varying float vA; varying float vRot; varying vec3 vCol;
      void main() { vec2 q = gl_PointCoord - .5; float c = cos(vRot), s = sin(vRot); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) discard;
        float col = mod(vCell, 4.), row = floor(vCell / 4.); vec2 uv = vec2((col + q.x) / 4., 1. - (row + q.y) / 4.);
        vec3 t = texture2D(uMap, uv).rgb; gl_FragColor = vec4(t * vCol * vA, 1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); SPARKS.obj = pts; /* (965) the locker's FX demo moves it onto the title stage (08b) */
  SPARKS.g = g; SPARKS.list = Array.from({ length: n }, () => ({ live: false, p: new THREE.Vector3(), v: new THREE.Vector3() })); SPARKS.head = 0; }
function spark(p, v, life, size, cell, col = 1, o = {}) {
  const S = SPARKS.list[SPARKS.head]; SPARKS.head = (SPARKS.head + 1) % SPARKS.n;
  S.live = true; S.p.copy(p); S.v.copy(v); S.t = 0; S.life = life; S.size = size; S.cell = cell; S.col = typeof col === 'number' ? [col, col, col] : col;
  S.drag = o.drag ?? 1; S.rise = o.rise ?? 0; S.spin = o.spin ?? rand(-2, 2); S.rot = rand(0, 6.28); S.grow = o.grow ?? 0; S.tw = o.tw || 0; }
function updateSparks(dt) {
  const g = SPARKS.g, P = g.attributes.position.array, C = g.attributes.aCell.array, Z = g.attributes.aSize.array, A = g.attributes.aA.array, R = g.attributes.aRot.array, K = g.attributes.aCol.array;
  SPARKS.list.forEach((S, i) => { if (!S.live) { A[i] = 0; return; } S.t += dt; const u = S.t / S.life; if (u >= 1) { S.live = false; A[i] = 0; return; }
    S.v.multiplyScalar(Math.exp(-S.drag * dt)); S.v.y += S.rise * dt; S.p.addScaledVector(S.v, dt); S.rot += S.spin * dt;
    P[i * 3] = S.p.x; P[i * 3 + 1] = S.p.y; P[i * 3 + 2] = S.p.z; C[i] = S.cell; Z[i] = S.size * (1 + S.grow * u); R[i] = S.rot;
    A[i] = Math.min(1, u * 8) * (1 - u) * (S.tw ? .6 + .4 * Math.sin(S.t * S.tw) : 1); K[i * 3] = S.col[0]; K[i * 3 + 1] = S.col[1]; K[i * 3 + 2] = S.col[2]; });
  for (const k of ['position', 'aCell', 'aSize', 'aA', 'aRot', 'aCol']) g.attributes[k].needsUpdate = true;
}
// (build 141, his: "a pretty big hitch when I killed the robot"): each pickup used to ADD its own PointLight -- a change in the scene's light
// count recompiles EVERY lit shader. Now one persistent PICKLIGHT (in the scene from boot, intensity 0 when idle) sits on the nearest pickup.
// And the pickups' own shaders + the green model are WARMED at boot (warmPickups: one of each built far below the level, drawn once, removed).
const PICKLIGHT = new THREE.PointLight(0x60d0ff, 0, 7, 1.6); scene.add(PICKLIGHT);
const CORE = { beamH: 14, beamW: 1.5 };
const CRYSTAL_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const CRYSTAL_FS = `uniform float uT; uniform float uGlow; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() { vec3 n = normalize(vN); float f = 1. - max(dot(n, vV), 0.); float fr = pow(f, 2.2);
    float fid = fract(sin(dot(floor(n * 4.), vec3(12.9, 78.2, 37.7))) * 43758.5); /* each facet its own shade */
    vec3 deep = vec3(.01, .05, .22), mid = vec3(.06, .38, .85), hot = vec3(.7, 1.5, 2.1);
    vec3 c = mix(deep, mid, .25 + .75 * fid * (.6 + .4 * n.y));
    c += hot * fr * (.55 + .25 * uGlow);
    float glint = pow(max(0., sin(fid * 6.283 + uT * 1.7)), 30.); c += vec3(1.8, 2.2, 2.6) * glint;
    gl_FragColor = vec4(c, 1.); }`;
const BEAM_VS = `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const BEAM_FS = `uniform float uT; uniform float uA; varying vec2 vU;
  float h(float x) { return fract(sin(x * 91.3) * 43758.5); }
  void main() { float x = vU.x * 2. - 1., y = vU.y;
    float core = exp(-x * x * 140.), sheath = exp(-x * x * 7.), halo = exp(-x * x * 2.2) * .35;
    float lane = floor((x + 1.) * 7.); float st = smoothstep(.55, 1., fract(y * 3.2 - uT * (.55 + h(lane) * .6) + h(lane + 3.))) * exp(-x * x * 9.);
    float wob = .85 + .15 * sin(uT * 13. + y * 9.) * sin(uT * 7.3);
    float vfade = smoothstep(0., .05, y) * pow(1. - y, 1.6);
    vec3 col = vec3(2.6, 3.2, 3.6) * core + vec3(.25, .9, 1.6) * (sheath * .55 + halo) + vec3(.7, 1.7, 2.4) * st * .55;
    gl_FragColor = vec4(col * vfade * wob * uA, 1.); }`;
const FLOOR_FS = `uniform float uT; uniform float uA; varying vec2 vU;
  void main() { vec2 q = vU * 2. - 1.; float r = length(q); float g = exp(-r * r * 6.) * .9 + exp(-r * r * 40.) * 1.2;
    float sw = .5 + .5 * sin(atan(q.y, q.x) * 3. - uT * 1.5 + r * 6.); g *= .8 + .2 * sw;
    gl_FragColor = vec4(vec3(.25, .85, 1.5) * g * (1. - smoothstep(.8, 1., r)) * uA, 1.); }`;
function coreGemGeo() { // a cut crystal: crown point, girdle band, longer pavilion point -- hexagonal
  const top = new THREE.ConeGeometry(.3, .32, 6, 1, true); top.translate(0, .16 + .09, 0);
  const band = new THREE.CylinderGeometry(.3, .3, .18, 6, 1, true);
  const bot = new THREE.ConeGeometry(.3, .62, 6, 1, true); bot.rotateX(Math.PI); bot.translate(0, -.31 - .09, 0);
  const g = mergeGeometries([top, band, bot].map(x => x.toNonIndexed())); g.computeVertexNormals(); return g; }
function dropCore(p) {
  const g = new THREE.Group(), U = { uT: { value: 0 }, uGlow: { value: 0 }, uA: { value: 0 } };
  const crys = new THREE.ShaderMaterial({ uniforms: U, vertexShader: CRYSTAL_VS, fragmentShader: CRYSTAL_FS, toneMapped: false }); crys.flatShading = true;
  const gemG = coreGemGeo(); const flat = gemG.toNonIndexed(); flat.computeVertexNormals();
  const gem = new THREE.Mesh(flat, crys); g.add(gem);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4.2, 4.5), toneMapped: false })); core.scale.y = 1.6; g.add(core);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc24a, roughness: .25, metalness: .9, emissive: new THREE.Color(.35, .2, .02) });
  const rings = [];
  for (const [rad, tilt] of [[.58, .55], [.68, -.75]]) { const r = new THREE.Group(); r.add(new THREE.Mesh(new THREE.TorusGeometry(rad, .016, 6, 64), gold));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, b = new THREE.Mesh(new THREE.OctahedronGeometry(.035, 0), crys); b.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); r.add(b); }
    const piv = new THREE.Group(); piv.rotation.x = Math.PI / 2 + tilt; piv.add(r); g.add(piv); rings.push(r); }
  const shards = []; for (let k = 0; k < 6; k++) { const sh = new THREE.Mesh(gemG, crys); sh.scale.setScalar(rand(.16, .26)); g.add(sh); shards.push(sh); }
  const beamM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(CORE.beamW, CORE.beamH), beamM); beam.geometry.translate(0, CORE.beamH / 2, 0); beam.frustumCulled = false; scene.add(beam);
  const floorM = new THREE.ShaderMaterial({ uniforms: U, vertexShader: BEAM_VS, fragmentShader: FLOOR_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), floorM); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const light = { intensity: 0, color: 0x60d0ff };
  g.position.copy(p); scene.add(g); CORES.push({ g, gem, core, rings, shards, beam, floor, light, U, v: new THREE.Vector3(rand(-2, 2), 6, rand(-2, 2)), t: 0, rest: false });
  { let live = CORES.filter(c => !c.warm); while (live.length > DROPCAP) { const o = live.shift(), k = CORES.indexOf(o); if (k >= 0) CORES.splice(k, 1); dropFree(o.g, o.beam, o.floor); } } /* (867) */
}
function pickLightTick() { let best = null, bd = 40;
  for (const C of [...CORES, ...GREENS]) { if (C.warm) continue; const d = C.g.position.distanceTo(player.pos); if (d < bd) { bd = d; best = C; } }
  if (!best) { PICKLIGHT.intensity = 0; return; } PICKLIGHT.position.copy(best.g.position).y += .5; PICKLIGHT.color.setHex(best.light.color); PICKLIGHT.intensity = best.light.intensity; }
function updateCores(dt) { const P = player; pickLightTick();
  for (let i = CORES.length - 1; i >= 0; i--) { const C = CORES[i], g = C.g; C.t += dt;
    if (C.warm) { if (C.t > .4) { dropFree(g, C.beam, C.floor); CORES.splice(i, 1); } continue; } const gy = (PSEAT.on ? pickFloor : groundUnder)(g.position.x, g.position.z, g.position.y + 1), fl = gy + 1.1; if (C.rest) { if (C.fl != null && fl > C.fl + .03) pseatNote(fl - C.fl); C.fl = fl; if ((C.pfC = (C.pfC ?? i * .037) - dt) <= 0) { C.pfC = .25; pseatClear(g.position, gy, 1); } } /* (03 PICKUP SEAT) the block layers too; off a block's edge */
    if (!C.rest) { C.v.y -= 20 * dt; g.position.addScaledVector(C.v, dt); if (g.position.y < fl && C.v.y < 0) { g.position.y = fl; C.v.set(0, 0, 0); C.rest = true; C.restT = 0;
        for (let q = 0; q < 24; q++) { const a = q / 24 * 6.283; spark(new THREE.Vector3(g.position.x, gy + .2, g.position.z), new THREE.Vector3(Math.sin(a) * 4, rand(.2, 1.4), Math.cos(a) * 4), rand(.5, .8), rand(.35, .6), 8 + (q % 4), 1.3, { drag: 2.5, rise: -4 }); }
        for (let q = 0; q < 4; q++) spark(g.position, new THREE.Vector3(0, 0, 0), .5, 2.2 + q * .4, q, 1.6, { spin: 0 }); } }
    else { C.restT += dt; g.position.y = fl + Math.sin(C.t * 2.2) * .1; }
    const U = C.U; U.uT.value = C.t; const pulse = .5 + .5 * Math.sin(C.t * 4); U.uGlow.value = pulse; U.uA.value = C.rest ? Math.min(1, C.restT * 1.5) : 0;
    C.gem.rotation.y += dt * 1.1; C.core.rotation.y -= dt * 2.5; C.core.scale.set(1 + .2 * pulse, 1.6 * (1 + .2 * pulse), 1 + .2 * pulse);
    C.rings[0].rotation.z += dt * 1.2; C.rings[1].rotation.z -= dt * .8;
    C.shards.forEach((sh, k) => { const a = C.t * .9 + k / 6 * Math.PI * 2; sh.position.set(Math.cos(a) * 1, .15 * Math.sin(C.t * 1.7 + k * 2), Math.sin(a) * 1); sh.rotation.y += dt * 2; sh.rotation.z = .4 * Math.sin(C.t + k); });
    C.light.intensity = 3 + 2 * pulse;
    // the beam: a cylinder billboard (turns about Y to the camera), its base on the ground
    C.beam.position.set(g.position.x, gy, g.position.z); C.beam.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z);
    C.floor.position.set(g.position.x, gy + .04, g.position.z);
    if (C.rest) { // motes spiralling up the beam, twinkles round the gem, a pulse from the base
      if (Math.random() < .55) { const a = rand(0, 6.283), r = rand(.15, .5); spark(new THREE.Vector3(g.position.x + Math.cos(a) * r, gy + rand(0, 1.5), g.position.z + Math.sin(a) * r), new THREE.Vector3(-Math.sin(a) * 1.2, rand(2.5, 5), Math.cos(a) * 1.2), rand(1.4, 2.4), rand(.3, .55), 4 + Math.floor(rand(0, 4)), 1, { drag: .3, spin: rand(-.8, .8) }); }
      if (Math.random() < .12) { const a = rand(0, 6.283); spark(new THREE.Vector3(g.position.x + Math.cos(a) * .2, gy + rand(.5, 3), g.position.z + Math.sin(a) * .2), new THREE.Vector3(0, rand(3, 5), 0), rand(1.5, 2.5), rand(.9, 1.4), 12 + Math.floor(rand(0, 4)), .8, { drag: .2, spin: rand(-1, 1), grow: .6 }); }
      if (Math.random() < .25) spark(g.position.clone().add(new THREE.Vector3(rand(-.7, .7), rand(-.6, .7), rand(-.7, .7))), new THREE.Vector3(0, .2, 0), rand(.4, .7), rand(.5, 1.1), Math.floor(rand(0, 4)), 1.5, { spin: 0, tw: 25 });
      if ((C.t % 1.6) < dt) for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283; spark(new THREE.Vector3(g.position.x, gy + .15, g.position.z), new THREE.Vector3(Math.sin(a) * 2.4, .3, Math.cos(a) * 2.4), .8, .45, 8 + (q % 4), 1, { drag: 1.5 }); } }
    if (C.rest && P.pos.distanceTo(_v.copy(g.position).setY(g.position.y - 1)) < 1.8) { dropFree(g, C.beam, C.floor); CORES.splice(i, 1); setCharges('vortex');
      for (let q = 0; q < 34; q++) spark(g.position, new THREE.Vector3(rand(-5, 5), rand(1, 8), rand(-5, 5)), rand(.5, .9), rand(.35, .7), 8 + Math.floor(rand(0, 4)), 1.3, { drag: 2, rise: -6 });
      for (let q = 0; q < 16; q++) spark(new THREE.Vector3(g.position.x, gy + rand(0, 8), g.position.z), new THREE.Vector3(rand(-.5, .5), rand(5, 10), rand(-.5, .5)), rand(.5, .8), rand(.8, 1.4), 12 + Math.floor(rand(0, 4)), 1, { drag: .5 });
      for (let q = 0; q < 6; q++) spark(g.position, new THREE.Vector3(0, 0, 0), .45, 2 + q * .5, q % 4, 1.8, { spin: 0 });
      if (!sfxSet('powerup', .8)) sfxPickup(); shk('misc', .2); } }
}
function robotDie(R, push) {
  if (!R.alive) return; R.alive = false; R.G.alive = false; try { celeKill(); } catch (e) {} /* (12c) a big robot down: her kill celebration */ powerBurst(R.root.position.clone().setY(R.root.position.y + ROBOT.S * .55), POWER.per.robot); const i = golems.indexOf(R.G); if (i >= 0) golems.splice(i, 1);
  for (const k of Object.keys(R.sec)) { R.sec[k].off = true; for (const pc of R.sec[k].parts) if (pc.alive) robotPiece(R, k, pc, new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1))); if (R.sec[k].frame) R.sec[k].frame.visible = false; }
  const c = R.root.position.clone().setY(R.root.position.y + ROBOT.S * .55); explode(c, 4.5, 1.8, 1, true, 'boom', 'robot'); dropGreen(c.clone()); // (build 141, his: the POWER OF GREEN comes out of the robot)
  if (R.fists) for (const sd of ['L', 'R']) { const F = R.fists[sd]; if (F) { scene.remove(F.j); scene.remove(F.fl); } }
  setTimeout(() => explode(c.clone().add(new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1))), 3, 1.2, 1, false), 220);
  R.beam.visible = R.aim.visible = false; R.holes.length = 0;
  setTimeout(() => { scene.remove(R.root); robotFree(R); /* (867) */ const k = robots.indexOf(R); if (k >= 0) robots.splice(k, 1); }, 300);
  if (HIVE.endless) setTimeout(() => { if (!selecting) spawnRobot(R.home[0], R.home[1]); }, ROBOT.respawn * 1000); /* (build 553) no endless respawns: enemies come from hives (05d) */
}
function updateRobotBits(dt) {
  /* (frame-rate pass, the heavy fight) the 70 cap was only kept by 4 of the 7 spawn sites -- a robot / wasp / kasa death skipped it and a fight
     piled 126 pieces (each its own draw + shadow draw, a groundUnder a frame). Over the cap the OLDEST start their own end now (sink / fizzle / dust,
     as they would anyway); past 100 the oldest go at once. */
  if (robotBits.length > 70) { for (let i = 0, n = robotBits.length - 70; i < n; i++) { const b = robotBits[i]; if (b.die !== undefined && b.t < b.die) b.die = b.t; }
    while (robotBits.length > 100) { const b = robotBits.shift(); bitFree(b); } }
  for (let i = robotBits.length - 1; i >= 0; i--) { const b = robotBits[i]; b.t += dt; const fl = groundUnderFx(b.o.position.x, b.o.position.z, b.o.position.y + 1) + .25;   /* (FXOPT) the grid lookup */
    const sinking = b.mode === 'sink' && b.t > b.die;
    if (!sinking && (b.o.position.y > fl || b.v.y > 0)) { b.v.y -= 24 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotateX(b.w.x * dt); b.o.rotateY(b.w.y * dt); b.o.rotateZ(b.w.z * dt); }
    if (!sinking && b.o.position.y < fl && b.v.y < 0) { b.o.position.y = fl; if (b.v.y < -3) { sfxDebris(b.o.position); /* (build 834) was sfxThud() per bounce: the rattle */ puff(b.o.position.clone(), new THREE.Vector3(0, .5, 0), .5, .3, 1, facE(0xcfc4b0), facE(0x9a907f), false, .5, 2); } b.v.y *= -.25; b.v.x *= .5; b.v.z *= .5; b.w.multiplyScalar(.4); }
    // (build 122, his: "the parts just sit there and then pop out of existence all at once") each piece goes at its OWN time, its own way:
    // SINK into the ground smoking, FIZZLE away in sparks, or crumble to DUST that the wind carries off
    if (b.die === undefined) { b.die = rand(3, 9) * (b.small ? 1 : 1.3); b.mode = pickOf(Math.random, ['sink', 'sink', 'fizzle', 'dust']); b.s0 = b.o.scale.x; b.f = 0; b.pt = 0; }
    if (b.t > b.die) { b.f += dt; b.pt -= dt; const o = b.o, pos = o.position;
      if (b.mode === 'sink') { pos.y -= dt * .45; o.rotateZ(Math.sin(b.f * 31) * dt * .4); if (b.pt <= 0) { b.pt = .12; puff(pos.clone().setY(fl), new THREE.Vector3(rand(-.3, .3), rand(.6, 1.2), rand(-.3, .3)), rand(.8, 1.3), .2, .8, facE(0x4a443e), facE(0x1e1c1a), false, .5, 1, .4); } if (b.f > 2.4) b.gone = 1; }
      else if (b.mode === 'fizzle') { const k = Math.max(0, 1 - b.f / 1.1); o.scale.setScalar(b.s0 * k); o.rotateY(dt * 6);
        if (b.pt <= 0) { b.pt = .04; puff(pos.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.15, .3), .05, .01, facE(0xffffd0), facE(0xff8020), true, 1, 1, -6); } if (k <= 0) { puff(pos.clone(), new THREE.Vector3(0, .6, 0), .5, .2, .6, facE(0x8a8078), facE(0x3a3530), false, .5, 2); b.gone = 1; } }
      else { const k = Math.max(0, 1 - b.f / 1.8); o.scale.setScalar(b.s0 * k); pos.x += dt * 1.1; pos.z += dt * .5; pos.y += dt * .35;
        if (b.pt <= 0) { b.pt = .07; puff(pos.clone(), new THREE.Vector3(1.4 + rand(-.3, .3), rand(.2, .6), .6 + rand(-.3, .3)), rand(.6, 1.1), .12, .45, facE(0xb8a890), facE(0x6a6050), false, .55, .6); } if (k <= 0) b.gone = 1; } }
    // (frame-rate pass) off the flat world (the cube planet) the 'ground' under a piece is the city 300 m below, so it fell straight through the cube,
    // drawing all the way: a piece that has dropped 25 m below where it began is inside the cube body -- gone (on the flat world nothing falls that far)
    if (b.y0 === undefined) b.y0 = b.o.position.y; if (b.o.position.y < b.y0 - 25) b.gone = 1;
    if (b.gone || b.t > 30) { bitFree(b); robotBits.splice(i, 1); } }
}
const ROV = [];
function updateRobots(dt) {
  updateRobotBits(dt); robotLinksDraw(); updateCores(dt); updateBolts(dt);
  const P = player;
  for (const R of robots) {
    if (!R.alive) continue; if (R.G && R.G.dorm && DORM.on) continue; /* (1399) left far behind: frozen as it is (05 DORM) */ const J = R.J, rp = R.root.position;
    R.cdP -= dt; R.cdL -= dt; R.cdF -= dt; R.flash = Math.max(0, R.flash - dt);
    for (const H of R.holes) { H.t -= dt; if (H.t > 0) continue; H.t = rand(.05, .11); const p = H.j.getWorldPosition(new THREE.Vector3());   // SMOKING HOLES where a section was
      puff(p, new THREE.Vector3(rand(-.4, .4), rand(1.5, 2.6), rand(-.4, .4)), rand(1, 1.6), .3, 1.4, facE(0x3a3530), facE(0x161412), false, .55, .8, .5);
      if (Math.random() < .25) for (let q = 0; q < 4; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.15, .3), .05, .01, facE(0xffffd0), facE(0xff9020), true, 1, 1, -12); }
    if (R.frameMat) R.frameMat.emissiveIntensity = damp(R.frameMat.emissiveIntensity, .05 + .03 * Math.sin(clock * 9), 6, dt);
    // the STEPPED pose: the mixer advances only every 1/ROBOT.fps s (stop-motion), the body moves every frame
    R.animT += dt; R.clipT = (R.clipT || 0) + dt; if (!ROBOT.stepped || R.animT >= 1 / ROBOT.fps) { R.mx.update(R.animT); R.animT = 0; } // (build 120: smooth by default; MENU > ROBOT MOTION: STEPPED = the stop-motion)
    // FOOTFALLS: a foot that lifts and comes down = a stomp: the body DROPS and springs back (recoil + rebound), a thud, the camera feels it near
    R.feet.forEach((f, i) => { if (!f) return; const y = f.getWorldPosition(_t).y - rp.y; if (y > .55) R.fst[i] = 1; else if (y < .32 && R.fst[i]) { R.fst[i] = 0;
      if (R.cur === 'run' || R.cur === 'jump') { R.bv = -2.4; const near = 1 - clamp(Math.hypot(P.pos.x - rp.x, P.pos.z - rp.z) / 30, 0, 1); if (near > 0) { shk('misc', .1 * near); sfxSet('land', .45 * near, .4, .55); } robotSfx('step', rp, { who: 'R', vol: 1.4, rate: .85 }); try { enemyStep(rp.x, rp.y, rp.z, ESTEP.kind.robot.size); } catch (e) {} /* (build 812) its foot on the surface */ } } });
    R.bv += (-R.by * 140 - R.bv * 11) * dt; R.by += R.bv * dt; R.rs.position.y = R.by;
    if (R.dying) { R.dying += dt; const u = R.dying, dd = ROBOANIM.clips.die.duration;
      if (Math.random() < .5) { const p = R.J.chest.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(rand(-1, 1), rand(-.5, 1), rand(-1, 1))); for (let q = 0; q < 5; q++) puff(p, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .35), .07, .01, facE(0xffffd0), facE(0xff8020), true, 1, 1, -12); }
      // (build 134, his: "when you kill him he floats up and dies lying in the air"): the old guess (each section's bounding-sphere centre minus
      // .55 r) sat BELOW a long section lying flat, so the settle LIFTED the body. Now: the true lowest point of everything still showing (armour
      // sections + inner frames), from every 6th vertex in world space
      { let lo = Infinity; R.root.updateMatrixWorld(true);
        R.root.traverse(o => { if (!o.isMesh || !o.visible || o === R.beam || o === R.aim || !o.geometry.attributes.position) return; let vis = true; for (let q = o.parent; q && q !== R.root; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) return;
          const pa = o.geometry.attributes.position, e = o.matrixWorld.elements, st = Math.max(1, Math.floor(pa.count / 400));
          for (let i = 0; i < pa.count; i += st) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const wy = e[1] * x + e[5] * y + e[9] * z + e[13]; if (wy < lo) lo = wy; } });
        if (isFinite(lo)) rp.y = damp(rp.y, rp.y - (lo - groundUnder(rp.x, rp.z, rp.y + 2)), 8, dt); } // (build 120) the body SETTLES on the floor -- it never hovers
      if (u > Math.min(2.6, dd * .85)) robotDie(R, new THREE.Vector3(0, 0, 1)); continue; }
    const dx = P.pos.x - rp.x, dz = P.pos.z - rp.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), see = !selecting && !P.kd && ((d < ROBOT.see && R.G.eng !== false) || (R.G.aggroUntil || 0) > clock); /* THE BOSS FIGHT: a hit makes it see her from anywhere for ROBOT.aggro s */
    const armL = !R.sec.wrL.off && !R.sec.elL.off && !R.sec.shL.off, armR = !R.sec.wrR.off && !R.sec.elR.off && !R.sec.shR.off, head = !R.sec.head.off;
    if (R.detour) { R.detour.t -= dt; if (R.detour.t <= 0) R.detour = null; }
    let dy = (R.detour ? R.detour.yaw : see ? want : R.yaw) - R.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yaw += clamp(dy, -ROBOT.turn * dt, ROBOT.turn * dt) * (R.act === 'jump' ? .3 : 1);
    let speed = 0;
    { if (see && !R.sndSeen) robotSfx('alert', rp, { who: 'R', rate: .9 }); if (see) R.sndSeen = true; else if (d > ROBOT.see + 6) R.sndSeen = false; R.chatT = (R.chatT ?? rand(3, 7)) - dt; if (R.chatT <= 0) { R.chatT = ECHAT.on ? rand(8, 18) : rand(4, 9); if (!ECHAT.on || see) robotSfx('idle', rp, { who: 'R', rate: .9 }); } } /* (build 801) ROBOT SOUND: spotted / quiet chatter */
    const act0 = R.act;
    if (!R.act) {
      if (see && d < ROBOT.punchR && (armL || armR) && R.cdP <= 0 && Math.abs(dy) < .7) { R.act = R.nextSwipe ? 'swipe' : 'punch'; R.nextSwipe = !R.nextSwipe; R.cdP = ROBOT.cdPunch * .5; robotPlay(R, R.act); }
      else if (see && d > ROBOT.jumpMin && d < ROBOT.jumpMax && (R.cdJ || 0) <= 0 && Math.abs(dy) < .5) { R.act = 'jump'; R.cdJ = ROBOT.cdJump + rand(0, 2); R.jFrom = rp.clone(); R.jTo = P.pos.clone().addScaledVector(P.vel, .5); robotPlay(R, 'jump', .1); }
      else if (see && head && d > ROBOT.laserMin + 4 && d < ROBOT.laserMax && R.cdL <= 0 && Math.abs(dy) < .4) { R.act = 'laser'; R.at = 0; R.cdL = ROBOT.cdLaser + rand(0, 2); robotPlay(R, 'roar', .2); }
      else if (see && (armR || armL) && !(R.fists && (R.fists.L || R.fists.R)) && d > ROBOT.fistMin && d < ROBOT.fistMax && R.cdF <= 0 && Math.abs(dy) < .35) { R.act = 'fist'; R.cdF = ROBOT.cdFist + rand(0, 3); robotPlay(R, 'punch'); }
      else if (see && d > ROBOT.punchR * .75) { speed = ROBOT.speed; robotPlay(R, 'run'); }
      else robotPlay(R, 'idle', .25);
    }
    if (R.act && !act0) robotSfx('windup', rp, { who: 'R', rate: .9 }); /* (build 801) a punch / swipe / jump / laser / fist starts: the wind-up call */
    R.cdJ = (R.cdJ || 0) - dt;
    // MOVE: it runs, and anything made of blocks in its way is CRUSHED (the slice's set pieces + hard boxes still turn it)
    const px0 = rp.x, pz0 = rp.z;
    if (speed > 0) { const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw); robotCrush(R, rp.x + fx * 1.1, rp.z + fz * 1.1);
      const nx = rp.x + fx * speed * dt, nz = rp.z + fz * speed * dt;
      overlaps(nx - 1.1, rp.y + .6, nz - 1.1, nx + 1.1, rp.y + 3.6, nz + 1.1, ROV); if (!ROV.length) { rp.x = nx; rp.z = nz; } else { overlaps(nx - 1.1, rp.y + .6, rp.z - 1.1, nx + 1.1, rp.y + 3.6, rp.z + 1.1, ROV); if (!ROV.length) rp.x = nx; else { overlaps(rp.x - 1.1, rp.y + .6, nz - 1.1, rp.x + 1.1, rp.y + 3.6, nz + 1.1, ROV); if (!ROV.length) rp.z = nz; } } }
    // (build 123, his: "he gets stuck on a building, just trying to walk forward -- break through it, go around it, jump over it") STUCK = running but not
    // getting anywhere for ROBOT.stuck s: first SMASH a wider + taller swath ahead (blocks); if it is something solid, go ROUND it (the first side
    // that is clear 3 m out) for a second; if there is no way round, LEAP over it
    if (speed > 0) { const moved = Math.hypot(rp.x - px0, rp.z - pz0); R.stuckT = moved < speed * dt * .3 ? (R.stuckT || 0) + dt : Math.max(0, (R.stuckT || 0) - dt * 2); }
    if ((R.stuckT || 0) > ROBOT.stuck && !R.act) { R.stuckT = 0; const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw);
      if (!robotCrush(R, rp.x + fx * 2.2, rp.z + fz * 2.2, 2)) { let way = null;
        for (const off of [.6, -.6, 1.1, -1.1, 1.6, -1.6]) { const a = R.yaw + off, cx = rp.x + Math.sin(a) * 3, cz = rp.z + Math.cos(a) * 3; overlaps(cx - 1.1, rp.y + .6, cz - 1.1, cx + 1.1, rp.y + 3.6, cz + 1.1, ROV); if (!ROV.length) { way = a; break; } }
        if (way !== null) R.detour = { yaw: way, t: 1.1 };
        else { R.act = 'jump'; R.jFrom = rp.clone(); R.jTo = rp.clone().add(new THREE.Vector3(fx * 7, 0, fz * 7)); robotPlay(R, 'jump', .1); } } }
    if (R.act !== 'jump') rp.y = damp(rp.y, groundUnder(rp.x, rp.z, rp.y + 1.5), 10, dt);
    R.root.rotation.set(0, R.yaw, 0);
    // ATTACKS, on the clip's clock
    const cd = R.acts[R.cur] ? ROBOANIM.clips[R.cur].duration / (ROBOT.ts[R.cur] || 1) : 1, u = R.clipT / cd;
    if (R.act === 'punch' || R.act === 'swipe') {
      if (u >= (R.act === 'punch' ? .42 : .5) && !R.hitDone) { R.hitDone = true; const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw), ahead = dx * fx + dz * fz;
        if (d < ROBOT.punchR + .8 && ahead > 0 && Math.abs(P.pos.y - rp.y) < 3 && !P.kd) { P.vel.x += fx * 13; P.vel.z += fz * 13; P.vel.y = Math.max(P.vel.y, 6); P.grounded = false; P.blastT = .4; P.hitT = .55; P.hitKind = 'melee'; /* (SHIELD) a punch is melee: it goes through */ P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 3); shk('hurt', .35); sfxSet('mhit', .8, .7, .8); sfxSet('clang', .5, .7, .8); }
        else sfxSet('whoosh', .55, .55, .7); robotCrush(R, rp.x + Math.sin(R.yaw) * 2.6, rp.z + Math.cos(R.yaw) * 2.6, 1.4); }
      if (u > .92) { R.act = null; R.hitDone = false; } }
    else if (R.act === 'jump') { // the LEAP: it flies the arc at her (the clip rises + drops), and lands in a crushing SLAM
      const [k0, k1] = ROBOANIM.jk || [.2, .55], w = clamp((u - k0) / (k1 - k0), 0, 1); if (u > k0 && u < k1 + .02) { rp.x = R.jFrom.x + (R.jTo.x - R.jFrom.x) * w; rp.z = R.jFrom.z + (R.jTo.z - R.jFrom.z) * w; }
      rp.y = damp(rp.y, groundUnder(rp.x, rp.z, rp.y + 3), 14, dt); // (the clip carries the rise + fall)
      if (u >= k1 && !R.hitDone) { R.hitDone = true; const p = rp.clone().setY(rp.y + .4); robotCrush(R, rp.x, rp.z, 2.6);
        explode(p, 2.6, 1, 1, false, 'boom', 'robot'); shk('misc', .5); sfxSlamX(.8, .6, .7);   /* (2228) the laser sweep -> a heavy thud */
        if (Math.hypot(P.pos.x - rp.x, P.pos.z - rp.z) < 4.5 && !P.kd) { const k = P.pos.clone().sub(rp).setY(0).normalize(); P.vel.x += k.x * 11; P.vel.z += k.z * 11; P.vel.y = Math.max(P.vel.y, 7); P.grounded = false; P.blastT = .4; P.hitT = .55; P.hitKind = 'melee'; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 3); } }
      if (u > Math.min(.95, (ROBOANIM.jk ? ROBOANIM.jk[1] : .55) + .12)) { R.act = null; R.hitDone = false; } }
    else if (R.act === 'laser') { R.at += dt; const t = R.at, eye = R.eye.getWorldPosition(new THREE.Vector3());
      // (build 125, his: "I don't love his laser eye... just straight lines") THE PLASMA VOLLEY: the eye CHARGES (it flares, sparks are drawn into it), then
      // three glowing bolts with trails, a beat apart, each curving after her; they blast where they land
      const ch = clamp(t / .75, 0, 1); R.eye.material.color.setRGB(3 + ch * 8, .4 + ch * 2, .9 + ch * 4);
      if (t < .75 && Math.random() < .7) { const o = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(1, 1.8)); puff(eye.clone().add(o), o.clone().multiplyScalar(-2.4), .4, .12, .02, facE(0xffd0ff), facE(0xff40c0), true, 1, 0); }
      for (const [k, at] of [[0, .75], [1, .95], [2, 1.15]]) if (t >= at && (R.shots || 0) <= k) { R.shots = k + 1; robotBolt(eye, P.pos.clone().setY(P.pos.y + 1).addScaledVector(P.vel, .35 + k * .1)); sfxSet('plasma', .7, .8, .95); }
      if (t > 1.45) { R.act = null; R.shots = 0; R.eye.material.color.setRGB(3, .4, .9); } }
    else if (R.act === 'fist') { // BOTH fists, a beat apart
      if (u > .4 && !R.f1) { R.f1 = 1; robotFistGo(R, armR ? 'R' : 'L', P.pos.clone().addScaledVector(P.vel, .45)); }
      if (u > .62 && !R.f2) { R.f2 = 1; if (armL && armR) robotFistGo(R, 'L', P.pos.clone().addScaledVector(P.vel, .7).add(new THREE.Vector3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5)))); }
      if (u > .75) { R.act = null; R.f1 = R.f2 = 0; } }
    if (R.beam.visible) { R.beamT -= dt; R.beam.material.opacity = Math.max(0, R.beamT / .22) * .9; if (R.beamT <= 0) R.beam.visible = false; }
    robotFistTick(R, dt);
  }
}
// THE CRUSH: blocks inside a disc of r m at (x, z), from its feet up to its shoulders, come down as rubble (their own material), the rest collapses
function robotCrush(R, x, z, r = 1.3) {
  const rp = R.root.position, y0 = rp.y + .1, y1 = rp.y + ROBOT.S * .85, touched = new Set(); let n = 0;
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL) && n < ROBOT.crush; i++) for (let k = Math.floor((z - r) / CELL); k <= Math.floor((z + r) / CELL) && n < ROBOT.crush; k++) {
    if (Math.hypot((i + .5) * CELL - x, (k + .5) * CELL - z) > r) continue;
    for (let j = Math.max(0, Math.floor(y0 / CELL)); j <= Math.floor(y1 / CELL) && n < ROBOT.crush; j++) { const cl = cells.get(key(i, j, k)); if (!cl) continue;
      touched.add(cl.sid); spawnDebris((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, Math.sin(R.yaw) * rand(3, 7) + rand(-2, 2), rand(2, 6), Math.cos(R.yaw) * rand(3, 7) + rand(-2, 2), cl.color, CELL * rand(.5, .85), rand(2.5, 4.5), 8, cl.fam); removeCell(cl); n++; } }
  if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); shk('misc', .12);
    // (build 125, his: "when he breaks through walls it should make a noise -- like he's breaking through walls") a stone-break CRASH (at most every .3 s),
    // louder the more came down; a big breach adds the cave-in rumble
    const near = 1 - clamp(Math.hypot(player.pos.x - x, player.pos.z - z) / 40, 0, 1);
    if (near > 0 && clock - (R.crashT || -9) > .3) { R.crashT = clock; sfxSet('crash', Math.min(1, .45 + n / 18) * near, .75, 1.0); if (n > 8) sfxSet('rumble', .55 * near, .8, 1); } }
  return n;
}
// a PLASMA BOLT: a hot core with a trail; it curves toward her (BOLT.turn rad/s) and blasts on whatever it meets
const BOLTS = [], BOLT = { v: 21, turn: 1.6, life: 2.6, geo: new THREE.IcosahedronGeometry(.22, 1), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .7, 2.6), toneMapped: false }) };
function robotBolt(from, to) { const m = new THREE.Mesh(BOLT.geo, BOLT.mat); m.position.copy(from); scene.add(m); BOLTS.push({ m, v: to.clone().sub(from).normalize().multiplyScalar(BOLT.v), t: 0 }); }
function updateBolts(dt) { const P = player;
  for (let i = BOLTS.length - 1; i >= 0; i--) { const B = BOLTS[i], p = B.m.position; B.t += dt;
    const want = P.pos.clone().setY(P.pos.y + 1).sub(p).normalize().multiplyScalar(BOLT.v); B.v.lerp(want, Math.min(1, BOLT.turn * dt)).setLength(BOLT.v); p.addScaledVector(B.v, dt);
    B.m.scale.setScalar(.85 + .3 * Math.sin(B.t * 40)); puff(p.clone(), B.v.clone().multiplyScalar(-.08), .35, .3, .05, facE(0xffb0f0), facE(0xff2090), true, .9, 2);
    const hitP = P.pos.distanceTo(_v.copy(p).setY(p.y - 1)) < .9 && !P.kd, hitW = solidAt(p) || p.y < groundUnder(p.x, p.z, p.y + 1);
    if (hitP || hitW || B.t > BOLT.life) { scene.remove(B.m); BOLTS.splice(i, 1);
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * 7; P.vel.z += k.z * 7; P.vel.y = Math.max(P.vel.y, 4); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); shk('hurt', .25); }
      explode(p.clone(), 1.3, .7, .6, false); } } }
function robotLine(m, a, b) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(_up, d.normalize()); m.scale.set(1, L, 1); }
// THE ROCKET FIST: the hand section flies an arc to the spot, digs in with a blast, waits, flies back and re-attaches
// THE ROCKET FISTS (build 123, his: "he has two hands -- why don't they BOTH launch and shoot you... just have rocket fire on the back of the hand"):
// either fist flies an arc at her, digs in with a blast, waits, flies back and re-attaches; a ROCKET FLAME burns on its back the whole way
const RFLAME = { geo: (() => { const g = new THREE.ConeGeometry(.22, 1, 10, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, -.5); return g; })(),
  mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, .35), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }) };
function robotFistGo(R, side, to) {
  const j = R.J['wr' + side]; if (!j || R.sec['wr' + side].off) return; const wp = j.getWorldPosition(new THREE.Vector3());
  R.fists = R.fists || {}; const fl = new THREE.Mesh(RFLAME.geo, RFLAME.mat); scene.add(fl);
  R.fists[side] = { j, par: j.parent, lp: j.position.clone(), lq: j.quaternion.clone(), ls: j.scale.clone(), from: wp, to: to.setY(groundUnder(to.x, to.z, to.y + 2) + .3), t: 0, st: 'out', fl, prev: wp.clone() };
  scene.attach(j); sfxSet('whoosh', .7, .6, .7); sfxLaunch(); // (attach keeps its true size off the scaled skeleton)
}
function robotFistTick(R, dt) {
  if (!R.fists) return;
  for (const side of ['L', 'R']) { const F = R.fists[side]; if (!F) continue; F.t += dt; const j = F.j;
    if (R.sec['wr' + side].off) { scene.remove(F.fl); R.fists[side] = null; continue; }
    const fire = F.st !== 'stuck';
    if (F.st === 'out') { const u = clamp(F.t / .7, 0, 1); j.position.lerpVectors(F.from, F.to, u); j.position.y += Math.sin(u * Math.PI) * 3;
      if (u >= 1) { F.st = 'stuck'; F.t = 0; explode(F.to.clone(), 1.8, .8, 1, false); const P = player; if (P.pos.distanceTo(F.to) < 2.2 && !P.kd) { P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); } } }
    else if (F.st === 'stuck') { if (F.t > 1.4) { F.st = 'back'; F.t = 0; F.from2 = j.position.clone(); sfxSet('whoosh', .5, .7, .8); } }
    else { const home = F.par.localToWorld(F.lp.clone()), u = clamp(F.t / .55, 0, 1); j.position.lerpVectors(F.from2, home, u * u); j.position.y += Math.sin(u * Math.PI) * 1.5;
      if (u >= 1) { scene.remove(j); F.par.add(j); j.position.copy(F.lp); j.quaternion.copy(F.lq); j.scale.copy(F.ls); scene.remove(F.fl); R.fists[side] = null; sfxSet('clang', .5, .6, .7); continue; } }
    // it flies KNUCKLES FIRST, the flame out of its back along the flight
    const v = j.position.clone().sub(F.prev); F.prev.copy(j.position);
    if (fire && v.lengthSq() > 1e-6) { const d = v.normalize(); j.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
      F.fl.visible = true; F.fl.position.copy(j.position).addScaledVector(d, -.35); F.fl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().negate());
      F.fl.scale.set(1, 1, 1.4 + Math.random() * .8); puff(F.fl.position.clone().addScaledVector(d, -.6), d.clone().multiplyScalar(-3), .3, .25, .6, facE(0xffd080), facE(0xff5020), true, .8, 2); }
    else F.fl.visible = false; }
}
// THE WALK (build 121): the phase runs with the distance it covers (so the feet never skate): legs swing from the hips, the torso bobs on each step and
// twists against them, the arms counter-swing, the head nods; standing, it breathes; attacking, both fists SLAM forward
function golemPose(G, sp, dt) {
  const R = G.rig; if (!R) return; G.wph = (G.wph || 0) + sp * dt * 2.6 / (G.gait || 1); G.wk = damp(G.wk || 0, Math.min(1, sp / 1.6), 8, dt);
  const ph = G.wph, w = G.wk, s = Math.sin(ph), c = Math.cos(ph), P = G.piv || GOLEMRIG.piv, L = clamp((G.lunge || 0) / .25, 0, 1) * .7, mk = G.mech ? .3 : 1; // (build 172) a mech walks heavy + level: no cute rocking
  R.legL.rotation.x = s * .62 * w; R.legR.rotation.x = -s * .62 * w;
  R.legL.position.y = P.legL[1] + Math.max(0, -c) * .05 * w; R.legR.position.y = P.legR[1] + Math.max(0, c) * .05 * w; // each foot lifts on its swing
  R.torso.position.y = P.torso[1] + Math.abs(c) * .05 * w - (1 - Math.abs(c)) * .02 * w + Math.sin(clock * 2.2 + G.t) * .008 * (1 - w);
  R.torso.rotation.set(.08 * w + L * .5, s * .16 * w * mk, -s * .06 * w * mk);
  R.armL.rotation.set(-s * .55 * w - L * 2.4, 0, .06); R.armR.rotation.set(s * .55 * w - L * 2.4, 0, -.06);
  R.head.rotation.set(Math.abs(c) * .06 * w * mk - L * .2, -s * .1 * w * mk, 0);
  if (G.mech) { const iw = 1 - w, sw = G.t * .9 + (G.sway || 0); R.torso.rotation.y += Math.sin(sw) * .05 * iw + (G.qTorso || 0); R.torso.rotation.z += Math.sin(sw * .7) * .02 * iw;   /* (MLIFE) an idle sway + the quirk's hip swivel */
    R.head.rotation.y += G.qHead || 0; R.head.rotation.z += G.qTilt || 0; R.torso.rotation.x += G.qPitch || 0; }
  if (G.mech || G.wind > 0 || G.aimU) mechArm(G, R, dt); /* (MECH-02) the plasma arm comes up and aims -- EASED (MARM), never a snap */
}
// ---- MECH LIFE (MLIFE; his: "they all have the EXACT same cadence... they need randomness: stop, pause, swivel at the hips, look around, do dumb stuff, maybe shoot
// other enemies by accident... a robot 'oopsie' noise; when you shoot them their arm goes off and shoots in a different direction... they get stuck a lot").
// QUIRKS every few seconds (weighted): LOOK (stops, swivels at the hips + turns its head side to side), SCAN (a torso sweep as it walks), STUMBLE (a trip:
// pitched forward, slowed), DRIFT (wanders a few metres off its line). FRIENDLY FIRE: its bolt hits another enemy in its way (a flyer too) -> an OOPSIE
// (a beep-boop + a head tilt). HIT: a flinch + the arm jerks and fires a STRAY bolt off in a random direction (now and then). UNSTICK: no progress for
// 1.5 s while trying to walk = a side step round it; inside something = nudged out to the nearest clear spot.
const MLIFE = { quirk: [3.5, 8], w: { look: 3, scan: 2, stumble: 1.2, drift: 2.5, none: 2 }, stray: .35, stuckT: 1.5, stuckD: .35 };
function golemClearSpot(x, z) { if (!golemBlocked(x, groundUnder(x, z, 40), z)) return [x, z];
  for (let r = .8; r <= 4.8; r += .8) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + r, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (!golemBlocked(px, groundUnder(px, pz, 40), pz)) return [px, pz]; }
  return [x, z]; }
// a quirk's effect on the walk this frame: { k: speed x, yaw: heading offset }
function mechQuirk(G, dt) { G.qT = (G.qT ?? 3) - dt; let k = 1, yaw = 0;
  if (G.qT <= 0 && !G.q && !(G.wind > 0)) { G.qT = rand(...MLIFE.quirk); let tot = 0; for (const n in MLIFE.w) tot += MLIFE.w[n]; let r = Math.random() * tot, pick = 'none';
    for (const n in MLIFE.w) { r -= MLIFE.w[n]; if (r <= 0) { pick = n; break; } }
    if (pick !== 'none') G.q = { k: pick, t: 0, T: pick === 'look' ? rand(1.2, 2.4) : pick === 'scan' ? rand(1.5, 2.5) : pick === 'stumble' ? .55 : rand(1.4, 2.6), dir: Math.random() < .5 ? -1 : 1 }; }
  const Q = G.q; let tor = 0, hd = 0, pit = 0;
  if (Q) { Q.t += dt; const u = Q.t / Q.T, env = Math.sin(Math.min(1, u) * Math.PI);
    if (Q.k === 'look') { k = 0; tor = Math.sin(Q.t * 2.2) * .55 * env * Q.dir; hd = Math.sin(Q.t * 2.2 + .6) * .45 * env * Q.dir; }
    else if (Q.k === 'scan') { k = .55; tor = Math.sin(Q.t * 3) * .45 * env; }
    else if (Q.k === 'stumble') { k = .25; pit = Math.sin(Math.min(1, u) * Math.PI) * .45; }
    else if (Q.k === 'drift') { yaw = .9 * Q.dir * env; k = .7; }
    if (Q.t >= Q.T) G.q = null; }
  if (G.oops > 0) { G.oops -= dt; k = 0; G.qTilt = damp(G.qTilt || 0, .35, 10, dt); } else G.qTilt = damp(G.qTilt || 0, 0, 6, dt);
  G.qTorso = damp(G.qTorso || 0, tor, 8, dt); G.qHead = damp(G.qHead || 0, hd, 8, dt); G.qPitch = damp(G.qPitch || 0, pit, 10, dt);
  return { k, yaw }; }
// OOPSIE: its bolt hit a friend -- a beep-boop, the head tilts, it stands a beat
function mechOops(G) { if (!G || !G.alive || G.oops > 0) return; G.oops = 1.1; G.q = null;
  const A = typeof AC !== 'undefined' && AC; if (!A || G.pos.distanceTo(player.pos) > 30) return; robotSfx('idle', G.pos, { vol: 1.6, force: true }); }   /* (santa, lane E sound audit) the chosen RECORDED robot set only: its square-wave beep-boop fallback is deleted (real recorded sounds only) */
// HIT: the arm jerks up and lets a STRAY bolt go somewhere it was not aiming
function mechStray(G) { if (!G.rig || Math.random() > MLIFE.stray || G.wind > 0) return; G.aimHold = .5; G.aimKick = 1;
  setTimeout(() => { if (!G.alive || !G.rig) return; const f = G.rig.armR.localToWorld(new THREE.Vector3(-.05, -.4, .25)), a = rand(0, 6.283);
    mshots.push({ p: f, v: new THREE.Vector3(Math.sin(a), rand(-.05, .35), Math.cos(a)).normalize().multiplyScalar(MECH2.shot.v), t: 0, by: G }); sfxSet('plasmaHit', .35, 1.4, 1.6); }, 140); }
// UNSTICK: trying to walk, getting nowhere for MLIFE.stuckT s -> a side step for a moment; inside a solid -> out to the nearest clear spot
function mechUnstick(G, dt, want) { if (golemBlocked(G.pos.x, G.pos.y, G.pos.z)) { const c = golemClearSpot(G.pos.x, G.pos.z); G.pos.x = damp(G.pos.x, c[0], 6, dt); G.pos.z = damp(G.pos.z, c[1], 6, dt); }
  if (want < .3 || G.wind > 0) { G.prT = 0; G.prP = null; return; }
  if (!G.prP) { G.prP = G.pos.clone(); G.prT = 0; } G.prT += dt;
  if (G.prT >= MLIFE.stuckT) { if (Math.hypot(G.pos.x - G.prP.x, G.pos.z - G.prP.z) < MLIFE.stuckD) G.side = { a: (Math.random() < .5 ? 1 : -1) * rand(1.2, 1.9), t: rand(.8, 1.4) }; G.prP.copy(G.pos); G.prT = 0; } }

// THE AIM ARM, eased (his: "when they aim their arm up there's no ease or tween -- straight up when they shoot, then straight down"): the arm RISES over
// MARM.up s with an ease-out + a little overshoot (the 'about to fire' tell), TRACKS her pitch with damping, KICKS on the shot, HOLDS MARM.hold s, then
// LOWERS over MARM.down s with an ease-in-out back into the walk's swing (the pose is a blend of the walk arm and the aim arm by that weight).
const MARM = { up: .35, down: .42, hold: .45, x: -1.45, z: -.15, over: 1.2, kick: .32, pitchK: 7 }; /* (MLIFE, his: "technically blended but it doesn't look like it") a slower, deliberate raise + lower */
function mechArm(G, R, dt) { const want = G.wind > 0 || (G.aimHold || 0) > 0; G.aimHold = Math.max(0, (G.aimHold || 0) - dt);
  if (want) { if (!G.aimRise) { G.aimRise = true; G.aimFrom = G.aimU || 0; G.aimT = 0; } G.aimT += dt; }
  else { if (G.aimRise) { G.aimRise = false; G.aimFrom = G.aimU || 0; G.aimT = 0; } G.aimT = (G.aimT || 0) + dt; }
  let k; if (G.aimRise) { const u = Math.min(1, G.aimT / MARM.up), c1 = MARM.over, c3 = c1 + 1, b = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); k = G.aimFrom + (1 - G.aimFrom) * b; }   /* ease-out-back */
  else { const u = Math.min(1, G.aimT / MARM.down), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; k = G.aimFrom * (1 - e); }                                                 /* ease-in-out */
  G.aimU = k > .001 || G.aimRise ? k : 0; if (!G.aimU) return;
  const P = player, dx = P.pos.x - G.pos.x, dz = P.pos.z - G.pos.z, el = Math.atan2(P.pos.y + .9 - (G.pos.y + 1.3), Math.hypot(dx, dz) || 1);   /* her height: the arm tracks it, damped */
  G.aimP = damp(G.aimP ?? 0, clamp(el, -.6, .7), MARM.pitchK, dt); G.aimKick = Math.max(0, (G.aimKick || 0) - dt * 7);
  const ax = MARM.x - G.aimP - MARM.kick * G.aimKick * G.aimKick, wx = R.armR.rotation.x, wz = R.armR.rotation.z;
  R.armR.rotation.set(wx + (ax - wx) * k, 0, wz + (MARM.z - wz) * Math.min(1, k)); }
const GOV = [];
function golemBlocked(x, y, z) { overlaps(x - GOLEM.half, y + .05, z - GOLEM.half, x + GOLEM.half, y + GOLEM.height, z + GOLEM.half, GOV); return GOV.length > 0; }
// ---------------------------------------------------------------- KASA (his enemy_01, build 135)
// (his: "an enemy in the enemies folder... a bunch of floating parts that need to be broken apart, his little ribbons dynamic, he basically
// floats around... you shoot him"). models/enemies/enemy_01_parts.glb is his Tripo model WELDED and split into named pieces (Blender, tools
// note in the commit): body / rock_1..8 / rib_1..6 / banner_1..2 / flame_1..4, each rock + flame pivoting on its own centre, each ribbon on its TOP.
// It floats (hover + bob), drifts to keep a firing distance, the rocks ORBIT round it, the ribbons + banners SWAY (a vertex sway weighted
// down their length, lagging its motion), the flames flicker. ROCKS break off one by one (each its own hit points; a blast takes the two
// nearest) -- while half or more still orbit, the body takes HALF damage (the tactic: strip the rocks, then the body). ATTACK: the eye
// flares, then it throws a green FLAME WISP that homes slowly on her (shoot it down, or dodge); a hit knocks her back. Death: every piece
// left flies apart, tumbles, lands and sinks; a green burst.
const KASA = { file: './models/enemies/enemy_01_parts.glb', S: 2.6, hover: 2.4, hp: 6, rockHp: 1, see: 28, near: 8, far: 14, speed: 2.4,
  orbit: .55, fireEvery: [2.8, 4.2], flare: .6, bolt: { v: 7.5, turn: 1.6, life: 4.5, r: .7, push: 9 }, respawn: 25, sway: .035,
  homes: [[-26, 46], [44, 12]] }; // (build 144) out past the quiet ring
let KASAGLB = null; const kasas = [], kbolts = [];
function kasaClothMat(base, U) { // the body material + a sway down the cloth (weight = how far below its pivot the vertex hangs)
  const m = base.clone(); m.onBeforeCompile = sh => { sh.uniforms.uKT = U.t; sh.uniforms.uLag = U.lag;
    sh.vertexShader = 'uniform float uKT; uniform vec3 uLag; attribute float aSw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float kph = uKT * 2.3 + position.y * 7.0 + modelMatrix[3].x * 3.1 + modelMatrix[3].z * 2.3;
      transformed.x += (sin(kph) * ${KASA.sway.toFixed(3)} - uLag.x) * aSw; transformed.z += (cos(kph * .83) * ${(KASA.sway * .8).toFixed(3)} - uLag.z) * aSw;
      transformed.y += abs(uLag.x + uLag.z) * -.3 * aSw;`); };
  m.customProgramCacheKey = () => 'kasacloth'; return m; }
function spawnKasa(x, z) {
  if (!KASAGLB) { gltfLoader.load(KASA.file + '?v=' + BUILD, g => { KASAGLB = g; spawnKasa(x, z); }, undefined, e => console.warn('kasa', e)); return; }
  const root = KASAGLB.scene.clone(true), S = KASA.S, U = { t: { value: 0 }, lag: { value: new THREE.Vector3() } };
  root.scale.setScalar(S); const K = { root, U, hp: KASA.hp, alive: true, home: [x, z], vel: new THREE.Vector3(), t: rand(0, 9), cd: rand(1.5, 3), flareT: 0,
    rocks: [], cloth: [], flames: [], body: null, yaw: 0, orb: rand(0, 6.28), dead: null, flash: 0 };
  const mats = new Map(), clothMats = new Map();
  root.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = !!o.isSkinnedMesh === false; /* rigid parts cull (frame-rate pass) */ const kind = o.name.split('_')[0];
    let m = mats.get(o.material); if (!m) { m = o.material.clone(); glowPatch(m, { self: 1, kC: 2.6, vC: .45 }); m.emissive = new THREE.Color(0); mats.set(o.material, m); }
    if (kind === 'rib' || kind === 'banner') { let c = clothMats.get(o.material); if (!c) { c = kasaClothMat(m, U); clothMats.set(o.material, c); } c.side = THREE.DoubleSide;
      const pa = o.geometry.attributes.position, n = pa.count; o.geometry.computeBoundingBox(); const len = Math.max(.02, -o.geometry.boundingBox.min.y), w = new Float32Array(n);
      for (let i = 0; i < n; i++) w[i] = Math.pow(clamp(-pa.getY(i) / len, 0, 1), 1.4); o.geometry = o.geometry.clone(); o.geometry.setAttribute('aSw', new THREE.BufferAttribute(w, 1)); o.material = c; K.cloth.push(o); }
    else { o.material = m; if (kind === 'rock') K.rocks.push({ m: o, rest: o.position.clone(), hp: KASA.rockHp, alive: true, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(.8), ph: rand(0, 6.28) });
      else if (kind === 'flame') K.flames.push({ m: o, rest: o.position.clone(), ph: rand(0, 6.28) }); else if (kind === 'body') K.body = o; } });
  K.mats = [...mats.values(), ...clothMats.values()];
  const y = groundUnder(x, z, 40) + KASA.hover; root.position.set(x, y, z); scene.add(root);
  K.G = { kasa: K, pos: new THREE.Vector3(), alive: true, drop: 0, hp: 1, r: .32 * S, h: .86 * S, cy: .43 * S, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(K.G); kasas.push(K); if (CUR) (CUR.kasas = CUR.kasas || []).push(K);
  return K;
}
function kasaRockBreak(K, R, push) {
  if (!R.alive) return; R.alive = false; const p = R.m.getWorldPosition(new THREE.Vector3()); R.m.visible = false;
  for (let q = 0; q < 7; q++) spawnDebris(p.x + rand(-.2, .2), p.y + rand(-.2, .2), p.z + rand(-.2, .2), (push ? push.x * 3 : 0) + rand(-4, 4), rand(2, 6), (push ? push.z * 3 : 0) + rand(-4, 4), jitter(0xc99a64, .1), rand(.12, .26), rand(1.5, 3), 12);
  for (let q = 0; q < 10; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.3, .5), .25, .05, facE(0xd0fff0), facE(0x30ffb0), true, 1, 2); // the rune's glow escaping
  sfxSet('imp_rock', .7, .85, 1.05); sfxSet('stone', .4, .8, 1);
}
function kasaHurt(K, dmg, push, at) {
  if (!K.alive) return; push = push ? push.clone() : new THREE.Vector3();
  const live = K.rocks.filter(r => r.alive);
  // a shot that lands on a rock breaks the rock (bulletHit passes `at`); a blast (dmg >= 3) takes the two nearest rocks too
  if (at) { let best = null, bd = .55 * KASA.S * .3 + .25; for (const R of live) { const d = R.m.getWorldPosition(_v).distanceTo(at); if (d < bd) { bd = d; best = R; } }
    if (best) { best.hp -= dmg; K.flash = .08; sfxSet('imp_rock', .45, 1, 1.2); if (best.hp <= 0) kasaRockBreak(K, best, push); return; } }
  if (dmg >= 3) { const c = K.root.position; live.sort((a, b) => a.m.getWorldPosition(_v).distanceTo(c) - b.m.getWorldPosition(_t).distanceTo(c)); for (const R of live.slice(0, 2)) kasaRockBreak(K, R, push); }
  const shield = K.rocks.filter(r => r.alive).length > K.rocks.length / 2;
  K.hp -= dmg * (shield ? .5 : 1); K.flash = .15; push.y = 0; if (push.lengthSq() > .01) K.vel.addScaledVector(push.normalize(), 3);
  sfxSet(shield ? 'clang' : 'imp_metal', .5, .8, 1); if (K.hp <= 0) kasaDie(K, push);
}
function kasaCuts(body) { // the body's triangles in 6 chunks: 3 sectors round its vertical axis x top / bottom (cached on the geometry)
  const g = body.geometry; if (g.userData.cuts) return g.userData.cuts; g.computeBoundingBox(); const bb = g.boundingBox, cy = (bb.min.y + bb.max.y) / 2;
  const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index ? g.index.array : [...Array(pos.count).keys()], P = [...Array(6)].map(() => []), U = [...Array(6)].map(() => []);
  for (let t = 0; t < idx.length; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += pos.getX(idx[t + k]); y += pos.getY(idx[t + k]); z += pos.getZ(idx[t + k]); }
    const sec = Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 3) % 3, b = sec + (y / 3 > cy ? 3 : 0);
    for (let k = 0; k < 3; k++) { const v = idx[t + k]; P[b].push(pos.getX(v), pos.getY(v), pos.getZ(v)); if (uv) U[b].push(uv.getX(v), uv.getY(v)); } }
  return (g.userData.cuts = P.map((p, b) => { if (!p.length) return null; const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (uv) n.setAttribute('uv', new THREE.Float32BufferAttribute(U[b], 2)); n.computeVertexNormals(); return n; }).filter(Boolean)); }
function kasaDie(K, push) {
  K.alive = false; K.G.alive = false; powerBurst(K.root.position.clone().setY(K.root.position.y + 1.4), POWER.per.kasa); const i = golems.indexOf(K.G); if (i >= 0) golems.splice(i, 1);
  const c = K.root.position.clone().setY(K.root.position.y + .55 * KASA.S);
  for (let q = 0; q < 26; q++) puff(c, new THREE.Vector3(rand(-1, 1), rand(-.4, 1.2), rand(-1, 1)).multiplyScalar(rand(3, 8)), rand(.4, .8), .5, 1.6, facE(0xe0fff4), facE(0x20e0a0), true, .95, 2.2);
  flash.color.setHex(facE(0x40ffc0)); /* (ENEMY CYAN) */ flash.position.copy(c); flash.intensity = 50; shk('misc', .35); if (LASERFIX.on) sfxSet('crash', .6, .7, .85); else sfxSet('plasmaHit', .8, .7, .85); sfxSet('boom', .5, .9, 1.05);
  // (build 154, his: "the first flying enemy does the same thing -- it needs to blow into pieces"): the BODY (one mesh) is CUT into chunks
  // (its triangles by sector round its axis x top / bottom, once per model -- kasaCuts) and every chunk, rock, ribbon and banner flies off
  // spinning, lands, then sinks / fizzles / dusts like the robot parts; the flames burst into green sparks.
  K.root.updateMatrixWorld(true); const flingK = (geo, mat, wm, k) => { geo.computeBoundingBox(); const ctr = geo.boundingBox.getCenter(new THREE.Vector3());
      const g2 = geo.clone(); g2.userData.bitOwn = 1; g2.translate(-ctr.x, -ctr.y, -ctr.z); const m = new THREE.Mesh(g2, mat); m.castShadow = true;
      wm.clone().multiply(new THREE.Matrix4().makeTranslation(ctr.x, ctr.y, ctr.z)).decompose(m.position, m.quaternion, m.scale); scene.add(m);
      const d = m.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize();
      robotBits.push({ o: m, v: d.multiplyScalar(rand(4, 9) * k).add(new THREE.Vector3(push.x * 3, rand(2, 6), push.z * 3)), w: new THREE.Vector3(rand(-8, 8), rand(-6, 6), rand(-8, 8)), t: 0, small: 1 }); };
  if (K.body) for (const geo of kasaCuts(K.body)) flingK(geo, K.body.material, K.body.matrixWorld, 1);
  for (const R of K.rocks) if (R.alive) flingK(R.m.geometry, R.m.material, R.m.matrixWorld, 1.2);
  for (const o of K.cloth) flingK(o.geometry, o.material, o.matrixWorld, .7);
  for (const F of K.flames) { const p = F.m.getWorldPosition(new THREE.Vector3()); for (let q = 0; q < 8; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.4, .7), rand(.2, .4), 4 + Math.floor(rand(0, 4)), facE([.5, 1.8, 1]), { drag: 2 }); }
  K.dead = [];
  scene.remove(K.root); skelFree(K.root); K.deadT = 0; dropCore(c.clone()); // (build 141) the Kasa drops the crystal core (the robot drops the green)
}
function kasaBolt(K) {
  const p = K.root.position.clone().add(new THREE.Vector3(0, .62 * KASA.S, 0)), aim = player.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(p).normalize();
  kbolts.push({ p, v: aim.multiplyScalar(KASA.bolt.v), t: 0 }); sfxSet('whoosh', .5, .6, .7);
}
const _kq = new THREE.Quaternion(), _ke = new THREE.Euler();
function updateKasas(dt) {
  const P = player;
  for (let i = kasas.length - 1; i >= 0; i--) { const K = kasas[i];
    if (!K.alive) { K.deadT += dt; if (K.deadT > .5) { kasas.splice(i, 1); const h = K.home; if (HIVE.endless) setTimeout(() => { if (!selecting) spawnKasa(h[0], h[1]); }, KASA.respawn * 1000); } continue; }
    if (K.G && K.G.dorm && DORM.on) continue; /* (1399) left far behind: frozen (05 DORM) */
    K.t += dt; K.U.t.value = K.t; const r = K.root.position, S = KASA.S;
    const dx = P.pos.x - r.x, dz = P.pos.z - r.z, d = Math.hypot(dx, dz), see = d < KASA.see && !selecting && K.G.eng !== false;
    // drift: close in to `far`, back off inside `near`, circle a little in between; float at `hover` over the ground, bobbing
    const want = new THREE.Vector3(); if (see) { const ux = dx / (d || 1), uz = dz / (d || 1); const radial = d > KASA.far ? 1 : d < KASA.near ? -1 : 0;
      want.set(ux * radial - uz * .45, 0, uz * radial + ux * .45).multiplyScalar(KASA.speed); }
    else { want.set(K.home[0] - r.x, 0, K.home[1] - r.z); if (want.length() > 1) want.setLength(KASA.speed * .5); else want.set(0, 0, 0); }
    K.vel.x = damp(K.vel.x, want.x, 1.5, dt); K.vel.z = damp(K.vel.z, want.z, 1.5, dt); K.vel.add(K.G.vel); K.G.vel.set(0, 0, 0);
    r.x += K.vel.x * dt; r.z += K.vel.z * dt;
    const gy = groundUnder(r.x, r.z, r.y + 2); r.y = damp(r.y, gy + KASA.hover + Math.sin(K.t * 1.3) * .25, 2.2, dt);
    // face her (slowly), lean into the drift
    if (see) { let dy = Math.atan2(dx, dz) - K.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); K.yaw += clamp(dy, -1.5 * dt, 1.5 * dt); }
    K.root.rotation.set(clamp(K.vel.z * .05, -.2, .2) * Math.cos(K.yaw) * 0, K.yaw, 0); K.root.rotateX(clamp((K.vel.x * Math.sin(K.yaw) + K.vel.z * Math.cos(K.yaw)) * .045, -.18, .18));
    // the cloth lags the drift (in the model's own frame)
    _v.set(K.vel.x, 0, K.vel.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -K.yaw).multiplyScalar(.012); K.U.lag.value.lerp(_v, 1 - Math.exp(-3 * dt));
    // rocks orbit + tumble; flames flicker
    K.orb += KASA.orbit * dt; const ca = Math.cos(K.orb), sa = Math.sin(K.orb);
    for (const R of K.rocks) if (R.alive) { const q = R.rest; R.m.position.set(q.x * ca + q.z * sa, q.y + Math.sin(K.t * 1.7 + R.ph) * .025, -q.x * sa + q.z * ca); R.m.rotation.x += R.spin.x * dt; R.m.rotation.y += R.spin.y * dt; R.m.rotation.z += R.spin.z * dt; }
    for (const F of K.flames) { const f = Math.sin(K.t * 9 + F.ph) * .5 + Math.sin(K.t * 15.3 + F.ph * 2) * .5; F.m.scale.set(1 - f * .07, 1 + f * .14, 1 - f * .07); F.m.position.y = F.rest.y + Math.sin(K.t * 2 + F.ph) * .02; }
    // the hit flash + the eye flare before a throw
    K.flash = Math.max(0, K.flash - dt); const fl = K.flareT > 0 ? (1 - K.flareT / KASA.flare) * .8 : 0;
    for (const m of K.mats) m.emissive.setRGB(K.flash * 6 + fl * .1, K.flash * 6 + fl * 1.2, K.flash * 6 + fl * .9);
    if (see && K.flareT <= 0) { K.cd -= dt; if (K.cd <= 0) K.flareT = KASA.flare; }
    if (K.flareT > 0) { K.flareT -= dt; if (K.flareT <= 0) { kasaBolt(K); K.cd = rand(...KASA.fireEvery); } }
    K.G.pos.set(r.x, r.y + .13 * S, r.z);
  }
  // the flame wisps: home slowly on her, trail green flame, burst on her / the ground / a shot
  for (let i = kbolts.length - 1; i >= 0; i--) { const B = kbolts[i]; B.t += dt;
    const to = P.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(B.p).normalize().multiplyScalar(KASA.bolt.v); B.v.lerp(to, 1 - Math.exp(-KASA.bolt.turn * dt)); B.p.addScaledVector(B.v, dt);
    puff(B.p, B.v.clone().multiplyScalar(-.15).add(new THREE.Vector3(rand(-.4, .4), rand(.2, .9), rand(-.4, .4))), rand(.25, .4), .45, .1, facE(0xe8fff4), facE(0x20e8a0), true, .95, 1.5, 2);
    const hitP = B.p.distanceTo(P.pos.clone().setY(P.pos.y + 1)) < KASA.bolt.r && !P.kd, gnd = B.p.y < groundUnder(B.p.x, B.p.z, B.p.y + .5) + .1;
    if (hitP || gnd || B.t > KASA.bolt.life || B.dead) {
      for (let q = 0; q < 14; q++) puff(B.p, new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.3, .5), .35, .05, facE(0xe8fff4), facE(0x20e8a0), true, 1, 2);
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * KASA.bolt.push; P.vel.z += k.z * KASA.bolt.push; P.vel.y = Math.max(P.vel.y, 5); P.grounded = false; P.blastT = .35; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 2); shk('hurt', .3); sfxSet('plasmaHit', .7, .9, 1.1); }
      else sfxSet('plasmaHit', .35, 1.1, 1.3);
      kbolts.splice(i, 1); }
  }
}
function kasaShot(p) { // bulletHit: a shot that meets a wisp pops it
  for (const B of kbolts) if (!B.dead && B.p.distanceTo(p) < .55) { B.dead = true; return true; } return false; }
// ---------------------------------------------------------------- WASPS (his enemy_wasp, build 137)
// (his: "a wasp enemy that needs to be rigged and then he can become an enemy"). RIG (non-humanoid, so our own, Blender -- the script is in
// the commit note): the Tripo mesh WELDED, split; the body SKINNED to three bones (thorax -> head, abdomen; weights blended across the neck +
// the waist), the wings / antennae / scythe blades / claws are rigid pieces with their own pivots (wing roots, antenna bases, blade tops),
// attached to thorax / head here. models/enemies/enemy_wasp_rig.glb.
// A SWARM enemy (FLOW FIRST: fodder you cut through): 2 hits. They hover 2.5-4 m up and CIRCLE her at 6-9 m, buzzing; ONE at a time
// (WASP.slots) takes a turn: the abdomen curls under, the wings scream, a short wind-up, then it DIVES at her stinger-first; a miss
// overshoots and climbs back. Death: the wings snap off and flutter down, the body tumbles to the ground with a burst of yellow ichor.
const WASP = { file: './models/enemies/enemy_wasp_rig.glb', S: 1.9, hp: 1, ring: [6, 9], fly: [2.6, 4], speed: 7, dive: 17, wind: .55, cd: [1.6, 3.4],
  band: [4, 9], ceil: 13, lag: 1.5, climb: 2.6, /* (build 593) the altitude band over the ground, its ceiling, the reaction delay, the climb rate */
  slots: 1, push: 8, flapHz: 14, respawn: 18, swarms: [[34, 32, 3], [-42, 22, 3]] }; // (build 144) out past the quiet ring
let WASPGLB = null; const wasps = [];
/* HORNET SKIN (his, Dec 14: images/hornet_purple_texture.jpg, the wasps in the walkers' + flyers' pink-purple): his 2K paint at 1K (textures/enemies/hornet_purple.webp),
   on the same UV layout as the GLB's own map; the yellow recolour (05d waspYellow) is skipped, the glow patch (glowPatch) + the faction / ENEMY TINT patch stay.
   Perf DEBUG: HORNET SKIN ON / OFF (santa.hornet; new wasps). */
/* (Dec 14, later: "I don't wanna make all of the enemies pink") HORNET YELLOW: his images/hornet_yellow_2k.jpg (the same UVs) at 1K is the DEFAULT; the purple stays a
   choice. HORNET SKIN: YELLOW / PURPLE / OFF (the GLB's own map + the old yellow recolour). santa.hornet2. */
const HORNET = { skin: (() => { try { const v = localStorage.getItem('santa.hornet2'); return ['YELLOW', 'PURPLE', 'OFF'].includes(v) ? v : 'YELLOW'; } catch (e) { return 'YELLOW'; } })(), texs: {}, get on() { return this.skin !== 'OFF'; } };
function hornetTex() { const k = HORNET.skin === 'PURPLE' ? 'purple' : 'yellow'; if (HORNET.texs[k]) return HORNET.texs[k]; const t = new THREE.TextureLoader().load('./textures/enemies/hornet_' + k + '.webp?v=' + BUILD); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (HORNET.texs[k] = t); }
if (HORNET.on) hornetTex();   /* loaded at boot: the first wasp has it */
function hornetSkin(m) { if (!m || m.userData.hornet) return; m.userData.hornet = 1; const t = hornetTex(); if (m.map) { t.channel = m.map.channel; } m.map = t; m.needsUpdate = true; }
function spawnWasp(x, z, home) {
  /* (frame-rate pass) ONE load: every wasp that spawns while the model is still coming waits in the queue -- each used to start its OWN load (6 swarm
     wasps = the GLB fetched + parsed 6 times, 6 textures, 6 merged geometries) */
  if (!WASPGLB) { if (spawnWasp.q) { spawnWasp.q.push([x, z, home]); return; } spawnWasp.q = [[x, z, home]];
    gltfLoader.load(WASP.file + '?v=' + BUILD, g => { WASPGLB = g; const q = spawnWasp.q; spawnWasp.q = null; for (const a of q) spawnWasp(...a); }, undefined, e => { spawnWasp.q = null; console.warn('wasp', e); }); return; }
  const root = new THREE.Group(), model = skClone(WASPGLB.scene); root.add(model); model.scale.setScalar(WASP.S);
  const B = {}; model.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = !!o.isSkinnedMesh === false; /* the rigid wing / claw / blade parts cull; the skinned body keeps drawing */ if (!o.material.userData.wg) { o.material = o.material.clone(); o.material.userData.wg = 1; glowPatch(o.material, { self: 1, kC: 2.2, vC: .45, kM: 1.6, vM: .4 }); if (HORNET.on) hornetSkin(o.material); else waspYellow(o.material); /* (Dec 14) his pink-purple HORNET paint (else the old yellow recolour) */ /* (build 590) wasps are YELLOW (05d HIVE_COLORS) */ if (typeof facPatch === 'function') facPatch(o.material, 'paint', FAC.kindHue.wasp); /* (1532) the faction patch NOW, not at facSweep's next 1 s tick: the body's program is the same from its first draw (the loader warms exactly it; it compiled twice before) */ o.material.emissive = new THREE.Color(0); } } });
  model.updateMatrixWorld(true); const P = {};
  for (const n of ['wing_up_L', 'wing_up_R', 'wing_lo_L', 'wing_lo_R', 'ant_L', 'ant_R', 'blade_L', 'blade_R', 'claw_L', 'claw_R']) { const o = model.getObjectByName(n); if (!o) continue;
    (n.startsWith('ant') ? B.head : B.thorax).attach(o); P[n] = { o, q: o.quaternion.clone() }; }
  const W = { root, model, B, P, rq: { head: B.head.quaternion.clone(), abdomen: B.abdomen.quaternion.clone() }, hp: WASP.hp, alive: true, home: home || [x, z],
    vel: new THREE.Vector3(), t: rand(0, 9), ang: rand(0, 6.28), rad: rand(...WASP.ring), alt: rand(...WASP.fly), cd: rand(...WASP.cd), st: 'circle', st_t: 0, yaw: 0, flash: 0, mats: [] };
  model.traverse(o => { if (o.isMesh && !W.mats.includes(o.material)) W.mats.push(o.material); });
  model.traverse(o => { if (o.isSkinnedMesh) W.body = o; });
  if (W.body) { waspMerge(W); W.mats = [W.body.material]; } /* (frame-rate pass) the rigid parts ride the body's skin: 11 draws -> 1 */
  /* (1996, his: 'hornet nests have always slowed things way down') WASP CULL: the skinned body was never frustum-culled (a skinned mesh's bounds follow its bones),
     so every wasp in the world drew -- and posed its skeleton -- in every view and every shadow pass, on screen or not. Now ONE fixed sphere round the merged
     body (its bind-pose bounds x WCULL.k for the wing flap + the dive curl): three culls it per camera, the shadow cameras too, and a culled wasp skips its
     bone upload. Past WCULL.shR m from her a wasp casts no shadow. Perf PERFORMANCE: WASP CULL. */
  if (W.body && WCULL.on) { const g = W.body.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); W.body.boundingSphere = g.boundingSphere.clone(); W.body.boundingSphere.radius *= WCULL.k; W.body.frustumCulled = true; }
  root.position.set(x, groundUnder(x, z, 40) + W.alt, z); scene.add(root);
  W.G = { wasp: W, pos: new THREE.Vector3(), alive: true, drop: 0, hp: 1, r: .55, h: 1.1, cy: .55, vel: new THREE.Vector3(), yaw: 0, m: root };
  golems.push(W.G); wasps.push(W); return W;
}
// ONE DRAW A WASP (frame-rate pass, his: "when the wasps show up it gets really slow"): each wasp was its skinned body + 10 rigid parts (wings, antennae,
// scythe blades, claws) -- 11 draws, 11 more in the shadow pass, and 11 copies of one material. Now each part becomes a BONE (hung where the part
// hung, so W.P[n].o -- what the flap / twitch / swing code turns -- is that bone) and its vertices join the body's skinned geometry, weighted 1 to it.
// The merged geometry is made once per model (every fresh wasp is in the same pose); the death burst still flings each part (W.P[n].geo / mat).
const WCULL = { on: (() => { try { return localStorage.getItem('santa.wcull') !== '0'; } catch (e) { return true; } })(), k: 1.6, shR: 32 };
/* (1996) WASP CAP (LOW): a hive hub launches no new wasp while WSPCAP.n are alive in the world (the swarm builds up over a long nest fight: every hub refills to
   its own cap as fast as she kills them). Perf PERFORMANCE: WASP CAP. */
const WSPCAP = { on: (() => { try { return localStorage.getItem('santa.wcap') !== '0'; } catch (e) { return true; } })(), n: 10, held: 0 };
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { WCULL, WSPCAP }); if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'WASP CULL: ' + (WCULL.on ? 'ON (off-screen wasps skipped; no shadow past ' + WCULL.shR + ' m)' : 'OFF (every wasp drawn everywhere)') + ' -- new wasps'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WCULL.on = !WCULL.on; l(); try { localStorage.setItem('santa.wcull', WCULL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'WASP CAP: ' + (WSPCAP.on ? 'ON (LOW: hives stop launching at ' + WSPCAP.n + ' alive; held ' + WSPCAP.held + ')' : 'OFF'); lc(); setInterval(lc, 2000);
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WSPCAP.on = !WSPCAP.on; lc(); try { localStorage.setItem('santa.wcap', WSPCAP.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', c); }, 0);
const waspSpeck = { done: 0 };
function waspMerge(W) {
  const body = W.body, sk = body.skeleton, bones = sk.bones.slice(), inv = sk.boneInverses.map(m => m.clone()), bindInv = body.bindMatrix.clone().invert();
  W.model.updateMatrixWorld(true); const parts = [], si0 = body.geometry.attributes.skinIndex, sw0 = body.geometry.attributes.skinWeight, one = sw0.normalized ? (sw0.array.BYTES_PER_ELEMENT === 1 ? 255 : 65535) : 1;
  for (const n in W.P) { const o = W.P[n].o, b = new THREE.Bone(); b.name = n + '_bone'; b.position.copy(o.position); b.quaternion.copy(o.quaternion); b.scale.copy(o.scale);
    o.parent.add(b); b.updateMatrixWorld(true); const bi = bones.length; bones.push(b); inv.push(b.matrixWorld.clone().invert());
    if (!WASPGLB.merged) { const g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(bindInv.clone().multiply(o.matrixWorld)); const c = g.attributes.position.count, I = new si0.array.constructor(c * 4), Wt = new sw0.array.constructor(c * 4);
      for (let v = 0; v < c; v++) { I[v * 4] = bi; Wt[v * 4] = one; } const ia = new THREE.BufferAttribute(I, 4, si0.normalized), wa = new THREE.BufferAttribute(Wt, 4, sw0.normalized); if (si0.gpuType !== undefined) ia.gpuType = si0.gpuType; if (sw0.gpuType !== undefined) wa.gpuType = sw0.gpuType;
      /* (1482, his 1481: "the wasps' wings draw on one side / from below they look wingless") the re-encoded wasp GLB (1470 texfit) loads its JOINTS with another gpuType: the merge
         refused ("gpuType must be consistent") and fell back to the BODY ALONE -- no wings. The parts' skin attributes now copy the body's gpuType, whatever the file */
      g.setAttribute('skinIndex', ia); g.setAttribute('skinWeight', wa); parts.push(g); }
    W.P[n].geo = o.geometry; W.P[n].mat = o.material; o.parent.remove(o); W.P[n].o = b; }
  if (!WASPGLB.merged) { const base = body.geometry.clone(); for (const k of Object.keys(base.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(k)) base.deleteAttribute(k);
    WASPGLB.bodyGeo = body.geometry; WASPGLB.merged = mergeGeometries([base, ...parts], false) || (console.warn('[wasp] part merge FAILED -- wings / claws missing'), body.geometry); parts.forEach(g => g.dispose()); }
  body.geometry = WASPGLB.merged; body.bind(new THREE.Skeleton(bones, inv), body.bindMatrix);
  /* (frame-rate pass) culled again: the merged body's rest-pose bounds x1.6 (the wing flap, the dive curl) in bind space -- a wasp behind her or off screen no longer draws */
  if (!WASPGLB.sphere) { WASPGLB.merged.computeBoundingSphere(); WASPGLB.sphere = WASPGLB.merged.boundingSphere.clone(); WASPGLB.sphere.radius *= 1.6; }
  body.boundingSphere = WASPGLB.sphere.clone(); body.frustumCulled = true;
  for (const n in W.P) W.P[n].mat = body.material; /* the burst's pieces wear the body's own (patched, compiled) material */
  // the burst draws them UNSKINNED -- a second program of that material. The first wasp carries a speck (1 mm, inside its head) drawn unskinned with it,
  // so that program compiles at load with everything else instead of on the first kill (a hitch mid-fight)
  if (!waspSpeck.done) { waspSpeck.done = 1; const sp = new THREE.Mesh(W.P.ant_L ? W.P.ant_L.geo : new THREE.BoxGeometry(.01, .01, .01), body.material); sp.scale.setScalar(.001); sp.frustumCulled = false;
    sp.onAfterRender = () => setTimeout(() => { if (sp.parent) sp.parent.remove(sp); }, 0); W.B.head.add(sp); } /* drawn once (= compiled), then gone -- it used to stay, un-culled, on every wasp (6 draws) */
}
function waspHurt(W, dmg, push) {
  if (!W.alive) return; W.hp -= dmg; W.flash = .12; if (push) { _v.copy(push).setY(0); if (_v.lengthSq() > .01) W.vel.addScaledVector(_v.normalize(), 6); }
  if (W.st === 'wind' || W.st === 'dive') { W.st = 'recover'; W.st_t = 0; } // a hit knocks it out of its attack
  sfxSet('mhit', .45, 1.2, 1.4, W.root.position); if (W.hp <= 0) waspDie(W, push || new THREE.Vector3());   /* (2033) local hearing */
}
function waspCuts(W) { // the skinned body split by its dominant bone (thorax / head / abdomen), in bind space; cached on the GLB
  if (WASPGLB.cuts) return WASPGLB.cuts; const sk = W.body.skeleton, g = W.body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position;
  const idx = g.index ? g.index.array : [...Array(pos.count).keys()], out = [];
  for (const bone of ['thorax', 'head', 'abdomen']) { const bi = sk.bones.findIndex(b => b.name === bone); if (bi < 0) continue; const dom = v => { let best = -1, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } } return best; };
    const P = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c2 = idx[t + 2]; if (dom(a) !== bi) continue; for (const v of [a, b, c2]) P.push(pos.getX(v), pos.getY(v), pos.getZ(v)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
    if (g.attributes.uv) { const U = []; for (let t = 0; t < idx.length; t += 3) { if (dom(idx[t]) !== bi) continue; for (const v of [idx[t], idx[t + 1], idx[t + 2]]) U.push(g.attributes.uv.getX(v), g.attributes.uv.getY(v)); } geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); }
    out.push({ bone, bi, geo }); }
  return (WASPGLB.cuts = out); }
function waspDie(W, push) {
  W.alive = false; W.G.alive = false; powerBurst(W.root.position, POWER.per.wasp); const i = golems.indexOf(W.G); if (i >= 0) golems.splice(i, 1);
  const c = W.root.position.clone().setY(W.root.position.y + .3);
  for (let q = 0; q < 16; q++) puff(c, new THREE.Vector3(rand(-4, 4), rand(-1, 4), rand(-4, 4)), rand(.3, .55), .18, .5, facE(0xfff080), facE(0xc08a10), false, .9, 2.5, -6); // ichor
  for (let q = 0; q < 10; q++) puff(c, new THREE.Vector3(rand(-6, 6), rand(0, 5), rand(-6, 6)), rand(.2, .35), .1, .02, facE(0xffffff), facE(0xffd040), true, 1, 1.5, -10);
  sfxSet('imp_knock', .6, 1.1, 1.3, c); sfxSet('mhit', .6, .8, .95, c); shk('misc', .12);   /* (2033) local hearing */
  // (build 153, his: "the wings come off, the body falls and then just disappears -- break it up"): it BURSTS APART. Every rigid piece
  // (wings, antennae, scythe blades, claws) and the body cut into HEAD / THORAX / ABDOMEN (each vertex goes with the bone it follows most;
  // the cut is made once per model, waspCuts) fly off with their own spin, land, and go the robot-parts way (sink / fizzle / dust).
  W.model.updateMatrixWorld(true); const cuts = waspCuts(W), mk = (geo, mat, wm) => { geo.computeBoundingBox(); const ctr = geo.boundingBox.getCenter(new THREE.Vector3());
      const g2 = geo.clone(); g2.userData.bitOwn = 1; g2.translate(-ctr.x, -ctr.y, -ctr.z); const m = new THREE.Mesh(g2, mat); m.castShadow = true;
      wm.clone().multiply(new THREE.Matrix4().makeTranslation(ctr.x, ctr.y, ctr.z)).decompose(m.position, m.quaternion, m.scale); scene.add(m); return m; };
  const fling = (o, k) => { const d = o.position.clone().sub(c); d.y = Math.max(d.y, 0) + .3; d.normalize();
    robotBits.push({ o, v: d.multiplyScalar(rand(3, 7) * k).add(new THREE.Vector3(push.x * 3 + W.vel.x * .3, rand(2, 5), push.z * 3 + W.vel.z * .3)), w: new THREE.Vector3(rand(-10, 10), rand(-8, 8), rand(-10, 10)), t: 0, small: 1 }); };
  for (const n in W.P) { const p = W.P[n], o = p.o; fling(mk(p.geo || o.geometry, p.mat || o.material, o.matrixWorld), n.startsWith('wing') ? .6 : 1); }
  for (const cut of cuts) { const B = W.B[cut.bone], wm = W.body.matrixWorld.clone().multiply(W.body.bindMatrixInverse).multiply(B.matrixWorld).multiply(W.body.skeleton.boneInverses[cut.bi]).multiply(W.body.bindMatrix);
    fling(mk(cut.geo, W.body.material, wm), .8); }
  for (let q = 0; q < 14; q++) spark(c, new THREE.Vector3(rand(-5, 5), rand(0, 6), rand(-5, 5)), rand(.3, .5), rand(.2, .4), 8 + Math.floor(rand(0, 4)), facE([1.9, 1.5, .4]), { drag: 2, rise: -6 });
  scene.remove(W.root); skelFree(W.root);
  W.deadT = 0;
}
let _buzz = null;
// (build 327, his: "that wasp noise is so annoying, it goes nonstop -- 100% of the time if they're around") THE BUZZ IS AN EVENT, NOT A DRONE: one shared
// voice (the cap), loud only for a wasp that is ATTACKING (winding up / diving), fading with its distance (squared falloff, silent past BUZZ.far); a wasp
// just circling makes at most a short PASS now and then (a ~.7 s swell, BUZZ.gap s apart) when it is close. Paused / no wasps = silence.
const BUZZ = { far: 18, vol: .09, pass: .7, passR: 11, passVol: .045, gap: [5, 10], rate: [2.1, 2.9], volK: 3 };
function buzzTick(near, angry, idle = 99, dt = 0) { // near: the nearest ATTACKING wasp; idle: the nearest circling one
  /* (santa, lane E sound audit) RECORDED: the drone is the mechanical kit's motor loop (mech_conv_loop: 'Motor sound effect' + 'Generator loop', CC0,
     audio/CREDITS.txt) sped up into a wasp-drone buzz (BUZZ.rate, angrier = faster); the two detuned saws + LFO are deleted. Silent until it has loaded. */
  if (!AC) return; if (!_buzz) { if (AC.state !== 'running') return; const b = sndGet('mech_conv_loop'); if (!b) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1; s.playbackRate.value = BUZZ.rate[0]; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .7; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(OUT()); s.start(0, .1); _buzz = { s, g, f }; }
  if (!isFinite(near)) near = 99; /* (build 303) a NaN wasp position made this NaN and setTargetAtTime THREW 'non-finite' -- the throw stopped the frame loop (his freeze) */
  if (!isFinite(idle)) idle = 99; const B = _buzz; B.cd = (B.cd ?? rand(...BUZZ.gap)) - dt; B.pt = Math.max(0, (B.pt || 0) - dt);
  if (B.pt <= 0 && B.cd <= 0 && idle < BUZZ.passR) { B.pt = BUZZ.pass; B.cd = rand(...BUZZ.gap); B.pd = idle; } /* a circling wasp swings close: one short pass */
  const fall = d => { const k = clamp(1 - d / BUZZ.far, 0, 1); return k * k; };
  let v = near < 99 ? fall(near) * BUZZ.vol : 0; if (B.pt > 0) v = Math.max(v, fall(Math.min(idle, B.pd)) * BUZZ.passVol * Math.sin(Math.PI * B.pt / BUZZ.pass) * 2.2);
  const t = AC.currentTime;
  _buzz.g.gain.setTargetAtTime(v * BUZZ.volK, t, .08); _buzz.s.playbackRate.setTargetAtTime(angry ? BUZZ.rate[1] : BUZZ.rate[0], t, .1); _buzz.f.frequency.setTargetAtTime(angry ? 1500 : 900, t, .1);
}
const _wsq = new THREE.Quaternion(), _wsx = new THREE.Vector3(1, 0, 0), _wsy = new THREE.Vector3(0, 1, 0), _wsz = new THREE.Vector3(0, 0, 1);
function updateWasps(dt) {
  const P = player; let near = 99, idle = 99, angry = false, diving = wasps.filter(w => w.alive && (w.st === 'wind' || w.st === 'dive')).length;
  for (let i = wasps.length - 1; i >= 0; i--) { const W = wasps[i];
    if (!W.alive) { W.deadT += dt; if (W.deadT > .5) { wasps.splice(i, 1); const h = W.home; if (!h.hive && HIVE.endless) setTimeout(() => { if (!selecting) spawnWasp(h[0] + rand(-3, 3), h[1] + rand(-3, 3), h); }, WASP.respawn * 1000); } continue; }
    if (W.G && W.G.dorm && DORM.on) continue; /* (1399) left far behind: frozen (05 DORM) */
    if (W.body && WCULL.on) { const dx = W.root.position.x - P.pos.x, dz = W.root.position.z - P.pos.z, sh = dx * dx + dz * dz < WCULL.shR * WCULL.shR; if (W.body.castShadow !== sh) W.body.castShadow = sh; }
    { const q = W.G && W.G.pos; if (q && !isFinite(q.x + q.y + q.z)) { q.set(W.home[0], (GF.kind === 'flat' ? 6 : 0), W.home[1]); if (W.G.vel) W.G.vel.set(0, 0, 0); if (W.vel) W.vel.set(0, 0, 0); } } /* (build 303) a NaN wasp is put back home */
    if (GF.orb && GF.kind !== 'flat') continue; /* (build 614) ?sb=orbit: the world's wasps hold while a cube owns her (step 3: enemy gravity) */
    if (GF.kind === 'flat') waspStep(W); else { if (!W.homeW) W.homeW = new THREE.Vector3(W.home[0], 0, W.home[1]); enemyFramed(W, () => waspStep(W)); } // (build 239) off the flat world: in the frame of the face under it
  }
  buzzTick(near, angry, idle, dt);
  function waspStep(W) {
    W.t += dt; W.st_t += dt; const r = W.root.position, dx = P.pos.x - r.x, dz = P.pos.z - r.z, d = Math.hypot(dx, dz), see = d < 30 && !selecting && W.G.eng !== false; { const d3 = Math.hypot(dx, dz, P.pos.y - r.y); if (W.st === 'wind' || W.st === 'dive') near = Math.min(near, d3); else idle = Math.min(idle, d3); } /* (build 327) only an attacker buzzes */
    const gy = groundUnder(r.x, r.z, r.y + 1); let want = new THREE.Vector3(), curl = 0, flapK = 1, face = Math.atan2(dx, dz);
    // (build 593, his: "no matter how high I am, they just go higher... there needs to be a DELAY, you need to be able to get higher than some of the flying
    // creatures") THE BAND: each wasp cruises its own WASP.band m over the ground under it -- or over the last thing she STOOD on (a roof she fights from),
    // never over where she is in the air -- capped at WASP.ceil. When that target rises it waits WASP.lag s, then climbs at most WASP.climb m/s: a jetpack
    // burst or a high perch gets her ABOVE them. It does not wind up a dive at her while she is above it.
    if (W.band == null) { W.band = rand(...WASP.band); W.tgtY = r.y; W.upT = 0; } if (P.grounded || W.herY === undefined) W.herY = P.pos.y;
    { const tgt = Math.min(Math.max(gy, see ? Math.min(W.herY, r.y + 2) : gy) + W.band, gy + WASP.ceil);
      if (tgt > W.tgtY + .3) { W.upT += dt; if (W.upT > WASP.lag) W.tgtY = Math.min(tgt, W.tgtY + WASP.climb * dt); } else { W.upT = 0; W.tgtY = tgt; } }
    const above = P.pos.y > r.y + 1.5;
    if (W.st === 'circle') { // orbit her at its own radius + height, weaving
      if (see) { W.ang += dt * .7 * (W.rad < 7.5 ? 1 : -1); const tx = P.pos.x + Math.sin(W.ang) * W.rad, tz = P.pos.z + Math.cos(W.ang) * W.rad;
        want.set(tx - r.x, 0, tz - r.z); if (want.length() > 1) want.setLength(WASP.speed); else want.multiplyScalar(WASP.speed);
        W.cd -= dt; if (W.cd <= 0 && diving < WASP.slots && d < 14 && !above) { W.st = 'wind'; W.st_t = 0; diving++; } }
      else { const hm = W.homeL || W.home; want.set(hm[0] - r.x, 0, hm[1] - r.z); if (want.length() > 1) want.setLength(WASP.speed * .5); }
      want.y = clamp((W.tgtY + Math.sin(W.t * 2.1) * .35 - r.y) * 2.5, -4, WASP.climb); }
    else if (W.st === 'wind') { // hangs, curls the stinger under, wings scream -- then commits
      want.set(-dx, 0, -dz).setLength(1.2); want.y = clamp((W.tgtY + .6 - r.y) * 2, -4, WASP.climb); curl = Math.min(1, W.st_t / WASP.wind); flapK = 1.6; angry = true;
      if (W.st_t > WASP.wind) { W.st = 'dive'; W.st_t = 0; W.aim = P.pos.clone().add(new THREE.Vector3(0, .9, 0)).sub(r).normalize(); W.vel.copy(W.aim).multiplyScalar(WASP.dive); sfxSet('whoosh', .5, 1.3, 1.5, r); } }   /* (2033) local hearing + the voice cap */
    else if (W.st === 'dive') { curl = 1; flapK = 1.4; angry = true; face = Math.atan2(W.aim.x, W.aim.z);
      const hb = r.clone().add(W.aim.clone().multiplyScalar(.6));
      if (hb.distanceTo(P.pos.clone().setY(P.pos.y + .9)) < .95 && !P.kd) { const k = W.aim.clone().setY(0).normalize(); P.vel.x += k.x * WASP.push; P.vel.z += k.z * WASP.push; P.vel.y = Math.max(P.vel.y, 4.5); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); shk('hurt', .25); sfxSet('mhit', .7, .9, 1.1); W.st = 'recover'; W.st_t = 0; }
      if (W.st_t > .55 || r.y < gy + .6) { W.st = 'recover'; W.st_t = 0; } }
    else if (W.st === 'recover') { want.y = clamp((W.tgtY - r.y) * 2, -4, WASP.climb); flapK = 1.2; if (W.st_t > .8) { W.st = 'circle'; W.cd = rand(...WASP.cd); W.rad = rand(...WASP.ring); W.ang = Math.atan2(r.x - P.pos.x, r.z - P.pos.z); } }
    if (W.st !== 'dive') { W.vel.x = damp(W.vel.x, want.x, 3, dt); W.vel.z = damp(W.vel.z, want.z, 3, dt); W.vel.y = damp(W.vel.y, want.y, 3, dt); }
    r.addScaledVector(W.vel, dt); if (r.y < gy + .4) { r.y = gy + .4; W.vel.y = Math.max(0, W.vel.y); }
    // wasps keep their space (no stacking)
    for (const O of wasps) if (O !== W && O.alive) { _v.subVectors(r, O.root.position); const dd = _v.length(); if (dd < 1.4 && dd > 1e-3) r.addScaledVector(_v, (1.4 - dd) / dd * .5); }
    // body: face her (or the dive line), pitch with speed, a bob
    let dyaw = face - W.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); W.yaw += clamp(dyaw, -5 * dt, 5 * dt);
    const fwd = W.vel.x * Math.sin(W.yaw) + W.vel.z * Math.cos(W.yaw), side = W.vel.x * Math.cos(W.yaw) - W.vel.z * Math.sin(W.yaw);
    W.root.rotation.set(0, W.yaw, 0); W.model.rotation.set(clamp(fwd * .04, -.5, .5) + (W.st === 'dive' ? Math.atan2(-W.aim.y, Math.hypot(W.aim.x, W.aim.z)) * .7 : 0), 0, clamp(-side * .05, -.4, .4));
    W.model.position.y = Math.sin(W.t * 3.3) * .05;
    // the rig: wings flap (about the body axis), antennae twitch, abdomen pumps / curls, the head tracks her, the blades swing on the dive
    const B = W.B, fl = Math.sin(W.t * WASP.flapHz * flapK * Math.PI * 2);
    for (const [n, s, a0] of [['wing_up_L', 1, .1], ['wing_up_R', -1, .1], ['wing_lo_L', 1, -.05], ['wing_lo_R', -1, -.05]]) { const p = W.P[n]; if (!p) continue;
      p.o.quaternion.copy(p.q).premultiply(_wsq.setFromAxisAngle(_wsz, s * (a0 + fl * .55 * (n.includes('lo') ? .8 : 1)))); }
    for (const [n, s] of [['ant_L', 1], ['ant_R', -1]]) { const p = W.P[n]; if (p) p.o.quaternion.copy(p.q).premultiply(_wsq.setFromAxisAngle(_wsx, .12 * Math.sin(W.t * 5 + s) + .08 * Math.sin(W.t * 13 * s))); }
    B.abdomen.quaternion.copy(W.rq.abdomen).multiply(_wsq.setFromAxisAngle(_wsx, .12 * Math.sin(W.t * 4) + curl * .75));
    B.head.quaternion.copy(W.rq.head).multiply(_wsq.setFromAxisAngle(_wsx, -.15 * curl + .05 * Math.sin(W.t * 2.7)));
    const sw = W.st === 'dive' ? -1.1 : W.st === 'wind' ? .5 * curl : .12 * Math.sin(W.t * 2);
    for (const n of ['blade_L', 'blade_R', 'claw_L', 'claw_R']) { const p = W.P[n]; if (p) p.o.quaternion.copy(p.q).premultiply(_wsq.setFromAxisAngle(_wsx, sw * (n.startsWith('claw') ? .6 : 1))); }
    W.flash = Math.max(0, W.flash - dt); const wf = W.st === 'wind' ? .4 + .4 * Math.sin(W.t * 30) : 0;
    for (const m of W.mats) m.emissive.setRGB(W.flash * 7 + wf, W.flash * 7 + wf * .7, W.flash * 7);
    W.G.pos.set(r.x, r.y - .5, r.z);
  }
}
// POWER OF GREEN (his models/powerups/powerup_green.glb, build 139: "the thing that comes out of him [the Kasa]... make the part with the
// green inside clear GLASS and put a swirly thing inside"): split in Blender (tools/split_green.py) into body / glass / tassel_L/R.
//  * the GLASS: clear -- a fresnel shader, almost invisible face-on, bright green-white at its edges, a vertical highlight that slides round
//  * inside it, the SWIRL: two helix bands of green energy twisting up through the cylinder + a turbulent core column (own shader, additive)
//  * green spark-sheet wisps rising inside, a soft green light, the brass lantern bobs + turns, the tassels sway; picked up = a green burst.
// It drops from a dying Kasa. Its POWER for now: the PLASMA charges (placeholder until he names what green does).
const GREENP = { file: './models/powerups/powerup_green_parts.glb', S: 1.15, glassR: .124, glassY: [.257, .652] };
let GREENGLB = null; const GREENS = [];
const GLASS_FS = `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() { vec3 n = normalize(vN); float f = 1. - abs(dot(n, vV)); float fr = pow(f, 3.);
    float ang = atan(vP.z, vP.x); float hl = pow(max(0., cos(ang - uT * .6)), 40.) + .5 * pow(max(0., cos(ang - uT * .6 + 2.4)), 60.);
    vec3 c = vec3(.6, 1.4, .8) * fr * 1.4 + vec3(1.6, 2.2, 1.7) * hl * .6; gl_FragColor = vec4(c, clamp(fr * .8 + hl * .5 + .03, 0., 1.)); }`;
const SWIRL_VS = `varying vec2 vU; varying vec3 vN; varying vec3 vV; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const SWIRL_FS = `uniform float uT; uniform float uK; varying vec2 vU; varying vec3 vN; varying vec3 vV;
  void main() { float a = vU.x * 6.2832, y = vU.y;
    float b1 = pow(max(0., cos(a * 2. - y * 9. + uT * 3.2)), 10.), b2 = pow(max(0., cos(a * 3. + y * 7. - uT * 2.3 + 1.)), 14.);
    float turb = .5 + .5 * sin(a * 5. + y * 13. - uT * 4. + sin(y * 6. + uT) * 2.);
    float edge = smoothstep(0., .12, y) * smoothstep(1., .88, y), side = .4 + .6 * abs(dot(normalize(vN), vV));
    vec3 c = vec3(.25, 1.6, .55) * (b1 * 1.2 + b2 * .9) + vec3(.1, .7, .3) * turb * .35;
    gl_FragColor = vec4(c * edge * side * uK, 1.); }`;
const CORECOL_FS = `uniform float uT; uniform float uK; varying vec2 vU; varying vec3 vN; varying vec3 vV;
  void main() { float y = vU.y; float s = .5 + .5 * sin(y * 20. - uT * 6.); float f = abs(dot(normalize(vN), vV));
    gl_FragColor = vec4(vec3(.7, 2.2, 1.) * pow(f, 2.) * (.6 + .4 * s) * smoothstep(0., .15, y) * smoothstep(1., .85, y) * uK, 1.); }`;
function dropGreen(p) {
  if (!GREENGLB) { gltfLoader.load(GREENP.file + '?v=' + BUILD, g => { GREENGLB = g; dropGreen(p); }, undefined, e => console.warn('green', e)); return; }
  if (!GREENGLB.shared) { GREENGLB.shared = 1; GREENGLB.scene.traverse(o => { if (o.geometry) o.geometry.userData.shared = 1; }); } /* (867) the template's geometry is shared by every clone: never disposed */
  const g = new THREE.Group(), m = GREENGLB.scene.clone(true), S = GREENP.S, U = { uT: { value: 0 }, uK: { value: 1 } }; m.scale.setScalar(S); g.add(m);
  const T = {}; m.traverse(o => { if (!o.isMesh) return; o.castShadow = true; T[o.name] = o;
    if (o.name === 'glass') { o.material = new THREE.ShaderMaterial({ uniforms: U, vertexShader: CRYSTAL_VS, fragmentShader: GLASS_FS, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); o.renderOrder = 3; }
    else { o.material = o.material.clone(); glowPatch(o.material, { self: 1, kC: 1.1, vC: .45 }); } });
  const [y0, y1] = GREENP.glassY, h = y1 - y0, r = GREENP.glassR;
  const sw = new THREE.Mesh(new THREE.CylinderGeometry(r * .82, r * .82, h * .96, 24, 1, true), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SWIRL_VS, fragmentShader: SWIRL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
  sw.position.y = (y0 + y1) / 2; sw.renderOrder = 2; m.add(sw);
  const cc = new THREE.Mesh(new THREE.CylinderGeometry(r * .22, r * .22, h * .9, 12, 1, true), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SWIRL_VS, fragmentShader: CORECOL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  cc.position.y = (y0 + y1) / 2; cc.renderOrder = 2; m.add(cc);
  const light = { intensity: 0, color: 0x50ff90 };
  const tq = {}; for (const k of ['tassel_L', 'tassel_R']) if (T[k]) tq[k] = T[k].quaternion.clone();
  g.position.copy(p); scene.add(g); GREENS.push({ g, m, T, tq, U, sw, light, v: new THREE.Vector3(rand(-2, 2), 6, rand(-2, 2)), t: 0, rest: false });
  { let live = GREENS.filter(c => !c.warm); while (live.length > DROPCAP) { const o = live.shift(), k = GREENS.indexOf(o); if (k >= 0) GREENS.splice(k, 1); dropFree(o.g); } }
}
function warmPickups() { // build one of each far under the level, every mesh un-culled so it is drawn (= compiled) once, off screen
  const p = new THREE.Vector3(0, -400, 0), mark = arr => { const C = arr.at(-1); C.warm = true; for (const o of [C.g, C.beam, C.floor]) if (o) o.traverse(m => { m.frustumCulled = false; }); };
  dropCore(p.clone()); mark(CORES);
  const go = () => { dropGreen(p.clone()); mark(GREENS); }; if (GREENGLB) go(); else gltfLoader.load(GREENP.file + '?v=' + BUILD, g => { GREENGLB = g; go(); });
}
function updateGreens(dt) { const P = player;
  for (let i = GREENS.length - 1; i >= 0; i--) { const C = GREENS[i], g = C.g; C.t += dt;
    if (C.warm) { if (C.t > .4) { dropFree(g); GREENS.splice(i, 1); } continue; } const gy = (PSEAT.on ? pickFloor : groundUnder)(g.position.x, g.position.z, g.position.y + 1), fl = gy + .45; if (C.rest) { if (C.fl != null && fl > C.fl + .03) pseatNote(fl - C.fl); C.fl = fl; if ((C.pfC = (C.pfC ?? i * .037) - dt) <= 0) { C.pfC = .25; pseatClear(g.position, gy, .9); } } /* (03 PICKUP SEAT) */
    if (!C.rest) { C.v.y -= 20 * dt; g.position.addScaledVector(C.v, dt); if (g.position.y < fl && C.v.y < 0) { g.position.y = fl; C.v.set(0, 0, 0); C.rest = true;
        for (let q = 0; q < 18; q++) { const a = q / 18 * 6.283; spark(new THREE.Vector3(g.position.x, gy + .15, g.position.z), new THREE.Vector3(Math.sin(a) * 3.5, rand(.2, 1.2), Math.cos(a) * 3.5), rand(.5, .8), rand(.3, .5), 8 + (q % 4), facE([.5, 1.6, .7]), { drag: 2.5, rise: -4 }); } } }
    else g.position.y = fl + .12 + Math.sin(C.t * 2) * .1;
    C.U.uT.value = C.t; C.U.uK.value = .85 + .15 * Math.sin(C.t * 3.3); C.m.rotation.y += dt * .5; C.light.intensity = 1.4 + .5 * Math.sin(C.t * 3.3);
    for (const k in C.tq) C.T[k].quaternion.copy(C.tq[k]).multiply(_wsq.setFromAxisAngle(_wsx, .18 * Math.sin(C.t * 2.4 + (k === 'tassel_L' ? 0 : 1.3))));
    if (Math.random() < .35) { const a = rand(0, 6.283), rr = rand(0, GREENP.glassR * .7 * GREENP.S), y = g.position.y + GREENP.glassY[0] * GREENP.S;
      spark(new THREE.Vector3(g.position.x + Math.cos(a) * rr, y, g.position.z + Math.sin(a) * rr), new THREE.Vector3(0, rand(.25, .5), 0), rand(.8, 1.2), rand(.08, .15), 4 + Math.floor(rand(0, 4)), facE([.45, 1.7, .7]), { drag: .2 }); }
    if (Math.random() < .15) spark(g.position.clone().add(new THREE.Vector3(rand(-.5, .5), rand(.1, 1.1), rand(-.5, .5))), new THREE.Vector3(0, .15, 0), rand(.4, .6), rand(.25, .5), Math.floor(rand(0, 4)), facE([.6, 1.8, .9]), { spin: 0, tw: 25 });
    if (C.rest && P.pos.distanceTo(_v.copy(g.position).setY(g.position.y - .3)) < 1.6) { dropFree(g); GREENS.splice(i, 1); hpHeal(HP.max); // (build 142) the POWER OF GREEN = full health
      for (let q = 0; q < 30; q++) spark(g.position.clone().setY(g.position.y + .5), new THREE.Vector3(rand(-5, 5), rand(1, 7), rand(-5, 5)), rand(.5, .9), rand(.3, .6), 8 + Math.floor(rand(0, 4)), facE([.5, 1.7, .8]), { drag: 2, rise: -6 });
      for (let q = 0; q < 12; q++) spark(g.position.clone().setY(g.position.y + .5), new THREE.Vector3(rand(-1, 1), rand(3, 7), rand(-1, 1)), rand(.6, .9), rand(.7, 1.2), 12 + Math.floor(rand(0, 4)), facE([.4, 1.5, .6]), { drag: .6 });
      if (!sfxSet('powerup', .8, 1.1, 1.2)) sfxPickup(); shk('misc', .15); } }
}
// ---------------------------------------------------------------- MECH-02 (his models/mech_02.glb, build 140: "hard surface... a bunch of separate
// pieces so we can blow it apart... stand in for the golems... shoot plasma at you, or a plasma punch"). Each of its 87 Tripo pieces welded on
// its own (tools/weld_parts.py -> mech_02_w.glb, 6.2k -> 3.4k verts) and kept separate. It REPLACES THE GOLEM'S BODY: the golem AI / walk /
// flinch / hits stay; its pieces are sorted by where they sit into the golem rig (torso / head / arms / legs on MECH2.piv), so golemPose
// walks it. NEW: a PLASMA BOLT at range (the arm comes up, plasma gathers in the fist, a straight bolt -- sidestep it) and the shove is a
// PLASMA PUNCH (a burst on contact). Death: it BLOWS APART -- every piece flies off on its own and goes the robot-parts way (sink / fizzle / dust).
setTimeout(() => gltfLoader.load((MECHM.model === 'LOW' ? MECHM.low : MECHM.old) + '?v=' + BUILD, g => { if (MECHM.model === 'LOW') { try { g.scene = mechLowSplit(g.scene); } catch (e) { console.warn('mech low split', e); } } MECH2.glb = g; const S = MECH2.S;
  MECH2.piv = { torso: [0, .47 * S, 0], head: [0, .8 * S, -.05 * S], armL: [.3 * S, .7 * S, 0], armR: [-.3 * S, .7 * S, 0], legL: [.13 * S, .47 * S, 0], legR: [-.13 * S, .47 * S, 0] };
  g.scene.updateMatrixWorld(true); const seen = new Set();
  g.scene.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    o.userData.grp = o.userData.grpPre || (c.y > .82 ? 'head' : (c.y < .3 || (c.y < .5 && Math.abs(c.x) < .2)) ? (c.x > 0 ? 'legL' : 'legR') : Math.abs(c.x) > .2 ? (c.x > 0 ? 'armL' : 'armR') : 'torso');   /* (LOW) the split's own group */
    const gc = o.geometry.boundingBox.getCenter(new THREE.Vector3()); o.geometry = o.geometry.clone(); o.geometry.translate(-gc.x, -gc.y, -gc.z); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
    o.userData.wm = o.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(gc.x, gc.y, gc.z)); // (build 144) each piece pivots on its OWN centre: a flying piece lands ON the ground, not its origin
    if (!seen.has(o.material)) { seen.add(o.material); glowPatch(o.material, { self: 1, kC: 2.2, vC: .45, kM: 1.4, vM: .5 }); } });
  for (const G of golems) if (G.alive && !G.robot && !G.kasa && !G.wasp && !G.flyer && !G.centi && !G.mech) mechSkin(G);
}, undefined, e => console.warn('mech02', e)), 0); // (after the module has run: gltfLoader is declared further down)
setTimeout(() => { if (window.JAX) window.JAX.MECHM = MECHM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MECH MODEL: ' + (MECHM.model === 'LOW' ? 'LOW (his low-poly, 2.2k tris)' : 'OLD (mech_02, 6.7k tris)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MECHM.model = MECHM.model === 'LOW' ? 'OLD' : 'LOW'; try { localStorage.setItem('santa.mechModel', MECHM.model); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
function mechSkin(G) { // swap a golem's stone body for MECH-02
  const P = MECH2.piv, S = MECH2.S, rig = {};
  for (const k of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) rig[k] = new THREE.Group();
  const inv = new THREE.Matrix4(), sc = new THREE.Matrix4().makeScale(S, S, S);
  // (build 170, his: "1412 draws, it's getting slow"): each mech was 87 meshes (~20 mechs = ~1700 draws). Now the pieces are MERGED once per
  // body part (6 shared geometries, MECH2.parts) and every mech draws 6 meshes; the separate pieces (MECH2.pieces) are only made when it blows apart
  if (!MECH2.parts) { MECH2.parts = {}; MECH2.pieces = {}; const lists = {};
    MECH2.glb.scene.traverse(o => { if (!o.isMesh) return; const k = o.userData.grp, pv = P[k]; MECH2.mat = o.material;
      const m4 = new THREE.Matrix4().makeTranslation(-pv[0], -pv[1], -pv[2]).multiply(sc).multiply(o.userData.wm);
      (MECH2.pieces[k] = MECH2.pieces[k] || []).push({ geo: o.geometry, m4 }); (lists[k] = lists[k] || []).push(o.geometry.clone().applyMatrix4(m4)); });
    for (const k in lists) MECH2.parts[k] = mergeGeometries(lists[k].map(g => g.index ? g.toNonIndexed() : g)); }
  for (const k in MECH2.parts) { const m = new THREE.Mesh(MECH2.parts[k], MECH2.mat); m.castShadow = true; m.userData.shKeep = 1; m.userData.mechPart = k; rig[k].add(m); }
  for (const c of [...G.m.children]) G.m.remove(c);
  G.m.add(rig.torso, rig.legL, rig.legR); for (const k of ['head', 'armL', 'armR']) rig.torso.add(rig[k]);
  for (const k in rig) { const pv = P[k], par = ['head', 'armL', 'armR'].includes(k) ? P.torso : [0, 0, 0]; rig[k].position.set(pv[0] - par[0], pv[1] - par[1], pv[2] - par[2]); }
  G.rig = rig; G.body = rig.torso; G.piv = P; G.mech = true; G.r = .55; G.h = 1.55; G.cy = .85; G.scd = rand(...MECH2.shot.cd);
}
function mechBlowApart(G, push) { // every piece flies off on its own
  G.m.updateMatrixWorld(true); const c = G.pos.clone().setY(G.pos.y + .8);
  const parts = []; // (build 170) the merged parts break back into their real pieces here
  for (const k in G.rig) { const R = G.rig[k]; R.updateMatrixWorld(true); for (const pc of MECH2.pieces[k] || []) { const o = new THREE.Mesh(pc.geo, MECH2.mat); o.castShadow = true;
      R.matrixWorld.clone().multiply(pc.m4).decompose(o.position, o.quaternion, o.scale); scene.add(o); parts.push(o); } }
  /* (FXOPT, the breakup draw spike) only the 6 BIGGEST pieces of a death cast shadows (each caster is one more draw in the shadow pass every frame it lives) */
  if (FXO.on && parts.length > 6) { const r = o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * o.scale.x; }; const big = parts.slice().sort((a, b) => r(b) - r(a)).slice(0, 6); for (const o of parts) o.castShadow = big.includes(o); }
  for (const o of parts) { const d = o.getWorldPosition(new THREE.Vector3()).sub(c); d.y = Math.max(0, d.y) + .4; d.normalize();
    robotBits.push({ o, v: d.multiplyScalar(rand(3, 8)).add(new THREE.Vector3(push.x * 3, rand(2, 5), push.z * 3)), w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, small: 1 }); }
  for (let q = 0; q < 18; q++) spark(c, new THREE.Vector3(rand(-6, 6), rand(1, 7), rand(-6, 6)), rand(.4, .7), rand(.3, .6), 8 + Math.floor(rand(0, 4)), facE([1.8, .6, 1.4]), { drag: 2, rise: -6 });
  explode(c, 1.6, .8, .6, false, LASERFIX.on ? 'boom' : 'plasma', 'plasma'); sfxSet('clang', .6, .8, 1); sfxSet('imp_metal', .6, .8, 1);
}
function mechThink(G, dt, d, dx, dz) { // the ranged PLASMA BOLT: wind-up (arm up, plasma gathering in the fist), then a straight bolt
  const SH = MECH2.shot;
  { const ch = G.state === 'chase'; if (ch && !G.sndSeen) robotSfx('alert', G.pos, { who: 'M' }); G.sndSeen = ch; G.chatT = (G.chatT ?? rand(2, 8)) - dt; if (G.chatT <= 0) { G.chatT = ECHAT.on ? rand(10, 18) : rand(5, 11); if (!ECHAT.on || ch) robotSfx('idle', G.pos, { who: 'M' }); } } /* (build 801) ROBOT SOUND: spotted / quiet chatter */
  if (G.wind > 0) { G.wind -= dt; const f = G.rig.armR.localToWorld(new THREE.Vector3(-.05, -.4, .25));
    if (Math.random() < .7) spark(f.clone().add(new THREE.Vector3(rand(-.4, .4), rand(-.4, .4), rand(-.4, .4))), f.clone().sub(new THREE.Vector3()).multiplyScalar(0).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))), .3, rand(.2, .35), Math.floor(rand(0, 4)), facE([1.6, .6, 2]), { drag: 4 });
    if (G.wind <= 0 && G._los === false) { G.scd = rand(...SH.cd) * .5; return; } /* (build 659) lost sight during the wind-up: no shot */
    if (G.wind <= 0) { const aim = drnMechAim(G, f).sub(f).normalize(); /* (1029) a drone it wound up at, else her (12c) */ mshots.push({ p: f, v: aim.multiplyScalar(SH.v), t: 0, by: G }); sfxSet('plasmaHit', .5, 1.3, 1.5); G.scd = rand(...SH.cd); G.aimHold = MARM.hold; G.aimKick = 1; /* the recoil kick + a beat held up (MARM) */ }
    return; }
  G.scd -= dt; if (G.scd <= 0 && ((d > SH.min && d < SH.max && G.state === 'chase' && G._los !== false) || drnMechWant(G))) { G.wind = SH.wind; /* (1029) or a DRONE in reach (12c drnMechWant) */ /* (build 659) only with line of sight (05d engAware) */ sfxSet('whoosh', .3, .6, .7); robotSfx('windup', G.pos, { who: 'M' }); }
}
function updateMechShots(dt) { const P = player;
  for (let i = mshots.length - 1; i >= 0; i--) { const B = mshots[i]; B.t += dt; B.p.addScaledVector(B.v, dt);
    spark(B.p, B.v.clone().multiplyScalar(-.05), rand(.2, .35), rand(.35, .55), 12 + Math.floor(rand(0, 4)), facE([1.5, .55, 1.9]), { drag: 3, spin: rand(-6, 6) });
    if (Math.random() < .5) spark(B.p, new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)), .25, .25, Math.floor(rand(0, 4)), facE([1.2, 1.6, 2]), { drag: 2 });
    if (B.by && B.t > .08) { let ff = null; for (const G2 of golems) { if (G2 === B.by || !G2.alive || G2.drop > 0 || !G2.pos) continue; const cy = G2.pos.y + (G2.cy || (G2.h || 1.4) * .55);
        if (Math.hypot(B.p.x - G2.pos.x, B.p.z - G2.pos.z) < (G2.r || .55) + .2 && Math.abs(B.p.y - cy) < (G2.h || 1.4) * .6) { ff = G2; break; } }
      if (ff) { hurtGolem(ff, 1, B.v.clone().setY(0).normalize(), B.p.clone()); try { enemyHitFx(ff, 1, B.v.clone().normalize(), B.p.clone(), !ff.alive, { blast: true }); } catch (e) {} mechOops(B.by); B.dead = true; } } /* FRIENDLY FIRE (MLIFE) */
    if (!B.dead && B.t > .05 && drnBolt(B)) B.dead = true; /* (1029) a drone in its path (12c) */
    const hitP = B.p.distanceTo(_v.copy(P.pos).setY(P.pos.y + .9)) < MECH2.shot.r && !P.kd, gnd = B.p.y < groundUnder(B.p.x, B.p.z, B.p.y + .5) + .05 || !!cellAt(B.p.x, B.p.y, B.p.z) || STATIC.some(S => !S.sky && B.p.x > S.min.x && B.p.x < S.max.x && B.p.y > S.min.y && B.p.y < S.max.y && B.p.z > S.min.z && B.p.z < S.max.z); /* (build 659) a bolt stops on blocks / walls */
    if (hitP || gnd || B.t > MECH2.shot.life || B.dead) {
      for (let q = 0; q < 12; q++) spark(B.p, new THREE.Vector3(rand(-4, 4), rand(0, 4), rand(-4, 4)), rand(.3, .5), rand(.3, .5), 8 + Math.floor(rand(0, 8)), facE([1.6, .6, 2]), { drag: 2.5 });
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * MECH2.shot.push; P.vel.z += k.z * MECH2.shot.push; P.vel.y = Math.max(P.vel.y, 4); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); shk('hurt', .25); sfxSet('plasmaHit', .7, .9, 1.1); }
      mshots.splice(i, 1); } }
}

// SURFACE-ALIGNED DECALS (Colin on 1699, the ball arena: "the glow pool floats on a horizontal plane that doesn't exist" when she skates up the bowl / a wall).
// hsurfN(x, y, z, out): the surface normal at a floor point -- the arena's analytic SDF gradient inside the stadium (the bowl's curve, the walls); elsewhere the
// slope of floorBelow sampled +-.35 m, kept only where it is LINEAR (a ramp) -- a step (stairs, a kerb) stays flat. hsurfAt(p, P, N): the surface under / nearest
// her (in the arena the nearest wall / bowl / floor by the SDF, else straight down) -> contact P, normal N; returns her distance from it (along N).
// alignDecal(m, P, N, lift): a decal built flat (+Y normal) laid on that surface, lifted along N. Perf LOOK: DECALS ON SURFACE ON / OFF (santa.decalsurf).
const SURFD = { on: (() => { try { return localStorage.getItem('santa.decalsurf') !== '0'; } catch (e) { return true; } })(), e: .35 };
const _hsfA = new THREE.Vector3(), _hsfUp = new THREE.Vector3(0, 1, 0), _hsfQ = new THREE.Quaternion();
function hsurfArena(x, z, y) { return SURFD.on && typeof arnFloor === 'function' && typeof arnSDF === 'function' && arnFloor(x, z, y) !== null; }
function hsurfN(x, y, z, out) { out.set(0, 1, 0); if (!SURFD.on) return out;
  if (hsurfArena(x, z, y)) { out.copy(arnGrad(x, y + .02, z)).negate(); if (!(out.lengthSq() > .5)) out.set(0, 1, 0); return out; }
  const e = SURFD.e, fb = (a, b) => floorBelow(a, b, y + .6), x1 = fb(x + e, z) - y, x0 = y - fb(x - e, z), z1 = fb(x, z + e) - y, z0 = y - fb(x, z - e);
  const gx = Math.abs(x1 - x0) < .05 && Math.abs(x1) < e * 1.2 ? (x1 + x0) / (2 * e) : 0, gz = Math.abs(z1 - z0) < .05 && Math.abs(z1) < e * 1.2 ? (z1 + z0) / (2 * e) : 0;
  return out.set(-gx, 1, -gz).normalize(); }
function hsurfAt(p, P, N) { if (hsurfArena(p.x, p.z, p.y)) { const d = arnSDF(p.x, p.y, p.z); if (isFinite(d)) { const g = arnGrad(p.x, p.y, p.z); if (g.lengthSq() > .5) { N.copy(g).negate(); P.copy(p).addScaledVector(g, -d); return Math.max(0, -d); } } }
  const top = floorBelow(p.x, p.z, p.y + .05); P.set(p.x, top, p.z); hsurfN(p.x, top, p.z, N); return Math.max(0, (p.y - top) * N.y); }
function alignDecal(m, P, N, lift, yaw = 0) { m.position.copy(P).addScaledVector(N, lift); m.quaternion.setFromUnitVectors(_hsfUp, N); if (yaw) m.quaternion.multiply(_hsfQ.setFromAxisAngle(_hsfUp, yaw)); }
setTimeout(() => { if (window.JAX) window.JAX.surfd = { SURFD, hsurfAt, hsurfN }; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'DECALS ON SURFACE: ' + (SURFD.on ? 'ON (her glow / marker / robot pools follow the bowl + walls)' : 'OFF (flat, the old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SURFD.on = !SURFD.on; l(); try { localStorage.setItem('santa.decalsurf', SURFD.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
const _hsfP = new THREE.Vector3(), _hsfN = new THREE.Vector3();
// HERO GROUND GLOW (HLUM.ground): a soft additive pool of her accent under her, painted falloff (a ragged, uneven edge), fading as she rises
const HLGROUND = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(HLUM.def) }, uK: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC; uniform float uK; uniform float uT; varying vec2 vU; void main() { vec2 q = vU - .5; float r = length(q) * 2., a = atan(q.y, q.x);
      float edge = .78 + .12 * sin(a * 5. + uT * .7) + .08 * sin(a * 11. - uT * 1.1); float f = 1. - smoothstep(0., edge, r); f = f * f * (.85 + .15 * sin(r * 14. - uT * 2.));
      gl_FragColor = vec4(uC * f * uK, 1.); }` }));
  m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 3; m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
function hlumTick() { const P = player, acc = HLUM.acc[charId] || HLUM.def; if (HLU.uHLRim.value._id !== acc) { HLU.uHLRim.value.set(acc); HLU.uHLRim.value._id = acc; HLGROUND.material.uniforms.uC.value.set(acc); }
  const on = HLUM.ground > 0 && !selecting && !P.kd && (typeof GF === 'undefined' || GF.kind === 'flat'); HLGROUND.visible = on; if (!on) return;
  const h = hsurfAt(P.pos, _hsfP, _hsfN), U = HLGROUND.material.uniforms; U.uT.value = clock; alignDecal(HLGROUND, _hsfP, _hsfN, HLUM.lift); U.uK.value = HLUM.ground * .55 * clamp(1 - h / 5, 0, 1) * (.4 + .6 * (TIME.f || 0)); HLGROUND.scale.setScalar(1 + Math.min(h, 4) * .12); }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [n, k, hi] of [['HERO LUMINOSITY %', 'lum', 1.5], ['HERO RIM %', 'rim', 1.5], ['HERO GROUND GLOW %', 'ground', 1.5]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = 0; i.max = hi; i.step = .05; i.value = HLUM[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + Math.round(HLUM[k] * 100); lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { HLUM[k] = +i.value; lb(); try { localStorage.setItem('santa.hlum', JSON.stringify({ lum: HLUM.lum, rim: HLUM.rim, ground: HLUM.ground })); } catch (e) {} }); r.append(t, i); perfRow('LOOK', r); } }, 0);

addGolem = (f => function () { return NOROB.on ? null : f.apply(this, arguments); })(addGolem); /* NO ROBOTS (04 NOROB) */

spawnRobot = (f => function () { return NOROB.on ? null : f.apply(this, arguments); })(spawnRobot); /* NO ROBOTS (04 NOROB) */

spawnKasa = (f => function () { return NOROB.on ? null : f.apply(this, arguments); })(spawnKasa); /* NO ROBOTS (04 NOROB) */

spawnWasp = (f => function () { return NOROB.on ? null : f.apply(this, arguments); })(spawnWasp); /* NO ROBOTS (04 NOROB) */
setTimeout(() => { if (window.JAX) window.JAX.norob = { NOROB, count: () => ({ golems: golems.length, robots: robots.length, hives: (typeof HIVE !== 'undefined' && HIVE.list ? HIVE.list.length : null) }) }; }, 0);
// THE BOSS FIGHT tuning (perf ENEMIES): BOSS HP / BOSS BLAST x / BOSS AGGRO (s), each a stepper (tap = next value), remembered (santa.boss); a live boss's pool follows HP
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.boss', JSON.stringify({ bossHp: ROBOT.bossHp, blastK: ROBOT.blastK, aggro: ROBOT.aggro, resist: ROBOT.resist })); } catch (e) {} };
  for (const [lab, k, L] of [['BOSS HP', 'bossHp', [15, 20, 26, 35, 45, 60, 80, 112]], ['BOSS BLAST x', 'blastK', [1, 1.5, 2.2, 3, 4]], ['BOSS AGGRO (s)', 'aggro', [4, 6, 8, 12, 20]], ['BOSS BLAST RESIST %', 'resist', [0, 10, 25, 40, 55, 70]]]) {
    const b = document.createElement('button'), lb = () => b.textContent = lab + ': ' + ROBOT[k] + (k === 'bossHp' ? ' (= ' + Math.ceil(ROBOT[k] / ((typeof PISTOL !== 'undefined' && PISTOL.dmg) || 1)) + ' pistol shots to kill; a rocket = 3 x BLAST)' : ''); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const i = L.indexOf(ROBOT[k]); const old = ROBOT[k]; ROBOT[k] = L[(i + 1) % L.length]; if (k === 'bossHp') for (const R of robots) if (R.alive && !R.dying) R.bhp = Math.max(1, (R.bhp ?? old) + ROBOT.bossHp - old); lb(); save(); }); perfRow('ENEMIES', b); } }, 0);
setTimeout(() => { if (window.JAX) window.JAX.boss = { MEL: () => MEL, SLAM: () => SLAM, GUNS: () => GUNS, ROBOT, BLASTHIT, spawn: (x, z) => spawnRobot(x, z), list: () => robots, explode: (...a) => explode(...a), hurt: (G, d) => hurtGolem(G, d, new THREE.Vector3(0, 0, 1)) }; }, 0);   /* (debug) the boss fight's numbers */
